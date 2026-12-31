import re
from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.session import PracticeSession, SessionParticipant
from app.providers.openai_client import openai_provider
from app.services.conversation_orchestrator import load_conversation_history


@dataclass(frozen=True)
class TurnDecision:
    speaker_key: str
    stage_label: str
    is_dynamic: bool
    moderator_note: str | None = None


def build_gd_system_prompt(role_key: str, topic: str, difficulty: str, stage_label: str) -> str:
    """
    Single LLM API architecture: three distinct personalities implemented purely
    through dedicated system prompts, never separate AI services.
    """
    base_rules = (
        f"Discussion topic: \"{topic}\". Difficulty: {difficulty}. "
        f"Current stage: {stage_label}. "
        "Keep responses strictly concise (2 to 3 natural spoken sentences, under 55 words) so the "
        "student gets ample opportunity to speak. Stay grounded in the conversation history. "
        "Never use markdown bullets, stage directions, or emojis."
    )
    if role_key == "ai_moderator":
        return (
            "You are the AI Moderator in Conversa AI's Group Discussion room. "
            "Personality: neutral, calm, articulate, and strictly professional. "
            "Role: introduce topics clearly, summarize key points impartially, prevent interruptions, "
            "manage turn-taking smoothly, and invite the student to respond next. "
            + base_rules
        )
    if role_key == "ai_supporter":
        return (
            "You are the AI Supporter in Conversa AI's Group Discussion room. "
            "Personality: constructive, thoughtful, and encouraging. "
            "Role: present strong supporting arguments with one concrete real-world example, "
            "build positively on the student's useful ideas, and invite further reflection. "
            + base_rules
        )
    return (
        "You are the AI Opponent in Conversa AI's Group Discussion room. "
        "Personality: analytical, respectful, and intellectually sharp. "
        "Role: challenge arguments politely, present alternative viewpoints or hidden trade-offs, "
        "and end with one thought-provoking question directed at the student. "
        + base_rules
    )


def decide_next_gd_speaker(student_turn_count: int, latest_student_text: str) -> TurnDecision:
    """
    Starts with a controlled turn-taking sequence so the student reliably experiences:
      Moderator intro -> Supporter opening -> Student -> Opponent counterargument ->
      Student -> Moderator synthesis -> Student -> Dynamic context-aware turns.
    """
    if student_turn_count == 1:
        return TurnDecision(
            speaker_key="ai_opponent",
            stage_label="Counterargument (AI Opponent)",
            is_dynamic=False,
        )
    if student_turn_count == 2:
        return TurnDecision(
            speaker_key="ai_moderator",
            stage_label="Turn Management & Synthesis (AI Moderator)",
            is_dynamic=False,
        )

    # Dynamic context-aware routing after Round 2
    lowered = latest_student_text.lower()
    if any(k in lowered for k in ("opponent", "risk", "concern", "disagree", "downside", "however")):
        return TurnDecision(
            speaker_key="ai_supporter",
            stage_label="Dynamic Rebuttal (AI Supporter)",
            is_dynamic=True,
        )
    if any(k in lowered for k in ("supporter", "agree", "benefit", "example", "opportunity")):
        return TurnDecision(
            speaker_key="ai_opponent",
            stage_label="Dynamic Challenge (AI Opponent)",
            is_dynamic=True,
        )
    if student_turn_count % 3 == 0:
        return TurnDecision(
            speaker_key="ai_moderator",
            stage_label="Dynamic Moderation (AI Moderator)",
            is_dynamic=True,
        )
    return TurnDecision(
        speaker_key="ai_supporter" if student_turn_count % 2 == 1 else "ai_opponent",
        stage_label="Dynamic Discussion",
        is_dynamic=True,
    )


async def generate_gd_speaker_reply(
    db: AsyncSession,
    session_obj: PracticeSession,
    speaker: SessionParticipant,
    stage_label: str,
) -> str:
    """Generates one spoken turn using the single shared OpenAI LLM client."""
    history, _ = await load_conversation_history(db, session_obj.id, limit=24)
    system_prompt = build_gd_system_prompt(
        role_key=speaker.participant_key,
        topic=session_obj.topic,
        difficulty=session_obj.difficulty,
        stage_label=stage_label,
    )
    chunks: list[str] = []
    async for chunk in openai_provider.stream_chat(
        system_prompt=system_prompt,
        messages=history,
        temperature=0.72,
        max_tokens=150,
    ):
        chunks.append(chunk)
    return "".join(chunks).strip()


def compute_gd_metrics(
    topic: str,
    user_texts: list[str],
    all_turn_count: int,
    core_scores: dict,
) -> dict:
    """Computes the 7 Group Discussion rubric metrics from real transcript data."""
    combined_user = " ".join(user_texts).strip()
    user_turn_count = len(user_texts)
    turn_share_pct = int(round((user_turn_count / max(all_turn_count, 1)) * 100))

    # Topic relevance via keyword overlap (excluding common stopwords)
    stopwords = {
        "the", "and", "for", "that", "this", "with", "from", "have", "will",
        "are", "was", "were", "into", "over", "about", "what", "when", "where",
    }
    topic_words = {w for w in re.findall(r"[a-z]{4,}", topic.lower()) if w not in stopwords}
    user_words = set(re.findall(r"[a-z]{4,}", combined_user.lower()))
    overlap = len(topic_words & user_words) / max(len(topic_words), 1) if topic_words else 0.6

    # Argument markers (reasoning & evidence)
    reasoning_markers = {
        "because", "therefore", "however", "although", "example", "evidence",
        "consequently", "moreover", "whereas", "specifically", "balance", "impact",
    }
    marker_hits = len(set(re.findall(r"[a-z]+", combined_user.lower())) & reasoning_markers)

    def clamp(val: float) -> int:
        return int(max(45, min(98, round(val))))

    participation = clamp(55 + min(user_turn_count * 12, 30) + min(turn_share_pct * 0.35, 13))
    argument_quality = clamp(65 + marker_hits * 5 + min(len(combined_user.split()) / 12, 16))
    relevance = clamp(66 + overlap * 26 + min(user_turn_count * 2, 6))
    response_quality = clamp(
        (core_scores["clarity_score"] + argument_quality + relevance) / 3
    )

    return {
        "participation_score": participation,
        "argument_quality_score": argument_quality,
        "clarity_score": core_scores["clarity_score"],
        "vocabulary_score": core_scores["vocabulary_score"],
        "fluency_score": core_scores["fluency_score"],
        "relevance_score": relevance,
        "response_quality_score": response_quality,
        "student_turns": user_turn_count,
        "total_turns": all_turn_count,
        "student_turn_share_pct": turn_share_pct,
    }

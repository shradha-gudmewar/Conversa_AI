from collections.abc import AsyncIterator

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.session import (
    PracticeSession,
    SessionMessage,
    SessionParticipant,
    SpeechMetric,
)
from app.models.user import UserSettings
from app.providers.openai_client import AIProviderError, openai_provider
from app.services.communication_analyzer import (
    _build_supportive_feedback_payload,
    analyze_audio,
    analyze_transcript,
)
from app.services.prompts import (
    build_group_persona_prompt,
    build_interview_prompt,
    build_voice_coach_prompt,
)
from app.utils.text_metrics import count_words


async def get_next_sequence_num(db: AsyncSession, session_id: str) -> int:
    max_seq = await db.scalar(
        select(func.max(SessionMessage.sequence_num)).where(SessionMessage.session_id == session_id)
    )
    return (max_seq or 0) + 1


async def save_message(
    db: AsyncSession,
    session_id: str,
    participant: SessionParticipant,
    content: str,
    duration_ms: int | None = None,
    confidence: float | None = None,
    topic: str = "",
) -> SessionMessage:
    seq = await get_next_sequence_num(db, session_id)
    is_human = participant.is_human
    clean_content = content.strip()
    words = count_words(clean_content)

    fillers: dict[str, int] = {}
    feedback_items: list | None = None
    transcript_res: dict | None = None
    audio_res: dict | None = None

    if is_human:
        transcript_res = analyze_transcript(clean_content, topic=topic)
        audio_res = analyze_audio(
            word_count=transcript_res["word_count"],
            duration_ms=duration_ms,
            stt_confidence=confidence,
        )
        fillers = transcript_res["filler_words"]["breakdown"]
        feedback_payload = _build_supportive_feedback_payload(
            clean_content, transcript_res, audio_res
        )
        # Keep instant_feedback_json list-compatible with Pydantic schema while
        # storing the full structured coaching card in element 0 metadata
        feedback_items = feedback_payload["items"]
        if feedback_items:
            feedback_items[0]["meta"] = {
                "summary": feedback_payload["summary"],
                "did_well": feedback_payload["did_well"],
                "needs_improvement": feedback_payload["needs_improvement"],
                "actionable_suggestion": feedback_payload["actionable_suggestion"],
                "corrected_sentence": feedback_payload["corrected_sentence"],
                "better_structure": feedback_payload["better_structure"],
                "grammar_issues": feedback_payload["grammar_issues"],
                "transcript_analysis": transcript_res,
                "audio_analysis": audio_res,
            }

    msg = SessionMessage(
        session_id=session_id,
        participant_id=participant.id,
        sequence_num=seq,
        content=clean_content,
        word_count=words,
        duration_ms=duration_ms,
        confidence_score=confidence,
        filler_words_json=fillers,
        instant_feedback_json=feedback_items,
    )
    db.add(msg)
    await db.flush()

    if is_human and words > 0 and transcript_res and audio_res:
        measured_wpm = audio_res["speaking_speed_wpm"]
        db.add(
            SpeechMetric(
                session_id=session_id,
                conversation_id=msg.id,
                wpm=int(round(measured_wpm)) if measured_wpm is not None else 0,
                word_count=words,
                duration_ms=duration_ms or 0,
                pause_count=audio_res["pauses_and_hesitation"]["pause_count"] or 0,
                filler_word_count=transcript_res["filler_words"]["total"],
                filler_breakdown_json=fillers,
                # Strictly honest: None when no real STT audio confidence was measured
                pronunciation_confidence=confidence if confidence is not None else None,
                clarity_score=float(transcript_res["sentence_clarity_score"]),
                lexical_diversity=transcript_res["vocabulary_diversity"]["type_token_ratio"],
            )
        )

    await db.commit()
    await db.refresh(msg)
    return msg


async def load_conversation_history(
    db: AsyncSession, session_id: str, limit: int = 20
) -> tuple[list[dict[str, str]], list[str]]:
    result = await db.scalars(
        select(SessionMessage)
        .options(selectinload(SessionMessage.participant))
        .where(SessionMessage.session_id == session_id)
        .order_by(SessionMessage.sequence_num.desc())
        .limit(limit)
    )
    rows = list(reversed(list(result)))
    history: list[dict[str, str]] = []
    prior_ai_questions: list[str] = []
    for m in rows:
        if not m.participant:
            continue
        if m.participant.is_human:
            history.append({"role": "user", "content": m.content})
        else:
            history.append({"role": "assistant", "content": m.content})
            if "?" in m.content:
                q_part = m.content.split("?")[0].split(".")[-1].strip() + "?"
                prior_ai_questions.append(q_part)
    return history, prior_ai_questions


async def stream_ai_turn(
    db: AsyncSession,
    session_obj: PracticeSession,
    speaker: SessionParticipant,
    user_text: str,
    user_settings: UserSettings | None = None,
) -> AsyncIterator[str]:
    """
    Streams a genuine OpenAI response grounded in session mode, topic, and full
    conversation history. Raises AIProviderError when OPENAI_API_KEY is missing or
    the API call fails — never emits fake placeholder AI replies.
    """
    if not openai_provider.is_configured:
        raise AIProviderError(
            "Live AI conversation requires OPENAI_API_KEY in backend/.env.",
            code="openai_not_configured",
        )

    mode_slug = session_obj.mode.slug
    coaching_style = user_settings.coaching_style if user_settings else "supportive"
    history, prior_questions = await load_conversation_history(db, session_obj.id)

    if mode_slug == "interview" and session_obj.interview_config:
        cfg = session_obj.interview_config
        idx = cfg.current_question_index
        questions = cfg.questions_json or []
        next_question: str | None = None
        if idx < len(questions):
            next_question = questions[idx]
            cfg.current_question_index = idx + 1
            await db.commit()
        system_prompt = build_interview_prompt(
            job_role=cfg.job_role,
            company_type=cfg.company_type,
            experience_level=cfg.experience_level,
            interview_type=cfg.interview_type,
            next_question=next_question,
            question_index=idx,
            total_questions=len(questions),
        )
    elif mode_slug == "group_discussion":
        system_prompt = build_group_persona_prompt(
            role_key=speaker.participant_key,
            topic=session_obj.topic,
            difficulty=session_obj.difficulty,
        )
    else:
        system_prompt = build_voice_coach_prompt(
            mode_slug=mode_slug,
            topic=session_obj.topic,
            difficulty=session_obj.difficulty,
            coaching_style=coaching_style,
            prior_questions=prior_questions,
        )

    async for chunk in openai_provider.stream_chat(
        system_prompt=system_prompt,
        messages=history,
        temperature=0.72,
        max_tokens=160,
    ):
        yield chunk


async def generate_opening_greeting(
    session_obj: PracticeSession,
    first_ai: SessionParticipant,
) -> str:
    mode_slug = session_obj.mode.slug
    if mode_slug == "interview" and session_obj.interview_config:
        cfg = session_obj.interview_config
        first_q = cfg.questions_json[0] if cfg.questions_json else "Tell me about yourself."
        cfg.current_question_index = 1
        return (
            f"Welcome! I'll be conducting your {cfg.interview_type} interview for the "
            f"{cfg.job_role} role today. Let's start with your first question: {first_q}"
        )
    if mode_slug == "group_discussion":
        return (
            f"Welcome everyone to today's group discussion: \"{session_obj.topic}\" "
            "I'll moderate our conversation. Whenever you're ready, share your opening thoughts!"
        )
    if mode_slug == "debate":
        return (
            f"Welcome to the debate arena. Today's motion is: \"{session_obj.topic}\" "
            "Present your opening stance in 20 to 40 seconds."
        )
    if mode_slug == "presentation":
        return (
            f"I'm your audience and coach for \"{session_obj.topic}\". "
            "Take a deep breath and deliver your opening hook whenever you're ready."
        )
    return (
        f"Hi! Welcome to Conversa AI. Today we're talking about {session_obj.topic}. "
        "What's the first thought that comes to your mind?"
    )

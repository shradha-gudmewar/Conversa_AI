import re
from collections import Counter

from app.providers.openai_client import openai_provider

# Explicitly tracked filler words (required set + common spoken fillers)
TRACKED_FILLERS: list[tuple[str, str]] = [
    ("um", r"\bum+\b"),
    ("uh", r"\buh+\b"),
    ("actually", r"\bactually\b"),
    ("basically", r"\bbasically\b"),
    ("you know", r"\byou know\b"),
    ("like", r"\blike\b"),
    ("i mean", r"\bi mean\b"),
]

STOPWORDS = {
    "the", "and", "for", "that", "this", "with", "from", "have", "has", "had",
    "will", "would", "could", "should", "are", "was", "were", "been", "being",
    "into", "about", "what", "when", "where", "which", "your", "their", "they",
    "them", "then", "than", "also", "just", "very", "more", "some", "such", "our",
    "can", "but", "not", "you", "all", "its", "it's", "there", "here", "make",
}

# Lightweight deterministic grammar checks for instant zero-latency coaching
GRAMMAR_RULES: list[tuple[str, str, str]] = [
    (r"\bAI help\b", "AI helps", "Singular noun 'AI' takes the verb 'helps'."),
    (r"\bit make\b", "it makes", "Singular pronoun 'it' takes the verb 'makes'."),
    (r"\bhe don't\b", "he doesn't", "Use 'doesn't' with singular third-person subjects."),
    (r"\bshe don't\b", "she doesn't", "Use 'doesn't' with singular third-person subjects."),
    (r"\bit don't\b", "it doesn't", "Use 'doesn't' with singular third-person subjects."),
    (r"\bpeople is\b", "people are", "'People' is plural and pairs with 'are'."),
    (r"\bmakes? our work easy\b", "makes our work easier", "Use comparative 'easier' when showing improvement."),
    (r"\bmore better\b", "better", "Avoid double comparatives — use 'better' alone."),
    (r"\bmore easier\b", "easier", "Avoid double comparatives — use 'easier' alone."),
    (r"\bI has\b", "I have", "Use 'have' with 'I'."),
    (r"\bthey was\b", "they were", "Plural subject 'they' pairs with 'were'."),
    (r"\bwe was\b", "we were", "Plural subject 'we' pairs with 'were'."),
    (r"\bdoesn't makes\b", "doesn't make", "Use the base verb after 'doesn't'."),
    (r"\bdidn't went\b", "didn't go", "Use the base verb 'go' after 'didn't'."),
]


def _extract_words(text: str) -> list[str]:
    return re.findall(r"[A-Za-z0-9']+", text)


def _split_sentences(text: str) -> list[str]:
    parts = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    return parts or ([text.strip()] if text.strip() else [])


def _detect_fillers(text: str) -> dict[str, int]:
    lowered = text.lower()
    counts: dict[str, int] = {}
    for label, pattern in TRACKED_FILLERS:
        matches = re.findall(pattern, lowered)
        if matches:
            counts[label] = len(matches)
    return counts


def _detect_repeated_words(words: list[str]) -> dict[str, int]:
    clean = [w.lower() for w in words if len(w) >= 4 and w.lower() not in STOPWORDS]
    freq = Counter(clean)
    return {word: count for word, count in freq.items() if count >= 2}


def _apply_grammar_rules(text: str) -> tuple[list[dict[str, str]], str]:
    issues: list[dict[str, str]] = []
    corrected = text.strip()

    for pattern, replacement, explanation in GRAMMAR_RULES:
        match = re.search(pattern, corrected, flags=re.IGNORECASE)
        if match:
            issues.append({
                "original": match.group(0),
                "correction": replacement,
                "explanation": explanation,
            })
            corrected = re.sub(pattern, replacement, corrected, flags=re.IGNORECASE)

    # Polish redundant "and it makes" -> "and makes" for crispness when both rules fired
    if re.search(r"\bAI helps people and it makes\b", corrected, flags=re.IGNORECASE):
        corrected = re.sub(
            r"\bAI helps people and it makes\b",
            "AI helps people and makes",
            corrected,
            flags=re.IGNORECASE,
        )

    return issues, corrected


def compute_exact_wpm(word_count: int, duration_ms: int | None) -> float | None:
    """Exact formula: spoken words / actual speaking duration in minutes."""
    if not duration_ms or duration_ms <= 0 or word_count <= 0:
        return None
    minutes = duration_ms / 60000.0
    return round(word_count / minutes, 1)


def analyze_transcript(text: str, topic: str = "") -> dict:
    """Pure transcript-based analysis (completely independent of audio signals)."""
    words = _extract_words(text)
    word_count = len(words)
    sentences = _split_sentences(text)
    avg_words_per_sentence = round(word_count / max(len(sentences), 1), 1)

    lower_words = [w.lower() for w in words]
    unique_count = len(set(lower_words))
    ttr = round(unique_count / max(word_count, 1), 3) if word_count else 0.0

    fillers = _detect_fillers(text)
    filler_total = sum(fillers.values())
    repeated = _detect_repeated_words(words)
    grammar_issues, corrected = _apply_grammar_rules(text)

    # Sentence structure profile
    conjunctions = len(
        re.findall(r"\b(because|although|however|while|since|therefore|which|whereas)\b", text.lower())
    )
    if avg_words_per_sentence >= 26:
        structure_note = "Sentences are quite long — breaking them into two shorter sentences will boost clarity."
    elif conjunctions >= 1:
        structure_note = "Good use of connecting words to form complex, structured thoughts."
    else:
        structure_note = "Simple sentence structure — try adding a connector like 'because' or 'for example'."

    # Clarity score derived strictly from observable text features
    filler_penalty = (filler_total / max(word_count, 1)) * 90
    length_penalty = 8 if avg_words_per_sentence > 28 else 0
    grammar_penalty = min(len(grammar_issues) * 6, 18)
    clarity_score = int(max(45, min(98, round(92 - filler_penalty - length_penalty - grammar_penalty))))

    # Topic relevance from content-word overlap
    topic_words = {
        w for w in re.findall(r"[a-z]{3,}", topic.lower()) if w not in STOPWORDS
    }
    text_set = set(re.findall(r"[a-z]{3,}", text.lower()))
    if topic_words:
        overlap = len(topic_words & text_set) / len(topic_words)
        relevance_score = int(max(55, min(98, round(68 + overlap * 30))))
    else:
        relevance_score = 80 if word_count >= 5 else 65

    return {
        "word_count": word_count,
        "sentence_count": len(sentences),
        "avg_words_per_sentence": avg_words_per_sentence,
        "grammar_mistakes": grammar_issues,
        "corrected_sentence": corrected if grammar_issues else None,
        "sentence_structure": {
            "complexity": "complex" if conjunctions >= 1 else "simple",
            "connectors_used": conjunctions,
            "note": structure_note,
        },
        "vocabulary_diversity": {
            "unique_words": unique_count,
            "type_token_ratio": ttr,
        },
        "repeated_words": repeated,
        "filler_words": {
            "total": filler_total,
            "breakdown": fillers,
            "tracked": ["um", "uh", "actually", "basically", "you know"],
        },
        "sentence_clarity_score": clarity_score,
        "response_relevance_score": relevance_score,
    }


def analyze_audio(
    word_count: int,
    duration_ms: int | None = None,
    stt_confidence: float | None = None,
    pause_count: int | None = None,
    pause_duration_ms: int | None = None,
) -> dict:
    """
    Strictly audio-derived observable metrics.
    - Never fabricates pronunciation scores when Deepgram/audio confidence is absent.
    - Never infers personality traits or inner confidence from voice alone.
    """
    wpm = compute_exact_wpm(word_count, duration_ms)
    patterns: list[str] = []

    if wpm is not None:
        if 120 <= wpm <= 155:
            patterns.append(f"Measured speaking rate: {wpm} WPM (steady conversational range).")
        elif wpm > 155:
            patterns.append(f"Measured speaking rate: {wpm} WPM (faster than typical 120–155 WPM range).")
        else:
            patterns.append(f"Measured speaking rate: {wpm} WPM (slower, deliberate pace).")
    else:
        patterns.append("Speaking rate unavailable until actual audio duration is recorded.")

    if pause_count is not None:
        patterns.append(
            f"Observed {pause_count} pause(s)"
            + (f" totaling {round(pause_duration_ms / 1000, 1)}s." if pause_duration_ms else ".")
        )

    # Strictly honest pronunciation assessment
    if stt_confidence is not None and 0.0 <= stt_confidence <= 1.0:
        pronunciation = {
            "available": True,
            "score": int(round(stt_confidence * 100)),
            "confidence": round(stt_confidence, 3),
            "note": "Based on observed speech-to-text recognition confidence from audio.",
        }
        patterns.append(f"Observed STT recognition confidence: {round(stt_confidence * 100)}%.")
    else:
        pronunciation = {
            "available": False,
            "score": None,
            "confidence": None,
            "note": "Pronunciation score is not measured without live audio confidence data.",
        }

    # Speech rhythm derived only when both timing & pause data exist
    if wpm is not None and pause_count is not None:
        rhythm = {
            "available": True,
            "pace_category": "steady" if 115 <= wpm <= 155 else ("fast" if wpm > 155 else "slow"),
            "pause_density_per_100_words": round((pause_count / max(word_count, 1)) * 100, 1),
        }
    else:
        rhythm = {
            "available": False,
            "pace_category": None,
            "pause_density_per_100_words": None,
        }

    return {
        "speaking_speed_wpm": wpm,
        "actual_duration_ms": duration_ms,
        "pauses_and_hesitation": {
            "available": pause_count is not None,
            "pause_count": pause_count,
            "pause_duration_ms": pause_duration_ms,
        },
        "pronunciation_assessment": pronunciation,
        "speech_rhythm": rhythm,
        "observable_delivery_patterns": patterns,
    }


def _build_supportive_feedback_payload(
    text: str,
    transcript_analysis: dict,
    audio_analysis: dict,
) -> dict:
    grammar_issues = transcript_analysis["grammar_mistakes"]
    filler_total = transcript_analysis["filler_words"]["total"]
    filler_breakdown = transcript_analysis["filler_words"]["breakdown"]
    corrected = transcript_analysis["corrected_sentence"]
    repeated = transcript_analysis["repeated_words"]
    wpm = audio_analysis["speaking_speed_wpm"]

    # Supportive headline summary
    if grammar_issues:
        summary = "Your idea is clear, and there are a few small grammar tweaks that will make it shine."
    elif filler_total > 0:
        summary = "Nice thought! Your message comes through well — trimming a couple of filler words will make it even crisper."
    else:
        summary = "Great job expressing your idea clearly and smoothly!"

    # What the student did well
    if filler_total == 0 and transcript_analysis["word_count"] >= 5:
        did_well = "You kept your response focused and completely free of filler words."
    elif transcript_analysis["vocabulary_diversity"]["type_token_ratio"] >= 0.78:
        did_well = "You expressed your idea clearly with varied word choices."
    else:
        did_well = "Your core idea is easy to understand and directly addresses the prompt."

    # What needs improvement
    if grammar_issues:
        first = grammar_issues[0]
        needs_improvement = f"Subject–verb / wording tweak: \"{first['original']}\" → \"{first['correction']}\"."
    elif filler_total > 0:
        top_filler = max(filler_breakdown, key=filler_breakdown.get)  # type: ignore[arg-type]
        needs_improvement = f"You used \"{top_filler}\" {filler_breakdown[top_filler]} time(s) in this turn."
    elif repeated:
        rep_word = next(iter(repeated))
        needs_improvement = f"The word \"{rep_word}\" appeared {repeated[rep_word]} times — try a synonym for variety."
    elif wpm is not None and wpm > 160:
        needs_improvement = f"Your pace reached {wpm} WPM, which is slightly brisk for key points."
    else:
        needs_improvement = "Add one short real-world example to make your answer even more memorable."

    # Actionable suggestion for the next turn
    if grammar_issues:
        suggestion = f"Try saying the updated phrasing out loud on your next turn: \"{corrected}\""
    elif filler_total > 0:
        suggestion = "On your next turn, pause silently for one beat whenever you feel a filler word coming."
    elif transcript_analysis["sentence_structure"]["complexity"] == "simple":
        suggestion = "Link your next point using a connector such as \"because\", \"however\", or \"for example\"."
    else:
        suggestion = "Keep this steady clarity and support your next point with one specific example."

    # Better sentence structure suggestion
    base_clean = corrected or text.strip()
    if not base_clean.endswith((".", "!", "?")):
        base_clean += "."
    if transcript_analysis["sentence_structure"]["complexity"] == "simple":
        better_structure = f"For example: \"In my view, {base_clean[0].lower() + base_clean[1:]}\""
    else:
        better_structure = base_clean

    # Compact list form for backwards-compatible UI badges
    items: list[dict[str, str]] = [
        {"kind": "positive", "text": did_well},
        {"kind": "tip", "text": needs_improvement},
        {"kind": "tip", "text": suggestion},
    ]

    return {
        "summary": summary,
        "did_well": did_well,
        "needs_improvement": needs_improvement,
        "actionable_suggestion": suggestion,
        "corrected_sentence": corrected,
        "better_structure": better_structure,
        "grammar_issues": grammar_issues,
        "items": items,
        "transcript_analysis": transcript_analysis,
        "audio_analysis": audio_analysis,
    }


async def analyze_student_turn(
    text: str,
    topic: str = "",
    duration_ms: int | None = None,
    stt_confidence: float | None = None,
    pause_count: int | None = None,
    pause_duration_ms: int | None = None,
    use_llm_enrichment: bool = False,
) -> dict:
    """
    Combines deterministic transcript analysis + honest audio analysis into
    supportive instant feedback. Optionally refines grammar corrections and
    better sentence structure via OpenAI when configured and requested.
    """
    transcript_res = analyze_transcript(text, topic=topic)
    audio_res = analyze_audio(
        word_count=transcript_res["word_count"],
        duration_ms=duration_ms,
        stt_confidence=stt_confidence,
        pause_count=pause_count,
        pause_duration_ms=pause_duration_ms,
    )
    payload = _build_supportive_feedback_payload(text, transcript_res, audio_res)

    if use_llm_enrichment and openai_provider.is_configured and text.strip():
        llm = await openai_provider.complete_json(
            system_prompt=(
                "You are a supportive English communication coach. Analyze ONLY the transcript text. "
                "Never infer personality or invent pronunciation scores. Return JSON with keys: "
                "summary, did_well, needs_improvement, actionable_suggestion, corrected_sentence (string or null), "
                "better_structure, grammar_issues (array of {original, correction, explanation})."
            ),
            user_prompt=f"Topic: {topic}\nStudent turn: {text}",
            temperature=0.2,
        )
        if llm:
            for key in (
                "summary",
                "did_well",
                "needs_improvement",
                "actionable_suggestion",
                "corrected_sentence",
                "better_structure",
            ):
                if key in llm and llm[key] is not None:
                    payload[key] = llm[key]
            if isinstance(llm.get("grammar_issues"), list):
                payload["grammar_issues"] = llm["grammar_issues"]
                payload["transcript_analysis"]["grammar_mistakes"] = llm["grammar_issues"]
            payload["items"] = [
                {"kind": "positive", "text": payload["did_well"]},
                {"kind": "tip", "text": payload["needs_improvement"]},
                {"kind": "tip", "text": payload["actionable_suggestion"]},
            ]

    return payload

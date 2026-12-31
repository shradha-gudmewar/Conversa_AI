import re
from collections import Counter

FILLER_PATTERNS = [
    r"\bum+\b",
    r"\buh+\b",
    r"\ber+\b",
    r"\blike\b",
    r"\bactually\b",
    r"\bbasically\b",
    r"\bliterally\b",
    r"\byou know\b",
    r"\bi mean\b",
    r"\bsort of\b",
    r"\bkind of\b",
    r"\bso yeah\b",
]

ADVANCED_VOCAB_MARKERS = {
    "articulate", "nuanced", "compelling", "leverage", "framework", "perspective",
    "consequently", "moreover", "furthermore", "sustainable", "innovation", "strategy",
    "collaborate", "prioritize", "measurable", "impact", "synthesize", "pragmatic",
    "resilient", "initiative", "paradigm", "objective", "evaluate", "demonstrate",
    "nevertheless", "significant", "efficient", "transform", "stakeholder", "alignment",
}


def count_words(text: str) -> int:
    return len(re.findall(r"[A-Za-z0-9']+", text))


def detect_filler_words(text: str) -> dict[str, int]:
    lowered = text.lower()
    counts: Counter[str] = Counter()
    for pattern in FILLER_PATTERNS:
        matches = re.findall(pattern, lowered)
        if matches:
            label = pattern.replace(r"\b", "").replace("+", "").strip()
            counts[label] += len(matches)
    return dict(counts)


def calculate_wpm(word_count: int, duration_seconds: float) -> int:
    if word_count <= 0 or duration_seconds <= 0:
        return 0
    minutes = max(duration_seconds / 60.0, 0.08)
    return int(round(min(word_count / minutes, 260)))


def lexical_diversity(text: str) -> float:
    words = [w.lower() for w in re.findall(r"[A-Za-z']+", text)]
    if not words:
        return 0.0
    return len(set(words)) / len(words)


def build_instant_feedback(text: str, duration_ms: int | None = None) -> list[dict[str, str]]:
    words = count_words(text)
    fillers = detect_filler_words(text)
    total_fillers = sum(fillers.values())
    feedback: list[dict[str, str]] = []

    if words >= 12 and total_fillers == 0:
        feedback.append({"kind": "positive", "text": "Good clarity with zero filler words!"})
    elif total_fillers >= 2:
        top_filler = max(fillers, key=fillers.get)  # type: ignore[arg-type]
        feedback.append({
            "kind": "tip",
            "text": f"Watch out for \"{top_filler}\" — pause silently for a beat instead.",
        })
    elif total_fillers == 1:
        feedback.append({"kind": "tip", "text": "Try replacing filler words with brief pauses."})

    lower_words = set(re.findall(r"[A-Za-z]+", text.lower()))
    if lower_words & ADVANCED_VOCAB_MARKERS:
        feedback.append({"kind": "positive", "text": "Strong, precise vocabulary choice!"})
    elif words >= 15:
        feedback.append({"kind": "tip", "text": "Try using more specific, expressive vocabulary."})

    if duration_ms and words >= 8:
        wpm = calculate_wpm(words, duration_ms / 1000.0)
        if 115 <= wpm <= 155:
            feedback.append({"kind": "positive", "text": "Your speaking pace is great!"})
        elif wpm > 155:
            feedback.append({"kind": "tip", "text": "Slow down slightly to give key points weight."})
        elif wpm < 105:
            feedback.append({"kind": "tip", "text": "Try speaking with slightly more steady momentum."})
    else:
        feedback.append({"kind": "positive", "text": "Clear, confident contribution — keep going!"})

    return feedback[:3]


def score_tier_label(score: int) -> str:
    if score >= 85:
        return "Excellent!"
    if score >= 75:
        return "Great Progress!"
    if score >= 60:
        return "Good Effort!"
    return "Keep Practicing!"


def compute_heuristic_scores(
    user_texts: list[str],
    total_duration_sec: int,
) -> dict:
    combined = " ".join(user_texts).strip()
    total_words = count_words(combined)
    filler_counter: Counter[str] = Counter()
    for t in user_texts:
        filler_counter.update(detect_filler_words(t))
    total_fillers = sum(filler_counter.values())

    # Estimate effective speaking duration (assume user talks ~55% of session if not tracked)
    effective_sec = max(total_duration_sec * 0.55, max(total_words * 0.45, 20.0))
    wpm = calculate_wpm(total_words, effective_sec) if total_words > 0 else 0
    filler_rate = (total_fillers / max(total_words, 1)) * 100.0
    ttr = lexical_diversity(combined)
    adv_hits = len(set(re.findall(r"[a-z]+", combined.lower())) & ADVANCED_VOCAB_MARKERS)

    def clamp(val: float) -> int:
        return int(max(45, min(98, round(val))))

    if total_words == 0:
        return {
            "overall_score": 60,
            "fluency_score": 60,
            "grammar_score": 64,
            "vocabulary_score": 58,
            "clarity_score": 62,
            "pronunciation_score": 60,
            "speaking_speed_score": 56,
            "wpm": 0,
            "total_words": 0,
            "filler_word_count": 0,
            "filler_breakdown": {},
        }

    # Pacing score peaks around 125–150 WPM
    if 120 <= wpm <= 150:
        speed_score = 92 - abs(wpm - 135) * 0.3
    else:
        speed_score = 88 - min(abs(wpm - 135) * 0.55, 36)

    fluency = clamp(88 - filler_rate * 4.5 + min(total_words / 25.0, 6))
    vocabulary = clamp(66 + ttr * 26 + adv_hits * 2.5)
    grammar = clamp(78 + min(len(user_texts) * 2.2, 12) - filler_rate * 1.4)
    clarity = clamp(84 - filler_rate * 3.0 + min(total_words / 35.0, 8))
    pronunciation = clamp(76 + (clarity - 70) * 0.55)
    speaking_speed = clamp(speed_score)

    overall = clamp(
        fluency * 0.20
        + grammar * 0.16
        + vocabulary * 0.16
        + clarity * 0.20
        + pronunciation * 0.14
        + speaking_speed * 0.14
    )

    return {
        "overall_score": overall,
        "fluency_score": fluency,
        "grammar_score": grammar,
        "vocabulary_score": vocabulary,
        "clarity_score": clarity,
        "pronunciation_score": pronunciation,
        "speaking_speed_score": speaking_speed,
        "wpm": wpm,
        "total_words": total_words,
        "filler_word_count": total_fillers,
        "filler_breakdown": dict(filler_counter),
    }

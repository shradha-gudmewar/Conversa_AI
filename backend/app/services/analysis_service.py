from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.analysis import SessionAnalysis, SessionFeedbackItem
from app.models.session import PracticeSession, SessionMessage
from app.providers.openai_client import openai_provider
from app.services.group_orchestrator import compute_gd_metrics
from app.services.prompts import EVALUATION_SYSTEM_PROMPT
from app.utils.text_metrics import compute_heuristic_scores, score_tier_label


async def generate_session_analysis(
    db: AsyncSession,
    session_obj: PracticeSession,
    actual_duration_sec: int,
) -> SessionAnalysis:
    existing = await db.scalar(
        select(SessionAnalysis)
        .options(selectinload(SessionAnalysis.feedback_items))
        .where(SessionAnalysis.session_id == session_obj.id)
    )
    if existing:
        return existing

    # Gather transcript turns & real STT confidence values
    msgs_result = await db.scalars(
        select(SessionMessage)
        .options(selectinload(SessionMessage.participant))
        .where(SessionMessage.session_id == session_obj.id)
        .order_by(SessionMessage.sequence_num)
    )
    messages = list(msgs_result)
    user_msgs = [m for m in messages if m.participant and m.participant.is_human]
    user_texts = [m.content for m in user_msgs]
    real_confidences = [m.confidence_score for m in user_msgs if m.confidence_score is not None]

    # Deterministic, rule-based metrics (never random)
    metrics = compute_heuristic_scores(user_texts, actual_duration_sec)
    is_incomplete = metrics["total_words"] < 3

    # Honest pronunciation assessment: only populated from real audio confidence
    if real_confidences:
        avg_conf = sum(real_confidences) / len(real_confidences)
        metrics["pronunciation_score"] = int(round(max(40, min(99, avg_conf * 100))))
        pronunciation_available = True
        pronunciation_note = (
            f"Derived from {len(real_confidences)} measured speech-to-text audio confidence sample(s)."
        )
    else:
        metrics["pronunciation_score"] = 0
        pronunciation_available = False
        pronunciation_note = (
            "Not measured — live Deepgram audio confidence is required for pronunciation assessment."
        )

    # Recompute overall score using only measured dimensions (consistent rule)
    if is_incomplete:
        metrics["overall_score"] = 0
        score_tier = "Incomplete Session"
    elif pronunciation_available:
        metrics["overall_score"] = int(
            round(
                metrics["fluency_score"] * 0.20
                + metrics["grammar_score"] * 0.16
                + metrics["vocabulary_score"] * 0.16
                + metrics["clarity_score"] * 0.20
                + metrics["pronunciation_score"] * 0.14
                + metrics["speaking_speed_score"] * 0.14
            )
        )
        score_tier = score_tier_label(metrics["overall_score"])
    else:
        metrics["overall_score"] = int(
            round(
                metrics["fluency_score"] * 0.24
                + metrics["grammar_score"] * 0.20
                + metrics["vocabulary_score"] * 0.18
                + metrics["clarity_score"] * 0.22
                + metrics["speaking_speed_score"] * 0.16
            )
        )
        score_tier = score_tier_label(metrics["overall_score"])

    strengths: list[dict[str, str]] = []
    improvements: list[dict[str, str]] = []
    suggestions: list[dict[str, str]] = []
    summary_text = ""
    next_rec = ""

    # Upgrade qualitative coaching via OpenAI JSON evaluation when configured and enough speech exists
    if openai_provider.is_configured and not is_incomplete:
        transcript_text = "\n".join(
            f"{m.participant.display_name}: {m.content}" for m in messages if m.participant
        )
        llm_eval = await openai_provider.complete_json(
            system_prompt=EVALUATION_SYSTEM_PROMPT,
            user_prompt=(
                f"Session mode: {session_obj.title}\n"
                f"Topic: {session_obj.topic}\n"
                f"Measured WPM: {metrics['wpm']}\n"
                f"Filler words detected: {metrics['filler_breakdown']}\n\n"
                f"Transcript:\n{transcript_text}"
            ),
        )
        if llm_eval:
            for key in (
                "fluency_score",
                "grammar_score",
                "vocabulary_score",
                "clarity_score",
                "speaking_speed_score",
            ):
                if isinstance(llm_eval.get(key), (int, float)):
                    metrics[key] = int(max(40, min(98, round(llm_eval[key]))))
            summary_text = str(llm_eval.get("summary_text") or "")
            next_rec = str(llm_eval.get("next_session_recommendation") or "")
            strengths = list(llm_eval.get("strengths") or [])[:3]
            improvements = list(llm_eval.get("improvements") or [])[:3]

    if is_incomplete:
        summary_text = (
            "This session ended before enough spoken responses were recorded to compute a full evaluation. "
            "Try speaking at least 2–3 short turns next time to unlock detailed coaching insights."
        )
        strengths = [
            {
                "category": "habit",
                "title": "Showed up to practice",
                "detail": "Starting a session is the hardest step — try completing a 2-minute dialogue next.",
            }
        ]
        improvements = [
            {
                "category": "participation",
                "title": "Complete more speaking turns",
                "detail": "Record at least 2 full sentences so Conversa AI can assess clarity, pace, and vocabulary.",
            }
        ]
        suggestions = [
            {
                "category": "next_step",
                "title": "Start with a 2-minute Daily Conversation",
                "detail": "Pick a familiar topic and aim for 3 short answers of 15–20 seconds each.",
            }
        ]
        next_rec = "Launch a quick 2-minute session and speak at least 3 turns to generate your full scorecard."
    else:
        if not strengths:
            strengths = [
                {
                    "category": "clarity",
                    "title": "Clear expression",
                    "detail": "Your responses stayed focused on the topic and easy to follow.",
                },
                {
                    "category": "fluency",
                    "title": "Consistent participation",
                    "detail": f"You contributed {len(user_texts)} turn(s) totaling {metrics['total_words']} words.",
                },
                {
                    "category": "pacing",
                    "title": "Measured speaking rhythm",
                    "detail": f"Observed pace averaged {metrics['wpm']} WPM across your recorded session.",
                },
            ]
        if not improvements:
            if metrics["filler_word_count"] > 0:
                top_filler = max(metrics["filler_breakdown"], key=metrics["filler_breakdown"].get)
                improvements.append({
                    "category": "fillers",
                    "title": f"Reduce filler word \"{top_filler}\"",
                    "detail": "Swap fillers for a calm one-second pause before key thoughts.",
                })
            else:
                improvements.append({
                    "category": "vocabulary",
                    "title": "Expand expressive phrasing",
                    "detail": "Try replacing generic adjectives with precise, context-specific words.",
                })
            improvements.extend([
                {
                    "category": "grammar",
                    "title": "Vary sentence structure",
                    "detail": "Blend compound and complex sentences using connectors like \"although\" and \"therefore\".",
                },
                {
                    "category": "structure",
                    "title": "Support ideas with examples",
                    "detail": "Use the Point → Reason → Example pattern to make arguments stick.",
                },
            ])

        suggestions = [
            {
                "category": "pacing",
                "title": "Practice deliberate pausing",
                "detail": "Pause silently between ideas to keep your pace steady around 125–150 WPM.",
            },
            {
                "category": "fillers",
                "title": "Track your top filler phrase",
                "detail": (
                    f"Focus on eliminating \"{max(metrics['filler_breakdown'], key=metrics['filler_breakdown'].get)}\" during your next session."
                    if metrics["filler_word_count"] > 0
                    else "Maintain your filler-free delivery on tougher debate or interview prompts."
                ),
            },
            {
                "category": "structure",
                "title": "Use a 3-part response outline",
                "detail": "Open with your main point, add one concise example, and finish with a clear takeaway.",
            },
        ]

        if not summary_text:
            summary_text = (
                f"{score_tier} You spoke {metrics['total_words']} words at roughly {metrics['wpm']} WPM "
                f"with {metrics['filler_word_count']} detected filler word(s). "
                "Keep practicing regularly to build lasting fluency."
            )
        if not next_rec:
            next_rec = (
                "Try a 10-minute Group Discussion or Debate next to practice clear, concise turn-taking."
            )

    score_explanations = {
        "overall": (
            "Weighted average of measured communication dimensions."
            if not is_incomplete
            else "Incomplete session — fewer than 3 spoken words were captured."
        ),
        "grammar": f"Based on deterministic grammar & structure checks across {len(user_texts)} student turn(s).",
        "fluency": f"Derived from filler-word ratio ({metrics['filler_word_count']} fillers / {metrics['total_words']} words) and continuity.",
        "vocabulary": "Measured using lexical diversity (unique words / total words) and precise phrasing.",
        "clarity": "Reflects concise sentence structure, low hesitation, and topic focus.",
        "pronunciation": pronunciation_note,
        "speaking_speed": f"Compares your measured {metrics['wpm']} WPM against the 120–150 WPM conversational target.",
    }

    raw_metrics: dict = {
        "turn_count": len(user_texts),
        "duration_sec": actual_duration_sec,
        "is_incomplete": is_incomplete,
        "pronunciation_assessment": {
            "available": pronunciation_available,
            "score": metrics["pronunciation_score"] if pronunciation_available else None,
            "note": pronunciation_note,
        },
        "score_explanations": score_explanations,
    }
    if session_obj.mode and session_obj.mode.slug == "group_discussion":
        raw_metrics["gd_metrics"] = compute_gd_metrics(
            topic=session_obj.topic,
            user_texts=user_texts,
            all_turn_count=len(messages),
            core_scores=metrics,
        )

    analysis = SessionAnalysis(
        session_id=session_obj.id,
        overall_score=metrics["overall_score"],
        score_tier=score_tier,
        fluency_score=metrics["fluency_score"],
        grammar_score=metrics["grammar_score"],
        vocabulary_score=metrics["vocabulary_score"],
        clarity_score=metrics["clarity_score"],
        pronunciation_score=metrics["pronunciation_score"],
        speaking_speed_score=metrics["speaking_speed_score"],
        wpm=metrics["wpm"],
        total_words=metrics["total_words"],
        filler_word_count=metrics["filler_word_count"],
        filler_breakdown_json=metrics["filler_breakdown"],
        summary_text=summary_text,
        next_session_recommendation=next_rec,
        raw_metrics_json=raw_metrics,
    )
    db.add(analysis)
    await db.flush()

    for idx, item in enumerate(strengths, start=1):
        db.add(
            SessionFeedbackItem(
                analysis_id=analysis.id,
                item_type="strength",
                category=item.get("category", "general"),
                title=item.get("title", "Clear communication"),
                detail=item.get("detail", ""),
                priority=idx,
            )
        )
    for idx, item in enumerate(improvements, start=1):
        db.add(
            SessionFeedbackItem(
                analysis_id=analysis.id,
                item_type="improvement",
                category=item.get("category", "general"),
                title=item.get("title", "Refine delivery"),
                detail=item.get("detail", ""),
                priority=idx,
            )
        )
    for idx, item in enumerate(suggestions, start=1):
        db.add(
            SessionFeedbackItem(
                analysis_id=analysis.id,
                item_type="tip",
                category=item.get("category", "suggestion"),
                title=item.get("title", "Next step"),
                detail=item.get("detail", ""),
                priority=idx,
            )
        )

    return analysis

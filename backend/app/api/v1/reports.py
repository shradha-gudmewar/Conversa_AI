from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.models.analysis import SessionAnalysis
from app.models.session import PracticeSession
from app.models.user import User
from app.schemas.domain import (
    FeedbackItemResponse,
    SessionMessageResponse,
    SessionReportListItem,
    SessionReportResponse,
)
from app.utils.pdf_builder import build_session_report_pdf

router = APIRouter(prefix="/reports", tags=["Session Reports"])


async def _load_report(db: AsyncSession, session_id: str, user_id: str) -> SessionReportResponse:
    analysis = await db.scalar(
        select(SessionAnalysis)
        .options(
            selectinload(SessionAnalysis.feedback_items),
            selectinload(SessionAnalysis.session).selectinload(PracticeSession.mode),
            selectinload(SessionAnalysis.session).selectinload(PracticeSession.user),
            selectinload(SessionAnalysis.session).selectinload(PracticeSession.participants),
            selectinload(SessionAnalysis.session).selectinload(PracticeSession.messages),
        )
        .join(PracticeSession, PracticeSession.id == SessionAnalysis.session_id)
        .where(
            SessionAnalysis.session_id == session_id,
            PracticeSession.user_id == user_id,
        )
    )
    if not analysis:
        raise NotFoundError("Session report not found.")

    s = analysis.session
    pmap = {p.id: p for p in s.participants}
    strengths = [
        FeedbackItemResponse.model_validate(i)
        for i in analysis.feedback_items
        if i.item_type == "strength"
    ]
    improvements = [
        FeedbackItemResponse.model_validate(i)
        for i in analysis.feedback_items
        if i.item_type == "improvement"
    ]
    tips = [
        FeedbackItemResponse.model_validate(i)
        for i in analysis.feedback_items
        if i.item_type == "tip"
    ]
    transcript = [
        SessionMessageResponse(
            id=m.id,
            sequence_num=m.sequence_num,
            participant_id=m.participant_id,
            participant_key=pmap[m.participant_id].participant_key if m.participant_id in pmap else "unknown",
            display_name=pmap[m.participant_id].display_name if m.participant_id in pmap else "Speaker",
            is_human=pmap[m.participant_id].is_human if m.participant_id in pmap else False,
            content=m.content,
            word_count=m.word_count,
            duration_ms=m.duration_ms,
            confidence_score=m.confidence_score,
            filler_words_json=m.filler_words_json or {},
            instant_feedback_json=m.instant_feedback_json,
            created_at=m.created_at,
        )
        for m in s.messages
    ]

    raw = analysis.raw_metrics_json or {}
    pron = raw.get("pronunciation_assessment") or {}
    return SessionReportResponse(
        session_id=s.id,
        student_name=s.user.full_name if s.user else "",
        student_email=s.user.email if s.user else "",
        title=s.title,
        mode_slug=s.mode.slug,
        mode_name=s.mode.name,
        topic=s.topic,
        difficulty=s.difficulty,
        actual_duration_sec=s.actual_duration_sec,
        completed_at=analysis.analyzed_at,
        overall_score=analysis.overall_score,
        score_tier=analysis.score_tier,
        is_incomplete=bool(raw.get("is_incomplete")),
        fluency_score=analysis.fluency_score,
        grammar_score=analysis.grammar_score,
        vocabulary_score=analysis.vocabulary_score,
        clarity_score=analysis.clarity_score,
        pronunciation_score=analysis.pronunciation_score,
        pronunciation_available=bool(pron.get("available")),
        pronunciation_note=str(pron.get("note") or ""),
        speaking_speed_score=analysis.speaking_speed_score,
        wpm=analysis.wpm,
        total_words=analysis.total_words,
        filler_word_count=analysis.filler_word_count,
        filler_breakdown=analysis.filler_breakdown_json or {},
        summary_text=analysis.summary_text,
        next_session_recommendation=analysis.next_session_recommendation,
        score_explanations=raw.get("score_explanations") or {},
        strengths=strengths,
        improvements=improvements,
        tips=tips,
        transcript=transcript,
        gd_metrics=raw.get("gd_metrics"),
    )


@router.get("", response_model=list[SessionReportListItem])
async def list_reports(
    limit: int = Query(default=30, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[SessionReportListItem]:
    analyses = await db.scalars(
        select(SessionAnalysis)
        .options(selectinload(SessionAnalysis.session).selectinload(PracticeSession.mode))
        .join(PracticeSession, PracticeSession.id == SessionAnalysis.session_id)
        .where(PracticeSession.user_id == current_user.id)
        .order_by(SessionAnalysis.analyzed_at.desc())
        .limit(limit)
    )
    return [
        SessionReportListItem(
            session_id=a.session_id,
            title=a.session.title,
            mode_slug=a.session.mode.slug,
            mode_name=a.session.mode.name,
            overall_score=a.overall_score,
            score_tier=a.score_tier,
            wpm=a.wpm,
            filler_word_count=a.filler_word_count,
            actual_duration_sec=a.session.actual_duration_sec,
            completed_at=a.analyzed_at,
        )
        for a in analyses
    ]


@router.get("/{session_id}", response_model=SessionReportResponse)
async def get_report(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SessionReportResponse:
    return await _load_report(db, session_id, current_user.id)


@router.get("/{session_id}/pdf")
async def download_report_pdf(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Response:
    report = await _load_report(db, session_id, current_user.id)
    pdf_bytes = build_session_report_pdf(report.model_dump())
    filename = f"conversa-ai-report-{session_id[:8]}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

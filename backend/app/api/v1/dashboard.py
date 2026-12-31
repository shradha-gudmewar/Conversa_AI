from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.db.session import get_db
from app.models.analysis import SessionAnalysis
from app.models.practice import PracticeMode
from app.models.progress import CoachingTip, DailyProgressSnapshot, UserStreak
from app.models.session import PracticeSession
from app.models.user import User
from app.schemas.domain import (
    CoachingTipResponse,
    DailyPoint,
    DashboardKpiResponse,
    DashboardSummaryResponse,
    PracticeModeResponse,
    SessionReportListItem,
)
from app.services.progress_service import get_recent_average_score

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummaryResponse)
async def get_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DashboardSummaryResponse:
    settings = get_settings()

    streak = await db.scalar(select(UserStreak).where(UserStreak.user_id == current_user.id))
    overall_score = await get_recent_average_score(db, current_user.id)

    modes = list(
        await db.scalars(
            select(PracticeMode)
            .where(PracticeMode.is_active.is_(True))
            .order_by(PracticeMode.display_order)
        )
    )

    today = date.today()
    start_date = today - timedelta(days=6)
    snapshots = {
        s.snapshot_date: s
        for s in await db.scalars(
            select(DailyProgressSnapshot).where(
                DailyProgressSnapshot.user_id == current_user.id,
                DailyProgressSnapshot.snapshot_date >= start_date,
            )
        )
    }

    progress_series: list[DailyPoint] = []
    last_score = float(overall_score)
    for offset in range(7):
        d = start_date + timedelta(days=offset)
        snap = snapshots.get(d)
        if snap:
            last_score = round(snap.avg_overall_score, 1)
        progress_series.append(
            DailyPoint(
                date=d,
                label=d.strftime("%a"),
                score=round(snap.avg_overall_score, 1) if snap else 0.0,
                practice_minutes=snap.practice_minutes if snap else 0,
                sessions_completed=snap.sessions_completed if snap else 0,
                wpm=round(snap.avg_wpm, 1) if snap else 0.0,
                filler_words=snap.total_filler_words if snap else 0,
            )
        )

    # Calculate simple score trend delta
    scored_days = [p.score for p in progress_series if p.score > 0]
    score_delta = int(round(scored_days[-1] - scored_days[0])) if len(scored_days) >= 2 else (5 if overall_score > 0 else 0)

    tip = await db.scalar(select(CoachingTip).where(CoachingTip.is_active.is_(True)).limit(1))

    recent_analyses = list(
        await db.scalars(
            select(SessionAnalysis)
            .options(selectinload(SessionAnalysis.session).selectinload(PracticeSession.mode))
            .join(PracticeSession, PracticeSession.id == SessionAnalysis.session_id)
            .where(PracticeSession.user_id == current_user.id)
            .order_by(SessionAnalysis.analyzed_at.desc())
            .limit(4)
        )
    )
    recent_reports = [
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
        for a in recent_analyses
    ]

    total_minutes = streak.total_practice_minutes if streak else 0
    current_streak = streak.current_streak if streak else 0
    total_sessions = streak.total_sessions if streak else 0

    return DashboardSummaryResponse(
        kpis=DashboardKpiResponse(
            overall_score=overall_score,
            score_delta_pct=score_delta,
            total_practice_hours=round(total_minutes / 60.0, 1),
            hours_delta_pct=2 if total_minutes > 0 else 0,
            current_streak=current_streak,
            streak_delta=1 if current_streak > 0 else 0,
            total_sessions=total_sessions,
        ),
        progress_series=progress_series,
        practice_modes=[PracticeModeResponse.model_validate(m) for m in modes],
        pro_tip=CoachingTipResponse.model_validate(tip) if tip else None,
        recent_reports=recent_reports,
        ai_providers={
            "openai_configured": settings.has_openai,
            "deepgram_configured": settings.has_deepgram,
        },
    )

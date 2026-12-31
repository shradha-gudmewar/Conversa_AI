from datetime import date, timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.analysis import SessionAnalysis
from app.models.progress import DailyProgressSnapshot, UserStreak
from app.models.session import PracticeSession
from app.models.user import User
from app.schemas.domain import DailyPoint, ProgressOverviewResponse, SkillAverage
from app.services.progress_service import get_recent_average_score

router = APIRouter(prefix="/progress", tags=["Progress Tracking"])


@router.get("/overview", response_model=ProgressOverviewResponse)
async def get_progress_overview(
    range_days: int = Query(default=7, ge=7, le=90),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ProgressOverviewResponse:
    streak = await db.scalar(select(UserStreak).where(UserStreak.user_id == current_user.id))
    today = date.today()
    start = today - timedelta(days=range_days - 1)

    rows = list(
        await db.scalars(
            select(DailyProgressSnapshot)
            .where(
                DailyProgressSnapshot.user_id == current_user.id,
                DailyProgressSnapshot.snapshot_date >= start,
            )
            .order_by(DailyProgressSnapshot.snapshot_date)
        )
    )
    by_date = {r.snapshot_date: r for r in rows}
    trend: list[DailyPoint] = []
    for offset in range(range_days):
        d = start + timedelta(days=offset)
        s = by_date.get(d)
        label = d.strftime("%a") if range_days <= 7 else d.strftime("%b %d")
        trend.append(
            DailyPoint(
                date=d,
                label=label,
                score=round(s.avg_overall_score, 1) if s else 0.0,
                practice_minutes=s.practice_minutes if s else 0,
                sessions_completed=s.sessions_completed if s else 0,
                wpm=round(s.avg_wpm, 1) if s else 0.0,
                filler_words=s.total_filler_words if s else 0,
            )
        )

    def avg_col(attr: str) -> float:
        return round(sum(getattr(r, attr) for r in rows) / len(rows), 1) if rows else 0.0

    # Active dates for 30-day streak calendar
    cal_rows = list(
        await db.scalars(
            select(DailyProgressSnapshot.snapshot_date).where(
                DailyProgressSnapshot.user_id == current_user.id,
                DailyProgressSnapshot.snapshot_date >= today - timedelta(days=29),
            )
        )
    )

    total_sessions = streak.total_sessions if streak else 0
    longest_streak = streak.longest_streak if streak else 0
    avg_score = float(await get_recent_average_score(db, current_user.id))

    milestones = [
        {"title": "First Conversation", "achieved": total_sessions >= 1, "target": "1 session"},
        {"title": "3-Day Momentum", "achieved": longest_streak >= 3, "target": "3-day streak"},
        {"title": "Consistent Speaker", "achieved": total_sessions >= 5, "target": "5 sessions"},
        {"title": "Week Warrior", "achieved": longest_streak >= 7, "target": "7-day streak"},
        {"title": "Confident Voice", "achieved": avg_score >= 80, "target": "80+ avg score"},
    ]

    # Build real Performance Comparison: recent half of sessions vs earlier half
    all_reports = list(
        await db.scalars(
            select(SessionAnalysis)
            .join(PracticeSession, PracticeSession.id == SessionAnalysis.session_id)
            .where(PracticeSession.user_id == current_user.id)
            .order_by(SessionAnalysis.analyzed_at.desc())
            .limit(20)
        )
    )
    split_idx = max(1, len(all_reports) // 2) if all_reports else 0
    recent_slice = all_reports[:split_idx]
    prev_slice = all_reports[split_idx:] if len(all_reports) > 1 else all_reports

    def _avg(items: list[SessionAnalysis], attr: str) -> float:
        return round(sum(getattr(x, attr) for x in items) / len(items), 1) if items else 0.0

    performance_comparison = [
        {"skill": "Fluency", "recent": _avg(recent_slice, "fluency_score"), "previous": _avg(prev_slice, "fluency_score")},
        {"skill": "Grammar", "recent": _avg(recent_slice, "grammar_score"), "previous": _avg(prev_slice, "grammar_score")},
        {"skill": "Vocabulary", "recent": _avg(recent_slice, "vocabulary_score"), "previous": _avg(prev_slice, "vocabulary_score")},
        {"skill": "Clarity", "recent": _avg(recent_slice, "clarity_score"), "previous": _avg(prev_slice, "clarity_score")},
        {"skill": "Speed", "recent": _avg(recent_slice, "speaking_speed_score"), "previous": _avg(prev_slice, "speaking_speed_score")},
    ]

    return ProgressOverviewResponse(
        range_days=range_days,
        trend=trend,
        skill_radar=[
            SkillAverage(skill="Fluency", score=avg_col("avg_fluency")),
            SkillAverage(skill="Grammar", score=avg_col("avg_grammar")),
            SkillAverage(skill="Vocabulary", score=avg_col("avg_vocabulary")),
            SkillAverage(skill="Clarity", score=avg_col("avg_clarity")),
            SkillAverage(skill="Pronunciation", score=avg_col("avg_pronunciation")),
            SkillAverage(skill="Pace", score=avg_col("avg_speaking_speed")),
        ],
        current_streak=streak.current_streak if streak else 0,
        longest_streak=longest_streak,
        total_practice_minutes=streak.total_practice_minutes if streak else 0,
        total_sessions=total_sessions,
        avg_score=avg_score,
        avg_wpm=avg_col("avg_wpm"),
        active_dates=[d.isoformat() for d in cal_rows],
        milestones=milestones,
        performance_comparison=performance_comparison,
    )

from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.analysis import SessionAnalysis
from app.models.progress import DailyProgressSnapshot, Notification, UserStreak
from app.models.session import PracticeSession


async def record_session_progress(
    db: AsyncSession,
    user_id: str,
    session_duration_sec: int,
    analysis: SessionAnalysis,
    practice_date: date | None = None,
) -> None:
    target_date = practice_date or date.today()
    minutes = max(1, int(round(session_duration_sec / 60.0)))

    # 1. Update DailyProgressSnapshot
    snapshot = await db.scalar(
        select(DailyProgressSnapshot).where(
            DailyProgressSnapshot.user_id == user_id,
            DailyProgressSnapshot.snapshot_date == target_date,
        )
    )
    if not snapshot:
        snapshot = DailyProgressSnapshot(
            user_id=user_id,
            snapshot_date=target_date,
            sessions_completed=1,
            practice_minutes=minutes,
            avg_overall_score=float(analysis.overall_score),
            avg_fluency=float(analysis.fluency_score),
            avg_grammar=float(analysis.grammar_score),
            avg_vocabulary=float(analysis.vocabulary_score),
            avg_clarity=float(analysis.clarity_score),
            avg_pronunciation=float(analysis.pronunciation_score),
            avg_speaking_speed=float(analysis.speaking_speed_score),
            avg_wpm=float(analysis.wpm),
            total_filler_words=analysis.filler_word_count,
        )
        db.add(snapshot)
    else:
        n = snapshot.sessions_completed
        new_n = n + 1
        snapshot.avg_overall_score = round((snapshot.avg_overall_score * n + analysis.overall_score) / new_n, 2)
        snapshot.avg_fluency = round((snapshot.avg_fluency * n + analysis.fluency_score) / new_n, 2)
        snapshot.avg_grammar = round((snapshot.avg_grammar * n + analysis.grammar_score) / new_n, 2)
        snapshot.avg_vocabulary = round((snapshot.avg_vocabulary * n + analysis.vocabulary_score) / new_n, 2)
        snapshot.avg_clarity = round((snapshot.avg_clarity * n + analysis.clarity_score) / new_n, 2)
        snapshot.avg_pronunciation = round((snapshot.avg_pronunciation * n + analysis.pronunciation_score) / new_n, 2)
        snapshot.avg_speaking_speed = round((snapshot.avg_speaking_speed * n + analysis.speaking_speed_score) / new_n, 2)
        snapshot.avg_wpm = round((snapshot.avg_wpm * n + analysis.wpm) / new_n, 2)
        snapshot.sessions_completed = new_n
        snapshot.practice_minutes += minutes
        snapshot.total_filler_words += analysis.filler_word_count

    # 2. Update UserStreak
    streak = await db.scalar(select(UserStreak).where(UserStreak.user_id == user_id))
    if not streak:
        streak = UserStreak(
            user_id=user_id,
            current_streak=1,
            longest_streak=1,
            total_practice_minutes=minutes,
            total_sessions=1,
            last_practice_date=target_date,
        )
        db.add(streak)
    else:
        if streak.last_practice_date is None:
            streak.current_streak = 1
        elif streak.last_practice_date == target_date:
            pass
        elif streak.last_practice_date == target_date - timedelta(days=1):
            streak.current_streak += 1
        else:
            streak.current_streak = 1
        streak.longest_streak = max(streak.longest_streak, streak.current_streak)
        streak.total_practice_minutes += minutes
        streak.total_sessions += 1
        streak.last_practice_date = target_date

    # 3. Create report-ready notification
    db.add(
        Notification(
            user_id=user_id,
            type="report_ready",
            title="Session Report Ready",
            body=f"You scored {analysis.overall_score}/100 ({analysis.score_tier}). Tap to review your feedback.",
            action_url=f"/reports/{analysis.session_id}",
        )
    )


async def get_recent_average_score(db: AsyncSession, user_id: str) -> int:
    avg_val = await db.scalar(
        select(func.avg(SessionAnalysis.overall_score))
        .join(PracticeSession, PracticeSession.id == SessionAnalysis.session_id)
        .where(PracticeSession.user_id == user_id)
    )
    return int(round(avg_val)) if avg_val is not None else 0

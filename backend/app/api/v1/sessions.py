from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.exceptions import NotFoundError
from app.db.base import utc_now
from app.db.session import get_db
from app.models.practice import PracticeMode
from app.models.session import PracticeSession
from app.models.user import User, UserSettings
from app.schemas.domain import (
    CreateSessionRequest,
    EndSessionRequest,
    PracticeSessionDetailResponse,
    PracticeSessionResponse,
    SubmitTurnRequest,
)
from app.services.analysis_service import generate_session_analysis
from app.services.conversation_orchestrator import save_message, stream_ai_turn
from app.services.progress_service import record_session_progress
from app.services.session_service import (
    create_practice_session,
    load_session_for_user,
    serialize_session,
)

router = APIRouter(prefix="/sessions", tags=["Sessions"])


@router.post("", response_model=PracticeSessionDetailResponse, status_code=201)
async def create_session(
    payload: CreateSessionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PracticeSessionDetailResponse:
    session_obj = await create_practice_session(
        db=db,
        user_id=current_user.id,
        mode_slug=payload.mode_slug,
        title=payload.title,
        topic=payload.topic,
        gd_topic_id=payload.gd_topic_id,
        difficulty=payload.difficulty,
        target_duration_sec=payload.target_duration_sec,
    )
    return PracticeSessionDetailResponse(**serialize_session(session_obj, include_messages=True))


@router.get("", response_model=list[PracticeSessionResponse])
async def list_sessions(
    mode: str | None = Query(default=None),
    status: str | None = Query(default=None),
    limit: int = Query(default=25, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[PracticeSessionResponse]:
    stmt = (
        select(PracticeSession)
        .options(
            selectinload(PracticeSession.mode),
            selectinload(PracticeSession.gd_topic),
            selectinload(PracticeSession.participants),
            selectinload(PracticeSession.interview_config),
            selectinload(PracticeSession.analysis),
        )
        .where(PracticeSession.user_id == current_user.id)
        .order_by(PracticeSession.created_at.desc())
        .limit(limit)
    )
    if mode:
        stmt = stmt.join(PracticeMode).where(PracticeMode.slug == mode)
    if status:
        stmt = stmt.where(PracticeSession.status == status)
    rows = await db.scalars(stmt)
    return [PracticeSessionResponse(**serialize_session(s)) for s in rows]


@router.get("/{session_id}", response_model=PracticeSessionDetailResponse)
async def get_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PracticeSessionDetailResponse:
    session_obj = await load_session_for_user(db, session_id, current_user.id)
    return PracticeSessionDetailResponse(**serialize_session(session_obj, include_messages=True))


@router.post("/{session_id}/turns")
async def submit_turn_http(
    session_id: str,
    payload: SubmitTurnRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """REST fallback for submitting a spoken/typed turn (mirrors WebSocket flow)."""
    session_obj = await load_session_for_user(db, session_id, current_user.id)
    human = next((p for p in session_obj.participants if p.is_human), None)
    if not human:
        raise NotFoundError("Human participant not found for session.")

    user_msg = await save_message(
        db,
        session_id=session_obj.id,
        participant=human,
        content=payload.text,
        duration_ms=payload.duration_ms,
    )

    ai_speakers = [p for p in session_obj.participants if not p.is_human]
    if session_obj.mode.slug == "group_discussion" and len(ai_speakers) >= 2:
        # Rotate between AI Moderator, Supporter, Opponent based on message count
        turn_idx = user_msg.sequence_num % len(ai_speakers)
        speaker = ai_speakers[turn_idx]
    else:
        speaker = ai_speakers[0]

    user_settings = await db.scalar(
        select(UserSettings).where(UserSettings.user_id == current_user.id)
    )
    chunks: list[str] = []
    async for chunk in stream_ai_turn(db, session_obj, speaker, payload.text, user_settings):
        chunks.append(chunk)
    ai_text = "".join(chunks).strip()
    ai_msg = await save_message(db, session_id=session_obj.id, participant=speaker, content=ai_text)

    return {
        "user_message": {
            "id": user_msg.id,
            "sequence_num": user_msg.sequence_num,
            "participant_key": human.participant_key,
            "display_name": human.display_name,
            "is_human": True,
            "content": user_msg.content,
            "instant_feedback_json": user_msg.instant_feedback_json,
            "filler_words_json": user_msg.filler_words_json,
            "created_at": user_msg.created_at,
        },
        "ai_message": {
            "id": ai_msg.id,
            "sequence_num": ai_msg.sequence_num,
            "participant_key": speaker.participant_key,
            "display_name": speaker.display_name,
            "is_human": False,
            "content": ai_msg.content,
            "created_at": ai_msg.created_at,
        },
        "interview_question_index": (
            session_obj.interview_config.current_question_index
            if session_obj.interview_config
            else None
        ),
    }


@router.post("/{session_id}/end")
async def end_session(
    session_id: str,
    payload: EndSessionRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    session_obj = await load_session_for_user(db, session_id, current_user.id)
    now = utc_now()
    elapsed = payload.actual_duration_sec if (payload and payload.actual_duration_sec is not None) else None
    if elapsed is None:
        if session_obj.started_at:
            started = session_obj.started_at
            if started.tzinfo is None:
                from datetime import timezone
                started = started.replace(tzinfo=timezone.utc)
            elapsed = max(60, int((now - started).total_seconds()))
        else:
            elapsed = 180

    already_completed = session_obj.status == "completed"
    session_obj.status = "completed"
    session_obj.ended_at = session_obj.ended_at or now
    session_obj.actual_duration_sec = max(elapsed, session_obj.actual_duration_sec or 0)

    analysis = await generate_session_analysis(db, session_obj, session_obj.actual_duration_sec)
    if not already_completed:
        await record_session_progress(db, current_user.id, session_obj.actual_duration_sec, analysis)

    await db.commit()
    return {
        "session_id": session_obj.id,
        "status": "completed",
        "report_ready": True,
        "overall_score": analysis.overall_score,
        "score_tier": analysis.score_tier,
    }


@router.delete("/{session_id}")
async def delete_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    session_obj = await load_session_for_user(db, session_id, current_user.id)
    await db.delete(session_obj)
    await db.commit()
    return {"message": "Session deleted successfully."}

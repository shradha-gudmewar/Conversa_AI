from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.exceptions import NotFoundError
from app.db.base import utc_now
from app.db.session import get_db
from app.models.practice import GroupDiscussionTopic
from app.models.user import User
from app.providers.openai_client import openai_provider
from app.schemas.domain import (
    EndSessionRequest,
    GroupDiscussionTopicResponse,
    PracticeSessionDetailResponse,
    SubmitTurnRequest,
)
from app.services.analysis_service import generate_session_analysis
from app.services.conversation_orchestrator import save_message
from app.services.group_orchestrator import (
    decide_next_gd_speaker,
    generate_gd_speaker_reply,
)
from app.services.progress_service import record_session_progress
from app.services.session_service import (
    create_practice_session,
    load_session_for_user,
    serialize_session,
)

router = APIRouter(prefix="/group-discussions", tags=["Group Discussions"])


class CreateGroupDiscussionRequest(BaseModel):
    gd_topic_id: str | None = None
    topic: str | None = Field(default=None, max_length=500)
    difficulty: str = Field(default="intermediate", pattern="^(beginner|intermediate|advanced)$")
    target_duration_sec: int = Field(default=600, ge=120, le=1800)



@router.get("/topics", response_model=list[GroupDiscussionTopicResponse])
async def list_topics(
    category: str | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[GroupDiscussionTopicResponse]:

    # Step 1: Get only active topics
    stmt = select(GroupDiscussionTopic).where(
        GroupDiscussionTopic.is_active.is_(True)
    )

    # Step 2: Apply category filter
    if category:
        stmt = stmt.where(
            GroupDiscussionTopic.category == category
        )

    # Step 3: Apply difficulty filter
    if difficulty:
        stmt = stmt.where(
            GroupDiscussionTopic.difficulty == difficulty
        )

    # Step 4: Randomly shuffle topics and select maximum 5
    stmt = stmt.order_by(func.random()).limit(5)

    # Step 5: Execute query
    topics = await db.scalars(stmt)

    # Step 6: Convert database objects into API response
    return [
        GroupDiscussionTopicResponse.model_validate(topic)
        for topic in topics
    ]



@router.post("", response_model=PracticeSessionDetailResponse, status_code=201)
async def create_group_discussion(
    payload: CreateGroupDiscussionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PracticeSessionDetailResponse:
    session_obj = await create_practice_session(
        db=db,
        user_id=current_user.id,
        mode_slug="group_discussion",
        title=payload.topic,
        topic=payload.topic,
        gd_topic_id=payload.gd_topic_id,
        difficulty=payload.difficulty,
        target_duration_sec=payload.target_duration_sec,
    )

    # Step 3 of controlled GD flow: when OpenAI is configured, have AI Supporter
    # immediately deliver an opening supporting argument using the single LLM API.
    if openai_provider.is_configured:
        supporter = next(
            (p for p in session_obj.participants if p.participant_key == "ai_supporter"),
            None,
        )
        if supporter:
            opening_arg = await generate_gd_speaker_reply(
                db,
                session_obj,
                supporter,
                stage_label="Opening Supporting Argument (AI Supporter)",
            )
            if opening_arg:
                await save_message(db, session_obj.id, supporter, opening_arg)
                session_obj = await load_session_for_user(db, session_obj.id, current_user.id)

    return PracticeSessionDetailResponse(**serialize_session(session_obj, include_messages=True))


@router.get("/{session_id}", response_model=PracticeSessionDetailResponse)
async def get_group_discussion(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PracticeSessionDetailResponse:
    session_obj = await load_session_for_user(db, session_id, current_user.id)
    return PracticeSessionDetailResponse(**serialize_session(session_obj, include_messages=True))


@router.post("/{session_id}/turns")
async def submit_group_discussion_turn(
    session_id: str,
    payload: SubmitTurnRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    session_obj = await load_session_for_user(db, session_id, current_user.id)
    human = next((p for p in session_obj.participants if p.is_human), None)
    if not human:
        raise NotFoundError("Student participant not found.")

    user_msg = await save_message(
        db, session_obj.id, human, payload.text, duration_ms=payload.duration_ms
    )

    refreshed = await load_session_for_user(db, session_id, current_user.id)
    pmap = {p.id: p for p in refreshed.participants}
    student_turn_count = sum(
        1 for m in refreshed.messages if pmap.get(m.participant_id) and pmap[m.participant_id].is_human
    )

    decision = decide_next_gd_speaker(student_turn_count, payload.text)
    ai_map = {p.participant_key: p for p in refreshed.participants if not p.is_human}
    speaker = ai_map.get(decision.speaker_key) or next(iter(ai_map.values()))

    ai_text = await generate_gd_speaker_reply(
        db, refreshed, speaker, stage_label=decision.stage_label
    )
    ai_msg = await save_message(db, session_obj.id, speaker, ai_text)

    total_turns = len(refreshed.messages) + 1
    share_pct = int(round((student_turn_count / max(total_turns, 1)) * 100))

    return {
        "user_message": {
            "id": user_msg.id,
            "sequence_num": user_msg.sequence_num,
            "participant_key": human.participant_key,
            "display_name": human.display_name,
            "is_human": True,
            "content": user_msg.content,
            "instant_feedback_json": user_msg.instant_feedback_json,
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
        "turn_state": {
            "speaker_key": speaker.participant_key,
            "stage_label": decision.stage_label,
            "is_dynamic": decision.is_dynamic,
            "student_turn_count": student_turn_count,
            "student_turn_share_pct": share_pct,
        },
    }


@router.post("/{session_id}/end")
async def end_group_discussion(
    session_id: str,
    payload: EndSessionRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    session_obj = await load_session_for_user(db, session_id, current_user.id)
    already = session_obj.status == "completed"
    session_obj.status = "completed"
    session_obj.ended_at = session_obj.ended_at or utc_now()
    elapsed = payload.actual_duration_sec if (payload and payload.actual_duration_sec is not None) else 300
    session_obj.actual_duration_sec = max(elapsed, session_obj.actual_duration_sec or 0)
    analysis = await generate_session_analysis(db, session_obj, session_obj.actual_duration_sec)
    if not already:
        await record_session_progress(db, current_user.id, session_obj.actual_duration_sec, analysis)
    await db.commit()
    return {
        "session_id": session_obj.id,
        "status": "completed",
        "report_ready": True,
        "overall_score": analysis.overall_score,
        "score_tier": analysis.score_tier,
        "gd_metrics": (analysis.raw_metrics_json or {}).get("gd_metrics"),
    }

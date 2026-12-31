from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.models.session import SessionMessage, SpeechMetric
from app.models.user import User, UserSettings
from app.services.conversation_orchestrator import save_message, stream_ai_turn
from app.services.session_service import load_session_for_user

router = APIRouter(prefix="/conversations", tags=["Conversations & Speech Metrics"])


class CreateConversationMessageRequest(BaseModel):
    session_id: str
    text: str = Field(min_length=1, max_length=3000)
    duration_ms: int | None = Field(default=None, ge=100, le=300000)
    confidence_score: float | None = Field(default=None, ge=0.0, le=1.0)
    auto_reply: bool = True


@router.get("/{session_id}")
async def list_conversation_messages(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Retrieve ordered conversation transcript and speech metrics for a session."""
    session_obj = await load_session_for_user(db, session_id, current_user.id)
    pmap = {p.id: p for p in session_obj.participants}

    metrics_rows = list(
        await db.scalars(
            select(SpeechMetric)
            .where(SpeechMetric.session_id == session_id)
            .order_by(SpeechMetric.recorded_at)
        )
    )
    return {
        "session_id": session_obj.id,
        "messages": [
            {
                "id": m.id,
                "sequence_num": m.sequence_num,
                "participant_key": pmap[m.participant_id].participant_key if m.participant_id in pmap else "unknown",
                "display_name": pmap[m.participant_id].display_name if m.participant_id in pmap else "Speaker",
                "is_human": pmap[m.participant_id].is_human if m.participant_id in pmap else False,
                "content": m.content,
                "word_count": m.word_count,
                "duration_ms": m.duration_ms,
                "confidence_score": m.confidence_score,
                "filler_words_json": m.filler_words_json or {},
                "instant_feedback_json": m.instant_feedback_json,
                "created_at": m.created_at,
            }
            for m in session_obj.messages
        ],
        "speech_metrics": [
            {
                "id": sm.id,
                "conversation_id": sm.conversation_id,
                "wpm": sm.wpm,
                "word_count": sm.word_count,
                "duration_ms": sm.duration_ms,
                "pause_count": sm.pause_count,
                "filler_word_count": sm.filler_word_count,
                "filler_breakdown_json": sm.filler_breakdown_json,
                "pronunciation_confidence": sm.pronunciation_confidence,
                "clarity_score": sm.clarity_score,
                "lexical_diversity": sm.lexical_diversity,
                "recorded_at": sm.recorded_at,
            }
            for sm in metrics_rows
        ],
    }


@router.post("/messages", status_code=201)
async def save_conversation_message(
    payload: CreateConversationMessageRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Persist a user utterance (+ SpeechMetric) and optionally generate an AI coach reply."""
    session_obj = await load_session_for_user(db, payload.session_id, current_user.id)
    human = next((p for p in session_obj.participants if p.is_human), None)
    if not human:
        raise NotFoundError("Human participant not found for this session.")

    user_msg = await save_message(
        db,
        session_id=session_obj.id,
        participant=human,
        content=payload.text,
        duration_ms=payload.duration_ms,
        confidence=payload.confidence_score,
    )

    ai_payload = None
    if payload.auto_reply:
        ai_speakers = [p for p in session_obj.participants if not p.is_human]
        if ai_speakers:
            speaker = ai_speakers[user_msg.sequence_num % len(ai_speakers)] if len(ai_speakers) > 1 else ai_speakers[0]
            user_settings = await db.scalar(
                select(UserSettings).where(UserSettings.user_id == current_user.id)
            )
            chunks: list[str] = []
            async for chunk in stream_ai_turn(db, session_obj, speaker, payload.text, user_settings):
                chunks.append(chunk)
            ai_msg = await save_message(db, session_obj.id, speaker, "".join(chunks).strip())
            ai_payload = {
                "id": ai_msg.id,
                "sequence_num": ai_msg.sequence_num,
                "participant_key": speaker.participant_key,
                "display_name": speaker.display_name,
                "is_human": False,
                "content": ai_msg.content,
                "created_at": ai_msg.created_at,
            }

    return {
        "user_message": {
            "id": user_msg.id,
            "sequence_num": user_msg.sequence_num,
            "participant_key": human.participant_key,
            "display_name": human.display_name,
            "is_human": True,
            "content": user_msg.content,
            "word_count": user_msg.word_count,
            "filler_words_json": user_msg.filler_words_json,
            "instant_feedback_json": user_msg.instant_feedback_json,
            "created_at": user_msg.created_at,
        },
        "ai_message": ai_payload,
    }


@router.get("/{session_id}/metrics")
async def get_session_speech_metrics(
    session_id: str,
    limit: int = Query(default=100, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    await load_session_for_user(db, session_id, current_user.id)
    rows = await db.scalars(
        select(SpeechMetric)
        .where(SpeechMetric.session_id == session_id)
        .order_by(SpeechMetric.recorded_at)
        .limit(limit)
    )
    return [
        {
            "id": sm.id,
            "conversation_id": sm.conversation_id,
            "wpm": sm.wpm,
            "word_count": sm.word_count,
            "duration_ms": sm.duration_ms,
            "filler_word_count": sm.filler_word_count,
            "filler_breakdown_json": sm.filler_breakdown_json,
            "clarity_score": sm.clarity_score,
            "lexical_diversity": sm.lexical_diversity,
            "recorded_at": sm.recorded_at,
        }
        for sm in rows
    ]


@router.delete("/messages/{message_id}")
async def delete_conversation_message(
    message_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    msg = await db.scalar(select(SessionMessage).where(SessionMessage.id == message_id))
    if not msg:
        raise NotFoundError("Conversation message not found.")
    await load_session_for_user(db, msg.session_id, current_user.id)
    await db.delete(msg)
    await db.commit()
    return {"message": "Conversation entry deleted."}

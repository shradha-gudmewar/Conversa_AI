import asyncio
import json
import logging

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect
from sqlalchemy import select

from app.core.security import consume_ws_ticket
from app.db.base import utc_now
from app.db.session import AsyncSessionLocal
from app.models.session import SessionParticipant
from app.models.user import UserSettings
from app.providers.deepgram_client import DeepgramStreamSession
from app.providers.openai_client import AIProviderError, openai_provider
from app.services.analysis_service import generate_session_analysis
from app.services.conversation_orchestrator import save_message, stream_ai_turn
from app.services.progress_service import record_session_progress
from app.services.session_service import load_session_for_user

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Realtime Voice WebSockets"])


async def _send_json(ws: WebSocket, payload: dict) -> None:
    await ws.send_text(json.dumps(payload, default=str))


async def _send_tts_audio(
    ws: WebSocket,
    speaker: SessionParticipant,
    text: str,
    turn_id: str,
    user_settings: UserSettings | None,
) -> None:
    if not openai_provider.is_configured:
        await _send_json(
            ws,
            {
                "type": "error",
                "code": "tts_not_configured",
                "message": "OpenAI TTS requires OPENAI_API_KEY configured on the backend.",
            },
        )
        return
    try:
        voice = speaker.tts_voice or (user_settings.preferred_voice if user_settings else "alloy")
        speed = user_settings.speech_rate if user_settings else 1.0
        audio_bytes = await openai_provider.synthesize_speech(text, voice=voice, speed=speed)
        if audio_bytes:
            await _send_json(
                ws,
                {
                    "type": "audio_meta",
                    "speaker_key": speaker.participant_key,
                    "format": "mp3",
                    "turn_id": turn_id,
                },
            )
            await ws.send_bytes(audio_bytes)
            await _send_json(
                ws,
                {
                    "type": "audio_turn_end",
                    "speaker_key": speaker.participant_key,
                    "turn_id": turn_id,
                },
            )
    except AIProviderError as exc:
        await _send_json(ws, {"type": "error", "code": exc.code, "message": exc.message})


async def _handle_voice_session(ws: WebSocket, session_id: str, ticket: str) -> None:
    user_id = consume_ws_ticket(ticket, session_id)
    if not user_id:
        await ws.close(code=4401, reason="Invalid or expired WebSocket ticket")
        return

    await ws.accept()
    dg_session: DeepgramStreamSession | None = None
    turn_lock = asyncio.Lock()
    muted = False
    ai_speaker_cursor = 0

    try:
        async with AsyncSessionLocal() as db:
            session_obj = await load_session_for_user(db, session_id, user_id)
            human = next((p for p in session_obj.participants if p.is_human), None)
            ai_speakers = [p for p in session_obj.participants if not p.is_human]
            user_settings = await db.scalar(
                select(UserSettings).where(UserSettings.user_id == user_id)
            )

            await _send_json(
                ws,
                {
                    "type": "session_ready",
                    "session_id": session_obj.id,
                    "mode_slug": session_obj.mode.slug,
                    "state": "listening",
                    "providers": {
                        "openai_configured": openai_provider.is_configured,
                        "deepgram_configured": False,
                    },
                    "participants": [
                        {
                            "participant_key": p.participant_key,
                            "display_name": p.display_name,
                            "role_label": p.role_label,
                            "is_human": p.is_human,
                            "theme_tint": p.theme_tint,
                        }
                        for p in session_obj.participants
                    ],
                },
            )

            # Synthesize and stream opening greeting audio if this is a brand-new conversation
            if openai_provider.is_configured and ai_speakers and len(session_obj.messages) == 1:
                opening = session_obj.messages[0]
                await _send_json(
                    ws,
                    {"type": "state_change", "state": "speaking", "speaker_key": ai_speakers[0].participant_key},
                )
                await _send_tts_audio(ws, ai_speakers[0], opening.content, opening.id, user_settings)
                await _send_json(
                    ws, {"type": "state_change", "state": "listening", "speaker_key": "user"}
                )
            elif not openai_provider.is_configured:
                await _send_json(
                    ws,
                    {
                        "type": "error",
                        "code": "openai_not_configured",
                        "message": "OPENAI_API_KEY is not set in backend/.env. Add your key to enable real AI responses and OpenAI TTS voice.",
                    },
                )

            async def process_user_utterance(
                transcript_text: str,
                duration_ms: int | None = None,
                confidence: float | None = None,
            ) -> None:
                nonlocal ai_speaker_cursor
                clean = transcript_text.strip()
                if not clean or not human or not ai_speakers:
                    return
                async with turn_lock:
                    user_msg = await save_message(
                        db,
                        session_id,
                        human,
                        clean,
                        duration_ms=duration_ms,
                        confidence=confidence,
                    )
                    await _send_json(
                        ws,
                        {
                            "type": "transcript_final",
                            "message_id": user_msg.id,
                            "speaker_key": human.participant_key,
                            "display_name": human.display_name,
                            "is_human": True,
                            "text": user_msg.content,
                            "timestamp": user_msg.created_at.isoformat(),
                        },
                    )
                    if user_msg.instant_feedback_json:
                        await _send_json(
                            ws,
                            {"type": "instant_feedback", "items": user_msg.instant_feedback_json},
                        )

                    speaker: SessionParticipant = ai_speakers[ai_speaker_cursor % len(ai_speakers)]
                    ai_speaker_cursor += 1

                    await _send_json(
                        ws,
                        {
                            "type": "state_change",
                            "state": "thinking",
                            "speaker_key": speaker.participant_key,
                        },
                    )

                    refreshed = await load_session_for_user(db, session_id, user_id)
                    chunks: list[str] = []
                    try:
                        async for chunk in stream_ai_turn(
                            db, refreshed, speaker, clean, user_settings
                        ):
                            chunks.append(chunk)
                            await _send_json(
                                ws,
                                {
                                    "type": "assistant_text_chunk",
                                    "speaker_key": speaker.participant_key,
                                    "display_name": speaker.display_name,
                                    "text": chunk,
                                },
                            )
                    except AIProviderError as exc:
                        await _send_json(
                            ws, {"type": "error", "code": exc.code, "message": exc.message}
                        )
                        await _send_json(
                            ws,
                            {"type": "state_change", "state": "listening", "speaker_key": "user"},
                        )
                        return

                    ai_text = "".join(chunks).strip()
                    if not ai_text:
                        await _send_json(
                            ws,
                            {
                                "type": "error",
                                "code": "empty_ai_response",
                                "message": "OpenAI returned an empty reply. Please try speaking again.",
                            },
                        )
                        await _send_json(
                            ws,
                            {"type": "state_change", "state": "listening", "speaker_key": "user"},
                        )
                        return

                    ai_msg = await save_message(db, session_id, speaker, ai_text)
                    await _send_json(
                        ws,
                        {
                            "type": "transcript_final",
                            "message_id": ai_msg.id,
                            "speaker_key": speaker.participant_key,
                            "display_name": speaker.display_name,
                            "is_human": False,
                            "text": ai_msg.content,
                            "timestamp": ai_msg.created_at.isoformat(),
                        },
                    )

                    if refreshed.interview_config:
                        await _send_json(
                            ws,
                            {
                                "type": "question_update",
                                "index": refreshed.interview_config.current_question_index,
                                "total": refreshed.interview_config.question_count,
                            },
                        )

                    await _send_json(
                        ws,
                        {
                            "type": "state_change",
                            "state": "speaking",
                            "speaker_key": speaker.participant_key,
                        },
                    )
                    await _send_tts_audio(ws, speaker, ai_text, ai_msg.id, user_settings)
                    await _send_json(
                        ws,
                        {"type": "state_change", "state": "listening", "speaker_key": "user"},
                    )

            async def on_deepgram_transcript(
                text: str, is_final: bool, confidence: float | None
            ) -> None:
                if not is_final:
                    await _send_json(
                        ws, {"type": "transcript_interim", "speaker_key": "user", "text": text}
                    )
                else:
                    await process_user_utterance(text, confidence=confidence)

            dg_session = DeepgramStreamSession(on_transcript=on_deepgram_transcript)
            if dg_session.is_configured:
                connected = await dg_session.connect()
                await _send_json(ws, {"type": "stt_status", "connected": connected, "provider": "deepgram"})
                if not connected:
                    await _send_json(
                        ws,
                        {
                            "type": "error",
                            "code": "deepgram_connection_failed",
                            "message": "Could not connect to Deepgram Speech-to-Text. Verify DEEPGRAM_API_KEY and network access.",
                        },
                    )
            else:
                await _send_json(
                    ws,
                    {
                        "type": "stt_status",
                        "connected": False,
                        "provider": "unconfigured",
                        "message": "DEEPGRAM_API_KEY is not set in backend/.env.",
                    },
                )

            while True:
                message = await ws.receive()
                if message.get("type") == "websocket.disconnect":
                    break

                if "bytes" in message and message["bytes"]:
                    if not muted and dg_session and dg_session.is_configured:
                        await dg_session.send_audio(message["bytes"])
                    continue

                raw_text = message.get("text")
                if not raw_text:
                    continue
                try:
                    data = json.loads(raw_text)
                except json.JSONDecodeError:
                    continue

                msg_type = data.get("type")
                if msg_type == "ping":
                    await _send_json(ws, {"type": "pong"})
                elif msg_type == "mute_toggle":
                    muted = bool(data.get("muted"))
                elif msg_type == "interrupt_ai":
                    await _send_json(
                        ws, {"type": "state_change", "state": "listening", "speaker_key": "user"}
                    )
                elif msg_type == "user_text_turn":
                    await process_user_utterance(
                        str(data.get("text") or ""),
                        duration_ms=data.get("duration_ms"),
                    )
                elif msg_type == "end_session":
                    refreshed = await load_session_for_user(db, session_id, user_id)
                    elapsed = int(data.get("actual_duration_sec") or 180)
                    already = refreshed.status == "completed"
                    refreshed.status = "completed"
                    refreshed.ended_at = refreshed.ended_at or utc_now()
                    refreshed.actual_duration_sec = max(elapsed, refreshed.actual_duration_sec or 0)
                    analysis = await generate_session_analysis(
                        db, refreshed, refreshed.actual_duration_sec
                    )
                    if not already:
                        await record_session_progress(
                            db, user_id, refreshed.actual_duration_sec, analysis
                        )
                    await db.commit()
                    await _send_json(
                        ws,
                        {
                            "type": "session_completed",
                            "session_id": session_id,
                            "report_ready": True,
                            "overall_score": analysis.overall_score,
                        },
                    )
                    break

    except WebSocketDisconnect:
        logger.debug("WebSocket disconnected for session %s", session_id)
    except Exception as exc:
        logger.exception("WebSocket error on session %s: %s", session_id, exc)
        try:
            await _send_json(
                ws,
                {
                    "type": "error",
                    "code": "ws_internal_error",
                    "message": "A real-time connection error occurred. Reconnecting...",
                },
            )
        except Exception:
            pass
    finally:
        if dg_session:
            await dg_session.close()


@router.websocket("/ws/sessions/{session_id}")
async def voice_session_ws(
    ws: WebSocket,
    session_id: str,
    ticket: str = Query(...),
) -> None:
    await _handle_voice_session(ws, session_id, ticket)


@router.websocket("/ws/group-discussions/{session_id}")
async def group_discussion_ws(
    ws: WebSocket,
    session_id: str,
    ticket: str = Query(...),
) -> None:
    await _handle_voice_session(ws, session_id, ticket)

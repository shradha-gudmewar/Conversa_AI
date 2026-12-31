import asyncio
import json
import logging
from collections.abc import Awaitable, Callable
from urllib.parse import urlencode

import websockets

from app.core.config import get_settings

logger = logging.getLogger(__name__)

TranscriptCallback = Callable[[str, bool, float | None], Awaitable[None]]


class DeepgramStreamSession:
    """Thin WebSocket proxy to Deepgram Live Streaming STT (linear16 16kHz mono)."""

    def __init__(self, on_transcript: TranscriptCallback, language: str | None = None) -> None:
        self.settings = get_settings()
        self.on_transcript = on_transcript
        self.language = language or self.settings.deepgram_language
        self._ws = None
        self._listen_task: asyncio.Task | None = None
        self._closed = False

    @property
    def is_configured(self) -> bool:
        return self.settings.has_deepgram

    async def connect(self) -> bool:
        if not self.is_configured:
            return False
        params = urlencode({
            "model": self.settings.deepgram_stt_model,
            "language": self.language,
            "encoding": "linear16",
            "sample_rate": "16000",
            "channels": "1",
            "punctuate": "true",
            "interim_results": "true",
            "smart_format": "true",
            "endpointing": "600",
        })
        url = f"wss://api.deepgram.com/v1/listen?{params}"
        headers = {"Authorization": f"Token {self.settings.deepgram_api_key}"}
        try:
            self._ws = await websockets.connect(url, additional_headers=headers)
            self._listen_task = asyncio.create_task(self._receive_loop())
            return True
        except Exception as exc:
            logger.warning("Deepgram connection failed: %s", exc)
            return False

    async def send_audio(self, pcm_bytes: bytes) -> None:
        if self._ws and not self._closed:
            try:
                await self._ws.send(pcm_bytes)
            except Exception as exc:
                logger.debug("Deepgram send_audio error: %s", exc)

    async def _receive_loop(self) -> None:
        if not self._ws:
            return
        try:
            async for raw in self._ws:
                if self._closed:
                    break
                data = json.loads(raw)
                if data.get("type") != "Results":
                    continue
                alternatives = data.get("channel", {}).get("alternatives", [])
                if not alternatives:
                    continue
                transcript = (alternatives[0].get("transcript") or "").strip()
                if not transcript:
                    continue
                is_final = bool(data.get("is_final")) or bool(data.get("speech_final"))
                confidence = alternatives[0].get("confidence")
                await self.on_transcript(transcript, is_final, confidence)
        except Exception as exc:
            if not self._closed:
                logger.debug("Deepgram receive loop ended: %s", exc)

    async def close(self) -> None:
        self._closed = True
        if self._ws:
            try:
                await self._ws.send(json.dumps({"type": "CloseStream"}))
                await self._ws.close()
            except Exception:
                pass
            self._ws = None
        if self._listen_task:
            self._listen_task.cancel()
            try:
                await self._listen_task
            except (asyncio.CancelledError, Exception):
                pass

import json
import logging
from collections.abc import AsyncIterator

from openai import AsyncOpenAI

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class AIProviderError(RuntimeError):
    def __init__(self, message: str, code: str = "ai_provider_error") -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class OpenAIProvider:
    def __init__(self) -> None:
        self.settings = get_settings()
        self._client: AsyncOpenAI | None = None
        if self.settings.has_openai:
            self._client = AsyncOpenAI(api_key=self.settings.openai_api_key)

    @property
    def is_configured(self) -> bool:
        return self._client is not None

    async def stream_chat(
        self,
        system_prompt: str,
        messages: list[dict[str, str]],
        temperature: float = 0.7,
        max_tokens: int = 180,
    ) -> AsyncIterator[str]:
        if not self._client:
            raise AIProviderError(
                "OPENAI_API_KEY is not configured on the backend server.",
                code="openai_not_configured",
            )
        try:
            full_messages = [{"role": "system", "content": system_prompt}, *messages]
            stream = await self._client.chat.completions.create(
                model=self.settings.openai_chat_model,
                messages=full_messages,  # type: ignore[arg-type]
                temperature=temperature,
                max_tokens=max_tokens,
                stream=True,
            )
            async for chunk in stream:
                delta = chunk.choices[0].delta.content if chunk.choices else None
                if delta:
                    yield delta
        except Exception as exc:
            logger.exception("OpenAI streaming chat failed: %s", exc)
            raise AIProviderError(
                "OpenAI failed to generate a response. Check API key, quota, or connectivity.",
                code="openai_chat_failed",
            ) from exc

    async def complete_json(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.3,
    ) -> dict | None:
        if not self._client:
            return None
        try:
            response = await self._client.chat.completions.create(
                model=self.settings.openai_analysis_model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                response_format={"type": "json_object"},
                temperature=temperature,
                max_tokens=900,
            )
            content = response.choices[0].message.content or "{}"
            return json.loads(content)
        except Exception as exc:
            logger.warning("OpenAI JSON evaluation failed: %s", exc)
            return None

    async def synthesize_speech(
        self,
        text: str,
        voice: str | None = None,
        speed: float = 1.0,
    ) -> bytes:
        if not self._client:
            raise AIProviderError(
                "OpenAI TTS is unavailable because OPENAI_API_KEY is not configured.",
                code="tts_not_configured",
            )
        if not text.strip():
            return b""
        try:
            selected_voice = voice or self.settings.openai_tts_default_voice
            clamped_speed = max(0.75, min(1.25, speed))
            response = await self._client.audio.speech.create(
                model=self.settings.openai_tts_model,
                voice=selected_voice,  # type: ignore[arg-type]
                input=text[:4000],
                speed=clamped_speed,
                response_format="mp3",
            )
            return response.content
        except Exception as exc:
            logger.exception("OpenAI TTS synthesis failed: %s", exc)
            raise AIProviderError(
                "OpenAI TTS could not generate voice audio for this reply.",
                code="tts_failed",
            ) from exc


openai_provider = OpenAIProvider()

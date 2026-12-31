
import logging

from openai import AsyncOpenAI
from app.core.config import get_settings

logger = logging.getLogger(__name__)


class GroqProvider:
    def __init__(self) -> None:
        self.settings = get_settings()
        self._client = None

        if self.settings.has_groq:
            self._client = AsyncOpenAI(
                api_key=self.settings.groq_api_key,
                base_url="https://api.groq.com/openai/v1",
            )

    @property
    def is_configured(self) -> bool:
        return self._client is not None

    async def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
    ) -> str:
        if not self._client:
            raise RuntimeError("GROQ_API_KEY is not configured.")

        try:
            response = await self._client.chat.completions.create(
            model=self.settings.groq_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            response_format={"type": "json_object"},
            max_completion_tokens=2000,
        )

            return response.choices[0].message.content or ""

        except Exception:
            logger.exception("Groq API request failed")
            raise


groq_provider = GroqProvider()

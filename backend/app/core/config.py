from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application
    app_name: str = "Conversa AI API"
    environment: str = "development"
    debug: bool = True
    api_v1_prefix: str = "/api/v1"
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Security
    jwt_secret_key: str = "dev-insecure-secret-change-in-production-32chars"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7
    ws_ticket_expire_seconds: int = 60
    cookie_secure: bool = False
    cookie_domain: str = ""

    # Database
    database_url: str = "sqlite+aiosqlite:///./conversa_dev.db"
    database_pool_size: int = 10
    database_max_overflow: int = 20

    # External AI & Voice Providers (Backend Only)
    openai_api_key: str = ""
    openai_chat_model: str = "gpt-4o-mini"
    openai_analysis_model: str = "gpt-4o-mini"
    openai_tts_model: str = "tts-1"
    openai_tts_default_voice: str = "alloy"
    # Groq AI Provider (GD Topic Generation)
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-20b"

    deepgram_api_key: str = ""
    deepgram_stt_model: str = "nova-2"
    deepgram_language: str = "en-US"

    # Usage Guardrails
    max_session_duration_minutes: int = 30
    max_daily_free_sessions: int = 10

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def has_openai(self) -> bool:
        return bool(self.openai_api_key and not self.openai_api_key.startswith("sk-..."))
   
    @property
    def has_groq(self) -> bool:
        return bool(self.groq_api_key)
    
    @property
    def has_deepgram(self) -> bool:
        return bool(self.deepgram_api_key and not self.deepgram_api_key.startswith("dg_..."))

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")
        
    
@lru_cache
def get_settings() -> Settings:
    return Settings()

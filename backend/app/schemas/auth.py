from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: EmailStr
    full_name: str
    avatar_url: str | None = None
    role: str
    plan_tier: str
    is_active: bool
    email_verified: bool
    created_at: datetime


class UserSettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    preferred_voice: str
    speech_rate: float
    ai_difficulty: str
    coaching_style: str
    accent_preference: str
    target_daily_minutes: int
    live_feedback_enabled: bool
    email_reports_enabled: bool
    updated_at: datetime


class UserSettingsUpdateRequest(BaseModel):
    preferred_voice: str | None = Field(default=None, pattern="^(alloy|echo|fable|onyx|nova|shimmer)$")
    speech_rate: float | None = Field(default=None, ge=0.75, le=1.25)
    ai_difficulty: str | None = Field(default=None, pattern="^(beginner|intermediate|advanced)$")
    coaching_style: str | None = Field(default=None, pattern="^(supportive|direct|strict)$")
    accent_preference: str | None = None
    target_daily_minutes: int | None = Field(default=None, ge=5, le=120)
    live_feedback_enabled: bool | None = None
    email_reports_enabled: bool | None = None


class UserProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    avatar_url: str | None = Field(default=None, max_length=500)


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserProfileResponse


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)


class WsTicketRequest(BaseModel):
    session_id: str


class WsTicketResponse(BaseModel):
    ticket: str
    expires_in: int

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Cookie, Depends, Request, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.core.exceptions import ConflictError, UnauthorizedError
from app.core.security import (
    create_access_token,
    create_refresh_token_value,
    hash_password,
    hash_token,
    issue_ws_ticket,
    verify_password,
)
from app.db.session import get_db
from app.models.progress import Notification, UserStreak
from app.models.session import PracticeSession
from app.models.user import RefreshToken, User, UserSettings
from app.schemas.auth import (
    AuthTokenResponse,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    UserProfileResponse,
    WsTicketRequest,
    WsTicketResponse,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])
REFRESH_COOKIE_NAME = "conversa_refresh_token"


def _set_refresh_cookie(response: Response, token_value: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=token_value,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        max_age=settings.refresh_token_expire_days * 86400,
        path="/",
        domain=settings.cookie_domain or None,
    )


async def _issue_tokens(
    db: AsyncSession,
    response: Response,
    user: User,
    request: Request,
) -> AuthTokenResponse:
    settings = get_settings()
    access_token = create_access_token(user.id, {"email": user.email, "role": user.role})
    refresh_raw = create_refresh_token_value()
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(refresh_raw),
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days),
            user_agent=request.headers.get("user-agent"),
        )
    )
    await db.commit()
    _set_refresh_cookie(response, refresh_raw)
    return AuthTokenResponse(
        access_token=access_token,
        expires_in=settings.access_token_expire_minutes * 60,
        user=UserProfileResponse.model_validate(user),
    )


@router.post("/register", response_model=AuthTokenResponse, status_code=201)
async def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> AuthTokenResponse:
    email = payload.email.lower().strip()
    existing = await db.scalar(select(User).where(User.email == email))
    if existing:
        raise ConflictError("An account with this email already exists.", code="email_exists")

    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role="student",
        plan_tier="free",
    )
    db.add(user)
    await db.flush()

    db.add(UserSettings(user_id=user.id))
    db.add(UserStreak(user_id=user.id))
    db.add(
        Notification(
            user_id=user.id,
            type="welcome",
            title="Welcome to Conversa AI!",
            body="Turn your words into confidence. Start your first voice practice session whenever you're ready.",
            action_url="/practice",
        )
    )
    await db.flush()
    return await _issue_tokens(db, response, user, request)


@router.post("/login", response_model=AuthTokenResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> AuthTokenResponse:
    email = payload.email.lower().strip()
    user = await db.scalar(select(User).where(User.email == email, User.is_active.is_(True)))
    if not user or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedError("Invalid email or password.", code="invalid_credentials")
    return await _issue_tokens(db, response, user, request)


@router.post("/refresh", response_model=AuthTokenResponse)
async def refresh(
    request: Request,
    response: Response,
    refresh_cookie: str | None = Cookie(default=None, alias=REFRESH_COOKIE_NAME),
    db: AsyncSession = Depends(get_db),
) -> AuthTokenResponse:
    if not refresh_cookie:
        raise UnauthorizedError("No refresh session found.", code="missing_refresh")
    token_hash = hash_token(refresh_cookie)
    stored = await db.scalar(
        select(RefreshToken).where(
            RefreshToken.token_hash == token_hash,
            RefreshToken.revoked_at.is_(None),
        )
    )
    now = datetime.now(timezone.utc)
    if not stored:
        raise UnauthorizedError("Refresh session is invalid or revoked.", code="invalid_refresh")
    expires_at = stored.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        raise UnauthorizedError("Refresh session has expired.", code="expired_refresh")

    stored.revoked_at = now
    user = await db.scalar(select(User).where(User.id == stored.user_id, User.is_active.is_(True)))
    if not user:
        raise UnauthorizedError("User account not found.", code="user_not_found")
    return await _issue_tokens(db, response, user, request)


@router.post("/logout")
async def logout(
    response: Response,
    refresh_cookie: str | None = Cookie(default=None, alias=REFRESH_COOKIE_NAME),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if refresh_cookie:
        stored = await db.scalar(
            select(RefreshToken).where(RefreshToken.token_hash == hash_token(refresh_cookie))
        )
        if stored and not stored.revoked_at:
            stored.revoked_at = datetime.now(timezone.utc)
            await db.commit()
    response.delete_cookie(key=REFRESH_COOKIE_NAME, path="/")
    return {"message": "Logged out successfully."}


@router.post("/forgot-password")
async def forgot_password(payload: ForgotPasswordRequest) -> dict:
    # Always return a generic success message to prevent email enumeration
    return {
        "message": (
            f"If an account exists for {payload.email}, password reset instructions have been sent."
        )
    }


@router.post("/ws-ticket", response_model=WsTicketResponse)
async def create_ws_ticket(
    payload: WsTicketRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> WsTicketResponse:
    session_obj = await db.scalar(
        select(PracticeSession).where(
            PracticeSession.id == payload.session_id,
            PracticeSession.user_id == current_user.id,
        )
    )
    if not session_obj:
        raise UnauthorizedError("You do not have access to this session.")
    ticket, ttl = issue_ws_ticket(current_user.id, session_obj.id)
    return WsTicketResponse(ticket=ticket, expires_in=ttl)

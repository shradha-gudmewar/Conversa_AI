import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import uuid4

import jwt
from pwdlib import PasswordHash

from app.core.config import get_settings

password_hasher = PasswordHash.recommended()

# In-memory short-lived single-use WebSocket ticket store: ticket -> (user_id, session_id, expires_at)
_ws_tickets: dict[str, tuple[str, str, datetime]] = {}


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return password_hasher.verify(plain_password, hashed_password)
    except Exception:
        return False


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_access_token(subject: str, extra: dict[str, Any] | None = None) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload: dict[str, Any] = {
        "sub": subject,
        "type": "access",
        "jti": str(uuid4()),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.access_token_expire_minutes)).timestamp()),
    }
    if extra:
        payload.update(extra)
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def create_refresh_token_value() -> str:
    return secrets.token_urlsafe(48)


def decode_access_token(token: str) -> dict[str, Any] | None:
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        if payload.get("type") != "access":
            return None
        return payload
    except jwt.PyJWTError:
        return None


def issue_ws_ticket(user_id: str, session_id: str) -> tuple[str, int]:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    # Clean expired tickets opportunistically
    expired = [k for k, (_, _, exp) in _ws_tickets.items() if exp <= now]
    for k in expired:
        _ws_tickets.pop(k, None)

    ticket = secrets.token_urlsafe(32)
    ttl = settings.ws_ticket_expire_seconds
    _ws_tickets[ticket] = (user_id, session_id, now + timedelta(seconds=ttl))
    return ticket, ttl


def consume_ws_ticket(ticket: str, session_id: str) -> str | None:
    entry = _ws_tickets.pop(ticket, None)
    if not entry:
        return None
    user_id, ticket_session_id, expires_at = entry
    if expires_at <= datetime.now(timezone.utc):
        return None
    if ticket_session_id != session_id:
        return None
    return user_id

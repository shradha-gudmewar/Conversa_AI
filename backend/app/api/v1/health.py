from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.db.session import get_db

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("")
async def health_check(db: AsyncSession = Depends(get_db)) -> dict:
    settings = get_settings()
    await db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.environment,
        "database": "connected",
        "providers": {
            "openai_configured": settings.has_openai,
            "deepgram_configured": settings.has_deepgram,
        },
    }

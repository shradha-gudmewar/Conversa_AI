import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.api.v1.router import api_router
from app.api.ws.voice_ws import router as ws_router
from app.core.config import get_settings
from app.core.exceptions import AppException
from app.core.logging import setup_logging
from app.core.middleware import SecurityAndLoggingMiddleware
from app.providers.openai_client import AIProviderError
from app.db.base import Base
from app.db.seed import seed_database
from app.db.session import AsyncSessionLocal, engine
from app import models  # noqa: F401 - register ORM models

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    setup_logging(settings.debug)
    logger.info("Starting %s (%s)", settings.app_name, settings.environment)
    # Auto-create tables and seed reference catalogs in development
    if settings.environment == "development":
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        async with AsyncSessionLocal() as db:
            await seed_database(db)
    yield
    await engine.dispose()
    logger.info("Shutting down %s", settings.app_name)


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        description="Conversa AI — Turn Your Words Into Confidence. Backend API & Real-Time Voice Engine.",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(SecurityAndLoggingMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=(
            r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"
            if settings.environment == "development"
            else None
        ),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(AppException)
    async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": exc.code,
                    "message": exc.message,
                    "details": exc.details,
                }
            },
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        errors = jsonable_encoder(exc.errors())
        first_msg = "Invalid request payload."
        if errors and isinstance(errors[0], dict):
            raw_msg = str(errors[0].get("msg") or "").replace("Value error, ", "")
            loc = errors[0].get("loc") or []
            field = str(loc[-1]).replace("_", " ").capitalize() if len(loc) > 1 else ""
            if raw_msg:
                first_msg = f"{field}: {raw_msg}" if field else raw_msg
        return JSONResponse(
            status_code=422,
            content={
                "error": {
                    "code": "validation_error",
                    "message": first_msg,
                    "details": errors,
                }
            },
        )

    @app.exception_handler(AIProviderError)
    async def ai_provider_exception_handler(
        request: Request, exc: AIProviderError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=503,
            content={
                "error": {
                    "code": exc.code,
                    "message": exc.message,
                    "details": [],
                }
            },
        )

    @app.exception_handler(SQLAlchemyError)
    async def database_exception_handler(
        request: Request, exc: SQLAlchemyError
    ) -> JSONResponse:
        logger.exception("Database error on %s: %s", request.url.path, exc)
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "database_error",
                    "message": "A database error occurred. Please try again.",
                    "details": [],
                }
            },
        )

    app.include_router(api_router, prefix=settings.api_v1_prefix)
    app.include_router(ws_router)

    @app.get("/")
    async def root() -> dict:
        return {
            "app": "Conversa AI API",
            "tagline": "Turn Your Words Into Confidence.",
            "docs": "/docs",
        }

    return app


app = create_app()

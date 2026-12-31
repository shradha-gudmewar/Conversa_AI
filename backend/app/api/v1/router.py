from fastapi import APIRouter

from app.api.v1 import (
    analysis,
    auth,
    conversations,
    dashboard,
    group_discussions,
    health,
    interviews,
    notifications,
    practice,
    progress,
    reports,
    sessions,
    users,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(dashboard.router)
api_router.include_router(practice.router)
api_router.include_router(sessions.router)
api_router.include_router(conversations.router)
api_router.include_router(group_discussions.router)
api_router.include_router(interviews.router)
api_router.include_router(reports.router)
api_router.include_router(analysis.router)
api_router.include_router(progress.router)
api_router.include_router(notifications.router)

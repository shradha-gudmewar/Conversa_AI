import random

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.practice import GroupDiscussionTopic, PracticeMode
from app.models.progress import CoachingTip
from app.models.user import User
from app.schemas.domain import (
    CoachingTipResponse,
    GroupDiscussionTopicResponse,
    PracticeModeResponse,
)

router = APIRouter(prefix="/practice", tags=["Practice Catalog"])


@router.get("/modes", response_model=list[PracticeModeResponse])
async def list_practice_modes(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[PracticeModeResponse]:
    modes = await db.scalars(
        select(PracticeMode)
        .where(PracticeMode.is_active.is_(True))
        .order_by(PracticeMode.display_order)
    )
    return [PracticeModeResponse.model_validate(m) for m in modes]


@router.get("/topics/group-discussion", response_model=list[GroupDiscussionTopicResponse])
async def list_gd_topics(
    category: str | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[GroupDiscussionTopicResponse]:
    stmt = select(GroupDiscussionTopic).where(GroupDiscussionTopic.is_active.is_(True))
    if category:
        stmt = stmt.where(GroupDiscussionTopic.category == category)
    if difficulty:
        stmt = stmt.where(GroupDiscussionTopic.difficulty == difficulty)
    topics = await db.scalars(stmt)
    return [GroupDiscussionTopicResponse.model_validate(t) for t in topics]


@router.get("/tips", response_model=CoachingTipResponse | None)
async def get_random_tip(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CoachingTipResponse | None:
    tips = list(await db.scalars(select(CoachingTip).where(CoachingTip.is_active.is_(True))))
    if not tips:
        return None
    return CoachingTipResponse.model_validate(random.choice(tips))

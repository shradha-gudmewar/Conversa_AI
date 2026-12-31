import random
import logging

from app.services.gd_topic_generator import (
    generate_gd_topics,
    save_generated_gd_topics,
)

logger = logging.getLogger(__name__)

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.practice import (
    GroupDiscussionTopic,
    PracticeMode,
    UserGDTopicHistory,
)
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


@router.get(
    "/topics/group-discussion",
    response_model=list[GroupDiscussionTopicResponse],
)
async def list_gd_topics(
    category: str | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    limit: int = Query(default=5, ge=1, le=10),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[GroupDiscussionTopicResponse]:

    # Step 1: User ke previously seen topic IDs
    seen_topic_ids = (
        select(UserGDTopicHistory.topic_id)
        .where(UserGDTopicHistory.user_id == current_user.id)
    )

    # Step 2: Unseen active topics ki query
    stmt = select(GroupDiscussionTopic).where(
        GroupDiscussionTopic.is_active.is_(True),
        GroupDiscussionTopic.id.not_in(seen_topic_ids),
    )

    if category:
        stmt = stmt.where(GroupDiscussionTopic.category == category)

    if difficulty:
        stmt = stmt.where(GroupDiscussionTopic.difficulty == difficulty)

    topics = list(await db.scalars(stmt))

    # Step 3: Agar topics kam hain toh Groq se generate karo
    if category and difficulty and len(topics) < limit:
        missing_count = limit - len(topics)

        try:
            # Existing titles fetch karo, taaki duplicate generation na ho
            existing_titles_stmt = select(GroupDiscussionTopic.title).where(
                GroupDiscussionTopic.category == category,
                GroupDiscussionTopic.difficulty == difficulty,
            )

            existing_titles = list(
                await db.scalars(existing_titles_stmt)
            )

            generated_topics = await generate_gd_topics(
                category=category,
                difficulty=difficulty,
                count=missing_count,
                existing_titles=existing_titles,
            )

            # Generated topics database mein save karo
            await save_generated_gd_topics(
                db=db,
                topics=generated_topics,
            )

            # Step 4: Database se unseen topics dobara fetch karo
            topics = list(await db.scalars(stmt))

        except Exception:
            await db.rollback()
            logger.exception(
                "Groq GD topic generation failed for %s / %s",
                category,
                difficulty,
            )

    # Step 5: Random topics select karo
    random.shuffle(topics)
    selected_topics = topics[:limit]

    # Step 6: Selected topics user history mein save karo
    for topic in selected_topics:
        db.add(
            UserGDTopicHistory(
                user_id=current_user.id,
                topic_id=topic.id,
            )
        )

    await db.commit()
    print("\n========== GD DEBUG ==========")
    print("CURRENT USER:", current_user.id)
    print("RETURNED TOPIC IDS:")

    for topic in selected_topics:
        print(topic.id, "|", topic.title)

    print("TOTAL RETURNED:", len(selected_topics))
    print("========== END DEBUG ==========\n")

        # Step 7: Response return karo
    return [
        GroupDiscussionTopicResponse.model_validate(topic)
        for topic in selected_topics
        ]


@router.get("/tips", response_model=CoachingTipResponse | None)
async def get_random_tip(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CoachingTipResponse | None:
    tips = list(await db.scalars(select(CoachingTip).where(CoachingTip.is_active.is_(True))))
    if not tips:
        return None
    return CoachingTipResponse.model_validate(random.choice(tips))

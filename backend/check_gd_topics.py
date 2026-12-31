
import asyncio
from sqlalchemy import select, func

from app.db.session import AsyncSessionLocal
from app.models.practice import GroupDiscussionTopic


async def main():
    async with AsyncSessionLocal() as db:
        result = await db.scalar(
            select(func.count(GroupDiscussionTopic.id)).where(
                GroupDiscussionTopic.category == "Technology",
                GroupDiscussionTopic.difficulty == "intermediate",
                GroupDiscussionTopic.is_active.is_(True),
            )
        )

        print("Total Technology Intermediate Topics:", result)


if __name__ == "__main__":
    asyncio.run(main())


import asyncio
from sqlalchemy import select, func

from app.db.session import AsyncSessionLocal
from app.models.practice import UserGDTopicHistory


async def main():
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(
                UserGDTopicHistory.user_id,
                func.count(UserGDTopicHistory.id)
            )
            .group_by(UserGDTopicHistory.user_id)
        )

        for user_id, count in result.all():
            print("USER:", user_id)
            print("SEEN TOPICS:", count)


if __name__ == "__main__":
    asyncio.run(main())


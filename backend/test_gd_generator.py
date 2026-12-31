
import asyncio

from app.db.session import AsyncSessionLocal
from app.services.gd_topic_generator import (
    generate_gd_topics,
    save_generated_gd_topics,
)


async def main():
    async with AsyncSessionLocal() as db:

        print("\nGenerating topics using Groq...")

        topics = await generate_gd_topics(
            category="Technology",
            difficulty="intermediate",
            count=3,
        )

        print(f"Generated: {len(topics)}")

        print("\nSaving topics to PostgreSQL...")

        saved_topics = await save_generated_gd_topics(
            db=db,
            topics=topics,
        )

        print(f"Saved to database: {len(saved_topics)}")

        for index, topic in enumerate(saved_topics, start=1):
            print(f"\nTopic {index}:")
            print("ID:", topic.id)
            print("Title:", topic.title)
            print("Category:", topic.category)
            print("Difficulty:", topic.difficulty)


if __name__ == "__main__":
    asyncio.run(main())


import json
import logging
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.practice import GroupDiscussionTopic
from app.providers.groq_client import groq_provider

logger = logging.getLogger(__name__)

VALID_CATEGORIES = {
    "Technology",
    "Education",
    "Career & Jobs",
    "Social Issues",
    "Business & Economy",
    "Environment",
    "Current Affairs",
    "Science & Innovation",
}

VALID_DIFFICULTIES = {
    "beginner",
    "intermediate",
    "advanced",
}


async def generate_gd_topics(
    category: str,
    difficulty: str,
    count: int = 5,
    existing_titles: list[str] | None = None,
) -> list[dict]:

    if category not in VALID_CATEGORIES:
        raise ValueError(f"Invalid category: {category}")

    if difficulty not in VALID_DIFFICULTIES:
        raise ValueError(f"Invalid difficulty: {difficulty}")

    if not groq_provider.is_configured:
        raise RuntimeError("Groq API is not configured.")

    existing_titles = existing_titles or []

    system_prompt = """
You are an expert Group Discussion (GD) topic creator.

Generate high-quality, unique discussion topics for engineering
students and competitive interview preparation.

Return ONLY valid JSON. Do not use markdown or code fences.

Required JSON format:
{
  "topics": [
    {
      "title": "Topic title",
      "prompt": "A clear discussion question or context.",
      "tips": [
        "First discussion tip",
        "Second discussion tip",
        "Third discussion tip"
      ]
    }
  ]
}

Rules:
- Every topic must be unique and thought-provoking.
- Match the requested category and difficulty.
- Titles should be concise.
- Prompts should encourage balanced discussion.
- Provide exactly 3 useful tips per topic.
- Do not repeat any excluded titles.
"""

    user_prompt = f"""
Generate exactly {count} new Group Discussion topics.

Category: {category}
Difficulty: {difficulty}

Previously used titles (do not repeat):
{json.dumps(existing_titles, ensure_ascii=False)}
"""

    response_text = await groq_provider.generate_text(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
    )
    print("GROQ RAW RESPONSE:", repr(response_text))

    try:
        data = json.loads(response_text)
    except json.JSONDecodeError as exc:
        logger.error("Groq returned invalid JSON: %s", response_text)
        raise ValueError("Groq returned an invalid JSON response.") from exc

    topics = data.get("topics")

    if not isinstance(topics, list):
        raise ValueError("Groq response must contain a topics list.")

    validated_topics = []

    for topic in topics:
        if not isinstance(topic, dict):
            continue

        title = topic.get("title")
        prompt = topic.get("prompt")
        tips = topic.get("tips")

        if not isinstance(title, str) or not title.strip():
            continue

        if not isinstance(prompt, str) or not prompt.strip():
            continue

        if not isinstance(tips, list) or len(tips) != 3:
            continue

        if not all(isinstance(tip, str) and tip.strip() for tip in tips):
            continue

        if title.strip().lower() in {
            existing.lower() for existing in existing_titles
        }:
            continue

        validated_topics.append({
            "title": title.strip(),
            "prompt": prompt.strip(),
            "category": category,
            "difficulty": difficulty,
            "tips": [tip.strip() for tip in tips],
        })

        if len(validated_topics) == count:
            break

    return validated_topics

async def save_generated_gd_topics(
    db: AsyncSession,
    topics: list[dict],
) -> list[GroupDiscussionTopic]:

    saved_topics = []

    for topic in topics:
        title = topic["title"].strip()

        # Check duplicate title in same category and difficulty
        existing_topic = await db.scalar(
            select(GroupDiscussionTopic).where(
                GroupDiscussionTopic.title == title,
                GroupDiscussionTopic.category == topic["category"],
                GroupDiscussionTopic.difficulty == topic["difficulty"],
            )
        )

        if existing_topic:
            continue

        new_topic = GroupDiscussionTopic(
            title=title,
            prompt=topic["prompt"],
            category=topic["category"],
            difficulty=topic["difficulty"],
            tips=topic["tips"],
            is_active=True,
        )

        db.add(new_topic)
        saved_topics.append(new_topic)

    if saved_topics:
        await db.commit()

        for topic in saved_topics:
            await db.refresh(topic)

    return saved_topics

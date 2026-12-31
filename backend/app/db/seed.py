import asyncio
import logging

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.base import Base
from app.db.gd_topics_data import PREDEFINED_GD_TOPICS
from app.db.session import AsyncSessionLocal, engine
from app.models.practice import GroupDiscussionTopic, InterviewTemplate, PracticeMode
from app.models.progress import CoachingTip

logger = logging.getLogger(__name__)

PRACTICE_MODES = [
    {
        "slug": "daily_conversation",
        "name": "Daily Conversation",
        "short_description": "Natural everyday dialogues to build fluency and spontaneity.",
        "description": "Practice casual conversations, storytelling, opinions, and quick follow-up questions with your AI coach.",
        "icon_name": "MessageCircle",
        "theme_tint": "#DBEAFE",
        "accent_color": "#2563EB",
        "default_duration_sec": 600,
        "display_order": 1,
    },
    {
        "slug": "debate",
        "name": "Debate",
        "short_description": "Sharpen persuasion, structure arguments, and handle rebuttals.",
        "description": "Pick a motion and defend your stance against an articulate AI challenger with structured reasoning feedback.",
        "icon_name": "Scale",
        "theme_tint": "#EDE9FE",
        "accent_color": "#7C3AED",
        "default_duration_sec": 600,
        "display_order": 2,
    },
    {
        "slug": "group_discussion",
        "name": "Group Discussion",
        "short_description": "Collaborate and lead inside a 4-speaker AI discussion room.",
        "description": "Join an AI Moderator, AI Supporter, and AI Opponent to master turn-taking, active listening, and balanced arguments.",
        "icon_name": "Users",
        "theme_tint": "#D1FAE5",
        "accent_color": "#16A085",
        "default_duration_sec": 600,
        "display_order": 3,
    },
    {
        "slug": "interview",
        "name": "Interview",
        "short_description": "Mock HR, behavioral, and technical interviews with STAR feedback.",
        "description": "Configure your target role, company style, and experience level for realistic mock interviews and instant evaluation.",
        "icon_name": "Briefcase",
        "theme_tint": "#FFEDD5",
        "accent_color": "#EA580C",
        "default_duration_sec": 900,
        "display_order": 4,
    },
    {
        "slug": "presentation",
        "name": "Presentation",
        "short_description": "Deliver pitches and talks with pacing and clarity coaching.",
        "description": "Rehearse keynote openings, project demos, and elevator pitches while tracking speaking speed and filler words.",
        "icon_name": "Presentation",
        "theme_tint": "#E0E7FF",
        "accent_color": "#4F46E5",
        "default_duration_sec": 600,
        "display_order": 5,
    },
    {
        "slug": "real_life",
        "name": "Real-Life Situations",
        "short_description": "Role-play networking, negotiations, customer calls, and travel.",
        "description": "Build confidence for high-stakes everyday scenarios with realistic AI role-play partners and practical phrasing tips.",
        "icon_name": "Sparkles",
        "theme_tint": "#CCFBF1",
        "accent_color": "#0D9488",
        "default_duration_sec": 480,
        "display_order": 6,
    },
]

GD_TOPICS = [
    {
        "title": "Will Artificial Intelligence replace human jobs?",
        "prompt": "Discuss whether AI will primarily eliminate human roles or augment workers and create entirely new industries over the next decade.",
        "category": "Technology",
        "difficulty": "intermediate",
        "tips": [
            "Share your opinion clearly with a concrete example",
            "Acknowledge and consider differing viewpoints",
            "Keep your delivery calm, concise, and respectful",
        ],
    },
    {
        "title": "Remote work vs. office collaboration",
        "prompt": "Evaluate the trade-offs between fully remote teams, hybrid policies, and full-time in-office culture for innovation and well-being.",
        "category": "Workplace",
        "difficulty": "beginner",
        "tips": [
            "Contrast productivity gains with mentorship needs",
            "Reference team size or industry context",
            "Summarize your takeaway in one crisp sentence",
        ],
    },
    {
        "title": "Should social media platforms verify every user's identity?",
        "prompt": "Debate whether mandatory identity verification reduces misinformation and abuse or unfairly threatens privacy and free expression.",
        "category": "Society",
        "difficulty": "advanced",
        "tips": [
            "Distinguish anonymity from accountability",
            "Propose a balanced safeguard or middle ground",
            "Respond directly to the previous speaker's point",
        ],
    },
    {
        "title": "Are university degrees still worth the investment?",
        "prompt": "Examine how rising tuition, online credentials, and skills-based hiring are reshaping the value of traditional higher education.",
        "category": "Education",
        "difficulty": "beginner",
        "tips": [
            "Avoid absolute claims — compare career paths",
            "Use transition phrases like 'Building on that...'",
            "Keep each turn between 30 and 60 seconds",
        ],
    },
    {
        "title": "Can sustainable growth solve climate change without sacrifice?",
        "prompt": "Explore whether green innovation and clean energy alone are enough or if consumption habits must fundamentally change.",
        "category": "Environment",
        "difficulty": "advanced",
        "tips": [
            "Support claims with global or local examples",
            "Invite quieter viewpoints before concluding",
            "Maintain steady pacing around 120–145 WPM",
        ],
    },
]

INTERVIEW_TEMPLATES = [
    {
        "slug": "software-engineer-entry",
        "job_role": "Software Engineer",
        "company_type": "Product Tech Company",
        "experience_level": "entry",
        "interview_type": "mixed",
        "description": "Balanced behavioral and engineering problem-solving mock interview for junior developers.",
        "sample_questions": [
            "Tell me about yourself and what sparked your interest in software engineering.",
            "Walk me through a challenging project you built and the biggest technical hurdle you overcame.",
            "Describe a time you received critical feedback on your code or design. How did you respond?",
            "How do you prioritize tasks when multiple deadlines are approaching at once?",
            "Where do you hope to grow as an engineer in the next two years?",
        ],
    },
    {
        "slug": "product-manager-mid",
        "job_role": "Product Manager",
        "company_type": "SaaS Startup",
        "experience_level": "mid",
        "interview_type": "behavioral",
        "description": "Focuses on stakeholder communication, prioritization frameworks, and measurable product impact.",
        "sample_questions": [
            "Tell me about a product feature you shipped from discovery to launch.",
            "Describe a time engineering and design disagreed on scope. How did you resolve it?",
            "How do you decide which user requests to say no to?",
            "Walk me through a launch that did not hit its metrics. What did you learn?",
            "How would you improve onboarding for a communication coaching app?",
        ],
    },
    {
        "slug": "data-analyst-entry",
        "job_role": "Data Analyst",
        "company_type": "Enterprise Analytics",
        "experience_level": "entry",
        "interview_type": "mixed",
        "description": "Practice translating complex insights into clear stories for non-technical stakeholders.",
        "sample_questions": [
            "Tell me about a dataset you analyzed that uncovered an unexpected insight.",
            "How do you explain a statistical finding to an executive who prefers simple takeaways?",
            "Describe a time you caught a data quality issue before a major decision.",
            "What metrics would you track to measure student improvement in Conversa AI?",
            "Why are you excited about this Data Analyst role?",
        ],
    },
    {
        "slug": "general-hr-intern",
        "job_role": "Campus / HR Generalist",
        "company_type": "Global Corporation",
        "experience_level": "intern",
        "interview_type": "hr",
        "description": "Warm, foundational HR interview covering strengths, teamwork, motivation, and career goals.",
        "sample_questions": [
            "Walk me through your background and why you applied for this internship.",
            "What is one strength you bring to a collaborative team?",
            "Tell me about a time you worked with someone whose working style differed from yours.",
            "Describe a failure or setback and how you bounced back from it.",
            "Do you have any questions for our team?",
        ],
    },
]

COACHING_TIPS = [
    ("fillers", "Try reducing filler words like \"um\", \"like\", and \"actually\" — pause silently for one beat instead."),
    ("pacing", "Aim for 125–150 words per minute. Slowing down slightly on key points instantly projects confidence."),
    ("structure", "Use the P-R-E method: state your Point, give one Reason, and illustrate with a brief Example."),
    ("vocabulary", "Swap generic words like \"good\" or \"very\" for precise choices such as \"effective\", \"compelling\", or \"crucial\"."),
    ("clarity", "Keep your opening sentence under 15 words so listeners immediately grasp your main idea."),
    ("interview", "Anchor behavioral answers in the STAR format and quantify the Result whenever possible."),
    ("discussion", "In group discussions, bridge to the previous speaker with phrases like \"Building on that point...\"."),
    ("presence", "End sentences on a steady downward tone rather than rising upward to sound more decisive."),
]


async def seed_database(session: AsyncSession) -> None:
    # Seed Practice Modes
    for item in PRACTICE_MODES:
        existing = await session.scalar(
            select(PracticeMode).where(PracticeMode.slug == item["slug"])
        )
        if not existing:
            session.add(PracticeMode(**item))

    # Seed Group Discussion Topics (preserve existing 5 rows, insert only missing titles)
    existing_titles_result = await session.scalars(select(GroupDiscussionTopic.title))
    seen_gd_titles = {t.strip().lower() for t in existing_titles_result if t}
    inserted_gd = 0
    for item in [*GD_TOPICS, *PREDEFINED_GD_TOPICS]:
        norm_title = item["title"].strip().lower()
        if norm_title not in seen_gd_titles:
            session.add(GroupDiscussionTopic(**item))
            seen_gd_titles.add(norm_title)
            inserted_gd += 1
    logger.info("Group Discussion topics inserted: %d (existing preserved).", inserted_gd)

    # Seed Interview Templates
    for item in INTERVIEW_TEMPLATES:
        existing = await session.scalar(
            select(InterviewTemplate).where(InterviewTemplate.slug == item["slug"])
        )
        if not existing:
            session.add(InterviewTemplate(**item))

    # Seed Coaching Tips
    for category, content in COACHING_TIPS:
        existing = await session.scalar(
            select(CoachingTip).where(CoachingTip.content == content)
        )
        if not existing:
            session.add(CoachingTip(category=category, content=content, is_active=True))

    await session.commit()
    logger.info("Database seed completed successfully.")


async def main() -> None:
    logging.basicConfig(level=logging.INFO)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSessionLocal() as session:
        await seed_database(session)


if __name__ == "__main__":
    asyncio.run(main())

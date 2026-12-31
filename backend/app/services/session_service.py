from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.exceptions import NotFoundError
from app.db.base import utc_now
from app.models.practice import GroupDiscussionTopic, InterviewTemplate, PracticeMode
from app.models.session import (
    InterviewConfig,
    PracticeSession,
    SessionParticipant,
)
from app.models.user import UserSettings
from app.services.conversation_orchestrator import generate_opening_greeting, save_message


async def create_practice_session(
    db: AsyncSession,
    user_id: str,
    mode_slug: str,
    title: str | None = None,
    topic: str | None = None,
    gd_topic_id: str | None = None,
    difficulty: str = "intermediate",
    target_duration_sec: int = 600,
) -> PracticeSession:
    mode = await db.scalar(select(PracticeMode).where(PracticeMode.slug == mode_slug))
    if not mode:
        raise NotFoundError(f"Practice mode '{mode_slug}' not found.")

    user_settings = await db.scalar(select(UserSettings).where(UserSettings.user_id == user_id))
    preferred_voice = user_settings.preferred_voice if user_settings else "alloy"

    selected_gd_topic: GroupDiscussionTopic | None = None
    if mode_slug == "group_discussion":
        if gd_topic_id:
            selected_gd_topic = await db.scalar(
                select(GroupDiscussionTopic).where(GroupDiscussionTopic.id == gd_topic_id)
            )
        if not selected_gd_topic:
            selected_gd_topic = await db.scalar(
                select(GroupDiscussionTopic).where(GroupDiscussionTopic.is_active.is_(True)).limit(1)
            )

    final_topic = topic or (
        selected_gd_topic.title
        if selected_gd_topic
        else _default_topic_for_mode(mode_slug)
    )
    final_title = title or (
        selected_gd_topic.title if selected_gd_topic else f"{mode.name} Practice"
    )

    session_obj = PracticeSession(
        user_id=user_id,
        mode_id=mode.id,
        gd_topic_id=selected_gd_topic.id if selected_gd_topic else None,
        title=final_title,
        topic=final_topic,
        difficulty=difficulty,
        status="active",
        target_duration_sec=target_duration_sec,
        started_at=utc_now(),
    )
    db.add(session_obj)
    await db.flush()

    # Always add the human participant
    participants = [
        SessionParticipant(
            session_id=session_obj.id,
            participant_key="user",
            display_name="You",
            role_label="Student",
            theme_tint="#D1FAE5",
            is_human=True,
        )
    ]

    if mode_slug == "group_discussion":
        participants.extend([
            SessionParticipant(
                session_id=session_obj.id,
                participant_key="ai_moderator",
                display_name="AI Moderator",
                role_label="Moderator",
                tts_voice="alloy",
                theme_tint="#DBEAFE",
                is_human=False,
            ),
            SessionParticipant(
                session_id=session_obj.id,
                participant_key="ai_supporter",
                display_name="AI Supporter",
                role_label="Supporter",
                tts_voice="nova",
                theme_tint="#FFEDD5",
                is_human=False,
            ),
            SessionParticipant(
                session_id=session_obj.id,
                participant_key="ai_opponent",
                display_name="AI Opponent",
                role_label="Opponent",
                tts_voice="onyx",
                theme_tint="#EDE9FE",
                is_human=False,
            ),
        ])
    else:
        participants.append(
            SessionParticipant(
                session_id=session_obj.id,
                participant_key="ai_coach",
                display_name="Conversa Coach",
                role_label="AI Coach",
                tts_voice=preferred_voice,
                theme_tint="#DBEAFE",
                is_human=False,
            )
        )

    db.add_all(participants)
    await db.commit()

    # Reload with relationships & add opening AI prompt
    session_obj = await load_session_for_user(db, session_obj.id, user_id)
    first_ai = next((p for p in session_obj.participants if not p.is_human), None)
    if first_ai:
        greeting = await generate_opening_greeting(session_obj, first_ai)
        await save_message(db, session_obj.id, first_ai, greeting)
        session_obj = await load_session_for_user(db, session_obj.id, user_id)

    return session_obj


async def create_interview_session(
    db: AsyncSession,
    user_id: str,
    job_role: str,
    company_type: str,
    experience_level: str,
    interview_type: str,
    question_count: int,
    target_duration_sec: int,
    resume_summary: str | None = None,
    template_slug: str | None = None,
) -> PracticeSession:
    mode = await db.scalar(select(PracticeMode).where(PracticeMode.slug == "interview"))
    if not mode:
        raise NotFoundError("Interview practice mode is not configured.")

    questions: list[str] = []
    if template_slug:
        tmpl = await db.scalar(
            select(InterviewTemplate).where(InterviewTemplate.slug == template_slug)
        )
        if tmpl:
            questions = list(tmpl.sample_questions)

    if not questions:
        questions = [
            f"Tell me about yourself and why you're excited about this {job_role} opportunity.",
            f"Walk me through a project or accomplishment relevant to {job_role} that you're most proud of.",
            "Describe a challenging situation where you had to collaborate across different perspectives.",
            "Tell me about a time you made a mistake or faced a setback. How did you handle it?",
            f"Where do you see yourself growing in a {experience_level}-level {job_role} role over the next year?",
            "How do you prioritize competing deadlines when everything feels urgent?",
            "What makes you a strong cultural and technical fit for this type of team?",
            "Tell me about a concept you recently learned and how you would explain it simply.",
        ]
    questions = questions[:question_count]

    user_settings = await db.scalar(select(UserSettings).where(UserSettings.user_id == user_id))
    voice = user_settings.preferred_voice if user_settings else "onyx"

    session_obj = PracticeSession(
        user_id=user_id,
        mode_id=mode.id,
        title=f"{job_role} Mock Interview",
        topic=f"{interview_type.title()} interview for {experience_level}-level {job_role} ({company_type})",
        difficulty="intermediate" if experience_level in ("intern", "entry") else "advanced",
        status="active",
        target_duration_sec=target_duration_sec,
        started_at=utc_now(),
    )
    db.add(session_obj)
    await db.flush()

    db.add(
        InterviewConfig(
            session_id=session_obj.id,
            job_role=job_role,
            company_type=company_type,
            experience_level=experience_level,
            interview_type=interview_type,
            question_count=len(questions),
            current_question_index=0,
            resume_summary=resume_summary,
            questions_json=questions,
        )
    )
    db.add_all([
        SessionParticipant(
            session_id=session_obj.id,
            participant_key="user",
            display_name="You",
            role_label="Candidate",
            theme_tint="#D1FAE5",
            is_human=True,
        ),
        SessionParticipant(
            session_id=session_obj.id,
            participant_key="interviewer",
            display_name="AI Interviewer",
            role_label=company_type,
            tts_voice=voice,
            theme_tint="#FFEDD5",
            is_human=False,
        ),
    ])
    await db.commit()

    session_obj = await load_session_for_user(db, session_obj.id, user_id)
    interviewer = next((p for p in session_obj.participants if not p.is_human), None)
    if interviewer:
        greeting = await generate_opening_greeting(session_obj, interviewer)
        await save_message(db, session_obj.id, interviewer, greeting)
        await db.commit()
        session_obj = await load_session_for_user(db, session_obj.id, user_id)

    return session_obj


async def load_session_for_user(
    db: AsyncSession,
    session_id: str,
    user_id: str,
) -> PracticeSession:
    session_obj = await db.scalar(
        select(PracticeSession)
        .execution_options(populate_existing=True)
        .options(
            selectinload(PracticeSession.mode),
            selectinload(PracticeSession.gd_topic),
            selectinload(PracticeSession.participants),
            selectinload(PracticeSession.interview_config),
            selectinload(PracticeSession.analysis),
            selectinload(PracticeSession.messages),
        )
        .where(PracticeSession.id == session_id, PracticeSession.user_id == user_id)
    )
    if not session_obj:
        raise NotFoundError("Practice session not found.")
    return session_obj


def serialize_session(session_obj: PracticeSession, include_messages: bool = False) -> dict:
    settings = get_settings()
    participants_map = {p.id: p for p in session_obj.participants}
    data = {
        "id": session_obj.id,
        "mode_slug": session_obj.mode.slug,
        "mode_name": session_obj.mode.name,
        "title": session_obj.title,
        "topic": session_obj.topic,
        "difficulty": session_obj.difficulty,
        "status": session_obj.status,
        "target_duration_sec": session_obj.target_duration_sec,
        "actual_duration_sec": session_obj.actual_duration_sec,
        "started_at": session_obj.started_at,
        "ended_at": session_obj.ended_at,
        "created_at": session_obj.created_at,
        "overall_score": session_obj.analysis.overall_score if session_obj.analysis else None,
        "score_tier": session_obj.analysis.score_tier if session_obj.analysis else None,
        "participants": [
            {
                "id": p.id,
                "participant_key": p.participant_key,
                "display_name": p.display_name,
                "role_label": p.role_label,
                "tts_voice": p.tts_voice,
                "theme_tint": p.theme_tint,
                "is_human": p.is_human,
            }
            for p in session_obj.participants
        ],
        "interview_config": (
            {
                "job_role": session_obj.interview_config.job_role,
                "company_type": session_obj.interview_config.company_type,
                "experience_level": session_obj.interview_config.experience_level,
                "interview_type": session_obj.interview_config.interview_type,
                "question_count": session_obj.interview_config.question_count,
                "current_question_index": session_obj.interview_config.current_question_index,
                "questions_json": session_obj.interview_config.questions_json,
            }
            if session_obj.interview_config
            else None
        ),
        "gd_tips": list(session_obj.gd_topic.tips) if session_obj.gd_topic else [
            "Share your opinion clearly",
            "Consider different views",
            "Keep the discussion respectful",
        ],
        "provider_mode": "live" if (settings.has_openai and settings.has_deepgram) else "demo",
    }
    if include_messages:
        data["messages"] = [
            {
                "id": m.id,
                "sequence_num": m.sequence_num,
                "participant_id": m.participant_id,
                "participant_key": participants_map[m.participant_id].participant_key if m.participant_id in participants_map else "unknown",
                "display_name": participants_map[m.participant_id].display_name if m.participant_id in participants_map else "Speaker",
                "is_human": participants_map[m.participant_id].is_human if m.participant_id in participants_map else False,
                "content": m.content,
                "word_count": m.word_count,
                "duration_ms": m.duration_ms,
                "confidence_score": m.confidence_score,
                "filler_words_json": m.filler_words_json or {},
                "instant_feedback_json": m.instant_feedback_json,
                "created_at": m.created_at,
            }
            for m in session_obj.messages
        ]
    return data


def _default_topic_for_mode(mode_slug: str) -> str:
    return {
        "daily_conversation": "The role of AI in education and everyday creativity",
        "debate": "Should colleges replace traditional exams with project-based assessments?",
        "presentation": "Pitch your favorite innovation in 3 minutes with clear storytelling",
        "real_life": "Introducing yourself and making a memorable impression at a tech meetup",
    }.get(mode_slug, "Building confidence through clear communication")

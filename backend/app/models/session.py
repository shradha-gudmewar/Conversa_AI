from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, JSONType, UUIDPrimaryKeyMixin, utc_now

if TYPE_CHECKING:
    from app.models.analysis import SessionAnalysis
    from app.models.practice import GroupDiscussionTopic, PracticeMode
    from app.models.user import User


class PracticeSession(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "sessions"
    __table_args__ = (
        Index("ix_sessions_user_created", "user_id", "created_at"),
        Index("ix_sessions_user_status", "user_id", "status"),
    )

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    mode_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("practice_modes.id"), nullable=False
    )
    gd_topic_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("group_discussion_topics.id"), nullable=True
    )
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    topic: Mapped[str] = mapped_column(Text, nullable=False)
    difficulty: Mapped[str] = mapped_column(String(20), default="intermediate", nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="created", nullable=False)
    target_duration_sec: Mapped[int] = mapped_column(Integer, default=600, nullable=False)
    actual_duration_sec: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="sessions")
    mode: Mapped["PracticeMode"] = relationship()
    gd_topic: Mapped["GroupDiscussionTopic | None"] = relationship()
    interview_config: Mapped["InterviewConfig | None"] = relationship(
        back_populates="session", uselist=False, cascade="all, delete-orphan"
    )
    participants: Mapped[list["SessionParticipant"]] = relationship(
        back_populates="session", cascade="all, delete-orphan"
    )
    messages: Mapped[list["SessionMessage"]] = relationship(
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="SessionMessage.sequence_num",
    )
    analysis: Mapped["SessionAnalysis | None"] = relationship(
        back_populates="session", uselist=False, cascade="all, delete-orphan"
    )


class InterviewConfig(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "interview_configs"

    session_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    job_role: Mapped[str] = mapped_column(String(120), nullable=False)
    company_type: Mapped[str] = mapped_column(String(80), default="Tech Startup", nullable=False)
    experience_level: Mapped[str] = mapped_column(String(30), default="entry", nullable=False)
    interview_type: Mapped[str] = mapped_column(String(40), default="mixed", nullable=False)
    question_count: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    current_question_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    resume_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    questions_json: Mapped[list[str]] = mapped_column(JSONType, default=list, nullable=False)

    session: Mapped["PracticeSession"] = relationship(back_populates="interview_config")


class SessionParticipant(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "session_participants"
    __table_args__ = (
        UniqueConstraint("session_id", "participant_key", name="uq_session_participant_key"),
    )

    session_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False
    )
    participant_key: Mapped[str] = mapped_column(String(40), nullable=False)
    display_name: Mapped[str] = mapped_column(String(80), nullable=False)
    role_label: Mapped[str] = mapped_column(String(60), nullable=False)
    tts_voice: Mapped[str | None] = mapped_column(String(32), nullable=True)
    system_persona: Mapped[str | None] = mapped_column(Text, nullable=True)
    theme_tint: Mapped[str] = mapped_column(String(16), default="#DBEAFE", nullable=False)
    is_human: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    session: Mapped["PracticeSession"] = relationship(back_populates="participants")
    messages: Mapped[list["SessionMessage"]] = relationship(back_populates="participant")


class SessionMessage(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "conversations"
    __table_args__ = (
        UniqueConstraint("session_id", "sequence_num", name="uq_session_message_seq"),
        Index("ix_messages_session_created", "session_id", "created_at"),
    )

    session_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False
    )
    participant_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("session_participants.id", ondelete="CASCADE"), nullable=False
    )
    sequence_num: Mapped[int] = mapped_column(Integer, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    word_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    duration_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    confidence_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    filler_words_json: Mapped[dict] = mapped_column(JSONType, default=dict, nullable=False)
    instant_feedback_json: Mapped[list | None] = mapped_column(JSONType, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )

    session: Mapped["PracticeSession"] = relationship(back_populates="messages")
    participant: Mapped["SessionParticipant"] = relationship(back_populates="messages")


# Add SpeechMetric ORM model tied to sessions & conversations
class SpeechMetric(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "speech_metrics"
    __table_args__ = (
        Index("ix_speech_metrics_session", "session_id", "recorded_at"),
    )

    session_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False
    )
    conversation_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("conversations.id", ondelete="SET NULL"), nullable=True
    )
    wpm: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    word_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    duration_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    pause_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    filler_word_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    filler_breakdown_json: Mapped[dict] = mapped_column(JSONType, default=dict, nullable=False)
    pronunciation_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    clarity_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    lexical_diversity: Mapped[float | None] = mapped_column(Float, nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )

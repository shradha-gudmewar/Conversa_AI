
from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import (
    Base,
    JSONType,
    UUIDPrimaryKeyMixin,
    utc_now,
)


class PracticeMode(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "practice_modes"

    slug: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    short_description: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    icon_name: Mapped[str] = mapped_column(String(40), nullable=False)
    theme_tint: Mapped[str] = mapped_column(String(16), nullable=False)
    accent_color: Mapped[str] = mapped_column(String(16), nullable=False)
    default_duration_sec: Mapped[int] = mapped_column(Integer, default=600, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class GroupDiscussionTopic(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "group_discussion_topics"
    __table_args__ = (
        Index("ix_gd_topics_cat_diff", "category", "difficulty"),
    )

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)
    difficulty: Mapped[str] = mapped_column(
        String(20), default="intermediate", nullable=False
    )
    tips: Mapped[list[str]] = mapped_column(JSONType, default=list, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class UserGDTopicHistory(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "user_gd_topic_history"
    __table_args__ = (
        Index(
            "ix_user_gd_topic_history_user_seen",
            "user_id",
            "seen_at",
        ),
        Index(
            "ix_user_gd_topic_history_user_topic",
            "user_id",
            "topic_id",
            unique=True,
        ),
    )

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )

    topic_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("group_discussion_topics.id", ondelete="CASCADE"),
        nullable=False,
    )

    seen_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )


class InterviewTemplate(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "interview_templates"

    slug: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)
    job_role: Mapped[str] = mapped_column(String(120), nullable=False)
    company_type: Mapped[str] = mapped_column(String(80), nullable=False)
    experience_level: Mapped[str] = mapped_column(String(30), nullable=False)
    interview_type: Mapped[str] = mapped_column(String(40), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    sample_questions: Mapped[list[str]] = mapped_column(
        JSONType, default=list, nullable=False
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

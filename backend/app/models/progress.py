from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    Date,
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

from app.db.base import Base, UUIDPrimaryKeyMixin, utc_now

if TYPE_CHECKING:
    from app.models.user import User


class DailyProgressSnapshot(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "progress"
    __table_args__ = (
        UniqueConstraint("user_id", "snapshot_date", name="uq_user_snapshot_date"),
        Index("ix_snapshots_user_date", "user_id", "snapshot_date"),
    )

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    snapshot_date: Mapped[date] = mapped_column(Date, nullable=False)
    sessions_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    practice_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    avg_overall_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_fluency: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_grammar: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_vocabulary: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_clarity: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_pronunciation: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_speaking_speed: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_wpm: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    total_filler_words: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    user: Mapped["User"] = relationship(back_populates="snapshots")


class UserStreak(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "user_streaks"

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    current_streak: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    longest_streak: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_practice_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_sessions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_practice_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="streak")


class CoachingTip(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "coaching_tips"

    category: Mapped[str] = mapped_column(String(40), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class Notification(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "notifications"
    __table_args__ = (
        Index("ix_notifications_user_read_created", "user_id", "is_read", "created_at"),
    )

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    type: Mapped[str] = mapped_column(String(40), default="info", nullable=False)
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    action_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="notifications")

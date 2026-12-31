from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, JSONType, UUIDPrimaryKeyMixin, utc_now

if TYPE_CHECKING:
    from app.models.session import PracticeSession


class SessionAnalysis(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "session_reports"

    session_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    overall_score: Mapped[int] = mapped_column(Integer, nullable=False)
    score_tier: Mapped[str] = mapped_column(String(30), nullable=False)
    fluency_score: Mapped[int] = mapped_column(Integer, nullable=False)
    grammar_score: Mapped[int] = mapped_column(Integer, nullable=False)
    vocabulary_score: Mapped[int] = mapped_column(Integer, nullable=False)
    clarity_score: Mapped[int] = mapped_column(Integer, nullable=False)
    pronunciation_score: Mapped[int] = mapped_column(Integer, nullable=False)
    speaking_speed_score: Mapped[int] = mapped_column(Integer, nullable=False)
    wpm: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_words: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    filler_word_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    filler_breakdown_json: Mapped[dict] = mapped_column(JSONType, default=dict, nullable=False)
    summary_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    next_session_recommendation: Mapped[str] = mapped_column(Text, default="", nullable=False)
    raw_metrics_json: Mapped[dict] = mapped_column(JSONType, default=dict, nullable=False)
    analyzed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )

    session: Mapped["PracticeSession"] = relationship(back_populates="analysis")
    feedback_items: Mapped[list["SessionFeedbackItem"]] = relationship(
        back_populates="analysis",
        cascade="all, delete-orphan",
        order_by="SessionFeedbackItem.priority",
    )


class SessionFeedbackItem(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "feedback"
    __table_args__ = (Index("ix_feedback_analysis_type", "analysis_id", "item_type"),)

    analysis_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("session_reports.id", ondelete="CASCADE"), nullable=False
    )
    item_type: Mapped[str] = mapped_column(String(20), nullable=False)  # strength | improvement | tip
    category: Mapped[str] = mapped_column(String(30), default="general", nullable=False)
    title: Mapped[str] = mapped_column(String(140), nullable=False)
    detail: Mapped[str] = mapped_column(Text, default="", nullable=False)
    example_quote: Mapped[str | None] = mapped_column(Text, nullable=True)
    priority: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    analysis: Mapped["SessionAnalysis"] = relationship(back_populates="feedback_items")

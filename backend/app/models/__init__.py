from app.models.analysis import SessionAnalysis, SessionFeedbackItem
from app.models.practice import GroupDiscussionTopic, InterviewTemplate, PracticeMode
from app.models.progress import CoachingTip, DailyProgressSnapshot, Notification, UserStreak
from app.models.session import (
    InterviewConfig,
    PracticeSession,
    SessionMessage,
    SessionParticipant,
    SpeechMetric,
)
from app.models.user import RefreshToken, User, UserSettings

# Domain-aligned aliases matching Conversa AI schema terminology
Session = PracticeSession
Conversation = SessionMessage
Feedback = SessionFeedbackItem
SessionReport = SessionAnalysis
Progress = DailyProgressSnapshot

__all__ = [
    "User",
    "UserSettings",
    "RefreshToken",
    "PracticeMode",
    "GroupDiscussionTopic",
    "InterviewTemplate",
    "PracticeSession",
    "Session",
    "InterviewConfig",
    "SessionParticipant",
    "SessionMessage",
    "Conversation",
    "SpeechMetric",
    "SessionAnalysis",
    "SessionReport",
    "SessionFeedbackItem",
    "Feedback",
    "DailyProgressSnapshot",
    "Progress",
    "UserStreak",
    "CoachingTip",
    "Notification",
]

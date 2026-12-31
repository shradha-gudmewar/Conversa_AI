from datetime import date, datetime
from pydantic import BaseModel, ConfigDict, Field


class PracticeModeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    name: str
    short_description: str
    description: str
    icon_name: str
    theme_tint: str
    accent_color: str
    default_duration_sec: int
    display_order: int


class GroupDiscussionTopicResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    prompt: str
    category: str
    difficulty: str
    tips: list[str]


class InterviewTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    job_role: str
    company_type: str
    experience_level: str
    interview_type: str
    description: str
    sample_questions: list[str]


class CreateSessionRequest(BaseModel):
    mode_slug: str
    title: str | None = Field(default=None, max_length=160)
    topic: str | None = Field(default=None, max_length=500)
    gd_topic_id: str | None = None
    difficulty: str = Field(default="intermediate", pattern="^(beginner|intermediate|advanced)$")
    target_duration_sec: int = Field(default=600, ge=120, le=1800)


class CreateInterviewSessionRequest(BaseModel):
    job_role: str = Field(min_length=2, max_length=120)
    company_type: str = Field(default="Product Tech Company", max_length=80)
    experience_level: str = Field(default="entry", pattern="^(intern|entry|mid|senior)$")
    interview_type: str = Field(default="mixed", pattern="^(behavioral|technical|hr|mixed)$")
    question_count: int = Field(default=5, ge=3, le=10)
    target_duration_sec: int = Field(default=900, ge=300, le=1800)
    resume_summary: str | None = Field(default=None, max_length=2000)
    template_slug: str | None = None


class SessionParticipantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    participant_key: str
    display_name: str
    role_label: str
    tts_voice: str | None = None
    theme_tint: str
    is_human: bool


class SessionMessageResponse(BaseModel):
    id: str
    sequence_num: int
    participant_id: str
    participant_key: str
    display_name: str
    is_human: bool
    content: str
    word_count: int
    duration_ms: int | None = None
    confidence_score: float | None = None
    filler_words_json: dict = Field(default_factory=dict)
    instant_feedback_json: list | None = None
    created_at: datetime


class InterviewConfigResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    job_role: str
    company_type: str
    experience_level: str
    interview_type: str
    question_count: int
    current_question_index: int
    questions_json: list[str]


class PracticeSessionResponse(BaseModel):
    id: str
    mode_slug: str
    mode_name: str
    title: str
    topic: str
    difficulty: str
    status: str
    target_duration_sec: int
    actual_duration_sec: int
    started_at: datetime | None = None
    ended_at: datetime | None = None
    created_at: datetime
    overall_score: int | None = None
    score_tier: str | None = None
    participants: list[SessionParticipantResponse] = Field(default_factory=list)
    interview_config: InterviewConfigResponse | None = None
    gd_tips: list[str] = Field(default_factory=list)
    provider_mode: str = "demo"


class PracticeSessionDetailResponse(PracticeSessionResponse):
    messages: list[SessionMessageResponse] = Field(default_factory=list)


class FeedbackItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    item_type: str
    category: str
    title: str
    detail: str
    example_quote: str | None = None
    priority: int


class SessionReportResponse(BaseModel):
    session_id: str
    student_name: str = ""
    student_email: str = ""
    title: str
    mode_slug: str
    mode_name: str
    topic: str
    difficulty: str
    actual_duration_sec: int
    completed_at: datetime
    overall_score: int
    score_tier: str
    is_incomplete: bool = False
    fluency_score: int
    grammar_score: int
    vocabulary_score: int
    clarity_score: int
    pronunciation_score: int
    pronunciation_available: bool = False
    pronunciation_note: str = ""
    speaking_speed_score: int
    wpm: int
    total_words: int
    filler_word_count: int
    filler_breakdown: dict[str, int]
    summary_text: str
    next_session_recommendation: str
    score_explanations: dict[str, str] = Field(default_factory=dict)
    strengths: list[FeedbackItemResponse]
    improvements: list[FeedbackItemResponse]
    tips: list[FeedbackItemResponse]
    transcript: list[SessionMessageResponse] = Field(default_factory=list)
    gd_metrics: dict | None = None


class SessionReportListItem(BaseModel):
    session_id: str
    title: str
    mode_slug: str
    mode_name: str
    overall_score: int
    score_tier: str
    wpm: int
    filler_word_count: int
    actual_duration_sec: int
    completed_at: datetime


class EndSessionRequest(BaseModel):
    actual_duration_sec: int | None = Field(default=None, ge=0, le=7200)


class SubmitTurnRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    duration_ms: int | None = Field(default=None, ge=100, le=300000)


class DailyPoint(BaseModel):
    date: date
    label: str
    score: float
    practice_minutes: int
    sessions_completed: int
    wpm: float
    filler_words: int


class DashboardKpiResponse(BaseModel):
    overall_score: int
    score_delta_pct: int
    total_practice_hours: float
    hours_delta_pct: int
    current_streak: int
    streak_delta: int
    total_sessions: int


class CoachingTipResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    category: str
    content: str


class DashboardSummaryResponse(BaseModel):
    kpis: DashboardKpiResponse
    progress_series: list[DailyPoint]
    practice_modes: list[PracticeModeResponse]
    pro_tip: CoachingTipResponse | None
    recent_reports: list[SessionReportListItem]
    ai_providers: dict[str, bool]


class SkillAverage(BaseModel):
    skill: str
    score: float
    full_mark: int = 100


class ProgressOverviewResponse(BaseModel):
    range_days: int
    trend: list[DailyPoint]
    skill_radar: list[SkillAverage]
    current_streak: int
    longest_streak: int
    total_practice_minutes: int
    total_sessions: int
    avg_score: float
    avg_wpm: float
    active_dates: list[str]
    milestones: list[dict]
    performance_comparison: list[dict] = Field(default_factory=list)


class AnalysisOverviewResponse(BaseModel):
    total_sessions_analyzed: int
    avg_overall_score: float
    avg_wpm: float
    avg_filler_per_session: float
    filler_totals: dict[str, int]
    skill_breakdown: list[SkillAverage]
    recent_insights: list[dict]
    pacing_distribution: list[dict]


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    type: str
    title: str
    body: str
    is_read: bool
    action_url: str | None = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: list[NotificationResponse]
    unread_count: int

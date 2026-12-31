export interface UserProfile {
  id: string
  email: string
  full_name: string
  avatar_url?: string | null
  role: string
  plan_tier: string
  is_active: boolean
  email_verified: boolean
  created_at: string
}

export interface UserSettings {
  preferred_voice: string
  speech_rate: number
  ai_difficulty: 'beginner' | 'intermediate' | 'advanced'
  coaching_style: 'supportive' | 'direct' | 'strict'
  accent_preference: string
  target_daily_minutes: number
  live_feedback_enabled: boolean
  email_reports_enabled: boolean
  updated_at: string
}

export interface PracticeMode {
  id: string
  slug: string
  name: string
  short_description: string
  description: string
  icon_name: string
  theme_tint: string
  accent_color: string
  default_duration_sec: number
  display_order: number
}

export interface GroupDiscussionTopic {
  id: string
  title: string
  prompt: string
  category: string
  difficulty: string
  tips: string[]
}

export interface InterviewTemplate {
  id: string
  slug: string
  job_role: string
  company_type: string
  experience_level: string
  interview_type: string
  description: string
  sample_questions: string[]
}

export interface SessionParticipant {
  id: string
  participant_key: string
  display_name: string
  role_label: string
  tts_voice?: string | null
  theme_tint: string
  is_human: boolean
}

export interface InstantFeedbackMeta {
  summary: string
  did_well: string
  needs_improvement: string
  actionable_suggestion: string
  corrected_sentence: string | null
  better_structure: string
  grammar_issues: Array<{ original: string; correction: string; explanation: string }>
  transcript_analysis: {
    word_count: number
    sentence_clarity_score: number
    response_relevance_score: number
    vocabulary_diversity: { unique_words: number; type_token_ratio: number }
    repeated_words: Record<string, number>
    filler_words: { total: number; breakdown: Record<string, number> }
  }
  audio_analysis: {
    speaking_speed_wpm: number | null
    pronunciation_assessment: { available: boolean; score: number | null; note: string }
    observable_delivery_patterns: string[]
  }
}

export interface InstantFeedbackItem {
  kind: 'positive' | 'tip'
  text: string
  meta?: InstantFeedbackMeta
}

export interface SessionMessage {
  id: string
  sequence_num: number
  participant_id?: string
  participant_key: string
  display_name: string
  is_human: boolean
  content: string
  word_count?: number
  duration_ms?: number | null
  confidence_score?: number | null
  filler_words_json?: Record<string, number>
  instant_feedback_json?: InstantFeedbackItem[] | null
  created_at: string
}

export interface InterviewConfig {
  job_role: string
  company_type: string
  experience_level: string
  interview_type: string
  question_count: number
  current_question_index: number
  questions_json: string[]
}

export interface PracticeSession {
  id: string
  mode_slug: string
  mode_name: string
  title: string
  topic: string
  difficulty: string
  status: string
  target_duration_sec: number
  actual_duration_sec: number
  started_at?: string | null
  ended_at?: string | null
  created_at: string
  overall_score?: number | null
  score_tier?: string | null
  participants: SessionParticipant[]
  interview_config?: InterviewConfig | null
  gd_tips: string[]
  provider_mode: 'live' | 'demo'
  messages?: SessionMessage[]
}

export interface FeedbackItem {
  id: string
  item_type: 'strength' | 'improvement' | 'tip'
  category: string
  title: string
  detail: string
  example_quote?: string | null
  priority: number
}

export interface GroupDiscussionMetrics {
  participation_score: number
  argument_quality_score: number
  clarity_score: number
  vocabulary_score: number
  fluency_score: number
  relevance_score: number
  response_quality_score: number
  student_turns: number
  total_turns: number
  student_turn_share_pct: number
}

export interface SessionReport {
  session_id: string
  student_name?: string
  student_email?: string
  title: string
  mode_slug: string
  mode_name: string
  topic: string
  difficulty: string
  actual_duration_sec: number
  completed_at: string
  overall_score: number
  score_tier: string
  is_incomplete?: boolean
  fluency_score: number
  grammar_score: number
  vocabulary_score: number
  clarity_score: number
  pronunciation_score: number
  pronunciation_available?: boolean
  pronunciation_note?: string
  speaking_speed_score: number
  wpm: number
  total_words: number
  filler_word_count: number
  filler_breakdown: Record<string, number>
  summary_text: string
  next_session_recommendation: string
  score_explanations?: Record<string, string>
  strengths: FeedbackItem[]
  improvements: FeedbackItem[]
  tips: FeedbackItem[]
  transcript: SessionMessage[]
  gd_metrics?: GroupDiscussionMetrics | null
}

export interface SessionReportListItem {
  session_id: string
  title: string
  mode_slug: string
  mode_name: string
  overall_score: number
  score_tier: string
  wpm: number
  filler_word_count: number
  actual_duration_sec: number
  completed_at: string
}

export interface DailyPoint {
  date: string
  label: string
  score: number
  practice_minutes: number
  sessions_completed: number
  wpm: number
  filler_words: number
}

export interface CoachingTip {
  id: string
  category: string
  content: string
}

export interface DashboardSummary {
  kpis: {
    overall_score: number
    score_delta_pct: number
    total_practice_hours: number
    hours_delta_pct: number
    current_streak: number
    streak_delta: number
    total_sessions: number
  }
  progress_series: DailyPoint[]
  practice_modes: PracticeMode[]
  pro_tip: CoachingTip | null
  recent_reports: SessionReportListItem[]
  ai_providers: {
    openai_configured: boolean
    deepgram_configured: boolean
  }
}

export interface SkillAverage {
  skill: string
  score: number
  full_mark: number
}

export interface ProgressOverview {
  range_days: number
  trend: DailyPoint[]
  skill_radar: SkillAverage[]
  current_streak: number
  longest_streak: number
  total_practice_minutes: number
  total_sessions: number
  avg_score: number
  avg_wpm: number
  active_dates: string[]
  milestones: Array<{ title: string; achieved: boolean; target: string }>
  performance_comparison?: Array<{ skill: string; recent: number; previous: number }>
}

export interface AnalysisOverview {
  total_sessions_analyzed: number
  avg_overall_score: number
  avg_wpm: number
  avg_filler_per_session: number
  filler_totals: Record<string, number>
  skill_breakdown: SkillAverage[]
  recent_insights: Array<{
    session_id: string
    title: string
    score: number
    summary: string
    date: string
  }>
  pacing_distribution: Array<{ label: string; count: number }>
}

export interface NotificationItem {
  id: string
  type: string
  title: string
  body: string
  is_read: boolean
  action_url?: string | null
  created_at: string
}

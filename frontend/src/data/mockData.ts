import type {
  AnalysisOverview,
  DashboardSummary,
  GroupDiscussionTopic,
  InterviewTemplate,
  NotificationItem,
  PracticeMode,
  PracticeSession,
  ProgressOverview,
  SessionReport,
  SessionReportListItem,
  UserProfile,
  UserSettings,
} from '../types'

/**
 * Isolated mock dataset for Conversa AI frontend UI development.
 * Kept strictly separate from backend API services (src/services/api.ts).
 */

export const MOCK_USER: UserProfile = {
  id: 'demo-user-01',
  email: 'shradha@conversa-ai.app',
  full_name: 'Shradha Verma',
  avatar_url: null,
  role: 'student',
  plan_tier: 'pro',
  is_active: true,
  email_verified: true,
  created_at: '2026-10-12T08:00:00Z',
}

export const MOCK_SETTINGS: UserSettings = {
  preferred_voice: 'nova',
  speech_rate: 1.0,
  ai_difficulty: 'intermediate',
  coaching_style: 'supportive',
  accent_preference: 'en-US',
  target_daily_minutes: 15,
  live_feedback_enabled: true,
  email_reports_enabled: true,
  updated_at: new Date().toISOString(),
}

export const MOCK_PRACTICE_MODES: PracticeMode[] = [
  {
    id: 'mode-daily',
    slug: 'daily_conversation',
    name: 'Daily Conversation',
    short_description: 'Natural everyday dialogues to build fluency and spontaneity.',
    description:
      'Practice casual conversations, storytelling, opinions, and quick follow-up questions with your AI coach.',
    icon_name: 'MessageCircle',
    theme_tint: '#DBEAFE',
    accent_color: '#2563EB',
    default_duration_sec: 600,
    display_order: 1,
  },
  {
    id: 'mode-debate',
    slug: 'debate',
    name: 'Debate',
    short_description: 'Sharpen persuasion, structure arguments, and handle rebuttals.',
    description:
      'Pick a motion and defend your stance against an articulate AI challenger with structured reasoning feedback.',
    icon_name: 'Scale',
    theme_tint: '#EDE9FE',
    accent_color: '#7C3AED',
    default_duration_sec: 600,
    display_order: 2,
  },
  {
    id: 'mode-gd',
    slug: 'group_discussion',
    name: 'Group Discussion',
    short_description: 'Collaborate and lead inside a 4-speaker AI discussion room.',
    description:
      'Join an AI Moderator, AI Supporter, and AI Opponent to master turn-taking, active listening, and balanced arguments.',
    icon_name: 'Users',
    theme_tint: '#D1FAE5',
    accent_color: '#16A085',
    default_duration_sec: 600,
    display_order: 3,
  },
  {
    id: 'mode-interview',
    slug: 'interview',
    name: 'Interview',
    short_description: 'Mock HR, behavioral, and technical interviews with STAR feedback.',
    description:
      'Configure your target role, company style, and experience level for realistic mock interviews and instant evaluation.',
    icon_name: 'Briefcase',
    theme_tint: '#FFEDD5',
    accent_color: '#EA580C',
    default_duration_sec: 900,
    display_order: 4,
  },
  {
    id: 'mode-presentation',
    slug: 'presentation',
    name: 'Presentation',
    short_description: 'Deliver pitches and talks with pacing and clarity coaching.',
    description:
      'Rehearse keynote openings, project demos, and elevator pitches while tracking speaking speed and filler words.',
    icon_name: 'Presentation',
    theme_tint: '#E0E7FF',
    accent_color: '#4F46E5',
    default_duration_sec: 600,
    display_order: 5,
  },
  {
    id: 'mode-real-life',
    slug: 'real_life',
    name: 'Real-Life Situations',
    short_description: 'Role-play networking, negotiations, customer calls, and travel.',
    description:
      'Build confidence for high-stakes everyday scenarios with realistic AI role-play partners and practical phrasing tips.',
    icon_name: 'Sparkles',
    theme_tint: '#CCFBF1',
    accent_color: '#0D9488',
    default_duration_sec: 300,
    display_order: 6,
  },
]

export const MODE_TOPIC_SUGGESTIONS: Record<string, string[]> = {
  daily_conversation: [
    'The role of AI in education',
    'How social media shapes modern friendships',
    'Balancing ambition and personal well-being',
    'A travel memory that changed your perspective',
  ],
  debate: [
    'Should universities replace exams with project assessments?',
    'Is remote work better for early-career growth?',
    'Should AI-generated art compete with human art?',
    'Are 4-day workweeks sustainable for startups?',
  ],
  group_discussion: [
    'Will Artificial Intelligence replace human jobs?',
    'Remote work vs. office collaboration',
    'Are university degrees still worth the investment?',
    'Can sustainable growth solve climate change?',
  ],
  interview: [
    'Software Engineer — Product Tech Company',
    'Product Manager — SaaS Startup',
    'Data Analyst — Enterprise Analytics',
    'Campus / HR Generalist Interview',
  ],
  presentation: [
    'Pitch your favorite tech product in 3 minutes',
    'Presenting a college capstone project to judges',
    'Explaining a complex idea to a non-technical audience',
    'Quarterly team update & key takeaways',
  ],
  real_life: [
    'Networking with a mentor at a tech conference',
    'Negotiating a flexible project deadline with your manager',
    'Resolving a miscommunication with a teammate',
    'Introducing yourself on your first day at a new job',
  ],
}

export const MOCK_GD_TOPICS: GroupDiscussionTopic[] = [
  {
    id: 'gd-topic-1',
    title: 'Will Artificial Intelligence replace human jobs?',
    prompt:
      'Discuss whether AI will primarily eliminate human roles or augment workers and create entirely new industries over the next decade.',
    category: 'Technology',
    difficulty: 'intermediate',
    tips: [
      'Share your opinion clearly with a concrete example',
      'Acknowledge and consider differing viewpoints',
      'Keep your delivery calm, concise, and respectful',
    ],
  },
  {
    id: 'gd-topic-2',
    title: 'Remote work vs. office collaboration',
    prompt:
      'Evaluate the trade-offs between fully remote teams, hybrid policies, and full-time in-office culture for innovation and well-being.',
    category: 'Workplace',
    difficulty: 'beginner',
    tips: [
      'Contrast productivity gains with mentorship needs',
      'Reference team size or industry context',
      'Summarize your takeaway in one crisp sentence',
    ],
  },
  {
    id: 'gd-topic-3',
    title: 'Should social media platforms verify every identity?',
    prompt:
      'Debate whether mandatory identity verification reduces misinformation or unfairly threatens privacy and free expression.',
    category: 'Society',
    difficulty: 'advanced',
    tips: [
      'Distinguish anonymity from accountability',
      'Propose a balanced middle ground',
      'Respond directly to the previous speaker',
    ],
  },
  {
    id: 'gd-topic-4',
    title: 'Are university degrees still worth the investment?',
    prompt:
      'Examine how rising tuition, online credentials, and skills-based hiring are reshaping traditional higher education.',
    category: 'Education',
    difficulty: 'beginner',
    tips: [
      'Compare multiple career paths objectively',
      'Use transition phrases like "Building on that..."',
      'Aim for 30–60 seconds per speaking turn',
    ],
  },
]

export const MOCK_INTERVIEW_TEMPLATES: InterviewTemplate[] = [
  {
    id: 'tmpl-swe',
    slug: 'software-engineer-entry',
    job_role: 'Software Engineer',
    company_type: 'Product Tech Company',
    experience_level: 'entry',
    interview_type: 'mixed',
    description: 'Balanced behavioral and engineering problem-solving mock interview for junior developers.',
    sample_questions: [
      'Tell me about yourself and what sparked your interest in software engineering.',
      'Walk me through a challenging project you built and the biggest technical hurdle you overcame.',
      'Describe a time you received critical feedback on your code. How did you respond?',
    ],
  },
  {
    id: 'tmpl-pm',
    slug: 'product-manager-mid',
    job_role: 'Product Manager',
    company_type: 'SaaS Startup',
    experience_level: 'mid',
    interview_type: 'behavioral',
    description: 'Focuses on stakeholder communication, prioritization, and measurable product impact.',
    sample_questions: [
      'Tell me about a product feature you shipped from discovery to launch.',
      'Describe a time engineering and design disagreed on scope. How did you resolve it?',
    ],
  },
  {
    id: 'tmpl-da',
    slug: 'data-analyst-entry',
    job_role: 'Data Analyst',
    company_type: 'Enterprise Analytics',
    experience_level: 'entry',
    interview_type: 'mixed',
    description: 'Practice translating complex insights into clear stories for non-technical stakeholders.',
    sample_questions: [
      'Tell me about a dataset you analyzed that uncovered an unexpected insight.',
      'How do you explain a statistical finding to an executive?',
    ],
  },
  {
    id: 'tmpl-hr',
    slug: 'general-hr-intern',
    job_role: 'Campus / HR Generalist',
    company_type: 'Global Corporation',
    experience_level: 'intern',
    interview_type: 'hr',
    description: 'Warm, foundational HR interview covering strengths, teamwork, and career goals.',
    sample_questions: [
      'Walk me through your background and why you applied for this role.',
      'What is one strength you bring to a collaborative team?',
    ],
  },
]

export const MOCK_RECENT_REPORTS: SessionReportListItem[] = [
  {
    session_id: 'demo-report-1',
    title: 'AI in Education Dialogue',
    mode_slug: 'daily_conversation',
    mode_name: 'Daily Conversation',
    overall_score: 85,
    score_tier: 'Excellent!',
    wpm: 128,
    filler_word_count: 2,
    actual_duration_sec: 600,
    completed_at: '2026-12-28T16:30:00Z',
  },
  {
    session_id: 'demo-report-2',
    title: 'Will AI Replace Human Jobs?',
    mode_slug: 'group_discussion',
    mode_name: 'Group Discussion',
    overall_score: 82,
    score_tier: 'Great Progress!',
    wpm: 134,
    filler_word_count: 3,
    actual_duration_sec: 600,
    completed_at: '2026-12-26T11:15:00Z',
  },
  {
    session_id: 'demo-report-3',
    title: 'Software Engineer Mock Interview',
    mode_slug: 'interview',
    mode_name: 'Interview',
    overall_score: 79,
    score_tier: 'Great Progress!',
    wpm: 118,
    filler_word_count: 4,
    actual_duration_sec: 900,
    completed_at: '2026-12-24T19:00:00Z',
  },
  {
    session_id: 'demo-report-4',
    title: 'Project-Based Exams Debate',
    mode_slug: 'debate',
    mode_name: 'Debate',
    overall_score: 76,
    score_tier: 'Great Progress!',
    wpm: 141,
    filler_word_count: 5,
    actual_duration_sec: 600,
    completed_at: '2026-12-22T14:45:00Z',
  },
]

export const MOCK_DASHBOARD_SUMMARY: DashboardSummary = {
  kpis: {
    overall_score: 78,
    score_delta_pct: 5,
    total_practice_hours: 12.5,
    hours_delta_pct: 2,
    current_streak: 7,
    streak_delta: 1,
    total_sessions: 18,
  },
  progress_series: [
    { date: '2026-12-23', label: 'Mon', score: 61, practice_minutes: 10, sessions_completed: 1, wpm: 112, filler_words: 6 },
    { date: '2026-12-24', label: 'Tue', score: 66, practice_minutes: 15, sessions_completed: 1, wpm: 118, filler_words: 5 },
    { date: '2026-12-25', label: 'Wed', score: 70, practice_minutes: 12, sessions_completed: 1, wpm: 122, filler_words: 4 },
    { date: '2026-12-26', label: 'Thu', score: 73, practice_minutes: 20, sessions_completed: 2, wpm: 126, filler_words: 3 },
    { date: '2026-12-27', label: 'Fri', score: 76, practice_minutes: 15, sessions_completed: 1, wpm: 130, filler_words: 3 },
    { date: '2026-12-28', label: 'Sat', score: 82, practice_minutes: 18, sessions_completed: 1, wpm: 129, filler_words: 2 },
    { date: '2026-12-29', label: 'Sun', score: 85, practice_minutes: 15, sessions_completed: 1, wpm: 132, filler_words: 2 },
  ],
  practice_modes: MOCK_PRACTICE_MODES,
  pro_tip: {
    id: 'tip-1',
    category: 'fillers',
    content: 'Try reducing filler words like "um", "like", and "actually" by pausing silently for one beat.',
  },
  recent_reports: MOCK_RECENT_REPORTS,
  ai_providers: {
    openai_configured: false,
    deepgram_configured: false,
  },
}

export const MOCK_SESSION_REPORT: SessionReport = {
  session_id: 'demo-report-1',
  title: 'AI in Education Dialogue',
  mode_slug: 'daily_conversation',
  mode_name: 'Daily Conversation',
  topic: 'The role of AI in education and personalized learning',
  difficulty: 'intermediate',
  actual_duration_sec: 600,
  completed_at: '2026-12-28T16:30:00Z',
  overall_score: 85,
  score_tier: 'Excellent!',
  fluency_score: 88,
  grammar_score: 80,
  vocabulary_score: 82,
  clarity_score: 90,
  pronunciation_score: 78,
  speaking_speed_score: 85,
  wpm: 128,
  total_words: 682,
  filler_word_count: 2,
  filler_breakdown: { like: 1, actually: 1 },
  summary_text:
    'Strong, articulate conversation! Your ideas flowed naturally with high clarity (90/100) and a well-balanced pace of 128 WPM. Keep sharpening sentence variety to push past 90 overall.',
  next_session_recommendation:
    'Try a 10-minute Group Discussion or Debate next to practice responding under rapid multi-speaker turn-taking.',
  strengths: [
    {
      id: 'str-1',
      item_type: 'strength',
      category: 'clarity',
      title: 'Clear expression',
      detail: 'Every point landed concisely with logical supporting examples.',
      priority: 1,
    },
    {
      id: 'str-2',
      item_type: 'strength',
      category: 'fluency',
      title: 'Good fluency',
      detail: 'Smooth transitions between thoughts with minimal hesitation.',
      priority: 2,
    },
    {
      id: 'str-3',
      item_type: 'strength',
      category: 'confidence',
      title: 'Confident delivery',
      detail: 'Steady vocal pacing around 128 WPM kept your tone composed.',
      priority: 3,
    },
  ],
  improvements: [
    {
      id: 'imp-1',
      item_type: 'improvement',
      category: 'fillers',
      title: 'Reduce filler words',
      detail: 'Swap "like" and "actually" with a brief one-second pause.',
      priority: 1,
    },
    {
      id: 'imp-2',
      item_type: 'improvement',
      category: 'grammar',
      title: 'Use complex sentences',
      detail: 'Blend connectors such as "consequently" and "although" for nuance.',
      priority: 2,
    },
    {
      id: 'imp-3',
      item_type: 'improvement',
      category: 'pronunciation',
      title: 'Refine pronunciation emphasis',
      detail: 'Slow slightly on multi-syllable keywords so every syllable carries weight.',
      priority: 3,
    },
  ],
  tips: [],
  transcript: [],
}

export const MOCK_PROGRESS_WEEKLY: ProgressOverview = {
  range_days: 7,
  trend: MOCK_DASHBOARD_SUMMARY.progress_series,
  skill_radar: [
    { skill: 'Fluency', score: 88, full_mark: 100 },
    { skill: 'Grammar', score: 80, full_mark: 100 },
    { skill: 'Vocabulary', score: 82, full_mark: 100 },
    { skill: 'Clarity', score: 90, full_mark: 100 },
    { skill: 'Pronunciation', score: 78, full_mark: 100 },
    { skill: 'Pace', score: 85, full_mark: 100 },
  ],
  current_streak: 7,
  longest_streak: 12,
  total_practice_minutes: 750,
  total_sessions: 18,
  avg_score: 78,
  avg_wpm: 128,
  active_dates: ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29'],
  milestones: [
    { title: 'First Conversation', achieved: true, target: '1 session' },
    { title: '3-Day Momentum', achieved: true, target: '3-day streak' },
    { title: 'Consistent Speaker', achieved: true, target: '5 sessions' },
    { title: 'Week Warrior', achieved: true, target: '7-day streak' },
    { title: 'Confident Voice', achieved: false, target: '80+ avg score' },
  ],
}

export const MOCK_PROGRESS_MONTHLY: ProgressOverview = {
  ...MOCK_PROGRESS_WEEKLY,
  range_days: 30,
  trend: [
    { date: '2026-12-02', label: 'Wk 1', score: 58, practice_minutes: 45, sessions_completed: 3, wpm: 108, filler_words: 18 },
    { date: '2026-12-09', label: 'Wk 2', score: 65, practice_minutes: 62, sessions_completed: 4, wpm: 116, filler_words: 14 },
    { date: '2026-12-16', label: 'Wk 3', score: 72, practice_minutes: 84, sessions_completed: 5, wpm: 122, filler_words: 9 },
    { date: '2026-12-23', label: 'Wk 4', score: 79, practice_minutes: 95, sessions_completed: 4, wpm: 128, filler_words: 6 },
    { date: '2026-12-29', label: 'Now', score: 85, practice_minutes: 60, sessions_completed: 2, wpm: 132, filler_words: 2 },
  ],
}

export const MOCK_ANALYSIS_OVERVIEW: AnalysisOverview = {
  total_sessions_analyzed: 18,
  avg_overall_score: 78.4,
  avg_wpm: 128,
  avg_filler_per_session: 3.1,
  filler_totals: { um: 16, like: 14, actually: 11, basically: 7, uh: 6 },
  skill_breakdown: MOCK_PROGRESS_WEEKLY.skill_radar,
  recent_insights: MOCK_RECENT_REPORTS.map((r) => ({
    session_id: r.session_id,
    title: r.title,
    score: r.overall_score,
    summary: `Scored ${r.overall_score}/100 at ${r.wpm} WPM with ${r.filler_word_count} filler word(s).`,
    date: r.completed_at,
  })),
  pacing_distribution: [
    { label: 'Slow (<110 WPM)', count: 2 },
    { label: 'Optimal (110–155 WPM)', count: 14 },
    { label: 'Fast (>155 WPM)', count: 2 },
  ],
}

export const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    type: 'report_ready',
    title: 'Session Report Ready',
    body: 'You scored 85/100 (Excellent!) in AI in Education Dialogue.',
    is_read: false,
    action_url: '/reports/demo-report-1',
    created_at: '2026-12-28T16:31:00Z',
  },
  {
    id: 'notif-2',
    type: 'streak',
    title: '7-Day Streak Unlocked!',
    body: 'Incredible consistency! Keep practicing daily to reach your 14-day milestone.',
    is_read: false,
    action_url: '/progress',
    created_at: '2026-12-28T09:00:00Z',
  },
]

export function createMockVoiceSession(
  modeSlug = 'daily_conversation',
  topic = 'The role of AI in education',
  durationSec = 600
): PracticeSession {
  const mode = MOCK_PRACTICE_MODES.find((m) => m.slug === modeSlug) || MOCK_PRACTICE_MODES[0]
  return {
    id: `demo-voice-${modeSlug}`,
    mode_slug: mode.slug,
    mode_name: mode.name,
    title: `${mode.name} Session`,
    topic,
    difficulty: 'intermediate',
    status: 'active',
    target_duration_sec: durationSec,
    actual_duration_sec: 0,
    created_at: new Date().toISOString(),
    provider_mode: 'demo',
    gd_tips: MOCK_GD_TOPICS[0].tips,
    participants: [
      { id: 'p-user', participant_key: 'user', display_name: 'You', role_label: 'Student', theme_tint: '#D1FAE5', is_human: true },
      { id: 'p-ai', participant_key: 'ai_coach', display_name: 'Conversa Coach', role_label: 'AI Coach', tts_voice: 'nova', theme_tint: '#DBEAFE', is_human: false },
    ],
    messages: [
      {
        id: 'm-welcome',
        sequence_num: 1,
        participant_key: 'ai_coach',
        display_name: 'Conversa Coach',
        is_human: false,
        content: `Great to see you! Today let's explore "${topic}". To kick us off, what is your perspective on this?`,
        created_at: new Date().toISOString(),
      },
    ],
  }
}

export function createMockGDSession(topicId?: string, durationSec = 600): PracticeSession {
  const topic = MOCK_GD_TOPICS.find((t) => t.id === topicId) || MOCK_GD_TOPICS[0]
  return {
    id: `demo-gd-${topic.id}`,
    mode_slug: 'group_discussion',
    mode_name: 'Group Discussion',
    title: topic.title,
    topic: topic.title,
    difficulty: topic.difficulty,
    status: 'active',
    target_duration_sec: durationSec,
    actual_duration_sec: 0,
    created_at: new Date().toISOString(),
    provider_mode: 'demo',
    gd_tips: topic.tips,
    participants: [
      { id: 'p-mod', participant_key: 'ai_moderator', display_name: 'AI Moderator', role_label: 'Moderator', theme_tint: '#DBEAFE', is_human: false },
      { id: 'p-sup', participant_key: 'ai_supporter', display_name: 'AI Supporter', role_label: 'Supporter', theme_tint: '#FFEDD5', is_human: false },
      { id: 'p-user', participant_key: 'user', display_name: 'You', role_label: 'Student', theme_tint: '#D1FAE5', is_human: true },
      { id: 'p-opp', participant_key: 'ai_opponent', display_name: 'AI Opponent', role_label: 'Opponent', theme_tint: '#EDE9FE', is_human: false },
    ],
    messages: [
      {
        id: 'gd-m1',
        sequence_num: 1,
        participant_key: 'ai_moderator',
        display_name: 'AI Moderator',
        is_human: false,
        content: `Welcome everyone! Our discussion topic is: "${topic.title}". Student, would you like to share your opening thought?`,
        created_at: new Date().toISOString(),
      },
    ],
  }
}

export function getMockAIReply(userText: string, modeSlug: string, speakerKey = 'ai_coach'): {
  reply: string
  feedback: Array<{ kind: 'positive' | 'tip'; text: string }>
} {
  const lower = userText.toLowerCase()
  const hasFillers = /\b(um|uh|like|actually|basically)\b/.test(lower)
  const words = userText.trim().split(/\s+/).length

  const feedback: Array<{ kind: 'positive' | 'tip'; text: string }> = [
    words >= 10
      ? { kind: 'positive', text: 'Good clarity and well-developed thought!' }
      : { kind: 'tip', text: 'Try expanding your point with one brief example.' },
    hasFillers
      ? { kind: 'tip', text: 'Reduce filler words — pause calmly for one beat instead.' }
      : { kind: 'positive', text: 'Zero filler words detected — crisp delivery!' },
    { kind: 'positive', text: 'Your speaking pace is great!' },
  ]

  if (modeSlug === 'group_discussion') {
    if (speakerKey === 'ai_supporter') {
      return {
        reply: 'I strongly support that point. When adopted thoughtfully, technology frees people to focus on creativity, empathy, and strategic leadership.',
        feedback,
      }
    }
    if (speakerKey === 'ai_opponent') {
      return {
        reply: 'That is a compelling perspective, though I would raise a concern about unequal access and reskilling gaps. How should we address that risk?',
        feedback,
      }
    }
    return {
      reply: 'Thank you for bridging both views clearly. Let us hear how you would summarize the strongest takeaway for this group.',
      feedback,
    }
  }

  return {
    reply: `That's a thoughtful point! Could you share a concrete real-world example that supports your view, and explain why it matters most?`,
    feedback,
  }
}

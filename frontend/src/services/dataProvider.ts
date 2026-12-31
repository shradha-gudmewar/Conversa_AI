import { api } from './api'
import {
  MOCK_ANALYSIS_OVERVIEW,
  MOCK_DASHBOARD_SUMMARY,
  MOCK_GD_TOPICS,
  MOCK_INTERVIEW_TEMPLATES,
  MOCK_NOTIFICATIONS,
  MOCK_PRACTICE_MODES,
  MOCK_PROGRESS_MONTHLY,
  MOCK_PROGRESS_WEEKLY,
  MOCK_RECENT_REPORTS,
  MOCK_SESSION_REPORT,
  MOCK_SETTINGS,
  createMockGDSession,
  createMockVoiceSession,
  getMockAIReply,
} from '../data/mockData'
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
  UserSettings,
} from '../types'

export const DEMO_MODE_KEY = 'conversa_demo_mode'

export function isDemoMode(): boolean {
  return localStorage.getItem(DEMO_MODE_KEY) === 'true'
}

export function setDemoMode(enabled: boolean): void {
  if (enabled) {
    localStorage.setItem(DEMO_MODE_KEY, 'true')
  } else {
    localStorage.removeItem(DEMO_MODE_KEY)
  }
}

/**
 * When authenticated against FastAPI, all calls hit the real backend API & database.
 * Mock data is returned ONLY when the user explicitly enters Interactive Demo mode.
 */

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  if (isDemoMode()) return MOCK_DASHBOARD_SUMMARY
  const res = await api.get<DashboardSummary>('/dashboard/summary')
  return res.data
}

export async function fetchPracticeModes(): Promise<PracticeMode[]> {
  if (isDemoMode()) return MOCK_PRACTICE_MODES
  const res = await api.get<PracticeMode[]>('/practice/modes')
  return res.data
}

export async function fetchGDTopics(): Promise<GroupDiscussionTopic[]> {
  if (isDemoMode()) return MOCK_GD_TOPICS
  const res = await api.get<GroupDiscussionTopic[]>('/group-discussions/topics')
  return res.data
}

export async function fetchInterviewPresets(): Promise<InterviewTemplate[]> {
  if (isDemoMode()) return MOCK_INTERVIEW_TEMPLATES
  const res = await api.get<InterviewTemplate[]>('/interviews/presets')
  return res.data
}

export async function fetchNotifications(): Promise<{ items: NotificationItem[]; unread_count: number }> {
  if (isDemoMode()) {
    return {
      items: MOCK_NOTIFICATIONS,
      unread_count: MOCK_NOTIFICATIONS.filter((n) => !n.is_read).length,
    }
  }
  const res = await api.get('/notifications')
  return res.data
}

export async function fetchSession(sessionId: string): Promise<PracticeSession> {
  if (sessionId.startsWith('demo-') || isDemoMode()) {
    if (sessionId.includes('gd')) {
      const topicId = sessionId.replace('demo-gd-', '')
      return createMockGDSession(topicId)
    }
    const modeSlug = sessionId.replace('demo-voice-', '') || 'daily_conversation'
    const storedTopic = sessionStorage.getItem('conversa_demo_topic') || 'The role of AI in education'
    const storedDuration = Number(sessionStorage.getItem('conversa_demo_duration') || 600)
    return createMockVoiceSession(modeSlug, storedTopic, storedDuration)
  }
  const res = await api.get<PracticeSession>(`/sessions/${sessionId}`)
  return res.data
}

export async function createOrDemoSession(payload: {
  mode_slug: string
  topic?: string
  gd_topic_id?: string
  difficulty?: string
  target_duration_sec?: number
}): Promise<PracticeSession> {
  if (payload.topic) sessionStorage.setItem('conversa_demo_topic', payload.topic)
  if (payload.target_duration_sec) {
    sessionStorage.setItem('conversa_demo_duration', String(payload.target_duration_sec))
  }
  if (isDemoMode()) {
    return payload.mode_slug === 'group_discussion'
      ? createMockGDSession(payload.gd_topic_id, payload.target_duration_sec || 600)
      : createMockVoiceSession(payload.mode_slug, payload.topic, payload.target_duration_sec || 600)
  }
  if (payload.mode_slug === 'group_discussion') {
    const res = await api.post<PracticeSession>('/group-discussions', {
      gd_topic_id: payload.gd_topic_id,
      topic: payload.topic,
      difficulty: payload.difficulty || 'intermediate',
      target_duration_sec: payload.target_duration_sec || 600,
    })
    return res.data
  }
  const res = await api.post<PracticeSession>('/sessions', payload)
  return res.data
}

export async function fetchReportsList(): Promise<SessionReportListItem[]> {
  if (isDemoMode()) return MOCK_RECENT_REPORTS
  const res = await api.get<SessionReportListItem[]>('/reports')
  return res.data
}

export async function fetchReportDetail(sessionId: string): Promise<SessionReport> {
  if (sessionId.startsWith('demo-') || isDemoMode()) {
    const match = MOCK_RECENT_REPORTS.find((r) => r.session_id === sessionId)
    if (match) {
      return {
        ...MOCK_SESSION_REPORT,
        session_id: match.session_id,
        title: match.title,
        mode_slug: match.mode_slug,
        mode_name: match.mode_name,
        overall_score: match.overall_score,
        score_tier: match.score_tier,
        wpm: match.wpm,
        filler_word_count: match.filler_word_count,
        actual_duration_sec: match.actual_duration_sec,
        completed_at: match.completed_at,
      }
    }
    return MOCK_SESSION_REPORT
  }
  const res = await api.get<SessionReport>(`/reports/${sessionId}`)
  return res.data
}

export async function fetchProgressOverview(rangeDays: 7 | 30 | 90): Promise<ProgressOverview> {
  if (isDemoMode()) {
    return rangeDays === 7 ? MOCK_PROGRESS_WEEKLY : { ...MOCK_PROGRESS_MONTHLY, range_days: rangeDays }
  }
  const res = await api.get<ProgressOverview>(`/progress/overview?range_days=${rangeDays}`)
  return res.data
}

export async function fetchAnalysisOverview(): Promise<AnalysisOverview> {
  if (isDemoMode()) return MOCK_ANALYSIS_OVERVIEW
  const res = await api.get<AnalysisOverview>('/analysis/overview')
  return res.data
}

export async function fetchUserSettings(): Promise<UserSettings> {
  if (isDemoMode()) return MOCK_SETTINGS
  const res = await api.get<UserSettings>('/users/me/settings')
  return res.data
}

export { getMockAIReply }

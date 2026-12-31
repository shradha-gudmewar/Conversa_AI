import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUp,
  Briefcase,
  Clock,
  Flame,
  Lightbulb,
  MessageCircle,
  Presentation,
  Scale,
  Sparkles,
  Target,
  Trophy,
  Users,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/ui/Card'
import { createOrDemoSession, fetchDashboardSummary } from '../../services/dataProvider'
import { useAuth } from '../../app/AuthContext'
import { formatShortDate, formatTimer, getFirstName } from '../../utils/format'
import type { DashboardSummary, PracticeMode } from '../../types'

const ICON_MAP: Record<string, React.FC<{ className?: string; style?: React.CSSProperties }>> = {
  MessageCircle,
  Scale,
  Users,
  Briefcase,
  Presentation,
  Sparkles,
}

export const DashboardPage: React.FC = () => {
  const { user, isDemo } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [startingSlug, setStartingSlug] = useState<string | null>(null)

  const loadDashboard = () => {
    setLoading(true)
    setError(null)
    fetchDashboardSummary()
      .then((res) => setData(res))
      .catch(() => setError('Could not load dashboard data. Verify the backend API is running on port 8000.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const handleModeClick = async (mode: PracticeMode) => {
    if (mode.slug === 'interview') {
      navigate('/practice/interview')
      return
    }
    setStartingSlug(mode.slug)
    try {
      const session = await createOrDemoSession({ mode_slug: mode.slug })
      if (mode.slug === 'group_discussion') {
        navigate(`/practice/group-discussion/${session.id}`)
      } else {
        navigate(`/practice/voice/${session.id}`)
      }
    } finally {
      setStartingSlug(null)
    }
  }

  return (
    <DashboardLayout
      title={`Hello, ${getFirstName(user?.full_name)}!`}
      subtitle="Ready to improve your communication skills today?"
    >
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white/80" />
          ))}
        </div>
      ) : error || !data ? (
        <Card className="text-center py-12 space-y-3">
          <p className="text-sm font-semibold text-red-600">{error || 'Unable to load dashboard.'}</p>
          <button
            onClick={loadDashboard}
            className="rounded-full bg-secondary px-5 py-2 text-xs font-semibold text-white hover:bg-secondary-hover"
          >
            Retry
          </button>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* KPI Stat Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Card className="flex items-center gap-4 hover:shadow-elevated transition">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-500">
                <Trophy className="h-7 w-7" />
              </div>
              <div>
                <p className="text-3xl font-extrabold text-primary tabular-nums">
                  {data.kpis.overall_score || '—'}
                </p>
                <p className="text-xs font-medium text-slate-500">Overall Score</p>
                <span className="mt-1 inline-flex items-center gap-0.5 text-xs font-semibold text-accent">
                  <ArrowUp className="h-3.5 w-3.5" />
                  +{Math.max(0, data.kpis.score_delta_pct)}%
                </span>
              </div>
            </Card>

            <Card className="flex items-center gap-4 hover:shadow-elevated transition">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-secondary-soft text-secondary">
                <Clock className="h-7 w-7" />
              </div>
              <div>
                <p className="text-3xl font-extrabold text-primary tabular-nums">
                  {data.kpis.total_practice_hours}{' '}
                  <span className="text-lg font-semibold text-slate-400">hrs</span>
                </p>
                <p className="text-xs font-medium text-slate-500">Total Practice</p>
                <span className="mt-1 inline-flex items-center gap-0.5 text-xs font-semibold text-accent">
                  <ArrowUp className="h-3.5 w-3.5" />
                  {data.kpis.total_sessions} sessions
                </span>
              </div>
            </Card>

            <Card className="flex items-center gap-4 hover:shadow-elevated transition">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-orange-500">
                <Flame className="h-7 w-7" />
              </div>
              <div>
                <p className="text-3xl font-extrabold text-primary tabular-nums">
                  {data.kpis.current_streak}{' '}
                  <span className="text-lg font-semibold text-slate-400">Days</span>
                </p>
                <p className="text-xs font-medium text-slate-500">Current Streak</p>
                <span className="mt-1 inline-flex items-center gap-0.5 text-xs font-semibold text-accent">
                  <ArrowUp className="h-3.5 w-3.5" />+{data.kpis.streak_delta}
                </span>
              </div>
            </Card>
          </div>

          {/* Main 60/40 Split */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <Card className="xl:col-span-7">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-primary">Choose Your Practice Mode</h2>
                <button
                  onClick={() => navigate('/practice')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:underline"
                >
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {data.practice_modes.map((mode) => {
                  const Icon = ICON_MAP[mode.icon_name] || MessageCircle
                  const isStarting = startingSlug === mode.slug
                  return (
                    <button
                      key={mode.id}
                      onClick={() => handleModeClick(mode)}
                      disabled={Boolean(startingSlug)}
                      className="group flex flex-col items-center justify-center rounded-2xl p-5 text-center transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md border border-black/5 disabled:opacity-70"
                      style={{ backgroundColor: mode.theme_tint }}
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/85 shadow-sm mb-3 group-hover:scale-105 transition">
                        {isStarting ? (
                          <span className="h-5 w-5 animate-spin rounded-full border-2 border-secondary border-t-transparent" />
                        ) : (
                          <Icon className="h-6 w-6" style={{ color: mode.accent_color }} />
                        )}
                      </div>
                      <span className="text-sm font-bold text-primary leading-snug">
                        {mode.name}
                      </span>
                    </button>
                  )
                })}
              </div>

              {(isDemo || !data.ai_providers.openai_configured) && (
                <div className="mt-5 rounded-xl bg-canvas/80 border border-borderline px-4 py-2.5 text-xs text-slate-600 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-secondary shrink-0" />
                  <span>
                    Interactive mock preview active. Connect <code className="font-mono font-semibold">backend/.env</code> with OpenAI &amp; Deepgram keys for live AI voice coaching.
                  </span>
                </div>
              )}
            </Card>

            <div className="xl:col-span-5 space-y-6">
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-primary">Your Progress</h2>
                  <button
                    onClick={() => navigate('/progress')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:underline"
                  >
                    View Details <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.progress_series} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                      <defs>
                        <linearGradient id="scoreArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#14213D',
                          border: 'none',
                          borderRadius: '10px',
                          color: '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}
                        formatter={(value: number) => [`${value}/100`, 'Score']}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#2563EB"
                        strokeWidth={3}
                        fill="url(#scoreArea)"
                        dot={{ r: 4, fill: '#2563EB', strokeWidth: 2, stroke: '#FFFFFF' }}
                        activeDot={{ r: 6, fill: '#16A085', stroke: '#FFFFFF', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="bg-gradient-to-br from-white to-amber-50/70 border-amber-200/70">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-500">
                    <Lightbulb className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-primary">Daily Improvement Tip:</p>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      {data.pro_tip?.content ||
                        'Try reducing filler words like "um", "like", and "actually" by pausing silently for one beat.'}
                    </p>
                  </div>
                  <Target className="h-10 w-10 text-accent/70 shrink-0 hidden sm:block" />
                </div>
              </Card>
            </div>
          </div>

          {/* Recent Sessions */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-primary">Recent Sessions</h2>
              <button
                onClick={() => navigate('/reports')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:underline"
              >
                All Reports <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.recent_reports.map((r) => (
                <button
                  key={r.session_id}
                  onClick={() => navigate(`/reports/${r.session_id}`)}
                  className="rounded-xl border border-borderline bg-canvas/45 p-4 text-left hover:bg-white hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-secondary truncate">{r.mode_name}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatTimer(r.actual_duration_sec)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-primary truncate">{r.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{formatShortDate(r.completed_at)}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-lg font-extrabold text-accent">{r.overall_score}/100</span>
                    <span className="text-xs text-slate-500">{r.wpm} WPM</span>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>
      )}
    </DashboardLayout>
  )
}

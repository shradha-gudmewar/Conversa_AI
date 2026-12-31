import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowRight, Award, CheckCircle2, Flame, Trophy } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/ui/Card'
import { fetchProgressOverview, fetchReportsList } from '../../services/dataProvider'
import { formatShortDate, formatTimer } from '../../utils/format'
import type { ProgressOverview, SessionReportListItem } from '../../types'

export const ProgressPage: React.FC = () => {
  const navigate = useNavigate()
  const [weekly, setWeekly] = useState<ProgressOverview | null>(null)
  const [monthly, setMonthly] = useState<ProgressOverview | null>(null)
  const [history, setHistory] = useState<SessionReportListItem[]>([])
  const [error, setError] = useState<string | null>(null)

  const loadProgress = () => {
    setError(null)
    Promise.all([
      fetchProgressOverview(7),
      fetchProgressOverview(30),
      fetchReportsList(),
    ])
      .then(([w, m, h]) => {
        setWeekly(w)
        setMonthly(m)
        setHistory(h)
      })
      .catch(() => setError('Could not load progress data. Please verify the backend API is running.'))
  }

  useEffect(() => {
    loadProgress()
  }, [])

  return (
    <DashboardLayout
      title="Progress Tracking"
      subtitle="Weekly and monthly performance trends, skill balance, and full session history."
    >
      {error ? (
        <Card className="text-center py-12 space-y-3">
          <p className="text-sm font-semibold text-red-600">{error}</p>
          <button
            onClick={loadProgress}
            className="rounded-full bg-secondary px-5 py-2 text-xs font-semibold text-white hover:bg-secondary-hover"
          >
            Retry
          </button>
        </Card>
      ) : !weekly || !monthly ? (
        <div className="h-96 rounded-2xl bg-white animate-pulse" />
      ) : (
        <div className="space-y-6">
          {/* Summary KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="text-center">
              <Flame className="mx-auto h-6 w-6 text-orange-500 mb-1" />
              <p className="text-2xl font-extrabold text-primary">{weekly.current_streak} Days</p>
              <p className="text-xs text-slate-500">Current Streak</p>
            </Card>
            <Card className="text-center">
              <Trophy className="mx-auto h-6 w-6 text-amber-500 mb-1" />
              <p className="text-2xl font-extrabold text-primary">{weekly.longest_streak} Days</p>
              <p className="text-xs text-slate-500">Longest Streak</p>
            </Card>
            <Card className="text-center">
              <Award className="mx-auto h-6 w-6 text-accent mb-1" />
              <p className="text-2xl font-extrabold text-primary">{weekly.avg_score || '—'}</p>
              <p className="text-xs text-slate-500">Overall Avg Score</p>
            </Card>
            <Card className="text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-secondary mb-1" />
              <p className="text-2xl font-extrabold text-primary">{weekly.total_sessions}</p>
              <p className="text-xs text-slate-500">Completed Sessions</p>
            </Card>
          </div>

          {/* Weekly + Monthly Performance Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <h2 className="text-base font-bold text-primary mb-4">Weekly Performance</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weekly.trend} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="weeklyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#14213D', border: 'none', borderRadius: 10, color: '#fff' }}
                    />
                    <Area type="monotone" dataKey="score" stroke="#2563EB" strokeWidth={3} fill="url(#weeklyGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <h2 className="text-base font-bold text-primary mb-4">Monthly Performance</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly.trend} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#14213D', border: 'none', borderRadius: 10, color: '#fff' }}
                    />
                    <Bar dataKey="score" fill="#16A085" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Improvement Trends Radar + Milestones */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5">
              <h2 className="text-base font-bold text-primary mb-4">Communication Skill Radar</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={weekly.skill_radar}>
                    <PolarGrid stroke="#CBD5E1" />
                    <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: '#334155' }} />
                    <Radar dataKey="score" stroke="#2563EB" fill="#2563EB" fillOpacity={0.25} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-7">
              <h2 className="text-base font-bold text-primary mb-4">Milestones</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {weekly.milestones.map((m) => (
                  <div
                    key={m.title}
                    className={`rounded-2xl p-4 border text-center ${
                      m.achieved
                        ? 'bg-accent-soft/60 border-teal-200 text-primary'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <Trophy
                      className={`mx-auto h-6 w-6 mb-2 ${m.achieved ? 'text-accent' : 'text-slate-300'}`}
                    />
                    <p className="text-xs font-bold">{m.title}</p>
                    <p className="text-[11px] mt-0.5">{m.target}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Performance Comparison (Recent vs Previous) */}
          {weekly.performance_comparison && weekly.performance_comparison.length > 0 && (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-base font-bold text-primary">Performance Comparison</h2>
                <span className="text-xs text-slate-500">Recent sessions vs. earlier baseline</span>
              </div>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekly.performance_comparison} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="skill" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#14213D', border: 'none', borderRadius: 10, color: '#fff' }}
                    />
                    <Bar dataKey="previous" name="Previous" fill="#94A3B8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="recent" name="Recent" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {/* Session History Table */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-primary">Session History</h2>
              <button
                onClick={() => navigate('/reports')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:underline"
              >
                View Reports <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-borderline text-xs uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Session</th>
                    <th className="py-3 px-4">Mode</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-4">Pace</th>
                    <th className="py-3 pl-4 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((item) => (
                    <tr
                      key={item.session_id}
                      onClick={() => navigate(`/reports/${item.session_id}`)}
                      className="hover:bg-canvas/50 cursor-pointer transition"
                    >
                      <td className="py-3.5 pr-4 font-semibold text-primary">{item.title}</td>
                      <td className="py-3.5 px-4">
                        <span className="rounded-full bg-secondary-soft px-2.5 py-0.5 text-xs font-semibold text-secondary">
                          {item.mode_name}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 text-xs">{formatShortDate(item.completed_at)}</td>
                      <td className="py-3.5 px-4 text-slate-600 tabular-nums">{formatTimer(item.actual_duration_sec)}</td>
                      <td className="py-3.5 px-4 text-slate-600 tabular-nums">{item.wpm} WPM</td>
                      <td className="py-3.5 pl-4 text-right font-extrabold text-accent tabular-nums">
                        {item.overall_score}/100
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </DashboardLayout>
  )
}

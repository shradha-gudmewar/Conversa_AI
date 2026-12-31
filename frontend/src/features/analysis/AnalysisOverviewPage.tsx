import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlertTriangle, Award, BarChart3, Gauge } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/ui/Card'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { fetchAnalysisOverview } from '../../services/dataProvider'
import type { AnalysisOverview } from '../../types'

export const AnalysisOverviewPage: React.FC = () => {
  const navigate = useNavigate()
  const [data, setData] = useState<AnalysisOverview | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadAnalysis = () => {
    setError(null)
    fetchAnalysisOverview()
      .then((res) => setData(res))
      .catch(() => setError('Could not load communication analysis. Check your backend connection.'))
  }

  useEffect(() => {
    loadAnalysis()
  }, [])

  const fillerChartData = data
    ? Object.entries(data.filler_totals).map(([word, count]) => ({ word, count }))
    : []

  return (
    <DashboardLayout
      title="Communication Analysis"
      subtitle="Cross-session intelligence on filler words, pacing, and core speaking skills."
    >
      {error ? (
        <Card className="text-center py-12 space-y-3">
          <p className="text-sm font-semibold text-red-600">{error}</p>
          <button
            onClick={loadAnalysis}
            className="rounded-full bg-secondary px-5 py-2 text-xs font-semibold text-white hover:bg-secondary-hover"
          >
            Retry
          </button>
        </Card>
      ) : !data ? (
        <div className="h-80 rounded-2xl bg-white animate-pulse" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Card className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-primary">{data.avg_overall_score || '—'}</p>
                <p className="text-xs text-slate-500">Average Score</p>
              </div>
            </Card>
            <Card className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary-soft text-secondary">
                <Gauge className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-primary">{data.avg_wpm} <span className="text-sm font-medium text-slate-400">WPM</span></p>
                <p className="text-xs text-slate-500">Average Speaking Pace</p>
              </div>
            </Card>
            <Card className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-primary">{data.avg_filler_per_session}</p>
                <p className="text-xs text-slate-500">Avg Filler Words / Session</p>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="space-y-4">
              <h2 className="text-base font-bold text-primary">Skill Averages</h2>
              <div className="space-y-3.5">
                {data.skill_breakdown.map((s, idx) => (
                  <ProgressBar
                    key={s.skill}
                    label={s.skill}
                    value={s.score}
                    color={['#2563EB', '#6366F1', '#0EA5E9', '#16A085', '#7C3AED', '#F59E0B'][idx % 6]}
                  />
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="text-base font-bold text-primary mb-4">Most Used Filler Words</h2>
              {fillerChartData.length === 0 ? (
                <div className="h-56 flex flex-col items-center justify-center text-slate-400 text-sm">
                  <BarChart3 className="h-8 w-8 mb-2 opacity-50" />
                  Zero filler words recorded yet!
                </div>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={fillerChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="word" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#14213D', border: 'none', borderRadius: 10, color: '#fff' }}
                      />
                      <Bar dataKey="count" fill="#F59E0B" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          <Card>
            <h2 className="text-base font-bold text-primary mb-4">Speaking Pace Distribution</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {data.pacing_distribution.map((bucket) => (
                <div key={bucket.label} className="rounded-xl bg-canvas/70 border border-borderline p-4 text-center">
                  <p className="text-2xl font-extrabold text-primary">{bucket.count}</p>
                  <p className="text-xs font-medium text-slate-600 mt-1">{bucket.label}</p>
                </div>
              ))}
            </div>
          </Card>

          {data.recent_insights.length > 0 && (
            <Card>
              <h2 className="text-base font-bold text-primary mb-3">Recent AI Insights</h2>
              <div className="divide-y divide-slate-100">
                {data.recent_insights.map((ins) => (
                  <button
                    key={ins.session_id}
                    onClick={() => navigate(`/reports/${ins.session_id}`)}
                    className="w-full py-3 text-left flex items-start justify-between gap-4 hover:bg-canvas/40 px-2 rounded-lg transition"
                  >
                    <div>
                      <p className="text-sm font-bold text-primary">{ins.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{ins.summary}</p>
                    </div>
                    <span className="text-sm font-extrabold text-accent shrink-0">{ins.score}/100</span>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </DashboardLayout>
  )
}

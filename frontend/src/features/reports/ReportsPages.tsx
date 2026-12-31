import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Gauge,
  Star,
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { RadialScoreGauge } from '../../components/ui/RadialScoreGauge'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { api } from '../../services/api'
import { fetchReportDetail, fetchReportsList, isDemoMode } from '../../services/dataProvider'
import { formatShortDate, formatTimer } from '../../utils/format'
import type { SessionReport, SessionReportListItem } from '../../types'

export const ReportsListPage: React.FC = () => {
  const navigate = useNavigate()
  const [reports, setReports] = useState<SessionReportListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadReports = () => {
    setLoading(true)
    setError(null)
    fetchReportsList()
      .then((res) => setReports(res))
      .catch(() => setError('Could not load session reports. Please check your connection.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadReports()
  }, [])

  return (
    <DashboardLayout
      title="Session Reports"
      subtitle="Review every completed session, explore performance charts, and export PDF summaries."
      sidebarCardVariant="encourage"
    >
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white" />
          ))}
        </div>
      ) : error ? (
        <Card className="text-center py-12 space-y-3">
          <p className="text-sm font-semibold text-red-600">{error}</p>
          <Button size="sm" onClick={loadReports}>Retry</Button>
        </Card>
      ) : reports.length === 0 ? (
        <Card className="text-center py-14 space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-soft text-secondary">
            <FileText className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-primary">No Conversa AI reports yet</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Complete your first voice conversation, group discussion, or interview to unlock your detailed Conversa AI performance report.
          </p>
          <Button onClick={() => navigate('/practice')}>
            Start Practicing <ArrowRight className="h-4 w-4" />
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {reports.map((r) => (
            <Card
              key={r.session_id}
              className="flex flex-col justify-between gap-4 hover:shadow-elevated transition cursor-pointer"
              onClick={() => navigate(`/reports/${r.session_id}`)}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-secondary-soft px-3 py-1 text-xs font-semibold text-secondary">
                    {r.mode_name}
                  </span>
                  <span className="text-xs text-slate-400">{formatShortDate(r.completed_at)}</span>
                </div>
                <h3 className="mt-3 text-base font-bold text-primary">{r.title}</h3>
              </div>
              <div className="flex items-end justify-between border-t border-slate-100 pt-3">
                <div>
                  <span className="text-3xl font-extrabold text-accent tabular-nums">{r.overall_score}</span>
                  <span className="text-sm text-slate-400 font-semibold">/100</span>
                  <p className="text-xs font-semibold text-primary">{r.score_tier}</p>
                </div>
                <div className="text-right text-xs text-slate-500 space-y-0.5">
                  <p>{formatTimer(r.actual_duration_sec)} duration</p>
                  <p>
                    {r.wpm} WPM · {r.filler_word_count} fillers
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}

export const SessionReportDetailPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const [report, setReport] = useState<SessionReport | null>(null)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    if (!sessionId) return
    fetchReportDetail(sessionId).then((res) => setReport(res))
  }, [sessionId])

  const handleDownloadPdf = async () => {
    if (!sessionId || !report) return
    setDownloading(true)
    try {
      if (!sessionId.startsWith('demo-') && !isDemoMode()) {
        const res = await api.get(`/reports/${sessionId}/pdf`, { responseType: 'blob' })
        const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
        const a = document.createElement('a')
        a.href = url
        a.download = `conversa-ai-report-${sessionId.slice(0, 8)}.pdf`
        a.click()
        URL.revokeObjectURL(url)
        return
      }
      // Clean printable PDF view fallback when running mock preview without backend
      window.print()
    } catch {
      window.print()
    } finally {
      setDownloading(false)
    }
  }

  const skillChartData = report
    ? [
        { skill: 'Fluency', score: report.fluency_score, color: '#2563EB' },
        { skill: 'Grammar', score: report.grammar_score, color: '#6366F1' },
        { skill: 'Vocab', score: report.vocabulary_score, color: '#0EA5E9' },
        { skill: 'Clarity', score: report.clarity_score, color: '#16A085' },
        ...(report.pronunciation_available
          ? [{ skill: 'Pronun.', score: report.pronunciation_score, color: '#7C3AED' }]
          : []),
        { skill: 'Speed', score: report.speaking_speed_score, color: '#F59E0B' },
      ]
    : []

  return (
    <DashboardLayout
      title="Session Report"
      subtitle={report ? `${report.mode_name} · ${formatShortDate(report.completed_at)}` : 'Loading report...'}
      sidebarCardVariant="encourage"
      headerActions={
        <Button variant="outline" size="sm" onClick={handleDownloadPdf} loading={downloading} disabled={!report}>
          <Download className="h-4 w-4" />
          <span className="hidden sm:inline">Download PDF</span>
        </Button>
      }
    >
      {!report ? (
        <div className="h-96 rounded-3xl bg-white animate-pulse" />
      ) : (
        <div className="max-w-4xl mx-auto space-y-6">
          <Card padding="lg" className="space-y-8">
            <div className="flex flex-col items-center text-center">
              <RadialScoreGauge score={report.overall_score} label={report.score_tier} size={200} />
              <h2 className="mt-4 text-xl font-extrabold text-primary">{report.title}</h2>
              {report.summary_text && (
                <p className="mt-2 max-w-2xl text-sm text-slate-600 leading-relaxed">
                  {report.summary_text}
                </p>
              )}
            </div>

            {/* Incomplete Session Warning */}
            {report.is_incomplete && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 flex items-center gap-2.5">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                <span>
                  Incomplete session: fewer than 3 spoken words were recorded. Complete a few turns next time for full metrics.
                </span>
              </div>
            )}

            {/* Horizontal Performance Breakdown with Explanations */}
            <div className="space-y-4">
              <h3 className="text-base font-bold text-primary">Performance Breakdown</h3>
              <div className="space-y-4">
                {[
                  { label: 'Fluency', value: report.fluency_score, color: '#2563EB', key: 'fluency' },
                  { label: 'Grammar', value: report.grammar_score, color: '#6366F1', key: 'grammar' },
                  { label: 'Vocabulary', value: report.vocabulary_score, color: '#0EA5E9', key: 'vocabulary' },
                  { label: 'Clarity', value: report.clarity_score, color: '#16A085', key: 'clarity' },
                  { label: 'Speaking Speed', value: report.speaking_speed_score, color: '#F59E0B', key: 'speaking_speed' },
                ].map((m) => (
                  <div key={m.key} className="space-y-1">
                    <ProgressBar label={m.label} value={m.value} color={m.color} />
                    {report.score_explanations?.[m.key] && (
                      <p className="text-[11px] text-slate-400 pl-36">{report.score_explanations[m.key]}</p>
                    )}
                  </div>
                ))}
                {/* Strictly Honest Pronunciation Assessment */}
                <div className="space-y-1">
                  {report.pronunciation_available ? (
                    <ProgressBar label="Pronunciation" value={report.pronunciation_score} color="#7C3AED" />
                  ) : (
                    <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs">
                      <span className="font-medium text-slate-700">Pronunciation Assessment</span>
                      <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 font-semibold text-slate-600">
                        Not measured (requires live audio)
                      </span>
                    </div>
                  )}
                  {report.pronunciation_note && (
                    <p className="text-[11px] text-slate-400 pl-1">{report.pronunciation_note}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Recharts Performance Chart */}
            <div className="space-y-3">
              <h3 className="text-base font-bold text-primary">Skill Score Comparison</h3>
              <div className="h-56 w-full rounded-2xl bg-canvas/45 border border-borderline p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={skillChartData} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="skill" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#14213D',
                        border: 'none',
                        borderRadius: '10px',
                        color: '#FFFFFF',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                      {skillChartData.map((entry) => (
                        <Cell key={entry.skill} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Group Discussion 7-Metric Analysis (shown for GD reports) */}
            {report.gd_metrics && (
              <div className="rounded-2xl bg-canvas/65 border border-borderline p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-primary">Group Discussion Evaluation</h3>
                  <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent">
                    {report.gd_metrics.student_turns}/{report.gd_metrics.total_turns} turns · {report.gd_metrics.student_turn_share_pct}% share
                  </span>
                </div>
                <div className="space-y-3">
                  <ProgressBar label="Participation" value={report.gd_metrics.participation_score} color="#16A085" />
                  <ProgressBar label="Argument Quality" value={report.gd_metrics.argument_quality_score} color="#2563EB" />
                  <ProgressBar label="Clarity" value={report.gd_metrics.clarity_score} color="#0EA5E9" />
                  <ProgressBar label="Vocabulary" value={report.gd_metrics.vocabulary_score} color="#6366F1" />
                  <ProgressBar label="Fluency" value={report.gd_metrics.fluency_score} color="#7C3AED" />
                  <ProgressBar label="Relevance" value={report.gd_metrics.relevance_score} color="#0D9488" />
                  <ProgressBar label="Response Quality" value={report.gd_metrics.response_quality_score} color="#F59E0B" />
                </div>
              </div>
            )}

            {/* Metadata Chips */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-2xl bg-secondary-soft/70 p-4 text-center">
                <Clock className="mx-auto h-5 w-5 text-secondary mb-1" />
                <p className="text-xl font-extrabold text-primary tabular-nums">
                  {formatTimer(report.actual_duration_sec)}
                </p>
                <p className="text-xs font-medium text-slate-500">Time</p>
              </div>
              <div className="rounded-2xl bg-indigo-100/80 p-4 text-center">
                <Gauge className="mx-auto h-5 w-5 text-indigo-600 mb-1" />
                <p className="text-xl font-extrabold text-primary tabular-nums">
                  {report.wpm} <span className="text-xs font-semibold">WPM</span>
                </p>
                <p className="text-xs font-medium text-slate-500">Speaking Speed</p>
              </div>
              <div className="rounded-2xl bg-amber-100/80 p-4 text-center">
                <Star className="mx-auto h-5 w-5 text-amber-500 mb-1" />
                <p className="text-xl font-extrabold text-primary tabular-nums">
                  {report.filler_word_count}
                </p>
                <p className="text-xs font-medium text-slate-500">Filler Words</p>
              </div>
            </div>

            {/* Strengths & Improvements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl bg-accent-soft/45 border border-teal-200/70 p-5 space-y-3">
                <h3 className="text-sm font-bold text-primary">Your Strengths</h3>
                <ul className="space-y-2.5">
                  {report.strengths.map((s) => (
                    <li key={s.id} className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-primary">{s.title}</p>
                        {s.detail && <p className="text-xs text-slate-600">{s.detail}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl bg-amber-50 border border-amber-200/70 p-5 space-y-3">
                <h3 className="text-sm font-bold text-primary">Areas to Improve</h3>
                <ul className="space-y-2.5">
                  {report.improvements.map((i) => (
                    <li key={i.id} className="flex items-start gap-2.5">
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-primary">{i.title}</p>
                        {i.detail && <p className="text-xs text-slate-600">{i.detail}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Personalized Suggestions */}
            {report.tips && report.tips.length > 0 && (
              <div className="rounded-2xl bg-secondary-soft/45 border border-blue-200/70 p-5 space-y-3">
                <h3 className="text-sm font-bold text-primary">Personalized Suggestions</h3>
                <ul className="space-y-2">
                  {report.tips.map((t) => (
                    <li key={t.id} className="text-sm text-slate-700">
                      <span className="font-semibold text-primary">{t.title}:</span>{' '}
                      <span className="text-xs text-slate-600">{t.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Button variant="navy" size="lg" className="w-full" onClick={() => navigate('/practice')}>
              Try Next Session <ArrowRight className="h-4 w-4" />
            </Button>
          </Card>
        </div>
      )}
    </DashboardLayout>
  )
}

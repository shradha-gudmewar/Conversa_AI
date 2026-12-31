import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Briefcase,
  Clock,
  MessageCircle,
  Presentation,
  Scale,
  Sparkles,
  Users,
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { createOrDemoSession, fetchPracticeModes } from '../../services/dataProvider'
import { MODE_TOPIC_SUGGESTIONS } from '../../data/mockData'
import type { PracticeMode } from '../../types'

const ICON_MAP: Record<string, React.FC<{ className?: string; style?: React.CSSProperties }>> = {
  MessageCircle,
  Scale,
  Users,
  Briefcase,
  Presentation,
  Sparkles,
}

const DURATION_OPTIONS = [2, 5, 10, 15, 20] as const

export const PracticeSelectionPage: React.FC = () => {
  const navigate = useNavigate()
  const [modes, setModes] = useState<PracticeMode[]>([])
  const [selected, setSelected] = useState<PracticeMode | null>(null)
  const [topic, setTopic] = useState('')
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate')
  const [durationMin, setDurationMin] = useState<number>(10)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    fetchPracticeModes().then((data) => {
      setModes(data)
      if (data.length > 0) {
        setSelected(data[0])
        const firstTopics = MODE_TOPIC_SUGGESTIONS[data[0].slug] || []
        if (firstTopics[0]) setTopic(firstTopics[0])
      }
    })
  }, [])

  const handleSelectMode = (mode: PracticeMode) => {
    setSelected(mode)
    const suggested = MODE_TOPIC_SUGGESTIONS[mode.slug] || []
    setTopic(suggested[0] || '')
  }

  const handleStart = async () => {
    if (!selected) return
    if (selected.slug === 'interview') {
      navigate('/practice/interview')
      return
    }
    setCreating(true)
    try {
      const session = await createOrDemoSession({
        mode_slug: selected.slug,
        topic: topic.trim() || undefined,
        difficulty,
        target_duration_sec: durationMin * 60,
      })
      if (selected.slug === 'group_discussion') {
        navigate(`/practice/group-discussion/${session.id}`)
      } else {
        navigate(`/practice/voice/${session.id}`)
      }
    } finally {
      setCreating(false)
    }
  }

  const suggestions = selected ? MODE_TOPIC_SUGGESTIONS[selected.slug] || [] : []

  return (
    <DashboardLayout
      title="Practice Modes"
      subtitle="Select a mode, choose a topic, and pick your session length (2 to 20 minutes)."
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {modes.map((mode) => {
            const Icon = ICON_MAP[mode.icon_name] || MessageCircle
            const active = selected?.id === mode.id
            return (
              <button
                key={mode.id}
                onClick={() => handleSelectMode(mode)}
                className={`rounded-2xl p-5 text-left transition-all border-2 ${
                  active
                    ? 'border-secondary shadow-md bg-white scale-[1.01]'
                    : 'border-transparent bg-white hover:border-borderline shadow-card'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: mode.theme_tint }}
                  >
                    <Icon className="h-6 w-6" style={{ color: mode.accent_color }} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-primary">{mode.name}</h3>
                    <p className="text-xs text-slate-500">
                      {Math.round(mode.default_duration_sec / 60)} min recommended
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">{mode.description}</p>
              </button>
            )
          })}
        </div>

        <Card className="xl:col-span-5 sticky top-24 space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-secondary">Session Setup</p>
            <h2 className="mt-1 text-xl font-bold text-primary">
              {selected?.name || 'Select a mode'}
            </h2>
          </div>

          {selected?.slug !== 'interview' && (
            <>
              {/* Curated Topics */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-primary">Suggested Topics</label>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => setTopic(s)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium border transition ${
                        topic === s
                          ? 'bg-secondary-soft border-secondary text-secondary font-semibold'
                          : 'bg-canvas/50 border-borderline text-slate-600 hover:bg-canvas'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <Input
                label="Practice Topic"
                placeholder="Enter a custom topic..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />

              {/* Exact Session Durations: 2, 5, 10, 15, 20 minutes */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-sm font-medium text-primary">
                  <Clock className="h-4 w-4 text-secondary" />
                  Session Duration
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {DURATION_OPTIONS.map((min) => (
                    <button
                      key={min}
                      onClick={() => setDurationMin(min)}
                      className={`rounded-xl py-2.5 text-xs font-bold border transition ${
                        durationMin === min
                          ? 'bg-secondary text-white border-secondary shadow-sm'
                          : 'bg-white text-slate-600 border-borderline hover:bg-canvas'
                      }`}
                    >
                      {min}m
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty */}
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-primary">Difficulty</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setDifficulty(lvl)}
                      className={`rounded-xl py-2 text-xs font-semibold capitalize border transition ${
                        difficulty === lvl
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-slate-600 border-borderline hover:bg-canvas'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <Button className="w-full" size="lg" onClick={handleStart} loading={creating}>
            {selected?.slug === 'interview' ? 'Configure Interview' : `Start ${durationMin}-Min Session`}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Card>
      </div>
    </DashboardLayout>
  )
}

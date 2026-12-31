import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Megaphone,
  Mic,
  MicOff,
  Scale,
  Send,
  ShieldCheck,
  ThumbsUp,
  User,
  Users,
  X,
} from 'lucide-react'
import { api, extractErrorMessage } from '../../services/api'
import {
  createOrDemoSession,
  fetchGDTopics,
  fetchSession,
  getMockAIReply,
  isDemoMode,
} from '../../services/dataProvider'
import { formatTimer } from '../../utils/format'
import { Button } from '../../components/ui/Button'
import {
  GD_SELECTION_STORAGE_KEY,
  type SelectedGDTopicState,
} from '../../data/gdTopicsMock'
import type { GroupDiscussionTopic, PracticeSession, SessionMessage } from '../../types'

const ROLE_VISUALS: Record<
  string,
  { icon: React.FC<{ className?: string }>; iconColor: string; badgeBg: string }
> = {
  ai_moderator: {
    icon: ShieldCheck,
    iconColor: 'text-blue-600',
    badgeBg: 'bg-blue-100',
  },
  ai_supporter: {
    icon: ThumbsUp,
    iconColor: 'text-orange-600',
    badgeBg: 'bg-orange-100',
  },
  user: {
    icon: User,
    iconColor: 'text-accent',
    badgeBg: 'bg-emerald-100',
  },
  ai_opponent: {
    icon: Scale,
    iconColor: 'text-violet-600',
    badgeBg: 'bg-violet-100',
  },
}

export const GroupDiscussionLobbyPage: React.FC = () => {
  const navigate = useNavigate()
  const [topics, setTopics] = useState<GroupDiscussionTopic[]>([])
  const [durationMin, setDurationMin] = useState(10)
  const [startingId, setStartingId] = useState<string | null>(null)

  useEffect(() => {
    fetchGDTopics().then((res) => setTopics(res))
  }, [])

  const startTopic = async (topic: GroupDiscussionTopic) => {
    setStartingId(topic.id)
    try {
      const session = await createOrDemoSession({
        mode_slug: 'group_discussion',
        gd_topic_id: topic.id,
        topic: topic.title,
        difficulty: topic.difficulty,
        target_duration_sec: durationMin * 60,
      })
      navigate(`/practice/group-discussion/${session.id}`)
    } finally {
      setStartingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-canvas p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-primary shadow-sm border border-borderline hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </button>
          <div className="flex items-center gap-2 rounded-full bg-white border border-borderline p-1 shadow-sm">
            {[2, 5, 10, 15, 20].map((m) => (
              <button
                key={m}
                onClick={() => setDurationMin(m)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  durationMin === m ? 'bg-secondary text-white' : 'text-slate-600 hover:text-primary'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-primary p-8 text-white">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-300 mb-3">
            <Users className="h-3.5 w-3.5" /> Single-LLM · 3 Distinct AI Personalities
          </div>
          <h1 className="text-3xl font-extrabold">AI Group Discussion</h1>
          <p className="mt-2 text-slate-300 max-w-2xl">
            Practice structured turn-taking and dynamic debate with an AI Moderator, AI Supporter, and AI Opponent.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {topics.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl bg-white p-6 border border-borderline shadow-card flex flex-col justify-between gap-4 hover:shadow-elevated transition"
            >
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="rounded-full bg-secondary-soft px-3 py-0.5 text-xs font-semibold text-secondary">
                    {t.category}
                  </span>
                  <span className="rounded-full bg-accent-soft px-3 py-0.5 text-xs font-semibold text-accent capitalize">
                    {t.difficulty}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-primary">{t.title}</h2>
                <p className="mt-2 text-sm text-slate-600">{t.prompt}</p>
              </div>
              <Button onClick={() => startTopic(t)} loading={startingId === t.id}>
                Start {durationMin}-Min Discussion
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export const GroupDiscussionPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const isMockSession = Boolean(sessionId?.startsWith('demo-') || isDemoMode())
  const routeSelection = (location.state as { selectedGDTopic?: SelectedGDTopicState } | null)
    ?.selectedGDTopic
  const [selectedCategoryName, setSelectedCategoryName] = useState<string | null>(
    routeSelection?.categoryName || null
  )
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(
    routeSelection?.difficulty || null
  )

  const [session, setSession] = useState<PracticeSession | null>(null)
  const [messages, setMessages] = useState<SessionMessage[]>([])
  const [activeSpeaker, setActiveSpeaker] = useState<string>('ai_moderator')
  const [stageLabel, setStageLabel] = useState<string>('Round 1 · Opening Thoughts')
  const [isDynamic, setIsDynamic] = useState(false)
  const [studentSharePct, setStudentSharePct] = useState(0)
  const [turnIndex, setTurnIndex] = useState(0)
  const [draft, setDraft] = useState('')
  const [muted, setMuted] = useState(false)
  const [listening, setListening] = useState(false)
  const [sending, setSending] = useState(false)
  const [ending, setEnding] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)

  const transcriptEndRef = useRef<HTMLDivElement | null>(null)
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!sessionId) return

    // Preserve topic & settings chosen on the GD Topic Selection UI without making API calls
    if (sessionId.startsWith('demo-gd-')) {
      let chosen: SelectedGDTopicState | null = routeSelection || null
      if (!chosen) {
        try {
          const raw = sessionStorage.getItem(GD_SELECTION_STORAGE_KEY)
          if (raw) {
            const parsed = JSON.parse(raw) as SelectedGDTopicState
            if (`demo-gd-${encodeURIComponent(parsed.topicId)}` === sessionId || `demo-gd-${parsed.topicId}` === sessionId) {
              chosen = parsed
            }
          }
        } catch {
          // ignore storage errors
        }
      }
      if (chosen) {
        const mockSession: PracticeSession = {
          id: sessionId,
          mode_slug: 'group_discussion',
          mode_name: 'Group Discussion',
          title: chosen.title,
          topic: chosen.title,
          difficulty: chosen.difficulty,
          status: 'active',
          target_duration_sec: chosen.durationMinutes * 60,
          actual_duration_sec: 0,
          created_at: new Date().toISOString(),
          provider_mode: 'demo',
          gd_tips: chosen.tips,
          participants: [
            { id: 'p-mod', participant_key: 'ai_moderator', display_name: 'AI Moderator', role_label: 'Moderator', theme_tint: '#DBEAFE', is_human: false },
            { id: 'p-sup', participant_key: 'ai_supporter', display_name: 'AI Supporter', role_label: 'Supporter', theme_tint: '#FFEDD5', is_human: false },
            { id: 'p-user', participant_key: 'user', display_name: 'You', role_label: 'Student', theme_tint: '#D1FAE5', is_human: true },
            { id: 'p-opp', participant_key: 'ai_opponent', display_name: 'AI Opponent', role_label: 'Opponent', theme_tint: '#EDE9FE', is_human: false },
          ],
          messages: [
            {
              id: `gd-m1-${Date.now()}`,
              sequence_num: 1,
              participant_key: 'ai_moderator',
              display_name: 'AI Moderator',
              is_human: false,
              content: `Welcome everyone! Today's ${chosen.categoryName} discussion topic is: "${chosen.title}". Student, would you like to share your opening thought?`,
              created_at: new Date().toISOString(),
            },
          ],
        }
        setSelectedCategoryName(chosen.categoryName)
        setSelectedDifficulty(chosen.difficulty)
        setSession(mockSession)
        setMessages(mockSession.messages || [])
        setStudentSharePct(0)
        setActiveSpeaker('ai_moderator')
        globalThis.setTimeout(() => setActiveSpeaker('user'), 1300)
        return
      }
    }

    fetchSession(sessionId).then((data) => {
      setSession(data)
      setMessages(data.messages || [])
      setSelectedDifficulty(data.difficulty || null)
      const studentTurns = (data.messages || []).filter((m) => m.is_human).length
      const total = Math.max((data.messages || []).length, 1)
      setStudentSharePct(Math.round((studentTurns / total) * 100))
      setActiveSpeaker('ai_moderator')
      globalThis.setTimeout(() => setActiveSpeaker('user'), 1300)
    })
  }, [sessionId, routeSelection])

  const speakReply = (text: string, onDone: () => void) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.onend = onDone
      u.onerror = onDone
      window.speechSynthesis.speak(u)
    } else {
      globalThis.setTimeout(onDone, 1800)
    }
  }

  const sendContribution = useCallback(
    async (text: string) => {
      const clean = text.trim()
      if (!clean || !sessionId || sending) return
      setSending(true)
      setDraft('')
      setErrorBanner(null)

      if (isMockSession) {
        const userMsg: SessionMessage = {
          id: `gd-u-${Date.now()}`,
          sequence_num: messages.length + 1,
          participant_key: 'user',
          display_name: 'You',
          is_human: true,
          content: clean,
          created_at: new Date().toISOString(),
        }
        const aiOrder = [
          { key: 'ai_opponent', name: 'AI Opponent', label: 'Counterargument (AI Opponent)', dyn: false },
          { key: 'ai_moderator', name: 'AI Moderator', label: 'Synthesis & Turn Management', dyn: false },
          { key: 'ai_supporter', name: 'AI Supporter', label: 'Dynamic Rebuttal (AI Supporter)', dyn: true },
        ]
        const next = aiOrder[turnIndex % aiOrder.length]
        setTurnIndex((i) => i + 1)
        setStageLabel(next.label)
        setIsDynamic(next.dyn)
        setMessages((prev) => [...prev, userMsg])
        setActiveSpeaker(next.key)

        const { reply } = getMockAIReply(clean, 'group_discussion', next.key)
        globalThis.setTimeout(() => {
          setMessages((prev) => {
            const updated = [
              ...prev,
              {
                id: `gd-a-${Date.now()}`,
                sequence_num: prev.length + 1,
                participant_key: next.key,
                display_name: next.name,
                is_human: false,
                content: reply,
                created_at: new Date().toISOString(),
              },
            ]
            const sTurns = updated.filter((m) => m.is_human).length
            setStudentSharePct(Math.round((sTurns / updated.length) * 100))
            return updated
          })
          speakReply(reply, () => setActiveSpeaker('user'))
          setSending(false)
        }, 600)
        return
      }

      try {
        const res = await api.post(`/group-discussions/${sessionId}/turns`, { text: clean })
        setMessages((prev) => [...prev, res.data.user_message, res.data.ai_message])
        const ts = res.data.turn_state
        if (ts) {
          setActiveSpeaker(ts.speaker_key)
          setStageLabel(ts.stage_label)
          setIsDynamic(Boolean(ts.is_dynamic))
          setStudentSharePct(ts.student_turn_share_pct ?? 0)
        } else {
          setActiveSpeaker(res.data.ai_message.participant_key)
        }
        speakReply(res.data.ai_message.content, () => setActiveSpeaker('user'))
      } catch (err) {
        setErrorBanner(
          extractErrorMessage(
            err,
            'OpenAI is required for live Group Discussion turns. Add OPENAI_API_KEY in backend/.env.'
          )
        )
        setActiveSpeaker('user')
      } finally {
        setSending(false)
      }
    },
    [sessionId, sending, isMockSession, messages.length, turnIndex]
  )

  const handleEnd = async () => {
    if (!sessionId || ending) return
    setEnding(true)
    recognitionRef.current?.stop()
    window.speechSynthesis?.cancel()
    if (isMockSession) {
      navigate('/reports/demo-report-2')
      return
    }
    try {
      await api.post(`/group-discussions/${sessionId}/end`, { actual_duration_sec: elapsed })
      navigate(`/reports/${sessionId}`)
    } catch (err) {
      setEnding(false)
      setErrorBanner(extractErrorMessage(err, 'Could not finalize discussion report.'))
    }
  }

  const toggleVoiceInput = () => {
    if (muted) setMuted(false)
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRec) {
      setErrorBanner('Voice recognition is unavailable in this browser. Type your response below.')
      return
    }
    const rec = new SpeechRec()
    rec.lang = 'en-US'
    rec.onresult = (e: any) => {
      const phrase = e.results[0][0].transcript
      if (phrase) sendContribution(phrase)
    }
    rec.onerror = () => setListening(false)
    rec.onend = () => setListening(false)
    rec.start()
    recognitionRef.current = rec
    setListening(true)
    setActiveSpeaker('user')
  }

  const orderedKeys = ['ai_moderator', 'ai_supporter', 'user', 'ai_opponent']
  const participants = orderedKeys
    .map((k) => session?.participants.find((p) => p.participant_key === k))
    .filter(Boolean) as NonNullable<PracticeSession['participants']>

  const lastMessage = messages[messages.length - 1]
  const targetSec = session?.target_duration_sec || 600

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Header matching reference image */}
      <header className="flex items-center justify-between bg-white border-b border-borderline px-4 sm:px-6 py-3.5 shadow-sm">
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-primary hover:bg-canvas"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-secondary" />
            <h1 className="text-base sm:text-lg font-extrabold text-primary">Group Discussion</h1>
          </div>
          <span className="text-[11px] font-semibold text-secondary">
            {isDynamic ? 'Dynamic Mode' : 'Controlled Turn-Taking'} · {stageLabel}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3.5 py-1.5 text-sm font-bold text-primary tabular-nums border border-borderline">
            <Clock className="h-4 w-4 text-secondary" />
            {formatTimer(elapsed)}
            <span className="hidden sm:inline text-xs font-medium text-slate-400">
              / {formatTimer(targetSec)}
            </span>
          </span>
          <Button variant="danger" size="sm" onClick={handleEnd} loading={ending}>
            End Discussion
          </Button>
        </div>
      </header>

      {errorBanner && (
        <div className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 pt-3">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-sm text-amber-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <button onClick={() => setErrorBanner(null)} className="p-1 rounded-full hover:bg-amber-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main 68/32 Grid */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* 2x2 Participant Cards with unique avatars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {participants.map((p) => {
              const isActive = activeSpeaker === p.participant_key
              const isUser = p.is_human
              const vis = ROLE_VISUALS[p.participant_key] || ROLE_VISUALS.ai_moderator
              const Icon = vis.icon
              return (
                <div
                  key={p.id}
                  className={`rounded-3xl p-6 flex flex-col items-center justify-center min-h-[195px] transition-all border-2 ${
                    isActive
                      ? isUser
                        ? 'border-accent shadow-lg scale-[1.01]'
                        : 'border-secondary shadow-lg scale-[1.01]'
                      : 'border-transparent shadow-card'
                  }`}
                  style={{ backgroundColor: p.theme_tint }}
                >
                  <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-md mb-3">
                    {isActive && (
                      <span
                        className={`absolute -inset-2 rounded-full border-2 animate-pulse-ring ${
                          isUser ? 'border-accent/50' : 'border-secondary/50'
                        }`}
                      />
                    )}
                    <div className={`flex h-16 w-16 items-center justify-center rounded-full ${vis.badgeBg}`}>
                      <Icon className={`h-8 w-8 ${vis.iconColor}`} />
                    </div>
                    {isActive && (
                      <span
                        className={`absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full text-white shadow ${
                          isUser ? 'bg-accent' : 'bg-secondary'
                        }`}
                      >
                        <Mic className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  <p className="text-base font-bold text-primary">
                    {p.display_name}
                    {isUser && <span className="text-xs font-medium text-slate-500"> (Student)</span>}
                  </p>
                  <span
                    className={`mt-2 rounded-full px-3.5 py-1 text-xs font-semibold ${
                      isActive
                        ? isUser
                          ? 'bg-accent text-white'
                          : 'bg-secondary text-white'
                        : 'bg-white/80 text-slate-600'
                    }`}
                  >
                    {isActive ? (isUser ? 'Your Turn' : 'Speaking...') : 'Waiting...'}
                  </span>
                </div>
              )
            })}
          </div>

          {/* Participation Balance + Active Caption */}
          <div className="rounded-2xl bg-white border border-borderline p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-primary">Student Participation Share</span>
              <span className="font-bold text-accent tabular-nums">{studentSharePct}% of turns</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent to-secondary transition-all duration-500"
                style={{ width: `${Math.max(studentSharePct, 8)}%` }}
              />
            </div>
            {lastMessage && (
              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-bold uppercase tracking-wider text-secondary">
                  {lastMessage.display_name}
                </p>
                <p className="mt-1 text-sm text-primary leading-relaxed">{lastMessage.content}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Topic, Tips & Full Live Transcript */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-3xl bg-white border border-borderline p-6 shadow-card">
            <div className="flex items-center gap-2 text-secondary mb-2.5">
              <Megaphone className="h-5 w-5" />
              <h2 className="text-sm font-bold text-primary">Discussion Topic</h2>
            </div>
            {(selectedCategoryName || selectedDifficulty) && (
              <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                {selectedCategoryName && (
                  <span className="rounded-full bg-[#EAF2FF] border border-blue-200 px-2.5 py-0.5 text-[10px] font-bold text-[#2563EB]">
                    {selectedCategoryName}
                  </span>
                )}
                {selectedDifficulty && (
                  <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 capitalize">
                    {selectedDifficulty}
                  </span>
                )}
              </div>
            )}
            <p className="text-base font-bold text-primary leading-snug">
              {session?.topic || 'Loading topic...'}
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-borderline p-6 shadow-card">
            <h2 className="text-sm font-bold text-primary mb-3">Discussion Tips:</h2>
            <ul className="space-y-2.5">
              {(session?.gd_tips || []).map((tip, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600">
                  <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl bg-white border border-borderline p-5 shadow-card max-h-64 overflow-y-auto space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Live Transcript & History
            </h3>
            {messages.map((m) => (
              <div key={m.id} className="text-xs text-slate-700 border-b border-slate-100 pb-2 last:border-0">
                <span className={`font-bold ${m.is_human ? 'text-accent' : 'text-secondary'}`}>
                  {m.display_name}:{' '}
                </span>
                {m.content}
              </div>
            ))}
            <div ref={transcriptEndRef} />
          </div>
        </aside>
      </main>

      {/* Bottom Speech Input Bar */}
      <footer className="p-4 sm:p-5 bg-canvas">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            sendContribution(draft)
          }}
          className="max-w-5xl mx-auto flex items-center gap-3 rounded-full bg-white border border-borderline p-2 pl-5 shadow-elevated"
        >
          <div className="flex items-center gap-1 h-5 shrink-0">
            {[40, 80, 55, 95, 60].map((h, i) => (
              <span
                key={i}
                className={`w-1 rounded-full bg-secondary ${listening ? 'animate-eq-bar' : 'opacity-45'}`}
                style={{ height: `${h}%`, animationDelay: `${i * 0.1}s` }}
              />
            ))}
          </div>
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Speak now or type to respond to any participant..."
            className="flex-1 bg-transparent text-sm text-primary placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className={`flex h-10 w-10 items-center justify-center rounded-full transition ${
              muted ? 'bg-red-100 text-red-600' : 'bg-canvas text-primary hover:bg-slate-200'
            }`}
            aria-label={muted ? 'Unmute mic' : 'Mute mic'}
          >
            {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-primary hover:bg-secondary-soft transition disabled:opacity-40"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`flex h-11 w-11 items-center justify-center rounded-full text-white shadow-md transition ${
              listening ? 'bg-red-500 ring-4 ring-red-200' : 'bg-secondary hover:bg-secondary-hover'
            }`}
            aria-label={listening ? 'Stop listening' : 'Speak with microphone'}
          >
            <Mic className="h-5 w-5" />
          </button>
        </form>
      </footer>
    </div>
  )
}

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  Clock,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { api, extractErrorMessage, WS_BASE_URL } from '../../services/api'
import { fetchSession, getMockAIReply, isDemoMode } from '../../services/dataProvider'
import { formatTimer } from '../../utils/format'
import type { InstantFeedbackItem, PracticeSession, SessionMessage } from '../../types'

type VoiceState = 'listening' | 'thinking' | 'speaking'
type ConnState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected' | 'demo'

const BAR_COUNT = 22
const MAX_RECONNECT_ATTEMPTS = 3

export const VoiceConversationPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()

  const isMockSession = Boolean(sessionId?.startsWith('demo-') || isDemoMode())

  const [session, setSession] = useState<PracticeSession | null>(null)
  const [messages, setMessages] = useState<SessionMessage[]>([])
  const [streamingAiText, setStreamingAiText] = useState('')
  const [streamingSpeaker, setStreamingSpeaker] = useState('Conversa Coach')
  const [feedback, setFeedback] = useState<InstantFeedbackItem[]>([
    { kind: 'positive', text: 'Ready to begin — speak clearly at a comfortable pace.' },
    { kind: 'tip', text: 'Pause silently for a beat instead of using filler words.' },
  ])
  const [voiceState, setVoiceState] = useState<VoiceState>('listening')
  const [connState, setConnState] = useState<ConnState>(isMockSession ? 'demo' : 'connecting')
  const [deepgramActive, setDeepgramActive] = useState(false)
  const [interimText, setInterimText] = useState('')
  const [draftInput, setDraftInput] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [muted, setMuted] = useState(false)
  const [ttsMuted, setTtsMuted] = useState(false)
  const [micActive, setMicActive] = useState(false)
  const [ending, setEnding] = useState(false)
  const [questionIndex, setQuestionIndex] = useState(0)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)
  const [pendingAudioUrl, setPendingAudioUrl] = useState<string | null>(null)
  const [waveLevels, setWaveLevels] = useState<number[]>(() => Array(BAR_COUNT).fill(18))

  const wsRef = useRef<WebSocket | null>(null)
  const mutedRef = useRef(false)
  const ttsMutedRef = useRef(false)
  const endingRef = useRef(false)
  const reconnectAttemptsRef = useRef(0)
  const reconnectTimerRef = useRef<number | null>(null)
  const transcriptEndRef = useRef<HTMLDivElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const rafRef = useRef<number | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const recognitionRef = useRef<any>(null)
  const audioElRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    mutedRef.current = muted
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'mute_toggle', muted }))
    }
  }, [muted])

  useEffect(() => {
    ttsMutedRef.current = ttsMuted
    if (ttsMuted && audioElRef.current) {
      audioElRef.current.pause()
      audioElRef.current = null
      window.speechSynthesis?.cancel()
    }
  }, [ttsMuted])

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, interimText, streamingAiText])

  // Real-time session timer + auto-complete when target duration reached
  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsed((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const stopWaveformLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    setWaveLevels(Array(BAR_COUNT).fill(18))
  }, [])

  const startWaveformLoop = useCallback((analyser: AnalyserNode) => {
    const dataArray = new Uint8Array(analyser.frequencyBinCount)
    const tick = () => {
      analyser.getByteFrequencyData(dataArray)
      const step = Math.max(1, Math.floor(dataArray.length / BAR_COUNT))
      const next: number[] = []
      for (let i = 0; i < BAR_COUNT; i++) {
        const val = dataArray[i * step] || 0
        next.push(Math.max(16, Math.min(100, Math.round((val / 255) * 115))))
      }
      setWaveLevels(next)
      rafRef.current = requestAnimationFrame(tick)
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const playAudioBuffer = useCallback((buffer: ArrayBuffer) => {
    if (ttsMutedRef.current) return
    const blob = new Blob([buffer], { type: 'audio/mpeg' })
    const url = URL.createObjectURL(blob)
    if (audioElRef.current) {
      audioElRef.current.pause()
    }
    const audio = new Audio(url)
    audioElRef.current = audio
    setVoiceState('speaking')
    audio.onended = () => {
      URL.revokeObjectURL(url)
      setVoiceState('listening')
      setPendingAudioUrl(null)
    }
    audio.onerror = () => {
      setErrorBanner('Audio playback failed. Click "Play AI Audio" or check your speaker settings.')
      setPendingAudioUrl(url)
      setVoiceState('listening')
    }
    audio.play().catch(() => {
      // Browser autoplay policy blocked automatic playback — offer 1-click replay
      setPendingAudioUrl(url)
      setErrorBanner('Browser blocked automatic audio playback. Click "Play AI Audio" below.')
      setVoiceState('listening')
    })
  }, [])

  const connectWebSocket = useCallback(
    async (sid: string) => {
      if (endingRef.current) return
      setConnState(reconnectAttemptsRef.current > 0 ? 'reconnecting' : 'connecting')
      try {
        const ticketRes = await api.post('/auth/ws-ticket', { session_id: sid })
        const ticket = ticketRes.data.ticket
        const ws = new WebSocket(`${WS_BASE_URL}/sessions/${sid}?ticket=${encodeURIComponent(ticket)}`)
        ws.binaryType = 'arraybuffer'

        ws.onopen = () => {
          reconnectAttemptsRef.current = 0
          setConnState('connected')
          setErrorBanner((prev) =>
            prev?.includes('Reconnecting') || prev?.includes('disconnected') ? null : prev
          )
        }

        ws.onmessage = (event) => {
          if (event.data instanceof ArrayBuffer) {
            playAudioBuffer(event.data)
            return
          }
          try {
            const msg = JSON.parse(event.data)
            if (msg.type === 'stt_status') {
              setDeepgramActive(Boolean(msg.connected))
            } else if (msg.type === 'state_change') {
              setVoiceState(msg.state === 'waiting' ? 'listening' : msg.state)
            } else if (msg.type === 'transcript_interim') {
              setInterimText(msg.text)
            } else if (msg.type === 'assistant_text_chunk') {
              setStreamingSpeaker(msg.display_name || 'Conversa Coach')
              setStreamingAiText((prev) => prev + msg.text)
            } else if (msg.type === 'transcript_final') {
              setInterimText('')
              if (!msg.is_human) setStreamingAiText('')
              setMessages((prev) => {
                if (prev.some((m) => m.id === msg.message_id)) return prev
                return [
                  ...prev,
                  {
                    id: msg.message_id,
                    sequence_num: prev.length + 1,
                    participant_key: msg.speaker_key,
                    display_name: msg.display_name,
                    is_human: msg.is_human,
                    content: msg.text,
                    created_at: msg.timestamp,
                  },
                ]
              })
            } else if (msg.type === 'instant_feedback' && Array.isArray(msg.items)) {
              setFeedback(msg.items)
            } else if (msg.type === 'question_update') {
              setQuestionIndex(msg.index)
            } else if (msg.type === 'session_completed') {
              endingRef.current = true
              navigate(`/reports/${sid}`)
            } else if (msg.type === 'error') {
              setErrorBanner(msg.message || 'Voice service error occurred.')
            }
          } catch {
            // ignore malformed frame
          }
        }

        ws.onerror = () => {
          setErrorBanner('WebSocket connection interrupted.')
        }

        ws.onclose = () => {
          if (endingRef.current) return
          if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
            reconnectAttemptsRef.current += 1
            const delay = Math.min(4000, 1000 * reconnectAttemptsRef.current)
            setConnState('reconnecting')
            setErrorBanner(
              `Connection lost. Reconnecting (${reconnectAttemptsRef.current}/${MAX_RECONNECT_ATTEMPTS})...`
            )
            reconnectTimerRef.current = window.setTimeout(() => {
              connectWebSocket(sid)
            }, delay)
          } else {
            setConnState('disconnected')
            setErrorBanner('Disconnected from real-time server. Click Reconnect to try again.')
          }
        }

        wsRef.current = ws
      } catch (err) {
        setConnState('disconnected')
        setErrorBanner(extractErrorMessage(err, 'Could not establish WebSocket connection.'))
      }
    },
    [navigate, playAudioBuffer]
  )

  useEffect(() => {
    if (!sessionId) return
    let cancelled = false

    const init = async () => {
      try {
        const data = await fetchSession(sessionId)
        if (cancelled) return
        setSession(data)
        setMessages(data.messages || [])
        if (data.interview_config) {
          setQuestionIndex(data.interview_config.current_question_index)
        }
        if (isMockSession) {
          setConnState('demo')
          return
        }
        await connectWebSocket(sessionId)
      } catch (err) {
        setErrorBanner(extractErrorMessage(err, 'Failed to load practice session.'))
      }
    }

    init()
    return () => {
      cancelled = true
      endingRef.current = true
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current)
      wsRef.current?.close()
      recognitionRef.current?.stop()
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop())
      audioCtxRef.current?.close()
      stopWaveformLoop()
      audioElRef.current?.pause()
      window.speechSynthesis?.cancel()
    }
  }, [sessionId, isMockSession, connectWebSocket, stopWaveformLoop])

  const sendUserTurn = useCallback(
    async (text: string) => {
      const clean = text.trim()
      if (!clean || !sessionId) return
      setDraftInput('')
      setInterimText('')
      setErrorBanner(null)

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        setVoiceState('thinking')
        wsRef.current.send(JSON.stringify({ type: 'user_text_turn', text: clean }))
        return
      }

      if (isMockSession) {
        const userMsg: SessionMessage = {
          id: `u-${Date.now()}`,
          sequence_num: messages.length + 1,
          participant_key: 'user',
          display_name: 'You',
          is_human: true,
          content: clean,
          created_at: new Date().toISOString(),
        }
        setMessages((prev) => [...prev, userMsg])
        setVoiceState('thinking')
        const { reply, feedback: fb } = getMockAIReply(clean, session?.mode_slug || 'daily_conversation')
        setFeedback(fb)
        globalThis.setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              sequence_num: prev.length + 1,
              participant_key: 'ai_coach',
              display_name: 'Conversa Coach',
              is_human: false,
              content: reply,
              created_at: new Date().toISOString(),
            },
          ])
          setVoiceState('listening')
        }, 550)
        return
      }

      // Live backend REST endpoint (never returns fake AI replies)
      setVoiceState('thinking')
      try {
        const res = await api.post('/conversations/messages', {
          session_id: sessionId,
          text: clean,
          auto_reply: true,
        })
        setMessages((prev) => [
          ...prev,
          res.data.user_message,
          ...(res.data.ai_message ? [res.data.ai_message] : []),
        ])
        if (res.data.user_message.instant_feedback_json) {
          setFeedback(res.data.user_message.instant_feedback_json)
        }
        setVoiceState('listening')
      } catch (err) {
        setErrorBanner(
          extractErrorMessage(err, 'OpenAI could not generate a response right now.')
        )
        setVoiceState('listening')
      }
    },
    [sessionId, isMockSession, messages.length, session?.mode_slug]
  )

  const stopMicrophone = useCallback(() => {
    recognitionRef.current?.stop()
    recognitionRef.current = null
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop())
    mediaStreamRef.current = null
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    analyserRef.current = null
    stopWaveformLoop()
    setMicActive(false)
  }, [stopWaveformLoop])

  const toggleMicrophone = async () => {
    setErrorBanner(null)
    if (micActive) {
      stopMicrophone()
      return
    }
    if (muted) setMuted(false)

    // 1. Live Deepgram PCM16 streaming mode
    if (!isMockSession && deepgramActive && wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        })
        mediaStreamRef.current = stream
        const ctx = new AudioContext({ sampleRate: 16000 })
        audioCtxRef.current = ctx
        const source = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 128
        analyserRef.current = analyser
        const processor = ctx.createScriptProcessor(4096, 1, 1)
        source.connect(analyser)
        analyser.connect(processor)
        processor.connect(ctx.destination)
        processor.onaudioprocess = (e) => {
          if (mutedRef.current || wsRef.current?.readyState !== WebSocket.OPEN) return
          const input = e.inputBuffer.getChannelData(0)
          const pcm16 = new Int16Array(input.length)
          for (let i = 0; i < input.length; i++) {
            const s = Math.max(-1, Math.min(1, input[i]))
            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff
          }
          wsRef.current.send(pcm16.buffer)
        }
        startWaveformLoop(analyser)
        setMicActive(true)
        setVoiceState('listening')
      } catch (err: any) {
        if (err?.name === 'NotAllowedError') {
          setErrorBanner('Microphone permission denied. Please allow microphone access in your browser settings.')
        } else if (err?.name === 'NotFoundError') {
          setErrorBanner('No microphone detected. Please connect a microphone and try again.')
        } else {
          setErrorBanner('Unable to start microphone capture. Check your browser audio permissions.')
        }
        stopMicrophone()
      }
      return
    }

    // 2. If live session but Deepgram isn't configured, guide the user clearly
    if (!isMockSession && !deepgramActive) {
      setErrorBanner(
        'Deepgram STT is not connected. Add DEEPGRAM_API_KEY in backend/.env for live streaming speech-to-text, or type your response below.'
      )
      return
    }

    // 3. Explicit interactive demo preview uses browser SpeechRecognition if available
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRec) {
      setErrorBanner('Browser speech recognition is unavailable here. Please type your message below.')
      return
    }
    try {
      const rec = new SpeechRec()
      rec.continuous = true
      rec.interimResults = true
      rec.lang = 'en-US'
      rec.onresult = (event: any) => {
        let interim = ''
        let finalText = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const phrase = event.results[i][0].transcript
          if (event.results[i].isFinal) finalText += phrase + ' '
          else interim += phrase
        }
        if (interim) setInterimText(interim)
        if (finalText.trim()) {
          rec.stop()
          setMicActive(false)
          sendUserTurn(finalText.trim())
        }
      }
      rec.onerror = (e: any) => {
        if (e?.error === 'not-allowed') {
          setErrorBanner('Microphone permission denied. Allow mic access in your browser settings.')
        }
        setMicActive(false)
      }
      rec.onend = () => setMicActive(false)
      rec.start()
      recognitionRef.current = rec
      setMicActive(true)
      setVoiceState('listening')
    } catch {
      setErrorBanner('Could not initialize microphone.')
    }
  }

  const handleEndSession = async () => {
    if (!sessionId || ending) return
    setEnding(true)
    endingRef.current = true
    stopMicrophone()
    audioElRef.current?.pause()
    window.speechSynthesis?.cancel()

    if (isMockSession) {
      navigate('/reports/demo-report-1')
      return
    }
    try {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'end_session', actual_duration_sec: elapsed }))
      } else {
        await api.post(`/sessions/${sessionId}/end`, { actual_duration_sec: elapsed })
        navigate(`/reports/${sessionId}`)
      }
    } catch (err) {
      setEnding(false)
      endingRef.current = false
      setErrorBanner(extractErrorMessage(err, 'Failed to finalize session report.'))
    }
  }

  const targetSec = session?.target_duration_sec || 600
  const connBadge = {
    connected: { text: deepgramActive ? 'Connected · Deepgram STT' : 'Connected', cls: 'text-teal-300' },
    connecting: { text: 'Connecting...', cls: 'text-blue-200' },
    reconnecting: { text: 'Reconnecting...', cls: 'text-amber-300' },
    disconnected: { text: 'Disconnected', cls: 'text-red-300' },
    demo: { text: 'Interactive Demo', cls: 'text-blue-200' },
  }[connState]

  const statusLabel =
    voiceState === 'speaking'
      ? 'AI is Speaking...'
      : voiceState === 'thinking'
      ? 'AI is Thinking...'
      : muted
      ? 'Microphone Muted'
      : micActive
      ? 'Listening to you...'
      : 'Ready — Tap mic to speak'

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Top Focus Header */}
      <header className="flex items-center justify-between gap-3 bg-white border-b border-borderline px-4 sm:px-6 py-3.5 shadow-sm">
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-primary hover:bg-canvas transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="hidden md:flex flex-col items-center">
          <span className="text-sm font-bold text-primary">
            {session?.title || 'AI Voice Conversation'}
          </span>
          {session?.interview_config && (
            <span className="text-xs font-medium text-secondary">
              Question {Math.min(questionIndex, session.interview_config.question_count)} of{' '}
              {session.interview_config.question_count}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3.5 py-1.5 text-sm font-bold text-primary tabular-nums border border-borderline">
            <Clock className="h-4 w-4 text-secondary" />
            {formatTimer(elapsed)}
            <span className="hidden sm:inline text-xs font-medium text-slate-400">
              / {formatTimer(targetSec)}
            </span>
          </span>
          <button
            onClick={handleEndSession}
            disabled={ending}
            className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 transition disabled:opacity-60 shadow-sm"
          >
            {ending ? 'Generating...' : 'End Session'}
          </button>
        </div>
      </header>

      {/* Error & Recovery Banner */}
      {errorBanner && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 shadow-sm">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <div className="flex items-center gap-2">
              {pendingAudioUrl && (
                <button
                  onClick={() => {
                    const a = new Audio(pendingAudioUrl)
                    a.play().then(() => {
                      setPendingAudioUrl(null)
                      setErrorBanner(null)
                    }).catch(() => {})
                  }}
                  className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-white hover:bg-secondary-hover"
                >
                  Play AI Audio
                </button>
              )}
              {connState === 'disconnected' && sessionId && !isMockSession && (
                <button
                  onClick={() => {
                    reconnectAttemptsRef.current = 0
                    connectWebSocket(sessionId)
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white hover:bg-primary-light"
                >
                  <RefreshCw className="h-3 w-3" /> Reconnect
                </button>
              )}
              <button
                onClick={() => setErrorBanner(null)}
                className="rounded-full p-1 text-amber-700 hover:bg-amber-100"
                aria-label="Dismiss error"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Split Stage */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-6 max-w-[1440px] w-full mx-auto min-h-0">
        {/* Deep Navy Voice Stage */}
        <section className="lg:col-span-7 xl:col-span-8 rounded-3xl bg-primary text-white p-8 flex flex-col items-center justify-between min-h-[430px] shadow-elevated relative overflow-hidden">
          <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-secondary/20 blur-3xl" />
          <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-accent/15 blur-3xl" />

          <div className="w-full flex items-center justify-between relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold">
              {connState === 'disconnected' ? (
                <WifiOff className={`h-3.5 w-3.5 ${connBadge.cls}`} />
              ) : (
                <Wifi className={`h-3.5 w-3.5 ${connBadge.cls}`} />
              )}
              <span className={connBadge.cls}>{connBadge.text}</span>
            </span>
            <button
              onClick={() => setTtsMuted((m) => !m)}
              className="rounded-full bg-white/10 p-2 text-slate-200 hover:bg-white/20 transition"
              title={ttsMuted ? 'Unmute AI voice' : 'Mute AI voice'}
            >
              {ttsMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex flex-col items-center justify-center relative z-10 my-6">
            <div className="relative flex h-44 w-44 items-center justify-center">
              <div
                className={`absolute inset-0 rounded-full border-2 border-secondary/40 ${
                  voiceState === 'speaking' || micActive ? 'animate-pulse-ring' : ''
                }`}
              />
              <div
                className={`absolute inset-4 rounded-full border border-teal-300/40 ${
                  voiceState === 'thinking' ? 'animate-spin' : ''
                }`}
              />
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-secondary to-accent shadow-orb">
                <Bot className="h-14 w-14 text-white" />
              </div>
            </div>

            <p className="mt-6 text-lg font-bold tracking-tight text-white">{statusLabel}</p>
            {session?.topic && (
              <p className="mt-1.5 max-w-md text-center text-xs text-slate-300">
                Topic: {session.topic}
              </p>
            )}

            {/* Real-time Audio Waveform */}
            <div className="mt-8 flex items-center justify-center gap-1.5 h-14">
              {waveLevels.map((level, i) => (
                <span
                  key={i}
                  className={`w-1.5 rounded-full transition-all duration-100 ${
                    voiceState === 'speaking'
                      ? 'bg-gradient-to-t from-secondary to-teal-300 animate-eq-bar'
                      : micActive && analyserRef.current
                      ? 'bg-gradient-to-t from-accent to-blue-300'
                      : micActive
                      ? 'bg-gradient-to-t from-secondary to-teal-300 animate-eq-bar'
                      : 'bg-white/25'
                  }`}
                  style={{
                    height:
                      micActive && analyserRef.current
                        ? `${level}%`
                        : voiceState === 'speaking' || micActive
                        ? `${25 + ((i * 19) % 70)}%`
                        : '20%',
                    animationDelay: `${(i % 7) * 0.08}s`,
                  }}
                />
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendUserTurn(draftInput)
            }}
            className="w-full max-w-xl relative z-10 flex items-center gap-2 rounded-full bg-white/10 p-1.5 pl-4 border border-white/15 backdrop-blur-sm"
          >
            <input
              type="text"
              value={draftInput}
              onChange={(e) => setDraftInput(e.target.value)}
              placeholder="Or type your response here..."
              className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-300/70 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draftInput.trim() || voiceState === 'thinking'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-white hover:bg-secondary-hover transition disabled:opacity-40"
              aria-label="Send response"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>

        {/* Live Transcript + Instant Feedback */}
        <aside className="lg:col-span-5 xl:col-span-4 flex flex-col gap-5 min-h-[430px]">
          <div className="flex-1 rounded-3xl bg-white border border-borderline shadow-card p-5 flex flex-col min-h-[260px] max-h-[460px]">
            <h2 className="text-sm font-bold text-primary mb-3">Live Transcript</h2>
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.is_human ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      msg.is_human
                        ? 'bg-secondary-soft text-primary rounded-br-md'
                        : 'bg-slate-100 text-slate-800 rounded-bl-md'
                    }`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-0.5">
                      {msg.display_name}
                    </p>
                    <p>{msg.content}</p>
                  </div>
                </div>
              ))}
              {streamingAiText && (
                <div className="flex justify-start">
                  <div className="max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed bg-slate-100 text-slate-800 rounded-bl-md">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-0.5">
                      {streamingSpeaker}
                    </p>
                    <p>{streamingAiText}</p>
                  </div>
                </div>
              )}
              {interimText && (
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl px-3.5 py-2 text-sm italic bg-secondary-soft/50 text-slate-600 border border-dashed border-secondary/40">
                    {interimText}
                  </div>
                </div>
              )}
              <div ref={transcriptEndRef} />
            </div>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-white to-canvas border border-borderline shadow-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-bold text-primary">Instant Feedback</h2>
            </div>

            {feedback[0]?.meta ? (
              <div className="space-y-3 text-xs">
                <p className="font-semibold text-primary leading-relaxed">{feedback[0].meta.summary}</p>
                {feedback[0].meta.corrected_sentence && (
                  <div className="rounded-xl bg-accent-soft/70 border border-teal-200 px-3 py-2">
                    <p className="font-bold text-accent uppercase tracking-wide text-[10px]">
                      Suggested Correction
                    </p>
                    <p className="mt-0.5 font-semibold text-primary">
                      &ldquo;{feedback[0].meta.corrected_sentence}&rdquo;
                    </p>
                  </div>
                )}
                <div className="space-y-2">
                  <div className="flex items-start gap-2 text-slate-700">
                    <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                    <span><b>Did well:</b> {feedback[0].meta.did_well}</span>
                  </div>
                  <div className="flex items-start gap-2 text-slate-700">
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    <span><b>Improve:</b> {feedback[0].meta.needs_improvement}</span>
                  </div>
                  <div className="rounded-xl bg-white/80 border border-borderline px-3 py-2 text-slate-700">
                    <span className="font-bold text-secondary">Try next:</span>{' '}
                    {feedback[0].meta.actionable_suggestion}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/70">
                  <div className="rounded-lg bg-white/80 p-2 border border-borderline">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Transcript</p>
                    <p className="font-bold text-primary">
                      {feedback[0].meta.transcript_analysis.filler_words.total} fillers ·{' '}
                      {Math.round(feedback[0].meta.transcript_analysis.vocabulary_diversity.type_token_ratio * 100)}% TTR
                    </p>
                  </div>
                  <div className="rounded-lg bg-white/80 p-2 border border-borderline">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Audio</p>
                    <p className="font-bold text-primary">
                      {feedback[0].meta.audio_analysis.speaking_speed_wpm !== null
                        ? `${feedback[0].meta.audio_analysis.speaking_speed_wpm} WPM`
                        : 'Timing pending'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {feedback.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                    {item.kind === 'positive' ? (
                      <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    )}
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </main>

      {/* Bottom Voice Control Dock */}
      <footer className="bg-white border-t border-borderline py-3.5 px-6 shadow-[0_-4px_20px_rgba(20,33,61,0.04)]">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <button
            onClick={() => {
              const next = !muted
              setMuted(next)
              if (next && micActive) stopMicrophone()
            }}
            className="flex flex-col items-center gap-1 text-slate-600 hover:text-primary transition"
          >
            <div className={`flex h-10 w-10 items-center justify-center rounded-full ${muted ? 'bg-red-100 text-red-600' : 'bg-canvas'}`}>
              {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </div>
            <span className="text-[11px] font-medium">{muted ? 'Unmute' : 'Mute'}</span>
          </button>

          <button
            onClick={toggleMicrophone}
            className={`flex h-16 w-16 items-center justify-center rounded-full text-white transition-all shadow-lg ${
              micActive
                ? 'bg-red-500 ring-8 ring-red-200 scale-105'
                : 'bg-secondary ring-8 ring-secondary-soft hover:bg-secondary-hover'
            }`}
            aria-label={micActive ? 'Stop speaking' : 'Start speaking'}
          >
            <Mic className="h-7 w-7" />
          </button>

          <button
            onClick={() => navigate('/settings')}
            className="flex flex-col items-center gap-1 text-slate-600 hover:text-primary transition"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-canvas">
              <Settings className="h-5 w-5" />
            </div>
            <span className="text-[11px] font-medium">Settings</span>
          </button>
        </div>
      </footer>
    </div>
  )
}

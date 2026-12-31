import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Mail,
  MessageSquare,
  Mic,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react'
import { ConversaLogo } from '../../components/brand/ConversaLogo'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAuth } from '../../app/AuthContext'

export const LandingPage: React.FC = () => {
  const { isAuthenticated, enterDemoMode } = useAuth()
  const navigate = useNavigate()
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactMsg, setContactMsg] = useState('')
  const [contactSent, setContactSent] = useState(false)

  const handleStartPracticing = () => {
    if (isAuthenticated) {
      navigate('/dashboard')
    } else {
      enterDemoMode()
      navigate('/dashboard')
    }
  }

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!contactName.trim() || !contactEmail.trim() || !contactMsg.trim()) return
    setContactSent(true)
    setContactName('')
    setContactEmail('')
    setContactMsg('')
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Sticky Marketing Navbar */}
      <header className="sticky top-0 z-40 border-b border-borderline/70 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-8 py-3.5">
          <a href="#home">
            <ConversaLogo variant="dark" size="md" />
          </a>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#home" className="text-primary font-semibold hover:text-secondary transition">
              Home
            </a>
            <a href="#features" className="hover:text-secondary transition">
              Features
            </a>
            <a href="#about" className="hover:text-secondary transition">
              About
            </a>
            <a href="#contact" className="hover:text-secondary transition">
              Contact
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Button onClick={() => navigate('/dashboard')} size="sm">
                Dashboard <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={() => navigate('/login')}>
                  Login
                </Button>
                <Button size="sm" onClick={() => navigate('/register')}>
                  Sign Up
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="hero-gradient relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-secondary shadow-sm border border-borderline">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                Your Personal AI Communication Coach.
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-primary leading-[1.08]">
                Conversa <span className="text-secondary">AI</span>
              </h1>

              <p className="text-xl sm:text-2xl font-bold text-primary/90">
                Turn Your Words Into Confidence.
              </p>

              <p className="text-sm font-semibold tracking-wide text-secondary uppercase">
                Speak. Get Feedback. Improve. Repeat.
              </p>

              <p className="max-w-xl text-base text-slate-600 leading-relaxed">
                Practice real conversations, improve your speaking skills, participate in AI-powered
                group discussions, and become a confident communicator.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button size="lg" onClick={handleStartPracticing}>
                  Start Practicing <ArrowRight className="h-5 w-5" />
                </Button>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full border border-borderline bg-white text-primary text-sm font-semibold hover:bg-slate-50 transition shadow-sm"
                >
                  Explore Features
                </a>
              </div>
            </div>

            {/* Hero Coach Stage Visual */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-lg rounded-3xl bg-white p-6 shadow-elevated border border-borderline/80">
                <div className="rounded-2xl bg-primary p-6 text-white relative overflow-hidden">
                  <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-secondary/30 blur-2xl" />
                  <div className="flex items-center justify-between mb-6">
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium">
                      <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                      AI Coach Active
                    </span>
                    <span className="text-xs font-mono text-slate-300">08:45</span>
                  </div>
                  <div className="flex flex-col items-center py-4">
                    <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-secondary/20">
                      <div className="absolute inset-0 rounded-full border-2 border-secondary/40 animate-pulse-ring" />
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-secondary to-accent shadow-orb">
                        <Mic className="h-9 w-9 text-white" />
                      </div>
                    </div>
                    <p className="mt-4 text-sm font-semibold text-blue-100">
                      &ldquo;Let&apos;s improve together!&rdquo;
                    </p>
                    <div className="mt-4 flex items-center gap-1.5 h-8">
                      {[40, 75, 55, 95, 65, 85, 45, 90, 60, 35, 70, 50].map((h, i) => (
                        <span
                          key={i}
                          className="w-1.5 rounded-full bg-gradient-to-t from-secondary to-teal-300 animate-eq-bar"
                          style={{ height: `${h}%`, animationDelay: `${i * 0.08}s` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-accent-soft/70 p-3 border border-teal-200">
                    <p className="text-xs font-bold text-primary">Overall Score</p>
                    <p className="text-2xl font-extrabold text-accent">
                      85<span className="text-xs text-slate-500">/100</span>
                    </p>
                  </div>
                  <div className="rounded-xl bg-secondary-soft/70 p-3 border border-blue-200">
                    <p className="text-xs font-bold text-primary">Speaking Pace</p>
                    <p className="text-2xl font-extrabold text-secondary">
                      128 <span className="text-xs text-slate-500">WPM</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Feature Strip */}
          <div
            id="features"
            className="mt-14 rounded-2xl bg-white/95 border border-borderline shadow-card p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:divide-x divide-borderline"
          >
            {[
              { icon: BarChart3, color: 'text-secondary bg-secondary-soft', title: 'AI Analysis & Feedback', sub: 'Fluency, grammar, clarity & pace' },
              { icon: Target, color: 'text-accent bg-accent-soft', title: 'Multiple Practice Modes', sub: 'Voice, GD, Debate & Interviews' },
              { icon: TrendingUp, color: 'text-indigo-600 bg-indigo-100', title: 'Track Your Progress', sub: 'Weekly score charts & streaks' },
              { icon: Trophy, color: 'text-amber-600 bg-amber-100', title: 'Get Better Every Day', sub: 'Personalized daily coaching tips' },
            ].map(({ icon: Icon, color, title, sub }, idx) => (
              <div key={title} className={`flex items-center gap-3.5 ${idx > 0 ? 'lg:pl-6' : ''}`}>
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-bold text-primary">{title}</p>
                  <p className="text-xs text-slate-500">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-extrabold text-primary">Practice Every Real-World Scenario</h2>
            <p className="mt-3 text-slate-600">
              Six focused coaching modes built to help students and professionals speak with clarity and authority.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { name: 'Daily Conversation', bg: 'bg-[#DBEAFE]', text: 'Build natural fluency and spontaneous replies in everyday dialogues.' },
              { name: 'AI Group Discussion', bg: 'bg-[#D1FAE5]', text: 'Practice with an AI Moderator, Supporter, and Opponent in real time.' },
              { name: 'Interview Practice', bg: 'bg-[#FFEDD5]', text: 'Rehearse HR, behavioral, and technical interviews with STAR feedback.' },
              { name: 'Debate Arena', bg: 'bg-[#EDE9FE]', text: 'Strengthen arguments, logical structure, and confident rebuttals.' },
              { name: 'Presentation Coach', bg: 'bg-[#E0E7FF]', text: 'Polish openings, pacing, and vocal clarity before big talks.' },
              { name: 'Real-Life Situations', bg: 'bg-[#CCFBF1]', text: 'Master networking, negotiations, client calls, and introductions.' },
            ].map((m) => (
              <button
                key={m.name}
                onClick={handleStartPracticing}
                className={`rounded-2xl ${m.bg} p-6 border border-black/5 text-left transition-all hover:-translate-y-1 hover:shadow-md`}
              >
                <h3 className="text-lg font-bold text-primary">{m.name}</h3>
                <p className="mt-2 text-sm text-slate-700 leading-relaxed">{m.text}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works / About */}
      <section id="about" className="py-16 sm:py-20 bg-canvas">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="rounded-3xl bg-primary text-white p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-300">How It Works</p>
              <h2 className="text-3xl font-extrabold">From hesitant thoughts to confident delivery.</h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                Conversa AI combines real-time voice coaching, structured multi-speaker discussions, and measurable post-session reports so every minute of practice builds real-world confidence.
              </p>
              <div className="pt-2">
                <Button variant="accent" size="lg" onClick={handleStartPracticing}>
                  Start Practicing Now <ArrowRight className="h-5 w-5" />
                </Button>
              </div>
            </div>
            <div className="space-y-4">
              {[
                { step: '01', icon: Users, title: 'Choose a Mode, Topic & Duration', desc: 'Pick 2, 5, 10, 15, or 20 minutes across any communication scenario.' },
                { step: '02', icon: Mic, title: 'Speak Naturally With AI', desc: 'Converse via microphone with live transcripts and instant coaching cues.' },
                { step: '03', icon: CheckCircle2, title: 'Review Reports & Track Growth', desc: 'Monitor 6 speaking skills, reduce filler words, and export PDF reports.' },
              ].map(({ step, title, desc }) => (
                <div key={step} className="flex gap-4 rounded-2xl bg-white/10 p-4 border border-white/10">
                  <span className="text-sm font-extrabold text-teal-300 tabular-nums">{step}</span>
                  <div>
                    <p className="text-sm font-bold text-white">{title}</p>
                    <p className="text-xs text-slate-300 mt-0.5">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          <div className="md:col-span-5 space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-secondary">Contact Us</p>
            <h2 className="text-3xl font-extrabold text-primary">Have a question for Conversa AI?</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Reach out for campus plans, coaching partnerships, or feedback on your experience.
            </p>
            <div className="space-y-3 pt-2 text-sm text-slate-600">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-secondary" />
                <span>hello@conversa-ai.app</span>
              </div>
              <div className="flex items-center gap-3">
                <MessageSquare className="h-4 w-4 text-accent" />
                <span>Typical response within 24 hours</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleContactSubmit}
            className="md:col-span-7 rounded-3xl bg-canvas/60 border border-borderline p-6 sm:p-8 space-y-4 shadow-card"
          >
            {contactSent && (
              <div className="flex items-center gap-2 rounded-xl bg-accent-soft border border-teal-200 px-4 py-3 text-sm font-semibold text-primary">
                <CheckCircle2 className="h-4 w-4 text-accent" />
                Thanks for reaching out! We&apos;ll get back to you shortly.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Your Name"
                placeholder="Aarav Mehta"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                required
              />
              <Input
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-primary">Message</label>
              <textarea
                rows={4}
                required
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                placeholder="Tell us how we can help..."
                className="w-full rounded-xl border border-borderline bg-white px-3.5 py-2.5 text-sm text-primary placeholder:text-slate-400 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
              />
            </div>
            <Button type="submit" size="md">
              Send Message <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-primary text-white py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <ConversaLogo variant="light" size="sm" />
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300">
            <a href="#home" className="hover:text-white transition">Home</a>
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#about" className="hover:text-white transition">About</a>
            <a href="#contact" className="hover:text-white transition">Contact</a>
            <Link to="/login" className="hover:text-white transition">Login</Link>
            <Link to="/register" className="hover:text-white transition">Sign Up</Link>
          </div>
          <p className="text-xs text-slate-400">
            Turn Your Words Into Confidence. · © {new Date().getFullYear()} Conversa AI
          </p>
        </div>
      </footer>
    </div>
  )
}

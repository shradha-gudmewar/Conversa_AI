import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react'
import { ConversaLogo } from '../../components/brand/ConversaLogo'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAuth } from '../../app/AuthContext'
import { api, extractErrorMessage } from '../../services/api'

const AuthShell: React.FC<{ title: string; subtitle: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  children,
}) => (
  <div className="min-h-screen bg-canvas grid grid-cols-1 lg:grid-cols-2">
    <div className="hidden lg:flex flex-col justify-between bg-primary p-12 text-white relative overflow-hidden">
      <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-secondary/25 blur-3xl" />
      <Link to="/">
        <ConversaLogo variant="light" size="lg" />
      </Link>
      <div className="space-y-6 max-w-md relative z-10">
        <h2 className="text-4xl font-extrabold leading-tight">
          Turn Your Words Into <span className="text-teal-300">Confidence.</span>
        </h2>
        <p className="text-slate-300 leading-relaxed">
          Your Personal AI Communication Coach for fluent conversations, sharp group discussions, and standout interviews.
        </p>
        <div className="space-y-3 pt-2">
          {[
            'Real-time voice conversations with instant feedback',
            'Detailed 6-metric communication reports & PDF exports',
            'Daily streaks and skill growth charts powered by AI',
          ].map((item) => (
            <div key={item} className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle2 className="h-5 w-5 text-accent shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <ShieldCheck className="h-4 w-4 text-accent" />
        Encrypted authentication · API keys stay strictly server-side
      </div>
    </div>

    <div className="flex items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-elevated border border-borderline">
        <div className="lg:hidden mb-6">
          <Link to="/">
            <ConversaLogo size="md" />
          </Link>
        </div>
        <h1 className="text-2xl font-extrabold text-primary">{title}</h1>
        <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  </div>
)

export const LoginPage: React.FC = () => {
  const { login, enterDemoMode } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to continue your communication coaching streak.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <Input
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          label="Password"
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-xs font-semibold text-secondary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Sign In <ArrowRight className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          size="md"
          onClick={() => {
            enterDemoMode()
            navigate('/dashboard')
          }}
        >
          Explore Interactive Demo
        </Button>
        <p className="text-center text-sm text-slate-600 pt-2">
          New to Conversa AI?{' '}
          <Link to="/register" className="font-semibold text-secondary hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

export const RegisterPage: React.FC = () => {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()
    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setLoading(true)
    try {
      await register(trimmedName, trimmedEmail, password)
      navigate('/dashboard')
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not create your account.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Create your account" subtitle="Start practicing with your personal AI communication coach.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <Input
          label="Full Name"
          placeholder="Shradha Verma"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
        <Input
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          label="Password"
          type="password"
          placeholder="At least 8 characters"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Create Free Account <ArrowRight className="h-4 w-4" />
        </Button>
        <p className="text-center text-sm text-slate-600 pt-2">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-secondary hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.post('/auth/forgot-password', { email })
      setMessage(res.data.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Reset your password" subtitle="Enter your email and we will send reset instructions.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {message && (
          <div className="rounded-xl bg-accent-soft border border-teal-200 px-4 py-3 text-sm text-primary">
            {message}
          </div>
        )}
        <Input
          label="Email Address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Send Reset Link
        </Button>
        <p className="text-center text-sm text-slate-600 pt-2">
          <Link to="/login" className="font-semibold text-secondary hover:underline">
            Back to Sign In
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

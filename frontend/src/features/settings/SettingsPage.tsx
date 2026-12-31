import React, { useEffect, useState } from 'react'
import { CheckCircle2, Save, Shield, User, Volume2 } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAuth } from '../../app/AuthContext'
import { api, extractErrorMessage } from '../../services/api'
import { fetchUserSettings, isDemoMode } from '../../services/dataProvider'
import type { UserSettings } from '../../types'

export const SettingsPage: React.FC = () => {
  const { user, refreshUser } = useAuth()
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingVoice, setSavingVoice] = useState(false)
  const [savingPass, setSavingPass] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setFullName(user?.full_name || '')
    fetchUserSettings().then((res) => setSettings(res))
  }, [user])

  const flash = (msg: string) => {
    setError('')
    setNotice(msg)
    window.setTimeout(() => setNotice(''), 3000)
  }

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      if (!isDemoMode()) {
        await api.patch('/users/me', { full_name: fullName })
        await refreshUser()
      }
      flash('Profile updated successfully.')
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSavingProfile(false)
    }
  }

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!settings) return
    setSavingVoice(true)
    try {
      if (!isDemoMode()) {
        await api.patch('/users/me/settings', {
          preferred_voice: settings.preferred_voice,
          speech_rate: settings.speech_rate,
          ai_difficulty: settings.ai_difficulty,
          coaching_style: settings.coaching_style,
          target_daily_minutes: settings.target_daily_minutes,
          live_feedback_enabled: settings.live_feedback_enabled,
          email_reports_enabled: settings.email_reports_enabled,
        })
      }
      flash('Voice & coaching preferences saved.')
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSavingVoice(false)
    }
  }

  const updatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingPass(true)
    try {
      if (!isDemoMode()) {
        await api.post('/users/me/change-password', {
          current_password: currentPassword,
          new_password: newPassword,
        })
      }
      setCurrentPassword('')
      setNewPassword('')
      flash('Password updated securely.')
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSavingPass(false)
    }
  }

  return (
    <DashboardLayout
      title="User Settings"
      subtitle="Personalize your AI voice coach, coaching tone, and account security."
    >
      <div className="max-w-3xl space-y-6">
        {notice && (
          <div className="flex items-center gap-2 rounded-xl bg-accent-soft border border-teal-200 px-4 py-3 text-sm font-semibold text-primary">
            <CheckCircle2 className="h-4 w-4 text-accent" /> {notice}
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Profile */}
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <User className="h-5 w-5 text-secondary" />
            <h2 className="text-base font-bold text-primary">Profile</h2>
          </div>
          <form onSubmit={saveProfile} className="space-y-4">
            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            <Input label="Email Address" value={user?.email || ''} disabled />
            <Button type="submit" loading={savingProfile}>
              <Save className="h-4 w-4" /> Save Profile
            </Button>
          </form>
        </Card>

        {/* Voice & Coaching */}
        {settings && (
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Volume2 className="h-5 w-5 text-accent" />
              <h2 className="text-base font-bold text-primary">Voice & AI Coaching Preferences</h2>
            </div>
            <form onSubmit={saveSettings} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-primary mb-1.5">AI Voice</label>
                  <select
                    value={settings.preferred_voice}
                    onChange={(e) => setSettings({ ...settings, preferred_voice: e.target.value })}
                    className="w-full h-11 rounded-xl border border-borderline bg-white px-3 text-sm text-primary"
                  >
                    {['alloy', 'nova', 'echo', 'fable', 'onyx', 'shimmer'].map((v) => (
                      <option key={v} value={v}>
                        {v.charAt(0).toUpperCase() + v.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-primary mb-1.5">Coaching Style</label>
                  <select
                    value={settings.coaching_style}
                    onChange={(e) =>
                      setSettings({ ...settings, coaching_style: e.target.value as any })
                    }
                    className="w-full h-11 rounded-xl border border-borderline bg-white px-3 text-sm text-primary"
                  >
                    <option value="supportive">Supportive & Encouraging</option>
                    <option value="direct">Direct & Focused</option>
                    <option value="strict">Strict & Challenging</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-primary mb-1">
                  Speech Rate: <span className="text-secondary font-bold">{settings.speech_rate}x</span>
                </label>
                <input
                  type="range"
                  min={0.75}
                  max={1.25}
                  step={0.05}
                  value={settings.speech_rate}
                  onChange={(e) => setSettings({ ...settings, speech_rate: Number(e.target.value) })}
                  className="w-full accent-secondary"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-4 pt-1">
                <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.live_feedback_enabled}
                    onChange={(e) =>
                      setSettings({ ...settings, live_feedback_enabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-accent"
                  />
                  Show instant coaching feedback during sessions
                </label>
                <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.email_reports_enabled}
                    onChange={(e) =>
                      setSettings({ ...settings, email_reports_enabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-accent"
                  />
                  Receive session summary alerts
                </label>
              </div>

              <Button type="submit" loading={savingVoice}>
                <Save className="h-4 w-4" /> Save Preferences
              </Button>
            </form>
          </Card>
        )}

        {/* Security */}
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-5 w-5 text-primary" />
            <h2 className="text-base font-bold text-primary">Security</h2>
          </div>
          <form onSubmit={updatePassword} className="space-y-4">
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <Input
              label="New Password"
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <Button type="submit" variant="navy" loading={savingPass}>
              Update Password
            </Button>
          </form>
        </Card>
      </div>
    </DashboardLayout>
  )
}

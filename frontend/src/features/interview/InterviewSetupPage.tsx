import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Briefcase, Building2, CheckCircle2 } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { api } from '../../services/api'
import { fetchInterviewPresets, isDemoMode } from '../../services/dataProvider'
import type { InterviewTemplate } from '../../types'

export const InterviewSetupPage: React.FC = () => {
  const navigate = useNavigate()
  const [presets, setPresets] = useState<InterviewTemplate[]>([])
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)
  const [jobRole, setJobRole] = useState('Software Engineer')
  const [companyType, setCompanyType] = useState('Product Tech Company')
  const [experienceLevel, setExperienceLevel] = useState<'intern' | 'entry' | 'mid' | 'senior'>('entry')
  const [interviewType, setInterviewType] = useState<'behavioral' | 'technical' | 'hr' | 'mixed'>('mixed')
  const [questionCount, setQuestionCount] = useState(5)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    fetchInterviewPresets().then((data) => setPresets(data))
  }, [])

  const applyPreset = (p: InterviewTemplate) => {
    setSelectedSlug(p.slug)
    setJobRole(p.job_role)
    setCompanyType(p.company_type)
    setExperienceLevel(p.experience_level as any)
    setInterviewType(p.interview_type as any)
  }

  const handleStart = async () => {
    setCreating(true)
    try {
      if (isDemoMode()) {
        sessionStorage.setItem('conversa_demo_topic', `${jobRole} (${interviewType} interview)`)
        navigate('/practice/voice/demo-voice-interview')
        return
      }
      const res = await api.post('/interviews/sessions', {
        job_role: jobRole,
        company_type: companyType,
        experience_level: experienceLevel,
        interview_type: interviewType,
        question_count: questionCount,
        template_slug: selectedSlug || undefined,
      })
      navigate(`/practice/voice/${res.data.id}`)
    } catch {
      sessionStorage.setItem('conversa_demo_topic', `${jobRole} (${interviewType} interview)`)
      navigate('/practice/voice/demo-voice-interview')
    } finally {
      setCreating(false)
    }
  }

  return (
    <DashboardLayout
      title="Interview Practice"
      subtitle="Configure your mock interview and receive STAR-method coaching feedback."
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-4">
          <h2 className="text-base font-bold text-primary">Quick-Start Role Presets</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {presets.map((p) => {
              const active = selectedSlug === p.slug
              return (
                <button
                  key={p.id}
                  onClick={() => applyPreset(p)}
                  className={`rounded-2xl p-5 text-left transition border-2 ${
                    active
                      ? 'border-secondary bg-white shadow-md'
                      : 'border-transparent bg-white shadow-card hover:border-borderline'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    {active && <CheckCircle2 className="h-5 w-5 text-secondary" />}
                  </div>
                  <h3 className="mt-3 text-base font-bold text-primary">{p.job_role}</h3>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                    <Building2 className="h-3.5 w-3.5" /> {p.company_type} · {p.experience_level}
                  </p>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">{p.description}</p>
                </button>
              )
            })}
          </div>
        </div>

        <Card className="xl:col-span-5 space-y-4">
          <h2 className="text-lg font-bold text-primary">Customize Interview</h2>
          <Input label="Target Job Role" value={jobRole} onChange={(e) => setJobRole(e.target.value)} />
          <Input label="Company Type" value={companyType} onChange={(e) => setCompanyType(e.target.value)} />

          <div>
            <label className="block text-sm font-medium text-primary mb-1.5">Experience Level</label>
            <div className="grid grid-cols-4 gap-2">
              {(['intern', 'entry', 'mid', 'senior'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setExperienceLevel(lvl)}
                  className={`rounded-xl py-2 text-xs font-semibold capitalize border ${
                    experienceLevel === lvl
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-slate-600 border-borderline'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-primary mb-1.5">Interview Type</label>
            <div className="grid grid-cols-4 gap-2">
              {(['behavioral', 'technical', 'hr', 'mixed'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setInterviewType(t)}
                  className={`rounded-xl py-2 text-xs font-semibold capitalize border ${
                    interviewType === t
                      ? 'bg-secondary text-white border-secondary'
                      : 'bg-white text-slate-600 border-borderline'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-primary mb-1">
              Questions: <span className="text-secondary font-bold">{questionCount}</span>
            </label>
            <input
              type="range"
              min={3}
              max={8}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full accent-secondary"
            />
          </div>

          <Button className="w-full" size="lg" onClick={handleStart} loading={creating}>
            Start Mock Interview <ArrowRight className="h-4 w-4" />
          </Button>
        </Card>
      </div>
    </DashboardLayout>
  )
}

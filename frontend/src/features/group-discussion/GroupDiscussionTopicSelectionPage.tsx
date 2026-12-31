import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, extractErrorMessage } from '../../services/api'
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  FlaskConical,
  Globe,
  GraduationCap,
  HeartHandshake,
  Leaf,
  MessageSquarePlus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react'
import { ConversaLogo } from '../../components/brand/ConversaLogo'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import {
  GD_CATEGORIES,
  GD_DIFFICULTIES,
  GD_SELECTION_STORAGE_KEY,
  MOCK_GD_TOPIC_POOL,
  pickNextTopicBatch,
  type GDCategory,
  type GDCategoryId,
  type GDDifficultyId,
  type MockGDTopic,
  type SelectedGDTopicState,
} from '../../data/gdTopicsMock'
import { cn } from '../../utils/format'

const CATEGORY_ICON_MAP: Record<GDCategory['iconName'], React.FC<{ className?: string; style?: React.CSSProperties }>> = {
  Cpu,
  GraduationCap,
  Briefcase,
  HeartHandshake,
  TrendingUp,
  Leaf,
  Globe,
  FlaskConical,
}

const DIFFICULTY_BADGE_MAP: Record<GDDifficultyId, { label: string; className: string }> = {
  beginner: {
    label: 'Beginner',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  intermediate: {
    label: 'Intermediate',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  advanced: {
    label: 'Advanced',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
}

const ROOM_PARTICIPANTS = [
  {
    name: 'You',
    description: 'Active Participant',
    icon: User,
    bg: 'bg-emerald-50 border-emerald-200/80',
    iconBg: 'bg-emerald-100 text-accent',
  },
  {
    name: 'AI Moderator',
    description: 'Guides the discussion.',
    icon: ShieldCheck,
    bg: 'bg-blue-50 border-blue-200/80',
    iconBg: 'bg-blue-100 text-secondary',
  },
  {
    name: 'AI Supporter',
    description: 'Supports your arguments.',
    icon: ThumbsUp,
    bg: 'bg-orange-50 border-orange-200/80',
    iconBg: 'bg-orange-100 text-orange-600',
  },
  {
    name: 'AI Opponent',
    description: 'Challenges your ideas.',
    icon: Scale,
    bg: 'bg-violet-50 border-violet-200/80',
    iconBg: 'bg-violet-100 text-violet-600',
  },
]

const DURATION_CHOICES = [2, 5, 10, 15, 20] as const

export const GroupDiscussionTopicSelectionPage: React.FC = () => {
  const navigate = useNavigate()

  const [selectedCategory, setSelectedCategory] = useState<GDCategoryId>('technology')
  const [selectedDifficulty, setSelectedDifficulty] = useState<GDDifficultyId>('intermediate')
  const [durationMinutes, setDurationMinutes] = useState<number>(10)

  const [displayedTopics, setDisplayedTopics] = useState<MockGDTopic[]>([])
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null)
  const [refreshCount, setRefreshCount] = useState<number>(0)

  const [selectedTopic, setSelectedTopic] = useState<SelectedGDTopicState | null>(null)
  const [customTopicInput, setCustomTopicInput] = useState<string>('')
  const [customTopicError, setCustomTopicError] = useState<string | null>(null)

  const seenIdsRef = useRef<Set<string>>(new Set())
  const refreshTimerRef = useRef<number | null>(null)
  const currentIdsRef = useRef<Set<string>>(new Set())

  const activeCategoryObj =
    GD_CATEGORIES.find((c) => c.id === selectedCategory) || GD_CATEGORIES[0]
  const activeDifficultyObj =
    GD_DIFFICULTIES.find((d) => d.id === selectedDifficulty) || GD_DIFFICULTIES[1]

  const loadBatch = useCallback(
    (
      category: GDCategoryId,
      difficulty: GDDifficultyId,
      options?: { animate?: boolean; resetNotice?: boolean }
    ) => {
      const { animate = false, resetNotice = false } = options || {}

      const applyBatch = () => {
        const result = pickNextTopicBatch({
          category,
          difficulty,
          seenIds: seenIdsRef.current,
          currentIds: currentIdsRef.current,
          count: 5,
        })

        if (result.cycleReset) {
          seenIdsRef.current = new Set(result.topics.map((t) => t.id))
          setRefreshNotice(
            'You explored all topics! Cycling fresh picks without repeating your last batch.'
          )
        } else if (result.expandedScope) {
          const catName = GD_CATEGORIES.find((c) => c.id === category)?.name || 'this category'
          setRefreshNotice(
            `Showing fresh ${catName} and related topics so you never see recent repeats.`
          )
        } else if (resetNotice) {
          setRefreshNotice(null)
        } else {
          setRefreshNotice(null)
        }

        result.topics.forEach((t) => seenIdsRef.current.add(t.id))
        currentIdsRef.current = new Set(result.topics.map((t) => t.id))
        setDisplayedTopics(result.topics)
        setIsRefreshing(false)
      }

      if (refreshTimerRef.current) {
        window.clearTimeout(refreshTimerRef.current)
      }

      if (animate) {
        setIsRefreshing(true)
        refreshTimerRef.current = window.setTimeout(applyBatch, 420)
      } else {
        applyBatch()
      }
    },
    []
  )

  // Initial load on mount
  useEffect(() => {
    loadBatch('technology', 'intermediate', { animate: false, resetNotice: true })
    return () => {
      if (refreshTimerRef.current) {
        window.clearTimeout(refreshTimerRef.current)
      }
    }
  }, [loadBatch])

  // Switch category (single select)
  const handleSelectCategory = (categoryId: GDCategoryId) => {
    if (categoryId === selectedCategory) return
    setSelectedCategory(categoryId)
    setRefreshCount(0)
    // Prefer exact unseen matches for the newly chosen category + difficulty
    const exactUnseen = MOCK_GD_TOPIC_POOL.filter(
      (t) =>
        t.category === categoryId &&
        t.difficulty === selectedDifficulty &&
        !seenIdsRef.current.has(t.id)
    )
    if (exactUnseen.length < 5) {
      // Allow this category's exact difficulty topics to show cleanly on filter switch
      MOCK_GD_TOPIC_POOL.forEach((t) => {
        if (t.category === categoryId && t.difficulty === selectedDifficulty) {
          seenIdsRef.current.delete(t.id)
        }
      })
    }
    loadBatch(categoryId, selectedDifficulty, { animate: true, resetNotice: true })
  }

  // Switch difficulty (single select)
  const handleSelectDifficulty = (difficultyId: GDDifficultyId) => {
    if (difficultyId === selectedDifficulty) return
    setSelectedDifficulty(difficultyId)
    setRefreshCount(0)
    const exactUnseen = MOCK_GD_TOPIC_POOL.filter(
      (t) =>
        t.category === selectedCategory &&
        t.difficulty === difficultyId &&
        !seenIdsRef.current.has(t.id)
    )
    if (exactUnseen.length < 5) {
      MOCK_GD_TOPIC_POOL.forEach((t) => {
        if (t.category === selectedCategory && t.difficulty === difficultyId) {
          seenIdsRef.current.delete(t.id)
        }
      })
    }
    loadBatch(selectedCategory, difficultyId, { animate: true, resetNotice: true })
  }

  // Refresh topics without repeating recently displayed topics
  const handleRefreshTopics = async () => {
  if (isRefreshing) return

  setIsRefreshing(true)
  setRefreshCount((count) => count + 1)
  setRefreshNotice(null)

  try {
    const response = await api.get('/practice/topics/group-discussion', {
      params: {
        category: activeCategoryObj.name,
        difficulty: selectedDifficulty,
        limit: 5,
      },
    })

    const topics = Array.isArray(response.data)
      ? response.data
      : response.data?.topics || []

    const formattedTopics: MockGDTopic[] = topics.map((topic: any) => ({
      id: topic.id,
      title: topic.title,
      category: selectedCategory,
      categoryName: activeCategoryObj.name,
      difficulty: topic.difficulty as GDDifficultyId,
      description: topic.prompt,
      tips: topic.tips || [],
    }))

    setDisplayedTopics(formattedTopics)

    formattedTopics.forEach((topic) => {
      seenIdsRef.current.add(topic.id)
    })

    currentIdsRef.current = new Set(
      formattedTopics.map((topic) => topic.id)
    )

    if (formattedTopics.length === 0) {
      setRefreshNotice('No new topics available. Please try again.')
    }
  } catch (error) {
    setRefreshNotice(extractErrorMessage(error, 'Unable to load new topics.'))
  } finally {
    setIsRefreshing(false)
  }
}

  const handleSelectTopicCard = (topic: MockGDTopic) => {
    setCustomTopicError(null)
    setSelectedTopic({
      topicId: topic.id,
      title: topic.title,
      categoryId: topic.category,
      categoryName: topic.categoryName,
      difficulty: topic.difficulty,
      description: topic.description,
      tips: topic.tips,
      isCustom: false,
      durationMinutes,
    })
  }

  const handleUseCustomTopic = (e?: React.FormEvent) => {
    e?.preventDefault()
    const trimmed = customTopicInput.trim()
    if (trimmed.length < 5) {
      setCustomTopicError('Please enter a discussion topic of at least 5 characters.')
      return
    }
    setCustomTopicError(null)
    setSelectedTopic({
      topicId: `custom-${Date.now()}`,
      title: trimmed,
      categoryId: selectedCategory,
      categoryName: activeCategoryObj.name,
      difficulty: selectedDifficulty,
      description: 'Custom student-chosen topic for your AI Group Discussion session.',
      tips: [
        'State your opening position clearly in 20–30 seconds.',
        'Support your idea with one real-world example.',
        'Engage constructively with both the Supporter and Opponent.',
      ],
      isCustom: true,
      durationMinutes,
    })
  }

  const handleClearSelection = () => {
    setSelectedTopic(null)
  }

  const handleStartDiscussion = () => {
    if (!selectedTopic) return
    const payload: SelectedGDTopicState = {
      ...selectedTopic,
      durationMinutes,
    }
    try {
      sessionStorage.setItem(GD_SELECTION_STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // ignore storage quota issues
    }
    navigate(`/practice/group-discussion/demo-gd-${encodeURIComponent(payload.topicId)}`, {
      state: { selectedGDTopic: payload },
    })
  }

  const handleResetFilters = () => {
    seenIdsRef.current = new Set()
    currentIdsRef.current = new Set()
    setSelectedCategory('technology')
    setSelectedDifficulty('intermediate')
    setRefreshCount(0)
    loadBatch('technology', 'intermediate', { animate: true, resetNotice: true })
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EAF2FF] via-[#F4F8FF] to-white text-slate-900">
      {/* Sticky Minimal Brand Top Bar */}
      <header className="sticky top-0 z-30 border-b border-borderline/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-2 rounded-full border border-borderline bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-primary shadow-sm transition hover:bg-[#EAF2FF] hover:border-secondary/40 focus:outline-none focus:ring-2 focus:ring-secondary/30"
            >
              <ArrowLeft className="h-4 w-4 text-secondary" />
              <span>Back to Dashboard</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="hidden sm:inline-flex items-center focus:outline-none"
            aria-label="Conversa AI Home"
          >
            <ConversaLogo size="sm" />
          </button>

          <p className="hidden md:block text-xs font-semibold tracking-wide text-secondary">
            Turn Your Words Into Confidence.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* A. Hero Header Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#14213D] via-[#1A2D54] to-[#1E3A70] p-6 sm:p-8 lg:p-10 text-white shadow-elevated">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#2563EB]/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-[#16A085]/20 blur-3xl" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-semibold text-blue-100">
                <Sparkles className="h-3.5 w-3.5 text-teal-300" />
                Conversa AI · Turn Your Words Into Confidence.
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
                Group Discussion Practice
              </h1>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                Challenge your ideas. Improve your confidence.
              </p>
            </div>

            {/* Compact GD Illustration Cluster */}
            <div
              className="flex items-center gap-3 rounded-2xl bg-white/10 border border-white/15 p-4 backdrop-blur-sm self-start lg:self-center shrink-0"
              aria-hidden="true"
            >
              <div className="grid grid-cols-2 gap-2">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/25 border border-blue-300/30">
                  <ShieldCheck className="h-5 w-5 text-blue-200" />
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-400/25 border border-orange-200/30">
                  <ThumbsUp className="h-5 w-5 text-orange-200" />
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/25 border border-emerald-200/30">
                  <User className="h-5 w-5 text-emerald-200" />
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-400/25 border border-violet-200/30">
                  <Scale className="h-5 w-5 text-violet-200" />
                </div>
              </div>
              <div className="pr-1">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-teal-300" />
                  4-Speaker Room
                </p>
                <p className="text-[11px] text-blue-100/85 mt-0.5 leading-snug">
                  You + 3 AI<br />personalities
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Main Responsive Two-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* LEFT COLUMN: Categories, Difficulty, Topic Cards & Custom Topic */}
          <div className="lg:col-span-8 space-y-8 min-w-0">
            {/* B. Category Selection (8 Cards, single select) */}
            <section aria-labelledby="gd-category-heading" className="space-y-4">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-secondary">Step 1</p>
                  <h2 id="gd-category-heading" className="text-lg sm:text-xl font-bold text-primary">
                    Select a Category
                  </h2>
                </div>
                <span className="text-xs font-medium text-slate-500">Choose one category</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                {GD_CATEGORIES.map((cat) => {
                  const Icon = CATEGORY_ICON_MAP[cat.iconName]
                  const isSelected = selectedCategory === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        'group relative flex flex-col items-start rounded-2xl p-4 text-left border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-secondary/30',
                        isSelected
                          ? 'border-[#2563EB] bg-[#EAF2FF] shadow-md -translate-y-0.5'
                          : 'border-borderline/80 bg-white hover:border-secondary/45 hover:shadow-card hover:-translate-y-0.5'
                      )}
                    >
                      <div className="flex w-full items-start justify-between gap-2 mb-3">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
                          style={{ backgroundColor: cat.tint }}
                        >
                          <Icon className="h-5 w-5" style={{ color: cat.accent }} />
                        </div>
                        {isSelected && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-sm">
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-primary leading-snug">{cat.name}</h3>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                        {cat.description}
                      </p>
                    </button>
                  )
                })}
              </div>
            </section>

            {/* C. Difficulty Selection (3 Cards) */}
            <section aria-labelledby="gd-difficulty-heading" className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-secondary">Step 2</p>
                <h2 id="gd-difficulty-heading" className="text-lg sm:text-xl font-bold text-primary">
                  Choose Difficulty Level
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {GD_DIFFICULTIES.map((diff) => {
                  const isSelected = selectedDifficulty === diff.id
                  return (
                    <button
                      key={diff.id}
                      type="button"
                      onClick={() => handleSelectDifficulty(diff.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        'relative flex flex-col items-start rounded-2xl p-4 sm:p-5 text-left border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-secondary/30',
                        isSelected
                          ? 'border-[#2563EB] bg-[#EAF2FF] shadow-md -translate-y-0.5'
                          : 'border-borderline/80 bg-white hover:border-secondary/45 hover:shadow-card hover:-translate-y-0.5'
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2 mb-2">
                        <span
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                            diff.badgeClass
                          )}
                        >
                          {diff.name}
                        </span>
                        {isSelected && (
                          <CheckCircle2 className="h-5 w-5 text-[#2563EB] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-slate-600 leading-relaxed">
                        {diff.description}
                      </p>
                    </button>
                  )
                })}
              </div>
            </section>

            {/* D. Topic Suggestions Section (Exactly 5 cards + Refresh Topics) */}
            <section aria-labelledby="gd-topics-heading" className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-secondary">Step 3</p>
                  <h2 id="gd-topics-heading" className="text-lg sm:text-xl font-bold text-primary">
                    Choose Your Discussion Topic
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Showing 5 suggested topics · Refresh to explore fresh prompts without repeats.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleRefreshTopics}
                  disabled={isRefreshing}
                  className="shrink-0 self-start sm:self-auto shadow-md shadow-blue-600/20"
                >
                  <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
                  <span>{isRefreshing ? 'Refreshing...' : 'Refresh Topics'}</span>
                </Button>
              </div>

              {refreshNotice && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-[#EAF2FF] px-4 py-2.5 text-xs font-medium text-primary">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-secondary shrink-0" />
                    <span>{refreshNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRefreshNotice(null)}
                    className="rounded-full p-0.5 text-slate-500 hover:bg-white/70 hover:text-primary"
                    aria-label="Dismiss notice"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* 5 Topic Cards or Loading Skeletons */}
              {isRefreshing ? (
                <div className="grid grid-cols-1 gap-3.5" aria-busy="true" aria-label="Loading new topics">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-borderline bg-white p-5 shadow-card animate-pulse"
                    >
                      <div className="flex items-center gap-2 mb-3">
                        <div className="h-5 w-24 rounded-full bg-blue-100" />
                        <div className="h-5 w-20 rounded-full bg-slate-100" />
                      </div>
                      <div className="h-5 w-3/4 rounded-lg bg-slate-200 mb-2" />
                      <div className="h-4 w-full rounded-lg bg-slate-100" />
                    </div>
                  ))}
                </div>
              ) : displayedTopics.length === 0 ? (
                <Card className="text-center py-12 space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF2FF] text-secondary">
                    <Users className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-primary">No topics available</h3>
                  <p className="text-sm text-slate-500">
                    Try resetting filters or refreshing the list to see more topics.
                  </p>
                  <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
                    Reset Filters
                  </Button>
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-3.5">
                  {displayedTopics.map((topic) => {
                    const isSelected = selectedTopic?.topicId === topic.id
                    const diffBadge = DIFFICULTY_BADGE_MAP[topic.difficulty]
                    return (
                      <div
                        key={topic.id}
                        className={cn(
                          'group rounded-2xl border-2 p-5 transition-all duration-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4',
                          isSelected
                            ? 'border-[#2563EB] bg-[#EAF2FF]/80 shadow-md'
                            : 'border-borderline/80 bg-white hover:border-secondary/45 hover:shadow-card'
                        )}
                      >
                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#EAF2FF] border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                              {topic.categoryName}
                            </span>
                            <span
                              className={cn(
                                'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                                diffBadge.className
                              )}
                            >
                              {diffBadge.label}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-primary leading-snug group-hover:text-secondary transition-colors">
                            {topic.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {topic.description}
                          </p>
                        </div>

                        <Button
                          type="button"
                          variant={isSelected ? 'accent' : 'outline'}
                          size="sm"
                          onClick={() => handleSelectTopicCard(topic)}
                          className={cn(
                            'shrink-0 self-start sm:self-center',
                            !isSelected &&
                              'border-secondary/40 text-secondary hover:bg-[#2563EB] hover:text-white hover:border-[#2563EB]'
                          )}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-4 w-4" />
                              Selected
                            </>
                          ) : (
                            'Select Topic'
                          )}
                        </Button>
                      </div>
                    )
                  })}
                </div>
              )}

              {refreshCount > 0 && (
                <p className="text-[11px] text-slate-400 text-right">
                  Topics refreshed {refreshCount}{' '}
                  {refreshCount === 1 ? 'time' : 'times'} this session
                </p>
              )}

              {/* Separate Custom Topic Input Option */}
              <Card className="border-dashed border-2 border-secondary/35 bg-gradient-to-br from-white to-[#EAF2FF]/60">
                <form onSubmit={handleUseCustomTopic} className="space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary-soft text-secondary shrink-0">
                      <MessageSquarePlus className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-primary">
                        Enter Your Own Topic
                      </h3>
                      <p className="text-xs text-slate-500">
                        Have a specific campus or interview GD topic in mind? Add it below.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={customTopicInput}
                      onChange={(e) => {
                        setCustomTopicInput(e.target.value)
                        if (customTopicError) setCustomTopicError(null)
                      }}
                      placeholder="e.g., Should electric scooters replace city buses?"
                      maxLength={160}
                      className="flex-1 h-11 rounded-xl border border-borderline bg-white px-4 text-sm text-primary placeholder:text-slate-400 transition focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-secondary/20"
                    />
                    <Button
                      type="submit"
                      variant="navy"
                      size="md"
                      className="shrink-0"
                    >
                      Use Custom Topic
                    </Button>
                  </div>

                  {customTopicError && (
                    <p className="text-xs font-medium text-red-600">{customTopicError}</p>
                  )}
                </form>
              </Card>
            </section>
          </div>

          {/* RIGHT COLUMN: Sticky Selected Topic Preview + Room Info */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            {/* E. Selected Topic Preview */}
            <Card className="border-2 border-borderline/90 shadow-elevated space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-secondary">
                    Selected Topic Preview
                  </p>
                  <h2 className="text-lg font-extrabold text-primary">Ready to Discuss?</h2>
                </div>
                {selectedTopic && (
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-primary transition"
                    aria-label="Clear selected topic"
                    title="Clear selection"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {selectedTopic ? (
                <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-[#EAF2FF] to-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-[#2563EB]">
                      {selectedTopic.categoryName}
                    </span>
                    <span
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                        DIFFICULTY_BADGE_MAP[selectedTopic.difficulty].className
                      )}
                    >
                      {DIFFICULTY_BADGE_MAP[selectedTopic.difficulty].label}
                    </span>
                    {selectedTopic.isCustom && (
                      <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                        Custom
                      </span>
                    )}
                  </div>
                  <p className="text-base font-bold text-primary leading-snug">
                    {selectedTopic.title}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {selectedTopic.description}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-borderline bg-slate-50/70 p-6 text-center space-y-2">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
                    <Users className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-bold text-primary">No topic selected yet</p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Pick one of the 5 suggested topics or enter your own topic to preview and begin.
                  </p>
                </div>
              )}

              {/* Current Active Filter Summary + Session Duration */}
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Category
                    </span>
                    <span className="font-bold text-primary truncate block">
                      {selectedTopic ? selectedTopic.categoryName : activeCategoryObj.name}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Difficulty
                    </span>
                    <span className="font-bold text-primary block">
                      {selectedTopic
                        ? DIFFICULTY_BADGE_MAP[selectedTopic.difficulty].label
                        : activeDifficultyObj.name}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Clock className="h-3.5 w-3.5 text-secondary" />
                    Discussion Duration
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {DURATION_CHOICES.map((min) => (
                      <button
                        key={min}
                        type="button"
                        onClick={() => setDurationMinutes(min)}
                        className={cn(
                          'rounded-lg py-1.5 text-xs font-bold border transition',
                          durationMinutes === min
                            ? 'bg-primary text-white border-primary shadow-sm'
                            : 'bg-white text-slate-600 border-borderline hover:bg-[#EAF2FF]'
                        )}
                      >
                        {min}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <Button
                type="button"
                variant="primary"
                size="lg"
                disabled={!selectedTopic}
                onClick={handleStartDiscussion}
                className="w-full shadow-md shadow-blue-600/20"
              >
                Start Group Discussion
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Card>

            {/* F. Discussion Information Panel */}
            <Card className="bg-gradient-to-br from-white to-[#EAF2FF]/50 space-y-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-secondary" />
                <h2 className="text-sm font-bold text-primary">
                  Your AI discussion room includes:
                </h2>
              </div>

              <ul className="space-y-2.5">
                {ROOM_PARTICIPANTS.map(({ name, description, icon: Icon, bg, iconBg }) => (
                  <li
                    key={name}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border p-3 transition hover:shadow-sm',
                      bg
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                        iconBg
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-primary leading-tight">{name}</p>
                      <p className="text-xs text-slate-600">{description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </aside>
        </div>
      </main>
    </div>
  )
}

export type GDCategoryId =
  | 'technology'
  | 'education'
  | 'career'
  | 'social'
  | 'business'
  | 'environment'
  | 'current_affairs'
  | 'science'

export type GDDifficultyId = 'beginner' | 'intermediate' | 'advanced'

export interface GDCategory {
  id: GDCategoryId
  name: string
  description: string
  iconName:
    | 'Cpu'
    | 'GraduationCap'
    | 'Briefcase'
    | 'HeartHandshake'
    | 'TrendingUp'
    | 'Leaf'
    | 'Globe'
    | 'FlaskConical'
  tint: string
  accent: string
}

export interface GDDifficultyOption {
  id: GDDifficultyId
  name: string
  description: string
  badgeClass: string
}

export interface MockGDTopic {
  id: string
  title: string
  category: GDCategoryId
  categoryName: string
  difficulty: GDDifficultyId
  description: string
  tips: string[]
}

export interface SelectedGDTopicState {
  topicId: string
  title: string
  categoryName: string
  categoryId: GDCategoryId
  difficulty: GDDifficultyId
  description: string
  tips: string[]
  isCustom: boolean
  durationMinutes: number
}

export const GD_CATEGORIES: GDCategory[] = [
  {
    id: 'technology',
    name: 'Technology',
    description: 'AI, cybersecurity, automation and digital life.',
    iconName: 'Cpu',
    tint: '#DBEAFE',
    accent: '#2563EB',
  },
  {
    id: 'education',
    name: 'Education',
    description: 'Learning methods, exams, colleges and edtech.',
    iconName: 'GraduationCap',
    tint: '#E0E7FF',
    accent: '#4F46E5',
  },
  {
    id: 'career',
    name: 'Career & Jobs',
    description: 'Remote work, skills, hiring and leadership.',
    iconName: 'Briefcase',
    tint: '#FFEDD5',
    accent: '#EA580C',
  },
  {
    id: 'social',
    name: 'Social Issues',
    description: 'Community, media, privacy and equality.',
    iconName: 'HeartHandshake',
    tint: '#FCE7F3',
    accent: '#DB2777',
  },
  {
    id: 'business',
    name: 'Business & Economy',
    description: 'Startups, markets, consumer habits and trade.',
    iconName: 'TrendingUp',
    tint: '#FEF3C7',
    accent: '#D97706',
  },
  {
    id: 'environment',
    name: 'Environment',
    description: 'Climate action, green energy and sustainability.',
    iconName: 'Leaf',
    tint: '#D1FAE5',
    accent: '#16A085',
  },
  {
    id: 'current_affairs',
    name: 'Current Affairs',
    description: 'Global events, public policy and modern trends.',
    iconName: 'Globe',
    tint: '#CFFAFE',
    accent: '#0891B2',
  },
  {
    id: 'science',
    name: 'Science & Innovation',
    description: 'Space, biotech, research and future breakthroughs.',
    iconName: 'FlaskConical',
    tint: '#EDE9FE',
    accent: '#7C3AED',
  },
]

export const GD_DIFFICULTIES: GDDifficultyOption[] = [
  {
    id: 'beginner',
    name: 'Beginner',
    description: 'Easy and familiar topics.',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'intermediate',
    name: 'Intermediate',
    description: 'Topics requiring logical thinking.',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    id: 'advanced',
    name: 'Advanced',
    description: 'Challenging topics requiring strong arguments.',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
]

const CATEGORY_TIPS: Record<GDCategoryId, string[]> = {
  technology: [
    'Balance innovation benefits with real-world risks.',
    'Cite a familiar app, tool, or everyday tech example.',
    'Acknowledge both speed of adoption and human oversight.',
  ],
  education: [
    'Compare student outcomes, not just traditions.',
    'Consider access and fairness across different learners.',
    'Share a concise personal or classroom example.',
  ],
  career: [
    'Look at both employee well-being and business results.',
    'Use clear transition phrases like "Building on that..."',
    'Support your view with concrete workplace scenarios.',
  ],
  social: [
    'Keep your tone respectful, calm, and empathetic.',
    'Acknowledge why reasonable people may hold different views.',
    'Avoid broad generalizations — focus on specific impacts.',
  ],
  business: [
    'Weigh short-term profit against long-term sustainability.',
    'Think from both customer and company perspectives.',
    'Back arguments with simple cost–benefit reasoning.',
  ],
  environment: [
    'Connect global goals to practical everyday choices.',
    'Discuss who should share responsibility and cost.',
    'Present a realistic middle ground when possible.',
  ],
  current_affairs: [
    'Stay neutral and analytical before stating your stance.',
    'Differentiate short-term reactions from long-term trends.',
    'Summarize your closing takeaway in one crisp sentence.',
  ],
  science: [
    'Translate complex ideas into simple, accessible language.',
    'Address ethical questions alongside scientific progress.',
    'Focus on evidence-based reasoning and clear examples.',
  ],
}

const makeTopic = (
  id: string,
  category: GDCategoryId,
  difficulty: GDDifficultyId,
  title: string,
  description: string
): MockGDTopic => {
  const cat = GD_CATEGORIES.find((c) => c.id === category)!
  return {
    id,
    title,
    category,
    categoryName: cat.name,
    difficulty,
    description,
    tips: CATEGORY_TIPS[category],
  }
}

export const MOCK_GD_TOPIC_POOL: MockGDTopic[] = [
  // ================= TECHNOLOGY (15) =================
  makeTopic('tech-b1', 'technology', 'beginner', 'Are smartphones making us more connected or more lonely?', 'Explore how daily messaging and apps affect real-world friendships.'),
  makeTopic('tech-b2', 'technology', 'beginner', 'Should screen time limits be encouraged for teenagers?', 'Discuss healthy digital habits versus independence for young users.'),
  makeTopic('tech-b3', 'technology', 'beginner', 'Cashless payments vs. physical cash in daily life', 'Compare convenience, speed, and inclusion across both payment habits.'),
  makeTopic('tech-b4', 'technology', 'beginner', 'Can smart home devices truly simplify everyday living?', 'Examine whether connected appliances save time or add complexity.'),
  makeTopic('tech-b5', 'technology', 'beginner', 'Are online reviews reliable enough to trust every purchase?', 'Evaluate how ratings help shoppers and where fake reviews mislead.'),
  makeTopic('tech-i1', 'technology', 'intermediate', 'Will Artificial Intelligence replace more jobs than it creates?', 'Weigh automation risks against emerging AI-driven career paths.'),
  makeTopic('tech-i2', 'technology', 'intermediate', 'Should facial recognition be banned in public spaces?', 'Balance public safety benefits against citizen privacy concerns.'),
  makeTopic('tech-i3', 'technology', 'intermediate', 'Open-source software vs. proprietary tech ecosystems', 'Analyze security, innovation speed, and commercial sustainability.'),
  makeTopic('tech-i4', 'technology', 'intermediate', 'Who should be held responsible when an autonomous vehicle crashes?', 'Explore liability across drivers, manufacturers, and software teams.'),
  makeTopic('tech-i5', 'technology', 'intermediate', 'Is cloud dependence putting critical services at too much risk?', 'Debate efficiency gains versus single-point outage vulnerabilities.'),
  makeTopic('tech-a1', 'technology', 'advanced', 'Should governments regulate frontier AI models like nuclear energy?', 'Assess innovation pace, geopolitical competition, and catastrophic risk.'),
  makeTopic('tech-a2', 'technology', 'advanced', 'Does algorithmic curation undermine informed democratic debate?', 'Examine engagement-driven feeds, polarization, and regulatory remedies.'),
  makeTopic('tech-a3', 'technology', 'advanced', 'Digital sovereignty vs. a single open global internet', 'Debate national data localization against cross-border digital freedom.'),
  makeTopic('tech-a4', 'technology', 'advanced', 'Should AI-generated content carry mandatory cryptographic watermarks?', 'Evaluate provenance transparency, spoofing risks, and enforcement limits.'),
  makeTopic('tech-a5', 'technology', 'advanced', 'Is big tech market dominance stifling meaningful startup innovation?', 'Weigh scale-driven R&D against acquisition barriers and competition law.'),

  // ================= EDUCATION (15) =================
  makeTopic('edu-b1', 'education', 'beginner', 'Online learning vs. traditional classroom education', 'Compare flexibility and access with face-to-face mentorship.'),
  makeTopic('edu-b2', 'education', 'beginner', 'Should homework be reduced for school students?', 'Discuss rest, creativity, and whether extra practice improves mastery.'),
  makeTopic('edu-b3', 'education', 'beginner', 'Are school uniforms still useful in modern education?', 'Explore equality, discipline, and personal self-expression.'),
  makeTopic('edu-b4', 'education', 'beginner', 'Should coding be taught as a core subject in schools?', 'Debate digital literacy alongside language and math fundamentals.'),
  makeTopic('edu-b5', 'education', 'beginner', 'Does group study help students learn better than solo study?', 'Examine peer explanation, focus, and accountability.'),
  makeTopic('edu-i1', 'education', 'intermediate', 'Are traditional university degrees still worth the investment?', 'Compare tuition costs, credentials, and rising skills-based hiring.'),
  makeTopic('edu-i2', 'education', 'intermediate', 'Should exams be replaced with project-based assessments?', 'Analyze rote memorization versus practical problem-solving evaluation.'),
  makeTopic('edu-i3', 'education', 'intermediate', 'How should schools handle students using AI tools for assignments?', 'Balance cheating prevention with teaching responsible AI collaboration.'),
  makeTopic('edu-i4', 'education', 'intermediate', 'Should financial literacy be mandatory before graduation?', 'Explore budgeting, taxes, and credit readiness for young adults.'),
  makeTopic('edu-i5', 'education', 'intermediate', 'Is early specialization better than a broad liberal education?', 'Compare career head starts against long-term adaptability.'),
  makeTopic('edu-a1', 'education', 'advanced', 'Should higher education be publicly funded for every citizen?', 'Weigh social mobility and workforce gains against tax and fiscal costs.'),
  makeTopic('edu-a2', 'education', 'advanced', 'Do standardized admissions tests widen socioeconomic inequality?', 'Evaluate objective benchmarking versus coaching access disparities.'),
  makeTopic('edu-a3', 'education', 'advanced', 'Can micro-credentials permanently disrupt traditional university monopolies?', 'Assess employer trust, depth of learning, and lifelong reskilling.'),
  makeTopic('edu-a4', 'education', 'advanced', 'Should universities prioritize industry readiness or pure academic inquiry?', 'Debate employability metrics against foundational research missions.'),
  makeTopic('edu-a5', 'education', 'advanced', 'Will hyper-personalized AI tutors reduce the need for human teachers?', 'Examine cognitive guidance, emotional mentorship, and equity gaps.'),

  // ================= CAREER & JOBS (15) =================
  makeTopic('car-b1', 'career', 'beginner', 'Remote work vs. working from the office', 'Compare commute savings and focus with teamwork and culture.'),
  makeTopic('car-b2', 'career', 'beginner', 'Are soft skills more important than technical skills for freshers?', 'Discuss communication, teamwork, and domain knowledge in early roles.'),
  makeTopic('car-b3', 'career', 'beginner', 'Should internships be paid across every industry?', 'Explore fairness, student finances, and learning opportunities.'),
  makeTopic('car-b4', 'career', 'beginner', 'Is job hopping helpful or harmful for early-career growth?', 'Examine salary growth, breadth of experience, and loyalty.'),
  makeTopic('car-b5', 'career', 'beginner', 'Startup job vs. established corporate role for graduates', 'Compare ownership and pace against stability and structured training.'),
  makeTopic('car-i1', 'career', 'intermediate', 'Should companies adopt a four-day workweek without pay cuts?', 'Weigh productivity and burnout reduction against client coverage.'),
  makeTopic('car-i2', 'career', 'intermediate', 'Does work-life balance hurt rapid career advancement?', 'Discuss sustainable performance versus high-intensity ambition.'),
  makeTopic('car-i3', 'career', 'intermediate', 'Are AI resume screeners making hiring fairer or more biased?', 'Evaluate speed and consistency alongside hidden algorithmic bias.'),
  makeTopic('car-i4', 'career', 'intermediate', 'Should employers prioritize skills over degrees when hiring?', 'Examine talent pool expansion and reliable skill verification.'),
  makeTopic('car-i5', 'career', 'intermediate', 'Is the gig economy empowering workers or removing job security?', 'Balance scheduling freedom against benefits and income stability.'),
  makeTopic('car-a1', 'career', 'advanced', 'Should nations mandate right-to-disconnect laws after work hours?', 'Debate mental health protections against global team flexibility.'),
  makeTopic('car-a2', 'career', 'advanced', 'How should societies prepare for large-scale white-collar automation?', 'Compare reskilling subsidies, lifelong learning, and labor policy.'),
  makeTopic('car-a3', 'career', 'advanced', 'Should pay transparency laws require public salary ranges on all jobs?', 'Analyze wage equity benefits against internal compression challenges.'),
  makeTopic('car-a4', 'career', 'advanced', 'Is universal basic income a realistic answer to AI job displacement?', 'Debate fiscal viability, work incentives, and social safety nets.'),
  makeTopic('car-a5', 'career', 'advanced', 'Does corporate diversity reporting drive genuine meritocracy?', 'Evaluate representation metrics, culture change, and structural hiring.'),

  // ================= SOCIAL ISSUES (15) =================
  makeTopic('soc-b1', 'social', 'beginner', 'Is social media doing more good than harm for young people?', 'Discuss creative communities and awareness alongside comparison stress.'),
  makeTopic('soc-b2', 'social', 'beginner', 'Should public libraries stay open and well-funded in the digital age?', 'Explore free access to knowledge, quiet spaces, and community value.'),
  makeTopic('soc-b3', 'social', 'beginner', 'Can volunteering build stronger empathy in students?', 'Examine how community service shapes civic responsibility.'),
  makeTopic('soc-b4', 'social', 'beginner', 'Are digital detox days necessary for healthier lifestyles?', 'Discuss attention span, sleep, and offline relationships.'),
  makeTopic('soc-b5', 'social', 'beginner', 'Does celebrity culture positively or negatively influence youth goals?', 'Weigh inspiration and charity work against unrealistic standards.'),
  makeTopic('soc-i1', 'social', 'intermediate', 'Should social media platforms verify every user’s real identity?', 'Balance accountability and reduced abuse against privacy rights.'),
  makeTopic('soc-i2', 'social', 'intermediate', 'How can cities become safer and more accessible for everyone?', 'Explore lighting, transit, walkability, and inclusive urban design.'),
  makeTopic('soc-i3', 'social', 'intermediate', 'Is cancel culture encouraging accountability or silencing debate?', 'Analyze public criticism, proportionality, and room for personal growth.'),
  makeTopic('soc-i4', 'social', 'intermediate', 'Should mental health check-ins be standard in schools and workplaces?', 'Compare early support benefits against privacy and stigma concerns.'),
  makeTopic('soc-i5', 'social', 'intermediate', 'How do we bridge the digital divide between urban and rural areas?', 'Discuss affordable broadband, devices, and digital literacy.'),
  makeTopic('soc-a1', 'social', 'advanced', 'Where should free speech end when misinformation threatens public health?', 'Debate open expression, platform moderation, and democratic trust.'),
  makeTopic('soc-a2', 'social', 'advanced', 'Is rising urban loneliness a public health crisis requiring policy action?', 'Evaluate housing design, remote work, and civic infrastructure.'),
  makeTopic('soc-a3', 'social', 'advanced', 'Should governments tax ultra-processed foods to improve public health?', 'Weigh healthcare savings against personal choice and regressive cost.'),
  makeTopic('soc-a4', 'social', 'advanced', 'Can data privacy truly exist inside a surveillance-driven ad economy?', 'Examine consent fatigue, user rights, and alternative business models.'),
  makeTopic('soc-a5', 'social', 'advanced', 'Should aging populations push societies to rethink retirement norms?', 'Analyze healthcare pressure, pension sustainability, and lifelong purpose.'),

  // ================= BUSINESS & ECONOMY (15) =================
  makeTopic('bus-b1', 'business', 'beginner', 'Online shopping vs. local brick-and-mortar stores', 'Compare doorstep convenience with supporting neighborhood businesses.'),
  makeTopic('bus-b2', 'business', 'beginner', 'Should students learn basic entrepreneurship in college?', 'Discuss initiative, problem-solving, and practical financial skills.'),
  makeTopic('bus-b3', 'business', 'beginner', 'Are subscription services saving money or increasing spending?', 'Examine streaming, software, and everyday monthly budgets.'),
  makeTopic('bus-b4', 'business', 'beginner', 'What matters more to customers: low price or great service?', 'Analyze trust, loyalty, and brand reputation across markets.'),
  makeTopic('bus-b5', 'business', 'beginner', 'Is brand loyalty fading among younger consumers?', 'Explore switching habits, social discovery, and value-driven choices.'),
  makeTopic('bus-i1', 'business', 'intermediate', 'Profitability vs. rapid growth for early-stage startups', 'Weigh sustainable unit economics against capturing market share fast.'),
  makeTopic('bus-i2', 'business', 'intermediate', 'Should influencers be strictly regulated when promoting products?', 'Evaluate consumer trust, disclosure rules, and advertising ethics.'),
  makeTopic('bus-i3', 'business', 'intermediate', 'Can small businesses compete effectively against global e-commerce giants?', 'Discuss niche personalization, agility, and community relationships.'),
  makeTopic('bus-i4', 'business', 'intermediate', 'Do central bank digital currencies offer more benefit than risk?', 'Compare payment efficiency against privacy and banking stability.'),
  makeTopic('bus-i5', 'business', 'intermediate', 'Is fast fashion compatible with responsible consumerism?', 'Examine affordability, trend cycles, and ethical supply chains.'),
  makeTopic('bus-a1', 'business', 'advanced', 'Should corporations optimize strictly for shareholders or all stakeholders?', 'Debate long-term resilience, ESG accountability, and fiduciary duty.'),
  makeTopic('bus-a2', 'business', 'advanced', 'Is deglobalization reshaping global supply chains for better or worse?', 'Weigh domestic resilience and security against higher consumer prices.'),
  makeTopic('bus-a3', 'business', 'advanced', 'Should antitrust laws be rewritten for platform-based digital markets?', 'Analyze zero-price services, data moats, and innovation trade-offs.'),
  makeTopic('bus-a4', 'business', 'advanced', 'Can emerging economies leapfrog legacy infrastructure through fintech?', 'Assess financial inclusion, regulatory readiness, and credit risk.'),
  makeTopic('bus-a5', 'business', 'advanced', 'Is excessive executive compensation justified by global market competition?', 'Debate talent retention incentives against widening income inequality.'),

  // ================= ENVIRONMENT (15) =================
  makeTopic('env-b1', 'environment', 'beginner', 'Should single-use plastics be banned in everyday retail?', 'Compare waste reduction against convenience and affordable alternatives.'),
  makeTopic('env-b2', 'environment', 'beginner', 'Public transport vs. private vehicles in growing cities', 'Discuss traffic congestion, emissions, and daily commute comfort.'),
  makeTopic('env-b3', 'environment', 'beginner', 'Can small daily habits genuinely help fight climate change?', 'Examine recycling, energy saving, and collective cultural momentum.'),
  makeTopic('env-b4', 'environment', 'beginner', 'Should more green parks be prioritized over commercial buildings?', 'Weigh urban well-being and cooling against real estate growth.'),
  makeTopic('env-b5', 'environment', 'beginner', 'Are reusable products always as eco-friendly as people think?', 'Discuss lifecycle energy use, durability, and mindful consumption.'),
  makeTopic('env-i1', 'environment', 'intermediate', 'Electric vehicles vs. mass public transit for cutting emissions', 'Compare charging infrastructure, battery mining, and urban efficiency.'),
  makeTopic('env-i2', 'environment', 'intermediate', 'Who should pay more for climate change: governments or corporations?', 'Analyze policy incentives, producer responsibility, and consumer impact.'),
  makeTopic('env-i3', 'environment', 'intermediate', 'Is nuclear energy essential for achieving reliable net-zero power?', 'Weigh low-carbon baseload stability against safety and waste storage.'),
  makeTopic('env-i4', 'environment', 'intermediate', 'Can eco-tourism protect nature without hurting local livelihoods?', 'Balance conservation funding with overtourism pressure.'),
  makeTopic('env-i5', 'environment', 'intermediate', 'Should fast-food and retail brands disclose carbon footprints on labels?', 'Evaluate consumer nudges, measurement accuracy, and greenwashing.'),
  makeTopic('env-a1', 'environment', 'advanced', 'Can sustainable economic growth solve climate change without degrowth?', 'Debate green innovation decoupling against absolute resource limits.'),
  makeTopic('env-a2', 'environment', 'advanced', 'Should carbon border taxes be used to enforce global climate equity?', 'Weigh emission leakage control against developing-nation trade impacts.'),
  makeTopic('env-a3', 'environment', 'advanced', 'Is geoengineering an unacceptable risk or a necessary climate backup?', 'Examine solar radiation management, governance, and unintended effects.'),
  makeTopic('env-a4', 'environment', 'advanced', 'Should wealthy nations fund climate adaptation in vulnerable economies?', 'Analyze historical emissions responsibility and verifiable aid governance.'),
  makeTopic('env-a5', 'environment', 'advanced', 'Are voluntary corporate carbon offsets genuinely reducing net emissions?', 'Critique additionality, permanence, and direct decarbonization mandates.'),

  // ================= CURRENT AFFAIRS (15) =================
  makeTopic('cur-b1', 'current_affairs', 'beginner', 'Should news apps prioritize calm summaries over breaking alerts?', 'Discuss constant notifications, anxiety, and staying accurately informed.'),
  makeTopic('cur-b2', 'current_affairs', 'beginner', 'Are international sporting events worth the host city costs?', 'Compare tourism and pride against infrastructure debt and budgets.'),
  makeTopic('cur-b3', 'current_affairs', 'beginner', 'Should voting be made easier through secure digital options?', 'Explore turnout benefits alongside trust and cybersecurity needs.'),
  makeTopic('cur-b4', 'current_affairs', 'beginner', 'How can young citizens engage more meaningfully with local issues?', 'Discuss town halls, volunteering, and civic literacy.'),
  makeTopic('cur-b5', 'current_affairs', 'beginner', 'Are podcasts replacing traditional TV news for younger audiences?', 'Compare deep-dive audio formats with live broadcast journalism.'),
  makeTopic('cur-i1', 'current_affairs', 'intermediate', 'Should countries ban short-form video apps over national security?', 'Weigh data protection claims against free expression and creator incomes.'),
  makeTopic('cur-i2', 'current_affairs', 'intermediate', 'Is globalization helping cultural exchange or erasing local identity?', 'Analyze global media trends, trade, and heritage preservation.'),
  makeTopic('cur-i3', 'current_affairs', 'intermediate', 'How should democracies combat deepfakes during election cycles?', 'Explore watermarking, rapid fact-checking, and public media literacy.'),
  makeTopic('cur-i4', 'current_affairs', 'intermediate', 'Should developing nations prioritize digital infrastructure before highways?', 'Compare high-speed internet ROI with physical logistics growth.'),
  makeTopic('cur-i5', 'current_affairs', 'intermediate', 'Are global alliances still effective at resolving modern conflicts?', 'Assess diplomacy speed, consensus barriers, and humanitarian impact.'),
  makeTopic('cur-a1', 'current_affairs', 'advanced', 'Should international AI safety standards be governed by a UN-style treaty?', 'Debate global verification, sovereign competition, and enforcement gaps.'),
  makeTopic('cur-a2', 'current_affairs', 'advanced', 'Is semiconductor self-reliance realistic for mid-sized economies?', 'Analyze capital intensity, talent ecosystems, and supply chain interdependence.'),
  makeTopic('cur-a3', 'current_affairs', 'advanced', 'Should public funding support independent journalism against ad collapse?', 'Weigh democratic accountability against potential state editorial influence.'),
  makeTopic('cur-a4', 'current_affairs', 'advanced', 'Can climate migration be governed humanely under existing global treaties?', 'Examine legal definitions, border capacity, and shared international duty.'),
  makeTopic('cur-a5', 'current_affairs', 'advanced', 'How should global tax rules evolve for borderless digital corporations?', 'Evaluate minimum corporate tax treaties, fairness, and compliance costs.'),

  // ================= SCIENCE & INNOVATION (15) =================
  makeTopic('sci-b1', 'science', 'beginner', 'Should space exploration remain a priority while Earth has problems?', 'Compare satellite and tech breakthroughs with immediate social spending.'),
  makeTopic('sci-b2', 'science', 'beginner', 'Are wearable health trackers making people healthier or more anxious?', 'Discuss step goals, sleep data, and mindful self-monitoring.'),
  makeTopic('sci-b3', 'science', 'beginner', 'Should museums and science centers be free for all students?', 'Examine curiosity, hands-on learning, and public funding.'),
  makeTopic('sci-b4', 'science', 'beginner', 'Will lab-grown food become normal in everyday kitchens?', 'Compare curiosity, taste, and affordability for future diets.'),
  makeTopic('sci-b5', 'science', 'beginner', 'Can citizen science apps help everyday people support real research?', 'Discuss wildlife tracking, astronomy, and public scientific trust.'),
  makeTopic('sci-i1', 'science', 'intermediate', 'Should private companies lead human missions to the Moon and Mars?', 'Weigh cost-cutting innovation against shared public scientific goals.'),
  makeTopic('sci-i2', 'science', 'intermediate', 'Is gene editing in agriculture essential for future food security?', 'Balance drought resistance and nutrition with labeling and biodiversity.'),
  makeTopic('sci-i3', 'science', 'intermediate', 'Should scientific research papers always be free and open access?', 'Compare rapid global discovery against peer-review publishing economics.'),
  makeTopic('sci-i4', 'science', 'intermediate', 'How should hospitals balance AI diagnostics with doctor judgment?', 'Evaluate accuracy gains, explainability, and patient trust.'),
  makeTopic('sci-i5', 'science', 'intermediate', 'Are humanoid robots practical helpers or overhyped engineering demos?', 'Analyze real manufacturing tasks versus everyday home complexity.'),
  makeTopic('sci-a1', 'science', 'advanced', 'Where should humanity draw the ethical line on germline gene editing?', 'Debate curing inherited diseases against unintended enhancement equity.'),
  makeTopic('sci-a2', 'science', 'advanced', 'Should brain–computer interfaces be strictly limited to medical recovery?', 'Weigh neuro-restoration breakthroughs against cognitive privacy risks.'),
  makeTopic('sci-a3', 'science', 'advanced', 'Is quantum computing hype outpacing practical encryption readiness?', 'Assess cryptographic migration timelines and national security risk.'),
  makeTopic('sci-a4', 'science', 'advanced', 'Should patents on life-saving medicines be loosened during global crises?', 'Balance equitable emergency access against pharmaceutical R&D incentives.'),
  makeTopic('sci-a5', 'science', 'advanced', 'Can radical longevity research improve society without deepening inequality?', 'Evaluate healthy lifespan benefits, pensions, and unequal medical access.'),
]

/**
 * Selects exactly `count` topics without repeating recently displayed IDs.
 * Priority:
 *   1. Unseen topics matching exact category + exact difficulty
 *   2. Unseen topics matching exact category (other difficulties)
 *   3. Unseen topics matching exact difficulty (other categories)
 *   4. Any other unseen topic
 * If the entire pool has been exhausted, cycles cleanly while excluding current IDs.
 */

export function pickNextTopicBatch(options: {
  category: GDCategoryId
  difficulty: GDDifficultyId
  seenIds: Set<string>
  currentIds?: Set<string>
  count?: number
}): {
  topics: MockGDTopic[]
  expandedScope: boolean
  cycleReset: boolean
} {
  const {
    category,
    difficulty,
    seenIds,
    currentIds = new Set<string>(),
    count = 5,
  } = options

  // Only selected category and selected difficulty
  const exactPool = MOCK_GD_TOPIC_POOL.filter(
    (t) => t.category === category && t.difficulty === difficulty
  )

  // First select topics that have not been shown before
  let available = exactPool.filter(
    (t) => !seenIds.has(t.id) && !currentIds.has(t.id)
  )

  let cycleReset = false

  // If all 5 topics have been shown, start a new cycle
  
if (available.length < count) {
  cycleReset = true

  // Try to avoid showing the current batch again
  available = exactPool.filter(
    (t) => !currentIds.has(t.id)
  )

  // If fewer than 5 topics remain, restart the full pool.
  // This handles categories having exactly 5 topics.
  if (available.length < count) {
    available = [...exactPool]
  }
}


  // Shuffle only within the selected category and difficulty
  const shuffled = [...available]

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  return {
    topics: shuffled.slice(0, count),
    expandedScope: false,
    cycleReset,
  }
}


export const GD_SELECTION_STORAGE_KEY = 'conversa_gd_selected_topic'

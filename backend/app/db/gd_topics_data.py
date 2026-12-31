"""
Predefined Group Discussion topics catalog for Conversa AI.

Contains 120 unique, open-ended, debatable topics suited for engineering and
college students, evenly distributed across 8 exact categories and 3 difficulty
levels (5 beginner, 5 intermediate, 5 advanced per category).

All titles are intentionally distinct from the 5 original seeded topics in
`app/db/seed.py` so existing records are preserved without duplication.
"""

_CATEGORY_TIPS: dict[str, list[str]] = {
    "Technology": [
        "Balance innovation benefits with practical risks and limitations.",
        "Support your argument with a real-world app, tool, or engineering example.",
        "Consider both adoption speed and human oversight in your conclusion.",
    ],
    "Education": [
        "Focus on measurable learning outcomes rather than habit or tradition.",
        "Consider accessibility and fairness across diverse student backgrounds.",
        "Anchor your viewpoint with a concrete classroom or campus experience.",
    ],
    "Career & Jobs": [
        "Weigh employee growth and well-being alongside organizational needs.",
        "Use clear transition phrases such as 'Building on that perspective...'.",
        "Illustrate your point with realistic workplace or internship scenarios.",
    ],
    "Social Issues": [
        "Maintain a calm, empathetic, and respectful tone throughout the turn.",
        "Acknowledge why reasonable people may disagree before presenting your view.",
        "Avoid sweeping generalizations and focus on specific community impacts.",
    ],
    "Business & Economy": [
        "Compare short-term profitability against long-term market sustainability.",
        "Evaluate the trade-off from both consumer and business perspectives.",
        "Use simple cost-benefit reasoning to strengthen your position.",
    ],
    "Environment": [
        "Connect global climate goals to feasible local or individual actions.",
        "Discuss how responsibility and cost should be shared fairly.",
        "Propose a practical middle ground rather than all-or-nothing answers.",
    ],
    "Current Affairs": [
        "Separate factual trends from emotional reactions before taking a stance.",
        "Compare immediate headlines with likely five-year consequences.",
        "Summarize your core takeaway in one crisp closing sentence.",
    ],
    "Science & Innovation": [
        "Explain technical concepts clearly so every listener can follow along.",
        "Discuss ethical safeguards alongside scientific breakthroughs.",
        "Ground your claims in evidence and avoid sensational assumptions.",
    ],
}


def _topic(
    category: str,
    difficulty: str,
    title: str,
    prompt: str,
    tips: list[str] | None = None,
) -> dict:
    return {
        "title": title,
        "prompt": prompt,
        "category": category,
        "difficulty": difficulty,
        "tips": tips if tips is not None else list(_CATEGORY_TIPS[category]),
    }


PREDEFINED_GD_TOPICS: list[dict] = [
    # =========================================================================
    # 1. TECHNOLOGY (5 beginner, 5 intermediate, 5 advanced = 15)
    # =========================================================================
    _topic(
        "Technology", "beginner",
        "Are smartphones making students more connected or more distracted?",
        "Discuss how constant notifications, messaging apps, and mobile study tools affect student focus and real-world friendships.",
    ),
    _topic(
        "Technology", "beginner",
        "Should cashless digital payments completely replace physical cash?",
        "Evaluate the convenience and traceability of UPI and card payments against privacy, network outages, and financial inclusion.",
    ),
    _topic(
        "Technology", "beginner",
        "Can smart home devices genuinely simplify everyday living?",
        "Debate whether voice assistants, smart plugs, and automated lighting save meaningful time or introduce unnecessary complexity and cost.",
    ),
    _topic(
        "Technology", "beginner",
        "Should parents set strict daily screen-time limits for teenagers?",
        "Discuss the balance between protecting sleep and mental well-being versus teaching teenagers digital self-discipline.",
    ),
    _topic(
        "Technology", "beginner",
        "Are online product reviews trustworthy enough to guide every purchase?",
        "Explore how crowdsourced ratings help shoppers make smarter choices and how fake reviews distort buying decisions.",
    ),
    _topic(
        "Technology", "intermediate",
        "Should facial recognition systems be banned in public spaces?",
        "Weigh public safety and faster verification benefits against surveillance overreach, false matches, and citizen privacy rights.",
    ),
    _topic(
        "Technology", "intermediate",
        "Open-source software vs. proprietary platforms in enterprise tech",
        "Compare transparency, community innovation, and cost savings of open source with dedicated support and security accountability of vendor software.",
    ),
    _topic(
        "Technology", "intermediate",
        "Who should bear legal liability when a self-driving car crashes?",
        "Analyze whether responsibility lies with the vehicle manufacturer, software developers, fleet operator, or the passenger monitoring the road.",
    ),
    _topic(
        "Technology", "intermediate",
        "Is heavy reliance on cloud infrastructure creating systemic outage risks?",
        "Debate the scalability advantages of hyperscale cloud providers against the cascading impact when a single region or vendor fails.",
    ),
    _topic(
        "Technology", "intermediate",
        "Should right-to-repair laws force manufacturers to open hardware designs?",
        "Discuss how repairability reduces e-waste and consumer costs versus intellectual property protection and device safety guarantees.",
    ),
    _topic(
        "Technology", "advanced",
        "Should frontier AI models be regulated like critical public infrastructure?",
        "Examine how safety audits, licensing thresholds, and liability rules could mitigate misuse without stalling open scientific progress.",
    ),
    _topic(
        "Technology", "advanced",
        "Does algorithmic content curation undermine informed democratic debate?",
        "Assess how engagement-optimizing recommendation engines amplify polarization and whether transparent ranking standards can fix them.",
    ),
    _topic(
        "Technology", "advanced",
        "Data localization vs. a single open global internet",
        "Evaluate national cybersecurity and digital sovereignty goals against cross-border innovation, cloud latency, and compliance costs.",
    ),
    _topic(
        "Technology", "advanced",
        "Should AI-generated media require mandatory cryptographic provenance watermarks?",
        "Debate whether content-authenticity standards can curb misinformation effectively despite open-weights models and adversarial stripping.",
    ),
    _topic(
        "Technology", "advanced",
        "Is big tech platform dominance helping or stifling startup innovation?",
        "Weigh billion-dollar R&D ecosystems and distribution scale against acquisition killers, app-store fees, and lock-in barriers.",
    ),

    # =========================================================================
    # 2. EDUCATION (5 beginner, 5 intermediate, 5 advanced = 15)
    # =========================================================================
    _topic(
        "Education", "beginner",
        "Online learning platforms vs. traditional classroom lectures",
        "Compare the flexibility and global reach of recorded and live online courses with in-person mentorship and peer engagement.",
    ),
    _topic(
        "Education", "beginner",
        "Should daily homework be significantly reduced for school students?",
        "Discuss whether lighter homework fosters curiosity, rest, and extracurricular growth without hurting academic fundamentals.",
    ),
    _topic(
        "Education", "beginner",
        "Are mandatory college attendance policies helpful or outdated?",
        "Debate whether attendance rules build consistency and classroom dialogue or penalize independent learners who study effectively on their own.",
    ),
    _topic(
        "Education", "beginner",
        "Should computer programming be compulsory in every academic stream?",
        "Explore whether basic coding and computational thinking benefit all careers or crowd out essential communication and arts subjects.",
    ),
    _topic(
        "Education", "beginner",
        "Does peer group study improve understanding more than solo revision?",
        "Analyze how explaining concepts aloud reinforces mastery while addressing distractions and uneven effort inside study groups.",
    ),
    _topic(
        "Education", "intermediate",
        "Should traditional closed-book exams be replaced by project-based grading?",
        "Evaluate how continuous projects reflect real engineering and workplace skills compared with standardized exams that prevent plagiarism.",
    ),
    _topic(
        "Education", "intermediate",
        "How should universities integrate generative AI tools into assignments?",
        "Discuss whether colleges should restrict AI use to preserve foundational thinking or redesign coursework around AI-assisted problem solving.",
    ),
    _topic(
        "Education", "intermediate",
        "Should personal finance and tax literacy be mandatory before graduation?",
        "Debate whether budgeting, investing basics, and credit awareness prepare students better for adulthood than optional electives.",
    ),
    _topic(
        "Education", "intermediate",
        "Early domain specialization vs. broad multidisciplinary engineering education",
        "Compare the advantage of deep technical expertise early on with the adaptability gained from cross-disciplinary learning.",
    ),
    _topic(
        "Education", "intermediate",
        "Should campus placements weigh open-source and project portfolios over GPA?",
        "Examine how practical proof-of-work measures capability versus the consistency and baseline filter that academic grades provide.",
    ),
    _topic(
        "Education", "advanced",
        "Should higher education be fully publicly funded for every eligible student?",
        "Weigh long-term social mobility, reduced student debt, and workforce quality against fiscal sustainability and resource prioritization.",
    ),
    _topic(
        "Education", "advanced",
        "Do high-stakes standardized entrance exams widen socioeconomic inequality?",
        "Evaluate the objectivity of nationwide ranking tests against the unequal advantage created by expensive private coaching ecosystems.",
    ),
    _topic(
        "Education", "advanced",
        "Can industry micro-credentials permanently replace four-year degree programs?",
        "Assess employer confidence, depth of theoretical foundations, and lifelong reskilling economics across both education models.",
    ),
    _topic(
        "Education", "advanced",
        "Should universities be ranked primarily by graduate employability or research impact?",
        "Debate whether student placement salaries should define institutional excellence or whether foundational discovery deserves greater weight.",
    ),
    _topic(
        "Education", "advanced",
        "Will hyper-personalized AI tutors reduce the need for human educators?",
        "Analyze adaptive mastery learning, empathy, ethical mentorship, and the digital access divide in future classrooms.",
    ),

    # =========================================================================
    # 3. CAREER & JOBS (5 beginner, 5 intermediate, 5 advanced = 15)
    # =========================================================================
    _topic(
        "Career & Jobs", "beginner",
        "Are communication and soft skills more decisive than technical skills for freshers?",
        "Discuss how clarity, teamwork, and adaptability compare with coding or domain fundamentals when landing and excelling in a first job.",
    ),
    _topic(
        "Career & Jobs", "beginner",
        "Should every student internship be legally required to be paid?",
        "Evaluate fair compensation and equal opportunity for students from all financial backgrounds against small startups' hiring budgets.",
    ),
    _topic(
        "Career & Jobs", "beginner",
        "Joining a fast-moving startup vs. an established multinational company",
        "Compare broad ownership, steep learning curves, and risk in startups with structured mentorship, stability, and brand value in large firms.",
    ),
    _topic(
        "Career & Jobs", "beginner",
        "Is switching jobs every two years smart growth or a red flag?",
        "Debate accelerated salary and skill diversification against deep domain impact, institutional trust, and leadership readiness.",
    ),
    _topic(
        "Career & Jobs", "beginner",
        "Does dressing formally still matter in modern hybrid workplaces?",
        "Explore whether casual dress codes boost comfort and authenticity or subtly reduce professionalism in client-facing settings.",
    ),
    _topic(
        "Career & Jobs", "intermediate",
        "Should companies adopt a four-day workweek with no reduction in pay?",
        "Weigh improved focus, lower burnout, and talent retention against client coverage, shift industries, and operational throughput.",
    ),
    _topic(
        "Career & Jobs", "intermediate",
        "Are AI resume screeners making hiring fairer or quietly amplifying bias?",
        "Analyze faster shortlisting and consistent rubric checks versus opaque filtering, keyword gaming, and historical dataset bias.",
    ),
    _topic(
        "Career & Jobs", "intermediate",
        "Can strong work-life boundaries coexist with rapid career advancement?",
        "Discuss whether sustainable pacing outperforms hustle culture over a ten-year career or creates visibility disadvantages in competitive teams.",
    ),
    _topic(
        "Career & Jobs", "intermediate",
        "Skills-based hiring vs. degree requirements in technical recruiting",
        "Examine how verified practical assessments widen diverse talent pools while managing evaluation time for high-volume hiring.",
    ),
    _topic(
        "Career & Jobs", "intermediate",
        "Is the gig economy empowering workers or eroding long-term job security?",
        "Balance flexible schedules and multiple income streams against unpredictable earnings, healthcare gaps, and career progression limits.",
    ),
    _topic(
        "Career & Jobs", "advanced",
        "Should governments enact legal right-to-disconnect protections after work hours?",
        "Debate employee mental health safeguards against flexible asynchronous collaboration in global cross-timezone organizations.",
    ),
    _topic(
        "Career & Jobs", "advanced",
        "How should national policy respond to rapid white-collar task automation?",
        "Compare employer-funded reskilling credits, lifelong university vouchers, and labor market transition insurance.",
    ),
    _topic(
        "Career & Jobs", "advanced",
        "Should mandatory pay-transparency laws cover every job posting and promotion band?",
        "Evaluate gender and equity wage-gap reductions against negotiation rigidity and internal team morale pressures.",
    ),
    _topic(
        "Career & Jobs", "advanced",
        "Is universal basic income a realistic safety net in an automated economy?",
        "Assess fiscal sustainability, inflation risks, entrepreneurial freedom, and human dignity outside traditional full-time employment.",
    ),
    _topic(
        "Career & Jobs", "advanced",
        "Does employee monitoring software boost remote productivity or destroy trust?",
        "Analyze outcome-based management versus keystroke/activity tracking in terms of ethics, autonomy, and retention.",
    ),

    # =========================================================================
    # 4. SOCIAL ISSUES (5 beginner, 5 intermediate, 5 advanced = 15)
    # =========================================================================
    _topic(
        "Social Issues", "beginner",
        "Is social media bringing positive community support or unhealthy comparison?",
        "Discuss niche learning communities and social awareness alongside screen addiction, FOMO, and self-esteem challenges among youth.",
    ),
    _topic(
        "Social Issues", "beginner",
        "Should public libraries receive expanded funding in the smartphone era?",
        "Explore free internet access, quiet study spaces, and community literacy hubs beyond simply borrowing physical books.",
    ),
    _topic(
        "Social Issues", "beginner",
        "Should community volunteering be encouraged as part of college graduation?",
        "Debate how civic engagement builds empathy and leadership versus whether mandatory service reduces genuine altruism.",
    ),
    _topic(
        "Social Issues", "beginner",
        "Do scheduled digital detox days meaningfully improve mental clarity?",
        "Examine attention span recovery, better sleep, and offline relationships compared with practical communication needs.",
    ),
    _topic(
        "Social Issues", "beginner",
        "Does celebrity and influencer culture shape healthy ambitions for young people?",
        "Weigh entrepreneurial inspiration and charitable visibility against materialistic lifestyles and unrealistic expectations.",
    ),
    _topic(
        "Social Issues", "intermediate",
        "How can rapidly growing cities become safer and more accessible for everyone?",
        "Explore public transit reliability, street lighting, pedestrian paths, and assistive infrastructure for elderly and disabled citizens.",
    ),
    _topic(
        "Social Issues", "intermediate",
        "Does online cancel culture drive accountability or shut down honest debate?",
        "Analyze when public criticism corrects real harm versus when viral outrage leaves no room for nuance, apology, or growth.",
    ),
    _topic(
        "Social Issues", "intermediate",
        "Should routine mental health support be built into every campus and workplace?",
        "Compare early prevention and reduced stigma against confidentiality safeguards, counseling quality, and institutional budgets.",
    ),
    _topic(
        "Social Issues", "intermediate",
        "What is the most effective strategy to close the urban-rural digital divide?",
        "Discuss affordable broadband infrastructure, regional-language content, low-cost devices, and practical digital literacy training.",
    ),
    _topic(
        "Social Issues", "intermediate",
        "Should strict age verification apply to social media accounts for minors?",
        "Balance protecting children from harmful content and cyberbullying against privacy risks and enforcement workarounds.",
    ),
    _topic(
        "Social Issues", "advanced",
        "Where should free expression stop when misinformation risks public safety?",
        "Debate democratic safeguards, independent fact-checking, platform accountability, and the danger of centralized speech arbitration.",
    ),
    _topic(
        "Social Issues", "advanced",
        "Should urban loneliness be treated as a measurable public health priority?",
        "Evaluate remote work patterns, third-place architecture, affordable housing, and community-level policy interventions.",
    ),
    _topic(
        "Social Issues", "advanced",
        "Should governments tax ultra-processed foods to curb lifestyle diseases?",
        "Weigh long-term public healthcare savings and reformulation incentives against consumer choice and disproportionate low-income impacts.",
    ),
    _topic(
        "Social Issues", "advanced",
        "Can meaningful personal privacy survive inside an ad-funded digital economy?",
        "Examine consent fatigue, behavioral profiling, subscription-based alternatives, and strict data-minimization regulations.",
    ),
    _topic(
        "Social Issues", "advanced",
        "How should societies adapt pensions and workplaces for aging populations?",
        "Analyze rising healthcare demand, later retirement norms, intergenerational fairness, and lifelong workforce participation.",
    ),

    # =========================================================================
    # 5. BUSINESS & ECONOMY (5 beginner, 5 intermediate, 5 advanced = 15)
    # =========================================================================
    _topic(
        "Business & Economy", "beginner",
        "E-commerce convenience vs. supporting local neighborhood businesses",
        "Compare doorstep delivery, variety, and discounts online with personal trust, local jobs, and community vitality in retail stores.",
    ),
    _topic(
        "Business & Economy", "beginner",
        "Should entrepreneurship fundamentals be taught to every engineering student?",
        "Discuss how customer empathy, budgeting, and pitching help engineers succeed even if they never found a startup.",
    ),
    _topic(
        "Business & Economy", "beginner",
        "Are monthly subscription models helping consumers save or quietly overspend?",
        "Examine software, streaming, and delivery bundles in terms of predictable pricing, convenience, and forgotten recurring charges.",
    ),
    _topic(
        "Business & Economy", "beginner",
        "What builds stronger customer loyalty: lowest price or dependable service?",
        "Analyze how discount-driven competition compares with responsive support, transparency, and reliable product quality.",
    ),
    _topic(
        "Business & Economy", "beginner",
        "Is brand loyalty disappearing among younger value-driven consumers?",
        "Explore rapid brand switching, creator recommendations, and price-comparison tools in modern retail.",
    ),
    _topic(
        "Business & Economy", "intermediate",
        "Should early-stage startups prioritize profitability over rapid user growth?",
        "Weigh disciplined cash flow and sustainable unit economics against capturing network effects before competitors do.",
    ),
    _topic(
        "Business & Economy", "intermediate",
        "Should social media influencers face stricter financial advertising rules?",
        "Evaluate consumer protection and mandatory sponsorship disclosures against creative autonomy and enforcement practicality.",
    ),
    _topic(
        "Business & Economy", "intermediate",
        "How can small local brands compete effectively against global platforms?",
        "Discuss niche differentiation, authentic storytelling, faster local fulfillment, and community-driven loyalty.",
    ),
    _topic(
        "Business & Economy", "intermediate",
        "Do central bank digital currencies offer more upside than systemic risk?",
        "Compare faster programmable settlement and lower transaction fees with citizen privacy concerns and commercial bank disintermediation.",
    ),
    _topic(
        "Business & Economy", "intermediate",
        "Can affordable fast fashion ever align with ethical supply chains?",
        "Examine consumer demand for low-cost trends against textile waste, fair factory wages, and durable circular fashion.",
    ),
    _topic(
        "Business & Economy", "advanced",
        "Should corporations be accountable to all stakeholders or strictly shareholders?",
        "Debate long-term resilience, environmental responsibility, and employee welfare against measurable fiduciary returns.",
    ),
    _topic(
        "Business & Economy", "advanced",
        "Is supply-chain reshoring making the global economy safer or more expensive?",
        "Weigh geopolitical resilience and domestic manufacturing jobs against inflation, efficiency losses, and fragmented trade.",
    ),
    _topic(
        "Business & Economy", "advanced",
        "Should antitrust frameworks be redesigned for zero-price digital platforms?",
        "Analyze data moats, default distribution advantages, and consumer welfare standards beyond traditional retail pricing.",
    ),
    _topic(
        "Business & Economy", "advanced",
        "Can digital public infrastructure help developing nations leapfrog legacy banking?",
        "Assess instant interoperable payments, credit inclusion, fraud controls, and sovereign governance models.",
    ),
    _topic(
        "Business & Economy", "advanced",
        "Does widening executive-to-worker pay inequality erode organizational performance?",
        "Debate global competition for leadership talent against workforce morale, retention, and long-term corporate trust.",
    ),

    # =========================================================================
    # 6. ENVIRONMENT (5 beginner, 5 intermediate, 5 advanced = 15)
    # =========================================================================
    _topic(
        "Environment", "beginner",
        "Should single-use plastic packaging be phased out in daily retail?",
        "Compare ocean and landfill waste reduction with shelf life, affordability, and practical biodegradable substitutes.",
    ),
    _topic(
        "Environment", "beginner",
        "Expanding public transit vs. building wider roads for private cars",
        "Discuss urban congestion, commute times, emissions, and last-mile convenience in rapidly growing cities.",
    ),
    _topic(
        "Environment", "beginner",
        "Can individual daily habits make a meaningful dent in climate change?",
        "Debate whether personal recycling and energy conservation spark larger systemic shifts or distract from industrial accountability.",
    ),
    _topic(
        "Environment", "beginner",
        "Should cities protect green parks even when commercial land is scarce?",
        "Weigh urban heat reduction, biodiversity, and mental health benefits against housing supply and commercial tax revenue.",
    ),
    _topic(
        "Environment", "beginner",
        "Are reusable tote bags and bottles always better for the environment?",
        "Explore manufacturing footprint, repeated usage thresholds, and mindful consumption habits.",
    ),
    _topic(
        "Environment", "intermediate",
        "Electric private vehicles vs. electrified public buses for cleaner cities",
        "Compare grid charging demand, battery mineral mining, affordability, and passenger-per-kilometer carbon efficiency.",
    ),
    _topic(
        "Environment", "intermediate",
        "Who bears greater climate responsibility: governments, corporations, or consumers?",
        "Analyze regulatory mandates, producer innovation, and market demand signals in driving real emissions cuts.",
    ),
    _topic(
        "Environment", "intermediate",
        "Is nuclear power essential for achieving dependable net-zero electricity grids?",
        "Weigh low-carbon 24/7 baseload reliability against capital cost, construction timelines, safety perception, and waste storage.",
    ),
    _topic(
        "Environment", "intermediate",
        "Can eco-tourism preserve fragile ecosystems without hurting local economies?",
        "Balance conservation revenue and community livelihoods against overtourism strain on water, wildlife, and heritage sites.",
    ),
    _topic(
        "Environment", "intermediate",
        "Should consumer products display mandatory carbon-footprint labels on packaging?",
        "Evaluate nudging greener shopping decisions against measurement complexity, audit costs, and misleading greenwashing.",
    ),
    _topic(
        "Environment", "advanced",
        "Should carbon border taxes be used to enforce fair global climate action?",
        "Debate preventing emissions offshoring and incentivizing clean industry against trade friction for developing economies.",
    ),
    _topic(
        "Environment", "advanced",
        "Is solar geoengineering a dangerous gamble or a necessary emergency buffer?",
        "Examine scientific uncertainty, governance without global consensus, moral hazard, and extreme-heat risk mitigation.",
    ),
    _topic(
        "Environment", "advanced",
        "Should historically high-emitting nations finance climate adaptation worldwide?",
        "Analyze cumulative emissions responsibility, transparent climate funds, and technology transfer terms.",
    ),
    _topic(
        "Environment", "advanced",
        "Are voluntary corporate carbon offsets helping or delaying real decarbonization?",
        "Critique permanence, additionality, double counting, and the transition toward direct operational emission reductions.",
    ),
    _topic(
        "Environment", "advanced",
        "How should growing AI data-center energy demands align with net-zero targets?",
        "Evaluate grid expansion, liquid cooling, renewable power purchase agreements, and efficiency-focused model engineering.",
    ),

    # =========================================================================
    # 7. CURRENT AFFAIRS (5 beginner, 5 intermediate, 5 advanced = 15)
    # =========================================================================
    _topic(
        "Current Affairs", "beginner",
        "Should news apps focus on calm daily briefings instead of breaking alerts?",
        "Discuss how constant push notifications affect stress and attention versus staying informed during fast-moving events.",
    ),
    _topic(
        "Current Affairs", "beginner",
        "Are mega international sports events worth the cost to host cities?",
        "Compare global visibility, tourism, and civic pride against stadium debt, displacement, and post-event underutilization.",
    ),
    _topic(
        "Current Affairs", "beginner",
        "Should countries explore secure online voting to boost youth turnout?",
        "Examine accessibility and participation gains alongside cybersecurity vulnerabilities and public trust in ballot audits.",
    ),
    _topic(
        "Current Affairs", "beginner",
        "How can college students engage more constructively with civic issues?",
        "Explore local budgeting awareness, campus journalism, volunteering, and respectful dialogue across differing viewpoints.",
    ),
    _topic(
        "Current Affairs", "beginner",
        "Are long-form podcasts overtaking traditional TV news for young adults?",
        "Compare nuanced multi-hour conversations with fast, fact-checked broadcast journalism and editorial standards.",
    ),
    _topic(
        "Current Affairs", "intermediate",
        "Should governments restrict foreign social media apps on security grounds?",
        "Weigh national data sovereignty and geopolitical risk against creator livelihoods, digital trade, and open communication.",
    ),
    _topic(
        "Current Affairs", "intermediate",
        "Is globalization enriching cultural exchange or diluting local traditions?",
        "Analyze global streaming, cuisine, and language trends alongside heritage preservation and regional creative industries.",
    ),
    _topic(
        "Current Affairs", "intermediate",
        "How should democracies respond to AI deepfakes during major election cycles?",
        "Evaluate provenance verification, rapid public fact-checking, platform labeling, and media-literacy education.",
    ),
    _topic(
        "Current Affairs", "intermediate",
        "Should emerging economies prioritize digital infrastructure over physical highways?",
        "Compare broadband and digital ID returns with freight logistics, rural access, and industrial manufacturing needs.",
    ),
    _topic(
        "Current Affairs", "intermediate",
        "Are multinational alliances still effective at resolving modern geopolitical crises?",
        "Assess diplomatic consensus, veto bottlenecks, humanitarian coordination, and economic interdependence.",
    ),
    _topic(
        "Current Affairs", "advanced",
        "Should global AI safety rules be governed by an international treaty body?",
        "Debate shared audit protocols, enforcement credibility, and strategic competition among major technology powers.",
    ),
    _topic(
        "Current Affairs", "advanced",
        "Is semiconductor manufacturing self-reliance realistic for mid-sized economies?",
        "Analyze multi-billion-dollar fabrication costs, specialized supply chains, talent hubs, and targeted niche strategies.",
    ),
    _topic(
        "Current Affairs", "advanced",
        "Should public funds subsidize independent journalism as ad revenues shrink?",
        "Weigh informed civic accountability and local reporting survival against concerns over state editorial independence.",
    ),
    _topic(
        "Current Affairs", "advanced",
        "How can international law adapt to handle rising climate-driven migration?",
        "Examine legal protections, urban absorption capacity, regional cooperation, and proactive adaptation funding.",
    ),
    _topic(
        "Current Affairs", "advanced",
        "Should global minimum corporate taxes apply strictly to borderless digital firms?",
        "Evaluate tax-haven prevention, market-country fairness, compliance complexity, and capital investment incentives.",
    ),

    # =========================================================================
    # 8. SCIENCE & INNOVATION (5 beginner, 5 intermediate, 5 advanced = 15)
    # =========================================================================
    _topic(
        "Science & Innovation", "beginner",
        "Should space exploration receive high budgets while Earth faces urgent needs?",
        "Compare spin-off technologies like weather satellites and GPS with pressing priorities in healthcare, water, and education.",
    ),
    _topic(
        "Science & Innovation", "beginner",
        "Do wearable fitness trackers encourage healthier habits or unnecessary anxiety?",
        "Discuss step goals, heart-rate alerts, and sleep tracking versus obsessing over daily wellness scores.",
    ),
    _topic(
        "Science & Innovation", "beginner",
        "Should science museums and planetariums be free for all students?",
        "Explore hands-on curiosity and STEM inspiration across income groups alongside museum maintenance funding.",
    ),
    _topic(
        "Science & Innovation", "beginner",
        "Will cultivated or plant-based alternative meats become mainstream food choices?",
        "Compare taste, pricing, cultural dining habits, and sustainability potential for future generations.",
    ),
    _topic(
        "Science & Innovation", "beginner",
        "Can citizen-science mobile apps contribute meaningfully to real research?",
        "Examine biodiversity mapping, air-quality logging, and public scientific literacy versus data-accuracy challenges.",
    ),
    _topic(
        "Science & Innovation", "intermediate",
        "Should private aerospace companies lead human missions beyond low Earth orbit?",
        "Weigh reusable rocket innovation and lower launch costs against open scientific access and long-term mission governance.",
    ),
    _topic(
        "Science & Innovation", "intermediate",
        "Is gene editing in crops vital for achieving climate-resilient food security?",
        "Balance drought tolerance, nutrition, and higher yields against biodiversity safeguards, labeling, and farmer seed rights.",
    ),
    _topic(
        "Science & Innovation", "intermediate",
        "Should publicly funded scientific research always be free and open access?",
        "Compare accelerated global discovery and reproducibility with peer-review publishing costs and open-data stewardship.",
    ),
    _topic(
        "Science & Innovation", "intermediate",
        "How should hospitals balance AI diagnostic tools with clinician judgment?",
        "Evaluate early-detection accuracy, explainability, alert fatigue, and medical liability when recommendations diverge.",
    ),
    _topic(
        "Science & Innovation", "intermediate",
        "Are general-purpose humanoid robots practical helpers or overhyped engineering demos?",
        "Analyze task versatility in human spaces against specialized automation reliability, safety, and unit economics.",
    ),
    _topic(
        "Science & Innovation", "advanced",
        "Where should society draw the ethical boundary on heritable gene editing?",
        "Debate eradicating severe genetic diseases against irreversible risks, consent limits, and unequal human enhancement.",
    ),
    _topic(
        "Science & Innovation", "advanced",
        "Should brain-computer interfaces remain restricted to medical rehabilitation?",
        "Weigh restoring speech and mobility against cognitive privacy, neuro-security, and workplace coercion concerns.",
    ),
    _topic(
        "Science & Innovation", "advanced",
        "Is quantum computing hype outpacing practical post-quantum security readiness?",
        "Assess timelines for fault-tolerant machines against 'harvest now, decrypt later' risks and cryptographic migration costs.",
    ),
    _topic(
        "Science & Innovation", "advanced",
        "Should patents on life-saving medicines be temporarily waived during global crises?",
        "Balance equitable emergency access across developing nations with sustaining high-risk pharmaceutical R&D incentives.",
    ),
    _topic(
        "Science & Innovation", "advanced",
        "Would breakthroughs in healthy human longevity benefit or strain society?",
        "Evaluate extended productive lifespans, healthcare savings, retirement structures, and unequal access to life-extension therapies.",
    ),
]

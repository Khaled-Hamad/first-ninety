/* =====================================================================
   Framework presets — one-click starting points for any organisation.
   Every list stays editable in Settings and importable from a template.
   The Microsoft preset uses publicly described practices (Connects,
   three circles of impact, culture attributes, Model · Coach · Care,
   thriving) written in our own words; align details with your HR guidance.
   ===================================================================== */
const FRAMEWORK_PARTS = [
  { id: 'terms', l: 'Terminology & fiscal calendar', keys: ['terms', 'periodMode', 'fyStart', 'fyNaming'] },
  { id: 'tiers', l: 'Tiers & promotion rubric', keys: ['tiers'] },
  { id: 'metrics', l: 'Scorecard metrics (KPIs)', keys: ['metrics'] },
  { id: 'skills', l: 'Skill & technology catalogue', keys: ['skills'] },
  { id: 'questions', l: '1:1, review and upward questions', keys: ['qbank'] },
  { id: 'feedback', l: '360 perspectives, dimensions and prompts', keys: ['perspectives', 'fbPrompts'] },
  { id: 'culture', l: 'Values, impact types, competencies, pulse, rating scale, core priorities', keys: ['values', 'impactCircles', 'impactCats', 'competencies', 'pulseDims', 'pulseLabel', 'ratingScale', 'corePriorities'] }
];
const QBANK_TYPES = [
  { id: 'discovery', l: 'Discovery 1:1 (Days 1–14)' },
  { id: 'weekly', l: 'Weekly 1:1 check-in' },
  { id: 'monthly', l: 'Monthly career 1:1' },
  { id: 'quarterly', l: 'Quarterly impact check' },
  { id: 'review', l: 'Mid-year / annual review reflection' },
  { id: 'upward', l: 'Upward 1:1 with my manager' }
];
const LIST_KEYS = [
  { id: 'values', l: 'Values / culture attributes' },
  { id: 'impactCircles', l: 'Types of impact' },
  { id: 'impactCats', l: 'Impact categories' },
  { id: 'competencies', l: 'Development competencies' },
  { id: 'pulseDims', l: 'Pulse questions (rated 1–5)' },
  { id: 'ratingScale', l: 'Calibration rating scale (manager only)' },
  { id: 'corePriorities', l: 'Default core priorities for new people' }
];

const GENERIC = {
  discovery: [
    'What is working well in this team that we must protect?',
    'What is the biggest daily friction or time-waster for you?',
    'Which customers, queues or escalations worry you most right now?',
    'Where is knowledge held by only one person (single points of failure)?',
    'What are you most proud of from the last 6–12 months?',
    'Where do you want to be in 12–24 months?',
    'How do you prefer to receive feedback and recognition?',
    'What do you need from me as your manager — and what should I avoid?',
    'What should I not change in my first 30 days?',
    'What gives you energy at work — and what drains it?',
    'Anything else I should know (context, constraints, ideas)?'
  ],
  weekly: [
    'What is taking more energy than it should right now?',
    'Is anything unclear about priorities or expectations?',
    'What is one thing I could do this week to make your work easier?'
  ],
  monthly: [
    'Which strength would you like to use more in your work?',
    'What have you learned this month, and where will you apply it?',
    'Which development milestone or certification is next, and what support do you need?',
    'Which stretch assignment would prepare you for your next career step?',
    'Is your impact visible to the right people? Where should we create visibility?',
    'What would make you want to stay and grow here for the next two years?'
  ],
  quarterly: [
    'Which results this quarter had the biggest impact on customers, the business or the team?',
    'How did you help others succeed?',
    'Where did you build on someone else’s work instead of starting from scratch?',
    'Which setback taught you something, and how did you apply it?',
    'Which rubric gaps should we close before the next review window?'
  ],
  review: [
    'What were your most important results this period, and how did you achieve them?',
    'How did you contribute to the success of others and of the team?',
    'What did you learn from setbacks, and what would you do differently?',
    'Which goals or priorities did you complete, and which carry forward?',
    'What are your goals and development focus for the next period?',
    'What support do you need from your manager?'
  ],
  upward: [
    'My top 3 wins and the metric trend behind them — which should we amplify?',
    'Which risk in my area concerns you most, and what am I missing?',
    'Which decision, approval or air cover do I need from you?',
    'What is changing in the wider organisation that my team should prepare for?',
    'What should I keep doing — and do differently — as a manager?'
  ],
  perspectives: {
    eng: [
      { id: 'peer', name: 'Peer / cross-functional partner', dims: ['Responsiveness', 'Collaboration during escalations', 'Scoping realism', 'Handoff quality'] },
      { id: 'cust', name: 'Customer / stakeholder', dims: ['Communication clarity during incidents', 'Business-impact awareness', 'Proactive follow-through'] },
      { id: 'mgr', name: 'Manager calibration', dims: ['Strategic alignment', 'Team stability', 'Delivery reliability', 'Talent development'] },
      { id: 'self', name: 'Self-reflection', dims: [] }
    ],
    mgr: [
      { id: 'dr', name: 'Direct report (upward)', dims: ['Psychological safety', 'Blocker removal', 'Clarity of expectations', 'Fairness in workload / on-call', 'Career advocacy'] },
      { id: 'peer', name: 'Peer / cross-functional partner', dims: ['Responsiveness', 'Collaboration during escalations', 'Scoping realism', 'Handoff quality'] },
      { id: 'cust', name: 'Customer / stakeholder', dims: ['Communication clarity during incidents', 'Business-impact awareness', 'Proactive follow-through'] },
      { id: 'boss', name: 'My manager (calibration)', dims: ['Strategic alignment', 'Team stability', 'Delivery reliability', 'Talent development outcomes'] }
    ]
  },
  fbPrompts: { keep: 'Strengths — keep doing', change: 'Development — start / change' },
  values: ['Customer focus', 'Ownership', 'Collaboration', 'Learning & growth', 'Integrity'],
  impactCircles: ['Own results', 'Helping others succeed', 'Building on others’ work'],
  impactCats: ['Customer impact', 'Technical depth', 'Incident & escalation', 'Knowledge sharing', 'Process & automation', 'Collaboration & influence', 'Mentoring & leadership'],
  competencies: ['Technical depth', 'Customer & incident leadership', 'Collaboration & influence', 'Process & automation', 'Knowledge sharing', 'Leadership & mentoring', 'Business acumen', 'AI fluency'],
  pulseDims: ['Motivated', 'Clear on priorities', 'Supported by the team'],
  pulseLabel: 'Pulse',
  ratingScale: ['Exceptional', 'Exceeds expectations', 'Meets expectations', 'Partially meets expectations', 'Does not meet expectations'],
  corePriorities: []
};

/* metric: [name, unit, better, default target, [target per tier, lowest first], description] */
const PRESETS = {
  microsoft: {
    name: 'Microsoft — Connects · three circles of impact · Model, Coach, Care',
    short: 'Microsoft',
    desc: 'Connect-style reflections built on the three circles of impact, the culture attributes (growth mindset, customer obsessed, diverse and inclusive, One Microsoft, making a difference), manager expectations Model · Coach · Care, a thriving pulse (energized, empowered, meaningful work), level bands L59–L67, a July fiscal year and support KPIs. Based on publicly described practices — align details with your HR guidance.',
    terms: { person: 'Engineer', people: '', level: 'Level', levels: '' },
    calendar: { periodMode: 'fiscal', fyStart: 7, fyNaming: 'end' },
    skills: [
      ['Exchange Online mail flow', 'Technical'], ['Hybrid & migrations', 'Technical'], ['Outlook client', 'Technical'],
      ['Identity & authentication', 'Technical'], ['Purview compliance & eDiscovery', 'Technical'], ['PowerShell & automation', 'Technical'],
      ['DNS, networking & connectivity', 'Technical'], ['Teams & M365 integration', 'Technical'],
      ['Incident command', 'Functional'], ['Customer communication', 'Functional'], ['RCA writing', 'Functional'],
      ['Pre-sales scoping', 'Functional'], ['Mentoring & coaching', 'Functional'], ['Queue & handover management', 'Functional']
    ],
    metrics: [
      ['Initial response within SLA', '%', 'higher', 95, [93, 95, 97, 97], 'Unified support targets: Sev A < 1 h, Sev B < 2 h, Sev C < 4 h'],
      ['Customer satisfaction (CSAT, 1–5)', 'score', 'higher', 4.5, [4.4, 4.5, 4.6, 4.6], 'Average survey score for closed cases'],
      ['Days to close (median)', 'days', 'lower', 10, [10, 10, 12, 14], 'Senior levels carry more complex cases, so targets allow for complexity'],
      ['Cases closed per working day', '#', 'higher', 0.9, [0.8, 1, 0.8, 0.6], 'Throughput — read together with complexity and quality'],
      ['Idle cases (no action ≥ 5 days)', '#', 'lower', 1, [1, 1, 1, 1], 'Open cases with no update for five days or more'],
      ['Reopen rate', '%', 'lower', 5, [6, 5, 4, 4], 'Closed cases reopened within 30 days'],
      ['Case quality review score', '%', 'higher', 90, [85, 90, 92, 95], 'Internal quality review of case notes, troubleshooting and communication'],
      ['Knowledge contributions (KB, runbooks, wiki)', '#', 'higher', 2, [1, 2, 3, 4], 'Contributes to others’ success: reusable content per quarter'],
      ['Security & compliance checks passed', '%', 'higher', 100, [100, 100, 100, 100], 'Security core priority: data handling and access reviews'],
      ['Mentoring & swarming hours (per quarter)', 'hrs', 'higher', 4, [0, 4, 8, 12], 'Time invested in other engineers’ success']
    ],
    tiers: [
      ['L59–60 · Early career', [
        'Individual impact: resolves standard cases end to end within SLA, with clear notes and customer updates',
        'Builds on others’ work: uses KBs, runbooks and expert guidance first, and escalates early with complete diagnostics',
        'Contributes to others: shares what was learned in team channels and swarms when asked',
        'Growth mindset: asks for feedback, learns from setbacks and completes planned learning',
        'Security: handles customer data and access by the book, every time']],
      ['L61–62 · Experienced', [
        'Individual impact: owns complex cases independently and keeps customers ahead of the issue',
        'Contributes to others: reviews peers’ cases, pairs with newer engineers and keeps runbooks current',
        'Builds on others’ work: partners with adjacent teams and engineering through clean, well-documented handoffs',
        'Customer obsessed: understands each customer’s business impact and communicates in their terms',
        'Growth mindset: picks up a new technology area and becomes a backup owner for it']],
      ['L63–64 · Senior', [
        'Individual impact: leads critical incidents and escalations with calm, clear customer communication',
        'Contributes to others: mentors engineers to independence and grows a backup for every area they own',
        'One Microsoft: drives fixes with product engineering and reuses solutions across teams',
        'Improves the system: turns recurring issues into RCAs, product fixes, automation or shift-left content',
        'Security & quality: sets the standard for secure handling and case quality on the team']],
      ['L65–67 · Principal', [
        'Sets technical direction for a product area across teams or regions',
        'Multiplies impact: builds bench strength and successors, and coaches senior engineers',
        'Shapes the product: brings the voice of the customer to engineering and influences roadmaps with data',
        'Leads strategic customer and pre-sales scoping work with business-level outcomes',
        'Represents the team in cross-organisation forums and grows the community of practice']]
    ],
    qbank: {
      discovery: GENERIC.discovery,
      weekly: [
        'Energized: what gave you energy this week, and what drained it?',
        'Empowered: do you have the access, tools and decisions you need to do your work?',
        'Meaningful: which part of your work felt most meaningful — and which least?'
      ],
      monthly: [
        'Which strength would you like to apply more at work?',
        'When do you feel most motivated and energized?',
        'When do you lose motivation or energy?',
        'Career: where do you want to grow next, and what experience would get you there?',
        'Recognition: is your impact visible to the right people?',
        'Opportunities and alignment: which stretch work or learning would help most, and are your core priorities still the right ones?'
      ],
      quarterly: [
        'Individual impact: which results moved team, business or customer outcomes?',
        'Contribution to others: how did you help others succeed?',
        'Building on others: which results built on the work, ideas or effort of others?',
        'Growth mindset: what could you have done differently, and how will you apply the learning?',
        'Which rubric gaps for the next level should we close before the next Connect?'
      ],
      review: [
        'Reflect on impact: summarize your results across the three circles of impact.',
        'Growth mindset: when could you have done something differently, and how will you apply what you learned?',
        'Core priorities: how did you deliver against each one, including security?',
        'Look ahead: what are your core priorities and goals for the next period?',
        'Opportunities for growth: which strengths will you apply, and what will you develop?',
        'Conversation topics: career, recognition, opportunities and alignment.'
      ],
      upward: [
        'Top 3 wins and the KPI trend behind them — what should we amplify?',
        'Risks with my proposed mitigation — what am I missing?',
        'Decisions, approvals or air cover I need from you.',
        'Commercial and stakeholder signals my team is seeing.',
        'Model · Coach · Care: what should I keep doing and re-think as a manager?'
      ]
    },
    perspectives: {
      eng: [
        { id: 'peer', name: 'Peer / partner', dims: ['Customer obsessed', 'One Microsoft — collaborates across boundaries', 'Growth mindset — seeks and applies feedback', 'Reliable handoffs and follow-through'] },
        { id: 'cust', name: 'Customer / stakeholder', dims: ['Clear communication during incidents', 'Understands business impact', 'Proactive follow-through', 'Builds trust'] },
        { id: 'mgr', name: 'Manager calibration', dims: ['Individual impact', 'Contribution to others’ success', 'Building on others’ work', 'Growth mindset', 'Security & quality'] },
        { id: 'self', name: 'Self-reflection', dims: [] }
      ],
      mgr: [
        { id: 'dr', name: 'Direct report (upward)', dims: ['Model — lives the culture and values', 'Coach — clear objectives and regular feedback', 'Coach — removes blockers and enables success across boundaries', 'Care — invests in my growth and career', 'Care — wellbeing and fair workload / on-call', 'Creates clarity', 'Generates energy', 'Delivers success'] },
        { id: 'peer', name: 'Peer / cross-functional partner', dims: ['Responsiveness', 'One Microsoft — collaborates across boundaries', 'Scoping realism', 'Handoff quality'] },
        { id: 'cust', name: 'Customer / stakeholder', dims: ['Communication clarity during incidents', 'Business-impact awareness', 'Proactive follow-through'] },
        { id: 'boss', name: 'My manager (calibration)', dims: ['Strategic alignment', 'Team stability and thriving', 'Delivery reliability', 'Talent development outcomes'] }
      ]
    },
    fbPrompts: { keep: 'Keep doing — what they do really well', change: 'Re-think — what to do differently, with an example' },
    values: ['Growth mindset', 'Customer obsessed', 'Diverse and inclusive', 'One Microsoft', 'Making a difference'],
    impactCircles: ['Individual accomplishments', 'Contributions to others’ success', 'Results built on others’ work'],
    impactCats: ['Customer impact', 'Technical depth', 'Incident & escalation', 'Knowledge sharing', 'Process & automation', 'Collaboration & influence', 'Mentoring & leadership', 'Security & compliance'],
    competencies: ['Technical depth', 'Customer obsession', 'Collaboration across boundaries', 'Growth mindset & learning', 'Coaching & leadership', 'Security & compliance', 'AI fluency', 'Process & automation'],
    pulseDims: ['Energized', 'Empowered', 'Meaningful work'],
    pulseLabel: 'Thriving',
    ratingScale: ['Exceptional impact', 'Successful impact', 'Slightly lower impact than expected', 'Lower impact than expected'],
    corePriorities: ['Security — protect customers and data in every case, change and tool', 'Customer & business impact — results customers feel']
  },
  support: {
    name: 'Technical support & services',
    short: 'Support & services',
    desc: 'Industry-standard support KPIs (SLA, CSAT, first-contact resolution, time to resolve, backlog age, reopen rate, quality), a technical and functional skill catalogue, and an Engineer → Senior → Principal tier ladder. Calendar quarters.',
    terms: { person: 'Engineer', people: '', level: 'Tier', levels: '' },
    calendar: { periodMode: 'calendar', fyStart: 1, fyNaming: 'end' },
    skills: [
      ['Product troubleshooting — core', 'Technical'], ['Product troubleshooting — advanced', 'Technical'], ['Networking & connectivity', 'Technical'],
      ['Identity & access', 'Technical'], ['Scripting & automation', 'Technical'], ['Logs, monitoring & diagnostics', 'Technical'],
      ['Cloud platform fundamentals', 'Technical'], ['Security & compliance', 'Technical'],
      ['Incident command', 'Functional'], ['Customer communication', 'Functional'], ['RCA writing', 'Functional'],
      ['Pre-sales scoping', 'Functional'], ['Mentoring & coaching', 'Functional'], ['Queue & handover management', 'Functional']
    ],
    metrics: [
      ['SLA attainment (7-day)', '%', 'higher', 90, [88, 92, 95], 'Cases meeting response and update SLAs'],
      ['Customer satisfaction', '%', 'higher', 85, [], 'Share of satisfied survey responses'],
      ['First-contact resolution', '%', 'higher', 60, [55, 60, 60], 'Solved without a transfer or a second contact'],
      ['Mean time to resolve (days)', 'days', 'lower', 5, [5, 6, 8], 'Senior tiers carry more complex cases'],
      ['Reopen rate', '%', 'lower', 5, [], 'Closed cases reopened within 30 days'],
      ['Aging backlog (> 5 days)', '#', 'lower', 2, [], 'Open cases older than five days'],
      ['Ticket hygiene', '%', 'higher', 90, [], 'Sampled tickets with complete notes and next steps'],
      ['KB / runbook contributions', '#', 'higher', 2, [2, 3, 4], 'Reusable knowledge per quarter'],
      ['Blameless RCAs completed', '#', 'higher', 1, [0, 1, 2], 'Per quarter']
    ],
    tiers: [
      ['Engineer', ['Resolves standard cases independently within SLA', 'Writes clear case notes and customer updates', 'Escalates early with complete diagnostics', 'Contributes to the knowledge base']],
      ['Senior Engineer', ['Owns complex and critical cases end to end', 'Leads incident bridges with clear customer communication', 'Mentors at least one engineer', 'Improves a team process or tool with measurable impact', 'Trusted partner for Sales, BD and product teams']],
      ['Principal Engineer', ['Sets technical direction for a product area', 'Drives systemic fixes from RCAs (product or process change)', 'Leads pre-sales scoping and strategic account work', 'Builds bench strength: grows backups and successors', 'Represents the team in cross-region forums']]
    ]
  },
  software: {
    name: 'Software engineering',
    short: 'Software engineering',
    desc: 'Delivery and reliability metrics inspired by DORA (lead time, change failure rate, time to restore), code review and quality signals, an Engineer I → Principal level ladder and an engineering skill catalogue. Calendar quarters.',
    terms: { person: 'Engineer', people: '', level: 'Level', levels: '' },
    calendar: { periodMode: 'calendar', fyStart: 1, fyNaming: 'end' },
    skills: [
      ['Primary language & frameworks', 'Technical'], ['System design & architecture', 'Technical'], ['Testing & quality', 'Technical'],
      ['CI/CD & release', 'Technical'], ['Cloud & infrastructure', 'Technical'], ['Observability & on-call', 'Technical'],
      ['Security engineering', 'Technical'], ['Data & storage', 'Technical'], ['Performance & scalability', 'Technical'],
      ['Code review', 'Functional'], ['Technical writing', 'Functional'], ['Incident command', 'Functional'],
      ['Mentoring & coaching', 'Functional'], ['Product & customer sense', 'Functional']
    ],
    metrics: [
      ['Planned work delivered', '%', 'higher', 85, [80, 85, 85, 85, 85], 'Sprint or milestone commitments met'],
      ['Lead time for changes', 'days', 'lower', 3, [], 'Commit to production'],
      ['Change failure rate', '%', 'lower', 10, [], 'Deployments causing an incident or rollback'],
      ['Time to restore service', 'hrs', 'lower', 4, [], 'For incidents you own'],
      ['Code review turnaround', 'hrs', 'lower', 24, [], 'First review on a teammate’s pull request'],
      ['Escaped defects (per quarter)', '#', 'lower', 2, [], 'Bugs found in production'],
      ['Design docs & knowledge contributions', '#', 'higher', 1, [0, 1, 2, 3, 3], 'Per quarter'],
      ['Mentoring & pairing hours (per quarter)', 'hrs', 'higher', 4, [0, 2, 6, 10, 12], 'Time invested in others’ growth']
    ],
    tiers: [
      ['Engineer I', ['Delivers well-scoped tasks with guidance and good test coverage', 'Gives clear code reviews and responds to feedback quickly', 'Learns the codebase, tools and on-call basics', 'Raises risks and blockers early']],
      ['Engineer II', ['Owns features end to end with little guidance', 'Designs components with sound trade-offs and tests', 'Takes a full on-call rotation and resolves incidents', 'Reviews peers’ code thoughtfully and helps newer engineers']],
      ['Senior Engineer', ['Leads projects across several components or a team', 'Raises the quality bar: design reviews, testing strategy, operability', 'Mentors engineers and grows backups for critical areas', 'Partners with product and other teams to shape the roadmap']],
      ['Staff Engineer', ['Sets technical direction across teams', 'Solves ambiguous, cross-team problems with lasting architectures', 'Multiplies others through standards, tools and coaching seniors', 'Influences priorities with data and clear writing']],
      ['Principal Engineer', ['Shapes strategy for a product area or the organisation', 'Recognised authority inside and outside the company', 'Builds bench strength and successors at senior levels', 'Drives business outcomes through technology bets']]
    ],
    impactCats: ['Delivery', 'Quality & reliability', 'Architecture & design', 'Incident response', 'Developer productivity', 'Knowledge sharing', 'Mentoring & leadership', 'Customer impact'],
    competencies: ['Technical depth', 'System design', 'Delivery & execution', 'Quality & operability', 'Collaboration & influence', 'Mentoring & leadership', 'Product sense', 'AI fluency']
  },
  general: {
    name: 'Any team (general)',
    short: 'Any team',
    desc: 'Neutral wording (“team member”, “level”), goal, quality, turnaround and stakeholder-satisfaction metrics, an Associate → Principal ladder and general professional skills. Works for operations, sales, HR, finance and project teams. Calendar quarters.',
    terms: { person: 'Team member', people: '', level: 'Level', levels: '' },
    calendar: { periodMode: 'calendar', fyStart: 1, fyNaming: 'end' },
    skills: [
      ['Domain expertise', 'Technical'], ['Tools & systems', 'Technical'], ['Data analysis & reporting', 'Technical'], ['Process & quality standards', 'Technical'],
      ['Planning & prioritisation', 'Functional'], ['Written communication', 'Functional'], ['Presenting & storytelling', 'Functional'],
      ['Stakeholder management', 'Functional'], ['Project management', 'Functional'], ['Customer focus', 'Functional'],
      ['Coaching & mentoring', 'Functional'], ['Change management', 'Functional']
    ],
    metrics: [
      ['Goals delivered on time', '%', 'higher', 85, [], 'Agreed goals or milestones met'],
      ['Quality / accuracy', '%', 'higher', 95, [], 'Work accepted without rework'],
      ['Stakeholder satisfaction (1–5)', 'score', 'higher', 4.3, [], 'Survey or feedback score'],
      ['Turnaround time', 'days', 'lower', 5, [], 'Request to completion'],
      ['Improvements delivered', '#', 'higher', 1, [0, 1, 2, 3, 3], 'Process or service improvements per quarter'],
      ['Knowledge contributions', '#', 'higher', 1, [1, 1, 2, 3, 3], 'Guides, templates or training per quarter'],
      ['Mentoring hours (per quarter)', 'hrs', 'higher', 2, [0, 2, 4, 6, 8], 'Time invested in others’ growth']
    ],
    tiers: [
      ['Associate', ['Delivers assigned work accurately and on time with guidance', 'Communicates progress and asks for help early', 'Learns the tools, processes and standards of the role', 'Acts on feedback quickly']],
      ['Professional', ['Owns their area of work end to end with little guidance', 'Solves routine problems independently and improves own processes', 'Builds good working relationships with stakeholders', 'Shares knowledge with the team']],
      ['Senior', ['Handles complex or sensitive work and sets quality standards', 'Leads small projects or improvements with measurable results', 'Coaches newer colleagues and acts as a backup for critical tasks', 'Represents the team with stakeholders']],
      ['Lead', ['Plans and coordinates work across the team', 'Drives improvements that change how the team works', 'Develops people and grows successors', 'Influences decisions beyond the team with data and clear writing']],
      ['Principal', ['Shapes strategy for a function or service', 'Recognised expert across the organisation', 'Builds bench strength at senior levels', 'Delivers business outcomes across teams']]
    ],
    perspectives: {
      eng: [
        { id: 'peer', name: 'Peer / cross-functional partner', dims: ['Responsiveness', 'Collaboration', 'Quality of work', 'Reliable handoffs'] },
        { id: 'cust', name: 'Customer / stakeholder', dims: ['Clear communication', 'Understands business needs', 'Proactive follow-through'] },
        { id: 'mgr', name: 'Manager calibration', dims: ['Strategic alignment', 'Reliability', 'Quality', 'Growth'] },
        { id: 'self', name: 'Self-reflection', dims: [] }
      ],
      mgr: [
        { id: 'dr', name: 'Direct report (upward)', dims: ['Psychological safety', 'Removes blockers', 'Clarity of expectations', 'Fair workload', 'Career advocacy'] },
        { id: 'peer', name: 'Peer / cross-functional partner', dims: ['Responsiveness', 'Collaboration', 'Realistic commitments', 'Reliable handoffs'] },
        { id: 'cust', name: 'Customer / stakeholder', dims: ['Clear communication', 'Understands business needs', 'Proactive follow-through'] },
        { id: 'boss', name: 'My manager (calibration)', dims: ['Strategic alignment', 'Team stability', 'Delivery reliability', 'Talent development outcomes'] }
      ]
    },
    impactCats: ['Results', 'Quality', 'Customer / stakeholder', 'Process improvement', 'Knowledge sharing', 'Collaboration', 'Leadership'],
    competencies: ['Job expertise', 'Planning & execution', 'Communication', 'Collaboration & influence', 'Problem solving', 'Leadership & coaching', 'Customer focus', 'AI fluency']
  }
};
const PRESET_ORDER = ['microsoft', 'support', 'software', 'general'];

/* Build settings-shaped content for a preset. fresh=true gives stable ids (t1, t1c1, sk1, m1). */
function presetSettings(id, fresh) {
  const P = PRESETS[id] || PRESETS.support;
  const q = P.qbank || {};
  const qbank = {};
  QBANK_TYPES.forEach(t => { qbank[t.id] = (q[t.id] || GENERIC[t.id]).slice(); });
  const tiers = P.tiers.map((t, i) => {
    const tid = 't' + (i + 1);
    return { id: tid, name: t[0], rubric: t[1].map((r, j) => ({ id: tid + 'c' + (fresh ? (j + 1) : uid('')), text: r })) };
  });
  const metrics = P.metrics.map((m, i) => {
    const tt = {};
    (m[4] || []).forEach((v, k) => { if (tiers[k] && v != null) tt[tiers[k].id] = v; });
    return { id: fresh ? 'm' + (i + 1) : uid('m'), name: m[0], unit: m[1], better: m[2], target: m[3], tiers: tt, desc: m[5] || '' };
  });
  const skills = P.skills.map((k, i) => ({ id: fresh ? 'sk' + (i + 1) : uid('sk'), name: k[0], cat: k[1] }));
  const pick = k => clone(P[k] != null ? P[k] : GENERIC[k]);
  return {
    framework: id, basePreset: id, terms: clone(P.terms), periodMode: P.calendar.periodMode, fyStart: P.calendar.fyStart, fyNaming: P.calendar.fyNaming,
    skills, metrics, tiers, qbank,
    perspectives: pick('perspectives'), fbPrompts: pick('fbPrompts'), values: pick('values'), impactCircles: pick('impactCircles'),
    impactCats: pick('impactCats'), competencies: pick('competencies'), pulseDims: pick('pulseDims'), pulseLabel: pick('pulseLabel'),
    ratingScale: pick('ratingScale'), corePriorities: pick('corePriorities')
  };
}
/* Apply chosen parts of a preset to the live settings, keeping records linked:
   skills and metrics with the same name keep their id; tiers map by position (lowest first). */
function applyPreset(id, parts) {
  const st = S.settings;
  const fresh = !S.engineers.length;
  const P = presetSettings(id, fresh);
  const has = p => parts.indexOf(p) >= 0;
  if (has('terms')) { st.terms = P.terms; st.periodMode = P.periodMode; st.fyStart = P.fyStart; st.fyNaming = P.fyNaming; }
  if (has('tiers')) st.tiers = P.tiers;
  if (has('skills')) {
    const byName = new Map(st.skills.map(k => [k.name.toLowerCase(), k.id]));
    st.skills = P.skills.map(k => Object.assign(k, { id: byName.get(k.name.toLowerCase()) || k.id }));
  }
  if (has('metrics')) {
    const byName = new Map(st.metrics.map(m => [m.name.toLowerCase(), m.id]));
    const map = {}; P.tiers.forEach((t, i) => { if (st.tiers[i]) map[t.id] = st.tiers[i].id; });
    st.metrics = P.metrics.map(m => {
      const tt = {}; Object.keys(m.tiers).forEach(k => { if (map[k]) tt[map[k]] = m.tiers[k]; });
      return Object.assign(m, { id: byName.get(m.name.toLowerCase()) || m.id, tiers: tt });
    });
  }
  if (has('questions')) st.qbank = P.qbank;
  if (has('feedback')) { st.perspectives = P.perspectives; st.fbPrompts = P.fbPrompts; }
  if (has('culture')) ['values', 'impactCircles', 'impactCats', 'competencies', 'pulseDims', 'pulseLabel', 'ratingScale', 'corePriorities'].forEach(k => { st[k] = P[k]; });
  st.basePreset = id;
  if (parts.length === FRAMEWORK_PARTS.length) st.framework = id;
  else if (st.framework !== id) st.framework = 'custom';
  setTerms(st);
}
function frameworkName(id) { return id && PRESETS[id] ? PRESETS[id].name : 'Custom (edited)'; }

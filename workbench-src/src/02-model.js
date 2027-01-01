/* =====================================================================
   Model — options, record schemas, defaults, lifecycle, computations
   ===================================================================== */
const OPT = {
  energy: ['Light', 'Balanced', 'Heavy'],
  fatigue: ['None', 'Some', 'High'],
  blockerType: ['Permissions', 'Vendor delay', 'Cross-team dependency', 'Scope creep', 'Tooling', 'Other'],
  blockerStatus: ['Open', 'In progress', 'Cleared'],
  yesNo: ['Yes', 'No'],
  owner: ['Engineer', 'Manager', 'Both', 'Other'],
  actionStatus: ['Open', 'Done', 'Dropped'],
  fbDir: ['Manager → Engineer', 'Engineer → Manager'],
  fbKind: ['Reinforcing', 'Redirecting'],
  rubricStatus: ['Not yet', 'Partially', 'Meets', 'Exceeds'],
  readiness: ['Not yet', 'Developing', 'Ready next cycle', 'Ready now'],
  idpArea: ['Technical depth', 'Customer & incident leadership', 'Collaboration & influence', 'Process & automation', 'Knowledge sharing', 'Leadership & mentoring', 'Business acumen'],
  goalStatus: ['Not started', 'In progress', 'Done', 'Paused'],
  certStatus: ['Planned', 'Studying', 'Booked', 'Passed', 'Paused'],
  stretchKind: ['Complex account', 'Pre-sales scoping', 'Incident command', 'Mentoring', 'Project lead', 'Other'],
  stretchStatus: ['Planned', 'Active', 'Completed'],
  impactCat: ['Customer impact', 'Technical depth', 'Incident & escalation', 'Knowledge sharing', 'Process & automation', 'Collaboration & influence', 'Mentoring & leadership'],
  impactSource: ['Manager observation', 'Self-reported', 'Peer kudos', 'Customer kudos', 'Metric'],
  engStatus: ['Active', 'On leave', 'Moved on'],
  packet: ['Not started', 'Drafting', 'Submitted', 'Approved', 'Deferred'],
  privCat: ['Retention signal', 'Flight risk', 'Succession', 'Compensation', 'Calibration', 'Wellbeing', 'Other'],
  lmh: ['Low', 'Medium', 'High'],
  succession: ['Ready now', 'Ready in 1–2 years', 'Not a successor yet'],
  upType: ['Weekly sync', 'Biweekly sync', 'Quarterly business & talent review', 'Skip-level', 'Stakeholder / commercial review'],
  riskType: ['Fragile account', 'Capacity bottleneck', 'Retention risk', 'Delivery risk', 'Other'],
  askStatus: ['Raised', 'Pending', 'Agreed', 'Declined'],
  cycleType: ['Mid-year pulse', 'Annual review'],
  cycleStatus: ['Planned', 'Collecting', 'Synthesized', 'Shared'],
  commitStatus: ['Not started', 'On track', 'Needs attention', 'Done'],
  reviewType: ['Mid-year calibration', 'Annual review'],
  shadow: ['Not started', 'Shadowing', 'Runbook ready', 'Drill passed'],
  saveType: ['Runbook', 'Shift-left triage', 'Automation', 'Process change'],
  skillCat: ['Technical', 'Functional'],
  better: ['higher', 'lower'],
  units: ['%', '#', 'hrs', 'days', 'score']
};
const LEVELS = [
  { v: 0, l: '0 · No exposure' },
  { v: 1, l: '1 · Learning — needs support' },
  { v: 2, l: '2 · Independent' },
  { v: 3, l: '3 · Expert — can teach' }
];

/* ------------------------------ dynamic option helpers ------------------------------ */
function setList(key) { return () => (S && S.settings[key] || []).slice(); }
function tierOptions() { return S.settings.tiers.map(t => ({ v: t.id, l: t.name })); }
function tierOptionsNone() { return [{ v: '', l: '— none —' }].concat(tierOptions()); }
function engineerOptions() { return [{ v: '', l: '— select —' }].concat(activeEngineers().map(e => ({ v: e.id, l: e.name }))); }
function criterionOptions(rec, ctx) {
  const e = ctx && ctx.eng;
  const tier = tierById(e && (e.targetTier || e.tier));
  return [{ v: '', l: '— none —' }].concat((tier ? tier.rubric : []).map(c => ({ v: c.id, l: c.text })));
}

/* ------------------------------ shared field definitions ------------------------------ */
const F = {
  date: { k: 'date', l: 'Date', t: 'date', req: true },
  agendaShared: { k: 'agendaShared', l: 'Two-way agenda updated 24 hours before', t: 'check' },
  engAgenda: { k: 'engAgenda', l: 'Engineer’s agenda items', t: 'textarea', rows: 3, ph: 'Added by the engineer before the session' },
  mgrAgenda: { k: 'mgrAgenda', l: 'My agenda items', t: 'textarea', rows: 3 },
  actions: {
    k: 'actions', l: 'Action items', t: 'rows', add: 'Add action',
    cols: [{ k: 'text', l: 'Action', t: 'text', w: 4 }, { k: 'owner', l: 'Owner', t: 'select', o: OPT.owner, w: 1.4 }, { k: 'due', l: 'Due', t: 'date', w: 1.7 }, { k: 'status', l: 'Status', t: 'select', o: OPT.actionStatus, w: 1.3 }]
  },
  notes: { k: 'notes', l: 'Shared notes', t: 'textarea', rows: 4, w: 2 },
  risks: {
    k: 'risks', l: 'Risks & escalations', t: 'rows', add: 'Add risk',
    cols: [{ k: 'risk', l: 'Risk', t: 'text', w: 3 }, { k: 'type', l: 'Type', t: 'select', o: OPT.riskType, w: 1.8 }, { k: 'impact', l: 'Impact', t: 'select', o: OPT.lmh, w: 1.1 }, { k: 'mitigation', l: 'Proposed mitigation', t: 'text', w: 3 }]
  },
  asks: {
    k: 'asks', l: 'Decisions & air cover needed', t: 'rows', add: 'Add ask',
    cols: [{ k: 'ask', l: 'Decision, approval or resource needed', t: 'text', w: 4 }, { k: 'from', l: 'From', t: 'text', w: 1.6 }, { k: 'status', l: 'Status', t: 'select', o: OPT.askStatus, w: 1.3 }]
  },
  wins: {
    k: 'wins', l: 'Top 3 wins', t: 'rows', add: 'Add win',
    cols: [{ k: 'win', l: 'Win', t: 'text', w: 3 }, { k: 'metric', l: 'Metric / evidence', t: 'text', w: 2 }]
  }
};

/* ------------------------------ downward 1:1 session types ------------------------------ */
const SESSION_TYPES = {
  weekly: {
    label: 'Weekly 1:1', long: 'Weekly tactical & coaching 1:1', minutes: 30, cls: 'wk',
    banner: 'Pull ticket status asynchronously from the tracker. Use the live 30 minutes to unblock and coach.',
    sections: [
      { title: 'Before the session', fields: [F.date, F.agendaShared, F.engAgenda, F.mgrAgenda] },
      {
        title: 'Pulse & workload', time: '5 min', fields: [
          { k: 'topWin', l: 'Top win since the last 1:1', t: 'textarea', rows: 2, w: 2 },
          { k: 'energy', l: 'Energy / workload', t: 'chips', o: OPT.energy },
          { k: 'fatigue', l: 'On-call or shift fatigue', t: 'chips', o: OPT.fatigue },
          { k: 'fatigueNote', l: 'Workload note', t: 'text', w: 2, ph: 'e.g. three night shifts in a row — asked to swap the next rotation' },
          { k: 'pulse', t: 'pulse', w: 2 },
          { k: 'qa', t: 'qa', bank: 'weekly', w: 2 }]
      },
      {
        title: 'Blockers & escalations', time: '10 min', help: 'Permissions, vendor delays, cross-team dependencies and scope creep that need you to step in.', fields: [
          { k: 'blockers', t: 'rows', add: 'Add blocker', cols: [{ k: 'text', l: 'Blocker', t: 'text', w: 3.2 }, { k: 'type', l: 'Type', t: 'select', o: OPT.blockerType, w: 1.9 }, { k: 'needsMe', l: 'Needs me', t: 'select', o: OPT.yesNo, w: 1.1 }, { k: 'owner', l: 'Owner', t: 'text', w: 1.4 }, { k: 'status', l: 'Status', t: 'select', o: OPT.blockerStatus, w: 1.4 }] }]
      },
      {
        title: 'Runbooks & SPOF handoffs', time: '5 min', fields: [
          { k: 'kb', l: 'Knowledge base / runbook updates', t: 'textarea', rows: 2 },
          { k: 'shadowing', l: 'Backup shadowing progress', t: 'textarea', rows: 2 }]
      },
      {
        title: 'Feedback & action items', time: '10 min', help: 'Situation – Behavior – Impact. Specific, timely and in both directions.', fields: [
          { k: 'feedback', l: 'Feedback (SBI)', t: 'rows', add: 'Add feedback', cols: [{ k: 'dir', l: 'Direction', t: 'select', o: OPT.fbDir, w: 1.8 }, { k: 'kind', l: 'Type', t: 'select', o: OPT.fbKind, w: 1.4 }, { k: 'situation', l: 'Situation', t: 'text', w: 2 }, { k: 'behavior', l: 'Behavior', t: 'text', w: 2 }, { k: 'impact', l: 'Impact', t: 'text', w: 2 }] },
          F.actions]
      },
      { title: 'Notes', fields: [F.notes] }
    ]
  },
  monthly: {
    label: 'Monthly career 1:1', long: 'Monthly career & growth 1:1', minutes: 45, cls: 'mo',
    banner: 'Career time only — no ticket or task status in this session.',
    sections: [
      { title: 'Before the session', fields: [F.date, F.agendaShared, F.engAgenda, F.mgrAgenda] },
      { title: 'Career conversation', help: 'Questions come from Settings → Conversation questions. Note the answers in their words.', fields: [{ k: 'qa', t: 'qa', bank: 'monthly', w: 2 }] },
      { title: 'IDP milestones', fields: [{ k: '_idp', t: 'idpSnap', w: 2 }, { k: 'idpNotes', l: 'Milestone discussion', t: 'textarea', w: 2 }] },
      { title: 'Certifications & stretch assignments', fields: [{ k: 'certNotes', l: 'Certification progress', t: 'textarea' }, { k: 'stretchNotes', l: 'Stretch assignments', t: 'textarea' }] },
      { title: '360 commitments', help: 'Progress on the 2 Keep behaviors and 2 Action Commitments from the latest 360.', fields: [{ k: '_commit', t: 'commitSnap', w: 2 }, { k: 'commitNotes', l: 'Commitment progress', t: 'textarea', w: 2 }] },
      { title: 'Next steps', fields: [F.actions, F.notes] }
    ]
  },
  quarterly: {
    label: 'Quarterly check', long: 'Quarterly impact & promotion check', minutes: 45, cls: 'qt',
    banner: 'Review the running Promotion Evidence Doc against the next-tier rubric to close gaps early.',
    sections: [
      { title: 'Context', fields: [F.date, { k: 'period', l: 'Quarter', t: 'text' }, { k: 'targetTier', l: 'Rubric for tier', t: 'select', o: tierOptions, rerender: true }, { k: '_ev', l: 'Evidence logged', t: 'evCount' }] },
      { title: 'Impact reflection', fields: [{ k: 'qa', t: 'qa', bank: 'quarterly', w: 2 }] },
      { title: 'Rubric check', fields: [{ k: 'rubric', t: 'rubric', w: 2 }] },
      { title: 'Gaps & plan', fields: [{ k: 'gaps', l: 'Gaps to close before the review window', t: 'textarea', w: 2 }, F.actions] },
      { title: 'Readiness', fields: [{ k: 'readiness', l: 'Promotion readiness', t: 'chips', o: OPT.readiness, w: 2 }, F.notes] }
    ]
  },
  discovery: {
    label: 'Discovery 1:1', long: 'Discovery 1:1 (Days 1–14)', minutes: 45, cls: 'di',
    banner: 'Ask every direct report the same intake questions. Listen, shadow and learn — don’t change rules or workflows yet.',
    sections: [
      { title: 'Session', fields: [F.date, { k: 'minutes', l: 'Minutes', t: 'number' }] },
      { title: 'Uniform intake questions', fields: [{ k: 'qa', t: 'qa', bank: 'discovery', w: 2 }] },
      {
        title: 'What I heard', fields: [
          { k: 'friction', l: 'Daily friction points flagged', t: 'textarea', w: 2, help: 'One per line. Pick one visible fix as your Day 15–30 quick win.' },
          { k: 'protect', l: 'What must not change (yet)', t: 'textarea', w: 2 },
          F.notes]
      }
    ]
  },
  adhoc: {
    label: 'Check-in', long: 'Ad-hoc check-in', minutes: 15, cls: 'ah',
    sections: [{ title: 'Session', fields: [F.date, { k: 'topic', l: 'Topic', t: 'text' }, F.notes, F.actions] }]
  }
};
const SESSION_ORDER = ['weekly', 'monthly', 'quarterly', 'discovery', 'adhoc'];

/* ------------------------------ engineer records ------------------------------ */
const PROFILE_SECTIONS = [
  {
    title: 'Engineer', fields: [
      { k: 'name', l: 'Full name', t: 'text', req: true, rerenderOnChange: true },
      { k: 'alias', l: 'Alias / email', t: 'text' },
      { k: 'title', l: 'Role title', t: 'text' },
      { k: 'tier', l: 'Current tier', t: 'select', o: tierOptions },
      { k: 'group', l: 'Group / pod', t: 'text', ph: 'e.g. Mail flow pod — optional, used to filter long lists' },
      { k: 'startDate', l: 'Joined the team', t: 'date' },
      { k: 'location', l: 'Location / time zone', t: 'text' },
      { k: 'shift', l: 'Shift / on-call rotation', t: 'text' },
      { k: 'status', l: 'Status', t: 'chips', o: OPT.engStatus }]
  },
  {
    title: 'Focus & aspirations', fields: [
      { k: 'focus', l: 'Primary areas, products or accounts', t: 'textarea', w: 2 },
      { k: 'aspiration', l: 'Career aspiration (in their words)', t: 'textarea', w: 2 },
      { k: 'feedbackPref', l: 'How they like feedback and recognition', t: 'text', w: 2 }]
  },
  {
    title: 'Promotion track', fields: [
      { k: 'targetTier', l: 'Target tier', t: 'select', o: tierOptionsNone },
      { k: 'promoCycle', l: 'Target review cycle', t: 'text', ph: 'e.g. FY27 annual review' },
      { k: 'evidenceAudit', l: 'Evidence doc audited (90 days ahead)', t: 'date' },
      { k: 'packet', l: 'Promotion packet', t: 'select', o: OPT.packet }]
  },
  {
    title: 'Core priorities', help: 'The few outcomes that matter most this period — reviewed in monthly 1:1s and the review reflection.', fields: [{
      k: 'priorities', t: 'rows', add: 'Add priority', cols: [
        { k: 'text', l: 'Priority', t: 'text', w: 4 }, { k: 'measure', l: 'How success is measured', t: 'text', w: 3 },
        { k: 'status', l: 'Status', t: 'select', o: OPT.goalStatus, w: 1.6 }]
    }]
  }
];
const IDP_SECTIONS = [
  {
    title: 'Development goals', fields: [{
      k: 'goals', t: 'rows', add: 'Add goal', cols: [
        { k: 'title', l: 'Goal', t: 'text', w: 3 }, { k: 'area', l: 'Competency', t: 'select', o: setList('competencies'), w: 2.2 },
        { k: 'actions', l: 'Key actions', t: 'text', w: 3 }, { k: 'measure', l: 'Success measure', t: 'text', w: 2.4 },
        { k: 'due', l: 'Target', t: 'date', w: 1.7 }, { k: 'status', l: 'Status', t: 'select', o: OPT.goalStatus, w: 1.6 }, { k: 'progress', l: '%', t: 'number', w: 0.9 }]
    }]
  },
  {
    title: 'Certifications', fields: [{
      k: 'certs', t: 'rows', add: 'Add certification', cols: [
        { k: 'name', l: 'Certification', t: 'text', w: 3 }, { k: 'due', l: 'Target date', t: 'date', w: 1.7 },
        { k: 'status', l: 'Status', t: 'select', o: OPT.certStatus, w: 1.4 }, { k: 'done', l: 'Passed on', t: 'date', w: 1.7 }]
    }]
  },
  {
    title: 'Stretch assignments', help: 'Complex accounts, pre-sales scoping or incident command test next-level readiness.', fields: [{
      k: 'stretch', t: 'rows', add: 'Add stretch assignment', cols: [
        { k: 'title', l: 'Assignment', t: 'text', w: 3 }, { k: 'kind', l: 'Type', t: 'select', o: OPT.stretchKind, w: 1.9 },
        { k: 'start', l: 'Start', t: 'date', w: 1.7 }, { k: 'status', l: 'Status', t: 'select', o: OPT.stretchStatus, w: 1.3 }, { k: 'outcome', l: 'Outcome', t: 'text', w: 2.6 }]
    }]
  },
  {
    title: 'Plan status', fields: [
      { k: 'finalized', l: 'IDP finalized on', t: 'date', help: 'Target: finalized by Day 90.' },
      { k: 'reviewed', l: 'Last reviewed', t: 'date' },
      { k: 'notes', l: 'Notes', t: 'textarea', w: 2 }]
  }
];
const IMPACT_SECTIONS = [
  {
    title: 'Impact entry', fields: [
      { k: 'date', l: 'Date', t: 'date', req: true },
      { k: 'title', l: 'What was achieved', t: 'text', req: true },
      { k: 'circle', l: 'Type of impact', t: 'select', o: setList('impactCircles') },
      { k: 'category', l: 'Category', t: 'select', o: setList('impactCats') },
      { k: 'value', l: 'Value demonstrated', t: 'select', o: setList('values') },
      { k: 'source', l: 'Source', t: 'select', o: OPT.impactSource },
      { k: 'desc', l: 'Situation & action', t: 'textarea', w: 2 },
      { k: 'result', l: 'Measurable result', t: 'textarea', rows: 2, w: 2 },
      { k: 'evidence', l: 'Evidence link or reference', t: 'text', w: 2, ph: 'Case number, KB link, kudos email…' },
      { k: 'criterion', l: 'Rubric criterion it supports', t: 'select', o: criterionOptions, w: 2 }]
  }
];
const CYCLE_META = [
  { k: 'type', l: 'Cycle', t: 'chips', o: OPT.cycleType },
  { k: 'period', l: 'Period', t: 'text' },
  { k: 'opened', l: 'Opened on', t: 'date' },
  { k: 'status', l: 'Status', t: 'select', o: OPT.cycleStatus }
];
const SYNTH_FIELDS = [
  { k: 'themes', l: 'What we heard — key themes', t: 'textarea', w: 2, draft: 'themes' },
  { k: 'keep1', l: 'Keep behavior 1', t: 'text' }, { k: 'keep2', l: 'Keep behavior 2', t: 'text' },
  { k: 'c1', l: 'Action commitment 1', t: 'text' }, { k: 'c2', l: 'Action commitment 2', t: 'text' },
  { k: 'c1due', l: 'Commitment 1 due', t: 'date' }, { k: 'c2due', l: 'Commitment 2 due', t: 'date' },
  { k: 'c1status', l: 'Commitment 1 status', t: 'select', o: OPT.commitStatus }, { k: 'c2status', l: 'Commitment 2 status', t: 'select', o: OPT.commitStatus },
  { k: 'shared', l: 'Discussed / shared on', t: 'date' }
];
const REVIEW_SECTIONS = [
  { title: 'Review', fields: [{ k: 'type', l: 'Review type', t: 'chips', o: OPT.reviewType, w: 2 }, { k: 'period', l: 'Period', t: 'text' }, { k: 'date', l: 'Date', t: 'date', req: true }] },
  { title: 'Reflection', help: 'The engineer’s own reflection — questions from Settings → Conversation questions.', fields: [{ k: 'qa', t: 'qa', bank: 'review', w: 2 }] },
  {
    title: 'Evidence', help: 'Use “Draft from records” to pull the logged impact, scorecards and 360 synthesis — then edit in your own words.', fields: [
      { k: 'impact', l: 'Impact summary', t: 'textarea', rows: 5, w: 2, draft: 'impact' },
      { k: 'scorecard', l: 'Scorecard summary', t: 'textarea', rows: 4, w: 2, draft: 'scorecard' },
      { k: 'feedback', l: '360 summary', t: 'textarea', rows: 4, w: 2, draft: 'feedback' }]
  },
  {
    title: 'Assessment', fields: [
      { k: 'strengths', l: 'Strengths', t: 'textarea' }, { k: 'growth', l: 'Growth areas', t: 'textarea' },
      { k: 'idpAdjust', l: 'IDP adjustments', t: 'textarea' }, { k: 'readiness', l: 'Promotion readiness', t: 'chips', o: OPT.readiness },
      { k: 'priorities', l: 'Core priorities — delivered and next', t: 'textarea', w: 2, draft: 'priorities' },
      { k: 'values', l: 'Values in action', t: 'textarea', w: 2, draft: 'values' }]
  },
  { title: 'Next period', fields: [{ k: 'nextGoals', l: 'Goals for the next period', t: 'textarea', w: 2 }, { k: 'engComments', l: 'Engineer comments', t: 'textarea', w: 2 }, { k: 'shared', l: 'Shared with the engineer on', t: 'date' }] }
];
const PRIVATE_SECTIONS = [
  {
    title: 'Retention & succession', fields: [
      { k: 'flightRisk', l: 'Flight risk', t: 'chips', o: OPT.lmh },
      { k: 'succReady', l: 'Succession readiness', t: 'chips', o: OPT.succession },
      { k: 'succRole', l: 'Could step into', t: 'text', w: 2, ph: 'e.g. backup team lead, incident commander' },
      { k: 'retention', l: 'Retention plan', t: 'textarea', w: 2 }]
  },
  {
    title: 'Calibration & compensation', fields: [
      { k: 'rating', l: 'Proposed calibration rating', t: 'select', o: setList('ratingScale') },
      { k: 'comp', l: 'Compensation recommendation', t: 'text' },
      { k: 'calNotes', l: 'Calibration notes', t: 'textarea', w: 2 }]
  },
  {
    title: 'Private log', fields: [{
      k: 'log', t: 'rows', add: 'Add private note', cols: [
        { k: 'date', l: 'Date', t: 'date', w: 1.7 }, { k: 'cat', l: 'Category', t: 'select', o: OPT.privCat, w: 1.8 },
        { k: 'note', l: 'Note', t: 'text', w: 5 }, { k: 'follow', l: 'Follow-up', t: 'text', w: 2.4 }]
    }]
  }
];

/* ------------------------------ manager (upward & team) records ------------------------------ */
const README_SECTIONS = [
  { title: 'About this README', fields: [{ k: 'shared', l: 'Shared with the team on', t: 'date', help: 'Target: Days 15–30.' }, { k: 'version', l: 'Version', t: 'text' }] },
  {
    title: 'How I work', fields: [
      { k: 'about', l: 'About me', t: 'textarea', w: 2 }, { k: 'style', l: 'My working style', t: 'textarea', w: 2 },
      { k: 'comms', l: 'How to reach me & response times', t: 'textarea', w: 2 }, { k: 'oneonones', l: 'How I run 1:1s', t: 'textarea', w: 2 }]
  },
  {
    title: 'Norms', fields: [
      { k: 'escalation', l: 'Escalation norms — when and how to pull me in', t: 'textarea', w: 2 },
      { k: 'feedback', l: 'Feedback — how I give it and how I like to receive it', t: 'textarea', w: 2 },
      { k: 'decisions', l: 'How I make decisions', t: 'textarea', w: 2 }]
  },
  {
    title: 'Commitments', fields: [
      { k: 'expect', l: 'What I expect from you', t: 'textarea', w: 2 }, { k: 'commit', l: 'What you can expect from me', t: 'textarea', w: 2 },
      { k: 'quirks', l: 'Things that might be misread about me', t: 'textarea', w: 2 }]
  }
];
const UPWARD_SECTIONS = [
  { title: 'Session', fields: [{ k: 'type', l: 'Type', t: 'select', o: OPT.upType, rerender: true }, F.date, { k: 'with', l: 'With', t: 'text' }] },
  { title: 'Questions for my manager', fields: [{ k: 'qa', t: 'qa', bank: 'upward', w: 2 }] },
  { title: 'Top 3 wins & metrics', fields: [F.wins, { k: 'kpis', l: 'SLA / KPI trends', t: 'textarea', w: 2, draft: 'kpis' }] },
  { title: 'Risks & escalations', help: 'Fragile accounts, capacity bottlenecks or retention risks — always with your proposed mitigation.', fields: [F.risks] },
  { title: 'Decisions & air cover needed', help: 'Specific approvals, cross-department alignment or resource asks.', fields: [F.asks] },
  { title: 'Commercial & stakeholder signals', fields: [{ k: 'signals', l: 'Expansion opportunities, pre-sales trends, cross-team friction', t: 'textarea', w: 2 }] },
  { title: 'Upward feedback & next steps', fields: [{ k: 'support', l: 'How my manager can best support me', t: 'textarea', w: 2 }, F.actions, { k: 'notes', l: 'Notes', t: 'textarea', w: 2 }] }
];
const EXEC_TYPES = {
  day90: {
    label: 'Day-90 Executive Review', short: 'Day-90 review',
    sections: [
      { title: 'Review', fields: [F.date, { k: 'audience', l: 'Audience', t: 'text' }] },
      {
        title: 'The first 90 days', fields: [
          { k: 'summary', l: 'Executive summary (3 lines)', t: 'textarea', w: 2 },
          { k: 'learned', l: 'What I learned in Diagnose (Days 1–14)', t: 'textarea', w: 2, draft: 'learned' },
          { k: 'quickWin', l: 'Quick win delivered (Days 15–30)', t: 'textarea', w: 2, draft: 'quickwin' },
          { k: 'standardized', l: 'What we standardized (Days 31–60)', t: 'textarea', w: 2, draft: 'standardized' },
          { k: 'automated', l: 'Bottlenecks automated or standardized (Days 61–90)', t: 'textarea', w: 2 },
          { k: 'health', l: 'Team health & stability', t: 'textarea', w: 2, draft: 'health' }]
      },
      { title: 'Risks, asks & the next 90 days', fields: [F.risks, F.asks, { k: 'next90', l: 'Next 90 days — priorities', t: 'textarea', w: 2 }] }
    ]
  },
  qbr: {
    label: 'Quarterly Business & Talent Review', short: 'QBR',
    sections: [
      { title: 'Review', fields: [F.date, { k: 'period', l: 'Quarter', t: 'text' }] },
      { title: 'Business', fields: [F.wins, { k: 'kpis', l: 'SLA / KPI summary', t: 'textarea', w: 2, draft: 'kpis' }] },
      {
        title: 'Talent', fields: [
          { k: 'scorecard', l: 'Scorecard distribution — commentary', t: 'textarea', w: 2, draft: 'scoredist' },
          { k: 'spof', l: 'SPOF reduction progress', t: 'textarea', w: 2, draft: 'spof' },
          { k: 'succession', l: 'Succession readiness (manager-only)', t: 'textarea', w: 2, draft: 'succession' },
          { k: 'talent', l: 'Talent highlights — growth and promotions', t: 'textarea', w: 2, draft: 'talent' }]
      },
      { title: 'Risks, asks & support', fields: [F.risks, F.asks, { k: 'support', l: 'How you can best support me', t: 'textarea', w: 2 }] }
    ]
  },
  efficiency: {
    label: 'Operational Efficiency Audit', short: 'Efficiency audit',
    sections: [
      { title: 'Audit', fields: [F.date, { k: 'period', l: 'Period', t: 'text' }] },
      {
        title: 'Hours saved', help: 'Runbooks, shift-left triage and workflow automation.', fields: [{
          k: 'savings', t: 'rows', add: 'Add initiative', cols: [
            { k: 'item', l: 'Initiative', t: 'text', w: 3 }, { k: 'type', l: 'Type', t: 'select', o: OPT.saveType, w: 1.8 },
            { k: 'hours', l: 'Hours / month', t: 'number', w: 1.3 }, { k: 'evidence', l: 'Evidence', t: 'text', w: 2.2 }]
        }]
      },
      { title: 'Workload', fields: [{ k: 'oncall', l: 'On-call & workload rebalancing', t: 'textarea', w: 2, draft: 'oncall' }, { k: 'notes', l: 'Findings & next steps', t: 'textarea', w: 2 }] }
    ]
  },
  nextyear: {
    label: 'Next-Year Operating Plan', short: 'Next-year plan',
    sections: [
      { title: 'Plan', fields: [F.date, { k: 'year', l: 'Plan year', t: 'text' }] },
      {
        title: 'Capacity & skills', fields: [
          { k: 'capacity', l: 'Capacity model — headcount, hours, coverage, utilization', t: 'textarea', w: 2, draft: 'capacity' },
          { k: 'skills', l: 'Skill roadmap', t: 'textarea', w: 2, draft: 'skillroad' },
          { k: 'hiring', l: 'Hiring / backfill needs', t: 'textarea', w: 2 }]
      },
      {
        title: 'Strategic KPIs & initiatives', fields: [
          { k: 'kpiRows', l: 'Strategic KPIs', t: 'rows', add: 'Add KPI', cols: [{ k: 'kpi', l: 'KPI', t: 'text', w: 3 }, { k: 'baseline', l: 'Baseline', t: 'text', w: 1.4 }, { k: 'target', l: 'Target', t: 'text', w: 1.4 }, { k: 'owner', l: 'Owner', t: 'text', w: 1.6 }] },
          { k: 'initiatives', l: 'Key initiatives', t: 'rows', add: 'Add initiative', cols: [{ k: 'item', l: 'Initiative', t: 'text', w: 3.5 }, { k: 'when', l: 'When', t: 'text', w: 1.4 }, { k: 'owner', l: 'Owner', t: 'text', w: 1.6 }] },
          F.risks]
      }
    ]
  }
};
const EXEC_ORDER = ['day90', 'qbr', 'efficiency', 'nextyear'];

/* ------------------------------ 1-year lifecycle ------------------------------ */
const PHASES = [
  { id: 'p1', q: 'Q1', name: 'Diagnose', from: 1, to: 14, focus: 'Observe and build trust. Run 45-minute discovery 1:1s with every direct report and shadow queues, handovers and escalation paths — don’t change rules yet.' },
  { id: 'p2', q: 'Q1', name: 'Calibrate & quick win', from: 15, to: 30, focus: 'Lock in weekly 1:1s and team syncs, fix one visible daily friction point, and share your 1-page Manager README.' },
  { id: 'p3', q: 'Q1', name: 'Standardize', from: 31, to: 60, focus: 'Publish the skill matrix (0–3), assign backup owners for every SPOF, introduce tier-calibrated scorecards and blameless RCA.' },
  { id: 'p4', q: 'Q1', name: 'Optimize', from: 61, to: 90, focus: 'Automate or standardize the top repetitive bottlenecks, finalize IDPs and deliver the Day-90 Executive Review.' },
  { id: 'p5', q: 'Q2', name: 'Mid-year 360 & skill acceleration', from: 91, to: 180, focus: 'Run the mid-year 360 pulse, verify SPOF backups with live shadowing drills and calibrate six months of impact against scorecards.' },
  { id: 'p6', q: 'Q3', name: 'Scale, delegate & bench strength', from: 181, to: 270, focus: 'Pair senior engineers with complex accounts, pre-sales or incident command, audit operational efficiency and check promotion evidence 90 days ahead.' },
  { id: 'p7', q: 'Q4', name: 'Annual 360, appraisals & next-year strategy', from: 271, to: 365, focus: 'Synthesize the full 360, package evidence-backed ratings and promotions, and agree next year’s operating plan.' }
];
const LIFECYCLE = [
  { id: 'intro', ph: 'p1', due: 1, t: 'Day-1 team introduction — stability and support', how: 'manual' },
  { id: 'discovery', ph: 'p1', due: 14, t: '45-minute discovery 1:1 with every direct report', how: 'auto' },
  { id: 'shadow', ph: 'p1', due: 14, t: 'Shadow daily queues, handovers and escalation paths', how: 'manual' },
  { id: 'friction', ph: 'p1', due: 14, t: 'Daily friction points captured in discovery notes', how: 'auto' },
  { id: 'weekly', ph: 'p2', due: 30, t: 'Weekly 1:1s running with every engineer', how: 'auto' },
  { id: 'quickwin', ph: 'p2', due: 30, t: 'One visible quick win delivered', how: 'manual' },
  { id: 'readme', ph: 'p2', due: 30, t: '1-page Manager README shared', how: 'auto' },
  { id: 'matrix', ph: 'p3', due: 60, t: 'Skill matrix (0–3) published for the whole team', how: 'auto' },
  { id: 'backups', ph: 'p3', due: 60, t: 'Backup owners assigned for every SPOF', how: 'auto' },
  { id: 'scorecards', ph: 'p3', due: 60, t: 'Tier-calibrated role scorecards introduced (after a 30-day baseline)', how: 'manual' },
  { id: 'rca', ph: 'p3', due: 60, t: 'Blameless RCA standard introduced', how: 'manual' },
  { id: 'automate', ph: 'p4', due: 90, t: 'Top repetitive bottlenecks automated or standardized', how: 'manual' },
  { id: 'idps', ph: 'p4', due: 90, t: 'Individual Development Plans finalized', how: 'auto' },
  { id: 'day90', ph: 'p4', due: 90, t: 'Day-90 Executive Review delivered to my manager', how: 'auto' },
  { id: 'pulse', ph: 'p5', due: 180, t: 'Mid-year 360 pulse gathered for every engineer', how: 'auto' },
  { id: 'mypulse', ph: 'p5', due: 180, t: 'My own mid-year 360 (upward feedback) gathered', how: 'auto' },
  { id: 'drills', ph: 'p5', due: 180, t: 'SPOF backups verified with live shadowing drills', how: 'auto' },
  { id: 'midcal', ph: 'p5', due: 180, t: 'Mid-year calibration — 6 months of impact vs scorecards', how: 'auto' },
  { id: 'pairing', ph: 'p6', due: 270, t: 'Senior engineers paired with complex accounts, pre-sales or incident command', how: 'auto' },
  { id: 'effaudit', ph: 'p6', due: 270, t: 'Operational efficiency audit (hours saved, on-call rebalanced)', how: 'auto' },
  { id: 'preaudit', ph: 'p6', due: 275, t: 'Promotion evidence audited 90 days before the review window', how: 'auto' },
  { id: 'annual360', ph: 'p7', due: 330, t: 'Full annual 360 synthesized for every engineer', how: 'auto' },
  { id: 'appraisals', ph: 'p7', due: 350, t: 'Annual appraisals and promotion packets submitted', how: 'auto' },
  { id: 'nextyear', ph: 'p7', due: 365, t: 'Next-year operating plan agreed with my manager', how: 'auto' }
];

/* ------------------------------ defaults ------------------------------ */
function defaultSettings(fw) {
  return Object.assign({
    orgName: '', managerName: '', managerTitle: 'People Manager', teamName: 'My team', myManager: '',
    day1: todayISO(), weekStart: 1, spofLevel: 2, spofMin: 2,
    autoSaveFolder: true, folderName: '', exportTarget: 'auto'
  }, presetSettings(fw || 'support', true));
}
function defaultReadme() {
  return {
    shared: '', version: '1.0',
    about: '',
    style: 'I prefer written context first, then a short conversation. I protect focus time in the mornings and batch approvals twice a day.',
    comms: 'Chat for anything time-sensitive (reply within 2 working hours). Email for decisions that need a record. Call me directly for critical or customer-impacting issues — any time.',
    oneonones: 'Weekly 30 minutes is your time, not a status meeting: status lives in our tracker. We both update the shared agenda 24 hours before. Monthly we talk only about growth; quarterly we review your evidence doc against the next-tier rubric.',
    escalation: 'Pull me in early, not late: when a customer is at risk, when you need a decision above your authority, or when a dependency has stalled more than one working day. Bring what you tried and what you need from me.',
    feedback: 'I give feedback using Situation–Behavior–Impact, privately and soon after the moment. I ask for the same in return — tell me what I should keep doing and what I should change.',
    decisions: 'Reversible decisions are made close to the work. Irreversible or cross-team decisions come to me with options and a recommendation.',
    expect: 'Own your queue and your growth. Keep runbooks current. Raise risks early. Help a teammate become your backup.',
    commit: 'Clear priorities, fast unblocking, honest feedback, fair on-call distribution and active advocacy for your career.',
    quirks: 'If I go quiet in a meeting I am usually thinking, not disagreeing. If I ask many questions I am trying to understand, not to doubt.'
  };
}
function blankState() {
  const now = new Date().toISOString();
  return {
    app: 'manager360-workbench', version: 1,
    meta: { createdAt: now, updatedAt: now, sample: false, lastFolderBackup: '' },
    settings: defaultSettings(),
    engineers: [],
    private: {},
    manager: { readme: defaultReadme(), upward: [], wrapups: [], self360: [], exec: [], lifecycle: {}, roadmap: [], spof: {} }
  };
}
function newEngineer(name, extra) {
  return Object.assign({
    id: uid('e'), name: name || 'New engineer', alias: '', title: '', group: '', tier: (S && S.settings.tiers[0]) ? S.settings.tiers[0].id : '', startDate: '',
    location: '', shift: '', status: 'Active', focus: '', aspiration: '', feedbackPref: '',
    targetTier: '', promoCycle: '', evidenceAudit: '', packet: 'Not started',
    sessions: [], skills: {}, scorecard: [], idp: { goals: [], certs: [], stretch: [], finalized: '', reviewed: '', notes: '' },
    impact: [], cycles: [], reviews: [],
    priorities: ((S && S.settings.corePriorities) || []).map(t => ({ id: uid('r'), text: t, measure: '', status: 'Not started' }))
  }, extra || {});
}
function migrate(d) {
  const base = blankState();
  if (!d || typeof d !== 'object') return base;
  const s = Object.assign(base, d);
  s.meta = Object.assign(base.meta, d.meta || {});
  const old = d.settings || {};
  const legacy = !old.framework && !!d.settings;
  const fw = legacy ? (old.periodMode === 'calendar' ? 'support' : 'microsoft') : (PRESETS[old.framework] ? old.framework : 'support');
  const ds = defaultSettings(fw);
  if (legacy) { ds.terms = { person: 'Engineer', people: '', level: 'Tier', levels: '' }; ds.fyStart = 7; ds.fyNaming = 'end'; }
  s.settings = Object.assign(ds, old);
  if (legacy) {
    s.settings.framework = 'custom'; s.settings.basePreset = fw;
    if (!old.fyStart) s.settings.fyStart = 7;
    if (Array.isArray(old.questions) && old.questions.length) s.settings.qbank.discovery = old.questions.slice();
  }
  delete s.settings.questions;
  s.settings.qbank = Object.assign({}, ds.qbank, old.qbank || {});
  s.settings.perspectives = Object.assign(ds.perspectives, old.perspectives || {});
  s.settings.fbPrompts = Object.assign({}, ds.fbPrompts, old.fbPrompts || {});
  s.settings.terms = Object.assign({}, ds.terms, old.terms || {});
  LIST_KEYS.forEach(k => { if (!Array.isArray(s.settings[k.id])) s.settings[k.id] = ds[k.id]; });
  s.manager = Object.assign(blankState().manager, d.manager || {});
  s.manager.readme = Object.assign(defaultReadme(), (d.manager && d.manager.readme) || {});
  s.private = d.private || {};
  s.engineers = (d.engineers || []).map(e => {
    const n = newEngineer(e.name, e);
    n.idp = Object.assign({ goals: [], certs: [], stretch: [], finalized: '', reviewed: '', notes: '' }, e.idp || {});
    ['sessions', 'scorecard', 'impact', 'cycles', 'reviews'].forEach(k => { if (!Array.isArray(n[k])) n[k] = []; });
    if (!n.skills || typeof n.skills !== 'object') n.skills = {};
    n.priorities = Array.isArray(e.priorities) ? e.priorities : [];
    return n;
  });
  ['upward', 'wrapups', 'self360', 'exec', 'roadmap'].forEach(k => { if (!Array.isArray(s.manager[k])) s.manager[k] = []; });
  if (!s.manager.spof || typeof s.manager.spof !== 'object') s.manager.spof = {};
  if (!s.manager.lifecycle || typeof s.manager.lifecycle !== 'object') s.manager.lifecycle = {};
  return s;
}

/* ------------------------------ lookups & computations ------------------------------ */
function activeEngineers() { return S.engineers.filter(e => e.status !== 'Moved on'); }
function engById(id) { return S.engineers.find(e => e.id === id); }
function tierById(id) { return S.settings.tiers.find(t => t.id === id); }
function tierName(id) { const t = tierById(id); return t ? t.name : ''; }
function skillById(id) { return S.settings.skills.find(k => k.id === id); }
function metricById(id) { return S.settings.metrics.find(m => m.id === id); }
function privOf(eid) { if (!S.private[eid]) S.private[eid] = { flightRisk: '', succReady: '', succRole: '', retention: '', rating: '', comp: '', calNotes: '', log: [] }; if (!Array.isArray(S.private[eid].log)) S.private[eid].log = []; return S.private[eid]; }
function curPeriod() { return periodLabel(todayISO(), S.settings.periodMode); }
function lifeDay() { const d = daysBetween(S.settings.day1, todayISO()); return d == null ? 1 : d + 1; }
/* before the first day there is no day number yet */
function dayLabel(tail) { const d = lifeDay(); return d > 0 ? 'Day ' + d + (tail || '') : d === 0 ? 'You start tomorrow' : 'You start in ' + (1 - d) + ' days'; }
function dayDate(n) { return addDays(S.settings.day1, n - 1); }
function phaseFor(day) {
  if (day < 1) return PHASES[0];
  const d = ((day - 1) % 365 + 365) % 365 + 1;
  return PHASES.find(p => d >= p.from && d <= p.to) || PHASES[PHASES.length - 1];
}
function yearOf(day) { return Math.floor((day - 1) / 365) + 1; }

function sessionsOf(e, type) { return e.sessions.filter(s => !type || s.type === type).sort(byDateDesc()); }
function lastSession(e, type) { return sessionsOf(e, type)[0] || null; }
function cadence(e) {
  const today = todayISO();
  const ws = weekStartISO(today, S.settings.weekStart);
  const out = {};
  const w = lastSession(e, 'weekly');
  if (w && w.date >= ws) out.weekly = { state: 'ok', label: 'Done this week', last: w.date };
  else if (w && daysSince(w.date) <= 10) out.weekly = { state: 'due', label: 'Due this week', last: w.date };
  else out.weekly = { state: 'over', label: w ? daysSince(w.date) + ' days since last' : 'Not started', last: w ? w.date : '' };
  const m = lastSession(e, 'monthly');
  const md = m ? daysSince(m.date) : null;
  if (m && md <= 31) out.monthly = { state: 'ok', label: 'Last ' + fmtShort(m.date), last: m.date };
  else if ((m && md <= 40) || (!m && lifeDay() <= 45)) out.monthly = { state: 'due', label: m ? 'Due now' : 'First one due', last: m ? m.date : '' };
  else out.monthly = { state: 'over', label: m ? md + ' days since last' : 'Not started', last: m ? m.date : '' };
  const q = lastSession(e, 'quarterly');
  if (q && periodLabel(q.date, S.settings.periodMode) === curPeriod()) out.quarterly = { state: 'ok', label: 'Done ' + curPeriod(), last: q.date };
  else if (q && daysSince(q.date) > 100) out.quarterly = { state: 'over', label: daysSince(q.date) + ' days since last', last: q.date };
  else out.quarterly = { state: 'due', label: 'Due in ' + curPeriod(), last: q ? q.date : '' };
  const d = lastSession(e, 'discovery');
  out.discovery = d ? { state: 'ok', label: 'Done ' + fmtShort(d.date), last: d.date } : (lifeDay() <= 14 ? { state: 'due', label: 'Due by Day 14', last: '' } : { state: 'over', label: 'Not held', last: '' });
  return out;
}
function allActions(e) {
  const out = [];
  e.sessions.forEach(s => (s.actions || []).forEach(a => out.push({ a, s, path: 'engineers/#' + e.id + '/sessions/#' + s.id + '/actions/#' + a.id + '/status' })));
  return out;
}
function openActions(e) { return allActions(e).filter(x => x.a.text && (!x.a.status || x.a.status === 'Open')); }
function openBlockers(e) {
  const out = [];
  e.sessions.forEach(s => (s.blockers || []).forEach(b => { if (b.text && b.status !== 'Cleared') out.push({ b, s, path: 'engineers/#' + e.id + '/sessions/#' + s.id + '/blockers/#' + b.id + '/status' }); }));
  return out;
}
function energySeries(e, n) { return sessionsOf(e, 'weekly').slice(0, n || 6).reverse().map(s => ({ date: s.date, energy: s.energy || '', fatigue: s.fatigue || '' })); }
function level(e, skId) { const v = e.skills ? e.skills[skId] : null; return (v === 0 || v) ? Number(v) : null; }
function coverage(skId) {
  const min = Number(S.settings.spofLevel) || 2;
  const who = activeEngineers().filter(e => (level(e, skId) || 0) >= min);
  const need = Number(S.settings.spofMin) || 2;
  const rated = activeEngineers().some(e => level(e, skId) != null); /* nobody rated yet means unknown, not a risk */
  return { count: who.length, who, rated, spof: rated && who.length < need, gap: rated && who.length === 0 };
}
function spofSkills() { return activeEngineers().length ? S.settings.skills.filter(k => coverage(k.id).spof) : []; }
function spofPlan(skId) { if (!S.manager.spof[skId]) S.manager.spof[skId] = { primary: '', backup: '', status: 'Not started', drill: '', runbook: '' }; return S.manager.spof[skId]; }
function matrixFill() {
  const eng = activeEngineers(); const total = eng.length * S.settings.skills.length;
  if (!total) return 0;
  let n = 0; eng.forEach(e => S.settings.skills.forEach(k => { if (level(e, k.id) != null) n++; }));
  return n / total;
}
function idpProgress(e) { return avg((e.idp.goals || []).filter(g => g.title).map(g => num(g.progress) == null ? (g.status === 'Done' ? 100 : 0) : num(g.progress))); }
function latestCycle(e, type) { return (e.cycles || []).filter(c => !type || c.type === type).sort(byDateDesc('opened'))[0] || null; }
function commitmentsOf(e) {
  const c = (e.cycles || []).filter(c => c.synth && (c.synth.c1 || c.synth.c2 || c.synth.keep1)).sort(byDateDesc('opened'))[0];
  return c || null;
}
function readinessOf(e) {
  const q = lastSession(e, 'quarterly');
  const r = (e.reviews || []).slice().sort(byDateDesc())[0];
  const cands = [q && q.readiness ? { v: q.readiness, d: q.date } : null, r && r.readiness ? { v: r.readiness, d: r.date } : null].filter(Boolean).sort((a, b) => b.d.localeCompare(a.d));
  return cands[0] ? cands[0].v : '';
}
function metricTarget(m, tierId) { const t = m.tiers && m.tiers[tierId]; return (t === 0 || t) ? Number(t) : num(m.target); }
function scoreStatus(m, actual, target) {
  if (actual == null || target == null) return '';
  if (m.better === 'lower') { if (actual <= target) return 'On track'; if (actual <= target * 1.25 + 0.5) return 'Watch'; return 'Off track'; }
  if (actual >= target) return 'On track'; if (actual >= target * 0.9) return 'Watch'; return 'Off track';
}
function scoreEntry(e, period, mId) { return e.scorecard.find(x => x.period === period && x.metric === mId); }
function ensureScoreEntries(e, period) {
  S.settings.metrics.forEach(m => {
    if (!scoreEntry(e, period, m.id)) e.scorecard.push({ id: uid('sc'), period, metric: m.id, actual: null, target: null, baseline: false, comment: '' });
  });
}
function scorecardRows(e, period) {
  return S.settings.metrics.map(m => {
    const x = scoreEntry(e, period, m.id) || {};
    const target = (x.target === 0 || x.target) ? num(x.target) : metricTarget(m, e.tier);
    const actual = num(x.actual);
    return { m, x, target, actual, status: x.baseline ? 'Baseline' : scoreStatus(m, actual, target) };
  });
}
function periodsOf(e) { const set = new Set(e.scorecard.filter(x => x.actual != null && x.actual !== '').map(x => x.period)); return Array.from(set).sort(); }
function allPeriods() { const set = new Set(); S.engineers.forEach(e => periodsOf(e).forEach(p => set.add(p))); set.add(curPeriod()); return Array.from(set).sort(); }
function evidenceFor(e, critId) { return (e.impact || []).filter(i => i.criterion === critId); }
function rubricOf(e) { const t = tierById(e.targetTier || e.tier); return t ? t.rubric : []; }

/* lifecycle evaluation → { done, progress, note } */
function lifecycleStatus(item) {
  const manual = S.manager.lifecycle[item.id] || {};
  const eng = activeEngineers();
  const n = eng.length;
  let auto = null;
  const frac = (k, tot, extra) => ({ done: tot > 0 && k >= tot, progress: k + ' / ' + tot, note: extra || '' });
  switch (item.id) {
    case 'discovery': auto = frac(eng.filter(e => lastSession(e, 'discovery')).length, n, 'engineers'); break;
    case 'friction': auto = frac(eng.filter(e => { const d = lastSession(e, 'discovery'); return d && d.friction; }).length, n, 'with friction points'); break;
    case 'weekly': auto = frac(eng.filter(e => lastSession(e, 'weekly')).length, n, 'engineers'); break;
    case 'readme': auto = { done: !!S.manager.readme.shared, progress: S.manager.readme.shared ? 'Shared ' + fmtShort(S.manager.readme.shared) : 'Not shared', note: '' }; break;
    case 'matrix': { const f = matrixFill(); auto = { done: f >= 0.95, progress: Math.round(f * 100) + '% rated', note: '' }; break; }
    case 'backups': { const sp = spofSkills(); const k = sp.filter(s => spofPlan(s.id).backup).length; auto = sp.length ? frac(k, sp.length, 'SPOFs with a backup') : { done: matrixFill() > 0.5, progress: 'No SPOFs', note: '' }; break; }
    case 'idps': auto = frac(eng.filter(e => e.idp.finalized).length, n, 'finalized'); break;
    case 'day90': { const r = S.manager.exec.filter(x => x.type === 'day90' && x.delivered); auto = { done: r.length > 0, progress: r.length ? 'Delivered ' + fmtShort(r[0].date) : 'Not delivered', note: '' }; break; }
    case 'pulse': auto = frac(eng.filter(e => (e.cycles || []).some(c => c.type === 'Mid-year pulse' && (c.responses || []).length)).length, n, 'with responses'); break;
    case 'mypulse': { const c = S.manager.self360.filter(x => x.type === 'Mid-year pulse' && (x.responses || []).length); auto = { done: c.length > 0, progress: c.length ? (c[0].responses.length + ' responses') : 'Not started', note: '' }; break; }
    case 'drills': { const sp = S.settings.skills.filter(k => spofPlan(k.id).backup || coverage(k.id).spof); const k = sp.filter(s => spofPlan(s.id).status === 'Drill passed').length; auto = sp.length ? frac(k, sp.length, 'drills passed') : { done: false, progress: 'No backups planned', note: '' }; break; }
    case 'midcal': auto = frac(eng.filter(e => (e.reviews || []).some(r => r.type === 'Mid-year calibration')).length, n, 'calibrated'); break;
    case 'pairing': { const k = eng.filter(e => (e.idp.stretch || []).some(s => s.title && s.status !== 'Planned')).length; auto = { done: k >= Math.max(1, Math.ceil(n / 3)), progress: k + ' engineers with active stretch work', note: '' }; break; }
    case 'effaudit': { const r = S.manager.exec.filter(x => x.type === 'efficiency'); auto = { done: r.length > 0, progress: r.length ? 'Audit ' + fmtShort(r[0].date) : 'Not started', note: '' }; break; }
    case 'preaudit': { const c = eng.filter(e => e.targetTier); auto = c.length ? frac(c.filter(e => e.evidenceAudit).length, c.length, 'candidates audited') : { done: false, progress: 'No promotion candidates', note: '' }; break; }
    case 'annual360': auto = frac(eng.filter(e => (e.cycles || []).some(c => c.type === 'Annual review' && c.synth && (c.synth.keep1 || c.synth.c1))).length, n, 'synthesized'); break;
    case 'appraisals': auto = frac(eng.filter(e => (e.reviews || []).some(r => r.type === 'Annual review')).length, n, 'reviews'); break;
    case 'nextyear': { const r = S.manager.exec.filter(x => x.type === 'nextyear'); auto = { done: r.length > 0, progress: r.length ? 'Drafted ' + fmtShort(r[0].date) : 'Not started', note: '' }; break; }
    default: auto = null;
  }
  const done = !!manual.done || !!(auto && auto.done);
  return { done, manual, auto, dueDate: dayDate(item.due) };
}

/* ------------------------------ record factories ------------------------------ */
function newSession(e, type) {
  const s = { id: uid('s'), type, date: todayISO(), agendaShared: false, actions: [] };
  if (type === 'weekly') Object.assign(s, { blockers: [], feedback: [], energy: '', fatigue: '', pulse: {} });
  if (type === 'discovery') s.minutes = 45;
  if (['weekly', 'monthly', 'quarterly', 'discovery'].indexOf(type) >= 0) s.qa = qaFrom(type);
  if (type === 'quarterly') { s.period = curPeriod(); s.targetTier = e.targetTier || e.tier || ''; s.rubric = rubricSnapshot(s.targetTier); }
  return s;
}
function qaFrom(bank) { return ((S.settings.qbank || {})[bank] || []).map(q => ({ id: uid('q'), q: tx(q), a: '' })); }
/* Pulse: each 1–5 answer maps to 0–100 (1 = 0, 5 = 100); the index is the average */
function pulseScore(s) {
  const v = Object.values((s && s.pulse) || {}).map(Number).filter(n => n >= 1 && n <= 5);
  return v.length ? Math.round(avg(v.map(n => (n - 1) / 4 * 100))) : null;
}
function pulseOf(e) { const w = sessionsOf(e, 'weekly').find(x => pulseScore(x) != null); return w ? { score: pulseScore(w), date: w.date } : null; }
function pulseTone(n) { return n == null ? '' : n >= 70 ? 'good' : n >= 50 ? 'watch' : 'bad'; }
function rubricSnapshot(tierId) { const t = tierById(tierId); return t ? t.rubric.map(c => ({ id: uid('r'), cid: c.id, text: c.text, status: '', evidence: '' })) : []; }
function newCycle(type) { return { id: uid('c'), type: type || 'Mid-year pulse', period: curPeriod(), opened: todayISO(), status: 'Collecting', responses: [], synth: { themes: '', keep1: '', keep2: '', c1: '', c2: '', c1due: '', c2due: '', c1status: 'Not started', c2status: 'Not started', shared: '' } }; }
function newExec(type) {
  const r = { id: uid('x'), type, date: todayISO(), delivered: false, risks: [], asks: [] };
  if (type === 'day90') r.audience = S.settings.myManager;
  if (type === 'qbr') { r.period = curPeriod(); r.wins = []; }
  if (type === 'efficiency') { r.period = curPeriod(); r.savings = []; }
  if (type === 'nextyear') { r.year = S.settings.periodMode === 'calendar' ? String(parseISO(todayISO()).getFullYear() + 1) : fyLabel(addDays(todayISO(), 365)); r.kpiRows = []; r.initiatives = []; }
  return r;
}

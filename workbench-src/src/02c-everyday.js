/* =====================================================================
   Everyday layer (v3.0) — short 1:1 forms, quick log and activity feeds.
   Nothing here changes how records are stored: quick entries land in the
   same 1:1s, impact log and private notes that the exports already read.
   ===================================================================== */
const FX = {
  blockersShort: { k: 'blockers', t: 'rows', add: 'Add blocker', cols: [{ k: 'text', l: 'Blocker', t: 'text', w: 4 }, { k: 'needsMe', l: 'Needs me', t: 'select', o: OPT.yesNo, w: 1.2 }, { k: 'status', l: 'Status', t: 'select', o: OPT.blockerStatus, w: 1.5 }] },
  blockers: { k: 'blockers', t: 'rows', add: 'Add blocker', cols: [{ k: 'text', l: 'Blocker', t: 'text', w: 3.2 }, { k: 'type', l: 'Type', t: 'select', o: OPT.blockerType, w: 1.9 }, { k: 'needsMe', l: 'Needs me', t: 'select', o: OPT.yesNo, w: 1.1 }, { k: 'owner', l: 'Owner', t: 'text', w: 1.4 }, { k: 'status', l: 'Status', t: 'select', o: OPT.blockerStatus, w: 1.4 }] },
  feedback: { k: 'feedback', l: 'Feedback (SBI)', t: 'rows', add: 'Add feedback', cols: [{ k: 'dir', l: 'Direction', t: 'select', o: OPT.fbDir, w: 1.8 }, { k: 'kind', l: 'Type', t: 'select', o: OPT.fbKind, w: 1.4 }, { k: 'situation', l: 'Situation', t: 'text', w: 2 }, { k: 'behavior', l: 'Behavior', t: 'text', w: 2 }, { k: 'impact', l: 'Impact', t: 'text', w: 2 }] }
};
/* Essentials view of each 1:1 type: the few fields a manager fills every time.
   The full agenda keeps every field; switching never hides data, it only folds it away. */
SESSION_TYPES.weekly.quick = [
  {
    title: 'How are they doing?', time: '5 min', fields: [
      F.date, { k: 'energy', l: 'Energy / workload', t: 'chips', o: OPT.energy },
      { k: 'fatigue', l: 'On-call or shift fatigue', t: 'chips', o: OPT.fatigue },
      { k: 'fatigueNote', l: 'Workload note', t: 'text', ph: 'Optional' },
      { k: 'topWin', l: 'Top win since the last 1:1', t: 'textarea', rows: 2, w: 2 }]
  },
  { title: 'Blockers', time: '10 min', help: 'Anything that needs you to step in.', fields: [FX.blockersShort] },
  { title: 'Feedback & actions', time: '10 min', help: 'Situation – Behavior – Impact, in both directions. Then agree who does what by when.', fields: [FX.feedback, F.actions] },
  { title: 'Notes', fields: [F.notes] }
];
SESSION_TYPES.monthly.quick = [
  { title: 'Career conversation', help: 'Career time only — no ticket status in this session.', fields: [F.date, { k: 'qa', t: 'qa', bank: 'monthly', w: 2 }] },
  { title: 'Development plan', fields: [{ k: '_idp', t: 'idpSnap', w: 2 }, { k: 'idpNotes', l: 'Milestone discussion', t: 'textarea', w: 2 }] },
  { title: 'Next steps', fields: [F.actions, F.notes] }
];
SESSION_TYPES.quarterly.quick = [
  { title: 'Context', fields: [F.date, { k: 'period', l: 'Quarter', t: 'text' }] },
  { title: 'Rubric check', fields: [{ k: 'targetTier', l: 'Rubric for tier', t: 'select', o: tierOptions, rerender: true }, { k: '_ev', l: 'Evidence logged', t: 'evCount' }, { k: 'rubric', t: 'rubric', w: 2 }] },
  { title: 'Gaps & readiness', fields: [{ k: 'gaps', l: 'Gaps to close before the review window', t: 'textarea', w: 2 }, { k: 'readiness', l: 'Promotion readiness', t: 'chips', o: OPT.readiness, w: 2 }, F.actions] }
];
/* Check-ins also hold what the quick log captured; empty sections stay out of the way */
SESSION_TYPES.adhoc.sections = [
  { title: 'Check-in', fields: [F.date, { k: 'topic', l: 'Topic', t: 'text' }, F.notes] },
  { title: 'Blockers', when: r => (r.blockers || []).length > 0, fields: [FX.blockers] },
  { title: 'Feedback (SBI)', when: r => (r.feedback || []).length > 0, fields: [FX.feedback] },
  { title: 'Action items', fields: [F.actions] }
];

function firstName(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
const HV_SKIP = ['id', 'q', 'cid', 'status', 'owner', 'dir', 'kind', 'needsMe', 'type'];
function hasValue(v) {
  if (v == null || v === '' || v === false) return false;
  if (Array.isArray(v)) return v.some(x => x && typeof x === 'object' ? Object.keys(x).some(k => HV_SKIP.indexOf(k) < 0 && hasValue(x[k])) : hasValue(x));
  if (typeof v === 'object') return Object.keys(v).some(k => hasValue(v[k]));
  return true;
}
/* What the essentials view folds away: section names and how many of their fields hold data */
function foldedSummary(T, rec) {
  if (!T.quick) return null;
  const shown = new Set(); T.quick.forEach(s => s.fields.forEach(f => shown.add(f.k)));
  const secs = []; let filled = 0;
  T.sections.forEach(s => {
    const hid = s.fields.filter(f => !shown.has(f.k) && f.k.charAt(0) !== '_');
    if (!hid.length) return;
    secs.push(tx(s.title));
    hid.forEach(f => { if (hasValue(rec[f.k])) filled++; });
  });
  return { secs, filled };
}

/* ------------------------------ quick log ------------------------------ */
const QL_KINDS = [
  { id: 'note', l: 'Note', i: 'chat', ph: 'What happened? Or type it all: Mona: send the link by Thursday', hint: 'Shared — lands in their 1:1 notes for today' },
  { id: 'win', l: 'Win', i: 'star', ph: 'What did they achieve? Add the result if you know it.', hint: 'Lands in their impact log — evidence for reviews and promotion' },
  { id: 'action', l: 'Action', i: 'check', ph: 'What needs to happen?', hint: 'Tracked as an open action until it is done' },
  { id: 'feedback', l: 'Feedback', i: 'people', ph: '', hint: 'Situation – Behavior – Impact, kept with today’s 1:1' },
  { id: 'blocker', l: 'Blocker', i: 'warn', ph: 'What is in their way?', hint: 'Stays open until it is cleared' },
  { id: 'private', l: 'Private', i: 'lock', ph: 'Only you see this — never in shared files.', hint: 'Private manager note — kept out of every shared file' }
];
function qlState() { if (!UI.ql) UI.ql = { eid: '', kind: 'note', draft: {} }; if (!UI.ql.draft) UI.ql.draft = {}; return UI.ql; }
/* The record a quick entry lands in: today's weekly 1:1 if one exists, otherwise that day's check-in */
function logSession(e, date) {
  const same = e.sessions.filter(s => s.date === date);
  let s = same.find(x => x.type === 'weekly') || same.find(x => x.type === 'adhoc');
  if (!s) {
    s = { id: uid('s'), type: 'adhoc', date, topic: 'Quick log', agendaShared: false, notes: '', actions: [], blockers: [], feedback: [] };
    e.sessions.push(s);
  }
  if (!Array.isArray(s.actions)) s.actions = [];
  if (!Array.isArray(s.blockers)) s.blockers = [];
  if (!Array.isArray(s.feedback)) s.feedback = [];
  return s;
}
/* Apply one quick entry. Returns where it went: { tab, sel, label } */
function applyQuickLog(e, v) {
  const date = v.date || todayISO();
  switch (v.kind) {
    case 'win': {
      const it = { id: uid('i'), date, title: v.text, circle: '', category: v.cat || '', value: '', source: v.source || 'Manager observation', desc: '', result: v.result || '', evidence: '', criterion: '' };
      e.impact.push(it);
      return { tab: 'impact', sel: it.id, label: 'impact log' };
    }
    case 'private': {
      privOf(e.id).log.push({ id: uid('r'), date, cat: v.cat || 'Other', note: v.text, follow: '' });
      return { tab: 'private', sel: null, label: 'private notes' };
    }
    default: {
      const s = logSession(e, date);
      const where = (s.type === 'weekly' ? 'weekly 1:1' : 'check-in') + ' of ' + fmtShort(date);
      if (v.kind === 'note') s.notes = (s.notes ? s.notes.replace(/\s+$/, '') + '\n' : '') + v.text;
      else if (v.kind === 'action') s.actions.push({ id: uid('r'), text: v.text, owner: v.owner || 'Engineer', due: v.due || '', status: 'Open' });
      else if (v.kind === 'blocker') s.blockers.push({ id: uid('r'), text: v.text, type: v.btype || '', needsMe: v.needsMe || 'No', owner: '', status: 'Open' });
      else if (v.kind === 'feedback') s.feedback.push({ id: uid('r'), dir: v.dir || OPT.fbDir[0], kind: v.fkind || OPT.fbKind[0], situation: v.situation || '', behavior: v.behavior || '', impact: v.impact || '' });
      return { tab: 'sessions', sel: s.id, label: where };
    }
  }
}

/* ------------------------------ activity feeds ------------------------------ */
function sessionGist(s) {
  const bits = [];
  if (s.topWin) bits.push(s.topWin);
  else if (s.topic && s.topic !== 'Quick log') bits.push(s.topic);
  const a = (s.actions || []).filter(x => x.text).length, b = (s.blockers || []).filter(x => x.text).length, f = (s.feedback || []).filter(x => x.behavior || x.situation).length;
  const n = []; if (a) n.push(plural(a, 'action')); if (b) n.push(plural(b, 'blocker')); if (f) n.push(plural(f, 'feedback note'));
  if (!bits.length && s.notes) bits.push(lines(s.notes)[0] || '');
  if (!bits.length && s.idpNotes) bits.push(s.idpNotes);
  if (!bits.length && s.gaps) bits.push(s.gaps);
  return [clip(bits.join(' '), 90), n.join(' · ')].filter(Boolean).join(' — ');
}
function activityOf(e, opts) {
  opts = opts || {};
  const out = [];
  e.sessions.forEach(s => { const T = SESSION_TYPES[s.type] || SESSION_TYPES.adhoc; out.push({ date: s.date, kind: 'session', i: 'chat', t: s.type === 'adhoc' && s.topic === 'Quick log' ? 'Quick log' : T.label, sub: sessionGist(s), act: 'data-act="eng" data-id="' + e.id + '" data-tab="sessions" data-sel="' + s.id + '"', tag: s.type === 'weekly' ? s.energy : s.type === 'quarterly' ? s.readiness : '' }); });
  (e.impact || []).forEach(i => out.push({ date: i.date, kind: 'win', i: 'star', t: 'Win', sub: clip(i.title || i.desc || '', 100), act: 'data-act="eng" data-id="' + e.id + '" data-tab="impact" data-sel="' + i.id + '"', tag: i.category || '' }));
  (e.cycles || []).forEach(c => out.push({ date: c.opened, kind: '360', i: 'people', t: '360 · ' + (c.type || ''), sub: (c.period || '') + ' · ' + (c.responses || []).length + ' responses', act: 'data-act="eng" data-id="' + e.id + '" data-tab="feedback" data-sel="' + c.id + '"', tag: c.status || '' }));
  (e.reviews || []).forEach(r => out.push({ date: r.date, kind: 'review', i: 'trend', t: r.type || 'Review', sub: r.period || '', act: 'data-act="eng" data-id="' + e.id + '" data-tab="reviews" data-sel="' + r.id + '"', tag: r.readiness || '' }));
  if (opts.priv && !UI.privacy) privOf(e.id).log.forEach(p => out.push({ date: p.date, kind: 'private', i: 'lock', t: 'Private note · ' + (p.cat || 'Other'), sub: '', act: 'data-act="eng" data-id="' + e.id + '" data-tab="private"', tag: '' }));
  return out.filter(x => x.date).sort(byDateDesc()).slice(0, opts.max || 12);
}

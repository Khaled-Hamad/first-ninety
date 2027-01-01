/* =====================================================================
   v4.3 Know your people
   Per person: situational leadership (SLII) by task, skill & will, motivators,
   strengths and personal SWOT, Johari window, career anchor, team role,
   delegation levels and GROW coaching notes. Confidential: stay interviews and
   the 9-box. Team: psychological safety pulse, five dysfunctions, team stage,
   team SWOT and McKinsey 7S, plus team views of all of it.
   ===================================================================== */
const ONE5 = [1, 2, 3, 4, 5].map(n => ({ v: n, l: String(n) }));
const KN = {
  slii: [
    { v: 'D1', l: 'D1 · Enthusiastic beginner', s: 'S1 · Directing', how: 'Set clear goals and steps, show how, check in often.' },
    { v: 'D2', l: 'D2 · Disillusioned learner', s: 'S2 · Coaching', how: 'Keep the direction, explain why, ask for ideas, encourage every step.' },
    { v: 'D3', l: 'D3 · Capable but cautious', s: 'S3 · Supporting', how: 'Listen, ask questions, build confidence and share the decisions.' },
    { v: 'D4', l: 'D4 · Self-reliant achiever', s: 'S4 · Delegating', how: 'Agree the outcome, step back and recognise the results.' }],
  sw: {
    Delegate: 'High skill, high will: hand over the task and the decisions, check results rather than steps.',
    Guide: 'Low skill, high will: invest in training, show how, give quick feedback.',
    Excite: 'High skill, low will: find out why the drive dropped and reconnect the work to what motivates them.',
    Direct: 'Low skill, low will: be clear on what and by when, build skill step by step, recognise progress.'
  },
  motiv: [
    { k: 'Curiosity', d: 'Plenty to explore and think about' },
    { k: 'Honour', d: 'Their values show in how the team works' },
    { k: 'Acceptance', d: 'Approval for who they are and what they do' },
    { k: 'Mastery', d: 'Work that stretches their skills, within reach' },
    { k: 'Power', d: 'Room to influence what happens' },
    { k: 'Freedom', d: 'Independence in their work and choices' },
    { k: 'Relatedness', d: 'Good relationships with the people around them' },
    { k: 'Order', d: 'Clear rules and a stable way of working' },
    { k: 'Goal', d: 'Work that matches their purpose' },
    { k: 'Status', d: 'A position others recognise' }],
  anchors: [
    { v: 'Technical / functional expertise', d: 'Wants to be the expert; values depth over a bigger title.' },
    { v: 'General management', d: 'Wants to lead people and own results across areas.' },
    { v: 'Autonomy / independence', d: 'Wants to set their own way and pace of working.' },
    { v: 'Security / stability', d: 'Wants a predictable role, income and future.' },
    { v: 'Entrepreneurial creativity', d: 'Wants to build something new of their own.' },
    { v: 'Service / dedication to a cause', d: 'Wants work that improves things for others.' },
    { v: 'Pure challenge', d: 'Wants hard problems and tough competition.' },
    { v: 'Lifestyle', d: 'Wants work that fits with family and personal life.' }],
  roles: [
    { v: 'Plant', d: 'Creative; brings new ideas' },
    { v: 'Resource Investigator', d: 'Explores contacts and opportunities outside the team' },
    { v: 'Co-ordinator', d: 'Clarifies goals and involves everyone' },
    { v: 'Shaper', d: 'Drives the team forward under pressure' },
    { v: 'Monitor Evaluator', d: 'Weighs the options with sound judgement' },
    { v: 'Teamworker', d: 'Supports others and keeps the team together' },
    { v: 'Implementer', d: 'Turns ideas into practical plans' },
    { v: 'Completer Finisher', d: 'Polishes the work and catches errors' },
    { v: 'Specialist', d: 'Brings deep expert knowledge' }],
  deleg: [
    { v: 1, l: '1 · Tell', d: 'I decide and tell them' },
    { v: 2, l: '2 · Sell', d: 'I decide and explain why' },
    { v: 3, l: '3 · Consult', d: 'I ask for their input, then decide' },
    { v: 4, l: '4 · Agree', d: 'We decide together' },
    { v: 5, l: '5 · Advise', d: 'I advise, they decide' },
    { v: 6, l: '6 · Inquire', d: 'They decide, then tell me' },
    { v: 7, l: '7 · Delegate', d: 'They decide; I do not need to know' }],
  ps: ['If you make a mistake here, it is not held against you', 'People can raise problems and tough issues', 'People are accepted when they are different', 'It is safe to take a risk here', 'It is easy to ask others for help', 'Nobody would deliberately undermine my work', 'My skills and talents are valued and used'],
  psShort: ['Mistakes not held against you', 'Raise tough issues', 'Differences accepted', 'Safe to take risks', 'Easy to ask for help', 'Nobody undermines', 'Skills valued'],
  len: [
    { k: 'trust', l: 'Trust', d: 'People admit mistakes and ask for help' },
    { k: 'conflict', l: 'Healthy conflict', d: 'People debate ideas openly' },
    { k: 'commit', l: 'Commitment', d: 'Clear decisions everyone backs' },
    { k: 'account', l: 'Accountability', d: 'Peers hold each other to the standard' },
    { k: 'results', l: 'Results', d: 'Team results come before ego and status' }],
  stages: [
    { v: 'Forming', how: 'Give clear goals, roles and ground rules; help people get to know each other.' },
    { v: 'Storming', how: 'Bring conflict into the open, agree how to disagree and coach one to one.' },
    { v: 'Norming', how: 'Hand over more decisions, celebrate shared wins and keep feedback flowing.' },
    { v: 'Performing', how: 'Delegate, protect focus, add stretch goals and grow the next leaders.' },
    { v: 'Adjourning', how: 'Recognise the work, capture lessons and help people into what comes next.' }],
  s7: [['Strategy', 'Hard'], ['Structure', 'Hard'], ['Systems', 'Hard'], ['Shared values', 'Soft'], ['Style', 'Soft'], ['Staff', 'Soft'], ['Skills', 'Soft']],
  nineName: { '1-3': 'Untapped potential', '2-3': 'Emerging talent', '3-3': 'Future leader', '1-2': 'Needs support', '2-2': 'Core contributor', '3-2': 'Strong contributor', '1-1': 'Performance concern', '2-1': 'Steady contributor', '3-1': 'Trusted expert' },
  lmh: [{ v: 1, l: 'Low' }, { v: 2, l: 'Medium' }, { v: 3, l: 'High' }]
};

/* ------------------------------ data ------------------------------ */
function knowOf(e) {
  if (!e.know || typeof e.know !== 'object') e.know = {};
  const k = e.know;
  ['slii', 'deleg', 'grow', 'motiv'].forEach(x => { if (!Array.isArray(k[x])) k[x] = []; });
  ['swot', 'johari', 'sdt'].forEach(x => { if (!k[x] || typeof k[x] !== 'object') k[x] = {}; });
  return k;
}
function knTeam() {
  const m = S.manager;
  if (!m.team || typeof m.team !== 'object') m.team = {};
  const T = m.team;
  if (!Array.isArray(T.pulses)) T.pulses = [];
  if (!T.len || typeof T.len !== 'object') T.len = {};
  if (!T.swot || typeof T.swot !== 'object') T.swot = {};
  if (!Array.isArray(T.s7) || !T.s7.length) T.s7 = KN.s7.map(x => ({ id: uid('r'), el: x[0], now: '', target: '', gap: '' }));
  return T;
}
function knSlii(v) { return KN.slii.find(x => x.v === v) || null; }
function knSW(k) {
  const s = num(k.skill), w = num(k.will);
  if (s == null || w == null) return null;
  const hs = s >= 3, hw = w >= 3;
  const q = hs && hw ? 'Delegate' : !hs && hw ? 'Guide' : hs && !hw ? 'Excite' : 'Direct';
  return { q, s, w, how: KN.sw[q] };
}
function knLevels(k) {
  const c = {}; (k.slii || []).forEach(r => { if (r.level) c[r.level] = (c[r.level] || 0) + 1; });
  return KN.slii.filter(x => c[x.v]).map(x => x.v + ' ×' + c[x.v]).join(' · ');
}
function knLastGrow(k) { return (k.grow || []).filter(g => g.date && (g.goal || g.will)).sort(byDateDesc())[0] || null; }
function knLastStay(p) { return ((p && p.stay) || []).filter(x => x.date && (x.stay || x.leave || x.change || x.learn || x.help)).sort(byDateDesc())[0] || null; }
function knNine(p) {
  const pf = num(p && p.ninePerf), pt = num(p && p.ninePot);
  if (!pf || !pt) return null;
  return { perf: pf, pot: pt, name: KN.nineName[pf + '-' + pt] || '' };
}
function knNineLabel(p) { const n = knNine(p); return n ? n.name + ' (performance ' + KN.lmh[n.perf - 1].l.toLowerCase() + ', potential ' + KN.lmh[n.pot - 1].l.toLowerCase() + ')' : ''; }
function knPS(r) {
  const v = KN.ps.map((q, i) => num(r['q' + (i + 1)])).filter(x => x != null);
  if (!v.length) return null;
  const a = avg(v);
  const pct = Math.round(Math.max(0, Math.min(100, (a - 1) / 6 * 100)));
  return { avg: round1(a), pct, tone: pct >= 75 ? 'good' : pct >= 55 ? 'watch' : 'bad' };
}
function knPSSorted(T) { return (T.pulses || []).filter(r => r.date && knPS(r)).sort(byDateDesc()); }
function knLowestLayer(T) {
  const sc = KN.len.map(x => ({ x, v: num(T.len && T.len[x.k]) })).filter(o => o.v != null);
  if (!sc.length) return null;
  const min = Math.min.apply(null, sc.map(o => o.v));
  return sc.find(o => o.v === min);
}
function knInitChip(e, extra) {
  return '<button type="button" class="echip linkish kn-ec" data-act="eng" data-id="' + e.id + '" data-tab="know" title="' + esc(e.name + (extra ? ' — ' + extra : '')) + '"><span class="avatar xs" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span>' + esc(firstName(e.name)) + '</button>';
}

/* ------------------------------ person: sections ------------------------------ */
function knSliiGuide(k) {
  const rows = (k.slii || []).filter(r => r.task || r.level);
  if (!rows.length) return '<div class="kn-legend">' + KN.slii.map(x => '<span><b>' + esc(x.v) + '</b> ' + esc(x.l.split(' · ')[1]) + ' → <b>' + esc(x.s) + '</b></span>').join('') + '</div>';
  return '<div class="kn-guide" role="list" aria-label="How to lead each task">' + rows.map(r => {
    const L = knSlii(r.level);
    return '<div class="kn-gl" role="listitem"><span class="kn-gt">' + esc(r.task || 'Task not named') + '</span>' +
      (L ? '<span class="pill info">' + esc(L.v) + '</span><span class="kn-gs">' + esc(L.s) + '</span><span class="kn-gh">' + esc(L.how) + '</span>'
        : '<span class="muted small">Choose a development level to see the leadership style.</span>') + '</div>';
  }).join('') + '</div>';
}
function knSWHTML(k) {
  const r = knSW(k);
  const dot = r ? '<span class="kn-dot" style="left:' + ((r.s - 1) / 4 * 100) + '%;top:' + ((5 - r.w) / 4 * 100) + '%" title="Skill ' + r.s + ', will ' + r.w + '"></span>' : '';
  const q = n => '<div class="kn-q' + (r && r.q === n ? ' on' : '') + '"><b>' + esc(n) + '</b></div>';
  return '<div class="kn-sw"><div class="kn-swm"><span class="kn-ax kn-axy">Will</span><div class="kn-swg">' + q('Guide') + q('Delegate') + q('Direct') + q('Excite') + '<div class="kn-dots">' + dot + '</div></div><span class="kn-ax kn-axx">Skill</span></div>' +
    '<div class="kn-swt">' + (r ? '<div class="kn-swq">Approach: <b>' + esc(r.q) + '</b></div><p>' + esc(r.how) + '</p>' : '<p class="muted">Rate skill and will to see the approach.</p>') +
    '<p class="muted small">Skill: can they do it? Will: do they want to? 3 or more counts as high.</p></div></div>';
}
function knMotHTML(k, e) {
  if (!e) return '';
  const order = (k.motiv || []).filter(m => KN.motiv.some(x => x.k === m));
  if (!order.length) {
    return '<div class="kn-mot-empty"><p>Not ranked yet. Show them the ten motivators and ask them to put them in order, most important first.</p>' +
      '<div class="kn-mot-chips">' + KN.motiv.map(m => '<span class="pill muted" title="' + esc(m.d) + '">' + esc(m.k) + '</span>').join('') + '</div>' +
      '<button type="button" class="btn small" data-act="kn-mot-start" data-eid="' + e.id + '">' + icon('list') + 'Start ranking</button></div>';
  }
  KN.motiv.forEach(m => { if (order.indexOf(m.k) < 0) order.push(m.k); });
  return '<ol class="kn-mot" aria-label="Motivators, most important first">' + order.map((m, i) => {
    const d = (KN.motiv.find(x => x.k === m) || {}).d || '';
    return '<li class="' + (i < 3 ? 'top' : i >= 7 ? 'low' : '') + '"><span class="kn-mr">' + (i + 1) + '</span><span class="kn-mn"><b>' + esc(m) + '</b><span class="muted small">' + esc(d) + '</span></span>' +
      '<span class="kn-mb"><button type="button" class="icon-btn" data-act="kn-mot" data-eid="' + e.id + '" data-k="' + esc(m) + '" data-dir="up"' + (i === 0 ? ' disabled' : '') + ' aria-label="' + esc('Move ' + m + ' up') + '" title="Move up">' + icon('up') + '</button>' +
      '<button type="button" class="icon-btn" data-act="kn-mot" data-eid="' + e.id + '" data-k="' + esc(m) + '" data-dir="down"' + (i === order.length - 1 ? ' disabled' : '') + ' aria-label="' + esc('Move ' + m + ' down') + '" title="Move down">' + icon('up', 'kn-dn') + '</button></span></li>';
  }).join('') + '</ol>' + '<div class="kn-mot-foot muted small">Ranked ' + (k.motivDate ? 'on ' + esc(fmtShort(k.motivDate)) : 'together') + ' · <button type="button" class="link-btn" data-act="kn-mot-reset" data-eid="' + e.id + '">Clear the ranking</button></div>';
}
function knAnchorHTML(k) {
  const a = KN.anchors.find(x => x.v === k.anchor1); const r = KN.roles.find(x => x.v === k.role1);
  if (!a && !r) return '';
  return '<div class="ro-box kn-ar">' + (a ? '<div><b>' + esc(a.v) + ':</b> ' + esc(a.d) + '</div>' : '') + (r ? '<div><b>' + esc(r.v) + ':</b> ' + esc(r.d) + '</div>' : '') + '</div>';
}
function knDelegLegend() {
  return '<div class="kn-legend kn-dl">' + KN.deleg.map(x => '<span><b>' + x.v + '</b> ' + esc(x.l.split(' · ')[1]) + ': ' + esc(x.d) + '</span>').join('') + '</div>';
}
const KNOW_SECTIONS = [
  {
    title: 'Situational leadership (SLII) by task', help: 'Rate each main task, not the person: the same engineer can be D4 on one task and D1 on another. The leadership style follows from the level.', fields: [
      { k: 'slii', t: 'rows', add: 'Add a task', cols: [{ k: 'task', l: 'Task or goal', t: 'text', w: 3 }, { k: 'level', l: 'Development level', t: 'select', o: KN.slii.map(x => ({ v: x.v, l: x.l })), w: 2.4, rerender: true }, { k: 'next', l: 'Review on', t: 'date', w: 1.6 }, { k: 'note', l: 'Notes', t: 'text', w: 3 }] },
      { k: '_slii', t: 'html', w: 2, html: rec => knSliiGuide(rec) }]
  },
  {
    title: 'Skill and will', help: 'For one task or area: rate skill (can they do it?) and will (do they want to?) from 1 to 5. The quadrant gives the approach.', fields: [
      { k: 'swArea', l: 'Task or area', t: 'text', ph: 'e.g. incident command' },
      { k: 'swDate', l: 'Checked on', t: 'date' },
      { k: 'skill', l: 'Skill (1 low, 5 high)', t: 'chips', o: ONE5 },
      { k: 'will', l: 'Will (1 low, 5 high)', t: 'chips', o: ONE5 },
      { k: '_sw', t: 'html', w: 2, html: rec => knSWHTML(rec) },
      { k: 'swNote', l: 'What we agreed', t: 'textarea', w: 2, rows: 2 }]
  },
  {
    title: 'What motivates them', help: 'Moving Motivators: ask them to put the ten motivators in order, most important first, then talk about how the work can feed the top three. Below, rate how well autonomy, mastery and belonging are met today (1 not met, 5 fully met).', fields: [
      { k: '_mot', t: 'html', w: 2, html: (rec, ctx) => knMotHTML(rec, ctx.eng) },
      { k: 'sdt/autonomy', l: 'Autonomy', t: 'chips', o: ONE5 },
      { k: 'sdt/mastery', l: 'Mastery', t: 'chips', o: ONE5 },
      { k: 'sdt/belonging', l: 'Belonging', t: 'chips', o: ONE5 },
      { k: 'motNote', l: 'How the work can feed the top three', t: 'textarea', w: 2, rows: 2 }]
  },
  {
    title: 'Strengths and personal SWOT', help: 'Ask them to write their own SWOT before you meet, then review it together. Strengths can be their top themes (for example from CliftonStrengths) or what peers say they are best at.', fields: [
      { k: 'strengths', l: 'Top strengths (one per line)', t: 'lines', w: 2, rows: 3 },
      { k: 'swot/s', l: 'Strengths', t: 'textarea' }, { k: 'swot/w', l: 'Weaknesses', t: 'textarea' },
      { k: 'swot/o', l: 'Opportunities', t: 'textarea' }, { k: 'swot/t', l: 'Threats', t: 'textarea' }]
  },
  {
    title: 'Johari window', help: 'Compare how they see themselves with what peers say in 360 feedback. Coaching helps most in the blind area.', fields: [
      { k: 'johari/open', l: 'Open: known to them and to others', t: 'textarea' },
      { k: 'johari/blind', l: 'Blind: others see it, they do not', t: 'textarea' },
      { k: 'johari/hidden', l: 'Hidden: they know it, others do not', t: 'textarea' },
      { k: 'johari/unknown', l: 'Unknown: still to discover', t: 'textarea' }]
  },
  {
    title: 'Career anchor and team role', help: 'Career anchors (Schein) show what they will not give up in a career. Team roles (Belbin) show how they contribute to a group.', fields: [
      { k: 'anchor1', l: 'Main career anchor', t: 'select', o: KN.anchors.map(x => x.v), rerender: true },
      { k: 'anchor2', l: 'Second anchor', t: 'select', o: KN.anchors.map(x => x.v) },
      { k: 'role1', l: 'Main team role', t: 'select', o: KN.roles.map(x => x.v), rerender: true },
      { k: 'role2', l: 'Second team role', t: 'select', o: KN.roles.map(x => x.v) },
      { k: '_ar', t: 'html', w: 2, html: rec => knAnchorHTML(rec) },
      { k: 'anchorNote', l: 'What this means for their next step', t: 'textarea', w: 2, rows: 2 }]
  },
  {
    title: 'Delegation levels', help: 'Agree, per decision area, how much they decide on their own. Raise the level as trust grows.', fields: [
      { k: 'deleg', t: 'rows', add: 'Add a decision area', cols: [{ k: 'area', l: 'Decision area', t: 'text', w: 3 }, { k: 'level', l: 'Level', t: 'select', num: true, o: KN.deleg.map(x => ({ v: x.v, l: x.l })), w: 1.8 }, { k: 'note', l: 'Notes', t: 'text', w: 3 }, { k: 'reviewed', l: 'Agreed on', t: 'date', w: 1.6 }] },
      { k: '_dl', t: 'html', w: 2, html: () => knDelegLegend() }]
  },
  {
    title: 'Coaching notes (GROW)', help: 'Goal, Reality, Options, Will: one row per coaching conversation. Use it in the monthly growth 1:1.', fields: [
      { k: 'grow', t: 'rows', add: 'Add a coaching conversation', cols: [{ k: 'date', l: 'Date', t: 'date', w: 1.5 }, { k: 'goal', l: 'Goal', t: 'text', w: 2.5 }, { k: 'reality', l: 'Reality', t: 'text', w: 2.5 }, { k: 'options', l: 'Options', t: 'text', w: 2.5 }, { k: 'will', l: 'Will (next step)', t: 'text', w: 2.5 }] }]
  },
  {
    title: 'Agreed together', fields: [
      { k: 'reviewed', l: 'Last reviewed with them on', t: 'date' },
      { k: 'nextReview', l: 'Next review', t: 'date' }]
  }
];

ENG_TABS.splice(ENG_TABS.findIndex(t => t[0] === 'idp') + 1, 0, ['know', 'Know & lead']);
ENG_TABS_MAIN.push('know');
ENG_TAB_VIEWS.know = function (e) {
  const k = knowOf(e); const ctx = { eng: e };
  const sw = knSW(k); const g = knLastGrow(k);
  const mot = (k.motiv || []).slice(0, 3);
  const tiles = '<div class="kpis compact kn-tiles">' +
    kpi('Task leadership', (k.slii || []).filter(r => r.level).length ? String((k.slii || []).filter(r => r.level).length) + ' tasks' : '—', esc(knLevels(k) || 'Rate a task'), '', '', 'target') +
    kpi('Skill & will', sw ? sw.q : '—', sw ? 'Skill ' + sw.s + ' · will ' + sw.w : 'Not checked yet', '', '', 'grid') +
    kpi('Top motivators', mot.length ? esc(mot[0]) : '—', mot.length > 1 ? esc(mot.slice(1).join(' · ')) : 'Not ranked yet', '', '', 'star') +
    kpi('Career anchor', k.anchor1 ? esc(k.anchor1.split(' / ')[0]) : '—', k.role1 ? 'Team role: ' + esc(k.role1) : 'Team role not set', '', '', 'trend') +
    kpi('Last coaching', g ? fmtShort(g.date) : '—', g ? esc(clip(g.goal || g.will, 40)) : 'No GROW notes yet', '', '', 'chat') + '</div>';
  const fn = firstName(e.name) || e.name;
  const note = '<div class="banner info kn-note">' + icon('info') + '<div><b>Do this with ' + esc(fn) + ', not about them.</b> Share each result and agree it together. Stay interviews and the 9-box are in the <button type="button" class="link-btn" data-act="go-tab" data-tab="private">Private</button> tab.</div>' +
    '<button type="button" class="btn small" data-act="nav" data-view="know">' + icon('people') + 'Team view</button></div>';
  return tiles + note + renderSections(KNOW_SECTIONS, 'engineers/#' + e.id + '/know', k, ctx);
};

/* confidential: stay interviews and the 9-box live with the private notes */
function knNinePerson(p) {
  const n = knNine(p);
  const cells = [3, 2, 1].map(pt => [1, 2, 3].map(pf => '<div class="kn-nc' + (n && n.perf === pf && n.pot === pt ? ' on' : '') + '"><span>' + esc(KN.nineName[pf + '-' + pt]) + '</span></div>').join('')).join('');
  return '<div class="kn-nine sm"><span class="kn-ax kn-axy">Potential</span><div class="kn-ng">' + cells + '</div><span class="kn-ax kn-axx">Performance</span></div>' +
    (n ? '<p class="small"><b>' + esc(n.name) + '</b></p>' : '<p class="muted small">Choose performance and potential to place them.</p>');
}
PRIVATE_SECTIONS.push(
  {
    title: 'Stay interview', help: 'Five questions, twice a year. Listen, then act on one thing. Keep the answers here, never in shared 1:1 notes.', fields: [{
      k: 'stay', t: 'rows', add: 'Add a stay interview', cols: [{ k: 'date', l: 'Date', t: 'date', w: 1.5 }, { k: 'stay', l: 'Why do you stay?', t: 'text', w: 3 }, { k: 'leave', l: 'What might make you leave?', t: 'text', w: 3 },
        { k: 'change', l: 'What would you change?', t: 'text', w: 3 }, { k: 'learn', l: 'What do you want to learn?', t: 'text', w: 3 }, { k: 'help', l: 'How can I help?', t: 'text', w: 3 }]
    }]
  },
  {
    title: 'Talent review (9-box)', help: 'For calibration only, and only with logged evidence. Performance is results so far; potential is readiness for bigger scope. Revisit it twice a year.', fields: [
      { k: 'ninePerf', l: 'Performance', t: 'chips', o: KN.lmh },
      { k: 'ninePot', l: 'Potential', t: 'chips', o: KN.lmh },
      { k: '_nine', t: 'html', w: 2, html: rec => knNinePerson(rec) },
      { k: 'nineDate', l: 'Placed on', t: 'date' },
      { k: 'nineEvidence', l: 'Evidence behind the placement', t: 'textarea', w: 2, rows: 2 }]
  }
);

/* ------------------------------ team screen ------------------------------ */
function knPSHTML(T) {
  const list = knPSSorted(T);
  const copy = '<button type="button" class="btn small" data-act="kn-ps-copy">' + icon('copy') + 'Copy the 7 statements</button>';
  if (!list.length) return '<div class="kn-ps-empty"><p class="muted">No pulse yet. Copy the statements into an anonymous survey, then add the team averages below.</p>' + copy + '</div>';
  const cur = list[0]; const sc = knPS(cur); const prev = list[1] ? knPS(list[1]) : null;
  const vals = KN.ps.map((q, i) => ({ q, s: KN.psShort[i], v: num(cur['q' + (i + 1)]) }));
  const low = vals.filter(x => x.v != null).sort((a, b) => a.v - b.v)[0];
  const bars = vals.map(x => '<div class="kn-bar' + (low && x === low ? ' low' : '') + '"><span class="kn-bl" title="' + esc(x.q) + '">' + esc(x.s) + '</span><span class="kn-bt"><i style="width:' + (x.v == null ? 0 : Math.max(0, Math.min(100, (x.v - 1) / 6 * 100))) + '%"></i></span><span class="kn-bv">' + (x.v == null ? '—' : esc(String(x.v))) + '</span></div>').join('');
  const trend = list.slice(0, 6).reverse().map(r => { const s = knPS(r); return '<span class="kn-tr"><b class="pill ' + s.tone + '">' + s.pct + '</b><span class="muted small">' + esc(fmtShort(r.date)) + '</span></span>'; }).join('');
  return '<div class="kn-ps"><div class="kn-psh"><div class="kn-pss"><span class="kn-big ' + sc.tone + '">' + sc.pct + '</span><span class="muted small">out of 100 · average ' + sc.avg + ' / 7 · ' + esc(fmtShort(cur.date)) + (cur.n ? ' · ' + esc(String(cur.n)) + ' responses' : '') + '</span>' +
    (prev ? '<span class="small">' + (sc.pct >= prev.pct ? '▲ ' : '▼ ') + Math.abs(sc.pct - prev.pct) + ' since last time</span>' : '') + '</div><div class="kn-trend">' + trend + '</div>' + copy + '</div>' +
    '<div class="kn-bars">' + bars + '</div>' + (low ? '<p class="small">Lowest: <b>' + esc(low.q) + '</b>. Talk about it with the team before the next pulse.</p>' : '') + '</div>';
}
function knLenHTML(T) {
  const layers = KN.len.slice().reverse();
  const low = knLowestLayer(T);
  return '<div class="kn-pyr" aria-label="Five dysfunctions, results at the top, trust at the base">' + layers.map((x, i) => {
    const v = num(T.len && T.len[x.k]);
    const t = v == null ? 'none' : v <= 2 ? 'bad' : v === 3 ? 'watch' : 'good';
    return '<div class="kn-pl ' + t + '" style="width:' + (52 + i * 12) + '%"><b>' + esc(x.l) + '</b><span>' + (v == null ? '—' : v + ' / 5') + '</span></div>';
  }).join('') + '</div>' + (low ? '<p class="small">Start with <b>' + esc(low.x.l.toLowerCase()) + '</b>: ' + esc(low.x.d.toLowerCase()) + '.</p>' : '<p class="muted small">Score each layer to see where to start.</p>');
}
function knStageHTML(T) {
  const cur = KN.stages.find(s => s.v === T.stage);
  return cur ? '<div class="ro-box"><b>What helps now:</b> ' + esc(cur.how) + '</div>' : '<p class="muted small">Choose the stage to see what helps now.</p>';
}
const KNOW_TEAM_SECTIONS = [
  {
    title: 'Psychological safety pulse', help: 'Ask the seven statements anonymously every quarter (for example in Microsoft Forms), from 1 = strongly disagree to 7 = strongly agree. Enter the team average for each statement.', fields: [
      { k: '_ps', t: 'html', w: 2, html: rec => knPSHTML(rec) },
      { k: 'pulses', t: 'rows', add: 'Add a pulse result', cols: [{ k: 'date', l: 'Date', t: 'date', w: 1.5 }, { k: 'n', l: 'Responses', t: 'number', w: 1.1 }].concat(KN.psShort.map((s, i) => ({ k: 'q' + (i + 1), l: s, t: 'number', w: 1.2 }))) }]
  },
  {
    title: 'Five dysfunctions of a team', help: 'Score each layer from 1 (a real problem) to 5 (a strength). Work from the base: trust comes before everything else.', fields:
      KN.len.map(x => ({ k: 'len/' + x.k, l: x.l + ': ' + x.d.toLowerCase(), t: 'chips', o: ONE5 })).concat([{ k: '_len', t: 'html', w: 2, html: rec => knLenHTML(rec) }, { k: 'lenNote', l: 'What we will work on', t: 'textarea', w: 2, rows: 2 }])
  },
  {
    title: 'Team stage', help: 'Which stage is the team in now? A new joiner, a reorganisation or a big change can send a team back a stage.', fields: [
      { k: 'stage', l: 'Current stage', t: 'chips', o: KN.stages.map(s => s.v), w: 2 },
      { k: '_stage', t: 'html', w: 2, html: rec => knStageHTML(rec) },
      { k: 'stageDate', l: 'Checked on', t: 'date' }, { k: 'stageNote', l: 'What you see', t: 'text' }]
  },
  {
    title: 'Team SWOT', help: 'Strengths and weaknesses inside the team; opportunities and threats from outside. Read it next to the skill matrix and the single points of failure.', fields: [
      { k: 'swot/s', l: 'Strengths', t: 'textarea' }, { k: 'swot/w', l: 'Weaknesses', t: 'textarea' },
      { k: 'swot/o', l: 'Opportunities', t: 'textarea' }, { k: 'swot/t', l: 'Threats', t: 'textarea' }]
  },
  {
    title: 'McKinsey 7S: team fit', help: 'Strategy, structure and systems are quicker to change; shared values, style, staff and skills take longer. Note each element today and where it needs to be, then rate the gap.', fields: [
      { k: 's7', t: 'rows', add: 'Add an element', cols: [{ k: 'el', l: 'Element', t: 'text', w: 1.7 }, { k: 'now', l: 'Today', t: 'text', w: 3 }, { k: 'target', l: 'Where we need to be', t: 'text', w: 3 }, { k: 'gap', l: 'Gap', t: 'select', o: ['Low', 'Medium', 'High'], w: 1.4 }] }]
  }
];
function knRoutineHTML() {
  const R = [
    ['First weeks', ['Motivators ranked together', 'Career anchor and team role', 'Their own personal SWOT', 'A first stay interview']],
    ['Every month', ['SLII level for each main task', 'Delegation levels agreed', 'GROW in the growth 1:1']],
    ['Every quarter', ['Skill and will check', 'Development plan reviewed with GROW', 'Team psychological-safety pulse']],
    ['Twice a year', ['360 feedback and the Johari window', 'Stay interview', '9-box, for calibration only']]];
  return '<div class="kn-routine">' + R.map(r => '<div class="kn-rc"><div class="kicker">' + esc(r[0]) + '</div><ul>' + r[1].map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>').join('') + '</div>';
}
function knSWTeamHTML(eng) {
  const by = { Guide: [], Delegate: [], Direct: [], Excite: [] }; const none = [];
  eng.forEach(e => { const r = knSW(knowOf(e)); if (r) by[r.q].push(knInitChip(e, 'skill ' + r.s + ', will ' + r.w)); else none.push(e.name); });
  const q = n => '<div class="kn-tq"><div class="kn-tqh"><b>' + esc(n) + '</b><span class="muted small">' + esc(KN.sw[n].split(':')[0]) + '</span></div><div>' + (by[n].join('') || '<span class="muted small">Nobody</span>') + '</div></div>';
  return '<div class="kn-team-sw"><span class="kn-ax kn-axy">Will</span><div class="kn-tsg">' + q('Guide') + q('Delegate') + q('Direct') + q('Excite') + '</div><span class="kn-ax kn-axx">Skill</span></div>' +
    (none.length ? '<p class="muted small">Not checked yet: ' + esc(none.join(', ')) + '</p>' : '');
}
function knRolesHTML(eng) {
  const any = eng.some(e => knowOf(e).role1 || knowOf(e).role2);
  return '<div class="kn-roles">' + KN.roles.map(r => {
    const p = eng.filter(e => knowOf(e).role1 === r.v), s = eng.filter(e => knowOf(e).role2 === r.v);
    const st = p.length ? '' : s.length ? '<span class="pill watch">Second role only</span>' : any ? '<span class="pill bad">Missing</span>' : '';
    return '<div class="kn-role"><div class="kn-rh"><b>' + esc(r.v) + '</b>' + st + '</div><div class="muted small">' + esc(r.d) + '</div><div>' + p.map(e => knInitChip(e, 'main role')).join('') + s.map(e => '<span class="kn-sec">' + knInitChip(e, 'second role') + '</span>').join('') + '</div></div>';
  }).join('') + '</div>';
}
function knNineTeamHTML(eng) {
  const placed = {}; const none = [];
  eng.forEach(e => { const n = knNine(privOf(e.id)); if (n) (placed[n.perf + '-' + n.pot] = placed[n.perf + '-' + n.pot] || []).push(e); else none.push(e.name); });
  const cells = [3, 2, 1].map(pt => [1, 2, 3].map(pf => { const k = pf + '-' + pt; return '<div class="kn-nc' + ((placed[k] || []).length ? ' has' : '') + '"><span>' + esc(KN.nineName[k]) + '</span><div>' + (placed[k] || []).map(e => knInitChip(e)).join('') + '</div></div>'; }).join('')).join('');
  return '<div class="kn-nine"><span class="kn-ax kn-axy">Potential</span><div class="kn-ng">' + cells + '</div><span class="kn-ax kn-axx">Performance</span></div>' +
    (none.length ? '<p class="muted small">Not placed yet: ' + esc(none.join(', ')) + '</p>' : '');
}
VIEWS.know = function () {
  const eng = activeEngineers();
  if (!eng.length) return { title: 'Know your people', html: '<div class="card empty-state"><p>Add engineers first.</p><button type="button" class="btn primary" data-act="eng-add">Add engineers</button></div>' };
  const T = knTeam(); const t = todayISO(); const q0 = addDays(t, -91); const half = addDays(t, -183);
  const n = f => eng.filter(f).length;
  const ps = knPSSorted(T)[0]; const psS = ps ? knPS(ps) : null;
  const tiles = '<div class="kpis kn-cov">' +
    kpi('Task levels set', n(e => knowOf(e).slii.some(r => r.level)) + ' / ' + eng.length, 'SLII, by task', '', '', 'target') +
    kpi('Skill & will checked', n(e => !!knSW(knowOf(e))) + ' / ' + eng.length, 'Every quarter', '', '', 'grid') +
    kpi('Motivators ranked', n(e => knowOf(e).motiv.length > 0) + ' / ' + eng.length, 'Moving Motivators', '', '', 'star') +
    kpi('Career anchors known', n(e => !!knowOf(e).anchor1) + ' / ' + eng.length, 'Schein', '', '', 'trend') +
    kpi('Coached this quarter', n(e => { const g = knLastGrow(knowOf(e)); return !!(g && g.date >= q0); }) + ' / ' + eng.length, 'GROW notes', '', '', 'chat') +
    kpi('Psychological safety', psS ? String(psS.pct) : '—', psS ? 'out of 100 · ' + esc(fmtShort(ps.date)) : 'No pulse yet', psS ? psS.tone : '', '', 'people') + '</div>';
  const rows = eng.slice().sort((a, b) => a.name.localeCompare(b.name)).map(e => {
    const k = knowOf(e); const sw = knSW(k); const g = knLastGrow(k); const st = knLastStay(privOf(e.id));
    const due = st ? st.date < half : lifeDay() > 90;
    return '<tr><td>' + knInitChip(e) + '</td><td>' + esc(knLevels(k) || '—') + '</td><td>' + (sw ? pill(sw.q === 'Delegate' ? 'Delegate' : sw.q, 'kn-swp') : '—') + '</td>' +
      '<td>' + esc((k.motiv || []).slice(0, 3).join(', ') || '—') + '</td><td>' + esc(k.anchor1 || '—') + '</td><td>' + esc(k.role1 || '—') + '</td>' +
      '<td>' + (g ? esc(fmtShort(g.date)) : '—') + '</td><td class="private-inline">' + (st ? esc(fmtShort(st.date)) : '—') + (due ? ' <span class="pill watch">Due</span>' : '') + '</td>' +
      '<td><button type="button" class="btn tiny" data-act="eng" data-id="' + e.id + '" data-tab="know">Open</button></td></tr>';
  }).join('');
  const table = '<section class="card"><header class="sec-head"><h3>Team at a glance</h3><span class="muted small">Open a person to fill in their profile together</span></header>' +
    '<div class="table-scroll"><table class="plain kn-tbl"><thead><tr><th>Person</th><th>Task levels</th><th>Skill & will</th><th>Top motivators</th><th>Career anchor</th><th>Team role</th><th>Last coaching</th><th>Last stay interview</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></section>';
  const how = '<section class="card"><header class="sec-head"><h3>How to use these</h3><span class="muted small">Do them with each person, not about them</span></header>' + knRoutineHTML() +
    '<p class="sec-help kn-warn">Personality tests (DISC, MBTI and similar) are conversation starters, never labels: never use them for ratings, promotions or hiring. Check with HR before you run a formal survey or assessment.</p></section>';
  const grids = '<div class="two-col even"><section class="card"><header class="sec-head"><h3>Skill and will across the team</h3></header>' + knSWTeamHTML(eng) + '</section>' +
    '<section class="card"><header class="sec-head"><h3>Team roles (Belbin)</h3><span class="muted small">Main role, then second role</span></header>' + knRolesHTML(eng) + '</section></div>';
  const nine = '<section class="card confidential"><header class="sec-head"><h3>' + icon('lock') + 'Talent review (9-box) — manager only</h3><span class="muted small">For calibration, with logged evidence</span></header>' +
    '<div class="confidential-wrap"><div class="private-body">' + knNineTeamHTML(eng) + '</div><div class="privacy-cover">' + icon('eyeoff', 'big') + '<p>Hidden while screen-share safe mode is on.</p></div></div></section>';
  const html = how + tiles + table + grids + nine + '<h2 class="kn-h2">Team pulses</h2>' + renderSections(KNOW_TEAM_SECTIONS, 'manager/team', T, {}) +
    '<div class="btn-row kn-exp"><button type="button" class="btn" data-act="export" data-what="team-know-xlsx">' + ftIcon('xlsx') + 'Know your people workbook</button></div>';
  return { title: 'Know your people', sub: 'Situational leadership, skill and will, motivators, strengths, career anchors, team roles, delegation, coaching and team pulses', html };
};
NAV.splice(Math.max(0, NAV.findIndex(n => n.v === 'dashboard')) + 1, 0, { v: 'know', l: 'Know your people', i: 'people' });

/* ------------------------------ actions ------------------------------ */
function knFocusMot(k, dir) { setTimeout(() => { const b = document.querySelector('[data-act="kn-mot"][data-k="' + CSS.escape(k) + '"][data-dir="' + dir + '"]:not([disabled])') || document.querySelector('[data-act="kn-mot"][data-k="' + CSS.escape(k) + '"]:not([disabled])'); if (b) b.focus(); }, 30); }
Object.assign(ACTIONS, {
  'kn-mot-start': (b, d) => { const e = engById(d.eid); if (!e) return; const k = knowOf(e); k.motiv = KN.motiv.map(m => m.k); k.motivDate = todayISO(); touch(); render(); },
  'kn-mot-reset': (b, d) => { const e = engById(d.eid); if (!e) return; const k = knowOf(e); k.motiv = []; k.motivDate = ''; touch(); render(); },
  'kn-mot': (b, d) => {
    const e = engById(d.eid); if (!e) return; const k = knowOf(e);
    const i = k.motiv.indexOf(d.k); const j = i + (d.dir === 'up' ? -1 : 1);
    if (i < 0 || j < 0 || j >= k.motiv.length) return;
    const x = k.motiv[i]; k.motiv[i] = k.motiv[j]; k.motiv[j] = x; k.motivDate = todayISO();
    touch(); render(); knFocusMot(d.k, d.dir);
  },
  'kn-ps-copy': () => copyText(KN.ps.map((q, i) => (i + 1) + '. ' + q).join('\n') + '\n\nScale: 1 = strongly disagree … 7 = strongly agree. Keep the survey anonymous.', 'The 7 statements')
});
/* the pictures on these screens follow the chips, so redraw after a chip changes */
{
  const _chip = onChip;
  onChip = function (chip) { _chip(chip); const p = chip.getAttribute('data-path') || ''; if (/\/know\/|^manager\/team\/|^private\/[^/]+\/nine/.test(p)) setTimeout(rerenderKeepFocus, 0); };
}

/* ------------------------------ exports ------------------------------ */
function knXlsxPerson(wb, e) {
  const k = knowOf(e); const sw = knSW(k);
  const sh = wb.sheet('Know & lead', { tab: '0E7A6E' }); sh.colsW([30, 70]);
  sh.title(e.name + ' — know & lead', 'Agreed together' + (k.reviewed ? ' · last reviewed ' + fmtDate(k.reviewed) : ''), 6);
  sh.kv([['Skill & will', sw ? sw.q + ' (skill ' + sw.s + ', will ' + sw.w + ')' + (k.swArea ? ' · ' + k.swArea : '') : ''], ['Approach', sw ? sw.how : ''], ['Top motivators', (k.motiv || []).slice(0, 3).join(', ')], ['All motivators, in order', (k.motiv || []).join(', ')],
    ['Autonomy / mastery / belonging (1–5)', [k.sdt.autonomy, k.sdt.mastery, k.sdt.belonging].map(v => v == null || v === '' ? '–' : v).join(' / ')], ['Career anchor', [k.anchor1, k.anchor2].filter(Boolean).join(' · then ')], ['Team role', [k.role1, k.role2].filter(Boolean).join(' · then ')], ['Top strengths', (k.strengths || []).join(', ')]]);
  sh.section('Situational leadership by task');
  sh.table([{ h: 'Task or goal', w: 34 }, { h: 'Development level', w: 28 }, { h: 'Leadership style', w: 18 }, { h: 'Review on', t: 'date', w: 13 }, { h: 'Notes', w: 40 }],
    (k.slii || []).filter(r => r.task || r.level).map(r => { const L = knSlii(r.level); return [r.task || '', L ? L.l : '', L ? L.s : '', r.next || '', r.note || '']; }), { name: 'SLII' });
  sh.section('Personal SWOT and Johari window');
  sh.table([{ h: 'Area', w: 24 }, { h: 'Notes', w: 80 }], [['Strengths', k.swot.s || ''], ['Weaknesses', k.swot.w || ''], ['Opportunities', k.swot.o || ''], ['Threats', k.swot.t || ''], ['Open', k.johari.open || ''], ['Blind', k.johari.blind || ''], ['Hidden', k.johari.hidden || ''], ['Unknown', k.johari.unknown || '']], { name: 'SWOT' });
  sh.section('Delegation levels');
  sh.table([{ h: 'Decision area', w: 34 }, { h: 'Level', w: 16 }, { h: 'Notes', w: 40 }, { h: 'Agreed on', t: 'date', w: 13 }], (k.deleg || []).filter(r => r.area).map(r => { const L = KN.deleg.find(x => x.v === num(r.level)); return [r.area, L ? L.l : '', r.note || '', r.reviewed || '']; }), { name: 'Delegation' });
  sh.section('Coaching notes (GROW)');
  sh.table([{ h: 'Date', t: 'date', w: 13 }, { h: 'Goal', w: 34 }, { h: 'Reality', w: 34 }, { h: 'Options', w: 34 }, { h: 'Will', w: 34 }], (k.grow || []).slice().sort(byDateDesc()).map(g => [g.date || '', g.goal || '', g.reality || '', g.options || '', g.will || '']), { name: 'GROW' });
}
{
  const _xtp = xlsxTimePerson;
  xlsxTimePerson = function (wb, e) { _xtp(wb, e); knXlsxPerson(wb, e); };
}
async function xlsxKnowTeam() {
  const eng = activeEngineers(); const T = knTeam();
  const wb = new XWorkbook((S.settings.teamName || 'Team') + ' — know your people', (S.settings.teamName || '') + ' · ' + CLS_MGR);
  const ov = wb.sheet('Team', { tab: '0E7A6E' });
  ov.title((S.settings.teamName || 'Team') + ' — know your people', 'Generated ' + stamp() + ' · agreed with each person · no confidential notes', 9);
  ov.table([{ h: 'Person', w: 22, t: 'bold' }, { h: 'Task levels', w: 22 }, { h: 'Skill & will', w: 13 }, { h: 'Top motivators', w: 34 }, { h: 'Career anchor', w: 30 }, { h: 'Team role', w: 22 }, { h: 'Second role', w: 22 }, { h: 'Last coaching', t: 'date', w: 14 }, { h: 'Reviewed with them', t: 'date', w: 16 }],
    eng.map(e => { const k = knowOf(e); const sw = knSW(k); const g = knLastGrow(k); return [e.name, knLevels(k), sw ? sw.q : '', (k.motiv || []).slice(0, 3).join(', '), k.anchor1 || '', k.role1 || '', k.role2 || '', g ? g.date : '', k.reviewed || '']; }), { freeze: true, freezeCol: 1, name: 'Team' });
  const sl = wb.sheet('SLII', { tab: '0F6CBD' }); sl.title('Situational leadership by task', 'D1 directing · D2 coaching · D3 supporting · D4 delegating', 6);
  const sr = []; eng.forEach(e => (knowOf(e).slii || []).filter(r => r.task || r.level).forEach(r => { const L = knSlii(r.level); sr.push([e.name, r.task || '', L ? L.l : '', L ? L.s : '', r.next || '', r.note || '']); }));
  sl.table([{ h: 'Person', w: 22, t: 'bold' }, { h: 'Task or goal', w: 34 }, { h: 'Development level', w: 28 }, { h: 'Leadership style', w: 18 }, { h: 'Review on', t: 'date', w: 13 }, { h: 'Notes', w: 40 }], sr, { freeze: true, freezeCol: 1, name: 'SLII' });
  const mv = wb.sheet('Motivators', { tab: '7A4E9E' }); mv.title('Moving Motivators', 'Rank 1 = most important to that person', 11);
  mv.table([{ h: 'Motivator', w: 16, t: 'bold' }].concat(eng.map(e => ({ h: e.name, t: 'int', w: 12 }))), KN.motiv.map(m => [m.k].concat(eng.map(e => { const i = knowOf(e).motiv.indexOf(m.k); return i < 0 ? '' : i + 1; }))), { freeze: true, freezeCol: 1, name: 'Motivators' });
  const dl = wb.sheet('Delegation & GROW', { tab: '2C6E9B' }); dl.title('Delegation levels and coaching notes', '1 Tell · 2 Sell · 3 Consult · 4 Agree · 5 Advise · 6 Inquire · 7 Delegate', 6);
  const dr = []; eng.forEach(e => (knowOf(e).deleg || []).filter(r => r.area).forEach(r => { const L = KN.deleg.find(x => x.v === num(r.level)); dr.push([e.name, r.area, L ? L.l : '', r.note || '', r.reviewed || '']); }));
  dl.section('Delegation levels');
  dl.table([{ h: 'Person', w: 22, t: 'bold' }, { h: 'Decision area', w: 34 }, { h: 'Level', w: 16 }, { h: 'Notes', w: 40 }, { h: 'Agreed on', t: 'date', w: 13 }], dr, { name: 'Delegation' });
  const gr = []; eng.forEach(e => (knowOf(e).grow || []).forEach(g => gr.push([e.name, g.date || '', g.goal || '', g.reality || '', g.options || '', g.will || ''])));
  gr.sort((a, b) => String(b[1]).localeCompare(String(a[1])));
  dl.section('Coaching notes (GROW)');
  dl.table([{ h: 'Person', w: 22, t: 'bold' }, { h: 'Date', t: 'date', w: 13 }, { h: 'Goal', w: 34 }, { h: 'Reality', w: 34 }, { h: 'Options', w: 34 }, { h: 'Will', w: 34 }], gr, { name: 'GROW' });
  const tp = wb.sheet('Team pulses', { tab: 'C27C0E' }); tp.title('Team pulses', 'Psychological safety (1–7, team averages), five dysfunctions (1–5) and team stage', 10);
  tp.section('Psychological safety');
  tp.table([{ h: 'Date', t: 'date', w: 13 }, { h: 'Responses', t: 'int', w: 11 }].concat(KN.psShort.map(s => ({ h: s, t: 'num', w: 16 }))).concat([{ h: 'Score (0–100)', t: 'int', w: 14 }]),
    knPSSorted(T).map(r => [r.date, num(r.n) == null ? '' : num(r.n)].concat(KN.ps.map((q, i) => num(r['q' + (i + 1)]) == null ? '' : num(r['q' + (i + 1)]))).concat([knPS(r).pct])), { name: 'PsychSafety' });
  tp.section('Five dysfunctions of a team');
  tp.table([{ h: 'Layer', w: 22, t: 'bold' }, { h: 'Score (1–5)', t: 'int', w: 12 }, { h: 'What good looks like', w: 50 }], KN.len.map(x => [x.l, num(T.len[x.k]) == null ? '' : num(T.len[x.k]), x.d]), { name: 'Dysfunctions' });
  tp.kv([['What we will work on', T.lenNote || ''], ['Team stage', T.stage || ''], ['Stage checked on', T.stageDate || '', 'date'], ['What you see', T.stageNote || '']]);
  const sw = wb.sheet('Team SWOT & 7S', { tab: '4A5866' }); sw.title('Team SWOT and McKinsey 7S', '', 5);
  sw.table([{ h: 'Area', w: 18, t: 'bold' }, { h: 'Notes', w: 90 }], [['Strengths', T.swot.s || ''], ['Weaknesses', T.swot.w || ''], ['Opportunities', T.swot.o || ''], ['Threats', T.swot.t || '']], { name: 'TeamSWOT' });
  sw.table([{ h: 'Element', w: 18, t: 'bold' }, { h: 'Today', w: 44 }, { h: 'Where we need to be', w: 44 }, { h: 'Gap', t: 'tone', w: 10, list: ['Low', 'Medium', 'High'] }], (T.s7 || []).map(r => [r.el || '', r.now || '', r.target || '', r.gap || '']), { name: 'SevenS' });
  return wb.blob();
}
TEAM_FILES.push({ id: 'team-know-xlsx', l: 'Know your people workbook', d: 'Task levels, skill and will, motivators, career anchors, team roles, delegation, coaching notes and team pulses', ft: 'xlsx' });
{
  const _bfK = buildFile;
  buildFile = async function (what, d) {
    if (what === 'team-know-xlsx') return [{ path: DIR_TEAM + safeName(S.settings.teamName || 'Team') + ' - Know Your People.xlsx', blob: await xlsxKnowTeam() }];
    return _bfK(what, d);
  };
  const _tfK = teamFiles;
  teamFiles = async function () { const out = await _tfK(); out.push({ path: DIR_TEAM + safeName(S.settings.teamName || 'Team') + ' - Know Your People.xlsx', blob: await xlsxKnowTeam() }); return out; };
}
/* confidential files now carry the stay interviews and the 9-box too */
docConfidential = async function () {
  const ch = [];
  S.engineers.forEach(e => {
    const p = privOf(e.id);
    ch.push(dH(e.name, 1));
    ch.push(dKV([['Flight risk', p.flightRisk, 'pill'], ['Succession readiness', p.succReady], ['Could step into', p.succRole], ['Retention plan', p.retention], ['Proposed calibration rating', p.rating], ['Compensation recommendation', p.comp], ['Calibration notes', p.calNotes], ['9-box placement', knNineLabel(p)], ['9-box evidence', p.nineEvidence]]));
    ch.push(dSpacer());
    const lg = (p.log || []).filter(x => x.note).sort(byDateDesc());
    if (lg.length) ch.push(dTable(['Date', 'Category', 'Note', 'Follow-up'], lg.map(x => [fmtDate(x.date), x.cat || '', x.note || '', x.follow || '']), [1.4, 1.6, 5, 2.2]));
    const st = ((p.stay) || []).filter(x => x.stay || x.leave || x.change || x.learn || x.help).sort(byDateDesc());
    if (st.length) { ch.push(dH('Stay interviews', 2)); ch.push(dTable(['Date', 'Why they stay', 'What might make them leave', 'What they would change', 'What they want to learn', 'How I can help'], st.map(x => [fmtDate(x.date), x.stay || '', x.leave || '', x.change || '', x.learn || '', x.help || '']), [1.3, 2, 2, 2, 2, 2])); }
  });
  if (!ch.length) ch.push(dNote('No engineers yet.'));
  return dDoc({ title: 'Private manager notes', sub: S.settings.teamName || '', cls: CLS_CONF, conf: true }, ch);
};
xlsxConfidential = async function () {
  const wb = new XWorkbook('Private manager tracker', CLS_CONF);
  const t = wb.sheet('Private Tracker', { tab: 'C62828' });
  t.title('Private manager tracker', (S.settings.teamName || '') + ' · generated ' + stamp(), 8);
  t.banner('CONFIDENTIAL — manager only. Never merge into shared 1:1 notes, IDPs or review packets.', XS.conf, 8);
  t.table([{ h: 'Engineer', w: 22, t: 'bold' }, { h: 'Flight risk', t: 'tone', w: 12, list: OPT.lmh }, { h: 'Succession readiness', w: 20, list: OPT.succession }, { h: 'Could step into', w: 30 }, { h: 'Retention plan', w: 44 }, { h: 'Proposed rating', w: 24, list: S.settings.ratingScale }, { h: 'Compensation recommendation', w: 30 }, { h: 'Calibration notes', w: 44 }],
    S.engineers.map(e => { const p = privOf(e.id); return [e.name, p.flightRisk || '', p.succReady || '', p.succRole || '', p.retention || '', p.rating || '', p.comp || '', p.calNotes || '']; }), { freeze: true, freezeCol: 1, name: 'Private' });
  const l = wb.sheet('Private Log', { tab: 'C62828' });
  l.title('Private log', 'Retention signals, flight risk, succession, compensation, wellbeing', 5);
  const rows = []; S.engineers.forEach(e => (privOf(e.id).log || []).filter(x => x.note).forEach(x => rows.push([e.name, x.date || '', x.cat || '', x.note || '', x.follow || ''])));
  rows.sort((a, b) => String(b[1]).localeCompare(String(a[1])));
  l.table([{ h: 'Engineer', w: 22, t: 'bold' }, { h: 'Date', t: 'date', w: 12 }, { h: 'Category', w: 18, list: OPT.privCat }, { h: 'Note', w: 70 }, { h: 'Follow-up', w: 36 }], rows, { freeze: true, freezeCol: 1, name: 'PrivateLog' });
  const nb = wb.sheet('Talent 9-box', { tab: 'C62828' });
  nb.title('Talent review (9-box)', 'For calibration only, with logged evidence', 6);
  nb.table([{ h: 'Engineer', w: 22, t: 'bold' }, { h: 'Performance', w: 13, list: ['Low', 'Medium', 'High'] }, { h: 'Potential', w: 13, list: ['Low', 'Medium', 'High'] }, { h: 'Box', w: 22 }, { h: 'Placed on', t: 'date', w: 12 }, { h: 'Evidence', w: 70 }],
    S.engineers.map(e => { const p = privOf(e.id); const n = knNine(p); return [e.name, n ? KN.lmh[n.perf - 1].l : '', n ? KN.lmh[n.pot - 1].l : '', n ? n.name : '', p.nineDate || '', p.nineEvidence || '']; }), { freeze: true, freezeCol: 1, name: 'NineBox' });
  const si = wb.sheet('Stay Interviews', { tab: 'C62828' });
  si.title('Stay interviews', 'Why people stay, what might make them leave, and how you can help', 7);
  const sr = []; S.engineers.forEach(e => (privOf(e.id).stay || []).forEach(x => sr.push([e.name, x.date || '', x.stay || '', x.leave || '', x.change || '', x.learn || '', x.help || ''])));
  sr.sort((a, b) => String(b[1]).localeCompare(String(a[1])));
  si.table([{ h: 'Engineer', w: 22, t: 'bold' }, { h: 'Date', t: 'date', w: 12 }, { h: 'Why they stay', w: 36 }, { h: 'What might make them leave', w: 36 }, { h: 'What they would change', w: 36 }, { h: 'What they want to learn', w: 36 }, { h: 'How I can help', w: 36 }], sr, { freeze: true, freezeCol: 1, name: 'Stay' });
  xMoveFirst(wb, [xlsxDashConf(wb)]);
  return wb.blob();
};

/* ------------------------------ guide ------------------------------ */
{
  const _gK = VIEWS.guide;
  VIEWS.guide = function () {
    const o = _gK();
    const card = '<section class="card kn-guide-card"><div class="kicker">Know your people</div><h3>Understand each person, then lead them the way they need</h3>' +
      '<p>Open <b>Know your people</b> in the menu for the team view, and the <b>Know & lead</b> tab on each person for their profile. Fill each part in <b>with</b> the person and agree the result together.</p>' +
      '<ul><li><b>Situational leadership (SLII):</b> a development level for each main task gives the style to use: directing, coaching, supporting or delegating.</li>' +
      '<li><b>Skill and will:</b> shows whether a problem is about ability or motivation, and whether to direct, guide, excite or delegate.</li>' +
      '<li><b>Motivators, strengths, SWOT and the Johari window:</b> what drives them, what they are best at, and what others see that they do not.</li>' +
      '<li><b>Career anchor, team role and delegation levels:</b> what they want long term, how they contribute to the group, and how much they decide alone.</li>' +
      '<li><b>GROW:</b> a coaching note for each growth conversation.</li>' +
      '<li><b>Confidential:</b> stay interviews and the 9-box sit in the Private tab and are hidden when Screen-share safe is on.</li>' +
      '<li><b>Team pulses:</b> psychological safety, the five dysfunctions, team stage, team SWOT and McKinsey 7S.</li></ul>' +
      knRoutineHTML() + '</section>';
    const i = o.html.indexOf('<section class="card">', o.html.indexOf('<section class="card">') + 10);
    o.html = i > 0 ? o.html.slice(0, i) + card + o.html.slice(i) : o.html + card;
    return o;
  };
}

/* ------------------------------ sample team ------------------------------ */
{
  const _msK = makeSample;
  makeSample = function (opts) { const s = _msK(opts); const prev = S; S = s; try { knSample(s); } finally { S = prev; } return s; };
}
const KN_SAMPLE_NOTES = {"Lina Novak": "She owns hybrid escalations end to end; I check results weekly, not steps.", "Arjun Mehta": "Find out what drained his drive; agree a lighter on-call month and one compliance goal he chooses.", "Sofia Reyes": "She runs the knowledge base and onboarding; we meet monthly on results.", "Daniel Okafor": "He leads incidents; we agreed a quarterly review of the incident process.", "Hana Sato": "Power BI course and pairing with Marco; quick feedback on each draft.", "Marco Bianchi": "He owns script releases; I review the hours saved each month."};
function knSample(s) {
  const t = todayISO(); const d = n => addDays(t, -n); const row = o => Object.assign({ id: uid('r') }, o);
  const by = nm => s.engineers.find(e => e.name === nm);
  const P = {
    'Lina Novak': {
      slii: [['Exchange hybrid escalations', 'D4'], ['Incident command', 'D3'], ['Copilot for support triage', 'D1'], ['Mentoring new engineers', 'D3']], skill: 5, will: 4, swArea: 'Leading complex escalations',
      motiv: ['Mastery', 'Curiosity', 'Freedom', 'Goal', 'Status', 'Relatedness', 'Honour', 'Acceptance', 'Order', 'Power'], sdt: { autonomy: 4, mastery: 3, belonging: 4 },
      strengths: ['Analytical', 'Learner', 'Achiever', 'Responsibility', 'Focus'], swot: { s: 'Deep hybrid and mail-flow expertise; calm with customers', w: 'Goes quiet during long investigations', o: 'Lead the hybrid migration readiness review', t: 'Burn-out risk if every hard case lands on her' },
      johari: { open: 'Go-to expert for hybrid; reliable under pressure', blind: 'Peers say status updates stop during long investigations (360 feedback)', hidden: 'Wants an architect path, not people management', unknown: 'How she leads a large outage end to end' },
      anchor1: 'Technical / functional expertise', anchor2: 'Pure challenge', role1: 'Specialist', role2: 'Monitor Evaluator', anchorNote: 'Principal track as an expert, with a stretch in incident command.',
      deleg: [['Customer communication on escalations', 6], ['Runbook changes', 7], ['Weekend cover swaps', 4]],
      grow: [[16, 'Lead one major incident end to end by March', 'Has shadowed three, led none', 'Co-lead the next Sev A with Daniel; run a tabletop drill', 'Co-lead the next Sev A; drill in January']],
      stay: [[60, 'The hardest cases and a team that trusts her', 'Being pushed into management', 'Fewer interruptions while deep in a case', 'Azure architecture', 'Protect two focus mornings a week']], nine: [3, 3, 'Exceeded the escalation targets two quarters running; led the hybrid readiness work']
    },
    'Arjun Mehta': {
      slii: [['Purview compliance cases', 'D2'], ['Mail flow troubleshooting', 'D3'], ['Customer briefings', 'D1']], skill: 3, will: 2, swArea: 'Compliance cases',
      motiv: ['Relatedness', 'Acceptance', 'Order', 'Mastery', 'Goal', 'Status', 'Honour', 'Freedom', 'Curiosity', 'Power'], sdt: { autonomy: 2, mastery: 2, belonging: 3 },
      strengths: ['Harmony', 'Consistency', 'Discipline'], swot: { s: 'Thorough, follows process, well liked by peers', w: 'Hesitates to escalate early', o: 'Pair on customer briefings with Sofia', t: 'Heavy weekend on-call two weeks in a row' },
      johari: { open: 'Careful and dependable', blind: 'Waits too long to ask for help (360 feedback)', hidden: 'Worried about the compliance workload', unknown: 'How he does with a customer audience' },
      anchor1: 'Security / stability', anchor2: 'Lifestyle', role1: 'Teamworker', role2: 'Implementer', anchorNote: 'Keep on-call predictable; grow depth in compliance before new areas.',
      deleg: [['Closing compliance cases', 3], ['Shift swaps', 5]],
      grow: [[30, 'Get back to a balanced workload', 'Two heavy weeks, 14 open cases', 'Move three cases to Hana; skip one on-call weekend', 'Hand over three cases this week']],
      stay: [[120, 'The people on the team', 'More weekend on-call', 'Fairer on-call rota', 'Compliance and eDiscovery', 'Fix the on-call rota']], nine: [2, 2, 'Meets the core targets; workload has been heavy']
    },
    'Sofia Reyes': {
      slii: [['Teams voice escalations', 'D3'], ['Knowledge base ownership', 'D4']], skill: 4, will: 5, swArea: 'Knowledge base',
      motiv: ['Goal', 'Honour', 'Relatedness', 'Mastery', 'Order', 'Acceptance', 'Curiosity', 'Freedom', 'Status', 'Power'], sdt: { autonomy: 4, mastery: 4, belonging: 5 },
      strengths: ['Communication', 'Developer', 'Arranger'], swot: { s: 'Clear writer; owns the knowledge base', w: 'Takes on too much for others', o: 'Run the onboarding programme for new joiners', t: 'Annual leave at year end leaves the KB without an owner' },
      johari: { open: 'Helpful and organised', blind: 'Says yes too often (360 feedback)', hidden: 'Interested in a team lead role later', unknown: '' },
      anchor1: 'Service / dedication to a cause', anchor2: 'General management', role1: 'Co-ordinator', role2: 'Resource Investigator',
      deleg: [['Knowledge base structure', 7], ['Onboarding plan for new joiners', 5]],
      grow: [[44, 'Hand the KB backup to Arjun', 'Only Sofia edits the top articles', 'Weekly pairing; a review checklist', 'Two pairing sessions before leave']],
      stay: [[90, 'Helping customers and teammates', 'Losing the KB work', 'More time for writing', 'Leading small projects', 'Give her the onboarding programme']], nine: [3, 2, 'Strong delivery on the knowledge base and customer feedback']
    },
    'Daniel Okafor': {
      slii: [['Incident command', 'D4'], ['Lab tenant administration', 'D2']], skill: 4, will: 3, swArea: 'Incident command',
      motiv: ['Power', 'Status', 'Goal', 'Mastery', 'Freedom', 'Curiosity', 'Honour', 'Relatedness', 'Acceptance', 'Order'], sdt: { autonomy: 3, mastery: 4, belonging: 3 },
      strengths: ['Command', 'Activator', 'Competition'], swot: { s: 'Decisive in outages', w: 'Development plan not finalised', o: 'Coach Lina on incident command', t: 'Blocked on lab licences' },
      johari: { open: 'Takes charge in a crisis', blind: 'Can move faster than the team can follow (360 feedback)', hidden: '', unknown: 'How he leads people day to day' },
      anchor1: 'General management', anchor2: 'Pure challenge', role1: 'Shaper', role2: 'Co-ordinator',
      deleg: [['Severity and comms during an outage', 6], ['Lab tenant changes', 2]],
      grow: [[75, 'Finalise the development plan', 'Goals agreed, no dates', 'Pick one leadership goal; a mentor outside the team', 'Draft dates by the next 1:1']],
      stay: [[200, 'Leading in a crisis', 'No path to leading people', 'More ownership of the incident process', 'People leadership', 'Look at a team lead stretch']], nine: [2, 3, 'Strong incident leadership; development plan still open']
    },
    'Hana Sato': {
      slii: [['Shift-left triage design', 'D3'], ['Power BI reporting', 'D2']], skill: 2, will: 4, swArea: 'Power BI reporting',
      motiv: ['Curiosity', 'Freedom', 'Mastery', 'Goal', 'Power', 'Relatedness', 'Status', 'Honour', 'Order', 'Acceptance'], sdt: { autonomy: 4, mastery: 3, belonging: 4 },
      strengths: ['Ideation', 'Strategic', 'Futuristic'], swot: { s: 'New ideas for triage and automation', w: 'Reporting skills still growing', o: 'Own the triage dashboard', t: 'Blocked on lab licences' },
      johari: { open: 'Creative problem solver', blind: 'Ideas sometimes arrive before the details (360 feedback)', hidden: '', unknown: '' },
      anchor1: 'Entrepreneurial creativity', anchor2: 'Autonomy / independence', role1: 'Plant', role2: 'Resource Investigator',
      deleg: [['Triage rules', 5]],
      grow: [[20, 'Ship the first triage dashboard', 'Data model drafted, no visuals yet', 'Power BI course; pair with Marco', 'Course module 1 by Friday']],
      stay: [[150, 'Freedom to try new things', 'Repetitive work only', 'More automation time', 'Power BI and automation', 'Protect Friday afternoons for automation']], nine: [3, 2, 'Delivered the shift-left triage pilot']
    },
    'Marco Bianchi': {
      slii: [['Automation scripts', 'D4'], ['Presenting to leadership', 'D1']], skill: 4, will: 4, swArea: 'Automation',
      motiv: ['Order', 'Mastery', 'Freedom', 'Curiosity', 'Goal', 'Honour', 'Relatedness', 'Acceptance', 'Status', 'Power'], sdt: { autonomy: 5, mastery: 4, belonging: 3 },
      strengths: ['Deliberative', 'Restorative', 'Discipline'], swot: { s: 'Reliable automation that saves hours', w: 'Avoids presenting his work', o: 'Show the hours saved in the next QBR', t: 'Only one person can maintain the scripts' },
      johari: { open: 'Quietly productive', blind: 'His impact is invisible to leadership (360 feedback)', hidden: '', unknown: 'How he does presenting to a large audience' },
      anchor1: 'Autonomy / independence', anchor2: 'Technical / functional expertise', role1: 'Implementer', role2: 'Completer Finisher',
      deleg: [['Script releases', 7], ['Leadership updates', 3]],
      grow: [[10, 'Present the automation results in the QBR', 'Never presented to leadership', 'Rehearse with the team; five slides', 'Dry run next Wednesday']],
      stay: [[100, 'Building things that save time', 'Endless manual work', 'Fewer meetings', 'Cloud automation', 'Keep meetings to mornings']], nine: [2, 2, 'Good results, low visibility']
    }
  };
  Object.keys(P).forEach(nm => {
    const e = by(nm); if (!e) return; const x = P[nm]; const k = knowOf(e);
    k.slii = x.slii.map((r, i) => row({ task: r[0], level: r[1], next: addDays(t, 20 + i * 15), note: '' }));
    k.skill = x.skill; k.will = x.will; k.swArea = x.swArea; k.swDate = d(25);
    k.swNote = KN_SAMPLE_NOTES[nm] || '';
    k.motiv = x.motiv.slice(); k.motivDate = d(70); k.sdt = x.sdt; k.strengths = x.strengths; k.swot = x.swot; k.johari = x.johari;
    k.anchor1 = x.anchor1; k.anchor2 = x.anchor2; k.role1 = x.role1; k.role2 = x.role2; k.anchorNote = x.anchorNote || '';
    k.deleg = x.deleg.map(r => row({ area: r[0], level: r[1], note: '', reviewed: d(40) }));
    k.grow = x.grow.map(r => row({ date: d(r[0]), goal: r[1], reality: r[2], options: r[3], will: r[4] }));
    k.reviewed = d(25); k.nextReview = addDays(t, 65);
    const p = privOf(e.id);
    p.stay = x.stay.map(r => row({ date: d(r[0]), stay: r[1], leave: r[2], change: r[3], learn: r[4], help: r[5] }));
    p.ninePerf = x.nine[0]; p.ninePot = x.nine[1]; p.nineEvidence = x.nine[2]; p.nineDate = d(35);
  });
  const T = knTeam();
  const ps = (n, a, n2) => row(Object.assign({ date: d(n), n: n2 || 6 }, a.reduce((o, v, i) => { o['q' + (i + 1)] = v; return o; }, {})));
  T.pulses = [ps(160, [4.6, 4.9, 5.3, 4.2, 4.8, 5.6, 5.0]), ps(70, [5.1, 5.2, 5.6, 4.6, 5.2, 5.9, 5.3]), ps(8, [5.5, 5.6, 5.8, 4.9, 5.4, 6.1, 5.7])];
  T.len = { trust: 4, conflict: 3, commit: 4, account: 3, results: 4 };
  T.lenNote = 'Healthy conflict: agree to challenge each other in the weekly case review, and keep the debate on the case, not the person.';
  T.stage = 'Norming'; T.stageDate = d(12); T.stageNote = 'Shared runbooks and backups are forming; new joiner due in Q1';
  T.swot = { s: 'Deep Exchange, hybrid and compliance expertise; strong incident leadership', w: 'Single points of failure on scripts and the knowledge base; reporting skills', o: 'Shift-left triage and automation; Copilot for support triage', t: 'Heavy on-call for a few people; year-end leave; lab licence delays' };
  T.s7 = [['Strategy', 'Fix hard escalations first time', 'Shift left and prevent repeats', 'Medium'], ['Structure', 'Everyone in one escalation queue', 'Pods by product area with a lead each', 'Medium'],
    ['Systems', 'Manual triage, scripts on one laptop', 'Automated triage, scripts in a shared repository', 'High'], ['Shared values', 'Customer first, help each other', 'Same, plus blameless reviews', 'Low'],
    ['Style', 'Manager decides most things', 'Decisions close to the work', 'Medium'], ['Staff', 'Six engineers, one joining', 'A backup for every critical skill', 'Medium'], ['Skills', 'Strong product depth', 'Plus data, automation and incident command', 'Medium']]
    .map(r => row({ el: r[0], now: r[1], target: r[2], gap: r[3] }));
}

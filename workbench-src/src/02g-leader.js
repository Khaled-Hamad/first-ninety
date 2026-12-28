/* =====================================================================
   v4.1 Leadership view — model: strategy on a page, OKRs, KPIs (typed or
   live from the records), achievements, risks, decisions needed, the
   mandatory deliverables to C-suite and leadership, and the pack settings
   ===================================================================== */
const LD_AUD = [
  { v: 'csuite', l: 'C-suite / executive team', s: 'C-suite' }, { v: 'ceo', l: 'CEO', s: 'CEO' }, { v: 'cfo', l: 'CFO / finance', s: 'CFO' },
  { v: 'coo', l: 'COO / operations', s: 'COO' }, { v: 'chro', l: 'CHRO / HR leadership', s: 'CHRO' }, { v: 'cto', l: 'CTO / CIO', s: 'CTO' },
  { v: 'board', l: 'Board', s: 'Board' }, { v: 'leadership', l: 'Leadership team', s: 'Leadership team' }, { v: 'manager', l: 'My manager', s: 'My manager' }];
const LD_SECTIONS = [['summary', 'Executive summary'], ['strategy', 'Strategy on a page'], ['okrs', 'OKRs'], ['kpis', 'KPIs'], ['wins', 'Achievements'],
  ['team', 'Team & talent health'], ['risks', 'Risks & mitigations'], ['asks', 'Decisions & support needed'], ['deliverables', 'Deliverables & milestones'], ['priorities', 'Next-period priorities']];
/* what each audience sees first: the order is also the slide order */
const LD_AUD_SECTIONS = {
  csuite: ['summary', 'strategy', 'okrs', 'kpis', 'wins', 'team', 'risks', 'asks', 'priorities'],
  ceo: ['summary', 'strategy', 'okrs', 'kpis', 'wins', 'risks', 'asks', 'priorities'],
  cfo: ['summary', 'kpis', 'okrs', 'risks', 'asks', 'deliverables', 'priorities'],
  coo: ['summary', 'kpis', 'okrs', 'risks', 'deliverables', 'asks', 'priorities'],
  chro: ['summary', 'team', 'okrs', 'wins', 'risks', 'asks', 'priorities'],
  cto: ['summary', 'okrs', 'kpis', 'risks', 'asks', 'priorities', 'team'],
  board: ['summary', 'strategy', 'okrs', 'kpis', 'risks', 'asks'],
  leadership: ['summary', 'strategy', 'okrs', 'kpis', 'wins', 'team', 'risks', 'asks', 'deliverables', 'priorities'],
  manager: ['summary', 'strategy', 'okrs', 'kpis', 'wins', 'team', 'risks', 'asks', 'deliverables', 'priorities']
};
const LD_KPI_CATS = ['Customer', 'Operational', 'Quality', 'People & talent', 'Financial', 'Growth', 'Risk & compliance'];
const LD_CAT_ORDER = {
  cfo: ['Financial', 'Operational', 'Growth', 'Customer', 'Quality', 'People & talent', 'Risk & compliance'],
  coo: ['Operational', 'Quality', 'Customer', 'Risk & compliance', 'Financial', 'People & talent', 'Growth'],
  chro: ['People & talent', 'Operational', 'Customer', 'Quality', 'Growth', 'Financial', 'Risk & compliance'],
  cto: ['Quality', 'Operational', 'Customer', 'Risk & compliance', 'People & talent', 'Growth', 'Financial'],
  def: ['Customer', 'Financial', 'Growth', 'Operational', 'Quality', 'People & talent', 'Risk & compliance']
};
const LD_UNITS = ['%', '#', 'hrs', 'days', 'score', 'pts', '$', '€', '£', 'k', 'M'];
const LD_OPT = {
  okrStatus: [{ v: '', l: 'Auto (from progress)' }, { v: 'On track', l: 'On track' }, { v: 'At risk', l: 'At risk' }, { v: 'Off track', l: 'Off track' }, { v: 'Done', l: 'Done' }, { v: 'Paused', l: 'Paused' }],
  conf: ['High', 'Medium', 'Low'],
  riskArea: ['Delivery', 'People & capacity', 'Customer', 'Financial', 'Compliance & security', 'Technology', 'Other'],
  riskStatus: ['Open', 'Mitigating', 'Closed'],
  askStatus: ['Raised', 'Pending', 'Agreed', 'Declined'],
  cadence: ['Weekly', 'Monthly', 'Quarterly', 'Half-yearly', 'Annual', 'One-off'],
  format: ['Deck', 'Workbook', 'Memo', 'Dashboard', 'Other'],
  delivStatus: ['Not started', 'In progress', 'Submitted', 'Approved'],
  prioStatus: ['Not started', 'In progress', 'Done'],
  include: ['Yes', 'No'],
  aud: () => LD_AUD.map(a => ({ v: a.s, l: a.s }))
};

/* live measures the workbench already tracks: a KPI can follow one of them */
const LD_LIVE = [
  { id: 'people', l: 'Headcount', unit: '#', better: 'higher', cat: 'People & talent' },
  { id: 'cadence', l: 'Weekly 1:1s held', unit: '%', better: 'higher', cat: 'People & talent' },
  { id: 'pulse', l: 'Team pulse', unit: 'score', better: 'higher', cat: 'People & talent' },
  { id: 'heavy', l: 'Heavy-load weeks', unit: '%', better: 'lower', cat: 'People & talent' },
  { id: 'fb', l: '360 average', unit: 'score', better: 'higher', cat: 'People & talent' },
  { id: 'idp', l: 'Development plan progress', unit: '%', better: 'higher', cat: 'People & talent' },
  { id: 'promo', l: 'People on a promotion track', unit: '#', better: 'higher', cat: 'People & talent' },
  { id: 'spof', l: 'Single points of failure', unit: '#', better: 'lower', cat: 'Risk & compliance' },
  { id: 'score', l: 'Scorecard results on track', unit: '%', better: 'higher', cat: 'Operational' },
  { id: 'wins', l: 'Wins logged (90 days)', unit: '#', better: 'higher', cat: 'Customer' },
  { id: 'sla', l: '7-day SLA', unit: '%', better: 'higher', cat: 'Customer' },
  { id: 'aging', l: 'Aging backlog over 5 days', unit: '#', better: 'lower', cat: 'Operational' },
  { id: 'reopen', l: 'Reopen rate', unit: '%', better: 'lower', cat: 'Quality' },
  { id: 'hyg', l: 'Ticket hygiene', unit: '%', better: 'higher', cat: 'Quality' },
  { id: 'road', l: 'Roadmap progress', unit: '%', better: 'higher', cat: 'Operational' },
  { id: 'low', l: 'Days below minimum staffing (next 4 weeks)', unit: '#', better: 'lower', cat: 'Operational' },
  { id: 'ot', l: 'Overtime this month', unit: 'hrs', better: 'lower', cat: 'Financial' }
];
/* the deliverables most leadership teams expect, with a sensible first due date */
const LD_DELIV_PRESETS = [
  { name: 'Monthly business review', aud: 'Leadership team', cadence: 'Monthly', format: 'Deck', due: () => ldNthOfNextMonth(5) },
  { name: 'OKR scorecard update', aud: 'Leadership team', cadence: 'Monthly', format: 'Workbook', due: () => ldNthOfNextMonth(3) },
  { name: 'KPI dashboard', aud: 'C-suite', cadence: 'Monthly', format: 'Workbook', due: () => ldNthOfNextMonth(7) },
  { name: 'Quarterly business review (QBR)', aud: 'C-suite', cadence: 'Quarterly', format: 'Deck', due: () => addDays(ldRange().end, 10) },
  { name: 'Headcount & capacity plan', aud: 'CFO', cadence: 'Quarterly', format: 'Workbook', due: () => addDays(ldRange().end, -14) },
  { name: 'Risk register & compliance attestation', aud: 'COO', cadence: 'Quarterly', format: 'Memo', due: () => addDays(ldRange().end, -7) },
  { name: 'Strategy brief / executive one-pager', aud: 'CEO', cadence: 'Quarterly', format: 'Memo', due: () => addDays(ldRange().end, 14) },
  { name: 'Talent review & succession plan', aud: 'CHRO', cadence: 'Half-yearly', format: 'Deck', due: () => ldMonthsAhead(2) },
  { name: 'Training & certification compliance', aud: 'CHRO', cadence: 'Quarterly', format: 'Workbook', due: () => addDays(ldRange().end, -3) },
  { name: 'Annual operating plan & budget', aud: 'CFO', cadence: 'Annual', format: 'Workbook', due: () => ldBeforeFy(45) },
  { name: 'Board pack input', aud: 'Board', cadence: 'Quarterly', format: 'Deck', due: () => addDays(ldRange().end, 21) }
];

function ldBlank() {
  return { strategy: { vision: '', mission: '', statement: '', northStar: '', horizon: '' }, pillars: [], priorities: [], okrs: [], kpis: [], wins: [], risks: [], asks: [], deliverables: [],
    summary: { bluf: '', messages: '' }, pack: { aud: 'csuite', period: '', title: '', sections: LD_AUD_SECTIONS.csuite.slice() }, snap: '' };
}
function ldEnsure(s) {
  s = s || S; if (!s || !s.manager) return null;
  const b = ldBlank();
  const L = s.manager.leader && typeof s.manager.leader === 'object' ? s.manager.leader : {};
  ['pillars', 'priorities', 'okrs', 'kpis', 'wins', 'risks', 'asks', 'deliverables'].forEach(k => { if (!Array.isArray(L[k])) L[k] = []; });
  L.strategy = Object.assign(b.strategy, L.strategy || {});
  L.summary = Object.assign(b.summary, L.summary || {});
  L.pack = Object.assign(b.pack, L.pack || {});
  if (!Array.isArray(L.pack.sections)) L.pack.sections = (LD_AUD_SECTIONS[L.pack.aud] || LD_AUD_SECTIONS.csuite).slice();
  L.okrs.forEach(o => { if (!Array.isArray(o.krs)) o.krs = []; });
  L.kpis.forEach(k => { if (!Array.isArray(k.hist)) k.hist = []; });
  if (L.snap == null) L.snap = '';
  s.manager.leader = L;
  if (!s.brand || typeof s.brand !== 'object') s.brand = brandBlank();
  else s.brand = Object.assign(brandBlank(), s.brand);
  return L;
}
function brandBlank() { return { on: false, name: '', primary: '', accent1: '', accent2: '', accents: [], head: '', body: '', logo: '', logoW: 0, logoH: 0, footer: '', src: {}, usePptx: true, useDocx: true }; }
function LD() { return S.manager.leader || ldEnsure(S); }
{
  const _blankL = blankState;
  blankState = function () { const s = _blankL(); s.manager.leader = ldBlank(); s.brand = brandBlank(); return s; };
  const _migrateL = migrate;
  migrate = function (d) { const s = _migrateL(d); s.brand = d && d.brand; ldEnsure(s); return s; };
}

/* ------------------------------ dates ------------------------------ */
function ldAddMonths(iso, n) {
  const d = parseISO(iso) || new Date(); const day = d.getDate();
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(day, last)); return toISO(t);
}
/* the current reporting quarter (calendar or fiscal, as in Settings) */
function ldRange(iso) {
  const d = parseISO(iso || todayISO()) || new Date();
  const fiscal = S.settings.periodMode !== 'calendar';
  const start = fiscal ? Math.min(12, Math.max(1, Number(S.settings.fyStart) || 7)) : 1;
  const m = d.getMonth() + 1;
  const qi = Math.floor(((m - start + 12) % 12) / 3);
  const sm = ((start - 1 + qi * 3) % 12) + 1;
  const sy = sm > m ? d.getFullYear() - 1 : d.getFullYear();
  const s0 = new Date(sy, sm - 1, 1), e0 = new Date(sy, sm - 1 + 3, 0);
  return { start: toISO(s0), end: toISO(e0), label: periodLabel(toISO(d), S.settings.periodMode) };
}
function ldNextPeriodLabel() { return periodLabel(addDays(ldRange().end, 5), S.settings.periodMode); }
function ldNthOfNextMonth(n) { const d = new Date(); return toISO(new Date(d.getFullYear(), d.getMonth() + 1, n)); }
function ldMonthsAhead(n) { return ldAddMonths(todayISO(), n); }
function ldBeforeFy(days) {
  const st = Math.min(12, Math.max(1, Number(S.settings.fyStart) || 7)); const d = new Date();
  let fy = new Date(d.getFullYear(), st - 1, 1); if (toISO(fy) <= todayISO()) fy = new Date(d.getFullYear() + 1, st - 1, 1);
  return addDays(toISO(fy), -days);
}
function ldPeriod() { return LD().pack.period || ldRange().label; }

/* ------------------------------ formatting ------------------------------ */
function ldFmt(v, unit) {
  if (v == null || v === '' || !isFinite(Number(v))) return '—';
  const n = Number(v); const r = Math.abs(n) >= 100 ? Math.round(n) : round1(n);
  const s = Math.abs(r) >= 10000 ? r.toLocaleString('en-US') : String(r);
  switch (unit) {
    case '%': return s + '%';
    case 'hrs': return s + ' h';
    case 'days': return s + (Math.abs(r) === 1 ? ' day' : ' days');
    case 'pts': return s + ' pts';
    case '$': case '€': case '£': return (n < 0 ? '-' : '') + unit + String(s).replace('-', '');
    case 'k': return s + 'k';
    case 'M': return s + 'M';
    default: return s;
  }
}
function ldDeltaTxt(d, unit) { return d == null || d === 0 ? '—' : (d > 0 ? '▲ ' : '▼ ') + ldFmt(Math.abs(d), unit === '%' ? 'pts' : unit); }
function ldPct(v) { return v == null ? '—' : Math.round(v) + '%'; }

/* ------------------------------ live measures ------------------------------ */
let LD_LIVE_CACHE = { key: '', map: null };
function ldLiveMap() {
  const key = (S.meta && S.meta.updatedAt) + '|' + todayISO();
  if (LD_LIVE_CACHE.key === key && LD_LIVE_CACHE.map) return LD_LIVE_CACHE.map;
  const eng = activeEngineers(); const map = {};
  const val = t => { if (!t) return null; const m = /-?\d+(\.\d+)?/.exec(String(t.value == null ? '' : t.value).replace(/,/g, '')); return m ? Number(m[0]) : null; };
  const put = (id, t, extra) => { const v = val(t); map[id] = Object.assign({ value: v, prev: v != null && t && t.delta != null ? round1(v - t.delta) : null, sub: t ? t.sub || '' : '' }, extra || {}); };
  let tl = [], bl = [], wl = [];
  try { tl = teamTiles(eng); } catch (e) { tl = []; }
  try { bl = bizTiles(); } catch (e) { bl = []; }
  try { wl = typeof wfmTiles === 'function' && eng.length ? wfmTiles(eng) : []; } catch (e) { wl = []; }
  const T = (list, id) => list.find(t => t.id === id);
  ['people', 'cadence', 'pulse', 'heavy', 'score', 'fb', 'idp', 'wins', 'spof'].forEach(id => put(id, T(tl, id)));
  ['sla', 'aging', 'reopen', 'hyg', 'road'].forEach(id => put(id, T(bl, id)));
  ['low', 'ot'].forEach(id => put(id, T(wl, id)));
  map.promo = { value: eng.filter(e => e.targetTier).length, prev: null, sub: eng.filter(e => /ready/i.test(readinessOf(e) || '')).length + ' ready next cycle or now' };
  map.people.value = eng.length;
  LD_LIVE_CACHE = { key, map };
  return map;
}
function ldLiveDef(id) { return LD_LIVE.find(x => x.id === id) || null; }

/* ------------------------------ KPIs ------------------------------ */
function kpiById(id) { return LD().kpis.find(k => k.id === id) || null; }
function kpiCur(k) { if (!k) return null; if (k.src) { const m = ldLiveMap()[k.src]; return m ? m.value : null; } return num(k.cur); }
function kpiPrev(k) {
  if (!k) return null;
  if (!k.src && num(k.prev) != null) return num(k.prev);
  const per = ldPeriod(); const h = (k.hist || []).filter(x => x.p !== per && num(x.v) != null);
  if (h.length) return num(h[h.length - 1].v);
  if (k.src) { const m = ldLiveMap()[k.src]; return m ? m.prev : null; }
  return null;
}
function kpiUnit(k) { return k.src && !k.unit ? (ldLiveDef(k.src) || {}).unit || '' : k.unit || ''; }
function kpiStatus(k) {
  const cur = kpiCur(k), t = num(k.target), lower = k.better === 'lower';
  if (cur == null) return { label: 'No result', tone: 'muted', pct: null, key: 'none' };
  if (t == null) return { label: 'No target', tone: 'muted', pct: null, key: 'none' };
  let pct;
  if (lower) pct = cur <= 0 ? (t >= 0 ? 100 : 0) : Math.round(Math.max(0, t) / cur * 100);
  else pct = t === 0 ? (cur >= 0 ? 100 : 0) : Math.round(cur / t * 100);
  const on = lower ? cur <= t : cur >= t;
  const near = lower ? cur <= (t === 0 ? 1 : t * 1.1) : cur >= t * 0.9;
  return on ? { label: 'On track', tone: 'good', pct, key: 'on' } : near ? { label: 'Watch', tone: 'watch', pct, key: 'watch' } : { label: 'Off track', tone: 'bad', pct, key: 'off' };
}
function kpiDelta(k) { const c = kpiCur(k), p = kpiPrev(k); return c == null || p == null ? null : round1(c - p); }
function ldKpisSorted(aud) {
  const order = LD_CAT_ORDER[aud] || LD_CAT_ORDER.def;
  return LD().kpis.filter(k => k.name).slice().sort((a, b) => {
    const ia = order.indexOf(a.cat), ib = order.indexOf(b.cat);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
}
function ldSnapshot() {
  const per = ldPeriod(); let n = 0;
  LD().kpis.forEach(k => {
    const v = kpiCur(k); if (v == null) return;
    k.hist = (k.hist || []).filter(x => x.p !== per); k.hist.push({ p: per, v, d: todayISO() }); n++;
    k.hist.sort((a, b) => String(a.d || '').localeCompare(String(b.d || '')));
    if (k.hist.length > 12) k.hist = k.hist.slice(-12);
  });
  LD().snap = todayISO();
  return n;
}
function ldHistPeriods() { const m = {}; LD().kpis.forEach(k => (k.hist || []).forEach(h => { if (!h.p) return; const d = h.d || ''; if (m[h.p] == null || d < m[h.p]) m[h.p] = d; })); return Object.keys(m).sort((a, b) => String(m[a]).localeCompare(String(m[b])) || a.localeCompare(b)); }

/* ------------------------------ OKRs ------------------------------ */
function krCur(kr) { if (kr.kpi) { const k = kpiById(kr.kpi); if (k) return kpiCur(k); } return num(kr.cur); }
function krUnit(kr) { if (kr.kpi) { const k = kpiById(kr.kpi); if (k) return kpiUnit(k); } return kr.unit || ''; }
function krProgress(kr) {
  const t = num(kr.target), c = krCur(kr); if (t == null || c == null) return null;
  const b = num(kr.base) == null ? (t >= c && t > 0 ? 0 : null) : num(kr.base);
  if (b == null) return c <= t ? 100 : Math.max(0, Math.min(100, Math.round(t / c * 100)));
  if (t === b) return (t >= b ? c >= t : c <= t) ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round((c - b) / (t - b) * 100)));
}
function okrProgress(o) { const ps = (o.krs || []).filter(k => k.kr).map(krProgress).filter(v => v != null); return ps.length ? Math.round(avg(ps)) : null; }
function okrExpected(o) {
  const r = ldRange(); const s = o.start || r.start, e = o.due || r.end;
  const tot = daysBetween(s, e), gone = daysBetween(s, todayISO());
  if (!tot || tot <= 0 || gone == null) return null;
  return Math.max(0, Math.min(100, Math.round(gone / tot * 100)));
}
function okrStatus(o) {
  if (o.status) return { label: o.status, tone: tone(o.status) || 'muted', auto: false };
  const p = okrProgress(o), x = okrExpected(o);
  if (p == null) return { label: 'No results yet', tone: 'muted', auto: true };
  if (p >= 100) return { label: 'Done', tone: 'good', auto: true };
  const gap = x == null ? 0 : x - p;
  return gap <= 10 ? { label: 'On track', tone: 'good', auto: true } : gap <= 25 ? { label: 'At risk', tone: 'watch', auto: true } : { label: 'Off track', tone: 'bad', auto: true };
}
function ldOkrs() { return LD().okrs.filter(o => o.title); }
function pillarName(id) { const p = LD().pillars.find(x => x.id === id); return p ? p.name : (id || ''); }
function pillarOptions() { return [{ v: '', l: '—' }].concat(LD().pillars.filter(p => p.name).map(p => ({ v: p.id, l: p.name }))); }
function kpiOptions() { return [{ v: '', l: '— typed —' }].concat(LD().kpis.filter(k => k.name).map(k => ({ v: k.id, l: k.name }))); }
function liveOptions() { return [{ v: '', l: 'Typed in' }].concat(LD_LIVE.map(x => ({ v: x.id, l: 'Live: ' + x.l }))); }

/* ------------------------------ risks, asks, achievements ------------------------------ */
const LMH_N = { Low: 1, Medium: 2, High: 3 };
function riskScore(r) { return (LMH_N[r.impact] || 0) * (LMH_N[r.like] || 0); }
function riskTone(r) { const s = riskScore(r); return s >= 6 ? 'bad' : s >= 3 ? 'watch' : s ? 'good' : 'muted'; }
function ldRisks(all) { return LD().risks.filter(r => r.risk && (all || r.status !== 'Closed')).sort((a, b) => riskScore(b) - riskScore(a)); }
function ldAsks(all) { return LD().asks.filter(a => a.ask && (all || a.status === 'Raised' || a.status === 'Pending' || !a.status)); }
function ldWins(all) {
  const r = ldRange();
  return LD().wins.filter(w => w.title && w.inc !== 'No' && (all || !w.date || (w.date >= addDays(r.start, -1) && w.date <= addDays(r.end, 1)))).sort(byDateDesc());
}
function ldWinsAll() { return LD().wins.filter(w => w.title && w.inc !== 'No').sort(byDateDesc()); }
function ldPriorities() { return LD().priorities.filter(p => p.text); }

/* ------------------------------ mandatory deliverables ------------------------------ */
function ldDue(dl) {
  if (!dl.due) return { state: 'none', label: 'No date', tone: 'muted', days: null };
  if (dl.cadence === 'One-off' && (dl.status === 'Submitted' || dl.status === 'Approved')) return { state: 'done', label: dl.status, tone: 'good', days: null };
  const days = daysBetween(todayISO(), dl.due);
  if (days < 0) return { state: 'over', label: 'Overdue ' + plural(-days, 'day'), tone: 'bad', days };
  if (days === 0) return { state: 'soon', label: 'Due today', tone: 'bad', days };
  if (days <= 7) return { state: 'soon', label: 'Due in ' + plural(days, 'day'), tone: 'bad', days };
  if (days <= 30) return { state: 'next', label: 'Due ' + fmtShort(dl.due), tone: 'watch', days };
  return { state: 'later', label: 'Due ' + fmtDate(dl.due), tone: 'muted', days };
}
function ldDelivs() { return LD().deliverables.filter(d => d.name).slice().sort((a, b) => String(a.due || '9999').localeCompare(String(b.due || '9999'))); }
function ldUrgent() { return ldDelivs().filter(d => { const s = ldDue(d).state; return s === 'over' || s === 'soon'; }); }
function ldRoll(dl) {
  const step = { Weekly: 0, Monthly: 1, Quarterly: 3, 'Half-yearly': 6, Annual: 12 }[dl.cadence];
  dl.last = todayISO();
  if (dl.cadence === 'One-off' || step == null) { dl.status = 'Submitted'; return; }
  let nd = dl.due || todayISO();
  do { nd = dl.cadence === 'Weekly' ? addDays(nd, 7) : ldAddMonths(nd, step); } while (nd <= todayISO());
  dl.due = nd; dl.status = 'Not started';
}
function ldFormatFt(f) { return f === 'Workbook' || f === 'Dashboard' ? 'xlsx' : f === 'Memo' ? 'docx' : 'pptx'; }
function ldAudKey(label) { const a = LD_AUD.find(x => x.s === label || x.l === label || x.v === label); return a ? a.v : 'leadership'; }

/* ------------------------------ the headline numbers and the story ------------------------------ */
function ldNumbers() {
  const okrs = ldOkrs(); const st = okrs.map(okrStatus);
  const okrOn = st.filter(s => s.label === 'On track' || s.label === 'Done').length;
  const prog = okrs.map(okrProgress).filter(v => v != null);
  const kpis = LD().kpis.filter(k => k.name); const ks = kpis.map(kpiStatus);
  const kpiN = ks.filter(s => s.key !== 'none').length, kpiOn = ks.filter(s => s.key === 'on').length;
  const risks = ldRisks(); const high = risks.filter(r => riskScore(r) >= 6);
  return { okrN: okrs.length, okrOn, okrOff: st.filter(s => s.label === 'Off track').length, okrRisk: st.filter(s => s.label === 'At risk').length,
    krAvg: prog.length ? Math.round(avg(prog)) : null, kpiN, kpiOn, kpiOff: ks.filter(s => s.key === 'off').length, kpiWatch: ks.filter(s => s.key === 'watch').length,
    wins: ldWins().length, risks: risks.length, high: high.length, asks: ldAsks().length, urgent: ldUrgent().length };
}
function ldAutoBluf() {
  const n = ldNumbers(); const parts = [];
  if (n.okrN) parts.push(n.okrOn + ' of ' + n.okrN + ' objectives on track');
  if (n.kpiN) parts.push(n.kpiOn + ' of ' + n.kpiN + ' KPIs at target');
  let s = parts.length ? cap1(parts.join(' and ')) : 'Strategy and results for ' + ldPeriod();
  const ask = ldAsks()[0]; const risk = ldRisks()[0];
  s += '.';
  if (ask) s += ' Decision needed: ' + clip(ask.ask, 90).replace(/[.\s]+$/, '') + '.';
  else if (risk && riskScore(risk) >= 6) s += ' Top risk: ' + clip(risk.risk, 90).replace(/[.\s]+$/, '') + '.';
  return s;
}
function ldLower(s) { s = String(s || ''); return /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
function ldAutoMessages() {
  const n = ldNumbers(); const out = [];
  const okrs = ldOkrs().map(o => ({ o, p: okrProgress(o), st: okrStatus(o) }));
  if (okrs.length) {
    const best = okrs.filter(x => x.p != null).sort((a, b) => b.p - a.p)[0];
    const worst = okrs.filter(x => x.st.label === 'Off track' || x.st.label === 'At risk').sort((a, b) => (a.p || 0) - (b.p || 0))[0];
    out.push(n.okrOn + ' of ' + n.okrN + ' objectives on track, average key-result progress ' + ldPct(n.krAvg) + (best ? '; strongest: “' + clip(best.o.title, 60) + '” at ' + best.p + '%' : '') + '.');
    if (worst) out.push('Needs focus: “' + clip(worst.o.title, 70) + '” is ' + worst.st.label.toLowerCase() + ' at ' + ldPct(worst.p) + ' against ' + ldPct(okrExpected(worst.o)) + ' of the period gone.');
  }
  const kp = LD().kpis.filter(k => k.name).map(k => ({ k, s: kpiStatus(k) })).filter(x => x.s.key !== 'none');
  if (kp.length) {
    const good = kp.filter(x => x.s.key === 'on').sort((a, b) => (b.s.pct || 0) - (a.s.pct || 0))[0];
    const bad = kp.filter(x => x.s.key === 'off').sort((a, b) => (a.s.pct || 0) - (b.s.pct || 0))[0];
    out.push(n.kpiOn + ' of ' + n.kpiN + ' KPIs at or better than target' + (good ? '; ' + good.k.name + ' ' + ldFmt(kpiCur(good.k), kpiUnit(good.k)) + ' against ' + ldFmt(good.k.target, kpiUnit(good.k)) : '') + (bad ? '; off track: ' + bad.k.name + ' ' + ldFmt(kpiCur(bad.k), kpiUnit(bad.k)) + ' against ' + ldFmt(bad.k.target, kpiUnit(bad.k)) : '') + '.');
  }
  const w = ldWins();
  if (w.length) out.push(plural(w.length, 'achievement') + ' this period, including ' + ldLower(clip(w[0].title, 90)) + (w[0].impact ? ' (' + ldLower(clip(w[0].impact, 60)) + ')' : '') + '.');
  const lv = ldLiveMap();
  if (activeEngineers().length) out.push('Team of ' + activeEngineers().length + ': weekly 1:1s held ' + ldFmt(lv.cadence && lv.cadence.value, '%') + ', ' + plural(lv.spof ? lv.spof.value || 0 : 0, 'single point of failure', 'single points of failure') + ', ' + plural(lv.promo ? lv.promo.value : 0, 'person', 'people') + ' on a promotion track.');
  if (n.asks) out.push(plural(n.asks, 'decision') + ' needed from leadership' + (ldAsks()[0] ? ', starting with ' + ldLower(clip(ldAsks()[0].ask, 80)) : '') + '.');
  else if (n.high) out.push(plural(n.high, 'high risk') + ' open, led by ' + ldLower(clip(ldRisks()[0].risk, 80)) + '.');
  return out.slice(0, 5);
}
function ldBluf() { return String(LD().summary.bluf || '').trim() || ldAutoBluf(); }
function ldMessages() { const m = lines(LD().summary.messages); return m.length ? m.slice(0, 6) : ldAutoMessages(); }
function cap1L(s) { s = String(s || ''); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function ldTeamLines() {
  const eng = activeEngineers(); if (!eng.length) return [];
  const lv = ldLiveMap(); const out = [];
  const v = id => lv[id] && lv[id].value != null ? lv[id].value : null;
  if (v('pulse') != null) out.push('Team pulse ' + v('pulse') + ' out of 100' + (lv.pulse.prev != null && lv.pulse.prev !== v('pulse') ? ' (' + (v('pulse') > lv.pulse.prev ? 'up' : 'down') + ' from ' + lv.pulse.prev + ')' : '') + '.');
  if (v('cadence') != null) out.push('Weekly 1:1s held for ' + v('cadence') + '% of the team over the last four weeks.');
  if (v('heavy') != null) out.push(v('heavy') + '% of recorded weeks were heavy-load weeks' + (v('heavy') >= 30 ? ' — workload is a risk to watch' : '') + '.');
  const sp = spofSkills();
  out.push(sp.length ? plural(sp.length, 'skill') + ' still depend on one person; ' + sp.filter(s => spofPlan(s.id).backup).length + ' have a backup in training.' : 'Every critical skill has at least two people who can cover it.');
  if (v('promo')) out.push(plural(v('promo'), 'person', 'people') + ' on a promotion track; ' + lv.promo.sub + '.');
  if (v('fb') != null) out.push('360 feedback average ' + v('fb') + ' out of 5.');
  if (v('low') != null && v('low') > 0) out.push(plural(v('low'), 'day') + ' below minimum staffing in the next four weeks.');
  return out.slice(0, 6);
}
/* team tiles for the pack: numbers only, never names */
function ldTeamTiles() {
  const eng = activeEngineers(); if (!eng.length) return [];
  let tl = [], bl = [];
  try { tl = teamTiles(eng); } catch (e) { tl = []; }
  try { bl = bizTiles(); } catch (e) { bl = []; }
  const all = tl.concat(bl); const pick = ids => ids.map(id => all.find(t => t.id === id)).filter(t => t && t.value != null && t.value !== '—');
  return pick(['people', 'cadence', 'pulse', 'heavy', 'score', 'idp', 'spof', 'sla', 'fb', 'wins']).slice(0, 8);
}

/* ------------------------------ suggestions from the records ------------------------------ */
function ldSeen(list, key, text) { const t = String(text || '').trim().toLowerCase(); return !t || list.some(x => String(x[key] || '').trim().toLowerCase() === t); }
function ldSuggestWins() {
  const out = []; const since = addDays(todayISO(), -120); const have = LD().wins;
  activeEngineers().forEach(e => {
    (e.impact || []).filter(i => i.title && (i.date || '') >= since).forEach(i => out.push({ title: i.title, impact: i.result || '', who: e.name, date: i.date || '', src: 'Impact log' }));
    sessionsOf(e, 'weekly').filter(s => s.topWin && s.date >= addDays(todayISO(), -60)).forEach(s => out.push({ title: s.topWin, impact: '', who: e.name, date: s.date, src: 'Weekly 1:1' }));
  });
  S.manager.upward.filter(u => u.date >= since).forEach(u => (u.wins || []).filter(w => w.win).forEach(w => out.push({ title: w.win, impact: w.metric || '', who: '', date: u.date, src: 'Upward 1:1' })));
  const seen = new Set();
  return out.filter(x => { const k = x.title.trim().toLowerCase(); if (seen.has(k) || ldSeen(have, 'title', x.title)) return false; seen.add(k); return true; })
    .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 12);
}
function ldSuggestRisks() {
  const out = []; const have = LD().risks;
  spofSkills().forEach(k => { const p = spofPlan(k.id); const cov = coverage(k.id);
    out.push({ risk: 'Single point of failure: ' + k.name + (cov.count === 0 ? ' — no one at the required level' : cov.count === 1 ? ' depends on one person' : ' has too few experts'), area: 'People & capacity', impact: 'High', like: p.backup ? 'Low' : 'Medium', mitigation: p.backup ? 'Backup in training (' + (p.status || 'Not started') + ')' : 'Name a backup and run a shadowing drill', src: 'Skill matrix' }); });
  ldOkrs().forEach(o => { const st = okrStatus(o); if (st.label === 'Off track' || st.label === 'At risk') out.push({ risk: 'Objective “' + clip(o.title, 70) + '” is ' + st.label.toLowerCase() + ' (' + ldPct(okrProgress(o)) + ' done, ' + ldPct(okrExpected(o)) + ' of the period gone)', area: 'Delivery', impact: st.label === 'Off track' ? 'High' : 'Medium', like: 'Medium', mitigation: '', src: 'OKRs' }); });
  LD().kpis.filter(k => k.name && kpiStatus(k).key === 'off').forEach(k => out.push({ risk: k.name + ' off track: ' + ldFmt(kpiCur(k), kpiUnit(k)) + ' against a target of ' + ldFmt(k.target, kpiUnit(k)), area: k.cat === 'Financial' ? 'Financial' : k.cat === 'People & talent' ? 'People & capacity' : k.cat === 'Customer' ? 'Customer' : 'Delivery', impact: 'Medium', like: 'High', mitigation: '', src: 'KPIs' }));
  const lv = ldLiveMap();
  if (lv.heavy && lv.heavy.value >= 30) out.push({ risk: 'Sustained heavy workload: ' + lv.heavy.value + '% of recorded weeks were heavy in the last four weeks', area: 'People & capacity', impact: 'High', like: 'Medium', mitigation: 'Rebalance the queue and on-call rota', src: 'Weekly 1:1s' });
  if (lv.low && lv.low.value > 0) out.push({ risk: 'Coverage gap: ' + plural(lv.low.value, 'day') + ' below minimum staffing in the next four weeks', area: 'People & capacity', impact: 'Medium', like: 'High', mitigation: 'Move leave or add weekend cover', src: 'Schedule & leave' });
  const up = S.manager.upward.slice().sort(byDateDesc()).slice(0, 3);
  up.forEach(u => (u.risks || []).filter(r => r.risk).forEach(r => out.push({ risk: r.risk, area: r.type === 'Retention risk' ? 'People & capacity' : r.type === 'Fragile account' ? 'Customer' : 'Delivery', impact: r.impact || 'Medium', like: 'Medium', mitigation: r.mitigation || '', src: 'Upward 1:1 ' + fmtShort(u.date) })));
  const seen = new Set();
  return out.filter(x => { const k = x.risk.toLowerCase(); if (seen.has(k) || ldSeen(have, 'risk', x.risk)) return false; seen.add(k); return true; }).slice(0, 10);
}
function ldSuggestAsks() {
  const out = []; const have = LD().asks;
  S.manager.upward.concat(S.manager.exec).slice().sort(byDateDesc()).slice(0, 6).forEach(u => (u.asks || []).filter(a => a.ask && a.status !== 'Agreed' && a.status !== 'Declined').forEach(a => out.push({ ask: a.ask, from: a.from || '', src: ((typeof EXEC_TYPES !== 'undefined' && EXEC_TYPES[u.type]) ? EXEC_TYPES[u.type].short : (u.type || 'Review')) + ' ' + fmtShort(u.date) })));
  const seen = new Set();
  return out.filter(x => { const k = x.ask.toLowerCase(); if (seen.has(k) || ldSeen(have, 'ask', x.ask)) return false; seen.add(k); return true; }).slice(0, 8);
}
function ldHasContent() { const L = LD(); return !!(L.okrs.length || L.kpis.length || L.wins.length || L.risks.length || L.asks.length || L.pillars.length || L.strategy.statement || L.strategy.vision); }

/* =====================================================================
   Reporting analytics (v3.2): week grids, scorecard, 360, impact,
   activity, cadence, growth and business series, tiles and people cards.
   Shared by the Reports screens and the Excel, PowerPoint and Word files.
   ===================================================================== */
/* heat-map bins: light-theme fill and ink (hex) for the exported files; the app uses the matching CSS tokens */
const HEAT = {
  dv1: ['F4A6A9', '5C0B12'], dv2: ['FBD3D4', '751D1F'], dv3: ['FDEBC8', '5C3B00'], dv4: ['CDEBC7', '0E4A0E'], dv5: ['8DD08A', '073B07'],
  sq0: ['F3F3F3', '8A8A8A'], sq1: ['E3EEFA', '0E3A66'], sq2: ['C7DFF7', '0E3A66'], sq3: ['9FC9F2', '0A2E4F'], sq4: ['5EA4E6', '04223F'], sq5: ['0F6CBD', 'FFFFFF'],
  enL: ['CFEFE4', '0B4A33'], enB: ['CFE4FA', '0E3A66'], enH: ['F9D0B4', '6A2A00'],
  na: ['F7F7F7', '9E9E9E'], nu: ['EDEDED', '424242'], base: ['E6E6E6', '616161'],
  l0: ['FDE7E9', '242424'], l1: ['FFF4CE', '242424'], l2: ['DFF6DD', '242424'], l3: ['9FD89F', '242424']
};
const HEAT_LEGENDS = {
  pulse: [['dv1', 'Below 40'], ['dv2', '40–54'], ['dv3', '55–69'], ['dv4', '70–84'], ['dv5', '85+'], ['na', 'No 1:1']],
  rating: [['dv1', 'Below 2.5'], ['dv2', '2.5–2.9'], ['dv3', '3.0–3.4'], ['dv4', '3.5–4.2'], ['dv5', '4.3–5'], ['na', 'No ratings']],
  pct: [['dv1', 'Off track, under 80%'], ['dv2', 'Off track'], ['dv3', 'Watch'], ['dv4', 'On track'], ['dv5', '110%+ of target'], ['base', 'Baseline month'], ['na', 'No result']],
  energy: [['enL', 'Light'], ['enB', 'Balanced'], ['enH', 'Heavy'], ['na', 'Not recorded']],
  fatigue: [['dv4', 'None'], ['dv3', 'Some'], ['dv1', 'High'], ['na', 'Not recorded']],
  held: [['dv4', 'Held'], ['dv2', 'Missed'], ['nu', 'This week, still open'], ['na', 'Before they joined']],
  state: [['dv4', 'Done / on time'], ['dv3', 'Due'], ['dv2', 'Overdue'], ['na', 'Not applicable']],
  rubric: [['dv5', 'Exceeds'], ['dv4', 'Meets'], ['dv3', 'Partially'], ['dv2', 'Not yet'], ['na', 'Not assessed']],
  flight: [['dv4', 'Low'], ['dv3', 'Medium'], ['dv1', 'High'], ['na', 'Not set']],
  level: [['l0', '0 none'], ['l1', '1 learning'], ['l2', '2 independent'], ['l3', '3 expert'], ['na', 'Not rated']],
  count: [['sq0', 'None'], ['sq1', 'Few'], ['sq3', 'Some'], ['sq5', 'Most']],
  rel: [['dv1', 'Weakest weeks'], ['dv3', 'Middle'], ['dv5', 'Strongest weeks'], ['na', 'No figure']],
  gap: [['dv1', '0.5+ below team'], ['dv2', 'Below team'], ['nu', 'In line'], ['dv4', 'Above team'], ['dv5', '0.5+ above team'], ['na', 'No ratings']]
};
function heatHex(bin) { return (HEAT[bin] || HEAT.na)[0]; }
function heatInk(bin) { return (HEAT[bin] || HEAT.na)[1]; }
function binPulse(v) { return v == null ? 'na' : v < 40 ? 'dv1' : v < 55 ? 'dv2' : v < 70 ? 'dv3' : v < 85 ? 'dv4' : 'dv5'; }
function binRating(v) { return v == null ? 'na' : v < 2.5 ? 'dv1' : v < 3 ? 'dv2' : v < 3.5 ? 'dv3' : v < 4.25 ? 'dv4' : 'dv5'; }
function binGap(d) { return d == null ? 'na' : d <= -0.5 ? 'dv1' : d < -0.15 ? 'dv2' : d <= 0.15 ? 'nu' : d < 0.5 ? 'dv4' : 'dv5'; }
function binCount(v, max) { if (!v) return 'sq0'; max = Math.max(1, max || 1); return 'sq' + Math.max(1, Math.min(5, Math.ceil(v / max * 5))); }
function binEnergy(en) { return en === 'Light' ? 'enL' : en === 'Balanced' ? 'enB' : en === 'Heavy' ? 'enH' : 'na'; }
function binFatigue(f) { return f === 'None' ? 'dv4' : f === 'Some' ? 'dv3' : f === 'High' ? 'dv1' : 'na'; }
function binState(st) { return st === 'ok' ? 'dv4' : st === 'due' ? 'dv3' : st === 'over' ? 'dv2' : 'na'; }
function binRubric(st) { return st === 'Exceeds' ? 'dv5' : st === 'Meets' ? 'dv4' : st === 'Partially' ? 'dv3' : st === 'Not yet' ? 'dv2' : 'na'; }
function binLevel(v) { return v == null ? 'na' : 'l' + Math.max(0, Math.min(3, v)); }
function binScore(c) {
  if (!c || c.actual == null) return 'na';
  if (c.baseline) return 'base';
  if (c.status === 'On track') return c.pct != null && c.pct >= 110 ? 'dv5' : 'dv4';
  if (c.status === 'Watch') return 'dv3';
  if (c.status === 'Off track') return c.pct != null && c.pct < 80 ? 'dv1' : 'dv2';
  return 'nu';
}
/* relative colour within a row of figures: greener = better than the other columns */
function binRel(v, vals, better) {
  if (v == null) return 'na';
  const xs = vals.filter(x => x != null);
  const lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
  if (!(hi > lo)) return 'nu';
  let p = (v - lo) / (hi - lo); if (better === 'lower') p = 1 - p;
  return 'dv' + Math.max(1, Math.min(5, 1 + Math.floor(p * 4.999)));
}

/* ---------- time axes ---------- */
function rptWeeks(n) {
  const cur = weekStartISO(todayISO(), S.settings.weekStart);
  const out = []; for (let i = (n || 12) - 1; i >= 0; i--) out.push(addDays(cur, -7 * i));
  return out;
}
function rptMonths(n) {
  const t = parseISO(todayISO()); const out = [];
  for (let i = (n || 6) - 1; i >= 0; i--) { const d = new Date(t.getFullYear(), t.getMonth() - i, 1); out.push(d.getFullYear() + '-' + pad2(d.getMonth() + 1)); }
  return out;
}
function monthLabel(k) { const m = /^(\d{4})-(\d{2})$/.exec(k || ''); return m ? MONTHS[Number(m[2]) - 1] + ' ' + m[1].slice(2) : k; }
function rptRange() { const n = Number(UI.rptWeeks) || 12; return [8, 12, 26].indexOf(n) >= 0 ? n : 12; }

/* ---------- people: weekly 1:1 grid (held, pulse, energy, fatigue) ---------- */
function weeklyMap(e) {
  const m = new Map();
  sessionsOf(e, 'weekly').forEach(s => { const ws = weekStartISO(s.date, S.settings.weekStart); if (!m.has(ws)) m.set(ws, s); });
  return m;
}
function weekGrid(eng, weeks) {
  const cur = weekStartISO(todayISO(), S.settings.weekStart);
  const firstWs = weekStartISO(S.settings.day1 || todayISO(), S.settings.weekStart);
  return eng.map(e => {
    const m = weeklyMap(e);
    const joinWs = e.startDate ? weekStartISO(e.startDate, S.settings.weekStart) : '';
    const cells = weeks.map(ws => {
      const s = m.get(ws) || null;
      const na = !s && ((joinWs && ws < joinWs) || ws < firstWs);
      return { ws, s, na, open: !s && ws === cur, held: !!s, pulse: s ? pulseScore(s) : null, energy: s ? s.energy || '' : '', fatigue: s ? s.fatigue || '' : '' };
    });
    return { e, cells };
  });
}
function cellBin(c, measure) {
  if (measure === 'held') return c.held ? 'dv4' : c.na ? 'na' : c.open ? 'nu' : 'dv2';
  if (!c.held) return c.na ? 'na' : 'na';
  if (measure === 'energy') return binEnergy(c.energy);
  if (measure === 'fatigue') return binFatigue(c.fatigue);
  return binPulse(c.pulse);
}
function cellText(c, measure) {
  if (measure === 'held') return c.held ? '✓' : c.na ? '' : c.open ? '…' : '✕';
  if (!c.held) return '';
  if (measure === 'energy') return c.energy ? c.energy.charAt(0) : '';
  if (measure === 'fatigue') return c.fatigue ? c.fatigue.charAt(0) : '';
  return c.pulse == null ? (c.energy ? c.energy.charAt(0) : '') : String(c.pulse);
}
function teamWeekSeries(grid, weeks) {
  return weeks.map((ws, i) => {
    const cells = grid.map(r => r.cells[i]).filter(c => !c.na);
    const pul = cells.map(c => c.pulse).filter(v => v != null);
    const en = cells.filter(c => c.energy);
    return {
      ws, expected: cells.filter(c => !c.open || c.held).length, held: cells.filter(c => c.held).length,
      pulse: pul.length ? Math.round(avg(pul)) : null, light: en.filter(c => c.energy === 'Light').length, balanced: en.filter(c => c.energy === 'Balanced').length,
      heavy: en.filter(c => c.energy === 'Heavy').length, energyN: en.length, fatigueHigh: cells.filter(c => c.fatigue === 'High').length
    };
  });
}
function personWeekRow(e, weeks) { return weekGrid([e], weeks)[0]; }

/* ---------- scorecard ---------- */
function pctOfTarget(m, actual, target) {
  if (actual == null || target == null) return null;
  if (m.better === 'lower') { if (actual <= 0) return 100; if (target <= 0) return Math.max(0, Math.round(100 - actual * 25)); return Math.round(Math.min(200, target / actual * 100)); }
  if (target === 0) return 100;
  return Math.round(Math.min(200, actual / target * 100));
}
function scoreCells(e, period) {
  return scorecardRows(e, period).map(r => ({ m: r.m, actual: r.actual, target: r.target, status: r.status, baseline: !!r.x.baseline, pct: r.x.baseline ? null : pctOfTarget(r.m, r.actual, r.target) }));
}
function scoreGrid(eng, period) { return eng.map(e => ({ e, cells: scoreCells(e, period) })); }
function metricMix(eng, period) {
  return S.settings.metrics.map(m => {
    const d = { 'On track': 0, Watch: 0, 'Off track': 0 };
    eng.forEach(e => { const r = scorecardRows(e, period).find(x => x.m.id === m.id); if (r && !r.x.baseline && d[r.status] != null) d[r.status]++; });
    return { m, d, n: d['On track'] + d.Watch + d['Off track'] };
  });
}
function mixOf(eng, period) { const d = { 'On track': 0, Watch: 0, 'Off track': 0 }; eng.forEach(e => scoreCells(e, period).forEach(c => { if (!c.baseline && d[c.status] != null) d[c.status]++; })); return d; }
/* one person: metrics down, periods across */
function personScoreGrid(e) {
  const pers = periodsOf(e); if (pers.indexOf(curPeriod()) < 0) pers.push(curPeriod());
  const ps = pers.slice(-4);
  return { periods: ps, rows: S.settings.metrics.map(m => ({ m, cells: ps.map(p => scoreCells(e, p).find(c => c.m.id === m.id)) })) };
}
function scoreLabel(c) { return !c || c.actual == null ? '' : fmtMetric(c.actual, c.m.unit); }
function scoreTitle(c) { if (!c || c.actual == null) return 'No result'; return c.m.name + ': ' + fmtMetric(c.actual, c.m.unit) + (c.target != null ? ' · target ' + fmtMetric(c.target, c.m.unit) : '') + (c.baseline ? ' · baseline month' : c.pct != null ? ' · ' + c.pct + '% of target · ' + c.status : ''); }

/* ---------- 360 feedback ---------- */
function fbPersp(kind) { return (S.settings.perspectives[kind || 'eng'] || []).filter(p => p.dims && p.dims.length); }
function fbDimList(kind) { const out = []; fbPersp(kind).forEach(p => p.dims.forEach(d => out.push({ p, dim: d }))); return out; }
function ratedCycle(list) { return (list || []).filter(c => (c.responses || []).some(r => r.ratings && Object.values(r.ratings).some(v => num(v) != null))).sort(byDateDesc('opened'))[0] || null; }
function fbPerson(e) {
  const cy = ratedCycle(e.cycles);
  const persp = fbPersp('eng');
  const latest = latestCycle(e);
  const cover = persp.concat((S.settings.perspectives.eng || []).filter(p => !p.dims || !p.dims.length)).map(p => ({ p, n: latest ? (latest.responses || []).filter(r => r.persp === p.id).length : 0 }));
  if (!cy) return { e, cy: null, latest, cover, persp: persp.map(p => ({ p, avg: null, n: 0 })), dims: [], overall: null, n: 0 };
  const av = cycleAverages(cy, 'eng');
  const pv = persp.map(p => { const xs = av.filter(x => x.pid === p.id && x.avg != null); return { p, avg: xs.length ? avg(xs.map(x => x.avg)) : null, n: (cy.responses || []).filter(r => r.persp === p.id).length }; });
  const all = av.filter(x => x.avg != null);
  return { e, cy, latest, cover, persp: pv, dims: av, overall: all.length ? avg(all.map(x => x.avg)) : null, n: (cy.responses || []).length };
}
function fbTeam(eng) {
  const rows = eng.map(fbPerson);
  const team = fbDimList('eng').map(x => {
    const vals = rows.map(r => r.dims.find(y => y.pid === x.p.id && y.dim === x.dim)).filter(y => y && y.avg != null).map(y => y.avg);
    const dist = [0, 0, 0, 0, 0];
    rows.forEach(r => { if (!r.cy) return; (r.cy.responses || []).filter(q => q.persp === x.p.id).forEach(q => { const v = num(q.ratings && q.ratings[x.dim]); if (v != null && v >= 1 && v <= 5) dist[Math.round(v) - 1]++; }); });
    return { p: x.p, dim: x.dim, avg: vals.length ? avg(vals) : null, n: vals.length, dist };
  });
  const rated = rows.filter(r => r.overall != null);
  return { rows, team, overall: rated.length ? avg(rated.map(r => r.overall)) : null, responses: rows.reduce((t, r) => t + (r.latest ? (r.latest.responses || []).length : 0), 0), rated: rated.length };
}
function fbStage(e) { const c = latestCycle(e); return c ? c.status || 'Planned' : ''; }
function fbStageBin(st) { return /synth|shared|closed|done/i.test(st || '') ? 'dv4' : /collect/i.test(st || '') ? 'dv3' : /plan/i.test(st || '') ? 'nu' : 'na'; }
function myFb() {
  const cy = ratedCycle(S.manager.self360);
  if (!cy) return null;
  const av = cycleAverages(cy, 'mgr');
  return { cy, rows: fbPersp('mgr').map(p => ({ p, dims: p.dims.map(d => av.find(x => x.pid === p.id && x.dim === d)) })) };
}

/* ---------- impact and activity ---------- */
function impactCats(eng) {
  const set = (S.settings.impactCats || []).slice();
  (eng || activeEngineers()).forEach(e => e.impact.forEach(i => { if (i.category && set.indexOf(i.category) < 0) set.push(i.category); }));
  return set;
}
function impactGrid(eng, cats) { return eng.map(e => ({ e, counts: cats.map(c => e.impact.filter(i => i.category === c).length), total: e.impact.length })); }
function impactMonths(eng, months) { return eng.map(e => ({ e, counts: months.map(k => e.impact.filter(i => String(i.date || '').slice(0, 7) === k).length) })); }
/* records logged per day: 1:1s, wins, 360 cycles, reviews (and, for the team, upward 1:1s, wrap-ups and executive reviews) */
function activityDays(eng, team) {
  const m = {};
  const add = d => { if (d) m[d] = (m[d] || 0) + 1; };
  eng.forEach(e => { e.sessions.forEach(s => add(s.date)); e.impact.forEach(i => add(i.date)); (e.cycles || []).forEach(c => add(c.opened)); (e.reviews || []).forEach(r => add(r.date)); });
  if (team) { S.manager.upward.forEach(u => add(u.date)); S.manager.exec.forEach(x => add(x.date)); S.manager.wrapups.filter(w => w.done).forEach(w => add(w.doneAt || addDays(w.weekOf, 4))); }
  return m;
}
function calendarWeeks(n) { return rptWeeks(n || 26); }

/* ---------- cadence and growth ---------- */
const CADENCE_COLS = [['weekly', 'Weekly'], ['monthly', 'Monthly'], ['quarterly', 'Quarterly'], ['discovery', 'Discovery'], ['idp', 'IDP'], ['f360', '360'], ['evidence', 'Evidence']];
function cadenceRow(e) {
  const c = cadence(e); const day = lifeDay();
  const idp = e.idp.finalized ? { state: 'ok', label: 'Finalized ' + fmtShort(e.idp.finalized) } : { state: day > 90 ? 'over' : 'due', label: day > 90 ? 'Not finalized (Day-90 target)' : 'Due by Day 90' };
  const st = fbStage(e);
  const f360 = st ? { state: fbStageBin(st) === 'dv4' ? 'ok' : 'due', label: st } : { state: day > 120 ? 'over' : 'na', label: day > 120 ? 'No cycle yet' : 'Not yet due' };
  const ev = !e.targetTier ? { state: 'na', label: 'No promotion target' } : e.evidenceAudit ? { state: 'ok', label: 'Audited ' + fmtShort(e.evidenceAudit) } : { state: 'due', label: 'Audit 90 days before the review' };
  return { e, cells: [c.weekly, c.monthly, c.quarterly, c.discovery, idp, f360, ev] };
}
function rubricRows(eng) {
  const groups = {};
  eng.filter(e => e.targetTier).forEach(e => {
    const t = tierById(e.targetTier); if (!t || !(t.rubric || []).length) return;
    const q = lastSession(e, 'quarterly');
    const cells = t.rubric.map(c => { const r = q && (q.rubric || []).find(x => x.cid === c.id); return { c, status: r ? r.status || '' : '', ev: evidenceFor(e, c.id).length }; });
    (groups[t.id] = groups[t.id] || { t, rows: [] }).rows.push({ e, cells, readiness: readinessOf(e) });
  });
  return Object.values(groups);
}
function skillDist(eng) {
  return S.settings.skills.map(k => {
    const d = [0, 0, 0, 0]; let un = 0;
    eng.forEach(e => { const v = level(e, k.id); if (v == null) un++; else d[Math.max(0, Math.min(3, v))]++; });
    const cv = coverage(k.id);
    return { k, d, un, cover: cv.count, spof: cv.spof };
  });
}
function readinessMix(eng) { const d = {}; eng.filter(e => e.targetTier).forEach(e => { const r = readinessOf(e) || 'Not assessed'; d[r] = (d[r] || 0) + 1; }); return d; }

/* ---------- business ---------- */
function hygienePct(w) { const t = (w.hygiene || []).reduce((s, h) => s + (num(h.tickets) || 0), 0); const i = (w.hygiene || []).reduce((s, h) => s + (num(h.issues) || 0), 0); return t ? Math.round((t - i) / t * 100) : null; }
const BIZ_METRICS = [{ k: 'sla', l: '7-day SLA', unit: '%', better: 'higher' }, { k: 'aging', l: 'Aging > 5 days', unit: '#', better: 'lower' }, { k: 'reopen', l: 'Reopen rate', unit: '%', better: 'lower' }, { k: 'hyg', l: 'Ticket hygiene', unit: '%', better: 'higher' }];
function wrapSeries(n) {
  return S.manager.wrapups.slice().sort(byDateAsc('weekOf')).map(w => ({ ws: w.weekOf, sla: num(w.sla), aging: num(w.aging), reopen: num(w.reopen), hyg: hygienePct(w), done: !!w.done, priority: w.priority || '', signal: w.signal || '' }))
    .filter(w => w.sla != null || w.aging != null || w.reopen != null || w.hyg != null).slice(-(n || 12));
}
function bizDelta(series, k) { const xs = series.filter(w => w[k] != null); if (!xs.length) return { cur: null, prev: null }; return { cur: xs[xs.length - 1][k], prev: xs.length > 1 ? xs[xs.length - 2][k] : null }; }
function upwardLatest() { return S.manager.upward.slice().sort(byDateDesc())[0] || null; }
/* business update items { t, s } from the latest upward 1:1s (rows or free text) and the latest wrap-up */
function updItems(v, fmt) {
  if (Array.isArray(v)) return v.map(fmt).filter(x => x && x.t);
  return pts(v || '').map(t => ({ t: t.replace(/^[•\-*]\s*/, ''), s: '' }));
}
function bizUpdates() {
  const ups = S.manager.upward.slice().sort(byDateDesc()).slice(0, 3);
  const fmt = {
    wins: r => ({ t: r.win || '', s: r.metric || '' }),
    risks: r => ({ t: r.risk || '', s: [r.impact ? r.impact + ' impact' : '', r.mitigation ? 'mitigation: ' + r.mitigation : ''].filter(Boolean).join(' · '), tone: r.impact === 'High' ? 'bad' : '' }),
    asks: r => ({ t: r.ask || '', s: [r.status, r.from ? 'from ' + r.from : ''].filter(Boolean).join(' · ') }),
    signals: r => ({ t: String(r || ''), s: '' })
  };
  const take = k => { const out = [], seen = new Set(); ups.forEach(u => updItems(u[k], fmt[k]).forEach(x => { const key = x.t.toLowerCase(); if (out.length < 5 && !seen.has(key)) { seen.add(key); out.push(Object.assign({ date: u.date }, x)); } })); return out; };
  const wr = S.manager.wrapups.slice().sort(byDateDesc('weekOf')).filter(w => w.priority || w.signal)[0];
  const sig = take('signals'); if (wr && wr.signal && !sig.some(x => x.t === wr.signal)) sig.push({ t: wr.signal, s: 'weekly wrap-up' });
  return { wins: take('wins'), risks: take('risks'), asks: take('asks'), signals: sig.slice(0, 5), priority: wr ? wr.priority || '' : '', since: ups.length ? ups[ups.length - 1].date : '' };
}
function updText(x) { return x.t + (x.s ? ' — ' + x.s : ''); }
function phaseProgress() {
  return PHASES.map(p => {
    const items = LIFECYCLE.filter(it => it.due >= p.from && it.due <= p.to).map(it => lifecycleStatus(it));
    const done = items.filter(s => s.done).length; const late = items.filter(s => !s.done && s.dueDate < todayISO()).length;
    return { p, n: items.length, done, late };
  });
}

/* ---------- people cards and attention score ---------- */
function personCard(e, weeks) {
  weeks = weeks || rptWeeks(8);
  const row = personWeekRow(e, weeks);
  const c = cadence(e);
  const oa = openActions(e); const od = oa.filter(x => x.a.due && x.a.due < todayISO()).length;
  const sc = mixOf([e], curPeriod());
  const fb = fbPerson(e);
  const ip = idpProgress(e);
  const last4 = row.cells.slice(-4).filter(x => x.held);
  const heavy = last4.filter(x => x.energy === 'Heavy').length, high = last4.filter(x => x.fatigue === 'High').length;
  const pu = pulseOf(e);
  const since90 = addDays(todayISO(), -90);
  const flags = [];
  if (c.weekly.state === 'over') flags.push({ t: 'Weekly 1:1 overdue', tone: 'bad' });
  if (heavy >= 2 || high) flags.push({ t: high ? 'High fatigue' : 'Heavy load ' + heavy + ' of 4 weeks', tone: 'watch' });
  if (od) flags.push({ t: plural(od, 'overdue action'), tone: 'bad' });
  if (sc['Off track']) flags.push({ t: plural(sc['Off track'], 'metric') + ' off track', tone: 'bad' });
  if (pu && pu.score < 50) flags.push({ t: 'Low pulse', tone: 'bad' });
  const score = (c.weekly.state === 'over' ? 3 : 0) + (heavy >= 2 ? 2 : 0) + (high ? 2 : 0) + Math.min(3, od) + sc['Off track'] + (pu && pu.score < 50 ? 2 : 0) + (c.monthly.state === 'over' ? 1 : 0);
  return { e, row, c, oa: oa.length, od, sc, fb, ip, pulse: pu ? pu.score : null, spark: row.cells.map(x => x.pulse), readiness: readinessOf(e), wins90: e.impact.filter(i => i.date >= since90).length, flags, score };
}
function attentionScore(e) { return personCard(e).score; }

/* ---------- tiles ---------- */
function deltaOf(cur, prev) { return cur == null || prev == null ? null : round1(cur - prev); }
function teamTiles(eng, weeks) {
  weeks = weeks || rptWeeks(12);
  const grid = weekGrid(eng, weeks); const ser = teamWeekSeries(grid, weeks);
  const last4 = ser.slice(-4), prev4 = ser.slice(-8, -4);
  const sumH = a => a.reduce((t, w) => t + w.held, 0), sumE = a => a.reduce((t, w) => t + w.expected, 0);
  const cadPct = sumE(last4) ? Math.round(sumH(last4) / sumE(last4) * 100) : null;
  const cadPrev = sumE(prev4) ? Math.round(sumH(prev4) / sumE(prev4) * 100) : null;
  const pulseNow = avg(last4.map(w => w.pulse).filter(v => v != null)), pulsePrev = avg(prev4.map(w => w.pulse).filter(v => v != null));
  const heavyN = last4.reduce((t, w) => t + w.heavy, 0), enN = last4.reduce((t, w) => t + w.energyN, 0);
  const heavyPct = enN ? Math.round(heavyN / enN * 100) : null;
  let open = 0, overdue = 0, needMe = 0;
  eng.forEach(e => { openActions(e).forEach(x => { open++; if (x.a.due && x.a.due < todayISO()) overdue++; }); openBlockers(e).forEach(x => { if (x.b.needsMe === 'Yes') needMe++; }); });
  const per = curPeriod(); const mx = mixOf(eng, per); const mxN = mx['On track'] + mx.Watch + mx['Off track'];
  const fb = fbTeam(eng);
  const ips = eng.map(idpProgress).filter(v => v != null);
  const months = rptMonths(6); const im = impactMonths(eng, months); const imSer = months.map((k, i) => im.reduce((t, r) => t + r.counts[i], 0));
  const since90 = addDays(todayISO(), -90);
  const wins90 = eng.reduce((t, e) => t + e.impact.filter(i => i.date >= since90).length, 0);
  const sp = spofSkills();
  return [
    { id: 'people', label: 'People', value: String(eng.length), sub: plural(eng.filter(e => e.targetTier).length, 'on a promotion track', 'on a promotion track'), icon: 'people' },
    { id: 'cadence', label: 'Weekly 1:1s held', value: cadPct == null ? '—' : cadPct + '%', sub: 'last 4 weeks', tone: cadPct == null ? '' : cadPct >= 90 ? 'good' : cadPct >= 75 ? 'watch' : 'bad', spark: ser.map(w => w.expected ? Math.round(w.held / w.expected * 100) : null), kind: 'col', delta: deltaOf(cadPct, cadPrev), unit: ' pts', icon: 'chat' },
    { id: 'pulse', label: (S.settings.pulseLabel || 'Pulse') + ' (team)', value: pulseNow == null ? '—' : String(Math.round(pulseNow)), sub: 'out of 100 · last 4 weeks', tone: pulseNow == null ? '' : pulseTone(pulseNow), spark: ser.map(w => w.pulse), delta: deltaOf(pulseNow == null ? null : Math.round(pulseNow), pulsePrev == null ? null : Math.round(pulsePrev)), icon: 'trend' },
    { id: 'heavy', label: 'Heavy-load weeks', value: heavyPct == null ? '—' : heavyPct + '%', sub: 'of recorded weeks · last 4', tone: heavyPct == null ? '' : heavyPct >= 30 ? 'bad' : heavyPct >= 15 ? 'watch' : 'good', spark: ser.map(w => w.energyN ? Math.round(w.heavy / w.energyN * 100) : null), kind: 'col', lowerBetter: true, icon: 'warn' },
    { id: 'actions', label: 'Open actions', value: String(open), sub: overdue ? overdue + ' overdue' + (needMe ? ' · ' + needMe + ' blockers need you' : '') : needMe ? needMe + ' blockers need you' : 'none overdue', tone: overdue ? 'bad' : '', icon: 'check' },
    { id: 'score', label: 'Scorecard on track', value: mxN ? Math.round(mx['On track'] / mxN * 100) + '%' : '—', sub: mxN ? mx['On track'] + ' of ' + mxN + ' results · ' + per : 'no results for ' + per, tone: mxN ? (mx['Off track'] ? 'watch' : 'good') : '', icon: 'target' },
    { id: 'fb', label: '360 average', value: fb.overall == null ? '—' : fb.overall.toFixed(1), sub: fb.overall == null ? 'no ratings yet' : 'out of 5 · ' + plural(fb.rated, 'person', 'people') + ' rated', tone: fb.overall == null ? '' : fb.overall >= 4 ? 'good' : fb.overall >= 3.5 ? '' : 'watch', icon: 'people' },
    { id: 'idp', label: 'IDP progress', value: ips.length ? Math.round(avg(ips)) + '%' : '—', sub: eng.filter(e => e.idp.finalized).length + ' of ' + eng.length + ' finalized', icon: 'target' },
    { id: 'wins', label: 'Wins logged', value: String(wins90), sub: 'last 90 days', spark: imSer, kind: 'col', icon: 'star' },
    { id: 'spof', label: 'Single points of failure', value: matrixFill() ? String(sp.length) : '—', sub: !matrixFill() ? 'no skills rated yet' : sp.length ? sp.filter(s => spofPlan(s.id).backup).length + ' with a backup in training' : 'every rated skill covered', tone: !matrixFill() ? '' : sp.length ? 'watch' : 'good', icon: 'matrix' }
  ];
}
function bizTiles() {
  const ser = wrapSeries(12);
  const t = BIZ_METRICS.map(m => {
    const d = bizDelta(ser, m.k);
    const dl = deltaOf(d.cur, d.prev);
    const good = dl == null || dl === 0 ? null : (m.better === 'lower' ? dl < 0 : dl > 0);
    return { id: m.k, label: m.l, value: fmtMetric(d.cur, m.unit), sub: d.prev != null ? 'previous week ' + fmtMetric(d.prev, m.unit) : d.cur != null ? 'first reading' : 'add it in the weekly wrap-up', spark: ser.map(w => w[m.k]), delta: dl, unit: m.unit === '%' ? ' pts' : '', lowerBetter: m.better === 'lower', tone: good == null ? '' : good ? 'good' : 'watch', icon: m.k === 'sla' ? 'timer' : m.k === 'aging' ? 'cal' : m.k === 'reopen' ? 'reset' : 'check' };
  });
  const road = S.manager.roadmap.filter(r => r.name);
  const rp = road.length ? Math.round(avg(road.map(r => num(r.pct) || 0))) : null;
  const pp = phaseProgress(); const lcN = pp.reduce((s, x) => s + x.n, 0), lcD = pp.reduce((s, x) => s + x.done, 0), lcL = pp.reduce((s, x) => s + x.late, 0);
  const since30 = addDays(todayISO(), -30);
  const up30 = S.manager.upward.filter(u => u.date >= since30).length;
  t.push({ id: 'road', label: 'Roadmap progress', value: rp == null ? '—' : rp + '%', sub: road.length ? plural(road.length, 'milestone') + ' · ' + road.filter(r => (num(r.pct) || 0) >= 100).length + ' done' : 'add milestones in the wrap-up', icon: 'lifecycle' });
  t.push({ id: 'life', label: 'Lifecycle plan', value: lcN ? Math.round(lcD / lcN * 100) + '%' : '—', sub: lcD + ' of ' + lcN + ' steps done' + (lcL ? ' · ' + lcL + ' overdue' : ''), tone: lcL ? 'watch' : '', icon: 'lifecycle' });
  t.push({ id: 'upward', label: 'Upward 1:1s', value: String(up30), sub: 'last 30 days · ' + S.manager.upward.length + ' in total', icon: 'up' });
  t.push({ id: 'exec', label: 'Executive reviews', value: String(S.manager.exec.length), sub: S.manager.exec.length ? 'latest ' + fmtShort(S.manager.exec.slice().sort(byDateDesc())[0].date) : 'none yet', icon: 'deck' });
  return t;
}
function bizTiles8(eng) { const b = bizTiles().filter(t => t.id !== 'exec'); const sc = teamTiles(eng || activeEngineers()).find(t => t.id === 'score'); b.splice(4, 0, sc); return b;
}
function personTiles(e, weeks) {
  weeks = weeks || rptWeeks(12);
  const row = personWeekRow(e, weeks); const cells = row.cells.filter(c => !c.na);
  const held = cells.filter(c => c.held).length, exp = cells.filter(c => c.held || !c.open).length;
  const pu = row.cells.map(c => c.pulse); const pv = pu.filter(v => v != null);
  const heavy = row.cells.filter(c => c.energy === 'Heavy').length;
  const oa = openActions(e); const od = oa.filter(x => x.a.due && x.a.due < todayISO()).length;
  const mx = mixOf([e], curPeriod()); const mxN = mx['On track'] + mx.Watch + mx['Off track'];
  const fb = fbPerson(e); const ip = idpProgress(e);
  const months = rptMonths(6); const im = impactMonths([e], months)[0].counts;
  return [
    { id: 'held', label: 'Weekly 1:1s held', value: exp ? held + '/' + exp : '—', sub: 'last ' + weeks.length + ' weeks', tone: exp ? (held / exp >= 0.9 ? 'good' : held / exp >= 0.75 ? 'watch' : 'bad') : '', spark: row.cells.map(c => c.held ? 1 : c.na ? null : 0), kind: 'col', icon: 'chat' },
    { id: 'pulse', label: S.settings.pulseLabel || 'Pulse', value: pv.length ? String(pv[pv.length - 1]) : '—', sub: pv.length ? 'average ' + Math.round(avg(pv)) + ' over ' + pv.length + ' check-ins' : 'no pulse yet', tone: pv.length ? pulseTone(pv[pv.length - 1]) : '', spark: pu, delta: pv.length > 1 ? pv[pv.length - 1] - pv[pv.length - 2] : null, icon: 'trend' },
    { id: 'heavy', label: 'Heavy weeks', value: String(heavy), sub: 'of ' + held + ' recorded', tone: heavy >= 3 ? 'bad' : heavy >= 2 ? 'watch' : '', icon: 'warn' },
    { id: 'actions', label: 'Open actions', value: String(oa.length), sub: od ? od + ' overdue' : 'none overdue', tone: od ? 'bad' : '', icon: 'check' },
    { id: 'score', label: 'Scorecard', value: mxN ? mx['On track'] + '/' + mxN : '—', sub: mxN ? 'on track · ' + curPeriod() : 'no results for ' + curPeriod(), tone: mxN ? (mx['Off track'] ? 'bad' : mx.Watch ? 'watch' : 'good') : '', icon: 'target' },
    { id: 'fb', label: '360 average', value: fb.overall == null ? '—' : fb.overall.toFixed(1), sub: fb.cy ? fb.cy.type + ' · ' + plural(fb.n, 'response') : 'no ratings yet', icon: 'people' },
    { id: 'idp', label: 'IDP progress', value: ip == null ? '—' : Math.round(ip) + '%', sub: e.idp.finalized ? 'finalized ' + fmtShort(e.idp.finalized) : 'not finalized', tone: e.idp.finalized ? '' : 'watch', icon: 'target' },
    { id: 'wins', label: 'Wins logged', value: String(e.impact.length), sub: 'last 6 months shown', spark: im, kind: 'col', icon: 'star' }
  ];
}
function deltaText(t) { if (t.delta == null || t.delta === 0) return ''; const a = Math.abs(t.delta); return (t.delta > 0 ? '▲ ' : '▼ ') + a + (t.unit === ' pts' && a === 1 ? ' pt' : (t.unit || '')); }
function deltaGood(t) { if (t.delta == null || t.delta === 0) return null; return t.lowerBetter ? t.delta < 0 : t.delta > 0; }

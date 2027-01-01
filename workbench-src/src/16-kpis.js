/* =====================================================================
   KPIs & goals: one screen that answers "where do we stand, which way is
   it moving and what needs me". It reads the KPIs and objectives kept with
   the Leadership view, so nothing is entered twice. What is new in the
   records is `reads` on a KPI or key result: [{ id, d, v }], one dated
   reading a day, which is what the trends are drawn from.
   ===================================================================== */
const KP_TABS = [['dash', 'Dashboard', 'dashboard'], ['update', 'Update numbers', 'edit'], ['kpis', 'Set up KPIs', 'trend'], ['goals', 'Set up goals', 'check']];
const KP_RANGES = [[90, '3 months'], [180, '6 months'], [365, '12 months']];
const KP_STALE = 31, KP_KEEP = 300;
ICONS.back = 'M15 6l-6 6 6 6';
NAV.push({ v: 'kpis', l: 'KPIs & goals', i: 'trend' });

/* ------------------------------ readings ------------------------------ */
const kpByDate = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0;
/* one point a day; later lists win */
function kpMerge() {
  const m = new Map();
  Array.from(arguments).forEach(l => (l || []).forEach(x => { const v = num(x.v); if (x.d && v != null) m.set(x.d, { d: x.d, v, id: x.id || '', p: x.p || '' }); }));
  return Array.from(m.values()).sort(kpByDate);
}
/* weeks the app already recorded, for the live measures that have them */
let KP_WEEKS = { key: '', map: {} };
function kpWeekly(src) {
  const key = (S.meta && S.meta.updatedAt) + '|' + todayISO();
  if (KP_WEEKS.key !== key) KP_WEEKS = { key, map: {} };
  if (KP_WEEKS.map[src]) return KP_WEEKS.map[src];
  const t = todayISO(), day = ws => { const e = addDays(ws, 6); return e > t ? t : e; };
  let out = null;
  if (['sla', 'aging', 'reopen', 'hyg'].indexOf(src) >= 0) out = wrapSeries(60).map(w => ({ d: day(w.ws), v: w[src] }));
  else if (['cadence', 'pulse', 'heavy'].indexOf(src) >= 0) {
    const weeks = rptWeeks(52), ser = teamWeekSeries(weekGrid(activeEngineers(), weeks), weeks), sum = (l, k) => l.reduce((n, w) => n + w[k], 0);
    /* the same four-week figures as the live value */
    out = ser.map((w, i) => {
      const l = ser.slice(Math.max(0, i - 3), i + 1), pul = l.map(x => x.pulse).filter(v => v != null);
      const has = src === 'cadence' ? w.expected : src === 'pulse' ? w.pulse != null : w.energyN;
      return { d: day(w.ws), v: !has ? null : src === 'pulse' ? Math.round(avg(pul)) : src === 'cadence' ? Math.round(sum(l, 'held') / sum(l, 'expected') * 100) : Math.round(sum(l, 'heavy') / sum(l, 'energyN') * 100) };
    });
  }
  return (KP_WEEKS.map[src] = out ? out.filter(x => x.v != null) : []);
}
function kpPoints(k) {
  const wk = k.src ? kpWeekly(k.src) : [], now = k.src ? kpiCur(k) : null;
  const l = kpMerge(k.hist, k.reads, wk, now == null ? [] : [{ d: todayISO(), v: now }]);
  return l.length || num(k.cur) == null ? l : [{ d: todayISO(), v: num(k.cur), id: '', p: '' }]; /* typed before readings were kept */
}
function krPoints(kr) { const k = kr.kpi && kpiById(kr.kpi); if (k) return kpPoints(k); const l = kpMerge(kr.reads); return l.length || num(kr.cur) == null ? l : [{ d: todayISO(), v: num(kr.cur), id: '', p: '' }]; }
function kpRead(o, d, v) {
  if (!Array.isArray(o.reads)) o.reads = [];
  const same = o.reads.find(x => x.d === d);
  if (same) same.v = v; else o.reads.push({ id: uid('v'), d, v });
  o.reads.sort(kpByDate); if (o.reads.length > KP_KEEP) o.reads = o.reads.slice(-KP_KEEP);
}
/* every number that can be typed, KPIs first */
function kpTyped() {
  const L = LD(), out = L.kpis.filter(k => k.name && !k.src).map(k => ({ o: k, id: k.id, name: k.name, unit: kpiUnit(k), target: num(k.target), group: 'KPIs' }));
  ldOkrs().forEach(g => g.krs.filter(r => r.kr && !(r.kpi && kpiById(r.kpi))).forEach(r => out.push({ o: r, id: r.id, name: r.kr, unit: r.unit || '', target: num(r.target), group: g.title })));
  return out;
}
/* a number changed anywhere in the app leaves a dated reading behind */
function kpCapture() {
  const t = todayISO();
  const keep = (o, v, known) => {
    const last = known[known.length - 1];
    if (v == null) { if (Array.isArray(o.reads) && last && last.d === t && o.reads.some(x => x.d === t)) o.reads = o.reads.filter(x => x.d !== t); return; }
    if (!last || last.v !== v) kpRead(o, t, v);
  };
  LD().kpis.forEach(k => {
    if (!k.name) return;
    if (!k.src) keep(k, num(k.cur), kpMerge(k.hist, k.reads));
    else if (!kpWeekly(k.src).length) { const v = kpiCur(k); if (v != null) keep(k, v, kpMerge(k.hist, k.reads)); }
  });
  ldOkrs().forEach(g => g.krs.forEach(r => { if (r.kr && !(r.kpi && kpiById(r.kpi))) keep(r, num(r.cur), kpMerge(r.reads)); }));
}
const _saveKp = saveNow;
saveNow = function () { if (S && S.manager) { try { kpCapture(); } catch (e) { console.warn('Reading not kept', e); } } return _saveKp.apply(this, arguments); };

/* ------------------------------ analysis ------------------------------ */
/* a straight line through the last six readings, so old history can't hide a recent turn; the outlook continues from today's value */
function kpTrend(pts, lower, target) {
  const from = addDays(todayISO(), -200), xs = pts.filter(p => p.d >= from).slice(-6); if (xs.length < 3) return null;
  const d0 = xs[0].d, X = xs.map(p => daysBetween(d0, p.d)), Y = xs.map(p => p.v), span = X[X.length - 1]; if (span < 14) return null;
  const mx = avg(X), my = avg(Y); let sxy = 0, sxx = 0, syy = 0;
  X.forEach((x, i) => { sxy += (x - mx) * (Y[i] - my); sxx += (x - mx) * (x - mx); syy += (Y[i] - my) * (Y[i] - my); });
  const slope = sxy / sxx, change = slope * span, fit = syy ? sxy * sxy / (sxx * syy) : 0;
  const small = Math.max(Math.abs(target || 0), Math.abs(my)) * 0.02;
  const dir = Math.abs(change) <= small || fit < 0.3 ? 'flat' : (lower ? change < 0 : change > 0) ? 'better' : 'worse';
  return { dir, n: xs.length, from: d0, span, fit, at: d => xs[xs.length - 1].v + slope * daysBetween(xs[xs.length - 1].d, d) };
}
function kpMeets(k, v) { const t = num(k.target); return t == null ? null : k.better === 'lower' ? v <= t : v >= t; }
function kpFacts(k) {
  const pts = kpPoints(k), u = kpiUnit(k), cur = kpiCur(k), lower = k.better === 'lower', last = pts[pts.length - 1], t = todayISO();
  /* compared with the latest different day, or with the "Previous" value typed in */
  const prev = pts.length > 1 ? pts[pts.length - 2] : null, delta = cur == null ? null : prev ? round1(cur - prev.v) : kpiDelta(k);
  const tr = kpTrend(pts, lower, num(k.target)); let fc = null;
  const end = ldRange().end, ahead = daysBetween(t, end);
  if (tr && tr.dir !== 'flat' && tr.n >= 4 && tr.span >= 21 && tr.fit >= 0.5 && ahead >= 7 && ahead <= tr.span * 2) {
    let v = tr.at(end); if (pts.every(p => p.v >= 0)) v = Math.max(0, v); if (u === '%' && pts.every(p => p.v <= 100)) v = Math.min(100, v);
    fc = { d: end, v: round1(v), ok: kpMeets(k, v) };
  }
  return { k, u, cur, lower, pts, prev, delta, good: !delta ? null : lower ? delta < 0 : delta > 0, st: kpiStatus(k), tr, fc, last, stale: !k.src && cur != null && last && daysBetween(last.d, t) > KP_STALE ? daysBetween(last.d, t) : 0 };
}
function krProgressOf(kr, c) {
  const t = num(kr.target); if (t == null || c == null) return null;
  return krProgress(Object.assign({}, kr, { kpi: '', cur: c }));
}
/* progress of a goal on each day it was read, from the first day every key result has a number: anything earlier would be a guess */
function goalPoints(o) {
  const krs = (o.krs || []).filter(r => r.kr && krProgress(r) != null); if (!krs.length) return [];
  const t = todayISO(), s = o.start || ldRange().start, ser = krs.map(krPoints), from = ser.map(l => l.length ? l[0].d : t).sort().pop(), days = new Set();
  ser.forEach(l => l.forEach(p => { if (p.d >= s && p.d >= from && p.d <= t) days.add(p.d); }));
  const at = (kr, l, d) => { let c = null; l.forEach(p => { if (p.d <= d) c = p.v; }); return c == null ? 0 : krProgressOf(kr, c) || 0; };
  const out = Array.from(days).sort().map(d => ({ d, v: Math.round(avg(krs.map((kr, i) => at(kr, ser[i], d)))) })), now = { d: t, v: okrProgress(o) };
  if (out.length && out[out.length - 1].d === t) out[out.length - 1] = now; else if (s <= t) out.push(now);
  return out;
}
function goalFacts(o) {
  const p = okrProgress(o), x = okrExpected(o), st = okrStatus(o), t = todayISO(), r = ldRange(), s = o.start || r.start, e = o.due || r.end;
  const left = daysBetween(t, e), gone = daysBetween(s, t), named = (o.krs || []).filter(k => k.kr), blank = named.filter(k => krProgress(k) == null).length;
  const live = p != null && p < 100 && st.label !== 'Paused' && st.label !== 'Done';
  return { o, p, x, st, s, e, left, gone, named, blank, live, over: left < 0,
    need: live && left > 0 ? round1((100 - p) / (left / 7)) : null, pace: live && gone >= 7 ? round1(p / (gone / 7)) : null,
    lands: live && left > 0 && gone >= 14 && x >= 15 ? Math.min(100, Math.round(p / x * 100)) : null };
}
const kpVal = (v, u) => ldFmt(v, u);
const kpTarget = k => kpVal(k.target, kpiUnit(k)) + (k.better === 'lower' ? ' or lower' : ' or higher');
function kpMove(f) {
  if (f.delta == null || !f.delta) return f.prev ? 'No change since ' + fmtShort(f.prev.d) : '';
  return (f.delta > 0 ? 'Up ' : 'Down ') + kpVal(Math.abs(f.delta), f.u === '%' ? 'pts' : f.u) + (f.prev ? ' since ' + fmtShort(f.prev.d) : ' from the previous value');
}
function kpTrendText(f) {
  if (!f.tr) return '';
  return (f.tr.dir === 'flat' ? 'No clear trend' : f.tr.dir === 'better' ? 'Improving' : 'Getting worse') + ' over ' + f.tr.n + ' readings since ' + fmtShort(f.tr.from);
}
function kpForecastText(f) { return f.fc ? 'If this continues, about ' + kpVal(f.fc.v, f.u) + ' by ' + fmtShort(f.fc.d) + (f.fc.ok == null ? '' : f.fc.ok ? ', which meets the target' : ', which misses the target') : ''; }
function goalText(g) {
  if (g.p == null) return g.named.length ? 'No results yet' : 'Add key results to measure it';
  if (g.p >= 100) return 'All key results reached';
  if (g.over) return 'Ended ' + fmtShort(g.e) + ' at ' + g.p + '%';
  if (g.gone < 0) return 'Starts ' + fmtShort(g.s);
  return (g.lands === 100 ? 'On pace to finish by ' + fmtShort(g.e) : g.lands != null ? 'At this pace it reaches about ' + g.lands + '% by ' + fmtShort(g.e) : plural(g.left, 'day') + ' left, ends ' + fmtShort(g.e)) + (g.need != null && g.pace != null && g.need > g.pace ? '. Needs ' + g.need + ' points a week; so far ' + g.pace : '');
}
/* what the numbers say: each line names one thing, its evidence and where to look */
function kpInsights(ks, gs) {
  const bad = [], good = [], gaps = [], dot = s => s ? s + '. ' : '';
  ks.forEach(f => {
    const n = f.k.name, go = f.k.id, ev = (dot(kpMove(f)) + dot(kpForecastText(f) || kpTrendText(f))).trim();
    if (f.st.key === 'off') bad.push({ r: 5, tone: 'bad', go, t: n + ' is off track: ' + kpVal(f.cur, f.u) + ' against ' + kpTarget(f.k), s: ev });
    else if (f.st.key === 'watch') bad.push({ r: f.tr && f.tr.dir === 'worse' ? 3.5 : 3, tone: 'watch', go, t: n + ' is just short: ' + kpVal(f.cur, f.u) + ' against ' + kpTarget(f.k), s: ev });
    else if (f.st.key === 'on' && f.tr && f.tr.dir === 'worse') bad.push({ r: f.fc && f.fc.ok === false ? 3.2 : 2, tone: 'watch', go, t: n + ' meets its target but is getting worse', s: 'Now ' + kpVal(f.cur, f.u) + ' against ' + kpTarget(f.k) + '. ' + dot(kpForecastText(f) || kpTrendText(f)) });
    else if (f.st.key === 'on') good.push({ r: f.tr && f.tr.dir === 'better' ? 2 : 1, tone: 'good', go, t: n + ' meets its target: ' + kpVal(f.cur, f.u) + ' against ' + kpTarget(f.k), s: ev });
  });
  gs.forEach(g => {
    if (g.st.label === 'Paused') return;
    const n = '“' + clip(g.o.title, 80) + '”', go = g.o.id;
    if (g.p != null && g.p < 100 && g.over && g.st.label !== 'Done') bad.push({ r: 5, tone: 'bad', go, t: n + ' has ended at ' + g.p + '%', s: 'It was due ' + fmtDate(g.e) + '. Move the date, or mark it done or paused.' });
    else if (g.st.label === 'Off track' || g.st.label === 'At risk') bad.push({ r: g.st.label === 'Off track' ? 4.5 : 3.1, tone: g.st.label === 'Off track' ? 'bad' : 'watch', go, t: n + ' is ' + (g.st.auto ? 'behind' : g.st.label.toLowerCase()) + ': ' + ldPct(g.p) + ' done' + (g.x != null ? ', ' + g.x + '% of the time gone' : ''), s: g.p == null ? '' : dot(goalText(g)) });
    else if (g.p != null && (g.p >= 100 || g.st.label === 'Done')) good.push({ r: 3, tone: 'good', go, t: n + ' is done', s: '' });
    else if (g.p != null && g.gone > 0) good.push({ r: 1.5, tone: 'good', go, t: n + ' is on pace: ' + g.p + '% done, ' + g.x + '% of the time gone', s: '' });
  });
  const list = (l, name) => l.slice(0, 3).map(name).join(', ') + (l.length > 3 ? ' and ' + (l.length - 3) + ' more' : '');
  const noT = ks.filter(f => num(f.k.target) == null), noV = ks.filter(f => f.cur == null), old = ks.filter(f => f.stale), noKr = gs.filter(g => g.named.length === 0 || g.blank);
  if (noV.length) gaps.push({ t: plural(noV.length, 'KPI') + ' without a number', s: list(noV, f => f.k.name), tab: noV.some(f => !f.k.src) ? 'update' : 'kpis', b: noV.some(f => !f.k.src) ? 'Add numbers' : 'Open' });
  if (noT.length) gaps.push({ t: plural(noT.length, 'KPI') + ' without a target', s: list(noT, f => f.k.name), tab: 'kpis', b: 'Set targets' });
  if (old.length) gaps.push({ t: plural(old.length, 'KPI') + ' not updated for over a month', s: list(old, f => f.k.name), tab: 'update', b: 'Update' });
  if (noKr.length) gaps.push({ t: plural(noKr.length, 'goal') + ' with key results that can’t be measured yet', s: list(noKr, g => clip(g.o.title, 50)), tab: 'goals', b: 'Complete' });
  const by = (a, b) => b.r - a.r;
  return { bad: bad.sort(by), good: good.sort(by), gaps };
}

/* ------------------------------ the trend chart: real dates across, nearest reading on hover or tap ------------------------------ */
function kpChart(pts, o) {
  const P = PAL_APP, W = o.w, H = o.h, t = todayISO(), since = o.from || addDays(t, -(o.days || 180)), xs = pts.filter(p => p.d >= since), u = o.unit || '';
  if (!xs.length) return '<div class="ch-empty">' + esc(pts.length ? 'No readings in this time range.' : o.empty || 'No readings yet.') + '</div>';
  const fc = o.fc, end = o.to || (fc ? fc.d : t); let start = o.from || xs[0].d; if (daysBetween(start, end) < 14) start = addDays(end, -14);
  const ys = xs.map(p => p.v); if (o.target != null) ys.push(o.target); if (fc) ys.push(fc.v);
  let lo = o.min != null ? o.min : Math.min.apply(null, ys), hi = o.max != null ? o.max : Math.max.apply(null, ys); const pad = (hi - lo) * 0.12 || Math.abs(hi) * 0.05 || 1;
  if (o.min == null) lo = lo >= 0 ? Math.max(0, lo - pad) : lo - pad; if (o.max == null) hi = u === '%' && hi <= 100 ? Math.min(100, hi + pad) : hi + pad;
  const tk = niceTicks(lo, hi, o.big ? 4 : 2); lo = Math.min(lo, tk[0]); hi = Math.max(hi, tk[tk.length - 1]);
  const m = { l: 12 + Math.max.apply(null, tk.map(v => fmtTick(v).length)) * 7, r: 12, t: 16, b: 22 }, iw = W - m.l - m.r, ih = H - m.t - m.b, tot = daysBetween(start, end) || 1;
  const X = d => m.l + Math.max(0, Math.min(1, daysBetween(start, d) / tot)) * iw, Y = v => m.t + ih - (v - lo) / (hi - lo) * ih, c = P.s[0];
  let out = svgOpen(W, H, P, o.title).replace('class="ch"', 'class="ch kp-ch"');
  tk.forEach(v => { out += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" ' + strokeS(P.grid) + '/>' + svgText(m.l - 7, Y(v), fmtTick(v), P, { anchor: 'end', base: 'middle' }); });
  const lastX = X(xs[xs.length - 1].d);
  if (o.target != null) out += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(o.target).toFixed(1) + '" y2="' + Y(o.target).toFixed(1) + '" ' + strokeS(P.muted, 1.5, '5 4') + '/>';
  if (o.pace) out += '<line x1="' + X(o.pace.s).toFixed(1) + '" y1="' + Y(0).toFixed(1) + '" x2="' + X(o.pace.e).toFixed(1) + '" y2="' + Y(100).toFixed(1) + '" ' + strokeS(P.muted, 1.5, '5 4') + '/>';
  const line = xs.map(p => X(p.d).toFixed(1) + ',' + Y(p.v).toFixed(1));
  if (xs.length > 1) out += '<polyline points="' + line.join(' ') + '" ' + strokeS(c, 2) + ' stroke-linejoin="round" stroke-linecap="round"/>';
  if (fc) { const l = xs[xs.length - 1]; out += '<line x1="' + lastX.toFixed(1) + '" y1="' + Y(l.v).toFixed(1) + '" x2="' + X(fc.d).toFixed(1) + '" y2="' + Y(fc.v).toFixed(1) + '" ' + strokeS(c, 2, '2 5') + ' stroke-linecap="round"/><circle cx="' + X(fc.d).toFixed(1) + '" cy="' + Y(fc.v).toFixed(1) + '" r="4" style="fill:' + P.bg + ';stroke:' + c + ';stroke-width:2"/>'; }
  const few = xs.length <= 14;
  xs.forEach((p, i) => { const end1 = i === xs.length - 1; out += '<circle class="kp-pt" cx="' + X(p.d).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="' + (end1 ? 4.5 : few ? 3.5 : 0) + '" data-t="' + esc(fmtDate(p.d)) + '" data-v="' + esc(kpVal(p.v, u)) + '" style="fill:' + c + ';stroke:' + P.bg + ';stroke-width:2"/>'; });
  if (o.target != null) { /* the corner of the target line that the readings leave free */
    const ty = Y(o.target), tw = ('Target ' + kpVal(o.target, u)).length * 6.5, pts2 = []; for (let i = 0; i < xs.length; i++) { const a = [X(xs[i].d), Y(xs[i].v)], b = i + 1 < xs.length ? [X(xs[i + 1].d), Y(xs[i + 1].v)] : a; for (let q = 0; q <= 8; q++) pts2.push([a[0] + (b[0] - a[0]) * q / 8, a[1] + (b[1] - a[1]) * q / 8]); }
    const spots = [[0, -5], [0, 13], [1, -5], [1, 13]].filter(z => z[1] < 0 ? ty > m.t + 8 : ty < m.t + ih - 14).map(z => { const x0 = z[0] ? W - m.r - 4 - tw : m.l + 4, mid = ty + z[1] - 4; return { z, n: pts2.filter(p => p[0] > x0 - 6 && p[0] < x0 + tw + 6 && Math.abs(p[1] - mid) < 10).length }; }).sort((a, b) => a.n - b.n), z = (spots[0] || { z: [0, -5] }).z;
    out += svgText(z[0] ? W - m.r - 4 : m.l + 4, ty + z[1], 'Target ' + kpVal(o.target, u), P, { anchor: z[0] ? 'end' : 'start' }).replace('<text ', '<text class="kp-halo" ');
  }
  out += svgText(m.l, H - 5, fmtShort(start), P, {}) + svgText(W - m.r, H - 5, end === t ? 'Today' : fmtShort(end), P, { anchor: 'end' });
  if (o.big && tot > 40 && W > 340) { const mid = addDays(start, Math.round(tot / 2)); out += svgText(X(mid), H - 5, fmtShort(mid), P, { anchor: 'middle' }); }
  return '<div class="kp-plot">' + out + '</svg></div>';
}
{
  let tip = null, lit = null; const hide = () => { if (tip) { tip.remove(); tip = null; } if (lit) { lit.querySelectorAll('.near').forEach(p => p.classList.remove('near')); lit.querySelectorAll('.ch-x').forEach(l => l.remove()); lit = null; } };
  const show = ev => {
    const svg = ev.target.closest && ev.target.closest('.kp-ch'), mark = !svg && ev.target.closest && ev.target.closest('svg.ch [data-tip]'); if (!svg && !mark) return hide();
    const own = svg || mark.closest('svg'), box = own.parentNode, b = box.getBoundingClientRect(); let rows, r, when;
    if (svg) {
      let best = null, gap = 1e9; const all = Array.from(svg.querySelectorAll('.kp-pt')); all.forEach(p => { const d = Math.abs(p.getCTM().a * p.cx.baseVal.value + svg.getBoundingClientRect().left - ev.clientX); if (d < gap) { gap = d; best = p; } }); if (!best) return;
      const x = best.getAttribute('cx'), at = all.filter(p => p.getAttribute('cx') === x); if (tip && lit === own && tip.getAttribute('data-x') === x) return;
      hide(); lit = own; at.forEach(p => p.classList.add('near')); const vb = svg.viewBox.baseVal, l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.setAttribute('class', 'ch-x'); [['x1', x], ['x2', x], ['y1', 6], ['y2', vb.height - 24]].forEach(z => l.setAttribute(z[0], z[1])); svg.insertBefore(l, svg.querySelector('polyline, path, .kp-pt'));
      when = best.getAttribute('data-t'); rows = at.map(p => [p.getAttribute('data-v'), at.length > 1 ? p.getAttribute('data-n') : '', p.style.fill]); r = best.getBoundingClientRect(); tip = document.createElement('div'); tip.setAttribute('data-x', x);
    } else {
      if (lit === own && mark.classList.contains('near')) return; hide(); lit = own; mark.classList.add('near'); const t = mark.getAttribute('data-tip'), q = t.lastIndexOf(': '); when = q > 0 ? t.slice(0, q) : ''; rows = [[q > 0 ? t.slice(q + 2) : t, '', '']]; r = mark.getBoundingClientRect(); tip = document.createElement('div');
    }
    tip.className = 'kp-tip'; rows.forEach(z => { const d = document.createElement('b'); if (z[1]) { const k = document.createElement('i'); k.style.background = z[2]; d.append(k); } d.append(z[0]); if (z[1]) { const n = document.createElement('span'); n.textContent = z[1]; d.append(n); } tip.append(d); });
    if (when) { const w = document.createElement('span'); w.textContent = when; tip.append(w); }
    if (getComputedStyle(box).position === 'static') box.style.position = 'relative'; box.appendChild(tip);
    tip.style.left = Math.max(0, Math.min(b.width - tip.offsetWidth, r.left + r.width / 2 - b.left - tip.offsetWidth / 2)) + 'px';
    const up = r.top - b.top - tip.offsetHeight - 10; tip.style.top = (up < -12 ? r.bottom - b.top + 10 : up) + 'px';
  };
  /* marks that carried the browser's own slow tooltip get this one */
  new MutationObserver(() => document.querySelectorAll('svg.ch title').forEach(t => { const m = t.parentNode; if (m.tagName !== 'svg') { m.setAttribute('data-tip', t.textContent); t.remove(); } })).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('pointermove', show, { passive: true }); document.addEventListener('pointerdown', show, { passive: true });
}

/* ------------------------------ the screen ------------------------------ */
const kpOpen = id => 'data-act="kp-open" data-id="' + esc(id) + '"';
const KP_ICON = { good: 'check', watch: 'info', bad: 'warn', muted: 'info' };
const kpPill = st => '<span class="pill ' + st.tone + '">' + icon(KP_ICON[st.tone] || 'info') + esc(st.label) + '</span>';
function kpTabsHTML(tab) {
  return '<nav class="tabs rpt-tabs" aria-label="KPIs and goals">' + KP_TABS.map(t => '<button type="button" class="tab' + (tab === t[0] ? ' on' : '') + '" data-act="kp-tab" data-tab="' + t[0] + '"' + (tab === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[2]) + esc(t[1]) + '</button>').join('') + '</nav>';
}
function kpTiles(ks, gs) {
  const n = ldNumbers(), t = todayISO(), act = gs.filter(g => g.st.label !== 'Paused'), xs = act.filter(g => g.p != null), x = xs.length ? Math.round(avg(xs.map(g => g.x == null ? 0 : g.x))) : null;
  const reads = ks.filter(f => !f.k.src && f.last).map(f => f.last.d).concat(kpTyped().map(r => { const l = kpMerge(r.o.reads).pop(); return l ? l.d : ''; })).filter(Boolean).sort(), last = reads[reads.length - 1], ago = last ? daysBetween(last, t) : null, old = ks.filter(f => f.stale).length;
  return tilesHTML([
    { label: 'KPIs meeting target', value: n.kpiN ? n.kpiOn + ' of ' + n.kpiN : '—', sub: n.kpiN ? n.kpiWatch + ' just short, ' + n.kpiOff + ' off track' : ks.length ? 'set targets to measure them' : 'no KPIs yet', tone: n.kpiN ? n.kpiOff ? 'bad' : n.kpiWatch ? 'watch' : 'good' : '' },
    { label: 'Goals on track', value: n.okrN ? n.okrOn + ' of ' + n.okrN : '—', sub: n.okrN ? n.okrRisk + ' at risk, ' + n.okrOff + ' off track' : 'no goals yet', tone: n.okrN && xs.length ? n.okrOff ? 'bad' : n.okrRisk ? 'watch' : 'good' : '' },
    { label: 'Average goal progress', value: ldPct(n.krAvg), sub: x != null ? x + '% of the time gone' : 'needs key results with numbers' },
    { label: 'Numbers last updated', value: ago == null ? '—' : ago <= 0 ? 'Today' : ago === 1 ? 'Yesterday' : ago + ' days ago', sub: old ? old + ' older than a month' : ago == null ? 'nothing typed in yet' : 'typed-in numbers', tone: old ? 'watch' : '', act: 'data-act="kp-tab" data-tab="update"' }
  ]);
}
function kpInsightHTML(ins) {
  const li = x => '<li><button type="button" class="kp-in" ' + kpOpen(x.go) + '><span class="kp-ic t-' + x.tone + '">' + icon(KP_ICON[x.tone]) + '</span><span class="kp-it"><b>' + esc(x.t) + '</b>' + (x.s ? '<span>' + esc(x.s.trim()) + '</span>' : '') + '</span>' + icon('chevron') + '</button></li>';
  const all = !!UI.kpAll, col = (h, l, none, max) => '<div class="kp-col"><h4>' + esc(h) + (l.length ? ' <span>' + l.length + '</span>' : '') + '</h4>' + (l.length ? '<ul>' + l.slice(0, all ? 99 : max).map(li).join('') + '</ul>' : '<p class="muted small">' + esc(none) + '</p>') + '</div>';
  const gaps = ins.gaps.length ? '<ul class="kp-gaps">' + ins.gaps.map(g => '<li><span><b>' + esc(g.t) + '</b><span>' + esc(g.s) + '</span></span><button type="button" class="btn small" data-act="kp-tab" data-tab="' + g.tab + '">' + esc(g.b) + '</button></li>').join('') + '</ul>' : '';
  return '<section class="card"><header class="sec-head"><h3>What the numbers say</h3><span class="muted small">worked out from your own readings</span></header>' +
    (ins.bad.length || ins.good.length ? '<div class="kp-cols">' + col('Needs attention', ins.bad, 'Nothing is off track.', 5) + col('Going well', ins.good, 'Nothing meets its target yet.', 5) + '</div>' : '') + gaps +
    (ins.bad.length > 5 || ins.good.length > 5 ? '<button type="button" class="link-btn kp-more" data-act="kp-all">' + (all ? 'Show fewer' : 'Show all') + '</button>' : '') + '</section>';
}
function kpDays() { const n = Number(UI.kpRange); return KP_RANGES.some(r => r[0] === n) ? n : 180; }
const kpRangeSeg = () => segHTML('kpRange', KP_RANGES, kpDays(), 'Time range');
function kpCardHTML(f) {
  const d = f.delta ? '<span class="tile-d ' + (f.good ? 'up' : 'down') + '" title="' + esc(kpMove(f)) + '">' + esc(ldDeltaTxt(f.delta, f.u)) + '</span>' : '';
  const tail = f.cur == null ? '<button type="button" class="link-btn" data-act="' + (f.k.src ? 'kp-edit' : 'kp-tab') + '" data-tab="update" data-id="' + esc(f.k.id) + '">' + (f.k.src ? 'No data in your records yet' : 'Add the first number') + '</button>' :
    num(f.k.target) == null ? '<button type="button" class="link-btn" data-act="kp-edit" data-id="' + esc(f.k.id) + '">Set a target</button>' : esc(kpForecastText(f) || kpTrendText(f) || kpMove(f) || 'Trends appear after three readings');
  return '<article class="card kp-card"><header><button type="button" class="kp-name" ' + kpOpen(f.k.id) + '>' + esc(f.k.name) + '</button>' + kpPill(f.st) + '</header>' +
    '<div class="kp-now"><b>' + (f.cur == null ? '<span class="kp-nil">No number</span>' : esc(kpVal(f.cur, f.u))) + '</b>' + d + '<span class="muted small">' + (num(f.k.target) == null ? '' : 'target ' + esc(kpTarget(f.k))) + '</span></div>' +
    (f.pts.length ? kpChart(f.pts, { w: isPhone() ? 340 : 320, h: 128, days: kpDays(), unit: f.u, target: num(f.k.target), title: f.k.name + ' over time' }) : '<div class="ch-empty">No readings yet.</div>') + '<p class="kp-tail">' + tail + '</p></article>';
}
function goalCardHTML(g) {
  const o = g.o;
  return '<article class="card kp-goal"><header><button type="button" class="kp-name" ' + kpOpen(o.id) + '>' + esc(o.title) + '</button>' + kpPill(g.st) + '</header>' +
    '<div class="okr-prog">' + ldProg(g.p, g.x, g.st.tone === 'muted' ? '' : g.st.tone) + '<span class="okr-pv"><b>' + ldPct(g.p) + '</b></span></div><p class="kp-tail">' + esc(goalText(g)) + '</p>' +
    (g.named.length ? '<ul class="kp-krs">' + g.named.map(k => { const p = krProgress(k), u = krUnit(k); return '<li><span class="kp-kn">' + esc(k.kr) + '</span><span class="kp-kv">' + esc(ldFmt(krCur(k), u) + ' of ' + ldFmt(k.target, u)) + '</span>' + ldProg(p, null, '') + '<b>' + ldPct(p) + '</b></li>'; }).join('') + '</ul>' : '') + '</article>';
}
function kpEmptyHTML() {
  const eng = activeEngineers().length, map = eng ? ldLiveMap() : {}, have = LD_LIVE.filter(x => map[x.id] && map[x.id].value != null).slice(0, 8);
  return '<section class="card kp-start"><h3>Nothing to chart yet</h3><p>' + (earlyDays() ? 'After you start, you will find out which numbers and goals your role is judged on. There is nothing to add before then.' : 'Add the few numbers your role is judged on and the goals you want to reach.') + ' This screen then shows where each one stands against its target, which way it is moving, and what needs you first.</p>' +
    '<ol><li><div><b>Add your KPIs</b><span>A name, a unit, a target, and whether higher or lower is better. Three to five is plenty.</span></div><button type="button" class="btn primary" data-act="kp-new">' + icon('plus') + 'Add a KPI</button></li>' +
    '<li><div><b>Add your goals</b><span>An objective, with key results that run from today’s number to the one you want.</span></div><button type="button" class="btn" data-act="kp-new-goal">' + icon('plus') + 'Add a goal</button></li>' +
    '<li><div><b>Update the numbers each week</b><span>Each update is kept with its date. Trends start at three readings over two weeks.</span></div></li></ol>' +
    (have.length ? '<div class="kp-live"><b>Or start with what the app already tracks</b><div class="chips">' + have.map(x => '<button type="button" class="chip" data-act="kp-live" data-id="' + x.id + '">' + icon('plus') + esc(x.l + ': ' + ldFmt(map[x.id].value, x.unit)) + '</button>').join('') + '</div></div>' : '') + '</section>';
}
function kpTeamHTML() {
  const eng = activeEngineers(); if (!eng.length) return '';
  const per = curPeriod(), C = { on: 'var(--ch-good)', w: 'var(--ch-watch)', off: 'var(--ch-bad)' };
  const mm = metricMix(eng, per).filter(x => x.d['On track'] + x.d.Watch + x.d['Off track'] > 0), ip = eng.map(e => ({ e, p: idpProgress(e) })).filter(x => x.p != null).sort((a, b) => a.p - b.p);
  const a = mm.length ? chartCard('People’s scorecard results, ' + per, svgStack({ w: CW.half, rows: mm.map(x => ({ label: x.m.name, parts: [{ name: 'On track', v: x.d['On track'], color: C.on }, { name: 'Watch', v: x.d.Watch, color: C.w }, { name: 'Off track', v: x.d['Off track'], color: C.off }] })), title: 'Scorecard results by measure' }), { tools: '<button type="button" class="link-btn" data-act="kp-report">See it by person</button>', note: 'How many people meet each target.' }) : '';
  const b = ip.length ? chartCard('Development goals by person', barsHTML(ip.slice(0, 12).map(x => ({ head: whoCell(x.e, 'idp'), label: x.e.name, pct: x.p, text: Math.round(x.p) + '%' }))), { note: 'Progress of each development plan, lowest first.' }) : '';
  return a || b ? '<h2 class="kp-h">The team’s own goals</h2><div class="ch-grid' + (a && b ? ' two' : '') + '">' + a + b + '</div>' : '';
}
function kpDashHTML() {
  const ks = LD().kpis.filter(k => k.name).map(kpFacts), gs = ldOkrs().map(goalFacts);
  if (!ks.length && !gs.length) return kpEmptyHTML() + kpTeamHTML();
  const cats = Array.from(new Set(ks.map(f => f.k.cat).filter(Boolean))), cat = cats.indexOf(UI.kpCat) >= 0 ? UI.kpCat : '', F = { off: 'Off track', watch: 'Watch', on: 'On track', none: 'Not measured' }, cnt = s => ks.filter(f => f.st.key === s).length, st = F[UI.kpStat] && cnt(UI.kpStat) ? UI.kpStat : '';
  const rank = { off: 0, watch: 1, on: 2, none: 3 }, show = ks.filter(f => (!cat || f.k.cat === cat) && (!st || f.st.key === st)).sort((a, b) => rank[a.st.key] - rank[b.st.key]);
  const chip = (v, l, n) => '<button type="button" class="chip' + (st === v ? ' on' : '') + '" data-act="rpt-set" data-k="kpStat" data-v="' + v + '" aria-pressed="' + (st === v) + '">' + esc(l) + ' ' + n + '</button>';
  const bar = '<div class="rpt-bar kp-bar"><div class="chips" role="group" aria-label="Show">' + chip('', 'All', ks.length) + Object.keys(F).filter(cnt).map(s => chip(s, F[s], cnt(s))).join('') + '</div>' +
    (cats.length > 1 ? '<label class="rpt-f"><span>Category</span><select data-act-change="kp-cat" aria-label="Category"><option value="">All</option>' + cats.map(c => '<option' + (c === cat ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></label>' : '') + '<span class="rpt-sp"></span>' + kpRangeSeg() + '</div>';
  const add = (act, l) => '<button type="button" class="btn small" data-act="' + act + '">' + icon('plus') + l + '</button>';
  return kpTiles(ks, gs) + kpInsightHTML(kpInsights(ks, gs)) +
    '<div class="kp-h"><h2>KPIs</h2>' + add('kp-new', 'Add a KPI') + '</div>' + (ks.length ? bar + (show.length ? '<div class="kp-grid">' + show.map(kpCardHTML).join('') + '</div>' : '<div class="ch-empty">No KPIs match these filters.</div>') : '<div class="ch-empty">No KPIs yet. Add the numbers your role is judged on.</div>') +
    '<div class="kp-h"><h2>Goals</h2>' + add('kp-new-goal', 'Add a goal') + '</div>' + (gs.length ? '<p class="muted small kp-key"><i></i>The upright mark shows how much of the time has gone.</p><div class="kp-goals">' + gs.map(goalCardHTML).join('') + '</div>' : '<div class="ch-empty">No goals yet. Add one, then give it key results with a start and a target.</div>') + kpTeamHTML();
}

/* ------------------------------ one KPI or goal ------------------------------ */
function kpReadRows(o, pts, unit, can) {
  return '<div class="table-scroll"><table class="plain ld-kt"><thead><tr><th>Date</th><th>Value</th><th>Change</th>' + (can ? '<th><span class="sr-only">Delete</span></th>' : '') + '</tr></thead><tbody>' + pts.map((p, i) => { const c = i ? round1(p.v - pts[i - 1].v) : null; return '<tr><td>' + esc(fmtDate(p.d)) + (p.p ? ' <span class="muted small">' + esc(p.p) + '</span>' : '') + '</td><td>' + esc(kpVal(p.v, unit)) + '</td><td>' + esc(ldDeltaTxt(c, unit)) + '</td>' + (can ? '<td>' + (p.id ? '<button type="button" class="icon-btn" data-act="kp-read-del" data-id="' + esc(o.id) + '" data-r="' + esc(p.id) + '" aria-label="Delete the reading of ' + esc(fmtDate(p.d)) + '">' + icon('trash') + '</button>' : '') + '</td>' : '') + '</tr>'; }).reverse().join('') + '</tbody></table></div>';
}
function kpDetail(k) {
  const f = kpFacts(k), w = CW.wide, follow = ldOkrs().filter(o => o.krs.some(r => r.kpi === k.id));
  const say = [kpMove(f), kpTrendText(f), kpForecastText(f)].filter(Boolean);
  return { title: k.name, sub: esc([k.cat, k.pillar ? pillarName(k.pillar) : '', k.owner].filter(Boolean).join(' · ')), html: '<button type="button" class="link-btn kp-back" data-act="kp-tab" data-tab="dash">' + icon('back') + 'KPIs & goals</button>' +
    '<section class="card kp-big"><div class="kp-now"><b>' + esc(kpVal(f.cur, f.u)) + '</b>' + kpPill(f.st) + '<span class="muted">' + (num(k.target) == null ? 'no target set' : 'target ' + esc(kpTarget(k))) + '</span><span class="rpt-sp"></span>' + kpRangeSeg() + '</div>' +
(f.pts.length ? '<div class="kx-plot" data-id="' + esc(k.id) + '"></div>' : '<div class="ch-empty">Add the first reading below to start the chart.</div>') +
    (say.length ? '<ul class="tight kp-say">' + say.map(s => '<li>' + esc(s) + '.</li>').join('') + '</ul>' : '<p class="muted small">Add a few dated readings and the change, trend and outlook appear here.</p>') + (f.fc ? '<p class="muted small">The dotted line extends the recent trend in a straight line. It is only an estimate.</p>' : '') +
    '<div class="btn-row"><button type="button" class="btn" data-act="kp-edit" data-id="' + esc(k.id) + '">' + icon('edit') + 'Edit KPI and target</button></div></section>' +
    (k.src ? '' : '<section class="card"><header class="sec-head"><h3>Add a reading</h3></header>' + kpReadForm(k, f.u) + '</section>') +
    (follow.length ? '<section class="card"><header class="sec-head"><h3>Goals that follow this KPI</h3></header><ul class="tight">' + follow.map(o => '<li><button type="button" class="link-btn" ' + kpOpen(o.id) + '>' + esc(o.title) + '</button></li>').join('') + '</ul></section>' : '') +
    (f.pts.length ? '<section class="card"><header class="sec-head"><h3>Readings</h3><span class="muted small">' + (k.src ? 'live from your records' : plural(f.pts.length, 'reading')) + '</span></header>' + kpReadRows(k, f.pts, f.u, !k.src) + '</section>' : '') };
}
function kpReadForm(o, u) { return '<div class="kp-form" data-kp-form="' + esc(o.id) + '"><label class="field"><span class="lbl">Date</span><input type="date" class="kp-fd" value="' + todayISO() + '" max="' + todayISO() + '" required></label><label class="field"><span class="lbl">Value' + (u && u !== '#' ? ' (' + esc(u) + ')' : '') + '</span><input type="number" step="any" inputmode="decimal" class="kp-fv"></label><button type="button" class="btn primary" data-act="kp-read" data-id="' + esc(o.id) + '">Save reading</button></div>'; }
function goalDetail(o) {
  const g = goalFacts(o), pts = goalPoints(o), to = g.over ? todayISO() : g.e;
  const rows = g.named.map(r => { const p = krProgress(r), u = krUnit(r), k = r.kpi && kpiById(r.kpi), l = krPoints(r), c = l.length > 1 ? round1(l[l.length - 1].v - l[l.length - 2].v) : null; return '<tr><td>' + (k ? '<button type="button" class="link-btn" ' + kpOpen(k.id) + '>' + esc(r.kr) + '</button>' : esc(r.kr)) + '</td><td>' + esc(ldFmt(r.base, u)) + '</td><td>' + esc(ldFmt(krCur(r), u)) + '</td><td>' + esc(ldFmt(r.target, u)) + '</td><td>' + esc(ldDeltaTxt(c, u)) + '</td><td>' + ldPct(p) + '</td></tr>'; }).join('');
  return { title: o.title, sub: esc([o.pillar ? pillarName(o.pillar) : '', o.owner, fmtShort(g.s) + ' to ' + fmtDate(g.e)].filter(Boolean).join(' · ')), html: '<button type="button" class="link-btn kp-back" data-act="kp-tab" data-tab="dash">' + icon('back') + 'KPIs & goals</button>' +
    '<section class="card kp-big"><div class="kp-now"><b>' + ldPct(g.p) + '</b>' + kpPill(g.st) + '<span class="muted">' + (g.x != null ? g.x + '% of the time gone' : '') + '</span></div>' +
    (pts.length ? kpChart(pts, { w: CW.wide, h: isPhone() ? 220 : 280, big: true, from: g.s, to, unit: '%', min: 0, max: 100, pace: g.over ? null : { s: g.s, e: g.e }, title: 'Progress of this goal over time' }) + '<p class="muted small">' + (g.over ? '' : 'The dashed line is an even pace from start to end. ') + 'Progress is the average of the key results.</p>' : '<div class="ch-empty">Progress appears once a key result has a number and a target.</div>') +
    '<p class="kp-tail">' + esc(goalText(g)) + '.</p><div class="btn-row"><button type="button" class="btn" data-act="kp-tab" data-tab="goals">' + icon('edit') + 'Edit goal</button><button type="button" class="btn" data-act="kp-tab" data-tab="update">Update numbers</button></div></section>' +
    (rows ? '<section class="card"><header class="sec-head"><h3>Key results</h3></header><div class="table-scroll"><table class="plain ld-kt"><thead><tr><th>Key result</th><th>Start</th><th>Now</th><th>Target</th><th>Last change</th><th>Done</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>' : '') };
}

/* ------------------------------ update every number in one go ------------------------------ */
function kpUpdateHTML() {
  const list = kpTyped(), live = LD().kpis.filter(k => k.name && k.src).length, D = UI.kpDraft = UI.kpDraft || { d: '', v: {} };
  if (!list.length) return '<section class="card kp-start"><h3>No numbers to type in</h3><p>' + (live ? 'Your KPIs are all live measures, so they update themselves from your records.' : 'Add a KPI or a goal with key results first.') + '</p><div class="btn-row"><button type="button" class="btn primary" data-act="kp-new">' + icon('plus') + 'Add a KPI</button><button type="button" class="btn" data-act="kp-new-goal">' + icon('plus') + 'Add a goal</button></div></section>';
  let g = ''; const rows = list.map(r => {
    const l = (r.o.cur == null || r.o.cur === '') ? null : kpMerge(r.o.hist, r.o.reads).pop(), head = r.group !== g ? '<h4>' + esc(g = r.group) + '</h4>' : '';
    return head + '<label class="kp-up"><span class="kp-un"><b>' + esc(r.name) + '</b><span>' + esc((num(r.o.cur) == null ? 'No number yet' : 'Now ' + kpVal(r.o.cur, r.unit) + (l ? ', ' + fmtShort(l.d) : '')) + (r.target == null ? '' : ' · target ' + kpVal(r.target, r.unit))) + '</span></span><span class="kp-uv"><input type="number" step="any" inputmode="decimal" data-kp-v="' + esc(r.id) + '" value="' + esc(D.v[r.id] == null ? '' : D.v[r.id]) + '" aria-label="New value for ' + esc(r.name) + '">' + (r.unit && r.unit !== '#' ? '<i>' + esc(r.unit) + '</i>' : '') + '</span></label>';
  }).join('');
  return '<section class="card kp-upd"><header class="sec-head"><h3>Update numbers</h3><label class="rpt-f"><span>Date</span><input type="date" data-kp-d value="' + esc(D.d || todayISO()) + '" max="' + todayISO() + '" required aria-label="Date of these numbers"></label></header><p class="sec-help">Fill in only what you have. Empty boxes change nothing. Type the same number again to confirm it still holds.' + (live ? ' ' + plural(live, 'live measure') + ' update by themselves.' : '') + '</p>' + rows + '<div class="btn-row"><button type="button" class="btn primary" data-act="kp-save">Save numbers</button></div></section>';
}
document.addEventListener('input', ev => {
  const el = ev.target; if (!el.matches || !UI.kpDraft) return;
  if (el.matches('[data-kp-v]')) UI.kpDraft.v[el.getAttribute('data-kp-v')] = el.value; else if (el.matches('[data-kp-d]')) UI.kpDraft.d = el.value;
});
document.addEventListener('keydown', ev => { const f = ev.key === 'Enter' && ev.target.matches && ev.target.matches('.kp-fv') && ev.target.closest('[data-kp-form]'); if (f) { ev.preventDefault(); f.querySelector('[data-act="kp-read"]').click(); } });
function kpFind(id) { const k = kpiById(id); if (k) return k; for (const o of LD().okrs) { const r = (o.krs || []).find(x => x.id === id); if (r) return r; } return null; }
/* the newest reading is the current value */
function kpSet(o, d, v) {
  /* keep the value that stands now before a newer one replaces it */
  const known = kpMerge(o.hist, o.reads); if (!known.length && num(o.cur) != null && d < todayISO()) kpRead(o, todayISO(), num(o.cur));
  kpRead(o, d, v); const l = kpMerge(o.hist, o.reads).pop(); if (l) o.cur = l.v;
}
const kpGoodDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && d <= todayISO();

VIEWS.kpis = function () {
  ldEnsure(); const r = UI.route;
  if (r.id) { const k = kpiById(r.id), o = !k && LD().okrs.find(x => x.id === r.id); if (k || o) { const v = k ? kpDetail(k) : goalDetail(o); v.html = '<div class="kp">' + v.html + '</div>'; return v; } delete r.id; }
  const tab = KP_TABS.some(t => t[0] === r.tab) ? r.tab : 'dash'; r.tab = tab;
  const body = tab === 'update' ? kpUpdateHTML() : tab === 'kpis' ? LD_VIEW.kpis() : tab === 'goals' ? LD_VIEW.okrs() : kpDashHTML();
  return { title: 'KPIs & goals', sub: esc(ldPeriod()) + ' · ' + esc(fmtShort(ldRange().start) + ' to ' + fmtDate(ldRange().end)), html: kpTabsHTML(tab) + '<div class="kp kp-' + tab + '">' + body + '</div>' };
};
const kpGo = (tab, edit) => { UI.route = { view: 'kpis', tab }; UI.rowEdit = edit || null; render(); };
Object.assign(ACTIONS, {
  'kp-tab': (b, d) => kpGo(d.tab),
  'kp-open': (b, d) => go('kpis', { id: d.id }),
  'kp-all': () => { UI.kpAll = !UI.kpAll; render(); },
  'kp-edit': (b, d) => kpGo('kpis', { path: 'manager/leader/kpis', id: d.id }),
  'kp-new': () => { kpGo('kpis'); ACTIONS['row-add'](null, { path: 'manager/leader/kpis' }); },
  'kp-new-goal': () => { kpGo('goals'); ACTIONS['ld-okr-add'](); },
  'kp-live': (b, d) => CHANGE_ACTS['ld-live-add']({ value: d.id }),
  'kp-report': () => go('reports', { tab: 'people' }),
  'kp-save': () => {
    const D = UI.kpDraft || { v: {} }, d = D.d || todayISO(); if (!kpGoodDate(d)) return toast('Choose a date up to today.', 'warn');
    let n = 0; kpTyped().forEach(r => { const v = num(D.v[r.id]); if (v != null) { kpSet(r.o, d, v); n++; } });
    if (!n) return toast('No numbers filled in yet.', 'info');
    UI.kpDraft = null; touch(); kpGo('dash'); toast('Saved ' + plural(n, 'number') + ' for ' + fmtDate(d) + '.');
  },
  'kp-read': (b, d) => {
    const o = kpFind(d.id), f = b.closest('[data-kp-form]'); if (!o || !f) return; const v = num(f.querySelector('.kp-fv').value), day = f.querySelector('.kp-fd').value;
    if (v == null) return toast('Type a value first.', 'info'); if (!kpGoodDate(day)) return toast('Choose a date up to today.', 'warn');
    kpSet(o, day, v); touch(); render(); toast('Reading saved for ' + fmtDate(day) + '.');
  },
  'kp-read-del': async (b, d) => {
    const o = kpFind(d.id), x = o && (o.reads || []).find(r => r.id === d.r); if (!x) return;
    if (!await confirmDanger('Delete this reading?', fmtDate(x.d) + ': ' + x.v + '. The chart and the current value follow the readings that are left.')) return;
    o.reads = o.reads.filter(r => r.id !== d.r); const l = kpMerge(o.hist, o.reads).pop(); o.cur = l ? l.v : null; touch(); render(); toast('Reading deleted.');
  }
});
CHANGE_ACTS['kp-cat'] = el => { UI.kpCat = el.value; render(); };

/* ------------------------------ ways in: Today, the team page and the Leadership view ------------------------------ */
function kpPeekHTML() {
  const L = LD(), open = '<button type="button" class="btn small" data-act="nav" data-view="kpis">', n = ldNumbers(), any = L.kpis.some(k => k.name) || n.okrN;
  const ins = any ? kpInsights(L.kpis.filter(k => k.name).map(kpFacts), ldOkrs().map(goalFacts)).bad.slice(0, 2) : [];
  return '<section class="card kp-peek"><header class="sec-head"><h3>KPIs & goals</h3>' + open + (any ? 'Open' : 'Set up') + '</button></header>' + (any ?
    '<div class="kp-two"><div><b>' + (n.kpiN ? n.kpiOn + ' of ' + n.kpiN : '—') + '</b><span>KPIs meeting target</span></div><div><b>' + (n.okrN ? n.okrOn + ' of ' + n.okrN : '—') + '</b><span>goals on track</span></div></div>' +
    (ins.length ? '<ul>' + ins.map(x => '<li><button type="button" class="kp-in" ' + kpOpen(x.go) + '><span class="kp-ic t-' + x.tone + '">' + icon(KP_ICON[x.tone]) + '</span><span class="kp-it"><b>' + esc(x.t) + '</b></span>' + icon('chevron') + '</button></li>').join('') + '</ul>' : '') : '<p class="muted small">Add your first KPI or goal to see progress and trends.</p>') + '</section>';
}
const kpInto = (view, mark, put) => { const was = VIEWS[view]; VIEWS[view] = function () { const out = was(); try { out.html = put(out.html, mark); } catch (e) { console.warn(e); } return out; }; };
kpInto('today', '<div class="today-side">', (h, m) => h.replace(m, () => m + kpPeekHTML()));
kpInto('dashboard', '<div class="two-col">', (h, m) => h.replace(m, () => kpPeekHTML() + m));
kpInto('leader', '', h => h.replace('</nav>', () => '</nav>' + (['overview', 'okrs', 'kpis'].indexOf(UI.route.tab) >= 0 ? '<p class="kp-hint"><button type="button" class="link-btn" data-act="nav" data-view="kpis">' + icon('trend') + 'See trends and analysis in KPIs & goals</button></p>' : '')));

/* =====================================================================
   Today and KPIs & goals, drawn around one idea: where you are on the
   line between start and target. Loaded last, over the older screens.
   ===================================================================== */
const fxStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const FX_SEEN = {}; /* an entrance plays once per visit, never on a redraw */
const fxFirst = k => { if (FX_SEEN[k]) return ''; FX_SEEN[k] = 1; return ' fx-in'; };

/* ------------------------------ Today: the track ------------------------------ */
function fxTrackHTML(year) {
  const d = lifeDay(), first = !year && FN && !S.meta.sample && d <= 90 && FN.track ? FN.track() : null, span = first ? 90 : 365, x = v => (Math.max(0, Math.min(span, v)) / span * 100).toFixed(2) + '%';
  let lanes, ticks; const tag = year ? 'div' : 'button';
  if (first) {
    lanes = first.map(l => '<div class="hz-lane"><span>' + esc(l.name) + '</span><div>' + l.marks.map(m => '<i class="' + (m.done ? 'done' : m.day < d ? 'late' : '') + '" style="left:' + x(m.day - 1) + '" title="' + esc(m.name + ', about day ' + m.day + (m.done ? ', done' : '')) + '"></i>').join('') + '</div></div>').join('');
    ticks = [[0, 'Day 1'], [30, 'Day 30'], [60, 'Day 60'], [90, 'Day 90']];
  } else {
    lanes = '<div class="hz-lane"><span>Your year</span><div>' + LIFECYCLE.map(it => { const s = lifecycleStatus(it); return '<i class="' + (s.done ? 'done' : s.dueDate < todayISO() ? 'late' : '') + '" style="left:' + x(it.due) + '" title="' + esc(tx(it.t) + ', day ' + it.due + (s.done ? ', done' : '')) + '"></i>'; }).join('') + '</div></div>';
    ticks = [[0, 'Day 1'], [91, 'Q2'], [182, 'Q3'], [273, 'Q4'], [365, 'Day 365']];
  }
  const yd = ((d - 1) % 365 + 365) % 365 + 1, at = d < 1 ? 0 : first ? d - .5 : yd;
  return '<' + tag + (year ? ' role="img"' : ' type="button"') + ' class="hz-track' + (first ? '' : ' one') + '" data-act="' + (year ? '' : 'nav') + '" data-view="' + (first ? 'nb-plan' : 'lifecycle') + '" aria-label="' + esc(dayLabel(' of ' + span)) + (year ? '' : '. Open the plan') + '">' +
    '<span class="hz-rows">' + lanes + '<span class="hz-over"><span class="hz-gone" style="width:' + x(at) + '"></span><span class="hz-now" style="left:' + x(at) + '"><em>' + (d < 1 ? 'Today' : 'Day ' + d) + '</em></span></span></span>' +
    '<span class="hz-ticks">' + ticks.map((t, i) => '<b class="' + (i === 0 ? 'a' : i === ticks.length - 1 ? 'z' : '') + '" style="left:' + x(t[0]) + '">' + t[1] + '</b>').join('') + '</span></' + tag + '>';
}
function fxHeroHTML(eng) {
  const n = FN && !S.meta.sample && FN.next && FN.next(), d = lifeDay(), over = eng.map(e => ({ e, c: cadence(e) })).filter(r => r.c.weekly.state !== 'ok' && !r.c.weekly.ahead)[0];
  let h, s, b;
  if (n) { h = (n.live ? 'Carry on with ' : n.title === 'The whole team' || n.title === 'Your manager' ? 'Meet ' : '1:1 with ') + (n.title === 'The whole team' || n.title === 'Your manager' ? n.title.charAt(0).toLowerCase() + n.title.slice(1) : n.title); s = n.sub; b = '<button type="button" class="hz-go" data-act="fn-next">' + (n.live ? 'Continue' : 'Open the agenda') + '</button>'; }
  else if (over) { h = '1:1 with ' + over.e.name; s = over.c.weekly.label; b = '<button type="button" class="hz-go" data-act="plan-1on1" data-eid="' + over.e.id + '">Start 1:1</button>'; }
  else { h = tx(phaseFor(d).name); s = 'Every weekly 1:1 is held'; b = '<button type="button" class="hz-go" data-act="nav" data-view="lifecycle">Open the plan</button>'; }
  const big = d < 1 ? [1 - d, d === 0 ? 'day to go' : 'days to go'] : [d, d <= 90 && FN && !S.meta.sample ? 'of 90 days' : 'days in'];
  return '<section class="hz' + fxFirst('hz') + '" aria-label="Up next"><div class="hz-top"><div class="hz-t"><h2 dir="auto">' + esc(h) + '</h2><p>' + esc(s) + '</p>' + b + '</div><p class="hz-day"><b>' + big[0] + '</b><span>' + big[1] + '</span></p></div>' + fxTrackHTML() + '</section>';
}
/* the week's 1:1s as people, not rows */
function fxPeopleHTML(eng) {
  const ord = { over: 0, due: 1, ok: 2 }, rows = eng.map(e => ({ e, w: cadence(e).weekly })).sort((a, b) => ord[a.w.state] - ord[b.w.state] || a.e.name.localeCompare(b.e.name)), held = rows.filter(r => r.w.state === 'ok').length, max = UI.wkAll ? rows.length : 12;
  const short = w => w.state === 'ok' ? 'Held' : w.label.replace(/^First one |^Next /, '').replace(' since last', ' ago');
  return '<section class="card fx-ppl"><header class="sec-head"><h3>1:1s this week</h3><span class="muted small">' + held + ' of ' + rows.length + ' held</span></header><ul>' + rows.slice(0, max).map(({ e, w }) => {
    const ok = w.state === 'ok', s = ok ? lastSession(e, 'weekly') : null;
    return '<li><button type="button" class="s-' + (ok ? 'ok' : w.ahead ? 'ahead' : w.state) + '" ' + (ok ? 'data-act="eng" data-id="' + e.id + '" data-tab="sessions"' + (s ? ' data-sel="' + s.id + '"' : '') : 'data-act="plan-1on1" data-eid="' + e.id + '"') + ' title="' + esc(e.name + ': ' + w.label) + '"><span class="fx-av"><span class="avatar" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span>' + (ok ? '<i>' + icon('check') + '</i>' : '') + '</span><b dir="auto">' + esc(firstName(e.name)) + '</b><span>' + esc(short(w)) + '</span></button></li>'; }).join('') + '</ul>' +
    (rows.length > max ? '<button type="button" class="link-btn more-btn" data-act="fx-ppl">Show all ' + rows.length + '</button>' : '') + '</section>';
}
ACTIONS['fx-ppl'] = () => { UI.wkAll = true; render(); };
/* the numbers that need a look first, each with its line */
function fxNumbersHTML() {
  const ks = LD().kpis.filter(k => k.name).map(kpFacts), rank = { off: 0, watch: 1, on: 2, none: 3 }; if (!ks.length) return earlyDays() ? '' : fxPeekWas();
  const on = ks.filter(f => f.st.key === 'on').length;
  return '<section class="card fx-num"><header class="sec-head"><h3>KPIs</h3><button type="button" class="link-btn small" data-act="nav" data-view="kpis">' + on + ' of ' + ks.length + ' on target</button></header><ul class="kx-list">' + ks.sort((a, b) => rank[a.st.key] - rank[b.st.key]).slice(0, 4).map(f => kxRow(f, false)).join('') + '</ul></section>';
}
VIEWS.today = (was => function () {
  const eng = activeEngineers(); if (!eng.length) { const o = was.apply(this, arguments); return o; }
  const t = todayISO(), sub = esc(WEEKDAYS[parseISO(t).getDay()] + ' ' + fmtDate(t));
  return { title: greetingLine(), sub, html: '<div class="fx fx-today">' + fxHeroHTML(eng) + stWeekHTML() +
    '<div class="fx-two"><div>' + (beforeHTML() || '') + roleHTML() + needsNowHTML42(eng) + qlLineHTML42() + openWorkHTML(eng) + weekFeedHTML(eng) + '</div><div>' + fxPeopleHTML(eng) + fxNumbersHTML() + awayTodayHTML(eng) + comingUpHTML() + '</div></div></div>' };
})(VIEWS.today);

/* ------------------------------ KPIs: one big chart, every number beside it ------------------------------ */
function kxSpark(f) {
  const W = 116, H = 34, t = todayISO(), since = addDays(t, -kpDays()), xs = f.pts.filter(p => p.d >= since), tg = num(f.k.target); if (!xs.length) return '<svg class="kx-sp" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"></svg>';
  const ys = xs.map(p => p.v).concat(tg == null ? [] : [tg]), lo = Math.min(...ys), hi = Math.max(...ys), Y = v => hi === lo ? H / 2 : H - 5 - (v - lo) / (hi - lo) * (H - 10), n = daysBetween(since, t) || 1, X = d => 3 + daysBetween(since, d) / n * (W - 8), l = xs[xs.length - 1];
  return '<svg class="kx-sp" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + (tg == null ? '' : '<line x1="0" x2="' + W + '" y1="' + Y(tg).toFixed(1) + '" y2="' + Y(tg).toFixed(1) + '" class="kx-tg"/>') + '<polyline points="' + xs.map(p => X(p.d).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ') + '"/><circle cx="' + X(l.d).toFixed(1) + '" cy="' + Y(l.v).toFixed(1) + '" r="3.5" class="t-' + f.st.tone + '"/></svg>';
}
function kxRow(f, sel) {
  return '<li><button type="button" class="kx-row t-' + f.st.tone + (sel ? ' on' : '') + '" data-act="' + (sel == null || sel === false && UI.route.view !== 'kpis' ? 'kx-go' : 'kx-pick') + '" data-id="' + esc(f.k.id) + '"' + (UI.route.view === 'kpis' ? ' aria-pressed="' + !!sel + '"' : '') + '><span class="kx-n"><b>' + esc(f.k.name) + '</b><span>' + icon(KP_ICON[f.st.tone] || 'info') + esc(f.st.label) + '</span></span>' + kxSpark(f) + '<span class="kx-v">' + (f.cur == null ? '—' : esc(kpVal(f.cur, f.u))) + '</span></button></li>';
}
/* the chart. The side of the target that counts as met is tinted, so the reader sees how far is left without reading the axis. */
function kxGeo(f, W, H) {
  const t = todayISO(), since = addDays(t, -kpDays()), xs = f.pts.filter(p => p.d >= since), tg = num(f.k.target), fc = f.fc, end = fc ? fc.d : t; if (!xs.length) return null;
  let start = xs[0].d; if (daysBetween(start, end) < 14) start = addDays(end, -14);
  const ys = xs.map(p => p.v).concat(tg == null ? [] : [tg], fc ? [fc.v] : []); let lo = Math.min(...ys), hi = Math.max(...ys); const pad = (hi - lo) * .18 || Math.abs(hi) * .05 || 1;
  lo = lo >= 0 ? Math.max(0, lo - pad) : lo - pad; hi = f.u === '%' && hi <= 100 ? Math.min(100, hi + pad) : hi + pad; const tk = niceTicks(lo, hi, 4); lo = Math.min(lo, tk[0]); hi = Math.max(hi, tk[tk.length - 1]);
  const m = { l: 10 + Math.max(...tk.map(v => fmtTick(v).length)) * 8, r: 14, t: 20, b: 30 }, iw = W - m.l - m.r, ih = H - m.t - m.b, n = daysBetween(start, end) || 1, X = d => m.l + Math.max(0, Math.min(1, daysBetween(start, d) / n)) * iw, Y = v => m.t + ih - (v - lo) / (hi - lo) * ih;
  return { W, H, m, iw, ih, tk, xs, tg, fc, start, end, X, Y, pt: xs.map(p => [X(p.d), Y(p.v)]), ty: tg == null ? null : Y(tg) };
}
const kxPath = pt => 'M' + pt.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L');
const kxArea = (pt, g) => kxPath(pt) + 'L' + pt[pt.length - 1][0].toFixed(1) + ',' + (g.m.t + g.ih) + 'L' + pt[0][0].toFixed(1) + ',' + (g.m.t + g.ih) + 'Z';
function kxSvg(f, g) {
  const P = PAL_APP, last = g.pt[g.pt.length - 1], low = f.lower, few = g.xs.length <= 14, r = g.W - g.m.r;
  let o = svgOpen(g.W, g.H, P, f.k.name + ' over time. Now ' + kpVal(f.cur, f.u) + (g.tg == null ? '' : ', target ' + kpTarget(f.k))).replace('class="ch"', 'class="ch kp-ch kx-ch"').replace(/;max-width:[^"]*/, '');
  if (g.ty != null) o += '<rect class="kx-zone" x="' + g.m.l + '" width="' + g.iw + '" y="' + (low ? g.ty : g.m.t).toFixed(1) + '" height="' + Math.max(0, low ? g.m.t + g.ih - g.ty : g.ty - g.m.t).toFixed(1) + '"/>';
  g.tk.forEach(v => { o += '<line class="kx-grid" x1="' + g.m.l + '" x2="' + r + '" y1="' + g.Y(v).toFixed(1) + '" y2="' + g.Y(v).toFixed(1) + '"/>' + svgText(g.m.l - 9, g.Y(v), fmtTick(v), P, { anchor: 'end', base: 'middle' }); });
  if (g.ty != null) o += '<line class="kx-tl" x1="' + g.m.l + '" x2="' + r + '" y1="' + g.ty.toFixed(1) + '" y2="' + g.ty.toFixed(1) + '"/>';
  o += (g.pt.length > 1 ? '<path class="kx-a" d="' + kxArea(g.pt, g) + '"/><path class="kx-l" d="' + kxPath(g.pt) + '"/>' : '');
  if (g.fc) o += '<path class="kx-f" d="M' + last[0].toFixed(1) + ',' + last[1].toFixed(1) + 'L' + g.X(g.fc.d).toFixed(1) + ',' + g.Y(g.fc.v).toFixed(1) + '"/><circle class="kx-fe" cx="' + g.X(g.fc.d).toFixed(1) + '" cy="' + g.Y(g.fc.v).toFixed(1) + '" r="4.5"/>';
  g.xs.forEach((p, i) => { const e = i === g.xs.length - 1; o += '<circle class="kp-pt' + (e ? ' end' : '') + '" cx="' + g.pt[i][0].toFixed(1) + '" cy="' + g.pt[i][1].toFixed(1) + '" r="' + (e ? 6 : few ? 4 : 0) + '" data-t="' + esc(fmtDate(p.d)) + '" data-v="' + esc(kpVal(p.v, f.u)) + '" style="fill:var(--ch1);stroke:var(--surface);stroke-width:2.5"/>'; });
  if (g.ty != null) { const up = g.ty > g.m.t + 22, near = g.pt.filter(p => p[0] < g.m.l + 130 && Math.abs(p[1] - (g.ty + (up ? -9 : 15))) < 16).length; const right = near > 0; o += '<text class="kp-halo kx-tt" x="' + (right ? r - 8 : g.m.l + 8) + '" y="' + (g.ty + (up ? -8 : 17)).toFixed(1) + '"' + (right ? ' text-anchor="end"' : '') + '>Target ' + esc(kpVal(g.tg, f.u)) + '</text>'; }
  o += svgText(g.m.l, g.H - 8, fmtShort(g.start), P, {}) + svgText(r, g.H - 8, g.fc ? fmtShort(g.end) : 'Today', P, { anchor: 'end' });
  if (g.fc && last[0] - g.m.l > 90 && r - last[0] > 80) o += svgText(last[0], g.H - 8, 'Today', P, { anchor: 'middle' }); else if (!g.fc && g.iw > 360) { const mid = addDays(g.start, Math.round(daysBetween(g.start, g.end) / 2)); o += svgText(g.X(mid), g.H - 8, fmtShort(mid), P, { anchor: 'middle' }); }
  return o + '</svg>';
}
/* 48 evenly spaced heights along the line, so any reading history can turn into any other */
const kxSample = (pt, x0, x1) => { const out = []; for (let i = 0; i < 48; i++) { const x = x0 + (x1 - x0) * i / 47; let j = 0; while (j < pt.length - 2 && pt[j + 1][0] < x) j++; const a = pt[j], b = pt[j + 1] || a, q = b[0] === a[0] ? 1 : Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); out.push([x, a[1] + (b[1] - a[1]) * q]); } return out; };
let KX = null; /* what is on screen now: its frame and, while it moves, its current shape */
function kxDraw(how) {
  const box = document.querySelector('.kx-plot'); if (!box) { KX = null; return; }
  const f = kpFacts(LD().kpis.find(k => k.id === box.getAttribute('data-id'))), W = Math.max(280, Math.round(box.clientWidth)), g = kxGeo(f, W, isPhone() ? 240 : 400), from = KX && KX.shape;
  if (KX && KX.raf) cancelAnimationFrame(KX.raf);
  if (!g) { box.innerHTML = '<div class="ch-empty">' + (f.pts.length ? 'No readings in this time range.' : 'Add the first number to start the chart.') + '</div>'; KX = null; return; }
  box.innerHTML = kxSvg(f, g); KX = { W, shape: g.pt.length > 1 ? g.pt : null, raf: 0 };
  const line = box.querySelector('.kx-l'), area = box.querySelector('.kx-a'), svg = box.firstChild;
  if (!line || fxStill() || !how) return;
  if (how === 'in') { svg.classList.add('kx-in'); return; } if (!from) { svg.classList.add('kx-mv'); return; }
  const A = kxSample(from, from[0][0], from[from.length - 1][0]), B = kxSample(g.pt, g.pt[0][0], g.pt[g.pt.length - 1][0]), t0 = performance.now(), D = 320, me = KX; svg.classList.add('kx-mv');
  const step = now => {
    const q = Math.min(1, Math.max(0, now - t0) / D), e = q < .5 ? 8 * q ** 4 : 1 - (-2 * q + 2) ** 4 / 2;
    if (q >= 1) { line.setAttribute('d', kxPath(g.pt)); area.setAttribute('d', kxArea(g.pt, g)); me.shape = g.pt; me.raf = 0; return; }
    const pt = A.map((a, i) => [a[0] + (B[i][0] - a[0]) * e, a[1] + (B[i][1] - a[1]) * e]); me.shape = pt; line.setAttribute('d', kxPath(pt)); area.setAttribute('d', kxArea(pt, g)); me.raf = requestAnimationFrame(step);
  };
  step(t0);
}
function kxHead(f) {
  const say = [kpMove(f), kpForecastText(f) || kpTrendText(f)].filter(Boolean).join('. ');
  return '<div class="kx-h"><div><h2>' + esc(f.k.name) + '</h2><p class="kx-st t-' + f.st.tone + '">' + icon(KP_ICON[f.st.tone] || 'info') + esc(f.st.label) + '<span>' + (num(f.k.target) == null ? 'no target set' : 'target ' + esc(kpTarget(f.k))) + '</span></p></div><p class="kx-big">' + (f.cur == null ? '—' : esc(kpVal(f.cur, f.u))) + '</p></div>' +
    '<div class="kx-plot" data-id="' + esc(f.k.id) + '"></div><div class="kx-foot"><p>' + (say ? esc(say) + '.' : 'Trends appear after three readings.') + '</p><div class="btn-row"><button type="button" class="btn small" ' + kpOpen(f.k.id) + '>' + (f.k.src ? 'See readings' : 'Readings and update') + '</button><button type="button" class="btn small" data-act="kp-edit" data-id="' + esc(f.k.id) + '">Edit</button></div></div>';
}
ACTIONS['kx-go'] = (b, d) => { UI.kxSel = d.id; go('kpis'); };
ACTIONS['kx-pick'] = (b, d) => {
  const k = LD().kpis.find(x => x.id === d.id), box = document.querySelector('.kx-focus'); if (!k || !box) return; UI.kxSel = d.id;
  document.querySelectorAll('.kx-row').forEach(r => { const on = r.getAttribute('data-id') === d.id; r.classList.toggle('on', on); r.setAttribute('aria-pressed', on); });
  box.innerHTML = termify(kxHead(kpFacts(k))); kxDraw(UI.kxKey ? '' : 'move'); /* from the keyboard it changes at once */
  if (isPhone()) { const y = box.getBoundingClientRect().top - ($('#suitebar').offsetHeight || 48) - 60; if (y < 0) scrollBy({ top: y, behavior: fxStill() ? 'auto' : 'smooth' }); }
};
document.addEventListener('keydown', ev => {
  const r = ev.target.closest && ev.target.closest('.kx-list .kx-row[data-act=kx-pick]'); UI.kxKey = true; if (!r || (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp')) return;
  const all = Array.from(r.closest('.kx-list').querySelectorAll('.kx-row')), n = all[all.indexOf(r) + (ev.key === 'ArrowDown' ? 1 : -1)]; if (!n) return; ev.preventDefault(); n.focus({ preventScroll: false }); ACTIONS['kx-pick'](n, { id: n.getAttribute('data-id') });
}, true);
document.addEventListener('pointerdown', () => { UI.kxKey = false; }, true);

/* goals: each result runs from where it began to where it should end, so all of them read the same way */
function kxGoals(gs) {
  const pc = v => Math.max(0, Math.min(100, v));
  return '<div class="kx-goals">' + gs.map(g => {
    const t = g.st.tone === 'muted' ? '' : ' t-' + g.st.tone;
    return '<section class="kx-goal' + t + '"><header><button type="button" class="kp-name" ' + kpOpen(g.o.id) + '>' + esc(g.o.title) + '</button><span class="kx-st' + t + '">' + icon(KP_ICON[g.st.tone] || 'info') + esc(g.st.label) + '</span><b class="kx-p">' + ldPct(g.p) + '</b></header>' +
      '<div class="kx-bar" role="img" aria-label="' + (g.p == null ? 'No progress yet' : g.p + '% done') + (g.x != null ? ', ' + g.x + '% of the time gone' : '') + '"><i style="transform:scaleX(' + (g.p || 0) / 100 + ')"></i>' + (g.x != null && g.x > 0 ? '<u style="left:' + pc(g.x) + '%"></u>' : '') + '</div><p class="kx-gt">' + esc(goalText(g)) + (g.x > 0 ? '. The mark is at ' + g.x + '%, the time gone' : '') + '</p>' +
      (g.named.length ? '<ul>' + g.named.map(k => { const p = krProgress(k), u = krUnit(k), b = num(k.base); return '<li><span class="kx-kn">' + esc(k.kr) + '</span><span class="kx-kb">' + (b == null ? '' : esc(ldFmt(b, u))) + '</span><span class="kx-kl" role="img" aria-label="' + (p == null ? 'No result yet' : p + '% of the way, now ' + esc(ldFmt(krCur(k), u))) + '"><i style="transform:scaleX(' + (p || 0) / 100 + ')"></i>' + (p == null ? '' : '<em style="left:' + pc(p) + '%" class="' + (p > 84 ? 'r' : p < 16 ? 'l' : '') + '"><b>' + esc(ldFmt(krCur(k), u)) + '</b></em>') + '</span><span class="kx-ke">' + esc(ldFmt(k.target, u)) + '</span></li>'; }).join('') + '</ul>' : '') + '</section>';
  }).join('') + '</div>';
}
kpDashHTML = function () {
  const all = LD().kpis.filter(k => k.name).map(kpFacts), gs = ldOkrs().map(goalFacts); if (!all.length && !gs.length) return kpEmptyHTML() + kpTeamHTML();
  const F = { off: ['off track', 'bad'], watch: ['just short', 'watch'], on: ['on target', 'good'], none: ['not measured', 'muted'] }, rank = { off: 0, watch: 1, on: 2, none: 3 }, cnt = s => all.filter(f => f.st.key === s).length, st = F[UI.kpStat] && cnt(UI.kpStat) ? UI.kpStat : '';
  const cats = Array.from(new Set(all.map(f => f.k.cat).filter(Boolean))), cat = cats.indexOf(UI.kpCat) >= 0 ? UI.kpCat : '', ks = all.filter(f => (!cat || f.k.cat === cat) && (!st || f.st.key === st)).sort((a, b) => rank[a.st.key] - rank[b.st.key]);
  const sel = ks.find(f => f.k.id === UI.kxSel) || ks.find(f => f.pts.length > 1) || ks[0], ins = kpInsights(all, gs), m = all.length - cnt('none'), add = (a, l) => '<button type="button" class="btn small" data-act="' + a + '">' + icon('plus') + l + '</button>';
  const bar = '<div class="kx-mix" role="group" aria-label="Show KPIs by status">' + Object.keys(F).filter(cnt).map(s => '<button type="button" class="t-' + F[s][1] + (st && st !== s ? ' dim' : '') + '" style="flex-grow:' + cnt(s) + '" data-act="rpt-set" data-k="kpStat" data-v="' + (st === s ? '' : s) + '" aria-pressed="' + (st === s) + '"><i></i><span><b>' + cnt(s) + '</b> ' + F[s][0] + '</span></button>').join('') + '</div>';
  return '<div class="fx fx-kpi' + fxFirst('kpi') + '">' + (all.length ? '<section class="kx-lead"><h2>' + (m ? cnt('on') + ' of ' + m + ' KPIs are on target' : 'Set targets to see where you stand') + '</h2>' + bar + '</section>' +
    '<div class="kx-ctl">' + (cats.length > 1 ? '<select data-act-change="kp-cat" aria-label="Category"><option value="">All categories</option>' + cats.map(c => '<option' + (c === cat ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>' : '') + kpRangeSeg() + '<span class="rpt-sp"></span>' + add('kp-new', 'Add a KPI') + '</div>' +
    (sel ? '<div class="kx"><section class="kx-focus" aria-live="polite">' + kxHead(sel) + '</section><ul class="kx-list" aria-label="KPIs">' + ks.map(f => kxRow(f, f === sel)).join('') + '</ul></div>' : '<div class="ch-empty">No KPIs match these filters.</div>') : '<div class="ch-empty">No KPIs yet. ' + add('kp-new', 'Add a KPI') + '</div>') +
    (ins.gaps.length ? '<ul class="kp-gaps">' + ins.gaps.map(g => '<li><span><b>' + esc(g.t) + '</b><span>' + esc(g.s) + '</span></span><button type="button" class="btn small" data-act="kp-tab" data-tab="' + g.tab + '">' + esc(g.b) + '</button></li>').join('') + '</ul>' : '') +
    '<div class="kp-h"><h2>Goals</h2>' + add('kp-new-goal', 'Add a goal') + '</div>' + (gs.length ? kxGoals(gs) : '<div class="ch-empty">No goals yet. Add one, then give it key results with a start and a target.</div>') + kpTeamHTML() + '</div>';
};
render = (was => function () {
  const before = document.querySelector('.kx-plot'), had = before && before.getAttribute('data-id'), shape = KX && KX.shape; was.apply(this, arguments);
  const now = document.querySelector('.kx-plot'); if (!now) { KX = null; return; }
  if (!had) KX = null; kxDraw(!had ? (document.querySelector('.fx-kpi.fx-in') ? 'in' : '') : shape ? 'move' : '');
})(render);
{ let q = 0; addEventListener('resize', () => { cancelAnimationFrame(q); q = requestAnimationFrame(() => { const b = document.querySelector('.kx-plot'); if (b && KX && Math.abs(KX.W - b.clientWidth) > 2) kxDraw(''); }); }); }

/* ------------------------------ the other screens ------------------------------ */
const fxPeekWas = kpPeekHTML;
/* Team overview shows the same rows as Today, side by side. Today adds its own. */
kpPeekHTML = function () { return UI.route.view === 'dashboard' && LD().kpis.some(k => k.name) ? '<div class="fx fx-wide">' + fxNumbersHTML() + '</div>' : UI.route.view === 'today' ? '' : fxPeekWas(); };
/* the year on one line, over its list of steps */
VIEWS.lifecycle = (was => function () {
  const o = was.apply(this, arguments), all = LIFECYCLE.map(lifecycleStatus), d = lifeDay(), ph = phaseFor(d), late = all.filter(s => !s.done && s.dueDate < todayISO()).length;
  o.html = '<section class="hz hz-year' + fxFirst('year') + '"><div class="hz-top"><div class="hz-t"><h2>' + esc(tx(ph.name)) + '</h2><p>' + esc(all.filter(s => s.done).length + ' of ' + all.length + ' steps done' + (late ? ', ' + late + ' overdue' : '')) + '</p></div><p class="hz-day"><b>' + Math.max(0, d) + '</b><span>of 365 days</span></p></div>' + fxTrackHTML(true) + '</section>' + o.html;
  return o;
})(VIEWS.lifecycle);
/* the first time a screen opens its charts are drawn in; after that they are simply there */
render = (was => function () {
  const v = UI.route.view, fresh = v !== 'today' && v !== 'kpis' && !FX_SEEN['v:' + v]; was.apply(this, arguments);
  const el = $('#view'); el.setAttribute('data-v', v);
  if (fresh && el.querySelector('svg.ch')) { FX_SEEN['v:' + v] = 1; el.classList.add('fx-draw'); setTimeout(() => el.classList.remove('fx-draw'), 900); }
})(render);

/* =====================================================================
   v3.2 insight decks and slides: tiles, native charts, heat-map tables,
   calendar heat maps and people cards for PowerPoint.
   ===================================================================== */
const PT = { good: '107C10', watch: 'D47C10', bad: 'C50F1F', blue: '0F6CBD', teal: '2AA0A4', orange: 'CA5010', purple: '8764B8', grey: 'BDBDBD', light: '5FB7A5' };
const PT_SERIES = ['0F6CBD', 'CA5010', '2AA0A4', '8764B8', 'C239B3', '498205', '986F0B', '4F6BED'];
function nn(labels, values) { const L = [], V = []; values.forEach((v, i) => { if (v != null && v !== '') { L.push(labels[i]); V.push(v); } }); return { L, V }; }
/* first names, with a last initial when two people share one */
function shortNames(list) { const f = list.map(e => firstName(e.name)); return list.map((e, i) => f.filter(x => x === f[i]).length > 1 ? f[i] + ' ' + (String(e.name).split(/\s+/)[1] || '').charAt(0) + '.' : f[i]); }
function pages(arr, n) { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out.length ? out : [[]]; }
function pageTag(i, n) { return n > 1 ? ' (' + (i + 1) + ' of ' + n + ')' : ''; }
function toneText(t) { return t === 'bad' ? 'B10E1C' : t === 'watch' ? '9A4B00' : t === 'good' ? '0E700E' : BR.navy; }
function toneBar(t) { return t === 'bad' ? PT.bad : t === 'watch' ? PT.watch : t === 'good' ? PT.good : PT.blue; }
/* KPI tiles with a tone strip; o.perRow tiles per row */
function pTiles(dk, s, list, o) {
  o = o || {};
  const per = o.perRow || list.length, gap = 0.2, X = o.x == null ? 0.6 : o.x, W = o.w || 12.13, h = o.h || 1.42;
  const w = (W - gap * (per - 1)) / per;
  list.forEach((t, i) => {
    const x = X + (i % per) * (w + gap), y = (o.y || 1.85) + Math.floor(i / per) * (h + gap);
    s.addShape(dk.shape('rect'), { x, y, w, h, fill: { color: BR.paper }, line: { color: BR.line, width: 0.75 } });
    s.addShape(dk.shape('rect'), { x, y, w, h: 0.07, fill: { color: toneBar(t.tone) }, line: { color: toneBar(t.tone), width: 0 } });
    s.addText(clean(tx(t.label)), { x: x + 0.16, y: y + 0.14, w: w - 0.32, h: 0.3, fontFace: 'Segoe UI Semibold', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle', fit: 'shrink' });
    const v = clean(String(t.value == null || t.value === '' ? '—' : t.value));
    s.addText(v, { x: x + 0.16, y: y + 0.44, w: w - 0.32, h: 0.52, fontFace: 'Segoe UI Semibold', fontSize: v.length > 8 ? fitFs(v, w - 0.32, 24, 14) : 24, color: toneText(t.tone), margin: 0, valign: 'middle', fit: 'shrink' });
    const d = deltaText(t);
    const sub = clean((d ? d + ' · ' : '') + (t.sub || ''));
    if (sub) s.addText(clip(sub, Math.max(14, Math.floor((w - 0.32) * 2 * 72 / (12 * 0.53)))), { x: x + 0.16, y: y + 0.98, w: w - 0.32, h: h - 1.04, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'top', fit: 'shrink' });
  });
}
/* heat-map table: rows of { label, cells: [{ v, b }], tail: [] } */
function pHeat(dk, s, o) {
  const fs = 12, nameW = o.nameW || 2.5, tailW = o.tailW || 1.0, tails = (o.tail || []).length;
  const W = o.w || 12.13; const cw = (W - nameW - tails * tailW) / Math.max(1, o.cols.length);
  const hdr = (t, al) => ({ text: clean(t), options: { bold: true, color: BR.slate, fill: { color: 'FFFFFF' }, align: al || 'center', valign: 'bottom', fontFace: 'Segoe UI Semibold', fontSize: fs } });
  const data = [[hdr(tx(o.corner || ''), 'left')].concat(o.cols.map(c => hdr(c))).concat((o.tail || []).map(t => hdr(t)))];
  o.rows.forEach(r => data.push([{ text: clip(clean(r.label), Math.floor((nameW - 0.1) * 72 / (fs * 0.63))), options: { bold: true, align: 'left', fill: { color: 'FFFFFF' }, color: BR.ink } }]
    .concat(r.cells.map(c => ({ text: clean(c.v == null ? '' : String(c.v)), options: { align: 'center', fill: { color: heatHex(c.b || 'na') }, color: heatInk(c.b || 'na'), bold: true } })))
    .concat((r.tail || []).map(t => ({ text: clean(String(t == null ? '' : t)), options: { align: 'center', fill: { color: 'FFFFFF' }, color: BR.ink } })))));
  const rowH = o.rowH || 0.31;
  s.addTable(data, { x: o.x == null ? 0.6 : o.x, y: o.y == null ? 1.85 : o.y, w: W, colW: [nameW].concat(o.cols.map(() => cw)).concat((o.tail || []).map(() => tailW)), rowH: [o.headH || 0.36].concat(o.rows.map(() => rowH)), fontFace: 'Segoe UI', fontSize: fs, color: BR.ink, border: { type: 'solid', pt: 2, color: 'FFFFFF' }, valign: 'middle', margin: [0.02, 0.04, 0.02, 0.04] });
  return (o.y == null ? 1.85 : o.y) + (o.headH || 0.36) + o.rows.length * rowH;
}
function pLegend(dk, s, key, x, y, maxW) {
  const list = Array.isArray(key) ? key : HEAT_LEGENDS[key] || [];
  let cx = x; const lim = x + (maxW || 12.13);
  list.forEach(it => {
    const tw = 0.24 + String(it[1]).length * 0.095 + 0.22;
    if (cx + tw > lim) return;
    s.addShape(dk.shape('rect'), { x: cx, y: y + 0.06, w: 0.18, h: 0.18, fill: { color: heatHex(it[0]) }, line: { color: 'D1D1D1', width: 0.5 } });
    s.addText(clean(it[1]), { x: cx + 0.24, y, w: tw - 0.24, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle' });
    cx += tw;
  });
}
function pDonut(dk, s, parts, o) {
  parts = parts.filter(p => p.value > 0);
  if (!parts.length) { dk.empty(s, { x: o.x, y: o.y + 0.4, w: o.w, emptyText: o.empty || 'Nothing recorded yet.' }); return; }
  s.addChart(dk.chartType('doughnut'), [{ name: o.name || 'Share', labels: parts.map(p => clean(p.label)), values: parts.map(p => p.value) }], {
    x: o.x, y: o.y, w: o.w, h: o.h, holeSize: 58, chartColors: parts.map((p, i) => p.color || PT_SERIES[i % PT_SERIES.length]),
    showLegend: true, legendPos: 'r', legendFontFace: 'Segoe UI', legendFontSize: 12, showValue: true, showPercent: false, showLabel: false,
    dataLabelColor: 'FFFFFF', dataLabelFontSize: 12, dataLabelFontBold: true, firstSliceAng: 0
  });
}
/* calendar heat map from shapes: weeks across, days down */
function pCalendar(dk, s, counts, o) {
  const weeks = o.weeks || calendarWeeks(26); const cell = o.cell || 0.17, gap = 0.04, X = o.x + 0.55, Y = o.y + 0.32;
  const vals = []; weeks.forEach(ws => { for (let d = 0; d < 7; d++) vals.push(counts[addDays(ws, d)] || 0); });
  const max = Math.max(1, ...vals); const today = todayISO(); const wd = Number(S.settings.weekStart) || 0;
  [0, 2, 4, 6].forEach(r => s.addText(WEEKDAYS[(wd + r) % 7].slice(0, 3), { x: o.x, y: Y + r * (cell + gap) - 0.06, w: 0.5, h: 0.28, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle' }));
  let lastM = -1, lastX = -9;
  weeks.forEach((ws, c) => {
    const m = parseISO(ws).getMonth(); const mx = X + c * (cell + gap);
    if (m !== lastM) { lastM = m; if (c < weeks.length - 2 && mx - lastX >= 0.46) { lastX = mx; s.addText(MONTHS[m], { x: mx, y: o.y, w: 0.42, h: 0.28, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle' }); } }
    for (let d = 0; d < 7; d++) {
      const day = addDays(ws, d); if (day > today) continue;
      const b = binCount(counts[day] || 0, max);
      s.addShape(dk.shape('rect'), { x: X + c * (cell + gap), y: Y + d * (cell + gap), w: cell, h: cell, fill: { color: heatHex(b) }, line: { color: heatHex(b), width: 0 } });
    }
  });
  const ly = Y + 7 * (cell + gap) + 0.1;
  s.addText(plural(vals.reduce((t, v) => t + v, 0), 'record') + ' in ' + weeks.length + ' weeks · darker = more', { x: X, y: ly, w: 5.5, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle' });
  return ly + 0.3;
}
function pStrip(dk, s, cells, x, y, sz) {
  sz = sz || 0.2;
  cells.forEach((c, i) => s.addShape(dk.shape('rect'), { x: x + i * (sz + 0.05), y, w: sz, h: sz, fill: { color: heatHex(c.b) }, line: { color: 'D1D1D1', width: 0.5 } }));
}
/* one person as a card */
function pPersonCard(dk, s, pc, x, y, w, h) {
  const e = pc.e; const scN = pc.sc['On track'] + pc.sc.Watch + pc.sc['Off track'];
  s.addShape(dk.shape('rect'), { x, y, w, h, fill: { color: 'FFFFFF' }, line: { color: BR.line, width: 0.75 } });
  s.addShape(dk.shape('rect'), { x, y, w: 0.07, h, fill: { color: pc.flags.length ? toneBar(pc.flags[0].tone) : PT.good }, line: { color: pc.flags.length ? toneBar(pc.flags[0].tone) : PT.good, width: 0 } });
  s.addText(clean(e.name), { x: x + 0.2, y: y + 0.1, w: w - 1.3, h: 0.32, fontFace: 'Segoe UI Semibold', fontSize: 14, color: BR.navy, margin: 0, valign: 'middle', fit: 'shrink' });
  s.addText(clip(clean([e.title, tierName(e.tier)].filter(Boolean).join(' · ')), Math.floor((w - 1.3) * 72 / (12 * 0.56))), { x: x + 0.2, y: y + 0.42, w: w - 1.3, h: 0.28, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle' });
  const pt = pc.pulse == null ? '' : pulseTone(pc.pulse);
  s.addText(pc.pulse == null ? '—' : String(pc.pulse), { x: x + w - 1.05, y: y + 0.1, w: 0.9, h: 0.42, fontFace: 'Segoe UI Semibold', fontSize: 22, color: toneText(pt), margin: 0, align: 'right', valign: 'middle' });
  s.addText(clean(S.settings.pulseLabel || 'Pulse'), { x: x + w - 1.25, y: y + 0.5, w: 1.1, h: 0.24, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, align: 'right', valign: 'middle' });
  pStrip(dk, s, pc.row.cells.map(c => ({ b: c.held ? binEnergy(c.energy) : 'na' })), x + 0.2, y + 0.84, 0.2);
  s.addText('energy · ' + pc.row.cells.length + ' wks', { x: x + 0.25 + pc.row.cells.length * 0.25, y: y + 0.79, w: 1.6, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle' });
  const stats = [[scN ? pc.sc['On track'] + '/' + scN : '—', 'on track'], [pc.fb.overall == null ? '—' : pc.fb.overall.toFixed(1), '360 avg'], [pc.ip == null ? '—' : Math.round(pc.ip) + '%', 'IDP'], [String(pc.oa), 'actions']];
  const sw = (w - 0.4) / 4;
  stats.forEach((st, i) => {
    s.addText(clean(st[0]), { x: x + 0.2 + i * sw, y: y + 1.17, w: sw, h: 0.34, fontFace: 'Segoe UI Semibold', fontSize: 15, color: i === 3 && pc.od ? 'B10E1C' : BR.ink, margin: 0, valign: 'middle' });
    s.addText(st[1], { x: x + 0.2 + i * sw, y: y + 1.5, w: sw, h: 0.26, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle' });
  });
  const fl = pc.flags.length ? pc.flags.slice(0, 2).map(f => f.t).join(' · ') : 'Nothing needs attention';
  s.addText(clip(clean(fl), 60), { x: x + 0.2, y: y + 1.84, w: w - 0.4, h: Math.max(0.3, h - 1.92), fontFace: 'Segoe UI', fontSize: 12, color: pc.flags.length ? toneText(pc.flags[0].tone) : '0E700E', margin: 0, valign: 'top', fit: 'shrink' });
}
/* plain-language headlines for the team */
function teamInsights(eng) {
  const out = []; const weeks = rptWeeks(12);
  const tl = teamTiles(eng, weeks); const T = id => tl.find(t => t.id === id) || {};
  const pu = T('pulse'); if (pu.value && pu.value !== '—') out.push((S.settings.pulseLabel || 'Pulse') + ': team average ' + pu.value + ' out of 100' + (pu.delta ? ', ' + Math.abs(pu.delta) + ' points ' + (pu.delta > 0 ? 'higher' : 'lower') + ' than the four weeks before' : '') + '.');
  const heavy = eng.filter(e => personCard(e).flags.some(f => /heavy|fatigue/i.test(f.t)));
  if (heavy.length) out.push(plural(heavy.length, 'person', 'people') + ' with heavy load or high fatigue in the last four weeks' + (heavy.length <= 4 ? ': ' + heavy.map(e => firstName(e.name)).join(', ') : '') + '.');
  const per = curPeriod(); const mx = mixOf(eng, per); const n = mx['On track'] + mx.Watch + mx['Off track'];
  if (n) { const mm = metricMix(eng, per).filter(x => x.d.Watch + x.d['Off track']).sort((a, b) => (b.d.Watch + b.d['Off track']) - (a.d.Watch + a.d['Off track'])); out.push('Scorecard ' + per + ': ' + Math.round(mx['On track'] / n * 100) + '% of results on track' + (mm.length ? '; most often below target: ' + mm.slice(0, 2).map(x => x.m.name).join(' and ') : '') + '.'); }
  const fb = fbTeam(eng); const rated = fb.team.filter(x => x.avg != null).sort((a, b) => b.avg - a.avg);
  if (rated.length) out.push('360: team average ' + fb.overall.toFixed(1) + ' of 5; strongest “' + rated[0].dim + '” (' + rated[0].avg.toFixed(1) + '), lowest “' + rated[rated.length - 1].dim + '” (' + rated[rated.length - 1].avg.toFixed(1) + ').');
  const ws = wrapSeries(12).filter(w => w.sla != null);
  if (ws.length > 1) out.push('Service: 7-day SLA ' + fmtMetric(ws[ws.length - 1].sla, '%') + ', ' + (ws[ws.length - 1].sla >= ws[0].sla ? 'up ' : 'down ') + round1(Math.abs(ws[ws.length - 1].sla - ws[0].sla)) + ' points since ' + fmtShort(ws[0].ws) + '.');
  const cands = eng.filter(e => e.targetTier); const ready = cands.filter(e => /ready/i.test(readinessOf(e) || ''));
  if (cands.length) out.push('Growth: ' + plural(cands.length, 'person', 'people') + ' on a promotion track, ' + ready.length + ' ready next cycle or now; average IDP progress ' + (T('idp').value || '—') + '.');
  const cad = T('cadence'); if (cad.value && cad.value !== '—') out.push('Weekly 1:1s: ' + cad.value + ' held in the last four weeks' + (cad.delta ? ' (' + (cad.delta > 0 ? 'up ' : 'down ') + Math.abs(cad.delta) + ' ' + (Math.abs(cad.delta) === 1 ? 'point' : 'points') + ')' : '') + '.');
  return out.slice(0, 7);
}

/* ---------------- Team insights deck ---------------- */
async function pptxInsights() {
  const eng = sortPeople(activeEngineers(), 'attention');
  const per = curPeriod(); const weeks = rptWeeks(12); const wl = weeks.map(fmtShort);
  const dk = new Deck((S.settings.teamName || 'Team') + ' — insights report', (S.settings.teamName || '') + ' · Team insights ' + per + ' · ' + CLS_MGR);
  dk.cover({ kicker: 'Team insights · ' + per, title: (S.settings.teamName || 'Team') + ' — insights report', sub: 'Business, people and wellbeing, 360 feedback and growth', meta: 'Prepared by ' + (S.settings.managerName || 'the manager') + ' · ' + stamp() + ' · ' + plural(eng.length, 'person', 'people') });
  const tl = teamTiles(eng, weeks); const bt = bizTiles(); const T = id => tl.concat(bt).find(t => t.id === id);
  /* 1 · at a glance */
  let s = dk.slide('At a glance', 'Team at a glance', plural(eng.length, 'person', 'people') + ' · last four weeks against the four before');
  pTiles(dk, s, ['cadence', 'pulse', 'heavy', 'actions', 'score', 'fb', 'idp', 'wins'].map(T).filter(Boolean), { y: 1.85, perRow: 4, h: 1.16 });
  dk.panel(s, 'What stands out', teamInsights(eng).slice(0, 6), 0.6, 4.42, 12.13, 2.45, null, 12);
  /* 2 · business pulse */
  const ws = wrapSeries(12);
  s = dk.slide('Business', 'Service quality and delivery', ws.length ? 'From the weekly wrap-ups · ' + ws.length + ' weeks' : 'Add SLA, backlog, reopen and hygiene figures in the weekly wrap-up');
  pTiles(dk, s, ['sla', 'aging', 'reopen', 'hyg'].map(T).filter(Boolean), { y: 1.85, perRow: 4, h: 1.3 });
  if (ws.length) {
    dk.label(s, 'SLA and ticket hygiene, %', 0.6, 3.38, 6);
    const wq = ws.filter(w => w.sla != null && w.hyg != null);
    dk.bar(s, wq.map(w => fmtShort(w.ws)), [{ name: '7-day SLA %', values: wq.map(w => w.sla) }, { name: 'Ticket hygiene %', values: wq.map(w => w.hyg) }], { type: 'line', dir: 'col', x: 0.6, y: 3.7, w: 5.95, h: 3.15, colors: [PT.blue, PT.orange], legend: true, max: 100, catFs: 11, valFs: 11 });
    dk.label(s, 'Aging backlog over 5 days', 6.78, 3.38, 6);
    const wa = ws.filter(w => w.aging != null);
    dk.bar(s, wa.map(w => fmtShort(w.ws)), [{ name: 'Aging cases', values: wa.map(w => w.aging) }], { dir: 'col', x: 6.78, y: 3.7, w: 5.95, h: 3.15, colors: [PT.blue], catFs: 11, valFs: 11 });
  } else dk.empty(s, { y: 3.6, emptyText: 'No wrap-up figures yet.' });
  /* 3 · weekly quality heat map and updates */
  const up = bizUpdates();
  s = dk.slide('Business', 'Weekly quality heat map and business updates', 'Each measure is coloured against its own weeks · updates from the latest upward 1:1s');
  let yy = 1.85;
  if (ws.length) {
    const wsx = ws.slice(-10);
    yy = pHeat(dk, s, { corner: 'Measure', cols: wsx.map(w => fmtShort(w.ws)), rows: BIZ_METRICS.map(m => { const vals = wsx.map(w => w[m.k]); return { label: m.l, cells: vals.map(v => ({ v: v == null ? '' : fmtMetric(v, m.unit), b: binRel(v, vals, m.better) })) }; }), nameW: 2.3 });
    pLegend(dk, s, 'rel', 0.6, yy + 0.06); yy += 0.5;
  }
  const pw = (12.13 - 3 * 0.2) / 4, ph = 6.85 - yy;
  [['Wins & metrics', up.wins], ['Risks & escalations', up.risks], ['Decisions & air cover', up.asks], ['Commercial & stakeholder signals', up.signals]].forEach((p, i) => dk.panel(s, p[0], p[1].map(updText), 0.6 + i * (pw + 0.2), yy, pw, ph, null, 12));
  /* 4 · scorecard */
  const mm = metricMix(eng, per).filter(x => x.n); const mx = mixOf(eng, per);
  s = dk.slide('Scorecard', 'Scorecard by metric — ' + per, mm.length ? mx['On track'] + ' on track · ' + mx.Watch + ' to watch · ' + mx['Off track'] + ' off track · baseline month excluded' : 'No results for ' + per + ' yet');
  if (mm.length) {
    dk.bar(s, mm.map(x => clip(x.m.name, 40)), [{ name: 'On track', values: mm.map(x => x.d['On track']) }, { name: 'Watch', values: mm.map(x => x.d.Watch) }, { name: 'Off track', values: mm.map(x => x.d['Off track']) }], { stacked: true, x: 0.6, y: 1.85, w: 8.0, h: 5.0, colors: [PT.good, PT.watch, PT.bad], legend: true, catFs: 11, valFs: 11, lblFs: 11 });
    pDonut(dk, s, [{ label: 'On track', value: mx['On track'], color: PT.good }, { label: 'Watch', value: mx.Watch, color: PT.watch }, { label: 'Off track', value: mx['Off track'], color: PT.bad }], { x: 8.85, y: 2.2, w: 3.88, h: 3.6, name: 'Results' });
  } else dk.empty(s, {});
  /* 5 · scorecard heat map (paged) */
  const SCP = pages(eng, 8);
  SCP.forEach((pg, i) => {
    s = dk.slide('Scorecard', 'Scorecard heat map — ' + per + pageTag(i, SCP.length), 'Actual result in each cell · colour is the status against the tier target · ' + plural(eng.length, 'person', 'people') + ', eight per slide');
    const sc = pg.map(e => scoreCells(e, per)); const nm = shortNames(pg);
    const y2 = pHeat(dk, s, { corner: 'Metric', cols: nm, rows: S.settings.metrics.slice(0, 13).map((m, k) => ({ label: m.name, cells: sc.map(cs => { const c = cs[k]; return { v: scoreLabel(c), b: binScore(c) }; }) })), nameW: 4.0, rowH: 0.3 });
    pLegend(dk, s, 'pct', 0.6, Math.min(6.55, y2 + 0.08));
  });
  /* 6 · wellbeing heat map (paged) */
  const grid = weekGrid(eng, weeks); const WP = pages(grid, 13);
  WP.forEach((pg, i) => {
    s = dk.slide('People & wellbeing', 'Wellbeing heat map — ' + (S.settings.pulseLabel || 'pulse') + ' by week' + pageTag(i, WP.length), 'Weekly 1:1 pulse (0–100) · blank = no weekly 1:1 that week · ordered by who needs attention');
    const y2 = pHeat(dk, s, { corner: tx('Engineer'), cols: wl, rows: pg.map(r => ({ label: r.e.name, cells: r.cells.map(c => ({ v: c.pulse == null ? '' : c.pulse, b: c.held ? binPulse(c.pulse) : 'na' })), tail: [(v => v.length ? Math.round(avg(v)) : '—')(r.cells.map(c => c.pulse).filter(v => v != null))] })), tail: ['Avg'], tailW: 0.7, nameW: 2.3 });
    pLegend(dk, s, 'pulse', 0.6, Math.min(6.55, y2 + 0.08));
  });
  /* 7 · team health trends */
  const ser = teamWeekSeries(grid, weeks);
  s = dk.slide('People & wellbeing', 'Team health trends', 'Average pulse and energy mix from the weekly 1:1s');
  dk.label(s, 'Team ' + (S.settings.pulseLabel || 'pulse').toLowerCase() + ' (0–100)', 0.6, 1.85, 6);
  const tp = nn(wl, ser.map(w => w.pulse));
  dk.bar(s, tp.L, [{ name: 'Team average', values: tp.V }], { type: 'line', dir: 'col', x: 0.6, y: 2.2, w: 5.95, h: 4.6, colors: [PT.blue], min: 0, max: 100, catFs: 11, valFs: 11 });
  dk.label(s, 'Energy mix — people per level', 6.78, 1.85, 6);
  dk.bar(s, wl, [{ name: 'Light', values: ser.map(w => w.light) }, { name: 'Balanced', values: ser.map(w => w.balanced) }, { name: 'Heavy', values: ser.map(w => w.heavy) }], { dir: 'col', stacked: true, x: 6.78, y: 2.2, w: 5.95, h: 4.6, colors: [PT.light, PT.blue, PT.orange], legend: true, values: false, catFs: 11, valFs: 11 });
  /* 8 · cadence heat map (paged) */
  const CP = pages(eng, 13);
  CP.forEach((pg, i) => {
    s = dk.slide('People & wellbeing', 'Cadence heat map' + pageTag(i, CP.length), 'Weekly, monthly and quarterly 1:1s, discovery, IDP, 360 and the evidence audit');
    const y2 = pHeat(dk, s, { corner: tx('Engineer'), cols: CADENCE_COLS.map(c => c[1]), rows: pg.map(e => { const r = cadenceRow(e); return { label: e.name, cells: r.cells.map(c => ({ v: c.state === 'ok' ? '✓' : c.state === 'due' ? 'Due' : c.state === 'over' ? 'Late' : '–', b: binState(c.state) })) }; }), nameW: 2.6 });
    pLegend(dk, s, 'state', 0.6, Math.min(6.55, y2 + 0.08));
  });
  /* 9 · activity and open work */
  s = dk.slide('People & wellbeing', 'Activity calendar and open work', '1:1s, wins, 360 cycles, reviews, upward 1:1s and wrap-ups per day');
  pCalendar(dk, s, activityDays(eng, true), { x: 0.6, y: 1.9 });
  const ow = openWorkRows(eng);
  if (ow.length) { dk.label(s, 'Open work by person' + (eng.length > 10 ? ' — the 10 with the most' : ''), 6.9, 1.85, 5.8); dk.bar(s, ow.map(r => r.e.name), [{ name: 'Open actions', values: ow.map(r => r.open) }, { name: 'Overdue', values: ow.map(r => r.od) }, { name: 'Blockers needing you', values: ow.map(r => r.bl) }], { stacked: true, x: 6.9, y: 2.2, w: 5.83, h: 4.6, colors: [PT.blue, PT.bad, PT.watch], legend: true, catFs: 11, valFs: 11, lblFs: 11 }); }
  /* 10 · 360 overview */
  const fb = fbTeam(eng); const fbt = fb.team.filter(x => x.avg != null);
  s = dk.slide('360 feedback', '360 feedback overview', 'Latest rated cycle for each person · ratings 1–5');
  const low = fbt.slice().sort((a, b) => a.avg - b.avg)[0], high = fbt.slice().sort((a, b) => b.avg - a.avg)[0];
  pTiles(dk, s, [{ label: '360 average', value: fb.overall == null ? '—' : fb.overall.toFixed(1), sub: 'out of 5', tone: fb.overall == null ? '' : fb.overall >= 4 ? 'good' : 'watch' }, { label: 'Responses', value: String(fb.responses), sub: 'latest cycles' }, { label: 'People rated', value: fb.rated + '/' + eng.length, sub: 'with ratings' }, { label: 'Lowest dimension', value: low ? low.avg.toFixed(1) : '—', sub: low ? low.dim : 'no ratings', tone: low && low.avg < 3.5 ? 'watch' : '' }], { y: 1.85, perRow: 4, h: 1.3 });
  if (fbt.length) dk.bar(s, fbt.map(x => clip(x.dim, 42)), [{ name: 'Team average', values: fbt.map(x => round1(x.avg)) }], { x: 0.6, y: 3.35, w: 7.6, h: 3.5, colors: [PT.blue], min: 0, max: 5, catFs: 11, valFs: 11, lblFs: 11, fmt: '0.0' });
  const mix = {}; const allP = S.settings.perspectives.eng || [];
  fb.rows.forEach(r => { if (r.latest) (r.latest.responses || []).forEach(q => { const p = allP.find(x => x.id === q.persp); const k = p ? p.name : 'Other'; mix[k] = (mix[k] || 0) + 1; }); });
  dk.label(s, 'Responses by perspective', 8.5, 3.35, 4.2);
  pDonut(dk, s, Object.keys(mix).map((k, i) => ({ label: k, value: mix[k], color: PT_SERIES[i % PT_SERIES.length] })), { x: 8.4, y: 3.7, w: 4.33, h: 3.1, name: 'Responses' });
  /* 11 · 360 heat map (paged) */
  const persp = fbPersp('eng'); const FP = pages(fb.rows, 12);
  FP.forEach((pg, i) => {
    s = dk.slide('360 feedback', '360 heat map by perspective' + pageTag(i, FP.length), 'Average rating per perspective in the latest rated cycle');
    const y2 = pHeat(dk, s, { corner: tx('Engineer'), cols: persp.map(p => p.name).concat(['Overall']), rows: pg.map(r => ({ label: r.e.name, cells: r.persp.map(x => ({ v: x.avg == null ? '' : x.avg.toFixed(1), b: binRating(x.avg) })).concat([{ v: r.overall == null ? '' : r.overall.toFixed(1), b: binRating(r.overall) }]), tail: [r.latest ? r.latest.status || 'Planned' : 'No cycle'] })), tail: ['Cycle'], tailW: 1.5, headH: 0.6, nameW: 2.6 });
    pLegend(dk, s, 'rating', 0.6, Math.min(6.55, y2 + 0.08));
  });
  /* 12 · rating distribution */
  if (fb.team.length) {
    s = dk.slide('360 feedback', 'Rating distribution heat map', 'How many ratings of 1 to 5 each dimension received');
    const DP = fb.team.slice(0, 14);
    const y2 = pHeat(dk, s, { corner: 'Dimension', cols: ['1', '2', '3', '4', '5'], rows: DP.map(x => { const m = Math.max(1, ...x.dist); return { label: x.dim, cells: x.dist.map(n => ({ v: n || '', b: binCount(n, m) })), tail: [x.avg == null ? '—' : x.avg.toFixed(1)] }; }), tail: ['Average'], tailW: 1.1, nameW: 5.4, rowH: 0.3 });
    pLegend(dk, s, 'count', 0.6, Math.min(6.55, y2 + 0.08));
  }
  /* 13 · keep and commit cards (paged) */
  const cm = eng.map(e => ({ e, c: commitmentsOf(e) })).filter(x => x.c);
  if (cm.length) pages(cm, 4).forEach((pg, i, all) => {
    s = dk.slide('360 feedback', '2 Keep + 2 Commit' + pageTag(i, all.length), 'Synthesized 360 cycles · commitments tracked in monthly 1:1s');
    pg.forEach((x, j) => { const sy = x.c.synth; dk.panel(s, x.e.name + ' · ' + x.c.type, [sy.keep1 ? { b: 'Keep', t: sy.keep1 } : '', sy.keep2 ? { b: 'Keep', t: sy.keep2 } : '', sy.c1 ? { b: 'Commit', t: sy.c1 + (sy.c1status ? ' (' + sy.c1status + ')' : '') } : '', sy.c2 ? { b: 'Commit', t: sy.c2 + (sy.c2status ? ' (' + sy.c2status + ')' : '') } : ''], 0.6 + (j % 2) * 6.18, 1.85 + Math.floor(j / 2) * 2.55, 5.95, 2.4, null, 12); });
  });
  /* 14 · growth */
  const ips = eng.map(e => ({ e, ip: idpProgress(e) })).filter(x => x.ip != null).sort((a, b) => a.ip - b.ip);
  const IP = pages(ips, 16);
  IP.forEach((pg, i) => {
    s = dk.slide('Growth', 'Development plan progress' + pageTag(i, IP.length), 'Average progress across IDP goals · lowest first');
    if (pg.length) dk.bar(s, pg.map(x => x.e.name), [{ name: 'IDP progress %', values: pg.map(x => Math.round(x.ip)) }], { x: 0.6, y: 1.85, w: i === 0 ? 7.6 : 12.13, h: 5.0, colors: [PT.purple], min: 0, max: 100, catFs: 11, valFs: 11, lblFs: 11 });
    if (i === 0) { const rm = readinessMix(eng); dk.label(s, 'Promotion readiness', 8.5, 1.85, 4.2); pDonut(dk, s, OPT.readiness.concat(['Not assessed']).filter(k => rm[k]).map(k => ({ label: k, value: rm[k], color: { 'Not yet': PT.bad, Developing: PT.watch, 'Ready next cycle': PT.blue, 'Ready now': PT.good, 'Not assessed': PT.grey }[k] })), { x: 8.4, y: 2.2, w: 4.33, h: 3.4, name: 'People', empty: 'No one on a promotion track.' }); }
  });
  /* 15 · rubric heat maps */
  rubricRows(eng).forEach(g => pages(g.rows, 12).forEach((pg, i, all) => {
    s = dk.slide('Growth', 'Promotion rubric — ' + g.t.name + pageTag(i, all.length), 'Latest quarterly check · number = evidence entries linked to the criterion');
    const y2 = pHeat(dk, s, { corner: tx('Engineer'), cols: g.t.rubric.map((c, k) => 'C' + (k + 1)), rows: pg.map(r => ({ label: r.e.name, cells: r.cells.map(c => ({ v: (c.status || '—') + (c.ev ? ' · ' + c.ev : ''), b: binRubric(c.status) })), tail: [r.readiness || 'Not assessed'] })), tail: ['Readiness'], tailW: 1.9, nameW: 2.4 });
    pLegend(dk, s, 'rubric', 0.6, y2 + 0.08);
    s.addText(g.t.rubric.map((c, k) => 'C' + (k + 1) + ' ' + clip(c.text, 90)).join('\n'), { x: 0.6, y: y2 + 0.45, w: 12.13, h: Math.max(0.4, 6.85 - y2 - 0.5), fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'top', fit: 'shrink' });
  }));
  /* 16 · skill depth */
  const sd = skillDist(eng);
  if (sd.length) {
    s = dk.slide('Skills', 'Skill depth heat map', 'People at each level per skill · cover = people at level ' + S.settings.spofLevel + '+ · works for any team size');
    const y2 = pHeat(dk, s, { corner: 'Skill', cols: ['Level 0', 'Level 1', 'Level 2', 'Level 3', 'Not rated'], rows: sd.slice(0, 15).map(x => ({ label: x.k.name, cells: x.d.map((v, i) => ({ v: v || '', b: v ? 'l' + i : 'sq0' })).concat([{ v: x.un || '', b: x.un ? 'nu' : 'sq0' }]), tail: [x.cover + (x.spof ? ' — SPOF' : '')] })), tail: ['Cover'], tailW: 1.6, nameW: 4.2, rowH: 0.29 });
    pLegend(dk, s, [['l0', 'Level 0'], ['l1', 'Level 1'], ['l2', 'Level 2'], ['l3', 'Level 3'], ['nu', 'Not rated']], 0.6, Math.min(6.55, y2 + 0.06));
  }
  /* 17 · impact heat map (paged) */
  const cats = impactCats(eng); const ig = impactGrid(eng, cats); const imax = Math.max(1, ...ig.map(r => Math.max(0, ...r.counts)));
  pages(ig, 8).forEach((pg, i, all) => {
    s = dk.slide('Impact', 'Impact heat map by category' + pageTag(i, all.length), 'Wins logged per category and person');
    const nm = shortNames(pg.map(r => r.e));
    const y2 = pHeat(dk, s, { corner: 'Category', cols: nm, rows: cats.map((c, k) => ({ label: c, cells: pg.map(r => ({ v: r.counts[k] || '', b: binCount(r.counts[k], imax) })) })).concat([{ label: 'Total', cells: pg.map(r => ({ v: r.total, b: 'nu' })) }]), nameW: 4.0, rowH: 0.3 });
    pLegend(dk, s, 'count', 0.6, Math.min(6.55, y2 + 0.08));
  });
  const months = rptMonths(6); const catsM = cats.filter(c => eng.some(e => e.impact.some(x => x.category === c && months.indexOf(String(x.date || '').slice(0, 7)) >= 0)));
  if (catsM.length) {
    s = dk.slide('Impact', 'Wins per month by category', 'Last six months');
    dk.bar(s, months.map(monthLabel), catsM.map(c => ({ name: clip(c, 30), values: months.map(k => eng.reduce((t, e) => t + e.impact.filter(x => x.category === c && String(x.date || '').slice(0, 7) === k).length, 0)) })), { dir: 'col', stacked: true, colors: PT_SERIES, legend: true, values: false, catFs: 12, valFs: 11 });
  }
  pSlidesTime(dk, eng);
  /* 18 · people cards (paged) */
  const pcs = eng.map(e => personCard(e));
  pages(pcs, 6).forEach((pg, i, all) => {
    s = dk.slide('People', 'People cards' + pageTag(i, all.length), 'Ordered by who needs attention first · energy squares: last eight weekly 1:1s');
    const cw = (12.13 - 2 * 0.22) / 3, ch = (6.85 - 1.85 - 0.22) / 2;
    pg.forEach((pc, j) => pPersonCard(dk, s, pc, 0.6 + (j % 3) * (cw + 0.22), 1.85 + Math.floor(j / 3) * (ch + 0.22), cw, ch));
  });
  return dk.blob();
}

/* ---------------- extra slides for a person's talent review ---------------- */
function pSlideWellbeing(dk, e) {
  const weeks = rptWeeks(12); const row = personWeekRow(e, weeks); const tl = personTiles(e, weeks);
  const s = dk.slide('Wellbeing & cadence', 'Wellbeing and 1:1 cadence — last 12 weeks', 'From the weekly 1:1: pulse (0–100), energy and fatigue');
  pTiles(dk, s, ['held', 'pulse', 'heavy', 'actions'].map(id => tl.find(t => t.id === id)), { y: 1.85, perRow: 4, h: 1.3 });
  dk.label(s, (S.settings.pulseLabel || 'Pulse') + ' by week', 0.6, 3.35, 5.5);
  const pp = nn(weeks.map(fmtShort), row.cells.map(c => c.pulse));
  if (pp.V.length) dk.bar(s, pp.L, [{ name: S.settings.pulseLabel || 'Pulse', values: pp.V }], { type: 'line', dir: 'col', x: 0.6, y: 3.7, w: 5.4, h: 3.1, colors: [PT.blue], min: 0, max: 100, catFs: 11, valFs: 11 });
  else dk.empty(s, { x: 0.6, y: 3.8, w: 5.4, emptyText: 'No pulse checks yet.' });
  dk.label(s, 'Weekly check-in heat map', 6.3, 3.35, 6.4);
  const y2 = pHeat(dk, s, { x: 6.3, y: 3.7, w: 6.43, corner: 'Week', cols: weeks.slice(-8).map(fmtShort), rows: [['held', '1:1'], ['pulse', 'Pulse'], ['energy', 'Energy'], ['fatigue', 'Fatigue']].map(x => ({ label: x[1], cells: row.cells.slice(-8).map(c => ({ v: cellText(c, x[0]), b: cellBin(c, x[0]) })) })), nameW: 1.0, rowH: 0.36, headH: 0.36 });
  pLegend(dk, s, [['dv4', 'Held / healthy'], ['dv3', 'Watch'], ['dv1', 'Low'], ['enH', 'Heavy'], ['na', 'No 1:1']], 6.3, y2 + 0.1, 6.43);
}
function pSlide360Heat(dk, e) {
  const fb = fbPerson(e); if (!fb.cy) return;
  const team = fbTeam(activeEngineers());
  const rows = fbDimList('eng').map(x => { const mine = fb.dims.find(y => y.pid === x.p.id && y.dim === x.dim); const t = team.team.find(y => y.p.id === x.p.id && y.dim === x.dim); return { x, mine: mine ? mine.avg : null, team: t ? t.avg : null }; });
  const s = dk.slide('360 feedback', '360 heat map — ' + firstName(e.name) + ' vs team', fb.cy.type + ' · ' + plural(fb.n, 'response') + ' · gap = ' + firstName(e.name) + ' minus team average');
  const y2 = pHeat(dk, s, { w: 7.4, corner: 'Dimension', cols: [firstName(e.name), 'Team', 'Gap'], rows: rows.slice(0, 14).map(r => ({ label: clip(r.x.dim, 48), cells: [{ v: r.mine == null ? '' : r.mine.toFixed(1), b: binRating(r.mine) }, { v: r.team == null ? '' : r.team.toFixed(1), b: binRating(r.team) }, { v: r.mine == null || r.team == null ? '' : (r.mine - r.team >= 0 ? '+' : '') + (r.mine - r.team).toFixed(1), b: r.mine == null || r.team == null ? 'na' : binGap(r.mine - r.team) }] })), nameW: 4.7, rowH: 0.29 });
  pLegend(dk, s, [['dv1', '0.5+ below'], ['dv2', 'Below'], ['nu', 'In line'], ['dv4', 'Above'], ['dv5', '0.5+ above']], 0.6, Math.min(6.55, y2 + 0.06), 7.4);
  const mix = {}; const allP = S.settings.perspectives.eng || [];
  (fb.cy.responses || []).forEach(q => { const p = allP.find(x => x.id === q.persp); const k = p ? p.name : 'Other'; mix[k] = (mix[k] || 0) + 1; });
  dk.label(s, 'Responses by perspective', 8.2, 1.85, 4.5);
  pDonut(dk, s, Object.keys(mix).map((k, i) => ({ label: k, value: mix[k], color: PT_SERIES[i % PT_SERIES.length] })), { x: 8.1, y: 2.15, w: 4.63, h: 2.3, name: 'Responses' });
  const sy = (commitmentsOf(e) || {}).synth || {};
  dk.panel(s, '2 Keep + 2 Commit', [sy.keep1 ? { b: 'Keep', t: sy.keep1 } : '', sy.keep2 ? { b: 'Keep', t: sy.keep2 } : '', sy.c1 ? { b: 'Commit', t: sy.c1 } : '', sy.c2 ? { b: 'Commit', t: sy.c2 } : ''].filter(Boolean).length ? [sy.keep1 ? { b: 'Keep', t: sy.keep1 } : '', sy.keep2 ? { b: 'Keep', t: sy.keep2 } : '', sy.c1 ? { b: 'Commit', t: sy.c1 } : '', sy.c2 ? { b: 'Commit', t: sy.c2 } : ''] : ['Synthesize the cycle to record 2 Keep behaviours and 2 commitments.'], 8.2, 4.6, 4.53, 2.25, null, 12);
}
function pSlideActivity(dk, e) {
  const s = dk.slide('Activity & impact', 'Activity calendar and wins by category', 'Every 1:1, win, 360 and review logged in the last 26 weeks');
  pCalendar(dk, s, activityDays([e], false), { x: 0.6, y: 1.9 });
  const cats = impactCats([e]).filter(c => e.impact.some(i => i.category === c));
  dk.label(s, 'Wins by category', 6.9, 1.85, 5.8);
  if (cats.length) dk.bar(s, cats.map(c => clip(c, 36)), [{ name: 'Wins', values: cats.map(c => e.impact.filter(i => i.category === c).length) }], { x: 6.9, y: 2.2, w: 5.83, h: 2.6, colors: [PT.purple], catFs: 11, valFs: 11, lblFs: 11, unit: 1 });
  else dk.empty(s, { x: 6.9, y: 2.3, w: 5.8, emptyText: 'No wins logged yet.' });
  const ps = personScoreGrid(e);
  dk.label(s, 'Scorecard by period', 0.6, 4.25, 6);
  const rowsSc = ps.rows.filter(r => r.cells.some(c => c && c.actual != null)).slice(0, 5);
  if (rowsSc.length) { const y2 = pHeat(dk, s, { y: 4.6, w: 6.0, corner: 'Metric', cols: ps.periods, rows: rowsSc.map(r => ({ label: r.m.name, cells: r.cells.map(c => ({ v: scoreLabel(c), b: binScore(c) })) })), nameW: 3.4, rowH: 0.29, headH: 0.32 }); pLegend(dk, s, [['dv4', 'On track'], ['dv3', 'Watch'], ['dv2', 'Off track'], ['base', 'Baseline']], 0.6, y2 + 0.06, 6.0); }
  else dk.empty(s, { x: 0.6, y: 4.7, w: 6, emptyText: 'No scorecard results yet.' });
  const qs = sessionsOf(e, 'quarterly').slice(0, 3).reverse(); const rub = rubricOf(e);
  dk.label(s, 'Promotion rubric', 6.9, 4.95, 5.8);
  if (rub.length && qs.length) pHeat(dk, s, { x: 6.9, y: 5.3, w: 5.83, corner: 'Criterion', cols: qs.map(q => q.period || fmtShort(q.date)), rows: rub.slice(0, 3).map((c, i) => ({ label: 'C' + (i + 1) + ' ' + clip(c.text, 30), cells: qs.map(q => { const r = (q.rubric || []).find(x => x.cid === c.id); return { v: r && r.status ? r.status : '', b: binRubric(r && r.status) }; }) })), nameW: 3.2, rowH: 0.3, headH: 0.3 });
  else dk.empty(s, { x: 6.9, y: 5.4, w: 5.8, emptyText: e.targetTier ? 'No quarterly check yet.' : 'No promotion target.' });
}

/* =====================================================================
   Excel dashboards (v3.2): tiles, native charts, colour-scale heat maps
   and data bars on top of the XLSX writer.
   ===================================================================== */
function xRange(c, r0, r1) { return '$' + colName(c) + '$' + (r0 + 1) + ':$' + colName(c) + '$' + (r1 + 1); }
function xChartXML(ch, sheet) {
  const q = "'" + String(sheet).replace(/'/g, "''") + "'!";
  const E = xmlEsc;
  const font = (sz, color, b) => '<a:defRPr sz="' + sz + '"' + (b ? ' b="1"' : '') + '><a:solidFill><a:srgbClr val="' + (color || '404040') + '"/></a:solidFill><a:latin typeface="Segoe UI"/></a:defRPr>';
  const txPr = (sz, color, b) => '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr>' + font(sz, color, b) + '</a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr>';
  const strCache = vals => '<c:strCache><c:ptCount val="' + vals.length + '"/>' + vals.map((v, i) => '<c:pt idx="' + i + '"><c:v>' + E(v) + '</c:v></c:pt>').join('') + '</c:strCache>';
  const numCache = vals => '<c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="' + vals.length + '"/>' + vals.map((v, i) => (v == null || v === '' || !isFinite(Number(v))) ? '' : '<c:pt idx="' + i + '"><c:v>' + Number(v) + '</c:v></c:pt>').join('') + '</c:numCache>';
  const cat = '<c:cat><c:strRef><c:f>' + q + ch.cats.ref + '</c:f>' + strCache(ch.cats.vals) + '</c:strRef></c:cat>';
  const val = s => '<c:val><c:numRef><c:f>' + q + s.ref + '</c:f>' + numCache(s.vals) + '</c:numRef></c:val>';
  const name = s => '<c:tx><c:v>' + E(s.name) + '</c:v></c:tx>';
  const solid = c => '<a:solidFill><a:srgbClr val="' + c + '"/></a:solidFill>';
  const dLbls = (show, pos) => '<c:dLbls><c:numFmt formatCode="' + E(ch.lblFmt || 'General') + '" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>' + txPr(800, '404040') + (pos ? '<c:dLblPos val="' + pos + '"/>' : '') + '<c:showLegendKey val="0"/><c:showVal val="' + (show ? 1 : 0) + '"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>';
  const catAx = (pos, rev) => '<c:catAx><c:axId val="5001"/><c:scaling><c:orientation val="' + (rev ? 'maxMin' : 'minMax') + '"/></c:scaling><c:delete val="0"/><c:axPos val="' + pos + '"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln w="9525">' + solid('BFBFBF') + '</a:ln></c:spPr>' + txPr(850, '404040') + '<c:crossAx val="5002"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>';
  const valAx = (pos, crossMax) => '<c:valAx><c:axId val="5002"/><c:scaling><c:orientation val="minMax"/>' + (ch.max != null ? '<c:max val="' + ch.max + '"/>' : '') + (ch.min != null ? '<c:min val="' + ch.min + '"/>' : '') + '</c:scaling><c:delete val="0"/><c:axPos val="' + pos + '"/><c:majorGridlines><c:spPr><a:ln w="6350">' + solid('E5E5E5') + '</a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="' + E(ch.fmt || 'General') + '" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>' + txPr(850, '595959') + '<c:crossAx val="5001"/><c:crosses val="' + (crossMax ? 'max' : 'autoZero') + '"/><c:crossBetween val="between"/>' + (ch.unit ? '<c:majorUnit val="' + ch.unit + '"/>' : '') + '</c:valAx>';
  let plot = '';
  if (ch.type === 'col' || ch.type === 'bar') {
    const horiz = ch.type === 'bar';
    plot = '<c:barChart><c:barDir val="' + ch.type + '"/><c:grouping val="' + (ch.stacked ? 'stacked' : 'clustered') + '"/><c:varyColors val="0"/>' +
      ch.series.map((s, i) => '<c:ser><c:idx val="' + i + '"/><c:order val="' + i + '"/>' + name(s) + '<c:spPr>' + solid(s.color) + '</c:spPr><c:invertIfNegative val="0"/>' + (ch.labels ? dLbls(true, ch.stacked ? 'ctr' : 'outEnd') : '') + cat + val(s) + '</c:ser>').join('') +
      '<c:gapWidth val="' + (ch.gap || 60) + '"/>' + (ch.stacked ? '<c:overlap val="100"/>' : '<c:overlap val="-10"/>') + '<c:axId val="5001"/><c:axId val="5002"/></c:barChart>' + catAx(horiz ? 'l' : 'b', horiz) + valAx(horiz ? 'b' : 'l', horiz);
  } else if (ch.type === 'line') {
    plot = '<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>' +
      ch.series.map((s, i) => '<c:ser><c:idx val="' + i + '"/><c:order val="' + i + '"/>' + name(s) + '<c:spPr><a:ln w="28575" cap="rnd">' + solid(s.color) + '<a:round/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="5"/><c:spPr>' + solid(s.color) + '<a:ln><a:noFill/></a:ln></c:spPr></c:marker>' + cat + val(s) + '<c:smooth val="0"/></c:ser>').join('') +
      '<c:marker val="1"/><c:axId val="5001"/><c:axId val="5002"/></c:lineChart>' + catAx('b', false) + valAx('l', false);
  } else if (ch.type === 'doughnut') {
    const s = ch.series[0];
    plot = '<c:doughnutChart><c:varyColors val="1"/><c:ser><c:idx val="0"/><c:order val="0"/>' + name(s) + (s.colors || []).map((c, i) => '<c:dPt><c:idx val="' + i + '"/><c:bubble3D val="0"/><c:spPr>' + solid(c) + '<a:ln w="12700">' + solid('FFFFFF') + '</a:ln></c:spPr></c:dPt>').join('') + dLbls(true) + cat + val(s) + '</c:ser><c:firstSliceAng val="0"/><c:holeSize val="58"/></c:doughnutChart>';
  }
  const title = ch.title ? '<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr>' + font(1100, '242424', true) + '</a:pPr><a:r><a:rPr lang="en-US" sz="1100" b="1"><a:solidFill><a:srgbClr val="242424"/></a:solidFill><a:latin typeface="Segoe UI"/></a:rPr><a:t>' + E(ch.title) + '</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>' : '<c:autoTitleDeleted val="1"/>';
  const legend = ch.legend === false || (ch.series.length < 2 && ch.type !== 'doughnut') ? '' : '<c:legend><c:legendPos val="' + (ch.type === 'doughnut' ? 'r' : 'b') + '"/><c:overlay val="0"/>' + txPr(850, '404040') + '</c:legend>';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart>' + title + '<c:plotArea><c:layout/>' + plot + '</c:plotArea>' + legend + '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr>' + solid('FFFFFF') + '<a:ln w="9525">' + solid('E0E0E0') + '</a:ln></c:spPr>' + txPr(900, '404040') + '</c:chartSpace>';
}
/* sheet helpers */
XSheet.prototype.chart = function (o) { this.charts.push(o); return this; };
XSheet.prototype.scale = function (r0, c0, r1, c1, stops) { if (r1 >= r0 && c1 >= c0) this.cf.push({ kind: 'scale', sqref: ref(r0, c0) + ':' + ref(r1, c1), stops }); return this; };
XSheet.prototype.dataBar = function (r0, c0, r1, c1, min, max, color) { if (r1 >= r0) this.cf.push({ kind: 'bar', sqref: ref(r0, c0) + ':' + ref(r1, c1), min, max, color }); return this; };
XSheet.prototype.mergeSet = function (r, c0, c1, v, s) { for (let c = c0; c <= c1; c++) this.set(r, c, c === c0 ? v : '', s); if (c1 > c0) this.merges.push([r, c0, r, c1]); };
const XHEAT = {
  pulse: [['num', 40, 'F4A6A9'], ['num', 62, 'FDEBC8'], ['num', 85, '8DD08A']],
  rating: [['num', 2.5, 'F4A6A9'], ['num', 3.5, 'FDEBC8'], ['num', 4.5, '8DD08A']],
  count: [['num', 0, 'F3F6FA'], ['max', null, '5EA4E6']],
  rel: [['min', null, 'F4A6A9'], ['percentile', 50, 'FDEBC8'], ['max', null, '8DD08A']],
  relLow: [['min', null, '8DD08A'], ['percentile', 50, 'FDEBC8'], ['max', null, 'F4A6A9']]
};
/* KPI tiles: three rows (label, value, sub) per tile, span columns each, an optional spacer column between tiles */
XSheet.prototype.tiles = function (list, r, span, gap) {
  gap = gap || 0;
  const wb = this.wb;
  this.rowH = this.rowH || {}; this.rowH[r] = 18; this.rowH[r + 1] = 32; this.rowH[r + 2] = 30;
  list.forEach((t, i) => {
    const c0 = i * (span + gap), c1 = c0 + span - 1;
    const tone = t.tone === 'bad' ? 'B10E1C' : t.tone === 'watch' ? '9A4B00' : t.tone === 'good' ? '0E700E' : '0F2A44';
    const bar = t.tone === 'bad' ? 'C50F1F' : t.tone === 'watch' ? 'D47C10' : t.tone === 'good' ? '107C10' : '0F6CBD';
    this.mergeSet(r, c0, c1, tx(t.label), wb.style({ b: 1, sz: 9, color: 'FFFFFF', fill: bar, h: 'left', v: 'center' }));
    this.mergeSet(r + 1, c0, c1, t.value, wb.style({ b: 1, sz: 18, color: tone, fill: 'F2F5F8', h: 'left', v: 'center' }));
    const d = deltaText(t);
    this.mergeSet(r + 2, c0, c1, (d ? d + ' · ' : '') + (t.sub || ''), wb.style({ sz: 8, color: '46535F', fill: 'F2F5F8', h: 'left', v: 'top', wrap: 1 }));
  });
};
/* heat grid: o.corner, o.cols (labels), o.rows [{ label, sub, cells: [{ v, b }] , tail }], o.mode 'static' | stops array, o.fmt */
XSheet.prototype.heat = function (o) {
  const wb = this.wb; const r0 = this.r;
  const hs = wb.style({ b: 1, sz: 8, color: '46535F', fill: 'F2F5F8', h: 'center', v: 'center', wrap: 1, border: 'white' });
  this.set(r0, 0, tx(o.corner || ''), wb.style({ b: 1, sz: 8, color: '46535F', fill: 'F2F5F8', h: 'left', v: 'center', border: 'white' }));
  o.cols.forEach((l, j) => this.set(r0, 1 + j, l, hs));
  (o.tail || []).forEach((l, j) => this.set(r0, 1 + o.cols.length + j, l, hs));
  this.rowH = this.rowH || {}; this.rowH[r0] = o.headH || 30;
  const nameS = wb.style({ b: 1, sz: 9, color: '1B2A3A', h: 'left', v: 'center', border: 'white' });
  const plain = wb.style({ b: 1, sz: 9, color: '1B2A3A', h: 'center', v: 'center', border: 'white', fmt: o.fmt || 0 });
  o.rows.forEach((row, i) => {
    const r = r0 + 1 + i;
    this.set(r, 0, row.label + (row.sub ? ' · ' + row.sub : ''), nameS);
    row.cells.forEach((c, j) => {
      const v = c.v == null ? '' : c.v;
      if (o.mode === 'static') this.set(r, 1 + j, v, wb.style({ b: 1, sz: 9, color: heatInk(c.b || 'na'), fill: heatHex(c.b || 'na'), h: 'center', v: 'center', border: 'white', fmt: typeof v === 'number' ? (o.fmt || 0) : 0 }));
      else this.set(r, 1 + j, v, plain);
    });
    (row.tail || []).forEach((t, j) => this.set(r, 1 + o.cols.length + j, t, wb.style({ sz: 9, color: '1B2A3A', h: 'center', v: 'center', border: 'white', fmt: typeof t === 'number' ? (o.tailFmt || 0) : 0 })));
  });
  const r1 = r0 + o.rows.length;
  if (o.rows.length && Array.isArray(o.mode)) this.scale(r0 + 1, 1, r1, o.cols.length, o.mode);
  if (o.rows.length && o.mode && o.mode.rowModes) o.rows.forEach((row, i) => { const st = o.mode.rowModes[i]; if (st) this.scale(r0 + 1 + i, 1, r0 + 1 + i, o.cols.length, st); });
  if (o.levels && o.rows.length) this.levelRules(r0 + 1, 1, r1, o.cols.length);
  this.r = r1 + 1;
  if (o.legend) { const lg = Array.isArray(o.legend) ? o.legend : HEAT_LEGENDS[o.legend] || []; let c = 1; this.set(this.r, 0, 'Key', wb.style({ i: 1, sz: 8, color: '5B6675', h: 'left' })); lg.forEach(x => { this.set(this.r, c++, x[1], wb.style({ sz: 7, color: heatInk(x[0]), fill: heatHex(x[0]), h: 'center', v: 'center', wrap: 1, border: 'white' })); }); this.rowH[this.r] = 24; this.r++; }
  this.r++;
  return { r0, r1 };
};
XSheet.prototype.note = function (text) { this.set(this.r, 0, tx(text), this.wb.style({ i: 1, sz: 9, color: '5B6675', h: 'left', v: 'top' })); this.r++; return this; };
XSheet.prototype.head = function (text) { this.set(this.r, 0, tx(text), XS.section); this.r++; return this; };
/* a data block for charts: header + rows; returns refs per column */
XSheet.prototype.block = function (title, headers, rows, fmts) {
  const wb = this.wb;
  this.set(this.r, 0, tx(title), wb.style({ b: 1, sz: 10, color: '1B4F72', h: 'left' })); this.r++;
  const r0 = this.r;
  headers.forEach((h, j) => this.set(r0, j, h, XS.head));
  rows.forEach((row, i) => row.forEach((v, j) => this.set(r0 + 1 + i, j, v == null ? '' : v, j === 0 ? XS.text : wb.style({ sz: 10, h: 'center', border: 'line', fmt: (fmts && fmts[j]) || 0 }))));
  this.r = r0 + rows.length + 2;
  return { r0: r0 + 1, r1: r0 + rows.length, col: j => xRange(j, r0 + 1, r0 + rows.length) };
};
const XC = { blue: '0F6CBD', orange: 'CA5010', teal: '2AA0A4', purple: '8764B8', pink: 'C239B3', green: '498205', good: '107C10', watch: 'D47C10', bad: 'C50F1F', grey: 'BDBDBD', light: '5FB7A5' };
const XC_SERIES = [XC.blue, XC.orange, XC.teal, XC.purple, XC.pink, XC.green, '986F0B', '4F6BED'];
function xNote(sh, r, c0, c1, text) { sh.mergeSet(r, c0, c1, text, sh.wb.style({ i: 1, sz: 9, color: '5B6675', fill: 'F7F7F7', h: 'center', v: 'center', wrap: 1 })); }

/* ---------------- team workbook: Dashboard + Heat maps ---------------- */
function xlsxDashTeam(wb) {
  const eng = activeEngineers();
  const weeks = rptWeeks(12);
  const grid = weekGrid(eng, weeks); const ser = teamWeekSeries(grid, weeks);
  const sh = wb.sheet('Dashboard', { tab: '0F6CBD' });
  const cd = wb.sheet('Chart data', { tab: 'BDBDBD' });
  const DS = cd.name;
  sh.colsW([13, 13, 1.5, 13, 13, 1.5, 13, 13, 1.5, 13, 13, 1.5, 13, 13, 1.5, 13, 13, 1.5]);
  sh.title((S.settings.teamName || 'Team') + ' — dashboard', 'Generated ' + stamp() + ' · ' + curPeriod() + ' · ' + plural(eng.length, 'person', 'people') + ' · heat maps are on the next sheet', 17);
  const tl = teamTiles(eng, weeks).concat(bizTiles());
  const pick = ids => ids.map(id => tl.find(t => t.id === id)).filter(Boolean);
  sh.tiles(pick(['people', 'cadence', 'pulse', 'heavy', 'actions', 'score']), sh.r, 2, 1); sh.r += 4;
  sh.tiles(pick(['fb', 'idp', 'wins', 'spof', 'sla', 'reopen']), sh.r, 2, 1); sh.r += 4;
  sh.head('Trends'); const gTop = sh.r; const H = 17, gap = 1;
  cd.colsW([34, 16, 16, 16, 16, 16, 16, 16, 16, 16]);
  cd.title('Chart data', 'The dashboard charts read these cells — change a figure and the chart follows', 8);
  const b1 = cd.block('Team by week', ['Week of', '1:1s held (% of team)', (S.settings.pulseLabel || 'Pulse') + ' (avg)', 'Light', 'Balanced', 'Heavy'], ser.map(w => [fmtShort(w.ws), w.expected ? Math.round(w.held / w.expected * 100) : null, w.pulse, w.light, w.balanced, w.heavy]));
  const ws = wrapSeries(12);
  const b2 = ws.length ? cd.block('Service quality by week (weekly wrap-ups)', ['Week of', '7-day SLA %', 'Ticket hygiene %', 'Aging > 5 days', 'Reopen rate %'], ws.map(w => [fmtShort(w.ws), w.sla, w.hyg, w.aging, w.reopen]), [0, 168, 0, 0, 168]) : null;
  const per = curPeriod(); const mm = metricMix(eng, per).filter(x => x.n);
  const b3 = mm.length ? cd.block('Scorecard status by metric · ' + per, ['Metric', 'On track', 'Watch', 'Off track'], mm.map(x => [x.m.name, x.d['On track'], x.d.Watch, x.d['Off track']])) : null;
  const fb = fbTeam(eng); const fbt = fb.team.filter(x => x.avg != null);
  const b4 = fbt.length ? cd.block('360 average by dimension', ['Dimension', 'Team average (1–5)', 'People rated'], fbt.map(x => [x.dim, round1(x.avg), x.n]), [0, 168, 0]) : null;
  const months = rptMonths(6); const cats = impactCats(eng).filter(c => eng.some(e => e.impact.some(i => i.category === c && months.indexOf(String(i.date || '').slice(0, 7)) >= 0)));
  const winsOf = (c, k) => eng.reduce((t, e) => t + e.impact.filter(i => i.category === c && String(i.date || '').slice(0, 7) === k).length, 0);
  const b5 = cats.length ? cd.block('Wins logged per month by category', ['Month'].concat(cats), months.map(k => [monthLabel(k)].concat(cats.map(c => winsOf(c, k))))) : null;
  const slot = (i, left) => ({ dataSheet: DS, from: [left ? 0 : 9, gTop + i * (H + gap)], to: [left ? 8 : 17, gTop + i * (H + gap) + H] });
  const cat1 = { ref: b1.col(0), vals: ser.map(w => fmtShort(w.ws)) };
  sh.chart(Object.assign({ type: 'line', title: (S.settings.pulseLabel || 'Pulse') + ' — team average by week', cats: cat1, series: [{ name: 'Team average', ref: b1.col(2), vals: ser.map(w => w.pulse), color: XC.blue }], min: 0, max: 100 }, slot(0, true)));
  sh.chart(Object.assign({ type: 'col', title: 'Weekly 1:1s held — % of team', cats: cat1, series: [{ name: '1:1s held %', ref: b1.col(1), vals: ser.map(w => w.expected ? Math.round(w.held / w.expected * 100) : null), color: XC.teal }], min: 0, max: 100, labels: true }, slot(0, false)));
  if (b2) {
    const cat2 = { ref: b2.col(0), vals: ws.map(w => fmtShort(w.ws)) };
    sh.chart(Object.assign({ type: 'line', title: 'Service quality — SLA and ticket hygiene %', cats: cat2, series: [{ name: '7-day SLA %', ref: b2.col(1), vals: ws.map(w => w.sla), color: XC.blue }, { name: 'Ticket hygiene %', ref: b2.col(2), vals: ws.map(w => w.hyg), color: XC.orange }], max: 100 }, slot(1, true)));
    sh.chart(Object.assign({ type: 'col', title: 'Aging backlog over 5 days', cats: cat2, series: [{ name: 'Aging cases', ref: b2.col(3), vals: ws.map(w => w.aging), color: XC.blue }], labels: true, min: 0 }, slot(1, false)));
  } else xNote(sh, gTop + H + gap + 6, 0, 16, 'Add SLA, backlog, reopen and hygiene figures in the weekly wrap-up to see service-quality trends here.');
  if (b3) sh.chart(Object.assign({ type: 'bar', title: 'Scorecard status by metric — ' + per, cats: { ref: b3.col(0), vals: mm.map(x => x.m.name) }, series: [{ name: 'On track', ref: b3.col(1), vals: mm.map(x => x.d['On track']), color: XC.good }, { name: 'Watch', ref: b3.col(2), vals: mm.map(x => x.d.Watch), color: XC.watch }, { name: 'Off track', ref: b3.col(3), vals: mm.map(x => x.d['Off track']), color: XC.bad }], stacked: true, labels: true, gap: 40 }, slot(2, true)));
  else xNote(sh, gTop + 2 * (H + gap) + 6, 0, 7, 'No scorecard results for ' + per + ' yet.');
  if (b4) sh.chart(Object.assign({ type: 'bar', title: '360 — team average by dimension (1–5)', cats: { ref: b4.col(0), vals: fbt.map(x => x.dim) }, series: [{ name: 'Team average', ref: b4.col(1), vals: fbt.map(x => round1(x.avg)), color: XC.blue }], min: 0, max: 5, labels: true, lblFmt: '0.0', gap: 40 }, slot(2, false)));
  else xNote(sh, gTop + 2 * (H + gap) + 6, 9, 16, 'No 360 ratings yet.');
  sh.chart(Object.assign({ type: 'col', title: 'Energy mix by week', cats: cat1, series: [{ name: 'Light', ref: b1.col(3), vals: ser.map(w => w.light), color: XC.light }, { name: 'Balanced', ref: b1.col(4), vals: ser.map(w => w.balanced), color: XC.blue }, { name: 'Heavy', ref: b1.col(5), vals: ser.map(w => w.heavy), color: XC.orange }], stacked: true, gap: 50 }, slot(3, true)));
  if (b5) sh.chart(Object.assign({ type: 'col', title: 'Wins logged per month by category', cats: { ref: b5.col(0), vals: months.map(monthLabel) }, series: cats.map((c, i) => ({ name: c, ref: b5.col(1 + i), vals: months.map(k => winsOf(c, k)), color: XC_SERIES[i % XC_SERIES.length] })), stacked: true, gap: 50 }, slot(3, false)));
  else xNote(sh, gTop + 3 * (H + gap) + 6, 9, 16, 'No wins logged in the last six months.');
  sh.r = gTop + 4 * (H + gap);
  /* heat maps */
  const hm = wb.sheet('Heat maps', { tab: 'C239B3' });
  hm.colsW([30].concat(Array(30).fill(9)));
  hm.title('Heat maps', 'Every person in rows · colours follow the key under each map · colour scales recalculate if you edit a figure', 14);
  xHeatTeam(hm, eng, weeks, grid);
  return { dash: sh, heat: hm, data: cd };
}
function xHeatTeam(hm, eng, weeks, grid) {
  const wl = weeks.map(fmtShort);
  hm.head('Wellbeing — ' + (S.settings.pulseLabel || 'pulse') + ' by week (0–100)').note('From the weekly 1:1. Blank = no weekly 1:1 that week.');
  hm.heat({ corner: tx('Engineer'), cols: wl, rows: grid.map(r => ({ label: r.e.name, cells: r.cells.map(c => ({ v: c.pulse })), tail: [(v => v.length ? Math.round(avg(v)) : '')(r.cells.map(c => c.pulse).filter(v => v != null))] })), tail: ['Average'], mode: XHEAT.pulse, legend: 'pulse' });
  hm.head('Energy by week').note('L = Light · B = Balanced · H = Heavy.');
  hm.heat({ corner: tx('Engineer'), cols: wl, rows: grid.map(r => ({ label: r.e.name, cells: r.cells.map(c => ({ v: c.held ? (c.energy ? c.energy.charAt(0) : '✓') : '', b: c.held ? binEnergy(c.energy) : 'na' })), tail: [r.cells.filter(c => c.energy === 'Heavy').length] })), tail: ['Heavy weeks'], mode: 'static', legend: 'energy' });
  hm.head('Cadence').note('Weekly, monthly and quarterly 1:1s, discovery, IDP, 360 and the evidence audit.');
  hm.heat({ corner: tx('Engineer'), cols: CADENCE_COLS.map(c => c[1]), rows: eng.map(e => { const r = cadenceRow(e); return { label: e.name, cells: r.cells.map(c => ({ v: c.state === 'ok' ? '✓' : c.state === 'due' ? 'Due' : c.state === 'over' ? 'Late' : '–', b: binState(c.state) })) }; }), mode: 'static', legend: 'state' });
  const per = curPeriod();
  hm.head('Scorecard — ' + per).note('Actual result in each cell; colour is the status against the tier target.');
  hm.heat({ corner: tx('Engineer'), cols: S.settings.metrics.map(m => m.name), headH: 54, rows: scoreGrid(eng, per).map(r => ({ label: r.e.name, cells: r.cells.map(c => ({ v: scoreLabel(c), b: binScore(c) })) })), mode: 'static', legend: 'pct' });
  const fb = fbTeam(eng); const persp = fbPersp('eng');
  hm.head('360 — average rating by perspective (1–5)').note('Latest rated cycle for each person.');
  hm.heat({ corner: tx('Engineer'), cols: persp.map(p => p.name).concat(['Overall']), rows: fb.rows.map(r => ({ label: r.e.name, cells: r.persp.map(x => ({ v: x.avg == null ? null : round1(x.avg) })).concat([{ v: r.overall == null ? null : round1(r.overall) }]), tail: [r.latest ? r.latest.status || 'Planned' : 'No cycle'] })), tail: ['Cycle'], mode: XHEAT.rating, fmt: 168, legend: 'rating', headH: 40 });
  hm.head('360 — rating distribution').note('How many ratings of 1 to 5 each dimension received.');
  hm.heat({ corner: 'Dimension', cols: ['1', '2', '3', '4', '5'], rows: fb.team.map(x => ({ label: x.dim, sub: x.p.name, cells: x.dist.map(n => ({ v: n || null })), tail: [x.avg == null ? '' : round1(x.avg)] })), tail: ['Average'], mode: XHEAT.count, legend: 'count', tailFmt: 168 });
  hm.head('Skill matrix (0–3)').note('0 none · 1 learning · 2 independent · 3 expert.');
  hm.heat({ corner: tx('Engineer'), cols: S.settings.skills.map(k => k.name), headH: 54, rows: eng.map(e => ({ label: e.name, cells: S.settings.skills.map(k => ({ v: level(e, k.id) })) })), levels: true, legend: 'level' });
  const cats = impactCats(eng); const ig = impactGrid(eng, cats);
  hm.head('Wins by category').note('Impact entries logged per person.');
  hm.heat({ corner: tx('Engineer'), cols: cats, headH: 54, rows: ig.map(r => ({ label: r.e.name, cells: r.counts.map(v => ({ v: v || null })), tail: [r.total] })), tail: ['Total'], mode: XHEAT.count, legend: 'count' });
  const months = rptMonths(6);
  hm.head('Wins by month');
  hm.heat({ corner: tx('Engineer'), cols: months.map(monthLabel), rows: impactMonths(eng, months).map(r => ({ label: r.e.name, cells: r.counts.map(v => ({ v: v || null })) })), mode: XHEAT.count, legend: 'count' });
  const cw = calendarWeeks(26); const days = activityDays(eng, true); const wd = Number(S.settings.weekStart) || 0;
  hm.head('Activity calendar — records per day (26 weeks)').note('1:1s, wins, 360 cycles, reviews, upward 1:1s and wrap-ups. Columns are weeks.');
  hm.heat({ corner: 'Day', cols: cw.map(fmtShort), headH: 40, rows: [0, 1, 2, 3, 4, 5, 6].map(d => ({ label: WEEKDAYS[(wd + d) % 7], cells: cw.map(ws => { const day = addDays(ws, d); return { v: day > todayISO() ? null : (days[day] || 0) }; }) })), mode: XHEAT.count, legend: 'count' });
  const ws = wrapSeries(12);
  if (ws.length) {
    hm.head('Weekly service quality').note('Each row is coloured against its own weeks: green = better week.');
    const rows = BIZ_METRICS.map(m => ({ label: m.l, sub: m.better === 'lower' ? 'lower is better' : 'higher is better', cells: ws.map(w => ({ v: w[m.k] })) }));
    const modes = BIZ_METRICS.map(m => m.better === 'lower' ? XHEAT.relLow : XHEAT.rel);
    hm.heat({ corner: 'Measure', cols: ws.map(w => fmtShort(w.ws)), rows, mode: { rowModes: modes }, fmt: 168, legend: 'rel' });
  }
  rubricRows(eng).forEach(g => {
    hm.head('Promotion rubric — ' + tx('Target tier') + ' ' + g.t.name).note('Latest quarterly check; the number in brackets is evidence entries linked to the criterion.');
    hm.heat({ corner: tx('Engineer'), cols: g.t.rubric.map((c, i) => 'C' + (i + 1)), rows: g.rows.map(r => ({ label: r.e.name, cells: r.cells.map(c => ({ v: (c.status || '—') + (c.ev ? ' (' + c.ev + ')' : ''), b: binRubric(c.status) })), tail: [r.readiness || 'Not assessed'] })), tail: ['Readiness'], mode: 'static', legend: 'rubric' });
    g.t.rubric.forEach((c, i) => hm.note('C' + (i + 1) + ' — ' + c.text));
    hm.r++;
  });
}

/* ---------------- one person: Dashboard sheet ---------------- */
function xlsxDashPerson(wb, e) {
  const sh = wb.sheet('Dashboard', { tab: '0F6CBD' });
  const hm = wb.sheet('Heat maps', { tab: 'C239B3' });
  const cd = wb.sheet('Chart data', { tab: 'BDBDBD' });
  const DS = cd.name;
  sh.colsW([12, 12, 12, 1.5, 12, 12, 12, 1.5, 12, 12, 12, 1.5, 12, 12, 12, 1.5]);
  const weeks = rptWeeks(12); const row = personWeekRow(e, weeks);
  sh.title(e.name + ' — dashboard', 'Generated ' + stamp() + ' · ' + [e.title, tierName(e.tier), e.targetTier ? 'target ' + tierName(e.targetTier) : ''].filter(Boolean).join(' · ') + ' · heat maps are on the next sheet', 15);
  const tl = personTiles(e, weeks);
  sh.tiles(tl.slice(0, 4), sh.r, 3, 1); sh.r += 4;
  sh.tiles(tl.slice(4, 8), sh.r, 3, 1); sh.r += 4;
  sh.head('Trends'); const gTop = sh.r; const H = 16, gap = 1;
  /* heat maps sheet */
  hm.colsW([34].concat(Array(30).fill(9)));
  hm.title(e.name + ' — heat maps', 'Colours follow the key under each map', 14);
  hm.head('Weekly check-ins — last 12 weeks');
  hm.heat({ corner: 'Week of', cols: weeks.map(fmtShort), rows: [['held', '1:1 held'], ['pulse', S.settings.pulseLabel || 'Pulse'], ['energy', 'Energy'], ['fatigue', 'Fatigue']].map(x => ({ label: x[1], cells: row.cells.map(c => ({ v: cellText(c, x[0]), b: cellBin(c, x[0]) })) })), mode: 'static', legend: [['dv4', 'Held / healthy'], ['dv3', 'Watch'], ['dv1', 'Low / high fatigue'], ['enL', 'Light'], ['enB', 'Balanced'], ['enH', 'Heavy'], ['na', 'No 1:1']] });
  const ps = personScoreGrid(e);
  hm.head('Scorecard by period').note('Actual result in each cell; colour is the status against the target.');
  hm.heat({ corner: 'Metric', cols: ps.periods, rows: ps.rows.map(r => ({ label: r.m.name, cells: r.cells.map(c => ({ v: scoreLabel(c), b: binScore(c) })), tail: [fmtMetric(metricTarget(r.m, e.tier), r.m.unit)] })), tail: ['Target'], mode: 'static', legend: 'pct' });
  const fb = fbPerson(e); const team = fbTeam(activeEngineers());
  const fbRows = fbDimList('eng').map(x => { const mine = fb.dims.find(y => y.pid === x.p.id && y.dim === x.dim); const t = team.team.find(y => y.p.id === x.p.id && y.dim === x.dim); return { x, mine: mine ? mine.avg : null, team: t ? t.avg : null }; });
  if (fb.cy) { hm.head('360 vs team — ' + fb.cy.type + ' · ' + plural(fb.n, 'response')); hm.heat({ corner: 'Dimension', cols: [firstName(e.name), 'Team', 'Gap'], rows: fbRows.map(r => ({ label: r.x.dim, sub: r.x.p.name, cells: [{ v: r.mine == null ? '' : round1(r.mine), b: binRating(r.mine) }, { v: r.team == null ? '' : round1(r.team), b: binRating(r.team) }, { v: r.mine == null || r.team == null ? '' : round1(r.mine - r.team), b: r.mine == null || r.team == null ? 'na' : binGap(r.mine - r.team) }] })), mode: 'static', fmt: 168, legend: 'gap' }); }
  const qs = sessionsOf(e, 'quarterly').slice(0, 4).reverse(); const rub = rubricOf(e);
  if (rub.length && qs.length) { hm.head('Promotion rubric over time'); hm.heat({ corner: 'Criterion', cols: qs.map(q => q.period || fmtShort(q.date)), rows: rub.map((c, i) => ({ label: 'C' + (i + 1) + ' ' + clip(c.text, 70), cells: qs.map(q => { const r = (q.rubric || []).find(x => x.cid === c.id); return { v: r && r.status ? r.status : '', b: binRubric(r && r.status) }; }), tail: [evidenceFor(e, c.id).length] })), tail: ['Evidence'], mode: 'static', legend: 'rubric' }); }
  const cw = calendarWeeks(26); const days = activityDays([e], false); const wd = Number(S.settings.weekStart) || 0;
  hm.head('Activity calendar — records per day (26 weeks)');
  hm.heat({ corner: 'Day', cols: cw.map(fmtShort), headH: 40, rows: [0, 1, 2, 3, 4, 5, 6].map(d => ({ label: WEEKDAYS[(wd + d) % 7], cells: cw.map(ws => { const day = addDays(ws, d); return { v: day > todayISO() ? null : (days[day] || 0) }; }) })), mode: XHEAT.count, legend: 'count' });
  /* chart data */
  cd.colsW([40, 16, 16, 16]);
  cd.title('Chart data', 'The dashboard charts read these cells', 4);
  const b1 = cd.block('Weekly 1:1', ['Week of', S.settings.pulseLabel || 'Pulse'], row.cells.map(c => [fmtShort(c.ws), c.pulse]));
  const cur = scoreCells(e, curPeriod()).filter(c => c.pct != null);
  const b2 = cur.length ? cd.block('% of target · ' + curPeriod(), ['Metric', '% of target'], cur.map(c => [c.m.name, c.pct]), [0, 167]) : null;
  const fr = fbRows.filter(r => r.mine != null);
  const b3 = fr.length ? cd.block('360 vs team', ['Dimension', firstName(e.name), 'Team'], fr.map(r => [r.x.dim, round1(r.mine), r.team == null ? null : round1(r.team)]), [0, 168, 168]) : null;
  const sk = S.settings.skills.filter(k => level(e, k.id) != null);
  const tAvg = k => { const v = activeEngineers().map(x => level(x, k.id)).filter(v => v != null); return v.length ? round1(avg(v)) : null; };
  const b4 = sk.length ? cd.block('Skills vs team average', ['Skill', firstName(e.name), 'Team average'], sk.map(k => [k.name, level(e, k.id), tAvg(k)]), [0, 0, 168]) : null;
  const cats = impactCats([e]).filter(c => e.impact.some(i => i.category === c));
  const b5 = cats.length ? cd.block('Wins by category', ['Category', 'Wins'], cats.map(c => [c, e.impact.filter(i => i.category === c).length])) : null;
  const gl = (e.idp.goals || []).filter(g => g.title); const gp = g => num(g.progress) == null ? (g.status === 'Done' ? 100 : 0) : num(g.progress);
  const b6 = gl.length ? cd.block('Development goals', ['Goal', 'Progress %'], gl.map(g => [g.title, gp(g)]), [0, 167]) : null;
  const slot = (i, left) => ({ dataSheet: DS, from: [left ? 0 : 8, gTop + i * (H + gap)], to: [left ? 7 : 15, gTop + i * (H + gap) + H] });
  sh.chart(Object.assign({ type: 'line', title: (S.settings.pulseLabel || 'Pulse') + ' by week (0–100)', cats: { ref: b1.col(0), vals: row.cells.map(c => fmtShort(c.ws)) }, series: [{ name: S.settings.pulseLabel || 'Pulse', ref: b1.col(1), vals: row.cells.map(c => c.pulse), color: XC.blue }], min: 0, max: 100 }, slot(0, true)));
  if (b2) sh.chart(Object.assign({ type: 'bar', title: 'Scorecard — % of target · ' + curPeriod(), cats: { ref: b2.col(0), vals: cur.map(c => c.m.name) }, series: [{ name: '% of target', ref: b2.col(1), vals: cur.map(c => c.pct), color: XC.teal }], min: 0, labels: true, lblFmt: '0"%"', gap: 40 }, slot(0, false)));
  else xNote(sh, gTop + 6, 8, 14, 'No scorecard results for ' + curPeriod() + ' yet.');
  if (b3) sh.chart(Object.assign({ type: 'bar', title: '360 — ' + firstName(e.name) + ' vs team (1–5)', cats: { ref: b3.col(0), vals: fr.map(r => r.x.dim) }, series: [{ name: firstName(e.name), ref: b3.col(1), vals: fr.map(r => round1(r.mine)), color: XC.blue }, { name: 'Team', ref: b3.col(2), vals: fr.map(r => r.team == null ? null : round1(r.team)), color: XC.grey }], min: 0, max: 5, gap: 50 }, slot(1, true)));
  else xNote(sh, gTop + H + gap + 6, 0, 6, 'No 360 ratings yet.');
  if (b4) sh.chart(Object.assign({ type: 'bar', title: 'Skills vs team average (0–3)', cats: { ref: b4.col(0), vals: sk.map(k => k.name) }, series: [{ name: firstName(e.name), ref: b4.col(1), vals: sk.map(k => level(e, k.id)), color: XC.blue }, { name: 'Team average', ref: b4.col(2), vals: sk.map(tAvg), color: XC.grey }], min: 0, max: 3, unit: 1, gap: 50 }, slot(1, false)));
  if (b5) sh.chart(Object.assign({ type: 'doughnut', title: 'Wins by category', cats: { ref: b5.col(0), vals: cats }, series: [{ name: 'Wins', ref: b5.col(1), vals: cats.map(c => e.impact.filter(i => i.category === c).length), colors: cats.map((c, i) => XC_SERIES[i % XC_SERIES.length]) }] }, slot(2, true)));
  else xNote(sh, gTop + 2 * (H + gap) + 6, 0, 6, 'No wins logged yet.');
  if (b6) sh.chart(Object.assign({ type: 'bar', title: 'Development goals — progress', cats: { ref: b6.col(0), vals: gl.map(g => g.title) }, series: [{ name: 'Progress %', ref: b6.col(1), vals: gl.map(gp), color: XC.purple }], min: 0, max: 100, labels: true, lblFmt: '0"%"', gap: 40 }, slot(2, false)));
  else xNote(sh, gTop + 2 * (H + gap) + 6, 8, 14, 'No development goals yet.');
  sh.r = gTop + 3 * (H + gap);
  return { dash: sh, heat: hm, data: cd };
}

/* ---------------- confidential: talent grid ---------------- */
function xlsxDashConf(wb) {
  const eng = activeEngineers();
  const sh = wb.sheet('Talent grid', { tab: 'C62828' });
  sh.colsW([30, 22, 22, 22, 22, 22, 22]);
  sh.title('Talent grid and retention heat map', 'CONFIDENTIAL — manager only · generated ' + stamp(), 7);
  const scale = (S.settings.ratingScale || []).slice(); const cols = scale.concat(['Not set']); const rows = OPT.succession.concat(['Not set']);
  const cell = {}; eng.forEach(e => { const p = privOf(e.id); const c = scale.indexOf(p.rating) >= 0 ? p.rating : 'Not set'; const r = OPT.succession.indexOf(p.succReady) >= 0 ? p.succReady : 'Not set'; (cell[r + '|' + c] = cell[r + '|' + c] || []).push(e); });
  sh.head('Talent grid — calibration rating across, succession readiness down');
  const g = sh.heat({ corner: 'Succession ↓ · rating →', cols, headH: 40, rows: rows.map(r => ({ label: r, cells: cols.map(c => { const a = cell[r + '|' + c] || []; return { v: a.length ? a.length + ' — ' + a.map(e => firstName(e.name)).join(', ') : '' }; }) })), mode: 'static' });
  for (let i = g.r0 + 1; i <= g.r1; i++) { sh.rowH[i] = 48; for (let c = 1; c <= cols.length; c++) { const cur = sh.data.get(i).get(c); const n = parseInt(cur.v, 10) || 0; const mx = Math.max(1, ...Object.values(cell).map(a => a.length)); const b = n ? binCount(n, mx) : 'sq0'; sh.set(i, c, cur.v, wb.style({ b: 1, sz: 9, color: heatInk(b), fill: heatHex(b), h: 'left', v: 'top', wrap: 1, border: 'white' })); } }
  const rbin = v => { const i = scale.indexOf(v); if (i < 0) return 'na'; const f = scale.length > 1 ? i / (scale.length - 1) : 0; return f <= 0.01 ? 'dv5' : f < 0.4 ? 'dv4' : f < 0.7 ? 'dv3' : 'dv2'; };
  sh.head('Retention heat map');
  sh.heat({ corner: tx('Engineer'), cols: ['Flight risk', 'Succession', 'Could step into', 'Proposed rating', 'Private notes'], rows: eng.map(e => { const p = privOf(e.id); return { label: e.name, cells: [{ v: p.flightRisk || '', b: p.flightRisk === 'High' ? 'dv1' : p.flightRisk === 'Medium' ? 'dv3' : p.flightRisk === 'Low' ? 'dv4' : 'na' }, { v: p.succReady || '', b: p.succReady === 'Ready now' ? 'dv5' : /1.2 years/.test(p.succReady || '') ? 'dv4' : p.succReady ? 'nu' : 'na' }, { v: p.succRole || '', b: 'nu' }, { v: p.rating || '', b: rbin(p.rating) }, { v: (p.log || []).length, b: (p.log || []).length ? 'sq2' : 'sq0' }] }; }), mode: 'static', legend: 'flight' });
  return sh;
}
function xMoveFirst(wb, sheets) { const set = new Set(sheets); const rest = wb.sheets.filter(s => !set.has(s)); wb.sheets = sheets.concat(rest); }

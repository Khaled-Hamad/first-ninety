/* =====================================================================
   v3.2 Word reports: charts as pictures (drawn from the same SVG as the
   app), heat maps as shaded tables, tiles and people cards.
   ===================================================================== */
async function svgPng(svg, scale) {
  scale = scale || 2;
  svg = String(svg).split(TSENT).join('');
  const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg) || [0, 600, 300];
  const w = Number(m[1]), h = Number(m[2]);
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('A chart picture could not be drawn.')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  const g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(res => c.toBlob(res, 'image/png'));
  return { data: new Uint8Array(await blob.arrayBuffer()), w, h };
}
async function dImage(svg, title, maxW) {
  const d = D();
  if (!/^<svg/.test(svg)) return dNote(String(svg).replace(/<[^>]+>/g, '') || 'Nothing recorded yet.');
  const p = await svgPng(svg, 2);
  const W = Math.min(maxW || 640, p.w), H = Math.round(p.h * W / p.w);
  return new d.Paragraph({ keepLines: true, spacing: { before: 60, after: 140 }, children: [new d.ImageRun({ type: 'png', data: p.data, transformation: { width: W, height: H }, altText: { title: clean(title || 'Chart'), description: clean(title || 'Chart'), name: clean(title || 'Chart') } })] });
}
const NB = () => { const d = D(); return { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }; };
function dTiles(list, per) {
  const d = D(); per = per || 4; list = list.filter(Boolean);
  const w = Math.floor(DW / per); const white = { style: d.BorderStyle.SINGLE, size: 18, color: 'FFFFFF' };
  const rows = pages(list, per).map(pg => new d.TableRow({ cantSplit: true, children: pg.concat(Array(per - pg.length).fill(null)).map(t => t ? new d.TableCell({
    width: { size: w, type: d.WidthType.DXA }, shading: { fill: BR.paper, type: d.ShadingType.CLEAR, color: 'auto' },
    borders: { top: { style: d.BorderStyle.SINGLE, size: 24, color: toneBar(t.tone) }, bottom: white, left: white, right: white },
    margins: { top: 70, bottom: 70, left: 120, right: 100 },
    children: [dPara(tx(t.label), { bold: true, size: 16, color: BR.slate }, { spacing: { after: 10 } }), dPara(String(t.value == null || t.value === '' ? '—' : t.value), { bold: true, size: 34, color: toneText(t.tone) }, { spacing: { after: 10 } }), dPara((deltaText(t) ? deltaText(t) + ' · ' : '') + (t.sub || ''), { size: 15, color: BR.slate }, { spacing: { after: 0 } })]
  }) : new d.TableCell({ width: { size: w, type: d.WidthType.DXA }, borders: { top: NB(), bottom: NB(), left: NB(), right: NB() }, children: [new d.Paragraph({ children: [] })] })) }));
  return new d.Table({ width: { size: w * per, type: d.WidthType.DXA }, columnWidths: Array(per).fill(w), layout: d.TableLayoutType.FIXED, rows, borders: { top: NB(), bottom: NB(), left: NB(), right: NB(), insideHorizontal: NB(), insideVertical: NB() } });
}
/* heat-map table: o.cols [labels], o.rows [{ label, cells: [{ v, b }], tail }] */
function dHeat(o) {
  const d = D(); const fs = o.fs || 16;
  if (!o.rows.length) return dNote(o.empty || 'Nothing recorded yet.');
  const nameW = o.nameW || 2300, tails = (o.tail || []).length, tailW = o.tailW || 900, n = o.cols.length;
  const cw = Math.floor((DW - nameW - tails * tailW) / Math.max(1, n));
  const widths = [nameW].concat(Array(n).fill(cw)).concat(Array(tails).fill(tailW));
  widths[0] += DW - widths.reduce((a, b) => a + b, 0);
  const white = { style: d.BorderStyle.SINGLE, size: 12, color: 'FFFFFF' }; const B = { top: white, bottom: white, left: white, right: white };
  const cell = (text, w, fill, color, bold, left, size) => new d.TableCell({ width: { size: w, type: d.WidthType.DXA }, shading: fill ? { fill, type: d.ShadingType.CLEAR, color: 'auto' } : undefined, borders: B, verticalAlign: d.VerticalAlign.CENTER, margins: { top: 25, bottom: 25, left: 45, right: 45 },
    children: [new d.Paragraph({ alignment: left ? d.AlignmentType.LEFT : d.AlignmentType.CENTER, spacing: { after: 0, line: 240 }, children: [run(String(text == null ? '' : text), { size: size || fs, bold: !!bold, color: color || BR.ink })] })] });
  const head = new d.TableRow({ tableHeader: true, cantSplit: true, children: [cell(tx(o.corner || ''), widths[0], 'F2F5F8', BR.slate, true, true, fs - 1)].concat(o.cols.map((c, i) => cell(c, widths[1 + i], 'F2F5F8', BR.slate, true, false, fs - 1))).concat((o.tail || []).map((t, i) => cell(t, widths[1 + n + i], 'F2F5F8', BR.slate, true, false, fs - 1))) });
  const body = o.rows.map(r => new d.TableRow({ cantSplit: true, children: [cell(r.label, widths[0], null, BR.ink, true, true)].concat(r.cells.map((c, i) => cell(c.v == null ? '' : c.v, widths[1 + i], heatHex(c.b || 'na'), heatInk(c.b || 'na'), true))).concat((r.tail || []).map((t, i) => cell(t, widths[1 + n + i], null, BR.ink, false))) }));
  return new d.Table({ width: { size: DW, type: d.WidthType.DXA }, columnWidths: widths, layout: d.TableLayoutType.FIXED, rows: [head].concat(body), borders: { top: NB(), bottom: NB(), left: NB(), right: NB(), insideHorizontal: white, insideVertical: white } });
}
function dLegend(key) {
  const d = D(); const list = Array.isArray(key) ? key : HEAT_LEGENDS[key] || [];
  const kids = [run('Key   ', { size: 15, italics: true, color: BR.grey })];
  list.forEach(x => { kids.push(new d.TextRun({ text: '\u00A0\u00A0\u00A0\u00A0', font: 'Segoe UI', size: 15, shading: { type: d.ShadingType.CLEAR, fill: heatHex(x[0]), color: 'auto' } })); kids.push(run(' ' + x[1] + '     ', { size: 15, color: BR.slate })); });
  return new d.Paragraph({ children: kids, spacing: { before: 60, after: 180 } });
}
function dStrip(cells) {
  const d = D();
  return cells.map(c => new d.TextRun({ text: '\u00A0\u00A0\u00A0', font: 'Segoe UI', size: 18, shading: { type: d.ShadingType.CLEAR, fill: heatHex(c.b), color: 'auto' } })).reduce((a, r) => a.concat([r, run(' ', { size: 10 })]), []);
}
function dPeopleCards(pcs) {
  const d = D(); const w = Math.floor(DW / 2);
  const white = { style: d.BorderStyle.SINGLE, size: 24, color: 'FFFFFF' };
  const card = pc => {
    if (!pc) return new d.TableCell({ width: { size: w, type: d.WidthType.DXA }, borders: { top: NB(), bottom: NB(), left: NB(), right: NB() }, children: [new d.Paragraph({ children: [] })] });
    const e = pc.e; const scN = pc.sc['On track'] + pc.sc.Watch + pc.sc['Off track']; const pt = pc.pulse == null ? '' : pulseTone(pc.pulse);
    const flag = pc.flags.length ? pc.flags.slice(0, 2).map(f => f.t).join(' · ') : 'Nothing needs attention';
    return new d.TableCell({ width: { size: w, type: d.WidthType.DXA }, shading: { fill: 'FAFBFC', type: d.ShadingType.CLEAR, color: 'auto' }, borders: { left: { style: d.BorderStyle.SINGLE, size: 24, color: pc.flags.length ? toneBar(pc.flags[0].tone) : PT.good }, top: white, bottom: white, right: white }, margins: { top: 90, bottom: 90, left: 160, right: 120 },
      children: [
        new d.Paragraph({ spacing: { after: 0 }, children: [run(e.name, { bold: true, size: 22, color: BR.navy }), run('    ' + (S.settings.pulseLabel || 'Pulse') + ' ', { size: 16, color: BR.slate }), run(pc.pulse == null ? '—' : String(pc.pulse), { bold: true, size: 22, color: toneText(pt) })] }),
        dPara([e.title, tierName(e.tier), e.targetTier ? '→ ' + tierName(e.targetTier) : ''].filter(Boolean).join(' · '), { size: 16, color: BR.slate }, { spacing: { after: 50 } }),
        new d.Paragraph({ spacing: { after: 50 }, children: [run('Energy  ', { size: 15, color: BR.slate })].concat(dStrip(pc.row.cells.map(c => ({ b: c.held ? binEnergy(c.energy) : 'na' })))) }),
        dPara((scN ? pc.sc['On track'] + '/' + scN + ' on track' : 'no scorecard') + '  ·  ' + (pc.fb.overall == null ? 'no 360' : pc.fb.overall.toFixed(1) + ' 360 avg') + '  ·  ' + (pc.ip == null ? 'no IDP' : Math.round(pc.ip) + '% IDP') + '  ·  ' + pc.oa + ' open actions', { size: 16, color: BR.ink }, { spacing: { after: 40 } }),
        dPara(flag + (pc.readiness ? '  ·  ' + pc.readiness : ''), { size: 16, bold: true, color: pc.flags.length ? toneText(pc.flags[0].tone) : '0E700E' }, { spacing: { after: 0 } })
      ] });
  };
  const rows = pages(pcs, 2).map(pg => new d.TableRow({ cantSplit: true, children: [card(pg[0]), card(pg[1] || null)] }));
  return new d.Table({ width: { size: w * 2, type: d.WidthType.DXA }, columnWidths: [w, w], layout: d.TableLayoutType.FIXED, rows, borders: { top: NB(), bottom: NB(), left: NB(), right: NB(), insideHorizontal: NB(), insideVertical: NB() } });
}

/* ---------------- Team insights report (Word) ---------------- */
async function docInsights() {
  const eng = sortPeople(activeEngineers(), 'attention');
  const per = curPeriod(); const weeks = rptWeeks(12); const wl = weeks.map(fmtShort);
  const P = PAL_FILE; const ch = [];
  const tl = teamTiles(eng, weeks); const bt = bizTiles(); const T = id => tl.concat(bt).find(t => t.id === id);
  ch.push(dH('At a glance', 1));
  ch.push(dTiles(['cadence', 'pulse', 'heavy', 'actions', 'score', 'fb', 'idp', 'wins'].map(T), 4));
  ch.push(dH('What stands out', 2)); dBullets(teamInsights(eng)).forEach(p => ch.push(p));
  /* business */
  ch.push(dH('Business', 1));
  ch.push(dTiles(['sla', 'aging', 'reopen', 'hyg'].map(T), 4));
  const ws = wrapSeries(12);
  if (ws.length) {
    ch.push(dH('Service quality by week', 2));
    ch.push(await dImage(svgLine({ pal: P, w: 640, h: 230, labels: ws.map(w => fmtShort(w.ws)), series: [{ name: '7-day SLA %', values: ws.map(w => w.sla) }, { name: 'Ticket hygiene %', values: ws.map(w => w.hyg) }], ceil: 100, fmt: v => round1(v) + '%', title: 'SLA and ticket hygiene by week' }), 'SLA and ticket hygiene by week'));
    ch.push(await dImage(svgColumns({ pal: P, w: 640, h: 200, labels: ws.map(w => fmtShort(w.ws)), series: [{ name: 'Aging cases over 5 days', values: ws.map(w => w.aging) }], title: 'Aging backlog by week' }), 'Aging backlog by week'));
    ch.push(dH('Weekly quality heat map', 2));
    const wsx = ws.slice(-10);
    ch.push(dHeat({ corner: 'Measure', cols: wsx.map(w => fmtShort(w.ws)), rows: BIZ_METRICS.map(m => { const vals = wsx.map(w => w[m.k]); return { label: m.l, cells: vals.map(v => ({ v: v == null ? '' : fmtMetric(v, m.unit), b: binRel(v, vals, m.better) })) }; }), nameW: 1900 }));
    ch.push(dLegend('rel'));
  } else ch.push(dNote('Add SLA, backlog, reopen and hygiene figures in the weekly wrap-up to see service-quality trends.'));
  const up = bizUpdates();
  ch.push(dH('Business updates', 2));
  ch.push(dTable(['Area', 'Latest items'], [['Wins & metrics', up.wins], ['Risks & escalations', up.risks], ['Decisions & air cover', up.asks], ['Commercial & stakeholder signals', up.signals]].map(x => [{ text: x[0], bold: true }, x[1].length ? x[1].map(i => '• ' + updText(i)).join('\n') : '—']), [2.2, 7], { empty: 'No upward 1:1s logged yet.' }));
  if (up.priority) { ch.push(dSpacer()); ch.push(dCallout('Next week’s top priority: ' + up.priority)); }
  const mm = metricMix(eng, per).filter(x => x.n);
  ch.push(dH('Scorecard by metric — ' + per, 2));
  if (mm.length) ch.push(await dImage(svgStack({ pal: P, w: 640, labelW: 250, rows: mm.map(x => ({ label: x.m.name, parts: [{ name: 'On track', v: x.d['On track'], color: P.good }, { name: 'Watch', v: x.d.Watch, color: P.watch }, { name: 'Off track', v: x.d['Off track'], color: P.bad }] })), title: 'Scorecard status by metric' }), 'Scorecard status by metric'));
  else ch.push(dNote('No scorecard results for ' + per + ' yet.'));
  ch.push(dH('Scorecard heat map — ' + per, 2));
  pages(eng, 6).forEach((pg, i, all) => { if (all.length > 1) ch.push(dPara(plural(eng.length, 'person', 'people') + ' · table ' + (i + 1) + ' of ' + all.length, { size: 16, color: BR.slate, italics: true })); const sc = pg.map(e => scoreCells(e, per)); ch.push(dHeat({ corner: 'Metric', cols: shortNames(pg), rows: S.settings.metrics.map((m, k) => ({ label: m.name, cells: sc.map(cs => ({ v: scoreLabel(cs[k]), b: binScore(cs[k]) })) })), nameW: 3400 })); ch.push(dSpacer()); });
  ch.push(dLegend('pct'));
  /* people */
  const grid = weekGrid(eng, weeks); const ser = teamWeekSeries(grid, weeks);
  ch.push(dH('People and wellbeing', 1));
  ch.push(dTiles(['people', 'cadence', 'pulse', 'heavy'].map(T), 4));
  ch.push(dH('Team pulse and energy', 2));
  ch.push(await dImage(svgLine({ pal: P, w: 640, h: 220, labels: wl, series: [{ name: 'Team ' + (S.settings.pulseLabel || 'pulse').toLowerCase(), values: ser.map(w => w.pulse) }], min: 0, max: 100, area: true, target: 70, targetLabel: 'healthy 70+', title: 'Team pulse by week' }), 'Team pulse by week'));
  ch.push(await dImage(svgColumns({ pal: P, w: 640, h: 210, labels: wl, series: [{ name: 'Light', values: ser.map(w => w.light), color: '#5FB7A5' }, { name: 'Balanced', values: ser.map(w => w.balanced), color: P.s[0] }, { name: 'Heavy', values: ser.map(w => w.heavy), color: P.s[1] }], stacked: true, title: 'Energy mix by week' }), 'Energy mix by week'));
  ch.push(dH('Wellbeing heat map — ' + (S.settings.pulseLabel || 'pulse') + ' by week', 2));
  ch.push(dHeat({ corner: tx('Engineer'), cols: wl, rows: grid.map(r => ({ label: r.e.name, cells: r.cells.map(c => ({ v: c.pulse == null ? '' : c.pulse, b: c.held ? binPulse(c.pulse) : 'na' })) })), fs: 14, nameW: 1900 }));
  ch.push(dLegend('pulse'));
  ch.push(dH('Cadence heat map', 2));
  ch.push(dHeat({ corner: tx('Engineer'), cols: CADENCE_COLS.map(c => c[1]), rows: eng.map(e => { const r = cadenceRow(e); return { label: e.name, cells: r.cells.map(c => ({ v: c.state === 'ok' ? '✓' : c.state === 'due' ? 'Due' : c.state === 'over' ? 'Late' : '–', b: binState(c.state) })) }; }) }));
  ch.push(dLegend('state'));
  ch.push(dH('Activity calendar', 2));
  ch.push(await dImage(svgCalendar({ pal: P, weeks: calendarWeeks(26), counts: activityDays(eng, true), title: 'Records logged per day' }), 'Activity calendar'));
  if (openWorkRows(eng).length) { ch.push(dH('Open work by person', 2)); ch.push(await dImage(openWork(eng, P), 'Open work by person')); }
  /* 360 */
  const fb = fbTeam(eng); const fbt = fb.team.filter(x => x.avg != null);
  ch.push(dH('360 feedback', 1));
  const low = fbt.slice().sort((a, b) => a.avg - b.avg)[0];
  ch.push(dTiles([{ label: '360 average', value: fb.overall == null ? '—' : fb.overall.toFixed(1), sub: 'out of 5', tone: fb.overall == null ? '' : fb.overall >= 4 ? 'good' : 'watch' }, { label: 'Responses', value: String(fb.responses), sub: 'latest cycles' }, { label: 'People rated', value: fb.rated + '/' + eng.length, sub: 'with ratings' }, { label: 'Lowest dimension', value: low ? low.avg.toFixed(1) : '—', sub: low ? low.dim : 'no ratings', tone: low && low.avg < 3.5 ? 'watch' : '' }], 4));
  if (fbt.length) ch.push(await dImage(svgHBars({ pal: P, w: 640, labelW: 260, items: fbt.map(x => ({ label: x.dim, value: x.avg, text: x.avg.toFixed(1), color: x.avg >= 4 ? P.good : x.avg >= 3.5 ? P.s[0] : P.watch })), max: 5, title: 'Team average by dimension' }), 'Team average by dimension'));
  ch.push(dH('360 heat map by perspective', 2));
  ch.push(dHeat({ corner: tx('Engineer'), cols: fbPersp('eng').map(p => p.name).concat(['Overall']), rows: fb.rows.map(r => ({ label: r.e.name, cells: r.persp.map(x => ({ v: x.avg == null ? '' : x.avg.toFixed(1), b: binRating(x.avg) })).concat([{ v: r.overall == null ? '' : r.overall.toFixed(1), b: binRating(r.overall) }]), tail: [r.latest ? r.latest.status || 'Planned' : 'No cycle'] })), tail: ['Cycle'], tailW: 1300 }));
  ch.push(dLegend('rating'));
  ch.push(dH('Rating distribution heat map', 2));
  ch.push(dHeat({ corner: 'Dimension', cols: ['1', '2', '3', '4', '5'], rows: fb.team.map(x => { const m = Math.max(1, ...x.dist); return { label: x.dim, cells: x.dist.map(n => ({ v: n || '', b: binCount(n, m) })), tail: [x.avg == null ? '—' : x.avg.toFixed(1)] }; }), tail: ['Avg'], nameW: 4200, tailW: 800 }));
  ch.push(dLegend('count'));
  const cm = eng.map(e => ({ e, c: commitmentsOf(e) })).filter(x => x.c);
  ch.push(dH('2 Keep + 2 Commit', 2));
  ch.push(dTable([tx('Engineer'), 'Keep', 'Commit'], cm.map(x => { const s = x.c.synth; return [{ text: x.e.name, bold: true }, [s.keep1, s.keep2].filter(Boolean).map(t => '• ' + t).join('\n'), [s.c1 ? s.c1 + ' (' + (s.c1status || 'Not started') + ')' : '', s.c2 ? s.c2 + ' (' + (s.c2status || 'Not started') + ')' : ''].filter(Boolean).map(t => '• ' + t).join('\n')]; }), [2, 4, 4.5], { empty: 'No synthesized 360 cycles yet.' }));
  /* growth */
  ch.push(dH('Growth and skills', 1));
  const ips = eng.map(e => ({ e, ip: idpProgress(e) })).filter(x => x.ip != null).sort((a, b) => a.ip - b.ip);
  ch.push(dH('Development plan progress', 2));
  if (ips.length) ch.push(await dImage(svgHBars({ pal: P, w: 640, labelW: 200, rowH: 22, items: ips.map(x => ({ label: x.e.name, value: x.ip, text: Math.round(x.ip) + '%', color: x.ip >= 60 ? P.good : x.ip >= 30 ? P.s[0] : P.watch })), max: 100, title: 'IDP progress by person' }), 'IDP progress by person'));
  else ch.push(dNote('No development goals yet.'));
  rubricRows(eng).forEach(g => {
    ch.push(dH('Promotion rubric — ' + g.t.name, 2));
    ch.push(dHeat({ corner: tx('Engineer'), cols: g.t.rubric.map((c, k) => 'C' + (k + 1)), rows: g.rows.map(r => ({ label: r.e.name, cells: r.cells.map(c => ({ v: (c.status || '—') + (c.ev ? ' · ' + c.ev : ''), b: binRubric(c.status) })), tail: [r.readiness || 'Not assessed'] })), tail: ['Readiness'], tailW: 1500 }));
    ch.push(dLegend('rubric'));
    g.t.rubric.forEach((c, k) => ch.push(dPara('C' + (k + 1) + ' — ' + c.text, { size: 17, color: BR.slate }, { spacing: { after: 30 } })));
  });
  ch.push(dH('Skill depth heat map', 2));
  ch.push(dHeat({ corner: 'Skill', cols: ['Level 0', 'Level 1', 'Level 2', 'Level 3', 'Not rated'], rows: skillDist(eng).map(x => ({ label: x.k.name, cells: x.d.map((v, i) => ({ v: v || '', b: v ? 'l' + i : 'sq0' })).concat([{ v: x.un || '', b: x.un ? 'nu' : 'sq0' }]), tail: [x.cover + (x.spof ? ' · SPOF' : '')] })), tail: ['Cover'], nameW: 3200, tailW: 1200 }));
  const cats = impactCats(eng); const ig = impactGrid(eng, cats); const imax = Math.max(1, ...ig.map(r => Math.max(0, ...r.counts)));
  ch.push(dH('Impact heat map by category', 2));
  pages(ig, 6).forEach(pg => { ch.push(dHeat({ corner: 'Category', cols: shortNames(pg.map(r => r.e)), rows: cats.map((c, k) => ({ label: c, cells: pg.map(r => ({ v: r.counts[k] || '', b: binCount(r.counts[k], imax) })) })).concat([{ label: 'Total', cells: pg.map(r => ({ v: r.total, b: 'nu' })) }]), nameW: 3400 })); ch.push(dSpacer()); });
  ch.push(dLegend('count'));
  const months = rptMonths(6);
  const catsM = cats.filter(c => eng.some(e => e.impact.some(x => x.category === c && months.indexOf(String(x.date || '').slice(0, 7)) >= 0)));
  if (catsM.length) ch.push(await dImage(svgColumns({ pal: P, w: 640, h: 250, labels: months.map(monthLabel), series: catsM.map((c, i) => ({ name: c, values: months.map(k => eng.reduce((t, e) => t + e.impact.filter(x => x.category === c && String(x.date || '').slice(0, 7) === k).length, 0)), color: P.s[i % P.s.length] })), stacked: true, title: 'Wins per month by category' }), 'Wins per month by category'));
  await docTimeSection(ch, eng);
  /* people cards */
  ch.push(dH('People cards', 1));
  ch.push(dNote('Ordered by who needs attention first. Energy squares show the last eight weekly 1:1s: green = light, blue = balanced, orange = heavy, grey = no 1:1.'));
  ch.push(dPeopleCards(eng.map(e => personCard(e))));
  return dDoc({ title: (S.settings.teamName || 'Team') + ' — insights report', sub: 'Business, people and wellbeing, 360 feedback and growth · ' + per, cls: CLS_MGR }, ch);
}

/* ---------------- person dashboards in the 360 summary and the review packet ---------------- */
async function dFbDash(e) {
  const fb = fbPerson(e); if (!fb.cy) return [];
  const P = PAL_FILE; const team = fbTeam(activeEngineers());
  const rows = fbDimList('eng').map(x => { const mine = fb.dims.find(y => y.pid === x.p.id && y.dim === x.dim); const t = team.team.find(y => y.p.id === x.p.id && y.dim === x.dim); return { x, mine: mine ? mine.avg : null, team: t ? t.avg : null }; });
  const rated = rows.filter(r => r.mine != null).sort((a, b) => b.mine - a.mine);
  const out = [dH('Dashboard', 1)];
  out.push(dTiles([{ label: '360 average', value: fb.overall == null ? '—' : fb.overall.toFixed(1), sub: fb.cy.type + ' · out of 5', tone: fb.overall >= 4 ? 'good' : '' }, { label: 'Responses', value: String(fb.n), sub: fb.persp.filter(x => x.n).map(x => x.p.name.split(' ')[0] + ' ' + x.n).join(' · ') }, { label: 'Strongest', value: rated[0] ? rated[0].mine.toFixed(1) : '—', sub: rated[0] ? rated[0].x.dim : '', tone: 'good' }, { label: 'Lowest', value: rated.length ? rated[rated.length - 1].mine.toFixed(1) : '—', sub: rated.length ? rated[rated.length - 1].x.dim : '', tone: rated.length && rated[rated.length - 1].mine < 3.5 ? 'watch' : '' }], 4));
  out.push(dH('Heat map — ' + firstName(e.name) + ' vs team', 2));
  out.push(dHeat({ corner: 'Dimension', cols: [firstName(e.name), 'Team', 'Gap'], rows: rows.map(r => ({ label: r.x.dim + ' · ' + r.x.p.name, cells: [{ v: r.mine == null ? '' : r.mine.toFixed(1), b: binRating(r.mine) }, { v: r.team == null ? '' : r.team.toFixed(1), b: binRating(r.team) }, { v: r.mine == null || r.team == null ? '' : (r.mine - r.team >= 0 ? '+' : '') + (r.mine - r.team).toFixed(1), b: r.mine == null || r.team == null ? 'na' : binGap(r.mine - r.team) }] })), nameW: 5400 }));
  out.push(dLegend('gap'));
  if (rated.length) out.push(await dImage(svgHBars({ pal: P, w: 640, labelW: 260, items: rows.filter(r => r.mine != null).map(r => ({ label: r.x.dim, value: r.mine, mark: r.team, text: r.mine.toFixed(1), color: r.mine >= 4 ? P.good : r.mine >= 3.5 ? P.s[0] : P.watch })), max: 5, markLabel: 'Team average', title: firstName(e.name) + ' vs team by dimension' }), firstName(e.name) + ' vs team by dimension'));
  return out;
}
async function dPersonDash(e) {
  const P = PAL_FILE; const weeks = rptWeeks(12); const row = personWeekRow(e, weeks);
  const out = [dH('Dashboard', 1)];
  out.push(dTiles(personTiles(e, weeks), 4));
  if (row.cells.some(c => c.pulse != null)) out.push(await dImage(svgLine({ pal: P, w: 640, h: 210, labels: weeks.map(fmtShort), series: [{ name: S.settings.pulseLabel || 'Pulse', values: row.cells.map(c => c.pulse) }], min: 0, max: 100, area: true, target: 70, targetLabel: 'healthy 70+', title: 'Pulse by week' }), 'Pulse by week'));
  out.push(dH('Weekly check-in heat map', 2));
  out.push(dHeat({ corner: 'Week of', cols: weeks.map(fmtShort), rows: [['held', '1:1 held'], ['pulse', S.settings.pulseLabel || 'Pulse'], ['energy', 'Energy'], ['fatigue', 'Fatigue']].map(x => ({ label: x[1], cells: row.cells.map(c => ({ v: cellText(c, x[0]), b: cellBin(c, x[0]) })) })), fs: 14, nameW: 1500 }));
  out.push(dLegend([['dv4', 'Held / healthy'], ['dv3', 'Watch'], ['dv1', 'Low / high fatigue'], ['enL', 'Light'], ['enB', 'Balanced'], ['enH', 'Heavy'], ['na', 'No 1:1']]));
  const ps = personScoreGrid(e);
  out.push(dH('Scorecard heat map', 2));
  out.push(dHeat({ corner: 'Metric', cols: ps.periods, rows: ps.rows.map(r => ({ label: r.m.name, cells: r.cells.map(c => ({ v: scoreLabel(c), b: binScore(c) })), tail: [fmtMetric(metricTarget(r.m, e.tier), r.m.unit)] })), tail: ['Target'], nameW: 4200, tailW: 1100 }));
  out.push(dLegend('pct'));
  const qs = sessionsOf(e, 'quarterly').slice(0, 4).reverse(); const rub = rubricOf(e);
  if (rub.length && qs.length) { out.push(dH('Promotion rubric over time', 2)); out.push(dHeat({ corner: 'Criterion', cols: qs.map(q => q.period || fmtShort(q.date)), rows: rub.map((c, i) => ({ label: 'C' + (i + 1) + ' ' + c.text, cells: qs.map(q => { const r = (q.rubric || []).find(x => x.cid === c.id); return { v: r && r.status ? r.status : '', b: binRubric(r && r.status) }; }), tail: [evidenceFor(e, c.id).length] })), tail: ['Evidence'], nameW: 5600, tailW: 1000 })); out.push(dLegend('rubric')); }
  const gl = (e.idp.goals || []).filter(g => g.title);
  if (gl.length) out.push(await dImage(svgHBars({ pal: P, w: 640, labelW: 300, items: gl.map(g => { const p = num(g.progress) == null ? (g.status === 'Done' ? 100 : 0) : num(g.progress); return { label: g.title, value: p, text: p + '%', color: p >= 100 ? P.good : P.s[3] }; }), max: 100, title: 'Development goals' }), 'Development goals'));
  out.push(await dImage(svgCalendar({ pal: P, weeks: calendarWeeks(26), counts: activityDays([e], false), title: 'Activity calendar' }), 'Activity calendar'));
  return out;
}

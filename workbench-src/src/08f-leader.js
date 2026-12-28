/* =====================================================================
   v4.1 Leadership pack: Excel scorecard, PowerPoint strategy deck and a
   Word executive brief, for the audience chosen in the Leadership view.
   Numbers only for the team — no names next to workload or wellbeing.
   ===================================================================== */
const DIR_LEAD = 'Leadership/';
function ldOpts(d) {
  d = d || {}; const L = LD();
  const dl = d.dl ? L.deliverables.find(x => x.id === d.dl) : null;
  const aud = dl ? ldAudKey(dl.aud) : (d.aud || L.pack.aud || 'csuite');
  const audL = LD_AUD.find(a => a.v === aud) || LD_AUD[0];
  const sections = dl || (d.aud && d.aud !== L.pack.aud) ? ldPackSections(aud) : ldPackSections();
  return { aud, audL, sections, period: ldPeriod(), title: dl ? dl.name : (L.pack.title || ldDefaultTitle()), dl };
}
function ldFileBase(o) { return safeName(o.title + ' ' + o.period); }
function toneFill(t) { return t === 'good' ? BR.goodBg : t === 'watch' ? BR.watchBg : t === 'bad' ? BR.badBg : BR.paper; }
function toneInk(t) { return t === 'good' ? '0E700E' : t === 'watch' ? '8A4B00' : t === 'bad' ? 'B10E1C' : BR.slate; }
function sectionWords(list) { const n = list.map(s => (LD_SECTIONS.find(x => x[0] === s) || [s, s])[1].toLowerCase()).filter(s => s !== 'executive summary'); return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n.join(''); }
function say(s, text) { const t = clean(String(text || '').replace(/\s+/g, ' ').trim()); if (t) s.addNotes(t); }
function ldPctTxt(p) { return p == null ? 'no result yet' : p + ' percent'; }

/* ------------------------------ PowerPoint ------------------------------ */
async function pptxLeader(o) {
  const L = LD(); const dk = new Deck(o.title, o.title + ' · ' + o.period); const n = ldNumbers();
  const sw = sectionWords(o.sections);
  const c = dk.cover({ kicker: 'Leadership update · ' + o.audL.s, title: o.title, sub: o.period + (S.settings.teamName ? ' · ' + S.settings.teamName : ''), meta: 'Prepared by ' + [S.settings.managerName || 'the team manager', S.settings.managerTitle].filter(Boolean).join(', ') + ' · ' + stamp() });
  say(c, 'Thank you for the time today. In the next few minutes I will take you through where we stand for ' + o.period + ': ' + (sw || 'our results') + '. ' + (n.asks ? 'I will close with ' + (n.asks === 1 ? 'one decision' : n.asks + ' decisions') + ' where I need your support.' : 'I will close with our priorities for the next period.'));
  for (const sec of o.sections) {
    const fn = LD_SLIDES[sec]; if (fn) fn(dk, o, n);
  }
  return dk.blob();
}
const LD_SLIDES = {};
LD_SLIDES.summary = (dk, o, n) => {
  const bluf = clip(ldBluf(), 150); const msgs = ldMessages();
  const s = dk.slide('Executive summary · ' + o.period, bluf);
  dk.cards(s, [
    { label: 'Objectives on track', value: n.okrN ? n.okrOn + ' / ' + n.okrN : '—', sub: n.okrN ? 'average progress ' + ldPct(n.krAvg) : 'none set yet', alert: n.okrOff > 0 },
    { label: 'KPIs at target', value: n.kpiN ? n.kpiOn + ' / ' + n.kpiN : '—', sub: n.kpiN ? n.kpiOff + ' off track' : 'none set yet', alert: n.kpiOff > 0 },
    { label: 'Achievements', value: String(n.wins), sub: 'in ' + o.period },
    { label: 'High risks', value: String(n.high), sub: plural(n.risks, 'open risk'), alert: n.high > 0 },
    { label: 'Decisions needed', value: String(n.asks), sub: n.asks ? 'from this group' : 'none today', alert: n.asks > 0 }
  ], 1.85, 1.45);
  const att = ldAsks().slice(0, 3).map(a => ({ b: 'Decision', t: a.ask + (a.by ? ' (by ' + fmtShort(a.by) + ')' : '') })).concat(ldRisks().filter(r => riskScore(r) >= 6).slice(0, 2).map(r => ({ b: 'Risk', t: r.risk })));
  dk.panel(s, 'Key messages', msgs, 0.6, 3.5, 7.6, 3.38, null, 13);
  dk.panel(s, 'Needs your attention', att.length ? att : ['Nothing needs a decision today.'], 8.45, 3.5, 4.28, 3.38, null, 12);
  say(s, 'Here is the bottom line. ' + ldBluf() + ' ' + (msgs.length ? 'Three things to take away. ' + msgs.slice(0, 3).map((m, i) => ['First', 'Second', 'Third'][i] + ', ' + ldLower(m)).join(' ') : '') + (n.asks ? ' And there ' + (n.asks === 1 ? 'is one decision' : 'are ' + n.asks + ' decisions') + ' I will ask you for at the end.' : ''));
};
LD_SLIDES.strategy = (dk, o) => {
  const st = LD().strategy; const pil = LD().pillars.filter(p => p.name);
  const s = dk.slide('Strategy on a page' + (st.horizon ? ' · ' + st.horizon : ''), st.statement ? clip(st.statement, 140) : 'Our strategy for ' + (st.horizon || o.period));
  let y = 1.85;
  if (st.vision || st.mission || st.northStar) {
    const wv = st.northStar ? 8.55 : 12.13;
    if (st.vision || st.mission) {
      s.addShape(dk.shape('rect'), { x: 0.6, y, w: wv, h: 1.1, fill: { color: BR.paper }, line: { color: BR.line, width: 0.75 } });
      const runs = [];
      if (st.vision) runs.push({ text: 'Vision  ', options: { bold: true, color: BR.blue } }, { text: clip(clean(st.vision), 150), options: { color: BR.ink, breakLine: !!st.mission } });
      if (st.mission) runs.push({ text: 'Purpose  ', options: { bold: true, color: BR.blue } }, { text: clip(clean(st.mission), 170), options: { color: BR.ink } });
      s.addText(runs, { x: 0.8, y: y + 0.08, w: wv - 0.4, h: 0.94, fontFace: 'Segoe UI', fontSize: 14, valign: 'middle', margin: 0, paraSpaceAfter: 4, fit: 'shrink' });
    }
    if (st.northStar) {
      const x = st.vision || st.mission ? 9.4 : 0.6, w = st.vision || st.mission ? 3.33 : 12.13;
      s.addShape(dk.shape('rect'), { x, y, w, h: 1.1, fill: { color: BR.navy }, line: { color: BR.navy, width: 0 } });
      s.addText([{ text: 'NORTH-STAR MEASURE', options: { fontFace: 'Segoe UI Semibold', fontSize: 12, color: 'C9D8E6', breakLine: true, charSpacing: 1 } }, { text: clip(clean(st.northStar), 90), options: { fontFace: 'Segoe UI Semibold', fontSize: 15, color: 'FFFFFF' } }],
        { x: x + 0.2, y: y + 0.08, w: w - 0.4, h: 0.94, valign: 'middle', margin: 0, fit: 'shrink' });
    }
    y += 1.3;
  }
  const okrs = ldOkrs();
  if (pil.length) {
    const cols = pil.slice(0, 4); const gap = 0.22, w = (12.13 - gap * (cols.length - 1)) / cols.length, h = 6.85 - y;
    cols.forEach((p, i) => {
      const x = 0.6 + i * (w + gap);
      s.addShape(dk.shape('rect'), { x, y, w, h, fill: { color: 'FFFFFF' }, line: { color: BR.line, width: 0.75 } });
      s.addShape(dk.shape('rect'), { x, y, w, h: 0.56, fill: { color: BR.blue }, line: { color: BR.blue, width: 0 } });
      s.addText(clean(p.name), { x: x + 0.16, y: y + 0.04, w: w - 0.32, h: 0.48, fontFace: 'Segoe UI Semibold', fontSize: 15, color: 'FFFFFF', margin: 0, valign: 'middle', fit: 'shrink' });
      let yy = y + 0.66;
      if (p.desc) { const dh = Math.min(1.1, estLines(clip(p.desc, 140), w - 0.32, 13) * 13 * 1.25 / 72 + 0.08); s.addText(clip(clean(p.desc), 140), { x: x + 0.16, y: yy, w: w - 0.32, h: dh, fontFace: 'Segoe UI', fontSize: 13, color: BR.slate, margin: 0, valign: 'top' }); yy += dh + 0.08; }
      const mine = okrs.filter(ok => ok.pillar === p.id).slice(0, 3);
      const kpis = LD().kpis.filter(k => k.name && k.pillar === p.id).slice(0, 3);
      if (mine.length || kpis.length) {
        const runs = []; const head = t => runs.push({ text: t, options: { fontFace: 'Segoe UI Semibold', fontSize: 12, color: BR.slate, breakLine: true, charSpacing: 1 } });
        const dot = tn => ({ text: '■ ', options: { color: toneBar(tn === 'muted' ? '' : tn) } });
        if (mine.length) { head('OBJECTIVES'); mine.forEach(ok => { const st2 = okrStatus(ok); runs.push(dot(st2.tone), { text: clip(clean(ok.title), 64) + ' — ' + ldPct(okrProgress(ok)), options: { color: BR.ink, breakLine: true } }); }); }
        if (kpis.length) { head('KPIS'); kpis.forEach(k => { const st2 = kpiStatus(k); runs.push(dot(st2.tone), { text: clip(clean(k.name), 34) + ' ' + ldFmt(kpiCur(k), kpiUnit(k)) + (num(k.target) != null ? ' (target ' + ldFmt(k.target, kpiUnit(k)) + ')' : ''), options: { color: BR.ink, breakLine: true } }); }); }
        const last = runs[runs.length - 1]; last.options = Object.assign({}, last.options, { breakLine: false });
        s.addText(runs, { x: x + 0.16, y: yy, w: w - 0.32, h: Math.max(0.5, y + h - yy - 0.12), fontFace: 'Segoe UI', fontSize: 13, valign: 'top', margin: 0, paraSpaceAfter: 5 });
      } else s.addText('No objectives or KPIs under this pillar yet.', { x: x + 0.16, y: yy, w: w - 0.32, h: 0.4, fontFace: 'Segoe UI', fontSize: 12, italic: true, color: BR.grey, margin: 0 });
    });
    if (pil.length > 4) s.addText('+ ' + (pil.length - 4) + ' more pillars in the Excel scorecard', { x: 0.6, y: 6.6, w: 8, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, italic: true, color: BR.slate, margin: 0 });
  } else dk.panel(s, 'Objectives', okrs.map(ok => ({ b: okrStatus(ok).label, t: ok.title + ' — ' + ldPct(okrProgress(ok)) })), 0.6, y, 12.13, 6.85 - y, null, 14);
  say(s, (st.statement ? 'Our strategy in one sentence: ' + st.statement + ' ' : '') + (st.vision ? 'It serves our vision: ' + st.vision + '. ' : '') + (pil.length ? 'We deliver it through ' + plural(pil.length, 'pillar') + ': ' + pil.map(p => p.name).join(', ') + '. ' : '') + (st.northStar ? 'The one measure we steer by is ' + st.northStar + '.' : ''));
};
LD_SLIDES.okrs = (dk, o, n) => {
  const okrs = ldOkrs(); const PER = 7;
  if (!okrs.length) { const s = dk.slide('OKRs · ' + o.period, 'Objectives for ' + o.period); dk.empty(s, { emptyText: 'No objectives recorded yet.' }); return; }
  for (let pg = 0; pg * PER < okrs.length; pg++) {
    const list = okrs.slice(pg * PER, pg * PER + PER);
    const s = dk.slide('OKRs · ' + o.period + pageTag(pg, Math.ceil(okrs.length / PER)), n.okrOn + ' of ' + n.okrN + ' objectives on track' + (n.krAvg != null ? ' · average progress ' + n.krAvg + '%' : ''), 'Bar = progress from baseline to target · thin line = share of the period gone');
    const y0 = 1.85, rh = Math.min(list.length <= 4 ? 1.15 : 0.7, (6.85 - y0 - 0.3) / list.length); const tall = rh >= 1;
    [['Objective', 0.6, 5.5], ['Progress', 6.3, 4.0], ['Status', 11.3, 1.43]].forEach(h => s.addText(h[0], { x: h[1], y: y0, w: h[2], h: 0.28, fontFace: 'Segoe UI Semibold', fontSize: 12, color: BR.slate, margin: 0 }));
    s.addShape(dk.shape('line'), { x: 0.6, y: y0 + 0.3, w: 12.13, h: 0, line: { color: BR.line, width: 0.75 } });
    list.forEach((ok, i) => {
      const y = y0 + 0.36 + i * rh; const p = okrProgress(ok), x = okrExpected(ok), st = okrStatus(ok); const tn = st.tone === 'muted' ? '' : st.tone;
      const meta = clip([pillarName(ok.pillar), ok.owner, ok.conf ? ok.conf + ' confidence' : ''].filter(Boolean).join(' · '), 80) || ' ';
      if (tall) {
        const krs = (ok.krs || []).filter(k => k.kr); const done = krs.filter(k => krProgress(k) >= 100).length;
        const weak = krs.filter(k => krProgress(k) != null && krProgress(k) < 100).sort((a, b) => krProgress(a) - krProgress(b))[0];
        const tt = clip(clean(ok.title), 100);
        s.addText(tt, { x: 0.6, y: y + 0.02, w: 5.5, h: 0.46, fontFace: 'Segoe UI Semibold', fontSize: tt.length > 48 ? 12 : 14, color: BR.navy, margin: 0, valign: 'bottom', fit: 'shrink' });
        s.addText(meta, { x: 0.6, y: y + 0.5, w: 5.5, h: 0.26, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'top' });
        if (krs.length) s.addText(plural(krs.length, 'key result') + ' · ' + done + ' complete' + (weak ? ' · furthest behind: ' + clip(weak.kr, 30) + ' ' + krProgress(weak) + '%' : ''), { x: 0.6, y: y + 0.76, w: 5.5, h: 0.28, fontFace: 'Segoe UI', fontSize: 12, color: BR.ink, margin: 0, valign: 'top' });
        if (i < list.length - 1) s.addShape(dk.shape('line'), { x: 0.6, y: y + rh - 0.04, w: 12.13, h: 0, line: { color: 'E9EEF3', width: 0.75 } });
      } else {
        s.addText(clip(clean(ok.title), 70), { x: 0.6, y, w: 5.5, h: rh * 0.56, fontFace: 'Segoe UI Semibold', fontSize: clean(ok.title).length > 48 ? 12 : 14, color: BR.navy, margin: 0, valign: 'bottom', fit: 'shrink' });
        s.addText(meta, { x: 0.6, y: y + rh * 0.56, w: 5.5, h: rh * 0.4, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'top' });
      }
      const ty = y + rh / 2 - 0.12;
      s.addShape(dk.shape('rect'), { x: 6.3, y: ty, w: 4.0, h: 0.24, fill: { color: 'E9EEF3' }, line: { color: 'E9EEF3', width: 0 } });
      if (p) s.addShape(dk.shape('rect'), { x: 6.3, y: ty, w: Math.max(0.04, 4.0 * Math.min(100, p) / 100), h: 0.24, fill: { color: toneBar(tn) }, line: { color: toneBar(tn), width: 0 } });
      if (x != null) s.addShape(dk.shape('line'), { x: 6.3 + 4.0 * x / 100, y: ty - 0.08, w: 0, h: 0.4, line: { color: BR.ink, width: 1.5 } });
      s.addText(ldPct(p), { x: 10.4, y: ty - 0.06, w: 0.8, h: 0.36, fontFace: 'Segoe UI Semibold', fontSize: 14, color: BR.ink, margin: 0, valign: 'middle', align: 'right' });
      s.addText(st.label, { x: 11.3, y: y + rh / 2 - 0.18, w: 1.43, h: 0.36, fontFace: 'Segoe UI Semibold', fontSize: 12, color: toneInk(tn), align: 'center', valign: 'middle', margin: 0, fill: { color: toneFill(tn) } });
    });
    const off = list.filter(ok => /Off|risk/i.test(okrStatus(ok).label));
    say(s, n.okrOn + ' of our ' + n.okrN + ' objectives are on track' + (n.krAvg != null ? ', and average progress is ' + n.krAvg + ' percent' : '') + '. ' + list.filter(ok => okrProgress(ok) != null).sort((a, b) => okrProgress(b) - okrProgress(a)).slice(0, 1).map(ok => 'The strongest is ' + ok.title + ', at ' + ldPctTxt(okrProgress(ok)) + '. ').join('') +
      (off.length ? off.map(ok => ok.title + ' is ' + okrStatus(ok).label.toLowerCase() + ' at ' + ldPctTxt(okrProgress(ok)) + '.').slice(0, 2).join(' ') : 'Nothing is off track.'));
  }
  const krs = []; okrs.forEach((ok, i) => (ok.krs || []).filter(k => k.kr).forEach(k => krs.push({ ok, i, k, p: krProgress(k) })));
  if (krs.length) {
    const onPace = krs.filter(x => x.p != null && (x.p >= 100 || x.p >= (okrExpected(x.ok) || 0) - 10)).length;
    const s = dk.slide('Key results · ' + o.period, onPace + ' of ' + krs.length + ' key results complete or on pace');
    const rows = krs.slice(0, 11).map(x => ['O' + (x.i + 1) + ' ' + clip(x.ok.title, 40), { text: x.k.kr, bold: true }, ldFmt(x.k.base, krUnit(x.k)), ldFmt(krCur(x.k), krUnit(x.k)), ldFmt(x.k.target, krUnit(x.k)),
      { text: ldPct(x.p), fill: x.p == null ? null : x.p >= 100 ? BR.goodBg : x.p >= (okrExpected(x.ok) || 0) - 10 ? null : BR.watchBg, align: 'center' }, x.k.due ? fmtShort(x.k.due) : '']);
    dk.table(s, ['Objective', 'Key result', 'Baseline', 'Now', 'Target', 'Progress', 'Due'], rows, { colW: [2.55, 4.35, 1.0, 1.0, 1.0, 1.13, 1.1], fs: 12, rowH: 0.36, max: 11, clip: 90 });
    if (krs.length > 11) s.addText('+ ' + (krs.length - 11) + ' more in the Excel scorecard', { x: 0.6, y: 6.62, w: 6, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, italic: true, color: BR.slate, margin: 0 });
    say(s, onPace + ' of ' + krs.length + ' key results are complete or on pace. ' + krs.filter(x => x.p != null && x.p < (okrExpected(x.ok) || 0) - 10).slice(0, 2).map(x => x.k.kr + ' is behind, at ' + ldPctTxt(x.p) + '.').join(' '));
  }
};
LD_SLIDES.kpis = (dk, o, n) => {
  const ks = ldKpisSorted(o.aud);
  if (!ks.length) { const s = dk.slide('KPIs · ' + o.period, 'Key performance indicators'); dk.empty(s, { emptyText: 'No KPIs recorded yet.' }); return; }
  const tiles = ks.slice(0, 8).map(k => { const st = kpiStatus(k), u = kpiUnit(k); return { label: k.name, value: ldFmt(kpiCur(k), u), sub: 'Target ' + ldFmt(k.target, u) + (st.pct != null ? ' · ' + st.pct + '% of target' : ''), tone: st.tone === 'muted' ? '' : st.tone, delta: kpiDelta(k), unit: u === '%' ? ' pts' : '', lowerBetter: k.better === 'lower' }; });
  const s = dk.slide('KPIs · ' + o.period, n.kpiN ? n.kpiOn + ' of ' + n.kpiN + ' KPIs at or better than target' : 'Where our KPIs stand', 'Colour shows status against target · arrows show the change since the last recorded period');
  pTiles(dk, s, tiles, { perRow: 4, y: 1.85, h: 1.42 });
  const rows = Math.ceil(tiles.length / 4); const py = 1.85 + rows * 1.62 + 0.1;
  const movers = ks.map(k => ({ k, d: kpiDelta(k) })).filter(x => x.d).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 4)
    .map(x => { const good = x.k.better === 'lower' ? x.d < 0 : x.d > 0; return { b: good ? 'Better' : 'Worse', t: x.k.name + ' ' + (x.d > 0 ? 'up ' : 'down ') + ldFmt(Math.abs(x.d), kpiUnit(x.k) === '%' ? 'pts' : kpiUnit(x.k)) + ' to ' + ldFmt(kpiCur(x.k), kpiUnit(x.k)) }; });
  if (6.85 - py >= 1.2) dk.panel(s, 'What moved', movers.length ? movers : ['No change recorded yet — record this period’s values to see movement next time.'], 0.6, py, 12.13, 6.85 - py, null, 13);
  const off = ks.filter(k => kpiStatus(k).key === 'off');
  say(s, (n.kpiN ? n.kpiOn + ' of ' + n.kpiN + ' KPIs are at or better than target. ' : '') + (off.length ? 'Off track: ' + off.slice(0, 2).map(k => k.name + ' at ' + ldFmt(kpiCur(k), kpiUnit(k)) + ' against ' + ldFmt(k.target, kpiUnit(k))).join('; ') + '.' : 'None are off track.'));
  /* detail: chart and table */
  const withT = ks.filter(k => kpiStatus(k).pct != null);
  const s2 = dk.slide('KPIs · ' + o.period, 'Each KPI against its target', '100% means the target is met; for “lower is better” KPIs the percentage is target ÷ actual');
  if (withT.length) dk.bar(s2, withT.slice(0, 10).map(k => clip(k.name, 30)), [{ name: '% of target', values: withT.slice(0, 10).map(k => Math.min(200, kpiStatus(k).pct)) }], { x: 0.6, y: 1.85, w: 5.6, h: 4.95, dir: 'bar', fmt: '0"%"', min: 0, catFs: 12, valFs: 12, lblFs: 12, colors: [BR.blue] });
  else dk.empty(s2, { x: 0.6, w: 5.6, emptyText: 'Add targets to compare.' });
  dk.table(s2, ['KPI', 'Now', 'Target', 'Status'], ks.slice(0, 12).map(k => { const st = kpiStatus(k); return [k.name, ldFmt(kpiCur(k), kpiUnit(k)), ldFmt(k.target, kpiUnit(k)), { text: st.label, fill: st.tone === 'muted' ? null : toneFill(st.tone) }]; }), { x: 6.45, w: 6.28, colW: [3.0, 1.05, 1.05, 1.18], fs: 12, rowH: 0.34, max: 12, clip: 60 });
  say(s2, 'This is the detail behind each KPI. ' + withT.filter(k => kpiStatus(k).key === 'on').slice(0, 2).map(k => k.name + ' is at ' + kpiStatus(k).pct + ' percent of target.').join(' '));
  /* trend across recorded periods */
  const per = ldHistPeriods();
  if (per.length > 1) {
    const tk = ks.filter(k => num(k.target) != null && (k.hist || []).length > 1).slice(0, 5);
    if (tk.length) {
      const s3 = dk.slide('KPIs · trend', 'KPI trend over ' + plural(per.length, 'recorded period') + ', as % of target', 'Shown as % of target so KPIs with different units can sit on one chart');
      const pctOf = (k, v) => { const t = num(k.target); if (v == null || t == null) return null; return k.better === 'lower' ? (v <= 0 ? 100 : Math.round(Math.max(0, t) / v * 100)) : (t === 0 ? 100 : Math.round(v / t * 100)); };
      dk.bar(s3, per, tk.map(k => ({ name: clip(k.name, 34), values: per.map(p => { const h = k.hist.find(x => x.p === p); return h ? pctOf(k, num(h.v)) : null; }) })), { type: 'line', dir: 'col', x: 0.6, y: 1.85, w: 12.13, h: 4.95, legend: true, min: 0, catFs: 12, valFs: 12 });
      say(s3, 'Over the last ' + per.length + ' periods, here is how our main KPIs have moved against target.');
    }
  }
};
LD_SLIDES.wins = (dk, o) => {
  const w = ldWins();
  const s = dk.slide('Achievements · ' + o.period, w.length ? plural(w.length, 'achievement') + ' delivered in ' + o.period : 'Achievements in ' + o.period);
  if (!w.length) { dk.empty(s, { emptyText: 'No achievements recorded for this period yet.' }); return; }
  const list = w.slice(0, 6); const per = list.length <= 4 ? 2 : 3; const gap = 0.25, cw = (12.13 - gap * (per - 1)) / per, rowsN = Math.ceil(list.length / per), ch = Math.min(2.45, (6.85 - 1.85 - gap * (rowsN - 1)) / rowsN);
  list.forEach((x, i) => {
    const cx = 0.6 + (i % per) * (cw + gap), cy = 1.85 + Math.floor(i / per) * (ch + gap);
    s.addShape(dk.shape('rect'), { x: cx, y: cy, w: cw, h: ch, fill: { color: 'FFFFFF' }, line: { color: BR.line, width: 0.75 } });
    s.addShape(dk.shape('rect'), { x: cx, y: cy, w: cw, h: 0.07, fill: { color: BR.orange }, line: { color: BR.orange, width: 0 } });
    s.addText(clip(clean(x.title), 110), { x: cx + 0.2, y: cy + 0.18, w: cw - 0.4, h: ch * 0.4, fontFace: 'Segoe UI Semibold', fontSize: 15, color: BR.navy, margin: 0, valign: 'top', fit: 'shrink' });
    if (x.impact) s.addText(clip(clean(x.impact), 120), { x: cx + 0.2, y: cy + 0.2 + ch * 0.4, w: cw - 0.4, h: ch * 0.36, fontFace: 'Segoe UI', fontSize: 13, color: BR.ink, margin: 0, valign: 'top', fit: 'shrink' });
    s.addText(clip([x.date ? fmtShort(x.date) : '', pillarName(x.pillar), x.who].filter(Boolean).join(' · '), 70) || ' ', { x: cx + 0.2, y: cy + ch - 0.4, w: cw - 0.4, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle' });
  });
  if (w.length > 6) s.addText('+ ' + (w.length - 6) + ' more in the Excel scorecard', { x: 0.6, y: 6.62, w: 6, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, italic: true, color: BR.slate, margin: 0 });
  say(s, 'What we delivered this period. ' + list.slice(0, 3).map(x => x.title + (x.impact ? ': ' + x.impact : '') + '.').join(' '));
};
LD_SLIDES.team = (dk, o) => {
  const tiles = ldTeamTiles(); const lv = ldLiveMap(); const sp = spofSkills().length;
  const s = dk.slide('Team & talent health · live from our records', 'Team of ' + activeEngineers().length + (lv.cadence && lv.cadence.value != null ? ': weekly 1:1s held ' + lv.cadence.value + '%' : '') + (sp ? ', ' + plural(sp, 'single point of failure', 'single points of failure') : ', every critical skill covered'), 'Team numbers only — no individual names');
  if (!tiles.length) { dk.empty(s, { emptyText: 'Add your team to see live team numbers.' }); return; }
  pTiles(dk, s, tiles.slice(0, 8), { perRow: 4, y: 1.85, h: 1.42 });
  const py = 1.85 + Math.ceil(Math.min(8, tiles.length) / 4) * 1.62 + 0.1;
  if (6.85 - py >= 1.1) dk.panel(s, 'What this means', ldTeamLines().slice(0, 4), 0.6, py, 12.13, 6.85 - py, null, 13);
  say(s, 'A quick look at the health of the team, straight from our records. ' + ldTeamLines().slice(0, 3).join(' '));
};
LD_SLIDES.risks = (dk, o, n) => {
  const rs = ldRisks();
  const s = dk.slide('Risks & mitigations', rs.length ? (n.high ? plural(n.high, 'high risk') + ' — each with a mitigation and an owner' : plural(rs.length, 'open risk') + ', none rated high') : 'No open risks', 'Most severe first · severity = impact × likelihood');
  if (!rs.length) { dk.empty(s, { emptyText: 'No open risks recorded.' }); return; }
  const tf = v => ({ text: v || '—', fill: v ? toneFill({ High: 'bad', Medium: 'watch', Low: 'good' }[v]) : null, align: 'center' });
  dk.table(s, ['Risk', 'Area', 'Impact', 'Likelihood', 'Mitigation', 'Owner', 'Status'], rs.slice(0, 8).map(r => [{ text: r.risk, bold: true }, r.area || '', tf(r.impact), tf(r.like), r.mitigation || '—', r.owner || '', r.status || 'Open']),
    { colW: [3.55, 1.45, 0.95, 1.1, 3.05, 1.05, 0.98], fs: 12, rowH: 0.4, max: 8, clip: 110 });
  if (rs.length > 8) s.addText('+ ' + (rs.length - 8) + ' more in the Excel scorecard', { x: 0.6, y: 6.62, w: 6, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, italic: true, color: BR.slate, margin: 0 });
  say(s, (n.high ? 'There ' + (n.high === 1 ? 'is one high risk' : 'are ' + n.high + ' high risks') + '. ' : 'No risk is rated high. ') + rs.slice(0, 2).map(r => r.risk + (r.mitigation ? '. Our mitigation: ' + r.mitigation : '') + '.').join(' '));
};
LD_SLIDES.asks = (dk, o) => {
  const as = ldAsks();
  const s = dk.slide('Decisions & support needed', as.length ? (as.length === 1 ? 'One decision needed from this group' : as.length + ' decisions needed from this group') : 'No decisions needed today');
  if (!as.length) { dk.empty(s, { emptyText: 'Nothing to ask for this period.' }); return; }
  const list = as.slice(0, 4); const gap = 0.2, h = Math.min(1.2, (6.85 - 1.85 - gap * (list.length - 1)) / list.length);
  list.forEach((a, i) => {
    const y = 1.85 + i * (h + gap);
    s.addShape(dk.shape('rect'), { x: 0.6, y, w: 12.13, h, fill: { color: i % 2 ? 'FFFFFF' : BR.paper }, line: { color: BR.line, width: 0.75 } });
    s.addText(String(i + 1), { shape: dk.shape('ellipse'), x: 0.8, y: y + h / 2 - 0.3, w: 0.6, h: 0.6, fill: { color: BR.navy }, line: { color: BR.navy, width: 0 }, fontFace: 'Segoe UI Semibold', fontSize: 18, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0 });
    s.addText([{ text: clip(clean(a.ask), 130), options: { fontFace: 'Segoe UI Semibold', fontSize: 16, color: BR.navy, breakLine: !!a.why } }].concat(a.why ? [{ text: clip(clean(a.why), 150), options: { fontFace: 'Segoe UI', fontSize: 13, color: BR.slate } }] : []),
      { x: 1.6, y: y + 0.08, w: 8.2, h: h - 0.16, valign: 'middle', margin: 0, fit: 'shrink' });
    s.addText([{ text: 'From  ', options: { color: BR.slate } }, { text: a.from || 'this group', options: { bold: true, color: BR.ink, breakLine: true } }, { text: 'By  ', options: { color: BR.slate } }, { text: a.by ? fmtDate(a.by) : 'this meeting', options: { bold: true, color: BR.ink } }],
      { x: 10.0, y: y + 0.08, w: 2.6, h: h - 0.16, fontFace: 'Segoe UI', fontSize: 13, valign: 'middle', margin: 0 });
  });
  say(s, 'This is where I need your support. ' + list.map((a, i) => ['First', 'Second', 'Third', 'Fourth'][i] + ', ' + ldLower(a.ask) + (a.why ? ', because ' + ldLower(a.why) : '') + (a.by ? ', and I need it by ' + fmtDate(a.by) : '') + '.').join(' '));
};
LD_SLIDES.deliverables = (dk, o, n) => {
  const list = ldDelivs().filter(d => { const s0 = ldDue(d); return s0.state !== 'done' && (s0.days == null || s0.days <= 120); }).slice(0, 10);
  const s = dk.slide('Deliverables & milestones', n.urgent ? plural(n.urgent, 'leadership deliverable') + ' due within a week' : 'Upcoming leadership deliverables');
  if (!list.length) { dk.empty(s, { emptyText: 'No deliverables scheduled in the next four months.' }); return; }
  dk.table(s, ['Deliverable', 'For', 'Cadence', 'Due', 'Format', 'Status'], list.map(d => { const st = ldDue(d); return [{ text: d.name, bold: true }, d.aud || '', d.cadence || '', { text: d.due ? fmtDate(d.due) + (st.state === 'over' ? ' (overdue)' : '') : '—', fill: st.tone === 'bad' ? BR.badBg : st.tone === 'watch' ? BR.watchBg : null }, d.format || '', d.status || 'Not started']; }),
    { colW: [4.0, 1.9, 1.4, 2.0, 1.3, 1.53], fs: 12, rowH: 0.38, max: 10, clip: 80 });
  say(s, 'These are the leadership deliverables coming up. ' + list.slice(0, 2).map(d => d.name + ' is due ' + (d.due ? fmtDate(d.due) : 'soon') + '.').join(' '));
};
LD_SLIDES.priorities = (dk, o) => {
  const ps = ldPriorities(); const nx = ldNextPeriodLabel();
  const s = dk.slide('Next-period priorities', 'Priorities for ' + nx);
  if (!ps.length) { dk.empty(s, { emptyText: 'No priorities recorded yet.' }); return; }
  const list = ps.slice(0, 6); const two = list.length > 3; const per = two ? 2 : 1; const gap = 0.25, w = (12.13 - gap * (per - 1)) / per, rowsN = Math.ceil(list.length / per), h = Math.min(1.35, (6.85 - 1.85 - 0.2 * (rowsN - 1)) / rowsN);
  list.forEach((p, i) => {
    const x = 0.6 + (i % per) * (w + gap), y = 1.85 + Math.floor(i / per) * (h + 0.2);
    s.addShape(dk.shape('rect'), { x, y, w, h, fill: { color: BR.paper }, line: { color: BR.line, width: 0.75 } });
    s.addText(String(i + 1), { x: x + 0.15, y: y + 0.12, w: 0.6, h: 0.6, fontFace: 'Segoe UI Semibold', fontSize: 26, color: BR.orange, margin: 0, valign: 'top' });
    s.addText([{ text: clip(clean(p.text), 110), options: { fontFace: 'Segoe UI Semibold', fontSize: 15, color: BR.navy, breakLine: true } }, { text: clip([pillarName(p.pillar), p.owner, p.due ? 'by ' + fmtShort(p.due) : ''].filter(Boolean).join(' · '), 70) || ' ', options: { fontFace: 'Segoe UI', fontSize: 12, color: BR.slate } }],
      { x: x + 0.85, y: y + 0.1, w: w - 1.05, h: h - 0.2, valign: 'middle', margin: 0, fit: 'shrink' });
  });
  say(s, 'To close, our priorities for ' + nx + '. ' + list.slice(0, 4).map((p, i) => ['One', 'Two', 'Three', 'Four'][i] + ': ' + p.text + '.').join(' ') + ' Thank you — I am happy to take your questions.');
};

/* ------------------------------ Excel ------------------------------ */
async function xlsxLeader(o) {
  const L = LD(); const n = ldNumbers();
  const wb = new XWorkbook(o.title, 'Leadership scorecard · ' + o.period);
  const sh = wb.sheet('Summary', { tab: '0F6CBD' });
  const cd = wb.sheet('Chart data', { tab: 'BDBDBD' });
  sh.colsW([13, 13, 1.5, 13, 13, 1.5, 13, 13, 1.5, 13, 13, 1.5, 13, 13, 1.5, 13, 13]);
  sh.title(o.title, 'Leadership scorecard for ' + o.audL.l + ' · ' + o.period + ' · generated ' + stamp() + (S.settings.managerName ? ' by ' + S.settings.managerName : ''), 17);
  sh.tiles([
    { label: 'Objectives on track', value: n.okrN ? n.okrOn + ' of ' + n.okrN : '—', sub: n.okrN ? 'average progress ' + ldPct(n.krAvg) : 'none set', tone: n.okrN ? (n.okrOff ? 'bad' : n.okrRisk ? 'watch' : 'good') : '' },
    { label: 'KPIs at target', value: n.kpiN ? n.kpiOn + ' of ' + n.kpiN : '—', sub: n.kpiN ? n.kpiOff + ' off track · ' + n.kpiWatch + ' to watch' : 'none set', tone: n.kpiN ? (n.kpiOff ? 'bad' : n.kpiWatch ? 'watch' : 'good') : '' },
    { label: 'Achievements', value: String(n.wins), sub: 'in ' + o.period },
    { label: 'High risks', value: String(n.high), sub: plural(n.risks, 'open risk'), tone: n.high ? 'bad' : '' },
    { label: 'Decisions needed', value: String(n.asks), sub: n.asks ? 'open asks' : 'none open', tone: n.asks ? 'watch' : '' },
    { label: 'Deliverables due', value: String(n.urgent), sub: 'within a week or overdue', tone: n.urgent ? 'bad' : 'good' }
  ], sh.r, 2, 1); sh.r += 4;
  sh.mergeSet(sh.r, 0, 16, 'Bottom line: ' + ldBluf(), wb.style({ b: 1, sz: 11, color: '0F2A44', fill: 'EAF2F8', h: 'left', v: 'center', wrap: 1 })); sh.rowH[sh.r] = 36; sh.r += 2;
  sh.head('Key messages');
  ldMessages().forEach(m => { sh.mergeSet(sh.r, 0, 16, '•  ' + m, wb.style({ sz: 10, h: 'left', v: 'top', wrap: 1 })); sh.rowH[sh.r] = 30; sh.r++; });
  sh.r++;
  cd.colsW([44, 16, 16, 16]);
  cd.title('Chart data', 'The Summary charts read these cells', 4);
  const okrs = ldOkrs(); const top = sh.r; const H = 17;
  sh.head('Charts'); const gTop = sh.r;
  if (okrs.length) {
    const b1 = cd.block('Objective progress', ['Objective', 'Progress %', 'Share of period gone %'], okrs.map(ok => [clip(ok.title, 60), okrProgress(ok), okrExpected(ok)]));
    sh.chart({ type: 'bar', title: 'Objectives — % done against share of the period gone', cats: { ref: b1.col(0), vals: okrs.map(ok => clip(ok.title, 60)) }, series: [{ name: 'Progress %', ref: b1.col(1), vals: okrs.map(okrProgress), color: XC.blue }, { name: 'Share of period gone %', ref: b1.col(2), vals: okrs.map(okrExpected), color: XC.grey }], min: 0, max: 100, labels: true, gap: 40, dataSheet: cd.name, from: [0, gTop], to: [8, gTop + H] });
  } else xNote(sh, gTop + 6, 0, 7, 'Add objectives to see their progress here.');
  const kt = L.kpis.filter(k => k.name && kpiStatus(k).pct != null);
  if (kt.length) {
    const b2 = cd.block('KPIs — % of target', ['KPI', '% of target'], kt.map(k => [k.name, Math.min(200, kpiStatus(k).pct)]));
    sh.chart({ type: 'bar', title: 'KPIs — % of target (100% = met)', cats: { ref: b2.col(0), vals: kt.map(k => k.name) }, series: [{ name: '% of target', ref: b2.col(1), vals: kt.map(k => Math.min(200, kpiStatus(k).pct)), color: XC.orange }], min: 0, labels: true, gap: 40, dataSheet: cd.name, from: [9, gTop], to: [17, gTop + H] });
  } else xNote(sh, gTop + 6, 9, 16, 'Add KPIs with targets to compare them here.');
  sh.r = gTop + H + 2;
  void top;
  /* Strategy */
  const st = wb.sheet('Strategy', { tab: '1B4F72' });
  st.title('Strategy on a page', o.period, 6);
  st.kv([['Vision', L.strategy.vision], ['Purpose / mission', L.strategy.mission], ['Strategy in one sentence', L.strategy.statement], ['North-star measure', L.strategy.northStar], ['Time horizon', L.strategy.horizon]], 28, 90);
  st.section('Strategic pillars');
  st.table([{ h: 'Pillar', w: 28 }, { h: 'What it means', w: 70 }, { h: 'Owner', w: 18 }, { h: 'Objectives', w: 12, t: 'int' }], L.pillars.filter(p => p.name).map(p => [p.name, p.desc || '', p.owner || '', okrs.filter(ok => ok.pillar === p.id).length]), { name: 'Pillars' });
  st.section('Priorities for ' + ldNextPeriodLabel());
  st.table([{ h: 'Priority', w: 60 }, { h: 'Pillar', w: 22 }, { h: 'Owner', w: 18 }, { h: 'Due', w: 14, t: 'date' }, { h: 'Status', w: 14, t: 'tone', list: LD_OPT.prioStatus }], ldPriorities().map(p => [p.text, pillarName(p.pillar), p.owner || '', p.due || '', p.status || '']), { name: 'Priorities' });
  /* OKRs: one row per key result, progress as a live formula */
  const ok = wb.sheet('OKRs', { tab: '107C10' });
  ok.title('Objectives and key results', o.period + ' · progress runs from baseline to target; edit Baseline, Current or Target and Progress follows', 12);
  const okRows = [];
  okrs.forEach(x => { const st2 = okrStatus(x).label; const krs = (x.krs || []).filter(k => k.kr); (krs.length ? krs : [null]).forEach(k => okRows.push([x.title, pillarName(x.pillar), x.owner || '', st2, x.conf || '', k ? k.kr : '', k ? num(k.base) : '', k ? krCur(k) : '', k ? num(k.target) : '', k ? krUnit(k) : '', k ? krProgress(k) : '', k && k.due ? k.due : (x.due || '')])); });
  const r0o = ok.r + 1;
  ok.table([{ h: 'Objective', w: 34 }, { h: 'Pillar', w: 18 }, { h: 'Owner', w: 16 }, { h: 'Status', w: 12, t: 'tone' }, { h: 'Confidence', w: 11 }, { h: 'Key result', w: 44 }, { h: 'Baseline', w: 10, t: 'num' }, { h: 'Current', w: 10, t: 'num' }, { h: 'Target', w: 10, t: 'num' }, { h: 'Unit', w: 7 }, { h: 'Progress %', w: 11, t: 'pct' }, { h: 'Due', w: 13, t: 'date' }],
    okRows.map((r, i) => { const R = r0o + i + 1; const out = r.slice(); if (r[5]) out[10] = { f: 'IFERROR(ROUND(IF(G' + R + '="",IF(AND(I' + R + '>=H' + R + ',I' + R + '>0),MIN(100,H' + R + '/I' + R + '*100),IF(H' + R + '<=I' + R + ',100,I' + R + '/H' + R + '*100)),MAX(0,MIN(100,(H' + R + '-G' + R + ')/(I' + R + '-G' + R + ')*100))),0),"")', v: r[10] == null ? '' : r[10] }; return out; }), { name: 'OKRs', freeze: true });
  /* KPIs: change, % of target and status as live formulas */
  const kp = wb.sheet('KPIs', { tab: 'CA5010' });
  kp.title('KPIs', o.period + ' · on track = target met, watch = within 10% · edit Target or Current and the status follows', 13);
  const ks = ldKpisSorted(o.aud); const r0k = kp.r + 1;
  const kRows = ks.map((k, i) => {
    const R = r0k + i + 1; const st2 = kpiStatus(k); const cur = kpiCur(k), prev = kpiPrev(k);
    return [k.name, k.cat || '', pillarName(k.pillar), kpiUnit(k), k.better || 'higher', num(k.target), cur, prev,
      { f: 'IF(AND(ISNUMBER(G' + R + '),ISNUMBER(H' + R + ')),G' + R + '-H' + R + ',"")', v: cur != null && prev != null ? round1(cur - prev) : '' },
      { f: 'IF(OR(F' + R + '="",G' + R + '=""),"",IFERROR(ROUND(IF(E' + R + '="lower",IF(G' + R + '<=0,100,MAX(0,F' + R + ')/G' + R + '*100),IF(F' + R + '=0,100,G' + R + '/F' + R + '*100)),0),""))', v: st2.pct == null ? '' : st2.pct },
      { f: 'IF(G' + R + '="","No result",IF(F' + R + '="","No target",IF(E' + R + '="lower",IF(G' + R + '<=F' + R + ',"On track",IF(G' + R + '<=IF(F' + R + '=0,1,F' + R + '*1.1),"Watch","Off track")),IF(G' + R + '>=F' + R + ',"On track",IF(G' + R + '>=F' + R + '*0.9,"Watch","Off track")))))', v: st2.label },
      k.src ? 'Live: ' + ((ldLiveDef(k.src) || {}).l || k.src) : 'Typed in', k.owner || ''];
  });
  const kt2 = kp.table([{ h: 'KPI', w: 34 }, { h: 'Category', w: 16 }, { h: 'Pillar', w: 16 }, { h: 'Unit', w: 7 }, { h: 'Better', w: 9, list: ['higher', 'lower'] }, { h: 'Target', w: 10, t: 'num' }, { h: 'Current', w: 10, t: 'num' }, { h: 'Previous', w: 10, t: 'num' }, { h: 'Change', w: 10, t: 'num' }, { h: '% of target', w: 11, t: 'pct' }, { h: 'Status', w: 12 }, { h: 'Source', w: 26 }, { h: 'Owner', w: 14 }], kRows, { name: 'KPIs', freeze: true });
  if (kRows.length) {
    const ref0 = ref(kt2.r0 + 1, 10) + ':' + ref(kt2.r1, 10), first = ref(kt2.r0 + 1, 10);
    kp.cf.push({ kind: 'raw', sqref: ref0, rules: [['Off track', 0], ['Watch', 1], ['On track', 2]].map(x => p => '<cfRule type="cellIs" dxfId="' + x[1] + '" priority="' + p + '" operator="equal"><formula>"' + x[0] + '"</formula></cfRule>') });
    void first;
  }
  const per = ldHistPeriods();
  if (per.length) {
    const kh = wb.sheet('KPI history', { tab: 'C239B3' });
    kh.title('KPI history', 'Values recorded at the end of each period', Math.max(4, per.length + 2));
    kh.table([{ h: 'KPI', w: 34 }, { h: 'Unit', w: 7 }].concat(per.map(p => ({ h: p, w: 12, t: 'num' }))), L.kpis.filter(k => k.name && (k.hist || []).length).map(k => [k.name, kpiUnit(k)].concat(per.map(p => { const h = k.hist.find(x => x.p === p); return h ? num(h.v) : ''; }))), { name: 'History', freeze: true });
  }
  /* Achievements */
  const aw = wb.sheet('Achievements', { tab: 'D47C10' });
  aw.title('Achievements', 'All recorded achievements; the pack shows those dated in ' + o.period, 6);
  aw.table([{ h: 'Date', w: 13, t: 'date' }, { h: 'Achievement', w: 54 }, { h: 'Impact / result', w: 44 }, { h: 'Pillar', w: 18 }, { h: 'Who', w: 20 }, { h: 'In pack', w: 9, list: LD_OPT.include }], ldWinsAll().map(w => [w.date || '', w.title, w.impact || '', pillarName(w.pillar), w.who || '', w.inc || 'Yes']), { name: 'Achievements', freeze: true });
  /* Risks */
  const rk = wb.sheet('Risks', { tab: 'C50F1F' });
  rk.title('Risks and mitigations', 'Severity = impact × likelihood (1–9); the most severe first', 8);
  const rs = ldRisks(true); const r0r = rk.r + 1;
  const rt = rk.table([{ h: 'Risk', w: 50 }, { h: 'Area', w: 20, list: LD_OPT.riskArea }, { h: 'Impact', w: 10, list: OPT.lmh }, { h: 'Likelihood', w: 11, list: OPT.lmh }, { h: 'Severity', w: 10, t: 'int' }, { h: 'Mitigation', w: 48 }, { h: 'Owner', w: 16 }, { h: 'Status', w: 12, t: 'tone', list: LD_OPT.riskStatus }],
    rs.map((r, i) => { const R = r0r + i + 1; return [r.risk, r.area || '', r.impact || '', r.like || '', { f: 'IFERROR(MATCH(C' + R + ',{"Low","Medium","High"},0)*MATCH(D' + R + ',{"Low","Medium","High"},0),"")', v: riskScore(r) || '' }, r.mitigation || '', r.owner || '', r.status || 'Open']; }), { name: 'Risks', freeze: true });
  if (rs.length) {
    const lm = [['High', 0], ['Medium', 1], ['Low', 2]];
    rk.cf.push({ kind: 'raw', sqref: ref(rt.r0 + 1, 2) + ':' + ref(rt.r1, 3), rules: lm.map(x => p => '<cfRule type="cellIs" dxfId="' + x[1] + '" priority="' + p + '" operator="equal"><formula>"' + x[0] + '"</formula></cfRule>') });
    rk.dataBar(rt.r0 + 1, 4, rt.r1, 4, 0, 9, 'C50F1F');
  }
  /* Decisions */
  const as = wb.sheet('Decisions', { tab: '8764B8' });
  as.title('Decisions and support needed', o.period, 5);
  as.table([{ h: 'Decision or support needed', w: 56 }, { h: 'From', w: 18 }, { h: 'Why it matters', w: 48 }, { h: 'Needed by', w: 13, t: 'date' }, { h: 'Status', w: 12, t: 'tone', list: LD_OPT.askStatus }], L.asks.filter(a => a.ask).map(a => [a.ask, a.from || '', a.why || '', a.by || '', a.status || 'Raised']), { name: 'Decisions', freeze: true });
  /* Deliverables, with days to go as a live formula */
  const dv = wb.sheet('Deliverables', { tab: '2AA0A4' });
  dv.title('Mandatory deliverables to C-suite and leadership', 'Days to go recalculates every time the file opens', 10);
  const ds = ldDelivs(); const r0d = dv.r + 1;
  const dt = dv.table([{ h: 'Deliverable', w: 40 }, { h: 'For', w: 16, list: LD_AUD.map(a => a.s) }, { h: 'Cadence', w: 12, list: LD_OPT.cadence }, { h: 'Next due', w: 13, t: 'date' }, { h: 'Days to go', w: 11, t: 'int' }, { h: 'Format', w: 11, list: LD_OPT.format }, { h: 'Owner', w: 16 }, { h: 'Status', w: 13, t: 'tone', list: LD_OPT.delivStatus }, { h: 'Last submitted', w: 14, t: 'date' }, { h: 'Notes', w: 34 }],
    ds.map((d, i) => { const R = r0d + i + 1; const st2 = ldDue(d); return [d.name, d.aud || '', d.cadence || '', d.due || '', { f: 'IF(ISNUMBER(D' + R + '),D' + R + '-TODAY(),"")', v: st2.days == null ? '' : st2.days }, d.format || '', d.owner || '', d.status || '', d.last || '', d.notes || '']; }), { name: 'Deliverables', freeze: true });
  if (ds.length) dv.cf.push({ kind: 'raw', sqref: ref(dt.r0 + 1, 4) + ':' + ref(dt.r1, 4), rules: [p => '<cfRule type="cellIs" dxfId="0" priority="' + p + '" operator="lessThan"><formula>0</formula></cfRule>', p => '<cfRule type="cellIs" dxfId="1" priority="' + p + '" operator="between"><formula>0</formula><formula>7</formula></cfRule>'] });
  /* Team health — numbers only */
  const th = wb.sheet('Team health', { tab: '498205' });
  th.title('Team & talent health', 'Live from the workbench records on ' + stamp() + ' · team numbers only, no individual names', 4);
  th.table([{ h: 'Measure', w: 34 }, { h: 'Value', w: 14 }, { h: 'Detail', w: 60 }], ldTeamTiles().map(t => [tx(t.label), String(t.value), t.sub || '']), { name: 'TeamHealth' });
  th.section('What this means');
  ldTeamLines().forEach(l => { th.set(th.r, 0, l, XS.text); th.merges.push([th.r, 0, th.r, 2]); th.r++; });
  /* About */
  const ab = wb.sheet('About', { tab: 'BDBDBD' });
  ab.title('About this scorecard', '', 2);
  ab.kv([['Audience', o.audL.l], ['Period', o.period], ['Generated', stamp()], ['Prepared by', [S.settings.managerName, S.settings.managerTitle].filter(Boolean).join(', ')], ['Team', S.settings.teamName],
    ['Key-result progress', 'From baseline to target, capped at 0–100%. When no baseline is given and the target is above the current value, the baseline is 0.'],
    ['Objective status', 'On track when progress is no more than 10 points behind the share of the period gone; at risk up to 25 points behind; off track beyond that. A status you set yourself wins.'],
    ['KPI status', 'On track when the target is met; watch when within 10% of it; off track otherwise. For “lower is better” KPIs the comparison is reversed.'],
    ['Live measures', 'KPIs marked “Live” are read from the workbench records (1:1s, pulse, skills, wrap-ups, schedule) when the file is made.']], 26, 100);
  const rest = wb.sheets.filter(x => [sh, st, ok, kp, cd, ab].indexOf(x) < 0);
  wb.sheets = [sh, st, ok, kp].concat(rest, [ab, cd]);
  return wb.blob();
}

/* ------------------------------ Word ------------------------------ */
async function docxLeader(o) {
  const L = LD(); const n = ldNumbers(); const ch = [];
  ch.push(dCallout('Bottom line: ' + ldBluf(), BR.infoBg, BR.navy), dSpacer());
  ch.push(dTiles([
    { label: 'Objectives on track', value: n.okrN ? n.okrOn + ' of ' + n.okrN : '—', sub: n.okrN ? 'avg progress ' + ldPct(n.krAvg) : 'none set', tone: n.okrN ? (n.okrOff ? 'bad' : n.okrRisk ? 'watch' : 'good') : '' },
    { label: 'KPIs at target', value: n.kpiN ? n.kpiOn + ' of ' + n.kpiN : '—', sub: n.kpiN ? n.kpiOff + ' off track' : 'none set', tone: n.kpiN ? (n.kpiOff ? 'bad' : n.kpiWatch ? 'watch' : 'good') : '' },
    { label: 'Achievements', value: String(n.wins), sub: 'in ' + o.period },
    { label: 'Decisions needed', value: String(n.asks), sub: plural(n.high, 'high risk') + ' open', tone: n.asks ? 'watch' : '' }
  ], 4), dSpacer());
  for (const sec of o.sections) {
    if (sec === 'summary') { ch.push(dH('Key messages')); ch.push(...dBullets(ldMessages())); }
    else if (sec === 'strategy') {
      const st = L.strategy; ch.push(dH('Strategy on a page'));
      ch.push(dKV([['Vision', st.vision], ['Purpose / mission', st.mission], ['Strategy in one sentence', st.statement], ['North-star measure', st.northStar], ['Time horizon', st.horizon]]));
      const pil = L.pillars.filter(p => p.name);
      if (pil.length) { ch.push(dH('Strategic pillars', 2)); ch.push(dTable(['Pillar', 'What it means', 'Owner', 'Objectives'], pil.map(p => [{ text: p.name, bold: true }, p.desc || '', p.owner || '', ldOkrs().filter(ok => ok.pillar === p.id).map(ok => ok.title).join('\n') || '—']), [2, 4, 1.4, 3.6])); }
    } else if (sec === 'okrs') {
      const okrs = ldOkrs(); ch.push(dH('Objectives and key results'));
      if (!okrs.length) ch.push(dNote('No objectives recorded yet.'));
      else {
        ch.push(dPara(n.okrOn + ' of ' + n.okrN + ' objectives are on track; average progress is ' + ldPct(n.krAvg) + '.', { size: 20 }));
        ch.push(dTable(['Objective', 'Owner', 'Progress', 'Expected by now', 'Status'], okrs.map(ok => { const st2 = okrStatus(ok); return [{ text: ok.title, bold: true }, ok.owner || '', ldPct(okrProgress(ok)), ldPct(okrExpected(ok)), { text: st2.label, fill: st2.tone === 'muted' ? null : toneFill(st2.tone) }]; }), [4.6, 1.6, 1.2, 1.4, 1.4]));
        const krs = []; okrs.forEach((ok, i) => (ok.krs || []).filter(k => k.kr).forEach(k => krs.push(['O' + (i + 1), k.kr, ldFmt(k.base, krUnit(k)), ldFmt(krCur(k), krUnit(k)), ldFmt(k.target, krUnit(k)), ldPct(krProgress(k))])));
        if (krs.length) { ch.push(dH('Key results', 2)); ch.push(dTable(['Obj.', 'Key result', 'Baseline', 'Now', 'Target', 'Progress'], krs, [0.7, 4.8, 1.1, 1.1, 1.1, 1.2])); }
      }
    } else if (sec === 'kpis') {
      const ks = ldKpisSorted(o.aud); ch.push(dH('KPIs'));
      if (!ks.length) ch.push(dNote('No KPIs recorded yet.'));
      else {
        const withT = ks.filter(k => kpiStatus(k).pct != null);
        if (withT.length) ch.push(await dImage(svgHBars({ pal: PAL_FILE, w: 640, items: withT.slice(0, 12).map(k => { const st2 = kpiStatus(k); return { label: k.name, value: Math.min(150, st2.pct), mark: 100, text: st2.pct + '%', color: toneColor(st2.tone === 'muted' ? '' : st2.tone, PAL_FILE) }; }), max: 150, markLabel: 'Target', title: 'KPIs — % of target' }), 'KPIs — % of target', 620));
        ch.push(dTable(['KPI', 'Now', 'Target', '% of target', 'Change', 'Status'], ks.map(k => { const st2 = kpiStatus(k), d = kpiDelta(k); return [{ text: k.name, bold: true }, ldFmt(kpiCur(k), kpiUnit(k)), ldFmt(k.target, kpiUnit(k)), st2.pct == null ? '—' : st2.pct + '%', ldDeltaTxt(d, kpiUnit(k)), { text: st2.label, fill: st2.tone === 'muted' ? null : toneFill(st2.tone) }]; }), [3.6, 1.3, 1.3, 1.3, 1.3, 1.4]));
      }
    } else if (sec === 'wins') {
      const w = ldWins(); ch.push(dH('Achievements'));
      ch.push(...(w.length ? dBullets(w.map(x => x.title + (x.impact ? ' — ' + x.impact : '') + ([x.who, x.date ? fmtShort(x.date) : ''].filter(Boolean).length ? ' (' + [x.who, x.date ? fmtShort(x.date) : ''].filter(Boolean).join(', ') + ')' : ''))) : [dNote('No achievements recorded for this period yet.')]));
    } else if (sec === 'team') {
      const t = ldTeamTiles(); ch.push(dH('Team & talent health'));
      if (t.length) { ch.push(dNote('Team numbers only, live from the records — no individual names.')); ch.push(dTiles(t.slice(0, 8), 4), dSpacer()); ch.push(...dBullets(ldTeamLines())); } else ch.push(dNote('Add your team to see team numbers.'));
    } else if (sec === 'risks') {
      const rs = ldRisks(); ch.push(dH('Risks and mitigations'));
      ch.push(dTable(['Risk', 'Impact', 'Likelihood', 'Mitigation', 'Owner', 'Status'], rs.map(r => [{ text: r.risk, bold: true }, { text: r.impact || '—', fill: toneFill({ High: 'bad', Medium: 'watch', Low: 'good' }[r.impact]) }, { text: r.like || '—', fill: toneFill({ High: 'bad', Medium: 'watch', Low: 'good' }[r.like]) }, r.mitigation || '—', r.owner || '', r.status || 'Open']), [3.6, 1.1, 1.2, 3.2, 1.2, 1.1], { empty: 'No open risks recorded.' }));
    } else if (sec === 'asks') {
      const as = ldAsks(); ch.push(dH('Decisions and support needed'));
      if (!as.length) ch.push(dNote('No decisions needed this period.'));
      as.forEach((a, i) => { ch.push(dPara('Decision ' + (i + 1) + ': ' + a.ask, { bold: true, size: 21, color: BR.navy })); const meta = [a.why ? 'Why it matters: ' + a.why : '', a.from ? 'From: ' + a.from : '', a.by ? 'Needed by: ' + fmtDate(a.by) : ''].filter(Boolean); if (meta.length) ch.push(...dText(meta.join('\n'), { size: 19, color: BR.slate })); });
    } else if (sec === 'deliverables') {
      const ds = ldDelivs().filter(d => ldDue(d).state !== 'done'); ch.push(dH('Deliverables and milestones'));
      ch.push(dTable(['Deliverable', 'For', 'Cadence', 'Due', 'Status'], ds.map(d => { const st2 = ldDue(d); return [{ text: d.name, bold: true }, d.aud || '', d.cadence || '', { text: d.due ? fmtDate(d.due) + (st2.state === 'over' ? ' (overdue)' : '') : '—', fill: st2.tone === 'bad' ? BR.badBg : st2.tone === 'watch' ? BR.watchBg : null }, d.status || 'Not started']; }), [3.8, 1.6, 1.3, 1.8, 1.5], { empty: 'No deliverables scheduled.' }));
    } else if (sec === 'priorities') {
      const ps = ldPriorities(); ch.push(dH('Priorities for ' + ldNextPeriodLabel()));
      ch.push(...(ps.length ? dBullets(ps.map((p, i) => (i + 1) + '. ' + p.text + ([pillarName(p.pillar), p.owner, p.due ? 'by ' + fmtShort(p.due) : ''].filter(Boolean).length ? ' (' + [pillarName(p.pillar), p.owner, p.due ? 'by ' + fmtShort(p.due) : ''].filter(Boolean).join(', ') + ')' : ''))) : [dNote('No priorities recorded yet.')]));
    }
  }
  ch.push(dH('How the numbers are worked out', 2));
  ch.push(...dBullets(['Key-result progress runs from baseline to target, capped at 0–100%.', 'An objective is on track when its progress is no more than 10 points behind the share of the period gone; at risk up to 25 points behind.', 'A KPI is on track when its target is met and to watch when within 10% of it.', 'Team numbers come straight from the Manager 360 records on ' + stamp() + '.'], { size: 18, color: BR.slate }));
  return dDoc({ title: o.title, sub: 'Executive brief for ' + o.audL.l + ' · ' + o.period, cls: 'Leadership — internal', line: 'Prepared by ' + ([S.settings.managerName, S.settings.managerTitle].filter(Boolean).join(', ') || 'the team manager') + ' · ' + stamp() }, ch);
}

/* ------------------------------ wiring ------------------------------ */
async function leaderFiles(which, d) {
  const o = ldOpts(d); const base = ldFileBase(o); const out = [];
  if (!which || which === 'xlsx') out.push({ path: DIR_LEAD + base + ' - Scorecard.xlsx', blob: await xlsxLeader(o) });
  if (!which || which === 'pptx') out.push({ path: DIR_LEAD + base + ' - Deck.pptx', blob: await pptxLeader(o) });
  if (!which || which === 'docx') out.push({ path: DIR_LEAD + base + ' - Executive brief.docx', blob: await docxLeader(o) });
  return out;
}
{
  const _bfL = buildFile;
  buildFile = async function (what, d) {
    if (what === 'lead-xlsx' || what === 'lead-pptx' || what === 'lead-docx') return leaderFiles(what.slice(5), d);
    if (what === 'lead-all') return leaderFiles('', d);
    return _bfL(what, d);
  };
  const _tfL = teamFiles;
  teamFiles = async function () { const out = await _tfL(); if (ldHasContent()) out.push(...await leaderFiles('', {})); return out; };
  const _zn = zipNameFor;
  zipNameFor = function (what, d) { if (what === 'lead-all') return safeName('Leadership pack ' + ldPeriod() + ' ' + todayISO()) + '.zip'; return _zn(what, d); };
}

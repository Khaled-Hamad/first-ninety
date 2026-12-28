/* =====================================================================
   Reports (v3.2): business, people & wellbeing, 360 feedback, growth &
   skills and a manager-only view — plus a Report tab for each person.
   ===================================================================== */
const RPT_TABS = [['business', 'Business', 'trend'], ['people', 'People & wellbeing', 'people'], ['feedback', '360 feedback', 'chat'], ['growth', 'Growth & skills', 'target'], ['private', 'Manager-only', 'lock']];
const RPT_SORTS = [['attention', 'Needs attention first'], ['name', 'Name'], ['pulse', 'Pulse, lowest first'], ['fb', '360 average, lowest first'], ['idp', 'IDP progress, lowest first']];
const RPT_VIEWS = {};
function groupsOf() { return Array.from(new Set(S.engineers.filter(e => e.status !== 'Moved on').map(e => String(e.group || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)); }
function inGroup(e, g) { return !g || String(e.group || '').trim() === g; }
function sortPeople(eng, how) {
  const by = {
    name: (a, b) => a.name.localeCompare(b.name),
    attention: null,
    pulse: (a, b) => ((pulseOf(a) || { score: 999 }).score - (pulseOf(b) || { score: 999 }).score) || a.name.localeCompare(b.name),
    fb: (a, b) => ((fbPerson(a).overall == null ? 99 : fbPerson(a).overall) - (fbPerson(b).overall == null ? 99 : fbPerson(b).overall)) || a.name.localeCompare(b.name),
    idp: (a, b) => ((idpProgress(a) == null ? 999 : idpProgress(a)) - (idpProgress(b) == null ? 999 : idpProgress(b))) || a.name.localeCompare(b.name)
  };
  if (how === 'attention' || !by[how]) { const sc = new Map(eng.map(e => [e.id, attentionScore(e)])); return eng.slice().sort((a, b) => sc.get(b.id) - sc.get(a.id) || a.name.localeCompare(b.name)); }
  return eng.slice().sort(by[how]);
}
function rptPeople() { return sortPeople(activeEngineers().filter(e => inGroup(e, UI.rptGroup || '')), UI.rptSort || 'attention'); }

VIEWS.reports = function () {
  const tab = RPT_TABS.some(t => t[0] === UI.route.tab) ? UI.route.tab : 'business';
  UI.route.tab = tab;
  const all = activeEngineers();
  if (!all.length) return { title: 'Reports', sub: esc(S.settings.teamName), html: setupHTML() };
  const eng = rptPeople();
  const groups = groupsOf();
  const tabs = '<nav class="tabs rpt-tabs" aria-label="Report sections">' + RPT_TABS.map(t => '<button type="button" class="tab' + (tab === t[0] ? ' on' : '') + (t[0] === 'private' ? ' tab-private' : '') + '" data-act="rpt-tab" data-tab="' + t[0] + '"' + (tab === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[2]) + esc(tx(t[1])) + '</button>').join('') + '</nav>';
  const bar = '<div class="rpt-bar">' +
    (groups.length ? '<label class="rpt-f"><span>Group</span><select data-act-change="rpt-group" aria-label="Group">' + '<option value="">All groups (' + all.length + ')</option>' + groups.map(g => '<option value="' + esc(g) + '"' + (UI.rptGroup === g ? ' selected' : '') + '>' + esc(g) + ' (' + all.filter(e => inGroup(e, g)).length + ')</option>').join('') + '</select></label>' : '') +
    '<div class="rpt-f"><span>Weeks</span>' + segHTML('rptWeeks', [[8, '8'], [12, '12'], [26, '26']], rptRange(), 'Weeks shown') + '</div>' +
    (tab !== 'business' ? '<label class="rpt-f"><span>Order people</span><select data-act-change="rpt-sort" aria-label="Order people">' + RPT_SORTS.map(o => '<option value="' + o[0] + '"' + ((UI.rptSort || 'attention') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>' : '') +
    '<span class="rpt-sp"></span><span class="muted small rpt-n">' + plural(eng.length, 'person', 'people') + (UI.rptGroup ? ' in ' + esc(UI.rptGroup) : '') + '</span>' +
    '<button type="button" class="btn" data-act="menu" data-menu="rpt-export" aria-haspopup="true">' + icon('file') + 'Export reports ' + icon('down') + '</button></div>';
  let body;
  try { body = RPT_VIEWS[tab](eng); } catch (err) { console.error(err); body = '<div class="card"><p>This report could not be drawn: ' + esc(err.message) + '</p></div>'; }
  return { title: 'Reports', sub: esc(S.settings.teamName) + ' · ' + esc(fmtDate(todayISO())) + ' · ' + esc(curPeriod()), html: tabs + bar + '<div class="rpt">' + body + '</div>' };
};
function rptExportMenu() {
  return [
    { head: 'Excel' }, { l: 'Team workbook with dashboard and heat maps', ft: 'xlsx', a: 'data-act="export" data-what="team-xlsx"' },
    { head: 'PowerPoint' }, { l: 'Team insights deck — charts, heat maps, people cards', ft: 'pptx', a: 'data-act="export" data-what="team-insights"' },
    { head: 'Word' }, { l: 'Team insights report', ft: 'docx', a: 'data-act="export" data-what="team-insights-doc"' },
    { sep: true }, { l: 'Manager-only tracker with the talent grid', ft: 'xlsx', a: 'data-act="export" data-what="conf-xlsx"' }
  ];
}
function weekCols(weeks) { return weeks.map(ws => ({ l: fmtShort(ws), t: 'Week of ' + fmtDate(ws) })); }
function cellTitle(e, c, measure) {
  if (c.na) return firstName(e.name) + ' · week of ' + fmtDate(c.ws) + ': before they joined';
  if (!c.held) return firstName(e.name) + ' · week of ' + fmtDate(c.ws) + ': ' + (c.open ? 'weekly 1:1 still to hold' : 'no weekly 1:1');
  return firstName(e.name) + ' · week of ' + fmtDate(c.ws) + ': ' + [c.pulse != null ? (S.settings.pulseLabel || 'Pulse') + ' ' + c.pulse : '', c.energy ? 'energy ' + c.energy : '', c.fatigue ? 'fatigue ' + c.fatigue : ''].filter(Boolean).join(' · ');
}
function chip(t, tn) { return '<span class="pill ' + (tn || 'muted') + '">' + esc(t) + '</span>'; }

/* ---------------- Business ---------------- */
RPT_VIEWS.business = function (eng) {
  const ser = wrapSeries(rptRange());
  const labels = ser.map(w => fmtShort(w.ws));
  const navTo = id => ['sla', 'aging', 'reopen', 'hyg', 'road'].indexOf(id) >= 0 ? 'data-act="nav" data-view="wrapup"' : id === 'life' ? 'data-act="nav" data-view="lifecycle"' : id === 'upward' ? 'data-act="nav" data-view="upward"' : 'data-act="nav" data-view="exec"';
  const tiles = tilesHTML(bizTiles8(eng).map(t => Object.assign(t, { act: t.id === 'score' ? 'data-act="rpt-tab" data-tab="people"' : navTo(t.id) })));
  const c1 = chartCard('Service quality', svgLine({ w: CW.third, h: 230, labels, series: [{ name: '7-day SLA', values: ser.map(w => w.sla) }, { name: 'Ticket hygiene', values: ser.map(w => w.hyg) }], fmt: v => round1(v) + '%', ceil: 100, title: 'SLA and ticket hygiene by week', empty: 'Add SLA figures in the weekly wrap-up.' }), { icon: 'trend', meta: '% by week' });
  const c2 = chartCard('Aging backlog over 5 days', svgColumns({ w: CW.third, h: 230, labels, series: [{ name: 'Aging cases', values: ser.map(w => w.aging) }], title: 'Aging backlog by week', empty: 'Add the aging backlog in the weekly wrap-up.' }), { icon: 'cal', meta: 'cases' });
  const c3 = chartCard('Reopen rate', svgLine({ w: CW.third, h: 230, labels, series: [{ name: 'Reopen rate', values: ser.map(w => w.reopen), color: 'var(--ch2)' }], fmt: v => round1(v) + '%', floor: 0, area: true, title: 'Reopen rate by week', empty: 'Add the reopen rate in the weekly wrap-up.' }), { icon: 'reset', meta: '% · lower is better' });
  const hm = heatTableHTML({
    corner: 'Measure', cols: ser.map(w => ({ l: fmtShort(w.ws), t: 'Week of ' + fmtDate(w.ws) })),
    rows: ser.length ? BIZ_METRICS.map(m => { const vals = ser.map(w => w[m.k]); return { head: '<span class="hm-lbl">' + esc(m.l) + '</span><span class="hm-sub">' + (m.better === 'lower' ? 'lower is better' : 'higher is better') + '</span>', cells: vals.map((v, i) => ({ b: binRel(v, vals, m.better), v: v == null ? '' : fmtMetric(v, m.unit), t: m.l + ' · week of ' + fmtDate(ser[i].ws) + ': ' + fmtMetric(v, m.unit) })) }; }) : [],
    legend: 'rel', empty: 'Add SLA, backlog, reopen and hygiene figures in the weekly wrap-up to see the weekly heat map.'
  });
  const up = bizUpdates();
  const ucard = (t, i, list, tn, empty) => '<article class="up-card t-' + tn + '"><header>' + icon(i) + '<h4>' + esc(t) + '</h4><span class="cnt">' + list.length + '</span></header>' + (list.length ? '<ul>' + list.map(x => '<li><span class="u-t">' + esc(x.t) + '</span>' + (x.s ? '<span class="u-s">' + esc(x.s) + '</span>' : '') + '</li>').join('') + '</ul>' : '<p class="muted small">' + esc(empty) + '</p>') + '</article>';
  const updates = '<section class="card"><header class="sec-head"><h3>' + icon('up') + 'Business updates</h3><span class="muted small">' + (up.since ? 'from the latest upward 1:1s, since ' + esc(fmtShort(up.since)) : 'log an upward 1:1 to fill these cards') + '</span></header><div class="up-cards">' +
    ucard('Wins & metrics', 'star', up.wins, 'good', 'No wins logged in upward 1:1s yet.') + ucard('Risks & escalations', 'warn', up.risks, 'bad', 'No risks logged.') +
    ucard('Decisions & air cover', 'check', up.asks, 'watch', 'No decisions or asks logged.') + ucard('Commercial & stakeholder signals', 'bolt', up.signals, 'info', 'No signals logged.') + '</div>' +
    (up.priority ? '<div class="prio">' + icon('target') + '<span><b>Next week’s top priority</b> ' + esc(up.priority) + '</span></div>' : '') + '</section>';
  const road = S.manager.roadmap.filter(r => r.name);
  const roadHTML = barsHTML(road.map(r => { const p = Math.max(0, Math.min(100, num(r.pct) || 0)); const late = r.due && r.due < todayISO() && p < 100; return { label: r.name, pct: p, text: p + '%', sub: [r.owner, r.due ? (late ? 'overdue since ' : 'due ') + fmtShort(r.due) : ''].filter(Boolean).join(' · '), tone: p >= 100 ? 'good' : late ? 'bad' : '' }; }), { empty: 'Add roadmap milestones in the weekly wrap-up.' });
  const pp = phaseProgress();
  const LEG3 = [{ name: 'Done', color: 'var(--ch-good)' }, { name: 'Overdue', color: 'var(--ch-bad)' }, { name: 'Still to come', color: 'var(--ch-muted)' }];
  const life = svgStack({ w: CW.half, rows: pp.map(x => ({ label: x.p.q + ' · ' + tx(x.p.name), parts: [{ name: 'Done', v: x.done, color: 'var(--ch-good)' }, { name: 'Overdue', v: x.late, color: 'var(--ch-bad)' }, { name: 'Still to come', v: x.n - x.done - x.late, color: 'var(--ch-muted)', ink: 'var(--fg)' }] })), legend: LEG3, title: 'Lifecycle steps by phase' });
  const per = curPeriod();
  const mm = metricMix(eng, per);
  const sc = svgStack({ w: CW.wide, labelW: CW.wide < 600 ? 150 : 320, rows: mm.map(x => ({ label: x.m.name, parts: [{ name: 'On track', v: x.d['On track'], color: 'var(--ch-good)' }, { name: 'Watch', v: x.d.Watch, color: 'var(--ch-watch)' }, { name: 'Off track', v: x.d['Off track'], color: 'var(--ch-bad)' }] })), empty: 'No scorecard results for ' + per + ' yet.', title: 'Scorecard status by metric' });
  return tiles + '<div class="ch-grid three">' + c1 + c2 + c3 + '</div>' +
    chartCard('Weekly quality heat map', hm, { icon: 'dashboard', wide: true, meta: 'each row is coloured against its own weeks' }) + updates +
    '<div class="ch-grid two">' + chartCard('Roadmap milestones', roadHTML, { icon: 'lifecycle', meta: plural(road.length, 'milestone') }) + chartCard('Lifecycle plan by phase', life, { icon: 'lifecycle', meta: 'Day ' + lifeDay() + ' of 365' }) + '</div>' +
    chartCard('Scorecard by metric · ' + per, sc, { icon: 'target', wide: true, meta: plural(eng.length, 'person', 'people') + ' · baseline month excluded' });
};

/* ---------------- People & wellbeing ---------------- */
RPT_VIEWS.people = function (eng) {
  const weeks = rptWeeks(rptRange());
  const tiles = tilesHTML(teamTiles(eng, weeks).filter(t => ['people', 'cadence', 'pulse', 'heavy', 'actions', 'score'].indexOf(t.id) >= 0));
  const grid = weekGrid(eng, weeks); const ser = teamWeekSeries(grid, weeks);
  const labels = weeks.map(fmtShort);
  const measure = ['pulse', 'energy', 'fatigue', 'held'].indexOf(UI.rptMeasure) >= 0 ? UI.rptMeasure : 'pulse';
  const msel = segHTML('rptMeasure', [['pulse', S.settings.pulseLabel || 'Pulse'], ['energy', 'Energy'], ['fatigue', 'Fatigue'], ['held', '1:1 held']], measure, 'Measure shown');
  const tailOf = r => { const c = r.cells.filter(x => !x.na); if (measure === 'held') { const h = c.filter(x => x.held).length, ex = c.filter(x => x.held || !x.open).length; return ex ? Math.round(h / ex * 100) + '%' : '—'; } if (measure === 'pulse') { const v = c.map(x => x.pulse).filter(x => x != null); return v.length ? String(Math.round(avg(v))) : '—'; } const k = measure === 'energy' ? 'Heavy' : 'High'; const n = c.filter(x => (measure === 'energy' ? x.energy : x.fatigue) === k).length; return n ? n + '×' : '—'; };
  const hm = heatTableHTML({ corner: tx('Engineer'), cols: weekCols(weeks), rows: grid.map(r => ({ head: whoCell(r.e), cells: r.cells.map(c => ({ b: cellBin(c, measure), v: cellText(c, measure), t: cellTitle(r.e, c) })), tail: [esc(tailOf(r))] })), tail: [measure === 'held' ? 'Held' : measure === 'pulse' ? 'Avg' : measure === 'energy' ? 'Heavy' : 'High'], legend: measure, compact: true, tall: true });
  const trend = svgLine({ w: CW.half, h: 240, labels, series: [{ name: 'Team ' + (S.settings.pulseLabel || 'pulse').toLowerCase(), values: ser.map(w => w.pulse) }], min: 0, max: 100, area: true, target: 70, targetLabel: 'healthy 70+', title: 'Team pulse by week' });
  const energy = svgColumns({ w: CW.half, h: 240, labels, series: [{ name: 'Light', values: ser.map(w => w.light), color: 'var(--ch-light)' }, { name: 'Balanced', values: ser.map(w => w.balanced), color: 'var(--ch1)' }, { name: 'Heavy', values: ser.map(w => w.heavy), color: 'var(--ch2)' }], stacked: true, title: 'Energy mix by week' });
  const cad = heatTableHTML({ corner: tx('Engineer'), cols: CADENCE_COLS.map(c => ({ l: c[1] })), rows: eng.map(e => { const r = cadenceRow(e); return { head: whoCell(e), cells: r.cells.map((c, i) => ({ b: binState(c.state), v: c.state === 'ok' ? '✓' : c.state === 'due' ? 'Due' : c.state === 'over' ? 'Late' : '–', t: CADENCE_COLS[i][1] + ': ' + c.label })) }; }), legend: 'state', tall: true, wideCells: true });
  const per = curPeriod();
  const sg = scoreGrid(eng, per);
  const scm = heatTableHTML({ corner: tx('Engineer'), cols: S.settings.metrics.map(m => ({ l: m.name, t: m.name + ' · ' + (m.better === 'lower' ? 'lower is better' : 'higher is better') })), rows: sg.map(r => ({ head: whoCell(r.e), cells: r.cells.map(c => ({ b: binScore(c), v: scoreLabel(c), t: scoreTitle(c) })) })), legend: 'pct', tall: true, wideCells: true, empty: 'Add role scorecard metrics in Settings.' });
  const cal = svgCalendar({ weeks: calendarWeeks(26), counts: activityDays(eng, true), title: 'Records logged per day' });
  return tiles +
    chartCard('Wellbeing heat map', hm, { icon: 'dashboard', wide: true, tools: msel, note: 'One row per person, one column per week, from the weekly 1:1: pulse (0–100), energy (Light, Balanced, Heavy) and fatigue. Click a name to open their report.' }) +
    '<div class="ch-grid two">' + chartCard('Team pulse trend', trend, { icon: 'trend', meta: 'average of weekly 1:1 pulses' }) + chartCard('Energy mix by week', energy, { icon: 'bolt', meta: 'people per energy level' }) + '</div>' +
    chartCard('Cadence heat map', cad, { icon: 'chat', wide: true, meta: 'weekly, monthly and quarterly 1:1s, discovery, IDP, 360 and evidence audit' }) +
    chartCard('Scorecard heat map · ' + per, scm, { icon: 'target', wide: true, meta: 'actual result in each cell · colour is the status against target' }) +
    '<div class="ch-grid two">' + chartCard('Activity calendar', '<div class="cal-wrap">' + cal + '</div>', { icon: 'cal', meta: '1:1s, wins, 360s, reviews, upward 1:1s, wrap-ups' }) + chartCard('Open work by person', openWork(eng), { icon: 'check', meta: eng.length > 10 ? 'the 10 with the most open items' : 'actions and blockers' }) + '</div>' +
    peopleCardsHTML(eng);
};
function openWorkRows(eng) {
  const t = todayISO();
  return eng.map(e => { const oa = openActions(e); const od = oa.filter(x => x.a.due && x.a.due < t).length; const bl = openBlockers(e).filter(x => x.b.needsMe === 'Yes').length; return { e, open: oa.length - od, od, bl, tot: oa.length + bl }; })
    .filter(r => r.tot).sort((a, b) => b.tot - a.tot || a.e.name.localeCompare(b.e.name)).slice(0, 10);
}
function openWork(eng, P) {
  P = P || PAL_APP;
  return svgStack({ pal: P, w: P.file ? 900 : CW.half, abs: true, rowH: 26, labelW: 170, rows: openWorkRows(eng).map(r => ({ label: r.e.name, parts: [{ name: 'Open actions', v: r.open, color: P.s[0] }, { name: 'Overdue', v: r.od, color: P.bad }, { name: 'Blockers needing you', v: r.bl, color: P.watch }] })), legend: [{ name: 'Open actions', color: P.s[0] }, { name: 'Overdue', color: P.bad }, { name: 'Blockers needing you', color: P.watch }], empty: 'No open actions or blockers.', title: 'Open work by person' });
}
function personCardHTML(pc) {
  const e = pc.e; const scN = pc.sc['On track'] + pc.sc.Watch + pc.sc['Off track'];
  const pt = pc.pulse == null ? '' : pulseTone(pc.pulse);
  return '<article class="p-card"><header><span class="avatar" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span><div class="pc-id"><button type="button" class="link-btn strong" data-act="eng" data-id="' + e.id + '" data-tab="report">' + esc(e.name) + '</button>' +
    '<div class="muted small">' + esc([e.title, [tierName(e.tier), e.targetTier ? '→ ' + tierName(e.targetTier) : ''].filter(Boolean).join(' ')].filter(Boolean).join(' · ')) + '</div></div>' +
    (pc.flags.length ? '<span class="pc-badge t-' + pc.flags[0].tone + '" title="' + esc(pc.flags.map(f => f.t).join(' · ')) + '">' + pc.flags.length + '</span>' : '<span class="pc-badge t-good" title="Nothing needs attention">' + icon('check') + '</span>') + '</header>' +
    '<div class="pc-pulse"><div class="pc-pv"><span class="pc-k">' + esc(S.settings.pulseLabel || 'Pulse') + '</span><b class="t-' + (pt || 'none') + '">' + (pc.pulse == null ? '—' : pc.pulse) + '</b></div>' + svgSpark(pc.spark, { tone: pt, w: 120, h: 32 }) + '</div>' +
    '<div class="pc-strip"><span class="pc-k">Energy · last ' + pc.row.cells.length + ' weeks</span>' + stripHTML(pc.row.cells.map(c => ({ b: c.held ? binEnergy(c.energy) : 'na', t: 'Week of ' + fmtShort(c.ws) + ': ' + (c.held ? (c.energy || 'held') : c.na ? 'before they joined' : 'no weekly 1:1') }))) + '</div>' +
    '<div class="pc-stats"><div><b>' + (scN ? pc.sc['On track'] + '<small>/' + scN + '</small>' : '—') + '</b><span>on track</span></div><div><b>' + (pc.fb.overall == null ? '—' : pc.fb.overall.toFixed(1)) + '</b><span>360 avg</span></div><div><b>' + (pc.ip == null ? '—' : Math.round(pc.ip) + '%') + '</b><span>IDP</span></div><div><b class="' + (pc.od ? 'bad-text' : '') + '">' + pc.oa + '</b><span>open actions</span></div></div>' +
    (pc.flags.length ? '<ul class="pc-flags">' + pc.flags.slice(0, 3).map(f => '<li class="t-' + f.tone + '">' + esc(f.t) + '</li>').join('') + '</ul>' : '<p class="pc-calm">' + icon('check') + 'Nothing needs attention</p>') +
    '<footer>' + (pc.readiness ? pill(pc.readiness) : '<span class="muted small">' + (e.targetTier ? 'Readiness not assessed' : 'No promotion target') + '</span>') + '<span class="muted small">' + plural(pc.wins90, 'win') + ' · 90 days</span></footer></article>';
}
function peopleCardsHTML(eng) {
  const lim = Math.max(12, Number(UI.cardsN) || 12);
  const list = eng.map(e => personCard(e));
  const sortL = (RPT_SORTS.find(s => s[0] === (UI.rptSort || 'attention')) || RPT_SORTS[0])[1].toLowerCase();
  return '<section class="card"><header class="sec-head"><h3>' + icon('people') + 'People cards</h3><span class="muted small">' + plural(list.length, 'person', 'people') + ' · ' + esc(sortL) + '</span></header>' +
    '<div class="p-cards">' + list.slice(0, lim).map(personCardHTML).join('') + '</div>' +
    (list.length > lim ? '<div class="more-row"><button type="button" class="btn" data-act="rpt-more">Show ' + Math.min(12, list.length - lim) + ' more</button><span class="muted small">' + lim + ' of ' + list.length + ' shown</span></div>' : '') + '</section>';
}

/* ---------------- 360 feedback ---------------- */
RPT_VIEWS.feedback = function (eng) {
  const fb = fbTeam(eng);
  const persp = fbPersp('eng'); const allP0 = S.settings.perspectives.eng || [];
  const usedP = new Set(); eng.forEach(e => (e.cycles || []).forEach(c => (c.responses || []).forEach(r => usedP.add(r.persp))));
  const allP = allP0.filter(p => (p.dims && p.dims.length) || usedP.has(p.id));
  const open = eng.filter(e => /collect|plan/i.test(fbStage(e))).length;
  const cm = eng.map(e => ({ e, c: commitmentsOf(e) })).filter(x => x.c);
  const cTot = cm.reduce((t, x) => t + (x.c.synth.c1 ? 1 : 0) + (x.c.synth.c2 ? 1 : 0), 0), cDone = cm.reduce((t, x) => t + (x.c.synth.c1status === 'Done' ? 1 : 0) + (x.c.synth.c2status === 'Done' ? 1 : 0), 0);
  const low = fb.team.filter(x => x.avg != null).sort((a, b) => a.avg - b.avg)[0], high = fb.team.filter(x => x.avg != null).sort((a, b) => b.avg - a.avg)[0];
  const tiles = tilesHTML([
    { label: '360 average', value: fb.overall == null ? '—' : fb.overall.toFixed(1), sub: 'out of 5 · latest rated cycle each', icon: 'people', tone: fb.overall == null ? '' : fb.overall >= 4 ? 'good' : fb.overall >= 3.5 ? '' : 'watch' },
    { label: 'Responses', value: String(fb.responses), sub: 'in the latest cycles', icon: 'chat' },
    { label: 'People rated', value: fb.rated + '/' + eng.length, sub: open ? open + ' cycles planned or collecting' : 'no open cycles', icon: 'check' },
    { label: 'Commitments done', value: cTot ? cDone + '/' + cTot : '—', sub: '2 Keep + 2 Commit per cycle', icon: 'target' },
    { label: 'Strongest dimension', value: high ? high.avg.toFixed(1) : '—', sub: high ? high.dim : 'no ratings yet', icon: 'star', tone: high ? 'good' : '' },
    { label: 'Lowest dimension', value: low ? low.avg.toFixed(1) : '—', sub: low ? low.dim : 'no ratings yet', icon: 'warn', tone: low && low.avg < 3.5 ? 'watch' : '' }
  ]);
  const hmA = heatTableHTML({ corner: tx('Engineer'), cols: persp.map(p => ({ l: p.name, t: p.name + ': ' + p.dims.join(', ') })).concat([{ l: 'Overall' }]),
    rows: fb.rows.map(r => ({ head: whoCell(r.e, 'feedback'), cells: r.persp.map(x => ({ b: binRating(x.avg), v: x.avg == null ? '' : x.avg.toFixed(1), t: r.e.name + ' · ' + x.p.name + ': ' + (x.avg == null ? 'no ratings' : x.avg.toFixed(2) + ' from ' + plural(x.n, 'response')) })).concat([{ b: binRating(r.overall), v: r.overall == null ? '' : r.overall.toFixed(1), t: 'Overall ' + (r.overall == null ? '—' : r.overall.toFixed(2)) }]), tail: [r.latest ? chip(r.latest.status || 'Planned', fbStageBin(r.latest.status) === 'dv4' ? 'good' : 'muted') : '<span class="muted small">no cycle</span>'] })),
    tail: ['Cycle'], legend: 'rating', tall: true, wideCells: true });
  const maxN = Math.max(1, ...fb.rows.map(r => Math.max(0, ...r.cover.map(c => c.n))));
  const hmB = heatTableHTML({ corner: tx('Engineer'), cols: allP.map(p => ({ l: p.name })), rows: fb.rows.map(r => ({ head: whoCell(r.e, 'feedback'), cells: allP.map(p => { const c = r.cover.find(x => x.p.id === p.id); const n = c ? c.n : 0; return { b: n ? binCount(n, maxN) : (r.latest ? 'dv2' : 'na'), v: r.latest ? String(n) : '', t: r.e.name + ' · ' + p.name + ': ' + (r.latest ? plural(n, 'response') : 'no cycle yet') }; }) })), legend: [['dv2', 'Missing in an open cycle'], ['sq1', 'Some'], ['sq5', 'Most'], ['na', 'No cycle']], tall: true, wideCells: true });
  const hmC = heatTableHTML({ corner: 'Dimension', cols: ['1', '2', '3', '4', '5'].map(n => ({ l: n, t: 'Rated ' + n })), rows: fb.team.map(x => { const mx = Math.max(1, ...x.dist); return { head: '<span class="hm-lbl">' + esc(x.dim) + '</span><span class="hm-sub">' + esc(x.p.name) + '</span>', cells: x.dist.map((n, i) => ({ b: binCount(n, mx), v: n ? String(n) : '', t: x.dim + ': ' + plural(n, 'rating') + ' of ' + (i + 1) })), tail: [x.avg == null ? '—' : '<b>' + x.avg.toFixed(1) + '</b>'] }; }), tail: ['Avg'], legend: [['sq0', 'No ratings'], ['sq1', 'Few'], ['sq3', 'Some'], ['sq5', 'Most ratings']], wideCells: true, empty: 'Add 360 dimensions in Settings.' });
  const bars = svgHBars({ w: CW.half, items: fb.team.filter(x => x.avg != null).map(x => ({ label: x.dim, value: x.avg, text: x.avg.toFixed(1), color: x.avg >= 4 ? 'var(--ch-good)' : x.avg >= 3.5 ? 'var(--ch1)' : 'var(--ch-watch)' })), max: 5, title: 'Team average by dimension', empty: 'No ratings yet.' });
  const mix = {}; fb.rows.forEach(r => { if (r.latest) (r.latest.responses || []).forEach(q => { const p = allP.find(x => x.id === q.persp); const k = p ? p.name : 'Other'; mix[k] = (mix[k] || 0) + 1; }); });
  const donut = svgDonut({ w: 420, h: 190, parts: Object.keys(mix).map((k, i) => ({ label: k, value: mix[k], color: PAL_APP.s[i % 6] })), center: String(fb.responses), centerSub: 'responses', title: 'Responses by perspective' });
  const ccards = cm.length ? '<div class="c-cards">' + cm.map(x => { const s = x.c.synth; const st = (v, d) => v ? '<li><span>' + esc(v) + '</span>' + (d ? pill(d) : '') + '</li>' : ''; return '<article class="c-card"><header>' + whoCell(x.e, 'feedback') + '<span class="muted small">' + esc(x.c.type + ' · ' + (x.c.period || '')) + '</span></header><div class="c-sec"><span class="pc-k">Keep</span><ul>' + st(s.keep1) + st(s.keep2) + '</ul></div><div class="c-sec"><span class="pc-k">Commit</span><ul>' + st(s.c1, s.c1status || 'Not started') + st(s.c2, s.c2status || 'Not started') + '</ul></div></article>'; }).join('') + '</div>' : '<div class="ch-empty">No synthesized cycles yet — the 2 Keep + 2 Commit cards appear once a cycle is synthesized.</div>';
  const mine = myFb();
  const myRows = mine ? mine.rows.map(r => '<tr><th scope="row"><span class="hm-lbl">' + esc(r.p.name) + '</span></th>' + r.dims.map(d => '<td class="hm-c hm-' + binRating(d && d.avg) + '" title="' + esc((d ? d.dim : '') + ': ' + (d && d.avg != null ? d.avg.toFixed(2) + ' from ' + plural(d.n, 'response') : 'no ratings')) + '"><span class="hm-dim">' + esc(d ? d.dim : '') + '</span><b>' + (d && d.avg != null ? d.avg.toFixed(1) : '—') + '</b></td>').join('') + '</tr>').join('') : '';
  const myHTML = mine ? '<div class="hm-wrap"><table class="hm hm-labels"><tbody>' + myRows + '</tbody></table></div>' + legendHTML('rating') : '<div class="ch-empty">No ratings about you yet — open a 360 in My README & 360.</div>';
  return tiles +
    chartCard('360 heat map by perspective', hmA, { icon: 'dashboard', wide: true, meta: 'average rating per perspective, latest rated cycle', note: 'Peers and partners, customers and stakeholders, and your own manager calibration — the same perspectives you use in each person’s 360.' }) +
    '<div class="ch-grid two">' + chartCard('Team average by dimension', bars, { icon: 'trend', meta: 'out of 5' }) + chartCard('Responses by perspective', donut, { icon: 'chat', meta: 'latest cycle per person' }) + '</div>' +
    chartCard('Rating distribution heat map', hmC, { icon: 'dashboard', wide: true, meta: 'how many ratings of 1 to 5 each dimension received' }) +
    chartCard('Response coverage heat map', hmB, { icon: 'people', wide: true, meta: 'responses per perspective in each person’s latest cycle' }) +
    chartCard('Keep and commit cards', ccards, { icon: 'check', wide: true, meta: 'tracked in monthly 1:1s' }) +
    chartCard('Feedback about you', myHTML, { icon: 'readme', wide: true, meta: mine ? esc(mine.cy.type + ' · ' + (mine.cy.period || '')) : '' });
};

/* ---------------- Growth & skills ---------------- */
RPT_VIEWS.growth = function (eng) {
  const ips = eng.map(e => ({ e, ip: idpProgress(e) }));
  const cands = eng.filter(e => e.targetTier);
  const ready = cands.filter(e => /ready/i.test(readinessOf(e) || '')).length;
  const evid = eng.reduce((t, e) => t + e.impact.filter(i => i.criterion).length, 0);
  const certs = []; eng.forEach(e => (e.idp.certs || []).forEach(c => { if (c.name) certs.push(c); }));
  const sp = spofSkills();
  const tiles = tilesHTML([
    { label: 'IDP progress', value: ips.some(x => x.ip != null) ? Math.round(avg(ips.map(x => x.ip).filter(v => v != null))) + '%' : '—', sub: eng.filter(e => e.idp.finalized).length + ' of ' + eng.length + ' IDPs finalized', icon: 'target' },
    { label: 'Promotion track', value: String(cands.length), sub: ready ? ready + ' ready next cycle or now' : 'none ready yet', icon: 'trend' },
    { label: 'Evidence linked', value: String(evid), sub: 'wins linked to rubric criteria', icon: 'star' },
    { label: 'Certifications', value: certs.filter(c => c.status === 'Passed').length + '/' + certs.length, sub: 'passed of planned', icon: 'check' },
    { label: 'Skill matrix filled', value: Math.round(matrixFill() * 100) + '%', sub: plural(S.settings.skills.length, 'skill') + ' × ' + plural(activeEngineers().length, 'person', 'people'), icon: 'matrix' },
    { label: 'Single points of failure', value: String(sp.length), sub: sp.length ? sp.map(k => k.name).slice(0, 2).join(', ') + (sp.length > 2 ? '…' : '') : 'every skill covered', tone: sp.length ? 'watch' : 'good', icon: 'warn' }
  ]);
  const idpBars = barsHTML(ips.slice().sort((a, b) => (a.ip == null ? -1 : a.ip) - (b.ip == null ? -1 : b.ip)).map(x => ({ head: whoCell(x.e, 'idp'), pct: x.ip || 0, text: x.ip == null ? '—' : Math.round(x.ip) + '%', sub: (x.e.idp.goals || []).filter(g => g.title).length + ' goals' + (x.e.idp.finalized ? '' : ' · not finalized'), tone: x.ip == null ? '' : x.ip >= 60 ? 'good' : x.ip >= 30 ? '' : 'watch' })), { empty: 'No development goals yet.' });
  const rg = rubricRows(eng);
  const rubricHTML = rg.length ? rg.map(g => '<h4 class="hm-h">' + esc(tx('Target tier')) + ': ' + esc(g.t.name) + ' · ' + plural(g.rows.length, 'person', 'people') + '</h4>' + heatTableHTML({ corner: tx('Engineer'), cols: g.t.rubric.map((c, i) => ({ l: 'C' + (i + 1), t: c.text })), rows: g.rows.map(r => ({ head: whoCell(r.e, 'impact'), cells: r.cells.map((c, i) => ({ b: binRubric(c.status), v: c.ev ? String(c.ev) : '', t: 'C' + (i + 1) + ' · ' + c.c.text + ' — ' + (c.status || 'not assessed') + ' · ' + plural(c.ev, 'evidence entry', 'evidence entries') })), tail: [r.readiness ? pill(r.readiness) : '<span class="muted small">not assessed</span>'] })), tail: ['Readiness'] }) + '<ol class="crit-key">' + g.t.rubric.map(c => '<li>' + esc(c.text) + '</li>').join('') + '</ol>').join('') + legendHTML('rubric') + '<p class="ch-note">Colour is the latest quarterly check; the number is the evidence entries linked to that criterion.</p>' : '<div class="ch-empty">Set a target tier in a profile to track promotion readiness.</div>';
  const rm = readinessMix(eng);
  const donut = svgDonut({ w: 420, h: 190, parts: OPT.readiness.concat(['Not assessed']).filter(k => rm[k]).map((k, i) => ({ label: k, value: rm[k], color: ['var(--ch-bad)', 'var(--ch-watch)', 'var(--ch1)', 'var(--ch-good)', 'var(--ch-muted)'][OPT.readiness.concat(['Not assessed']).indexOf(k)] })), center: String(cands.length), centerSub: 'with a target', title: 'Promotion readiness', empty: 'No one on a promotion track.' });
  const sd = skillDist(activeEngineers());
  const n = activeEngineers().length;
  const sdHM = heatTableHTML({ corner: 'Skill', cols: [['0', 'Level 0 · none'], ['1', 'Level 1 · learning'], ['2', 'Level 2 · independent'], ['3', 'Level 3 · expert']].map(x => ({ l: x[0], t: x[1] })).concat([{ l: '?', t: 'Not rated' }, { l: 'Cover', t: 'People at level ' + S.settings.spofLevel + '+' }]),
    rows: sd.map(x => ({ head: '<span class="hm-lbl">' + esc(x.k.name) + '</span>' + (x.k.cat ? '<span class="hm-sub">' + esc(x.k.cat) + '</span>' : ''), cells: x.d.map((v, i) => ({ b: v ? 'l' + i : 'sq0', v: v ? String(v) : '', t: x.k.name + ': ' + plural(v, 'person', 'people') + ' at level ' + i })).concat([{ b: x.un ? 'nu' : 'sq0', v: x.un ? String(x.un) : '', t: plural(x.un, 'person', 'people') + ' not rated' }, { b: x.spof ? 'dv2' : 'dv4', v: x.cover + (x.spof ? ' !' : ''), t: x.spof ? 'Single point of failure' : 'Covered' }]) })),
    legend: [['l0', 'Level 0'], ['l1', 'Level 1'], ['l2', 'Level 2'], ['l3', 'Level 3'], ['dv2', 'Single point of failure'], ['dv4', 'Covered']], wideCells: true, empty: 'Add skills in Settings.' });
  const skHM = heatTableHTML({ corner: tx('Engineer'), cols: S.settings.skills.map(k => ({ l: k.name, t: k.name + (k.cat ? ' · ' + k.cat : '') })), rows: eng.map(e => ({ head: whoCell(e, 'skills'), cells: S.settings.skills.map(k => { const v = level(e, k.id); return { b: binLevel(v), v: v == null ? '' : String(v), t: e.name + ' · ' + k.name + ': ' + (v == null ? 'not rated' : 'level ' + v) }; }) })), legend: 'level', tall: true, compact: true, skillCols: true });
  const cats = impactCats(eng); const ig = impactGrid(eng, cats); const imax = Math.max(1, ...ig.map(r => Math.max(0, ...r.counts)));
  const imHM = heatTableHTML({ corner: tx('Engineer'), cols: cats.map(c => ({ l: c })), rows: ig.map(r => ({ head: whoCell(r.e, 'impact'), cells: r.counts.map((v, i) => ({ b: binCount(v, imax), v: v ? String(v) : '', t: r.e.name + ' · ' + cats[i] + ': ' + plural(v, 'win') })), tail: ['<b>' + r.total + '</b>'] })), tail: ['Total'], legend: 'count', tall: true, wideCells: true });
  const months = rptMonths(rptRange() >= 26 ? 12 : 6);
  const imM = impactMonths(eng, months);
  const ser = cats.map((c, i) => ({ name: c, values: months.map(k => eng.reduce((t, e) => t + e.impact.filter(x => x.category === c && String(x.date || '').slice(0, 7) === k).length, 0)), color: PAL_APP.s[i % 6] })).filter(s => s.values.some(v => v));
  const imCols = svgColumns({ w: CW.half, h: 260, labels: months.map(monthLabel), series: ser, stacked: true, title: 'Wins logged per month by category', empty: 'No wins logged in these months.' });
  const mmax = Math.max(1, ...imM.map(r => Math.max(0, ...r.counts)));
  const imMHM = heatTableHTML({ corner: tx('Engineer'), cols: months.map(k => ({ l: monthLabel(k) })), rows: imM.map(r => ({ head: whoCell(r.e, 'impact'), cells: r.counts.map((v, i) => ({ b: binCount(v, mmax), v: v ? String(v) : '', t: r.e.name + ' · ' + monthLabel(months[i]) + ': ' + plural(v, 'win') })) })), legend: 'count', tall: true, compact: true });
  return tiles +
    '<div class="ch-grid two">' + chartCard('Development plan progress', idpBars, { icon: 'target', meta: 'lowest first' }) + chartCard('Promotion readiness', donut, { icon: 'trend', meta: plural(cands.length, 'person', 'people') + ' with a target tier' }) + '</div>' +
    chartCard('Promotion rubric heat map', rubricHTML, { icon: 'dashboard', wide: true, meta: 'latest quarterly check against the next-tier rubric' }) +
    '<div class="ch-grid two">' + chartCard('Skill depth heat map', sdHM, { icon: 'matrix', meta: 'people at each level per skill' }) + chartCard('Wins per month', imCols, { icon: 'star', meta: 'stacked by category' }) + '</div>' +
    chartCard('Skill matrix heat map', skHM, { icon: 'matrix', wide: true, meta: '0 none · 1 learning · 2 independent · 3 expert' }) +
    chartCard('Impact heat map by category', imHM, { icon: 'star', wide: true, meta: 'wins logged per person and category' }) +
    chartCard('Impact heat map by month', imMHM, { icon: 'cal', wide: true, meta: 'wins logged per person and month' });
};

/* ---------------- Manager-only ---------------- */
RPT_VIEWS.private = function (eng) {
  if (UI.privacy) return '<section class="card lock-card">' + icon('lock') + '<h3>Hidden while screen-share safe mode is on</h3><p class="muted">Turn off screen-share safe mode to see flight risk, succession and calibration.</p><button type="button" class="btn" data-act="privacy">' + icon('eye') + 'Turn screen-share safe off</button></section>';
  const scale = (S.settings.ratingScale || []).slice();
  const cols = scale.concat(['Not set']); const rows = OPT.succession.concat(['Not set']);
  const cell = {}; eng.forEach(e => { const p = privOf(e.id); const c = scale.indexOf(p.rating) >= 0 ? p.rating : 'Not set'; const r = OPT.succession.indexOf(p.succReady) >= 0 ? p.succReady : 'Not set'; (cell[r + '|' + c] = cell[r + '|' + c] || []).push(e); });
  const mx = Math.max(1, ...Object.values(cell).map(a => a.length));
  const grid = '<div class="hm-wrap"><table class="hm talent"><thead><tr><th class="hm-corner">Succession ↓ · rating →</th>' + cols.map(c => '<th><span>' + esc(c) + '</span></th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr><th scope="row"><span class="hm-lbl">' + esc(r) + '</span></th>' + cols.map(c => { const a = cell[r + '|' + c] || []; return '<td class="hm-c hm-' + (a.length ? binCount(a.length, mx) : 'sq0') + '"><b>' + (a.length || '') + '</b>' + (a.length ? '<span class="tg-names">' + a.slice(0, 6).map(e => esc(firstName(e.name))).join(', ') + (a.length > 6 ? ' +' + (a.length - 6) : '') + '</span>' : '') + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>';
  const rbin = v => { const i = scale.indexOf(v); if (i < 0) return 'na'; const f = scale.length > 1 ? i / (scale.length - 1) : 0; return f <= 0.01 ? 'dv5' : f < 0.4 ? 'dv4' : f < 0.7 ? 'dv3' : 'dv2'; };
  const sbin = v => v === 'Ready now' ? 'dv5' : /1.2 years/.test(v || '') ? 'dv4' : v ? 'nu' : 'na';
  const fbin = v => v === 'High' ? 'dv1' : v === 'Medium' ? 'dv3' : v === 'Low' ? 'dv4' : 'na';
  const risk = heatTableHTML({ corner: tx('Engineer'), cols: [{ l: 'Flight risk' }, { l: 'Succession' }, { l: 'Rating' }, { l: 'Notes' }], rows: eng.map(e => { const p = privOf(e.id); return { head: whoCell(e, 'private'), cells: [{ b: fbin(p.flightRisk), v: p.flightRisk || '' }, { b: sbin(p.succReady), v: p.succReady || '' }, { b: rbin(p.rating), v: p.rating || '' }, { b: (p.log || []).length ? binCount(p.log.length, 6) : 'sq0', v: String((p.log || []).length) }] }; }), legend: 'flight', tall: true, wideCells: true });
  const hi = eng.filter(e => privOf(e.id).flightRisk === 'High').length, med = eng.filter(e => privOf(e.id).flightRisk === 'Medium').length;
  const tiles = tilesHTML([
    { label: 'High flight risk', value: String(hi), sub: med + ' medium', tone: hi ? 'bad' : 'good', icon: 'warn' },
    { label: 'Ready-now successors', value: String(eng.filter(e => privOf(e.id).succReady === 'Ready now').length), sub: eng.filter(e => /1.2 years/.test(privOf(e.id).succReady || '')).length + ' ready in 1–2 years', icon: 'trend' },
    { label: 'Ratings proposed', value: eng.filter(e => privOf(e.id).rating).length + '/' + eng.length, sub: 'calibration', icon: 'target' },
    { label: 'Private notes', value: String(eng.reduce((t, e) => t + (privOf(e.id).log || []).length, 0)), sub: 'retention, succession, wellbeing', icon: 'lock' }
  ]);
  return '<div class="conf-banner">' + icon('lock') + '<span><b>Manager-only.</b> This view never appears in shared files; it is exported only in the confidential tracker.</span></div>' + tiles +
    chartCard('Talent grid', grid + '<p class="ch-note">Calibration rating across, succession readiness down. Darker cells hold more people.</p>', { icon: 'dashboard', wide: true }) +
    chartCard('Retention heat map', risk, { icon: 'warn', wide: true, meta: 'flight risk, succession readiness, proposed rating and private notes' });
};

/* ---------------- one person: Report tab ---------------- */
ENG_TAB_VIEWS.report = function (e) {
  const weeks = rptWeeks(12);
  const tabOf = { held: 'sessions', pulse: 'sessions', heavy: 'sessions', actions: 'sessions', score: 'skills', fb: 'feedback', idp: 'idp', wins: 'impact' };
  const tiles = tilesHTML(personTiles(e, weeks).map(t => Object.assign(t, { act: 'data-act="go-tab" data-tab="' + (tabOf[t.id] || 'overview') + '"' })), 'four');
  const row = personWeekRow(e, weeks);
  const labels = weeks.map(fmtShort);
  const pulse = svgLine({ w: CW.half, h: 240, labels, series: [{ name: S.settings.pulseLabel || 'Pulse', values: row.cells.map(c => c.pulse) }], min: 0, max: 100, area: true, target: 70, targetLabel: 'healthy 70+', title: 'Pulse by week', empty: 'No pulse checks in the last 12 weeks.' });
  const strip = heatTableHTML({ corner: 'Week of', cols: weekCols(weeks), rows: [['held', '1:1 held'], ['pulse', S.settings.pulseLabel || 'Pulse'], ['energy', 'Energy'], ['fatigue', 'Fatigue']].map(x => ({ head: '<span class="hm-lbl">' + esc(x[1]) + '</span>', cells: row.cells.map(c => ({ b: cellBin(c, x[0]), v: cellText(c, x[0]), t: cellTitle(e, c) })) })), compact: true, narrow: true, legend: [['dv4', 'Held / healthy'], ['dv3', 'Watch'], ['dv1', 'Low / high fatigue'], ['enL', 'Light'], ['enB', 'Balanced'], ['enH', 'Heavy'], ['na', 'No 1:1']] });
  const ps = personScoreGrid(e);
  const scHM = heatTableHTML({ corner: 'Metric', cols: ps.periods.map(p => ({ l: p })), rows: ps.rows.map(r => ({ head: '<span class="hm-lbl">' + esc(r.m.name) + '</span><span class="hm-sub">target ' + esc(fmtMetric(metricTarget(r.m, e.tier), r.m.unit)) + (r.m.better === 'lower' ? ' · lower is better' : '') + '</span>', cells: r.cells.map(c => ({ b: binScore(c), v: scoreLabel(c), t: scoreTitle(c) })) })), legend: 'pct', wideCells: true, empty: 'Add role scorecard metrics in Settings.' });
  const fb = fbPerson(e); const team = fbTeam(activeEngineers());
  const fbRows = fbDimList('eng').map(x => { const mine = fb.dims.find(y => y.pid === x.p.id && y.dim === x.dim); const t = team.team.find(y => y.p.id === x.p.id && y.dim === x.dim); return { x, mine: mine ? mine.avg : null, team: t ? t.avg : null }; });
  const fbHM = fb.cy ? heatTableHTML({ corner: 'Dimension', cols: [{ l: firstName(e.name) }, { l: 'Team' }, { l: 'Gap' }], rows: fbRows.map(r => ({ head: '<span class="hm-lbl">' + esc(r.x.dim) + '</span><span class="hm-sub">' + esc(r.x.p.name) + '</span>', cells: [{ b: binRating(r.mine), v: r.mine == null ? '' : r.mine.toFixed(1) }, { b: binRating(r.team), v: r.team == null ? '' : r.team.toFixed(1) }, { b: r.mine == null || r.team == null ? 'na' : binGap(r.mine - r.team), v: r.mine == null || r.team == null ? '' : (r.mine - r.team >= 0 ? '+' : '') + (r.mine - r.team).toFixed(1) }] })), legend: 'gap', wideCells: true }) : '<div class="ch-empty">No 360 ratings yet. Open a mid-year pulse from More → Mid-year 360 pulse.</div>';
  const fbBars = svgHBars({ w: CW.half, items: fbRows.filter(r => r.mine != null).map(r => ({ label: r.x.dim, value: r.mine, mark: r.team, text: r.mine.toFixed(1), color: r.mine >= 4 ? 'var(--ch-good)' : r.mine >= 3.5 ? 'var(--ch1)' : 'var(--ch-watch)' })), max: 5, markLabel: 'Team average', title: '360 by dimension', empty: 'No 360 ratings yet.' });
  const sk = S.settings.skills.filter(k => level(e, k.id) != null);
  const teamLvl = k => { const v = activeEngineers().map(x => level(x, k.id)).filter(v => v != null); return v.length ? avg(v) : null; };
  const skBars = svgHBars({ w: CW.half, items: sk.map(k => { const v = level(e, k.id); return { label: k.name, value: v, mark: teamLvl(k), text: String(v), color: v >= 3 ? 'var(--ch-good)' : v >= 2 ? 'var(--ch1)' : v >= 1 ? 'var(--ch-watch)' : 'var(--ch-bad)' }; }), max: 3, markLabel: 'Team average', rowH: 22, title: 'Skill levels', empty: 'No skills rated yet.' });
  const cats = impactCats([e]); const counts = cats.map(c => e.impact.filter(i => i.category === c).length);
  const impBars = svgHBars({ w: CW.half, items: cats.map((c, i) => ({ label: c, value: counts[i], text: String(counts[i]) })).filter(x => x.value), max: Math.max(1, ...counts), title: 'Wins by category', empty: 'No wins logged yet.' });
  const cal = svgCalendar({ weeks: calendarWeeks(26), counts: activityDays([e], false), title: 'Activity calendar' });
  const qs = sessionsOf(e, 'quarterly').slice(0, 4).reverse();
  const rub = rubricOf(e);
  const rubHM = rub.length && qs.length ? heatTableHTML({ corner: 'Criterion', cols: qs.map(q => ({ l: q.period || fmtShort(q.date), t: 'Quarterly check ' + fmtDate(q.date) })), rows: rub.map((c, i) => ({ head: '<span class="hm-lbl" title="' + esc(c.text) + '">C' + (i + 1) + ' · ' + esc(clip(c.text, 60)) + '</span>', cells: qs.map(q => { const r = (q.rubric || []).find(x => x.cid === c.id); return { b: binRubric(r && r.status), v: r && r.status ? r.status : '', t: c.text + ' — ' + (r && r.status ? r.status : 'not assessed') }; }), tail: ['<b>' + evidenceFor(e, c.id).length + '</b>'] })), tail: ['Evidence'], legend: 'rubric', wideCells: true }) : '<div class="ch-empty">' + (e.targetTier ? 'No quarterly impact check yet — the rubric heat map fills from it.' : 'Set a target tier in the profile to track the promotion rubric.') + '</div>';
  const goals = (e.idp.goals || []).filter(g => g.title);
  const gBars = barsHTML(goals.map(g => { const p = num(g.progress) == null ? (g.status === 'Done' ? 100 : 0) : num(g.progress); const late = g.due && g.due < todayISO() && p < 100; return { label: g.title, pct: p, text: p + '%', sub: [g.status, g.due ? (late ? 'overdue since ' : 'due ') + fmtShort(g.due) : ''].filter(Boolean).join(' · '), tone: p >= 100 ? 'good' : late ? 'bad' : '' }; }), { empty: 'No development goals yet.' });
  return '<div class="rpt">' + tiles +
    '<div class="ch-grid two">' + chartCard((S.settings.pulseLabel || 'Pulse') + ' trend', pulse, { icon: 'trend', meta: 'weekly 1:1 · 0–100' }) + chartCard('Weekly check-in heat map', strip, { icon: 'dashboard', meta: 'last 12 weeks' }) + '</div>' +
    '<div class="ch-grid two">' + chartCard('Scorecard heat map', scHM, { icon: 'target', meta: 'periods across · colour is the status' }) + chartCard('360 vs team heat map', fbHM, { icon: 'people', meta: fb.cy ? esc(fb.cy.type + ' · ' + plural(fb.n, 'response')) : '' }) + '</div>' +
    '<div class="ch-grid two">' + chartCard('360 by dimension', fbBars, { icon: 'chat', meta: 'bar = ' + esc(firstName(e.name)) + ' · line = team average' }) + chartCard('Skills vs team average', skBars, { icon: 'matrix', meta: '0–3' }) + '</div>' +
    '<div class="ch-grid two">' + chartCard('Activity calendar', '<div class="cal-wrap">' + cal + '</div>', { icon: 'cal', meta: 'last 26 weeks' }) + chartCard('Wins by category', impBars, { icon: 'star', meta: plural(e.impact.length, 'win') + ' logged' }) + '</div>' +
    '<div class="ch-grid two">' + chartCard('Promotion rubric over time', rubHM, { icon: 'trend', meta: e.targetTier ? 'toward ' + esc(tierName(e.targetTier)) : '' }) + chartCard('Development goals', gBars, { icon: 'target', meta: e.idp.finalized ? 'IDP finalized ' + esc(fmtShort(e.idp.finalized)) : 'IDP not finalized' }) + '</div></div>';
};

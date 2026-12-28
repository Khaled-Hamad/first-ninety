/* v3.4 exports: schedule & leave (Excel, PowerPoint, Word) and the first 1:1s prep pack (Word) */
function wfmDayLabel(d) { const dt = parseISO(d); return WEEKDAYS[dt.getDay()].slice(0, 2) + ' ' + dt.getDate(); }
function wfmDayLabel2(d) { const dt = parseISO(d); return WEEKDAYS[dt.getDay()].slice(0, 2) + '\n' + dt.getDate(); }
const WFM_LEG_DECK = ['wk', 'off', 'hol', 'lvA', 'lvS', 'lvP', 'lvR', 'oc', 'rd', 'ot'];
function wfmLogRows(eng) {
  const ids = new Set(eng.map(e => e.id));
  return W().entries.filter(x => x.eid && x.from && ids.has(x.eid)).slice().sort((a, b) => String(b.from).localeCompare(String(a.from))).map(x => { const e = engById(x.eid); const ty = wfmType(x.type); return [e.name, e.group || '', ty.l, x.from, entryEnd(x), x.half ? (x.half === 'AM' ? 'Morning' : 'Afternoon') : '', ty.k === 'leave' ? entryDays(x, e) : '', x.hours === '' || x.hours == null ? '' : Number(x.hours), x.night === '' || x.night == null ? '' : Number(x.night), x.status || '', x.comp || '', x.note || '']; });
}
const WFM_LOG_COLS = [{ h: 'Person', w: 22, t: 'bold' }, { h: 'Group', w: 18 }, { h: 'Type', w: 26 }, { h: 'From', t: 'date', w: 12 }, { h: 'To', t: 'date', w: 12 }, { h: 'Part of day', w: 11 }, { h: 'Working days', t: 'num', w: 11 }, { h: 'Hours', t: 'num', w: 8 }, { h: 'Night hours', t: 'num', w: 10 }, { h: 'Status', w: 11, list: WFM_STATUS }, { h: 'Holiday: pay or day off', w: 18, list: WFM_COMP }, { h: 'Note', w: 36 }];
function wfmBalanceRows(eng) { const t = todayISO(); const s90 = addDays(t, -89), mo = t.slice(0, 7) + '-01'; const ck = wfmChecks(eng, addDays(t, -60), t); return eng.slice().sort((a, b) => a.name.localeCompare(b.name)).map(e => { const b = leaveBalance(e); const d90 = dutyStats(e, s90, t), dm = dutyStats(e, mo, t); return [e.name, e.group || '', patternLabel(e.workDays || wfmRules().workDays), b.allowance, b.why, b.taken, b.booked, b.pending, round1(b.remaining), b.usedPct == null ? '' : b.usedPct, b.sick, d90.oncall, dm.otH, dm.premH, ck.filter(c => c.e === e && c.kind === 'rest').length]; }); }
const WFM_BAL_COLS = [{ h: 'Person', w: 22, t: 'bold' }, { h: 'Group', w: 18 }, { h: 'Work days', w: 22 }, { h: 'Allowance', t: 'num', w: 10 }, { h: 'Basis', w: 32 }, { h: 'Taken', t: 'num', w: 8 }, { h: 'Booked', t: 'num', w: 8 }, { h: 'Requested', t: 'num', w: 10 }, { h: 'Left', t: 'num', w: 8 }, { h: 'Used %', t: 'int', w: 9 }, { h: 'Sick days', t: 'num', w: 9 }, { h: 'On-call days (90 d)', t: 'int', w: 12 }, { h: 'Overtime h (month)', t: 'num', w: 12 }, { h: 'Paid-hour equivalent', t: 'num', w: 12 }, { h: 'Rest days owed', t: 'int', w: 10 }];
/* add the schedule sheets to any workbook */
function xlsxTimeSheets(wb, opts) {
  opts = opts || {};
  const eng = activeEngineers(); const t = todayISO(); const R = wfmRules();
  const days = daysIn(weekStartISO(t, S.settings.weekStart), addDays(weekStartISO(t, S.settings.weekStart), 27));
  const sc = wb.sheet('Schedule', { tab: '7A4E9E' });
  sc.colsW([36].concat(days.map(() => 5.4)).concat([8]));
  sc.title('Team schedule — 4 weeks', fmtDate(days[0]) + ' to ' + fmtDate(days[days.length - 1]) + ' · ' + (R.label || '') + ' · ? = requested', days.length + 2);
  const ordered = eng.slice().sort((a, b) => String(a.group || '~').localeCompare(String(b.group || '~')) || a.name.localeCompare(b.name));
  sc.heat({ corner: tx('Engineer'), cols: days.map(wfmDayLabel), headH: 30, rows: ordered.map(e => ({ label: e.name, sub: e.group || '', cells: days.map(d => { const c = dayCell(e, d); return { v: c.v, b: c.b }; }), tail: [round1(leaveBalance(e).remaining)] })), tail: ['Left'], mode: 'static' });
  sc.note('Key: A annual · C casual · S sick · T training · R substitute rest day · L other leave · OC on-call · RD worked the weekly rest day · HD worked a public holiday · +h overtime hours · PH public holiday · grey = weekly rest · ? = requested');
  sc.head('On duty against the minimum headcount');
  sc.heat({ corner: 'Group', cols: days.map(wfmDayLabel), headH: 30, rows: coverageRows(eng, days).map(r => ({ label: r.g || 'Whole team', sub: 'min ' + (r.min == null ? '—' : r.min), cells: r.cells.map(c => ({ v: c.n, b: c.b })) })), mode: 'static' });
  sc.note('Green = above the minimum · amber = at the minimum · red = below the minimum · grey = team rest day or public holiday');
  const lg = wb.sheet('Leave & Duty Log', { tab: '7A4E9E' }); lg.title('Leave & duty log', 'Leave counts working days only — weekly rest days and public holidays are skipped', 12);
  lg.table(WFM_LOG_COLS, wfmLogRows(eng), { freeze: true, freezeCol: 1, name: 'LeaveDuty' });
  const bl = wb.sheet('Leave Balances', { tab: '7A4E9E' }); bl.title('Leave balances, on-call and overtime', 'Calendar year ' + t.slice(0, 4) + ' · generated ' + stamp(), 15);
  const br = wfmBalanceRows(eng);
  bl.table(WFM_BAL_COLS, br, { freeze: true, freezeCol: 1, name: 'Balances' });
  { const last = bl.tables[bl.tables.length - 1]; const rr = last.ref.match(/\d+/g).map(Number); if (br.length) { bl.dataBar(rr[0], 9, rr[1] - 1, 9, 0, 100, '0F6CBD'); bl.dataBar(rr[0], 11, rr[1] - 1, 11, 0, Math.max(1, ...br.map(r => r[11])), 'CA5010'); } }
  const ck = wb.sheet('Working-Time Checks', { tab: 'C62828' }); ck.title('Working-time checks', (R.label || '') + ' · last 60 days and next 4 weeks', 4);
  ck.table([{ h: 'Person', w: 22, t: 'bold' }, { h: 'Date', t: 'date', w: 12 }, { h: 'Severity', w: 10 }, { h: 'What to look at', w: 96 }], wfmChecks(eng, addDays(t, -60), addDays(t, 27)).map(c => [c.e.name, c.d, c.tone === 'bad' ? 'Act now' : 'Watch', c.t]), { freeze: true, name: 'Checks' });
  if (opts.rules) {
    const ru = wb.sheet('Rules', { tab: 'BDBDBD' }); ru.colsW([44, 80]); ru.title('Working-time rules', R.label || '', 2);
    ru.kv([['Team work week', patternLabel(R.workDays)], ['Normal hours a day', String(R.dayHours)], ['Normal hours a week (limit)', String(R.weekMax)], ['Breaks a day (hours)', String(R.breakHours)], ['Longest working day (hours)', String(R.spanMax)], ['Most hours at work with overtime', String(R.presenceMax)], ['Weekly rest due after (days in a row)', String(R.restAfter)], ['Daytime overtime premium', R.otDay === '' ? '' : R.otDay + '%'], ['Night overtime premium', R.otNight === '' ? '' : R.otNight + '%'], ['Work on the weekly rest day', R.restDay], ['Work on a public holiday', R.holiday], ['On-call policy', R.onCallPolicy], ['Annual leave (standard / first year / 10+ years)', [R.annual, R.annualFirst, R.annualLong].map(v => v === '' ? '—' : v).join(' / ')], ['Casual leave a year', String(R.casual)], ['Leave days each person should take', String(R.minTake)], ['Basis', R.basis]]);
    ru.section('Public holidays');
    ru.table([{ h: 'Date', t: 'date', w: 14 }, { h: 'Holiday', w: 60 }], (W().holidays || []).filter(h => h.date).slice().sort((a, b) => a.date.localeCompare(b.date)).map(h => [h.date, h.name || '']), { name: 'Holidays' });
  }
  return sc;
}
async function xlsxTime() {
  const wb = new XWorkbook((S.settings.teamName || 'Team') + ' — schedule & leave', (S.settings.teamName || '') + ' · ' + CLS_MGR);
  const eng = activeEngineers();
  const ov = wb.sheet('Summary', { tab: '0F6CBD' });
  ov.colsW([13, 13, 1.5, 13, 13, 1.5, 13, 13, 1.5, 13, 13]);
  ov.title((S.settings.teamName || 'Team') + ' — schedule & leave', 'Generated ' + stamp() + ' · ' + (wfmRules().label || ''), 11);
  const tl = wfmTiles(eng);
  ov.tiles(tl.slice(0, 4), ov.r, 2, 1); ov.r += 4; ov.tiles(tl.slice(4, 8), ov.r, 2, 1); ov.r += 4;
  ov.head('Leave days by type this year');
  ov.table([{ h: 'Type', w: 26 }, { h: 'Days', t: 'num', w: 10 }], leaveByType(eng).map(x => [x.t.l, x.n]), { name: 'LeaveTypes' });
  xlsxTimeSheets(wb, { rules: true });
  return wb.blob();
}
function xlsxTimePerson(wb, e) {
  const b = leaveBalance(e); const t = todayISO(); const d90 = dutyStats(e, addDays(t, -89), t);
  const sh = wb.sheet('Time & Leave', { tab: '7A4E9E' }); sh.colsW([30, 50]);
  sh.title(e.name + ' — time & leave', 'Calendar year ' + t.slice(0, 4) + ' · ' + patternLabel(e.workDays || wfmRules().workDays), 2);
  sh.kv([['Annual leave allowance', b.allowance + ' days (' + b.why + ')'], ['Taken', String(b.taken)], ['Booked', String(b.booked)], ['Requested, not yet approved', String(b.pending)], ['Left', String(round1(b.remaining))], ['Sick days this year', String(b.sick)], ['On-call days, last 90 days', String(d90.oncall)], ['Overtime hours, last 90 days', String(d90.otH)]]);
  sh.section('Leave and duty');
  sh.table(WFM_LOG_COLS.filter((c, i) => i !== 0 && i !== 1), wfmLogRows([e]).map(r => r.slice(2)), { name: 'MyLeave' });
}
/* PowerPoint: availability slides in the team insights deck */
function pSlidesTime(dk, eng) {
  const t = todayISO();
  let s = dk.slide('Time & leave', 'Availability and working time', (wfmRules().label || 'Working-time rules') + ' · work week ' + patternLabel(wfmRules().workDays));
  pTiles(dk, s, wfmTiles(eng), { y: 1.85, perRow: 4, h: 1.16 });
  const ck = wfmChecks(eng, addDays(t, -30), addDays(t, 27));
  dk.panel(s, 'Working-time checks · last 30 days and next 4 weeks', ck.length ? ck.slice(0, 6).map(c => ({ b: c.e.name, t: c.t })) : ['No working-time issues found.'], 0.6, 4.42, 12.13, 2.45, null, 12);
  const days = daysIn(t, addDays(t, 13));
  const ordered = eng.slice().sort((a, b) => String(a.group || '~').localeCompare(String(b.group || '~')) || a.name.localeCompare(b.name));
  const PG = pages(ordered, 13);
  PG.forEach((pg, i) => {
    s = dk.slide('Time & leave', 'Availability — next two weeks' + pageTag(i, PG.length), 'A annual · C casual · ' + (WFM_PRIV ? 'AW away' : 'S sick') + ' · T training · R substitute rest · OC on-call · RD rest day worked · HD holiday worked · +h overtime · PH public holiday · ? requested');
    const y2 = pHeat(dk, s, { corner: tx('Engineer'), cols: days.map(wfmDayLabel2), rows: pg.map(e => ({ label: e.name, cells: days.map(d => { const c = dayCell(e, d); return { v: c.v, b: c.b }; }), tail: [round1(leaveBalance(e).remaining)] })), tail: ['Left'], nameW: 2.4, tailW: 0.7, rowH: 0.31, headH: 0.52 });
    pLegend(dk, s, HEAT_LEGENDS.wfm.filter(x => WFM_LEG_DECK.indexOf(x[0]) >= 0), 0.6, Math.min(6.55, y2 + 0.08));
  });
  const cov = coverageRows(eng, days);
  s = dk.slide('Time & leave', 'Coverage against the minimum headcount', 'People available per day · red = below the minimum');
  const y3 = pHeat(dk, s, { corner: 'Group', cols: days.map(wfmDayLabel2), headH: 0.52, rows: cov.slice(0, 12).map(r => ({ label: (r.g || 'Whole team'), cells: r.cells.map(c => ({ v: String(round1(c.n)), b: c.b })), tail: [r.min == null ? '—' : r.min] })), tail: ['Min'], nameW: 2.4, tailW: 0.7 });
  pLegend(dk, s, 'cover', 0.6, Math.min(6.55, y3 + 0.08));
  const s90 = addDays(t, -89); const oc = eng.map(e => ({ e, n: dutyStats(e, s90, t).oncall })).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 12);
  const months = rptMonths(6);
  s = dk.slide('Time & leave', 'On-call load and overtime', 'On-call days in the last 90 days · overtime hours by month');
  if (oc.length) { dk.label(s, 'On-call days · last 90 days', 0.6, 1.85, 6); dk.bar(s, oc.map(x => clip(x.e.name, 22)), [{ name: 'On-call days', values: oc.map(x => x.n) }], { x: 0.6, y: 2.2, w: 5.95, h: 4.6, colors: [PT.orange], catFs: 12, valFs: 12 }); } else dk.empty(s, { w: 5.95, emptyText: 'No on-call recorded.' });
  dk.label(s, 'Overtime hours by month', 6.78, 1.85, 6);
  dk.bar(s, months.map(monthLabel), [{ name: 'Overtime hours', values: otByMonth(eng, months) }], { dir: 'col', x: 6.78, y: 2.2, w: 5.95, h: 4.6, colors: [PT.blue], catFs: 12, valFs: 12 });
}
/* Word: schedule & working-time report */
async function docTime() {
  const eng = activeEngineers(); const t = todayISO(); const R = wfmRules(); const P = PAL_FILE; const ch = [];
  ch.push(dH('At a glance', 1)); ch.push(dTiles(wfmTiles(eng), 4));
  ch.push(dH('Working-time checks', 1)); ch.push(dNote(R.label + ' · last 30 days and next 4 weeks'));
  const ck = wfmChecks(eng, addDays(t, -30), addDays(t, 27));
  ch.push(dTable(['Person', 'Date', 'Severity', 'What to look at'], ck.map(c => [c.e.name, fmtShort(c.d), { text: c.tone === 'bad' ? 'Act now' : 'Watch', fill: c.tone === 'bad' ? 'FDE7E9' : 'FFF4CE' }, c.t]), [2.2, 1.1, 1.1, 6], { empty: 'No working-time issues found.' }));
  ch.push(dSpacer());
  ch.push(dH('Availability — next two weeks', 1));
  const days = daysIn(t, addDays(t, 13));
  const ordered = eng.slice().sort((a, b) => String(a.group || '~').localeCompare(String(b.group || '~')) || a.name.localeCompare(b.name));
  pages(ordered, 22).forEach(pg => { ch.push(dHeat({ corner: tx('Engineer'), cols: days.map(d => String(parseISO(d).getDate())), rows: pg.map(e => ({ label: e.name, cells: days.map(d => { const c = dayCell(e, d); return { v: c.v, b: c.b }; }), tail: [String(round1(leaveBalance(e).remaining))] })), tail: ['Left'], nameW: 2200, tailW: 700, fs: 14 })); ch.push(dSpacer()); });
  ch.push(dLegend('wfm'));
  ch.push(dH('Coverage against the minimum headcount', 2));
  ch.push(dHeat({ corner: 'Group', cols: days.map(d => String(parseISO(d).getDate())), rows: coverageRows(eng, days).map(r => ({ label: r.g || 'Whole team', cells: r.cells.map(c => ({ v: String(round1(c.n)), b: c.b })), tail: [r.min == null ? '—' : String(r.min)] })), tail: ['Min'], nameW: 2200, tailW: 700, fs: 14 }));
  ch.push(dLegend('cover'));
  ch.push(dH('Leave balances, on-call and overtime', 1));
  if (WFM_PRIV) ch.push(dTable(['Person', 'Allowance', 'Taken', 'Booked', 'Left', 'On-call, 90 days', 'Overtime h, month'], wfmBalanceRows(eng).map(r => [r[0], String(r[3]), String(r[5]), String(r[6]), String(r[8]), String(r[11] || ''), String(r[12] || '')]), [2.3, 1.5, 1.1, 1.2, 1.0, 1.4, 1.4]));
  else ch.push(dTable(['Person', 'Allowance', 'Taken', 'Booked', 'Left', 'Sick', 'On-call, 90 days', 'Overtime h, month'], wfmBalanceRows(eng).map(r => [r[0], String(r[3]), String(r[5]), String(r[6]), String(r[8]), String(r[10] || ''), String(r[11] || ''), String(r[12] || '')]), [2.1, 1.45, 1.05, 1.2, 0.9, 0.9, 1.3, 1.3]));
  ch.push(dSpacer());
  const months = rptMonths(6); const lt = leaveByType(eng);
  if (lt.length) { ch.push(dH('Leave days by type this year', 2)); ch.push(await dImage(svgDonut({ pal: P, w: 520, h: 200, parts: lt.map(x => ({ label: x.t.l, value: x.n, color: '#' + LV_COLORS[x.t.b][1] })), title: 'Leave days by type' }), 'Leave days by type', 520)); }
  ch.push(dH('Overtime hours by month', 2)); ch.push(await dImage(svgColumns({ pal: P, w: 640, h: 230, labels: months.map(monthLabel), series: [{ name: 'Overtime hours', values: otByMonth(eng, months) }], title: 'Overtime hours by month' }), 'Overtime hours by month'));
  await docTimeExtra(ch, eng);
  ch.push(dH('The rules used', 1));
  ch.push(dKV([['Rules', R.label], ['Team work week', patternLabel(R.workDays)], ['Normal hours', R.dayHours + ' a day · ' + R.weekMax + ' a week'], ['Most hours at work with overtime', String(R.presenceMax)], ['Overtime premium', (R.otDay === '' ? '—' : R.otDay + '% by day') + ' · ' + (R.otNight === '' ? '—' : R.otNight + '% by night')], ['Weekly rest day worked', R.restDay], ['Public holiday worked', R.holiday], ['On-call policy', R.onCallPolicy], ['Basis', R.basis]]));
  return dDoc({ title: (S.settings.teamName || 'Team') + ' — schedule & working time', sub: 'Availability, leave, on-call, overtime and working-time checks · ' + fmtDate(t), cls: CLS_MGR }, ch);
}
/* Word: the first 1:1s prep pack, filled from the app */
async function docFirst() {
  const F = FR(); const ch = []; const eng = activeEngineers();
  const yes = (o, k) => (o || {})[k] ? 'Done' : 'To do';
  ch.push(dH('Part A. Your first 1:1 with your manager', 1));
  ch.push(dKV([['Date', F.mgr.date ? fmtDate(F.mgr.date) + (F.mgr.time ? ' at ' + F.mgr.time : '') : ''], ['With', F.mgr.with || S.settings.myManager || '']]));
  ch.push(dH('Leave the meeting with these five things', 2));
  ch.push(dTable(['Outcome', 'Notes'], FIRST_LEAVE.map(x => [x[1], F.mgr.leave[x[0]] || '']), [3, 5]));
  ch.push(dH('In the week before', 2));
  ch.push(dTable(['Step', 'Status'], FIRST_MGR_PREP.map(x => [x[1], { text: yes(F.mgr.prep, x[0]), fill: F.mgr.prep[x[0]] ? 'DFF6DD' : null }]), [6, 1.2]));
  if (F.mgr.intro) { ch.push(dH('Your two-minute introduction', 2)); ch.push(dCallout(F.mgr.intro)); ch.push(dSpacer()); }
  ch.push(dH('Suggested 60-minute agenda', 2));
  ch.push(dTable(['Topic', 'Minutes'], FIRST_AGENDA_MGR.map(x => [x[0], String(x[1])]).concat([[{ text: 'Total', bold: true }, { text: '60', bold: true }]]), [6, 1]));
  ch.push(dH('What your manager is likely to cover', 2));
  ch.push(dTable(['Area', 'What your manager may share or ask', 'What to have ready'], FIRST_COVER.map(r => [{ text: r[0], bold: true }, r[1], r[2]]), [1.4, 3.6, 3]));
  ch.push(dH('Questions to ask your manager', 2));
  ch.push(dTable(['#', 'Question', 'What I heard'], (F.mgr.qa || []).map((q, i) => [String(i + 1), q.q, q.a || '']), [0.4, 4.6, 3.6]));
  ch.push(dH('Working with me', 2));
  ch.push(dTable(['Topic', 'My notes'], FIRST_WWM.map(x => [x[1], F.mgr.wwm[x[0]] || '']), [2.4, 5.6]));
  ch.push(dH('Agreements', 2));
  ch.push(dTable(['Agreement', 'What we agreed', 'Owner', 'By when'], (F.mgr.agreements || []).filter(a => a.item).map(a => [a.item, a.what || '', a.owner || '', a.by ? fmtShort(a.by) : '']), [2.4, 3.6, 1.4, 1]));
  ch.push(dH('After the meeting', 2));
  ch.push(dTable(['Step', 'Status'], FIRST_MGR_AFTER.map(x => [x[1], { text: yes(F.mgr.after, x[0]), fill: F.mgr.after[x[0]] ? 'DFF6DD' : null }]), [6, 1.2]));
  ch.push(dH('Part B. Your first 1:1s with your team', 1));
  ch.push(dTable(['Step', 'Status'], FIRST_TEAM_PREP.map(x => [x[1], { text: yes(F.team.prep, x[0]), fill: F.team.prep[x[0]] ? 'DFF6DD' : null }]), [6, 1.2]));
  ch.push(dH('Suggested 45-minute first 1:1', 2));
  ch.push(dTable(['Topic', 'Minutes'], FIRST_AGENDA_TEAM.map(x => [x[0], String(x[1])]).concat([[{ text: 'Total', bold: true }, { text: '45', bold: true }]]), [6, 1]));
  ch.push(dH('The five pre-read questions', 2)); dBullets((F.team.preRead || []).filter(Boolean)).forEach(p => ch.push(p));
  ch.push(dH('First 1:1 with each person', 2));
  ch.push(dTable(['Person', 'Group', 'First 1:1', 'Friction point raised'], eng.slice().sort((a, b) => a.name.localeCompare(b.name)).map(e => { const d = lastSession(e, 'discovery'); return [e.name, e.group || '', d ? fmtShort(d.date) : { text: 'Not yet', fill: 'FFF4CE' }, d ? clip(d.friction || '', 120) : '']; }), [2.4, 1.8, 1.2, 3.6]));
  ch.push(dH('Playing back what you heard', 2));
  ch.push(dTable(['Theme', 'Raised by', 'Quick win?', 'Action', 'Owner and date'], (F.team.themes || []).filter(x => x.theme).map(x => [x.theme, x.who || '', x.quick || '', x.action || '', x.owner || '']), [2.4, 1.2, 0.9, 2.6, 1.6], { empty: 'No themes recorded yet.' }));
  ch.push(dH('Part C. New joiners and onboarding buddies', 1));
  ch.push(dTable(['New joiner', 'Starts', 'Buddy', 'First 1:1', 'Business', 'Job', 'Styles', 'Day-30 check'], (F.joiners || []).filter(j => j.eid).map(j => [(engById(j.eid) || {}).name || '', j.start ? fmtShort(j.start) : '', (engById(j.buddy) || {}).name || '', j.first ? fmtShort(j.first) : '', j.business || '', j.job || '', j.styles || '', j.d30 ? fmtShort(j.d30) : '']), [1.8, 0.9, 1.6, 0.9, 1, 1, 1, 1], { empty: 'No new joiners recorded.' }));
  ch.push(dH('Choosing a buddy', 2)); ch.push(dTable(['Look for', 'In practice'], FIRST_BUDDY.map(r => [{ text: r[0], bold: true }, r[1]]), [1.6, 6.4]));
  ch.push(dH('Part D. Templates', 1));
  FIRST_TPL_KEYS.forEach(k => { const T = firstTemplate(k); ch.push(dH(T.title, 2)); ch.push(dNote(T.when)); ch.push(dPara('Subject: ' + T.subject, { bold: true })); T.body.split('\n').forEach(line => ch.push(dPara(line))); });
  return dDoc({ title: 'First 1:1s prep pack', sub: 'Your first 1:1 with your manager and your first 1:1s with your team · ' + (S.settings.teamName || ''), cls: CLS_MGR }, ch);
}
/* Word: a time & leave section inside the team insights report */
async function docTimeSection(ch, eng) {
  const t = todayISO();
  ch.push(dH('Time & leave', 1)); ch.push(dTiles(wfmTiles(eng), 4));
  const ck = wfmChecks(eng, addDays(t, -30), addDays(t, 27));
  ch.push(dH('Working-time checks', 2)); ch.push(dTable(['Person', 'What to look at'], ck.slice(0, 15).map(c => [c.e.name, c.t]), [2.2, 7], { empty: 'No working-time issues found.' }));
  ch.push(dSpacer());
  const days = daysIn(t, addDays(t, 13));
  ch.push(dH('Coverage against the minimum headcount · next two weeks', 2));
  ch.push(dHeat({ corner: 'Group', cols: days.map(d => String(parseISO(d).getDate())), rows: coverageRows(eng, days).map(r => ({ label: r.g || 'Whole team', cells: r.cells.map(c => ({ v: String(round1(c.n)), b: c.b })), tail: [r.min == null ? '—' : String(r.min)] })), tail: ['Min'], nameW: 2200, tailW: 700, fs: 14 }));
  ch.push(dLegend('cover'));
}
/* file switchboard */
{
  const _bf = buildFile;
  buildFile = async function (what, d) {
    if (what === 'team-time-xlsx') return [{ path: DIR_TEAM + safeName(S.settings.teamName || 'Team') + ' - Schedule & Leave.xlsx', blob: await xlsxTime() }];
    if (what === 'team-time-doc') return [{ path: DIR_TEAM + 'Schedule & Working Time Report.docx', blob: await docTime() }];
    if (what === 'team-first-doc') return [{ path: DIR_TEAM + 'First 1-1s Prep Pack.docx', blob: await docFirst() }];
    return _bf(what, d);
  };
  const _tf = teamFiles;
  teamFiles = async function () {
    const out = await _tf();
    const t = safeName(S.settings.teamName || 'Team');
    const i = out.findIndex(f => /Team Workbook\.xlsx$/.test(f.path));
    out.splice(i + 1, 0, { path: DIR_TEAM + t + ' - Schedule & Leave.xlsx', blob: await xlsxTime() });
    out.push({ path: DIR_TEAM + 'Schedule & Working Time Report.docx', blob: await docTime() });
    out.push({ path: DIR_TEAM + 'First 1-1s Prep Pack.docx', blob: await docFirst() });
    return out;
  };
}

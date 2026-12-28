/* =====================================================================
   v3.4 screens: Schedule & leave · First 1:1s prep · Time & leave report
   ===================================================================== */
NAV.splice(3, 0, { v: 'schedule', l: 'Schedule & leave', i: 'cal' });
NAV_MORE.splice(1, 0, { v: 'first', l: 'First 1:1s prep', i: 'chat' });
RPT_TABS.splice(4, 0, ['time', 'Time & leave', 'cal']);
TEAM_FILES.splice(2, 0, { id: 'team-time-xlsx', l: 'Schedule & leave workbook', d: 'Wallchart, leave and duty log, balances and working-time checks', ft: 'xlsx' });
TEAM_FILES.push({ id: 'team-time-doc', l: 'Schedule & working-time report', d: 'Availability, leave balances, on-call, overtime and checks', ft: 'docx' });
TEAM_FILES.push({ id: 'team-first-doc', l: 'First 1:1s prep pack', d: 'Your first 1:1 with your manager and with each person', ft: 'docx' });

const LV_COLORS = { lvA: ['var(--ch1)', '0F6CBD'], lvC: ['var(--ch3)', '2AA0A4'], lvS: ['var(--ch-bad)', 'C50F1F'], lvT: ['var(--ch-watch)', 'D47C10'], lvR: ['var(--ch-good)', '107C10'], lvO: ['var(--ch4)', '8764B8'] };
const WFM_TABS = [['wall', 'Wallchart', 'cal'], ['log', 'Leave & duty log', 'list'], ['checks', 'Balances & checks', 'check'], ['rules', 'Rules & coverage', 'gear']];
function wfmPeople() {
  const q = String((UI.q && UI.q.wfm) || '').trim().toLowerCase();
  return activeEngineers().filter(e => inGroup(e, UI.wfmGroup || '') && (!q || (e.name + ' ' + (e.group || '') + ' ' + (e.title || '')).toLowerCase().indexOf(q) >= 0))
    .sort((a, b) => String(a.group || '~').localeCompare(String(b.group || '~')) || a.name.localeCompare(b.name));
}
function wfmTypeOpts(sel) { return ['leave', 'duty'].map(k => '<optgroup label="' + (k === 'leave' ? 'Leave' : 'Duty and extra hours') + '">' + WFM_TYPES.filter(t => t.k === k).map(t => '<option value="' + t.id + '"' + (sel === t.id ? ' selected' : '') + '>' + esc(t.l) + '</option>').join('') + '</optgroup>').join(''); }
function wfmPersonOpts(sel, blank) { return (blank ? '<option value="">Choose a person…</option>' : '') + activeEngineers().slice().sort((a, b) => a.name.localeCompare(b.name)).map(e => '<option value="' + e.id + '"' + (sel === e.id ? ' selected' : '') + '>' + esc(e.name) + '</option>').join(''); }

VIEWS.schedule = function () {
  const all = activeEngineers();
  if (!all.length) return { title: 'Schedule & leave', sub: esc(S.settings.teamName), html: setupHTML() };
  const tab = WFM_TABS.some(t => t[0] === UI.route.tab) ? UI.route.tab : 'wall';
  UI.route.tab = tab;
  const tabs = '<nav class="tabs rpt-tabs" aria-label="Schedule sections">' + WFM_TABS.map(t => '<button type="button" class="tab' + (tab === t[0] ? ' on' : '') + '" data-act="wfm-tab" data-tab="' + t[0] + '"' + (tab === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[2]) + esc(t[1]) + '</button>').join('') + '</nav>';
  const R = wfmRules();
  const tiles = tilesHTML(wfmTiles(all).map(t => Object.assign(t, { act: t.id === 'pending' || t.id === 'checks' || t.id === 'owed' ? 'data-act="wfm-tab" data-tab="' + (t.id === 'pending' ? 'log' : 'checks') + '"' : '' })));
  let body = '';
  if (tab === 'wall') body = wfmAddHTML() + wfmWallHTML();
  else if (tab === 'log') body = wfmLogHTML();
  else if (tab === 'checks') body = wfmChecksHTML();
  else if (tab === 'cover') body = wfmCoverHTML();
  else body = wfmRulesHTML();
  const exp = '<button type="button" class="btn" data-act="menu" data-menu="wfm-export" aria-haspopup="true">' + icon('file') + 'Export ' + icon('down') + '</button>';
  return { title: 'Schedule & leave', sub: esc(S.settings.teamName) + ' · ' + esc(R.label || 'Working-time rules') + ' · work week ' + esc(patternLabel(R.workDays)), html: '<div class="wfm">' + '<div class="row-between wrap wfm-top">' + tabs + exp + '</div>' + tiles + body + '</div>' };
};
function wfmExportMenu() {
  return [
    { head: 'Excel' }, { l: 'Schedule & leave workbook', ft: 'xlsx', a: 'data-act="export" data-what="team-time-xlsx"' },
    { head: 'PowerPoint' }, { l: 'Team insights deck (includes availability slides)', ft: 'pptx', a: 'data-act="export" data-what="team-insights"' },
    { head: 'Word' }, { l: 'Schedule & working-time report', ft: 'docx', a: 'data-act="export" data-what="team-time-doc"' }
  ];
}
/* quick add: one line to record leave, on-call, rest-day work or overtime */
function wfmAddHTML() {
  const d = UI.wfmDraft || {};
  const ty = d.type || 'annual'; const duty = wfmType(ty).k === 'duty';
  return '<section class="card wfm-add" id="wfm-add"><header class="sec-head"><h3>' + icon('plus') + 'Record leave or duty</h3><span class="muted small">Tip: click a day on the wallchart to start here</span></header>' +
    '<div class="wfm-form">' +
    '<label><span>Person</span><select id="wq-eid" data-act-change="wfm-prev">' + wfmPersonOpts(d.eid, true) + '</select></label>' +
    '<label><span>Type</span><select id="wq-type" data-act-change="wfm-qtype">' + wfmTypeOpts(ty) + '</select></label>' +
    '<label><span>From</span><input type="date" id="wq-from" data-act-change="wfm-prev" value="' + esc(d.from || todayISO()) + '"></label>' +
    '<label><span>To</span><input type="date" id="wq-to" data-act-change="wfm-prev" value="' + esc(d.to || d.from || todayISO()) + '"></label>' +
    (duty ? '<label class="sm"><span>Hours</span><input type="number" id="wq-hours" data-act-change="wfm-prev" min="0" step="0.5" value="' + esc(d.hours || (ty === 'overtime' ? 2 : 8)) + '"></label>' +
      (ty === 'overtime' ? '<label class="sm"><span>Of which night</span><input type="number" id="wq-night" data-act-change="wfm-prev" min="0" step="0.5" value="' + esc(d.night || 0) + '"></label>' : '')
      : '<label><span>Part of day</span><select id="wq-half" data-act-change="wfm-prev">' + WFM_HALF.map(h => '<option value="' + h[0] + '"' + ((d.half || '') === h[0] ? ' selected' : '') + '>' + h[1] + '</option>').join('') + '</select></label>') +
    '<label><span>Status</span><select id="wq-status">' + WFM_STATUS.slice(0, 2).map(s => '<option' + ((d.status || 'Approved') === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>' +
    '<label class="grow"><span>Note</span><input type="text" id="wq-note" placeholder="Optional" value="' + esc(d.note || '') + '"></label>' +
    '<button type="button" class="btn primary" data-act="wfm-add">' + icon('plus') + 'Add</button></div>' +
    '<p class="wfm-prev" id="wq-prev" aria-live="polite">' + wfmPrevHTML(Object.assign({ type: ty, from: d.from || todayISO(), to: d.to || d.from || todayISO() }, d)) + '</p></section>';
}
function wfmWallHTML() {
  const days = wfmWindow(); const t = todayISO(); const td = teamDays();
  const eng = wfmPeople(); const groups = groupsOf(); const lim = UI.wfmAll ? 9999 : Math.max(25, Number(UI.wfmN) || 25);
  const shown = eng.slice(0, lim);
  const head = '<tr><th class="wc-corner" scope="col">' + esc(tx('Engineer')) + '</th>' + days.map(d => { const dt = parseISO(d); const rest = td.indexOf(dt.getDay()) < 0; const hol = holidayOn(d); return '<th scope="col" class="wc-d' + (d === t ? ' today' : '') + (rest ? ' rest' : '') + (hol ? ' hol' : '') + '" title="' + esc(WEEKDAYS[dt.getDay()] + ' ' + fmtDate(d) + (hol ? ' · ' + hol.name : '')) + '"><span class="wd">' + WEEKDAYS[dt.getDay()].slice(0, 2) + '</span><span class="dn">' + dt.getDate() + '</span></th>'; }).join('') + '<th scope="col" class="wc-tail" title="Annual leave days left this year">Left</th></tr>';
  let body = ''; let lastG = null;
  shown.forEach(e => {
    const g = String(e.group || '').trim();
    if (groups.length && g !== lastG) { body += '<tr class="wc-grp"><th colspan="' + (days.length + 2) + '">' + esc(g || 'No group') + '</th></tr>'; lastG = g; }
    const bal = leaveBalance(e);
    body += '<tr><th scope="row">' + whoCell(e, 'profile') + '</th>' + days.map(d => { const c = dayCell(e, d); return '<td class="hm-c hm-' + c.b + (c.req ? ' req' : '') + (d === t ? ' today' : '') + '"><button type="button" data-act="wfm-cell" data-eid="' + e.id + '" data-d="' + d + '" title="' + esc(c.t + ' — click to record') + '" aria-label="' + esc(e.name + ', ' + c.t) + '">' + esc(c.v) + '</button></td>'; }).join('') +
      '<td class="wc-tail' + (bal.remaining < 0 ? ' bad-text' : '') + '" title="' + esc(bal.allowance + ' days (' + bal.why + ') · ' + bal.taken + ' taken · ' + bal.booked + ' booked' + (bal.pending ? ' · ' + bal.pending + ' requested' : '')) + '">' + round1(bal.remaining) + '</td></tr>';
  });
  if (!shown.length) body = '<tr><td colspan="' + (days.length + 2) + '" class="muted">No one matches.</td></tr>';
  const cov = coverageRows(activeEngineers().filter(e => inGroup(e, UI.wfmGroup || '')), days);
  const covBody = '<tr class="wc-grp cov"><th colspan="' + (days.length + 2) + '">On duty against the minimum headcount</th></tr>' + cov.map(r => '<tr class="cov"><th scope="row"><span class="hm-lbl">' + esc((r.g || (groups.length ? 'No group' : 'Whole team'))) + '</span><span class="muted small"> · min ' + (r.min == null ? '—' : r.min) + '</span></th>' + r.cells.map((c, i) => '<td class="hm-c hm-' + c.b + (days[i] === t ? ' today' : '') + '" title="' + esc(c.t) + '">' + esc(c.v) + '</td>').join('') + '<td class="wc-tail"></td></tr>').join('');
  const gsel = groups.length ? '<label class="rpt-f"><span>Group</span><select data-act-change="wfm-group" aria-label="Group"><option value="">All groups</option>' + groups.map(g => '<option' + (UI.wfmGroup === g ? ' selected' : '') + '>' + esc(g) + '</option>').join('') + '</select></label>' : '';
  const bar = '<div class="rpt-bar wfm-bar"><div class="btn-group"><button type="button" class="btn" data-act="wfm-shift" data-n="-7" aria-label="Previous week">' + icon('prev') + '</button><button type="button" class="btn" data-act="wfm-shift" data-n="0">Today</button><button type="button" class="btn" data-act="wfm-shift" data-n="7" aria-label="Next week">' + icon('next') + '</button></div>' +
    '<span class="wfm-range">' + esc(fmtShort(days[0]) + ' – ' + fmtDate(days[days.length - 1])) + '</span>' +
    '<div class="rpt-f"><span>Show</span>' + segHTML('wfmDays', [[14, '2 weeks'], [28, '4 weeks']], Number(UI.wfmDays) || 14, 'Days shown') + '</div>' + gsel +
    (activeEngineers().length > 8 ? '<label class="rpt-f find"><span>Find</span><input type="search" data-q="wfm" value="' + esc((UI.q && UI.q.wfm) || '') + '" placeholder="Name or group" aria-label="Find a person"></label>' : '') + '</div>';
  const more = eng.length > shown.length ? '<div class="more-row"><button type="button" class="btn" data-act="wfm-more">Show ' + Math.min(25, eng.length - shown.length) + ' more</button><button type="button" class="btn subtle" data-act="wfm-all">Show all ' + eng.length + '</button><span class="muted small">' + shown.length + ' of ' + eng.length + ' shown</span></div>' : '';
  return '<section class="card wfm-wall"><header class="sec-head"><h3>' + icon('cal') + 'Team wallchart</h3><span class="muted small">' + plural(eng.length, 'person', 'people') + ' · ? = requested, not yet approved</span></header>' + bar +
    '<div class="wc-wrap"><table class="wc' + ((Number(UI.wfmDays) || 14) > 14 ? ' long' : '') + '"><thead>' + head + '</thead><tbody>' + body + covBody + '</tbody></table></div>' + more + legendHTML('wfm') + legendHTML('cover') + '</section>';
}
function wfmLogFilter() {
  const m = UI.wfmMonth == null ? todayISO().slice(0, 7) : UI.wfmMonth;
  return W().entries.filter(x => {
    if (!x.eid || !x.from) return true;
    const e = engById(x.eid); if (!e) return false;
    if (UI.wfmGroup && !inGroup(e, UI.wfmGroup)) return false;
    if (UI.wfmStatus && x.status !== UI.wfmStatus) return false;
    if (m && !(String(x.from).slice(0, 7) <= m && String(entryEnd(x)).slice(0, 7) >= m)) return false;
    return true;
  }).sort((a, b) => (a.eid && a.from ? 1 : 0) - (b.eid && b.from ? 1 : 0) || String(b.from).localeCompare(String(a.from)));
}
const WFM_LOG_FIELD = {
  k: 'entries', t: 'rows', add: 'Add a row', cols: [
    { k: 'eid', l: 'Person', t: 'select', o: () => activeEngineers().slice().sort((a, b) => a.name.localeCompare(b.name)).map(e => ({ v: e.id, l: e.name })), w: 2.2 },
    { k: 'type', l: 'Type', t: 'select', o: () => WFM_TYPES.map(t => ({ v: t.id, l: t.l })), w: 2.5, def: 'annual' },
    { k: 'from', l: 'From', t: 'date', w: 1.5, def: () => todayISO() },
    { k: 'to', l: 'To', t: 'date', w: 1.5, def: () => todayISO() },
    { k: 'half', l: 'Part of day', t: 'select', o: WFM_HALF.map(h => ({ v: h[0], l: h[1] })), w: 1.2, def: '' },
    { k: 'hours', l: 'Hours', t: 'number', w: 0.75 },
    { k: 'night', l: 'Night h', t: 'number', w: 0.75 },
    { k: 'status', l: 'Status', t: 'select', o: WFM_STATUS, w: 1.6, def: 'Approved' },
    { k: 'comp', l: 'Holiday: pay or day off', t: 'select', o: WFM_COMP, w: 1.6 },
    { k: 'note', l: 'Note', t: 'text', w: 2 }]
};
function wfmLogHTML() {
  const path = 'manager/wfm/entries'; FIELD_REG[path] = WFM_LOG_FIELD;
  const arr = wfmLogFilter();
  const months = []; for (let i = -12; i <= 3; i++) { const d = parseISO(todayISO()); d.setDate(1); d.setMonth(d.getMonth() + i); months.push(toISO(d).slice(0, 7)); }
  const m = UI.wfmMonth == null ? todayISO().slice(0, 7) : UI.wfmMonth;
  const groups = groupsOf();
  const pend = W().entries.filter(x => x.status === 'Requested');
  const bar = '<div class="rpt-bar"><label class="rpt-f"><span>Month</span><select data-act-change="wfm-month" aria-label="Month"><option value=""' + (m === '' ? ' selected' : '') + '>All months</option>' + months.reverse().map(k => '<option value="' + k + '"' + (m === k ? ' selected' : '') + '>' + esc(monthLabel(k)) + '</option>').join('') + '</select></label>' +
    (groups.length ? '<label class="rpt-f"><span>Group</span><select data-act-change="wfm-group" aria-label="Group"><option value="">All groups</option>' + groups.map(g => '<option' + (UI.wfmGroup === g ? ' selected' : '') + '>' + esc(g) + '</option>').join('') + '</select></label>' : '') +
    '<label class="rpt-f"><span>Status</span><select data-act-change="wfm-status" aria-label="Status"><option value="">Any status</option>' + WFM_STATUS.map(s => '<option' + (UI.wfmStatus === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>' +
    '<span class="rpt-sp"></span><span class="muted small">' + plural(arr.filter(x => x.eid).length, 'entry', 'entries') + '</span></div>';
  const reqs = pend.length ? '<section class="card"><header class="sec-head"><h3>' + icon('check') + 'Requests to decide</h3><span class="muted small">' + pend.length + ' waiting</span></header><ul class="up-list">' +
    pend.sort((a, b) => String(a.from).localeCompare(String(b.from))).slice(0, 12).map(x => { const e = engById(x.eid); if (!e) return ''; const days = daysIn(x.from, entryEnd(x)); const pv = wfmPreview(x); const warn = pv.tone === 'bad' ? 'x' : '';
      return '<li class="up-it"><span class="dot ' + (warn ? 'bad' : pv.tone === 'watch' ? 'watch' : 'good') + '"></span><div class="up-t"><span class="up-h">' + esc(e.name + ' · ' + wfmType(x.type).l) + '</span><span class="up-s">' + esc(fmtShort(x.from) + (entryEnd(x) !== x.from ? ' – ' + fmtShort(entryEnd(x)) : '') + ' · ' + (wfmType(x.type).k === 'leave' ? pv.parts.join(' · ') : (x.hours ? x.hours + ' h' : plural(days.length, 'day')) + (pv.tone !== 'good' ? ' · ' + pv.parts.slice(1).join(' · ') : ''))) + '</span></div>' +
        '<button type="button" class="btn tiny" data-act="wfm-decide" data-id="' + x.id + '" data-v="Approved">Approve</button><button type="button" class="btn tiny subtle" data-act="wfm-decide" data-id="' + x.id + '" data-v="Declined">Decline</button></li>'; }).join('') + '</ul></section>' : '';
  return reqs + recentDecisionsHTML() + '<section class="card"><header class="sec-head"><h3>' + icon('list') + 'Leave & duty log</h3><span class="muted small">Edit in place · changes save as you type</span></header>' + bar + rowsHTML(WFM_LOG_FIELD, path, arr, W(), {}) +
    '<p class="muted small">Leave counts working days only — weekly rest days and public holidays are skipped. For duty, enter the hours worked; for overtime, also the night hours (sunset to sunrise in the Egypt preset), which earn the night premium.</p></section>';
}
/* would approving this leave take the person's group below its minimum? */
function impactOfLeave(e, x) {
  const g = String(e.group || '').trim(); const min = minStaffFor(g); if (min == null) return '';
  const list = activeEngineers().filter(p => String(p.group || '').trim() === g);
  const td = teamDays(); let worst = null;
  daysIn(x.from, entryEnd(x)).forEach(d => {
    if (td.indexOf(parseISO(d).getDay()) < 0 || holidayOn(d)) return;
    const n = list.reduce((t, p) => t + (p.id === e.id ? 0 : dayCell(p, d).avail), 0);
    if (n < min && (!worst || n < worst.n)) worst = { d, n };
  });
  return worst ? 'leaves ' + (g || 'the team') + ' at ' + worst.n + ' of ' + min + ' on ' + fmtShort(worst.d) : '';
}
function wfmChecksHTML() {
  const eng = activeEngineers().filter(e => inGroup(e, UI.wfmGroup || '')); const t = todayISO();
  const ck = wfmChecks(eng, addDays(t, -30), addDays(t, 27));
  const list = ck.length ? '<ul class="pc-flags wfm-checks">' + ck.slice(0, UI.wfmCkAll ? 999 : 15).map(c => '<li class="t-' + c.tone + '"><button type="button" class="link-btn strong" data-act="eng" data-id="' + c.e.id + '" data-tab="profile">' + esc(c.e.name) + '</button> — ' + esc(c.t) + '</li>').join('') + '</ul>' + (ck.length > 15 && !UI.wfmCkAll ? '<div class="more-row"><button type="button" class="btn" data-act="wfm-ckall">Show all ' + ck.length + '</button></div>' : '') : '<p class="pc-calm">' + icon('check') + 'No working-time issues in the last 30 days or the next 4 weeks.</p>';
  const s90 = addDays(t, -89); const mo = t.slice(0, 7) + '-01';
  const rows = eng.slice().sort((a, b) => a.name.localeCompare(b.name)).map(e => { const b = leaveBalance(e); const d90 = dutyStats(e, s90, t); const dm = dutyStats(e, mo, t); const owed = ck.filter(c => c.e === e && c.kind === 'rest').length; const sp = sickSpells(e, addDays(t, -364), t); return { e, b, d90, dm, owed, sp }; });
  const tbl = '<div class="table-scroll"><table class="plain wfm-tbl"><thead><tr><th>' + esc(tx('Engineer')) + '</th><th>Work days</th><th class="num">Allowance</th><th class="num">Taken</th><th class="num">Booked</th><th class="num">Requested</th><th>Left</th><th class="num">Sick days</th><th class="num" title="Separate sick-leave spells in the last 52 weeks">Sick spells · 52 wk</th><th class="num" title="Bradford factor: spells × spells × days, last 52 weeks">Bradford</th><th class="num">On-call days · 90 d</th><th class="num">Overtime h · month</th><th class="num">Rest days owed</th></tr></thead><tbody>' +
    rows.map(r => '<tr><td>' + whoCell(r.e, 'profile') + '</td><td>' + esc(patternLabel(r.e.workDays || wfmRules().workDays)) + '</td><td class="num" title="' + esc(r.b.why) + '">' + r.b.allowance + (r.b.carry ? '<span class="muted small"> incl. ' + r.b.carry + ' c/o</span>' : '') + '</td><td class="num">' + r.b.taken + '</td><td class="num">' + r.b.booked + '</td><td class="num">' + (r.b.pending || '') + '</td><td><span class="mini-bar"><i style="width:' + Math.max(0, Math.min(100, r.b.allowance ? (r.b.taken + r.b.booked) / r.b.allowance * 100 : 0)).toFixed(0) + '%"></i></span><b class="' + (r.b.remaining < 0 ? 'bad-text' : '') + '">' + round1(r.b.remaining) + '</b></td><td class="num">' + (r.b.sick || '') + '</td><td class="num">' + (r.sp.spells || '') + '</td><td class="num">' + (r.sp.score || '') + '</td><td class="num">' + (r.d90.oncall || '') + '</td><td class="num">' + (r.dm.otH || '') + '</td><td class="num ' + (r.owed ? 'bad-text' : '') + '">' + (r.owed || '') + '</td></tr>').join('') + '</tbody></table></div>';
  const months = rptMonths(6);
  const oc = svgHBars({ w: CW.half, items: rows.map(r => ({ label: r.e.name, value: r.d90.oncall, text: String(r.d90.oncall) })).filter(x => x.value).sort((a, b) => b.value - a.value).slice(0, 12), title: 'On-call days in the last 90 days', empty: 'No on-call recorded in the last 90 days.' });
  const ot = svgColumns({ w: CW.half, h: 240, labels: months.map(monthLabel), series: [{ name: 'Overtime hours', values: otByMonth(eng, months) }], title: 'Overtime hours by month' });
  const lt = leaveByType(eng);
  const donut = svgDonut({ w: CW.third, h: 200, parts: lt.map(x => ({ label: x.t.l, value: x.n, color: LV_COLORS[x.t.b][0] })), title: 'Leave days by type this year', empty: 'No leave recorded this year.' });
  return chartCard('Working-time checks', list, { icon: 'lock', wide: true, meta: esc(wfmRules().label || '') + ' · last 30 days and next 4 weeks' }) +
    '<div class="ch-grid two">' + chartCard('On-call load', oc, { icon: 'bolt', meta: 'fair rotation check' }) + chartCard('Overtime trend', ot, { icon: 'timer', meta: 'last six months' }) + '</div>' +
    '<div class="ch-grid two">' + chartCard('Leave by type', donut, { icon: 'sun', meta: todayISO().slice(0, 4) }) + chartCard('Who is away next', wfmNextAway(eng), { icon: 'cal', meta: 'next 4 weeks' }) + '</div>' +
    chartCard('Days away by month', wfmAbsenceChart(eng), { icon: 'chart', wide: true, meta: 'working days of approved leave, by type · ' + todayISO().slice(0, 4) }) +
    chartCard('Leave balances and duty', tbl + '<p class="muted small">Sick spells and the Bradford factor are a prompt for a supportive return-to-work conversation, never a judgement on their own. Leave out absence linked to disability, pregnancy or a long-term condition, follow your HR policy, and keep health details private.</p>', { icon: 'people', wide: true, meta: 'calendar year ' + todayISO().slice(0, 4) + ' · allowance includes days carried over' });
}
function wfmNextAway(eng) {
  const t = todayISO(); const end = addDays(t, 27); const it = [];
  eng.forEach(e => entriesOf(e).filter(x => wfmType(x.type).k === 'leave' && entryEnd(x) >= t && x.from <= end).forEach(x => it.push({ e, x })));
  it.sort((a, b) => a.x.from.localeCompare(b.x.from));
  if (!it.length) return '<div class="ch-empty">No leave in the next 4 weeks.</div>';
  return '<ul class="up-list">' + it.slice(0, 10).map(o => '<li class="up-it"><span class="dot ' + (o.x.status === 'Requested' ? 'watch' : 'good') + '"></span><div class="up-t"><span class="up-h">' + esc(o.e.name) + '</span><span class="up-s">' + esc(wfmType(o.x.type).l + ' · ' + fmtShort(o.x.from) + (entryEnd(o.x) !== o.x.from ? ' – ' + fmtShort(entryEnd(o.x)) : '') + ' · ' + plural(entryDays(o.x, o.e), 'working day') + (o.x.status === 'Requested' ? ' · requested' : '')) + '</span></div></li>').join('') + '</ul>' + (it.length > 10 ? '<p class="muted small">and ' + (it.length - 10) + ' more</p>' : '');
}
const WFM_RULE_SECTIONS = [
  { title: 'Hours and rest', fields: [
    { k: 'workDays', l: 'Team work week', t: 'select', o: () => WFM_PATTERNS.slice(1).map(p => ({ v: p[0], l: p[1] })), noBlank: true, rerender: true },
    { k: 'dayHours', l: 'Normal hours a day', t: 'number' }, { k: 'weekMax', l: 'Normal hours a week (limit)', t: 'number' },
    { k: 'breakHours', l: 'Breaks a day (hours)', t: 'number' }, { k: 'spanMax', l: 'Longest working day, start to finish (hours)', t: 'number' },
    { k: 'presenceMax', l: 'Most hours at work in a day, with overtime', t: 'number' }, { k: 'restAfter', l: 'Weekly rest due after this many days in a row', t: 'number' }] },
  { title: 'Overtime, rest days and holidays', fields: [
    { k: 'otDay', l: 'Daytime overtime premium (%)', t: 'number' }, { k: 'otNight', l: 'Night overtime premium (%)', t: 'number' },
    { k: 'restDay', l: 'Work on the weekly rest day earns', t: 'text', w: 2 }, { k: 'holiday', l: 'Work on a public holiday earns', t: 'text', w: 2 },
    { k: 'onCallPolicy', l: 'On-call (standby) policy — set by your organisation', t: 'textarea', w: 2, ph: 'e.g. allowance per on-call day, response time, how a call-out is paid' },
    { k: 'onCallRow', l: 'Most on-call weeks in a row', t: 'number' }] },
  { title: 'Leave', fields: [
    { k: 'annual', l: 'Annual leave days (standard)', t: 'number' }, { k: 'annualFirst', l: 'Annual leave days in the first year', t: 'number' },
    { k: 'annualLong', l: 'Annual leave days after 10 years', t: 'number' }, { k: 'casual', l: 'Casual leave days a year (inside annual leave)', t: 'number' },
    { k: 'minTake', l: 'Leave days each person should take a year', t: 'number' },
    { k: 'privateSick', l: 'Sick leave in shared PowerPoint and Word files and calendar files', t: 'select', o: ['Show as Away', 'Show as sick leave'], noBlank: true }] },
  { title: 'Basis', fields: [{ k: 'basis', l: 'Where these rules come from', t: 'textarea', w: 2 }] }
];
function wfmRulesHTML() {
  const R = wfmRules();
  const pre = '<section class="card"><header class="sec-head"><h3>' + icon('gear') + 'Working-time rules</h3></header><div class="inline-fields"><label>Start from <select data-act-change="wfm-preset" aria-label="Rules preset">' + Object.keys(WFM_PRESETS).map(k => '<option value="' + k + '"' + (R.preset === k ? ' selected' : '') + '>' + esc(WFM_PRESETS[k].label) + '</option>').join('') + '</select></label></div>' +
    '<p class="sec-help">The Egypt preset follows Labour Law No. 14 of 2025 (in force since 1 September 2025): 8 hours a day or 48 a week, at least one hour of breaks, a paid weekly rest of 24 hours after no more than 6 days, overtime at least 35% extra by day and 70% by night, at most 12 hours at work a day, an extra day’s wage plus a substitute rest day for working the rest day, and double pay or a substitute day for an official holiday. It is a starting point, not legal advice — confirm with HR or legal counsel.</p></section>';
  const groups = groupsOf();
  const key = g => (g || '__all').replace(/\//g, '∕');
  const ms = '<section class="card"><header class="sec-head"><h3>' + icon('people') + 'Minimum people on duty</h3><span class="muted small">Flags days that fall below it on the wallchart and in approvals</span></header><div class="wfm-min">' +
    (groups.length ? groups.concat(['']) : ['']).map(g => '<label><span>' + esc(g || (groups.length ? 'No group' : 'Whole team')) + '</span><input type="number" min="0" step="1" data-type="number" data-rerender="1" data-path="manager/wfm/minStaff/' + esc(key(g)) + '" value="' + esc(wfmNum((W().minStaff || {})[key(g)], '')) + '" placeholder="—"></label>').join('') + '</div></section>';
  const holF = { k: 'holidays', t: 'rows', add: 'Add a public holiday', cols: [{ k: 'date', l: 'Date', t: 'date', w: 1.4 }, { k: 'name', l: 'Holiday', t: 'text', w: 3.2 }, { k: 'loc', l: 'Location only (blank = everyone)', t: 'text', w: 2 }] };
  const hol = '<section class="card"><header class="sec-head"><h3>' + icon('sun') + 'Public holidays</h3><span class="muted small">' + plural((W().holidays || []).length, 'day') + ' · a Location limits a holiday to people whose Profile location matches it</span></header>' + renderField(holF, 'manager/wfm', W(), {}) + '</section>';
  return pre + renderSections(WFM_RULE_SECTIONS, 'settings/wfm', R, {}) + ms + hol;
}
/* minStaffFor uses the same safe key */
minStaffFor = function (g) { const m = W().minStaff || {}; return wfmNum(m[(g || '__all').replace(/\//g, '∕')], null); };

/* ---------------- Time & leave report tab ---------------- */
RPT_VIEWS.time = function (eng) {
  const t = todayISO(); const days = daysIn(t, addDays(t, 13));
  const tiles = tilesHTML(wfmTiles(eng));
  const hm = heatTableHTML({ corner: tx('Engineer'), cols: days.map(d => ({ l: WEEKDAYS[parseISO(d).getDay()].slice(0, 2) + ' ' + parseISO(d).getDate(), t: fmtDate(d) })), rows: eng.map(e => ({ head: whoCell(e, 'profile'), cells: days.map(d => { const c = dayCell(e, d); return { b: c.b + (c.req ? ' req' : ''), v: c.v, t: c.t }; }), tail: [esc(String(round1(leaveBalance(e).remaining)))] })), tail: ['Left'], legend: 'wfm', compact: true, tall: true });
  const cov = coverageRows(eng, days);
  const ch = heatTableHTML({ corner: 'Group', cols: days.map(d => ({ l: WEEKDAYS[parseISO(d).getDay()].slice(0, 2) + ' ' + parseISO(d).getDate(), t: fmtDate(d) })), rows: cov.map(r => ({ head: '<span class="hm-lbl">' + esc(r.g || 'Whole team') + '</span>', cells: r.cells.map(c => ({ b: c.b, v: c.v, t: c.t })), tail: [r.min == null ? '—' : String(r.min)] })), tail: ['Min'], legend: 'cover', compact: true });
  return tiles + chartCard('Availability heat map · next 2 weeks', hm, { icon: 'cal', wide: true, note: 'Leave, rest days, public holidays, on-call, rest-day and holiday work, overtime. ? = requested. Click a name to open the person.' }) +
    chartCard('Coverage heat map', ch, { icon: 'people', wide: true, meta: 'people available per day against the minimum' }) + wfmChecksHTML();
};
/* ---------------- one person's time & leave card ---------------- */
function personTimeHTML(e) {
  const t = todayISO(); const b = leaveBalance(e); const d90 = dutyStats(e, addDays(t, -89), t); const dm = dutyStats(e, t.slice(0, 7) + '-01', t);
  const ck = wfmChecks([e], addDays(t, -30), addDays(t, 27));
  const strip = stripHTML(daysIn(t, addDays(t, 27)).map(d => { const c = dayCell(e, d); return { b: c.b, t: c.t }; }));
  const up = upcomingLeave(e, 4);
  return '<section class="card p-time"><header class="sec-head"><h3>' + icon('cal') + 'Time & leave</h3><div class="btn-row"><button type="button" class="btn small" data-act="export" data-what="person-ics" data-eid="' + e.id + '">' + icon('cal') + 'Calendar file</button><button type="button" class="btn small" data-act="nav" data-view="schedule">Open the schedule</button></div></header>' +
    '<div class="mini-kpis"><div><b>' + round1(b.remaining) + '</b><span>leave days left of ' + b.allowance + (b.carry ? ' (incl. ' + b.carry + ' carried over)' : '') + '</span></div><div><b>' + b.taken + '</b><span>taken</span></div><div><b>' + b.booked + '</b><span>booked</span></div><div><b>' + d90.oncall + '</b><span>on-call days · 90 d</span></div><div><b>' + dm.otH + '</b><span>overtime h · month</span></div><div><b>' + (b.sick || 0) + '</b><span>sick days</span></div></div>' +
    '<div class="pc-strip"><span class="pc-k">Next 4 weeks · ' + esc(patternLabel(e.workDays || wfmRules().workDays)) + '</span>' + strip + '</div>' +
    (up.length ? '<ul class="up-list">' + up.map(x => '<li class="up-it"><span class="dot ' + (x.status === 'Requested' ? 'watch' : 'good') + '"></span><div class="up-t"><span class="up-h">' + esc(wfmType(x.type).l) + '</span><span class="up-s">' + esc(fmtShort(x.from) + (entryEnd(x) !== x.from ? ' – ' + fmtShort(entryEnd(x)) : '') + ' · ' + plural(entryDays(x, e), 'working day') + (x.status === 'Requested' ? ' · requested' : '')) + '</span></div></li>').join('') + '</ul>' : '<p class="muted small">No leave booked.</p>') +
    (ck.length ? '<ul class="pc-flags">' + ck.slice(0, 4).map(c => '<li class="t-' + c.tone + '">' + esc(c.t) + '</li>').join('') + '</ul>' : '') + '</section>';
}
{ const _rep = ENG_TAB_VIEWS.report; ENG_TAB_VIEWS.report = function (e) { return _rep(e) + personTimeHTML(e); }; }
/* Today: who is away and who is on call */
function awayTodayHTML(eng) {
  const t = todayISO(); const away = [], oc = [];
  eng.forEach(e => { const c = dayCell(e, t); if (c.kind === 'leave') away.push({ e, c }); if (c.oncall) oc.push(e); });
  const tm = addDays(t, 1); const back = eng.filter(e => dayCell(e, t).kind === 'leave' && dayCell(e, tm).kind !== 'leave');
  const pend = W().entries.filter(x => x.status === 'Requested' && entryEnd(x) >= t).length;
  return '<section class="card"><header class="sec-head"><h3>' + icon('cal') + 'Away & on call today</h3><button type="button" class="btn tiny" data-act="nav" data-view="schedule">Schedule</button></header>' +
    (away.length ? '<ul class="up-list">' + away.slice(0, 6).map(x => '<li class="up-it"><span class="dot muted"></span><div class="up-t"><span class="up-h">' + esc(x.e.name) + '</span><span class="up-s">' + esc(x.c.t.split(' · ').slice(1).join(' · ')) + '</span></div></li>').join('') + '</ul>' + (away.length > 6 ? '<p class="muted small">and ' + (away.length - 6) + ' more</p>' : '') : '<p class="muted small">Everyone is in today.</p>') +
    '<p class="small">' + icon('bolt') + ' On call: ' + (oc.length ? esc(oc.map(e => firstName(e.name)).join(', ')) : 'no one recorded') + (back.length ? ' · back tomorrow: ' + esc(back.map(e => firstName(e.name)).join(', ')) : '') + (pend ? ' · <button type="button" class="link-btn" data-act="wfm-open" data-tab="log">' + plural(pend, 'request') + ' to decide</button>' : '') + '</p></section>';
}

/* ---------------- First 1:1s prep ---------------- */
const FIRST_TABS = [['manager', 'With my manager', 'up'], ['team', 'With my team', 'people'], ['joiners', 'New joiners & buddies', 'star'], ['templates', 'Templates', 'mail']];
const FIRST_MGR_PREP = [['reread', 'Re-read the role description and write down three assumptions to test'], ['plan', 'Draft a one-page 30/60/90 hypothesis'], ['intro', 'Prepare your two-minute introduction and “working with me” notes'], ['facts', 'Collect what you know about the team: size, roles, locations, metrics, priorities'], ['qs', 'Choose the questions that matter most'], ['agenda', 'Send a short agenda 24 hours ahead and invite your manager’s topics'], ['listen', 'Plan to listen for most of the meeting and capture every agreement']];
const FIRST_MGR_AFTER = [['recap', 'Send a recap of the agreements within 24 hours'], ['update', 'Update the 30/60/90 plan with what you heard and share it'], ['book', 'Book the recurring 1:1 and the meetings with the people named'], ['running', 'Start a running agenda so no topic is lost between 1:1s']];
const FIRST_LEAVE = [['success', 'A shared picture of success at 30, 60 and 90 days, and for the year'], ['priorities', 'Your top three priorities and the early win your manager values most'], ['team', 'An honest briefing on the team you inherit'], ['ways', 'Working agreements: cadence, updates, decisions, escalation'], ['people', 'The people to meet in your first month']];
const FIRST_WWM = [['strengths', 'Strengths you bring'], ['how', 'How you work best'], ['need', 'What you need from your manager'], ['dev', 'Your development goals'], ['pattern', 'Working pattern'], ['style', 'Management style that suits you']];
const FIRST_TEAM_PREP = [['handover', 'Ask your manager (and HR where relevant) for a handover: structure, open roles, recent cycles, planned leave, anything sensitive'], ['work', 'Review the team’s work: metrics, backlog, escalations, customer feedback'], ['note', 'Send the introduction note with the five questions'], ['book', 'Book 45 minutes with each person within the first two weeks — sensitive situations and key people first'], ['wwm', 'Prepare your “working with me” page'], ['meeting', 'Hold a 30-minute team meeting in week one']];
const FIRST_AGENDA_MGR = [['Personal connection and working styles', 10], ['The role, the mission and what success looks like', 15], ['The team you inherit', 10], ['First priorities and quick wins', 10], ['How we work together', 10], ['Support, development and next steps', 5]];
const FIRST_AGENDA_TEAM = [['Welcome and your introduction', 5], ['Getting to know them', 10], ['Their role and current work', 10], ['The team and ways of working', 10], ['Growth', 5], ['Working rhythm and next steps', 5]];
const FIRST_COVER = [['The business', 'Purpose, how success is measured, customers and partners, current challenges, the planning cycle, what to read', 'Questions from your reading, a plan to learn customers’ needs, partners to meet early'], ['The job', 'Responsibilities, success criteria and 90-day focus, how performance works, standing meetings, your buddy, tools, required training', 'Your first priorities, two or three quick-win ideas, training done, tools or access still needed'], ['Working together', 'Where and when the team works, channels, feedback, their style and what they value, 1:1 rhythm and agenda', 'Your feedback preference, the style that suits you, your hours and commitments, a 1:1 at least every two weeks']];
const FIRST_BUDDY = [['Experience', 'At least a year of service, ideally a peer, performs strongly and knows the job and the organisation'], ['Availability', 'Based mainly at the new joiner’s location, keen to do it and given the time; after a relocation, someone who made the same move'], ['Character', 'A clear, patient communicator, positive and well regarded, a role model for the company’s values'], ['Commitment', 'A 90-day cycle with regular 1:1s, help finding the way around, a reliable source of answers']];
const FIRST_JOINER_FIELD = { k: 'joiners', t: 'rows', add: 'Add a new joiner', cols: [
  { k: 'eid', l: 'New joiner', t: 'select', o: () => activeEngineers().slice().sort((a, b) => a.name.localeCompare(b.name)).map(e => ({ v: e.id, l: e.name })), w: 2 },
  { k: 'start', l: 'Starts', t: 'date', w: 1.4 },
  { k: 'buddy', l: 'Buddy', t: 'select', o: () => activeEngineers().slice().sort((a, b) => a.name.localeCompare(b.name)).map(e => ({ v: e.id, l: e.name })), w: 2 },
  { k: 'asked', l: 'Buddy asked', t: 'date', w: 1.4 },
  { k: 'first', l: 'First 1:1', t: 'date', w: 1.4 },
  { k: 'business', l: 'The business', t: 'select', o: ['Not started', 'In progress', 'Done'], w: 1.4, def: 'Not started' },
  { k: 'job', l: 'The job', t: 'select', o: ['Not started', 'In progress', 'Done'], w: 1.4, def: 'Not started' },
  { k: 'styles', l: 'Working styles', t: 'select', o: ['Not started', 'In progress', 'Done'], w: 1.4, def: 'Not started' },
  { k: 'd30', l: 'Day-30 buddy check', t: 'date', w: 1.4 },
  { k: 'notes', l: 'Notes', t: 'text', w: 2 }] };
const FIRST_THEME_FIELD = { k: 'themes', t: 'rows', add: 'Add a theme', cols: [{ k: 'theme', l: 'Theme', t: 'text', w: 3 }, { k: 'who', l: 'Raised by', t: 'text', w: 2 }, { k: 'quick', l: 'Quick win?', t: 'select', o: ['Yes', 'No'], w: 1 }, { k: 'action', l: 'Action', t: 'text', w: 3 }, { k: 'owner', l: 'Owner and date', t: 'text', w: 1.8 }] };
const FIRST_AGREE_FIELD = { k: 'agreements', t: 'rows', add: 'Add an agreement', cols: [{ k: 'item', l: 'Agreement', t: 'text', w: 2.4 }, { k: 'what', l: 'What we agreed', t: 'text', w: 3.4 }, { k: 'owner', l: 'Owner', t: 'text', w: 1.2 }, { k: 'by', l: 'By when', t: 'date', w: 1.3 }] };
function FR() { if (!S.manager.first) S.manager.first = defaultFirst(); return S.manager.first; }
function checksHTML(base, list, obj) { return '<div class="ck-list">' + list.map(([k, l]) => '<label class="check"><input type="checkbox" data-type="bool" data-rerender="1" data-path="' + esc(base + '/' + k) + '"' + ((obj || {})[k] ? ' checked' : '') + '><span>' + esc(l) + '</span></label>').join('') + '</div>'; }
function agendaHTML(list) { const tot = list.reduce((a, x) => a + x[1], 0); return '<ol class="agenda-list">' + list.map(x => '<li><span>' + esc(x[0]) + '</span><b>' + x[1] + ' min</b></li>').join('') + '<li class="tot"><span>Total</span><b>' + tot + ' min</b></li></ol>'; }
function firstProgress() {
  const F = FR(); const mp = FIRST_MGR_PREP.filter(x => F.mgr.prep[x[0]]).length + FIRST_MGR_AFTER.filter(x => F.mgr.after[x[0]]).length;
  const eng = activeEngineers(); const met = eng.filter(e => lastSession(e, 'discovery')).length;
  return { mgr: mp, mgrN: FIRST_MGR_PREP.length + FIRST_MGR_AFTER.length, met, n: eng.length, agreed: F.mgr.agreements.filter(a => a.what).length, agreeN: F.mgr.agreements.length, themes: F.team.themes.filter(x => x.theme).length, joiners: F.joiners.filter(j => j.eid).length };
}
VIEWS.first = function () {
  const F = FR(); const tab = FIRST_TABS.some(t => t[0] === UI.route.tab) ? UI.route.tab : 'manager'; UI.route.tab = tab;
  const p = firstProgress();
  const tabs = '<nav class="tabs rpt-tabs" aria-label="First 1:1s sections">' + FIRST_TABS.map(t => '<button type="button" class="tab' + (tab === t[0] ? ' on' : '') + '" data-act="first-tab" data-tab="' + t[0] + '"' + (tab === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[2]) + esc(t[1]) + '</button>').join('') + '</nav>';
  const tiles = tilesHTML([
    { label: 'Manager 1:1 prep', value: p.mgr + '/' + p.mgrN, sub: 'before and after steps done', tone: p.mgr === p.mgrN ? 'good' : '', icon: 'up' },
    { label: 'Agreements captured', value: p.agreed + '/' + p.agreeN, sub: F.mgr.date ? 'first 1:1 on ' + fmtShort(F.mgr.date) : 'set the date of your first 1:1', tone: p.agreed === p.agreeN ? 'good' : '', icon: 'check' },
    { label: 'First 1:1s with the team', value: p.met + '/' + p.n, sub: 'discovery 1:1s held', tone: p.n && p.met === p.n ? 'good' : p.met ? '' : 'watch', icon: 'people' },
    { label: 'Themes played back', value: String(p.themes), sub: p.joiners ? plural(p.joiners, 'new joiner') + ' tracked' : 'from the first round of 1:1s', tone: '', icon: 'chat' }]);
  let body = '';
  const base = 'manager/first';
  if (tab === 'manager') {
    body = '<div class="ch-grid two">' +
      '<section class="card"><header class="sec-head"><h3>' + icon('timer') + 'In the week before</h3></header><div class="fgrid">' + renderField({ k: 'date', l: 'Date of the first 1:1', t: 'date', rerender: true }, base + '/mgr', F.mgr) + renderField({ k: 'time', l: 'Start time', t: 'text', ph: '10:00' }, base + '/mgr', F.mgr) + renderField({ k: 'with', l: 'With', t: 'text', ph: S.settings.myManager || 'Your manager' }, base + '/mgr', F.mgr) + '</div>' +
      '<div class="btn-row"><button type="button" class="btn small" data-act="export" data-what="invite-ics" data-k="mgr">' + icon('cal') + 'Download the invite</button><button type="button" class="btn small" data-act="first-print" data-k="mgr">' + icon('print') + 'Print the meeting sheet</button></div>' + checksHTML(base + '/mgr/prep', FIRST_MGR_PREP, F.mgr.prep) + '</section>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('target') + 'Leave the meeting with these five things</h3></header><div class="fgrid">' + FIRST_LEAVE.map(x => renderField({ k: x[0], l: x[1], t: 'textarea', rows: 2, w: 2 }, base + '/mgr/leave', F.mgr.leave)).join('') + '</div></section></div>' +
      '<div class="ch-grid two"><section class="card"><header class="sec-head"><h3>' + icon('note') + 'Your two-minute introduction</h3></header>' + renderField({ k: 'intro', l: 'Where you come from, what you are known for, what you want to get right first', t: 'textarea', rows: 6, w: 2 }, base + '/mgr', F.mgr) + '</section>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('timer') + 'Suggested 60-minute agenda</h3></header>' + agendaHTML(FIRST_AGENDA_MGR, 'mgr') + '<p class="muted small">Only 30 minutes? Cover the role and success, your priorities and the working agreements, then book a second session within the week.</p></section></div>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('up') + 'What your manager is likely to cover — and what to have ready</h3></header><div class="table-scroll"><table class="plain"><thead><tr><th>Area</th><th>What your manager may share or ask</th><th>What to have ready</th></tr></thead><tbody>' + FIRST_COVER.map(r => '<tr><td><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>').join('') + '</tbody></table></div><p class="muted small">If an area has not come up by the end of week three, raise it yourself.</p></section>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('chat') + 'Questions to ask your manager</h3><span class="muted small">Pick the ones that matter most — the list is in Settings › Questions</span></header>' + qaHTML(base + '/mgr/qa', F.mgr.qa || [], 'firstManager') + '</section>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('readme') + 'Working with me — what to share</h3><button type="button" class="btn small" data-act="first-copy" data-t="wwm">' + icon('copy') + 'Copy as text</button></header><div class="fgrid">' + FIRST_WWM.map(x => renderField({ k: x[0], l: x[1], t: 'textarea', rows: 2 }, base + '/mgr/wwm', F.mgr.wwm)).join('') + '</div></section>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('check') + 'Agreements to capture</h3><button type="button" class="btn small" data-act="first-copy" data-t="recap">' + icon('copy') + 'Copy the recap email</button></header>' + renderField(FIRST_AGREE_FIELD, base + '/mgr', F.mgr) + '</section>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('next') + 'After the meeting</h3></header>' + checksHTML(base + '/mgr/after', FIRST_MGR_AFTER, F.mgr.after) + '</section>';
  } else if (tab === 'team') {
    const eng = activeEngineers().slice().sort((a, b) => (lastSession(a, 'discovery') ? 1 : 0) - (lastSession(b, 'discovery') ? 1 : 0) || a.name.localeCompare(b.name));
    const lim = UI.firstAll ? 9999 : 20;
    const st = '<div class="table-scroll"><table class="plain"><thead><tr><th>' + esc(tx('Engineer')) + '</th><th>Group</th><th>First 1:1</th><th></th></tr></thead><tbody>' + eng.slice(0, lim).map(e => { const d = lastSession(e, 'discovery'); return '<tr><td>' + whoCell(e, 'sessions') + '</td><td>' + esc(e.group || '') + '</td><td>' + (d ? pill('Done') + ' ' + esc(fmtShort(d.date)) : '<span class="muted">Not yet</span>') + '</td><td class="num">' + (d ? '' : '<button type="button" class="btn tiny" data-act="new-session" data-eid="' + e.id + '" data-type="discovery">Start first 1:1</button>') + '</td></tr>'; }).join('') + '</tbody></table></div>' + (eng.length > lim ? '<div class="more-row"><button type="button" class="btn" data-act="first-all">Show all ' + eng.length + '</button></div>' : '');
    body = '<div class="ch-grid two"><section class="card"><header class="sec-head"><h3>' + icon('timer') + 'Before you meet the team</h3></header><div class="fgrid">' + renderField({ k: 'meetingDate', l: 'Team meeting in week one', t: 'date' }, base + '/team', F.team) + renderField({ k: 'meetingTime', l: 'Start time', t: 'text', ph: '10:00' }, base + '/team', F.team) + '</div>' +
      '<div class="btn-row"><button type="button" class="btn small" data-act="export" data-what="invite-ics" data-k="team">' + icon('cal') + 'Download the team meeting invite</button><button type="button" class="btn small" data-act="first-print" data-k="team">' + icon('print') + 'Print a first 1:1 sheet</button></div>' + checksHTML(base + '/team/prep', FIRST_TEAM_PREP, F.team.prep) + '</section>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('timer') + 'Suggested 45-minute first 1:1</h3></header>' + agendaHTML(FIRST_AGENDA_TEAM, 'team') + '<p class="muted small">The first 1:1 is about trust, not decisions. Listen most of the time, and avoid commitments on pay, promotion or structure until you have the full picture.</p></section></div>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('chat') + 'The five pre-read questions</h3><button type="button" class="btn small" data-act="first-copy" data-t="intro">' + icon('copy') + 'Copy the introduction note</button></header>' + renderField({ k: 'preRead', l: 'Sent with your introduction note — one per line', t: 'lines', rows: 5, w: 2 }, base + '/team', F.team) + '<p class="muted small">The rest of the questions are in each person’s discovery 1:1 (Settings › Questions › Discovery).</p></section>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('people') + 'First 1:1 with each person</h3><span class="muted small">' + p.met + ' of ' + p.n + ' held</span></header>' + st + '</section>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('trend') + 'Play back what you heard</h3><button type="button" class="btn small" data-act="first-copy" data-t="playback">' + icon('copy') + 'Copy the playback</button></header><p class="muted small">Within a week of the last first 1:1 — quick wins first.</p>' + renderField(FIRST_THEME_FIELD, base + '/team', F.team) + '</section>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('lock') + 'Pitfalls to avoid</h3></header><ul class="plain-list"><li>Changing too much before you understand why things are the way they are.</li><li>Measuring everything against your previous team.</li><li>Promising outcomes on pay, promotion or structure too early.</li><li>Moving or cancelling 1:1s in the first weeks — reliability builds trust.</li><li>Letting actions from a first 1:1 go quiet — close every one visibly.</li></ul></section>';
  } else if (tab === 'joiners') {
    body = '<section class="card"><header class="sec-head"><h3>' + icon('star') + 'New joiners and onboarding buddies</h3><button type="button" class="btn small" data-act="first-copy" data-t="buddy">' + icon('copy') + 'Copy the buddy request</button></header><p class="sec-help">Hold the first 1:1 in their first week and meet at least every two weeks. Spread the three areas — the business, the job and working styles — across the first month.</p>' + renderField(FIRST_JOINER_FIELD, base, F) + joinerInvitesHTML(F) + '</section>' +
      '<div class="ch-grid two"><section class="card"><header class="sec-head"><h3>' + icon('check') + 'Choosing a buddy</h3></header><div class="table-scroll"><table class="plain"><tbody>' + FIRST_BUDDY.map(r => '<tr><td><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td></tr>').join('') + '</tbody></table></div></section>' +
      '<section class="card"><header class="sec-head"><h3>' + icon('next') + 'After you choose the buddy</h3></header><ul class="plain-list"><li>Ask them and agree the time commitment, with their own manager too if that is not you.</li><li>Protect that time and add the buddy role to their core priorities as a development activity.</li><li>Introduce the buddy in the new joiner’s first 1:1 and say what they are especially good at.</li><li>Check at around day 30 that the pairing works, and adjust it if it does not.</li></ul></section></div>';
  } else {
    body = FIRST_TPL_KEYS.map(k => { const T = firstTemplate(k); return '<section class="card"><header class="sec-head"><h3>' + icon('mail') + esc(T.title) + '</h3><button type="button" class="btn small" data-act="first-copy" data-t="' + k + '">' + icon('copy') + 'Copy</button></header><p class="muted small">' + esc(T.when) + '</p><pre class="tpl">' + esc('Subject: ' + T.subject + '\n\n' + T.body) + '</pre></section>'; }).join('');
  }
  return { title: 'First 1:1s prep', sub: 'Both sides of a new role: your first 1:1 with your manager and your first 1:1s with your team', html: tabs + tiles + body };
};
function firstTemplate(k) {
  const F = FR(); const me = S.settings.managerName || '[your name]'; const mgr = firstName(F.mgr.with || S.settings.myManager) || '[first name]';
  const sign = '\n\nBest regards,\n' + (firstName(me) || me);
  const ag = F.mgr.agreements || []; const val = t => { const a = ag.find(x => normAg(x.item) === normAg(t)); return a && a.what ? a.what : '[' + t.toLowerCase() + ']'; };
  if (k === 'agenda') return { title: 'Agenda note to your manager', when: 'Send it 24 hours before the meeting.', subject: 'Agenda for our first 1:1', body: 'Hi ' + mgr + ',\n\nThank you for making time for our first 1:1. Here is what I would like to cover; please add anything you want to discuss.\n\n• How we each like to work\n• What success looks like at 30, 60 and 90 days, and for the year\n• The business: our customers, key metrics, current initiatives and what you recommend I read first\n• Your view of the team: strengths, gaps and anything sensitive\n• My first three priorities and one early win\n• How we work together: cadence, updates, decisions and escalation\n• The people I should meet in my first month\n• Getting set up: standing meetings, tools, training and my onboarding buddy\n\nI will bring a first draft of my 30/60/90-day plan for us to shape together.' + sign };
  if (k === 'recap') return { title: 'Recap email after the meeting', when: 'Send it within 24 hours — it is built from the agreements you captured.', subject: 'Recap of our first 1:1 and next steps', body: 'Hi ' + mgr + ',\n\nThank you for your time today. Here is my summary so that we are aligned:\n\n' + (F.mgr.leave.success ? '• Success at 90 days: ' + F.mgr.leave.success + '\n' : '') + ag.filter(a => a.item).map(a => '• ' + a.item + ': ' + (a.what || '[what we agreed]') + (a.owner ? ' (' + a.owner + (a.by ? ', by ' + fmtShort(a.by) : '') + ')' : '')).join('\n') + '\n\nPlease let me know if I have missed or misread anything.' + sign };
  if (k === 'intro') return { title: 'Introduction note to your new team', when: 'Send it in week one, before the first 1:1s.', subject: 'Hello from your new manager', body: 'Hi team,\n\nI am delighted to be joining you as ' + (S.settings.managerTitle || '[role title]') + '. Over the next two weeks I would like to meet each of you 1:1 for 45 minutes, mainly to listen. I want to understand your work, what is going well, what gets in your way and what you need from me.\n\nIf you have a few minutes beforehand, please think about these five questions. Notes are welcome but not required.\n\n' + (F.team.preRead || FIRST_PREREAD).filter(Boolean).map(q => '• ' + q).join('\n') + '\n\nYou will see an invitation from me shortly. I am looking forward to getting to know you.' + sign };
  if (k === 'invite') return { title: 'Invitation for each first 1:1', when: 'Book 45 minutes with each person and paste this into the invitation.', subject: 'Getting to know each other: our first 1:1', body: 'Hi [first name],\n\nI would like to use this time to get to know you and to understand your work: what is going well, what gets in your way and what you need from me. There is nothing to prepare beyond the five questions in my introduction note, and notes are optional. If this time does not suit you, please suggest another.' + sign };
  return { title: 'Asking a colleague to be an onboarding buddy', when: 'Send it a week or two before the new joiner starts; copy the colleague’s manager if that is not you.', subject: 'Would you be [new joiner]’s onboarding buddy?', body: 'Hi [first name],\n\n[New joiner] joins us on [date] as [role title]. I would like you to be their onboarding buddy, because [your reason].\n\nThe role covers their first 90 days and involves:\n• A regular 1:1 with them throughout those 90 days.\n• Helping them find their way around the office, our tools and how work gets done here.\n• Being their first point of contact for questions, so they always know where to turn.\n\nI expect it to take about [time] a week at the start, and less once they settle in. I will protect that time, and we will add the role to your core priorities as a development activity.\n\nWould you be happy to take this on?' + sign };
}
function normAg(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }

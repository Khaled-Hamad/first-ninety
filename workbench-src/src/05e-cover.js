/* =====================================================================
   v3.5 screens: Weekend cover tab · request preview · absence by month ·
   recent decisions · calendar files · meeting clock · print sheets
   ===================================================================== */
WFM_TABS.splice(3, 0, ['cover', 'Weekend cover', 'sun']);
{
  const _wem = wfmExportMenu;
  wfmExportMenu = function () { return _wem().concat([{ head: 'Calendar & print' }, { l: 'Calendar file for Outlook: leave, on-call, holidays', ft: 'ics', a: 'data-act="export" data-what="team-ics"' }, { l: 'Print the wallchart', i: 'print', a: 'data-act="wfm-print"' }]); };
}
/* the rota as it stands: who is already on, who the plan would add, the substitute rest days */
function coverRota() {
  return planCover().map(r => {
    const subs = r.on.map(e => { const x = entriesOf(e).find(y => isCoverEntry(y) && y.from === r.d); if (!x) return null; const s = entriesOf(e).find(y => y.type === 'subst' && y.from > r.d && y.from <= addDays(r.d, 13) && (!x.plan || y.plan === x.plan)); return { e, d: s ? s.from : '' }; }).filter(Boolean);
    return Object.assign(r, { subs });
  });
}
function coverStatus(r) { const per = coverPer(); if (r.on.length >= per) return 'Covered'; if (r.short > 0) return 'Short by ' + r.short; return 'Suggested'; }
function wfmCoverHTML() {
  const C = CV(); const o = coverOptions(); const groups = groupsOf(); const base = 'settings/wfm/cover';
  const dayOpts = weekOrder().map(d => ({ v: String(d), l: WEEKDAYS[d] + (o.td.indexOf(d) >= 0 ? ' (a team work day)' : '') }));
  const setup = '<section class="card"><header class="sec-head"><h3>' + icon('gear') + 'Cover set-up</h3><span class="muted small">The June plan for Saturday cover, worked out with your rules and your team</span></header><div class="fgrid cover-set">' +
    renderField({ k: 'day', l: 'Day to cover', t: 'select', o: dayOpts, noBlank: true, rerender: true }, base, C) +
    (groups.length ? renderField({ k: 'group', l: 'Who can cover', t: 'select', o: [{ v: '', l: 'Whole team' }].concat(groups.map(g => ({ v: g, l: g }))), noBlank: true, rerender: true }, base, C) : '') +
    renderField({ k: 'perDay', l: 'People needed on the day', t: 'number', rerender: true }, base, C) +
    renderField({ k: 'weeks', l: 'Weeks to plan', t: 'select', o: [4, 8, 13, 26].map(n => ({ v: n, l: n + ' weeks' })), noBlank: true, num: true, rerender: true }, base, C) +
    renderField({ k: 'from', l: 'Starting from', t: 'date', rerender: true }, base, C) + '</div>' +
    renderField({ k: 'inFiles', l: 'Include weekend cover in the team deck, the schedule workbook and the Word report', t: 'check', rerender: true }, base, C) + '</section>';
  if (o.teamDay) return setup + '<section class="card"><p class="pc-calm">' + icon('info') + esc(o.dayName + ' is already a team work day. Choose a weekly rest day to plan cover for it.') + '</p></section>';
  const card = which => {
    const title = which === 1 ? 'Voluntary extra day' : 'Shifted work week';
    const strip = coverStrip(o, which);
    const shiftSel = which === 2 && shiftPatterns(o.day).length > 1 ? '<div class="cover-shift">' + renderField({ k: 'shift', l: 'Shifted week', t: 'select', o: shiftPatterns(o.day).map(p => ({ v: p.key, l: p.label })), noBlank: true, rerender: true }, base, Object.assign({}, C, { shift: o.sh.key })) + '</div>' : '';
    return '<section class="card cover-opt"><header class="cover-h"><span class="cover-badge">Option ' + which + '</span><h3>' + esc(title) + (which === 2 ? ' · ' + esc(o.sh.label) : '') + '</h3></header>' +
      '<div class="cover-strip" role="list">' + strip.map(c => '<div role="listitem" class="cs-d hm-' + c.b + (c.d === o.day ? ' key' : '') + '"><b>' + esc(WEEKDAYS[c.d].slice(0, 3)) + '</b><span>' + esc(c.l) + '</span></div>').join('') + '</div>' + shiftSel +
      '<ul class="cover-pts">' + coverBullets(o, which).map(b => '<li>' + esc(b) + '</li>').join('') + '</ul>' +
      '<div class="cover-ban">' + icon('warn') + '<span>' + esc(coverBanner(o, which)) + '</span></div></section>';
  };
  const opts = '<div class="ch-grid two cover-opts">' + card(1) + card(2) + '</div>';
  /* option 1: the rota */
  const rota = coverRota(); const plans = (W().plans || []).slice().reverse();
  const rows = rota.map(r => { const st = coverStatus(r); return '<tr><td><b>' + esc(WEEKDAYS[parseISO(r.d).getDay()].slice(0, 3) + ' ' + fmtShort(r.d)) + '</b>' + (holidayOn(r.d) ? '<span class="muted small"> · ' + esc(holidayOn(r.d).name || 'holiday') + '</span>' : '') + '</td>' +
    '<td>' + (r.on.length ? r.on.map(e => esc(e.name)).join('<br>') : '<span class="muted">—</span>') + '</td>' +
    '<td>' + (r.pick.length ? r.pick.map(p => esc(p.e.name)).join('<br>') : '<span class="muted">—</span>') + '</td>' +
    '<td>' + r.subs.map(s => esc(firstName(s.e.name) + ': ' + (s.d ? fmtShort(s.d) : 'not booked'))).concat(r.pick.map(p => p.sub ? esc(firstName(p.e.name) + ': ' + WEEKDAYS[parseISO(p.sub.d).getDay()].slice(0, 3) + ' ' + fmtShort(p.sub.d)) : '<span class="bad-text">' + esc(firstName(p.e.name)) + ': no free day</span>')).join('<br>') + '</td>' +
    '<td>' + pill(st === 'Covered' ? 'On track' : st === 'Suggested' ? 'Planned' : 'At risk') .replace(/>[^<]*<\/span>$/, '>' + esc(st) + '</span>') + '</td></tr>'; }).join('');
  const toAdd = rota.reduce((t, r) => t + r.pick.length, 0);
  const rotaCard = '<section class="card"><header class="sec-head"><h3>' + icon('cal') + 'Option 1 — the rota for the next ' + plural(o.weeks, 'week') + '</h3><span class="muted small">Fewest cover days goes first · nobody two weeks running · substitute day where the group has most people to spare</span></header>' +
    '<div class="table-scroll"><table class="plain cover-tbl"><thead><tr><th>' + esc(o.dayName) + '</th><th>Already working</th><th>Suggested to add</th><th>Substitute rest day</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="row-between wrap cover-act"><div class="inline-fields"><label>Add as <select data-act-change="cover-status" aria-label="Status of the new entries">' + ['Approved', 'Requested'].map(s => '<option' + ((C.status || 'Approved') === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label></div>' +
    '<button type="button" class="btn primary" data-act="cover-apply"' + (toAdd ? '' : ' disabled') + '>' + icon('plus') + (toAdd ? 'Add ' + plural(toAdd, 'cover day') + ' and their substitute days' : 'Nothing to add') + '</button></div>' +
    (plans.length ? '<ul class="up-list cover-plans">' + plans.slice(0, 6).map(p => '<li class="up-it"><span class="dot good"></span><div class="up-t"><span class="up-h">' + esc('Rota added ' + fmtShort(p.made)) + '</span><span class="up-s">' + esc(fmtShort(p.from) + ' – ' + fmtShort(p.to) + ' · ' + plural(p.n, 'cover day') + ' · ' + plural(p.s, 'substitute day')) + '</span></div><button type="button" class="btn tiny subtle" data-act="cover-undo" data-id="' + esc(p.id) + '">Remove</button></li>').join('') + '</ul>' : '') + '</section>';
  /* option 2: who moves to the shifted week */
  const pool = o.pool.slice().sort((a, b) => a.name.localeCompare(b.name));
  if (!UI.coverPick || UI.coverPickKey !== o.sh.key) { UI.coverPick = pool.filter(e => e.workDays === o.sh.key).map(e => e.id); UI.coverPickKey = o.sh.key; }
  const picked = new Set(UI.coverPick);
  const before = weekCounts(pool, workDaysOf), after = weekCounts(pool, e => picked.has(e.id) ? o.sd : (e.workDays === o.sh.key ? teamDays() : workDaysOf(e)));
  const typ = '<table class="plain cover-week"><thead><tr><th>Typical week</th>' + weekOrder().map(d => '<th class="num">' + esc(WEEKDAYS[d].slice(0, 3)) + '</th>').join('') + '</tr></thead><tbody>' +
    '<tr><td>Working now</td>' + weekOrder().map(d => '<td class="num">' + before[d] + '</td>').join('') + '</tr>' +
    '<tr><td><b>With the change</b></td>' + weekOrder().map(d => { const low = o.min != null && o.td.indexOf(d) >= 0 && after[d] < o.min; return '<td class="num' + (low ? ' bad-text' : '') + '"><b>' + after[d] + '</b></td>'; }).join('') + '</tr>' +
    (o.min != null ? '<tr><td class="muted">Minimum</td>' + weekOrder().map(d => '<td class="num muted">' + (o.td.indexOf(d) >= 0 ? o.min : '') + '</td>').join('') + '</tr>' : '') + '</tbody></table>';
  const lim = UI.coverAll ? 999 : 24;
  const people = '<div class="cover-people">' + pool.slice(0, lim).map(e => '<label class="check"><input type="checkbox" data-act-change="cover-pick" value="' + e.id + '"' + (picked.has(e.id) ? ' checked' : '') + '><span>' + esc(e.name) + ' <span class="muted small">· ' + esc(patternLabel(e.workDays || wfmRules().workDays)) + ' · ' + coverCount(e, addDays(todayISO(), -182), todayISO()) + ' cover days in 6 months</span></span></label>').join('') + '</div>' + (pool.length > lim ? '<div class="more-row"><button type="button" class="btn" data-act="cover-all">Show all ' + pool.length + '</button></div>' : '');
  const shiftCard = '<section class="card"><header class="sec-head"><h3>' + icon('people') + 'Option 2 — who moves to ' + esc(o.sh.label) + '</h3><span class="muted small">' + picked.size + ' of ' + plural(o.per, 'person', 'people') + ' needed</span></header>' + people +
    '<div class="table-scroll">' + typ + '</div><div class="row-between wrap cover-act"><span class="muted small">Unticking someone who is on this week moves them back to the team week.</span><button type="button" class="btn primary" data-act="cover-shift">' + icon('check') + 'Apply the work weeks</button></div></section>';
  /* fairness */
  const t = todayISO();
  const fair = svgHBars({ w: CW.half, items: o.pool.map(e => ({ label: e.name, value: coverCount(e, addDays(t, -182), addDays(t, 366)) })).filter(x => x.value).sort((a, b) => b.value - a.value).slice(0, 14).map(x => Object.assign(x, { text: String(x.value) })), title: 'Cover days per person', empty: 'No rest-day or holiday cover recorded yet.' });
  const next = rota.slice(0, 6);
  const covered = rota.filter(r => coverStatus(r) === 'Covered').length;
  const tiles = tilesHTML([
    { label: 'Cover days planned', value: covered + '/' + rota.length, sub: 'next ' + plural(o.weeks, 'week') + ' with ' + plural(o.per, 'person', 'people') + ' on', tone: covered === rota.length ? 'good' : 'watch', icon: 'sun' },
    { label: 'Pool', value: String(o.pool.length), sub: (o.group || 'whole team') + ' · ' + o.already.length + ' already work ' + o.dayName, tone: '', icon: 'people' },
    { label: 'Substitute days owed', value: String(wfmChecks(o.pool, addDays(t, -60), t).filter(c => c.kind === 'rest').length), sub: 'rest days worked, no substitute yet', tone: wfmChecks(o.pool, addDays(t, -60), t).some(c => c.kind === 'rest') ? 'bad' : 'good', icon: 'moon' },
    { label: 'Hours in a cover week', value: o.hrs1 + ' h', sub: o.weekMax == null ? 'no weekly limit set' : 'limit ' + o.weekMax + ' h', tone: o.over1 > 0 ? 'watch' : 'good', icon: 'timer' }]);
  return setup + tiles + opts + rotaCard + shiftCard + '<div class="ch-grid two">' + chartCard('Fair share', fair, { icon: 'bolt', meta: 'last 6 months and planned' }) + chartCard('Next cover days', next.length ? '<ul class="up-list">' + next.map(r => '<li class="up-it"><span class="dot ' + (coverStatus(r) === 'Covered' ? 'good' : r.short > 0 ? 'bad' : 'watch') + '"></span><div class="up-t"><span class="up-h">' + esc(WEEKDAYS[parseISO(r.d).getDay()] + ' ' + fmtShort(r.d)) + '</span><span class="up-s">' + esc((r.on.length ? r.on.map(e => firstName(e.name)).join(', ') : 'no one yet') + ' · ' + coverStatus(r).toLowerCase()) + '</span></div></li>').join('') + '</ul>' : '<div class="ch-empty">Nothing planned.</div>', { icon: 'cal', meta: plural(o.per, 'person', 'people') + ' needed each time' }) + '</div>';
}
/* ------------------------------ quick-add preview ------------------------------ */
function wfmPrevHTML(x) { const p = wfmPreview(x); return '<span class="dot ' + (p.tone || 'muted') + '"></span><span>' + esc(p.parts.join(' · ')) + '</span>'; }
/* ------------------------------ recently decided requests, with an email draft ------------------------------ */
function decisionMail(x) {
  const e = engById(x.eid) || {}; const ty = wfmType(x.type); const to = String(e.alias || '').indexOf('@') > 0 ? e.alias : '';
  const when = fmtDate(x.from) + (entryEnd(x) !== x.from ? ' to ' + fmtDate(entryEnd(x)) : '');
  const sub = 'Your ' + ty.l.toLowerCase() + ' request: ' + String(x.status || '').toLowerCase();
  const body = 'Hi ' + (firstName(e.name) || '') + ',\n\nYour ' + ty.l.toLowerCase() + ' request for ' + when + (ty.k === 'leave' ? ' (' + plural(entryDays(x, e), 'working day') + ')' : '') + ' is ' + String(x.status || '').toLowerCase() + '.' + (x.reply ? '\n\n' + x.reply : '') + (x.status === 'Approved' && ty.bal ? '\n\nYou have ' + round1(leaveBalance(e).remaining) + ' annual leave days left this year.' : '') + '\n\nBest regards,\n' + (firstName(S.settings.managerName) || S.settings.managerName || '');
  return 'mailto:' + encodeURIComponent(to) + '?subject=' + encodeURIComponent(sub) + '&body=' + encodeURIComponent(body);
}
function recentDecisionsHTML() {
  const t = todayISO(); const xs = W().entries.filter(x => x.decided && x.decided >= addDays(t, -14) && (x.status === 'Approved' || x.status === 'Declined') && engById(x.eid)).sort((a, b) => String(b.decided).localeCompare(String(a.decided))).slice(0, 6);
  if (!xs.length) return '';
  return '<section class="card"><header class="sec-head"><h3>' + icon('mail') + 'Recently decided</h3><span class="muted small">Let each person know — the email opens as a draft in your mail app</span></header><ul class="up-list">' + xs.map(x => { const e = engById(x.eid); return '<li class="up-it"><span class="dot ' + (x.status === 'Approved' ? 'good' : 'bad') + '"></span><div class="up-t"><span class="up-h">' + esc(e.name + ' · ' + wfmType(x.type).l + ' · ' + x.status.toLowerCase()) + '</span><span class="up-s">' + esc(fmtShort(x.from) + (entryEnd(x) !== x.from ? ' – ' + fmtShort(entryEnd(x)) : '') + ' · decided ' + fmtShort(x.decided)) + '</span></div><a class="btn tiny" href="' + esc(decisionMail(x)) + '">' + icon('mail') + 'Email ' + esc(firstName(e.name)) + '</a></li>'; }).join('') + '</ul></section>';
}
/* ------------------------------ meeting clock for the first 1:1 agendas ------------------------------ */
UI.agClock = { k: '', start: 0, elapsed: 0, running: false };
agendaHTML = function (list, key) {
  const tot = list.reduce((a, x) => a + x[1], 0); let cum = 0;
  const T = UI.agClock; const mine = key && T.k === key;
  const clock = key ? '<div class="ag-clock"><span class="ag-time" id="agc-' + key + '">00:00</span><span class="muted small">of ' + tot + ':00</span><span class="rpt-sp"></span><button type="button" class="btn small primary" data-act="ag-clock" data-k="' + key + '" data-v="toggle">' + icon(mine && T.running ? 'pause' : 'play') + (mine && T.running ? 'Pause' : 'Start the clock') + '</button><button type="button" class="btn small" data-act="ag-clock" data-k="' + key + '" data-v="reset">' + icon('reset') + 'Reset</button></div>' : '';
  return clock + '<ol class="agenda-list"' + (key ? ' data-agl="' + key + '"' : '') + '>' + list.map((x, i) => { cum += x[1]; return '<li data-agi="' + i + '" data-agend="' + cum + '"><span>' + esc(x[0]) + '</span><b>' + x[1] + ' min</b></li>'; }).join('') + '<li class="tot"><span>Total</span><b>' + tot + ' min</b></li></ol>';
};
function agTick() {
  const T = UI.agClock; if (!T.k) return;
  const el = document.getElementById('agc-' + T.k); if (!el) return;
  const ms = T.elapsed + (T.running ? Date.now() - T.start : 0); const s = Math.floor(ms / 1000);
  el.textContent = pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  const ol = document.querySelector('[data-agl="' + T.k + '"]'); if (!ol) return;
  const items = Array.from(ol.querySelectorAll('li[data-agi]')); const total = items.length ? Number(items[items.length - 1].getAttribute('data-agend')) : 0;
  el.classList.toggle('over', s >= total * 60 && total > 0);
  let found = false;
  items.forEach(li => { const end = Number(li.getAttribute('data-agend')) * 60; const on = (T.running || ms > 0) && !found && s < end; if (on) found = true; li.classList.toggle('on', on); li.classList.toggle('done', (T.running || ms > 0) && s >= end); });
}
setInterval(agTick, 500);
/* ------------------------------ print a clean sheet (meeting sheet, wallchart) ------------------------------ */
function printSheet(title, html) {
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(fr);
  const css = 'body{font-family:"Segoe UI",Calibri,Arial,sans-serif;color:#242424;margin:18mm 16mm;font-size:11pt;line-height:1.4}h1{font-size:18pt;margin:0 0 4px;color:#0F2A43;font-weight:600}h2{font-size:12.5pt;margin:18px 0 6px;color:#0F6CBD;font-weight:600}.sub{color:#616161;margin:0 0 12px}table{border-collapse:collapse;width:100%;margin:4px 0 8px}th,td{border:1px solid #D1D1D1;padding:5px 7px;text-align:left;vertical-align:top}th{background:#F2F5F8;font-weight:600}td.blank{height:34px}ul{margin:4px 0 8px 18px;padding:0}li{margin:2px 0}.box{display:inline-block;width:11px;height:11px;border:1px solid #616161;margin-right:6px;vertical-align:-1px}@page{margin:12mm}';
  const doc = fr.contentWindow.document; doc.open(); doc.write('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + css + '</style></head><body>' + html + '</body></html>'); doc.close();
  setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (err) { toast('Printing is blocked in this browser.', 'bad'); } setTimeout(() => fr.remove(), 60000); }, 250);
}
function firstSheetHTML(k) {
  const F = FR(); const me = S.settings.managerName || '';
  const agenda = (list) => '<table><thead><tr><th>Topic</th><th style="width:70px">Minutes</th><th style="width:45%">Notes</th></tr></thead><tbody>' + list.map(x => '<tr><td>' + esc(x[0]) + '</td><td>' + x[1] + '</td><td class="blank"></td></tr>').join('') + '</tbody></table>';
  if (k === 'mgr') {
    const qs = (F.mgr.qa || []).filter(q => q.q);
    return '<h1>First 1:1 with ' + esc(F.mgr.with || S.settings.myManager || 'my manager') + '</h1><p class="sub">' + esc([me, F.mgr.date ? fmtDate(F.mgr.date) + (F.mgr.time ? ' at ' + F.mgr.time : '') : '', '60 minutes'].filter(Boolean).join(' · ')) + '</p>' +
      '<h2>Leave the meeting with these five things</h2><ul>' + FIRST_LEAVE.map(x => '<li><span class="box"></span>' + esc(x[1]) + (F.mgr.leave[x[0]] ? ' — <i>' + esc(F.mgr.leave[x[0]]) + '</i>' : '') + '</li>').join('') + '</ul>' +
      '<h2>Agenda</h2>' + agenda(FIRST_AGENDA_MGR) +
      '<h2>Questions</h2><table><thead><tr><th style="width:26px">#</th><th>Question</th><th style="width:42%">What I heard</th></tr></thead><tbody>' + qs.map((q, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(q.q) + '</td><td>' + esc(q.a || '') + '</td></tr>').join('') + '</tbody></table>' +
      '<h2>Agreements</h2><table><thead><tr><th>Agreement</th><th>What we agreed</th><th style="width:16%">Owner</th><th style="width:13%">By when</th></tr></thead><tbody>' + (F.mgr.agreements || []).filter(a => a.item).map(a => '<tr><td>' + esc(a.item) + '</td><td>' + esc(a.what || '') + '</td><td>' + esc(a.owner || '') + '</td><td>' + esc(a.by ? fmtShort(a.by) : '') + '</td></tr>').join('') + '</tbody></table>' +
      '<h2>After the meeting</h2><ul>' + FIRST_MGR_AFTER.map(x => '<li><span class="box"></span>' + esc(x[1]) + '</li>').join('') + '</ul>';
  }
  const disc = (S.settings.qbank && S.settings.qbank.discovery) || GENERIC.discovery || [];
  return '<h1>First 1:1 with ______________________</h1><p class="sub">' + esc([me, '45 minutes', 'Date: ____________'].join(' · ')) + '</p>' +
    '<h2>Agenda</h2>' + agenda(FIRST_AGENDA_TEAM) +
    '<h2>The five pre-read questions</h2><ul>' + (F.team.preRead || []).filter(Boolean).map(q => '<li>' + esc(q) + '</li>').join('') + '</ul>' +
    (disc.length ? '<h2>Discovery questions</h2><table><thead><tr><th style="width:26px">#</th><th>Question</th><th style="width:45%">What I heard</th></tr></thead><tbody>' + disc.slice(0, 14).map((q, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(tx(q)) + '</td><td class="blank"></td></tr>').join('') + '</tbody></table>' : '') +
    '<h2>Follow-up actions</h2><table><thead><tr><th>Action</th><th style="width:20%">Owner</th><th style="width:15%">By when</th></tr></thead><tbody>' + [1, 2, 3, 4].map(() => '<tr><td class="blank"></td><td></td><td></td></tr>').join('') + '</tbody></table>';
}
function wallPrintHTML() {
  const days = wfmWindow(); const eng = wfmPeople(); const t = todayISO();
  const css = (b) => { const h = HEAT[b] || HEAT.wk || ['FFFFFF', '242424']; return 'background:#' + h[0] + ';color:#' + h[1]; };
  const head = '<tr><th>' + esc(tx('Engineer')) + '</th>' + days.map(d => '<th style="text-align:center;font-size:8.5pt">' + WEEKDAYS[parseISO(d).getDay()].slice(0, 2) + '<br>' + parseISO(d).getDate() + '</th>').join('') + '<th>Left</th></tr>';
  const body = eng.map(e => '<tr><td style="white-space:nowrap"><b>' + esc(e.name) + '</b>' + (e.group ? '<br><span style="color:#616161;font-size:8.5pt">' + esc(e.group) + '</span>' : '') + '</td>' + days.map(d => { const c = dayCell(e, d); return '<td style="' + css(c.b) + ';text-align:center;font-size:8.5pt;font-weight:600;padding:3px 1px' + (d === t ? ';outline:2px solid #0F6CBD' : '') + '">' + esc(c.v) + '</td>'; }).join('') + '<td style="text-align:center">' + round1(leaveBalance(e).remaining) + '</td></tr>').join('');
  const key = HEAT_LEGENDS.wfm.map(x => '<span style="display:inline-block;margin:0 10px 4px 0"><span style="display:inline-block;width:10px;height:10px;' + css(x[0]) + ';border:1px solid #BDBDBD;margin-right:4px"></span>' + esc(x[1]) + '</span>').join('');
  return '<style>@page{size:landscape;margin:10mm}body{margin:0}table{font-size:9pt}</style><h1>' + esc((S.settings.teamName || 'Team') + ' — wallchart') + '</h1><p class="sub">' + esc(fmtDate(days[0]) + ' to ' + fmtDate(days[days.length - 1]) + ' · ' + (wfmRules().label || '') + ' · ? = requested') + '</p><table>' + head + body + '</table><p style="font-size:8.5pt;color:#616161">' + key + '</p>';
}
/* absence by month: stacked columns by leave type */
function wfmAbsenceChart(eng) {
  const ab = absenceByMonth(eng);
  return svgColumns({ w: CW.wide, h: 260, labels: ab.months.map(monthLabel), series: ab.rows.map(r => ({ name: r.t.l, values: r.v, color: (LV_COLORS[r.t.b] || LV_COLORS.lvO)[0] })), stacked: true, title: 'Days away by month', empty: 'No approved leave this year.' });
}
LV_COLORS.lvP = ['var(--ch4)', '5E6B7D'];
/* invites for each new joiner's first 1:1 */
function joinerInvitesHTML(F) {
  const js = (F.joiners || []).filter(j => j.eid && j.first && engById(j.eid));
  if (!js.length) return '';
  return '<div class="btn-row joiner-inv"><span class="muted small">First 1:1 invites:</span>' + js.map(j => '<button type="button" class="btn tiny" data-act="export" data-what="invite-ics" data-k="' + esc(j.id) + '">' + icon('cal') + esc(firstName(engById(j.eid).name) + ' · ' + fmtShort(j.first)) + '</button>').join('') + '</div>';
}
/* two more copy-ready texts: the “working with me” page and the playback */
const FIRST_TPL_KEYS = ['agenda', 'recap', 'intro', 'invite', 'buddy', 'wwm', 'playback'];
{
  const _ft = firstTemplate;
  firstTemplate = function (k) {
    const F = FR(); const me = S.settings.managerName || '[your name]'; const sign = '\n\nBest regards,\n' + (firstName(me) || me);
    if (k === 'wwm') {
      const w = F.mgr.wwm || {};
      return { title: 'Your “working with me” page', when: 'Share it with your manager in your first 1:1 and with the team in week one.', subject: 'Working with me — ' + me,
        body: FIRST_WWM.map(x => x[1] + ':\n' + (w[x[0]] ? w[x[0]] : '[' + x[1].toLowerCase() + ']')).join('\n\n') + (S.settings.managerTitle ? '\n\n' + me + ' · ' + S.settings.managerTitle : '') };
    }
    if (k === 'playback') {
      const th = (F.team.themes || []).filter(x => x.theme).slice().sort((a, b) => (a.quick === 'Yes' ? 0 : 1) - (b.quick === 'Yes' ? 0 : 1));
      return { title: 'Playback of what you heard', when: 'Send it, or walk the team through it, within a week of the last first 1:1.', subject: 'What I heard in our first 1:1s, and what happens next',
        body: 'Hi team,\n\nThank you for the time and the honesty in our first 1:1s. Here is what I heard, and what we will do about it:\n\n' + (th.length ? th.map(x => '• ' + x.theme + (x.who ? ' (' + x.who + ')' : '') + (x.action ? ' — ' + x.action : '') + (x.owner ? ' · ' + x.owner : '') + (x.quick === 'Yes' ? ' · quick win' : '')).join('\n') : '• [theme] — [action] · [owner and date]') + '\n\nI will report progress in our team meeting, and you can raise anything I missed in your next 1:1.' + sign };
    }
    return _ft(k);
  };
}

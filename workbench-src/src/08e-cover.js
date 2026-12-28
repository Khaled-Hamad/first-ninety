/* short form of a work week for tight titles: “Tue – Sat” */
function shortPattern(key) { const ds = String(key || '').split(',').filter(x => x !== '').map(Number); const run = ds.length > 1 && ds.every((d, i) => i === 0 || d === (ds[i - 1] + 1) % 7); return run ? WEEKDAYS[ds[0]].slice(0, 3) + ' – ' + WEEKDAYS[ds[ds.length - 1]].slice(0, 3) : patternLabel(key); }
/* v3.5 exports: weekend cover (Excel, PowerPoint, Word), absence by month, calendar files, private sick leave */
function coverCompareRows(o) {
  const b1 = coverBullets(o, 1), b2 = coverBullets(o, 2);
  const rest1 = weekOrder().filter(d => o.td.indexOf(d) < 0 && d !== o.day);
  return [
    ['How it works', b1[0], b2[0]],
    ['Work week', patternLabel(wfmRules().workDays) + ', plus ' + o.dayName + ' when on the rota', o.sh.label + ' for the people who move'],
    ['Weekly rest', (rest1.length ? dayList(rest1) : 'No other rest day') + ' that week, and a substitute rest day the following week', b2[1].replace(/^Their weekly rest becomes /, '')],
    ['Hours', b1[1], b2[2]],
    ['Pay', b1[2].replace(/^Earns: /, ''), 'Normal pay — no premium'],
    ['Who and how often', b1[3], b2[3]],
    ['Effect on cover', coverBanner(o, 1), coverBanner(o, 2)]
  ];
}
function coverRotaRows(rota) {
  return rota.map(r => {
    const st = coverStatus(r);
    const on = r.on.map(e => e.name).concat(r.pick.map(p => p.e.name + ' (suggested)'));
    const subs = r.subs.map(s => firstName(s.e.name) + ': ' + (s.d ? fmtShort(s.d) : 'not booked')).concat(r.pick.map(p => firstName(p.e.name) + ': ' + (p.sub ? fmtShort(p.sub.d) : 'no free day')));
    return { d: r.d, label: WEEKDAYS[parseISO(r.d).getDay()].slice(0, 3) + ' ' + fmtShort(r.d), on: on.join(', ') || '—', subs: subs.join(', ') || '—', st, fill: st === 'Covered' ? 'DFF6DD' : st === 'Suggested' ? 'FFF4CE' : 'FDE7E9' };
  });
}
/* Excel */
function xlsxCoverSheet(wb) {
  const o = coverOptions(); if (o.teamDay) return;
  const sh = wb.sheet('Weekend Cover', { tab: 'CA5010' });
  sh.title('Weekend cover — ' + o.dayName, (wfmRules().label || '') + ' · ' + (o.group || 'Whole team') + ' · ' + plural(o.per, 'person', 'people') + ' needed each ' + o.dayName, 5);
  sh.table([{ h: 'Compare', w: 22, t: 'bold' }, { h: 'Option 1 — voluntary extra day', w: 58 }, { h: 'Option 2 — shifted work week', w: 58 }], coverCompareRows(o), { name: 'CoverOptions' });
  sh.blank(1); sh.head('Rota — next ' + plural(o.weeks, 'week'));
  sh.table([{ h: 'Date', t: 'date', w: 22 }, { h: 'On duty', w: 58 }, { h: 'Substitute rest day', w: 58 }, { h: 'Status', w: 14 }], coverRotaRows(coverRota()).map(r => [r.d, r.on, r.subs, r.st]), { name: 'CoverRota' });
}
function xlsxAbsenceSheet(wb, eng) {
  const ab = absenceByMonth(eng); const sh = wb.sheet('Absence by Month', { tab: '7A4E9E' });
  sh.title('Days away by month', 'Working days of approved leave, by type · ' + todayISO().slice(0, 4), Math.max(4, ab.rows.length + 2));
  sh.table([{ h: 'Month', w: 14 }].concat(ab.rows.map(r => ({ h: r.t.l, t: 'num', w: 14 })), [{ h: 'Total', t: 'num', w: 10 }]), ab.months.map((m, i) => [monthLabel(m)].concat(ab.rows.map(r => r.v[i]), [ab.rows.reduce((t, r) => t + r.v[i], 0)])), { name: 'AbsenceMonth' });
}
{
  const _xts = xlsxTimeSheets;
  xlsxTimeSheets = function (wb, opts) { const sc = _xts(wb, opts); xlsxAbsenceSheet(wb, activeEngineers()); if (CV().inFiles) xlsxCoverSheet(wb); return sc; };
}
/* PowerPoint: the June “Saturday coverage options” slide, rebuilt from the live rules and team, plus the rota */
function pSlidesCover(dk) {
  const o = coverOptions(); if (o.teamDay) return;
  let s = dk.slide('Time & leave', 'Weekend cover — two options for ' + o.dayName, (wfmRules().label || 'Working-time rules') + ' · ' + (o.group || 'whole team') + ' · ' + plural(o.per, 'person', 'people') + ' needed each ' + o.dayName);
  [1, 2].forEach((w, i) => {
    const x = 0.6 + i * 6.18, y = 1.9, W2 = 5.95, H = 4.92;
    const title = w === 1 ? 'Voluntary extra day' : 'Shifted work week (' + shortPattern(o.sh.key) + ')';
    s.addShape(dk.shape('rect'), { x, y, w: W2, h: H, fill: { color: 'FFFFFF' }, line: { color: BR.line, width: 0.75 } });
    s.addShape(dk.shape('rect'), { x, y, w: W2, h: 0.62, fill: { color: BR.navy }, line: { color: BR.navy, width: 0 } });
    s.addText('OPTION ' + w, { x: x + 0.2, y: y + 0.15, w: 1.2, h: 0.32, fontFace: 'Segoe UI Semibold', fontSize: 12, color: '1A1A1A', fill: { color: 'F2B33D' }, align: 'center', valign: 'middle', margin: 0 });
    s.addText(clean(title), { x: x + 1.55, y: y + 0.08, w: W2 - 1.75, h: 0.46, fontFace: 'Segoe UI Semibold', fontSize: 16, color: 'FFFFFF', margin: 0, valign: 'middle', fit: 'shrink' });
    const st = coverStrip(o, w); const gap = 0.06, bw = (W2 - 0.4 - 6 * gap) / 7;
    st.forEach((c, j) => {
      const bx = x + 0.2 + j * (bw + gap); const key = c.d === o.day;
      s.addShape(dk.shape('rect'), { x: bx, y: y + 0.84, w: bw, h: 0.74, fill: { color: heatHex(c.b) }, line: { color: key ? 'CA5010' : 'D1D1D1', width: key ? 1.75 : 0.5 } });
      s.addText([{ text: WEEKDAYS[c.d].slice(0, 3).toUpperCase(), options: { bold: true, breakLine: true } }, { text: c.l }], { x: bx, y: y + 0.84, w: bw, h: 0.74, fontFace: 'Segoe UI', fontSize: 12, color: heatInk(c.b), align: 'center', valign: 'middle', margin: 0 });
    });
    const pts = coverBullets(o, w);
    s.addText(pts.map((t, k) => ({ text: clean(t), options: { bullet: { code: '25A0' }, breakLine: k < pts.length - 1, paraSpaceAfter: 5 } })), { x: x + 0.2, y: y + 1.74, w: W2 - 0.4, h: 2.3, fontFace: 'Segoe UI', fontSize: 13, color: BR.ink, valign: 'top', margin: 2 });
    const by = y + H - 0.82;
    s.addShape(dk.shape('rect'), { x: x + 0.2, y: by, w: W2 - 0.4, h: 0.64, fill: { color: 'FFF4CE' }, line: { color: 'FFF4CE', width: 0 } });
    s.addShape(dk.shape('rect'), { x: x + 0.2, y: by, w: 0.07, h: 0.64, fill: { color: 'CA5010' }, line: { color: 'CA5010', width: 0 } });
    s.addText(clean(coverBanner(o, w)), { x: x + 0.4, y: by, w: W2 - 0.7, h: 0.64, fontFace: 'Segoe UI Semibold', fontSize: 12, color: '5C3B00', valign: 'middle', margin: 0, fit: 'shrink' });
  });
  const rows = coverRotaRows(coverRota());
  s = dk.slide('Time & leave', 'Weekend cover rota — next ' + plural(o.weeks, 'week'), 'Option 1 in practice · substitute rest days fall in the following week · suggested = not yet in the schedule');
  const colW = [1.7, 5.0, 3.93, 1.5];
  dk.table(s, ['Date', 'On duty', 'Substitute rest day', 'Status'], rows.map(r => [{ text: r.label, bold: true }, r.on, r.subs, { text: r.st, fill: r.fill }]), { colW, max: 12, rowH: 0.34, clip: 110 });
}
/* Word: absence by month and the weekend cover section */
async function docTimeExtra(ch, eng) {
  const P = PAL_FILE; const ab = absenceByMonth(eng);
  ch.push(dH('Days away by month', 2));
  if (ab.rows.length) ch.push(await dImage(svgColumns({ pal: P, w: 640, h: 240, labels: ab.months.map(monthLabel), series: ab.rows.map(r => ({ name: r.t.l, values: r.v, color: '#' + (LV_COLORS[r.t.b] || LV_COLORS.lvO)[1] })), stacked: true, title: 'Days away by month' }), 'Days away by month'));
  else ch.push(dNote('No approved leave this year.'));
  if (!CV().inFiles) return;
  const o = coverOptions(); if (o.teamDay) return;
  ch.push(dH('Weekend cover — ' + o.dayName, 1));
  ch.push(dNote((wfmRules().label || '') + ' · ' + (o.group || 'whole team') + ' · ' + plural(o.per, 'person', 'people') + ' needed each ' + o.dayName));
  ch.push(dTable(['', 'Option 1 — voluntary extra day', 'Option 2 — shifted work week'], coverCompareRows(o).map(r => [{ text: r[0], bold: true }, r[1], r[2]]), [1.6, 3.7, 3.7]));
  ch.push(dSpacer());
  ch.push(dH('Rota — next ' + plural(o.weeks, 'week'), 2));
  ch.push(dTable(['Date', 'On duty', 'Substitute rest day', 'Status'], coverRotaRows(coverRota()).map(r => [{ text: r.label, bold: true }, r.on, r.subs, { text: r.st, fill: r.fill }]), [1.3, 3.4, 2.9, 1.4]));
}
/* sick leave shows only as “Away” while the shared PowerPoint and Word files are built */
{
  const _pst = pSlidesTime;
  pSlidesTime = function (dk, eng) { const sv = privOn(); try { _pst(dk, eng); if (CV().inFiles) pSlidesCover(dk); } finally { privOff(sv); } };
  const _dt = docTime;
  docTime = async function () { const sv = privOn(); try { return await _dt(); } finally { privOff(sv); } };
  const _dts = docTimeSection;
  docTimeSection = async function (ch, eng) { const sv = privOn(); try { return await _dts(ch, eng); } finally { privOff(sv); } };
}
/* calendar files and invites */
function inviteEvent(k) {
  const F = FR(); const me = S.settings.managerName || 'Me';
  if (k === 'mgr') { if (!F.mgr.date) return { err: 'Add the date of your first 1:1 first.' }; const T = firstTemplate('agenda'); return { name: 'First 1-1 with my manager', ev: { uid: 'first-mgr', from: F.mgr.date, time: F.mgr.time || '10:00', mins: 60, summary: 'First 1:1: ' + me + ' and ' + (F.mgr.with || S.settings.myManager || 'my manager'), desc: T.body, busy: true } }; }
  if (k === 'team') { if (!F.team.meetingDate) return { err: 'Add the date of the team meeting first.' }; return { name: 'Team meeting in week one', ev: { uid: 'first-team', from: F.team.meetingDate, time: F.team.meetingTime || '10:00', mins: 30, summary: 'Team meeting: getting to know each other', desc: 'A 30-minute meeting in week one: who I am, how I will spend my first weeks, and the first 1:1s with each of you.\n\nBefore your 1:1, please think about:\n' + (F.team.preRead || []).filter(Boolean).map(q => '• ' + q).join('\n'), busy: true } }; }
  const j = (F.joiners || []).find(x => x.id === k); const e = j && engById(j.eid);
  if (!j || !e || !j.first) return { err: 'Add the date of the first 1:1 for this new joiner first.' };
  return { name: 'First 1-1 with ' + e.name, ev: { uid: 'first-' + j.id, from: j.first, time: '10:00', mins: 45, summary: 'First 1:1: ' + e.name + ' and ' + me, desc: firstTemplate('invite').body.replace('[first name]', firstName(e.name)), busy: true } };
}
{
  const _bf = buildFile;
  buildFile = async function (what, d) {
    d = d || {};
    const ics = (name, events) => new Blob([buildIcs(name, events)], { type: 'text/calendar;charset=utf-8' });
    if (what === 'team-ics') { const eng = activeEngineers(); const n = (S.settings.teamName || 'Team') + ' — leave & on-call'; return [{ path: DIR_TEAM + safeName(S.settings.teamName || 'Team') + ' - Leave & On-call Calendar.ics', blob: ics(n, wfmIcsEvents(eng)) }]; }
    if (what === 'person-ics') { const e = engById(d.eid); if (!e) return []; return [{ path: engDir(e) + safeName(e.name) + ' - Leave Calendar.ics', blob: ics(e.name + ' — leave & on-call', wfmIcsEvents([e])) }]; }
    if (what === 'invite-ics') { const r = inviteEvent(d.k); if (r.err) { toast(r.err, 'info'); return null; } return [{ path: DIR_TEAM + safeName('Invite - ' + r.name) + '.ics', blob: ics(r.name, [r.ev]) }]; }
    return _bf(what, d);
  };
  const _tf = teamFiles;
  teamFiles = async function () { const out = await _tf(); out.push({ path: DIR_TEAM + safeName(S.settings.teamName || 'Team') + ' - Leave & On-call Calendar.ics', blob: new Blob([buildIcs((S.settings.teamName || 'Team') + ' — leave & on-call', wfmIcsEvents(activeEngineers()))], { type: 'text/calendar;charset=utf-8' }) }); return out; };
}

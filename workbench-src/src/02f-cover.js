/* =====================================================================
   v3.5 — the parts of the earlier chats that were still outside the app:
   · Weekend cover options and rota (the June “Saturday coverage options” slide)
   · Leave planner extras: request preview, calendar files, absence by month,
     sick-leave spells, holidays by location, private sick leave in shared files
   · First 1:1s prep extras: meeting clock, invites, copy-ready texts
   ===================================================================== */
ICONS.print = 'M7 8V3h10v5M7 17H4.5A1.5 1.5 0 0 1 3 15.5v-6A1.5 1.5 0 0 1 4.5 8h15A1.5 1.5 0 0 1 21 9.5v6a1.5 1.5 0 0 1-1.5 1.5H17M7 13h10v8H7z';
function defaultCover() { return { day: '6', group: '', perDay: 1, weeks: 8, from: '', shift: '', status: 'Approved', inFiles: false }; }
function CV() { const R = wfmRules(); if (!R.cover || typeof R.cover !== 'object') R.cover = defaultCover(); return R.cover; }
function coverDay() { const v = CV().day; return v === '' || v == null || !isFinite(Number(v)) ? 6 : Number(v) % 7; }
function coverPool() { return activeEngineers().filter(e => inGroup(e, CV().group || '')); }
function coverPer() { return Math.max(1, Math.round(wfmNum(CV().perDay, 1))); }
function coverWeeks() { return Math.max(1, Math.min(26, Math.round(wfmNum(CV().weeks, 8)))); }
function dayList(ds) { const n = ds.map(d => WEEKDAYS[d]); return n.length <= 1 ? (n[0] || '') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; }
function weekOrder() { const ws = Number(S.settings.weekStart) || 0; return [0, 1, 2, 3, 4, 5, 6].map(i => (ws + i) % 7); }
/* the team week moved later, one day at a time, until it includes the cover day (the June plan: Sunday–Thursday → Tuesday–Saturday) */
function shiftPatterns(day) {
  const td = teamDays(); const out = [];
  for (let k = 1; k < 7; k++) {
    const ds = td.map(d => (d + k) % 7); if (ds.indexOf(day) < 0) continue;
    const key = ds.join(','); let f = WFM_PATTERNS.find(p => p[0] === key);
    if (!f) { const sorted = ds.slice(); const run = sorted.every((d, i) => i === 0 || d === (sorted[i - 1] + 1) % 7); f = [key, run ? WEEKDAYS[ds[0]] + ' to ' + WEEKDAYS[ds[ds.length - 1]] : patternLabel(key)]; WFM_PATTERNS.push(f); }
    out.push({ key, label: f[1], k });
  }
  return out;
}
function coverShift() { const C = CV(); const opts = shiftPatterns(coverDay()); if (C.shift && opts.some(o => o.key === C.shift)) return opts.find(o => o.key === C.shift); return opts[0] || { key: wfmRules().workDays, label: patternLabel(wfmRules().workDays), k: 0 }; }
/* the facts behind the two options, from the rules in Settings */
function coverOptions() {
  const R = wfmRules(); const day = coverDay(); const td = teamDays(); const pool = coverPool(); const per = coverPer(); const weeks = coverWeeks();
  const dayH = wfmNum(R.dayHours, 8), weekMax = wfmNum(R.weekMax, null);
  const n = td.length, hrs1 = (n + 1) * dayH, hrs2 = n * dayH;
  const sh = coverShift(); const sd = sh.key.split(',').map(Number);
  const newRest = weekOrder().filter(d => sd.indexOf(d) < 0); const lost = weekOrder().filter(d => td.indexOf(d) >= 0 && sd.indexOf(d) < 0);
  const already = pool.filter(e => workDaysOf(e).indexOf(day) >= 0); const vol = pool.filter(e => workDaysOf(e).indexOf(day) < 0);
  const need = Math.max(0, per - already.length);
  const g = CV().group || ''; const min = g ? minStaffFor(g) : (groupsOf().length ? null : minStaffFor(''));
  return { R, day, dayName: WEEKDAYS[day], td, n, dayH, weekMax, hrs1, hrs2, over1: weekMax == null ? null : hrs1 - weekMax, sh, sd, newRest, lost, pool, already, vol, per, need, weeks, freq: vol.length ? vol.length / per : null, min, group: g, teamDay: td.indexOf(day) >= 0 };
}
function coverBullets(o, which) {
  const R = o.R;
  if (which === 1) return [
    'Volunteers take turns working ' + o.dayName + ' as an extra day',
    o.n + ' + 1 days × ' + o.dayH + ' h = ' + o.hrs1 + ' h that week' + (o.over1 == null ? '' : o.over1 === 0 ? ', exactly the ' + o.weekMax + ' h limit: no other overtime that week' : o.over1 < 0 ? ', ' + (-o.over1) + ' h under the ' + o.weekMax + ' h limit' : ', ' + o.over1 + ' h over the ' + o.weekMax + ' h normal week: paid as overtime'),
    'Earns: ' + (R.restDay || 'set the rest-day rule in Rules & coverage'),
    o.freq ? 'Each volunteer covers about once every ' + round1(o.freq) + ' weeks (' + plural(o.vol.length, 'person', 'people') + ' in the pool)' : 'No one in the pool is free on ' + o.dayName
  ];
  return [
    plural(o.per, 'person', 'people') + ' move' + (o.per === 1 ? 's' : '') + ' to a ' + o.sh.label + ' work week',
    'Their weekly rest becomes ' + dayList(o.newRest),
    o.n + ' days × ' + o.dayH + ' h = ' + o.hrs2 + ' h: no overtime and no rest-day premium',
    'Agree it with each person and record it as their work days'
  ];
}
function coverBanner(o, which) {
  if (which === 1) return o.weeks + ' weeks: ' + plural(o.weeks * o.per, 'rest day') + ' worked and the same number of substitute days owed' + (o.already.length ? ' (fewer while ' + o.already.map(e => firstName(e.name)).slice(0, 3).join(', ') + (o.already.length === 1 ? ' works ' : ' work ') + o.dayName + ')' : '');
  const typ = weekCounts(o.pool, e => workDaysOf(e));
  const worst = o.lost.map(d => typ[d] - o.per);
  const lowest = worst.length ? Math.min.apply(null, worst) : null;
  return (o.lost.length ? dayList(o.lost) + ': ' + plural(o.per, 'person', 'people') + ' fewer each week' : 'No weekday loses cover') + (o.min != null && lowest != null ? (lowest < o.min ? ' — below the minimum of ' + o.min : ' — still at or above the minimum of ' + o.min) : '');
}
/* people scheduled to work each weekday under a pattern function */
function weekCounts(list, patOf) { return [0, 1, 2, 3, 4, 5, 6].map(d => list.filter(e => patOf(e).indexOf(d) >= 0).length); }
function coverStrip(o, which) {
  return weekOrder().map(d => {
    if (which === 1) { if (o.td.indexOf(d) >= 0) return { d, b: 'wk', l: 'Work' }; if (d === o.day) return { d, b: 'rd', l: 'Extra' }; return { d, b: 'off', l: 'Off' }; }
    if (o.sd.indexOf(d) >= 0) return { d, b: d === o.day ? 'oc' : 'wk', l: 'Work' };
    return { d, b: o.td.indexOf(d) >= 0 ? 'lvR' : 'off', l: 'Off' };
  });
}
/* cover days in the plan window */
function coverDates() {
  const C = CV(); const day = coverDay(); const t = todayISO();
  let d = C.from && C.from > t ? C.from : t; let g = 0; while (parseISO(d).getDay() !== day && g++ < 7) d = addDays(d, 1);
  const out = []; for (let i = 0; i < coverWeeks(); i++) out.push(addDays(d, i * 7)); return out;
}
function isCoverEntry(x) { return (x.type === 'restday' || x.type === 'holiday') && x.status !== 'Declined' && x.status !== 'Cancelled'; }
function coverCount(e, from, to) { return W().entries.filter(x => x.eid === e.id && isCoverEntry(x) && x.from >= from && x.from <= to).length; }
/* the best substitute rest day in the following week: a normal working day where the person's group has the most people to spare */
function substituteDay(e, d, taken) {
  const g = String(e.group || '').trim(); const mates = activeEngineers().filter(p => String(p.group || '').trim() === g); const min = minStaffFor(g);
  let best = null;
  /* first pass: days off on-call duty; second pass: any normal working day */
  for (let pass = 0; pass < 2 && !best; pass++) for (let i = 1; i <= 7; i++) {
    const c = addDays(d, i); const cc = dayCell(e, c); if (cc.kind !== 'work' || (pass === 0 && cc.oncall)) continue;
    const n = mates.reduce((t, p) => t + dayCell(p, c).avail, 0) - (taken[g + '|' + c] || 0);
    const margin = n - 1 - (min == null ? 0 : min);
    if (!best || margin > best.margin) best = { d: c, margin };
  }
  if (best) taken[g + '|' + best.d] = (taken[g + '|' + best.d] || 0) + 1;
  return best;
}
/* a fair rota for option 1: whoever has covered least goes first; nobody covers two weeks running */
function planCover() {
  const pool = coverPool(); const per = coverPer(); const t = todayISO(); const dates = coverDates();
  const cnt = new Map(pool.map(e => [e.id, coverCount(e, addDays(t, -182), addDays(t, 366))]));
  const taken = {}; let prev = [];
  return dates.map(d => {
    const on = pool.filter(e => { const c = dayCell(e, d); return c.kind === 'duty' || (c.kind === 'work' && c.avail > 0); });
    const need = Math.max(0, per - on.length);
    const free = pool.filter(e => { if (on.indexOf(e) >= 0 || prev.indexOf(e.id) >= 0) return false; const c = dayCell(e, d); return c.kind === 'off' || c.kind === 'hol'; })
      .sort((a, b) => cnt.get(a.id) - cnt.get(b.id) || a.name.localeCompare(b.name));
    const pick = free.slice(0, need).map(e => { cnt.set(e.id, cnt.get(e.id) + 1); return { e, hol: !!holidayOn(d, e), sub: substituteDay(e, d, taken) }; });
    prev = pick.map(p => p.e.id);
    return { d, on, pick, need, short: need - pick.length };
  });
}
/* ------------------------------ request preview ------------------------------ */
function wfmPreview(x) {
  const e = x && x.eid ? engById(x.eid) : null; if (!e || !x.from) return { tone: '', parts: ['Choose a person and the dates to see the effect before you add it.'] };
  const R = wfmRules(); const ty = wfmType(x.type); const to = x.to && x.to >= x.from ? x.to : x.from; const y = Object.assign({}, x, { to });
  const parts = []; let tone = 'good';
  if (ty.k === 'leave') {
    const n = entryDays(y, e); parts.push(plural(n, 'working day'));
    if (ty.bal) { const b = leaveBalance(e); const after = round1(b.remaining - n); parts.push(after < 0 ? plural(-after, 'day') + ' over the allowance of ' + b.allowance : plural(after, 'day') + ' left after this'); if (after < 0) tone = 'bad'; }
    const own = entriesOf(e).some(z => wfmType(z.type).k === 'leave' && z.from <= to && entryEnd(z) >= x.from); if (own) { parts.push('already has leave on some of these days'); tone = 'bad'; }
    const g = String(e.group || '').trim();
    const others = activeEngineers().filter(p => p.id !== e.id && String(p.group || '').trim() === g && entriesOf(p).some(z => wfmType(z.type).k === 'leave' && z.from <= to && entryEnd(z) >= x.from));
    if (others.length) { parts.push('also away: ' + others.slice(0, 4).map(p => firstName(p.name)).join(', ') + (others.length > 4 ? ' +' + (others.length - 4) : '')); if (tone === 'good') tone = 'watch'; }
    const w = impactOfLeave(e, y); if (w) { parts.push(w); tone = 'bad'; }
  } else if (x.type === 'restday') { parts.push('Earns: ' + (R.restDay || 'see the rules')); parts.push('book the substitute rest day the following week'); tone = 'watch'; }
  else if (x.type === 'holiday') { parts.push('Earns: ' + (R.holiday || 'see the rules')); tone = 'watch'; }
  else if (x.type === 'overtime') {
    const h = wfmNum(x.hours, 0), nt = wfmNum(x.night, 0), pres = wfmNum(R.presenceMax, null), at = wfmNum(R.dayHours, 8) + wfmNum(R.breakHours, 0) + h;
    parts.push(h + ' h' + (nt ? ', ' + nt + ' at night' : '') + ' · paid as ' + round1((h - nt) * (1 + wfmNum(R.otDay, 0) / 100) + nt * (1 + wfmNum(R.otNight, 0) / 100)) + ' h');
    if (pres != null && at > pres) { parts.push(at + ' h at work that day — above the ' + pres + ' h limit'); tone = 'bad'; }
  } else if (x.type === 'oncall') {
    const t = todayISO(); const mine = dutyStats(e, addDays(t, -89), t).oncall; const eng = activeEngineers(); const avg = eng.length ? eng.reduce((a, p) => a + dutyStats(p, addDays(t, -89), t).oncall, 0) / eng.length : 0;
    parts.push(plural(daysIn(x.from, to).length, 'day') + ' on call'); parts.push(mine + ' on-call days in the last 90 (team average ' + round1(avg) + ')'); if (avg && mine > avg * 1.5) tone = 'watch';
  }
  return { tone, parts };
}
/* ------------------------------ absence by month, sick-leave spells ------------------------------ */
function absenceByMonth(eng, year) {
  year = year || todayISO().slice(0, 4); const months = []; for (let m = 1; m <= 12; m++) months.push(year + '-' + pad2(m));
  const types = WFM_TYPES.filter(t => t.k === 'leave');
  const rows = types.map(t => ({ t: WFM_PRIV && t.id === 'sick' ? Object.assign({}, t, { l: 'Away (reason private)', b: 'lvP' }) : t, v: months.map(() => 0) }));
  eng.forEach(e => entriesOf(e).filter(x => wfmType(x.type).k === 'leave' && x.status !== 'Requested').forEach(x => {
    const half = x.half && x.from === entryEnd(x) ? 0.5 : 1; const ri = types.findIndex(t => t.id === x.type);
    daysIn(x.from, entryEnd(x)).forEach(d => { if (d.slice(0, 4) !== year || !worksOn(e, d) || holidayOn(d, e)) return; const mi = Number(d.slice(5, 7)) - 1; rows[ri].v[mi] += half; });
  }));
  return { months, rows: rows.filter(r => r.v.some(Boolean)) };
}
function sickSpells(e, from, to) {
  const days = new Set();
  entriesOf(e).filter(x => x.type === 'sick' && x.status !== 'Requested').forEach(x => daysIn(x.from, entryEnd(x)).forEach(d => { if (d >= from && d <= to && worksOn(e, d) && !holidayOn(d, e)) days.add(d); }));
  const list = Array.from(days).sort(); let spells = 0;
  list.forEach(d => { let p = addDays(d, -1), g = 0; while (g++ < 10 && (!worksOn(e, p) || holidayOn(p, e))) p = addDays(p, -1); if (!days.has(p)) spells++; });
  return { spells, days: list.length, score: spells * spells * list.length };
}
/* ------------------------------ sick leave stays private in shared files ------------------------------ */
function privOn() {
  if ((wfmRules().privateSick || 'Show as Away') !== 'Show as Away') return null;
  const saved = HEAT_LEGENDS.wfm; HEAT_LEGENDS.wfm = saved.map(x => x[0] === 'lvS' ? ['lvP', 'AW away'] : x); WFM_PRIV = true; return saved;
}
function privOff(saved) { WFM_PRIV = false; if (saved) HEAT_LEGENDS.wfm = saved; }
/* ------------------------------ calendar files (.ics) ------------------------------ */
function icsEsc(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
function icsFold(line) {
  const enc = new TextEncoder(); const parts = []; let cur = '', n = 0, lim = 75;
  for (const ch of line) { const l = enc.encode(ch).length; if (n + l > lim) { parts.push(cur); cur = ''; n = 0; lim = 74; } cur += ch; n += l; }
  parts.push(cur); return parts.join('\r\n ');
}
function icsLocal(iso, hhmm, addMin) {
  const m = /^(\d{1,2})[:.]?(\d{2})?$/.exec(String(hhmm || '').trim()); const h = m ? Math.min(23, Number(m[1])) : 10, mi = m && m[2] ? Math.min(59, Number(m[2])) : 0;
  const d = parseISO(iso); d.setHours(h, mi + (addMin || 0), 0, 0);
  return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + pad2(d.getMinutes()) + '00';
}
function buildIcs(name, events) {
  const st = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Manager 360 Workbench//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEsc(name)];
  events.forEach(ev => {
    L.push('BEGIN:VEVENT', 'UID:' + String(ev.uid).replace(/[^\w.-]/g, '') + '@manager360.local', 'DTSTAMP:' + st);
    if (ev.time != null) L.push('DTSTART:' + icsLocal(ev.from, ev.time), 'DTEND:' + icsLocal(ev.from, ev.time, ev.mins || 30));
    else L.push('DTSTART;VALUE=DATE:' + ev.from.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + addDays(ev.to && ev.to >= ev.from ? ev.to : ev.from, 1).replace(/-/g, ''));
    L.push('SUMMARY:' + icsEsc(ev.summary));
    if (ev.desc) L.push('DESCRIPTION:' + icsEsc(ev.desc));
    if (ev.cat) L.push('CATEGORIES:' + icsEsc(ev.cat));
    L.push('TRANSP:' + (ev.busy ? 'OPAQUE' : 'TRANSPARENT'), 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(icsFold).join('\r\n') + '\r\n';
}
/* approved leave, on-call and weekend cover, plus public holidays — from a month back to a year ahead */
function wfmIcsEvents(eng) {
  const t = todayISO(), from = addDays(t, -31), to = addDays(t, 366); const ev = []; const priv = (wfmRules().privateSick || 'Show as Away') === 'Show as Away';
  const ids = new Set(eng.map(e => e.id));
  W().entries.filter(x => ids.has(x.eid) && x.status === 'Approved' && x.from && entryEnd(x) >= from && x.from <= to && x.type !== 'overtime').forEach(x => {
    const e = engById(x.eid); const ty = wfmType(x.type);
    const what = x.type === 'sick' && priv ? 'Away' : x.type === 'oncall' ? 'On call' : x.type === 'restday' ? (x.note === 'Weekend cover' ? 'Weekend cover' : 'Working the rest day') : x.type === 'holiday' ? 'Working the public holiday' : ty.l;
    ev.push({ uid: x.id, from: x.from, to: entryEnd(x), summary: e.name + ' — ' + what + (x.half ? ' (' + (x.half === 'AM' ? 'morning' : 'afternoon') + ')' : ''), desc: ty.k === 'leave' ? plural(entryDays(x, e), 'working day') + (x.type === 'sick' && priv ? '' : x.note ? ' · ' + x.note : '') : (x.note || ''), cat: ty.k === 'leave' ? 'Leave' : 'Duty', busy: false });
  });
  (W().holidays || []).filter(h => h.date && h.date >= from && h.date <= to && (eng.length !== 1 || holidayApplies(h, eng[0]))).forEach(h => ev.push({ uid: 'hol-' + h.date + '-' + (h.id || ''), from: h.date, to: h.date, summary: 'Public holiday: ' + (h.name || 'Holiday') + (holLocs(h).length ? ' (' + h.loc + ')' : ''), cat: 'Holiday', busy: false }));
  return ev.sort((a, b) => a.from.localeCompare(b.from));
}

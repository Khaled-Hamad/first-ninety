/* v3.4 import templates: leave & duty log, public holidays, minimum staffing; work days and allowance on the team sheet */
function wfmTypeFromText(s) { const n = normH(s); if (!n) return null; const t = WFM_TYPES.find(x => normH(x.l) === n || x.id === n.replace(/ /g, '') || normH(x.c) === n); if (t) return t.id;
  const syn = { annual: ['annual', 'vacation', 'holiday leave', 'pto', 'leave'], casual: ['casual', 'emergency'], sick: ['sick', 'illness', 'medical'], training: ['training', 'exam', 'course'], subst: ['substitute', 'comp day', 'compensatory', 'day in lieu', 'toil'], other: ['other', 'unpaid', 'maternity', 'parental', 'paternity'], oncall: ['on call', 'oncall', 'standby'], restday: ['rest day', 'weekend', 'saturday', 'friday'], holiday: ['public holiday', 'holiday work', 'bank holiday'], overtime: ['overtime', 'ot', 'extra hours'] };
  return Object.keys(syn).find(k => syn[k].some(a => n === a || n.indexOf(a) >= 0)) || null; }
function patternFromText(s) { const n = normH(s); if (!n) return ''; const f = WFM_PATTERNS.find(p => normH(p[1]) === n || p[0] === String(s).replace(/\s/g, '')); if (f) return f[0];
  const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']; const m = /^(sun|mon|tue|wed|thu|fri|sat)[a-z]*\s*(?:to|-|–|\s)\s*(sun|mon|tue|wed|thu|fri|sat)/.exec(n); if (m) { const a = days.indexOf(m[1]), b = days.indexOf(m[2]); const out = []; let i = a; for (let k = 0; k < 7; k++) { out.push(i); if (i === b) break; i = (i + 1) % 7; } return out.join(','); } return null; }
IMPORT_TOPICS.push({
  id: 'leave', sheet: 'Leave & duty', title: 'Leave, on-call and overtime', group: 'Records', person: true,
  desc: 'Annual, casual, sick and other leave, on-call weeks, rest-day and holiday work, and overtime hours — one row per entry.',
  existing: 'An entry with the same person, type and start date is updated; otherwise a new entry is added.',
  cols: () => [P_NAME, P_MAIL,
    { k: 'type', h: 'Type', req: true, list: () => WFM_TYPES.map(t => t.l), aliases: ['leave type', 'kind', 'category'], w: 26, note: 'Annual leave, Sick leave, On-call (standby), Overtime…' },
    { k: 'from', h: 'From', req: true, t: 'date', aliases: ['start', 'start date', 'date', 'from date'], w: 12 },
    { k: 'to', h: 'To', t: 'date', aliases: ['end', 'end date', 'until', 'to date'], w: 12, note: 'Empty = one day' },
    { k: 'half', h: 'Part of day', t: 'enum', list: () => ['Full day', 'Morning', 'Afternoon'], aliases: ['half day', 'half'], w: 12 },
    { k: 'hours', h: 'Hours', t: 'num', aliases: ['hours worked', 'duration'], w: 8, note: 'For duty and overtime' },
    { k: 'night', h: 'Night hours', t: 'num', aliases: ['night', 'night overtime'], w: 10, note: 'Overtime hours between sunset and sunrise' },
    { k: 'status', h: 'Status', t: 'enum', list: () => WFM_STATUS, w: 12, note: 'Empty = Approved' },
    { k: 'comp', h: 'Holiday: pay or day off', t: 'enum', list: () => WFM_COMP, aliases: ['compensation', 'comp'], w: 18 },
    { k: 'note', h: 'Note', aliases: ['notes', 'comment', 'reason'], w: 30 }],
  examples: () => [{ name: EX1, email: '', type: 'Annual leave', from: addDays(todayISO(), 14), to: addDays(todayISO(), 18), half: 'Full day', hours: '', night: '', status: 'Approved', comp: '', note: 'Family trip' },
    { name: EX2, email: '', type: 'On-call (standby)', from: addDays(todayISO(), 7), to: addDays(todayISO(), 13), half: '', hours: '', night: '', status: 'Approved', comp: '', note: 'Weekly rotation' },
    { name: EX1, email: '', type: 'Overtime', from: addDays(todayISO(), -3), to: '', half: '', hours: 3, night: 1, status: 'Approved', comp: '', note: 'Sev A bridge' }],
  current: () => W().entries.filter(x => x.eid && x.from).map(x => { const e = engById(x.eid) || {}; return { name: e.name || '', email: e.alias || '', type: wfmType(x.type).l, from: x.from, to: x.to || '', half: x.half === 'AM' ? 'Morning' : x.half === 'PM' ? 'Afternoon' : 'Full day', hours: x.hours, night: x.night, status: x.status || 'Approved', comp: x.comp || '', note: x.note || '' }; }),
  apply(rows, opts, L) {
    rows.forEach(o => {
      const e = findPerson(o); if (!e) { L.add(o._r, 'error', o.name || o.email, notFound()); return; }
      const ty = wfmTypeFromText(o.type); if (!ty) { L.add(o._r, 'error', e.name, 'Type “' + o.type + '” is not a known leave or duty type'); return; }
      if (!o.from) { L.add(o._r, 'error', e.name, 'A start date is needed'); return; }
      const f = { type: ty, from: o.from, to: o.to && o.to >= o.from ? o.to : o.from, half: o.half === 'Morning' ? 'AM' : o.half === 'Afternoon' ? 'PM' : '', hours: o.hours === '' ? '' : o.hours, night: o.night === '' ? '' : o.night, status: o.status || 'Approved', comp: o.comp || '', note: o.note || '' };
      const ex = W().entries.find(x => x.eid === e.id && x.type === ty && x.from === o.from);
      if (ex) { Object.keys(f).forEach(k => { if (f[k] !== '' && f[k] != null) ex[k] = f[k]; }); L.add(o._r, 'update', e.name, wfmType(ty).l + ' from ' + fmtShort(o.from) + ' updated', o._warn.length > 0); return; }
      W().entries.push(Object.assign({ id: uid('w'), eid: e.id }, f));
      L.add(o._r, 'new', e.name, wfmType(ty).l + ' · ' + fmtShort(f.from) + (f.to !== f.from ? ' – ' + fmtShort(f.to) : '') + (o._warn.length ? ' · ' + o._warn.join('; ') : ''), o._warn.length > 0);
    });
  }
});
IMPORT_TOPICS.push({
  id: 'holidays', sheet: 'Public holidays', title: 'Public holidays & minimum staffing', group: 'Framework',
  desc: 'Paid public holidays (skipped when leave is counted) and, optionally, the minimum people on duty per group.',
  existing: 'Holidays are matched by date. A row with a Group and a Minimum sets that group’s minimum headcount instead.',
  cols: () => [
    { k: 'date', h: 'Date', t: 'date', aliases: ['holiday date', 'day'], w: 12, note: 'For a holiday row' },
    { k: 'name', h: 'Holiday', aliases: ['name', 'holiday name', 'occasion'], w: 36 },
    { k: 'loc', h: 'Location only', aliases: ['location', 'region', 'site', 'office'], w: 18, note: 'Empty = everyone' },
    { k: 'group', h: 'Group / pod', aliases: ['group', 'pod', 'team'], w: 20, note: 'For a minimum-staffing row; “All” = whole team' },
    { k: 'min', h: 'Minimum on duty', t: 'num', aliases: ['minimum', 'min staff', 'minimum staffing', 'headcount'], w: 14 }],
  examples: () => [{ date: addDays(todayISO(), 30), name: 'e.g. National holiday', loc: '', group: '', min: '' }, { date: addDays(todayISO(), 45), name: 'e.g. Regional holiday', loc: 'e.g. Dublin', group: '', min: '' }, { date: '', name: '', loc: '', group: 'e.g. Mail flow pod', min: 2 }],
  current: () => (W().holidays || []).filter(h => h.date).map(h => ({ date: h.date, name: h.name || '', loc: h.loc || '', group: '', min: '' })).concat(Object.keys(W().minStaff || {}).filter(k => W().minStaff[k] !== '' && W().minStaff[k] != null).map(k => ({ date: '', name: '', group: k === '__all' ? 'All' : k.replace(/∕/g, '/'), min: W().minStaff[k] }))),
  apply(rows, opts, L) {
    rows.forEach(o => {
      if (o.group !== '' && o.group != null && o.min !== '' && o.min != null) { const k = /^all$/i.test(String(o.group).trim()) ? '__all' : String(o.group).trim().replace(/\//g, '∕'); W().minStaff[k] = Number(o.min); L.add(o._r, 'update', o.group, 'Minimum on duty set to ' + o.min); return; }
      if (!o.date) { L.add(o._r, 'error', o.name || '—', 'A date is needed for a holiday'); return; }
      const ex = W().holidays.find(h => h.date === o.date && String(h.loc || '') === String(o.loc || ''));
      if (ex) { if (o.name) ex.name = o.name; if (o.loc != null && o.loc !== '') ex.loc = o.loc; L.add(o._r, 'update', fmtDate(o.date), o.name || 'Holiday updated'); return; }
      W().holidays.push({ id: uid('r'), date: o.date, name: o.name || 'Public holiday', loc: o.loc || '' }); L.add(o._r, 'new', fmtDate(o.date), o.name || 'Public holiday');
    });
  }
});
{
  const t = IMPORT_TOPICS.find(x => x.id === 'people');
  const c0 = t.cols, a0 = t.apply, ex0 = t.examples, cur0 = t.current;
  t.cols = () => c0().concat([{ k: 'workDays', h: 'Work days', aliases: ['work days', 'work week', 'working days', 'pattern', 'work pattern'], w: 22, note: 'e.g. Sunday to Thursday · empty = team default' }, { k: 'leaveAllowance', h: 'Annual leave allowance', t: 'num', aliases: ['allowance', 'leave allowance', 'annual leave days'], w: 12, note: 'Days · empty = from the rules' }, { k: 'leaveCarry', h: 'Carried over', t: 'num', aliases: ['carry over', 'carry-over', 'carried over', 'carryover', 'brought forward'], w: 12, note: 'Leave days brought from last year' }]);
  t.examples = () => ex0().map((r, i) => Object.assign(r, { workDays: i ? 'Monday to Friday' : 'Sunday to Thursday', leaveAllowance: '', leaveCarry: i ? '' : 3 }));
  t.current = () => cur0().map((r, i) => { const e = S.engineers[i]; return Object.assign(r, { workDays: e && e.workDays ? patternLabel(e.workDays) : '', leaveAllowance: e && e.leaveAllowance !== '' && e.leaveAllowance != null ? e.leaveAllowance : '', leaveCarry: e && e.leaveCarry !== '' && e.leaveCarry != null ? e.leaveCarry : '' }); });
  t.apply = function (rows, opts, L) {
    a0.call(this, rows, opts, L);
    rows.forEach(o => { const e = findPerson(o); if (!e) return; if (o.workDays) { const p = patternFromText(o.workDays); if (p != null) e.workDays = p; } if (o.leaveAllowance !== '' && o.leaveAllowance != null) e.leaveAllowance = o.leaveAllowance; if (o.leaveCarry !== '' && o.leaveCarry != null) e.leaveCarry = o.leaveCarry; });
  };
}

/* =====================================================================
   v3.4 — merged in from earlier work:
   · Team schedule, leave and on-call (from the leave & availability planner)
   · Working-time rules with an Egypt Labour Law No. 14 of 2025 preset
   · First 1:1s prep for both sides of a new role (from the prep pack)
   ===================================================================== */
const WFM_TYPES = [
  { id: 'annual', l: 'Annual leave', k: 'leave', b: 'lvA', c: 'A', bal: true },
  { id: 'casual', l: 'Casual leave', k: 'leave', b: 'lvC', c: 'C', bal: true },
  { id: 'sick', l: 'Sick leave', k: 'leave', b: 'lvS', c: 'S' },
  { id: 'training', l: 'Training or exam leave', k: 'leave', b: 'lvT', c: 'T' },
  { id: 'subst', l: 'Substitute rest day', k: 'leave', b: 'lvR', c: 'R' },
  { id: 'other', l: 'Other leave (parental, unpaid…)', k: 'leave', b: 'lvO', c: 'L' },
  { id: 'oncall', l: 'On-call (standby)', k: 'duty', b: 'oc', c: 'OC' },
  { id: 'restday', l: 'Worked on a rest day', k: 'duty', b: 'rd', c: 'RD' },
  { id: 'holiday', l: 'Worked on a public holiday', k: 'duty', b: 'hd', c: 'HD' },
  { id: 'overtime', l: 'Overtime', k: 'duty', b: 'ot', c: '+' }
];
const WFM_STATUS = ['Approved', 'Requested', 'Declined', 'Cancelled'];
/* v3.5: when true (while a shared PowerPoint or Word file is built), sick leave shows only as “Away” */
let WFM_PRIV = false;
const WFM_HALF = [['', 'Full day'], ['AM', 'Morning'], ['PM', 'Afternoon']];
const WFM_COMP = ['Extra pay', 'Substitute day off'];
const WFM_PATTERNS = [['', 'Team default'], ['0,1,2,3,4', 'Sunday to Thursday'], ['1,2,3,4,5', 'Monday to Friday'], ['6,0,1,2,3', 'Saturday to Wednesday'], ['2,3,4,5,6', 'Tuesday to Saturday'], ['0,1,2,3,4,6', 'Sunday to Thursday + Saturday'], ['0,1,2,3,4,5', 'Six days, Sunday to Friday'], ['1,2,3', 'Three days, Monday to Wednesday']];
const WFM_PRESETS = {
  egypt: {
    label: 'Egypt — Labour Law No. 14 of 2025',
    workDays: '0,1,2,3,4', dayHours: 8, weekMax: 48, breakHours: 1, spanMax: 10, presenceMax: 12, restAfter: 6, otDay: 35, otNight: 70,
    restDay: 'An extra day’s wage, plus a substitute rest day the following week', holiday: 'Twice the day’s wage on top of the normal wage, or a substitute day off if the employee asks in writing',
    annualFirst: 15, annual: 21, annualLong: 30, casual: 7, minTake: 15,
    basis: 'Hours, breaks, weekly rest and overtime: Articles 117 to 121. Annual and casual leave: Articles 124, 125 and 128. Official holidays: Article 129. The premiums are minimums: contracts and internal regulations may pay more. Check the official text and your internal regulations before relying on a figure.'
  },
  custom: {
    label: 'My organisation’s own rules',
    workDays: '1,2,3,4,5', dayHours: 8, weekMax: 40, breakHours: 1, spanMax: '', presenceMax: '', restAfter: 6, otDay: '', otNight: '',
    restDay: '', holiday: '', annualFirst: '', annual: 20, annualLong: '', casual: '', minTake: '',
    basis: 'Enter the working-time rules from your employment contracts, internal regulations and local law.'
  }
};
function defaultWfm(p) {
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (err) { tz = ''; }
  const id = p || (tz === 'Africa/Cairo' ? 'egypt' : 'custom');
  return Object.assign({ preset: id, onCallPolicy: '', onCallRow: 2, privateSick: 'Show as Away', cover: defaultCover() }, JSON.parse(JSON.stringify(WFM_PRESETS[id] || WFM_PRESETS.custom)));
}
function defaultFirst() {
  return {
    mgr: { date: '', with: '', prep: {}, after: {}, leave: {}, wwm: {}, intro: '', qa: [], agreements: FIRST_AGREEMENTS.map(t => ({ id: uid('r'), item: t, what: '', owner: '', by: '' })) },
    team: { prep: {}, meetingDate: '', preRead: FIRST_PREREAD.slice(), themes: [], wwmShared: '' },
    joiners: []
  };
}
const FIRST_AGREEMENTS = ['1:1 cadence and length', 'Update format and frequency', 'Decisions I make alone and decisions we make together', 'Escalation path', 'Top three priorities', 'First check-in on the 30/60/90 plan', 'People to meet in month one'];
const FIRST_PREREAD = ['What are you proudest of from the last year?', 'What takes most of your time right now, and what gets in the way?', 'What should this team keep doing, and what should it change?', 'How do you like to receive feedback and recognition?', 'What do you need from me as your manager?'];
const FIRST_MGR_QS = [
  'What is the purpose of our business, and how does this team contribute to it?',
  'Which metrics show whether we are succeeding, and which measures matter most to you?',
  'Who are our customers, internal and external, and what is the best way for me to learn their needs?',
  'What are the biggest challenges and opportunities right now, and which current initiatives should I know about?',
  'What should I read first to understand the business?',
  'What does a great first 90 days look like to you, and what would make you confident at six months?',
  'Which two or three outcomes matter most this half, and how will they be measured?',
  'What should I deliberately leave unchanged in my first few months?',
  'What are my specific responsibilities, and what are the main things I will own?',
  'Where can I make the most impact, and which quick wins could I deliver in my first two months?',
  'What is the recent history of this team, and what has worked well or not so well?',
  'What are the biggest risks, open issues or pending decisions I am inheriting?',
  'Which commitments have already been made to customers, partners or leadership that I need to honour?',
  'Where is the team strongest, and where does it need the most support?',
  'Is there anything sensitive I should know early, such as open roles, performance concerns, leave or people at risk of leaving?',
  'Who are the five to ten people I should meet in my first month, and why each one?',
  'Who will be my onboarding buddy, and is there a peer manager I can lean on?',
  'What information do you want from me, how often, and in what format?',
  'What do you want to be consulted on before I decide, and what should I decide and keep you informed about?',
  'What should I escalate immediately, and through which channel?',
  'How do you like to give and receive feedback?',
  'What are your typical working hours, and when is the best time to reach you?',
  'How often should we meet and for how long, who sets the agenda, and what should I bring each time?',
  'Where are we in the planning and budgeting cycle, and which dates should I plan around?',
  'What do you see as my biggest development opportunity in this role?',
  'Which training, required training or certifications should I complete in my first few months?'
];
QBANK_TYPES.push({ id: 'firstManager', l: 'First 1:1 with my manager (new role)' });
GENERIC.firstManager = FIRST_MGR_QS;
/* extra heat bins for the schedule (hex fill, ink) — also used by Excel, PowerPoint and Word */
Object.assign(HEAT, {
  wk: ['FFFFFF', '242424'], off: ['E6E6E6', '6B6B6B'], hol: ['E8DAF6', '4B2A7A'],
  lvA: ['CFE4FA', '0E3A66'], lvC: ['D3EEF0', '0B4A4C'], lvS: ['FBD3D4', '751D1F'], lvT: ['FFF4CE', '5C3B00'], lvR: ['DFF6DD', '0E4A0E'], lvO: ['F3E3EF', '6B1F5E'], lvP: ['DCE3EC', '243A5E'],
  oc: ['FDE3CF', '7A3300'], rd: ['F9B98C', '5C2200'], hd: ['C9A9EE', '2E1452'], ot: ['FFE08A', '4D3500']
});
HEAT_LEGENDS.wfm = [['wk', 'Working'], ['off', 'Weekly rest'], ['hol', 'Public holiday'], ['lvA', 'A annual'], ['lvC', 'C casual'], ['lvS', 'S sick'], ['lvT', 'T training'], ['lvR', 'R substitute rest'], ['lvO', 'L other leave'], ['oc', 'OC on-call'], ['rd', 'RD rest day worked'], ['hd', 'HD holiday worked'], ['ot', '+h overtime']];
HEAT_LEGENDS.cover = [['dv4', 'At or above minimum'], ['dv3', 'At minimum'], ['dv1', 'Below minimum'], ['off', 'Team rest day or holiday']];
/* profile: each person's work pattern and leave allowance */
PROFILE_SECTIONS.push({
  title: 'Working pattern & leave', help: 'Used by Schedule & leave. Leave the allowance empty to use the rule in Settings (first year, standard or long service).', fields: [
    { k: 'workDays', l: 'Work days', t: 'select', o: () => WFM_PATTERNS.map(p => ({ v: p[0], l: p[1] })), noBlank: true },
    { k: 'leaveAllowance', l: 'Annual leave allowance (days)', t: 'number', ph: 'From the rules' },
    { k: 'leaveCarry', l: 'Carried over from last year (days)', t: 'number', ph: '0' }]
});
/* state: wrap the blank state and migration so older backups gain the new parts */
const _blankState0 = blankState;
blankState = function () { const s = _blankState0(); s.settings.wfm = defaultWfm(); s.manager.wfm = { entries: [], holidays: [], minStaff: {}, plans: [] }; s.manager.first = defaultFirst(); return s; };
const _migrate0 = migrate;
migrate = function (d) {
  const s = _migrate0(d);
  const ow = (d && d.settings && d.settings.wfm) || null;
  s.settings.wfm = Object.assign(defaultWfm(ow && ow.preset), ow || {});
  s.settings.wfm.cover = Object.assign(defaultCover(), (ow && ow.cover) || {});
  const om = (d && d.manager && d.manager.wfm) || {};
  s.manager.wfm = { entries: Array.isArray(om.entries) ? om.entries : [], holidays: Array.isArray(om.holidays) ? om.holidays : [], minStaff: om.minStaff && typeof om.minStaff === 'object' ? om.minStaff : {}, plans: Array.isArray(om.plans) ? om.plans : [] };
  const of = (d && d.manager && d.manager.first) || null; const df = defaultFirst();
  s.manager.first = of ? { mgr: Object.assign(df.mgr, of.mgr || {}), team: Object.assign(df.team, of.team || {}), joiners: Array.isArray(of.joiners) ? of.joiners : [] } : df;
  if (!s.manager.first.mgr.qa || !s.manager.first.mgr.qa.length) s.manager.first.mgr.qa = qaFromList(s.settings.qbank.firstManager || FIRST_MGR_QS);
  s.engineers.forEach(e => { if (e.workDays == null) e.workDays = ''; if (e.leaveAllowance == null) e.leaveAllowance = ''; if (e.leaveCarry == null) e.leaveCarry = ''; });
  return s;
};
const _newEngineer0 = newEngineer;
newEngineer = function (name, extra) { return Object.assign({ workDays: '', leaveAllowance: '', leaveCarry: '' }, _newEngineer0(name, extra)); };
function qaFromList(list) { return (list || []).map(q => ({ id: uid('q'), q: tx(q), a: '' })); }

/* ------------------------------ schedule computations ------------------------------ */
function W() { if (!S.manager.wfm) S.manager.wfm = { entries: [], holidays: [], minStaff: {}, plans: [] }; if (!S.manager.wfm.plans) S.manager.wfm.plans = []; return S.manager.wfm; }
function wfmRules() { if (!S.settings.wfm) S.settings.wfm = defaultWfm(); return S.settings.wfm; }
function wfmType(id) { return WFM_TYPES.find(t => t.id === id) || WFM_TYPES[0]; }
function wfmNum(v, d) { const n = Number(v); return v === '' || v == null || !isFinite(n) ? d : n; }
function teamDays() { return String(wfmRules().workDays || '1,2,3,4,5').split(',').filter(x => x !== '').map(Number); }
function workDaysOf(e) { const p = e && e.workDays ? e.workDays : wfmRules().workDays || '1,2,3,4,5'; return String(p).split(',').filter(x => x !== '').map(Number); }
function patternLabel(p) { const f = WFM_PATTERNS.find(x => x[0] === (p || '')); if (f) return f[1]; return String(p || '').split(',').map(n => WEEKDAYS[Number(n)] ? WEEKDAYS[Number(n)].slice(0, 3) : '').filter(Boolean).join(', '); }
/* a holiday with a Location applies only to people whose location matches it (blank = everyone);
   without a person, only the whole-team holidays count */
function holLocs(h) { return String((h && h.loc) || '').split(/[,;]/).map(x => x.trim().toLowerCase()).filter(Boolean); }
function holidayApplies(h, e) { const L = holLocs(h); if (!L.length) return true; if (!e) return false; const loc = String(e.location || '').toLowerCase(); return !!loc && L.some(x => loc.indexOf(x) >= 0); }
function holidayOn(iso, e) { return (W().holidays || []).find(h => h.date === iso && holidayApplies(h, e)) || null; }
function entryLive(x) { return x && x.status !== 'Declined' && x.status !== 'Cancelled' && x.from; }
function entryEnd(x) { return x.to && x.to >= x.from ? x.to : x.from; }
function entryCovers(x, iso) { return iso >= x.from && iso <= entryEnd(x); }
function entriesOf(e) { return W().entries.filter(x => x.eid === e.id && entryLive(x)); }
function daysIn(from, to) { const out = []; if (!from) return out; let d = from; const end = to && to >= from ? to : from; let n = 0; while (d <= end && n < 400) { out.push(d); d = addDays(d, 1); n++; } return out; }
function worksOn(e, iso) { const d = parseISO(iso); return !!d && workDaysOf(e).indexOf(d.getDay()) >= 0; }
/* working days an entry uses for one person (weekly rest days and public holidays are not counted) */
function entryDays(x, e) {
  e = e || engById(x.eid);
  if (!e || !x.from) return 0;
  const t = wfmType(x.type);
  if (t.k === 'duty') return daysIn(x.from, entryEnd(x)).length;
  const n = daysIn(x.from, entryEnd(x)).filter(d => worksOn(e, d) && !holidayOn(d, e)).length;
  return x.half && x.from === entryEnd(x) ? Math.min(0.5, n) : n;
}
/* one person, one day: what the wallchart shows and whether they are available */
function dayCell(e, iso) {
  const xs = entriesOf(e).filter(x => entryCovers(x, iso));
  const leave = xs.find(x => wfmType(x.type).k === 'leave');
  const duty = xs.filter(x => wfmType(x.type).k === 'duty');
  const works = worksOn(e, iso), hol = holidayOn(iso, e);
  const dRest = duty.find(x => x.type === 'restday'), dHol = duty.find(x => x.type === 'holiday'), oc = duty.find(x => x.type === 'oncall'), ot = duty.find(x => x.type === 'overtime');
  const tip = [WEEKDAYS[parseISO(iso).getDay()] + ' ' + fmtDate(iso)];
  if (hol) tip.push('Public holiday: ' + hol.name);
  if (!works && !hol) tip.push('Weekly rest day');
  xs.forEach(x => tip.push((WFM_PRIV && x.type === 'sick' ? 'Away' : wfmType(x.type).l) + (x.half ? ' (' + (x.half === 'AM' ? 'morning' : 'afternoon') + ')' : '') + (x.hours ? ' · ' + x.hours + ' h' : '') + (x.status !== 'Approved' ? ' · ' + (x.status || 'Requested').toLowerCase() : '') + (x.note ? ' · ' + x.note : '')));
  let b, v = '', avail = 0, req = false, kind = 'work';
  if (leave) { const t = wfmType(leave.type); const pv = WFM_PRIV && leave.type === 'sick'; b = pv ? 'lvP' : t.b; v = (pv ? 'AW' : t.c) + (leave.half ? '½' : ''); req = leave.status === 'Requested'; avail = works && !hol && leave.half ? 0.5 : 0; kind = 'leave'; }
  else if (dRest || dHol) { const x = dRest || dHol; b = wfmType(x.type).b; v = wfmType(x.type).c; req = x.status === 'Requested'; avail = 1; kind = 'duty'; }
  else if (hol) { b = 'hol'; v = 'PH'; kind = 'hol'; }
  else if (!works) { b = oc ? 'oc' : 'off'; v = oc ? 'OC' : ''; req = !!oc && oc.status === 'Requested'; kind = 'off'; }
  else { avail = 1; if (ot) { b = 'ot'; v = '+' + (ot.hours || ''); req = ot.status === 'Requested'; } else if (oc) { b = 'oc'; v = 'OC'; req = oc.status === 'Requested'; } else b = 'wk'; }
  if (oc && b !== 'oc' && kind !== 'leave') tip.push('Also on call');
  return { b, v: v + (req ? '?' : ''), req, avail, kind, works, hol, oncall: !!oc, t: tip.join(' · ') };
}
function wfmWindow() { const from = UI.wfmFrom || weekStartISO(todayISO(), S.settings.weekStart); const n = Number(UI.wfmDays) || 14; return daysIn(from, addDays(from, n - 1)); }
function minStaffFor(g) { const m = W().minStaff || {}; return wfmNum(m[g || '__all'], null); }
/* availability per group per day, flagged against the minimum headcount */
function coverageRows(eng, days) {
  const groups = groupsOf(); const sets = groups.length ? groups.map(g => [g, eng.filter(e => String(e.group || '').trim() === g)]).concat([['', eng.filter(e => !String(e.group || '').trim())]]) : [['', eng]];
  const td = teamDays();
  return sets.filter(s => s[1].length).map(([g, list]) => {
    const min = minStaffFor(g);
    const cells = days.map(d => {
      const n = list.reduce((t, e) => t + dayCell(e, d).avail, 0);
      const teamDay = td.indexOf(parseISO(d).getDay()) >= 0 && !holidayOn(d);
      const b = !teamDay ? 'off' : min == null ? 'nu' : n < min ? 'dv1' : n === min ? 'dv3' : 'dv4';
      return { n, b, v: String(Math.round(n * 10) / 10), low: teamDay && min != null && n < min, t: (g || 'Whole team') + ' · ' + fmtDate(d) + ': ' + n + ' available' + (min != null ? ' (minimum ' + min + ')' : '') };
    });
    return { g, list, min, cells };
  });
}
function lowDays(eng, days) { const out = []; coverageRows(eng, days).forEach(r => r.cells.forEach((c, i) => { if (c.low) out.push({ g: r.g, d: days[i], n: c.n, min: r.min }); })); return out; }
/* leave balance for the current calendar year */
function serviceYears(e) { const d = daysBetween(e.startDate, todayISO()); return d == null ? null : d / 365.25; }
function allowanceOf(e) {
  if (e.leaveAllowance !== '' && e.leaveAllowance != null && isFinite(Number(e.leaveAllowance))) return { days: Number(e.leaveAllowance), why: 'set for this person' };
  const R = wfmRules(); const y = serviceYears(e);
  if (y != null && y < 1 && wfmNum(R.annualFirst, null) != null) return { days: Number(R.annualFirst), why: 'first-year allowance' };
  if (y != null && y >= 10 && wfmNum(R.annualLong, null) != null) return { days: Number(R.annualLong), why: '10+ years of service' };
  return { days: wfmNum(R.annual, 0), why: 'standard allowance' };
}
function leaveBalance(e, year) {
  year = year || todayISO().slice(0, 4); const t = todayISO();
  const al = allowanceOf(e); let taken = 0, booked = 0, pending = 0, sick = 0, casual = 0, other = 0;
  W().entries.filter(x => x.eid === e.id && x.from && x.status !== 'Declined' && x.status !== 'Cancelled').forEach(x => {
    const ty = wfmType(x.type);
    daysIn(x.from, entryEnd(x)).forEach(d => {
      if (d.slice(0, 4) !== year || !worksOn(e, d) || holidayOn(d, e) || ty.k !== 'leave') return;
      const n = x.half && x.from === entryEnd(x) ? 0.5 : 1;
      if (ty.bal) { if (x.status === 'Requested') pending += n; else if (d <= t) taken += n; else booked += n; if (x.type === 'casual' && x.status !== 'Requested') casual += n; }
      else if (x.type === 'sick' && x.status !== 'Requested') sick += n;
      else if (x.status !== 'Requested') other += n;
    });
  });
  const carry = year === todayISO().slice(0, 4) ? wfmNum(e.leaveCarry, 0) : 0; const tot = al.days + carry;
  return { allowance: tot, base: al.days, carry, why: al.why + (carry ? ' + ' + carry + ' carried over' : ''), taken, booked, pending, remaining: tot - taken - booked, sick, casual, other, usedPct: tot ? Math.round((taken + booked) / tot * 100) : null };
}
function dutyStats(e, from, to) {
  const R = wfmRules(); let oncall = 0, otH = 0, otNight = 0, rest = 0, hol = 0;
  entriesOf(e).forEach(x => {
    if (x.status === 'Requested') return;
    const ds = daysIn(x.from, entryEnd(x)).filter(d => d >= from && d <= to);
    if (!ds.length) return;
    if (x.type === 'oncall') oncall += ds.length;
    if (x.type === 'overtime') { otH += wfmNum(x.hours, 0); otNight += wfmNum(x.night, 0); }
    if (x.type === 'restday') rest += ds.length;
    if (x.type === 'holiday') hol += ds.length;
  });
  const prem = (otH - otNight) * (1 + wfmNum(R.otDay, 0) / 100) + otNight * (1 + wfmNum(R.otNight, 0) / 100);
  return { oncall, otH, otNight, rest, hol, premH: Math.round(prem * 10) / 10 };
}
/* working-time checks against the rules in Settings */
function wfmChecks(eng, from, to) {
  const R = wfmRules(); const out = []; const t = todayISO();
  const pres = wfmNum(R.presenceMax, null), dayH = wfmNum(R.dayHours, 8), brk = wfmNum(R.breakHours, 0), restAfter = wfmNum(R.restAfter, null), weekMax = wfmNum(R.weekMax, null);
  eng.forEach(e => {
    const xs = entriesOf(e).filter(x => x.status !== 'Requested');
    xs.forEach(x => {
      if (entryEnd(x) < from || x.from > to) return;
      if (x.type === 'restday') {
        daysIn(x.from, entryEnd(x)).forEach(d => {
          const by = addDays(d, 13);
          const has = xs.some(y => y.type === 'subst' && y.from > d && y.from <= by);
          if (!has) out.push({ e, d, tone: by < t ? 'bad' : 'watch', kind: 'rest', t: 'Worked the weekly rest day on ' + fmtShort(d) + ' — no substitute rest day recorded' + (by < t ? ' (was due by ' + fmtShort(by) + ')' : ' yet (due by ' + fmtShort(by) + ')') });
        });
      }
      if (x.type === 'holiday' && !x.comp) out.push({ e, d: x.from, tone: 'watch', kind: 'hol', t: 'Worked the public holiday on ' + fmtShort(x.from) + ' — record extra pay or a substitute day off' });
      if (x.type === 'overtime' && pres != null && dayH + brk + wfmNum(x.hours, 0) > pres) out.push({ e, d: x.from, tone: 'bad', kind: 'presence', t: 'Overtime on ' + fmtShort(x.from) + ' takes the day to ' + (dayH + brk + wfmNum(x.hours, 0)) + ' h at work — above the ' + pres + ' h limit' });
    });
    /* consecutive working days without a weekly rest */
    if (restAfter != null) {
      let run = 0, start = '';
      daysIn(addDays(from, -14), to).forEach(d => {
        const c = dayCell(e, d); const worked = (c.kind === 'work' && c.works && !c.hol) || c.kind === 'duty';
        if (worked) { if (!run) start = d; run++; } else run = 0;
        if (run === restAfter + 1 && d >= from) out.push({ e, d, tone: 'bad', kind: 'streak', t: 'Worked ' + run + ' days in a row from ' + fmtShort(start) + ' — a weekly rest is due after ' + restAfter + ' days' });
      });
    }
    /* weekly hours above the normal limit (overtime must be paid) */
    if (weekMax != null) {
      let ws = weekStartISO(from, S.settings.weekStart);
      while (ws <= to) {
        const days = daysIn(ws, addDays(ws, 6)); let h = 0;
        days.forEach(d => { const c = dayCell(e, d); if ((c.kind === 'work' && c.works && !c.hol) || c.kind === 'duty') h += dayH * (c.avail === 0.5 ? 0.5 : 1); });
        xs.filter(x => x.type === 'overtime' && x.from >= ws && x.from <= addDays(ws, 6)).forEach(x => { h += wfmNum(x.hours, 0); });
        if (h > weekMax) out.push({ e, d: ws, tone: 'watch', kind: 'week', t: Math.round(h) + ' h in the week of ' + fmtShort(ws) + ' — ' + Math.round(h - weekMax) + ' h above the ' + weekMax + ' h normal week (paid as overtime)' });
        ws = addDays(ws, 7);
      }
    }
  });
  /* on-call fairness over the last 90 days */
  const s90 = addDays(t, -89); const loads = eng.map(e => ({ e, n: dutyStats(e, s90, t).oncall }));
  const avgN = loads.length ? loads.reduce((a, x) => a + x.n, 0) / loads.length : 0;
  loads.forEach(x => { if (x.n >= 3 && avgN > 0 && x.n > avgN * 1.5) out.push({ e: x.e, d: t, tone: 'watch', kind: 'oncall', t: x.n + ' on-call days in 90 days — team average is ' + round1(avgN) }); });
  /* minimum annual leave taken (where the rules set one) */
  const minTake = wfmNum(R.minTake, null);
  if (minTake != null && Number(t.slice(5, 7)) >= 10) eng.forEach(e => { const b = leaveBalance(e); if (b.taken + b.booked < Math.min(minTake, b.allowance)) out.push({ e, d: t, tone: 'watch', kind: 'leave', t: 'Has taken or booked ' + (b.taken + b.booked) + ' of the ' + Math.min(minTake, b.allowance) + ' leave days expected this year' }); });
  const ord = { bad: 0, watch: 1 };
  return out.sort((a, b) => ord[a.tone] - ord[b.tone] || String(a.d).localeCompare(String(b.d)) || a.e.name.localeCompare(b.e.name));
}
function wfmTiles(eng) {
  const t = todayISO(); const mo = t.slice(0, 7) + '-01'; const days28 = daysIn(t, addDays(t, 27));
  const outToday = eng.filter(e => dayCell(e, t).kind === 'leave');
  const ocToday = eng.filter(e => dayCell(e, t).oncall);
  const pend = W().entries.filter(x => x.status === 'Requested' && entryEnd(x) >= t && eng.some(e => e.id === x.eid));
  const ds = eng.map(e => dutyStats(e, mo, t));
  const otH = ds.reduce((a, x) => a + x.otH, 0);
  const owed = wfmChecks(eng, addDays(t, -60), t).filter(c => c.kind === 'rest').length;
  const low = lowDays(eng, days28);
  const bal = eng.map(e => leaveBalance(e)); const al = bal.reduce((a, b) => a + b.allowance, 0), used = bal.reduce((a, b) => a + b.taken + b.booked, 0);
  return [
    { id: 'out', label: 'Away today', value: String(outToday.length), sub: outToday.length ? outToday.slice(0, 3).map(e => firstName(e.name)).join(', ') + (outToday.length > 3 ? ' +' + (outToday.length - 3) : '') : 'everyone is in', tone: outToday.length > eng.length / 3 ? 'watch' : '', icon: 'cal' },
    { id: 'oncall', label: 'On call today', value: String(ocToday.length), sub: ocToday.length ? ocToday.slice(0, 3).map(e => firstName(e.name)).join(', ') : 'no one recorded', tone: ocToday.length ? '' : 'watch', icon: 'bolt' },
    { id: 'pending', label: 'Requests to decide', value: String(pend.length), sub: pend.length ? 'leave or duty waiting for you' : 'nothing waiting', tone: pend.length ? 'watch' : 'good', icon: 'check' },
    { id: 'low', label: 'Days below minimum', value: String(low.length), sub: 'next 4 weeks, by group', tone: low.length ? 'bad' : 'good', icon: 'people' },
    { id: 'ot', label: 'Overtime this month', value: Math.round(otH) + ' h', sub: Math.round(ds.reduce((a, x) => a + x.premH, 0)) + ' paid-hour equivalent', tone: '', icon: 'timer' },
    { id: 'owed', label: 'Rest days owed', value: String(owed), sub: 'rest days worked with no substitute', tone: owed ? 'bad' : 'good', icon: 'moon' },
    { id: 'leave', label: 'Annual leave used', value: al ? Math.round(used / al * 100) + '%' : '—', sub: Math.round(used) + ' of ' + Math.round(al) + ' days this year', tone: '', icon: 'sun' },
    { id: 'checks', label: 'Working-time checks', value: String(wfmChecks(eng, addDays(t, -30), addDays(t, 27)).length), sub: 'last 30 days and next 4 weeks', tone: '', icon: 'lock' }
  ].map(x => { if (x.id === 'checks') x.tone = Number(x.value) ? 'watch' : 'good'; return x; });
}
function leaveByType(eng, year) {
  year = year || todayISO().slice(0, 4);
  return WFM_TYPES.filter(t => t.k === 'leave').map(t => ({ t: WFM_PRIV && t.id === 'sick' ? Object.assign({}, t, { l: 'Away (reason private)', b: 'lvP' }) : t, n: W().entries.filter(x => x.type === t.id && entryLive(x) && x.status !== 'Requested' && eng.some(e => e.id === x.eid)).reduce((a, x) => a + daysIn(x.from, entryEnd(x)).filter(d => d.slice(0, 4) === year && worksOn(engById(x.eid), d) && !holidayOn(d, engById(x.eid))).length * (x.half && x.from === entryEnd(x) ? 0.5 : 1), 0) })).filter(x => x.n);
}
function otByMonth(eng, months) { return months.map(m => eng.reduce((a, e) => a + entriesOf(e).filter(x => x.type === 'overtime' && x.status !== 'Requested' && String(x.from).slice(0, 7) === m).reduce((s, x) => s + wfmNum(x.hours, 0), 0), 0)); }
function upcomingLeave(e, n) { const t = todayISO(); return entriesOf(e).filter(x => wfmType(x.type).k === 'leave' && entryEnd(x) >= t).sort((a, b) => a.from.localeCompare(b.from)).slice(0, n || 5); }

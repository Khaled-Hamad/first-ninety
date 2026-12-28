/* v3.4 sample: schedule, leave, on-call, weekend cover and first 1:1s */
const _makeSample0 = makeSample;
/* the schedule helpers read the global state, so point it at the sample while it is built */
makeSample = function (opts) { const s = _makeSample0(opts); const prev = S; S = s; try { sampleWfm(s); } finally { S = prev; } return s; };
function sampleWfm(s) {
  const t = todayISO(); let seed = 11; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  s.settings.wfm = defaultWfm('egypt');
  s.settings.wfm.onCallPolicy = 'Sample policy: one week on call in rotation per group, a fixed allowance per on-call day, and call-outs paid as overtime.';
  s.manager.wfm = { entries: [], holidays: [], minStaff: {} };
  const Wm = s.manager.wfm; const eng = s.engineers.filter(e => e.status !== 'Moved on');
  eng.forEach(e => { if (e.workDays == null) e.workDays = ''; if (e.leaveAllowance == null) e.leaveAllowance = ''; });
  if (eng[2]) eng[2].workDays = '2,3,4,5,6';
  const add = (o) => Wm.entries.push(Object.assign({ id: uid('w'), half: '', hours: '', night: '', status: 'Approved', comp: '', note: '' }, o));
  const ws0 = weekStartISO(t, 0);
  Wm.holidays.push({ id: uid('r'), date: addDays(ws0, -38), name: 'Public holiday (sample)' }, { id: uid('r'), date: addDays(ws0, 23), name: 'Public holiday (sample)' });
  const groups = Array.from(new Set(eng.map(e => String(e.group || '').trim()))).filter(Boolean);
  const sets = groups.length ? groups.map(g => [g, eng.filter(e => String(e.group || '').trim() === g)]) : [['', eng]];
  sets.forEach(([g, list]) => { Wm.minStaff[(g || '__all').replace(/\//g, '∕')] = Math.max(1, Math.ceil(list.length * 0.6)); });
  if (groups.length && eng.some(e => !String(e.group || '').trim())) Wm.minStaff.__all = 1;
  const workday = (e, d, dir) => { let x = d; for (let k = 0; k < 7; k++) { const wd = parseISO(x).getDay(); if (String(e.workDays || '0,1,2,3,4').split(',').map(Number).indexOf(wd) >= 0) return x; x = addDays(x, dir || 1); } return d; };
  eng.forEach((e, i) => {
    /* leave already taken this year */
    const y0 = t.slice(0, 4) + '-01-15';
    const p1 = workday(e, addDays(y0, ri(10, 200)));
    if (p1 < t) add({ eid: e.id, type: 'annual', from: p1, to: addDays(p1, ri(6, 11)) });
    const p0 = workday(e, addDays(y0, ri(220, 260)));
    if (p0 < t && i % 4 !== 2) add({ eid: e.id, type: 'annual', from: p0, to: addDays(p0, ri(2, 4)) });
    const p2 = workday(e, addDays(t, -ri(20, 120)));
    add({ eid: e.id, type: 'annual', from: p2, to: addDays(p2, ri(0, 3)) });
    if (i % 3 === 0) add({ eid: e.id, type: 'sick', from: workday(e, addDays(t, -ri(5, 60))), note: '' });
    if (i % 4 === 1) add({ eid: e.id, type: 'casual', from: workday(e, addDays(t, -ri(3, 40))) });
    /* upcoming leave */
    if (i % 2 === 0) { const f = workday(e, addDays(t, ri(2, 24))); add({ eid: e.id, type: 'annual', from: f, to: addDays(f, ri(0, 4)), status: i % 6 === 0 ? 'Requested' : 'Approved' }); }
    if (i % 5 === 3) { const f = workday(e, addDays(t, ri(4, 20))); add({ eid: e.id, type: 'training', from: f, to: addDays(f, 1), note: 'Certification exam' }); }
    if (i % 7 === 2) add({ eid: e.id, type: 'annual', from: workday(e, t), half: 'PM', note: 'Personal appointment' });
    /* overtime in the last 60 days */
    for (let k = 0; k < ri(1, 3); k++) { const d = workday(e, addDays(t, -ri(1, 60))); const h = ri(2, 3); add({ eid: e.id, type: 'overtime', from: d, hours: h, night: rnd() < 0.4 ? 1 : 0, note: 'Escalation follow-up' }); }
  });
  if (eng[1]) add({ eid: eng[1].id, type: 'overtime', from: workday(eng[1], addDays(t, -6)), hours: 5, night: 3, note: 'Sev A bridge into the night' });
  /* on-call rotation: one person per group per week */
  const perWeek = Math.max(1, Math.ceil(eng.length / 12)); const byG = sets.map(x => x[1].slice().sort((a, b) => a.name.localeCompare(b.name))); const rot = []; for (let r = 0; rot.length < eng.length; r++) byG.forEach(l => { if (l[r]) rot.push(l[r]); });
  for (let k = -12; k <= 4; k++) { const ws = addDays(ws0, k * 7); for (let j = 0; j < perWeek; j++) { const e = rot[((k + 12) * perWeek + j) % rot.length]; add({ eid: e.id, type: 'oncall', from: ws, to: addDays(ws, 6), note: 'Weekly rotation' }); } }
  if (eng[0] && eng.length > 3) for (let k = -10; k <= -6; k++) { const ws = addDays(ws0, k * 7); if (!Wm.entries.some(x => x.eid === eng[0].id && x.type === 'oncall' && x.from === ws)) add({ eid: eng[0].id, type: 'oncall', from: ws, to: addDays(ws, 6), note: 'Covering a gap in the rotation' }); }
  /* Saturday cover: someone works the weekly rest day; most get the substitute rest day the following week */
  for (let k = -8; k <= 0; k++) {
    const sat = addDays(ws0, k * 7 + 6); if (sat > t) continue;
    const e = eng[(k + 8) % eng.length]; if (e.workDays) continue;
    add({ eid: e.id, type: 'restday', from: sat, hours: 8, note: 'Saturday cover' });
    if (k % 3 !== 0) add({ eid: e.id, type: 'subst', from: workday(e, addDays(sat, 2)), note: 'For Saturday ' + fmtShort(sat) });
  }
  const hol = Wm.holidays[0].date;
  if (eng[3]) add({ eid: eng[3].id, type: 'holiday', from: hol, hours: 8, comp: 'Substitute day off', note: 'Holiday cover' });
  if (eng[4]) add({ eid: eng[4].id, type: 'holiday', from: hol, hours: 6, comp: '', note: 'Holiday cover' });
  /* keep every sample balance positive */
  eng.forEach(e => { let guard = 0; while (leaveBalance(e).remaining < 1 && guard++ < 6) { const xs = Wm.entries.filter(x => x.eid === e.id && x.type === 'annual' && x.from < t && x.to && x.to > x.from); if (xs.length) { xs[0].to = addDays(xs[0].to, -1); continue; } const fut = Wm.entries.filter(x => x.eid === e.id && x.type === 'annual' && x.from >= t); if (!fut.length) break; Wm.entries.splice(Wm.entries.indexOf(fut[fut.length - 1]), 1); } });
  /* first 1:1s prep for the new role */
  const st = s.settings; const F = defaultFirst(); const D = n => addDays(st.day1, n - 1);
  F.mgr.date = D(3); F.mgr.with = st.myManager;
  FIRST_MGR_PREP.forEach(x => { F.mgr.prep[x[0]] = true; }); F.mgr.after = { recap: true, update: true, book: true };
  F.mgr.leave = { success: 'Day 90: stable service, a skill matrix with no SPOF left unplanned, and a team that knows the plan', priorities: '1) Stabilise the queue  2) Cross-train mail flow  3) Clear the aging backlog. Early win: shift handover template', team: 'Strong technical bench; two people want promotion this cycle; night shift is stretched', ways: 'Weekly 30 minutes, written update every Thursday, escalate customer risk the same day', people: 'Product group lead, two key account managers, the regional support director, the training lead' };
  F.mgr.intro = 'I come from escalation support and have led engineers through complex customer issues. I am at my best connecting technical depth with people development and practical automation. What I want to get right first is how this team works today and what you need most from me.';
  F.mgr.wwm = { strengths: 'Technical depth, coaching, building tools', how: 'Clear outcomes, direct feedback, a short written weekly update', need: 'Context on priorities and early introductions to key partners', dev: 'One leadership skill and one business skill this year', pattern: 'Core hours 9–5 Cairo time; focus time in the mornings', style: 'Clear goals with freedom on how to reach them' };
  F.mgr.qa = qaFromList(FIRST_MGR_QS); [0, 5, 7, 12, 15, 18].forEach((k, j) => { if (F.mgr.qa[k]) F.mgr.qa[k].a = ['Customer outcomes first; the team owns the hardest escalations in the region', 'Stable SLA, no SPOF without a backup, and a clear development plan for everyone', 'The on-call rotation and the queue rules until you have baselined them', 'Two premium customers were promised a monthly service review', 'Product group lead, account managers for the top five customers, the training lead', 'Customer risk and anything that needs a decision above your authority'][j]; });
  const ans = ['Weekly, 30 minutes, I set the agenda', 'Short written note every Thursday', 'Hiring and structure together; day-to-day decisions mine', 'Same day by chat for customer risk', 'Queue stability · cross-training · aging backlog', 'Day 30 in our 1:1', ''];
  F.mgr.agreements.forEach((a, i) => { a.what = ans[i] || ''; a.owner = ans[i] ? (i % 2 ? st.myManager : st.managerName) : ''; a.by = ans[i] ? D(10 + i * 3) : ''; });
  F.team.meetingDate = D(4); ['handover', 'work', 'note', 'book', 'meeting'].forEach(k => { F.team.prep[k] = true; });
  F.team.themes = [{ id: uid('r'), theme: 'Shift handovers lose context', who: '4 people', quick: 'Yes', action: 'One handover template and a 10-minute overlap', owner: 'Shift leads · Day 30' }, { id: uid('r'), theme: 'Saturday cover feels unfair', who: '3 people', quick: 'No', action: 'Rotate Saturday cover with a substitute rest day the following week', owner: 'Manager · Day 45' }, { id: uid('r'), theme: 'Too few people can handle compliance cases', who: '2 people', quick: 'No', action: 'Pair a backup with the compliance expert', owner: 'Manager · Day 60' }];
  const nj = eng.slice().sort((a, b) => String(b.startDate || '').localeCompare(String(a.startDate || '')))[0];
  const bd = eng.find(e => e !== nj && String(e.group || '') === String((nj || {}).group || '')) || eng.find(e => e !== nj);
  if (nj && bd) F.joiners = [{ id: uid('r'), eid: nj.id, start: nj.startDate || D(20), buddy: bd.id, asked: addDays(nj.startDate || D(20), -10), first: addDays(nj.startDate || D(20), 2), business: 'Done', job: 'In progress', styles: 'Done', d30: addDays(nj.startDate || D(20), 30), notes: 'Pairing works well' }];
  s.manager.first = F;
}

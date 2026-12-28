/* v3.5 sample: weekend cover rota, carried-over leave, a regional holiday, recent decisions */
const _makeSample1 = makeSample;
makeSample = function (opts) { const s = _makeSample1(opts); const prev = S; S = s; try { sampleCover(s); } finally { S = prev; } return s; };
function sampleCover(s) {
  const t = todayISO(); const Wm = s.manager.wfm; const eng = s.engineers.filter(e => e.status !== 'Moved on');
  if (!Wm.plans) Wm.plans = [];
  s.settings.wfm.cover = Object.assign(defaultCover(), { day: '6', perDay: 2, weeks: 8, inFiles: true });
  eng.forEach((e, i) => { if (e.leaveCarry == null || e.leaveCarry === '') e.leaveCarry = i % 4 === 1 ? [2, 3, 5][i % 3] : ''; });
  /* a holiday that applies to one location only */
  const locs = Array.from(new Set(eng.map(e => String(e.location || '').split(/[·,(]/)[0].trim()).filter(Boolean)));
  if (locs.length > 1) { let d = addDays(t, 9); let g = 0; while (teamDays().indexOf(parseISO(d).getDay()) < 0 && g++ < 7) d = addDays(d, 1); Wm.holidays.push({ id: uid('r'), date: d, name: 'Regional holiday (sample)', loc: locs[1] }); }
  /* a few decisions made this week */
  Wm.entries.filter(x => x.status === 'Approved' && x.from >= t && wfmType(x.type).k === 'leave').slice(0, 3).forEach((x, i) => { x.decided = addDays(t, -(i + 1)); x.decidedBy = s.settings.managerName || ''; });
  /* the next four Saturdays already on the rota; the four after stay as suggestions */
  const C = s.settings.wfm.cover; C.weeks = 4;
  const rota = planCover(); const id = uid('cp'); let n = 0, sub = 0; const R = s.settings.wfm;
  rota.forEach(r => r.pick.forEach(p => {
    const hol = !!holidayOn(r.d, p.e);
    Wm.entries.push({ id: uid('w'), eid: p.e.id, type: hol ? 'holiday' : 'restday', from: r.d, to: r.d, half: '', hours: wfmNum(R.dayHours, 8), night: '', status: 'Approved', comp: hol ? 'Substitute day off' : '', note: 'Weekend cover', plan: id }); n++;
    if (p.sub) { Wm.entries.push({ id: uid('w'), eid: p.e.id, type: 'subst', from: p.sub.d, to: p.sub.d, half: '', hours: '', night: '', status: 'Approved', comp: '', note: 'For ' + WEEKDAYS[parseISO(r.d).getDay()] + ' ' + fmtShort(r.d), plan: id }); sub++; }
  }));
  if (n) Wm.plans.push({ id, made: addDays(t, -2), from: rota[0].d, to: rota[rota.length - 1].d, n, s: sub, day: 6, group: '' });
  C.weeks = 8;
}

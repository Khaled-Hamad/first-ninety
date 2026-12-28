/* v3.5 actions: weekend cover, request preview, decisions, printing, meeting clock */
{
  const _add = ACTIONS['wfm-add'];
  ACTIONS['wfm-add'] = (b, d) => {
    const v = id => { const el = $('#' + id); return el ? String(el.value || '').trim() : ''; };
    const x = { eid: v('wq-eid'), type: v('wq-type') || 'annual', from: v('wq-from'), to: v('wq-to') || v('wq-from'), half: v('wq-half') };
    const e = x.eid ? engById(x.eid) : null; const ty = wfmType(x.type);
    if (e && x.from && ty.bal) {
      if (x.to < x.from) { const t = x.to; x.to = x.from; x.from = t; }
      const n = entryDays(x, e); const left = leaveBalance(e).remaining - n; const key = [x.eid, x.type, x.from, x.to, x.half].join('|');
      if (left < 0 && UI.wfmForce !== key) { UI.wfmForce = key; toast('This takes ' + firstName(e.name) + ' ' + round1(-left) + ' days over the allowance. Choose Add again to record it anyway, or use another leave type.', 'bad'); return; }
    }
    UI.wfmForce = null;
    return _add(b, d);
  };
  const _dec = ACTIONS['wfm-decide'];
  ACTIONS['wfm-decide'] = (b, d) => { const x = W().entries.find(y => y.id === d.id); if (x) { x.decided = todayISO(); x.decidedBy = S.settings.managerName || ''; } return _dec(b, d); };
}
Object.assign(ACTIONS, {
  'wfm-print': () => printSheet((S.settings.teamName || 'Team') + ' — wallchart', wallPrintHTML()),
  'first-print': (b, d) => printSheet(d.k === 'mgr' ? 'First 1-1 with my manager' : 'First 1-1 sheet', firstSheetHTML(d.k)),
  'cover-all': () => { UI.coverAll = true; render(); },
  'cover-apply': () => {
    const C = CV(); const R = wfmRules(); const rota = planCover(); const id = uid('cp'); let n = 0, sub = 0;
    rota.forEach(r => r.pick.forEach(p => {
      const hol = !!holidayOn(r.d, p.e);
      W().entries.push({ id: uid('w'), eid: p.e.id, type: hol ? 'holiday' : 'restday', from: r.d, to: r.d, half: '', hours: wfmNum(R.dayHours, 8), night: '', status: C.status || 'Approved', comp: hol ? 'Substitute day off' : '', note: 'Weekend cover', plan: id }); n++;
      if (p.sub) { W().entries.push({ id: uid('w'), eid: p.e.id, type: 'subst', from: p.sub.d, to: p.sub.d, half: '', hours: '', night: '', status: C.status || 'Approved', comp: '', note: 'For ' + WEEKDAYS[parseISO(r.d).getDay()] + ' ' + fmtShort(r.d), plan: id }); sub++; }
    }));
    if (!n) { toast('Nothing to add — every cover day already has enough people.', 'info'); return; }
    W().plans.push({ id, made: todayISO(), from: rota[0].d, to: rota[rota.length - 1].d, n, s: sub, day: coverDay(), group: C.group || '' });
    C.inFiles = true; touch(); render();
    toast(plural(n, 'cover day') + ' and ' + plural(sub, 'substitute rest day') + ' added to the schedule.', 'ok');
  },
  'cover-undo': (b, d) => {
    const before = W().entries.length; W().entries = W().entries.filter(x => x.plan !== d.id); W().plans = (W().plans || []).filter(p => p.id !== d.id);
    touch(); render(); toast(plural(before - W().entries.length, 'entry', 'entries') + ' removed from the schedule.');
  },
  'cover-shift': () => {
    const o = coverOptions(); const picked = new Set(UI.coverPick || []); let moved = 0, back = 0;
    o.pool.forEach(e => { if (picked.has(e.id)) { if (e.workDays !== o.sh.key) { e.workDays = o.sh.key; moved++; } } else if (e.workDays === o.sh.key) { e.workDays = ''; back++; } });
    if (!moved && !back) { toast('No change — tick the people who move to ' + o.sh.label + '.', 'info'); return; }
    CV().inFiles = true; touch(); render();
    toast((moved ? plural(moved, 'person', 'people') + (moved === 1 ? ' now works ' : ' now work ') + o.sh.label : '') + (moved && back ? ' · ' : '') + (back ? plural(back, 'person', 'people') + ' back on the team week' : '') + '.', 'ok');
  },
  'ag-clock': (b, d) => {
    const T = UI.agClock;
    if (T.k !== d.k) { T.k = d.k; T.elapsed = 0; T.running = false; T.start = 0; }
    if (d.v === 'reset') { T.running = false; T.elapsed = 0; T.start = 0; }
    else if (T.running) { T.elapsed += Date.now() - T.start; T.running = false; }
    else { T.start = Date.now(); T.running = true; }
    $$('[data-act="ag-clock"][data-v="toggle"]').forEach(x => { const mine = x.getAttribute('data-k') === T.k && T.running; x.innerHTML = icon(mine ? 'pause' : 'play') + (mine ? 'Pause' : 'Start the clock'); });
    agTick();
  }
});
Object.assign(CHANGE_ACTS, {
  'wfm-prev': () => {
    const v = id => { const x = $('#' + id); return x ? x.value : undefined; };
    const dft = Object.assign({}, UI.wfmDraft || {});
    ['eid', 'from', 'to', 'half', 'hours', 'night', 'status', 'note'].forEach(k => { const val = v('wq-' + k); if (val !== undefined) dft[k] = val; });
    dft.type = v('wq-type') || dft.type || 'annual';
    if (dft.from && (!dft.to || dft.to < dft.from)) { dft.to = dft.from; const t = $('#wq-to'); if (t) t.value = dft.from; }
    UI.wfmDraft = dft; UI.wfmForce = null;
    const el = $('#wq-prev'); if (el) el.innerHTML = wfmPrevHTML(dft);
  },
  'cover-pick': el => { const s = new Set(UI.coverPick || []); if (el.checked) s.add(el.value); else s.delete(el.value); UI.coverPick = Array.from(s); render(); },
  'cover-status': el => { CV().status = el.value; touch(); }
});

/* v3.4 actions: schedule & leave, first 1:1s */
Object.assign(ACTIONS, {
  'wfm-tab': (b, d) => go('schedule', { tab: d.tab }),
  'wfm-open': (b, d) => go('schedule', { tab: d.tab || 'wall' }),
  'wfm-shift': (b, d) => { const n = Number(d.n); UI.wfmFrom = n ? addDays(UI.wfmFrom || weekStartISO(todayISO(), S.settings.weekStart), n) : weekStartISO(todayISO(), S.settings.weekStart); render(); },
  'wfm-more': () => { UI.wfmN = (Math.max(25, Number(UI.wfmN) || 25)) + 25; render(); },
  'wfm-all': () => { UI.wfmAll = true; render(); },
  'wfm-ckall': () => { UI.wfmCkAll = true; render(); },
  'wfm-cell': (b, d) => {
    UI.wfmDraft = Object.assign({}, UI.wfmDraft || {}, { eid: d.eid, from: d.d, to: d.d });
    const c = dayCell(engById(d.eid), d.d);
    if (UI.wfmDraft.type == null || (c.kind === 'off' || c.kind === 'hol')) UI.wfmDraft.type = c.kind === 'off' ? 'restday' : c.kind === 'hol' ? 'holiday' : (UI.wfmDraft.type || 'annual');
    render();
    const f = $('#wfm-add'); if (f) { f.scrollIntoView({ behavior: 'smooth', block: 'start' }); const t = $('#wq-type'); if (t) setTimeout(() => t.focus(), 250); }
  },
  'wfm-add': () => {
    const v = id => { const el = $('#' + id); return el ? String(el.value || '').trim() : ''; };
    const x = { id: uid('w'), eid: v('wq-eid'), type: v('wq-type') || 'annual', from: v('wq-from'), to: v('wq-to') || v('wq-from'), half: v('wq-half'), hours: v('wq-hours') === '' ? '' : Number(v('wq-hours')), night: v('wq-night') === '' ? '' : Number(v('wq-night')), status: v('wq-status') || 'Approved', comp: '', note: v('wq-note') };
    if (!x.eid) { toast('Choose a person first.', 'info'); const el = $('#wq-eid'); if (el) el.focus(); return; }
    if (!x.from) { toast('Add the date.', 'info'); return; }
    if (x.to < x.from) { const t = x.to; x.to = x.from; x.from = t; }
    if (x.half && x.to !== x.from) x.half = '';
    const e = engById(x.eid); const ty = wfmType(x.type);
    if (ty.k === 'leave' && entriesOf(e).some(y => wfmType(y.type).k === 'leave' && y.from <= x.to && entryEnd(y) >= x.from)) { toast(firstName(e.name) + ' already has leave on some of these days — edit it in the log instead.', 'info'); return; }
    W().entries.push(x); touch();
    UI.wfmDraft = { type: x.type };
    let msg = ty.l + ' added for ' + firstName(e.name);
    if (ty.k === 'leave') { msg += ' · ' + plural(entryDays(x, e), 'working day'); const b = leaveBalance(e); if (ty.bal) msg += ' · ' + round1(b.remaining) + ' days left'; const w = impactOfLeave(e, x); if (w) msg += ' · careful: ' + w; }
    if (x.type === 'restday') msg += ' · remember the substitute rest day the following week';
    render(); toast(msg);
  },
  'wfm-decide': (b, d) => { const x = W().entries.find(y => y.id === d.id); if (!x) return; x.status = d.v; touch(); render(); toast(wfmType(x.type).l + ' ' + d.v.toLowerCase() + ' for ' + firstName((engById(x.eid) || {}).name || '') + '.'); },
  'first-tab': (b, d) => go('first', { tab: d.tab }),
  'first-all': () => { UI.firstAll = true; render(); },
  'first-copy': (b, d) => { const T = firstTemplate(d.t); copyText('Subject: ' + T.subject + '\n\n' + T.body, T.title); }
});
Object.assign(CHANGE_ACTS, {
  'wfm-group': el => { UI.wfmGroup = el.value; UI.wfmN = 0; UI.wfmAll = false; render(); },
  'wfm-month': el => { UI.wfmMonth = el.value; render(); },
  'wfm-status': el => { UI.wfmStatus = el.value; render(); },
  'wfm-qtype': el => {
    const v = id => { const x = $('#' + id); return x ? x.value : ''; };
    UI.wfmDraft = { eid: v('wq-eid'), type: el.value, from: v('wq-from'), to: v('wq-to'), status: v('wq-status'), note: v('wq-note') };
    render(); const t = $('#wq-type'); if (t) t.focus();
  },
  'wfm-preset': async el => {
    const k = el.value; const P = WFM_PRESETS[k]; if (!P) return;
    if (k === 'custom') { S.settings.wfm.preset = 'custom'; S.settings.wfm.label = P.label; touch(); render(); toast('Edit the rules below to match your organisation.'); return; }
    S.settings.wfm = Object.assign({}, S.settings.wfm, JSON.parse(JSON.stringify(P)), { preset: k }); touch(); render(); toast('Rules set to ' + P.label + '.');
  }
});

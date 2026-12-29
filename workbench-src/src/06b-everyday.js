/* =====================================================================
   Everyday actions — quick log, start a 1:1, tick off open work
   ===================================================================== */
function qlBox(el) { return el && el.closest ? el.closest('[data-ql-box]') : null; }
function qlCapture(el) {
  const box = qlBox(el); if (!box) return;
  const st = qlState();
  $$('[data-ql]', box).forEach(i => { st.draft[i.getAttribute('data-ql')] = i.value; });
}
function qlRedraw(el, focus) {
  const box = qlBox(el); if (!box) return;
  const parent = box.parentElement;
  const tmp = document.createElement('div');
  tmp.innerHTML = termify(qlHTML({ eid: box.getAttribute('data-eid') || '' }));
  const nb = tmp.firstElementChild;
  parent.replaceChild(nb, box);
  if (focus) { const f = nb.querySelector('[data-ql="text"],[data-ql="situation"]'); if (f) f.focus(); }
}
function qlFocusInline() {
  const f = document.querySelector('#view [data-ql-box] [data-ql="text"], #view [data-ql-box] [data-ql="situation"]');
  if (f) f.focus({ preventScroll: true });
}
async function openQuickLog(eid) {
  if (!activeEngineers().length) { toast('Add your team first — then you can log notes for each person.', 'info'); return; }
  const st = qlState();
  if (eid && engById(eid)) st.eid = eid;
  st.touched = eid ? { who: true } : {};
  const shown = openModal({ title: 'Quick log', wide: true, body: qlHTML(), actions: [{ id: 'close', label: 'Close' }] });
  /* person already known: start typing straight away; otherwise open on the Who list */
  setTimeout(() => { const box = document.querySelector('.modal-wrap [data-ql-box]'); if (!box) return; const f = box.querySelector(qlState().eid ? '[data-ql="text"],[data-ql="situation"]' : 'select.ql-who'); if (f) f.focus(); }, 60);
  await shown;
}
function qlSave(b) {
  const box = qlBox(b); if (!box) return;
  qlCapture(b);
  const st = qlState(), read = qlRead(box);
  const e = engById(box.getAttribute('data-eid') || read.eid);
  if (!e) { toast('Pick who it is about first.', 'bad'); const p = box.querySelector('.ql-who'); if (p) p.focus(); return; }
  const d = st.draft; const kind = read.kind;
  const v = Object.assign({}, d, { kind, text: read.text });
  if (read.due) v.due = read.due; if (read.owner) v.owner = read.owner;
  if (kind === 'feedback') {
    ['situation', 'behavior', 'impact'].forEach(k => { v[k] = String(d[k] || '').trim(); });
    if (!v.situation && !v.behavior && !v.impact) { toast('Write the feedback first — at least what they did.', 'bad'); const f = box.querySelector('[data-ql="behavior"]'); if (f) f.focus(); return; }
  } else if (!v.text) { toast('Write something to log first.', 'bad'); const f = box.querySelector('[data-ql="text"]'); if (f) f.focus(); return; }
  if (!v.date) v.date = todayISO();
  st.eid = e.id; st.touched = {};
  const where = applyQuickLog(e, v);
  touch();
  st.draft = { owner: d.owner, dir: d.dir, fkind: d.fkind, needsMe: d.needsMe, btype: d.btype, cat: kind === 'win' ? '' : d.cat };
  const modal = box.closest('.modal-wrap');
  if (modal) { const x = modal.querySelector('[data-modal="__close"]'); if (x) x.click(); }
  render();
  if (!modal) qlFocusInline();
  const K = QL_KINDS.find(k => k.id === kind) || QL_KINDS[0];
  toast(tx(K.l) + ' logged for ' + e.name + ' — in their ' + where.label + '.', 'ok', { action: { label: 'Open', act: 'eng', data: { id: e.id, tab: where.tab, sel: where.sel || '' } } });
}
/* Start (or reopen) today's 1:1 of a type. Quick-log entries captured earlier today fold into a new weekly 1:1 */
function start1on1(eid, type) {
  const e = engById(eid); if (!e) return;
  const t = todayISO();
  let s = e.sessions.find(x => x.type === type && x.date === t);
  let msg = '';
  if (!s) {
    s = newSession(e, type);
    if (type === 'weekly') {
      const ql = e.sessions.filter(x => x.type === 'adhoc' && x.topic === 'Quick log' && x.date === t);
      ql.forEach(q => {
        if (q.notes) s.notes = (s.notes ? s.notes + '\n' : '') + q.notes;
        (q.actions || []).forEach(a => s.actions.push(a));
        (q.blockers || []).forEach(a => s.blockers.push(a));
        (q.feedback || []).forEach(a => s.feedback.push(a));
      });
      if (ql.length) { e.sessions = e.sessions.filter(x => ql.indexOf(x) < 0); msg = ' Today’s quick-log entries are already in it.'; }
    }
    e.sessions.push(s); touch();
    toast((SESSION_TYPES[type] || SESSION_TYPES.adhoc).long + ' started for ' + e.name + '.' + msg);
  }
  go('engineer', { id: e.id, tab: 'sessions', sel: s.id });
}
Object.assign(ACTIONS, {
  'ql-person': (b, d) => { qlCapture(b); const st = qlState(); st.eid = st.eid === d.id ? '' : d.id; qlRedraw(b, true); },
  'ql-kind': (b, d) => { qlCapture(b); qlState().kind = d.k; qlTouch('kind'); qlRedraw(b, true); },
  'ql-save': b => qlSave(b),
  'ql-open': (b, d) => openQuickLog(d.eid || (UI.route.view === 'engineer' ? UI.route.id : '')),
  'start-1on1': (b, d) => start1on1(d.eid, d.type || 'weekly'),
  'todo-all': () => { UI.todoAll = !UI.todoAll; render(); },
  'todo-undo': (b, d) => { setAt(d.path, d.v || 'Open'); touch(); render(); toast('Back on the open list.'); },
  'form-mode': (b, d) => { PREFS.fullForms = d.v === 'full'; savePrefs(); render(); },
  'nav-more': () => { PREFS.navMore = !PREFS.navMore; savePrefs(); $('#sidebar').innerHTML = termify(sidebarHTML()); const f = $('#sidebar [data-act="nav-more"]'); if (f) f.focus(); },
  'nav-eng': () => { PREFS.navEngFold = !PREFS.navEngFold; savePrefs(); $('#sidebar').innerHTML = termify(sidebarHTML()); const f = $('#sidebar [data-act="nav-eng"]'); if (f) f.focus(); }
});
/* Quick log Who dropdown: pick anyone on the team, or add a new person and log for them straight away */
CHANGE_ACTS['ql-who'] = async el => {
  qlCapture(el);
  const st = qlState();
  if (el.value !== '__new') { st.eid = el.value; qlTouch('who'); qlRedraw(el, !!el.value); return; }
  el.value = st.eid || '';
  const modal = el.closest('.modal-wrap');
  if (modal) { const x = modal.querySelector('[data-modal="__close"]'); if (x) x.click(); }
  const added = await addEngineers({ stay: true });
  if (added && added.length) st.eid = added[0].id;
  if (modal) { openQuickLog(st.eid); return; }
  render(); qlFocusInline();
};
CHANGE_ACTS['todo-done'] = el => {
  const path = el.getAttribute('data-path'); const v = el.getAttribute('data-v') || 'Done';
  const prev = getAt(path) || 'Open';
  if (!el.checked) return;
  setAt(path, v); touch();
  const li = el.closest('li'); if (li) li.classList.add('is-done');
  setTimeout(render, 450);
  toast(v === 'Cleared' ? 'Blocker cleared.' : 'Action marked done.', 'ok', { action: { label: 'Undo', act: 'todo-undo', data: { path, v: prev } } });
};
/* keep what is typed in a quick log across redraws */
document.addEventListener('input', ev => {
  const el = ev.target;
  if (el && el.matches && el.matches('[data-ql-box] [data-ql]')) qlState().draft[el.getAttribute('data-ql')] = el.value;
});
document.addEventListener('change', ev => {
  const el = ev.target;
  if (el && el.matches && el.matches('[data-ql-box] select[data-ql], [data-ql-box] input[type="date"][data-ql]')) qlState().draft[el.getAttribute('data-ql')] = el.value;
});
document.addEventListener('keydown', ev => {
  const el = ev.target;
  if (!el || !el.matches || ev.isComposing) return;
  /* Enter logs the quick entry; Shift+Enter adds a line */
  if (ev.key === 'Enter' && !ev.shiftKey && el.matches('[data-ql-box] textarea[data-ql], [data-ql-box] input[type="text"][data-ql]')) {
    ev.preventDefault();
    const btn = qlBox(el).querySelector('[data-act="ql-save"]'); if (btn) btn.click();
    return;
  }
  /* Enter in a table row moves to the next row — or adds one after the last */
  if (ev.key === 'Enter' && !ev.shiftKey && el.matches('.rows .row input[type="text"][data-path]')) {
    ev.preventDefault();
    const row = el.closest('.row'); const cells = $$('input,select', row); const col = cells.indexOf(el);
    let next = row.nextElementSibling; while (next && !next.classList.contains('row')) next = next.nextElementSibling;
    if (next) { const c = $$('input,select', next)[col]; if (c) c.focus(); return; }
    if (el.value.trim()) { const add = el.closest('.rows').querySelector('[data-act="row-add"]'); if (add) add.click(); }
    return;
  }
  /* L opens the quick log from anywhere */
  if ((ev.key === 'l' || ev.key === 'L') && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') &&
    !(document.activeElement || {}).isContentEditable && !document.querySelector('.modal-wrap,.finder-wrap')) {
    ev.preventDefault(); openQuickLog(UI.route.view === 'engineer' ? UI.route.id : '');
  }
});

/* tapping outside the open navigation pane closes it (narrow screens) */
document.addEventListener('click', ev => {
  if (document.body.classList.contains('nav-open') && ev.target && ev.target.classList && ev.target.classList.contains('shell')) document.body.classList.remove('nav-open');
});

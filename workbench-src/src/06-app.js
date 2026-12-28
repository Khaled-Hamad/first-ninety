/* =====================================================================
   App — events, actions, menus, agenda, timer, start-up
   ===================================================================== */
/* v4.2: a field change redraws only what depends on it — the side menu, and a live list only when the screen has one */
let SOFT_T = 0;
function softRefresh() {
  clearTimeout(SOFT_T);
  SOFT_T = setTimeout(softRefreshNow, 120);
}
function softRefreshNow() {
  try {
    if (!$('#view .coll-items')) { $('#sidebar').innerHTML = termify(sidebarHTML()); return; }
    const fn = VIEWS[UI.route.view] || VIEWS.dashboard;
    const out = fn();
    const tmp = document.createElement('div');
    tmp.innerHTML = termify(out.html);
    const newList = tmp.querySelector('.coll-items');
    const oldList = $('#view .coll-items');
    if (newList && oldList) oldList.innerHTML = newList.innerHTML;
    $('#sidebar').innerHTML = termify(sidebarHTML());
  } catch (e) { console.warn(e); }
}
function rerenderKeepFocus() {
  const ae = document.activeElement;
  const fp = ae && ae.getAttribute ? ae.getAttribute('data-path') : null;
  const isChip = ae && ae.hasAttribute && ae.hasAttribute('data-chip');
  const chipV = isChip ? ae.getAttribute('data-chip') : null;
  let selStart = null, selEnd = null;
  try { if (ae && typeof ae.selectionStart === 'number') { selStart = ae.selectionStart; selEnd = ae.selectionEnd; } } catch (e) { /* not a text field */ }
  render();
  if (!fp) return;
  let el = null;
  try {
    el = isChip ? document.querySelector('[data-path="' + CSS.escape(fp) + '"][data-chip="' + CSS.escape(chipV) + '"]') : document.querySelector('[data-path="' + CSS.escape(fp) + '"]:not([data-chip])');
  } catch (e) { el = null; }
  if (el) { el.focus({ preventScroll: true }); try { if (selStart != null) el.setSelectionRange(selStart, selEnd); } catch (e) { /* ignore */ } }
}

/* ------------------------------ value events ------------------------------ */
document.addEventListener('input', ev => {
  const el = ev.target;
  if (!el.matches || !el.matches('input[data-path],textarea[data-path]')) return;
  if (el.type === 'checkbox' || el.type === 'date' || el.type === 'file') return;
  setAt(el.getAttribute('data-path'), readValue(el));
  touch();
});
document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.matches && el.matches('[data-act-change]')) { onChangeAct(el); return; }
  if (!el.matches || !el.matches('input[data-path],textarea[data-path],select[data-path]')) return;
  const path = el.getAttribute('data-path');
  setAt(path, readValue(el));
  const lcd = el.getAttribute('data-lcdate');
  if (lcd) setAt(lcd, el.checked ? todayISO() : '');
  touch();
  if (el.hasAttribute('data-rerender')) setTimeout(rerenderKeepFocus, 0);
  else setTimeout(softRefresh, 0);
});
const CHANGE_ACTS = {};
async function onChangeAct(el) {
  const act = el.getAttribute('data-act-change');
  if (act === 'period') { UI.route.period = el.value; render(); return; }
  if (CHANGE_ACTS[act]) { await CHANGE_ACTS[act](el); return; }
  if (act === 'restore') {
    const f = el.files && el.files[0];
    el.value = '';
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || !Array.isArray(data.engineers) || !data.settings) throw new Error('This file is not a Manager 360 backup.');
      const ok = await choose('Restore this backup?', '<p>Backup saved ' + esc(fmtDateTime(data.meta && data.meta.updatedAt)) + ' with ' + data.engineers.length + ' engineers. It replaces the records currently in the workbench.</p>',
        [{ id: 'yes', label: 'Restore', primary: true }, { id: 'no', label: 'Cancel' }]);
      if (ok !== 'yes') return;
      S = migrate(data); touch(); await saveNow(); go('today'); toast('Backup restored.');
    } catch (e) { toast('Could not restore: ' + e.message, 'bad'); }
  }
}

/* ------------------------------ clicks ------------------------------ */
document.addEventListener('click', ev => {
  const t = ev.target;
  if (UI.menu && !t.closest('.menu') && !t.closest('[data-act="menu"]')) closeMenu();
  const chip = t.closest('[data-chip]');
  if (chip) { onChip(chip); return; }
  const b = t.closest('[data-act]');
  if (!b) return;
  const act = b.getAttribute('data-act');
  if (b.closest('.menu')) closeMenu();
  const fn = ACTIONS[act];
  if (fn) { ev.preventDefault(); Promise.resolve(fn(b, b.dataset)).catch(err => { console.error(err); toast('Something went wrong: ' + (err && err.message ? err.message : err), 'bad'); }); }
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && UI.menu) closeMenu();
  else if (ev.key === 'Escape' && UI.drawer && !document.querySelector('.modal-wrap')) closeFiles();
  if (UI.menu && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) {
    const its = $$('.menu-item', UI.menu); const i = its.indexOf(document.activeElement);
    const n = its[(i + (ev.key === 'ArrowDown' ? 1 : -1) + its.length) % its.length]; if (n) { ev.preventDefault(); n.focus(); }
  }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); openFinder(); }
  else if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') && !document.querySelector('.modal-wrap,.finder-wrap')) { ev.preventDefault(); openFinder(); }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') { ev.preventDefault(); saveNow().then(() => toast('Saved.')); }
});
function onChip(chip) {
  const path = chip.getAttribute('data-path');
  let v = chip.getAttribute('data-chip');
  const numeric = /^-?\d+(\.\d+)?$/.test(v);
  if (numeric) v = Number(v);
  const cur = getAt(path);
  const off = cur != null && String(cur) === String(v);
  setAt(path, off ? (numeric ? null : '') : v);
  touch();
  const grp = chip.parentElement;
  $$('[data-chip]', grp).forEach(c => { const on = !off && c === chip; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); });
  if (path.indexOf('/skills/') >= 0 || path.indexOf('/pulse/') >= 0) setTimeout(rerenderKeepFocus, 0); else setTimeout(softRefresh, 0);
}

function removeById(listPath, id) {
  const arr = getAt(listPath);
  if (!Array.isArray(arr)) return false;
  const i = arr.findIndex(x => x && x.id === id);
  if (i < 0) return false;
  arr.splice(i, 1);
  return true;
}

const ACTIONS = {
  'nav': (b, d) => go(d.view),
  'nav-toggle': () => document.body.classList.toggle('nav-open'),
  'eng': (b, d) => go('engineer', { id: d.id, tab: d.tab || 'overview', sel: d.sel || null }),
  'go-tab': (b, d) => { UI.route.tab = d.tab; UI.route.sel = null; render(); },
  'sub': (b, d) => { UI.route.sub = d.sub; UI.route.sel = null; render(); },
  'sel': (b, d) => { UI.route.sel = d.id; render(); const f = $('.coll-form'); if (f && window.innerWidth < 1000) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  'privacy': () => { UI.privacy = !UI.privacy; render(); toast(UI.privacy ? 'Screen-share safe mode on — private notes are hidden.' : 'Screen-share safe mode off.'); },
  'save-now': async () => { await saveNow(); toast(Store.backend === 'memory' ? 'Preview mode: open the downloaded file in Edge to save.' : 'Saved.', Store.backend === 'memory' ? 'bad' : 'ok'); },
  'eng-add': () => addEngineers(),
  'eng-del': async (b, d) => {
    const e = engById(d.eid); if (!e) return;
    if (!await confirmDanger('Delete ' + e.name + '?', 'All 1:1s, scorecards, IDP, evidence, 360 feedback, reviews and private notes for ' + e.name + ' will be deleted. Consider setting the status to “Moved on” instead.')) return;
    S.engineers = S.engineers.filter(x => x.id !== e.id);
    delete S.private[e.id];
    Object.values(S.manager.spof).forEach(p => { if (p.primary === e.id) p.primary = ''; if (p.backup === e.id) p.backup = ''; });
    touch(); go('today'); toast(e.name + ' deleted.');
  },
  'new-session': (b, d) => {
    const e = engById(d.eid); if (!e) return;
    const s = newSession(e, d.type);
    e.sessions.push(s); touch();
    go('engineer', { id: e.id, tab: 'sessions', sel: s.id });
    toast((SESSION_TYPES[d.type] || {}).long + ' started for ' + e.name + '.');
  },
  'impact-add': (b, d) => {
    const e = engById(d.eid); if (!e) return;
    const it = { id: uid('i'), date: todayISO(), title: '', circle: '', category: '', value: '', source: 'Manager observation', desc: '', result: '', evidence: '', criterion: '' };
    e.impact.push(it); touch();
    UI.focusPath = 'engineers/#' + e.id + '/impact/#' + it.id + '/title';
    go('engineer', { id: e.id, tab: 'impact', sel: it.id });
  },
  'new-cycle': (b, d) => {
    const c = newCycle(d.type);
    if (d.scope === 'mgr') { S.manager.self360.push(c); touch(); go('self', { sub: 'my360', sel: c.id }); }
    else { const e = engById(d.eid); if (!e) return; e.cycles.push(c); touch(); go('engineer', { id: e.id, tab: 'feedback', sel: c.id }); }
  },
  'resp-add': (b, d) => {
    const persp = S.settings.perspectives[d.kind] || [];
    const arr = arrAt(d.path);
    arr.push({ id: uid('p'), persp: persp[0] ? persp[0].id : '', who: '', ratings: {}, strengths: '', develop: '' });
    touch(); render();
  },
  'new-review': (b, d) => {
    const e = engById(d.eid); if (!e) return;
    const r = { id: uid('v'), type: d.type, date: todayISO(), period: curPeriod(), readiness: readinessOf(e), qa: qaFrom('review') };
    e.reviews.push(r); touch(); go('engineer', { id: e.id, tab: 'reviews', sel: r.id });
  },
  'new-up': (b, d) => {
    const r = { id: uid('u'), type: d.type, date: todayISO(), with: S.settings.myManager, wins: [newRow(F.wins), newRow(F.wins), newRow(F.wins)], risks: [], asks: [], actions: [], qa: qaFrom('upward') };
    S.manager.upward.push(r); touch(); go('upward', { sel: r.id });
  },
  'new-exec': (b, d) => { const r = newExec(d.type); S.manager.exec.push(r); touch(); go('exec', { sel: r.id }); },
  'wrap-open': () => {
    const ws = weekStartISO(todayISO(), S.settings.weekStart);
    let w = S.manager.wrapups.find(x => x.weekOf === ws);
    if (!w) { w = { id: uid('w'), weekOf: ws, done: false, hygiene: [], kudos: '', oncall: '', sla: null, aging: null, reopen: null, spofNotes: '', priority: '', signal: '' }; S.manager.wrapups.push(w); touch(); }
    go('wrapup', { sel: w.id });
  },
  'wrap-done': (b, d) => {
    const w = S.manager.wrapups.find(x => x.id === d.id); if (!w) return;
    w.done = d.v === '1'; w.doneAt = w.done ? todayISO() : '';
    if (w.done) w.roadmapSnap = S.manager.roadmap.map(r => ({ name: r.name, owner: r.owner, pct: r.pct, due: r.due }));
    touch(); render(); if (w.done) toast('Wrap-up complete. Roadmap snapshot saved.');
  },
  'hyg-all': (b, d) => {
    const w = S.manager.wrapups.find(x => x.id === d.id); if (!w) return;
    if (!Array.isArray(w.hygiene)) w.hygiene = [];
    activeEngineers().forEach(e => { if (!w.hygiene.some(h => h.eng === e.id)) w.hygiene.push({ id: uid('r'), eng: e.id, tickets: 3, issues: null, note: '' }); });
    touch(); render();
  },
  'ret-add': () => {
    const eid = ($('#ret-eng') || {}).value; const note = (($('#ret-note') || {}).value || '').trim();
    if (!eid || !note) { toast('Pick an engineer and write the signal first.', 'bad'); return; }
    privOf(eid).log.push({ id: uid('r'), date: todayISO(), cat: 'Retention signal', note, follow: '' });
    touch(); $('#ret-note').value = ''; toast('Added to ' + engById(eid).name + '’s private notes.');
  },
  'row-add': (b, d) => {
    const f = FIELD_REG[d.path]; if (!f) return;
    const arr = arrAt(d.path); const r = newRow(f); arr.push(r);
    if (f.cols && f.cols[0]) UI.focusPath = d.path + '/#' + r.id + '/' + f.cols[0].k;
    touch(); render();
  },
  'row-del': (b, d) => { if (removeById(d.path, d.id)) { touch(); render(); } },
  'del-rec': async (b, d) => {
    if (!await confirmDanger('Delete this ' + (d.what || 'record') + '?', 'This cannot be undone (your daily folder backup keeps older copies).')) return;
    if (removeById(d.path, d.id)) { UI.route.sel = null; touch(); render(); toast('Deleted.'); }
  },
  'rubric-load': (b, d) => {
    const sPath = d.path.replace(/\/rubric$/, '');
    const s = getAt(sPath); if (!s) return;
    const old = s.rubric || [];
    s.rubric = rubricSnapshot(s.targetTier).map(r => { const o = old.find(x => x.cid === r.cid); return o ? Object.assign(r, { status: o.status, evidence: o.evidence }) : r; });
    if (!s.rubric.length) toast('Pick a tier that has rubric criteria (Settings → Tiers & promotion rubric).', 'bad');
    touch(); render();
  },
  'draft': (b, d) => doDraft(d),
  'copy-agenda': (b, d) => { const e = engById(d.eid); const s = e && e.sessions.find(x => x.id === d.id); if (s) copyText(agendaText(e, s), 'Agenda'); },
  'copy-agenda-up': (b, d) => { const r = S.manager.upward.find(x => x.id === d.id); if (r) copyText(upAgendaText(r), 'Agenda'); },
  'folder-connect': () => connectFolder(),
  'folder-reconnect': () => reconnectFolder(),
  'folder-disconnect': () => disconnectFolder(),
  'backup': () => {
    const name = 'Manager360-backup-' + todayISO() + '.json';
    deliverDownload(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), name, 'Downloading your backup “' + name + '”.');
  },
  'load-sample': async (b, d) => {
    if (!S.meta.sample && S.engineers.length) {
      if (!await confirmDanger('Replace your records with the sample team?', 'Your current records will be replaced. Download a backup first if you want to keep them.', 'Load sample')) return;
    }
    const big = d && d.big ? Number(d.big) : 0;
    S = makeSample(big ? { big } : null); touch(); go('today'); toast(big ? 'Large sample team loaded — ' + S.engineers.length + ' people.' : 'Sample team loaded.');
  },
  'start-own': () => setupWizard(),
  'preset-open': () => presetDialog(),
  'jump': (b, d) => { const el = document.getElementById(d.to); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  'qa-fill': (b, d) => {
    const arr = arrAt(d.path);
    qaFrom(d.bank).forEach(q => arr.push(q));
    if (!arr.length) { toast('There are no questions for this conversation in Settings yet.', 'bad'); return; }
    touch(); render();
  },
  'menu': (b, d) => openMenu(b, menuItems(d.menu, d), d.menu),
  'export': (b, d) => runExport(d.what, d),
  'timer': (b, d) => {
    const T = UI.timer;
    if (d.v === 'reset') { T.running = false; T.elapsed = 0; T.start = 0; }
    else if (T.running) { T.elapsed += Date.now() - T.start; T.running = false; }
    else { T.start = Date.now(); T.running = true; }
    const btn = $('#timer-toggle'); if (btn) btn.innerHTML = icon(T.running ? 'pause' : 'play') + (T.running ? 'Pause' : 'Start');
    timerTick();
  }
};

/* ------------------------------ menus ------------------------------ */
function menuItems(kind, d) {
  const e = d.eid;
  if (kind === 'launcher') return [{ head: 'Manager 360' }].concat(NAV.concat(NAV_MORE, [{ v: 'exports', l: 'Save & export', i: 'save' }, { v: 'import', l: 'Import & templates', i: 'upload' }, { v: 'settings', l: 'Settings', i: 'gear' }, { v: 'guide', l: 'How it works', i: 'help' }])
    .map(n => ({ l: n.l, i: n.i, a: 'data-act="nav" data-view="' + n.v + '"' })));
  if (kind === 'me') {
    const me = S.settings.managerName || '';
    return [{ html: '<div class="me-card"><span class="avatar" style="background:' + avatarColor(me || 'me') + '">' + esc(initials(me || 'Me')) + '</span><div class="me-txt"><div class="me-name">' + esc(me || 'Your name') + '</div><div class="me-sub">' + esc([S.settings.managerTitle, S.settings.teamName].filter(Boolean).join(' · ') || 'Add your name and team in Settings') + '</div></div></div>' }, { sep: true }, { head: 'Theme' }]
      .concat(THEMES.map(t => ({ l: t.l, i: t.i, a: 'data-act="theme" data-v="' + t.id + '"', radio: true, on: PREFS.theme === t.id })))
      .concat([{ sep: true }, { l: UI.privacy ? 'Turn screen-share safe off' : 'Turn screen-share safe on', i: UI.privacy ? 'eye' : 'eyeoff', a: 'data-act="privacy"' },
        { l: 'Settings', i: 'gear', a: 'data-act="nav" data-view="settings"' }, { l: 'Download a backup', i: 'save', a: 'data-act="backup"' }]);
  }
  if (kind === 'rpt-export') return rptExportMenu();
  if (kind === 'wfm-export') return wfmExportMenu();
  if (kind === 'eng-tabs') return ENG_TABS.filter(t => ENG_TABS_MAIN.indexOf(t[0]) < 0 && t[0] !== 'private').map(t => ({ l: t[1], a: 'data-act="go-tab" data-tab="' + t[0] + '"' }));
  if (kind === 'eng-more') return [
    { l: 'Monthly career 1:1', a: 'data-act="start-1on1" data-eid="' + e + '" data-type="monthly"' },
    { l: 'Quarterly impact check', a: 'data-act="start-1on1" data-eid="' + e + '" data-type="quarterly"' },
    { l: 'Discovery 1:1 (Days 1–14)', a: 'data-act="new-session" data-eid="' + e + '" data-type="discovery"' },
    { l: 'Ad-hoc check-in', a: 'data-act="new-session" data-eid="' + e + '" data-type="adhoc"' },
    { sep: true },
    { l: 'Mid-year 360 pulse', a: 'data-act="new-cycle" data-scope="eng" data-eid="' + e + '" data-type="Mid-year pulse"' },
    { l: 'Annual 360 review', a: 'data-act="new-cycle" data-scope="eng" data-eid="' + e + '" data-type="Annual review"' },
    { sep: true },
    { l: 'Mid-year calibration', a: 'data-act="new-review" data-eid="' + e + '" data-type="Mid-year calibration"' },
    { l: 'Annual review', a: 'data-act="new-review" data-eid="' + e + '" data-type="Annual review"' },
    { sep: true },
    { l: 'Log a win (full impact entry)', a: 'data-act="impact-add" data-eid="' + e + '"' }
  ];
  if (kind === 'eng-export') return [
    { head: 'Excel' },
    { l: '360 record — dashboard, heat maps and every activity', ft: 'xlsx', a: 'data-act="export" data-what="eng-xlsx" data-eid="' + e + '"' },
    { head: 'PowerPoint' },
    { l: 'Talent review deck — with trends and heat maps', ft: 'pptx', a: 'data-act="export" data-what="eng-pptx" data-eid="' + e + '"' },
    { head: 'Word' }
  ].concat(WORD_DOCS.map(w => ({ l: w.l, ft: 'docx', a: 'data-act="export" data-what="eng-docx" data-doc="' + w.id + '" data-eid="' + e + '"' }))).concat([
    { sep: true },
    { l: 'All 7 files in one go', ft: 'zip', a: 'data-act="export" data-what="eng-all" data-eid="' + e + '"' }
  ]);
  return [];
}
function openMenu(btn, items, kind) {
  closeMenu();
  const m = document.createElement('div');
  m.className = 'menu' + (kind ? ' menu-' + kind : '');
  m.setAttribute('role', 'menu');
  m.innerHTML = termify(items.map(it => it.sep ? '<div class="menu-sep" role="separator"></div>' : it.head ? '<div class="menu-head">' + esc(tx(it.head)) + '</div>' : it.html ? it.html :
    '<button type="button" role="' + (it.radio ? 'menuitemradio' : 'menuitem') + '"' + (it.radio ? ' aria-checked="' + !!it.on + '"' : '') + ' class="menu-item" ' + it.a + '>' + (it.ft ? ftIcon(it.ft) : it.i ? icon(it.i) : '') + '<span>' + esc(tx(it.l)) + '</span>' + (it.on ? icon('check', 'mi-check') : '') + '</button>').join(''));
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect();
  const w = m.offsetWidth;
  m.style.top = (r.bottom + window.scrollY + 6) + 'px';
  m.style.left = Math.max(8, Math.min(r.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - w - 8)) + 'px';
  UI.menu = m;
  const first = m.querySelector('.menu-item'); if (first) first.focus();
}
function closeMenu() { if (UI.menu) { UI.menu.remove(); UI.menu = null; } }

/* ------------------------------ engineers ------------------------------ */
async function addEngineers(o) {
  o = o || {};
  const tiers = selOpts(tierOptions(), S.settings.tiers[0] ? S.settings.tiers[0].id : '', false);
  const r = await openModal({
    title: 'Add engineers',
    body: '<div class="fgrid"><div class="field"><label class="lbl" for="ae-name">Full name</label><input id="ae-name" type="text" autocomplete="off"></div>' +
      '<div class="field"><label class="lbl" for="ae-title">Role title</label><input id="ae-title" type="text" placeholder="e.g. Support Engineer"></div>' +
      '<div class="field"><label class="lbl" for="ae-tier">Tier</label><select id="ae-tier">' + tiers + '</select></div>' +
      '<div class="field"><label class="lbl" for="ae-start">Joined the team</label><input id="ae-start" type="date"></div>' +
      '<div class="field full"><label class="lbl" for="ae-list">…or paste several names — one per line, optionally “Name, Role title”</label><textarea id="ae-list" rows="5"></textarea></div></div>',
    actions: [{ id: 'add', label: 'Add', primary: true }, { id: 'cancel', label: 'Cancel' }],
    collect: w => ({ name: w.querySelector('#ae-name').value.trim(), title: w.querySelector('#ae-title').value.trim(), tier: w.querySelector('#ae-tier').value, start: w.querySelector('#ae-start').value, list: w.querySelector('#ae-list').value })
  });
  if (!r || r.id !== 'add' || !r.data) return;
  const added = [];
  if (r.data.name) added.push(newEngineer(r.data.name, { title: r.data.title, tier: r.data.tier, startDate: r.data.start }));
  String(r.data.list || '').split(/\r?\n/).forEach(l => {
    const parts = l.split(/[,;\t]/); const n = (parts[0] || '').trim();
    if (n) added.push(newEngineer(n, { title: (parts[1] || r.data.title || '').trim(), tier: r.data.tier }));
  });
  if (!added.length) { toast('Enter at least one name.', 'bad'); return; }
  added.forEach(x => S.engineers.push(x));
  touch();
  /* from the quick log: stay put and log for the new person straight away */
  if (o.stay) { toast(added.length === 1 ? added[0].name + ' added — the quick log is ready for them.' : added.length + ' engineers added — the quick log is set to ' + added[0].name + '.', 'ok'); return added; }
  go('engineer', { id: added[0].id, tab: 'profile' });
  toast(added.length === 1 ? added[0].name + ' added.' : added.length + ' engineers added.');
}

/* ------------------------------ framework presets & set-up ------------------------------ */
function presetCards(cur) {
  return '<div class="preset-list" role="radiogroup" aria-label="Framework">' + PRESET_ORDER.map(id => {
    const P = PRESETS[id];
    return '<label class="preset"><input type="radio" name="fw" value="' + id + '"' + (id === cur ? ' checked' : '') + '><span><b>' + esc(P.name) + '</b><span class="muted small">' + esc(P.desc) + '</span></span></label>';
  }).join('') + '</div>';
}
async function presetDialog() {
  const cur = PRESETS[S.settings.framework] ? S.settings.framework : 'support';
  const r = await openModal({
    title: 'Change framework', wide: true,
    body: '<p class="muted">Pick a starting point, then choose which parts to replace. Your records stay: skills and metrics with the same name keep their history, and tiers map by position (lowest first) — review them afterwards.</p>' +
      presetCards(cur) + '<div class="mini-h">Replace these parts</div><div class="parts">' +
      FRAMEWORK_PARTS.map(p => '<label class="check"><input type="checkbox" name="part" value="' + p.id + '" checked><span>' + esc(tx(p.l)) + '</span></label>').join('') + '</div>',
    actions: [{ id: 'apply', label: 'Apply framework', primary: true }, { id: 'cancel', label: 'Cancel' }],
    collect: w => ({ fw: (w.querySelector('input[name="fw"]:checked') || {}).value, parts: $$('input[name="part"]:checked', w).map(x => x.value) })
  });
  if (!r || r.id !== 'apply' || !r.data || !r.data.fw) return;
  if (!r.data.parts.length) { toast('Pick at least one part to replace.', 'bad'); return; }
  const snap = JSON.stringify(S);
  applyPreset(r.data.fw, r.data.parts);
  UI.undo = { label: 'framework change', snap };
  touch(); render();
  toast(PRESETS[r.data.fw].short + ' framework applied (' + r.data.parts.length + ' part' + (r.data.parts.length === 1 ? '' : 's') + ').');
}
async function setupWizard() {
  const st = S.settings;
  const keep = !S.meta.sample;
  const cur = PRESETS[st.framework] ? st.framework : 'support';
  const v = k => esc(keep ? (st[k] || '') : '');
  const r = await openModal({
    title: 'Set up your workbench', wide: true,
    body: (keep && S.engineers.length ? '<div class="banner warn">' + icon('warn') + '<div>This replaces the current records. <b>Download a backup first</b> if you want to keep them.</div></div>' : '') +
      '<div class="fgrid">' +
      '<div class="field"><label class="lbl" for="sw-org">Organisation</label><input id="sw-org" type="text" value="' + v('orgName') + '" placeholder="e.g. Contoso Ltd"></div>' +
      '<div class="field"><label class="lbl" for="sw-team">Team name</label><input id="sw-team" type="text" value="' + esc(keep ? st.teamName : '') + '" placeholder="e.g. Messaging Support EMEA"></div>' +
      '<div class="field"><label class="lbl" for="sw-me">Your name</label><input id="sw-me" type="text" value="' + v('managerName') + '"></div>' +
      '<div class="field"><label class="lbl" for="sw-role">Your role</label><input id="sw-role" type="text" value="' + esc(keep ? st.managerTitle : 'People Manager') + '"></div>' +
      '<div class="field"><label class="lbl" for="sw-boss">Your manager</label><input id="sw-boss" type="text" value="' + v('myManager') + '"></div>' +
      '<div class="field"><label class="lbl" for="sw-day1">Day 1 in the role</label><input id="sw-day1" type="date" value="' + esc(todayISO()) + '"></div>' +
      '<div class="field"><label class="lbl" for="sw-week">Work week starts on</label><select id="sw-week">' + [1, 0, 6].map(n => '<option value="' + n + '"' + (n === (keep ? Number(st.weekStart) : 1) ? ' selected' : '') + '>' + WEEKDAYS[n] + '</option>').join('') + '</select></div>' +
      '</div><div class="mini-h">Framework</div>' + presetCards(cur) +
      '<p class="muted small">You can rename terms, change the fiscal year and edit or import every list afterwards in Settings.</p>',
    actions: [{ id: 'go', label: 'Create my workbench', primary: true }, { id: 'cancel', label: 'Cancel' }],
    collect: w => ({
      org: w.querySelector('#sw-org').value.trim(), team: w.querySelector('#sw-team').value.trim(), me: w.querySelector('#sw-me').value.trim(),
      role: w.querySelector('#sw-role').value.trim(), boss: w.querySelector('#sw-boss').value.trim(), day1: w.querySelector('#sw-day1').value,
      week: Number(w.querySelector('#sw-week').value), fw: (w.querySelector('input[name="fw"]:checked') || {}).value || 'support'
    })
  });
  if (!r || r.id !== 'go' || !r.data) return;
  const d = r.data;
  const folder = st.folderName;
  S = blankState();
  S.settings = Object.assign(defaultSettings(d.fw), { orgName: d.org, teamName: d.team || 'My team', managerName: d.me, managerTitle: d.role || 'People Manager', myManager: d.boss, day1: d.day1 || todayISO(), weekStart: d.week, folderName: folder });
  setTerms(S.settings);
  touch(); await saveNow(); go('today');
  toast('Workbench ready with the ' + PRESETS[d.fw].short + ' framework — import or add your engineers next.');
}

/* ------------------------------ drafting ------------------------------ */
async function doDraft(d) {
  const key = d.draft, path = d.path;
  const ctx = { eng: d.eid ? engById(d.eid) : null };
  if (key === 'themes') { const cyPath = path.replace(/\/synth\/themes$/, ''); ctx.rec = getAt(cyPath); ctx.kind = cyPath.indexOf('manager/') === 0 ? 'mgr' : 'eng'; }
  const fn = DRAFT[key]; if (!fn) return;
  const text = fn(ctx);
  const cur = getAt(path);
  let nv = text;
  if (cur && String(cur).trim()) {
    const r = await choose('This field already has text', '<p>Add the drafted text below what you wrote, or replace it?</p>', [{ id: 'append', label: 'Add below', primary: true }, { id: 'replace', label: 'Replace' }, { id: 'cancel', label: 'Cancel' }]);
    if (r === 'append') nv = cur + '\n\n' + text; else if (r !== 'replace') return;
  }
  setAt(path, nv); touch(); render();
  toast('Drafted from your records — now put it in your own words.');
}

/* ------------------------------ agendas ------------------------------ */
function agendaText(e, s) {
  const T = SESSION_TYPES[s.type] || SESSION_TYPES.adhoc;
  const L = [T.long + ' — ' + e.name + ' — ' + fmtDate(s.date) + ' (' + T.minutes + ' min)', ''];
  const bullet = x => '   • ' + x;
  if (s.type === 'weekly') {
    L.push('1. Pulse & workload (5 min): top win, energy, on-call or shift fatigue' + ((S.settings.pulseDims || []).length ? ', ' + (S.settings.pulseLabel || 'pulse').toLowerCase() + ' check (' + S.settings.pulseDims.join(', ') + ')' : ''));
    (s.qa || []).forEach(q => L.push(bullet(q.q)));
    L.push('2. Blockers & escalations (10 min)');
    openBlockers(e).forEach(x => L.push(bullet(x.b.text + (x.b.needsMe === 'Yes' ? ' — needs manager' : ''))));
    L.push('3. Runbooks & SPOF handoffs (5 min)');
    S.settings.skills.forEach(k => { const p = spofPlan(k.id); if (p.backup === e.id) L.push(bullet('Backup for ' + k.name + ' — ' + (p.status || 'Not started'))); if (p.primary === e.id && p.backup) { const b = engById(p.backup); L.push(bullet('Coaching ' + (b ? b.name : 'backup') + ' on ' + k.name)); } });
    L.push('4. Feedback & action items (10 min)');
    openActions(e).forEach(x => L.push(bullet(x.a.text + (x.a.owner ? ' — ' + x.a.owner : '') + (x.a.due ? ', due ' + fmtShort(x.a.due) : ''))));
  } else if (s.type === 'monthly') {
    L.push('Career & growth only — no ticket or task status.', '');
    if ((s.qa || []).length) { L.push('Career conversation'); s.qa.forEach(q => L.push(bullet(q.q))); L.push(''); }
    L.push('1. IDP milestones');
    (e.idp.goals || []).filter(g => g.title && g.status !== 'Done').forEach(g => L.push(bullet(g.title + (g.progress != null ? ' (' + g.progress + '%)' : '') + (g.due ? ', target ' + fmtShort(g.due) : ''))));
    L.push('2. Certifications'); (e.idp.certs || []).filter(c => c.name && c.status !== 'Passed').forEach(c => L.push(bullet(c.name + ' — ' + (c.status || ''))));
    L.push('3. Stretch assignments'); (e.idp.stretch || []).filter(x => x.title && x.status !== 'Completed').forEach(x => L.push(bullet(x.title + ' — ' + (x.status || ''))));
    const c = commitmentsOf(e);
    L.push('4. 360 commitments'); if (c) [1, 2].forEach(i => { if (c.synth['c' + i]) L.push(bullet(c.synth['c' + i] + ' — ' + (c.synth['c' + i + 'status'] || ''))); });
  } else if (s.type === 'quarterly') {
    L.push('Promotion Evidence Doc vs ' + (tierName(s.targetTier) || tx('target tier')) + ' rubric', '');
    if ((s.qa || []).length) { L.push('Impact reflection'); s.qa.forEach(q => L.push(bullet(q.q))); L.push(''); }
    (s.rubric || []).forEach(r => L.push(bullet(r.text + ' — ' + evidenceFor(e, r.cid).length + ' evidence entries')));
    L.push('', 'Gaps to close and readiness');
  } else if (s.type === 'discovery') {
    L.push('Uniform intake questions:');
    (s.qa || []).forEach((q, i) => L.push('   ' + (i + 1) + '. ' + q.q));
  } else { L.push('Topic: ' + (s.topic || '')); }
  if (s.engAgenda) { L.push('', tx('Engineer’s items:')); lines(s.engAgenda).forEach(x => L.push(bullet(x))); }
  if (s.mgrAgenda) { L.push('', 'My items:'); lines(s.mgrAgenda).forEach(x => L.push(bullet(x))); }
  if (s.type === 'weekly') L.push('', 'Status stays in the tracker — this time is for unblocking and coaching.');
  return L.join('\n');
}
function upAgendaText(r) {
  const L = [(r.type || 'Manager sync') + ' — ' + fmtDate(r.date) + (r.with ? ' — with ' + r.with : ''), ''];
  L.push('1. Top 3 wins & metrics'); (r.wins || []).filter(w => w.win).forEach(w => L.push('   • ' + w.win + (w.metric ? ' (' + w.metric + ')' : '')));
  if (r.kpis) lines(r.kpis).forEach(x => L.push('   • ' + x));
  L.push('2. Risks & escalations — with proposed mitigation'); (r.risks || []).filter(x => x.risk).forEach(x => L.push('   • ' + x.risk + (x.mitigation ? ' → ' + x.mitigation : '')));
  L.push('3. Decisions & air cover needed'); (r.asks || []).filter(x => x.ask).forEach(x => L.push('   • ' + x.ask));
  L.push('4. Commercial & stakeholder signals'); lines(r.signals).forEach(x => L.push('   • ' + x));
  if (/Quarterly/.test(r.type || '')) { L.push('5. Talent: scorecard distribution, SPOF reduction, succession readiness'); L.push('6. How you can best support me'); }
  if ((r.qa || []).length) { L.push('', 'Questions for you'); r.qa.forEach(q => L.push('   • ' + q.q)); }
  return L.join('\n');
}

/* ------------------------------ timer ------------------------------ */
function timerTick() {
  const el = $('#timer-clock');
  if (!el) return;
  const T = UI.timer;
  const ms = T.elapsed + (T.running ? Date.now() - T.start : 0);
  const s = Math.floor(ms / 1000);
  el.textContent = pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  el.classList.toggle('over', s >= 900);
  const seg = s < 240 ? 0 : s < 540 ? 1 : s < 720 ? 2 : 3;
  const live = T.running || ms > 0;
  $$('.tseg').forEach(x => x.classList.toggle('on', live && Number(x.getAttribute('data-tseg')) === seg));
  $$('.seg').forEach(x => x.classList.toggle('active', live && Number(x.getAttribute('data-seg')) === seg));
}
function updateTimer() { timerTick(); }
setInterval(timerTick, 250);

/* ------------------------------ start-up ------------------------------ */
/* First Ninety: records are only ever stored encrypted, so there is no plain emergency copy. */
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && Store.pending) saveNow(); });

async function init() {
  await initStorage();
  if (Store.backend === 'memory') Store.fsSupported = false;
  let data = await loadStoredState();
  S = data ? migrate(data) : makeSample();
  await restoreFolderHandle();
  render();
  if (Store.dir && Store.dirPerm === 'granted') { const fd = await fsReadJSON(Store.dir, DATA_FILE); await offerFolderCopy(fd); }
  if (!data && Store.backend !== 'memory') saveNow();
  window.M360 = { get state() { return S; }, render, runExport, buildFile, saveNow, makeSample, go };
}
init();

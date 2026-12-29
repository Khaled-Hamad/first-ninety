/* =====================================================================
   Interface services — appearance, "Your files", previews, quick search
   ===================================================================== */

/* ------------------------------ appearance ------------------------------
   Theme and the collapsed menu are per-device choices (kept in this browser);
   the accent colour belongs to the team's settings so it travels with the data. */
const PREF_KEY = 'manager360.ui';
const PREFS = (() => {
  const d = { theme: 'system', collapsed: false };
  try { return Object.assign(d, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) { return d; }
})();
function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify(PREFS)); } catch (e) { /* storage blocked */ } }
const ACCENTS = [
  { id: 'blue', l: 'Ocean', c: '#0062D6' }, { id: 'indigo', l: 'Indigo', c: '#4F46E5' }, { id: 'plum', l: 'Violet', c: '#7C3AED' }, { id: 'rose', l: 'Rose', c: '#BE185D' },
  { id: 'orange', l: 'Ember', c: '#B93A0C' }, { id: 'green', l: 'Forest', c: '#047857' }, { id: 'teal', l: 'Lagoon', c: '#0B7285' }, { id: 'graphite', l: 'Graphite', c: '#475569' }
];
const THEMES = [{ id: 'system', l: 'Match my system', i: 'monitor' }, { id: 'light', l: 'Light', i: 'sun' }, { id: 'dark', l: 'Dark', i: 'moon' }];
function applyAppearance() {
  const root = document.documentElement;
  if (PREFS.theme === 'light' || PREFS.theme === 'dark') root.setAttribute('data-theme', PREFS.theme); else root.removeAttribute('data-theme');
  const acc = (S && S.settings && S.settings.accent) || 'blue';
  if (acc !== 'blue' && ACCENTS.some(a => a.id === acc)) root.setAttribute('data-accent', acc); else root.removeAttribute('data-accent');
  document.body.classList.toggle('side-collapsed', !!PREFS.collapsed);
}
applyAppearance();
function themeSwitchHTML() {
  return '<div class="theme-switch" role="group" aria-label="Colour theme">' + THEMES.map(t =>
    '<button type="button" class="ts' + (PREFS.theme === t.id ? ' on' : '') + '" data-act="theme" data-v="' + t.id + '" title="' + esc(t.l) + '" aria-label="' + esc(t.l) + '" aria-pressed="' + (PREFS.theme === t.id) + '">' + icon(t.i) + '</button>').join('') + '</div>';
}
function appearanceHTML() {
  const acc = S.settings.accent || 'blue';
  return '<div class="appearance">' +
    '<div class="field full"><span class="lbl">Color theme</span><div class="palettes" role="group" aria-label="Color theme">' + ACCENTS.map(a =>
      '<button type="button" class="palette' + (acc === a.id ? ' on' : '') + '" data-accent="' + a.id + '" data-act="accent" data-v="' + a.id + '" aria-pressed="' + (acc === a.id) + '"><span class="swat" aria-hidden="true"><i></i><b></b><u></u></span>' + esc(a.l) + '</button>').join('') +
    '</div><span class="help">Changes the logo, buttons, charts and background tint. Saved with your records, so every device matches.</span></div>' +
    '<div class="field"><span class="lbl">Light or dark, on this device</span><div class="seg-ctl" role="group" aria-label="Theme">' + THEMES.map(t =>
      '<button type="button" class="seg-btn' + (PREFS.theme === t.id ? ' on' : '') + '" data-act="theme" data-v="' + t.id + '" aria-pressed="' + (PREFS.theme === t.id) + '">' + icon(t.i) + esc(t.l) + '</button>').join('') +
    '</div><span class="help">Dark mode follows Windows or macOS unless you pick one here.</span></div></div>';
}

/* ------------------------------ file type badges ------------------------------ */
const FT = { xlsx: ['X', 'Excel'], pptx: ['P', 'PowerPoint'], docx: ['W', 'Word'], zip: ['Z', 'Zip'], json: ['{ }', 'Backup'], ics: ['C', 'Calendar'], folder: ['', 'Folder'] };
function extOf(name) { const m = /\.([a-z0-9]+)$/i.exec(String(name || '')); return m ? m[1].toLowerCase() : ''; }
function ftIcon(kind) {
  const k = FT[kind] ? kind : 'zip';
  return '<span class="ft ft-' + k + '" aria-hidden="true">' + (k === 'folder' ? icon('folder') : FT[k][0]) + '</span>';
}
function fmtSize(n) { return !n ? '' : n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }

/* ------------------------------ "Your files" ------------------------------
   Every export of this session is listed with a real Download link (a direct click is the
   most reliable way to download) and, where the browser supports it, Save as… */
UI.files = [];
UI.drawer = null;
function registerFile(o) {
  const f = Object.assign({ id: uid('f'), when: new Date(), size: o.blob ? o.blob.size : 0 }, o);
  if (!f.kind) f.kind = extOf(f.name) || 'zip';
  UI.files.unshift(f);
  while (UI.files.length > 30) { const old = UI.files.pop(); if (old.url) URL.revokeObjectURL(old.url); }
  UI.fileFlash = f.id;
  updateFilesBadge();
  renderDrawer();
  return f;
}
function updateFilesBadge() {
  const c = $('#files-count');
  if (c) { c.textContent = String(UI.files.length); c.hidden = !UI.files.length; }
}
function deliverDownload(blob, name, msg, count) {
  name = dlName(name);
  const f = registerFile({ name, blob, where: 'download', count: count || 0 });
  downloadBlob(blob, name);
  if (ENV.embedded) {
    openFiles();
    toast('“' + name + '” is ready. This window is a preview, and previews often block downloads — if nothing arrives, use Download in Your files or open the workbench in your browser.', 'warn', { duration: 10000, action: { label: 'How to open it', act: 'embed-help' } });
  } else {
    toast((msg || 'Downloading “' + name + '”.') + ' Find it in your browser’s downloads (' + (ENV.mac ? '⌥⌘L' : 'Ctrl+J') + ').', 'ok', { action: { label: 'Your files', act: 'files-open' } });
  }
  return f;
}
function fileItemHTML(f) {
  if (f.blob && !f.url) f.url = URL.createObjectURL(f.blob);
  const when = pad2(f.when.getHours()) + ':' + pad2(f.when.getMinutes());
  const status = f.where === 'folder' ? 'Saved in ' + f.path : f.saved ? 'Saved as ' + f.saved : ENV.embedded ? 'Ready to download' : 'Sent to Downloads';
  const meta = [status, f.count ? f.count + ' files' : '', fmtSize(f.size), when].filter(Boolean).join(' · ');
  return '<li class="file-item' + (UI.fileFlash === f.id ? ' flash' : '') + '">' + ftIcon(f.kind) +
    '<div class="fi-main"><div class="fi-name" title="' + esc(f.name) + '">' + esc(f.name) + '</div><div class="fi-meta">' + esc(meta) + '</div></div>' +
    '<div class="fi-act">' + (f.url ? '<a class="btn tiny" href="' + f.url + '" download="' + esc(f.name) + '">' + icon('save') + 'Download</a>' : '') +
    (f.blob && ENV.savePicker ? '<button type="button" class="btn tiny" data-act="file-saveas" data-id="' + f.id + '">Save as…</button>' : '') + '</div></li>';
}
function drawerHTML() {
  const where = Store.dir && Store.dirPerm === 'granted'
    ? 'Exports are saved into your folder <b>' + esc(Store.dirName) + '</b>.'
    : 'Exports go to your browser’s <b>Downloads</b> folder' + (ENV.embedded ? '' : ' (' + (ENV.mac ? '⌥⌘L' : 'Ctrl+J') + ' shows them)') + '.';
  const warn = ENV.embedded
    ? '<div class="callout warn">' + icon('warn') + '<div><b>This is a preview window.</b> Previews often block downloads, so a file can look ready here and still not arrive. Open the workbench in Microsoft Edge or Google Chrome to save files reliably.' +
      '<div class="btn-row"><button type="button" class="btn small" data-act="embed-help">' + icon('external') + 'How to open it</button><button type="button" class="btn small" data-act="records-copy">' + icon('clipboard') + 'Copy my records</button></div></div></div>'
    : '';
  const list = UI.files.length ? '<ul class="file-list">' + UI.files.map(fileItemHTML).join('') + '</ul>'
    : '<div class="drawer-empty">' + icon('file', 'big') + '<p><b>No files yet</b></p><p class="muted small">Files you export in this session appear here, so you can download them again or save them somewhere else.</p></div>';
  return '<div class="drawer-head"><div><h2>Your files</h2><p class="muted small">' + where + '</p></div>' +
    '<button type="button" class="icon-btn" data-act="files-close" aria-label="Close">' + icon('x') + '</button></div>' +
    '<div class="drawer-body">' + warn + list + '</div>' +
    '<div class="drawer-foot">' + (UI.files.length ? '<button type="button" class="btn small ghost" data-act="files-clear">Clear list</button>' : '<span></span>') +
    '<button type="button" class="btn small primary" data-act="files-goto">' + icon('save') + 'Save & export</button></div>';
}
function openFiles() {
  if (!UI.drawer) {
    const wrap = document.createElement('div');
    wrap.className = 'drawer-wrap';
    wrap.innerHTML = '<aside class="drawer" role="dialog" aria-modal="true" aria-label="Your files"></aside>';
    wrap.addEventListener('mousedown', e => { if (e.target === wrap) closeFiles(); });
    document.body.appendChild(wrap);
    UI.drawer = wrap;
  }
  renderDrawer();
  const x = UI.drawer.querySelector('[data-act="files-close"]'); if (x) x.focus();
}
function closeFiles() { if (UI.drawer) { UI.drawer.remove(); UI.drawer = null; UI.fileFlash = null; } }
function renderDrawer() {
  if (!UI.drawer) return;
  setTerms(S.settings);
  UI.drawer.querySelector('.drawer').innerHTML = termify(drawerHTML());
}
async function saveAsFile(id) {
  const f = UI.files.find(x => x.id === id);
  if (!f || !f.blob) return;
  const MIME = {
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    zip: 'application/zip', json: 'application/json'
  };
  const ext = extOf(f.name);
  try {
    const h = await window.showSaveFilePicker({ suggestedName: f.name, types: MIME[ext] ? [{ description: (FT[ext] || ['', 'File'])[1] + ' file', accept: { [MIME[ext]]: ['.' + ext] } }] : undefined });
    const w = await h.createWritable(); await w.write(f.blob); await w.close();
    f.saved = h.name; renderDrawer();
    toast('Saved “' + h.name + '”.');
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    toast('Could not save the file: ' + (e && e.message ? e.message : e), 'bad');
  }
}

/* ------------------------------ previews & moving records ------------------------------ */
async function embedHelp(reason) {
  const r = await openModal({
    title: 'Open the workbench in your browser', wide: true,
    body: (reason === 'folder' ? '<div class="callout warn">' + icon('warn') + '<div>Folder saving is not available in this window.</div></div>' : '') +
      '<p>The workbench is running inside a <b>preview window</b> — for example a file preview in a chat, an email or a file-sharing site. Previews are locked down: they often block downloads and folder saving, and anything typed in them stays inside that preview.</p>' +
      '<ol class="steps">' +
      '<li><b>Save the workbench file on your PC</b> — download it, or use your synced OneDrive, SharePoint, Google Drive or Dropbox folder in File Explorer or Finder.</li>' +
      '<li><b>Open it in Microsoft Edge or Google Chrome</b> — double-click it, or right-click it and choose Open with.</li>' +
      '<li><b>Bring your records along</b> — click <b>Copy my records</b> below, then in the browser copy go to Save & export → Backup & restore → <b>Paste records</b>.</li></ol>',
    actions: [{ id: 'copy', label: 'Copy my records', primary: true }, { id: 'close', label: 'Close' }]
  });
  if (r === 'copy') copyRecords();
}
function copyRecords() {
  copyText(JSON.stringify(S), 'Your records', 'In the browser copy of the workbench, open Save & export → Backup & restore → Paste records.');
}
async function pasteRecords() {
  const r = await openModal({
    title: 'Paste records', wide: true,
    body: '<p class="muted">Paste the records you copied with <b>Copy my records</b> (or the contents of a backup file). They replace the records in this workbench.</p>' +
      '<textarea id="paste-rec" class="copy-area" rows="12" placeholder="Paste here (Ctrl+V)"></textarea>',
    actions: [{ id: 'go', label: 'Replace my records', primary: true }, { id: 'cancel', label: 'Cancel' }],
    collect: w => w.querySelector('#paste-rec').value
  });
  if (!r || r.id !== 'go') return;
  let data;
  try { data = JSON.parse(String(r.data || '').trim()); } catch (e) { toast('That text is not a set of workbench records — copy them again with Copy my records.', 'bad'); return; }
  if (!data || !Array.isArray(data.engineers) || !data.settings) { toast('That text is not a set of workbench records.', 'bad'); return; }
  S = migrate(data); touch(); await saveNow(); go('today');
  toast('Records restored — ' + S.engineers.length + ' ' + (S.engineers.length === 1 ? tx('engineer') : tx('engineers')) + '.');
}

/* ------------------------------ quick search (Ctrl+K) ------------------------------ */
function finderItems() {
  const out = [];
  const add = (l, d, o) => out.push(Object.assign({ l, d }, o || {}));
  NAV.concat(NAV_MORE).forEach(n => add(tx(n.l), { act: 'nav', view: n.v }, { i: n.i, hint: 'Screen', base: true }));
  add('Quick log — note, win, action, feedback, blocker or private note', { act: 'ql-open' }, { i: 'note', hint: 'Action', base: true });
  [['exports', 'Save & export', 'save'], ['import', 'Import & templates', 'upload'], ['settings', 'Settings', 'gear'], ['guide', 'How it works', 'spark']]
    .forEach(x => add(x[1], { act: 'nav', view: x[0] }, { i: x[2], hint: 'Screen', base: true }));
  S.engineers.slice().sort((a, b) => a.name.localeCompare(b.name)).forEach(e => {
    add(e.name, { act: 'eng', id: e.id }, { av: e, hint: tx('Engineer'), sub: [e.title, tierName(e.tier)].filter(Boolean).join(' · '), base: true });
    add(e.name + ' — report', { act: 'eng', id: e.id, tab: 'report' }, { i: 'chart', hint: 'Report' });
    add('New weekly 1:1 with ' + e.name, { act: 'new-session', eid: e.id, type: 'weekly' }, { i: 'plus', hint: 'Start' });
    add('New monthly career 1:1 with ' + e.name, { act: 'new-session', eid: e.id, type: 'monthly' }, { i: 'plus', hint: 'Start' });
    add('Quick log for ' + e.name, { act: 'ql-open', eid: e.id }, { i: 'note', hint: 'Start' });
    add('Log impact for ' + e.name, { act: 'impact-add', eid: e.id }, { i: 'star', hint: 'Start' });
    ENG_TABS.slice(1).forEach(t => add(e.name + ' · ' + tx(t[1]), { act: 'eng', id: e.id, tab: t[0] }, { i: 'arrow', hint: 'Open' }));
    add(e.name + ' — Excel 360 record', { act: 'export', what: 'eng-xlsx', eid: e.id }, { ft: 'xlsx', hint: 'Export' });
    add(e.name + ' — PowerPoint talent review', { act: 'export', what: 'eng-pptx', eid: e.id }, { ft: 'pptx', hint: 'Export' });
    WORD_DOCS.forEach(w => add(e.name + ' — Word ' + w.l, { act: 'export', what: 'eng-docx', doc: w.id, eid: e.id }, { ft: 'docx', hint: 'Export' }));
    add(e.name + ' — all 7 files', { act: 'export', what: 'eng-all', eid: e.id }, { ft: 'zip', hint: 'Export' });
  });
  add('Add ' + tx('engineers'), { act: 'eng-add' }, { i: 'plus', hint: 'Action' });
  add('Import from Excel', { act: 'nav', view: 'import' }, { i: 'upload', hint: 'Action' });
  add('Start this week’s wrap-up', { act: 'wrap-open' }, { i: 'timer', hint: 'Action' });
  add('New upward 1:1 (manager sync)', { act: 'new-up', type: 'Weekly sync' }, { i: 'up', hint: 'Action' });
  TEAM_FILES.forEach(f => add(f.l, { act: 'export', what: f.id }, { ft: f.ft, hint: 'Export' }));
  add('Generate all files', { act: 'export', what: 'all' }, { ft: 'zip', hint: 'Export' });
  add('Your files', { act: 'files-open' }, { i: 'save', hint: 'Panel' });
  add('Download a backup', { act: 'backup' }, { ft: 'json', hint: 'Action' });
  add(UI.privacy ? 'Turn screen-share safe off' : 'Turn screen-share safe on', { act: 'privacy' }, { i: UI.privacy ? 'eye' : 'eyeoff', hint: 'Action' });
  THEMES.forEach(t => add('Theme: ' + t.l, { act: 'theme', v: t.id }, { i: t.i, hint: 'Appearance' }));
  add(PREFS.collapsed ? 'Expand the menu' : 'Collapse the menu', { act: 'side-collapse' }, { i: 'sidebar', hint: 'Appearance' });
  return out;
}
function finderMatch(items, q) {
  q = q.trim().toLowerCase();
  if (!q) return items.filter(x => x.base);
  const words = q.split(/\s+/);
  const rx = new RegExp('\\b' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return items.map((x, i) => {
    const l = (x.l + ' ' + (x.sub || '')).toLowerCase();
    if (!words.every(w => l.indexOf(w) >= 0)) return null;
    const lab = x.l.toLowerCase();
    const score = (x.base ? 0 : 3) + (lab.indexOf(q) === 0 ? 0 : rx.test(lab) ? 1 : 2);
    return { x, score, i };
  }).filter(Boolean).sort((a, b) => a.score - b.score || a.i - b.i).map(o => o.x);
}
function openFinder() {
  if ($('.finder-wrap')) return;
  closeMenu();
  setTerms(S.settings);
  const all = finderItems();
  const wrap = document.createElement('div');
  wrap.className = 'finder-wrap';
  wrap.innerHTML = '<div class="finder" role="dialog" aria-modal="true" aria-label="Search">' +
    '<div class="finder-search">' + icon('search') + '<input type="text" id="finder-q" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="finder-list" aria-autocomplete="list" placeholder="' + esc(tx('Search engineers, screens, actions and exports…')) + '"><kbd>Esc</kbd></div>' +
    '<ul class="finder-list" id="finder-list" role="listbox"></ul>' +
    '<div class="finder-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>' + (ENV.mac ? '⌘' : 'Ctrl') + '</kbd> <kbd>K</kbd> search from anywhere</span></div></div>';
  document.body.appendChild(wrap);
  const input = wrap.querySelector('#finder-q');
  const list = wrap.querySelector('.finder-list');
  let shown = [], active = 0;
  const draw = () => {
    shown = finderMatch(all, input.value).slice(0, 40);
    if (active >= shown.length) active = 0;
    list.innerHTML = termify(shown.length ? shown.map((x, i) =>
      '<li role="option" id="fi-' + i + '" class="finder-item' + (i === active ? ' on' : '') + '" aria-selected="' + (i === active) + '" data-i="' + i + '">' +
      (x.av ? '<span class="avatar xs" style="background:' + avatarColor(x.av.id) + '">' + esc(initials(x.av.name)) + '</span>' : x.ft ? ftIcon(x.ft) : icon(x.i || 'arrow')) +
      '<span class="fi-l">' + esc(x.l) + (x.sub ? '<span class="fi-s">' + esc(x.sub) + '</span>' : '') + '</span><span class="fi-h">' + esc(x.hint || '') + '</span></li>').join('')
      : '<li class="finder-empty">Nothing matches “' + esc(input.value) + '”.</li>');
    input.setAttribute('aria-activedescendant', shown.length ? 'fi-' + active : '');
    const on = list.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  };
  const close = () => { wrap.remove(); };
  const run = i => {
    const x = shown[i]; if (!x) return;
    close();
    const fn = ACTIONS[x.d.act];
    if (fn) Promise.resolve(fn(null, x.d)).catch(err => { console.error(err); toast('Something went wrong: ' + (err && err.message ? err.message : err), 'bad'); });
  };
  input.addEventListener('input', () => { active = 0; draw(); });
  input.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown') { ev.preventDefault(); active = Math.min(shown.length - 1, active + 1); draw(); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); active = Math.max(0, active - 1); draw(); }
    else if (ev.key === 'Enter') { ev.preventDefault(); run(active); }
    else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); }
  });
  list.addEventListener('mousemove', ev => { const li = ev.target.closest('.finder-item'); if (li && Number(li.dataset.i) !== active) { active = Number(li.dataset.i); $$('.finder-item', list).forEach((x, i) => { x.classList.toggle('on', i === active); x.setAttribute('aria-selected', String(i === active)); }); } });
  list.addEventListener('click', ev => { const li = ev.target.closest('.finder-item'); if (li) run(Number(li.dataset.i)); });
  wrap.addEventListener('mousedown', ev => { if (ev.target === wrap) close(); });
  draw();
  input.focus();
}

/* ------------------------------ text areas grow with their text ------------------------------ */
function autoGrow(el) {
  if (!el || el.tagName !== 'TEXTAREA' || el.classList.contains('copy-area')) return;
  const y = window.scrollY;
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight + 2, 640) + 'px';
  if (window.scrollY !== y) window.scrollTo(0, y);
}
document.addEventListener('input', ev => { if (ev.target && ev.target.tagName === 'TEXTAREA') autoGrow(ev.target); });
function growAll(root) {
  const tas = $$('textarea:not(.copy-area)', root || document).filter(t => t.value);
  const hs = tas.map(t => t.scrollHeight);
  tas.forEach((t, i) => { if (hs[i] > t.clientHeight + 2) t.style.height = Math.min(hs[i] + 2, 640) + 'px'; });
}

/* ------------------------------ actions ------------------------------ */
Object.assign(ACTIONS, {
  'finder': () => openFinder(),
  'files-open': () => openFiles(),
  'files-close': () => closeFiles(),
  'files-goto': () => { closeFiles(); go('exports'); },
  'files-clear': () => { UI.files.forEach(f => { if (f.url) URL.revokeObjectURL(f.url); }); UI.files = []; updateFilesBadge(); renderDrawer(); },
  'file-saveas': (b, d) => saveAsFile(d.id),
  'embed-help': () => embedHelp(),
  'embed-dismiss': () => { UI.embedDismissed = true; render(); },
  'records-copy': () => copyRecords(),
  'records-paste': () => pasteRecords(),
  'theme': (b, d) => { PREFS.theme = d.v; savePrefs(); applyAppearance(); render(); },
  'accent': (b, d) => { S.settings.accent = d.v; touch(); applyAppearance(); render(); },
  'side-collapse': () => { PREFS.collapsed = !PREFS.collapsed; savePrefs(); applyAppearance(); render(); }
});

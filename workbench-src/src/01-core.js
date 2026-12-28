'use strict';
/* =====================================================================
   Manager 360 Workbench — core utilities, state, persistence, binding
   ===================================================================== */
const APP_NAME = 'Manager 360 Workbench';
const APP_VERSION = '4.3.1';
const DATA_FILE = 'Manager360-data.json';
const LS_KEY = 'manager360.workbench.state';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function uid(p = 'x') { return p + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 7); }
function esc(s) {
  const r = String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* With custom terminology, escaped (user) text gets an invisible guard so its own words are never renamed */
  return TERMS ? r.replace(/\b(?:(e)(ngineer)|(t)(ier))/gi, (m, a, b, c, d) => a ? a + TSENT + b : c + TSENT + d) : r;
}

/* ----------------------------- terminology -----------------------------
   The interface is written with "engineer" and "tier". Teams can rename them
   (e.g. "team member", "level"). Static interface text is renamed; anything a
   user typed (escaped through esc) is protected and shown as typed. */
const TSENT = '\uE000';
let TERMS = null;
/* plural('Engineer') → 'Engineers'; plural(3, 'action') → '3 actions'; plural(1, 'entry', 'entries') → '1 entry' */
function plural(w, one, many) {
  if (one !== undefined) return w + ' ' + (w === 1 ? one : (many || plural(one)));
  w = String(w == null ? '' : w);
  return /[^aeiou]y$/i.test(w) ? w.slice(0, -1) + 'ies' : /(s|x|z|ch|sh)$/i.test(w) ? w + 'es' : w + 's';
}
function setTerms(st) {
  const t = (st && st.terms) || {};
  const person = String(t.person || '').trim() || 'Engineer';
  const level = String(t.level || '').trim() || 'Tier';
  const people = String(t.people || '').trim() || plural(person);
  const levels = String(t.levels || '').trim() || plural(level);
  TERMS = (person === 'Engineer' && people === 'Engineers' && level === 'Tier' && levels === 'Tiers') ? null : { person, people, level, levels };
}
function caseLike(src, rep) {
  if (!rep) return rep;
  if (src.length > 1 && src === src.toUpperCase()) return rep.toUpperCase();
  if (src[0] === src[0].toUpperCase()) return rep[0].toUpperCase() + rep.slice(1);
  return /[A-Z]/.test(rep.slice(1)) ? rep : rep[0].toLowerCase() + rep.slice(1);
}
function tx(s) {
  if (!TERMS || s == null) return s;
  /* keep text that already uses a custom term containing "engineer"/"tier" (e.g. "Support engineer") as it is */
  const kept = [];
  let out = String(s);
  [TERMS.people, TERMS.person, TERMS.levels, TERMS.level].forEach(t => {
    if (/engineer|tier/i.test(t)) out = out.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => { kept.push(m); return '\uE001' + (kept.length - 1) + '\uE002'; });
  });
  return out.replace(/\b(?:(an?)(\s+))?(engineer|tier)(s?)\b/gi, (m, art, sp, base, pl) => {
    const isEng = base.toLowerCase() === 'engineer';
    const rep = caseLike(base, isEng ? (pl ? TERMS.people : TERMS.person) : (pl ? TERMS.levels : TERMS.level));
    if (!art) return rep;
    const an = /^[aeiou]/i.test(rep) ? 'an' : 'a';
    return (art[0] === 'A' ? an[0].toUpperCase() + an.slice(1) : an) + sp + rep;
  }).replace(/\uE001(\d+)\uE002/g, (m, i) => kept[Number(i)]);
}
/* Rename interface words in generated HTML: text between tags plus placeholder/title/aria-label */
function termify(html) {
  if (!TERMS) return html;
  return String(html).replace(/(<[^>]*>)|([^<]+)/g, (m, tag, text) => tag
    ? tag.replace(/(\s(?:placeholder|title|aria-label|alt)=")([^"]*)(")/g, (mm, a, v, b) => a + tx(v) + b)
    : tx(text)).split(TSENT).join('');
}
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function pad2(n) { return String(n).padStart(2, '0'); }
function toISO(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function todayISO() { return toISO(new Date()); }
function parseISO(s) {
  if (!s || typeof s !== 'string') return null;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
function addDays(iso, n) { const d = parseISO(iso) || new Date(); d.setDate(d.getDate() + n); return toISO(d); }
function daysBetween(a, b) { const da = parseISO(a), db = parseISO(b); return (da && db) ? Math.round((db - da) / 864e5) : null; }
function daysSince(iso) { return iso ? daysBetween(iso, todayISO()) : null; }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function fmtDate(iso) { const d = parseISO(iso); return d ? d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() : ''; }
function fmtShort(iso) { const d = parseISO(iso); return d ? d.getDate() + ' ' + MONTHS[d.getMonth()] : ''; }
function fmtDateTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return isNaN(d) ? '' : d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ', ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}
function weekStartISO(iso, ws) {
  const d = parseISO(iso) || new Date();
  const diff = (d.getDay() - (ws || 0) + 7) % 7;
  d.setDate(d.getDate() - diff);
  return toISO(d);
}
/* Period labels: calendar quarters ("2026 Q4") or a fiscal year that starts in any month.
   Fiscal years are named by the year they end (FY27 = Jul 2026–Jun 2027) unless set to the start year. */
function periodLabel(iso, mode) {
  const d = parseISO(iso) || new Date();
  const m = d.getMonth() + 1, y = d.getFullYear();
  if (mode === 'calendar') return y + ' Q' + Math.ceil(m / 3);
  const st = (S && S.settings) || {};
  const start = Math.min(12, Math.max(1, Number(st.fyStart) || 7));
  const q = Math.floor(((m - start + 12) % 12) / 3) + 1;
  const startYear = m >= start ? y : y - 1;
  const fy = (st.fyNaming === 'start' || start === 1) ? startYear : startYear + 1;
  return 'FY' + String(fy).slice(2) + ' Q' + q;
}
function fyLabel(iso) { return periodLabel(iso, 'fiscal').replace(/ Q\d$/, ''); }
function initials(name) {
  const p = String(name || '?').trim().split(/\s+/).filter(Boolean);
  return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}
function clip(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }
function lines(s) { return String(s == null ? '' : s).split(/\r?\n/).map(x => x.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean); }
function byDateDesc(k = 'date') { return (a, b) => String(b[k] || '').localeCompare(String(a[k] || '')); }
function byDateAsc(k = 'date') { return (a, b) => String(a[k] || '').localeCompare(String(b[k] || '')); }
function num(v) { if (v === '' || v == null) return null; const n = Number(v); return isFinite(n) ? n : null; }
function avg(arr) { const a = arr.filter(x => typeof x === 'number' && isFinite(x)); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; }
function round1(n) { return n == null ? null : Math.round(n * 10) / 10; }
function safeName(s) { return String(s || 'Untitled').replace(/[\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Untitled'; }
function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
const AVATAR_COLORS = ['#1B4F72', '#2E7D6B', '#7A4E9E', '#B4532A', '#2C6E9B', '#8A6D1F', '#9E3D5C', '#3E6B2F'];
/* Fluent colourful avatars: a light tint with dark initials (swapped in dark mode); returns a style fragment for style="background:…" */
function avatarColor(id) { const n = (parseInt(hashStr(String(id)), 36) || 0) % 10; return 'var(--av' + n + 'b);color:var(--av' + n + 'f)'; }

/* ----------------------------- environment -----------------------------
   Previews (chat, mail or file-sharing viewers) show pages inside a locked-down frame:
   downloads, file pickers and the clipboard are often blocked there. */
const ENV = (() => {
  let embedded = false, crossOrigin = false;
  try { embedded = window.self !== window.top; } catch (e) { embedded = true; }
  if (embedded) { try { void window.top.location.href; } catch (e) { crossOrigin = true; } }
  return {
    embedded, crossOrigin,
    savePicker: typeof window.showSaveFilePicker === 'function' && !crossOrigin,
    mac: /Mac|iPhone|iPad/.test(navigator.platform || '')
  };
})();

/* ----------------------------- state ----------------------------- */
let S = null;
const UI = {
  route: { view: 'today' },
  privacy: false,
  timer: { running: false, start: 0, elapsed: 0, handle: null },
  scroll: {},
  menu: null
};
const Store = {
  backend: 'memory',
  dir: null, dirName: '', dirPerm: 'none',
  fsSupported: typeof window.showDirectoryPicker === 'function' && !ENV.crossOrigin,
  lastSaved: null, saving: false, again: false, pending: false, error: ''
};

/* IndexedDB key/value wrapper (falls back to localStorage, then memory) */
const IDB = {
  db: null,
  open() {
    return new Promise((resolve, reject) => {
      try {
        const t = setTimeout(() => reject(new Error('IndexedDB timeout')), 2500);
        const req = indexedDB.open('manager360-workbench', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => { clearTimeout(t); this.db = req.result; resolve(this.db); };
        req.onerror = () => { clearTimeout(t); reject(req.error); };
      } catch (e) { reject(e); }
    });
  },
  get(k) {
    return new Promise((resolve, reject) => {
      try {
        const r = this.db.transaction('kv', 'readonly').objectStore('kv').get(k);
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      } catch (e) { reject(e); }
    });
  },
  set(k, v) {
    return new Promise((resolve, reject) => {
      try {
        const tx = this.db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(v, k);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      } catch (e) { reject(e); }
    });
  },
  del(k) {
    return new Promise(resolve => {
      try {
        const tx = this.db.transaction('kv', 'readwrite');
        tx.objectStore('kv').delete(k);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }
};

async function initStorage() {
  try { await IDB.open(); Store.backend = 'idb'; return; } catch (e) { /* fall through */ }
  try { localStorage.setItem(LS_KEY + '.probe', '1'); localStorage.removeItem(LS_KEY + '.probe'); Store.backend = 'ls'; return; } catch (e) { /* fall through */ }
  Store.backend = 'memory';
}
async function loadStoredState() {
  try {
    if (Store.backend === 'idb') { const v = await IDB.get('state'); return v ? JSON.parse(v) : null; }
    if (Store.backend === 'ls') { const v = localStorage.getItem(LS_KEY); return v ? JSON.parse(v) : null; }
  } catch (e) { console.warn('Could not read saved data', e); }
  return null;
}

let saveTimer = null;
function touch() {
  if (!S) return;
  S.meta.updatedAt = new Date().toISOString();
  Store.pending = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 700);
  renderSaveStatus();
}
async function saveNow() {
  clearTimeout(saveTimer);
  if (Store.saving) { Store.again = true; return; }
  Store.saving = true;
  try {
    const json = JSON.stringify(S);
    if (Store.backend === 'idb') await IDB.set('state', json);
    else if (Store.backend === 'ls') localStorage.setItem(LS_KEY, json);
    if (Store.dir && Store.dirPerm === 'granted' && S.settings.autoSaveFolder !== false) await writeDataFile(json);
    Store.pending = false; Store.lastSaved = new Date(); Store.error = '';
  } catch (e) {
    Store.error = (e && e.message) ? e.message : String(e);
    console.warn('Save failed', e);
  }
  Store.saving = false;
  renderSaveStatus();
  if (Store.again) { Store.again = false; saveNow(); }
}
async function writeDataFile(json) {
  await fsWrite(Store.dir, DATA_FILE, new Blob([json], { type: 'application/json' }));
  const day = todayISO();
  if (S.meta.lastFolderBackup !== day) {
    await fsWrite(Store.dir, 'Backups/Manager360-data-' + day + '.json', new Blob([json], { type: 'application/json' }));
    S.meta.lastFolderBackup = day;
  }
}

/* ------------------------ folder (File System Access) ------------------------ */
async function fsWrite(root, path, blob) {
  const parts = path.split('/').filter(Boolean);
  const name = parts.pop();
  let d = root;
  for (const p of parts) d = await d.getDirectoryHandle(p, { create: true });
  const fh = await d.getFileHandle(name, { create: true });
  const w = await fh.createWritable();
  await w.write(blob);
  await w.close();
}
async function fsReadJSON(root, name) {
  try {
    const fh = await root.getFileHandle(name);
    const f = await fh.getFile();
    return JSON.parse(await f.text());
  } catch (e) { return null; }
}
async function restoreFolderHandle() {
  if (Store.backend !== 'idb' || !Store.fsSupported) return;
  try {
    const h = await IDB.get('dirHandle');
    if (h && typeof h.queryPermission === 'function') {
      Store.dir = h; Store.dirName = h.name;
      Store.dirPerm = await h.queryPermission({ mode: 'readwrite' });
    }
  } catch (e) { /* ignore */ }
}
async function offerFolderCopy(folderData) {
  if (!folderData || !folderData.meta || !Array.isArray(folderData.engineers)) return false;
  const fNewer = String(folderData.meta.updatedAt || '') > String(S.meta.updatedAt || '');
  if (!fNewer) return false;
  const pick = await choose('A newer copy is in your data folder',
    '<p>The folder <b>' + esc(Store.dirName) + '</b> holds records saved ' + esc(fmtDateTime(folderData.meta.updatedAt)) +
    ' (' + folderData.engineers.length + ' engineers). The copy in this browser was saved ' + esc(fmtDateTime(S.meta.updatedAt)) + '.</p>' +
    '<p>This happens when you used the workbench on another PC through OneDrive.</p>',
    [{ id: 'load', label: 'Load the newer folder copy', primary: true }, { id: 'keep', label: 'Keep this browser copy' }]);
  if (pick === 'load') { S = migrate(folderData); await saveNow(); render(); toast('Loaded the newer records from your folder.'); return true; }
  return false;
}
async function connectFolder() {
  if (ENV.crossOrigin) { embedHelp('folder'); return false; }
  if (!Store.fsSupported) {
    await choose('Folder saving needs Microsoft Edge or Google Chrome',
      '<p>This browser cannot write into a folder. Open the workbench in Microsoft Edge to save records and exports straight into a OneDrive folder.</p><p>Meanwhile, use <b>Download backup</b> to keep a copy of your records, and exports will arrive in Downloads.</p>',
      [{ id: 'ok', label: 'OK', primary: true }]);
    return false;
  }
  let dir;
  try { dir = await window.showDirectoryPicker({ id: 'manager360', mode: 'readwrite' }); }
  catch (e) { if (e && e.name !== 'AbortError') toast('Could not open that folder: ' + (e.message || e.name), 'bad'); return false; }
  Store.dir = dir; Store.dirName = dir.name; Store.dirPerm = 'granted';
  try { if (Store.backend === 'idb') await IDB.set('dirHandle', dir); } catch (e) { /* not persisted */ }
  const existing = await fsReadJSON(dir, DATA_FILE);
  if (existing && existing.meta && existing.meta.updatedAt !== S.meta.updatedAt && Array.isArray(existing.engineers)) {
    const pick = await choose('This folder already holds workbench records',
      '<p>Folder copy saved ' + esc(fmtDateTime(existing.meta.updatedAt)) + ' with ' + existing.engineers.length + ' engineers.</p><p>Current workbench saved ' + esc(fmtDateTime(S.meta.updatedAt)) + ' with ' + S.engineers.length + ' engineers.</p>',
      [{ id: 'load', label: 'Load the folder copy', primary: true }, { id: 'keep', label: 'Keep current records (overwrite folder copy)' }]);
    if (pick === 'load') S = migrate(existing);
  }
  S.settings.folderName = dir.name;
  touch(); await saveNow(); render();
  toast('Connected to "' + dir.name + '". Records now save there automatically.');
  return true;
}
async function reconnectFolder() {
  if (!Store.dir) return connectFolder();
  try {
    const p = await Store.dir.requestPermission({ mode: 'readwrite' });
    Store.dirPerm = p;
    if (p === 'granted') {
      const folderData = await fsReadJSON(Store.dir, DATA_FILE);
      const loaded = await offerFolderCopy(folderData);
      if (!loaded) { touch(); await saveNow(); }
      toast('Folder "' + Store.dirName + '" reconnected.');
    }
  } catch (e) { toast('Could not reconnect the folder: ' + (e.message || e.name), 'bad'); }
  render();
}
async function ensureFolderPermission() {
  if (!Store.dir) return false;
  if (Store.dirPerm === 'granted') return true;
  try { Store.dirPerm = await Store.dir.requestPermission({ mode: 'readwrite' }); } catch (e) { return false; }
  return Store.dirPerm === 'granted';
}
async function disconnectFolder() {
  Store.dir = null; Store.dirName = ''; Store.dirPerm = 'none';
  try { if (Store.backend === 'idb') await IDB.del('dirHandle'); } catch (e) { /* ignore */ }
  S.settings.folderName = '';
  touch(); render();
  toast('Folder disconnected. Records stay saved in this browser.');
}

/* typographic punctuation in a file name can make some browsers save the file as “download”: use plain equivalents */
function dlName(name) { return String(name || 'download').replace(/[\u2012-\u2015\u2212]/g, '-').replace(/[\u2018\u2019\u201A\u2032]/g, "'").replace(/[\u201C\u201D\u201E]/g, '').replace(/\u2026/g, '...').replace(/[\u00B7\u2022]/g, '-').replace(/[\u00A0\u2009\u202F]/g, ' ').replace(/\s+/g, ' ').trim(); }
function downloadBlob(blob, name) {
  name = dlName(name);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener'; a.hidden = true;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 60000);
  return true;
}

/* ----------------------------- path binding -----------------------------
   Paths look like  engineers/#e123/oneOnOnes/#s456/topWin
   "#id" picks an array item by id; plain segments are object keys.            */
function segKey(s) { return String(s).replace(/%/g, '%25').replace(/\//g, '%2F'); }
function unSeg(s) { return s.indexOf('%') >= 0 ? s.replace(/%2F/g, '/').replace(/%25/g, '%') : s; }
function stepInto(cur, seg, create) {
  if (cur == null) return undefined;
  if (seg[0] === '#') return Array.isArray(cur) ? cur.find(x => x && x.id === seg.slice(1)) : undefined;
  seg = unSeg(seg);
  if (cur[seg] == null && create) cur[seg] = {};
  return cur[seg];
}
function getAt(path) {
  let cur = S;
  for (const seg of path.split('/')) { cur = stepInto(cur, seg, false); if (cur === undefined) return undefined; }
  return cur;
}
function setAt(path, value) {
  const segs = path.split('/');
  const last = segs.pop();
  let cur = S;
  for (const seg of segs) { cur = stepInto(cur, seg, true); if (cur == null) return false; }
  cur[unSeg(last)] = value;
  return true;
}
function arrAt(path) {
  const segs = path.split('/');
  const last = segs.pop();
  let cur = S;
  for (const seg of segs) { cur = stepInto(cur, seg, true); if (cur == null) return null; }
  const k = unSeg(last);
  if (!Array.isArray(cur[k])) cur[k] = [];
  return cur[k];
}

/* ----------------------------- UI helpers ----------------------------- */
const ICONS = {
  dashboard: 'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z',
  home: 'M3 11l9-7 9 7M5 9.5V20h5v-6h4v6h5V9.5',
  waffle: 'M3.5 3.5h3.2v3.2H3.5zM10.4 3.5h3.2v3.2h-3.2zM17.3 3.5h3.2v3.2h-3.2zM3.5 10.4h3.2v3.2H3.5zM10.4 10.4h3.2v3.2h-3.2zM17.3 10.4h3.2v3.2h-3.2zM3.5 17.3h3.2v3.2H3.5zM10.4 17.3h3.2v3.2h-3.2zM17.3 17.3h3.2v3.2h-3.2z',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.5a2.5 2.5 0 0 1 4.9.7c0 1.7-2.5 2.1-2.5 3.7M12 17v.4',
  note: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  lifecycle: 'M4 5h16M4 5v15h16V5M8 3v4M16 3v4M4 10h16M8 14h3M8 17h6',
  matrix: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
  up: 'M12 19V5M5 12l7-7 7 7',
  timer: 'M12 8v5l3 2M9 2h6M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  readme: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8',
  deck: 'M3 4h18v12H3zM12 16v4M8 20h8M7 12l3-3 3 2 4-4',
  save: 'M12 3v12M7 10l5 5 5-5M4 17v3h16v-3',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  check: 'M5 12l5 5 9-10',
  folder: 'M3 6h6l2 2h10v11H3z',
  warn: 'M12 3l10 18H2zM12 10v5M12 18v.5',
  people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a6 6 0 0 0-4-5.6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeoff: 'M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.8M6.6 6.6C3.9 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2',
  chevron: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  play: 'M7 4l13 8-13 8z',
  pause: 'M7 4h4v16H7zM13 4h4v16h-4z',
  reset: 'M4 4v6h6M4.5 15a8 8 0 1 0 1.9-8.3L4 10',
  spark: 'M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  x: 'M6 6l12 12M18 6L6 18',
  upload: 'M12 21V9M7 14l5-5 5 5M4 7V4h16v3',
  star: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  monitor: 'M3 4h18v12H3zM8 20h8M12 16v4',
  sidebar: 'M3 4h18v16H3zM9 4v16M15 10l-2 2 2 2',
  sideopen: 'M3 4h18v16H3zM9 4v16M13 10l2 2-2 2',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 11v6M12 7.5v.5',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  clipboard: 'M9 4h6v3H9zM9 5H5v16h14V5h-4M8 12h8M8 16h5',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  pin: 'M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  cal: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  file: 'M6 2h9l5 5v15H6zM14 2v6h6',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  chat: 'M4 5h16v11H9l-5 4z',
  trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  chart: 'M4 20V11M10 20V5M16 20v-8M21 20H3',
  prev: 'M15 18l-6-6 6-6',
  next: 'M9 18l6-6-6-6',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'
};
function icon(name, cls = '') {
  return '<svg class="ic ' + cls + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + (ICONS[name] || ICONS.dashboard) + '"/></svg>';
}

const TOAST_ICON = { ok: 'check', info: 'info', warn: 'warn', bad: 'warn' };
function toast(msg, kind = 'ok', opts = {}) {
  const root = $('#toast-root');
  if (!root) return;
  kind = TOAST_ICON[kind] ? kind : 'ok';
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.setAttribute('role', kind === 'bad' || kind === 'warn' ? 'alert' : 'status');
  el.innerHTML = icon(TOAST_ICON[kind], 'toast-ic') + '<div class="toast-body"><div class="toast-msg"></div>' +
    (opts.action ? '<button type="button" class="toast-act"></button>' : '') + '</div>' +
    '<button type="button" class="icon-btn toast-x" aria-label="Dismiss">' + icon('x') + '</button>';
  el.querySelector('.toast-msg').textContent = tx(msg);
  if (opts.action) {
    const b = el.querySelector('.toast-act');
    b.textContent = tx(opts.action.label);
    if (opts.action.act) b.setAttribute('data-act', opts.action.act);
    Object.keys(opts.action.data || {}).forEach(k => b.setAttribute('data-' + k, opts.action.data[k]));
  }
  const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 350); };
  el.querySelector('.toast-x').addEventListener('click', kill);
  if (opts.action) el.querySelector('.toast-act').addEventListener('click', () => setTimeout(kill, 0));
  while (root.children.length > 3) root.firstChild.remove();
  root.appendChild(el);
  let t = setTimeout(kill, opts.duration || (kind === 'warn' || kind === 'bad' ? 8000 : 5000));
  el.addEventListener('mouseenter', () => clearTimeout(t));
  el.addEventListener('mouseleave', () => { clearTimeout(t); t = setTimeout(kill, 2500); });
}

/* Modal dialog (custom — browser dialogs are blocked in some hosts) */
function openModal(opts) {
  return new Promise(resolve => {
    const root = $('#modal-root');
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML =
      '<div class="modal' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-head"><h2 id="modal-title">' + esc(tx(opts.title || '')) + '</h2>' +
      '<button type="button" class="icon-btn" data-modal="__close" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' +
      '<div class="modal-foot">' + (opts.actions || [{ id: 'ok', label: 'OK', primary: true }]).map(a =>
        '<button type="button" class="btn ' + (a.primary ? 'primary' : a.danger ? 'danger' : '') + '" data-modal="' + esc(a.id) + '">' + esc(tx(a.label)) + '</button>').join('') +
      '</div></div>';
    wrap.innerHTML = termify(wrap.innerHTML);
    $$('#toast-root .toast').forEach(t => t.remove());
    root.appendChild(wrap);
    const close = id => {
      let data = null;
      if (opts.collect) { try { data = opts.collect(wrap); } catch (e) { data = null; } }
      wrap.remove();
      document.removeEventListener('keydown', onKey, true);
      resolve(id === '__close' ? null : (opts.collect ? { id, data } : id));
    };
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); close('__close'); } };
    wrap.addEventListener('click', e => {
      const b = e.target.closest('[data-modal]');
      if (b) close(b.getAttribute('data-modal'));
      else if (e.target === wrap) close('__close');
    });
    document.addEventListener('keydown', onKey, true);
    setTimeout(() => { const f = wrap.querySelector('input,textarea,select,.btn.primary'); if (f) f.focus(); }, 30);
    if (opts.onOpen) opts.onOpen(wrap);
  });
}
function choose(title, bodyHTML, actions) { return openModal({ title, body: bodyHTML, actions }); }
async function confirmDanger(title, text, label = 'Delete') {
  const r = await openModal({ title, body: '<p>' + esc(text) + '</p>', actions: [{ id: 'yes', label, danger: true }, { id: 'no', label: 'Cancel' }] });
  return r === 'yes';
}
function legacyCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.top = '0';
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove();
  return ok;
}
async function copyText(text, what = 'Text', after) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { ok = legacyCopy(text); }
  if (ok) {
    toast(what + ' copied to the clipboard.' + (after ? ' ' + after : ''));
  } else {
    await openModal({
      title: what, wide: true,
      body: '<p class="muted">This window does not allow automatic copying. The text below is selected — press Ctrl+C (⌘C on a Mac) to copy it.' + (after ? ' ' + esc(after) : '') + '</p><textarea class="copy-area" rows="14" readonly>' + esc(text) + '</textarea>',
      actions: [{ id: 'ok', label: 'Done', primary: true }],
      onOpen: w => { const t = w.querySelector('textarea'); if (t) { t.focus(); t.select(); } }
    });
  }
}

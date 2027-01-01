/* =====================================================================
   Version 4.2 — screen improvements agreed from the review deck
   (menu links pinned, read-only rows with an edit panel, one main button,
   Settings as sub-pages, own date picker, Needs you now, slimmer banner,
   Present mode, 1:1 focus mode, compact density, guided tour)
   ===================================================================== */

/* ------------------------------ after every render ------------------------------ */
const _render41 = render;
render = function () {
  _render41.apply(this, arguments);
  try { after42(); } catch (e) { console.error(e); }
};
function after42() {
  document.body.classList.toggle('dens-compact', PREFS.density === 'compact');
  settingsTabs42();
  demotePrimaries42();
  drawer42();
  focusBar42();
  nameIconButtons42();
  if (!after42.tourChecked) { after42.tourChecked = true; setTimeout(maybeTour42, 900); }
}

/* ------------------------------ one main button per screen ------------------------------ */
function demotePrimaries42() {
  const roots = ['#view', '#banner', '#topbar'].map(s => $(s)).filter(Boolean);
  const all = [];
  roots.forEach(r => $$('.btn.primary', r).forEach(b => { if (!b.closest('.modal-wrap')) all.push(b); }));
  if (all.length <= 1) return;
  const inRow = b => b.closest('li, tr, .row, .rrow, .need-it, .up-it, .ld-dl, .exp-grid, .rows');
  const keep = all.find(b => b.hasAttribute('data-main')) || all.find(b => !inRow(b) && !b.closest('#banner')) || all[0];
  const plain = [...all].filter(b => b !== keep); /* settled before it is seen: no fade from blue to grey on every draw */
  plain.forEach(b => { b.style.transition = 'none'; b.classList.remove('primary'); });
  requestAnimationFrame(() => requestAnimationFrame(() => plain.forEach(b => b.style.removeProperty('transition'))));
}

/* ------------------------------ Settings as sub-pages ------------------------------ */
function settingsTabs42() {
  if (UI.route.view !== 'settings') return;
  const toc = $('#view .set-toc'); if (!toc) return;
  const links = $$('a[data-to]', toc); const ids = links.map(a => a.getAttribute('data-to'));
  if (ids.indexOf(UI.setTab) < 0) UI.setTab = ids[0];
  ids.forEach(id => { const s = document.getElementById(id); if (s) s.hidden = id !== UI.setTab; });
  toc.classList.add('tabs42');
  links.forEach(a => { const on = a.getAttribute('data-to') === UI.setTab; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
const _jump41 = ACTIONS.jump;
ACTIONS.jump = (b, d) => {
  if (/^set-/.test(d.to || '') && document.querySelector('#view .set-toc a[data-to="' + d.to + '"]')) {
    UI.setTab = d.to; render(); window.scrollTo(0, 0);
    const t = document.getElementById(d.to); if (t) { const f = t.querySelector('input,select,textarea,button'); if (f && b && b.closest('.set-toc')) b.focus(); }
    return;
  }
  return _jump41(b, d);
};
/* anything that scrolls to a settings section (search, links in other screens) opens its tab first */
const _sIV = Element.prototype.scrollIntoView;
Element.prototype.scrollIntoView = function () {
  if (this.id && /^set-/.test(this.id) && this.hidden && UI.route.view === 'settings') { UI.setTab = this.id; settingsTabs42(); }
  return _sIV.apply(this, arguments);
};

/* ------------------------------ read-only rows with an edit panel ------------------------------ */
const ROWREG = {};
const _rowsHTML41 = rowsHTML;
function rowsWide42(f) { return f && f.cols && f.cols.length >= 6; }
rowsHTML = function (f, path, arr, rec, ctx) {
  if (!rowsWide42(f) || PREFS.rowsGrid) {
    const h = _rowsHTML41.apply(this, arguments);
    return rowsWide42(f) ? h.replace('<div class="rows" data-rows="' + esc(path) + '">', '<div class="rows" data-rows="' + esc(path) + '">' + rowsModeBar42(arr.length, true)) : h;
  }
  ROWREG[path] = { f, rec, ctx };
  const items = arr.map(r => rowLine42(f, path, r, rec, ctx)).join('');
  return '<div class="rows rows42" data-rows="' + esc(path) + '">' + rowsModeBar42(arr.length, false) +
    (arr.length ? '<ul class="rlist">' + items + '</ul>' : '<div class="rows-empty">Nothing recorded yet.</div>') +
    '<button type="button" class="btn small ghost" data-act="row-add" data-path="' + esc(path) + '">' + icon('plus') + esc(tx(f.add || 'Add')) + '</button></div>';
};
function rowsModeBar42(n, grid) {
  if (!n) return '';
  return '<div class="rmode"><span class="muted small">' + (grid ? 'Editing in the table' : 'Click a row to edit it') + '</span>' +
    '<button type="button" class="link-btn small" data-act="rows-mode">' + (grid ? 'Show as a list' : 'Edit in a table') + '</button></div>';
}
function optLabel42(c, v, rec, ctx) {
  if (v == null || v === '') return '';
  try {
    const o = optList(c.o, rec, ctx) || [];
    const hit = o.find(x => (x && typeof x === 'object' ? String(x.v) : String(x)) === String(v));
    if (hit && typeof hit === 'object') return String(hit.l);
  } catch (e) { /* plain value */ }
  return String(v);
}
function cellText42(c, v, rec, ctx) {
  if (v == null || v === '') return '';
  if (c.t === 'date') return fmtShort(v);
  if (c.t === 'select') return optLabel42(c, v, rec, ctx);
  if (c.t === 'check' || c.t === 'bool') return v ? tx(c.l) : '';
  if (typeof v === 'object') return '';
  return String(v);
}
function rowLine42(f, path, r, rec, ctx) {
  const cols = f.cols;
  const main = cols.find(c => !/^(date|select|number)$/.test(c.t)) || cols[0];
  const title = cellText42(main, getIn(r, main.k), rec, ctx) || 'Untitled';
  let right = '', chip = '';
  const special = rowSpecial42(path, r);
  if (special) { right = special.right || ''; chip = special.chip || ''; }
  const stCol = cols.find(c => /status/i.test(c.k) && c !== main);
  if (!chip && stCol) { const v = cellText42(stCol, getIn(r, stCol.k), rec, ctx); if (v) chip = '<span class="pill ' + (tone(v) || 'muted') + '">' + esc(v) + '</span>'; }
  const skip = [main, stCol].concat(special && special.skip ? cols.filter(c => special.skip.indexOf(c.k) >= 0) : []);
  const bits = cols.filter(c => skip.indexOf(c) < 0 && c.t !== 'textarea' && c.t !== 'long').map(c => cellText42(c, getIn(r, c.k), rec, ctx)).filter(Boolean).filter(t => t.length <= 40).slice(0, 4);
  return '<li><button type="button" class="rrow" data-act="row-edit" data-path="' + esc(path) + '" data-id="' + esc(r.id) + '"' + (UI.rowEdit && UI.rowEdit.id === r.id ? ' aria-current="true"' : '') + '>' +
    '<span class="rr-main"><span class="rr-t">' + esc(title) + '</span>' + (bits.length ? '<span class="rr-s">' + esc(bits.join(' · ')) + '</span>' : '') + '</span>' +
    (right ? '<span class="rr-r">' + right + '</span>' : '') + (chip ? '<span class="rr-c">' + chip + '</span>' : '') + '<span class="rr-go" aria-hidden="true">' + icon('chevron') + '</span></button></li>';
}
/* Leadership lists get their own read-out: value against target and status */
function rowSpecial42(path, r) {
  try {
    if (/leader\/kpis$/.test(path)) {
      const u = kpiUnit(r), s = kpiStatus(r);
      return { right: '<b>' + esc(ldFmt(kpiCur(r), u)) + '</b><span class="muted"> / ' + esc(ldFmt(num(r.target), u)) + '</span><small>' + (r.better === 'lower' ? 'lower is better' : 'higher is better') + '</small>',
        chip: '<span class="pill ' + s.tone + '">' + esc(s.label) + '</span>', skip: ['cur', 'target', 'prev', 'unit', 'better', 'src'] };
    }
    if (/\/krs$/.test(path)) {
      const p = krProgress(r), u = krUnit(r);
      return { right: '<b>' + esc(ldFmt(krCur(r), u)) + '</b><span class="muted"> / ' + esc(ldFmt(num(r.target), u)) + '</span><small>' + (p == null ? 'no result yet' : p + '% done') + '</small>', skip: ['cur', 'target', 'base', 'unit', 'kpi'] };
    }
    if (/leader\/deliverables$/.test(path)) {
      const d = ldDue(r);
      return { chip: '<span class="pill ' + d.tone + '">' + esc(d.label) + '</span>', skip: ['due'] };
    }
  } catch (e) { /* fall back to the plain read-out */ }
  return null;
}
Object.assign(ACTIONS, {
  'row-edit': (b, d) => { UI.rowEdit = { path: d.path, id: d.id }; render(); setTimeout(() => { const f = $('#rdrawer input:not([type=hidden]), #rdrawer select, #rdrawer textarea, #rdrawer .dp-btn'); if (f) f.focus(); }, 30); },
  'row-done': () => { UI.rowEdit = null; render(); },
  'rows-mode': () => { PREFS.rowsGrid = !PREFS.rowsGrid; savePrefs(); UI.rowEdit = null; render(); },
  'sample-hide': () => { PREFS.hideSample = true; savePrefs(); render(); toast('Hidden. The Sample label stays next to the team name until you start your own team.', 'info'); }
});
const _rowAdd41 = ACTIONS['row-add'];
ACTIONS['row-add'] = (b, d) => {
  const before = (arrAt(d.path) || []).length;
  _rowAdd41(b, d);
  const arr = arrAt(d.path) || [];
  if (arr.length > before && ROWREG[d.path] && !PREFS.rowsGrid && rowsWide42(FIELD_REG[d.path])) { UI.rowEdit = { path: d.path, id: arr[arr.length - 1].id }; render(); }
};
const _rowDel41 = ACTIONS['row-del'];
ACTIONS['row-del'] = (b, d) => { if (UI.rowEdit && UI.rowEdit.id === d.id) UI.rowEdit = null; _rowDel41(b, d); };
function drawer42() {
  let dr = document.getElementById('rdrawer');
  const re = UI.rowEdit;
  const reg = re && ROWREG[re.path];
  const arr = re ? arrAt(re.path) : null;
  const row = arr && arr.find(x => x.id === re.id);
  const f = re && FIELD_REG[re.path];
  const shown = re && reg && row && f && document.querySelector('#view [data-rows="' + CSS.escape(re.path) + '"]');
  if (!shown) { if (dr) dr.remove(); if (re && !row) UI.rowEdit = null; document.body.classList.remove('drawer-open'); return; }
  if (!dr) { dr = document.createElement('aside'); dr.id = 'rdrawer'; dr.className = 'rdrawer'; dr.setAttribute('role', 'dialog'); dr.setAttribute('aria-label', 'Edit row'); document.body.appendChild(dr); }
  const main = f.cols.find(c => !/^(date|select|number)$/.test(c.t)) || f.cols[0];
  const title = cellText42(main, getIn(row, main.k), reg.rec, reg.ctx) || tx(f.add || 'New row').replace(/^Add /, 'New ');
  dr.innerHTML = termify('<header class="rd-h"><h3>' + esc(title) + '</h3><button type="button" class="icon-btn" data-act="row-done" aria-label="Close" title="Close (Esc)">' + icon('x') + '</button></header>' +
    '<div class="rd-body">' + f.cols.map(c => '<label class="field rd-f' + (c.t === 'textarea' || c.t === 'long' || (c.w || 1) >= 2 ? ' wide' : '') + '"><span class="lbl">' + esc(tx(c.l)) + '</span>' +
      cellHTML(c, re.path + '/#' + row.id + '/' + c.k, getIn(row, c.k), reg.rec, reg.ctx) + '</label>').join('') + '</div>' +
    '<footer class="rd-f2"><button type="button" class="btn primary" data-act="row-done">Done</button><span class="muted small">Changes save as you type</span>' +
    '<button type="button" class="btn subtle danger-t" data-act="row-del" data-path="' + esc(re.path) + '" data-id="' + esc(row.id) + '">' + icon('trash') + 'Delete</button></footer>');
  document.body.classList.add('drawer-open');
}
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape') return;
  if (document.querySelector('.dp-pop')) { dpClose42(); ev.preventDefault(); return; }
  if (document.querySelector('.modal-wrap, .finder-wrap')) return;
  if (UI.rowEdit) { UI.rowEdit = null; render(); ev.preventDefault(); return; }
  if (UI.present) return;
  if (UI.focus) { ACTIONS['focus-off'](); ev.preventDefault(); }
});
/* leaving the screen closes the panel */
const _go41 = go;
go = function () { UI.rowEdit = null; return _go41.apply(this, arguments); };

/* ------------------------------ own date picker ------------------------------ */
const DP_COARSE = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;
const WD3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function dpFmt(iso) { const d = parseISO(iso); return d ? WD3[d.getDay()] + ' ' + fmtDate(iso) : ''; }
function dpEnhance42(inp) {
  if (inp.dataset.dp || (DP_COARSE && DP_COARSE.matches)) return;
  inp.dataset.dp = '1';
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'dp-btn';
  btn.setAttribute('aria-haspopup', 'dialog');
  inp.classList.add('dp-native'); inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
  inp.insertAdjacentElement('afterend', btn);
  const sync = () => {
    btn.innerHTML = '<span class="dp-v">' + esc(inp.value ? dpFmt(inp.value) : 'Pick a date') + '</span>' + icon('cal');
    btn.classList.toggle('empty', !inp.value); btn.disabled = inp.disabled;
    btn.setAttribute('aria-label', (inp.getAttribute('aria-label') || labelOf42(inp) || 'Date') + ': ' + (inp.value ? dpFmt(inp.value) : 'not set'));
  };
  sync();
  inp.addEventListener('input', sync); inp.addEventListener('change', sync);
  inp.addEventListener('focus', () => { if (document.activeElement === inp) btn.focus(); });
  btn.addEventListener('click', () => dpOpen42(inp, btn));
}
function labelOf42(inp) { if (inp.id) { const l = document.querySelector('label[for="' + CSS.escape(inp.id) + '"]'); if (l) return l.textContent.trim(); } const l2 = inp.closest('label'); return l2 ? (l2.querySelector('.lbl,span') || l2).textContent.trim() : ''; }
let DP = null;
function dpClose42() { if (DP) { DP.pop.remove(); const b = DP.btn; DP = null; if (b && document.contains(b)) b.focus(); } }
function dpOpen42(inp, btn) {
  if (DP && DP.inp === inp) { dpClose42(); return; }
  dpClose42();
  const pop = document.createElement('div'); pop.className = 'dp-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Choose a date');
  (btn.closest('.modal-wrap') || document.body).appendChild(pop);
  const sel = inp.value || todayISO();
  DP = { inp, btn, pop, month: sel.slice(0, 7), cur: sel };
  dpDraw42();
  const r = btn.getBoundingClientRect();
  const top = r.bottom + 4 + 330 > innerHeight ? Math.max(8, r.top - 334) : r.bottom + 4;
  Object.assign(pop.style, { left: Math.max(8, Math.min(innerWidth - 292, r.left)) + 'px', top: top + 'px' });
  setTimeout(() => { const c = pop.querySelector('.dp-d.cur'); if (c) c.focus(); }, 0);
}
function dpDraw42() {
  const { pop, month, cur, inp } = DP;
  const y = Number(month.slice(0, 4)), m = Number(month.slice(5, 7)) - 1;
  const first = new Date(y, m, 1); const ws = Number(S.settings.weekStart) || 0;
  const lead = (first.getDay() - ws + 7) % 7; const dim = new Date(y, m + 1, 0).getDate();
  const t = todayISO(); const min = inp.min || '', max = inp.max || '';
  let cells = '';
  for (let i = 0; i < 7; i++) cells += '<span class="dp-wd">' + WD3[(ws + i) % 7].slice(0, 2) + '</span>';
  for (let i = 0; i < lead; i++) cells += '<span></span>';
  for (let d = 1; d <= dim; d++) {
    const iso = toISO(new Date(y, m, d));
    const hol = typeof holidayOn === 'function' && S.manager && S.manager.wfm ? holidayOn(iso) : null;
    const off = (min && iso < min) || (max && iso > max);
    cells += '<button type="button" class="dp-d' + (iso === inp.value ? ' sel' : '') + (iso === t ? ' today' : '') + (iso === cur ? ' cur' : '') + (hol ? ' hol' : '') + '" data-d="' + iso + '"' + (off ? ' disabled' : '') +
      ' tabindex="' + (iso === cur ? 0 : -1) + '" aria-label="' + esc(dpFmt(iso) + (hol ? ', ' + (hol.name || 'public holiday') : '')) + '"' + (hol ? ' title="' + esc(hol.name || 'Public holiday') + '"' : '') + '>' + d + '</button>';
  }
  pop.innerHTML = '<div class="dp-head"><button type="button" class="icon-btn dp-nav" data-dpm="-1" aria-label="Previous month">‹</button><b>' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m] + ' ' + y + '</b>' +
    '<button type="button" class="icon-btn dp-nav" data-dpm="1" aria-label="Next month">›</button></div><div class="dp-grid">' + cells + '</div>' +
    '<div class="dp-foot"><button type="button" class="btn tiny" data-dpd="' + t + '">Today</button>' + (inp.required ? '' : '<button type="button" class="btn tiny subtle" data-dpd="">Clear</button>') +
    '<span class="dp-legend"><i></i>Public holiday</span></div>';
}
function dpPick42(iso) {
  const { inp } = DP;
  inp.value = iso;
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.dispatchEvent(new Event('change', { bubbles: true }));
  dpClose42();
}
document.addEventListener('click', ev => {
  if (!DP) return;
  const t = ev.target;
  if (t.closest('.dp-pop')) {
    ev.stopPropagation();
    const nav = t.closest('[data-dpm]'); const day = t.closest('[data-d]'); const q = t.closest('[data-dpd]');
    if (nav) { const d = parseISO(DP.month + '-01'); d.setMonth(d.getMonth() + Number(nav.getAttribute('data-dpm'))); DP.month = toISO(d).slice(0, 7); DP.cur = DP.month + '-01'; dpDraw42(); }
    else if (day) dpPick42(day.getAttribute('data-d'));
    else if (q) dpPick42(q.getAttribute('data-dpd'));
    return;
  }
  if (!t.closest('.dp-btn')) dpClose42();
}, true);
document.addEventListener('keydown', ev => {
  if (!DP || !ev.target.closest || !ev.target.closest('.dp-pop .dp-d')) return;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key];
  if (!step) return;
  ev.preventDefault();
  DP.cur = addDays(DP.cur, step);
  if (DP.cur.slice(0, 7) !== DP.month) DP.month = DP.cur.slice(0, 7);
  dpDraw42(); const c = DP.pop.querySelector('.dp-d.cur'); if (c) c.focus();
});
window.addEventListener('resize', () => dpClose42());
function dpScan42(root) { (root.matches && root.matches('input[type="date"]') ? [root] : $$('input[type="date"]', root)).forEach(dpEnhance42); }
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) dpScan42(n); }))).observe(document.documentElement, { childList: true, subtree: true });

/* ------------------------------ icon buttons always carry a name ------------------------------ */
function nameIconButtons42() {
  $$('#app button:not([aria-label]):not([title]), #rdrawer button:not([aria-label]):not([title])').forEach(b => {
    if ((b.textContent || '').trim()) return;
    const act = b.getAttribute('data-act') || '';
    const map = { nav: 'Go to ' + (b.getAttribute('data-view') || 'screen'), 'nav-list': 'Show the full list', menu: 'Open menu', eng: 'Open this person' };
    b.setAttribute('aria-label', map[act] || act.replace(/-/g, ' ') || 'Button');
  });
}

/* ------------------------------ Today: Needs you now + one-line quick log ------------------------------ */
function needsNow42(eng) {
  const t = todayISO(); const items = [];
  eng.forEach(e => {
    const c = cadence(e);
    if (c.weekly.state === 'over') items.push({ s: 0, chip: ['bad', 'Overdue'], t: 'Weekly 1:1 with ' + e.name, sub: c.weekly.label, btn: '<button type="button" class="btn tiny" data-act="plan-1on1" data-eid="' + e.id + '">Start 1:1</button>' });
  });
  try {
    ldUrgent().forEach(d => { const u = ldDue(d); const ft = ldFormatFt(d.format);
      items.push({ s: u.state === 'over' ? 0 : 2, chip: [u.state === 'over' ? 'bad' : 'info', u.label], t: d.name, sub: [d.aud ? 'For the ' + d.aud : '', d.cadence, d.format].filter(Boolean).join(' · '),
        btn: '<button type="button" class="btn tiny" data-act="ld-build" data-ft="' + ft + '" data-dl="' + d.id + '">' + ftIcon(ft) + 'Build</button>' }); });
  } catch (e) { /* no leadership data */ }
  try {
    W().entries.filter(x => x.status === 'Requested' && entryEnd(x) >= t).forEach(x => { const e = engById(x.eid); if (!e) return;
      items.push({ s: 1, chip: ['watch', 'Decide'], t: wfmType(x.type).l + ' request — ' + e.name, sub: fmtShort(x.from) + (entryEnd(x) !== x.from ? ' – ' + fmtShort(entryEnd(x)) : ''),
        btn: '<button type="button" class="btn tiny" data-act="wfm-open" data-tab="log">Review</button>' }); });
  } catch (e) { /* no schedule data */ }
  eng.forEach(e => openBlockers(e).forEach(x => { if (x.b.needsMe === 'Yes') items.push({ s: 1, chip: ['watch', 'Blocker'], t: e.name + ': ' + x.b.text, sub: 'Waiting on you since ' + fmtShort(x.s.date),
    btn: '<button type="button" class="btn tiny" data-act="eng" data-id="' + e.id + '" data-tab="sessions" data-sel="' + x.s.id + '">Open</button>' }); }));
  eng.forEach(e => openActions(e).forEach(x => { if (x.a.owner === 'Manager' && x.a.due && x.a.due < t) items.push({ s: 1, chip: ['bad', 'Your action'], path: x.path, t: x.a.text, sub: e.name + ' · overdue since ' + fmtShort(x.a.due),
    btn: '<button type="button" class="btn tiny" data-act="eng" data-id="' + e.id + '" data-tab="sessions" data-sel="' + x.s.id + '">Open</button>' }); }));
  items.sort((a, b) => a.s - b.s);
  return items;
}
/* the actions Needs you now has on screen */
function needsShown(eng) { const l = needsNow42(eng); return new Set(l.slice(0, UI.needAll ? l.length : 6).map(x => x.path).filter(Boolean)); }
function needsNowHTML42(eng) {
  const items = needsNow42(eng);
  const lim = UI.needAll ? items.length : 6;
  const li = items.slice(0, lim).map((x, i) => '<li class="need-it"><span class="pill ' + x.chip[0] + ' need-chip">' + esc(x.chip[1]) + '</span><span class="need-t"><span class="need-h">' + esc(clip(x.t, 110)) + '</span>' +
    (x.sub ? '<span class="need-s">' + esc(x.sub) + '</span>' : '') + '</span>' + (i === 0 ? x.btn.replace('class="btn tiny"', 'class="btn tiny primary" data-main="1"') : x.btn) + '</li>').join('');
  return '<section class="card need-card"><header class="sec-head"><h3>' + icon('warn') + 'Needs you now</h3><span class="muted small">' + (items.length ? plural(items.length, 'item') + ' · most urgent first' : 'all clear') + '</span></header>' +
    (items.length ? '<ul class="need-list">' + li + '</ul>' + (items.length > 6 ? '<button type="button" class="link-btn more-btn" data-act="need-all">' + (UI.needAll ? 'Show fewer' : 'Show all ' + items.length) + '</button>' : '')
      : '<div class="empty-mini">Nothing needs you right now — no overdue 1:1s, requests or deliverables.</div>') + '</section>';
}
function qlLineHTML42() {
  const st = qlState(); const eng = activeEngineers();
  const eid = eng.some(e => e.id === st.eid) ? st.eid : '';
  const kinds = QL_KINDS.filter(k => k.id !== 'feedback');
  const k = kinds.some(x => x.id === st.kind) ? st.kind : 'note';
  return '<section class="card ql-line" data-ql-box="1" data-eid=""><span class="ql-line-h">' + icon('note') + 'Quick log</span>' +
    '<select class="ql-who" data-act-change="qll-who" aria-label="Who">' + qlWhoOpts(eid, eng) + '</select>' +
    '<select class="qll-kind" aria-label="What kind">' + kinds.map(x => '<option value="' + x.id + '"' + (x.id === k ? ' selected' : '') + '>' + esc(tx(x.l)) + '</option>').join('') + '</select>' +
    '<input type="text" data-ql="text" class="qll-text" value="' + esc((st.draft || {}).text || '') + '" placeholder="Mona: send the training link by Thursday" aria-label="What to log">' +
    '<button type="button" class="btn small" data-act="qll-save">' + icon('plus') + 'Log</button>' +
    '<button type="button" class="btn small subtle" data-act="ql-open" title="Feedback (SBI), dates, owners and more — or press L">More options</button><p class="ql-read" role="status"></p></section>';
}
VIEWS.today = function () {
  const eng = activeEngineers();
  const t = todayISO(); const dt = parseISO(t);
  const sub = esc(greetingLine()) + ' · ' + esc(WEEKDAYS[dt.getDay()] + ' ' + fmtDate(t)) + ' · ' + dayLabel();
  if (!eng.length) return { title: 'Today', sub, html: setupHTML() };
  const html = '<div class="today-grid"><div class="today-main">' + needsNowHTML42(eng) + qlLineHTML42() +
    openWorkHTML(eng) + weekFeedHTML(eng) +
    '</div><div class="today-side">' + weekOneOnOnesHTML(eng) + awayTodayHTML(eng) + comingUpHTML() + '</div></div>';
  return { title: 'Today', sub, html };
};
CHANGE_ACTS['qll-who'] = async el => {
  const st = qlState();
  if (el.value !== '__new') { st.eid = el.value; qlTouch('who'); const f = el.closest('.ql-line').querySelector('.qll-text'); if (f && el.value) f.focus(); return; }
  el.value = st.eid || '';
  const added = await addEngineers({ stay: true });
  if (added && added.length) st.eid = added[0].id;
  render();
};
Object.assign(ACTIONS, {
  'need-all': () => { UI.needAll = !UI.needAll; render(); },
  'qll-save': b => {
    const box = b.closest('.ql-line'); if (!box) return;
    const st = qlState();
    const was = box.querySelector('.qll-kind').value || 'note'; if (was !== (st.kind || 'note')) qlTouch('kind'); st.kind = was;
    st.eid = box.querySelector('.ql-who').value || st.eid;
    qlSave(b);
  }
});
document.addEventListener('keydown', ev => {
  const el = ev.target;
  if (ev.key === 'Enter' && !ev.isComposing && el && el.matches && el.matches('.ql-line .qll-text')) { ev.preventDefault(); const b = el.closest('.ql-line').querySelector('[data-act="qll-save"]'); if (b) b.click(); }
});

/* ------------------------------ 1:1 focus mode ------------------------------ */
Object.assign(ACTIONS, {
  'focus-on': (b, d) => {
    const e = engById(d.eid); const s = e && e.sessions.find(x => x.id === d.id); if (!s) return;
    UI.focus = { eid: e.id, sid: s.id, start: Date.now(), acc: 0, paused: false };
    if (UI.route.view !== 'engineer' || UI.route.id !== e.id) go('engineer', { id: e.id, tab: 'sessions', sel: s.id }); else render();
    window.scrollTo(0, 0);
  },
  'focus-off': () => { UI.focus = null; clearInterval(focusBar42.tick); render(); },
  'focus-pause': () => {
    const f = UI.focus; if (!f) return;
    if (f.paused) { f.start = Date.now(); f.paused = false; } else { f.acc += Date.now() - f.start; f.paused = true; }
    focusBar42();
  }
});
function focusBlocks42(s) {
  const T = SESSION_TYPES[s.type] || SESSION_TYPES.adhoc || {};
  const secs = (T.sections || []).filter(x => x.time).map(x => ({ l: tx(x.title).replace(/ & .*/, ''), m: parseInt(x.time, 10) || 5 }));
  return secs.length ? secs : [{ l: tx(T.label || '1:1'), m: T.minutes || 30 }];
}
function focusBar42() {
  const f = UI.focus;
  const on = !!(f && UI.route.view === 'engineer' && UI.route.id === f.eid);
  if (f && !on && UI.route.view !== 'engineer') UI.focus = null;
  document.body.classList.toggle('focus42', on);
  let bar = document.getElementById('focusbar');
  if (!on) { if (bar) bar.remove(); clearInterval(focusBar42.tick); return; }
  const e = engById(f.eid); const s = e && e.sessions.find(x => x.id === f.sid);
  if (!s) { UI.focus = null; if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'focusbar'; bar.className = 'focusbar'; const main = $('.main'); main.insertBefore(bar, main.firstChild); }
  const blocks = focusBlocks42(s); const total = blocks.reduce((a, x) => a + x.m, 0);
  const T = SESSION_TYPES[s.type] || {};
  bar.innerHTML = '<span class="fb-t">' + esc((T.label || '1:1') + ' with ' + e.name) + '</span><span class="fb-clock" aria-live="off">00:00</span><span class="fb-of">/ ' + total + ':00</span>' +
    '<div class="fb-segs">' + blocks.map(b => '<div class="fb-seg" style="flex:' + b.m + '"><div class="fb-track"><div class="fb-fill"></div></div><span class="fb-l">' + esc(b.l) + ' · ' + b.m + ' min</span></div>').join('') + '</div>' +
    '<button type="button" class="btn small" data-act="focus-pause">' + (f.paused ? 'Resume' : 'Pause') + '</button><button type="button" class="btn small" data-act="focus-off" title="Esc">Exit focus</button>';
  const upd = () => {
    if (!UI.focus) return;
    const ms = UI.focus.acc + (UI.focus.paused ? 0 : Date.now() - UI.focus.start); const sec = Math.floor(ms / 1000);
    const c = bar.querySelector('.fb-clock'); if (c) { c.textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); c.classList.toggle('over', sec > total * 60); }
    let left = sec / 60;
    $$('.fb-seg', bar).forEach((g, i) => { const m = blocks[i].m; const p = Math.max(0, Math.min(1, left / m)); left -= m; g.querySelector('.fb-fill').style.width = (p * 100).toFixed(1) + '%'; g.classList.toggle('now', p > 0 && p < 1); });
  };
  upd(); clearInterval(focusBar42.tick); focusBar42.tick = setInterval(upd, 1000);
}

/* ------------------------------ compact density ------------------------------ */
const _appearanceHTML41 = appearanceHTML;
appearanceHTML = function () {
  const d = PREFS.density === 'compact' ? 'compact' : 'comfortable';
  return _appearanceHTML41().replace(/<\/div>$/, '') +
    '<div class="field"><span class="lbl">Density on this device</span><div class="seg-ctl" role="group" aria-label="Density">' + [['comfortable', 'Comfortable'], ['compact', 'Compact']].map(x =>
      '<button type="button" class="seg-btn' + (d === x[0] ? ' on' : '') + '" data-act="density" data-v="' + x[0] + '" aria-pressed="' + (d === x[0]) + '">' + x[1] + '</button>').join('') +
    '</div><span class="help">Compact fits more rows on screen — handy for big teams and long tables.</span></div></div>';
};
ACTIONS.density = (b, d) => { PREFS.density = d.v; savePrefs(); render(); };

/* ------------------------------ Leadership: Present mode ------------------------------ */
const _topbarHTML41 = topbarHTML;
topbarHTML = function (out) {
  let h = _topbarHTML41(out);
  if (UI.route.view === 'leader') {
    const btn = '<button type="button" class="btn" data-act="present" title="Full screen, read-only — arrow keys move, Esc exits">' + icon('deck') + '<span class="tb-l">Present</span></button>';
    h = h.indexOf('<div class="tb-right">') >= 0 ? h.replace('<div class="tb-right">', '<div class="tb-right">' + btn) : h + '<div class="tb-right">' + btn + '</div>';
  }
  return h;
};
function presentSlides42() {
  const L = LD(); const n = ldNumbers(); const st = L.strategy || {}; const sl = [];
  const per = ldPeriod();
  const title = L.pack.title || ((S.settings.teamName || 'Team') + ' — strategy & performance update');
  sl.push({ k: 'cover', html: '<div class="pr-cover"><div class="pr-eb">' + esc((LD_AUD.find(a => a.v === L.pack.aud) || LD_AUD[0]).s) + ' update · ' + esc(per) + '</div><h1>' + esc(title) + '</h1>' +
    '<p>' + esc([S.settings.managerName, S.settings.managerTitle].filter(Boolean).join(', ')) + (S.settings.managerName ? ' · ' : '') + esc(fmtDate(todayISO())) + '</p></div>',
    say: 'Today I will take you through ' + per + ': where we stand on our objectives and KPIs, what we delivered, the risks we are managing and the decisions we need from you.' });
  const tile = (big, lab, sub, t) => '<div class="pr-tile ' + t + '"><b>' + big + '</b><span>' + esc(lab) + '</span><small>' + esc(sub) + '</small></div>';
  sl.push({ k: 'Executive summary', html: '<h2>' + esc(ldBluf()) + '</h2><div class="pr-tiles">' +
    (n.okrN ? tile(n.okrOn + ' / ' + n.okrN, 'Objectives on track', 'average progress ' + ldPct(n.krAvg), n.okrOn === n.okrN ? 'good' : n.okrOff ? 'bad' : 'watch') : '') +
    (n.kpiN ? tile(n.kpiOn + ' / ' + n.kpiN, 'KPIs at target', n.kpiOff + ' off track', n.kpiOff ? 'bad' : n.kpiWatch ? 'watch' : 'good') : '') +
    tile(String(n.wins), 'Achievements', 'this period', 'info') + tile(String(n.high), 'High risks', n.risks + ' open risks', n.high ? 'bad' : 'good') + tile(String(n.asks), 'Decisions needed', 'from this group', n.asks ? 'bad' : 'good') + '</div>' +
    '<ul class="pr-msgs">' + ldMessages().map(m => '<li>' + esc(m) + '</li>').join('') + '</ul>', say: ldBluf() + ' ' + ldMessages().join(' ') });
  if (st.vision || st.statement || L.pillars.some(p => p.name)) {
    sl.push({ k: 'Strategy', html: '<h2>' + esc(st.statement || 'Strategy on a page') + '</h2><div class="pr-strat">' + (st.vision ? '<p><b>Vision</b> ' + esc(st.vision) + '</p>' : '') + (st.mission ? '<p><b>Purpose</b> ' + esc(st.mission) + '</p>' : '') +
      (st.northStar ? '<p class="pr-ns"><b>North-star measure</b> ' + esc(st.northStar) + '</p>' : '') + '</div><div class="pr-pillars">' + L.pillars.filter(p => p.name).map(p => '<div><b>' + esc(p.name) + '</b><span>' + esc(p.desc || '') + '</span></div>').join('') + '</div>',
      say: (st.statement || '') + ' Our pillars are ' + L.pillars.filter(p => p.name).map(p => p.name).join(', ') + '.' });
  }
  const okrs = ldOkrs();
  if (okrs.length) sl.push({ k: 'OKRs', html: '<h2>' + n.okrOn + ' of ' + n.okrN + ' objectives on track · average progress ' + ldPct(n.krAvg) + '</h2><div class="pr-bars">' + okrs.map(o => { const p = okrProgress(o), s = okrStatus(o);
      return '<div class="pr-bar"><span class="pr-bl">' + esc(o.title) + '<small>' + esc([pillarName(o.pillar), o.owner].filter(Boolean).join(' · ')) + '</small></span><span class="pr-track"><i class="' + s.tone + '" style="width:' + Math.max(2, Math.min(100, p || 0)) + '%"></i></span><b>' + ldPct(p) + '</b><span class="pill ' + s.tone + '">' + esc(s.label) + '</span></div>'; }).join('') + '</div>',
    say: okrs.map(o => o.title + ' is ' + okrStatus(o).label.toLowerCase() + ' at ' + ldPct(okrProgress(o)) + '.').join(' ') });
  const kpis = L.kpis.filter(k => k.name);
  if (kpis.length) sl.push({ k: 'KPIs', html: '<h2>' + n.kpiOn + ' of ' + n.kpiN + ' KPIs at or better than target</h2><div class="pr-kpis">' + kpis.slice(0, 12).map(k => { const s = kpiStatus(k), u = kpiUnit(k);
      return '<div class="pr-kpi ' + s.tone + '"><span>' + esc(k.name) + '</span><b>' + esc(ldFmt(kpiCur(k), u)) + '</b><small>Target ' + esc(ldFmt(num(k.target), u)) + ' · ' + esc(s.label) + '</small></div>'; }).join('') + '</div>',
    say: kpis.filter(k => kpiStatus(k).key === 'off').map(k => k.name + ' is off track at ' + ldFmt(kpiCur(k), kpiUnit(k)) + ' against ' + ldFmt(num(k.target), kpiUnit(k)) + '.').join(' ') || 'Every KPI with a result is on track or close to it.' });
  const wins = ldWins();
  if (wins.length) sl.push({ k: 'Achievements', html: '<h2>' + plural(wins.length, 'achievement') + ' delivered in ' + esc(per) + '</h2><div class="pr-cards">' + wins.slice(0, 6).map(w => '<div><b>' + esc(w.title) + '</b><span>' + esc(w.impact || '') + '</span><small>' + esc([fmtShort(w.date), pillarName(w.pillar), w.who].filter(Boolean).join(' · ')) + '</small></div>').join('') + '</div>',
    say: wins.slice(0, 3).map(w => w.title + (w.impact ? ', ' + w.impact : '') + '.').join(' ') });
  const risks = ldRisks();
  if (risks.length) sl.push({ k: 'Risks', html: '<h2>' + plural(n.high, 'high risk') + ' — each with a mitigation and an owner</h2><table class="pr-tab"><thead><tr><th>Risk</th><th>Impact</th><th>Likelihood</th><th>Mitigation</th><th>Owner</th></tr></thead><tbody>' +
    risks.slice(0, 6).map(r => '<tr><td><b>' + esc(r.risk) + '</b></td><td>' + esc(r.impact || '') + '</td><td>' + esc(r.like || '') + '</td><td>' + esc(r.mit || r.mitigation || '') + '</td><td>' + esc(r.owner || '') + '</td></tr>').join('') + '</tbody></table>',
    say: risks.slice(0, 2).map(r => r.risk + '. Mitigation: ' + (r.mit || r.mitigation || 'to be agreed') + '.').join(' ') });
  const asks = ldAsks();
  if (asks.length) sl.push({ k: 'Decisions', html: '<h2>' + plural(asks.length, 'decision') + ' needed from this group</h2><ol class="pr-asks">' + asks.slice(0, 5).map(a => '<li><b>' + esc(a.ask) + '</b><span>' + esc(a.why || a.impact || '') + '</span><small>' + esc([a.from ? 'From ' + a.from : '', a.by ? 'by ' + fmtDate(a.by) : ''].filter(Boolean).join(' · ')) + '</small></li>').join('') + '</ol>',
    say: 'We need your decision on: ' + asks.map(a => a.ask).join('; ') + '.' });
  const pri = ldPriorities();
  if (pri.length) sl.push({ k: 'Next period', html: '<h2>Priorities for ' + esc(ldNextPeriodLabel()) + '</h2><ol class="pr-asks">' + pri.slice(0, 5).map(p => '<li><b>' + esc(p.text) + '</b><small>' + esc([pillarName(p.pillar), p.owner, p.due ? 'by ' + fmtShort(p.due) : ''].filter(Boolean).join(' · ')) + '</small></li>').join('') + '</ol>',
    say: 'Next period we will focus on ' + pri.map(p => p.text).join('; ') + '.' });
  return sl;
}
ACTIONS.present = () => {
  UI.present = { i: 0, notes: false, slides: presentSlides42() };
  let ov = document.getElementById('present');
  if (!ov) { ov = document.createElement('div'); ov.id = 'present'; ov.className = 'present'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Present mode'); document.body.appendChild(ov); }
  const b = S.brand || {};
  const col = b.on && b.primary ? '#' + String(brandPalette(b).primary).replace('#', '') : '';
  ov.style.setProperty('--pr-acc', col || 'var(--accent-fill)');
  presentDraw42();
  try { if (document.documentElement.requestFullscreen && !navigator.webdriver) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* not allowed */ }
  ov.focus && ov.setAttribute('tabindex', '-1'); ov.focus();
};
function presentDraw42() {
  const P = UI.present; const ov = document.getElementById('present'); if (!P || !ov) return;
  const s = P.slides[P.i]; const b = S.brand || {};
  const logo = b.on && b.logo ? '<img class="pr-logo" src="' + esc(b.logo) + '" alt="">' : (s.k === 'cover' ? '<img class="pr-logo pr-logo-ic" src="' + M360_ICON + '" alt="Manager360">' : '<img class="pr-logo" src="' + M360_LOGO_WIDE + '" alt="Manager360">');
  ov.innerHTML = termify('<div class="pr-stage"><div class="pr-slide k-' + esc(s.k) + '">' + logo + (s.k !== 'cover' ? '<div class="pr-eb">' + esc(s.k) + ' · ' + esc(ldPeriod()) + '</div>' : '') + s.html + '</div>' +
    (P.notes ? '<div class="pr-notes"><b>Speaker notes</b><p>' + esc(s.say || '') + '</p></div>' : '') + '</div>' +
    '<div class="pr-ctl"><b>Present mode</b><span class="muted">Read-only · nothing can be edited</span><span class="pr-dots">' + P.slides.map((x, i) => '<button type="button" class="' + (i === P.i ? 'on' : '') + '" data-act="pr-go" data-i="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>').join('') + '</span>' +
    '<button type="button" class="icon-btn" data-act="pr-go" data-i="' + (P.i - 1) + '" aria-label="Previous slide"' + (P.i ? '' : ' disabled') + '>‹</button><span>' + (P.i + 1) + ' / ' + P.slides.length + '</span>' +
    '<button type="button" class="icon-btn" data-act="pr-go" data-i="' + (P.i + 1) + '" aria-label="Next slide"' + (P.i < P.slides.length - 1 ? '' : ' disabled') + '>›</button>' +
    '<button type="button" class="btn small" data-act="pr-notes" aria-pressed="' + P.notes + '">Notes</button><button type="button" class="btn small" data-act="pr-exit">Exit (Esc)</button></div>');
}
Object.assign(ACTIONS, {
  'pr-go': (b, d) => { const P = UI.present; if (!P) return; P.i = Math.max(0, Math.min(P.slides.length - 1, Number(d.i))); presentDraw42(); },
  'pr-notes': () => { const P = UI.present; if (!P) return; P.notes = !P.notes; presentDraw42(); },
  'pr-exit': () => { UI.present = null; const ov = document.getElementById('present'); if (ov) ov.remove(); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* ignore */ } }
});
document.addEventListener('keydown', ev => {
  const P = UI.present; if (!P) return;
  const k = ev.key;
  if (k === 'Escape') { ev.preventDefault(); ev.stopPropagation(); ACTIONS['pr-exit'](); return; }
  const mv = { ArrowRight: 1, PageDown: 1, ' ': 1, ArrowLeft: -1, PageUp: -1 }[k];
  if (mv) { ev.preventDefault(); ACTIONS['pr-go'](null, { i: P.i + mv }); return; }
  if (k === 'Home' || k === 'End') { ev.preventDefault(); ACTIONS['pr-go'](null, { i: k === 'Home' ? 0 : P.slides.length - 1 }); return; }
  if (k === 'n' || k === 'N') { ev.preventDefault(); ACTIONS['pr-notes'](); }
}, true);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && UI.present && UI.present.fs) ACTIONS['pr-exit'](); });

/* ------------------------------ guided tour ------------------------------ */
const TOUR42 = [
  { sel: isPhone() ? '.mn-log' : '.bar-log', t: 'Quick log', b: 'Capture a note, win, action, feedback or blocker while it is fresh. It lands in the right record. Press L anywhere to open it.' },
  { sel: '#view .need-card', t: 'Today', b: 'Your home screen starts with what needs you now: overdue 1:1s, decisions, blockers and leadership deliverables — each with its action.' },
  { sel: '#view .wk-list, #view .today-side .card', t: '1:1s', b: 'This week’s 1:1s. Start one to get the agenda; carried-over actions and today’s quick-log notes are already in it.' },
  { sel: '#sidebar [data-view="reports"]', t: 'Reports', b: 'Business, people, 360, growth and time & leave reports — and Export reports puts them into Excel, PowerPoint and Word.' },
  { sel: '#sidebar [data-view="leader"]', t: 'Leadership view', b: 'Strategy, OKRs, KPIs, achievements, risks and mandatory deliverables for C-suite — build the pack, or present it full screen.' },
  { sel: isPhone() ? '.bar-me' : '.sd-me', t: 'Everything else', b: 'Click your name for settings, themes, screen-share safe, export, import, backups and help.' }
];
function maybeTour42() {
  if (PREFS.tourDone || navigator.webdriver || UI.present) return;
  if (/[?&]notour\b/.test(location.search)) return;
  if (document.querySelector('.modal-wrap')) return;
  ACTIONS['tour-start']();
}
let TOUR_I = -1;
Object.assign(ACTIONS, {
  'tour-start': () => { if (UI.route.view !== 'today') go('today'); TOUR_I = -1; tourStep42(1); },
  'tour-next': () => tourStep42(1),
  'tour-back': () => tourStep42(-1),
  'tour-end': () => { $$('.tour-spot, .tour-bub').forEach(x => x.remove()); TOUR_I = -1; PREFS.tourDone = true; savePrefs(); }
});
function tourVisible42(el) { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
function tourStep42(dir) {
  $$('.tour-spot, .tour-bub').forEach(x => x.remove());
  let i = TOUR_I + dir; let el = null;
  while (i >= 0 && i < TOUR42.length) { el = $$(TOUR42[i].sel).find(tourVisible42); if (el) break; i += dir; }
  if (i < 0 || i >= TOUR42.length || !el) { ACTIONS['tour-end'](); return; }
  TOUR_I = i;
  const visible = TOUR42.filter(s => $$(s.sel).some(tourVisible42));
  const n = visible.indexOf(TOUR42[i]) + 1;
  el.scrollIntoView({ block: 'nearest' });
  const r = el.getBoundingClientRect();
  const sp = document.createElement('div'); sp.className = 'tour-spot';
  Object.assign(sp.style, { left: (r.left - 6) + 'px', top: (r.top - 6) + 'px', width: (r.width + 12) + 'px', height: (r.height + 12) + 'px' });
  const bub = document.createElement('div'); bub.className = 'tour-bub'; bub.setAttribute('role', 'dialog'); bub.setAttribute('aria-label', 'Tour step ' + n);
  const last = !TOUR42.slice(i + 1).some(s => $$(s.sel).some(tourVisible42));
  bub.innerHTML = '<div class="tb-h"><span class="tb-n">' + n + '</span><b>' + esc(TOUR42[i].t) + '</b><span class="muted small">' + n + ' of ' + visible.length + '</span></div><p>' + esc(TOUR42[i].b) + '</p>' +
    '<div class="tb-b"><button type="button" class="btn small subtle" data-act="tour-end">' + (last ? 'Close' : 'Skip tour') + '</button>' + (n > 1 ? '<button type="button" class="btn small" data-act="tour-back">Back</button>' : '') +
    '<button type="button" class="btn small primary" data-act="' + (last ? 'tour-end' : 'tour-next') + '">' + (last ? 'Finish' : 'Next →') + '</button></div>';
  document.body.append(sp, bub);
  const bw = Math.min(340, innerWidth - 24); bub.style.width = bw + 'px';
  const bh = bub.offsetHeight;
  let left = r.right + 18, top = r.top;
  if (left + bw > innerWidth - 12) left = r.left - bw - 18;
  if (left < 12) { left = Math.max(12, Math.min(innerWidth - bw - 12, r.left)); top = r.bottom + 14; if (top + bh > innerHeight - 12) top = Math.max(12, r.top - bh - 14); }
  top = Math.max(12, Math.min(innerHeight - bh - 12, top));
  Object.assign(bub.style, { left: left + 'px', top: top + 'px' });
  const nb = bub.querySelector('.btn.primary'); if (nb) nb.focus();
}
window.addEventListener('resize', () => { if (TOUR_I >= 0) { TOUR_I -= 1; tourStep42(1); } });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && TOUR_I >= 0) { ACTIONS['tour-end'](); ev.preventDefault(); } });

/* How it works: replay the tour, plus the new screens in a few words */
const _guide41 = VIEWS.guide;
VIEWS.guide = function () {
  const out = _guide41();
  out.html = '<section class="card tour-card"><div><h3>' + icon('spark') + 'Take the 1-minute tour</h3><p class="muted">Six stops with the same numbered markers as the user guide: Quick log, Today, 1:1s, Reports, the Leadership view and Save & export.</p></div>' +
    '<button type="button" class="btn primary" data-act="tour-start">Start the tour</button></section>' + out.html;
  return out;
};

/* =====================================================================
   Layout and team-level views
   ===================================================================== */
const VIEWS = {};
const NAV = [
  { v: 'today', l: 'Today', i: 'home' },
  { v: 'dashboard', l: 'Team overview', i: 'dashboard' },
  { v: 'reports', l: 'Reports', i: 'chart' },
  { v: 'wrapup', l: 'Weekly wrap-up', i: 'timer' }
];
/* Periodic screens: folded under “Plan & reviews” until needed */
const NAV_MORE = [
  { v: 'lifecycle', l: '1-year lifecycle', i: 'lifecycle' },
  { v: 'skills', l: 'Skill matrix & SPOF', i: 'matrix' },
  { v: 'upward', l: 'Upward 1:1s', i: 'up' },
  { v: 'exec', l: 'Executive reviews', i: 'deck' },
  { v: 'self', l: 'My README & 360', i: 'readme' }
];

function render() {
  if (!S) return;
  setTerms(S.settings);
  FID = 0;
  const r = UI.route;
  const sameRoute = UI.lastRouteKey === routeKey(r);
  const y = window.scrollY;
  const fn = VIEWS[r.view] || VIEWS.dashboard;
  let out;
  try { out = fn(); } catch (e) { console.error(e); out = { title: 'Something went wrong', html: '<div class="card"><p>This screen could not be drawn: ' + esc(e.message) + '</p></div>' }; }
  applyAppearance();
  $('#suitebar').innerHTML = termify(suitebarHTML());
  $('#sidebar').innerHTML = termify(sidebarHTML());
  const tb = $('#topbar');
  tb.hidden = !!out.headless;
  tb.innerHTML = out.headless ? '' : termify(topbarHTML(out));
  $('#banner').innerHTML = termify(bannerHTML());
  $('#view').innerHTML = termify(out.html);
  document.body.classList.toggle('privacy', UI.privacy);
  document.documentElement.style.setProperty('--tb-h', ($('#suitebar').offsetHeight || 48) + 'px');
  requestAnimationFrame(() => growAll($('#view')));
  document.title = (out.title ? tx(out.title) + ' · ' : '') + APP_NAME;
  renderSaveStatus();
  if (sameRoute) window.scrollTo(0, y); else window.scrollTo(0, 0);
  UI.lastRouteKey = routeKey(r);
  if (UI.focusPath) { const el = document.querySelector('[data-path="' + CSS.escape(UI.focusPath) + '"]'); if (el) el.focus(); UI.focusPath = null; }
  if (out.after) out.after();
  document.body.classList.remove('nav-open');
}
function routeKey(r) { return [r.view, r.id || '', r.tab || '', r.sel || '', r.sub || ''].join('|'); }
function go(view, extra) { UI.route = Object.assign({ view }, extra || {}); render(); }

function sidebarHTML() {
  const r = UI.route;
  const spofN = spofSkills().length;
  const wk = currentWrap();
  const navBtn = (v, l, i, badge) => '<button type="button" class="nav-item' + (r.view === v ? ' on' : '') + '" data-act="nav" data-view="' + v + '"' + (r.view === v ? ' aria-current="page"' : '') + ' title="' + esc(tx(l)) + '">' + icon(i) + '<span class="nl">' + esc(tx(l)) + '</span>' + (badge || '') + '</button>';
  const badgeOf = n => {
    if (n.v === 'skills' && spofN) return '<span class="nbadge warn" title="Skills with a single point of failure">' + spofN + '</span>';
    if (n.v === 'wrapup' && lifeDay() > 0 && !(wk && wk.done)) return '<span class="ndot" title="This week’s wrap-up is still open"></span>';
    if (n.v === 'lifecycle') return lifeDay() < 1 ? '' : '<span class="nbadge soft" title="Day ' + lifeDay() + ' of your first year">D' + lifeDay() + '</span>';
    return '';
  };
  const nav = NAV.map(n => navBtn(n.v, n.l, n.i, badgeOf(n))).join('');
  /* One heading design for every section that folds (Engineers, Plan & reviews): the label on the left, then the red
     number and the arrow at the right edge, so both land in exactly the same column. A full-row button behind the text
     does the folding; an extra button (the + on Engineers) can sit right after the label. */
  const foldHead = o => '<div class="nav-group nav-fold nav-fhead' + (o.cls ? ' ' + o.cls : '') + '">' +
    '<button type="button" class="nav-fold-hit" data-act="' + o.act + '" aria-expanded="' + o.open + '" aria-label="' + esc(o.aria) + '" title="' + esc(o.title) + '"></button>' +
    '<span class="nl neh-l" aria-hidden="true">' + esc(o.label) + '</span>' + (o.extra || '') +
    '<i class="neh-gap" aria-hidden="true"></i>' +
    (!o.open && o.n ? '<span class="nbadge warn" aria-hidden="true">' + o.n + '</span>' : '') + icon(o.open ? 'down' : 'chevron') + '</div>';
  const moreOpen = !!PREFS.navMore || NAV_MORE.some(n => n.v === r.view);
  const more = foldHead({ act: 'nav-more', open: moreOpen, label: 'Plan & reviews', n: spofN,
      aria: 'Plan & reviews' + (spofN ? ', ' + spofN + ' skills with a single point of failure' : ''),
      title: (moreOpen ? 'Fold away' : 'Show') + ' the plan and review screens' + (spofN ? ' — ' + spofN + ' skills with a single point of failure (Skill matrix & SPOF)' : '') }) +
    (moreOpen ? NAV_MORE.map(n => navBtn(n.v, n.l, n.i, badgeOf(n))).join('') : '');
  /* long teams: a find box, a scrolling list, groups as headings and people who moved on folded away */
  const active = S.engineers.filter(e => e.status !== 'Moved on').sort((a, b) => a.name.localeCompare(b.name));
  const gone = S.engineers.filter(e => e.status === 'Moved on').sort((a, b) => a.name.localeCompare(b.name));
  const long = S.engineers.length > 8;
  const q = String((UI.q && UI.q.nav) || '').trim().toLowerCase();
  const hit = e => !q || (e.name + ' ' + (e.title || '') + ' ' + (e.group || '')).toLowerCase().indexOf(q) >= 0;
  /* each person overdue for a weekly 1:1 carries the same red badge as the heading, so the count always points at a name */
  const engBtn = (e, all) => {
    const c = cadence(e);
    const late = e.status !== 'Moved on' && c.weekly.state === 'over';
    const dot = e.status === 'Moved on' ? 'off' : (late ? 'bad' : c.weekly.ahead ? 'off' : c.weekly.state === 'due' ? 'watch' : 'good');
    const on = r.view === 'engineer' && r.id === e.id;
    return '<button type="button" class="nav-eng' + (on ? ' on' : '') + (late ? ' late' : '') + '" data-act="eng" data-id="' + e.id + '" data-tab="overview" data-name="' + esc((e.name + ' ' + (e.title || '') + ' ' + (e.group || '')).toLowerCase()) + '"' + (all || hit(e) ? '' : ' hidden') + (on ? ' aria-current="page"' : '') + ' title="' + esc(e.name + ' — weekly 1:1: ' + (late ? 'overdue, ' : '') + c.weekly.label) + '">' +
      '<span class="av-wrap"><span class="avatar sm" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span><span class="presence ' + dot + '"></span></span><span class="ne-name">' + esc(e.name) + '</span>' +
      (late ? '<span class="nbadge warn ne-late"><span class="sr-only">Weekly </span>1:1<span class="sr-only"> overdue</span></span>' : '') + '</button>';
  };
  const groups = groupsOf();
  let engs = '';
  if (long && groups.length) {
    groups.concat(['']).forEach(g => {
      const list = active.filter(e => String(e.group || '').trim() === g);
      if (!list.length) return;
      engs += '<div class="nav-sub nl" data-grp="1"' + (list.some(hit) ? '' : ' hidden') + '>' + esc(g || 'No group') + ' · ' + list.length + '</div>' + list.map(e => engBtn(e)).join('');
    });
  } else {
    /* short teams: the people behind the red number come first, under their own red heading */
    const late = active.filter(e => cadence(e).weekly.state === 'over');
    const rest = active.filter(e => late.indexOf(e) < 0);
    engs = late.length ? '<div class="nav-sub nl nav-late-h">Weekly 1:1 overdue · ' + late.length + '</div>' + late.map(e => engBtn(e)).join('') +
      (rest.length ? '<div class="nav-sub nl">Others · ' + rest.length + '</div>' + rest.map(e => engBtn(e)).join('') : '') : active.map(e => engBtn(e)).join('');
  }
  if (gone.length) engs += (UI.showMoved || q ? '<div class="nav-sub nl">Moved on · ' + gone.length + '</div>' + gone.map(e => engBtn(e)).join('') : '') +
    '<button type="button" class="nav-more-btn nl" data-act="nav-moved">' + (UI.showMoved ? 'Hide' : 'Show') + ' ' + gone.length + ' who moved on</button>';
  const subName = [S.settings.orgName, S.settings.teamName].filter(Boolean).join(' · ') || 'Workbench';
  /* The Engineers heading is laid out exactly like Plan & reviews: label, then the badge and arrow at the right edge.
     The whole row folds the list (one full-row button behind the text); the + sits right after the label. */
  const engOpen = !PREFS.navEngFold;
  const lateList = active.filter(e => cadence(e).weekly.state === 'over');
  const overN = lateList.length;
  const curEng = r.view === 'engineer' ? S.engineers.find(e => e.id === r.id) : null;
  const lateNames = lateList.slice(0, 6).map(e => e.name).join(', ') + (overN > 6 ? ' and ' + (overN - 6) + ' more' : '');
  const engHead = foldHead({ act: 'nav-eng', open: engOpen, label: 'Engineers · ' + active.length, n: overN, cls: 'nav-eng-head',
      aria: 'Engineers, ' + active.length + (overN ? ', ' + overN + ' overdue for a weekly 1:1' : ''),
      title: (engOpen ? 'Fold away' : 'Show') + ' the list of engineers' + (overN ? ' — weekly 1:1 overdue: ' + lateNames : ''),
      extra: '<button type="button" class="icon-btn add" data-act="eng-add" aria-label="Add engineers" title="Add engineers">' + icon('plus') + '</button>' });
  /* the people behind the badge: named under the heading whenever the list itself is out of view */
  const LATE_MAX = 5;
  const lateBlock = skip => {
    const l = lateList.filter(e => e !== skip);
    if (!overN) return '';
    return '<div class="nav-sub nl nav-late-h">Weekly 1:1 overdue · ' + overN + '</div>' + l.slice(0, LATE_MAX).map(e => engBtn(e, true)).join('') +
      (l.length > LATE_MAX ? '<button type="button" class="nav-more-btn nl" data-act="' + (engOpen ? 'nav-list' : 'nav-eng') + '">Show ' + (l.length - LATE_MAX) + ' more overdue</button>' : '');
  };
  const curLate = curEng && lateList.indexOf(curEng) >= 0;
  const engFolded = (curEng || overN) ? '<div class="nav-engs nav-engs-fold">' + (curEng && !curLate ? engBtn(curEng, true) : '') +
    (curLate ? '<div class="nav-sub nl nav-late-h">Weekly 1:1 overdue · ' + overN + '</div>' + engBtn(curEng, true) + lateList.filter(e => e !== curEng).slice(0, LATE_MAX - 1).map(e => engBtn(e, true)).join('') +
      (overN > LATE_MAX ? '<button type="button" class="nav-more-btn nl" data-act="nav-eng">Show ' + (overN - LATE_MAX) + ' more overdue</button>' : '') : lateBlock(null)) + '</div>' : '';
  return '<div class="nav-top"><button type="button" class="icon-btn side-collapse" data-act="side-collapse" aria-expanded="' + !PREFS.collapsed + '" aria-label="' + (PREFS.collapsed ? 'Expand the menu' : 'Collapse the menu') + '" title="' + (PREFS.collapsed ? 'Expand the menu' : 'Collapse the menu') + '">' + icon('menu') + '</button>' +
    '<button type="button" class="icon-btn side-close" data-act="nav-toggle" aria-label="Close menu">' + icon('x') + '</button></div>' +
    '<nav class="nav" aria-label="Main">' +
    '<div class="nav-group"><span class="nl">Everyday</span></div>' + nav +
    engHead +
    (!engOpen ? engFolded : (long ? navPickHTML(active, gone, groups) : '') +
    (long && !PREFS.navList ? (overN ? '<div class="nav-engs nav-engs-fold">' + lateBlock(null) + '</div>' : '') : (long ? (overN ? '<div class="nav-engs nav-engs-fold">' + lateBlock(null) + '</div>' : '') + '<div class="nav-find nl"><span class="nf-ic">' + icon('search') + '</span><input type="search" data-q="nav" value="' + esc((UI.q && UI.q.nav) || '') + '" placeholder="Find a person" aria-label="Find a person in the list" autocomplete="off"></div>' : '') +
    '<div class="nav-engs' + (long ? ' scroll' : '') + '">' + (engs || '<div class="nav-empty nl">No engineers yet.</div>') + '<div class="nav-empty nl nav-nohit" hidden>No one matches.</div></div>')) +
    more +
    '</nav>' +
    /* v4.2: the workbench links are pinned under the scrolling menu, so they stay in view on a laptop screen */
    '<div class="nav-pin" role="navigation" aria-label="Workbench">' +
    navBtn('exports', 'Save & export', 'save') + navBtn('import', 'Import', 'upload').replace('title="Import"', 'title="Import & templates"') + navBtn('settings', 'Settings', 'gear') + navBtn('guide', 'How it works', 'spark') + '</div>' +
    '<div class="side-foot"><button type="button" class="privacy-btn' + (UI.privacy ? ' on' : '') + '" data-act="privacy" aria-pressed="' + UI.privacy + '" title="Hide private notes while you share your screen">' + icon(UI.privacy ? 'eyeoff' : 'eye') + '<span class="nl">Screen-share safe</span><span class="switch" aria-hidden="true"><span></span></span></button>' +
    themeSwitchHTML() + '</div>';
}
/* Long teams: a dropdown to jump to anyone, grouped by group / pod, with the full list folded away */
function navPickHTML(active, gone, groups) {
  const r = UI.route, cur = r.view === 'engineer' ? r.id : '';
  const opt = e => '<option value="' + e.id + '"' + (e.id === cur ? ' selected' : '') + '>' + esc(e.name) + '</option>';
  let o = '<option value=""' + (cur ? '' : ' selected') + '>Choose a person (' + active.length + ')…</option>';
  if (groups.length) groups.concat(['']).forEach(g => {
    const l = active.filter(e => String(e.group || '').trim() === g);
    if (l.length) o += '<optgroup label="' + esc((g || 'No group') + ' · ' + l.length) + '">' + l.map(opt).join('') + '</optgroup>';
  }); else o += active.map(opt).join('');
  if (gone.length) o += '<optgroup label="Moved on · ' + gone.length + '">' + gone.map(opt).join('') + '</optgroup>';
  return '<div class="nav-pick nl"><select data-act-change="nav-pick" aria-label="Go to a person">' + o + '</select></div>' +
    '<button type="button" class="icon-btn nav-pick-ic" data-act="nav" data-view="dashboard" aria-label="Team overview" title="Team overview">' + icon('people') + '</button>' +
    '<button type="button" class="nav-more-btn nl" data-act="nav-list" aria-expanded="' + !!PREFS.navList + '">' + (PREFS.navList ? 'Hide the full list' : 'Show the full list') + '</button>';
}
/* Page header: the screen's title and its main command (the Microsoft 365 frame sits above it) */
function topbarHTML(out) {
  const exp = UI.route.view !== 'exports' ? '<button type="button" class="btn" data-act="nav" data-view="exports">' + icon('save') + '<span class="tb-l">Export</span></button>' : '';
  return '<div class="tb-title"><h1>' + esc(tx(out.title || '')) + '</h1>' + (out.sub ? '<div class="tb-sub">' + out.sub + '</div>' : '') + '</div>' +
    (exp ? '<div class="tb-right">' + exp + '</div>' : '');
}
/* Microsoft 365-style app header: app launcher, app name, search, save status, quick log, files, settings, help, you */
function suitebarHTML() {
  const me = S.settings.managerName || '';
  const n = UI.files.length;
  return '<button type="button" class="sb-btn sb-menu" data-act="nav-toggle" aria-label="Open the menu" title="Menu">' + icon('menu') + '</button>' +
    '<button type="button" class="sb-btn sb-waffle" data-act="menu" data-menu="launcher" aria-haspopup="true" aria-label="All screens" title="All screens">' + icon('waffle', 'fillic') + '</button>' +
    '<button type="button" class="sb-app" data-act="nav" data-view="today" title="Go to Today"><span class="sb-name">Manager360</span>' + (S.settings.teamName ? '<span class="sb-team">' + esc(S.settings.teamName) + '</span>' : '') + (S.meta.sample ? '<span class="sb-sample" title="Sample data — a fictional team">Sample</span>' : '') + '</button>' +
    '<div class="sb-mid"><button type="button" class="sb-search" data-act="finder" aria-label="Search" title="Search people, screens and actions">' + icon('search') + '<span class="tb-l">Search people, screens and actions</span><kbd>' + (ENV.mac ? '⌘K' : 'Ctrl K') + '</kbd></button></div>' +
    '<div class="sb-right">' +
    '<button type="button" id="save-status" class="save-status" data-act="save-now" role="status" title="Records save automatically. Click to save now (Ctrl+S)."></button>' +
    '<button type="button" class="sb-cta" data-act="ql-open" title="Quick log — press L">' + icon('note') + '<span class="tb-l">Quick log</span></button>' +
    '<button type="button" class="sb-btn sb-files" data-act="files-open" aria-label="Your files" title="Your files — everything you exported in this session">' + icon('file') + '<span class="count" id="files-count"' + (n ? '' : ' hidden') + '>' + n + '</span></button>' +
    '<button type="button" class="sb-btn sb-set" data-act="nav" data-view="settings" aria-label="Settings" title="Settings">' + icon('gear') + '</button>' +
    '<button type="button" class="sb-btn sb-help" data-act="nav" data-view="guide" aria-label="How it works" title="How it works">' + icon('help') + '</button>' +
    '<button type="button" class="sb-btn sb-me" data-act="menu" data-menu="me" aria-haspopup="true" aria-label="Your account and display options" title="' + esc(me || 'You') + '"><span class="avatar" style="background:' + avatarColor(me || 'me') + '">' + esc(initials(me || 'Me')) + '</span></button>' +
    '</div>';
}
function bannerHTML() {
  let h = '';
  if (ENV.embedded && !UI.embedDismissed) {
    h += '<div class="banner warn">' + icon('warn') + '<div><b>You are in a preview window.</b> Previews often block downloads and folder saving, and records typed here stay in this preview. Open the workbench in Microsoft Edge or Google Chrome for everyday use.</div>' +
      '<button type="button" class="btn small" data-act="embed-help">' + icon('external') + 'How to open it</button><button type="button" class="btn small" data-act="records-copy">' + icon('clipboard') + 'Copy my records</button>' +
      '<button type="button" class="icon-btn" data-act="embed-dismiss" aria-label="Hide this message" title="Hide this message">' + icon('x') + '</button></div>';
  }
  if (Store.backend === 'memory') {
    h += '<div class="banner warn">' + icon('warn') + '<div><b>Preview mode — nothing is saved here.</b> Download this file, then open it in Microsoft Edge or Google Chrome from your PC or a synced folder to keep records and export files.</div></div>';
  }
  if (S.meta.sample && !PREFS.hideSample) {
    h += '<div class="banner info slim">' + icon('spark') + '<div><b>Sample data</b> — a fictional team to explore.</div>' +
      '<button type="button" class="link-btn" data-act="start-own">Start my team</button>' +
      '<button type="button" class="link-btn muted-link" data-act="sample-hide" title="Hide this strip — the Sample label stays next to the team name">Hide</button></div>';
  }
  if (UI.undo) {
    h += '<div class="banner info">' + icon('reset') + '<div>Changed by the ' + esc(UI.undo.label) + '. Not what you wanted? Undo restores everything as it was just before.</div>' +
      '<button type="button" class="btn small primary" data-act="undo">Undo</button><button type="button" class="btn small ghost" data-act="undo-dismiss">Keep</button></div>';
  }
  if (Store.dir && Store.dirPerm !== 'granted') {
    h += '<div class="banner info">' + icon('folder') + '<div>Your data folder <b>' + esc(Store.dirName) + '</b> needs permission again after the browser restarted.</div><button type="button" class="btn small primary" data-act="folder-reconnect">Reconnect folder</button></div>';
  }
  return h;
}
function renderSaveStatus() {
  const el = $('#save-status');
  if (!el) return;
  let txt, cls;
  if (Store.error) { txt = 'Save problem: ' + clip(Store.error, 60); cls = 'bad'; }
  else if (Store.saving || Store.pending) { txt = 'Saving…'; cls = 'watch'; }
  else if (Store.backend === 'memory') { txt = 'Not saved (preview)'; cls = 'watch'; }
  else {
    const folder = Store.dir && Store.dirPerm === 'granted';
    txt = (folder ? 'Saved to ' + Store.dirName : 'Saved') + (Store.lastSaved ? ' · ' + pad2(Store.lastSaved.getHours()) + ':' + pad2(Store.lastSaved.getMinutes()) : '');
    el.title = 'Saved automatically in ' + (folder ? 'the folder “' + Store.dirName + '” and ' : '') + 'your encrypted notebook. Click to save now (Ctrl+S).';
    cls = 'good';
  }
  el.className = 'save-status ' + cls;
  el.textContent = txt;
}

/* ------------------------------ shared building blocks ------------------------------ */
function kpi(label, value, sub, toneCls, act, ic) {
  const isTxt = /[a-z]{3}/i.test(String(value).replace(/<[^>]*>/g, ''));
  return '<div class="kpi ' + (toneCls || '') + (act ? ' clickable' : '') + '">' + (act ? '<button type="button" class="kpi-btn" ' + act + '>' : '') +
    (ic ? '<span class="kpi-ic">' + icon(ic) + '</span>' : '') +
    '<div class="kpi-v' + (isTxt ? ' txt' : '') + '">' + value + '</div><div class="kpi-l">' + esc(tx(label)) + '</div>' + (sub ? '<div class="kpi-s">' + sub + '</div>' : '') + (act ? '</button>' : '') + '</div>';
}
function collectionHTML(o) {
  const list = o.items.length ? o.items.map(it => {
    const L = o.label(it);
    return '<button type="button" class="ci' + (it.id === o.sel ? ' on' : '') + '" data-act="sel" data-id="' + esc(it.id) + '">' +
      '<span class="ci-top"><span class="ci-title">' + esc(L.title) + '</span>' + (L.tag ? pill(L.tag) : '') + '</span>' +
      '<span class="ci-sub">' + esc(L.sub || '') + '</span>' + (L.extra ? '<span class="ci-extra">' + esc(L.extra) + '</span>' : '') + '</button>';
  }).join('') : '<div class="empty-mini">' + esc(o.empty || 'Nothing recorded yet.') + '</div>';
  return '<div class="coll">' +
    '<aside class="coll-list card" aria-label="Records"><div class="coll-new">' + (o.news || '') + '</div><div class="coll-items">' + list + '</div></aside>' +
    '<div class="coll-form">' + (o.form || '<div class="card empty-state">' + icon('spark', 'big') + '<p>' + esc(o.emptyForm || 'Select a record or start a new one.') + '</p></div>') + '</div></div>';
}
function pickSel(items) {
  const r = UI.route;
  if (r.sel && items.some(i => i.id === r.sel)) return r.sel;
  r.sel = items[0] ? items[0].id : null;
  return r.sel;
}
function recHead(title, meta, buttons) {
  return '<div class="rec-head card"><div><h2>' + esc(tx(title)) + '</h2>' + (meta ? '<div class="muted">' + meta + '</div>' : '') + '</div><div class="rec-actions">' + (buttons || '') + '</div></div>';
}
function delBtn(listPath, id, what) {
  return '<button type="button" class="btn small ghost danger-text" data-act="del-rec" data-path="' + esc(listPath) + '" data-id="' + esc(id) + '" data-what="' + esc(what || 'record') + '">' + icon('trash') + 'Delete</button>';
}
function energyDots(e) {
  const s = energySeries(e, 6);
  if (!s.length) return '<span class="muted small">no pulses yet</span>';
  return '<span class="edots" title="Energy in the last weekly 1:1s (oldest → newest)">' + s.map(x =>
    '<span class="edot ' + (x.energy === 'Heavy' ? 'bad' : x.energy === 'Balanced' ? 'good' : x.energy === 'Light' ? 'info' : 'muted') + (x.fatigue === 'High' ? ' ring' : '') + '" title="' + esc(fmtShort(x.date) + ': ' + (x.energy || 'not recorded') + (x.fatigue ? ', fatigue ' + x.fatigue : '')) + '"></span>').join('') + '</span>';
}
function cadencePill(c, label) { return '<span class="pill ' + (c.state === 'ok' ? 'good' : c.ahead ? 'muted' : c.state === 'due' ? 'watch' : 'bad') + '" title="' + esc(label + ': ' + c.label) + '">' + esc(label) + ' · ' + esc(c.label) + '</span>'; }
function engChip(id) { const e = engById(id); return e ? '<span class="echip"><span class="avatar xs" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span>' + esc(e.name) + '</span>' : '<span class="muted">—</span>'; }
function currentWrap() { const ws = weekStartISO(todayISO(), S.settings.weekStart); return S.manager.wrapups.find(w => w.weekOf === ws) || null; }

/* ------------------------------ Dashboard ------------------------------ */
/* one person as a card on the team overview */
function engCardHTML(e) {
    const c = cadence(e); const oa = openActions(e); const ip = idpProgress(e); const rd = readinessOf(e); const pu = pulseOf(e);
    const odN = oa.filter(x => x.a.due && x.a.due < todayISO()).length;
    return '<article class="card eng-card"><header><span class="avatar" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span>' +
      '<div class="ec-id"><button type="button" class="link-btn strong" data-act="eng" data-id="' + e.id + '">' + esc(e.name) + '</button><div class="muted small">' + esc([e.title, tierName(e.tier)].filter(Boolean).join(' · ')) + '</div></div>' +
      '<button type="button" class="icon-btn ec-files" data-act="menu" data-menu="eng-export" data-eid="' + e.id + '" aria-haspopup="true" aria-label="' + esc('Export files for ' + e.name) + '" title="Export files">' + icon('file') + '</button></header>' +
      '<div class="ec-pills">' + cadencePill(c.weekly, 'Weekly') + cadencePill(c.monthly, 'Monthly') + '</div>' +
      '<div class="ec-row"><span class="ec-k">Energy</span>' + energyDots(e) + (pu ? '<span class="pill ' + pulseTone(pu.score) + '" title="Latest weekly 1:1 · ' + esc(fmtShort(pu.date)) + '">' + esc(S.settings.pulseLabel || 'Pulse') + ' ' + pu.score + '</span>' : '') + '</div>' +
      '<div class="ec-stats">' +
      '<div class="ec-stat"><b class="' + (odN ? 'bad-text' : '') + '">' + oa.length + '</b><span>open action' + (oa.length === 1 ? '' : 's') + (odN ? ' · ' + odN + ' overdue' : '') + '</span></div>' +
      '<div class="ec-stat"><b>' + (ip == null ? '—' : Math.round(ip) + '%') + '</b><span>IDP progress</span><span class="bar" aria-hidden="true"><span style="width:' + (ip == null ? 0 : Math.round(ip)) + '%"></span></span></div>' +
      '<div class="ec-stat">' + (rd ? pill(rd) : '<b>—</b>') + '<span>' + (e.targetTier ? 'toward ' + esc(tierName(e.targetTier)) : 'no promotion target') + '</span></div></div>' +
      '<footer><button type="button" class="btn small primary" data-act="new-session" data-eid="' + e.id + '" data-type="weekly">' + icon('plus') + 'Weekly 1:1</button>' +
      '<button type="button" class="btn small" data-act="eng" data-id="' + e.id + '">Open record</button></footer></article>';
}
VIEWS.dashboard = function () {
  const day = lifeDay();
  const ph = phaseFor(day);
  const eng = activeEngineers();
  if (!eng.length) return { title: 'Team overview', sub: esc(S.settings.teamName), html: setupHTML() };
  const ws = weekStartISO(todayISO(), S.settings.weekStart);
  const weeklyDone = eng.filter(e => { const l = lastSession(e, 'weekly'); return l && l.date >= ws; }).length;
  let open = 0, overdue = 0;
  eng.forEach(e => openActions(e).forEach(x => { open++; if (x.a.due && x.a.due < todayISO()) overdue++; }));
  const sp = spofSkills();
  const idpN = eng.filter(e => e.idp.finalized).length;
  const pulseN = eng.filter(e => (e.cycles || []).some(c => c.type === 'Mid-year pulse' && (c.responses || []).length)).length;
  const cands = eng.filter(e => e.targetTier).length;

  const yearPct = Math.min(100, Math.max(0, ((day - 1) % 365) / 365 * 100));
  const dIn = ((day - 1) % 365) + 1;
  const segs = PHASES.map(p => '<span class="yseg' + (p.id === ph.id ? ' on' : p.to < dIn ? ' past' : '') + '" style="flex:' + (p.to - p.from + 1) + '" title="' + esc(p.q + ' · Days ' + p.from + '–' + p.to + ' · ' + tx(p.name)) + '"></span>').join('');
  const upcoming = LIFECYCLE.map(it => ({ it, st: lifecycleStatus(it) })).filter(x => !x.st.done).sort((a, b) => a.it.due - b.it.due).slice(0, 4);

  const hero = '<section class="card hero"><div class="hero-top"><div><div class="kicker">Lifecycle ' + ph.q + ' · ' + dayLabel((yearOf(day) > 1 ? ' · Year ' + yearOf(day) : '') + ' of 365') + '</div>' +
    '<h2>' + esc(tx(ph.name)) + '</h2><p class="hero-focus">' + esc(tx(ph.focus)) + '</p></div>' +
    '<button type="button" class="btn" data-act="nav" data-view="lifecycle">' + icon('lifecycle') + 'Open the plan</button></div>' +
    '<div class="ybar" aria-label="Year progress">' + segs + '<span class="ymark" style="left:' + yearPct.toFixed(1) + '%"></span></div>' +
    '<div class="ylabels"><span>Day 1 · ' + esc(fmtShort(S.settings.day1)) + '</span><span>Q2<i> · Day 91</i></span><span>Q3<i> · Day 181</i></span><span>Q4<i> · Day 271</i></span><span>Day 365</span></div>' +
    (upcoming.length ? '<div class="next-ms"><span class="mini-h">Next milestones</span>' + upcoming.map(x => {
      const late = x.st.dueDate < todayISO();
      return '<button type="button" class="ms' + (late ? ' late' : '') + '" data-act="nav" data-view="lifecycle"><span>' + esc(tx(x.it.t)) + '</span><span class="ms-d">' + (late ? 'Overdue · ' : 'Due ') + esc(fmtShort(x.st.dueDate)) + (x.st.auto ? ' · ' + esc(tx(x.st.auto.progress)) : '') + '</span></button>';
    }).join('') + '</div>' : '') + '</section>';

  const kpis = '<div class="kpis">' +
    kpi('Weekly 1:1s this week', weeklyDone + '<small>/' + eng.length + '</small>', day < 1 ? 'starts ' + esc(fmtShort(S.settings.day1)) : weeklyDone < eng.length ? (eng.length - weeklyDone) + ' still to hold' : 'All held', day < 1 ? '' : weeklyDone < eng.length ? 'watch' : 'good', '', 'chat') +
    kpi('Open action items', String(open), overdue ? overdue + ' overdue' : 'none overdue', overdue ? 'bad' : '', '', 'check') +
    kpi('SPOF skills', matrixFill() ? String(sp.length) : '—', !matrixFill() ? 'rate skills to see this' : sp.length ? sp.filter(s => spofPlan(s.id).backup).length + ' with a backup' : 'fully covered', !matrixFill() ? '' : sp.length ? 'watch' : 'good', 'data-act="nav" data-view="skills"', 'matrix') +
    kpi('IDPs finalized', idpN + '<small>/' + eng.length + '</small>', day > 90 && idpN < eng.length ? 'past the Day-90 target' : 'target: Day 90', day > 90 && idpN < eng.length ? 'bad' : '', '', 'target') +
    kpi('Mid-year 360 pulse', pulseN + '<small>/' + eng.length + '</small>', 'engineers with responses', '', '', 'people') +
    kpi('Promotion candidates', String(cands), cands ? (n => n + ' evidence doc' + (n === 1 ? '' : 's') + ' audited')(eng.filter(e => e.targetTier && e.evidenceAudit).length) : 'none flagged', '', '', 'trend') +
    '</div>';

  const att = attentionItems();
  const attHTML = '<section class="card"><header class="sec-head"><h3>Needs attention</h3><span class="muted small">' + att.length + ' item' + (att.length === 1 ? '' : 's') + '</span></header>' +
    (att.length ? '<ul class="att">' + att.slice(0, 12).map(a => '<li class="' + a.tone + '"><span class="att-dot"></span><span class="att-t">' + a.html + '</span>' + (a.btn || '') + '</li>').join('') + '</ul>' : '<p class="muted">Nothing urgent. Keep the weekly rhythm going.</p>') + '</section>';

  const cards = peopleSectionHTML(eng);

  /* v4.2: problems first — Needs attention and the wrap-up on top, the year plan as one thin bar */
  const lateMs = LIFECYCLE.map(it => lifecycleStatus(it)).filter(st => !st.done && st.dueDate < todayISO()).length;
  const lcbar = '<section class="card lcbar"><div class="lcb-t"><b>' + ph.q + ' · ' + dayLabel(' of 365') + '</b><span class="muted">' + esc(tx(ph.name)) + '</span></div>' +
    '<div class="ybar lcb-bar" aria-label="Year progress">' + segs + '<span class="ymark" style="left:' + yearPct.toFixed(1) + '%"></span></div>' +
    (lateMs ? '<button type="button" class="pill bad lcb-late" data-act="nav" data-view="lifecycle">' + plural(lateMs, 'milestone') + ' overdue</button>' : '<span class="pill good">Milestones on time</span>') +
    '<button type="button" class="btn small" data-act="nav" data-view="lifecycle">' + icon('lifecycle') + 'Open the plan</button></section>';
  void hero;
  return { title: 'Team overview', sub: esc(S.settings.teamName) + ' · ' + esc(fmtDate(todayISO())) + ' · week starts ' + WEEKDAYS[S.settings.weekStart], html: lcbar + '<div class="two-col">' + attHTML + wrapCard() + '</div>' + kpis + cards };
};
function wrapCard() {
  const w = currentWrap();
  const last = S.manager.wrapups.slice().sort(byDateDesc('weekOf')).find(x => x.sla != null);
  return '<section class="card"><header class="sec-head"><h3>Weekly 15-minute wrap-up</h3>' + (w && w.done ? pill('Done') : lifeDay() < 1 ? pill('From ' + fmtShort(S.settings.day1)) : pill('Open', 'watch')) + '</header>' +
    '<p class="muted">Transfer wins and signals, audit SLA and hygiene, update roadmap and SPOF progress, pick next week’s priority.</p>' +
    (last ? '<div class="mini-kpis"><div><b>' + fmtMetric(last.sla, '%') + '</b><span>7-day SLA</span></div><div><b>' + fmtMetric(last.aging, '#') + '</b><span>aging &gt;5 days</span></div><div><b>' + fmtMetric(last.reopen, '%') + '</b><span>reopen rate</span></div></div><p class="muted small">From the week of ' + esc(fmtDate(last.weekOf)) + '</p>' : '') +
    '<button type="button" class="btn' + (lifeDay() < 1 ? '' : ' primary') + '" data-act="wrap-open">' + icon('timer') + (w ? 'Open this week’s wrap-up' : 'Start this week’s wrap-up') + '</button></section>';
}
function attentionItems() {
  const out = [];
  const today = todayISO();
  activeEngineers().forEach(e => {
    const c = cadence(e);
    const nm = '<b>' + esc(e.name) + '</b>';
    const open = '<button type="button" class="btn tiny" data-act="eng" data-id="' + e.id + '">Open</button>';
    if (c.weekly.state === 'over') out.push({ tone: 'bad', html: nm + ': weekly 1:1 overdue (' + esc(c.weekly.label) + ')', btn: '<button type="button" class="btn tiny primary" data-act="new-session" data-eid="' + e.id + '" data-type="weekly">Start</button>' });
    if (c.discovery.state === 'over') out.push({ tone: 'bad', html: nm + ': discovery 1:1 not recorded', btn: '<button type="button" class="btn tiny" data-act="new-session" data-eid="' + e.id + '" data-type="discovery">Record</button>' });
    const od = openActions(e).filter(x => x.a.due && x.a.due < today);
    if (od.length) out.push({ tone: 'bad', html: nm + ': ' + od.length + ' overdue action item' + (od.length > 1 ? 's' : ''), btn: open });
    const s = energySeries(e, 2);
    if (s.length === 2 && s.every(x => x.energy === 'Heavy')) out.push({ tone: 'watch', html: nm + ': Heavy workload two weeks in a row', btn: open });
    const l = lastSession(e, 'weekly');
    if (l && l.fatigue === 'High') out.push({ tone: 'watch', html: nm + ': high on-call fatigue in the last 1:1', btn: open });
    const pu = pulseOf(e);
    if (pu && pu.score < 50 && daysSince(pu.date) <= 21) out.push({ tone: 'watch', html: nm + ': ' + esc((S.settings.pulseLabel || 'pulse').toLowerCase()) + ' score ' + pu.score + '/100 in the last weekly 1:1', btn: open });
    if (lifeDay() > 90 && !e.idp.finalized) out.push({ tone: 'watch', html: nm + ': IDP not finalized (Day-90 target)', btn: '<button type="button" class="btn tiny" data-act="eng" data-id="' + e.id + '" data-tab="idp">IDP</button>' });
    if (c.monthly.state === 'over') out.push({ tone: 'watch', html: nm + ': monthly career 1:1 overdue', btn: '<button type="button" class="btn tiny" data-act="new-session" data-eid="' + e.id + '" data-type="monthly">Start</button>' });
    const ob = openBlockers(e).filter(x => x.b.needsMe === 'Yes');
    if (ob.length) out.push({ tone: 'watch', html: nm + ': ' + ob.length + ' blocker' + (ob.length > 1 ? 's' : '') + ' waiting on you', btn: open });
  });
  spofSkills().forEach(k => { if (!spofPlan(k.id).backup) out.push({ tone: 'watch', html: '<b>' + esc(k.name) + '</b>: single point of failure without a backup owner', btn: '<button type="button" class="btn tiny" data-act="nav" data-view="skills">Assign</button>' }); });
  const rank = { bad: 0, watch: 1, info: 2 };
  return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
}
function setupHTML() {
  return '<section class="card setup"><div class="kicker">Get started</div><h2>Set up your Manager360 workbench</h2>' +
    '<ol class="steps">' +
    '<li><b>Set Day 1, your team and your framework.</b> The 1-year cadence and every due date count from Day 1; the framework sets tiers, KPIs, questions and 360 dimensions (now: ' + esc(frameworkName(S.settings.framework)) + '). <button type="button" class="btn small" data-act="nav" data-view="settings">Open settings</button></li>' +
    '<li><b>Add your direct reports.</b> Import the team from an Excel template, or add people one at a time. <button type="button" class="btn small primary" data-act="nav" data-view="import">Import from Excel</button> <button type="button" class="btn small" data-act="eng-add">Add engineers</button></li>' +
    '<li><b>Connect a data folder</b> (recommended) — pick a synced folder (OneDrive, Google Drive, Dropbox) so records and exports are backed up. <button type="button" class="btn small" data-act="folder-connect">Connect folder</button></li>' +
    '<li><b>Run your discovery 1:1s</b> in the first 14 days — every engineer gets the same intake questions.</li></ol>' +
    '<p class="muted">Prefer to look around first? <button type="button" class="link-btn" data-act="load-sample">Load the sample team</button> or <button type="button" class="link-btn" data-act="load-sample" data-big="30">a large sample (36 people)</button></p></section>';
}

/* ------------------------------ Lifecycle ------------------------------ */
VIEWS.lifecycle = function () {
  const day = lifeDay(); const ph = phaseFor(day);
  const today = todayISO();
  const doneN = LIFECYCLE.filter(it => lifecycleStatus(it).done).length;
  const html = '<section class="card"><div class="row-between"><div><div class="kicker">' + dayLabel(' of 365') + ' · ' + esc(ph.q) + ' · ' + esc(tx(ph.name)) + '</div>' +
    '<p class="muted">Day 1 ' + (day > 1 ? 'was' : 'is') + ' ' + esc(fmtDate(S.settings.day1)) + '. Items marked <span class="pill info">auto</span> update from your records; tick the others as you complete them.</p></div>' +
    '<div class="big-num">' + doneN + '<small>/' + LIFECYCLE.length + '</small><span>milestones done</span></div></div>' +
    '<div class="fgrid"><div class="field"><label class="lbl" for="lc-day1">Day 1 (start in role)</label><input id="lc-day1" type="date" data-path="settings/day1" value="' + esc(S.settings.day1) + '" data-rerender="1"></div></div></section>' +
    PHASES.map(p => {
      const items = LIFECYCLE.filter(it => it.ph === p.id);
      const cur = p.id === ph.id;
      const from = dayDate(p.from), to = dayDate(p.to);
      return '<section class="card phase' + (cur ? ' current' : '') + '"><header class="phase-head"><div><span class="qtag">' + p.q + '</span><h3>' + esc(tx(p.name)) + '</h3>' +
        '<span class="muted small">Days ' + p.from + '–' + p.to + ' · ' + esc(fmtShort(from)) + ' – ' + esc(fmtDate(to)) + '</span></div>' + (cur ? pill('Current phase', 'info') : '') + '</header>' +
        '<p class="phase-focus">' + esc(tx(p.focus)) + '</p>' +
        '<ul class="lc-list">' + items.map(it => {
          const st = lifecycleStatus(it);
          const late = !st.done && st.dueDate < today;
          const soon = !st.done && !late && daysBetween(today, st.dueDate) <= 14;
          const base = 'manager/lifecycle/' + it.id;
          return '<li class="lc' + (st.done ? ' done' : '') + (late ? ' late' : '') + '">' +
            '<label class="check"><input type="checkbox" data-type="bool" data-path="' + base + '/done" data-lcdate="' + base + '/date" data-rerender="1"' + (st.manual.done ? ' checked' : '') + '><span class="lc-t">' + esc(tx(it.t)) + '</span></label>' +
            '<div class="lc-meta">' + (st.auto ? '<span class="pill ' + (st.auto.done ? 'good' : 'info') + '">auto · ' + esc(tx(st.auto.progress)) + (st.auto.note ? ' ' + esc(tx(st.auto.note)) : '') + '</span>' : '') +
            (st.done ? pill('Done') : late ? pill('Overdue', 'bad') : soon ? pill('Due soon', 'watch') : '<span class="pill muted">Upcoming</span>') +
            '<span class="muted small">due ' + esc(fmtShort(st.dueDate)) + (st.manual.done && st.manual.date ? ' · ticked ' + esc(fmtShort(st.manual.date)) : '') + '</span></div>' +
            '<input type="text" class="lc-note" data-path="' + base + '/notes" value="' + esc(st.manual.notes || '') + '" placeholder="Notes / evidence" aria-label="Notes for ' + esc(tx(it.t)) + '">' +
            '</li>';
        }).join('') + '</ul></section>';
    }).join('') +
    '<section class="card"><header class="sec-head"><h3>Operating rules</h3></header><ul class="tight">' +
    '<li>In an existing team, observe and build trust for 14 days before changing workflows or tools.</li>' +
    '<li>Keep status asynchronous in the tracker; reserve live 1:1 time for blockers, coaching and development.</li>' +
    '<li>Log impact continuously so appraisals and promotion cases rest on evidence, not recency.</li>' +
    '<li>Keep private notes (retention, flight risk, succession, compensation) out of shared 1:1 documents — this workbench exports them only to the Confidential folder.</li>' +
    '<li>Baseline team metrics for 30 days (a calibration shadow month) before launching scorecards.</li></ul></section>';
  return { title: '1-year lifecycle', sub: 'Integrate → stabilize → standardize → scale → review', html };
};

/* ------------------------------ Skill matrix & SPOF ------------------------------ */
VIEWS.skills = function () {
  const eng = activeEngineers();
  const skills = S.settings.skills;
  if (!eng.length) return { title: 'Skill matrix & SPOF', html: '<div class="card empty-state"><p>Add engineers first.</p><button type="button" class="btn primary" data-act="eng-add">Add engineers</button></div>' };
  const head = '<tr><th class="sk-h">Skill</th>' + eng.map(e => '<th class="eh" title="' + esc(e.name) + '"><span class="avatar xs" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span><span class="eh-n">' + esc(e.name.split(' ')[0]) + '</span></th>').join('') + '<th>Coverage</th></tr>';
  const cats = OPT.skillCat.concat(Array.from(new Set(skills.map(k => k.cat))).filter(c => OPT.skillCat.indexOf(c) < 0));
  let body = '';
  cats.forEach(cat => {
    const ks = skills.filter(k => (k.cat || 'Technical') === cat);
    if (!ks.length) return;
    body += '<tr class="cat-row"><th colspan="' + (eng.length + 2) + '">' + esc(cat) + '</th></tr>';
    ks.forEach(k => {
      const cv = coverage(k.id);
      body += '<tr><th class="sk">' + esc(k.name) + '</th>' + eng.map(e => {
        const v = level(e, k.id);
        return '<td><select class="lvl lvl-' + (v == null ? 'x' : v) + '" data-type="number" data-rerender="1" data-path="engineers/#' + e.id + '/skills/' + k.id + '" aria-label="' + esc(e.name + ' — ' + k.name) + '">' +
          '<option value=""' + (v == null ? ' selected' : '') + '>·</option>' + [0, 1, 2, 3].map(n => '<option value="' + n + '"' + (v === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></td>';
      }).join('') + '<td class="cov">' + cv.count + ' ' + (!cv.rated ? pill('Not rated', 'muted') : cv.gap ? pill('Gap', 'bad') : cv.spof ? pill('SPOF', 'bad') : pill('OK', 'good')) + '</td></tr>';
    });
  });
  const sp = spofSkills();
  const planned = skills.filter(k => coverage(k.id).spof || spofPlan(k.id).backup);
  const engOpts = engineerOptions();
  const planRows = planned.map(k => {
    const p = spofPlan(k.id); const cv = coverage(k.id); const base = 'manager/spof/' + k.id;
    return '<tr><th class="sk">' + esc(k.name) + (cv.spof ? ' ' + pill(cv.gap ? 'Gap' : 'SPOF', 'bad') : '') + '</th>' +
      '<td>' + (cv.who.map(e => esc(e.name.split(' ')[0])).join(', ') || '<span class="muted">nobody at ' + S.settings.spofLevel + '+</span>') + '</td>' +
      '<td><select data-path="' + base + '/primary" aria-label="Primary owner">' + selOpts(engOpts, p.primary, false) + '</select></td>' +
      '<td><select data-path="' + base + '/backup" data-rerender="1" aria-label="Backup owner">' + selOpts(engOpts, p.backup, false) + '</select></td>' +
      '<td><select data-path="' + base + '/status" aria-label="Shadowing status">' + selOpts(optList(OPT.shadow), p.status, false) + '</select></td>' +
      '<td><input type="date" data-path="' + base + '/drill" value="' + esc(p.drill) + '" aria-label="Last drill"></td>' +
      '<td><input type="text" data-path="' + base + '/runbook" value="' + esc(p.runbook) + '" placeholder="Runbook link or name" aria-label="Runbook"></td></tr>';
  }).join('');
  const html = '<section class="card"><div class="row-between wrap"><div class="legend">' + LEVELS.map(l => '<span><span class="lvl-chip lvl-' + l.v + '">' + l.v + '</span>' + esc(l.l.split('·')[1]) + '</span>').join('') + '</div>' +
    '<div class="inline-fields"><label>Counts as coverage at level <select data-path="settings/spofLevel" data-type="number" data-rerender="1">' + [1, 2, 3].map(n => '<option value="' + n + '"' + (Number(S.settings.spofLevel) === n ? ' selected' : '') + '>' + n + '+</option>').join('') + '</select></label>' +
    '<label>SPOF when fewer than <input type="number" min="1" max="9" data-path="settings/spofMin" data-type="number" data-rerender="1" value="' + esc(S.settings.spofMin) + '"> people</label></div></div>' +
    '<div class="table-scroll"><table class="matrix">' + '<thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
    '<p class="muted small">Edit the skill list in Settings. Ratings save as you change them.</p></section>' +
    '<section class="card"><header class="sec-head"><h3>SPOF backup plan</h3><span class="muted small">' + sp.length + ' SPOF skill' + (sp.length === 1 ? '' : 's') + '</span></header>' +
    '<p class="sec-help">Assign a backup owner for every single point of failure, track shadowing and verify with a live drill (lifecycle Q2).</p>' +
    (planned.length ? '<div class="table-scroll"><table class="plain"><thead><tr><th>Skill</th><th>Qualified now</th><th>Primary owner</th><th>Backup owner</th><th>Shadowing</th><th>Last drill</th><th>Runbook</th></tr></thead><tbody>' + planRows + '</tbody></table></div>' : '<p class="muted">No single points of failure right now.</p>') + '</section>';
  return { title: 'Skill matrix & SPOF', sub: 'Technical and functional skills on a 0–3 scale', html };
};

/* ------------------------------ Upward 1:1s ------------------------------ */
VIEWS.upward = function () {
  const items = S.manager.upward.slice().sort(byDateDesc());
  const sel = pickSel(items);
  const rec = items.find(i => i.id === sel);
  const news = '<button type="button" class="btn primary small" data-act="new-up" data-type="Weekly sync">' + icon('plus') + 'Manager sync</button>' +
    '<button type="button" class="btn small" data-act="new-up" data-type="Quarterly business & talent review">QBR</button>' +
    '<button type="button" class="btn small" data-act="new-up" data-type="Skip-level">Skip-level</button>';
  let form = '';
  if (rec) {
    const base = 'manager/upward/#' + rec.id;
    const isQ = /Quarterly/.test(rec.type);
    form = recHead(rec.type || 'Upward 1:1', esc(fmtDate(rec.date)) + (rec.with ? ' · with ' + esc(rec.with) : ''),
      '<button type="button" class="btn small" data-act="copy-agenda-up" data-id="' + rec.id + '">' + icon('copy') + 'Copy agenda</button>' +
      '<button type="button" class="btn small" data-act="export" data-what="team-upward">' + icon('readme') + 'Word log</button>' + delBtn('manager/upward', rec.id, 'upward 1:1')) +
      '<div class="banner soft">' + icon('up') + '<div>Strategic alignment and risk management — not a raw status readout.</div></div>' +
      (isQ ? qbrPanel() : '') + renderSections(UPWARD_SECTIONS, base, rec, { numbered: true });
  }
  return {
    title: 'Upward 1:1s', sub: 'With ' + esc(S.settings.myManager || 'my manager') + ' and cross-functional stakeholders',
    html: collectionHTML({ items, sel, news, form, empty: 'No upward 1:1s yet.', label: it => ({ title: (it.type || 'Sync').replace('Quarterly business & talent review', 'QBR'), sub: fmtDate(it.date), extra: clip((it.wins || []).map(w => w.win).filter(Boolean)[0] || it.signals || '', 70) }) })
  };
};
function qbrPanel() {
  const d = scoreDistribution(curPeriod());
  const sp = spofSkills();
  const succ = activeEngineers().map(e => ({ e, p: privOf(e.id) })).filter(x => x.p.succReady);
  return '<section class="card auto-panel"><header class="sec-head"><h3>Live data for this review</h3><span class="muted small">from your records</span></header><div class="mini-kpis">' +
    '<div><b>' + d['On track'] + '</b><span>on track</span></div><div><b>' + d.Watch + '</b><span>watch</span></div><div><b>' + d['Off track'] + '</b><span>off track</span></div>' +
    '<div><b>' + sp.length + '</b><span>SPOF skills</span></div><div><b>' + activeEngineers().filter(e => e.targetTier).length + '</b><span>promotion candidates</span></div></div>' +
    '<div class="private-inline"><span class="mini-h">' + icon('lock') + 'Succession readiness (manager-only)</span>' + (succ.length ? succ.map(x => '<span class="echip">' + esc(x.e.name) + ' · ' + esc(x.p.succReady) + '</span>').join('') : '<span class="muted small">Not recorded yet</span>') + '</div></section>';
}

/* ------------------------------ Weekly wrap-up ------------------------------ */
VIEWS.wrapup = function () {
  const items = S.manager.wrapups.slice().sort(byDateDesc('weekOf'));
  const sel = pickSel(items);
  const rec = items.find(i => i.id === sel);
  const ws = weekStartISO(todayISO(), S.settings.weekStart);
  const hasCur = items.some(i => i.weekOf === ws);
  const news = hasCur ? '<button type="button" class="btn small" data-act="wrap-open">' + icon('timer') + 'This week</button>' : '<button type="button" class="btn primary small" data-act="wrap-open">' + icon('plus') + 'Start this week</button>';
  let form = '';
  if (rec) {
    const base = 'manager/wrapups/#' + rec.id;
    const wEnd = addDays(rec.weekOf, 6);
    const week = [];
    activeEngineers().forEach(e => sessionsOf(e, 'weekly').filter(s => s.date >= rec.weekOf && s.date <= wEnd).forEach(s => week.push({ e, s })));
    const seg1Table = week.length ? '<div class="table-scroll"><table class="plain"><thead><tr><th>Engineer</th><th>Date</th><th>Top win</th><th>Energy</th><th>Fatigue</th></tr></thead><tbody>' +
      week.map(x => '<tr><td>' + esc(x.e.name) + '</td><td>' + esc(fmtShort(x.s.date)) + '</td><td class="long">' + esc(clip(x.s.topWin, 90)) + '</td><td>' + pill(x.s.energy) + '</td><td>' + pill(x.s.fatigue) + '</td></tr>').join('') + '</tbody></table></div>'
      : '<p class="muted">No weekly 1:1s recorded in this week yet.</p>';
    const spRows = S.settings.skills.filter(k => spofPlan(k.id).backup).map(k => { const p = spofPlan(k.id); const b = engById(p.backup); return '<li><b>' + esc(k.name) + '</b> → ' + esc(b ? b.name : '—') + ' · ' + pill(p.status || 'Not started') + '</li>'; }).join('');
    const engOpts = engineerOptions();
    const hyg = { k: 'hygiene', t: 'rows', add: 'Add spot check', cols: [{ k: 'eng', l: 'Engineer', t: 'select', o: engOpts, w: 2 }, { k: 'tickets', l: 'Tickets checked', t: 'number', w: 1.2 }, { k: 'issues', l: 'Issues found', t: 'number', w: 1.2 }, { k: 'note', l: 'Note', t: 'text', w: 3 }] };
    const road = { k: 'roadmap', t: 'rows', add: 'Add milestone', cols: [{ k: 'name', l: 'Roadmap milestone', t: 'text', w: 3 }, { k: 'owner', l: 'Owner', t: 'text', w: 1.5 }, { k: 'pct', l: '% done', t: 'number', w: 1 }, { k: 'due', l: 'Due', t: 'date', w: 1.6 }] };
    FIELD_REG[base + '/hygiene'] = hyg; FIELD_REG['manager/roadmap'] = road;
    form = recHead('Wrap-up · week of ' + fmtDate(rec.weekOf), rec.done ? 'Completed' + (rec.doneAt ? ' ' + esc(fmtShort(rec.doneAt)) : '') : 'In progress',
      '<button type="button" class="btn small" data-act="export" data-what="team-wrapups">' + icon('readme') + 'Word log</button>' + delBtn('manager/wrapups', rec.id, 'wrap-up')) +
      timerHTML() +
      '<section class="card form-sec seg" data-seg="0"><header class="sec-head"><h3><span class="sec-n">1</span>Transfer from this week’s 1:1s</h3><span class="timebox">' + icon('timer') + 'min 0–4</span></header>' +
      '<p class="sec-help">Wins, kudos, on-call load shifts — and retention signals, which go straight to the private tracker.</p>' + seg1Table +
      '<div class="fgrid">' + renderField({ k: 'kudos', l: 'Wins & kudos to recognise', t: 'textarea' }, base, rec) + renderField({ k: 'oncall', l: 'On-call load shifts', t: 'textarea' }, base, rec) + '</div>' +
      '<div class="private-inline">' + icon('lock') + '<span class="mini-h">Retention signal → private tracker</span><select id="ret-eng" aria-label="Engineer">' + selOpts(engOpts, '', false) + '</select><input id="ret-note" type="text" placeholder="Signal (never exported to shared files)" aria-label="Retention signal"><button type="button" class="btn small" data-act="ret-add">Add</button></div></section>' +
      '<section class="card form-sec seg" data-seg="1"><header class="sec-head"><h3><span class="sec-n">2</span>Audit SLA, backlog and hygiene</h3><span class="timebox">' + icon('timer') + 'min 4–9</span></header>' +
      '<div class="fgrid three">' + renderField({ k: 'sla', l: '7-day SLA attainment (%)', t: 'number' }, base, rec) + renderField({ k: 'aging', l: 'Aging backlog > 5 days', t: 'number' }, base, rec) + renderField({ k: 'reopen', l: 'Reopen rate (%)', t: 'number' }, base, rec) + '</div>' +
      '<div class="fgrid">' + '<div class="field full"><span class="lbl">Ticket hygiene spot checks (3–5 tickets per engineer)</span>' + rowsHTML(hyg, base + '/hygiene', rec.hygiene || [], rec, {}) +
      '<button type="button" class="link-btn" data-act="hyg-all" data-id="' + rec.id + '">Add a row for every engineer</button></div></div></section>' +
      '<section class="card form-sec seg" data-seg="2"><header class="sec-head"><h3><span class="sec-n">3</span>Roadmap & SPOF shadowing</h3><span class="timebox">' + icon('timer') + 'min 9–12</span></header>' +
      '<div class="fgrid"><div class="field full"><span class="lbl">Team roadmap (kept across weeks — the wrap-up stores a snapshot when you complete it)</span>' + rowsHTML(road, 'manager/roadmap', S.manager.roadmap, null, {}) + '</div>' +
      '<div class="field full"><span class="lbl">SPOF backup shadowing</span>' + (spRows ? '<ul class="tight">' + spRows + '</ul>' : '<p class="muted">No backups assigned yet — see Skill matrix & SPOF.</p>') + '</div>' +
      renderField({ k: 'spofNotes', l: 'Shadowing progress notes', t: 'textarea', w: 2 }, base, rec) + '</div></section>' +
      '<section class="card form-sec seg" data-seg="3"><header class="sec-head"><h3><span class="sec-n">4</span>Set up next week</h3><span class="timebox">' + icon('timer') + 'min 12–15</span></header>' +
      '<div class="fgrid">' + renderField({ k: 'priority', l: '1 top team priority for next week', t: 'text', w: 2 }, base, rec) + renderField({ k: 'signal', l: '1 commercial / stakeholder signal', t: 'text', w: 2 }, base, rec) + '</div>' +
      '<div class="row-end">' + (rec.done ? '<button type="button" class="btn" data-act="wrap-done" data-id="' + rec.id + '" data-v="0">Reopen</button>' : '<button type="button" class="btn primary" data-act="wrap-done" data-id="' + rec.id + '" data-v="1">' + icon('check') + 'Complete wrap-up</button>') + '</div></section>';
  }
  return {
    title: 'Weekly wrap-up', sub: 'A fixed 15 minutes at the end of every work week',
    html: collectionHTML({ items, sel, news, form, empty: 'No wrap-ups yet.', label: it => ({ title: 'Week of ' + fmtShort(it.weekOf), sub: it.done ? 'Completed' : 'In progress', tag: it.sla != null ? 'SLA ' + fmtMetric(it.sla, '%') : '', extra: it.priority ? 'Priority: ' + it.priority : '' }) }),
    after: updateTimer
  };
};
function timerHTML() {
  return '<section class="card timer-card"><div class="timer-face"><span id="timer-clock">00:00</span><span class="muted small">of 15:00</span></div>' +
    '<div class="timer-segs">' + ['Transfer', 'Audit', 'Roadmap & SPOF', 'Next week'].map((s, i) => '<span class="tseg" data-tseg="' + i + '">' + esc(s) + '</span>').join('') + '</div>' +
    '<div class="timer-btns"><button type="button" class="btn small primary" data-act="timer" data-v="toggle" id="timer-toggle">' + icon(UI.timer.running ? 'pause' : 'play') + (UI.timer.running ? 'Pause' : 'Start') + '</button>' +
    '<button type="button" class="btn small" data-act="timer" data-v="reset">' + icon('reset') + 'Reset</button></div></section>';
}

/* ------------------------------ Executive reviews ------------------------------ */
VIEWS.exec = function () {
  const items = S.manager.exec.slice().sort(byDateDesc());
  const sel = pickSel(items);
  const rec = items.find(i => i.id === sel);
  const news = EXEC_ORDER.map((t, i) => '<button type="button" class="btn small' + (i === 0 ? ' primary' : '') + '" data-act="new-exec" data-type="' + t + '">' + icon('plus') + esc(EXEC_TYPES[t].short) + '</button>').join('');
  let form = '';
  if (rec) {
    const T = EXEC_TYPES[rec.type] || EXEC_TYPES.day90;
    const base = 'manager/exec/#' + rec.id;
    const deck = rec.type !== 'efficiency';
    form = recHead(T.label, esc(fmtDate(rec.date)) + (rec.period ? ' · ' + esc(rec.period) : '') + (rec.year ? ' · ' + esc(rec.year) : ''),
      (deck ? '<button type="button" class="btn small primary" data-act="export" data-what="exec-pptx" data-id="' + rec.id + '">' + icon('deck') + 'PowerPoint</button>' : '') +
      '<button type="button" class="btn small" data-act="export" data-what="exec-docx" data-id="' + rec.id + '">' + icon('readme') + 'Word</button>' + delBtn('manager/exec', rec.id, 'review')) +
      '<section class="card"><label class="check"><input type="checkbox" data-type="bool" data-path="' + base + '/delivered" data-rerender="1"' + (rec.delivered ? ' checked' : '') + '><span>Delivered / agreed with ' + esc(S.settings.myManager || 'my manager') + '</span></label></section>' +
      (rec.type === 'qbr' ? qbrPanel() : '') + renderSections(T.sections, base, rec, { numbered: true });
  }
  return {
    title: 'Executive reviews', sub: 'Day-90 review, quarterly business & talent reviews, efficiency audit and next-year plan',
    html: collectionHTML({ items, sel, news, form, empty: 'No reviews yet.', label: it => ({ title: (EXEC_TYPES[it.type] || {}).short || it.type, sub: fmtDate(it.date) + (it.period ? ' · ' + it.period : ''), tag: it.delivered ? 'Done' : '' }) })
  };
};

/* ------------------------------ Manager README & my 360 ------------------------------ */
VIEWS.self = function () {
  const sub = UI.route.sub || 'readme';
  const tabs = '<nav class="tabs" aria-label="Sections">' + [['readme', 'Manager README'], ['my360', 'My 360 feedback']].map(t => '<button type="button" class="tab' + (sub === t[0] ? ' on' : '') + '" data-act="sub" data-sub="' + t[0] + '">' + esc(t[1]) + '</button>').join('') + '</nav>';
  let html = '';
  if (sub === 'readme') {
    html = recHead('Manager README', 'One page on how you work — share it in Days 15–30.', '<button type="button" class="btn small primary" data-act="export" data-what="team-readme">' + icon('readme') + 'Export Word</button>') +
      renderSections(README_SECTIONS, 'manager/readme', S.manager.readme, {});
  } else {
    const items = S.manager.self360.slice().sort(byDateDesc('opened'));
    const sel = pickSel(items);
    const rec = items.find(i => i.id === sel);
    const news = '<button type="button" class="btn primary small" data-act="new-cycle" data-scope="mgr" data-type="Mid-year pulse">' + icon('plus') + 'Mid-year pulse</button><button type="button" class="btn small" data-act="new-cycle" data-scope="mgr" data-type="Annual review">Annual</button>';
    const form = rec ? recHead('My ' + rec.type + ' · ' + (rec.period || ''), (rec.responses || []).length + ' responses · ' + esc(rec.status || ''),
      '<button type="button" class="btn small" data-act="export" data-what="team-my360">' + icon('readme') + 'Word summary</button>' + delBtn('manager/self360', rec.id, '360 cycle')) +
      cycleFormHTML('manager/self360/#' + rec.id, rec, 'mgr', null) : '';
    html = collectionHTML({ items, sel, news, form, empty: 'No 360 cycles for you yet.', label: it => ({ title: it.type, sub: (it.period || '') + ' · ' + (it.responses || []).length + ' responses', tag: it.status }) });
  }
  return { title: 'My README & 360', sub: 'Upward feedback from your team, peers, stakeholders and manager', html: tabs + html };
};

/* ------------------------------ 360 cycle form (shared by engineers and me) ------------------------------ */
function fbLabel(k) { const p = S.settings.fbPrompts || {}; return p[k] || (k === 'keep' ? 'Strengths — keep doing' : 'Development — start / change'); }
function cycleFormHTML(base, cy, kind, eng) {
  const persp = S.settings.perspectives[kind] || [];
  const meta = '<section class="card form-sec"><header class="sec-head"><h3><span class="sec-n">1</span>Cycle</h3></header><div class="fgrid">' + CYCLE_META.map(f => renderField(f, base, cy, { eng })).join('') + '</div></section>';
  const resp = (cy.responses || []).map((r, i) => {
    const p = persp.find(x => x.id === r.persp) || persp[0];
    const rb = base + '/responses/#' + r.id;
    return '<div class="resp"><div class="resp-head"><span class="resp-n">#' + (i + 1) + '</span>' +
      '<select data-path="' + esc(rb + '/persp') + '" data-rerender="1" aria-label="Perspective">' + selOpts(persp.map(x => ({ v: x.id, l: x.name })), r.persp, false) + '</select>' +
      '<input type="text" data-path="' + esc(rb + '/who') + '" value="' + esc(r.who) + '" placeholder="Respondent (optional — leave blank for anonymous)" aria-label="Respondent">' +
      '<button type="button" class="icon-btn del" data-act="row-del" data-path="' + esc(base + '/responses') + '" data-id="' + esc(r.id) + '" aria-label="Remove response">' + icon('trash') + '</button></div>' +
      (p && p.dims.length ? '<div class="dims">' + p.dims.map(d => '<div class="dim"><span>' + esc(d) + '</span>' + chipsHTML(rb + '/ratings/' + segKey(d), [1, 2, 3, 4, 5].map(n => ({ v: n, l: String(n) })), r.ratings ? r.ratings[d] : null) + '</div>').join('') + '</div>' : '') +
      '<div class="fgrid">' + renderField({ k: 'strengths', l: fbLabel('keep'), t: 'textarea', rows: 2 }, rb, r) + renderField({ k: 'develop', l: fbLabel('change'), t: 'textarea', rows: 2 }, rb, r) + '</div></div>';
  }).join('');
  const av = cycleAverages(cy, kind).filter(x => x.n);
  const avHTML = av.length ? '<div class="table-scroll"><table class="plain"><thead><tr><th>Perspective</th><th>Dimension</th><th>Average (1–5)</th><th>Responses</th></tr></thead><tbody>' +
    av.map(x => '<tr><td>' + esc(x.persp) + '</td><td>' + esc(x.dim) + '</td><td><span class="bar"><span style="width:' + (x.avg / 5 * 100).toFixed(0) + '%"></span></span> ' + x.avg.toFixed(1) + '</td><td>' + x.n + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Averages appear once ratings are recorded.</p>';
  const respSec = '<section class="card form-sec"><header class="sec-head"><h3><span class="sec-n">2</span>Responses</h3><span class="muted small">' + (cy.responses || []).length + ' recorded</span></header>' +
    '<p class="sec-help">' + esc(persp.map(p => p.name).join(' · ')) + '. Ratings 1 (rarely) – 5 (consistently).</p>' + resp +
    '<button type="button" class="btn small" data-act="resp-add" data-path="' + esc(base + '/responses') + '" data-kind="' + kind + '">' + icon('plus') + 'Add response</button></section>' +
    '<section class="card form-sec"><header class="sec-head"><h3><span class="sec-n">3</span>Averages</h3></header>' + avHTML + '</section>';
  const synth = '<section class="card form-sec"><header class="sec-head"><h3><span class="sec-n">4</span>Synthesis: 2 Keep + 2 Commit</h3></header>' +
    '<p class="sec-help">Translate the cycle into two behaviors to keep and two concrete commitments — then track them in monthly 1:1s.</p>' +
    '<div class="fgrid">' + SYNTH_FIELDS.map(f => renderField(f, base + '/synth', cy.synth || {}, { eng, rec: cy, kind, cyclePath: base })).join('') + '</div></section>';
  return meta + respSec + synth;
}

/* ------------------------------ Save & export ------------------------------
   Files are always offered in the same order: Excel, then PowerPoint, then Word. */
const WORD_DOCS = [
  { id: 'notes', s: '1:1 notes', l: 'Shared 1:1 notes log' },
  { id: 'idp', s: 'IDP', l: 'Individual Development Plan' },
  { id: 'evidence', s: 'Evidence', l: 'Promotion Evidence Doc' },
  { id: 'f360', s: '360', l: '360 feedback summary' },
  { id: 'review', s: 'Review', l: 'Review packet (mid-year / annual)' }
];
const TEAM_FILES = [
  { id: 'team-xlsx', l: 'Team workbook', d: 'Dashboard, heat maps, roster, scorecards, skills, SPOF, IDPs and logs', ft: 'xlsx' },
  { id: 'team-insights', l: 'Team insights deck', d: 'Tiles, charts, heat maps and people cards', ft: 'pptx' },
  { id: 'team-qbr', l: 'Quarterly business & talent review', d: 'Deck for your manager', ft: 'pptx' },
  { id: 'team-day90', l: 'Day-90 executive review', d: 'Deck for your manager', ft: 'pptx' },
  { id: 'team-nextyear', l: 'Next-year operating plan', d: 'Capacity, skills roadmap and KPIs', ft: 'pptx' },
  { id: 'team-insights-doc', l: 'Team insights report', d: 'The insights as a Word report with charts', ft: 'docx' },
  { id: 'team-readme', l: 'Manager README', d: 'How you work — share in Days 15–30', ft: 'docx' },
  { id: 'team-upward', l: 'Upward 1:1 log', d: 'Syncs, QBRs and skip-levels', ft: 'docx' },
  { id: 'team-wrapups', l: 'Weekly wrap-up log', d: 'Your 15-minute end-of-week reviews', ft: 'docx' },
  { id: 'team-execdocs', l: 'Executive reviews', d: 'Every review as a document', ft: 'docx' },
  { id: 'team-my360', l: 'My 360 summary', d: 'Feedback about you, Keep and Commit', ft: 'docx' }
];
const FT_ORDER = ['xlsx', 'pptx', 'docx'];
function fileBtn(ft, label, attrs, title) {
  return '<button type="button" class="fbtn" ' + attrs + (title ? ' title="' + esc(title) + '"' : '') + '>' + ftIcon(ft) + '<span>' + esc(tx(label)) + '</span></button>';
}
function fileCard(f) {
  return '<button type="button" class="fcard" data-act="export" data-what="' + f.id + '">' + ftIcon(f.ft) + '<span class="fc-txt"><b>' + esc(tx(f.l)) + '</b><span>' + esc(tx(f.d || '')) + '</span></span>' + icon('save', 'fc-dl') + '</button>';
}
function fileGroups(list) {
  return '<div class="fgroups">' + FT_ORDER.map(ft => {
    const items = list.filter(f => f.ft === ft);
    if (!items.length) return '';
    return '<div class="fgroup"><div class="fgroup-h">' + ftIcon(ft) + FT[ft][1] + '</div><div class="fgroup-list">' + items.map(fileCard).join('') + '</div></div>';
  }).join('') + '</div>';
}
VIEWS.exports = function () {
  const eng = S.engineers;
  const folderOn = Store.dir && Store.dirPerm === 'granted';
  let where;
  if (ENV.crossOrigin) {
    where = '<div class="where warn"><span class="where-ic">' + icon('warn') + '</span><div class="where-txt"><h3>Downloads may be blocked in this preview</h3>' +
      '<p>The workbench is open inside a preview window. Files are generated, but previews often stop them from downloading and cannot save into folders. Open the workbench in Microsoft Edge or Google Chrome to save files reliably.</p></div>' +
      '<div class="where-act"><button type="button" class="btn small primary" data-act="embed-help">' + icon('external') + 'How to open it</button><button type="button" class="btn small" data-act="records-copy">' + icon('clipboard') + 'Copy my records</button></div></div>';
  } else if (Store.dir) {
    where = folderOn
      ? '<div class="where good"><span class="where-ic">' + icon('folder') + '</span><div class="where-txt"><h3>Saving into “' + esc(Store.dirName) + '”</h3><p>Files go to <code>' + esc(tx('Engineers')) + '/&lt;name&gt;/</code>, <code>Team/</code> and <code>Confidential - manager only/</code>. Your records file <code>' + DATA_FILE + '</code> updates automatically.</p></div>' +
        '<div class="where-act"><button type="button" class="btn small" data-act="folder-connect">' + icon('folder') + 'Change folder</button><button type="button" class="btn small ghost" data-act="folder-disconnect">Disconnect</button></div></div>'
      : '<div class="where watch"><span class="where-ic">' + icon('folder') + '</span><div class="where-txt"><h3>Folder “' + esc(Store.dirName) + '” needs permission</h3><p>The browser asks again after it restarts. Until then, files download instead.</p></div>' +
        '<div class="where-act"><button type="button" class="btn small primary" data-act="folder-reconnect">Reconnect folder</button></div></div>';
  } else {
    where = '<div class="where"><span class="where-ic">' + icon('save') + '</span><div class="where-txt"><h3>Files download to your Downloads folder</h3><p>' +
      (Store.fsSupported ? 'One file downloads as it is; several arrive as one .zip with the same folders. Connect a folder — ideally a synced one such as OneDrive — to save straight into an organised folder tree instead.'
        : 'One file downloads as it is; several arrive as one .zip with the same folders. Folder saving needs Microsoft Edge or Google Chrome.') + '</p></div>' +
      '<div class="where-act">' + (Store.fsSupported ? '<button type="button" class="btn small primary" data-act="folder-connect">' + icon('folder') + 'Connect a folder</button>' : '') +
      '<button type="button" class="btn small" data-act="files-open">' + icon('file') + 'Your files' + (UI.files.length ? ' (' + UI.files.length + ')' : '') + '</button></div></div>';
  }
  const engRows = eng.map(e => '<tr><td><button type="button" class="echip linkish" data-act="eng" data-id="' + e.id + '"><span class="avatar xs" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span>' + esc(e.name) + '</button></td>' +
    '<td data-label="Excel">' + fileBtn('xlsx', '360 record', 'data-act="export" data-what="eng-xlsx" data-eid="' + e.id + '"', 'Excel: every activity in one workbook') + '</td>' +
    '<td data-label="PowerPoint">' + fileBtn('pptx', 'Talent review', 'data-act="export" data-what="eng-pptx" data-eid="' + e.id + '"', 'PowerPoint: talent review deck') + '</td>' +
    '<td class="btn-cell" data-label="Word">' + WORD_DOCS.map(d => fileBtn('docx', d.s, 'data-act="export" data-what="eng-docx" data-doc="' + d.id + '" data-eid="' + e.id + '"', 'Word: ' + d.l)).join('') + '</td>' +
    '<td class="all-cell"><button type="button" class="btn tiny primary" data-act="export" data-what="eng-all" data-eid="' + e.id + '">' + icon('save') + 'All 7</button></td></tr>').join('');
  const html =
    '<section class="card where-card">' + where + '</section>' +
    '<section class="card gen-all"><div class="ga-txt"><h3>Everything at once</h3><p class="sec-help">For each engineer: an <b>Excel</b> 360 record, a <b>PowerPoint</b> talent review and five <b>Word</b> documents. For the team: the Excel workbook, PowerPoint review decks and Word logs. The confidential tracker stays in its own folder.</p></div>' +
    '<div class="btn-row"><button type="button" class="btn primary" data-main="1" data-act="export" data-what="all">' + icon('save') + 'Generate all files</button>' +
    '<button type="button" class="btn" data-act="export" data-what="shared">Everything except confidential</button></div></section>' +
    '<section class="card"><header class="sec-head"><h3>Per engineer</h3><span class="muted small">Shareable with the engineer — no private notes</span></header>' +
    (eng.length ? '<div class="table-scroll"><table class="plain exp"><thead><tr><th>Engineer</th><th>' + ftIcon('xlsx') + 'Excel</th><th>' + ftIcon('pptx') + 'PowerPoint</th><th>' + ftIcon('docx') + 'Word</th><th></th></tr></thead><tbody>' + engRows + '</tbody></table></div>'
      : '<div class="empty-mini">No engineers yet. <button type="button" class="link-btn" data-act="eng-add">Add engineers</button> or <button type="button" class="link-btn" data-act="nav" data-view="import">import them from Excel</button>.</div>') +
    (eng.length ? '<p class="muted small exp-legend">' + ftIcon('docx') + WORD_DOCS.map(d => '<b>' + esc(d.s) + '</b> ' + esc(d.l)).join(' · ') + '</p>' : '') +
    '</section>' +
    '<section class="card"><header class="sec-head"><h3>Team & upward</h3><span class="muted small">For you and your manager</span></header>' + fileGroups(TEAM_FILES) + '</section>' +
    '<section class="card confidential"><header class="sec-head"><h3>' + icon('lock') + 'Confidential — manager only</h3><span class="muted small">Never included in shared files</span></header>' +
    '<p class="sec-help">Retention signals, flight risk, succession and compensation notes.</p>' +
    fileGroups([{ id: 'conf-xlsx', l: 'Private manager tracker', d: 'Retention, succession and ratings in one sheet', ft: 'xlsx' }, { id: 'conf-docx', l: 'Private manager notes', d: 'Every private note, per engineer', ft: 'docx' }]) + '</section>' +
    '<div class="two-col even">' +
    '<section class="card"><header class="sec-head"><h3>' + icon('clipboard') + 'Backup & restore</h3></header><p class="sec-help">Records save automatically in this browser' + (Store.dir ? ' and in your data folder' : '') + '. Keep an extra backup before big changes, or move your records to another PC or browser.</p>' +
    '<div class="btn-row"><button type="button" class="btn" data-act="backup">' + ftIcon('json') + 'Download backup</button>' +
    '<label class="btn file-btn">' + icon('upload') + 'Restore from a backup file<input type="file" accept=".json,application/json" data-act-change="restore" hidden></label></div>' +
    '<div class="btn-row"><button type="button" class="btn small ghost" data-act="records-copy">' + icon('copy') + 'Copy my records</button><button type="button" class="btn small ghost" data-act="records-paste">' + icon('clipboard') + 'Paste records</button></div></section>' +
    '<section class="card"><header class="sec-head"><h3>' + icon('upload') + 'Bulk import</h3></header><p class="sec-help">Fill Excel templates for your team, skills, KPIs, levels, questions, 360 feedback, impact and development plans — then upload them in one go.</p><button type="button" class="btn" data-act="nav" data-view="import">' + icon('upload') + 'Open Import & templates</button></section></div>';
  return { title: 'Save & export', sub: 'Excel, PowerPoint and Word — generated on this PC from your records', html };
};

/* ------------------------------ Settings ------------------------------ */
VIEWS.settings = function () {
  const st = S.settings;
  const fw = PRESETS[st.framework];
  const sec = (id, title, help, body) => '<section class="card form-sec" id="set-' + id + '"><header class="sec-head"><h3>' + esc(tx(title)) + '</h3></header>' + (help ? '<p class="sec-help">' + help + '</p>' : '') + body + '</section>';
  const grid = (fields, base, rec) => '<div class="fgrid">' + fields.map(f => renderField(f, base || 'settings', rec || st)).join('') + '</div>';
  const toc = '<nav class="set-toc" aria-label="Settings sections">' + [['org', 'Organisation & framework'], ['look', 'Appearance'], ['team', 'You & your team'], ['skills', 'Skills'], ['metrics', 'Scorecard KPIs'], ['tiers', 'Tiers & rubric'], ['questions', 'Conversation questions'], ['f360', '360 feedback'], ['culture', 'Values, impact & ratings'], ['data', 'Data']]
    .map(t => '<a href="#set-' + t[0] + '" data-act="jump" data-to="set-' + t[0] + '">' + esc(tx(t[1])) + '</a>').join('') + '</nav>';

  const orgFields = [
    { k: 'orgName', l: 'Organisation', t: 'text', ph: 'e.g. Contoso Ltd', rerenderOnChange: true, w: 2 },
    { k: 'terms/person', l: 'We call a team member…', t: 'text', ph: 'Engineer', raw: true, rerenderOnChange: true, help: 'Singular, e.g. Engineer, Team member, Consultant, Agent' },
    { k: 'terms/people', l: '…and several of them', t: 'text', ph: plural((st.terms || {}).person || 'Engineer'), raw: true, rerenderOnChange: true, help: 'Leave empty to add an s automatically' },
    { k: 'terms/level', l: 'We call a career step…', t: 'text', ph: 'Tier', raw: true, rerenderOnChange: true, help: 'e.g. Tier, Level, Grade, Band, Career stage' },
    { k: 'terms/levels', l: '…and several of them', t: 'text', ph: plural((st.terms || {}).level || 'Tier'), raw: true, rerenderOnChange: true, help: 'Leave empty to add an s automatically' },
    { k: 'periodMode', l: 'Quarter labels', t: 'select', noBlank: true, rerender: true, o: [{ v: 'fiscal', l: 'Fiscal year (' + periodLabel(todayISO(), 'fiscal') + ')' }, { v: 'calendar', l: 'Calendar quarters (' + periodLabel(todayISO(), 'calendar') + ')' }] },
    { k: 'fyStart', l: 'Fiscal year starts in', t: 'select', num: true, noBlank: true, rerender: true, o: MONTHS.map((m, i) => ({ v: i + 1, l: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][i] })) },
    { k: 'fyNaming', l: 'Fiscal year is named by', t: 'select', noBlank: true, rerender: true, o: [{ v: 'end', l: 'the year it ends (Jul 2026–Jun 2027 = FY27)' }, { v: 'start', l: 'the year it starts (Apr 2026–Mar 2027 = FY26)' }] }
  ];
  const fwCard = '<div class="fw-card"><div><div class="kicker">Framework</div><div class="fw-name">' + esc(frameworkName(st.framework)) + '</div>' +
    '<p class="muted small">' + esc(fw ? fw.desc : 'Started from a preset and then edited — every list below is yours to change or import.') + '</p></div>' +
    '<div class="btn-row"><button type="button" class="btn primary small" data-act="preset-open">' + icon('spark') + 'Change framework…</button>' +
    '<button type="button" class="btn small" data-act="nav" data-view="import">' + icon('upload') + 'Import lists from Excel</button></div></div>';

  const general = [
    { k: 'teamName', l: 'Team name', t: 'text', rerenderOnChange: true }, { k: 'managerName', l: 'Your name', t: 'text' },
    { k: 'managerTitle', l: 'Your role', t: 'text' }, { k: 'myManager', l: 'Your manager', t: 'text' },
    { k: 'day1', l: 'Day 1 in the role', t: 'date', rerender: true, help: 'The 1-year lifecycle and every due date count from here.' },
    { k: 'weekStart', l: 'Work week starts on', t: 'select', num: true, noBlank: true, o: [0, 1, 6].map(n => ({ v: n, l: WEEKDAYS[n] })), rerender: true },
    { k: 'spofLevel', l: 'Skill level that counts as coverage', t: 'select', num: true, noBlank: true, o: [1, 2, 3].map(n => ({ v: n, l: n + ' or above' })), rerender: true },
    { k: 'spofMin', l: 'People needed per skill before it stops being a SPOF', t: 'select', num: true, noBlank: true, o: [1, 2, 3, 4].map(n => ({ v: n, l: String(n) })), rerender: true }
  ];
  const skillsF = { k: 'skills', l: 'Skills', t: 'rows', add: 'Add skill', cols: [{ k: 'name', l: 'Skill / technology', t: 'text', w: 4 }, { k: 'cat', l: 'Category', t: 'select', o: () => skillCats(), w: 1.6, def: 'Technical' }] };
  const metricCols = [{ k: 'name', l: 'Metric', t: 'text', w: 3 }, { k: 'unit', l: 'Unit', t: 'select', o: OPT.units, w: 1, def: '%' }, { k: 'better', l: 'Better', t: 'select', o: OPT.better, w: 1.2, def: 'higher' }, { k: 'target', l: 'Default target', t: 'number', w: 1.2 }]
    .concat(st.tiers.map(t => ({ k: 'tiers/' + t.id, l: t.name, t: 'number', w: 1.2 })))
    .concat([{ k: 'desc', l: 'Definition', t: 'text', w: 3 }]);
  const metricsF = { k: 'metrics', l: 'Scorecard metrics', t: 'rows', add: 'Add metric', cols: metricCols };
  const tiersF = { k: 'tiers', l: 'Tiers', t: 'rows', add: 'Add tier', cols: [{ k: 'name', l: 'Tier name (lowest first)', t: 'text', w: 4 }] };
  const rubrics = st.tiers.map(t => {
    const f = { k: 'rubric', l: t.name + ' rubric', t: 'rows', add: 'Add criterion', cols: [{ k: 'text', l: 'Criterion', t: 'text', w: 6 }] };
    return '<div class="field full"><span class="lbl">' + esc(t.name) + ' — ' + esc(tx('what this tier looks like')) + '</span>' + (FIELD_REG['settings/tiers/#' + t.id + '/rubric'] = f, rowsHTML(f, 'settings/tiers/#' + t.id + '/rubric', t.rubric || [], null, {})) + '</div>';
  }).join('');
  FIELD_REG['settings/skills'] = skillsF; FIELD_REG['settings/metrics'] = metricsF; FIELD_REG['settings/tiers'] = tiersF;
  const qFields = QBANK_TYPES.map(q => ({ k: 'qbank/' + q.id, l: q.l, t: 'lines', rows: Math.min(11, Math.max(4, ((st.qbank || {})[q.id] || []).length + 1)), w: 2 }));
  const persp = ['eng', 'mgr'].map(kind => st.perspectives[kind].map(p =>
    '<div class="field"><label class="lbl" for="pd-' + kind + p.id + '">' + esc(p.name) + (kind === 'mgr' ? ' — about me' : esc(tx(' — about an engineer'))) + '</label><textarea id="pd-' + kind + p.id + '" rows="5" data-type="lines" data-path="settings/perspectives/' + kind + '/#' + p.id + '/dims">' + esc(p.dims.join('\n')) + '</textarea></div>').join('')).join('');
  const fbFields = [{ k: 'fbPrompts/keep', l: 'Prompt for what to keep', t: 'text' }, { k: 'fbPrompts/change', l: 'Prompt for what to change', t: 'text' }];
  const listFields = LIST_KEYS.map(L => ({ k: L.id, l: L.l, t: 'lines', rows: Math.min(9, Math.max(4, (st[L.id] || []).length + 1)) })).concat([{ k: 'pulseLabel', l: 'Name of the pulse index', t: 'text', ph: 'Pulse', rerenderOnChange: true }]);
  const storeTxt = { idb: 'your First Ninety notebook, encrypted with your passphrase', ls: 'this browser (local storage)', memory: 'memory only — preview mode' }[Store.backend];
  const html = '<div class="settings-layout">' + toc + '<div class="settings-main">' +
    sec('org', 'Organisation & framework', 'Use the workbench in any organisation: pick a framework preset, then rename the words and the fiscal calendar to match yours.', fwCard + grid(orgFields)) +
    sec('look', 'Appearance', 'Make Manager360 feel like yours.', appearanceHTML()) +
    sec('team', 'You and your team', '', grid(general)) +
    sec('skills', 'Skill matrix', 'Technical and functional skills rated 0–3. A skill is a single point of failure when fewer than ' + esc(st.spofMin) + ' engineers are at level ' + esc(st.spofLevel) + ' or above. Long lists are faster to import from Excel.', rowsHTML(skillsF, 'settings/skills', st.skills, null, {})) +
    sec('metrics', 'Scorecard metrics', 'Tier-calibrated targets: leave a tier blank to use the default target. Baseline 30 days before you launch scorecards.', rowsHTML(metricsF, 'settings/metrics', st.metrics, null, {})) +
    sec('tiers', 'Tiers & promotion rubric', 'The quarterly impact check and the Promotion Evidence Doc compare evidence against the target tier’s criteria.', rowsHTML(tiersF, 'settings/tiers', st.tiers, null, {}) + '<div class="fgrid">' + rubrics + '</div>') +
    sec('questions', 'Conversation questions', 'One question per line. New sessions take a copy, so every engineer gets the same questions; older records keep theirs.', grid(qFields)) +
    sec('f360', '360 feedback dimensions', 'One dimension per line, rated 1–5. The two prompts label the written feedback in every response.', grid(fbFields) + '<div class="fgrid">' + persp + '</div>') +
    sec('culture', 'Values, impact & ratings', 'Values and types of impact tag each impact entry; competencies label development goals; the pulse questions appear in every weekly 1:1; the rating scale is used only in the private tab.', grid(listFields)) +
    sec('data', 'Data', '', '<p>Records are stored in <b>' + esc(storeTxt) + '</b>' + (Store.dir ? ' and in the folder <b>' + esc(Store.dirName) + '</b>' : '') + '. An encrypted copy syncs to your own account. Exports are generated on this PC and are not encrypted.</p>' +
      '<label class="check"><input type="checkbox" data-type="bool" data-path="settings/autoSaveFolder"' + (st.autoSaveFolder !== false ? ' checked' : '') + '><span>Auto-save the database file into the connected folder (plus one dated backup per day)</span></label>' +
      '<div class="btn-row"><button type="button" class="btn" data-act="folder-connect">' + icon('folder') + (Store.dir ? 'Change data folder' : 'Connect data folder') + '</button>' +
      '<button type="button" class="btn" data-act="backup">' + icon('save') + 'Download backup</button>' +
      '<button type="button" class="btn" data-act="load-sample">Load sample team</button>' +
      '<button type="button" class="btn" data-act="load-sample" data-big="30" title="36 people in five groups — to try long lists and reports">Load a large sample (36 people)</button>' +
      '<button type="button" class="btn danger" data-act="start-own">Start a fresh workbench</button></div>') + '</div></div>';
  return { title: 'Settings', sub: 'Framework, terminology, cadence, skills, KPIs, rubrics and questions', html };
};
function skillCats() { return Array.from(new Set(OPT.skillCat.concat(S.settings.skills.map(k => k.cat).filter(Boolean)))); }

/* ------------------------------ Guide ------------------------------ */
VIEWS.guide = function () {
  const tree = [
    'Manager360  (the folder you connect, ideally a synced cloud folder)',
    '├─ Manager360-data.json            your records, saved automatically',
    '├─ Backups/                        one dated copy per day',
    '├─ Engineers/<name>/               shareable with that engineer',
    '│   ├─ <name> - 360 Record.xlsx',
    '│   ├─ <name> - Talent Review.pptx',
    '│   ├─ <name> - 1-1 Notes.docx',
    '│   ├─ <name> - Development Plan (IDP).docx',
    '│   ├─ <name> - Promotion Evidence.docx',
    '│   ├─ <name> - 360 Feedback Summary.docx',
    '│   └─ <name> - Review Packet.docx',
    '├─ Team/                           workbook (dashboard + heat maps), insights deck and report, review decks, README, logs',
    '└─ Confidential - manager only/    private tracker — never shared'
  ].join('\n');
  const html = '<div class="guide">' +
    '<section class="card"><div class="kicker">Start here</div><h3>Set up in about ten minutes</h3><ol>' +
    '<li>Save this file in a synced folder (OneDrive, SharePoint, Google Drive or Dropbox — for example <code>OneDrive\\Manager360</code>) and open it in <b>Microsoft Edge</b> or <b>Google Chrome</b>. Everything runs on your PC — no install, no server, nothing is sent anywhere.</li>' +
    '<li>In <b>Settings → Organisation & framework</b>, pick a framework preset (Microsoft, technical support, software engineering or any team), rename the words your organisation uses (engineer, tier) and set the fiscal year, Day 1 and the work week.</li>' +
    '<li>In <b>Import & templates</b>, download the Excel templates, fill in your team, skills, KPIs, levels, questions and 360 dimensions, and upload them — or add engineers one at a time.</li>' +
    '<li>In <b>Save & export</b>, connect the same folder. Records then save there automatically, with a dated backup each day.</li></ol></section>' +
    '<div class="guide-grid">' +
    '<section class="card"><h3>Every day</h3><ul>' +
    '<li><b>Today</b> is your home. It starts with <b>Needs you now</b> — overdue 1:1s, leave requests to decide, blockers waiting on you and leadership deliverables due — each with its action, then a one-line quick log, this week’s 1:1s, open actions and what is coming up.</li>' +
    '<li><b>Quick log</b> — press <kbd>L</kbd> anywhere: pick the person from the Who list (it holds the whole team, by group, and <i>Add a new person…</i> adds someone who is not there yet), choose Note, Win, Action, Feedback, Blocker or Private, type and press Enter. It lands in the right record: today’s 1:1 notes, the impact log or your private notes.</li>' +
    '<li><b>Tick off</b> actions and blockers straight from Today or the person’s overview.</li>' +
    '<li>Each person opens on an <b>Overview</b>: quick log, open items, recent activity and their check-in status on one screen. Their <b>Report</b> tab shows tiles, trends and heat maps for that person.</li>' +
    '<li><b>Reports</b>: business, people & wellbeing, 360 feedback, growth & skills and a manager-only view — tiles, charts, heat maps and people cards. <b>Export reports</b> puts the same visuals into Excel, PowerPoint and Word.</li>' +
    '<li><b>Schedule & leave</b>: a team wallchart of leave, on-call, rest-day and holiday work and overtime, with minimum-staffing checks, leave balances and working-time checks against the rules you choose (an Egypt Labour Law No. 14 of 2025 preset is included). Click any day to record something.</li>' +
    '<li><b>Weekend cover</b> (a tab in Schedule & leave): compares a voluntary extra day with a shifted work week for the day you need covered, under your rules; builds a fair rota with substitute rest days in the following week, or moves chosen people to the shifted week. Adding a rota can be undone in one click.</li>' +
    '<li><b>Leave requests</b>: before you add or approve leave you see the working days used, the balance left (carry-over included), who else in the group is away and whether cover drops below the minimum. Leave that would go over the allowance asks you to confirm. Recent decisions have an email ready to send. Export a calendar file of leave, on-call and holidays for Outlook, or print the wallchart.</li>' +
    '<li><b>First 1:1s prep</b> (under Plan & reviews): both sides of a new role — your first 1:1 with your manager, your first 1:1s with the team, new joiners and buddies, and ready-to-copy emails. A meeting clock follows the agenda, invites download as calendar files, and the meeting sheet prints on one page.</li>' +
    '<li><b>Large teams</b>: find, filter, group and order people on <b>Team overview</b> (list or cards), and use the find box in the side list. Add a <b>Group / pod</b> to each person to filter lists and reports by group.</li></ul></section>' +
    '<section class="card"><h3>Every week</h3><ul>' +
    '<li><b>Weekly 1:1</b> (30 min) opens in <b>Essentials</b>: energy, blockers, feedback, actions and notes. Switch to <b>Full agenda</b> for the thriving check and runbook handoffs. Open actions and blockers carry over automatically, and anything you quick-logged today is already in it.</li>' +
    '<li><b>Copy agenda</b> pastes a ready two-way agenda into Teams or Loop 24 hours before.</li>' +
    '<li><b>Weekly wrap-up</b>: a 15-minute timer walks you through transfer, audit, roadmap & SPOF and next week.</li>' +
    '<li><b>Upward sync</b> with your manager: wins & metrics, risks with mitigation, asks, commercial signals.</li></ul></section>' +
    '<section class="card"><h3>Every month and quarter</h3><ul>' +
    '<li><b>Monthly career 1:1</b>: IDP milestones, certifications, stretch work and 360 commitments — no ticket status.</li>' +
    '<li><b>Quarterly check</b>: the evidence log against the next-tier rubric, gaps and readiness.</li>' +
    '<li><b>Log impact</b> whenever something happens, so reviews rest on evidence rather than memory.</li>' +
    '<li><b>Skill matrix & SPOF</b>: rate 0–3, assign backups, record shadowing and live drills.</li></ul></section>' +
    '<section class="card"><h3>Twice a year</h3><ul>' +
    '<li><b>360 feedback</b>: mid-year pulse and annual review, rated 1–5 by perspective, ending in 2 Keep behaviors and 2 Action Commitments.</li>' +
    '<li><b>Mid-year calibration and annual review</b>: “Draft from records” pulls the evidence, scorecards and 360 synthesis for you to edit.</li>' +
    '<li><b>Executive reviews</b>: Day-90 review, quarterly business & talent review, efficiency audit and next-year plan — each exports to PowerPoint and Word.</li></ul></section>' +
    '<section class="card"><h3>Upward — the Leadership view</h3><ul>' +
    '<li><b>KPIs & goals</b> (in the menu) shows every KPI and objective against its target, with trends, an outlook and what needs attention. Update all the numbers in one go under <b>Update numbers</b>.</li>' +
    '<li><b>Strategy, OKRs and KPIs</b>: a strategy on a page with pillars, objectives with key results (progress from baseline to target), and KPIs you type in or take live from your records.</li>' +
    '<li><b>Achievements, risks and decisions</b>: add your own, or take them from impact logs, 1:1s, the skill matrix, workload and upward 1:1s with one click.</li>' +
    '<li><b>Mandatory deliverables</b>: business reviews, OKR and KPI updates, plans and attestations with their due dates. The red number on the menu counts those due within a week or overdue, and names them.</li>' +
    '<li><b>Present</b> (top right of the Leadership view) shows the same story full screen and read-only, one section per slide: arrow keys move, N shows the speaker notes, Esc exits. It uses your brand colours and logo when a template is uploaded.</li>' +
    '<li><b>Build the leadership pack</b>: pick the audience (C-suite, CEO, CFO, COO, CHRO, CTO, board, leadership team or your manager) and get an Excel scorecard, a PowerPoint deck with a spoken script in the notes, and a Word executive brief. Team numbers only — no names next to workload or wellbeing.</li>' +
    '<li><b>Brand & templates</b>: upload your company’s PowerPoint, Word or Excel template, or a logo. Every export then uses its colours, fonts, logo and footer, and can be built on the template’s own slide design and Word styles.</li></ul></section>' +
    '<section class="card"><h3>Bulk import</h3><ul>' +
    '<li>Every list has an Excel template with an instructions sheet, drop-down choices and grey sample rows — sample rows are skipped automatically.</li>' +
    '<li>Upload one template, the all-in-one workbook, a CSV export or text pasted from Excel. You see a check of every row (new, update, skipped, problem) before anything changes.</li>' +
    '<li><b>Current data</b> downloads what is already in the workbench in the same format, so you can bulk-edit in Excel and upload it back.</li>' +
    '<li>Each import can be undone with one click until you leave the page.</li></ul></section>' +
    '<section class="card"><h3>Privacy</h3><ul>' +
    '<li>Retention, flight-risk, succession and compensation notes live only in each engineer’s <b>Private</b> tab and the confidential export.</li>' +
    '<li>Shared files (1:1 notes, IDP, evidence, 360 summary, review packet, talent deck) never include private notes or 360 respondent names.</li>' +
    '<li>Turn on <b>Screen-share safe</b> (in the menu under your name) before presenting in Teams.</li></ul></section>' +
    '</div>' +
    '<section class="card"><h3>Where files go</h3><div class="tree">' + esc(tx(tree)) + '</div>' +
    '<p class="muted">Without a connected folder, a single file downloads directly and several files arrive as one .zip with the same structure. Files are always listed Excel first, then PowerPoint, then Word.</p></section>' +
    '<section class="card"><h3>A file did not download?</h3><ul>' +
    '<li>Open <b>Your files</b> (the document icon at the top right, once you have exported something): every export of this session is listed there with a <b>Download</b> button and, in Edge or Chrome, <b>Save as…</b>.</li>' +
    '<li>If the workbench is open inside a <b>preview window</b> (a file preview in a chat, an email or a file-sharing site), the preview can block downloads. Open the file in Microsoft Edge or Google Chrome instead — <b>Copy my records</b> and <b>Paste records</b> move what you typed.</li>' +
    '<li>If the browser asks whether the site may download several files, choose <b>Allow</b>.</li></ul></section>' +
    '<section class="card"><h3>Good to know</h3><ul>' +
    '<li>The workbench is the source of truth: update records here and export again — edits made inside exported files are not read back.</li>' +
    '<li>On another PC, open the same synced folder: the workbench offers to load the newer copy.</li>' +
    '<li><b>Ctrl+K</b> (or <b>/</b>) searches engineers, screens, actions and exports. <b>Ctrl+S</b> saves immediately. <b>Download backup</b> keeps an extra copy you can restore anywhere.</li>' +
    '<li>Long lists (KPIs, deliverables, key results, the leave log and Settings lists) show one readable row per item — click a row to edit it in the side panel, or choose <b>Edit in a table</b>. Date boxes open a calendar that marks today and public holidays. Settings opens one topic at a time.</li>' +
    '<li>During a 1:1, <b>Focus</b> (next to Copy agenda) hides the menu and shows a meeting clock with the agenda blocks; Esc or Exit focus returns.</li>' +
    '<li>In <b>Settings → Appearance</b>, pick an accent colour, a light or dark theme and a <b>Comfortable</b> or <b>Compact</b> density; Save & export, Import, Settings and How it works are in the menu under your name; the menu can be collapsed to icons with the button next to the logo, and the Engineers and Plan & reviews sections fold away with a click on their heading. A red number on a heading counts what needs you, and opening the section shows where it comes from: on Plan & reviews it is the skills with a single point of failure (Skill matrix & SPOF); on Engineers it is the people overdue for a weekly 1:1, listed first under a red <b>Weekly 1:1 overdue</b> heading, each with a red <b>1:1</b> badge (folded, they stay named under the heading).</li>' +
    '<li><b>On a phone</b>, the bar at the bottom holds Today, Team, <b>Log</b> (the quick log), Schedule and Menu for every other screen. Wide tables, heat maps and the wallchart scroll sideways with the names kept in view, and dialogs open from the bottom of the screen. A phone keeps its own copy of the records in its browser: to move records between your PC and your phone, use <b>Download backup</b> on one and <b>Restore from a backup file</b> on the other.</li></ul></section></div>';
  return { title: 'How it works', sub: 'Set-up, rhythm, privacy and file locations', html };
};

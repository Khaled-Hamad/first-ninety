/* =====================================================================
   First 90 days: the notebook lives inside Manager360 as ordinary screens.
   The app around this window (js/app.js) holds the key, encrypts and stores
   the records, and keeps people, 1:1s and promises the same on both sides
   (js/merge.js). This file adds its screens to the menu, search and tabs.
   ===================================================================== */
let FN = null; /* the app around this window */
async function initStorage() {
  await null; /* the rest of this file runs first */
  try { FN = window.parent !== window && window.parent.firstNinetyBridge; } catch (e) { FN = null; }
  if (!FN) { location.replace('../app.html'); return new Promise(() => {}); }
  ENV.embedded = false;
  IDB.get = k => FN.get(k);
  IDB.set = (k, v) => k === 'dirHandle' ? Promise.resolve(true) : FN.set(k, v);
  IDB.del = k => FN.del(k);
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => FN.touch(), true));
  Store.backend = 'idb';
  const t = setInterval(() => { if (window.M360) { clearInterval(t); FN.ready(fnApi); fnName(); fnOffer(); } }, 15);
}
/* the first start is an empty team, filled from the notebook, not the fictional one */
const _sampleFn = makeSample;
makeSample = function () { return S ? fnMine(_sampleFn.apply(this, arguments)) : blankState(); };

/* ------------------------------ screens ------------------------------ */
const FN_NAV = [
  { v: 'nb-plan', l: '90-day plan', i: 'target' },
  { v: 'nb-role', l: 'Your role', i: 'badge' },
  { v: 'nb-people', l: 'People & 1:1s', i: 'chat' },
  { v: 'nb-key', l: 'Key people', i: 'people' },
  { v: 'nb-promises', l: 'Promises', i: 'check' },
  { v: 'nb-learn', l: "What I'm learning", i: 'book' },
  { v: 'nb-prepare', l: 'Prepare', i: 'clipboard' }
];
/* three pages of one screen */
const FN_PREP = [{ v: 'nb-prepare', l: 'Your notes', i: 'clipboard' }, { v: 'nb-agendas', l: 'Agendas', i: 'list' }, { v: 'nb-say', l: 'What to say', i: 'spark' }];
const fnHome = v => FN_PREP.some(n => n.v === v) ? 'nb-prepare' : v === 'nb-meeting' || v === 'nb-person' ? 'nb-people' : v;
const FN_ACCOUNT = { v: 'nb-account', l: 'Account & privacy', i: 'lock' };
const FN_SYNC = { v: 'nb-sync', l: 'Sync & versions', i: 'history' };
Object.assign(ICONS, {
  badge: 'M5 6h14v14.5H5zM10 3.5h4V8h-4zM8.5 12.5h7M8.5 16h4.5',
  book: 'M5.5 3.5H19v14H7a2.5 2.5 0 0 0-2.5 2.5V5a1.5 1.5 0 0 1 1-1.5zM4.5 20A1.5 1.5 0 0 0 6 21h13v-3.5M9 8h6',
  edit: 'M4 20h4L19.5 8.5l-4-4L4 16zM13 7l4 4',
  history: 'M3 12a9 9 0 1 0 3-6.7M3 4v4.5h4.5M12 7.5V12l3 2',
  cloud: 'M7 18.5h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.7 4.45 4.45 0 0 0 7 18.5z',
  monitor: 'M4 5h16v11H4zM9 20h6M12 16v4',
  phone: 'M8 2.5h8a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zM10.5 18.5h3',
  swap: 'M7 4 3.5 7.5 7 11M3.5 7.5H17M17 13l3.5 3.5L17 20M20.5 16.5H7'
});
const fnParts = r => [r.id, r.tab, r.sel].filter(Boolean);
const fnPrepTabs = v => FN_PREP.some(n => n.v === v) ? '<div class="seg-ctl prep-tabs" role="group" aria-label="Prepare">' + FN_PREP.map(n => '<button type="button" class="seg-btn' + (n.v === v ? ' on' : '') + '" data-act="nav" data-view="' + n.v + '"' + (n.v === v ? ' aria-current="page"' : '') + '>' + esc(n.l) + '</button>').join('') + '</div>' : '';
function fnMount(sel, v) {
  const box = $(sel); if (!box) return;
  box.replaceChildren(...v.body);
  if (v.actions && v.actions.length) {
    const bar = $('#topbar'); let right = bar.querySelector('.tb-right');
    if (!right) { right = document.createElement('div'); right.className = 'tb-right'; bar.appendChild(right); }
    right.replaceChildren(...v.actions);
  }
  if (v.ready) v.ready();
}
['plan', 'role', 'people', 'person', 'promises', 'prepare', 'agendas', 'meeting', 'say', 'account', 'sync', 'key', 'learn'].forEach(k => {
  VIEWS['nb-' + k] = () => {
    const v = FN.screen(k, fnParts(UI.route));
    if (!v) { UI.route = { view: 'today' }; return VIEWS.today(); }
    return { title: v.title, sub: esc(v.sub || ''), html: fnPrepTabs('nb-' + k) + '<div class="nb nb-' + k + '"></div>', after: () => fnMount('#view .nb', v) };
  };
});
const _topbarFn = topbarHTML;
topbarHTML = function (out) { const h = _topbarFn(out); return /^nb-/.test(UI.route.view) ? h.replace(/<div class="tb-right">[\s\S]*$/, '') : h; }; /* nothing to export there */
/* the notebook page of a person is a tab in their record */
ENG_TABS.splice(ENG_TABS.findIndex(t => t[0] === 'sessions') + 1, 0, ['first90', 'First 90 days']);
ENG_TABS_MAIN.splice(ENG_TABS_MAIN.indexOf('sessions') + 1, 0, 'first90');
ENG_TAB_VIEWS.first90 = () => '<div class="nb nb-person"></div>';
const _engineerFn = VIEWS.engineer;
VIEWS.engineer = function () {
  const out = _engineerFn(), r = UI.route;
  if (r.view !== 'engineer' || r.tab !== 'first90') return out;
  const v = FN.screen('person', [FN.pid(r.id)]);
  out.after = () => v ? fnMount('#view .nb', { body: v.body }) : null;
  if (!v) out.html = out.html.replace('<div class="nb nb-person"></div>', '<section class="card"><p class="muted">Use your own people to plan their first 90 days here.</p></section>');
  return out;
};

/* ------------------------------ addresses ------------------------------ */
function fnRoute(path) {
  const p = String(path || '').split('/'), view = VIEWS[p[0]] ? p[0] : 'today', r = { view };
  if (p[1] && p[1] !== '-') r.id = p[1];
  if (p[2]) r.tab = p[2]; else if (view === 'engineer') r.tab = 'overview';
  if (p[3]) r.sel = p[3];
  return r;
}
const fnPath = r => (/^nb-/.test(r.view) ? [r.view].concat(fnParts(r)) : [r.view, r.id || (r.tab ? '-' : ''), r.tab || '']).join('/').replace(/\/+$/, '');

const fnTyping = () => { const a = document.activeElement; return (a && a.matches('input:not([type=checkbox]), textarea, select')) || UI.route.view === 'nb-meeting' || !!document.querySelector('.modal-wrap, .finder-wrap, .drawer-wrap, .menu'); };
function fnShell() { if (!S) return; $('#sidebar').innerHTML = termify(sidebarHTML()); renderSaveStatus(); }
let fnUndo = {}, fnUndoN = 0;
const fnMeBar = h => { const i = h.indexOf('data-menu="me"'); return i < 0 ? h : h.slice(0, i) + fnPhoto(h.slice(i)); };
const fnApi = {
  state: () => S, icons: ICONS,
  make: { uid, engineer: newEngineer, session: newSession },
  save: () => saveNow(), pending: () => Store.pending || Store.saving,
  changed(redraw) { touch(); if (redraw) fnApi.refresh(); },
  /* redraws, unless something is being typed or decided right now */
  refresh() { if (fnTyping()) fnShell(); else render(); },
  render: () => render(),
  open(path) { const r = fnRoute(path); if (fnPath(r) !== fnPath(UI.route) || r.sel) go(r.view, r); else render(); },
  /* another device saved newer records */
  async reload() { const d = await loadStoredState(); if (d) S = migrate(d); fnName(); fnApi.refresh(); },
  /* combined records, or an earlier version */
  async put(v) { S = migrate(structuredClone(v)); fnName(); await _saveFn(); fnApi.refresh(); },
  has: id => !S.meta.sample && !!engById(id),
  sample: () => !!S.meta.sample,
  status: () => renderSaveStatus(),
  log: () => openQuickLog(''),
  toast(msg, undo, kind, label) { const k = ++fnUndoN; if (undo) fnUndo[k] = undo; toast(msg, kind || 'ok', undo ? { duration: 7000, action: { label: label || 'Undo', act: 'fn-undo', data: { k } } } : {}); },
  hush() { $$('#toast-root .toast').forEach(t => t.remove()); },
  avatar(id, name, size) { const t = document.createElement('template'); t.innerHTML = '<span class="avatar ' + (size || '') + '" aria-hidden="true" style="background:' + avatarColor(id) + '">' + esc(initials(name)) + '</span>'; return t.content.firstChild; }
};
const _saveFn = saveNow;
saveNow = function () { if (S) FN.blend(); return _saveFn.apply(this, arguments); };

/* links and theme reach the app around this window */
document.addEventListener('click', ev => {
  const a = ev.target.closest && ev.target.closest('a[href^="#"]');
  if (a && a.closest('.nb, .topbar')) { ev.preventDefault(); FN.go(a.getAttribute('href').slice(1)); }
});
const _appearanceFn = applyAppearance;
applyAppearance = function () { _appearanceFn(); if (FN) FN.look(PREFS.theme, (S && S.settings.accent) || 'blue'); };
let fnY = 0;
const _renderFn = render;
render = function () {
  const same = UI.lastRouteKey === routeKey(UI.route), y = window.scrollY;
  _renderFn.apply(this, arguments);
  if (!S) return;
  document.body.classList.toggle('in-nb', /^nb-/.test(UI.route.view));
  if (same) window.scrollTo(0, y); /* notebook screens fill in after the original restored the scroll */
  FN.route(fnPath(UI.route), document.title);
};

/* ------------------------------ menu, search, account ------------------------------ */
const _sidebarFn = sidebarHTML;
sidebarHTML = function () {
  const v = fnHome(UI.route.view), open = !PREFS.navFirstFold, owed = FN.owed();
  const item = n => '<button type="button" class="nav-item' + (v === n.v ? ' on' : '') + '" data-act="nav" data-view="' + n.v + '"' + (v === n.v ? ' aria-current="page"' : '') + ' title="' + esc(n.l) + '">' + icon(n.i) + '<span class="nl">' + esc(n.l) + '</span>' +
    (n.v === 'nb-promises' && owed.open ? '<span class="nbadge ' + (owed.late ? 'warn' : 'soft') + '" title="' + (owed.late ? owed.late + ' overdue' : owed.open + ' still to keep') + '">' + (owed.late || owed.open) + '</span>' : '') + '</button>';
  const here = FN_NAV.find(n => n.v === v);
  const block = '<div class="nav-group nav-fold nav-fhead"><button type="button" class="nav-fold-hit" data-act="fn-fold" aria-expanded="' + open + '" aria-label="First 90 days" title="' + (open ? 'Fold away' : 'Show') + ' the first 90 days"></button>' +
    '<span class="nl neh-l" aria-hidden="true">First 90 days</span><i class="neh-gap" aria-hidden="true"></i>' + icon(open ? 'down' : 'chevron') + '</div>' + (open ? FN_NAV.map(item).join('') : here ? item(here) : '');
  const h = _sidebarFn(), at = h.indexOf('<div class="nav-group nav-fold nav-fhead nav-eng-head');
  return at < 0 ? h : h.slice(0, at) + block + h.slice(at);
};
ACTIONS['fn-fold'] = () => { PREFS.navFirstFold = !PREFS.navFirstFold; savePrefs(); fnShell(); };
const _suitebarFn = suitebarHTML;
/* the profile is always the Google account that signed in, even while the sample team is loaded */
const fnMe = () => FN && S ? FN.me : null;
/* the sample team is fictional, but its manager is you */
const FN_SAM = 'Sample Manager';
function fnMine(st) {
  const n = FN && FN.me && FN.me.name; if (!n || !st) return st;
  const s = JSON.stringify(st); return s.includes(FN_SAM) ? JSON.parse(s.split(FN_SAM).join(JSON.stringify(n).slice(1, -1))) : st;
}
const fnPhoto = h => { const me = fnMe(); return me && me.photo ? h.replace(/(<span class="avatar)(" style="[^"]*">)([^<]*)(<\/span>)/, (x, a, b, c, d) => a + ' has-photo' + b + c + '<img src="' + esc(me.photo) + '" alt="" referrerpolicy="no-referrer">' + d) : h; };
/* a blank name is filled from Google once; a name typed in Settings is never replaced */
function fnName() {
  const me = fnMe(); if (!me || !me.name) return;
  let hit = false;
  if (S.settings.managerName === FN_SAM) { S = fnMine(S); hit = true; }
  if (!S.settings.managerName && !S.settings.nameFilled) { S.settings.managerName = me.name; S.settings.nameFilled = true; hit = true; }
  if (me.role && !S.meta.sample && S.settings.managerTitle === 'People Manager') { S.settings.managerTitle = me.role; hit = true; }
  if (hit) { touch(); fnApi.refresh(); }
}
/* while the sample team is loaded, opening the app offers your own until you choose to keep it */
async function fnOffer() {
  if (!S || !S.meta.sample || S.meta.sampleKept) return;
  const own = FN.count(), pick = await choose('Open your own team?', '<p>Your account still has the fictional sample team in it. ' + (own ? 'Your ' + (own === 1 ? 'person' : own + ' people') + ' from the first 90 days will take its place.' : 'Your own team starts empty, ready for you to add people.') + '</p><p>Your 1:1s, promises and plan stay as they are. A copy of the sample team is kept in Sync &amp; versions, with anything you typed into it.</p>',
    [{ id: 'own', label: 'Open my team', primary: true }, { id: 'keep', label: 'Keep the sample for now' }]);
  if (pick === 'own') return fnOwn();
  if (pick === 'keep') { S.meta.sampleKept = true; touch(); }
}
async function fnOwn() { if (!await FN.keep('sample')) { toast('Nothing was changed, because a copy could not be saved. Try again.', 'bad'); return; } S = blankState(); FN.blend(); fnName(); touch(); go('today'); toast('This is your own team now.'); }
suitebarHTML = function () {
  return fnMeBar(_suitebarFn()).replace('data-act="save-now" role="status"', 'data-act="nav" data-view="nb-sync" role="status"').replace('<button type="button" class="sb-btn sb-me"', '<button type="button" class="sb-btn sb-lock" data-act="fn-lock" aria-label="Lock" title="Lock — your passphrase opens it again">' + icon('lock') + '</button><button type="button" class="sb-btn sb-me"');
};
const _menuFn = menuItems;
menuItems = function (kind, d) {
  const list = _menuFn(kind, d), as = n => ({ l: n.l, i: n.i, a: 'data-act="nav" data-view="' + n.v + '"' });
  if (kind === 'launcher') return list.concat(FN_NAV.map(as), [as(FN_SYNC), as(FN_ACCOUNT)]);
  if (kind === 'me') {
    const me = fnMe();
    if (me) list[0] = { html: fnPhoto(list[0].html).replace('</div></div></div>', '</div>' + (me.email ? '<div class="me-sub me-mail">' + esc(me.email) + '</div>' : '') + '</div></div>') };
  }
  if (kind === 'me') return list.concat([{ sep: true }, as(FN_SYNC), as(FN_ACCOUNT), { l: 'Lock', i: 'lock', a: 'data-act="fn-lock"' }]);
  return list;
};
const _finderFn = finderItems;
finderItems = function () {
  return _finderFn().concat(FN_NAV.concat(FN_PREP.slice(1), [FN_SYNC, FN_ACCOUNT]).map(n => ({ l: n.l, d: { act: 'nav', view: n.v }, i: n.i, hint: 'Screen', base: true })), [{ l: 'Lock', d: { act: 'fn-lock' }, i: 'lock', hint: 'Action' }]);
};
ACTIONS['fn-lock'] = () => FN.lock();
ACTIONS['fn-next'] = () => FN.openNext();
ACTIONS['fn-undo'] = (b, d) => { const f = fnUndo[d.k]; delete fnUndo[d.k]; if (f) f(); };
ACTIONS['save-now'] = async () => { await saveNow(); FN.sync(); toast('Saved.'); };
const _statusFn = renderSaveStatus;
renderSaveStatus = function () {
  _statusFn(); const el = $('#save-status'), s = FN && FN.status(); if (!el || !s || !s.text || Store.error || Store.saving || Store.pending) return;
  el.className = 'save-status ' + ({ ok: 'good', bad: 'bad' }[s.kind] || 'watch'); el.textContent = s.text;
  el.title = 'Encrypted, then saved on this device and in your account. Click for sync and versions.';
};
const _settingsFn = VIEWS.settings;
VIEWS.settings = function () {
  const out = _settingsFn();
  out.html = '<div class="banner soft">' + icon('lock') + '<div>Passphrase, auto-lock, backup and your first day in the job are in <b>Account & privacy</b>.</div><button type="button" class="btn small" data-act="nav" data-view="nb-account">Open</button></div>' + out.html;
  return out;
};

/* ------------------------------ Today: work that is due from the 90-day plan ------------------------------ */
const _needsFn = needsNow42;
needsNow42 = function (eng) {
  const items = _needsFn(eng), due = FN && S && !S.meta.sample && lifeDay() > 0 ? FN.work() : [], open = '<button type="button" class="btn tiny" data-act="nav" data-view="nb-plan">Open plan</button>';
  due.slice(0, 3).forEach(t => items.push({ s: t.late ? 1 : 2, chip: t.late ? ['watch', 'Plan'] : ['info', 'Plan'], t: t.text, sub: t.late ? 'Was due ' + t.when : 'Due today', btn: '<button type="button" class="btn tiny" data-act="fn-tick" data-id="' + esc(t.id) + '">Done</button>' }));
  if (due.length > 3) items.push({ s: 3, chip: ['info', 'Plan'], t: (due.length - 3) + ' more from your work plan', sub: 'First 90 days', btn: open });
  return items.sort((a, b) => a.s - b.s);
};
ACTIONS['fn-tick'] = (b, d) => { const back = FN.tick(d.id); rowDone(b.closest('li')); fnApi.toast('Task done', () => { back(); render(); }); };

/* ------------------------------ Today: the next meeting of the 90-day plan ------------------------------ */
const _todayFn = VIEWS.today;
VIEWS.today = function () {
  const out = _todayFn(), n = FN.next();
  if (n && !S.meta.sample) {
    const day = /Day (\d+)/.exec(n.day), C = 2 * Math.PI * 32, p = day ? Math.min(1, day[1] / 90) : 0;
    const card = '<section class="up-next"><div><p class="when">' + (n.live ? 'In progress' : 'Up next') + '</p><h2>' + esc(n.title) + '</h2><p>' + esc(n.sub) + '</p></div>' +
      '<button type="button" class="btn primary" data-main="1" data-act="fn-next">' + (n.live ? 'Continue' : 'Open agenda') + '</button>' +
      (day ? '<button type="button" class="ring" data-act="nav" data-view="nb-plan" title="Open your 90-day plan" aria-label="' + esc(n.day) + ', open your plan"><svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="32"/><circle class="arc" cx="38" cy="38" r="32" transform="rotate(-90 38 38)" stroke-dasharray="' + (p * C).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg><b><span>Day</span>' + day[1] + '</b></button>' :
      lifeDay() < 1 ? '<button type="button" class="ring" data-act="nav" data-view="nb-plan" title="Open your 90-day plan" aria-label="' + esc(dayLabel()) + ', open your plan"><svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="32"/></svg><b>' + (1 - lifeDay()) + '<span>' + (lifeDay() === 0 ? 'day' : 'days') + '</span></b></button>' : '') + '</section>';
    out.html = card + beforeHTML() + dueHTML() + out.html;
  }
  return out;
};

/* ------------------------------ actions that behave differently here ------------------------------ */
const _bannerFn = bannerHTML;
bannerHTML = function () {
  PREFS.hideSample = false; /* it is the way back to the real team */
  return _bannerFn().replace('Start my team', 'Use my people').replace(/<button[^>]*data-act="sample-hide".*?<\/button>/, '');
};
ACTIONS['start-own'] = async () => {
  if (!S.meta.sample) return setupWizard();
  if (!await confirmDanger('Use your own people?', 'The people from your first 90 days take the place of the fictional team. A copy of it is kept in Sync & versions, with anything you typed into it.', 'Use my people')) return;
  await fnOwn();
};
ACTIONS['load-sample'] = async (b, d) => {
  if (!S.meta.sample && S.engineers.length && !await confirmDanger('Replace your team records with the sample team?', 'Skills, scorecards, reviews, leave and exports are replaced for good. Your first 90 days keep their people, 1:1s and promises. Save a backup first.', 'Load sample')) return;
  if (!S.meta.sample && S.engineers.length) await FN.keep('sample');
  S = fnMine(_sampleFn(d && d.big ? { big: Number(d.big) } : null)); S.meta.sampleKept = true; touch(); go('today');
};
ACTIONS.backup = () => FN.backup();
ACTIONS['eng-del'] = async (b, d) => {
  const e = engById(d.eid); if (!e) return;
  if (!await confirmDanger('Delete ' + e.name + '?', 'This deletes the full record and also their 1:1 notes and promises from your first 90 days. To keep them, set the status to “Moved on” instead.')) return;
  S.engineers = S.engineers.filter(x => x.id !== e.id);
  delete S.private[e.id];
  Object.values(S.manager.spof).forEach(p => { if (p.primary === e.id) p.primary = ''; if (p.backup === e.id) p.backup = ''; });
  touch(); go('today'); toast(e.name + ' deleted.');
};
/* answers from a finished 1:1 with your manager */
const _upwardFn = VIEWS.upward;
VIEWS.upward = function () {
  const out = _upwardFn(), items = S.manager.upward.slice().sort(byDateDesc()), rec = items.find(r => r.id === pickSel(items));
  const qa = ((rec && rec.qa) || []).filter(q => q.a);
  if (qa.length) out.html += '<section class="card"><header class="sec-head"><h3>' + icon('chat') + 'What you wrote in the 1:1</h3></header><dl class="nb-qa">' + qa.map(q => '<dt>' + esc(q.q) + '</dt><dd dir="auto">' + esc(q.a) + '</dd>').join('') + '</dl></section>';
  return out;
};
/* any 1:1 counts towards the rhythm, and the rhythm is the one chosen for that person */
const _cadenceFn = cadence;
cadence = function (e) {
  const out = _cadenceFn(e), plan = S.meta.sample || !FN ? null : FN.rhythm(e.id); if (!plan) return out;
  const last = e.sessions.filter(s => s.type !== 'adhoc' && s.date).sort(byDateDesc())[0], days = last && daysSince(last.date), next = plan.next ? 'Next ' + fmtShort(plan.next) : 'Due this week';
  const ahead = plan.next > todayISO();
  if (lifeDay() <= 30 && out.monthly.state === 'due' && !out.monthly.last) out.monthly.ahead = true;
  if (lifeDay() <= 30 && out.quarterly.state === 'due' && !out.quarterly.last) out.quarterly.ahead = true;
  out.weekly = !last ? (lifeDay() <= 14 ? { state: 'due', label: plan.next ? 'First one ' + fmtShort(plan.next) : 'Not started', last: '' } : { state: 'over', label: 'Not started', last: '' })
    : last.date >= weekStartISO(todayISO(), S.settings.weekStart) ? { state: 'ok', label: 'Done this week', last: last.date }
    : days <= plan.every - 4 ? { state: 'ok', label: next, last: last.date }
    : days <= plan.every + 3 ? { state: 'due', label: next, last: last.date }
    : { state: 'over', label: days + ' days since last', last: last.date };
  if (out.weekly.state === 'due' && ahead) out.weekly.ahead = true;
  return out;
};

/* =====================================================================
   First Ninety: these screens run inside the unlocked app. It draws the menu,
   encrypts and stores the records, and keeps people, 1:1s and promises the
   same on both sides (js/merge.js).
   ===================================================================== */
let FN = null; /* the app around this window */
async function initStorage() {
  await null; /* the rest of this file runs first */
  try { FN = window.parent !== window && window.parent.firstNinetyBridge; } catch (e) { FN = null; }
  if (!FN) { location.replace('../#m360'); return new Promise(() => {}); }
  ENV.embedded = false;
  IDB.get = k => FN.get(k);
  IDB.set = (k, v) => k === 'dirHandle' ? Promise.resolve(true) : FN.set(k, v);
  IDB.del = k => FN.del(k);
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => FN.touch(), true));
  Store.backend = 'idb';
  UI.route = fnRoute(FN.path());
  const t = setInterval(() => { if (window.M360) { clearInterval(t); FN.ready(fnApi); } }, 20);
}
/* the first start is an empty team, filled from the notebook, not the fictional one */
const _sampleFn = makeSample;
makeSample = function () { return S ? _sampleFn.apply(this, arguments) : blankState(); };

const fnPath = r => [r.view, r.id || (r.tab ? '-' : ''), r.tab || ''].join('/').replace(/\/+$/, '');
function fnRoute(path) {
  const p = String(path || '').split('/'), view = VIEWS[p[0]] ? p[0] : 'today', r = { view };
  if (p[1] && p[1] !== '-') r.id = p[1];
  if (p[2]) r.tab = p[2]; else if (view === 'engineer') r.tab = 'overview';
  if (p[3]) r.sel = p[3];
  return r;
}
const fnApi = {
  state: () => S,
  make: { uid, engineer: newEngineer, session: newSession },
  save: saveNowFn, pending: () => Store.pending || Store.saving,
  changed(redraw) { touch(); if (redraw) render(); },
  open(path) { const r = fnRoute(path); if (fnPath(r) !== fnPath(UI.route) || r.sel) go(r.view, r); else render(); },
  has: id => !S.meta.sample && !!engById(id),
  /* what waits for a decision, for First Ninety's Today screen */
  needs() {
    if (S.meta.sample) return [];
    return needsNow42(activeEngineers()).filter(x => x.chip[0] && !/^(Overdue|Your action)$/.test(x.chip[1]) || /data-act="ld-build"/.test(x.btn)).slice(0, 4).map(x => {
      const at = k => (new RegExp('data-' + k + '="([^"]*)"').exec(x.btn) || [])[1] || '', act = at('act');
      return { title: tx(x.t), sub: tx(x.sub), path: act === 'eng' ? 'engineer/' + at('id') + '/' + at('tab') + '/' + at('sel') : act === 'wfm-open' ? 'schedule' : 'leader' };
    });
  }
};
const _saveFn = saveNow;
function saveNowFn() { return saveNow(); }
saveNow = function () { if (S) FN.blend(); return _saveFn.apply(this, arguments); };

/* ------------------------------ one menu: the app has it, this bar has the tabs ------------------------------ */
const FN_TABS = [
  [['today', 'Needs you now'], ['dashboard', 'Everyone'], ['know', 'Know your people'], ['wrapup', 'Weekly wrap-up']],
  [['lifecycle', 'First-year plan'], ['skills', 'Skills'], ['upward', 'Upward 1:1s'], ['exec', 'Executive reviews'], ['self', 'My README and 360']],
  [['exports', 'Export'], ['import', 'Import'], ['settings', 'Setup'], ['guide', 'How it works']]
];
sidebarHTML = () => '';
drawMobNav = () => {};
maybeTour42 = () => {};
suitebarHTML = function () {
  const v = UI.route.view, set = FN_TABS.find(g => g.some(t => t[0] === v)), n = UI.files.length;
  const tab = (l, on, attrs) => '<button type="button" class="fn-tab"' + (on ? ' aria-current="page"' : '') + ' ' + attrs + '>' + esc(l) + '</button>';
  const tabs = v === 'engineer' && !S.meta.sample ? tab('1:1s and notes', false, 'data-act="fn-person" data-id="' + esc(UI.route.id || '') + '"') + tab('Full record', true, 'data-act="eng" data-id="' + esc(UI.route.id || '') + '"')
    : set ? set.map(t => tab(tx(t[1]), t[0] === v, 'data-act="nav" data-view="' + t[0] + '"')).join('') : '';
  const tool = (act, ic, label, extra) => '<button type="button" class="fn-tool" data-act="' + act + '" title="' + label + '" aria-label="' + label + '"' + (extra || '') + '>' + icon(ic);
  return '<nav class="fn-tabs" aria-label="Screens in this section">' + tabs + '</nav><div class="fn-tools">' +
    tool('finder', 'search', 'Search people, screens and actions') + '</button>' +
    tool('ql-open', 'note', 'Quick log') + '<span>Quick log</span></button>' +
    tool('privacy', UI.privacy ? 'eyeoff' : 'eye', 'Hide private notes while you share your screen', ' aria-pressed="' + !!UI.privacy + '"') + '</button>' +
    tool('files-open', 'file', 'Files you exported in this session') + '<b id="files-count"' + (n ? '' : ' hidden') + '>' + n + '</b></button></div>';
};
ACTIONS['fn-person'] = (b, d) => FN.person(d.id);
applyAppearance = function () { document.documentElement.setAttribute('data-theme', 'light'); document.documentElement.removeAttribute('data-accent'); };
const _bannerFn = bannerHTML;
bannerHTML = function () {
  PREFS.hideSample = false; /* it is the way back to the real team */
  return _bannerFn().replace('Start my team', 'Use my people').replace('a fictional team to explore.', 'a fictional team. Nothing here is linked to your own people.');
};
const _renderFn = render;
render = function () {
  _renderFn.apply(this, arguments);
  if (S) FN.route(fnPath(UI.route));
  const on = document.querySelector('.fn-tabs [aria-current]');
  if (on && on.parentNode.scrollWidth > on.parentNode.clientWidth) on.parentNode.scrollLeft = on.offsetLeft - 40;
};

/* ------------------------------ the two actions that behave differently here ------------------------------ */
ACTIONS['start-own'] = async () => {
  if (!S.meta.sample) return setupWizard();
  if (!await confirmDanger('Use your own people?', 'The fictional team is removed, with anything you typed into it. The people from your notebook take its place.', 'Use my people')) return;
  S = blankState(); FN.blend(); touch(); go('dashboard');
};
ACTIONS['load-sample'] = async (b, d) => {
  if (!S.meta.sample && S.engineers.length && !await confirmDanger('Replace your team records with the sample team?', 'Skills, scorecards, reviews, leave and exports are replaced for good. Your notebook keeps its people, 1:1s and promises. Save a backup first.', 'Load sample')) return;
  S = _sampleFn(d && d.big ? { big: Number(d.big) } : null); touch(); go('today');
};
ACTIONS.backup = () => FN.backup();
ACTIONS['eng-del'] = async (b, d) => {
  const e = engById(d.eid); if (!e) return;
  if (!await confirmDanger('Delete ' + e.name + '?', 'This deletes the full record and also the 1:1 notes and promises in your notebook. To keep them, set the status to “Moved on” instead.')) return;
  S.engineers = S.engineers.filter(x => x.id !== e.id);
  delete S.private[e.id];
  Object.values(S.manager.spof).forEach(p => { if (p.primary === e.id) p.primary = ''; if (p.backup === e.id) p.backup = ''; });
  touch(); go('dashboard'); toast(e.name + ' deleted.');
};
/* answers from a finished 1:1 with your manager */
const _upwardFn = VIEWS.upward;
VIEWS.upward = function () {
  const out = _upwardFn(), rec = S.manager.upward.slice().sort(byDateDesc()).find((r, i, l) => r.id === pickSel(l));
  const qa = ((rec && rec.qa) || []).filter(q => q.a);
  if (qa.length) out.html += '<section class="card"><h3>What you wrote in the 1:1</h3><dl class="fn-qa">' + qa.map(q => '<dt>' + esc(q.q) + '</dt><dd dir="auto">' + esc(q.a) + '</dd>').join('') + '</dl></section>';
  return out;
};
/* any 1:1 counts towards the rhythm, and the rhythm is the one chosen for that person in the notebook */
const _cadenceFn = cadence;
cadence = function (e) {
  const out = _cadenceFn(e), plan = S.meta.sample ? null : FN.rhythm(e.id); if (!plan) return out;
  const last = e.sessions.filter(s => s.type !== 'adhoc' && s.date).sort(byDateDesc())[0], days = last && daysSince(last.date), next = plan.next ? 'Next ' + fmtShort(plan.next) : 'Due this week';
  out.weekly = !last ? (lifeDay() <= 14 ? { state: 'due', label: plan.next ? 'First one ' + fmtShort(plan.next) : 'Not started', last: '' } : { state: 'over', label: 'Not started', last: '' })
    : last.date >= weekStartISO(todayISO(), S.settings.weekStart) ? { state: 'ok', label: 'Done this week', last: last.date }
    : days <= plan.every - 4 ? { state: 'ok', label: next, last: last.date }
    : days <= plan.every + 3 ? { state: 'due', label: next, last: last.date }
    : { state: 'over', label: days + ' days since last', last: last.date };
  return out;
};
/* the page title says the same as its tab */
const _topbarFn = topbarHTML;
topbarHTML = function (out) {
  const t = FN_TABS.flat().find(x => x[0] === UI.route.view);
  return _topbarFn(t ? Object.assign({}, out, { title: t[1] }) : out);
};

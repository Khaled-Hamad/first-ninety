/* =====================================================================
   The frame: one sidebar with the screens and you, one slim toolbar.
   Everything appears once. What isn't a screen lives in your own menu.
   ===================================================================== */
{
  const order = ['today', 'kpis', 'dashboard', 'know', 'schedule', 'wrapup', 'reports', 'leader'];
  NAV.sort((a, b) => (order.indexOf(a.v) + 99) % 99 - (order.indexOf(b.v) + 99) % 99);
}
const shMe = cls => {
  const me = S.settings.managerName || '';
  return fnPhoto('<span class="avatar" style="background:' + avatarColor(me || 'me') + '">' + esc(initials(me || 'Me')) + '</span>');
};
const _sidebarSh = sidebarHTML;
sidebarHTML = function () {
  const h = _sidebarSh(), a = h.indexOf('<nav class="nav"'), b = h.indexOf('</nav>', a) + 6;
  const nav = h.slice(a, b).replace('<div class="nav-group"><span class="nl">Everyday</span></div>', '');
  const me = S.settings.managerName || 'Your profile', acc = fnMe(), small = PREFS.collapsed;
  return '<div class="sd-brand"><button type="button" class="sd-home" data-act="nav" data-view="today" aria-label="Manager360, go to Today">' + M360_MARK + '<span class="nl"><b>Manager360</b>' +
      '<span>' + (S.meta.sample ? 'Sample team' : esc(S.settings.teamName || 'My team')) + '</span></span></button>' +
    '<button type="button" class="icon-btn sd-fold" data-act="side-collapse" aria-expanded="' + !small + '" aria-label="' + (small ? 'Expand the menu' : 'Collapse the menu') + '" title="' + (small ? 'Expand the menu' : 'Collapse the menu') + '">' + icon('sidebar') + '</button>' +
    '<button type="button" class="icon-btn sd-close" data-act="nav-toggle" aria-label="Close menu">' + icon('x') + '</button></div>' +
    '<button type="button" class="sd-search" data-act="finder" aria-label="Search" title="Search people, screens and actions">' + icon('search') + '<span class="nl">Search</span><kbd class="nl">' + (ENV.mac ? '⌘K' : 'Ctrl K') + '</kbd></button>' + nav +
    '<div class="sd-foot"><button type="button" class="sd-me sb-me" data-act="menu" data-menu="me" aria-haspopup="true" aria-label="' + esc(me) + ', your menu" title="Settings, account, export and more">' + shMe() +
      '<span class="nl"><b>' + esc(me) + '</b><span>' + esc((acc && acc.email) || S.settings.managerTitle || '') + '</span></span></button>' +
    '<button type="button" class="icon-btn sb-lock" data-act="fn-lock" aria-label="Lock" title="Lock. Your passphrase opens it again.">' + icon('lock') + '</button></div>';
};
suitebarHTML = function () {
  const n = UI.files.length;
  return '<button type="button" class="icon-btn bar-menu" data-act="nav-toggle" aria-label="Open the menu">' + icon('sidebar') + '</button>' +
    '<button type="button" class="bar-title" data-act="to-top" tabindex="-1" aria-hidden="true"></button><span class="bar-gap"></span>' +
    (UI.privacy ? '<button type="button" class="bar-safe" data-act="privacy" title="Private notes are hidden. Click to show them again.">' + icon('eyeoff') + '<span>Screen-share safe</span></button>' : '') +
    '<button type="button" id="save-status" class="save-status" data-act="nav" data-view="nb-sync" role="status"></button>' +
    '<button type="button" class="icon-btn sb-files" data-act="files-open" aria-label="Your files" title="Everything you exported in this session">' + icon('file') + '<span class="count" id="files-count"' + (n ? '' : ' hidden') + '>' + n + '</span></button>' +
    '<button type="button" class="icon-btn bar-find" data-act="finder" aria-label="Search">' + icon('search') + '</button>' +
    '<button type="button" class="btn bar-log" data-act="ql-open" title="Quick log (press L)">' + icon('plus') + 'Quick log</button>' +
    '<button type="button" class="bar-me sb-me" data-act="menu" data-menu="me" aria-haspopup="true" aria-label="Your menu">' + shMe() + '</button>';
};
const _menuSh = menuItems;
menuItems = function (kind, d) {
  if (kind !== 'me') return _menuSh(kind, d);
  const nav = (v, l, i) => ({ l, i, a: 'data-act="nav" data-view="' + v + '"' });
  return [{ html: _menuSh(kind, d)[0].html }, { html: '<div class="menu-theme"><div class="seg-ctl" role="group" aria-label="Theme">' + THEMES.map(t => '<button type="button" class="seg-btn' + (PREFS.theme === t.id ? ' on' : '') + '" data-act="theme" data-v="' + t.id + '" aria-pressed="' + (PREFS.theme === t.id) + '" title="' + esc(t.l) + '">' + icon(t.i) + ({ light: 'Light', dark: 'Dark' }[t.id] || 'Auto') + '</button>').join('') + '</div><div class="menu-dots" role="group" aria-label="Color theme">' +
      ACCENTS.map(a => '<button type="button" class="dotty' + ((S.settings.accent || 'blue') === a.id ? ' on' : '') + '" data-accent="' + a.id + '" data-act="accent" data-v="' + a.id + '" aria-label="' + esc(a.l) + '" title="' + esc(a.l) + '" aria-pressed="' + ((S.settings.accent || 'blue') === a.id) + '"></button>').join('') + '</div></div>' },
    { l: 'Screen-share safe', i: UI.privacy ? 'eyeoff' : 'eye', a: 'data-act="privacy"', radio: true, on: UI.privacy }, { sep: true },
    nav('settings', 'Settings', 'gear'), nav('nb-account', 'Account & privacy', 'phone'), nav('nb-sync', 'Sync & versions', 'history'), { sep: true },
    nav('exports', 'Save & export', 'save'), nav('import', 'Import & templates', 'upload'), { l: 'Download a backup', i: 'folder', a: 'data-act="backup"' }, { sep: true },
    nav('guide', 'How it works', 'help'), { l: 'Lock', i: 'lock', a: 'data-act="fn-lock"' }];
};

/* ------------------------------ the toolbar names the page once its title has scrolled away ------------------------------ */
const shScroll = () => {
  const bar = $('#suitebar'), h1 = document.querySelector('#topbar:not([hidden]) h1, .eng-head h2, #view h2'); if (!bar) return;
  document.body.classList.toggle('scrolled', window.scrollY > 6);
  document.body.classList.toggle('titled', !!h1 && window.scrollY > 6 && h1.getBoundingClientRect().bottom < bar.offsetHeight + 2);
};
window.addEventListener('scroll', shScroll, { passive: true });
ACTIONS['to-top'] = () => window.scrollTo({ top: 0, behavior: FN.motion.reduced() ? 'auto' : 'smooth' });
const _renderSh = render;
render = function () {
  _renderSh.apply(this, arguments); if (!S) return;
  const t = document.querySelector('.bar-title'); if (t) t.textContent = document.title.split(' · ')[0];
  shScroll();
};

/* ------------------------------ motion: from where it came, back to where it came ------------------------------ */
const EASE_OUT = 'cubic-bezier(.23, 1, .32, 1)';
const shStill = () => !FN || FN.motion.reduced();
const _openMenuSh = openMenu;
openMenu = function (btn, items, kind) {
  if (UI.menuBtn === btn && UI.menu) return closeMenu();
  const top = window.scrollY; _openMenuSh(btn, items, kind); const m = UI.menu; if (!m) return; UI.menuBtn = btn;
  m.style.top = (btn.getBoundingClientRect().bottom + 6) + 'px'; window.scrollTo(0, top); /* focusing the first item must not move the page */
  const r = btn.getBoundingClientRect(), H = document.documentElement.clientHeight, up = r.bottom + m.offsetHeight + 14 > H && r.top > H - r.bottom;
  m.style.maxHeight = Math.max(160, (up ? r.top : H - r.bottom) - 16) + 'px';
  m.style.top = ((up ? r.top - m.offsetHeight - 6 : r.bottom + 6) + top) + 'px';
  const x = r.left + r.width / 2 - m.getBoundingClientRect().left;
  m.style.transformOrigin = Math.max(12, Math.min(x, m.offsetWidth - 12)) + 'px ' + (up ? '100%' : '0');
  m.animate(shStill() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.94)', filter: 'blur(3px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 180, easing: EASE_OUT });
};
closeMenu = function () {
  const m = UI.menu; if (!m) return; UI.menu = null; UI.menuBtn = null;
  m.className += ' leaving'; m.inert = true;
  const a = m.animate([{ opacity: 1 }, { opacity: 0, transform: shStill() ? 'none' : 'scale(.97)' }], { duration: 110, easing: 'ease-out', fill: 'forwards' }); a.onfinish = () => m.remove(); setTimeout(() => m.remove(), 200);
};

/* the chosen part of a segmented control slides to the new choice */
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('.seg-ctl button'); if (!b || b.classList.contains('on') || shStill()) return;
  const on = b.closest('.seg-ctl').querySelector('.on'); if (!on) return;
  const from = on.getBoundingClientRect(), name = b.textContent;
  requestAnimationFrame(() => {
    const now = $$('.seg-ctl button.on').find(x => x.textContent === name); if (!now) return;
    const to = now.getBoundingClientRect(); if (Math.abs(to.top - from.top) > 3) return;
    now.animate([{ transform: 'translateX(' + (from.left - to.left) + 'px)', width: from.width + 'px' }, { transform: 'none', width: to.width + 'px' }], { duration: 260, easing: EASE_OUT, pseudoElement: '::before' });
  });
}, true);

/* sheets on a phone: the finger holds the sheet, a flick throws it, and it can be caught on the way */
function shSheet(el, handle, scrim, close) {
  const M = FN.motion, size = () => el.offsetHeight + 24; let y = 0, run = null, start = 0;
  const put = v => { y = v; el.style.transform = v ? 'translateY(' + v + 'px)' : ''; if (scrim()) scrim().style.opacity = Math.max(0, 1 - v / size()); };
  const to = (goal, velocity, throwing) => { if (run) run.stop(); run = M.spring({ from: y, to: goal, velocity, damping: throwing ? .85 : 1, response: .3, onframe: v => put(goal ? v : Math.max(v, -8)), done: () => { run = null; if (goal) { close(); put(0); } } }); };
  M.drag(handle, 'y', {
    can: e => isPhone() && !e.target.closest('input, .nav, .sd-foot, .sd-search'),
    grab: () => { if (!run) return false; run.stop(); run = null; return true; },
    begin: () => { start = y; el.style.transition = 'none'; },
    move: d => { const v = start + d; put(v < 0 ? -M.rubber(-v, size()) : v); },
    end: (d, v, cancelled) => { const out = !cancelled && y + M.project(v) > size() / 2; if (M.reduced()) { put(0); if (out) close(); return; } to(out ? size() : 0, v, !!v); }
  });
  return { leave: () => M.reduced() ? close() : to(size(), 0), enter: () => { if (!M.reduced()) { put(size()); to(0, 0); } } };
}
/* dialogs */
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(w => {
  if (!w.classList || !w.classList.contains('modal-wrap') || !FN) return;
  const box = w.querySelector('.modal'), dim = document.createElement('div'); dim.className = 'dim'; w.prepend(dim);
  const shut = () => { w.dataset.going = '1'; w.querySelector('[data-modal=__close]').click(); };
  if (!isPhone()) { dim.animate([{ opacity: 0 }, { opacity: 1 }], 160); box.animate(shStill() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: EASE_OUT }); return; }
  const s = shSheet(box, w.querySelector('.modal-head'), () => dim, shut); s.enter();
  w.addEventListener('click', ev => {
    if (w.dataset.going || !(ev.target === w || ev.target.closest('[data-modal=__close]'))) return;
    ev.stopPropagation(); ev.preventDefault(); s.leave();
  }, true);
}))).observe($('#modal-root'), { childList: true });
/* the menu */
let shMenu = null;
document.addEventListener('pointerdown', ev => {
  if (shMenu || !FN || !isPhone()) return; const el = $('#sidebar'); if (!el || !ev.target.closest('#sidebar, #mobnav, .bar-menu')) return;
  shMenu = shSheet(el, el, () => null, () => { document.body.classList.remove('nav-open'); drawMobNav(); });
}, true);

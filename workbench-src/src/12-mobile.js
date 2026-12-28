/* =====================================================================
   v3.7 — phones: a bottom bar (Today, Team, Log, Schedule, Menu),
   charts drawn at phone width, tabs that keep the open tab in view,
   and the bar steps aside while the on-screen keyboard is up
   ===================================================================== */
const MOB_Q = window.matchMedia ? window.matchMedia('(max-width: 760px)') : { matches: false, addEventListener: () => {} };
function isPhone() { return !!MOB_Q.matches; }
const CW_DESK = { wide: CW.wide, half: CW.half, third: CW.third };
const FS_DESK = PAL_APP.fs;
/* charts keep readable labels on a phone: drawn narrower, with slightly larger text */
function fitCharts() {
  if (isPhone()) { CW.wide = 400; CW.half = 380; CW.third = 360; PAL_APP.fs = 12; }
  else { CW.wide = CW_DESK.wide; CW.half = CW_DESK.half; CW.third = CW_DESK.third; PAL_APP.fs = FS_DESK; }
}
function mobNavHTML() {
  const v = UI.route.view;
  const open = document.body.classList.contains('nav-open');
  const btn = (view, ic, label, on) => '<button type="button" class="mn-btn' + (on ? ' on' : '') + '" data-act="nav" data-view="' + view + '"' + (on ? ' aria-current="page"' : '') + '>' + icon(ic) + '<span>' + esc(label) + '</span></button>';
  const wait = (W().entries || []).filter(x => x.status === 'Requested').length;
  return btn('today', 'home', 'Today', v === 'today') +
    btn('dashboard', 'people', 'Team', v === 'dashboard' || v === 'engineer') +
    '<button type="button" class="mn-btn mn-log" data-act="ql-open" aria-label="Quick log"><span class="mn-ic">' + icon('plus') + '</span><span>Log</span></button>' +
    '<button type="button" class="mn-btn' + (v === 'schedule' ? ' on' : '') + '" data-act="nav" data-view="schedule"' + (v === 'schedule' ? ' aria-current="page"' : '') + '>' + icon('cal') + '<span>Schedule</span>' +
    (wait ? '<span class="mn-badge" title="' + plural(wait, 'request') + ' to decide">' + wait + '</span>' : '') + '</button>' +
    '<button type="button" class="mn-btn mn-menu' + (open ? ' on' : '') + '" data-act="nav-toggle" aria-expanded="' + open + '" aria-label="' + (open ? 'Close the menu' : 'Open the menu — every screen and your engineers') + '">' + icon(open ? 'x' : 'menu') + '<span>' + (open ? 'Close' : 'Menu') + '</span></button>';
}
function drawMobNav() {
  let n = document.getElementById('mobnav');
  if (!n) { n = document.createElement('nav'); n.id = 'mobnav'; n.className = 'mob-nav'; n.setAttribute('aria-label', 'Quick navigation'); document.body.appendChild(n); }
  if (!S) { n.innerHTML = ''; return; }
  try { n.innerHTML = termify(mobNavHTML()); } catch (e) { n.innerHTML = ''; }
}
/* the open tab scrolls into view when a tab row is wider than the screen */
function tabsIntoView() {
  document.querySelectorAll('#view .tabs, #view .seg-ctl, .rpt-tabs').forEach(t => {
    if (t.scrollWidth <= t.clientWidth + 1) return;
    const on = t.querySelector('.on, [aria-selected="true"], [aria-pressed="true"]'); if (!on) return;
    const x = on.offsetLeft - t.offsetLeft - (t.clientWidth - on.offsetWidth) / 2;
    t.scrollLeft = Math.max(0, x);
  });
}
const _renderDesk = render;
render = function () {
  fitCharts();
  _renderDesk.apply(this, arguments);
  drawMobNav();
  if (isPhone()) requestAnimationFrame(tabsIntoView);
};
const _navToggle = ACTIONS['nav-toggle'];
ACTIONS['nav-toggle'] = function () { _navToggle.apply(this, arguments); drawMobNav(); };
/* a tap on the dimmed page closes the menu */
document.addEventListener('click', ev => {
  if (!document.body.classList.contains('nav-open')) return;
  if (ev.target && ev.target.closest && (ev.target.closest('#sidebar') || ev.target.closest('#mobnav') || ev.target.closest('.suitebar'))) return;
  if (isPhone()) { document.body.classList.remove('nav-open'); drawMobNav(); }
}, true);
/* crossing between phone and desktop widths redraws the charts at the right size */
const onMobChange = () => { if (S) render(); };
if (MOB_Q.addEventListener) MOB_Q.addEventListener('change', onMobChange); else if (MOB_Q.addListener) MOB_Q.addListener(onMobChange);
/* the bottom bar steps aside while typing, so the on-screen keyboard never pushes it over the form */
const KB_SEL = 'input[type=text], input[type=search], input[type=number], input[type=email], input:not([type]), textarea, [contenteditable="true"]';
document.addEventListener('focusin', ev => { if (isPhone() && ev.target && ev.target.matches && ev.target.matches(KB_SEL)) document.body.classList.add('kb-open'); });
document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!(a && a.matches && a.matches(KB_SEL))) document.body.classList.remove('kb-open'); }, 120));
/* phones and tablets: mark touch so hover-only hints can step aside */
if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) document.documentElement.classList.add('touch');

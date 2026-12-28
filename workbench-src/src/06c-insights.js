/* =====================================================================
   v3.2 actions: reports, long team lists, find boxes, previous / next
   ===================================================================== */
Object.assign(ACTIONS, {
  'rpt-tab': (b, d) => { UI.cardsN = 12; go('reports', { tab: d.tab }); },
  'rpt-set': (b, d) => { UI[d.k] = d.k === 'rptWeeks' ? Number(d.v) : d.v; render(); },
  'rpt-more': () => { UI.cardsN = (Number(UI.cardsN) || 12) + 12; render(); },
  'ppl-view': (b, d) => { PREFS.pplView = d.v; savePrefs(); UI.pplN = 0; render(); },
  'ppl-more': (b, d) => { const st = Number(d.step) || 25; UI.pplN = Math.max(st, Number(UI.pplN) || st) + st; render(); },
  'ppl-all': (b, d) => { UI.pplN = Number(d.n) || 9999; render(); },
  'ppl-clear': () => { UI.q = Object.assign(UI.q || {}, { ppl: '' }); UI.pplGroup = ''; UI.pplFilter = 'all'; UI.pplN = 0; render(); },
  'nav-moved': () => { UI.showMoved = !UI.showMoved; render(); },
  'wk-all': () => { UI.wkAll = !UI.wkAll; render(); },
  'eng-step': (b, d) => { const tab = UI.route.tab || 'overview'; go('engineer', { id: d.id, tab: tab === 'sessions' || tab === 'impact' ? tab : tab, sel: null }); }
});
Object.assign(CHANGE_ACTS, {
  'rpt-group': el => { UI.rptGroup = el.value; UI.cardsN = 12; render(); },
  'rpt-sort': el => { UI.rptSort = el.value; render(); },
  'ppl-group': el => { UI.pplGroup = el.value; UI.pplN = 0; render(); },
  'ppl-filter': el => { UI.pplFilter = el.value; UI.pplN = 0; render(); },
  'ppl-sort': el => { UI.pplSort = el.value; render(); }
});
/* find boxes: the side list filters in place; other lists redraw after a short pause and keep the caret */
let FIND_T = null;
function filterNavList(q) {
  q = String(q || '').trim().toLowerCase();
  const box = document.querySelector('.nav-engs'); if (!box) return;
  let any = false;
  box.querySelectorAll('.nav-eng').forEach(b => { const on = !q || (b.getAttribute('data-name') || '').indexOf(q) >= 0; b.hidden = !on; if (on) any = true; });
  box.querySelectorAll('[data-grp]').forEach(h => { let n = h.nextElementSibling, vis = false; while (n && n.classList.contains('nav-eng')) { if (!n.hidden) vis = true; n = n.nextElementSibling; } h.hidden = !vis; });
  const nh = box.querySelector('.nav-nohit'); if (nh) nh.hidden = any;
}
document.addEventListener('input', ev => {
  const el = ev.target;
  if (!el || !el.matches || !el.matches('input[data-q]')) return;
  const k = el.getAttribute('data-q');
  UI.q = UI.q || {}; UI.q[k] = el.value;
  if (k === 'nav') { filterNavList(el.value); return; }
  UI.pplN = 0;
  clearTimeout(FIND_T);
  FIND_T = setTimeout(() => {
    const pos = el.selectionStart;
    render();
    const n = document.querySelector('input[data-q="' + k + '"]');
    if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch (e) { /* ignore */ } }
  }, 180);
});
document.addEventListener('keydown', ev => {
  const el = ev.target;
  if (!el || !el.matches || !el.matches('input[data-q]')) return;
  if (ev.key === 'Escape' && el.value) { ev.preventDefault(); ev.stopPropagation(); el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
  if (ev.key === 'Enter' && el.getAttribute('data-q') === 'nav') { const first = document.querySelector('.nav-engs .nav-eng:not([hidden])'); if (first) { ev.preventDefault(); first.click(); } }
});
/* v3.3: long teams pick a person from the side panel dropdown */
CHANGE_ACTS['nav-pick'] = el => { if (el.value) go('engineer', { id: el.value, tab: 'overview', sel: null }); };
ACTIONS['nav-list'] = () => { PREFS.navList = !PREFS.navList; savePrefs(); $('#sidebar').innerHTML = termify(sidebarHTML()); const f = $('#sidebar [data-act="nav-list"]'); if (f) f.focus(); };

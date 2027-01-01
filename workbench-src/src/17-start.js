/* =====================================================================
   The first weeks: what to do before the first day, setting up with the
   notebook's own steps, the planned 1:1 from everywhere, and a finished
   row that leaves before the list closes up
   ===================================================================== */
/* Start opens the agenda planned for that person. After day 90, or for the sample team, it's the weekly 1:1 as before. */
const onPlan = () => !!FN && !S.meta.sample && lifeDay() <= 90;
const oneBtn = () => onPlan() ? icon('chat') + 'Open 1:1' : icon('plus') + 'Weekly 1:1';
ACTIONS['plan-1on1'] = (b, d) => { if (!(onPlan() && FN.open1on1(d.eid))) start1on1(d.eid, 'weekly'); };

/* ------------------------------ Today, until the first day ------------------------------ */
function beforeHTML() {
  if (!FN || S.meta.sample || lifeDay() > 0) return '';
  const b = FN.before(); if (!b.total) return '';
  const rows = b.list.slice(0, UI.preAll ? b.list.length : 3).map(t => '<li class="todo' + (t.late ? ' late' : '') + '"><label class="todo-chk" title="Mark as done"><input type="checkbox" data-act-change="pre-done" data-id="' + esc(t.id) + '" aria-label="Mark as done: ' + esc(t.text) + '"></label>' +
    '<button type="button" class="todo-t" data-act="nav" data-view="nb-plan"><span class="todo-text">' + esc(t.text) + '</span><span class="todo-meta">' + esc(t.kind) + ' · ' + (t.late ? '<span class="bad-t">was due ' + esc(t.when) + '</span>' : 'by ' + esc(t.when)) + '</span></button></li>').join('');
  return '<section class="card pre-card"><header class="sec-head"><h3>Before you start</h3><span class="muted small">' + b.done + ' of ' + b.total + ' done</span></header>' +
    '<div class="pre-bar" role="img" aria-label="' + b.done + ' of ' + b.total + ' done"><i style="transform:scaleX(' + (b.done / b.total).toFixed(3) + ')"></i></div>' +
    (rows ? '<ul class="todo-list">' + rows + '</ul>' + (b.list.length > 3 ? '<button type="button" class="link-btn more-btn" data-act="pre-all">' + (UI.preAll ? 'Show fewer' : 'Show all ' + b.list.length) + '</button>' : '')
      : '<div class="empty-mini">Everything is done. Week 1 is waiting on your <button type="button" class="link-btn" data-act="nav" data-view="nb-plan">90-day plan</button>.</div>') + '</section>';
}
ACTIONS['pre-all'] = () => { UI.preAll = !UI.preAll; render(); };
CHANGE_ACTS['pre-done'] = el => {
  if (!el.checked) return;
  const back = FN.tick(el.getAttribute('data-id')); rowDone(el.closest('li'));
  fnApi.toast('Task done', () => { back(); render(); });
};

/* ------------------------------ the first visit ------------------------------ */
const _setupSt = setupHTML;
setupHTML = function () {
  if (!FN || S.meta.sample) return _setupSt();
  const d = S.settings.day1, keys = FN.keyCount(), step = (t, s, btns) => '<li><div class="st-t"><b>' + t + '</b><span>' + s + '</span></div><div class="btn-row">' + btns + '</div></li>';
  const go = (v, l) => '<button type="button" class="btn small" data-act="nav" data-view="' + v + '">' + l + '</button>';
  return '<section class="card setup st-setup"><header class="sec-head"><h3>Set up your team</h3></header><ol class="st-steps">' +
    step('Check your first day', 'It is set to ' + esc(WEEKDAYS[parseISO(d).getDay()] + ' ' + fmtDate(d)) + '. Every date in the plan counts from it.', '<button type="button" class="btn small" data-act="st-day1">Change</button>') +
    step('Add the people who report to you', 'A name is enough to start. Each person gets a planned series of 1:1s.', '<button type="button" class="btn small primary" data-act="st-person">' + icon('plus') + 'Add a person</button>' + go('import', 'Import from Excel')) +
    step('Add the key people outside your team', keys ? plural(keys, 'person', 'people') + ' added so far.' : 'Your peers, partner teams, HR and internal customers.', go('nb-key', keys ? 'Open' : 'Add')) +
    '</ol><p class="muted small">Want to look around first? <button type="button" class="link-btn" data-act="load-sample">Load the sample team</button></p></section>';
};
ACTIONS['st-day1'] = () => FN.firstDay();
ACTIONS['st-person'] = () => FN.addPerson();

/* ------------------------------ one work week in both halves of the app ------------------------------ */
const ST_WEEK = { fri: ['1,2,3,4,5', '0,1,2,3,4', 0, 'Friday and Saturday', 'Monday to Friday', 'Sunday to Thursday'], sat: ['0,1,2,3,4', '1,2,3,4,5', 1, 'Saturday and Sunday', 'Sunday to Thursday', 'Monday to Friday'] };
const stWeek = () => { const w = FN && S && activeEngineers().length && !S.meta.sample && !S.settings.weekAsked && ST_WEEK[FN.weekend()]; return w && String(wfmRules().workDays) === w[0] ? w : null; };
const stWeekHTML = () => { const w = stWeek(); return w ? '<div class="banner soft st-week">' + icon('cal') + '<div>Your 90-day plan keeps ' + w[3] + ' free, but the team schedule works ' + w[4] + '.</div><div class="btn-row"><button type="button" class="btn small primary" data-act="st-week" data-v="fix">Use ' + w[5] + '</button><button type="button" class="btn small" data-act="st-week" data-v="keep">Keep both</button></div></div>' : ''; };
['today', 'schedule'].forEach(v => { const was = VIEWS[v]; VIEWS[v] = function () { const out = was.apply(this, arguments); if (out && out.html) out.html = stWeekHTML() + out.html; return out; }; });
ACTIONS['st-week'] = (b, d) => {
  const w = stWeek(); if (!w) return;
  const R = wfmRules(), old = [R.workDays, S.settings.weekStart]; S.settings.weekAsked = true;
  if (d.v === 'fix') { R.workDays = w[1]; S.settings.weekStart = w[2]; }
  touch(); render();
  if (d.v === 'fix') fnApi.toast('The team schedule now works ' + w[5], () => { R.workDays = old[0]; S.settings.weekStart = old[1]; delete S.settings.weekAsked; touch(); render(); });
};

/* ------------------------------ a finished row ------------------------------ */
/* the tick shows first, then the row leaves and the list closes up, instead of everything jumping at once */
function rowDone(li, then) {
  const end = () => { if (then) then(); render(); };
  if (!li || !li.isConnected) return end();
  li.classList.add('is-done'); li.inert = true;
  if (!li.animate || !FN || FN.motion.reduced()) return void setTimeout(end, 450);
  li.style.overflow = 'hidden';
  const h = li.offsetHeight, a = li.animate([{ height: h + 'px', opacity: 1, paddingBlock: getComputedStyle(li).paddingTop }, { opacity: 0, offset: .5 }, { height: 0, opacity: 0, paddingBlock: 0 }], { duration: 240, delay: 260, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'forwards' });
  let over = false; const once = () => { if (!over) { over = true; end(); } }; a.onfinish = once; setTimeout(once, 700);
}

/* ------------------------------ a row that scrolls sideways says so ------------------------------ */
/* the fade is there only while something is hidden past the edge */
const moreX = el => { const on = el.scrollWidth - el.clientWidth - Math.abs(el.scrollLeft) > 4; if (on !== el.classList.contains('more-x')) el.classList.toggle('more-x', on); };
const moreAll = () => document.querySelectorAll('.tabs, .seg-ctl').forEach(moreX);
document.addEventListener('scroll', e => { if (e.target.matches && e.target.matches('.tabs, .seg-ctl')) moreX(e.target); }, { capture: true, passive: true });
addEventListener('resize', moreAll);
{ let q = 0; new MutationObserver(() => { q = q || requestAnimationFrame(() => { q = 0; moreAll(); }); }).observe(document.body, { childList: true, subtree: true }); }

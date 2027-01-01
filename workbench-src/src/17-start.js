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

/* until the first day, nobody can be expected to know the role, the team or the numbers */
const earlyDays = () => !!FN && !S.meta.sample && lifeDay() < 1;
const dayOne = () => WEEKDAYS[parseISO(S.settings.day1).getDay()] + ' ' + fmtDate(S.settings.day1);
/* before anyone is added, Today has no list of its own for what is due in the work plan */
function dueHTML() {
  if (!FN || S.meta.sample || lifeDay() < 1 || activeEngineers().length) return '';
  const l = FN.work(); if (!l.length) return '';
  return '<section class="card pre-card"><header class="sec-head"><h3>From your work plan</h3><button type="button" class="link-btn small" data-act="nav" data-view="nb-plan">Open plan</button></header><ul class="todo-list">' + l.slice(0, 5).map(t => '<li class="todo' + (t.late ? ' late' : '') + '"><label class="todo-chk" title="Mark as done"><input type="checkbox" data-act-change="pre-done" data-id="' + esc(t.id) + '" aria-label="Mark as done: ' + esc(t.text) + '"></label>' +
    '<button type="button" class="todo-t" data-act="nav" data-view="nb-plan"><span class="todo-text">' + esc(t.text) + '</span><span class="todo-meta">' + esc(t.kind) + ' · ' + (t.late ? '<span class="bad-t">was due ' + esc(t.when) + '</span>' : 'due today') + '</span></button></li>').join('') + '</ul></section>';
}

/* ------------------------------ finding out the role, from the first day ------------------------------ */
const roleRow = (p, btns) => '<li' + (p.done ? ' class="is-ok"' : '') + '><div class="st-t"><b>' + esc(p.t) + (p.done ? '<span class="sr-only">, recorded</span>' : '') + '</b><span dir="auto">' + esc(p.s) + '</span></div>' + (btns ? '<div class="btn-row">' + btns + '</div>' : '') + '</li>';
const roleGo = (p, l) => '<button type="button" class="btn small" data-act="st-role" data-id="' + p.id + '" aria-label="' + esc(l + ': ' + p.t) + '">' + l + '</button>';
function roleHTML(foot) {
  const r = FN && !S.meta.sample && FN.role(); if (!r || !(r.ask || foot)) return '';
  return '<section class="card setup st-setup role-card"><header class="sec-head"><h3>Find out your role</h3><span class="muted small">' + r.n + ' of ' + r.parts.length + ' recorded</span></header><ol class="st-steps">' +
    r.parts.map(p => roleRow(p, p.id === 'team' && !p.done && !activeEngineers().length ? '<button type="button" class="btn small" data-act="st-person">' + icon('plus') + 'Add a person</button>' : roleGo(p, p.done ? 'Edit' : p.id === 'team' ? 'Confirm' : 'Add'))).join('') + '</ol>' + (foot || '') + '</section>';
}
ACTIONS['st-role'] = (b, d) => go('nb-role', { id: d.id });

/* ------------------------------ the first visit ------------------------------ */
const _setupSt = setupHTML;
setupHTML = function () {
  if (!FN || S.meta.sample) return _setupSt();
  const day = '<button type="button" class="link-btn" data-act="st-day1">Change</button>', look = 'Want to look around first? <button type="button" class="link-btn" data-act="load-sample">Load the sample team</button>';
  if (!earlyDays()) return roleHTML('<p class="muted small">Day 1 is set to ' + esc(dayOne()) + '. ' + day + '. ' + look + '</p>');
  return '<section class="card setup st-setup role-card"><header class="sec-head"><h3>From your first day</h3></header><p>You will find out these four things after you start on ' + esc(dayOne()) + ' (' + day + '). Nothing to fill in before then.</p><ol class="st-steps">' +
    FN.role().parts.map(p => roleRow(p, p.done ? roleGo(p, 'Edit') : '')).join('') + '</ol><p class="muted small">Already know something? <button type="button" class="link-btn" data-act="nav" data-view="nb-role">Add it to Your role</button>. ' + look + '</p></section>';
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

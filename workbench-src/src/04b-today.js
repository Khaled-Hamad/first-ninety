/* =====================================================================
   Today — the everyday home: quick log, this week's 1:1s, open work
   ===================================================================== */
function qlSel(key, label, opts, v) {
  return '<label class="ql-f"><span>' + esc(tx(label)) + '</span><select data-ql="' + key + '">' + opts.map(x => {
    const o = (x && typeof x === 'object') ? x : { v: x, l: x === '' ? '—' : x };
    return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(v == null ? '' : v) ? ' selected' : '') + '>' + esc(tx(o.l)) + '</option>';
  }).join('') + '</select></label>';
}
/* Everyone on the team for the quick log's Who list: grouped by group / pod, A to Z, with a way to add someone new */
function qlWhoOpts(eid, eng) {
  const act = (eng || activeEngineers()).slice().sort((a, b) => a.name.localeCompare(b.name));
  const opt = e => '<option value="' + e.id + '"' + (e.id === eid ? ' selected' : '') + '>' + esc(e.name) + '</option>';
  const groups = groupsOf();
  let o = '<option value=""' + (eid ? '' : ' selected') + '>Choose a person (' + act.length + ')…</option>';
  if (groups.length) groups.concat(['']).forEach(g => {
    const l = act.filter(e => String(e.group || '').trim() === g);
    if (l.length) o += '<optgroup label="' + esc((g || 'No group') + ' · ' + l.length) + '">' + l.map(opt).join('') + '</optgroup>';
  }); else o += act.map(opt).join('');
  return o + '<optgroup label="Not in the list?"><option value="__new">+ Add a new person…</option></optgroup>';
}
/* The quick log form. o.eid fixes the person (engineer page); otherwise the person is picked from a dropdown of the whole team */
function qlHTML(o) {
  o = o || {};
  const st = qlState();
  const eng = activeEngineers();
  const fixed = o.eid || '';
  const eid = fixed || (eng.some(e => e.id === st.eid) ? st.eid : '');
  const K = QL_KINDS.find(k => k.id === st.kind) || QL_KINDS[0];
  const d = st.draft || {};
  const n = ++FID;
  const cur = eid ? engById(eid) : null;
  const people = fixed ? '' : '<div class="ql-row"><label class="ql-lbl" for="qlw' + n + '">Who</label><div class="ql-who-wrap">' +
    (cur ? '<span class="avatar sm" style="background:' + avatarColor(cur.id) + '" aria-hidden="true">' + esc(initials(cur.name)) + '</span>' : '<span class="avatar sm ql-who-none" aria-hidden="true">' + icon('people') + '</span>') +
    '<select id="qlw' + n + '" class="ql-who" data-act-change="ql-who">' + qlWhoOpts(eid, eng) + '</select>' +
    (cur && (cur.title || cur.group) ? '<span class="ql-who-meta">' + esc([cur.title, cur.group].filter(Boolean).join(' · ')) + '</span>' : '') + '</div></div>';
  const kinds = '<div class="ql-row"><span class="ql-lbl" id="qlk' + n + '">What</span><div class="seg-ctl ql-kinds" role="group" aria-labelledby="qlk' + n + '">' +
    QL_KINDS.map(k => '<button type="button" class="seg-btn' + (k.id === K.id ? ' on' : '') + (k.id === 'private' ? ' priv' : '') + '" data-act="ql-kind" data-k="' + k.id + '" aria-pressed="' + (k.id === K.id) + '">' + icon(k.i) + esc(tx(k.l)) + '</button>').join('') + '</div></div>';
  let body;
  if (K.id === 'feedback') {
    body = '<div class="ql-sbi">' + [['situation', 'Situation', 'When and where?'], ['behavior', 'Behavior', 'What exactly did they do or say?'], ['impact', 'Impact', 'What effect did it have?']].map(x =>
      '<label class="ql-f"><span>' + x[1] + '</span><input type="text" data-ql="' + x[0] + '" value="' + esc(d[x[0]] || '') + '" placeholder="' + esc(x[2]) + '"></label>').join('') + '</div>';
  } else {
    body = '<textarea class="ql-text" data-ql="text" rows="2" aria-label="' + esc(tx(K.l)) + '" placeholder="' + esc(tx(K.ph)) + '">' + esc(d.text || '') + '</textarea>';
  }
  let extra = '';
  if (K.id === 'action') extra = qlSel('owner', 'Owner', OPT.owner, d.owner || 'Engineer') + '<label class="ql-f"><span>Due</span><input type="date" data-ql="due" value="' + esc(d.due || addDays(todayISO(), 7)) + '"></label>';
  if (K.id === 'feedback') extra = qlSel('dir', 'Direction', OPT.fbDir, d.dir || OPT.fbDir[0]) + qlSel('fkind', 'Type', OPT.fbKind, d.fkind || OPT.fbKind[0]);
  if (K.id === 'blocker') extra = qlSel('needsMe', 'Needs me', OPT.yesNo, d.needsMe || 'Yes') + qlSel('btype', 'Type', [''].concat(OPT.blockerType), d.btype || '');
  if (K.id === 'win') extra = qlSel('cat', 'Category', [''].concat(setList('impactCats')()), d.cat || '');
  if (K.id === 'private') extra = qlSel('cat', 'Category', OPT.privCat, d.cat || 'Other');
  extra += '<label class="ql-f"><span>Date</span><input type="date" data-ql="date" value="' + esc(d.date || todayISO()) + '"></label>';
  return '<div class="ql' + (K.id === 'private' ? ' is-priv' : '') + '" data-ql-box' + (fixed ? ' data-eid="' + fixed + '"' : '') + '>' + people + kinds +
    '<div class="ql-body">' + body + '<p class="ql-read" role="status"></p></div>' +
    '<div class="ql-foot"><div class="ql-extra">' + extra + '</div>' +
    '<button type="button" class="btn primary ql-go" data-act="ql-save">' + icon('plus') + 'Log it</button></div>' +
    '<div class="ql-hint">' + icon(K.id === 'private' ? 'lock' : 'info') + '<span>' + esc(tx(K.hint)) + '<span class="kbd-hint"> · Enter saves' + (K.id === 'feedback' ? '' : ', Shift+Enter starts a new line') + '</span></span></div></div>';
}

function greetingLine() {
  const h = new Date().getHours();
  const g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const n = firstName(S.settings.managerName);
  return g + (n ? ', ' + n : '');
}
function lastWorkday() { return WEEKDAYS[((Number(S.settings.weekStart) || 0) + 4) % 7]; }

VIEWS.today = function () {
  const eng = activeEngineers();
  const t = todayISO(); const dt = parseISO(t);
  const sub = esc(greetingLine()) + ' · ' + esc(WEEKDAYS[dt.getDay()] + ' ' + fmtDate(t)) + ' · ' + dayLabel();
  if (!eng.length) return { title: 'Today', sub, html: setupHTML() };
  const html = '<div class="today-grid"><div class="today-main">' +
    '<section class="card ql-card"><header class="sec-head"><h3>' + icon('note') + 'Quick log</h3><span class="muted small">Capture it while it is fresh — it lands in the right record</span></header>' + qlHTML() + '</section>' +
    openWorkHTML(eng) + weekFeedHTML(eng) +
    '</div><div class="today-side">' + weekOneOnOnesHTML(eng) + awayTodayHTML(eng) + comingUpHTML() + '</div></div>';
  return { title: 'Today', sub, html };
};

function weekOneOnOnesHTML(eng) {
  const ord = { over: 0, due: 1, ok: 2 };
  const rows = eng.map(e => ({ e, c: cadence(e) })).sort((a, b) => ord[a.c.weekly.state] - ord[b.c.weekly.state] || a.e.name.localeCompare(b.e.name));
  const done = rows.filter(r => r.c.weekly.state === 'ok').length;
  const long = rows.length > 10;
  const todo = rows.filter(r => r.c.weekly.state !== 'ok'), held = rows.filter(r => r.c.weekly.state === 'ok');
  const cap = UI.wkAll ? rows.length : 8;
  const showRows = long ? todo.slice(0, cap).concat(UI.wkAll ? held : []) : rows;
  const li = showRows.map(({ e, c }) => {
    const w = c.weekly; const tn = w.state === 'ok' ? 'good' : w.ahead ? 'off' : w.state === 'due' ? 'watch' : 'bad';
    const also = [];
    if (c.monthly.state !== 'ok' && !c.monthly.ahead) also.push('monthly ' + (c.monthly.state === 'over' ? 'overdue' : 'due'));
    if (c.quarterly.state === 'over') also.push('quarterly overdue');
    const last = lastSession(e, 'weekly');
    const btn = w.state === 'ok' && last ? '<button type="button" class="btn tiny" data-act="eng" data-id="' + e.id + '" data-tab="sessions" data-sel="' + last.id + '">Open</button>'
      : '<button type="button" class="btn tiny' + (w.ahead ? '' : ' primary') + '" data-act="plan-1on1" data-eid="' + e.id + '">' + (w.ahead ? 'Open' : 'Start') + '</button>';
    return '<li class="wk-row"><button type="button" class="wk-who" data-act="eng" data-id="' + e.id + '" data-tab="overview"><span class="avatar sm" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span>' +
      '<span class="wk-txt"><span class="wk-name">' + esc(e.name) + '</span><span class="wk-sub"><span class="dot ' + tn + '"></span>' + esc(w.label) + (also.length ? ' · ' + esc(also.join(' · ')) : '') + '</span></span></button>' + btn + '</li>';
  }).join('');
  const heldLine = long && held.length && !UI.wkAll ? '<div class="wk-held"><span class="av-stack">' + held.slice(0, 6).map(r => '<span class="avatar xs" style="background:' + avatarColor(r.e.id) + '" title="' + esc(r.e.name) + '">' + esc(initials(r.e.name)) + '</span>').join('') + '</span><span class="muted small">' + held.length + ' held this week</span></div>' : '';
  const more = long && (todo.length > cap || held.length) ? '<button type="button" class="link-btn more-btn" data-act="wk-all">' + (UI.wkAll ? 'Show fewer' : 'Show all ' + rows.length) + '</button>' : '';
  return '<section class="card"><header class="sec-head"><h3>' + icon('chat') + '1:1s this week</h3><span class="pill ' + (done === eng.length ? 'good' : 'muted') + '">' + done + ' of ' + eng.length + ' held</span></header>' +
    (long && !todo.length && !UI.wkAll ? '<div class="empty-mini">Every weekly 1:1 is done.</div>' : '<ul class="wk-list' + (long ? ' long' : '') + '">' + li + '</ul>') + (long && todo.length > cap && !UI.wkAll ? '<div class="muted small wk-rest">+ ' + (todo.length - cap) + ' more still to hold</div>' : '') + heldLine + more + '</section>';
}

function todoRow(e, text, meta, path, doneV, late, openAttr, showWho) {
  return '<li class="todo' + (late ? ' late' : '') + '"><label class="todo-chk" title="Mark as ' + doneV.toLowerCase() + '"><input type="checkbox" data-act-change="todo-done" data-path="' + esc(path) + '" data-v="' + doneV + '" aria-label="Mark as ' + doneV.toLowerCase() + ': ' + esc(text) + '"></label>' +
    '<button type="button" class="todo-t" ' + openAttr + '><span class="todo-text">' + esc(text) + '</span><span class="todo-meta">' + (showWho ? '<span class="avatar xs" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span>' : '') + meta + '</span></button></li>';
}
function actionItemsHTML(list, showWho) {
  const t = todayISO();
  return list.map(({ e, x }) => {
    const late = !!(x.a.due && x.a.due < t);
    const meta = (showWho ? esc(firstName(e.name)) + ' · ' : '') + esc(tx(x.a.owner || 'Owner not set')) + (x.a.due ? ' · <span class="' + (late ? 'bad-t' : '') + '">' + (late ? 'overdue since ' : 'due ') + esc(fmtShort(x.a.due)) + '</span>' : '');
    return todoRow(e, x.a.text, meta, x.path, 'Done', late, 'data-act="eng" data-id="' + e.id + '" data-tab="sessions" data-sel="' + x.s.id + '"', showWho);
  }).join('');
}
function blockerItemsHTML(list, showWho) {
  return list.map(({ e, x }) => todoRow(e, x.b.text, (showWho ? esc(firstName(e.name)) + ' · ' : '') + (x.b.needsMe === 'Yes' ? 'needs you · ' : '') + (x.b.type ? esc(x.b.type) + ' · ' : '') + 'since ' + esc(fmtShort(x.s.date)), x.path, 'Cleared', false,
    'data-act="eng" data-id="' + e.id + '" data-tab="sessions" data-sel="' + x.s.id + '"', showWho)).join('');
}
function sortActs(arr) { return arr.sort((a, b) => String(a.x.a.due || '9999').localeCompare(String(b.x.a.due || '9999')) || String(a.x.s.date).localeCompare(String(b.x.s.date))); }
function openWorkHTML(eng) {
  const t = todayISO();
  const acts = []; eng.forEach(e => openActions(e).forEach(x => acts.push({ e, x })));
  sortActs(acts);
  /* what Needs you now already shows isn't listed twice */
  const up = typeof needsShown === 'function' ? needsShown(eng) : new Set(), list = acts.filter(r => !up.has(r.x.path)), above = acts.length - list.length;
  const blk = []; eng.forEach(e => openBlockers(e).forEach(x => { if (x.b.needsMe === 'Yes') blk.push({ e, x }); }));
  const od = acts.filter(r => r.x.a.due && r.x.a.due < t).length;
  const lim = UI.todoAll ? list.length : 6;
  return '<section class="card"><header class="sec-head"><h3>' + icon('check') + 'Open actions</h3><span class="pill ' + (od ? 'bad' : acts.length ? 'muted' : 'good') + '">' + acts.length + ' open' + (od ? ' · ' + od + ' overdue' : '') + '</span></header>' +
    (acts.length ? (list.length ? '<ul class="todo-list">' + actionItemsHTML(list.slice(0, lim), true) + '</ul>' : '') + (above ? '<p class="muted small more-btn">' + plural(above, 'overdue action') + (above === 1 ? ' is' : ' are') + ' in Needs you now.</p>' : '') +
      (list.length > 6 ? '<button type="button" class="link-btn more-btn" data-act="todo-all">' + (UI.todoAll ? 'Show fewer' : 'Show all ' + list.length) + '</button>' : '')
      : '<div class="empty-mini">No open actions. When you agree a next step, log it as an action.</div>') +
    (blk.length ? '<div class="mini-h">' + icon('warn') + 'Blockers waiting on you</div><ul class="todo-list">' + blockerItemsHTML(blk, true) + '</ul>' : '') + '</section>';
}
function feedItem(x, who) {
  return '<li class="feed-it k-' + x.kind + '"><span class="feed-ic">' + icon(x.i) + '</span><button type="button" class="feed-t" ' + x.act + '><span class="feed-h">' + (who ? '<b>' + esc(x.e.name) + '</b> · ' : '') + esc(tx(x.t)) + (x.tag ? ' ' + pill(x.tag) : '') + '</span>' +
    (x.sub ? '<span class="feed-s">' + esc(x.sub) + '</span>' : '') + '</button><span class="feed-d">' + esc(fmtShort(x.date)) + '</span></li>';
}
function weekFeedHTML(eng) {
  const ws = weekStartISO(todayISO(), S.settings.weekStart);
  const items = [];
  eng.forEach(e => activityOf(e, { priv: true, max: 40 }).filter(x => x.date >= ws).forEach(x => items.push(Object.assign({ e }, x))));
  items.sort(byDateDesc());
  const top = items.slice(0, 8);
  return '<section class="card"><header class="sec-head"><h3>' + icon('cal') + 'Logged this week</h3><span class="muted small">since ' + esc(WEEKDAYS[parseISO(ws).getDay()] + ' ' + fmtShort(ws)) + '</span></header>' +
    (top.length ? '<ul class="feed">' + top.map(x => feedItem(x, true)).join('') + '</ul>' + (items.length > 8 ? '<div class="muted small feed-more">+ ' + (items.length - 8) + ' more this week — open a person to see everything</div>' : '')
      : '<div class="empty-mini">Nothing logged yet this week.</div>') + '</section>';
}
function comingUpHTML() {
  const t = todayISO();
  const items = [];
  const wk = currentWrap();
  if (lifeDay() > 0) items.push({ h: 'Weekly 15-minute wrap-up', s: wk && wk.done ? 'Done this week' : 'Still open — best on ' + lastWorkday(), tone: wk && wk.done ? 'good' : 'watch', btn: wk && wk.done ? '' : '<button type="button" class="btn tiny" data-act="wrap-open">Start</button>' });
  LIFECYCLE.map(it => ({ it, st: lifecycleStatus(it) })).filter(x => !x.st.done).sort((a, b) => a.it.due - b.it.due).slice(0, 3).forEach(x => {
    const late = x.st.dueDate < t;
    items.push({ h: tx(x.it.t), s: (late ? 'Overdue since ' : 'Due ') + fmtShort(x.st.dueDate) + (x.st.auto ? ' · ' + tx(x.st.auto.progress) : ''), tone: late ? 'bad' : 'muted', btn: '<button type="button" class="btn tiny" data-act="nav" data-view="lifecycle">Plan</button>' });
  });
  const coll = []; activeEngineers().forEach(e => (e.cycles || []).forEach(c => { if (c.status === 'Collecting') coll.push(e); }));
  if (coll.length) items.push({ h: '360 feedback being collected', s: plural(coll.length, 'open cycle') + ' · ' + coll.map(e => firstName(e.name)).join(', '), tone: 'muted', btn: '' });
  return '<section class="card"><header class="sec-head"><h3>' + icon('lifecycle') + 'Coming up</h3><span class="muted small">' + dayLabel(' of your year') + '</span></header><ul class="up-list">' +
    items.map(x => '<li class="up-it"><span class="dot ' + x.tone + '"></span><div class="up-t"><span class="up-h">' + esc(x.h) + '</span><span class="up-s">' + esc(x.s) + '</span></div>' + x.btn + '</li>').join('') + '</ul></section>';
}

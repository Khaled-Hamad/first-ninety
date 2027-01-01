/* =====================================================================
   Engineer overview — everything about one person on one screen
   ===================================================================== */
ENG_TAB_VIEWS.overview = function (e) {
  const c = cadence(e);
  const t = todayISO();
  const ql = '<section class="card ql-card"><header class="sec-head"><h3>' + icon('note') + 'Quick log for ' + esc(firstName(e.name)) + '</h3><span class="muted small">Notes, wins, actions, feedback, blockers or a private note</span></header>' + qlHTML({ eid: e.id }) + '</section>';
  const act = activityOf(e, { priv: true, max: 12 });
  const feed = '<section class="card"><header class="sec-head"><h3>' + icon('lifecycle') + 'Recent activity</h3><span class="muted small">newest first</span></header>' +
    (act.length ? '<ul class="feed">' + act.map(x => feedItem(x, false)).join('') + '</ul>' : '<div class="empty-mini">Nothing recorded yet — start a 1:1 or log a note.</div>') + '</section>';

  const rows = [['weekly', 'Weekly 1:1', c.weekly], ['monthly', 'Monthly career 1:1', c.monthly], ['quarterly', 'Quarterly impact check', c.quarterly]];
  const checkins = '<section class="card"><header class="sec-head"><h3>' + icon('chat') + 'Check-ins</h3></header><ul class="up-list">' + rows.map(([type, label, st]) => {
    const tone = st.state === 'ok' ? 'good' : st.ahead ? 'off' : st.state === 'due' ? 'watch' : 'bad';
    const ls = lastSession(e, type);
    const btn = st.state === 'ok' && ls ? '<button type="button" class="btn tiny" data-act="eng" data-id="' + e.id + '" data-tab="sessions" data-sel="' + ls.id + '">Open</button>'
      : '<button type="button" class="btn tiny' + (type === 'weekly' && !st.ahead ? ' primary' : '') + '" data-act="' + (type === 'weekly' ? 'plan-1on1' : 'start-1on1') + '" data-eid="' + e.id + '" data-type="' + type + '">' + (type === 'weekly' && st.ahead ? 'Open' : 'Start') + '</button>';
    return '<li class="up-it"><span class="dot ' + tone + '"></span><div class="up-t"><span class="up-h">' + esc(tx(label)) + '</span><span class="up-s">' + esc(st.label) + '</span></div>' + btn + '</li>';
  }).join('') + '</ul></section>';

  const acts = sortActs(openActions(e).map(x => ({ e, x })));
  const blks = openBlockers(e).map(x => ({ e, x }));
  const od = acts.filter(r => r.x.a.due && r.x.a.due < t).length;
  const open = '<section class="card"><header class="sec-head"><h3>' + icon('check') + 'Open items</h3>' + (acts.length || blks.length ? '<span class="pill ' + (od ? 'bad' : 'muted') + '">' + (acts.length + blks.length) + ' open' + (od ? ' · ' + od + ' overdue' : '') + '</span>' : '') + '</header>' +
    (acts.length ? '<ul class="todo-list">' + actionItemsHTML(acts.slice(0, 8), false) + '</ul>' : '') +
    (blks.length ? '<div class="mini-h">' + icon('warn') + 'Blockers</div><ul class="todo-list">' + blockerItemsHTML(blks, false) + '</ul>' : '') +
    (!acts.length && !blks.length ? '<div class="empty-mini">Nothing open. Agreed next steps and blockers show up here.</div>' : '') + '</section>';

  const ip = idpProgress(e); const rd = readinessOf(e); const lc = latestCycle(e); const pu = pulseOf(e);
  const lastWin = e.impact.slice().sort(byDateDesc())[0];
  const gl = (label, v, sub, tn, tab) => '<button type="button" class="gl ' + (tn || '') + '" data-act="go-tab" data-tab="' + tab + '"><span class="gl-v">' + esc(v) + '</span><span class="gl-l">' + esc(tx(label)) + '</span><span class="gl-s">' + esc(sub) + '</span></button>';
  const glance = '<section class="card"><header class="sec-head"><h3>' + icon('trend') + 'At a glance</h3></header><div class="glance">' +
    gl('Pulse', pu ? pu.score + '/100' : '—', pu ? 'thriving check ' + fmtShort(pu.date) : 'no thriving check yet', pu ? pulseTone(pu.score) : '', 'sessions') +
    gl('Development plan', ip == null ? '—' : Math.round(ip) + '%', e.idp.finalized ? 'finalized ' + fmtShort(e.idp.finalized) : 'not finalized yet', e.idp.finalized || lifeDay() <= 90 ? '' : 'watch', 'idp') +
    gl('Wins logged', String(e.impact.length), lastWin ? 'latest ' + fmtShort(lastWin.date) : 'log the first one', '', 'impact') +
    gl('Promotion readiness', rd || '—', e.targetTier ? 'toward ' + tierName(e.targetTier) : 'no target tier', '', 'impact') +
    gl('Latest 360', lc ? (lc.status || '—') : '—', lc ? lc.type + ' · ' + (lc.period || '') : 'no cycle yet', '', 'feedback') +
    gl('Skills rated', String(S.settings.skills.filter(k => level(e, k.id) != null).length) + '/' + S.settings.skills.length, 'skill matrix', '', 'skills') + '</div></section>';

  const facts = [['Role', e.title], ['Tier', [tierName(e.tier), e.targetTier ? '→ ' + tierName(e.targetTier) : ''].filter(Boolean).join(' ')], ['Joined', fmtDate(e.startDate)], ['Location', e.location], ['Shift', e.shift], ['Focus', clip(e.focus, 140)], ['Likes feedback', clip(e.feedbackPref, 140)]].filter(x => x[1]);
  const about = '<section class="card"><header class="sec-head"><h3>' + icon('info') + 'About ' + esc(firstName(e.name)) + '</h3><button type="button" class="btn tiny" data-act="go-tab" data-tab="profile">Edit profile</button></header>' +
    (facts.length ? '<dl class="about">' + facts.map(x => '<dt>' + esc(tx(x[0])) + '</dt><dd>' + esc(x[1]) + '</dd>').join('') + '</dl>' : '<div class="empty-mini">Add their role, tier and focus in the profile.</div>') + '</section>';

  return '<div class="today-grid"><div class="today-main">' + ql + open + feed + '</div><div class="today-side">' + checkins + glance + about + '</div></div>';
};

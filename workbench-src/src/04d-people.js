/* =====================================================================
   Team list for long teams (v3.2): find, filter, group, order, list or
   cards, and paging — so 40 or 400 people stay easy to work with.
   ===================================================================== */
const PPL_FILTERS = [['all', 'Everyone'], ['flag', 'Anything needing attention'], ['due', 'Weekly 1:1 due or overdue'], ['overdue', 'Overdue actions'], ['load', 'Heavy load or high fatigue'], ['off', 'Off-track metrics'], ['promo', 'On a promotion track']];
const PPL_SORTS = [['attention', 'Needs attention first'], ['name', 'Name'], ['weekly', 'Weekly 1:1 status'], ['pulse', 'Pulse, lowest first'], ['idp', 'IDP progress, lowest first']];
function pplMatch(pc, f) {
  switch (f) {
    case 'due': return pc.c.weekly.state !== 'ok';
    case 'overdue': return pc.od > 0;
    case 'load': return pc.flags.some(x => /heavy|fatigue/i.test(x.t));
    case 'off': return pc.sc['Off track'] > 0;
    case 'promo': return !!pc.e.targetTier;
    case 'flag': return pc.flags.length > 0;
    default: return true;
  }
}
function peopleSectionHTML(eng) {
  const view = PREFS.pplView || (eng.length > 12 ? 'list' : 'cards');
  const q = String((UI.q && UI.q.ppl) || '').trim().toLowerCase();
  const g = UI.pplGroup || ''; const f = UI.pplFilter || 'all'; const so = UI.pplSort || (eng.length > 12 ? 'attention' : 'name');
  const groups = groupsOf();
  const pcs = new Map(eng.map(e => [e.id, personCard(e)]));
  let list = eng.filter(e => inGroup(e, g) && (!q || (e.name + ' ' + (e.title || '') + ' ' + (e.group || '') + ' ' + tierName(e.tier) + ' ' + (e.location || '')).toLowerCase().indexOf(q) >= 0) && pplMatch(pcs.get(e.id), f));
  const ord = { over: 0, due: 1, ok: 2 };
  const cmp = {
    name: (a, b) => a.name.localeCompare(b.name),
    attention: (a, b) => pcs.get(b.id).score - pcs.get(a.id).score || a.name.localeCompare(b.name),
    weekly: (a, b) => ord[pcs.get(a.id).c.weekly.state] - ord[pcs.get(b.id).c.weekly.state] || a.name.localeCompare(b.name),
    pulse: (a, b) => (pcs.get(a.id).pulse == null ? 999 : pcs.get(a.id).pulse) - (pcs.get(b.id).pulse == null ? 999 : pcs.get(b.id).pulse) || a.name.localeCompare(b.name),
    idp: (a, b) => (pcs.get(a.id).ip == null ? 999 : pcs.get(a.id).ip) - (pcs.get(b.id).ip == null ? 999 : pcs.get(b.id).ip) || a.name.localeCompare(b.name)
  };
  list = list.slice().sort(cmp[so] || cmp.name);
  const step = view === 'list' ? 25 : 12;
  const lim = Math.max(step, Number(UI.pplN) || step);
  const shown = list.slice(0, lim);
  const flagged = eng.filter(e => pcs.get(e.id).flags.length).length;
  const tools = '<div class="ppl-tools">' +
    '<div class="search-box">' + icon('search') + '<input type="search" data-q="ppl" value="' + esc((UI.q && UI.q.ppl) || '') + '" placeholder="Find a person, role or group" aria-label="Find a person" autocomplete="off"></div>' +
    (groups.length ? '<select data-act-change="ppl-group" aria-label="Group"><option value="">All groups</option>' + groups.map(x => '<option value="' + esc(x) + '"' + (g === x ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>' : '') +
    '<select data-act-change="ppl-filter" aria-label="Show">' + PPL_FILTERS.map(x => '<option value="' + x[0] + '"' + (f === x[0] ? ' selected' : '') + '>' + esc(x[1]) + (x[0] === 'flag' ? ' (' + flagged + ')' : '') + '</option>').join('') + '</select>' +
    '<select data-act-change="ppl-sort" aria-label="Order">' + PPL_SORTS.map(x => '<option value="' + x[0] + '"' + (so === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select>' +
    '<div class="seg-ctl" role="group" aria-label="Layout"><button type="button" class="' + (view === 'list' ? 'on' : '') + '" data-act="ppl-view" data-v="list" aria-pressed="' + (view === 'list') + '" title="List — best for large teams">' + icon('list') + 'List</button><button type="button" class="' + (view === 'cards' ? 'on' : '') + '" data-act="ppl-view" data-v="cards" aria-pressed="' + (view === 'cards') + '" title="Cards">' + icon('grid') + 'Cards</button></div>' +
    '<button type="button" class="btn small" data-act="eng-add">' + icon('plus') + 'Add</button></div>';
  const head = '<div class="h-sec-row ppl-head"><h2 class="h-sec">Team <span class="h-count">' + (list.length === eng.length ? eng.length : list.length + ' of ' + eng.length) + '</span></h2>' + tools + '</div>';
  let body;
  if (!list.length) body = '<div class="card empty-mini">No one matches. <button type="button" class="link-btn" data-act="ppl-clear">Clear the filters</button></div>';
  else if (view === 'cards') body = '<div class="eng-grid">' + shown.map(engCardHTML).join('') + '</div>';
  else body = '<div class="card ppl-card"><div class="table-scroll"><table class="ppl"><thead><tr><th>Person</th>' + (groups.length ? '<th>Group</th>' : '') + '<th>Weekly 1:1</th><th class="pl-mon">Monthly</th><th>' + esc(S.settings.pulseLabel || 'Pulse') + '</th><th class="num">Actions</th><th>IDP</th><th>Promotion</th><th>Needs</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
    shown.map(e => pplRowHTML(pcs.get(e.id), groups.length)).join('') + '</tbody></table></div></div>';
  const more = list.length > lim ? '<div class="more-row"><button type="button" class="btn" data-act="ppl-more" data-step="' + step + '">Show ' + Math.min(step, list.length - lim) + ' more</button><span class="muted small">' + lim + ' of ' + list.length + ' shown</span><button type="button" class="link-btn" data-act="ppl-all" data-n="' + list.length + '">Show all</button></div>' : '';
  return '<section class="ppl-sec" id="people">' + head + body + more + '</section>';
}
function statePill(c, label) { return '<span class="pill ' + (c.state === 'ok' ? 'good' : c.ahead ? 'muted' : c.state === 'due' ? 'watch' : 'bad') + '" title="' + esc(label + ': ' + c.label) + '">' + esc(c.label) + '</span>'; }
function pplRowHTML(pc, withGroup) {
  const e = pc.e;
  const pt = pc.pulse == null ? '' : pulseTone(pc.pulse);
  const cells = pc.row.cells.slice(-6).map(c => ({ b: c.held ? binEnergy(c.energy) : 'na', t: 'Week of ' + fmtShort(c.ws) + ': ' + (c.held ? (c.energy || 'held') + (c.pulse != null ? ' · pulse ' + c.pulse : '') : c.na ? 'before they joined' : 'no weekly 1:1') }));
  return '<tr><td><div class="pl-who"><span class="avatar sm" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span><div class="pl-id"><button type="button" class="link-btn strong" data-act="eng" data-id="' + e.id + '">' + esc(e.name) + '</button><span class="muted small">' + esc([e.title, tierName(e.tier)].filter(Boolean).join(' · ')) + '</span></div></div></td>' +
    (withGroup ? '<td class="muted small pl-grp" title="' + esc(e.group || '') + '">' + esc(e.group || '—') + '</td>' : '') +
    '<td>' + statePill(pc.c.weekly, 'Weekly 1:1') + '</td><td class="pl-mon">' + statePill(pc.c.monthly, 'Monthly career 1:1') + '</td>' +
    '<td><div class="pl-pulse"><b class="t-' + (pt || 'none') + '">' + (pc.pulse == null ? '—' : pc.pulse) + '</b>' + stripHTML(cells) + '</div></td>' +
    '<td class="num"><b class="' + (pc.od ? 'bad-text' : '') + '">' + pc.oa + '</b>' + (pc.od ? '<span class="muted small"> · ' + pc.od + ' late</span>' : '') + '</td>' +
    '<td><div class="pl-idp"><span class="bar" aria-hidden="true"><span style="width:' + (pc.ip == null ? 0 : Math.round(pc.ip)) + '%"></span></span><span class="small">' + (pc.ip == null ? '—' : Math.round(pc.ip) + '%') + '</span></div></td>' +
    '<td>' + (pc.readiness ? pill(pc.readiness) : e.targetTier ? '<span class="muted small">→ ' + esc(tierName(e.targetTier)) + '</span>' : '<span class="muted small">—</span>') + '</td>' +
    '<td>' + (pc.flags.length ? '<span class="pc-badge t-' + pc.flags[0].tone + '" title="' + esc(pc.flags.map(x => x.t).join(' · ')) + '">' + pc.flags.length + '</span><span class="pl-flag small">' + esc(pc.flags[0].t) + '</span>' : '<span class="muted small">—</span>') + '</td>' +
    '<td class="pl-acts"><button type="button" class="btn tiny primary" data-act="plan-1on1" data-eid="' + e.id + '" title="' + (onPlan() ? 'Open the planned 1:1' : 'Start a weekly 1:1') + '">1:1</button><button type="button" class="icon-btn" data-act="menu" data-menu="eng-export" data-eid="' + e.id + '" aria-haspopup="true" aria-label="' + esc('Export files for ' + e.name) + '" title="Export files">' + icon('file') + '</button></td></tr>';
}

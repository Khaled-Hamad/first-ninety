/* =====================================================================
   Engineer workspace
   ===================================================================== */
const ENG_TABS = [
  ['overview', 'Overview'], ['report', 'Report'], ['sessions', '1:1s'], ['impact', 'Impact & promotion'], ['idp', 'Development'],
  ['skills', 'Skills & scorecard'], ['feedback', '360 feedback'], ['reviews', 'Reviews'], ['profile', 'Profile'], ['private', 'Private']
];
/* Everyday tabs stay in view; the periodic ones sit under “More” until you open them */
const ENG_TABS_MAIN = ['overview', 'report', 'sessions', 'impact', 'idp'];
VIEWS.engineer = function () {
  const e = engById(UI.route.id);
  if (!e) { UI.route = { view: 'today' }; return VIEWS.today(); }
  const tab = ENG_TAB_VIEWS[UI.route.tab] ? UI.route.tab : 'overview';
  UI.route.tab = tab;
  const ctx = { eng: e };
  const head = '<section class="card eng-head compact"><div class="eh-main"><span class="avatar lg" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span>' +
    '<div class="eh-id"><div class="eh-name"><h2>' + esc(e.name) + '</h2>' + (e.status !== 'Active' ? pill(e.status, 'muted') : '') + '</div>' +
    '<div class="eh-role"><span>' + esc(e.title || 'Role not set') + '</span>' + (tierName(e.tier) ? '<span class="lvl-badge" title="' + esc(tx('Current tier')) + '">' + esc(tierName(e.tier)) + '</span>' : '') +
    (e.targetTier ? '<span class="lvl-arrow" aria-hidden="true">' + icon('arrow') + '</span><span class="lvl-badge target" title="' + esc(tx('Target tier')) + '">' + esc(tierName(e.targetTier)) + '</span>' : '') + '</div></div>' +
    '<div class="eh-actions">' + engStepHTML(e) + '<div class="btn-row">' +
    '<button type="button" class="btn primary" data-act="start-1on1" data-eid="' + e.id + '" data-type="weekly">' + icon('plus') + 'Weekly 1:1</button>' +
    '<button type="button" class="btn" data-act="ql-open" data-eid="' + e.id + '" title="Quick log (L)">' + icon('note') + 'Quick log</button>' +
    '<button type="button" class="btn" data-act="menu" data-menu="eng-more" data-eid="' + e.id + '" aria-haspopup="true">More ' + icon('down') + '</button>' +
    '<button type="button" class="btn" data-act="menu" data-menu="eng-export" data-eid="' + e.id + '" aria-haspopup="true">' + icon('file') + 'Export ' + icon('down') + '</button></div></div></div></section>';
  const tabBtn = t => '<button type="button" class="tab' + (tab === t[0] ? ' on' : '') + (t[0] === 'private' ? ' tab-private' : '') + '" data-act="go-tab" data-tab="' + t[0] + '"' + (tab === t[0] ? ' aria-current="page"' : '') + '>' + (t[0] === 'private' ? icon('lock') : '') + esc(tx(t[1])) + tabCount(e, t[0]) + '</button>';
  const main = ENG_TABS.filter(t => ENG_TABS_MAIN.indexOf(t[0]) >= 0);
  const extraOn = ENG_TABS.find(t => t[0] === tab && ENG_TABS_MAIN.indexOf(t[0]) < 0 && t[0] !== 'private');
  const tabs = '<nav class="tabs" aria-label="Engineer sections">' + main.map(tabBtn).join('') + (extraOn ? tabBtn(extraOn) : '') +
    '<button type="button" class="tab tab-more" data-act="menu" data-menu="eng-tabs" data-eid="' + e.id + '" aria-haspopup="true">' + 'More ' + icon('down') + '</button>' +
    '<span class="tab-gap"></span>' + tabBtn(ENG_TABS.find(t => t[0] === 'private')) + '</nav>';
  const body = (ENG_TAB_VIEWS[tab] || ENG_TAB_VIEWS.overview)(e, ctx);
  return { title: e.name, sub: esc([e.title, tierName(e.tier)].filter(Boolean).join(' · ') || 'Engineer record') + ' · ' + esc(S.settings.teamName), html: head + tabs + body, headless: true };
};
/* previous / next person, in the same order as the side list */
function engOrder() { return S.engineers.filter(x => x.status !== 'Moved on').sort((a, b) => a.name.localeCompare(b.name)); }
function engStepHTML(e) {
  const list = engOrder(); const i = list.findIndex(x => x.id === e.id);
  if (list.length < 2 || i < 0) return '';
  const p = list[(i - 1 + list.length) % list.length], n = list[(i + 1) % list.length];
  return '<div class="eh-step"><button type="button" class="icon-btn" data-act="eng-step" data-id="' + p.id + '" aria-label="' + esc('Previous: ' + p.name) + '" title="' + esc('Previous: ' + p.name) + '">' + icon('prev') + '</button><span class="muted small">' + (i + 1) + ' of ' + list.length + '</span><button type="button" class="icon-btn" data-act="eng-step" data-id="' + n.id + '" aria-label="' + esc('Next: ' + n.name) + '" title="' + esc('Next: ' + n.name) + '">' + icon('next') + '</button></div>';
}
function statChip(c, label) {
  const tone = c.state === 'ok' ? 'good' : c.state === 'due' ? 'watch' : 'bad';
  return '<div class="stat-chip ' + tone + '" title="' + esc(label + ': ' + c.label) + '"><span class="sc-dot"></span><div><span class="sc-l">' + esc(tx(label)) + '</span><span class="sc-v">' + esc(c.label) + '</span></div></div>';
}
function tabCount(e, t) {
  const n = t === 'sessions' ? e.sessions.length : t === 'impact' ? e.impact.length : t === 'feedback' ? e.cycles.length : t === 'reviews' ? e.reviews.length : 0;
  return n ? '<span class="tcount">' + n + '</span>' : '';
}
const ENG_TAB_VIEWS = {};

ENG_TAB_VIEWS.profile = function (e, ctx) {
  const oa = openActions(e); const ip = idpProgress(e); const rd = readinessOf(e);
  const roles = S.settings.skills.filter(k => { const p = spofPlan(k.id); return p.primary === e.id || p.backup === e.id; }).map(k => { const p = spofPlan(k.id); return k.name + ' (' + (p.primary === e.id ? 'primary' : 'backup · ' + (p.status || 'Not started')) + ')'; });
  const sole = S.settings.skills.filter(k => { const cv = coverage(k.id); return cv.count === 1 && cv.who[0].id === e.id; }).map(k => k.name);
  const lc = latestCycle(e);
  const glance = '<div class="kpis compact">' +
    kpi('Open action items', String(oa.length), oa.filter(x => x.a.due && x.a.due < todayISO()).length + ' overdue', oa.some(x => x.a.due && x.a.due < todayISO()) ? 'bad' : '', '', 'check') +
    kpi('IDP progress', ip == null ? '—' : Math.round(ip) + '%', e.idp.finalized ? 'finalized ' + fmtShort(e.idp.finalized) : 'not finalized', e.idp.finalized ? '' : 'watch', 'data-act="go-tab" data-tab="idp"', 'target') +
    kpi('Impact entries', String(e.impact.length), e.impact.length ? 'last ' + fmtShort(e.impact.slice().sort(byDateDesc())[0].date) : 'start logging', '', 'data-act="go-tab" data-tab="impact"', 'star') +
    kpi('Latest 360', lc ? esc(lc.status || '—') : '—', lc ? esc(lc.type + ' ' + lc.period) : 'no cycle yet', '', 'data-act="go-tab" data-tab="feedback"', 'people') +
    kpi('Promotion readiness', rd ? esc(rd) : '—', e.targetTier ? 'target ' + esc(tierName(e.targetTier)) : 'no target tier', '', 'data-act="go-tab" data-tab="impact"', 'trend') +
    '</div>';
  const spofCard = '<section class="card"><header class="sec-head"><h3>Knowledge coverage</h3></header>' +
    (sole.length ? '<p>' + pill('Sole expert', 'bad') + ' ' + esc(sole.join(', ')) + ' — make sure a backup is shadowing.</p>' : '<p class="muted">Not the only expert on any skill.</p>') +
    (roles.length ? '<p><b>SPOF plan roles:</b> ' + esc(roles.join('; ')) + '</p>' : '') + '</section>';
  return glance + renderSections(PROFILE_SECTIONS, 'engineers/#' + e.id, e, ctx) + spofCard +
    '<section class="card"><header class="sec-head"><h3>Remove</h3></header><p class="muted">Mark as “Moved on” to keep history, or delete the engineer and all their records.</p>' +
    '<button type="button" class="btn danger small" data-act="eng-del" data-eid="' + e.id + '">' + icon('trash') + 'Delete engineer</button></section>';
};

ENG_TAB_VIEWS.sessions = function (e, ctx) {
  const items = e.sessions.slice().sort(byDateDesc());
  const sel = pickSel(items);
  const rec = items.find(i => i.id === sel);
  const news = '<button type="button" class="btn primary small" data-act="new-session" data-eid="' + e.id + '" data-type="weekly">' + icon('plus') + 'Weekly</button>' +
    '<button type="button" class="btn small" data-act="new-session" data-eid="' + e.id + '" data-type="monthly">Monthly</button>' +
    '<button type="button" class="btn small" data-act="new-session" data-eid="' + e.id + '" data-type="quarterly">Quarterly</button>' +
    '<button type="button" class="btn small" data-act="new-session" data-eid="' + e.id + '" data-type="discovery">Discovery</button>' +
    '<button type="button" class="btn small" data-act="new-session" data-eid="' + e.id + '" data-type="adhoc">Check-in</button>';
  let form = '';
  if (rec) {
    const T = SESSION_TYPES[rec.type] || SESSION_TYPES.adhoc;
    const base = 'engineers/#' + e.id + '/sessions/#' + rec.id;
    const quick = !!(T.quick && !PREFS.fullForms);
    const fold = quick ? foldedSummary(T, rec) : null;
    const modeSw = T.quick ? '<div class="seg-ctl form-mode" role="group" aria-label="How much of the agenda to show">' +
      '<button type="button" class="seg-btn' + (quick ? ' on' : '') + '" data-act="form-mode" data-v="quick" aria-pressed="' + quick + '">Essentials</button>' +
      '<button type="button" class="seg-btn' + (!quick ? ' on' : '') + '" data-act="form-mode" data-v="full" aria-pressed="' + !quick + '">Full agenda</button></div>' : '';
    form = recHead(T.long, esc(fmtDate(rec.date)) + ' · ' + T.minutes + ' min' + (rec.type === 'adhoc' && rec.topic === 'Quick log' ? ' · from the quick log' : ''),
      modeSw + '<button type="button" class="btn small" data-act="focus-on" data-eid="' + e.id + '" data-id="' + rec.id + '" title="Hide the menu and run the 1:1 full width with a meeting clock">' + icon('timer') + 'Focus</button><button type="button" class="btn small" data-act="copy-agenda" data-eid="' + e.id + '" data-id="' + rec.id + '">' + icon('copy') + 'Copy agenda</button>' + delBtn('engineers/#' + e.id + '/sessions', rec.id, '1:1')) +
      (T.banner ? '<div class="banner soft">' + icon('spark') + '<div>' + esc(tx(T.banner)) + '</div></div>' : '') +
      (rec.type === 'weekly' ? carryOverHTML(e, rec) : '') +
      renderSections(quick ? T.quick : T.sections, base, rec, { eng: e, numbered: true }) +
      (fold && fold.secs.length ? '<div class="folded card">' + icon('info') + '<span>The full agenda also covers <b>' + esc(fold.secs.join(', ')) + '</b>' + (fold.filled ? ' — ' + plural(fold.filled, 'field') + ' there already ' + (fold.filled === 1 ? 'holds' : 'hold') + ' notes' : '') + '.</span>' +
        '<button type="button" class="btn small" data-act="form-mode" data-v="full">Show the full agenda</button></div>' : '');
  }
  return collectionHTML({
    items, sel, news, form, empty: 'No 1:1s recorded yet.', emptyForm: 'Start a weekly 1:1 — or a discovery 1:1 if this is Days 1–14.',
    label: it => {
      const T = SESSION_TYPES[it.type] || SESSION_TYPES.adhoc;
      const sub = it.type === 'weekly' ? (it.topWin || '') : it.type === 'quarterly' ? (it.period || '') + (it.readiness ? ' · ' + it.readiness : '') : it.type === 'monthly' ? (it.idpNotes || it.certNotes || '') : it.type === 'discovery' ? (it.friction || '') : (it.topic || it.notes || '');
      return { title: T.label + ' · ' + fmtShort(it.date), sub: clip(sub, 80), tag: it.type === 'weekly' ? it.energy : it.type === 'quarterly' ? it.readiness : '' };
    }
  });
};
function carryOverHTML(e, rec) {
  const acts = openActions(e).filter(x => x.s.id !== rec.id && x.s.date <= rec.date);
  const blks = openBlockers(e).filter(x => x.s.id !== rec.id && x.s.date <= rec.date);
  if (!acts.length && !blks.length) return '';
  return '<section class="card carry"><header class="sec-head"><h3>Carried over from earlier sessions</h3><span class="muted small">update status here</span></header>' +
    (acts.length ? '<div class="mini-h">Open action items</div><ul class="carry-list">' + acts.map(x => '<li><span>' + esc(x.a.text) + ' <span class="muted small">· ' + esc(tx(x.a.owner || '')) + (x.a.due ? ' · due ' + esc(fmtShort(x.a.due)) : '') + ' · from ' + esc(fmtShort(x.s.date)) + '</span>' + (x.a.due && x.a.due < todayISO() ? ' ' + pill('Overdue', 'bad') : '') + '</span>' +
      '<select data-path="' + esc(x.path) + '" data-rerender="1" aria-label="Status">' + selOpts(optList(OPT.actionStatus), x.a.status, false) + '</select></li>').join('') + '</ul>' : '') +
    (blks.length ? '<div class="mini-h">Open blockers</div><ul class="carry-list">' + blks.map(x => '<li><span>' + esc(x.b.text) + ' <span class="muted small">· ' + esc(x.b.type || '') + (x.b.needsMe === 'Yes' ? ' · needs you' : '') + ' · from ' + esc(fmtShort(x.s.date)) + '</span></span>' +
      '<select data-path="' + esc(x.path) + '" data-rerender="1" aria-label="Status">' + selOpts(optList(OPT.blockerStatus), x.b.status, false) + '</select></li>').join('') + '</ul>' : '') + '</section>';
}

ENG_TAB_VIEWS.skills = function (e) {
  const cats = skillCats();
  const skills = cats.map(cat => {
    const ks = S.settings.skills.filter(k => (k.cat || 'Technical') === cat);
    if (!ks.length) return '';
    return '<div class="mini-h">' + esc(cat) + '</div>' + ks.map(k => {
      const v = level(e, k.id); const cv = coverage(k.id);
      const sole = cv.count === 1 && cv.who[0].id === e.id;
      return '<div class="skill-row"><span class="sk-name">' + esc(k.name) + '</span>' +
        chipsHTML('engineers/#' + e.id + '/skills/' + k.id, [0, 1, 2, 3].map(n => ({ v: n, l: String(n) })), v) +
        '<span class="sk-cov">' + (sole ? pill('Sole expert', 'bad') : cv.spof ? pill('Team SPOF', 'watch') : '<span class="muted small">team: ' + cv.count + ' at ' + S.settings.spofLevel + '+</span>') + '</span></div>';
    }).join('');
  }).join('');
  const period = UI.route.period || curPeriod();
  ensureScoreEntries(e, period);
  const rows = scorecardRows(e, period);
  const periods = Array.from(new Set(allPeriods().concat([curPeriod(), periodLabel(addDays(todayISO(), -92), S.settings.periodMode), periodLabel(addDays(todayISO(), 92), S.settings.periodMode)]))).sort();
  const warn = lifeDay() <= 30 ? '<div class="banner warn">' + icon('warn') + '<div>' + dayLabel() + ': ' + (lifeDay() < 1 ? 'your first month is' : 'this is') + ' the calibration shadow month. Record actuals as <b>baseline</b> — don’t launch scorecards before 30 days of team metrics.</div></div>' : '';
  const tbl = '<div class="table-scroll"><table class="plain score"><thead><tr><th>Metric</th><th>Target (' + esc(tierName(e.tier) || 'default') + ')</th><th>Actual</th><th>Status</th><th>Baseline</th><th>Comment</th></tr></thead><tbody>' +
    rows.map(r => {
      const p = 'engineers/#' + e.id + '/scorecard/#' + r.x.id;
      return '<tr><th class="sk">' + esc(r.m.name) + ' <span class="muted small">(' + esc(r.m.unit) + ', ' + (r.m.better === 'lower' ? 'lower is better' : 'higher is better') + ')</span></th>' +
        '<td><input type="number" step="any" data-type="number" data-rerender="1" data-path="' + esc(p + '/target') + '" value="' + (r.x.target == null ? '' : esc(r.x.target)) + '" placeholder="' + esc(r.target == null ? '' : r.target) + '" aria-label="Target override"></td>' +
        '<td><input type="number" step="any" data-type="number" data-rerender="1" data-path="' + esc(p + '/actual') + '" value="' + (r.x.actual == null ? '' : esc(r.x.actual)) + '" aria-label="Actual"></td>' +
        '<td>' + (r.status ? pill(r.status, r.status === 'Baseline' ? 'info' : '') : '<span class="muted">—</span>') + '</td>' +
        '<td class="center"><input type="checkbox" data-type="bool" data-rerender="1" data-path="' + esc(p + '/baseline') + '"' + (r.x.baseline ? ' checked' : '') + ' aria-label="Baseline month"></td>' +
        '<td><input type="text" data-path="' + esc(p + '/comment') + '" value="' + esc(r.x.comment) + '" aria-label="Comment"></td></tr>';
    }).join('') + '</tbody></table></div>';
  return '<section class="card"><header class="sec-head"><h3>Skill levels (0–3)</h3><span class="muted small">0 none · 1 learning · 2 independent · 3 expert / can teach</span></header>' + skills + '</section>' +
    '<section class="card"><header class="sec-head"><h3>Role scorecard</h3><label class="inline">Period <select data-act-change="period" aria-label="Scorecard period">' + periods.map(p => '<option' + (p === period ? ' selected' : '') + '>' + esc(p) + '</option>').join('') + '</select></label></header>' +
    warn + '<p class="sec-help">Targets come from Settings for this engineer’s tier; type in the Target box to override for this period. Baseline results are excluded from status.</p>' + tbl + '</section>';
};

ENG_TAB_VIEWS.idp = function (e, ctx) {
  const ip = idpProgress(e);
  const head = '<section class="card idp-head"><div><div class="kicker">Individual Development Plan</div><p class="muted">' + esc(e.aspiration ? 'Aspiration: ' + clip(e.aspiration, 160) : 'Add the engineer’s career aspiration in Profile.') + '</p></div>' +
    '<div class="big-num">' + (ip == null ? '—' : Math.round(ip) + '<small>%</small>') + '<span>average goal progress</span></div>' +
    '<button type="button" class="btn small" data-act="export" data-what="eng-docx" data-doc="idp" data-eid="' + e.id + '">' + icon('readme') + 'Export IDP</button></section>';
  return head + renderSections(IDP_SECTIONS, 'engineers/#' + e.id + '/idp', e.idp, ctx);
};

ENG_TAB_VIEWS.impact = function (e, ctx) {
  const rub = rubricOf(e);
  const lastQ = lastSession(e, 'quarterly');
  const covRows = rub.map(c => {
    const ev = evidenceFor(e, c.id);
    const q = lastQ && (lastQ.rubric || []).find(r => r.cid === c.id);
    return '<tr><td>' + esc(c.text) + '</td><td class="center">' + (ev.length ? pill(String(ev.length), 'good') : pill('0', 'bad')) + '</td><td>' + (q && q.status ? pill(q.status) : '<span class="muted">—</span>') + '</td></tr>';
  }).join('');
  const promo = '<section class="card"><header class="sec-head"><h3>Promotion Evidence Doc</h3><button type="button" class="btn small" data-act="export" data-what="eng-docx" data-doc="evidence" data-eid="' + e.id + '">' + icon('readme') + 'Export evidence doc</button></header>' +
    '<div class="fgrid">' + PROFILE_SECTIONS[2].fields.map(f => renderField(f, 'engineers/#' + e.id, e, ctx)).join('') + '</div>' +
    (rub.length ? '<div class="mini-h">Evidence against the ' + esc(tierName(e.targetTier || e.tier)) + ' rubric</div><div class="table-scroll"><table class="plain"><thead><tr><th>Criterion</th><th>Evidence</th><th>Last quarterly check</th></tr></thead><tbody>' + covRows + '</tbody></table></div>' : '<p class="muted">Set a target tier to see rubric coverage.</p>') + '</section>';
  const items = e.impact.slice().sort(byDateDesc());
  const sel = pickSel(items);
  const rec = items.find(i => i.id === sel);
  const news = '<button type="button" class="btn primary small" data-act="impact-add" data-eid="' + e.id + '">' + icon('plus') + 'Log impact</button>';
  const form = rec ? recHead('Impact · ' + (rec.title || 'untitled'), esc(fmtDate(rec.date)) + (rec.category ? ' · ' + esc(rec.category) : ''), delBtn('engineers/#' + e.id + '/impact', rec.id, 'impact entry')) +
    renderSections(IMPACT_SECTIONS, 'engineers/#' + e.id + '/impact/#' + rec.id, rec, ctx) : '';
  return promo + '<h2 class="h-sec">Impact log</h2><p class="muted">Log impact continuously — quarterly checks and the annual promotion case draw on this evidence, not on memory.</p>' +
    collectionHTML({ items, sel, news, form, empty: 'No impact logged yet.', label: it => ({ title: it.title || 'Untitled', sub: fmtShort(it.date) + (it.circle ? ' · ' + it.circle : '') + (it.category ? ' · ' + it.category : ''), extra: clip(it.result, 70) }) });
};

ENG_TAB_VIEWS.feedback = function (e) {
  const items = e.cycles.slice().sort(byDateDesc('opened'));
  const sel = pickSel(items);
  const rec = items.find(i => i.id === sel);
  const news = '<button type="button" class="btn primary small" data-act="new-cycle" data-scope="eng" data-eid="' + e.id + '" data-type="Mid-year pulse">' + icon('plus') + 'Mid-year pulse</button><button type="button" class="btn small" data-act="new-cycle" data-scope="eng" data-eid="' + e.id + '" data-type="Annual review">Annual</button>';
  const form = rec ? recHead(rec.type + ' · ' + (rec.period || ''), (rec.responses || []).length + ' responses · ' + esc(rec.status || ''),
    '<button type="button" class="btn small" data-act="export" data-what="eng-docx" data-doc="f360" data-eid="' + e.id + '">' + icon('readme') + 'Export summary</button>' + delBtn('engineers/#' + e.id + '/cycles', rec.id, '360 cycle')) +
    cycleFormHTML('engineers/#' + e.id + '/cycles/#' + rec.id, rec, 'eng', e) : '';
  return '<div class="banner soft">' + icon('people') + '<div>Run twice a year: a mid-year pulse (months 4–6) and the annual review (months 10–12). Every cycle ends with 2 Keep behaviors and 2 Action Commitments, tracked in monthly 1:1s.</div></div>' +
    collectionHTML({ items, sel, news, form, empty: 'No 360 cycles yet.', label: it => ({ title: it.type, sub: (it.period || '') + ' · ' + (it.responses || []).length + ' responses', tag: it.status }) });
};

ENG_TAB_VIEWS.reviews = function (e, ctx) {
  const items = e.reviews.slice().sort(byDateDesc());
  const sel = pickSel(items);
  const rec = items.find(i => i.id === sel);
  const news = '<button type="button" class="btn primary small" data-act="new-review" data-eid="' + e.id + '" data-type="Mid-year calibration">' + icon('plus') + 'Mid-year calibration</button><button type="button" class="btn small" data-act="new-review" data-eid="' + e.id + '" data-type="Annual review">Annual review</button>';
  const form = rec ? recHead(rec.type || 'Review', esc(fmtDate(rec.date)) + (rec.period ? ' · ' + esc(rec.period) : ''),
    '<button type="button" class="btn small" data-act="export" data-what="eng-docx" data-doc="review" data-eid="' + e.id + '">' + icon('readme') + 'Export packet</button>' + delBtn('engineers/#' + e.id + '/reviews', rec.id, 'review')) +
    '<div class="banner soft">' + icon('lock') + '<div>Calibration ratings and compensation recommendations belong in the <button type="button" class="link-btn" data-act="go-tab" data-tab="private">Private</button> tab, never in the shared review.</div></div>' +
    renderSections(REVIEW_SECTIONS, 'engineers/#' + e.id + '/reviews/#' + rec.id, rec, ctx) : '';
  return collectionHTML({ items, sel, news, form, empty: 'No reviews yet.', label: it => ({ title: it.type || 'Review', sub: fmtShort(it.date) + (it.period ? ' · ' + it.period : ''), tag: it.readiness }) });
};

ENG_TAB_VIEWS.private = function (e, ctx) {
  const p = privOf(e.id);
  return '<div class="confidential-wrap"><div class="banner danger">' + icon('lock') + '<div><b>Confidential — manager only.</b> Retention signals, flight risk, succession and compensation notes stay here. They are never written into 1:1 notes, IDPs, review packets or decks — only into the Confidential folder export.</div></div>' +
    '<div class="private-body">' + renderSections(PRIVATE_SECTIONS, 'private/' + e.id, p, ctx) + '</div>' +
    '<div class="privacy-cover">' + icon('eyeoff', 'big') + '<p>Hidden while screen-share safe mode is on.</p></div></div>';
};

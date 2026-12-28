/* =====================================================================
   v4.1 Leadership view — the upward picture for C-suite and leadership:
   overview, strategy, OKRs, KPIs, achievements, risks & asks, mandatory
   deliverables and the company brand / templates used by every export
   ===================================================================== */
Object.assign(TONE, { 'At risk': 'watch', Mitigating: 'watch', Raised: 'watch', Submitted: 'good', 'Due soon': 'watch', Paused: 'muted', Closed: 'muted' });
ICONS.present = 'M3 4h18M5 4v10h14V4M12 14v3M8 21l4-4 4 4M8.5 10.5l2.5-2.5 2 2 3-3';
NAV.splice(Math.max(0, NAV.findIndex(n => n.v === 'reports')) + 1, 0, { v: 'leader', l: 'Leadership view', i: 'present' });
TEAM_FILES.push({ id: 'lead-xlsx', l: 'Leadership scorecard', d: 'Strategy, OKRs, KPIs, achievements, risks, decisions and deliverables, with a dashboard', ft: 'xlsx' },
  { id: 'lead-pptx', l: 'Leadership strategy deck', d: 'For C-suite and leadership: summary, strategy, OKRs, KPIs, results, risks and asks', ft: 'pptx' },
  { id: 'lead-docx', l: 'Leadership executive brief', d: 'The same story as a memo: bottom line first, then the evidence', ft: 'docx' });
const LD_TABS = [['overview', 'Overview', 'dashboard'], ['strategy', 'Strategy', 'target'], ['okrs', 'OKRs', 'check'], ['kpis', 'KPIs', 'trend'], ['wins', 'Achievements', 'star'],
  ['risks', 'Risks & asks', 'warn'], ['deliv', 'Deliverables', 'cal'], ['brand', 'Brand & templates', 'spark']];

/* the red number on the menu always points at named deliverables (listed first on the screen) */
{
  const _sbL = sidebarHTML;
  sidebarHTML = function () {
    let h = _sbL();
    try {
      const u = ldUrgent();
      if (u.length) {
        const names = u.slice(0, 5).map(d => d.name + ' (' + ldDue(d).label.toLowerCase() + ')').join(', ') + (u.length > 5 ? ' and ' + (u.length - 5) + ' more' : '');
        const badge = '<span class="nbadge warn" title="' + esc('Leadership deliverables due within a week or overdue: ' + names) + '">' + u.length + '</span>';
        h = h.replace(/(<button type="button" class="nav-item[^"]*" data-act="nav" data-view="leader"[^>]*>[\s\S]*?)(<\/button>)/, '$1' + badge + '$2');
      }
    } catch (e) { /* the menu still draws without the badge */ }
    return h;
  };
  const _cu = comingUpHTML;
  comingUpHTML = function () {
    let h = _cu();
    try {
      const soon = ldDelivs().filter(d => { const s = ldDue(d); return s.state === 'over' || s.state === 'soon' || s.state === 'next'; }).slice(0, 3);
      if (soon.length) {
        const li = soon.map(d => { const s = ldDue(d); return '<li class="up-it"><span class="dot ' + (s.tone === 'bad' ? 'bad' : s.tone === 'watch' ? 'watch' : 'muted') + '"></span><div class="up-t"><span class="up-h">' + esc(d.name) + '</span><span class="up-s">' + esc(s.label + ' · for ' + (d.aud || 'leadership')) + '</span></div><button type="button" class="btn tiny" data-act="ld-go" data-tab="deliv">Open</button></li>'; }).join('');
        h = h.replace('</ul></section>', li + '</ul></section>');
      }
    } catch (e) { /* Today still draws */ }
    return h;
  };
}
/* a KPI's “current” cell: typed in, or read live from the records */
{
  const _cell = cellHTML;
  cellHTML = function (c, path, v, rec, ctx) {
    if (c.t !== 'kpicur' && c.t !== 'krcur') return _cell(c, path, v, rec, ctx);
    const row = getAt(path.replace(/\/[^/]+$/, ''));
    if (c.t === 'krcur') { const k = row && row.kpi ? kpiById(row.kpi) : null; if (k) return '<div class="ro ld-live" title="Follows the KPI “' + esc(k.name) + '”">' + esc(ldFmt(kpiCur(k), kpiUnit(k))) + '<span class="pill info">KPI</span></div>'; return _cell({ k: c.k, l: c.l, t: 'number' }, path, v, rec, ctx); }
    if (row && row.src) { const m = ldLiveMap()[row.src]; return '<div class="ro ld-live" title="Live from your records — updates by itself">' + esc(ldFmt(m ? m.value : null, kpiUnit(row))) + '<span class="pill info">live</span></div>'; }
    return _cell({ k: c.k, l: c.l, t: 'number' }, path, v, rec, ctx);
  };
}

function ldTabsHTML(tab) {
  const u = ldUrgent().length;
  return '<nav class="tabs rpt-tabs ld-tabs" aria-label="Leadership sections">' + LD_TABS.map(t => '<button type="button" class="tab' + (tab === t[0] ? ' on' : '') + '" data-act="ld-tab" data-tab="' + t[0] + '"' + (tab === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[2]) + esc(t[1]) +
    (t[0] === 'deliv' && u ? '<span class="nbadge warn" title="' + plural(u, 'deliverable') + ' due within a week or overdue">' + u + '</span>' : '') + '</button>').join('') + '</nav>';
}
function ldProg(p, x, toneK) {
  return '<span class="ld-prog' + (toneK ? ' t-' + toneK : '') + '" role="img" aria-label="' + (p == null ? 'No progress yet' : p + '% done') + (x != null ? ', ' + x + '% of the period gone' : '') + '"><span class="ld-prog-f" style="width:' + (p == null ? 0 : Math.max(0, Math.min(100, p))) + '%"></span>' +
    (x != null ? '<span class="ld-prog-x" style="left:' + x + '%" title="' + x + '% of the period gone"></span>' : '') + '</span>';
}
function ldBrandLine() {
  const b = S.brand || {};
  if (!b.on) return '<span class="muted small">' + icon('spark') + 'Standard Manager 360 look · <button type="button" class="link-btn" data-act="ld-tab" data-tab="brand">add your company brand</button></span>';
  const kinds = ['pptx', 'docx'].filter(k => b.src && b.src[k] && (k === 'pptx' ? b.usePptx : b.useDocx));
  return '<span class="muted small ld-brandline">' + '<i class="sw" style="background:' + esc(brandHex(b.primary, '#0F2A44')) + '"></i><i class="sw" style="background:' + esc(brandHex(b.accent1, '#1B4F72')) + '"></i><i class="sw" style="background:' + esc(brandHex(b.accent2, '#E8833A')) + '"></i>' +
    esc((b.name || 'Your brand') + (kinds.length ? ' · built on your ' + kinds.map(k => k === 'pptx' ? 'PowerPoint' : 'Word').join(' and ') + ' template' : ' · colours, fonts' + (b.logo ? ' and logo' : ''))) + ' · <button type="button" class="link-btn" data-act="ld-tab" data-tab="brand">change</button></span>';
}
function brandHex(v, def) { const h = String(v || '').replace('#', '').trim(); return /^[0-9a-f]{6}$/i.test(h) ? '#' + h.toUpperCase() : def; }
function ldDefaultTitle() { return (S.settings.teamName || 'Team') + ' — strategy & performance update'; }

function ldPackHTML() {
  const P = LD().pack;
  const aud = LD_AUD.find(a => a.v === P.aud) || LD_AUD[0];
  const order = ldPackSections();
  const chips = LD_SECTIONS.map(s => { const on = order.indexOf(s[0]) >= 0; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-act="ld-sec" data-sec="' + s[0] + '" aria-pressed="' + on + '">' + (on ? '<b class="ld-n">' + (order.indexOf(s[0]) + 1) + '</b>' : '') + esc(s[1]) + '</button>'; }).join('');
  const fbtn = (ft, l, s) => '<button type="button" class="btn ld-fbtn" data-act="ld-build" data-ft="' + ft + '">' + ftIcon(ft) + '<span><b>' + esc(l) + '</b><small>' + esc(s) + '</small></span></button>';
  return '<section class="card ld-pack"><header class="sec-head"><h3>' + icon('present') + 'Build the leadership pack</h3>' + ldBrandLine() + '</header>' +
    '<p class="sec-help">One click turns the strategy, OKRs, KPIs, achievements, risks and asks below — plus live team numbers from your records — into files for <b>' + esc(aud.l) + '</b>. Slide titles carry the message; speaker notes hold a script you can read.</p>' +
    '<div class="fgrid three">' +
    '<div class="field"><label class="lbl" for="ld-aud">Audience</label><select id="ld-aud" data-act-change="ld-aud">' + LD_AUD.map(a => '<option value="' + a.v + '"' + (a.v === P.aud ? ' selected' : '') + '>' + esc(a.l) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label class="lbl" for="ld-per">Period</label><input id="ld-per" type="text" data-path="manager/leader/pack/period" value="' + esc(P.period) + '" placeholder="' + esc(ldRange().label) + '"></div>' +
    '<div class="field"><label class="lbl" for="ld-ttl">Title</label><input id="ld-ttl" type="text" data-path="manager/leader/pack/title" value="' + esc(P.title) + '" placeholder="' + esc(ldDefaultTitle()) + '"></div></div>' +
    '<div class="field full"><span class="lbl" id="ld-secs-l">Sections — in this order (tap to add or remove)</span><div class="chips ld-secs" role="group" aria-labelledby="ld-secs-l">' + chips + '</div></div>' +
    '<div class="ld-fbtns">' + fbtn('xlsx', 'Excel scorecard', 'Dashboard, OKRs, KPIs, risks, deliverables') + fbtn('pptx', 'PowerPoint deck', plural(ldSlideCount(), 'slide') + ' with speaker notes') + fbtn('docx', 'Word brief', 'Bottom line first, then the evidence') +
    '<button type="button" class="btn primary ld-allbtn" data-act="ld-build" data-ft="all">' + icon('save') + 'All three</button></div></section>';
}
function ldPackSections(aud) {
  const P = LD().pack; const pre = LD_AUD_SECTIONS[aud || P.aud] || LD_AUD_SECTIONS.csuite;
  const set = aud ? pre : (P.sections || pre);
  return pre.filter(s => set.indexOf(s) >= 0).concat(LD_SECTIONS.map(s => s[0]).filter(s => set.indexOf(s) >= 0 && pre.indexOf(s) < 0));
}
function ldSlideCount(aud) {
  let n = 1; const L = LD();
  ldPackSections(aud).forEach(s => {
    if (s === 'okrs') n += ldOkrs().length ? 1 + (ldOkrs().some(o => o.krs.some(k => k.kr)) ? 1 : 0) : 1;
    else if (s === 'kpis') n += L.kpis.filter(k => k.name).length ? 2 + (ldHistPeriods().length > 1 ? 1 : 0) : 1;
    else n += 1;
  });
  return n;
}

VIEWS.leader = function () {
  ldEnsure();
  const tab = LD_TABS.some(t => t[0] === UI.route.tab) ? UI.route.tab : 'overview';
  UI.route.tab = tab;
  UI.ldSug = UI.ldSug || {};
  const body = (LD_VIEW[tab] || LD_VIEW.overview)();
  return { title: 'Leadership view', sub: 'Strategy, OKRs, KPIs and results for C-suite and leadership · ' + esc(ldPeriod()), html: ldTabsHTML(tab) + body };
};
const LD_VIEW = {};
function ldUrgentHTML(list, all) {
  if (!list.length) return '';
  return '<section class="card ld-due"><header class="sec-head"><h3>' + icon('warn') + (all ? 'Due now and next' : 'Due within a week or overdue') + '</h3><span class="muted small">' + plural(list.length, 'deliverable') + '</span></header><ul class="ld-dlist">' +
    list.map(d => { const s = ldDue(d); const ft = ldFormatFt(d.format); return '<li class="ld-dit"><span class="pill ' + s.tone + '">' + esc(s.label) + '</span><div class="ld-dt"><b>' + esc(d.name) + '</b><span>' + esc([d.aud, d.cadence, d.format, d.owner].filter(Boolean).join(' · ')) + '</span></div>' +
      '<div class="ld-dact"><button type="button" class="btn tiny" data-act="ld-build" data-ft="' + ft + '" data-dl="' + d.id + '" title="Build it now for ' + esc(d.aud || 'leadership') + '">' + ftIcon(ft) + 'Build</button>' +
      '<button type="button" class="btn tiny" data-act="ld-deliv-done" data-id="' + d.id + '">' + icon('check') + (d.cadence === 'One-off' ? 'Mark submitted' : 'Submitted — roll to next') + '</button></div></li>'; }).join('') + '</ul></section>';
}

LD_VIEW.overview = function () {
  const n = ldNumbers(); const L = LD();
  const okrT = n.okrN ? (n.okrOff ? 'bad' : n.okrRisk ? 'watch' : 'good') : '';
  const kpiT = n.kpiN ? (n.kpiOff ? 'bad' : n.kpiWatch ? 'watch' : 'good') : '';
  const due30 = ldDelivs().filter(d => { const s = ldDue(d); return s.state === 'over' || s.state === 'soon' || s.state === 'next'; });
  const tiles = tilesHTML([
    { label: 'Objectives on track', value: n.okrN ? n.okrOn + ' of ' + n.okrN : '—', sub: n.okrN ? 'average progress ' + ldPct(n.krAvg) : 'add objectives in OKRs', tone: okrT, icon: 'check', act: 'data-act="ld-tab" data-tab="okrs"' },
    { label: 'KPIs at target', value: n.kpiN ? n.kpiOn + ' of ' + n.kpiN : '—', sub: n.kpiN ? n.kpiWatch + ' to watch · ' + n.kpiOff + ' off track' : 'add KPIs or live measures', tone: kpiT, icon: 'trend', act: 'data-act="ld-tab" data-tab="kpis"' },
    { label: 'Achievements', value: String(n.wins), sub: 'in ' + ldPeriod(), icon: 'star', act: 'data-act="ld-tab" data-tab="wins"' },
    { label: 'High risks', value: String(n.high), sub: plural(n.risks, 'open risk'), tone: n.high ? 'bad' : n.risks ? 'watch' : 'good', icon: 'warn', act: 'data-act="ld-tab" data-tab="risks"' },
    { label: 'Decisions needed', value: String(n.asks), sub: n.asks ? 'from leadership' : 'none open', tone: n.asks ? 'watch' : '', icon: 'up', act: 'data-act="ld-tab" data-tab="risks"' },
    { label: 'Deliverables due', value: String(due30.length), sub: n.urgent ? n.urgent + ' within a week or overdue' : 'next 30 days', tone: n.urgent ? 'bad' : due30.length ? 'watch' : 'good', icon: 'cal', act: 'data-act="ld-tab" data-tab="deliv"' }
  ]);
  const msgs = ldMessages(); const typed = lines(L.summary.messages).length > 0;
  const summary = '<section class="card"><header class="sec-head"><h3>' + icon('spark') + 'Executive summary</h3><span class="muted small">' + (typed ? 'your words' : 'drafted from your records') + '</span></header>' +
    '<div class="fgrid">' + renderField({ k: 'bluf', l: 'Bottom line (one sentence, said first)', t: 'textarea', rows: 2, w: 2, ph: ldAutoBluf() }, 'manager/leader/summary', L.summary) +
    renderField({ k: 'messages', l: 'Key messages — one per line (3 to 5 work best)', t: 'textarea', rows: 5, w: 2, ph: ldAutoMessages().join('\n') }, 'manager/leader/summary', L.summary) + '</div>' +
    '<div class="ld-draftrow"><span class="muted small">Leave the boxes empty and the pack uses the grey draft, refreshed every time you build it.</span><button type="button" class="link-btn" data-act="ld-draft">' + icon('spark') + 'Draft from records</button></div></section>';
  const okrs = ldOkrs();
  const okrBars = barsHTML(okrs.map(o => { const p = okrProgress(o), st = okrStatus(o); return { head: '<button type="button" class="link-btn" data-act="ld-tab" data-tab="okrs">' + esc(clip(o.title, 46)) + '</button>', pct: p || 0, mark: okrExpected(o), text: ldPct(p), tone: st.tone === 'muted' ? '' : st.tone }; }), { empty: 'No objectives yet.', markLabel: 'Share of the period gone' });
  const kp = L.kpis.filter(k => k.name).map(k => ({ k, s: kpiStatus(k) }));
  const kpiBars = barsHTML(kp.filter(x => x.s.pct != null).map(x => ({ label: clip(x.k.name, 40), pct: Math.min(100, x.s.pct), mark: 100, text: x.s.pct + '%', tone: x.s.tone })), { empty: 'Add KPIs with a target to see them here.', markLabel: 'Target' });
  const team = ldTeamTiles();
  return ldUrgentHTML(ldUrgent()) + '<div class="ld-tiles">' + tiles + '</div>' + ldPackHTML() + summary +
    '<div class="two-col even">' + chartCard('Objective progress', okrBars, { icon: 'check', meta: 'the line marks the share of the period gone', cls: 'ld-okrchart' }) + chartCard('KPIs — % of target', kpiBars, { icon: 'trend', meta: '100% = target met' }) + '</div>' +
    (team.length ? '<section class="card"><header class="sec-head"><h3>' + icon('people') + 'Team & talent health</h3><span class="muted small">live from your records · numbers only, no names in the pack</span></header>' + tilesHTML(team.slice(0, 8)) +
      '<ul class="tight ld-lines">' + ldTeamLines().map(t => '<li>' + esc(t) + '</li>').join('') + '</ul></section>' : '');
};

LD_VIEW.strategy = function () {
  const L = LD();
  const S1 = [{ title: 'Strategy on a page', help: 'What leadership should remember in one look. Keep each line short — it becomes the strategy slide.', fields: [
    { k: 'vision', l: 'Vision', t: 'text', w: 2, ph: 'Where we are going, in one line' },
    { k: 'mission', l: 'Purpose / mission', t: 'textarea', rows: 2, ph: 'Why the team exists and who it serves' },
    { k: 'statement', l: 'Strategy in one sentence', t: 'textarea', rows: 2, ph: 'How we will win this period' },
    { k: 'northStar', l: 'North-star measure', t: 'text', ph: 'e.g. 7-day SLA at 90% or better' },
    { k: 'horizon', l: 'Time horizon', t: 'text', ph: 'e.g. FY27' }] }];
  const pil = { k: 'pillars', l: 'Strategic pillars', t: 'rows', add: 'Add pillar', cols: [{ k: 'name', l: 'Pillar', t: 'text', w: 2 }, { k: 'desc', l: 'What it means', t: 'text', w: 4 }, { k: 'owner', l: 'Owner', t: 'text', w: 1.5 }] };
  const pri = { k: 'priorities', l: 'Priorities for ' + ldNextPeriodLabel(), t: 'rows', add: 'Add priority', cols: [{ k: 'text', l: 'Priority', t: 'text', w: 4 }, { k: 'pillar', l: 'Pillar', t: 'select', o: pillarOptions, w: 1.8 }, { k: 'owner', l: 'Owner', t: 'text', w: 1.4 }, { k: 'due', l: 'Due', t: 'date', w: 1.6 }, { k: 'status', l: 'Status', t: 'select', o: LD_OPT.prioStatus, w: 1.4 }] };
  return renderSections(S1, 'manager/leader/strategy', L.strategy) +
    '<section class="card form-sec"><header class="sec-head"><h3>Strategic pillars</h3><span class="muted small">3 or 4 work best · objectives, KPIs and achievements can each sit under a pillar</span></header><div class="fgrid">' + renderField(pil, 'manager/leader', L) + '</div></section>' +
    '<section class="card form-sec"><header class="sec-head"><h3>Next-period priorities</h3><span class="muted small">' + esc(ldNextPeriodLabel()) + '</span></header><div class="fgrid">' + renderField(pri, 'manager/leader', L) + '</div></section>';
};

const LD_KR = { k: 'krs', l: 'Key results', t: 'rows', add: 'Add key result', cols: [{ k: 'kr', l: 'Key result', t: 'text', w: 4 }, { k: 'base', l: 'Baseline', t: 'number', w: 1.1 }, { k: 'cur', l: 'Current', t: 'krcur', w: 1.2 }, { k: 'target', l: 'Target', t: 'number', w: 1.1 }, { k: 'unit', l: 'Unit', t: 'select', o: LD_UNITS, w: 1 }, { k: 'due', l: 'Due', t: 'date', w: 1.6 }, { k: 'kpi', l: 'Follows a KPI', t: 'select', o: kpiOptions, w: 1.9, rerender: true }] };
LD_VIEW.okrs = function () {
  const L = LD(); const r = ldRange();
  const cards = L.okrs.map((o, i) => {
    const base = 'manager/leader/okrs/#' + o.id; const p = okrProgress(o), x = okrExpected(o), st = okrStatus(o);
    const krList = (o.krs || []).filter(k => k.kr);
    return '<section class="card okr-card"><header class="okr-head"><span class="okr-n">O' + (i + 1) + '</span>' +
      '<input type="text" class="okr-title" data-path="' + base + '/title" value="' + esc(o.title) + '" placeholder="Objective — qualitative and inspiring" aria-label="Objective ' + (i + 1) + '">' +
      '<span class="pill ' + st.tone + '" title="' + (st.auto ? 'From progress against the share of the period gone' : 'Set by you') + '">' + esc(st.label) + '</span>' +
      '<button type="button" class="icon-btn del" data-act="ld-okr-del" data-id="' + o.id + '" aria-label="Delete objective" title="Delete objective">' + icon('trash') + '</button></header>' +
      '<div class="okr-prog">' + ldProg(p, x, st.tone === 'muted' ? '' : st.tone) + '<span class="okr-pv"><b>' + ldPct(p) + '</b> done' + (x != null ? ' · ' + x + '% of the period gone' : '') + '</span></div>' +
      '<div class="fgrid four">' + renderField({ k: 'pillar', l: 'Pillar', t: 'select', o: pillarOptions }, base, o) + renderField({ k: 'owner', l: 'Owner', t: 'text' }, base, o) +
      renderField({ k: 'start', l: 'Starts', t: 'date', rerender: true }, base, o) + renderField({ k: 'due', l: 'Ends', t: 'date', rerender: true }, base, o) +
      renderField({ k: 'conf', l: 'Confidence', t: 'select', o: LD_OPT.conf }, base, o) + renderField({ k: 'status', l: 'Status', t: 'select', o: LD_OPT.okrStatus, noBlank: true, rerender: true }, base, o) + '</div>' +
      '<div class="fgrid">' + renderField(LD_KR, base, o) + '</div>' +
      (krList.length ? '<div class="okr-krs">' + barsHTML(krList.map(k => { const kp = krProgress(k); return { label: clip(k.kr, 50) + ' — ' + ldFmt(krCur(k), krUnit(k)) + ' of ' + ldFmt(k.target, krUnit(k)), pct: kp || 0, text: ldPct(kp), tone: kp == null ? '' : kp >= 100 ? 'good' : '' }; })) + '</div>' : '') + '</section>';
  }).join('');
  return '<section class="card"><header class="sec-head"><h3>' + icon('check') + 'Objectives and key results · ' + esc(ldPeriod()) + '</h3><button type="button" class="btn small primary" data-act="ld-okr-add">' + icon('plus') + 'Add objective</button></header>' +
    '<p class="sec-help">Progress of a key result runs from its baseline to its target, so it works for “up” and “down” goals. A key result that follows a KPI updates by itself. Status is worked out against the share of ' + esc(fmtShort(r.start)) + '–' + esc(fmtShort(r.end)) + ' that has gone — or set it yourself.</p></section>' +
    (cards || '<div class="card empty-mini">No objectives yet. <button type="button" class="link-btn" data-act="ld-okr-add">Add your first objective</button>.</div>');
};

LD_VIEW.kpis = function () {
  const L = LD();
  const used = new Set(L.kpis.map(k => k.src).filter(Boolean));
  const cols = { k: 'kpis', l: 'KPIs', t: 'rows', add: 'Add KPI', cols: [{ k: 'name', l: 'KPI', t: 'text', w: 3 }, { k: 'cat', l: 'Category', t: 'select', o: LD_KPI_CATS, w: 1.6 }, { k: 'pillar', l: 'Pillar', t: 'select', o: pillarOptions, w: 1.6 },
    { k: 'unit', l: 'Unit', t: 'select', o: LD_UNITS, w: 0.9 }, { k: 'better', l: 'Better', t: 'select', o: ['higher', 'lower'], w: 1, def: 'higher' }, { k: 'target', l: 'Target', t: 'number', w: 1 },
    { k: 'cur', l: 'Current', t: 'kpicur', w: 1.2 }, { k: 'prev', l: 'Previous', t: 'number', w: 1 }, { k: 'src', l: 'Source', t: 'select', o: liveOptions, w: 2.2, rerender: true }, { k: 'owner', l: 'Owner', t: 'text', w: 1.3 }] };
  const liveSel = '<select data-act-change="ld-live-add" aria-label="Add a live measure">' + '<option value="">Add a live measure from your records…</option>' + LD_LIVE.filter(x => !used.has(x.id)).map(x => { const m = ldLiveMap()[x.id]; return '<option value="' + x.id + '">' + esc(x.l + (m && m.value != null ? ' — now ' + ldFmt(m.value, x.unit) : ' — no data yet')) + '</option>'; }).join('') + '</select>';
  const kp = L.kpis.filter(k => k.name).map(k => ({ k, s: kpiStatus(k), d: kpiDelta(k) }));
  const table = kp.length ? '<div class="table-scroll"><table class="plain ld-kt"><thead><tr><th>KPI</th><th>Current</th><th>Target</th><th>% of target</th><th>Change</th><th>Status</th></tr></thead><tbody>' +
    kp.map(x => '<tr><td>' + esc(x.k.name) + (x.k.src ? ' <span class="pill info">live</span>' : '') + '</td><td>' + esc(ldFmt(kpiCur(x.k), kpiUnit(x.k))) + '</td><td>' + esc(ldFmt(x.k.target, kpiUnit(x.k))) + '</td><td>' + (x.s.pct == null ? '—' : x.s.pct + '%') + '</td><td>' +
      (x.d == null || x.d === 0 ? '—' : '<span class="tile-d ' + ((x.k.better === 'lower' ? x.d < 0 : x.d > 0) ? 'up' : 'down') + '">' + esc(ldDeltaTxt(x.d, kpiUnit(x.k))) + '</span>') + '</td><td>' + pill(x.s.label) + '</td></tr>').join('') + '</tbody></table></div>' : '';
  const per = ldHistPeriods();
  const hist = per.length ? '<div class="table-scroll"><table class="plain ld-kt"><thead><tr><th>KPI</th>' + per.map(p => '<th>' + esc(p) + '</th>').join('') + '</tr></thead><tbody>' +
    L.kpis.filter(k => k.name && (k.hist || []).length).map(k => '<tr><td>' + esc(k.name) + '</td>' + per.map(p => { const h = k.hist.find(x => x.p === p); return '<td>' + esc(h ? ldFmt(h.v, kpiUnit(k)) : '—') + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>' : '<p class="muted small">No periods recorded yet. Record this period’s values at the end of each period to show trends in the pack.</p>';
  return '<section class="card form-sec"><header class="sec-head"><h3>' + icon('trend') + 'KPIs</h3><div class="btn-row">' + liveSel + '<button type="button" class="btn small" data-act="ld-snap">' + icon('save') + 'Record ' + esc(ldPeriod()) + ' values</button></div></header>' +
    '<p class="sec-help">Type a KPI in, or add a <b>live measure</b> that the workbench already tracks (1:1 cadence, pulse, SLA, single points of failure and more) — its current value updates by itself. On track means the target is met; watch means within 10%.</p>' +
    '<div class="fgrid">' + renderField(cols, 'manager/leader', L) + '</div></section>' +
    (table ? '<section class="card"><header class="sec-head"><h3>Status against target</h3><span class="muted small">' + plural(kp.length, 'KPI') + '</span></header>' + table + '</section>' : '') +
    '<section class="card"><header class="sec-head"><h3>Recorded periods</h3><span class="muted small">' + (L.snap ? 'last recorded ' + esc(fmtDate(L.snap)) : 'not recorded yet') + '</span></header>' + hist + '</section>';
};

function ldSugHTML(kind, list, render) {
  UI.ldSug[kind] = list;
  if (!list.length) return '<p class="muted small">Nothing new in your records right now.</p>';
  return '<ul class="ld-sug">' + list.map((x, i) => '<li>' + render(x) + '<button type="button" class="btn tiny" data-act="ld-sug" data-kind="' + kind + '" data-i="' + i + '">' + icon('plus') + 'Add</button></li>').join('') + '</ul>' +
    (list.length > 1 ? '<button type="button" class="link-btn" data-act="ld-sug" data-kind="' + kind + '" data-i="all">' + icon('plus') + 'Add all ' + list.length + '</button>' : '');
}
LD_VIEW.wins = function () {
  const L = LD();
  const f = { k: 'wins', l: 'Achievements', t: 'rows', add: 'Add achievement', cols: [{ k: 'date', l: 'Date', t: 'date', w: 1.6 }, { k: 'title', l: 'Achievement', t: 'text', w: 3.5 }, { k: 'impact', l: 'Impact / result', t: 'text', w: 3 }, { k: 'pillar', l: 'Pillar', t: 'select', o: pillarOptions, w: 1.6 }, { k: 'who', l: 'Who', t: 'text', w: 1.6 }, { k: 'inc', l: 'In pack', t: 'select', o: LD_OPT.include, w: 1, def: 'Yes' }] };
  return '<section class="card form-sec"><header class="sec-head"><h3>' + icon('star') + 'Achievements</h3><span class="muted small">' + plural(ldWins().length, 'achievement') + ' in ' + esc(ldPeriod()) + '</span></header>' +
    '<p class="sec-help">Lead with the result leadership cares about — customers, money, time saved, risk removed. Only achievements dated in the current period go in the pack; set “In pack” to No to keep one off.</p>' +
    '<div class="fgrid">' + renderField(f, 'manager/leader', L) + '</div></section>' +
    '<section class="card"><header class="sec-head"><h3>' + icon('spark') + 'From your records</h3><span class="muted small">impact logs, weekly 1:1 wins and upward 1:1s · last 120 days</span></header>' +
    ldSugHTML('wins', ldSuggestWins(), x => '<div class="ld-st"><b>' + esc(clip(x.title, 110)) + '</b><span>' + esc([x.impact ? clip(x.impact, 80) : '', x.who, fmtShort(x.date), x.src].filter(Boolean).join(' · ')) + '</span></div>') + '</section>';
};
LD_VIEW.risks = function () {
  const L = LD();
  const rf = { k: 'risks', l: 'Risks', t: 'rows', add: 'Add risk', cols: [{ k: 'risk', l: 'Risk', t: 'text', w: 3.5 }, { k: 'area', l: 'Area', t: 'select', o: LD_OPT.riskArea, w: 1.7 }, { k: 'impact', l: 'Impact', t: 'select', o: OPT.lmh, w: 1.1 }, { k: 'like', l: 'Likelihood', t: 'select', o: OPT.lmh, w: 1.2 }, { k: 'mitigation', l: 'Mitigation', t: 'text', w: 3 }, { k: 'owner', l: 'Owner', t: 'text', w: 1.3 }, { k: 'status', l: 'Status', t: 'select', o: LD_OPT.riskStatus, w: 1.3 }] };
  const af = { k: 'asks', l: 'Decisions & support needed', t: 'rows', add: 'Add decision or ask', cols: [{ k: 'ask', l: 'Decision or support needed', t: 'text', w: 4 }, { k: 'from', l: 'From', t: 'select', o: LD_OPT.aud, w: 1.7 }, { k: 'why', l: 'Why it matters', t: 'text', w: 3 }, { k: 'by', l: 'Needed by', t: 'date', w: 1.6 }, { k: 'status', l: 'Status', t: 'select', o: LD_OPT.askStatus, w: 1.3 }] };
  const rs = ldRisks();
  const heat = '<div class="ld-heat" role="img" aria-label="Open risks by impact and likelihood">' + ['High', 'Medium', 'Low'].map(im => '<div class="ld-hr"><span class="ld-hl">' + im + '</span>' + ['Low', 'Medium', 'High'].map(lk => { const c = rs.filter(r => r.impact === im && r.like === lk).length; const t = riskTone({ impact: im, like: lk }); return '<span class="ld-hc t-' + t + '" title="' + esc(im + ' impact, ' + lk.toLowerCase() + ' likelihood: ' + plural(c, 'risk')) + '">' + (c || '') + '</span>'; }).join('') + '</div>').join('') +
    '<div class="ld-hr ld-hx"><span class="ld-hl"></span><span>Low</span><span>Medium</span><span>High</span></div><div class="ld-hcap"><span>Impact ↑</span><span>Likelihood →</span></div></div>';
  return '<section class="card form-sec"><header class="sec-head"><h3>' + icon('warn') + 'Risks & mitigations</h3><span class="muted small">' + plural(rs.length, 'open risk') + '</span></header>' +
    '<p class="sec-help">Always bring the mitigation with the risk. Severity is impact × likelihood; the pack shows the most severe first.</p><div class="fgrid">' + renderField(rf, 'manager/leader', L) + '</div></section>' +
    '<div class="two-col ld-rtop"><section class="card"><header class="sec-head"><h3>' + icon('spark') + 'Risks from your records</h3><span class="muted small">skill matrix, OKRs, KPIs, workload, staffing and upward 1:1s</span></header>' +
    ldSugHTML('risks', ldSuggestRisks(), x => '<div class="ld-st"><b>' + esc(clip(x.risk, 120)) + '</b><span>' + esc([x.area, x.impact + ' impact', x.mitigation ? 'Mitigation: ' + clip(x.mitigation, 60) : '', x.src].filter(Boolean).join(' · ')) + '</span></div>') + '</section>' +
    '<section class="card"><header class="sec-head"><h3>Risk map</h3><span class="muted small">open risks</span></header>' + heat + '</section></div>' +
    '<section class="card form-sec"><header class="sec-head"><h3>' + icon('up') + 'Decisions & support needed</h3><span class="muted small">' + plural(ldAsks().length, 'open ask') + '</span></header>' +
    '<p class="sec-help">Be specific: the decision, who makes it, why it matters and by when.</p><div class="fgrid">' + renderField(af, 'manager/leader', L) + '</div></section>' +
    '<section class="card"><header class="sec-head"><h3>' + icon('spark') + 'Open asks from your upward 1:1s and reviews</h3></header>' +
    ldSugHTML('asks', ldSuggestAsks(), x => '<div class="ld-st"><b>' + esc(clip(x.ask, 120)) + '</b><span>' + esc([x.from ? 'From ' + x.from : '', x.src].filter(Boolean).join(' · ')) + '</span></div>') + '</section>';
};
LD_VIEW.deliv = function () {
  const L = LD();
  const f = { k: 'deliverables', l: 'Mandatory deliverables', t: 'rows', add: 'Add deliverable', cols: [{ k: 'name', l: 'Deliverable', t: 'text', w: 3 }, { k: 'aud', l: 'For', t: 'select', o: LD_OPT.aud, w: 1.6 }, { k: 'cadence', l: 'Cadence', t: 'select', o: LD_OPT.cadence, w: 1.4 }, { k: 'due', l: 'Next due', t: 'date', w: 1.6 }, { k: 'format', l: 'Format', t: 'select', o: LD_OPT.format, w: 1.3 }, { k: 'owner', l: 'Owner', t: 'text', w: 1.3 }, { k: 'status', l: 'Status', t: 'select', o: LD_OPT.delivStatus, w: 1.4 }, { k: 'notes', l: 'Notes', t: 'text', w: 2 }] };
  const now = ldDelivs().filter(d => { const s = ldDue(d).state; return s === 'over' || s === 'soon' || s === 'next'; });
  const later = ldDelivs().filter(d => ldDue(d).state === 'later').slice(0, 8);
  return ldUrgentHTML(now, true) +
    '<section class="card form-sec"><header class="sec-head"><h3>' + icon('cal') + 'Mandatory deliverables to C-suite and leadership</h3><button type="button" class="btn small" data-act="ld-deliv-presets">' + icon('plus') + 'Add the standard set</button></header>' +
    '<p class="sec-help">Everything leadership expects from you on a schedule — business reviews, OKR and KPI updates, plans, attestations. “Submitted — roll to next” moves a recurring item to its next date. The red number on the menu counts items due within a week or overdue.</p>' +
    '<div class="fgrid">' + renderField(f, 'manager/leader', L) + '</div></section>' +
    (later.length ? '<section class="card"><header class="sec-head"><h3>Later</h3></header><ul class="ld-dlist">' + later.map(d => { const s = ldDue(d); return '<li class="ld-dit"><span class="pill muted">' + esc(s.label) + '</span><div class="ld-dt"><b>' + esc(d.name) + '</b><span>' + esc([d.aud, d.cadence, d.format].filter(Boolean).join(' · ')) + '</span></div></li>'; }).join('') + '</ul></section>' : '');
};

/* v4.1 sample: a strategy on a page, OKRs, KPIs (typed and live), achievements, risks, asks and leadership deliverables */
const _makeSample2 = makeSample;
makeSample = function (opts) { const s = _makeSample2(opts); const prev = S; S = s; try { sampleLeader(s); } finally { S = prev; } return s; };
function sampleLeader(s) {
  ldEnsure(s);
  const L = s.manager.leader; const t = todayISO(); const r = ldRange(); const row = o => Object.assign({ id: uid('r') }, o);
  const per = r.label; const mgr = s.settings.managerName;
  L.strategy = { vision: 'The escalation team customers trust to fix the hardest messaging problems first time', mission: 'We resolve complex Exchange, hybrid and compliance escalations fast, prevent repeats, and grow engineers who can lead incidents.', statement: 'Win on speed and first-time fixes by shifting triage left, removing single points of failure and growing an incident-command bench.', northStar: '7-day SLA at 93% or better', horizon: fyLabel(t) };
  const p1 = row({ name: 'Customer speed', desc: 'Faster first response and resolution on escalations', owner: mgr });
  const p2 = row({ name: 'Operational excellence', desc: 'Shift-left triage, runbooks and fewer reopens', owner: 'Lina Novak' });
  const p3 = row({ name: 'Bench strength', desc: 'No single points of failure; a bench of incident commanders', owner: 'Hana Sato' });
  L.pillars = [p1, p2, p3];
  const kSla = { id: uid('k'), name: '7-day SLA', cat: 'Customer', pillar: p1.id, unit: '%', better: 'higher', target: 93, cur: 91.2, prev: 88.6, src: '', owner: mgr, hist: [{ p: 'Prev 2', v: 84.5, d: addDays(r.start, -100) }, { p: 'Prev 1', v: 88.6, d: addDays(r.start, -10) }] };
  const kCsat = { id: uid('k'), name: 'Customer satisfaction (CSAT)', cat: 'Customer', pillar: p1.id, unit: '%', better: 'higher', target: 90, cur: 92, prev: 89, src: '', owner: mgr, hist: [{ p: 'Prev 2', v: 87, d: addDays(r.start, -100) }, { p: 'Prev 1', v: 89, d: addDays(r.start, -10) }] };
  const kReopen = { id: uid('k'), name: 'Reopen rate', cat: 'Quality', pillar: p2.id, unit: '%', better: 'lower', target: 4, cur: 4.3, prev: 6.1, src: '', owner: 'Hana Sato', hist: [{ p: 'Prev 2', v: 6.8, d: addDays(r.start, -100) }, { p: 'Prev 1', v: 6.1, d: addDays(r.start, -10) }] };
  const kHours = { id: uid('k'), name: 'Engineer hours saved per month', cat: 'Financial', pillar: p2.id, unit: 'hrs', better: 'higher', target: 120, cur: 112, prev: 64, src: '', owner: 'Marco Bianchi', hist: [{ p: 'Prev 2', v: 30, d: addDays(r.start, -100) }, { p: 'Prev 1', v: 64, d: addDays(r.start, -10) }] };
  const kCost = { id: uid('k'), name: 'Cost per resolved escalation', cat: 'Financial', pillar: p2.id, unit: '$', better: 'lower', target: 410, cur: 405, prev: 482, src: '', owner: mgr, hist: [{ p: 'Prev 2', v: 510, d: addDays(r.start, -100) }, { p: 'Prev 1', v: 482, d: addDays(r.start, -10) }] };
  const kSpof = { id: uid('k'), name: 'Single points of failure', cat: 'Risk & compliance', pillar: p3.id, unit: '#', better: 'lower', target: 0, cur: null, prev: null, src: 'spof', owner: mgr, hist: [] };
  const kCad = { id: uid('k'), name: 'Weekly 1:1s held', cat: 'People & talent', pillar: p3.id, unit: '%', better: 'higher', target: 90, cur: null, prev: null, src: 'cadence', owner: mgr, hist: [] };
  const kPulse = { id: uid('k'), name: 'Team pulse', cat: 'People & talent', pillar: p3.id, unit: 'score', better: 'higher', target: 70, cur: null, prev: null, src: 'pulse', owner: mgr, hist: [] };
  L.kpis = [kSla, kCsat, kReopen, kHours, kCost, kSpof, kCad, kPulse];
  const kr = (kr0, base, cur, target, unit, kpi) => ({ id: uid('r'), kr: kr0, base, cur, target, unit, due: r.end, kpi: kpi || '' });
  L.okrs = [
    { id: uid('o'), title: 'Customers get their escalations fixed faster', pillar: p1.id, owner: mgr, start: r.start, due: r.end, conf: 'Medium', status: '', krs: [kr('Raise 7-day SLA from 84.5% to 93%', 84.5, null, 93, '%', kSla.id), kr('Keep CSAT at 90% or above', 85, null, 90, '%', kCsat.id), kr('Cut first-response time for Sev A to under 30 minutes', 55, 38, 30, '')] },
    { id: uid('o'), title: 'Stop repeat work with shift-left triage and runbooks', pillar: p2.id, owner: 'Lina Novak', start: r.start, due: r.end, conf: 'High', status: '', krs: [kr('Bring reopen rate from 6.8% to under 4%', 6.8, null, 4, '%', kReopen.id), kr('Publish 12 new runbooks', 0, 9, 12, '#'), kr('Save 120 engineer hours a month through automation', 30, null, 120, 'hrs', kHours.id)] },
    { id: uid('o'), title: 'No single point of failure and a bench of incident commanders', pillar: p3.id, owner: 'Hana Sato', start: r.start, due: r.end, conf: 'Low', status: '', krs: [kr('Take single points of failure from 3 to 0', 3, null, 0, '#', kSpof.id), kr('Certify 3 incident commanders', 0, 1, 3, '#'), kr('Every engineer with a finalized development plan', 4, 5, 7, '#')] }
  ];
  const D0 = n => addDays(r.start, n); const inQ = d => d <= t ? d : addDays(t, -2);
  L.wins = [
    row({ date: inQ(D0(12)), title: 'Cleared the hybrid mail-flow escalation backlog two weeks early', impact: 'Aging backlog over 5 days from 9 cases to 3', pillar: p1.id, who: 'Lina Novak, Arjun Mehta', inc: 'Yes' }),
    row({ date: inQ(D0(25)), title: 'Shift-left NDR triage guide adopted by the front line', impact: 'Around 40 fewer escalations a month', pillar: p2.id, who: 'Lina Novak', inc: 'Yes' }),
    row({ date: inQ(D0(33)), title: 'Led the Sev A tenant-wide outage bridge to recovery in 3 hours', impact: 'Customer kept; executive thank-you from the account', pillar: p1.id, who: 'Hana Sato', inc: 'Yes' }),
    row({ date: inQ(D0(41)), title: 'Automated mailbox-move health checks', impact: '64 engineer hours a month back to customers', pillar: p2.id, who: 'Marco Bianchi', inc: 'Yes' }),
    row({ date: inQ(D0(50)), title: 'Second Purview eDiscovery expert ready', impact: 'One less single point of failure', pillar: p3.id, who: 'Sofia Reyes', inc: 'Yes' })
  ];
  L.risks = [
    row({ risk: 'Teams & M365 integration still depends on one engineer', area: 'People & capacity', impact: 'High', like: 'Medium', mitigation: 'Backup shadowing to a passed live drill this quarter', owner: mgr, status: 'Mitigating' }),
    row({ risk: 'Holiday peak overlaps the hybrid migration wave for two large accounts', area: 'Customer', impact: 'High', like: 'High', mitigation: 'Weekend cover rota and a pre-agreed swarm plan with the account team', owner: mgr, status: 'Open' }),
    row({ risk: 'Automation work slips if on-call load stays above plan', area: 'Delivery', impact: 'Medium', like: 'Medium', mitigation: 'Protect two automation days a week; rebalance the on-call rota', owner: 'Marco Bianchi', status: 'Open' }),
    row({ risk: 'Tooling licence renewal for the log analytics workspace', area: 'Financial', impact: 'Low', like: 'Medium', mitigation: 'Renewal request with procurement', owner: mgr, status: 'Open' })
  ];
  L.asks = [
    row({ ask: 'Approve one additional engineer for the hybrid migration peak', from: 'CFO', why: 'Keeps the 7-day SLA above 90% during the migration wave', by: addDays(t, 14), status: 'Raised' }),
    row({ ask: 'Sponsor a quarterly incident-commander certification with the product group', from: 'CTO', why: 'Builds the bench of three commanders and removes a key-person risk', by: addDays(t, 30), status: 'Pending' })
  ];
  L.priorities = [
    row({ text: 'Lift 7-day SLA to 93% and hold it through the migration wave', pillar: p1.id, owner: mgr, due: addDays(r.end, 90), status: 'In progress' }),
    row({ text: 'Retire the last two single points of failure with live drills', pillar: p3.id, owner: 'Hana Sato', due: addDays(r.end, 60), status: 'In progress' }),
    row({ text: 'Double automation savings to 240 engineer hours a month', pillar: p2.id, owner: 'Marco Bianchi', due: addDays(r.end, 90), status: 'Not started' })
  ];
  const dl = (name, aud, cadence, due, format, status) => row({ name, aud, cadence, due, format, owner: mgr, status: status || 'Not started', last: '', notes: '' });
  L.deliverables = [
    dl('OKR scorecard update', 'Leadership team', 'Monthly', addDays(t, 3), 'Workbook', 'In progress'),
    dl('Monthly business review', 'Leadership team', 'Monthly', addDays(t, 12), 'Deck'),
    dl('Headcount & capacity plan', 'CFO', 'Quarterly', addDays(t, 24), 'Workbook'),
    dl('Quarterly business review (QBR)', 'C-suite', 'Quarterly', addDays(r.end, 10), 'Deck'),
    dl('Risk register & compliance attestation', 'COO', 'Quarterly', addDays(t, -2), 'Memo', 'In progress'),
    dl('Talent review & succession plan', 'CHRO', 'Half-yearly', addDays(t, 75), 'Deck')
  ];
  L.summary = { bluf: '', messages: '' };
  L.pack = { aud: 'csuite', period: '', title: '', sections: LD_AUD_SECTIONS.csuite.slice() };
  L.snap = addDays(r.start, -10);
  [kSla, kCsat, kReopen, kHours, kCost].forEach(k => k.hist.forEach((h, i) => { h.p = periodLabel(i === 0 ? addDays(r.start, -100) : addDays(r.start, -10), s.settings.periodMode); }));
  void per;
}

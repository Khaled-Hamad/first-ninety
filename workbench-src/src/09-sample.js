/* =====================================================================
   Sample team — fictional data that exercises every screen and export
   ===================================================================== */
function makeSample(opts) {
  opts = opts || {};
  const prev = S;
  const want = prev && prev.settings ? (prev.settings.basePreset || prev.settings.framework) : '';
  const fw = PRESETS[want] ? want : 'microsoft';
  S = blankState();
  S.settings = defaultSettings(fw);
  setTerms(S.settings);
  const st = S.settings;
  st.orgName = 'Contoso (sample)';
  st.managerName = 'Sample Manager'; st.managerTitle = 'Support Engineering Manager';
  st.teamName = 'Sample team — Messaging Escalations'; st.myManager = 'Sample Director';
  st.day1 = addDays(todayISO(), -105); st.weekStart = 0;
  S.meta.sample = true;
  const D = n => addDays(st.day1, n - 1);
  const today = todayISO();
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const row = o => Object.assign({ id: uid('r') }, o);
  /* the sample adapts to any framework: tiers by rank, criteria by position, ratings onto the preset's dimensions */
  const TN = st.tiers.length;
  const rankIdx = r => Math.min(TN - 1, Math.round((r - 1) * (TN - 1) / 2));
  const tierFor = t => { const m = /^t(\d)$/.exec(t || ''); return m && st.tiers[rankIdx(+m[1])] ? st.tiers[rankIdx(+m[1])].id : ''; };
  const nextTier = id => { const i = st.tiers.findIndex(t => t.id === id); return i >= 0 && st.tiers[i + 1] ? st.tiers[i + 1].id : ''; };
  const critFor = (e, ref) => { const m = /c(\d+)$/.exec(ref || ''); const t = tierById(e.targetTier || e.tier); if (!m || !t || !t.rubric.length) return ''; return t.rubric[(Number(m[1]) - 1) % t.rubric.length].id; };
  const ratingsFor = (persp, obj) => {
    const kind = persp === 'dr' || persp === 'boss' ? 'mgr' : 'eng';
    const p = (st.perspectives[kind] || []).find(x => x.id === persp);
    const vals = Object.values(obj); const out = {};
    if (p && vals.length) p.dims.forEach((d, i) => { out[d] = vals[i % vals.length]; });
    return out;
  };
  const circleFor = cat => { const c = st.impactCircles || []; if (!c.length) return ''; return /mentor|knowledge|leadership/i.test(cat) ? c[1] || c[0] : /collaboration|influence/i.test(cat) ? c[2] || c[0] : c[0]; };
  const pulsePool = { Light: [4, 4, 4], Balanced: [4, 4, 5], Heavy: [2, 3, 3] };
  const answerPool = ['Leading the customer bridge — that is when I learn fastest.', 'More pairing on the hard cases, less status chasing.', 'Yes — and I would like a clearer path to the next step.', 'Visible enough inside the team; less so with the account teams.', 'The incident-command shadow rota is the right next stretch.'];

  const P = [
    {
      name: 'Lina Novak', title: 'Senior Support Engineer', tier: 't2', target: 't3', joined: '2023-03-12', loc: 'Cairo · EET', shift: 'Day shift · on-call 1 week in 6', off: 0,
      focus: 'Hybrid mail flow and migrations; technical lead for two strategic accounts (Contoso, Adatum).',
      asp: 'Grow into a principal role: lead hybrid escalations and pre-sales scoping for the region.', fb: 'Direct and in private; public credit for team wins.',
      levels: [3, 3, 2, 2, 1, 2, 2, 1, 2, 3, 2, 2, 2, 2],
      energy: ['Balanced', 'Balanced', 'Heavy', 'Balanced', 'Balanced', 'Light', 'Balanced', 'Heavy', 'Balanced', 'Balanced', 'Balanced', 'Balanced', 'Light', 'Balanced', 'Balanced'],
      wins: ['Closed the Contoso hybrid mail-flow escalation two days early', 'Ran the hybrid migration readiness review for Adatum', 'Published the hybrid escalation runbook v2', 'Coached Daniel through his first connector case', 'Led the Sev A bridge on the expired TLS certificate', 'Agreed a realistic cut-over plan with the Adatum account team'],
      friction: 'Thin handover notes between shifts\nManual permission checks before every escalation', protect: 'The swarm model on Sev A cases and the on-call rota',
      qa: ['How seniors swarm on Sev A cases', 'Re-running the same diagnostics because handover notes are thin', 'Two strategic accounts mid-migration (Contoso, Adatum)', 'Purview is mostly Sofia; Teams integration is mostly Hana', 'Hybrid runbook v1 and leading the Contoso cut-over', 'Principal engineer for hybrid within 18 months', 'Direct, in private; public credit for the team', 'Air cover with the product group and fewer status meetings', 'The swarm model and the on-call rota', 'Would like more pre-sales exposure'],
      sc: [[91, 94], [88, 90], [4.2, 3.5], [2, 1], [90, 94], [1, 3], [0, 1]],
      impact: [
        [20, 'Led the Contoso hybrid cut-over weekend', 'Customer impact', 'Coordinated three teams and the customer through a 36-hour cut-over.', 'Zero mail loss across 18,000 mailboxes; customer CSAT 5/5', 'Case 2609-0441 · customer thank-you email', 't3c3', 'Customer kudos'],
        [48, 'Published the hybrid escalation runbook v2', 'Knowledge sharing', 'Rewrote the runbook with decision trees and log samples.', 'Time to engage a senior on hybrid cases down from about 3 h to 1 h', 'Runbook library · Hybrid v2', 't3c1', 'Manager observation'],
        [66, 'Turned recurring connector failures into a product fix', 'Process & automation', 'Ran an RCA across 40 similar cases and built the repro for the product group.', 'Validation fix shipped; roughly 40 cases a month avoided', 'RCA-117 · product bug reference', 't3c2', 'Metric'],
        [88, 'Mentored Daniel to independent on mail flow', 'Mentoring & leadership', 'Weekly pairing and graded case reviews.', 'Daniel moved from level 1 to level 2 on mail flow in six weeks', 'Skill matrix history', 't3c4', 'Manager observation'],
        [97, 'Scoped the Adatum migration with the account team', 'Collaboration & influence', 'Joined pre-sales workshops and owned the technical plan.', 'Scope agreed in one workshop; realistic 8-week plan', 'Workshop notes', 't3c3', 'Peer kudos']
      ],
      goals: [['Lead pre-sales scoping for two strategic accounts', 'Collaboration & influence', 'Join account-team scoping calls; own the technical plan', 'Two scoped engagements delivered', 200, 'In progress', 45],
        ['Grow a second hybrid expert as my backup', 'Leadership & mentoring', 'Weekly shadowing with Hana; runbook drills', 'Backup passes a live drill', 150, 'In progress', 60],
        ['Present at the regional escalation forum', 'Leadership & mentoring', 'Submit the connector RCA story', 'Talk delivered', 240, 'Not started', 0]],
      certs: [['M365 administrator certification', 120, 'Passed', 70]], stretch: [['Technical lead for the Adatum migration', 'Complex account', 90, 'Active', ''], ['Pre-sales scoping with the account team', 'Pre-sales scoping', 97, 'Active', 'First workshop went well']],
      finalized: 78, quarterly: ['Ready next cycle', ['Meets', 'Meets', 'Partially', 'Partially', 'Not yet'], 'Cross-region forum exposure; delegate more deep dives'],
      priv: { flightRisk: 'Low', succReady: 'Ready in 1–2 years', succRole: 'Hybrid technical lead; backup team lead', retention: 'Keep growing pre-sales exposure; sponsor her for the regional forum.', log: [[60, 'Succession', 'Strong candidate for the principal path next fiscal year', 'Discuss in calibration']] }
    },
    {
      name: 'Arjun Mehta', title: 'Support Engineer', tier: 't1', target: 't2', joined: '2024-06-02', loc: 'Cairo · EET', shift: 'Night shift · on-call 1 week in 4', off: 1, skipLast: 2,
      focus: 'Outlook client and authentication issues; night queue.', asp: 'Become a senior engineer who leads incident bridges.', fb: 'Written follow-up after the 1:1.',
      levels: [2, 1, 3, 2, 0, 1, 1, 1, 1, 2, 1, 0, 1, 2],
      energy: ['Balanced', 'Balanced', 'Light', 'Balanced', 'Heavy', 'Balanced', 'Balanced', 'Heavy', 'Balanced', 'Heavy', 'Heavy', 'Heavy', 'Heavy'],
      fatigueHigh: [9, 11, 12],
      wins: ['Cleared six aged Outlook profile cases', 'Found the root cause of the modern-auth prompt loop', 'Wrote a KB on Outlook cached-mode sync errors', 'Handled the night queue alone during the outage', 'First solo customer call on an authentication escalation'],
      friction: 'Night queue has no triage — everything lands on one person\nDuplicate diagnostics after handover', protect: 'The weekly KB sprint',
      qa: ['Peer help in the team channel', 'Night queue volume with no shift-left triage', 'Authentication escalations that bounce between teams', 'Only Hana knows the Teams calendar sync internals', 'Halved my reopen rate last year', 'Senior engineer leading incident bridges', 'Written follow-up after the 1:1', 'Clear priorities when two escalations collide', 'Keep the weekly KB sprint', 'Night shifts are getting tiring'],
      sc: [[84, 87], [81, 83], [7.1, 6.0], [5, 3], [82, 86], [0, 1], [0, 0]],
      impact: [
        [30, 'Root cause for the modern-auth prompt loop', 'Technical depth', 'Traced the loop to a stale token cache policy.', 'Fix documented; 12 similar cases closed in a week', 'KB draft · case 2610-1182', 't2c1', 'Manager observation'],
        [58, 'KB: Outlook cached-mode sync errors', 'Knowledge sharing', 'Wrote and tested the article with two peers.', 'Viewed 340 times; reopen rate on the topic down', 'KB library', 't2c4', 'Metric'],
        [92, 'Ran the night-shift bridge for the Fabrikam outage', 'Incident & escalation', 'Kept hourly customer updates until the day shift took over.', 'Customer thanked the team for the clear updates', 'Customer email', 't2c2', 'Customer kudos']
      ],
      goals: [['Lead an incident bridge end to end', 'Customer & incident leadership', 'Shadow Hana twice, then lead with support', 'Leads a Sev A bridge with positive feedback', 170, 'In progress', 35],
        ['Halve the reopen rate on authentication cases', 'Technical depth', 'Root cause first; KB for the top 3 issues', 'Reopen rate below 5%', 160, 'In progress', 50]],
      certs: [['Security & compliance certification', 180, 'Studying', null]], stretch: [['Incident-command shadow shifts', 'Incident command', 95, 'Active', '']],
      finalized: 84, quarterly: ['Developing', ['Partially', 'Partially', 'Not yet', 'Meets', 'Partially'], 'Lead a bridge; mentor a newer engineer'],
      priv: { flightRisk: 'Medium', succReady: 'Not a successor yet', retention: 'Rebalance the night rotation, protect learning time and keep the incident-command path visible.', log: [[96, 'Retention signal', 'Mentioned an internal job posting during a heavy on-call week', 'Rotation change agreed for next month'], [103, 'Wellbeing', 'Three night shifts in a row — swap arranged with Marco', '']] }
    },
    {
      name: 'Sofia Reyes', title: 'Senior Support Engineer', tier: 't2', target: '', joined: '2021-09-19', loc: 'Cairo · EET', shift: 'Day shift', off: 2,
      focus: 'Purview compliance and eDiscovery escalations.', asp: 'Become the compliance technical lead for the region.', fb: 'Short and specific, any channel.',
      levels: [2, 1, 1, 1, 3, 1, 2, 1, 2, 2, 2, 1, 2, 2],
      energy: ['Balanced', 'Balanced', 'Balanced', 'Heavy', 'Balanced', 'Balanced', 'Light', 'Balanced', 'Balanced', 'Balanced', 'Heavy', 'Balanced', 'Balanced', 'Balanced', 'Balanced'],
      wins: ['Completed the Fabrikam eDiscovery export escalation', 'Trained the night shift on retention-policy triage', 'Started weekly Purview shadowing with Lina', 'Cleaned up the compliance case backlog', 'Built the eDiscovery escalation checklist'],
      friction: 'Purview lab tenant lacks premium licences\nOnly one person can handle eDiscovery holds', protect: 'Focus mornings for compliance deep dives',
      qa: ['Deep expertise and kindness in reviews', 'Purview lab tenant lacks premium licences', 'Legal-deadline eDiscovery cases', 'eDiscovery holds — only me', 'Fabrikam litigation hold recovery', 'Compliance technical lead', 'Short and specific', 'Help getting lab licences', 'Focus mornings', 'Please protect my focus time'],
      sc: [[92, 93], [89, 91], [4.0, 3.8], [1, 1], [93, 95], [2, 2], [1, 1]],
      impact: [
        [25, 'Fabrikam eDiscovery export escalation', 'Customer impact', 'Recovered a stalled 2 TB export under a legal deadline.', 'Export completed two days before the deadline', 'Case 2609-0812', 't2c1', 'Customer kudos'],
        [62, 'Trained the night shift on retention-policy triage', 'Knowledge sharing', 'Ran two sessions and wrote a triage card.', 'Four engineers now handle tier-1 Purview cases', 'Training deck', 't2c3', 'Manager observation']
      ],
      goals: [['Grow a Purview backup (Lina)', 'Leadership & mentoring', 'Weekly shadowing; runbook v2', 'Lina passes a live eDiscovery drill', 150, 'In progress', 50],
        ['Deepen Purview premium features', 'Technical depth', 'Lab practice once licences arrive', 'Handles premium cases independently', 200, 'In progress', 30]],
      certs: [['Security & compliance certification', 140, 'Booked', null]], stretch: [],
      finalized: 80,
      priv: { flightRisk: 'Low', succReady: 'Ready in 1–2 years', succRole: 'Compliance technical lead', retention: 'Get the lab licences approved; recognise the training work publicly.', log: [] }
    },
    {
      name: 'Daniel Okafor', title: 'Support Engineer', tier: 't1', target: '', joined: addDays(addDays(todayISO(), -105), -40), loc: 'Cairo · EET', shift: 'Day shift · joining the rota next quarter', off: 3,
      focus: 'Mail flow fundamentals and queue management (new joiner).', asp: 'Become independent on mail flow, then learn hybrid.', fb: 'Examples and pairing.',
      levels: [2, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 2],
      energy: ['Light', 'Light', 'Balanced', 'Balanced', 'Light', 'Balanced', 'Balanced', 'Balanced', 'Balanced', 'Light', 'Balanced', 'Balanced', 'Balanced', 'Balanced', 'Balanced'],
      wins: ['First connector case resolved end to end', 'Shadowed two mail-flow escalations', 'Passed the queue-handover checklist review', 'Wrote clear case notes praised by the night shift'],
      friction: 'Hard to find the right runbook\nUnclear when to escalate', protect: 'Pairing with seniors',
      qa: ['Everyone answers questions quickly', 'Finding the right runbook', 'Not sure yet', 'Probably hybrid knowledge', 'Joining the team', 'Independent on mail flow', 'Examples and pairing', 'Clear expectations on escalations', 'Pairing with seniors', 'Still learning the tools'],
      sc: [[80, 85], [78, 82], [8.0, 6.5], [4, 3], [80, 88], [0, 1], [0, 0]],
      impact: [
        [50, 'First connector case resolved end to end', 'Technical depth', 'Diagnosed a misconfigured inbound connector.', 'Closed within SLA with clear notes', 'Case 2610-0904', 't1c1', 'Manager observation'],
        [83, 'Shift-handover checklist adopted', 'Process & automation', 'Drafted the checklist with Lina.', 'Night-shift rework down noticeably', 'Checklist v1', 't1c2', 'Peer kudos']
      ],
      goals: [['Become independent on mail flow', 'Technical depth', 'Pairing with Lina; graded case reviews', 'Level 2 on mail flow', 140, 'In progress', 55],
        ['Own the shift-handover checklist', 'Process & automation', 'Draft, pilot, roll out', 'Checklist used by both shifts', 120, 'Done', 100]],
      certs: [['M365 fundamentals certification', 150, 'Studying', null]], stretch: [],
      finalized: null,
      priv: { flightRisk: 'Low', succReady: 'Not a successor yet', retention: 'Keep pairing time protected.', log: [] }
    },
    {
      name: 'Hana Sato', title: 'Principal Escalation Engineer', tier: 't3', target: '', joined: '2019-02-03', loc: 'Cairo · EET', shift: 'Day shift · incident commander rota', off: 3,
      focus: 'Incident command, Teams & M365 integration, RCA quality.', asp: 'Lead a regional incident-command bench.', fb: 'Big-picture first, then detail.',
      levels: [3, 2, 2, 3, 1, 2, 3, 2, 3, 3, 3, 2, 3, 2],
      energy: ['Heavy', 'Balanced', 'Heavy', 'Balanced', 'Balanced', 'Heavy', 'Balanced', 'Balanced', 'Light', 'Balanced', 'Heavy', 'Balanced', 'Balanced', 'Balanced'],
      wins: ['Commanded the Northwind outage bridge — restored in 47 minutes', 'Drafted the blameless RCA template', 'Coached two engineers on incident comms', 'Ran the hybrid backup drill with Lina', 'Reduced status meetings during incidents to one'],
      friction: 'Too many status meetings during incidents\nRCA template differs per team', protect: 'The incident-commander rota',
      qa: ['Calm incident culture', 'Status meetings during incidents', 'Teams calendar sync escalations', 'Teams integration — mostly me', 'The Northwind outage response', 'Lead a regional incident-command bench', 'Big-picture first', 'Fewer meetings during incidents', 'Incident-commander rota', 'Happy to mentor'],
      sc: [[95, 97], [93, 94], [2.5, 2.2], [1, 0], [96, 97], [2, 4], [1, 2]],
      impact: [
        [18, 'Commanded the Northwind outage bridge', 'Incident & escalation', 'Ran a 3-team bridge with 15-minute updates.', 'Service restored in 47 minutes; executive summary within an hour', 'Incident 4471', 't3c1', 'Customer kudos'],
        [45, 'Blameless RCA standard drafted', 'Process & automation', 'Template, review rules and a 5-day SLA for RCAs.', 'Adopted by the team on Day 52', 'RCA template v1', 't3c2', 'Manager observation'],
        [80, 'Coached two engineers on incident communications', 'Mentoring & leadership', 'Shadow shifts and debriefs.', 'Arjun and Marco now run comms on bridges', 'Debrief notes', 't3c4', 'Manager observation']
      ],
      goals: [['Build an incident-command bench of three', 'Leadership & mentoring', 'Shadow shifts and debriefs', 'Three engineers certified as incident commanders', 220, 'In progress', 40],
        ['Grow a Teams-integration backup', 'Leadership & mentoring', 'Start shadowing with Marco', 'Marco passes a live drill', 200, 'Not started', 0]],
      certs: [], stretch: [['Regional incident-command bench lead', 'Incident command', 60, 'Active', 'Two engineers in training']],
      finalized: 76,
      priv: { flightRisk: 'Low', succReady: 'Ready now', succRole: 'Backup team lead / incident manager', retention: 'Visible leadership through the incident-command bench.', log: [[88, 'Succession', 'Ready to act as backup team lead during leave', '']] }
    },
    {
      name: 'Marco Bianchi', title: 'Support Engineer', tier: 't1', target: 't2', joined: '2022-11-14', loc: 'Cairo · EET', shift: 'Day shift · on-call 1 week in 6', off: 1,
      focus: 'PowerShell automation and mailbox permissions.', asp: 'Senior engineer who owns team automation.', fb: 'Quick chat right after the moment.',
      levels: [2, 1, 1, 1, 0, 3, 1, 0, 1, 2, 1, 0, 1, 2],
      energy: ['Balanced', 'Heavy', 'Balanced', 'Balanced', 'Balanced', 'Light', 'Balanced', 'Balanced', 'Balanced', 'Balanced', 'Heavy', 'Balanced', 'Balanced', 'Balanced', 'Balanced'],
      wins: ['Automated the mailbox-permission audit (about 6 h a week saved)', 'Shared the PowerShell module with the wider team', 'Took a first incident-commander shadow shift', 'Cleaned up the permission-request queue'],
      friction: 'Manual mailbox-permission audits take about 6 hours a week\nNo shared PowerShell module', protect: 'Time for automation work',
      qa: ['People share scripts freely', 'Manual permission audits', 'Large permission-change requests', 'Automation lives on individual laptops', 'My permission-report script', 'Senior engineer owning automation', 'Right after the moment', 'Time to automate', 'Automation time', 'Would like to learn incident command'],
      sc: [[86, 90], [84, 86], [5.5, 4.6], [3, 2], [85, 91], [1, 3], [0, 1]],
      impact: [
        [27, 'Automated the mailbox-permission audit', 'Process & automation', 'Built and documented a script with logging.', 'Saves about 6 hours a week across the team (the Day-30 quick win)', 'Script repository', 't2c4', 'Metric'],
        [60, 'Shared the PowerShell module with the region', 'Collaboration & influence', 'Packaged the scripts with a readme and tests.', 'Adopted by two other teams', 'Module page', 't2c5', 'Peer kudos'],
        [95, 'First incident-commander shadow shift', 'Incident & escalation', 'Ran customer comms under Hana’s supervision.', 'Clear updates; positive debrief', 'Incident 4519', 't2c2', 'Manager observation']
      ],
      goals: [['Lead the team automation roadmap', 'Process & automation', 'Backlog of top 5 repetitive tasks', 'Three automations live', 190, 'In progress', 55],
        ['Incident communication skills', 'Customer & incident leadership', 'Shadow incident-commander shifts', 'Runs comms on a Sev A bridge', 210, 'In progress', 25]],
      certs: [['M365 administrator certification', 160, 'Booked', null]], stretch: [['Team automation roadmap owner', 'Project lead', 70, 'Active', 'Two automations live']],
      finalized: 86, quarterly: ['Developing', ['Partially', 'Not yet', 'Not yet', 'Meets', 'Meets'], 'Lead a complex case end to end; incident bridge practice'],
      priv: { flightRisk: 'Low', succReady: 'Not a successor yet', retention: 'Keep automation time protected; sponsor the module publicly.', log: [] }
    }
  ];
  const blockers = [['Waiting on tenant admin consent for diagnostic data', 'Permissions'], ['Product group silent on the transport bug for 4 days', 'Cross-team dependency'], ['Customer’s certificate vendor delayed the replacement', 'Vendor delay'], ['Customer keeps adding mailboxes to the migration scope', 'Scope creep'], ['Lab tenant lacks Purview premium licences', 'Tooling']];
  const actionsPool = ['Update the runbook section on connector validation', 'Book a shadowing session on eDiscovery holds', 'Send the customer a written action plan', 'Raise the transport bug with the product-group liaison', 'Draft the KB for the top reopen driver', 'Swap the next night rotation', 'Pair on the next hybrid escalation', 'Add log samples to the triage card'];
  const sbi = [
    ['Manager → Engineer', 'Reinforcing', 'Sev A bridge on Tuesday', 'Kept a clear 15-minute update cadence and owned customer comms', 'The customer called it the calmest bridge this quarter'],
    ['Manager → Engineer', 'Redirecting', 'Handover to the night shift', 'Case notes missed the latest action plan', 'Night shift re-ran the same diagnostics and lost two hours'],
    ['Engineer → Manager', 'Redirecting', 'Last team sync', 'Priorities changed twice without context', 'Unsure which escalation to drop'],
    ['Engineer → Manager', 'Reinforcing', 'Permissions blocker', 'Escalated to the tenant admin the same day', 'Case unblocked within hours']
  ];

  P.forEach((p, idx) => {
    const tierId = tierFor(p.tier);
    const e = newEngineer(p.name, { group: ['Mail flow & hybrid', 'Clients & identity', 'Compliance', 'Mail flow & hybrid', 'Collaboration', 'Clients & identity'][idx], title: p.title, tier: tierId, targetTier: p.target ? nextTier(tierId) : '', startDate: p.joined, location: p.loc, shift: p.shift, focus: p.focus, aspiration: p.asp, feedbackPref: p.fb, alias: p.name.toLowerCase().replace(/\s+/g, '.') + '@contoso.com' });
    if (p.target) { e.promoCycle = (st.periodMode === 'calendar' ? String(parseISO(D(300)).getFullYear()) : fyLabel(D(300))) + ' annual review'; e.packet = p.quarterly && p.quarterly[0] === 'Ready next cycle' ? 'Drafting' : 'Not started'; }
    if (p.target && p.quarterly && p.quarterly[0] === 'Ready next cycle') e.evidenceAudit = D(99);
    S.settings.skills.forEach((k, i) => { if (p.levels[i] != null) e.skills[k.id] = p.levels[i]; });
    // discovery
    const disc = newSession(e, 'discovery');
    disc.date = D(3 + idx * 2); let qi = 0; disc.qa.forEach(q => { q.a = /energ/i.test(q.q) ? pick(['Solving a hard case with someone; drained by repeated status requests', 'Customer thank-yous; drained by unclear priorities', 'Learning new areas; drained by night-shift weeks']) : (p.qa[qi++] || ''); }); disc.friction = p.friction; disc.protect = p.protect;
    disc.notes = 'Agreed to keep 1:1s weekly; shared agenda in the team notebook.';
    e.sessions.push(disc);
    // weekly 1:1s
    const ws0 = weekStartISO(D(15), st.weekStart);
    let wi = 0;
    for (let w = 0; w < 20; w++) {
      const date = addDays(ws0, w * 7 + p.off);
      if (date > today) break;
      const weeksLeft = Math.floor(daysBetween(date, today) / 7);
      if (p.skipLast && weeksLeft < p.skipLast) continue;
      if ((idx === 1 && w === 6) || (idx === 3 && w === 9) || (idx === 5 && w === 11)) continue;
      const s = newSession(e, 'weekly');
      s.date = date; s.agendaShared = rnd() > 0.2;
      s.topWin = p.wins[wi % p.wins.length];
      s.energy = p.energy[wi % p.energy.length];
      s.fatigue = p.fatigueHigh && p.fatigueHigh.indexOf(wi) >= 0 ? 'High' : (s.energy === 'Heavy' ? 'Some' : 'None');
      (st.pulseDims || []).forEach((d, di) => { const base = (pulsePool[s.energy] || pulsePool.Balanced)[di % 3]; s.pulse[d] = Math.max(1, Math.min(5, base + (rnd() > 0.85 ? -1 : rnd() > 0.9 ? 1 : 0) - (s.fatigue === 'High' ? 1 : 0))); });
      if (s.qa && s.qa.length && rnd() > 0.5) s.qa[0].a = s.energy === 'Heavy' ? 'Night shifts and a stuck escalation drained me this week.' : 'Closing the long-running case gave me energy.';
      if (s.fatigue === 'High') s.fatigueNote = 'Back-to-back night shifts; asked to swap the next rotation';
      const recent = daysBetween(date, today) <= 7;
      if (rnd() > 0.55) { const b = pick(blockers); s.blockers.push(row({ text: b[0], type: b[1], needsMe: rnd() > 0.5 ? 'Yes' : 'No', owner: rnd() > 0.5 ? 'Manager' : p.name.split(' ')[0], status: recent ? 'Open' : 'Cleared' })); }
      if (rnd() > 0.5) { const f = pick(sbi); s.feedback.push(row({ dir: f[0], kind: f[1], situation: f[2], behavior: f[3], impact: f[4] })); }
      const na = 1 + (rnd() > 0.6 ? 1 : 0);
      for (let a = 0; a < na; a++) s.actions.push(row({ text: pick(actionsPool), owner: rnd() > 0.35 ? 'Engineer' : 'Manager', due: addDays(date, 7), status: recent ? 'Open' : (rnd() > 0.1 ? 'Done' : 'Dropped') }));
      if (rnd() > 0.6) s.kb = 'Updated the ' + pick(['connector', 'hybrid', 'authentication', 'retention-policy']) + ' runbook';
      if (idx === 0 || idx === 2) s.shadowing = idx === 0 ? 'Shadowed Sofia on an eDiscovery hold (Purview backup)' : 'Lina shadowed an eDiscovery hold this week';
      s.engAgenda = rnd() > 0.5 ? pick(['Night rotation fairness', 'Lab licences', 'Career path questions', 'Feedback on the new handover checklist']) : '';
      e.sessions.push(s); wi++;
    }
    // monthly career 1:1s
    [40, 70, 100].forEach((d, k) => {
      const date = D(d + idx);
      if (date > today) return;
      const s = newSession(e, 'monthly');
      s.date = date; s.agendaShared = true;
      s.idpNotes = k === 0 ? 'Drafted IDP goals together; agreed success measures.' : k === 1 ? 'Reviewed progress on the first goal; adjusted target dates.' : 'Goal one on track; second goal needs a stretch assignment.';
      s.certNotes = p.certs.length ? p.certs[0][0] + ' — ' + p.certs[0][2].toLowerCase() : 'No certification planned this half';
      s.stretchNotes = p.stretch.length ? p.stretch[0][0] : 'Looking for a first stretch assignment';
      if (k === 2 && (idx === 0 || idx === 4)) s.commitNotes = 'Discussed the two 360 commitments; first one already in motion.';
      (s.qa || []).slice(0, 2 + k).forEach((q, j) => { q.a = answerPool[(idx + j + k) % answerPool.length]; });
      s.actions.push(row({ text: k === 2 ? 'Pick the next stretch assignment' : 'Update the IDP progress before next month', owner: 'Engineer', due: addDays(date, 21), status: daysBetween(date, today) < 20 ? 'Open' : 'Done' }));
      e.sessions.push(s);
    });
    // quarterly check
    if (p.quarterly) {
      const q = newSession(e, 'quarterly');
      q.date = D(85 + idx); q.period = periodLabel(q.date, st.periodMode); q.agendaShared = true;
      q.rubric.forEach((r, i) => { r.status = p.quarterly[1][i] || ''; r.evidence = r.status === 'Meets' ? 'See evidence log' : r.status === 'Partially' ? 'One example so far' : ''; });
      q.readiness = p.quarterly[0]; q.gaps = p.quarterly[2];
      (q.qa || []).slice(0, 3).forEach((x, j) => { x.a = [p.wins[0], 'Coached a newer engineer through their first escalation', 'Reused the shared runbook instead of starting from scratch'][j]; });
      q.actions.push(row({ text: 'Log evidence for the open rubric criteria', owner: 'Engineer', due: addDays(q.date, 30), status: 'Open' }));
      e.sessions.push(q);
    }
    // scorecard
    const pB = periodLabel(D(10), st.periodMode), pC = curPeriod();
    const perf = [[1.01, 1.04], [0.93, 0.97], [0.99, 1.02], [0.86, 0.92], [1.03, 1.06], [0.95, 0.99]][idx % 6];
    const actualFor = (m, f) => {
      const t = metricTarget(m, e.tier);
      if (t == null) return null;
      if (!t) return m.better === 'lower' ? 0 : round1(rnd() * 2);
      const j = 1 + (rnd() - 0.5) * 0.04;
      let v = m.better === 'lower' ? t / (f * j) : t * f * j;
      if (m.unit === '%') v = Math.min(100, v);
      if (m.unit === 'score' && t <= 5) v = Math.min(5, v);
      return (m.unit === '#' && Number.isInteger(t)) ? Math.max(0, Math.round(v)) : round1(v);
    };
    S.settings.metrics.forEach((m, i) => {
      e.scorecard.push({ id: uid('sc'), period: pB, metric: m.id, actual: actualFor(m, perf[0] - 0.03), target: null, baseline: true, comment: i === 0 ? 'Calibration shadow month' : '' });
      e.scorecard.push({ id: uid('sc'), period: pC, metric: m.id, actual: actualFor(m, perf[1]), target: null, baseline: false, comment: '' });
    });
    // impact
    p.impact.forEach((x, k) => e.impact.push({ id: uid('i'), date: D(x[0]), title: x[1], circle: circleFor(x[2]), category: x[2], value: (st.values || [])[(idx + k) % Math.max(1, (st.values || []).length)] || '', desc: x[3], result: x[4], evidence: x[5], criterion: critFor(e, x[6]), source: x[7] }));
    (e.priorities || []).forEach((pr, k) => { pr.status = k ? 'In progress' : 'In progress'; pr.measure = k ? 'Scorecard on track; customer feedback' : 'All security and compliance checks passed'; });
    // IDP
    e.idp.goals = p.goals.map(g => row({ title: g[0], area: g[1], actions: g[2], measure: g[3], due: D(g[4]), status: g[5], progress: g[6] }));
    e.idp.certs = p.certs.map(c => row({ name: c[0], due: D(c[1]), status: c[2], done: c[3] ? D(c[3]) : '' }));
    e.idp.stretch = p.stretch.map(x => row({ title: x[0], kind: x[1], start: D(x[2]), status: x[3], outcome: x[4] }));
    e.idp.finalized = p.finalized ? D(p.finalized) : ''; e.idp.reviewed = p.finalized ? D(100 + idx) : '';
    // private
    const pv = privOf(e.id);
    Object.assign(pv, { flightRisk: p.priv.flightRisk, succReady: p.priv.succReady, succRole: p.priv.succRole || '', retention: p.priv.retention, rating: (st.ratingScale || [])[[1, 1, 1, 2, 0, 1][idx % 6]] || '' });
    pv.log = p.priv.log.map(l => row({ date: D(l[0]), cat: l[1], note: l[2], follow: l[3] }));
    S.engineers.push(e);
  });
  const E = S.engineers;
  // 360 mid-year pulse
  const R = (persp, who, ratings, strengths, develop) => ({ id: uid('p'), persp, who, ratings: ratingsFor(persp, ratings), strengths, develop });
  const c1 = newCycle('Mid-year pulse'); c1.opened = D(98); c1.status = 'Synthesized';
  c1.responses = [
    R('peer', 'Hana Sato', { Responsiveness: 5, 'Collaboration during escalations': 5, 'Scoping realism': 4, 'Handoff quality': 4 }, 'Calm and structured on bridges; shares context generously', 'Delegate more of the hybrid deep dives so others grow'),
    R('peer', 'Adatum account team', { Responsiveness: 4, 'Collaboration during escalations': 4, 'Scoping realism': 5, 'Handoff quality': 4 }, 'Realistic plans the customer trusts', 'Bring the account team in earlier on risks'),
    R('cust', 'Contoso IT lead', { 'Communication clarity during incidents': 5, 'Business-impact awareness': 4, 'Proactive follow-through': 5 }, 'Explained cut-over risks in business terms', 'Earlier heads-up when the schedule slips'),
    R('mgr', '', { 'Strategic alignment': 4, 'Team stability': 4, 'Delivery reliability': 5, 'Talent development': 4 }, 'Raises the bar for the whole team', 'Say no to low-value escalations')
  ];
  Object.assign(c1.synth, { keep1: 'Calm, structured incident leadership', keep2: 'Generous knowledge sharing — runbooks and mentoring', c1: 'Delegate two hybrid deep dives a month to Daniel or Marco', c1due: D(140), c1status: 'On track', c2: 'Flag schedule risks to customers a week earlier', c2due: D(130), c2status: 'Not started', shared: D(104) });
  c1.synth.themes = 'Strongest: delivery reliability and incident communication. Lowest: handoff quality and scoping detail.\nPeers want more delegation; customers want earlier risk signals.';
  E[0].cycles.push(c1);
  const c2 = newCycle('Mid-year pulse'); c2.opened = D(99); c2.status = 'Collecting';
  c2.responses = [R('peer', 'Marco Bianchi', { Responsiveness: 4, 'Collaboration during escalations': 4, 'Scoping realism': 3, 'Handoff quality': 3 }, 'Always willing to help on the night queue', 'Handover notes could be more complete'), R('mgr', '', { 'Strategic alignment': 3, 'Team stability': 4, 'Delivery reliability': 3, 'Talent development': 3 }, 'Strong root-cause instincts', 'Ask for help earlier when overloaded')];
  c2.responses.push(R('cust', 'Fabrikam service desk', { a: 4, b: 3, c: 4, d: 4 }, 'Kept us informed overnight', 'Confirm the plan in writing before the shift ends'), R('mgr', '', { a: 3, b: 3, c: 4, d: 3 }, 'Owns the night queue with care', 'Ask for help earlier on authentication escalations'));
  E[1].cycles.push(c2);
  const c3 = newCycle('Mid-year pulse'); c3.opened = D(99); c3.status = 'Collecting';
  c3.responses = [R('cust', 'Fabrikam legal IT', { 'Communication clarity during incidents': 5, 'Business-impact awareness': 5, 'Proactive follow-through': 4 }, 'Understood the legal deadline and kept us informed', '')];
  c3.responses.push(R('peer', 'Hana Sato', { a: 5, b: 4, c: 4, d: 5 }, 'The Purview expert everyone trusts', 'Share the eDiscovery playbook more widely'), R('mgr', '', { a: 4, b: 5, c: 5, d: 4 }, 'Steady, precise and generous with time', 'Take on a mentee outside compliance'));
  E[2].cycles.push(c3);
  const c5 = newCycle('Mid-year pulse'); c5.opened = D(98); c5.status = 'Synthesized';
  c5.responses = [R('peer', 'Lina Novak', { Responsiveness: 5, 'Collaboration during escalations': 5, 'Scoping realism': 5, 'Handoff quality': 4 }, 'The person everyone wants on a bridge', 'Share the Teams integration knowledge more widely'), R('cust', 'Northwind service owner', { 'Communication clarity during incidents': 5, 'Business-impact awareness': 5, 'Proactive follow-through': 5 }, 'Executive-ready updates during the outage', ''), R('mgr', '', { 'Strategic alignment': 5, 'Team stability': 5, 'Delivery reliability': 5, 'Talent development': 4 }, 'Builds bench strength through the incident-command rota', 'Name a Teams-integration backup this quarter')];
  Object.assign(c5.synth, { keep1: 'Executive-ready incident communication', keep2: 'Growing incident commanders through shadow shifts', c1: 'Start Teams-integration shadowing with Marco', c1due: D(125), c1status: 'Not started', c2: 'Hand two RCA reviews a month to seniors', c2due: D(140), c2status: 'On track', shared: D(103), themes: 'Consistently rated 5 on incident communication. Development theme: spread the Teams integration knowledge (current SPOF).' });
  E[4].cycles.push(c5);
  E[3].cycles.push(Object.assign(newCycle('Mid-year pulse'), { opened: D(100), status: 'Planned' }));
  E[5].cycles.push(Object.assign(newCycle('Mid-year pulse'), { opened: D(100), status: 'Planned' }));
  // review for Hana
  E[4].reviews.push({ id: uid('v'), type: 'Mid-year calibration', date: D(104), period: curPeriod(), qa: qaFrom('review').map((q, j) => Object.assign(q, { a: ['Commanded the Northwind outage bridge, coached two engineers on incident comms and built on the product group’s fix.', 'I waited too long to hand over RCA reviews — next time I delegate from the start.', 'Security checks all passed; customer impact visible in the Northwind recovery.', 'Grow an incident-command bench of three and a Teams-integration backup.'][j] || '' })), priorities: '• Security — all checks passed this half\n• Customer & business impact — Northwind recovery in 47 minutes', values: '', impact: 'Commanded the Northwind outage bridge (restored in 47 minutes).\nDrafted the blameless RCA standard adopted by the team.\nCoached two engineers to run incident comms.', scorecard: 'All scorecard metrics on track for ' + curPeriod() + '.', feedback: 'Mid-year pulse: rated 5 on incident communication; build a Teams-integration backup.', strengths: 'Incident command, RCA quality, coaching', growth: 'Spread Teams integration knowledge; delegate RCA reviews', idpAdjust: 'Pull the Teams-integration backup goal forward to this quarter', readiness: '', nextGoals: 'Incident-command bench of three\nTeams-integration backup passes a drill', engComments: '', shared: '' });
  // SPOF plan
  S.manager.spof = {
    sk5: { primary: E[2].id, backup: E[0].id, status: 'Shadowing', drill: '', runbook: 'Purview eDiscovery escalation runbook v2' },
    sk2: { primary: E[0].id, backup: E[4].id, status: 'Drill passed', drill: D(74), runbook: 'Hybrid escalation runbook v2' },
    sk8: { primary: E[4].id, backup: '', status: 'Not started', drill: '', runbook: '' }
  };
  // lifecycle manual items
  const L = (id, d, notes) => { S.manager.lifecycle[id] = { done: true, date: D(d), notes: notes || '' }; };
  L('intro', 1, 'Day-1 team call: stability first, no rule changes for two weeks');
  L('shadow', 13, 'Shadowed day and night queues, two handovers and one Sev A bridge');
  L('quickwin', 27, 'Automated the mailbox-permission audit with Marco — saves about 6 hours a week');
  L('scorecards', 45, 'Launched after the baseline (shadow) month');
  L('rca', 52, 'Blameless RCA template agreed with Hana');
  L('automate', 82, 'Shift-handover checklist, permission-audit script and connector-validation runbook');
  // README
  Object.assign(S.manager.readme, { shared: D(24), about: 'I lead the sample messaging escalations team. I came from the escalation side, so I still enjoy a good root cause — but my job now is to remove blockers and grow you.' });
  // roadmap
  S.manager.roadmap = [row({ name: 'Shift-left triage for mail-flow NDRs', owner: 'Lina', pct: 80, due: D(130) }), row({ name: 'Hybrid escalation runbook v2', owner: 'Lina', pct: 100, due: D(60) }), row({ name: 'On-call rotation rebalance', owner: 'Manager', pct: 60, due: D(120) }), row({ name: 'Purview backup coverage', owner: 'Sofia', pct: 45, due: D(150) }), row({ name: 'Team automation roadmap', owner: 'Marco', pct: 55, due: D(190) })];
  // wrap-ups
  const curWs = weekStartISO(today, st.weekStart);
  let wk = weekStartISO(D(14), st.weekStart), n = 0;
  while (wk < curWs) {
    const t = n / 14;
    S.manager.wrapups.push({
      id: uid('w'), weekOf: wk, done: true, doneAt: addDays(wk, 4),
      sla: round1(84.5 + 9.1 * t + (rnd() - 0.5)), aging: Math.max(2, Math.round(9 - 6 * t + (rnd() - 0.5) * 2)), reopen: round1(7.2 - 2.6 * t + (rnd() - 0.5) * 0.4),
      kudos: pick(['Lina — Contoso cut-over', 'Hana — Northwind bridge', 'Marco — permission audit script', 'Sofia — night-shift Purview training', 'Arjun — night queue during the outage', 'Daniel — first connector case']),
      oncall: rnd() > 0.6 ? 'Swapped one night shift between Arjun and Marco' : '',
      hygiene: E.map(e => row({ eng: e.id, tickets: 3, issues: rnd() > 0.7 ? 1 : 0, note: '' })),
      roadmapSnap: S.manager.roadmap.map(r => ({ name: r.name, owner: r.owner, pct: Math.min(100, Math.round(r.pct * (0.4 + 0.6 * t))), due: r.due })),
      spofNotes: 'Lina shadowing Sofia on Purview; Teams integration still single-owner', priority: pick(['Close the aged authentication cases', 'Run the Purview drill', 'Finish the NDR triage rules', 'Prepare mid-year 360 invitations']), signal: pick(['Adatum asking about a second migration wave', 'Account team wants help scoping a compliance workshop', 'Product group requesting more repro data on connectors'])
    });
    wk = addDays(wk, 7); n++;
  }
  // upward 1:1s
  const kp = ['SLA up 2 points week on week', 'Aging backlog down to single digits', 'Reopen rate under 5% for the first time'];
  [7, 21, 35, 49, 63, 77, 91, 105].forEach((d, i) => {
    if (D(d) > today) return;
    S.manager.upward.push({
      id: uid('u'), type: 'Biweekly sync', date: D(d), with: st.myManager,
      wins: [row({ win: pick(['Contoso cut-over with zero mail loss', 'Northwind outage restored in 47 minutes', 'Permission-audit automation live', 'Purview training for the night shift', 'Hybrid runbook v2 published']), metric: pick(kp) }), row({ win: pick(['Discovery 1:1s complete', 'Skill matrix published', 'Scorecards launched after baseline', 'IDPs finalized for five engineers']), metric: '' }), row({ win: '', metric: '' })],
      kpis: i > 2 ? DRAFT.kpis() : 'Baseline month — collecting SLA, backlog and reopen data before setting targets.',
      risks: [row({ risk: pick(['Teams integration knowledge held by one person', 'Night-shift fatigue on the authentication queue', 'Adatum migration scope creep']), type: pick(['Capacity bottleneck', 'Retention risk', 'Fragile account']), impact: pick(['Medium', 'High']), mitigation: pick(['Name a backup and start shadowing this month', 'Rebalance the rotation from next month', 'Agree a change-control gate with the account team']) })],
      asks: i % 2 ? [row({ ask: pick(['Approve Purview premium lab licences', 'Air cover with the product group on the transport bug', 'One extra night-shift headcount for Q3']), from: st.myManager, status: pick(['Raised', 'Agreed', 'Pending']) })] : [],
      signals: pick(['Adatum considering a second migration wave', 'Account team wants a compliance workshop', 'Friction with the identity team on ownership of auth cases']),
      support: i === 6 ? 'Keep sponsoring the incident-command bench in the regional forum.' : '', actions: [], notes: ''
    });
  });
  // executive reviews
  const d90 = newExec('day90'); d90.date = D(90); d90.delivered = true;
  Object.assign(d90, {
    summary: 'Team is stable: all six discovery 1:1s done and weekly 1:1s running.\nSkill matrix and scorecards live; two SPOFs identified, one with a backup shadowing.\nSLA up from 84.5% to about 90% after the handover checklist and permission automation.',
    learned: DRAFT.learned(), quickWin: 'Automated the mailbox-permission audit with Marco — saves about 6 hours a week and removed a daily friction point raised by four engineers.',
    standardized: '• Skill matrix (0–3) for 14 technical and functional skills\n• Backup owners for SPOF skills, with live drills planned for Q2\n• Tier-calibrated scorecards after the baseline month\n• Blameless RCA template with a 5-day SLA',
    automated: '• Shift-handover checklist (both shifts)\n• Permission-audit script (about 6 h a week saved)\n• Connector-validation runbook from the recurring RCA',
    health: 'Energy mostly Balanced; Arjun reports Heavy weeks and high night-shift fatigue — rotation rebalance in progress.',
    risks: [row({ risk: 'Teams integration knowledge held only by Hana', type: 'Capacity bottleneck', impact: 'High', mitigation: 'Name Marco as backup and start shadowing in Q2' }), row({ risk: 'Night-shift fatigue on the authentication queue', type: 'Retention risk', impact: 'Medium', mitigation: 'Rotation rebalance and shift-left triage' })],
    asks: [row({ ask: 'Approve Purview premium licences for the lab tenant', from: st.myManager, status: 'Agreed' }), row({ ask: 'Sponsor the incident-command bench in the regional forum', from: st.myManager, status: 'Pending' })],
    next90: '• Mid-year 360 pulse for every engineer and for me\n• Live SPOF drills for Purview and Teams integration\n• Mid-year calibration against six months of evidence\n• Promotion evidence check for Lina, Arjun and Marco'
  });
  S.manager.exec.push(d90);
  const qbr = newExec('qbr'); qbr.date = addDays(today, -1);
  Object.assign(qbr, {
    wins: [row({ win: 'Northwind outage restored in 47 minutes', metric: 'Executive summary within an hour' }), row({ win: 'Contoso cut-over with zero mail loss', metric: '18,000 mailboxes' }), row({ win: 'Permission-audit automation', metric: 'About 6 h a week saved' })],
    kpis: DRAFT.kpis(), scorecard: '', spof: DRAFT.spof(), succession: '', talent: '',
    risks: [row({ risk: 'Teams integration single point of failure', type: 'Capacity bottleneck', impact: 'High', mitigation: 'Backup named and shadowing by month 5' })],
    asks: [row({ ask: 'One extra night-shift headcount next half', from: st.myManager, status: 'Raised' })],
    support: 'Help me get time with the identity team lead to settle ownership of authentication cases.'
  });
  S.manager.exec.push(qbr);
  const ny = newExec('nextyear'); ny.date = addDays(today, -2);
  Object.assign(ny, {
    capacity: 'Headcount 6 today; plan for 7 from Q2 with one night-shift engineer.\nTwo shifts (day 4, night 2), with at least one Purview-qualified engineer on every shift.\nTime split: 75% case work, 15% learning and runbooks, 10% projects.',
    skills: '• Purview compliance & eDiscovery: two more engineers at level 2 by mid-year\n• Teams & M365 integration: backup shadowing through to a passed live drill in Q2\n• Pre-sales scoping: pair Lina and Hana with the account team\n• Incident command: a bench of three trained commanders',
    hiring: '• One night-shift engineer (L59–60) to start in Q2\n• Backfill plan for Hana if she moves into a lead role\n• Two interns from the regional graduate programme for the summer',
    kpiRows: [row({ kpi: '7-day SLA attainment', baseline: '84.5%', target: '93%', owner: st.managerName }), row({ kpi: 'Aging backlog over 5 days', baseline: '9 cases', target: '3 or fewer', owner: 'Shift leads' }), row({ kpi: 'Reopen rate', baseline: '6.1%', target: 'Under 4%', owner: 'Hana Sato' }), row({ kpi: 'SPOF skills without a drilled backup', baseline: '2', target: '0', owner: st.managerName }), row({ kpi: 'Engineers with a finalized IDP', baseline: '5 of 6', target: '7 of 7', owner: st.managerName })],
    initiatives: [row({ item: 'Shift-left triage for authentication cases', when: 'Q1', owner: 'Arjun Mehta' }), row({ item: 'Runbook library with a quarterly review', when: 'Q1', owner: 'Hana Sato' }), row({ item: 'Live SPOF drills every quarter', when: 'Q2', owner: st.managerName }), row({ item: 'Incident-command bench of three', when: 'Q2', owner: 'Lina Novak' }), row({ item: 'Compliance workshop series for key accounts', when: 'H2', owner: 'Sofia Reyes' }), row({ item: 'Automate the weekly hygiene sample', when: 'H2', owner: 'Marco Bianchi' })],
    risks: [row({ risk: 'Night-shift hire delayed', type: 'Capacity bottleneck', impact: 'High', mitigation: 'Day-shift volunteers rotate in with a fatigue cap' }), row({ risk: 'Adatum second migration wave lands in Q1', type: 'Fragile account', impact: 'Medium', mitigation: 'Change-control gate agreed with the account team' })]
  });
  S.manager.exec.push(ny);
  // my 360
  const my = newCycle('Mid-year pulse'); my.opened = D(99); my.status = 'Collecting';
  my.responses = [
    R('dr', '', { 'Psychological safety': 5, 'Blocker removal': 4, 'Clarity of expectations': 4, 'Fairness in workload / on-call': 3, 'Career advocacy': 4 }, 'Listens first; 1:1s feel like my time', 'Night rotation still feels uneven'),
    R('dr', '', { 'Psychological safety': 4, 'Blocker removal': 5, 'Clarity of expectations': 3, 'Fairness in workload / on-call': 4, 'Career advocacy': 4 }, 'Unblocks the product group quickly', 'Explain priority changes before the team sync'),
    R('boss', '', { 'Strategic alignment': 4, 'Team stability': 5, 'Delivery reliability': 4, 'Talent development outcomes': 4 }, 'Calm integration into an existing team', 'Bring commercial signals to our syncs more often')
  ];
  S.manager.self360.push(my);
  if (opts.big) sampleCrowd(Number(opts.big) || 30, rnd);
  const out = S;
  S = prev || out;
  return out;
}

/* larger fictional team for trying long lists and reports: adds people with a year of lighter records */
function sampleCrowd(n, rnd) {
  const st = S.settings; const today = todayISO();
  const D = k => addDays(st.day1, k - 1);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const row = o => Object.assign({ id: uid('r') }, o);
  const FN = ['Amira', 'Bruno', 'Chen', 'Dalia', 'Emeka', 'Farah', 'Goran', 'Hiro', 'Ines', 'Jonas', 'Karim', 'Leila', 'Mateo', 'Nadia', 'Omar', 'Priya', 'Quinn', 'Rania', 'Samir', 'Tara', 'Umar', 'Vera', 'Wei', 'Yara', 'Zane', 'Aisha', 'Ben', 'Carla', 'Dev', 'Elif', 'Felix', 'Gita', 'Hassan', 'Ivy', 'Jamal', 'Kira', 'Luca', 'Mona', 'Nikhil', 'Olga'];
  const LN = ['Haddad', 'Silva', 'Wang', 'Mansour', 'Eze', 'Khan', 'Petrov', 'Tanaka', 'Moreau', 'Berg', 'Saleh', 'Rossi', 'Garcia', 'Ali', 'Farouk', 'Iyer', 'Murphy', 'Nasser', 'Aziz', 'Novak', 'Rahman', 'Kova', 'Liu', 'Hamdi', 'Fischer', 'Bello', 'Costa', 'Sharma', 'Yilmaz', 'Weber'];
  const PODS = ['Mail flow & hybrid', 'Clients & identity', 'Compliance', 'Collaboration', 'Night queue'];
  const used = new Set(S.engineers.map(e => e.name));
  const TN = st.tiers.length;
  const cats = st.impactCats || [];
  const persp = (st.perspectives.eng || []).filter(p => p.dims && p.dims.length);
  for (let i = 0; i < n; i++) {
    let name = ''; do { name = pick(FN) + ' ' + pick(LN); } while (used.has(name)); used.add(name);
    const ti = Math.min(TN - 1, Math.floor(rnd() * Math.min(TN, 3)));
    const tierId = st.tiers[ti] ? st.tiers[ti].id : '';
    const target = rnd() > 0.65 && st.tiers[ti + 1] ? st.tiers[ti + 1].id : '';
    const fresh = rnd() > 0.88;
    const joined = fresh ? addDays(today, -Math.round(20 + rnd() * 40)) : addDays(today, -Math.round(400 + rnd() * 2000));
    const e = newEngineer(name, { group: PODS[i % PODS.length], title: ['Support Engineer', 'Senior Support Engineer', 'Escalation Engineer', 'Principal Escalation Engineer'][Math.min(3, ti)], tier: tierId, targetTier: target, startDate: joined, location: pick(['Cairo · EET', 'Lisbon · WET', 'Dublin · GMT', 'Bangalore · IST', 'Warsaw · CET']), shift: pick(['Day shift', 'Day shift · on-call 1 week in 6', 'Night shift · on-call 1 week in 4']), alias: name.toLowerCase().replace(/\s+/g, '.') + '@contoso.com' });
    st.skills.forEach(k => { if (rnd() > 0.12) e.skills[k.id] = Math.max(0, Math.min(3, Math.round(ti * 0.8 + rnd() * 2 - 0.4))); });
    const bias = rnd(); /* 0 light … 1 heavy */
    const disc = newSession(e, 'discovery'); disc.date = fresh ? addDays(joined, 3) : D(4 + (i % 10)); disc.notes = 'Discovery 1:1 held; agreed weekly cadence.'; if (disc.date <= today) e.sessions.push(disc);
    const ws0 = weekStartISO(fresh ? joined : D(15), st.weekStart);
    for (let w = 0; w < 30; w++) {
      const date = addDays(ws0, w * 7 + Math.floor(rnd() * 3));
      if (date > today) break;
      if (rnd() < 0.09 + (bias > 0.8 ? 0.08 : 0)) continue;
      const s = newSession(e, 'weekly'); s.date = date; s.agendaShared = rnd() > 0.25;
      const r1 = rnd(); s.energy = r1 < 0.18 + bias * 0.4 ? 'Heavy' : r1 > 0.85 - bias * 0.2 ? 'Light' : 'Balanced';
      s.fatigue = s.energy === 'Heavy' ? (rnd() > 0.6 ? 'High' : 'Some') : rnd() > 0.85 ? 'Some' : 'None';
      (st.pulseDims || []).forEach(d => { const base = s.energy === 'Heavy' ? 3 : s.energy === 'Light' ? 4.5 : 4; s.pulse[d] = Math.max(1, Math.min(5, Math.round(base + (rnd() - 0.5) * 1.6))); });
      s.topWin = pick(['Closed an aged escalation', 'Helped a peer on a tricky case', 'Updated a runbook', 'Good customer feedback', 'Finished a lab', 'Cleared the queue before the handover']);
      const recent = daysBetween(date, today) <= 7;
      if (rnd() > 0.6) s.actions.push(row({ text: pick(['Update the runbook section', 'Book a shadowing session', 'Send the customer an action plan', 'Draft the KB article', 'Review two peer cases']), owner: rnd() > 0.4 ? 'Engineer' : 'Manager', due: addDays(date, 7), status: recent ? 'Open' : (rnd() > 0.12 ? 'Done' : 'Open') }));
      if (rnd() > 0.75) s.blockers.push(row({ text: pick(['Waiting on admin consent', 'Product group silent on a bug', 'Lab tenant expired']), type: pick(OPT.blockerType), needsMe: rnd() > 0.6 ? 'Yes' : 'No', owner: 'Manager', status: recent ? 'Open' : 'Cleared' }));
      e.sessions.push(s);
    }
    [40, 70, 100].forEach((d, k) => { const date = D(d + (i % 5)); if (date > today || (fresh && date < joined)) return; const s = newSession(e, 'monthly'); s.date = date; s.idpNotes = k ? 'Reviewed IDP progress.' : 'Drafted IDP goals.'; e.sessions.push(s); });
    if (target && !fresh) {
      const q = newSession(e, 'quarterly'); q.date = D(84 + (i % 6)); q.period = periodLabel(q.date, st.periodMode);
      q.rubric.forEach(r => { r.status = pick(['Meets', 'Meets', 'Partially', 'Partially', 'Not yet', 'Exceeds']); });
      q.readiness = pick(['Developing', 'Developing', 'Ready next cycle', 'Not yet', 'Ready now']); q.gaps = 'Broaden cross-team exposure';
      if (q.date <= today) e.sessions.push(q);
    }
    const perf = 0.86 + rnd() * 0.22;
    const pB = periodLabel(D(10), st.periodMode), pC = curPeriod();
    st.metrics.forEach(m => {
      const t = metricTarget(m, tierId); if (t == null) return;
      const val = f => { if (!t) return m.better === 'lower' ? (rnd() > 0.8 ? 1 : 0) : round1(rnd() * 2); let v = m.better === 'lower' ? t / f : t * f; if (m.unit === '%') v = Math.min(100, v); if (m.unit === 'score' && t <= 5) v = Math.min(5, v); return (m.unit === '#' && Number.isInteger(t)) ? Math.max(0, Math.round(v)) : round1(v); };
      if (!fresh) e.scorecard.push({ id: uid('sc'), period: pB, metric: m.id, actual: val(perf - 0.03 + (rnd() - 0.5) * 0.06), target: null, baseline: true, comment: '' });
      e.scorecard.push({ id: uid('sc'), period: pC, metric: m.id, actual: val(perf + (rnd() - 0.5) * 0.12), target: null, baseline: false, comment: '' });
    });
    const nImp = fresh ? 1 : 2 + Math.floor(rnd() * 5);
    for (let k = 0; k < nImp; k++) {
      const date = fresh ? addDays(joined, 10 + k * 7) : addDays(today, -Math.round(rnd() * 180)); if (date > today) continue;
      const tt = tierById(target || tierId); const crit = tt && tt.rubric.length && rnd() > 0.5 ? tt.rubric[Math.floor(rnd() * tt.rubric.length)].id : '';
      e.impact.push({ id: uid('i'), date, title: pick(['Resolved a critical escalation', 'Published a KB article', 'Automated a manual check', 'Mentored a new engineer', 'Led a customer bridge', 'Ran an RCA']), circle: (st.impactCircles || [])[0] || '', category: cats.length ? pick(cats) : '', value: (st.values || [])[0] || '', desc: '', result: pick(['Customer kept on schedule', 'Saved about 3 hours a week', 'Reopen rate down on the topic', 'Peer now independent']), source: pick(OPT.impactSource), criterion: crit });
    }
    e.idp.goals = [row({ title: pick(['Lead an incident bridge', 'Reach level 2 on a SPOF skill', 'Publish two runbooks', 'Present at the team forum']), area: pick(OPT.idpArea), actions: 'Shadow, then lead with support', measure: 'Agreed outcome delivered', due: D(200), status: 'In progress', progress: Math.round(rnd() * 90) }), row({ title: pick(['Pass a certification', 'Mentor a newer engineer', 'Own a customer account']), area: pick(OPT.idpArea), actions: 'Monthly check-ins', measure: 'Done by the due date', due: D(240), status: rnd() > 0.3 ? 'In progress' : 'Not started', progress: Math.round(rnd() * 60) })];
    e.idp.certs = rnd() > 0.5 ? [row({ name: 'Role-based certification', due: D(180), status: pick(OPT.certStatus), done: '' })] : [];
    e.idp.finalized = fresh ? '' : (rnd() > 0.2 ? D(70 + (i % 20)) : '');
    if (!fresh && rnd() > 0.25) {
      const cy = newCycle('Mid-year pulse'); cy.opened = D(96 + (i % 6));
      const nr = 2 + Math.floor(rnd() * 4);
      for (let k = 0; k < nr; k++) {
        const p = persp[k % persp.length]; if (!p) break; const ratings = {};
        p.dims.forEach(d => { ratings[d] = Math.max(1, Math.min(5, Math.round(3.2 + (1 - bias) * 1.2 + (rnd() - 0.5) * 1.8))); });
        cy.responses.push({ id: uid('p'), persp: p.id, who: '', ratings, strengths: pick(['Calm under pressure', 'Clear written updates', 'Generous with knowledge', 'Follows through']), develop: pick(['Delegate more', 'Escalate earlier', 'Write shorter summaries', 'Speak up in reviews']) });
      }
      cy.status = rnd() > 0.45 ? 'Synthesized' : 'Collecting';
      if (cy.status === 'Synthesized') Object.assign(cy.synth, { keep1: 'Clear customer communication', keep2: 'Reliable follow-through', c1: 'Lead one bridge a month', c1due: D(160), c1status: pick(OPT.commitStatus), c2: 'Share one runbook a quarter', c2due: D(190), c2status: pick(OPT.commitStatus) });
      e.cycles.push(cy);
    }
    const pv = privOf(e.id);
    Object.assign(pv, { flightRisk: bias > 0.82 ? 'High' : bias > 0.6 ? 'Medium' : 'Low', succReady: ti >= 2 ? pick(['Ready now', 'Ready in 1–2 years']) : pick(['Ready in 1–2 years', 'Not a successor yet', 'Not a successor yet']), rating: (st.ratingScale || [])[Math.min((st.ratingScale || []).length - 1, Math.floor(rnd() * 3) + (bias > 0.8 ? 1 : 0))] || '' });
    S.engineers.push(e);
  }
}

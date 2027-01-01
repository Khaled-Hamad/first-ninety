// The same made-up team two years later, week by week, so the later quarters and years can be tried out. None of these people exist.
import { add, asOf, gap, today } from "./dates";
import { trace } from "./hist";
import { frame, into, period, type Rec } from "./more";
import { meeting, tasks, weekStart, workday, type State } from "./model";
import { chapters } from "./rounds";
import { from } from "./period";
import { sample } from "./sample";
const GOALS = [["Handovers work the same on every shift", "Handover checklist in use, teams", 1, 4, ""], ["Cases are closed for good", "Cases reopened", 7, 5, "%"], ["Three people can run an incident alone", "People who can lead one", 1, 3, ""], ["Night shifts never depend on one person", "Night shifts with two people", 4, 7, ""], ["One tool instead of three", "Teams moved", 0, 4, ""], ["Every new person is ready in six weeks", "Steps of the welcome plan in use", 2, 10, ""], ["Customers can solve the ten most common cases alone", "Guides published", 0, 10, ""], ["Overtime is the exception", "Weeks without overtime", 3, 11, ""]] as const;
const WINS = ["Led an incident from start to finish", "Trained two people on the night handover", "Wrote a guide that answers a third of login cases", "Kept a large customer through a hard week", "Found the cause of the repeated payment errors", "Covered a full week of leave without a late reply", "Ran the team meeting for the first time", "Cut the weekly report from three hours to one"];
const BIG = ["Overtime down by half since the spring", "All four teams use the same handover", "Product fixed the top three repeat causes", "First full quarter with every reply target met", "Nobody left in the last six months", "The old reporting tool is switched off"];
const seen = new WeakSet<State>();
export const isYears = (S: State) => seen.has(S) || S.sessions.length > 200;
export function sampleYears(now = today(), days = 766): State {
  const t0 = add(now, 23 - days), S = asOf(t0, () => { const s = sample(); trace(s); return s; }), r = (n: number, m: number) => ((n * 7919 + m * 104729) % 1009) / 1009; let n = 0; const id = (k: string) => k + n++;
  for (const t of tasks(S)) S.work[t.id] = { ...S.work[t.id], done: true }; S.dates = {};
  S.more!.rounds = { first: { closed: add(S.start, 92), well: "Everyone had their first five 1:1s\nReplies got faster from week four", hard: "Night cover stayed thin for too long", next: "Agree the quarter's goals in the first two weeks, not the fifth" } };
  for (let w = 1, d = add(t0, 7); d < now; w++, d = add(d, 7)) {
    const was = structuredClone(S); asOf(d, () => {
      const ws = weekStart(S), on = (k: number) => { const x = workday(S, add(ws, k)); return x > now ? now : x; }, q = from(S, "quarter"), M = S.more!, P = M.people!, wk = Math.floor(gap(q.a, d) / 7), crew = S.people.filter(p => !p.left);
      if (w === 34) { S.people.push({ id: "p7", name: "Priya Nair", role: "Engineer", kind: "none", start: d, added: d }); P.p7 = { skills: { sk1: 1, sk2: 1, sk5: 2 }, tier: "t1", group: "Day", leaveAllowance: 21 } as any; }
      if (w === 58) S.people.find(p => p.id === "p6")!.left = true;
      // 1:1s thin out in the weeks when people are away.
      for (const [i, p] of crew.entries()) if (r(w, i) > .22) { const k = S.sessions.filter(s => s.pid === p.id && s.done).length, tpl = k < 5 ? `person-${k + 1}` : w % 13 === 7 ? "person-4" : "person-w"; if (on(1 + i % 4) <= now) S.sessions.push({ id: id("y"), tpl: meeting(tpl) ? tpl : "person-w", pid: p.id, date: on(1 + i % 4), done: true, answers: {}, notes: r(w, i + 9) > .8 ? { "1": ["Asked for more project work.", "Wants fewer night weeks.", "Happy with the new handover.", "Needs a decision on training."][(w + i) % 4] } : {}, asked: [] }); }
      if (w % 2) S.sessions.push({ id: id("y"), tpl: "manager-w", pid: "", date: on(2), done: true, answers: {}, notes: {}, asked: [] }); S.sessions.push({ id: id("y"), tpl: "team-w", pid: "", date: on(0), done: true, answers: {}, notes: {}, asked: [] });
      const dip = w > 46 && w < 56 ? 1 : 0, year = w / 52; for (const [k, v] of [["r1", 86 + 5 * (1 - Math.exp(-year * 2)) - dip * 7], ["r2", 6.8 - 2.2 * (1 - Math.exp(-year * 1.5)) + dip], ["r3", 91 + 1.5 * Math.min(1, year) - dip * 3], ["r4", 18 - 6 * (1 - Math.exp(-year)) + dip * 9], ["r5", 13.6 - .6 * year + dip * .4]] as [string, number][]) S.kpis.find(x => x.id === k)!.reads.push({ id: add(d, -1), v: Math.round((v + (r(w, v | 0) - .5) * v * .035) * 10) / 10 });
      if (w === 50) S.kpis.find(k => k.id === "r1")!.target = 92; if (w === 76) S.kpis.find(k => k.id === "r4")!.target = 15;
      crew.forEach((p, i) => { const m = P[p.id] as any; if (w % 2 === i % 2) (m.checks ??= []).push({ id: id("yc"), date: on(1), energy: r(w, i) > (dip ? .35 : .74) ? "Heavy" : "Balanced", fatigue: "Some", pulse: {} }); if (r(w, i + 3) > .88) (m.impact ??= []).push({ id: id("yi"), date: on(3), title: WINS[(w + i) % WINS.length], result: "", category: frame(S).impactCats[0], source: "Manager observation" }); if (r(w, i + 5) > .9) (m.feedback ??= []).push({ id: id("yf"), date: on(2), type: "Praise", behavior: "Explained the delay before the customer asked", impact: "No complaint" });
        if (w % 11 === i) { const k = "sk" + (1 + (w * 3 + i) % 14); m.skills[k] = Math.min(4, (Number(m.skills[k]) || 0) + 1); } if (wk === 11) { const per = period(S); m.scorecard = [...(m.scorecard ?? []).filter((x: Rec) => x.period !== per), ...[91, 88, 60, 4.5, 4.3, 3, 94, 3, 1].map((a, k) => ({ id: id("ys"), period: per, metric: "m" + (k + 1), actual: Math.round((a + (r(w + i, k) - .45) * a * .12) * 10) / 10, baseline: false }))]; }
        if (wk === 3 + i && w % 3) into(S, "time").entries.push({ id: id("yl"), eid: p.id, type: "annual", from: on(0), to: on(3), half: "", hours: "", night: "", status: "Approved", note: "", comp: "" }); });
      const open = S.promises.find(p => !p.done); if (open) open.done = r(w, 2) > .2 ? open.due < d ? open.due : d : add(open.due, 4) < now ? add(open.due, 4) : d; S.promises.push({ id: id("yp"), text: ["Send the training dates", "Ask about the weekend allowance", "Share the draft plan", "Fix the access request"][w % 4], by: w % 3 ? "me" : "them", who: crew[w % crew.length].id, due: add(d, 5), done: "" });
      if (w % 7 === 0) into(S, "lead").wins.push({ id: id("yw"), date: on(2), title: BIG[(w / 7) % BIG.length | 0], impact: "", who: "Whole team", inc: "Yes" });
      if (wk === 6) into(S, "team").pulses.push({ id: id("yu"), date: on(2), n: 6, q1: 5 + r(w, 1), q2: 5.5, q3: 6, q4: 4.6 + r(w, 4), q5: 5.9, q6: 6.1, q7: 5.5 });
      if (w % 1 === 0 && r(w, 8) > .2) (M.wrapups ??= []).push({ id: "w-" + ws, weekOf: ws, done: true, doneAt: on(4), kudos: "", oncall: "", priority: "", signal: "" } as any);
      for (const g of S.goals) if (g.status !== "Done") { const part = Math.min(1, gap(g.start, d) / Math.max(1, gap(g.start, g.due)) * (.8 + r(g.id.length + g.title.length, 1) * .5)); for (const k of g.krs) k.now = Math.round((k.from + (k.target - k.from) * part) * 10) / 10; }
      const plan = chapters(S); if (gap(S.start, d) > 88) for (const g of S.goals) if ((g.id === "g1" || g.id === "g2") && !g.status) g.status = "Done";
      if (wk === 1 && plan.includes(q.a) && gap(S.start, d) > 90) { const k = S.goals.length * 2; for (const j of [0, 1]) { const g = GOALS[(k + j) % GOALS.length]; S.goals.push({ id: id("yg"), title: g[0], start: on(0), due: q.z, krs: [{ id: id("yk"), name: g[1], from: g[2], now: g[2], target: g[3], unit: g[4] }] }); } (M.rounds![q.a] ??= {}).focus = ["Every shift hands over the same way, every time", "Fewer repeat cases, so people have time to think", "More than one person for every critical skill", "Get ready for the busy season without overtime"][(w / 13 | 0) % 4]; }
      if (w === 46) S.goals.push({ id: "ygy", title: "Support that customers would recommend", start: on(0), due: add(from(S, "year", add(d, 200)).z, 0), krs: [{ id: "yky", name: "Customers who would recommend us", from: 41, now: 41, target: 60, unit: "%" }] });
      if (wk === 12 && plan.includes(q.a)) { const o = M.rounds![q.a] ??= {}; Object.assign(o, { closed: d, well: "The goals were clear from week two\nFewer repeat cases than in any quarter before", hard: dip ? "Two people away at once, and replies slowed down" : "The tool change took longer than planned", next: "Plan leave before the busy weeks" }); for (const g of S.goals) if (g.due <= add(q.z, 3) && g.status !== "Done") g.status = "Done"; for (const k of S.kpis) (k.hist ??= []).push({ p: period(S), v: k.reads.at(-1)!.v, d }); }
      if (wk === 11 && plan.includes(q.a)) { const o = M.rounds![q.a] ??= {}; o.work = Object.fromEntries(["aims", "grow", "ask", "drill", "risks", "qbr", "carry", "pulse", "me", "hours", "yearly", "next"].map(b => [b, { done: true, date: d }])); }
      trace(S, was);
    });
  }
  S.dates = {}; const cur = (S.more!.rounds![from(S, "quarter", now).a] ??= {}); cur.work = { ...cur.work }; if (S.more?.year) for (const y of Object.values(S.more.year)) y.done = true; else S.more!.year = {};
  for (const k of ["discovery", "weekly", "readme", "matrix", "backups", "drills", "day90", "effaudit", "nextyear", "idps", "pulse", "mypulse", "midcal", "pairing", "preaudit", "annual360", "appraisals", "friction"]) S.more!.year![k] = { done: true, date: "", note: "" };
  seen.add(S); return S;
}

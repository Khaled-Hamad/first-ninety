// The results of one period, worked out once and used by the page, the documents and the workbook, so all three always agree.
import { add, asOf, full, today } from "./dates";
import { closed, was } from "./hist";
import { against, from, labels, nameOf, shift, type Against, type Range } from "./period";
import { kind, lead, mate, mean, frame, period, score, tier, time, usedDays, voices, type Mate, type Rec } from "./more";
import { fmt, krPart, meeting, reads, team, toneOf, type Goal, type Kpi, type Person, type State, type Tone } from "./model";
import { krAt, last, slice } from "./slice";

export type KpiRes = { k: Kpi; start: number | null; end: number | null; avg: number | null; n: number; tone: Tone; change: number | null; better: boolean | null };
export type GoalRes = { g: Goal; from: number | null; to: number | null; done: string };
export type PersonRes = { p: Person; m: Mate; held: number; dates: string[]; checks: number; heavy: number; wins: Rec[]; ok: number; scored: number; card: Rec[]; leave: number; away: number; kept: number; fb: number; skills: { name: string; from: number | null; to: number }[]; level: { from: string; to: string } | null; grow: Rec[] };
export type Fact = { id: string; l: string; v: number | null; of?: number; unit?: string; better?: "higher" | "lower" };
export type Results = { r: Range; name: string; S: State; T: State; who: string; kpis: KpiRes[]; goals: GoalRes[]; people: PersonRes[]; facts: Fact[]; gaps: string[]; any: boolean; running: boolean; ahead: boolean };

const part = (S: State, g: Goal, d: string): number | null => { const l = g.krs.map(k => { const v = krAt(S, g, k, d); return v === undefined ? null : krPart({ ...k, now: v }); }); return l.length && l.every(x => x != null) ? mean(l as number[]) : null; };
export const owedIn = (T: State, r: Range) => T.promises.filter(p => p.due && p.due >= r.a && p.due <= last(r));
// The first day anything was written down.
export const since = (S: State) => [S.start, ...S.kpis.flatMap(k => k.reads.map(x => x.id)), ...S.sessions.map(s => s.date)].filter(Boolean).sort()[0];

const memo = new WeakMap<State, Map<string, Results>>();
export function results(S: State, r: Range, who = ""): Results {
  let m = memo.get(S); if (!m) memo.set(S, m = new Map()); const key = r.a + r.z + who + today(), hit = m.get(key); if (hit) return hit; const x = work(S, r, who); m.set(key, x); return x;
}
function work(S: State, r: Range, who: string): Results {
  const T = slice(S, r), end = last(r), f = frame(S), gaps: string[] = [], n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`, ahead = r.a > today(), mine = (x?: string) => !who || x === who;
  const kpis = who ? [] : T.kpis.map((k): KpiRes => { const l = reads(k), before = reads(S.kpis.find(q => q.id === k.id)!).filter(x => x.id < r.a).at(-1), start = l.length ? before?.v ?? (l.length > 1 ? l[0].v : null) : null, e = l.at(-1)?.v ?? null, change = start == null || e == null ? null : +(e - start).toFixed(4); return { k, start, end: e, avg: l.length ? mean(l.map(x => x.v)) : null, n: l.length, tone: toneOf(k), change, better: change ? (change > 0) === (k.better === "higher") : null }; });
  const goals = who ? [] : S.goals.filter(g => T.goals.some(x => x.id === g.id) || (g.start <= r.z && g.due >= r.a)).map((g): GoalRes => { const c = closed(S, "goal:" + g.id); return { g: T.goals.find(x => x.id === g.id) ?? g, from: g.start >= r.a ? 0 : part(S, g, add(r.a, -1)), to: part(S, g, end), done: g.status === "Done" && c >= r.a && c <= r.z ? c : "" }; });
  const people = asOf(end, () => team(T).filter(p => mine(p.id)).sort((a, b) => a.name.localeCompare(b.name)).map((p): PersonRes => {
    const m = mate(T, p.id), ses = T.sessions.filter(s => s.done && s.pid === p.id), card = labels(S, r).flatMap(per => score(T, p.id, per).filter(x => x.v != null).map(x => ({ id: per + x.x.id, per, name: x.x.name, unit: x.x.unit, v: x.v, target: x.target, tone: x.tone, comment: x.e?.comment ?? "" }))), real = card.filter(x => x.tone !== "base" && x.tone !== "none"), ent = time(T).entries.filter(e => e.eid === p.id && e.status === "Approved");
    const skills = f.skills.flatMap(k => { const to = was(S, `skill:${p.id}:${k.id}`, end), from = was(S, `skill:${p.id}:${k.id}`, add(r.a, -1)); return to !== undefined && from !== undefined && from !== to ? [{ name: k.name, from: Number(from), to: Number(to) }] : []; }), a = was(S, "tier:" + p.id, add(r.a, -1)), b = was(S, "tier:" + p.id, end);
    return { p, m, held: ses.length, dates: ses.map(s => s.date).sort(), checks: m.checks.length, heavy: m.checks.filter(c => c.energy === "Heavy").length, wins: [...m.impact].sort((x, y) => String(x.date).localeCompare(y.date)), ok: real.filter(x => x.tone === "good").length, scored: real.length, card, leave: ent.filter(e => kind(e.type).bal).reduce((s, e) => s + usedDays(S, e), 0), away: ent.filter(e => kind(e.type).k === "leave" && !kind(e.type).bal).reduce((s, e) => s + usedDays(S, e), 0), kept: T.promises.filter(q => q.who === p.id && q.done).length, fb: m.feedback.length, skills, level: a && b && a !== b ? { from: tier(S, String(a))?.name ?? "", to: tier(S, String(b))?.name ?? "" } : null, grow: m.idp.goals };
  }));
  const owed = owedIn(T, r).filter(p => mine(p.who)), kept = owed.filter(p => p.done && p.done <= p.due).length, sum = (k: (p: PersonRes) => number) => people.reduce((a, p) => a + k(p), 0), checks = sum(p => p.checks), scored = sum(p => p.scored), L = lead(T), W = kpis.filter(k => k.tone !== "none"), weeks = (T.more?.wrapups ?? []).filter(w => w.done).length;
  const facts: Fact[] = [...(who ? [] : [{ id: "kpi", l: "KPIs on target", v: W.length ? W.filter(k => k.tone === "good").length : null, of: W.length, better: "higher" as const }]), { id: "held", l: "1:1s held", v: sum(p => p.held), better: "higher" }, { id: "wins", l: "results written down", v: sum(p => p.wins.length) + (who ? 0 : L.wins.filter(w => w.title).length), better: "higher" },
    { id: "kept", l: "promises kept on time", v: owed.length ? kept / owed.length * 100 : null, unit: "%", better: "higher" }, { id: "score", l: "scorecard results on target", v: scored ? sum(p => p.ok) / scored * 100 : null, unit: "%", better: "higher" }, { id: "heavy", l: "check-ins with a heavy load", v: checks ? sum(p => p.heavy) / checks * 100 : null, unit: "%", better: "lower" },
    ...(who ? [{ id: "fb", l: "times you gave feedback", v: sum(p => p.fb), better: "higher" as const }] : [{ id: "goals", l: "goals finished", v: goals.filter(g => g.done).length, better: "higher" as const }]), { id: "leave", l: "days of annual and casual leave", v: sum(p => p.leave) }, ...(who ? [] : [{ id: "wrap", l: "weeks wrapped up", v: weeks }])];
  // What can't be placed in time is said, never guessed.
  if (!ahead) {
    const none = kpis.filter(k => !k.n); if (none.length) gaps.push(`No numbers in this period for ${none.map(k => k.k.name).join(", ")}.`);
    const g = goals.filter(x => x.to == null); if (g.length) gaps.push(`How far these goals were on ${full(end)} was not recorded: ${g.map(x => x.g.title).join(", ")}.`);
    const u = lead(S).wins.filter(w => w.title && !w.date).length; if (!who && u) gaps.push(`${n(u, "achievement has", "achievements have")} no date, so ${u === 1 ? "it is" : "they are"} left out.`);
    const i = S.people.filter(p => mine(p.id)).flatMap(p => mate(S, p.id).impact.filter(x => !x.date)).length; if (i) gaps.push(`${n(i, "result", "results")} of your people ${i === 1 ? "has" : "have"} no date and ${i === 1 ? "is" : "are"} left out.`);
    const x = [...lead(S).risks.map(q => "risk:" + q.id), ...lead(S).asks.map(q => "ask:" + q.id)].filter(k => { const h = S.more?.hist?.item?.[k]; return h && !h.o && !h.c; }).length; if (!who && x && r.z < today()) gaps.push(`${n(x, "risk or decision was", "risks and decisions were")} written down before the site kept dates for them, so they only show in periods that reach today.`);
    const odd = scored && labels(S, r).filter(l => { const q = quarterOf(S, l, r); return q.a < r.a || q.z > r.z; }); if (odd && odd.length) gaps.push(`Scorecards are kept by quarter, so the whole of ${odd.join(" and ")} is shown.`);
    const q = people.filter(p => !p.held); if (people.length && q.length) gaps.push(`No 1:1 in this period with ${q.map(p => p.p.name).join(", ")}.`);
  }
  const any = kpis.some(k => k.n) || goals.some(g => g.to != null) || T.sessions.length > 0 || facts.some(x => x.id !== "kpi" && x.id !== "goals" && !!x.v) || (T.more?.exec ?? []).length > 0;
  return { r, name: nameOf(S, r), S, T, who, kpis, goals, people, facts, gaps, any: any && !ahead, running: r.a <= today() && r.z > today(), ahead };
}
const quarterOf = (S: State, l: string, r: Range) => { let q = from(S, "quarter", r.a); while (period(S, q.a) !== l && q.a <= r.z) q = shift(S, q, 1); return q; };
// The same facts for the earlier period, or null when nothing had been written down yet.
export function compared(S: State, r: Range, how: Against, who = ""): { name: string; x: Results } | null { const b = against(S, r, how); if (!b || b.r.z < since(S)) return null; return { name: b.name, x: results(S, b.r, who) }; }
export const show = (f: Fact) => f.v == null ? "–" : f.of ? `${f.v} of ${f.of}` : fmt(Math.round(f.v * 10) / 10, f.unit);
export const size = (f: Fact) => f.v == null ? null : f.of ? f.v / f.of * 100 : f.v;
export function delta(f: Fact, b?: Fact): { t: string; good: boolean | null } | null { const x = size(f), y = b ? size(b) : null; if (x == null || y == null) return null; const d = Math.round((x - y) * 10) / 10; return { t: d === 0 ? "the same" : `${d > 0 ? "up" : "down"} ${Math.abs(d).toLocaleString("en")}${f.unit === "%" || f.of ? " points" : ""}`, good: d === 0 || !f.better ? null : (d > 0) === (f.better === "higher") }; }
export const held = (x: Results) => x.T.sessions.filter(s => s.done && (!x.who || s.pid === x.who)).sort((a, b) => a.date.localeCompare(b.date)).map(s => ({ s, name: meeting(s.tpl)?.name ?? "Meeting", with: s.pid ? x.S.people.find(p => p.id === s.pid)?.name ?? "" : meeting(s.tpl)?.track === "team" ? "The team" : x.S.me.boss || "Your manager" }));
export const rounds = (x: Results) => x.people.flatMap(p => p.m.cycles.filter(c => (c.responses ?? []).length).map(c => ({ p: p.p, c, l: voices(x.S, c, "eng") })));

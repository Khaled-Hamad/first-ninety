// The records as they were in one period: only what is dated inside it, and every overwritten value as it stood on its last day.
// Everything that reads the records, from a chart to a Word file, can work on this copy without knowing about periods.
import { add, today } from "./dates";
import { closed, opened, was } from "./hist";
import { endOf, mate, type Entry, type More, type Rec } from "./more";
import { labels, type Range } from "./period";
import { reads, type Goal, type Kr, type State } from "./model";

export const last = (r: Range) => r.z < today() ? r.z : today();
// A goal's result on a date, from its own history or the KPI it follows. undefined when it was never recorded.
export function krAt(S: State, g: Goal, k: Kr, d: string): number | undefined {
  if (d >= today()) return k.now; if (d < g.start) return k.from; const h = was(S, "kr:" + k.id, d); if (h !== undefined) return Number(h);
  const q = k.kpi && S.kpis.find(x => x.id === k.kpi), v = q ? reads(q).filter(x => x.id <= d).at(-1)?.v : undefined; return v ?? (d <= add(g.start, 1) ? k.from : undefined);
}
export const aimAt = (S: State, id: string, now: number | null, d: string) => d >= today() ? now : (was(S, "aim:" + id, d) as number | undefined) ?? now;
// Open at some time in the period. Without dates it is taken as open now, so it only belongs to a period that reaches today.
export function during(S: State, k: string, shut: boolean, r: Range, born = ""): boolean {
  const o = opened(S, k) || born, c = closed(S, k); if (o && o > r.z) return false; if (shut) return !!c && c >= r.a; return !!o || r.z >= today();
}
export function slice(S: State, r: Range): State {
  const { a, z } = r, t = today(), end = last(r), now = z >= t, on = (d: unknown) => !!d && String(d) >= a && String(d) <= z, by = (k = "date") => (x: Rec) => on(x[k]), per = new Set(labels(S, r));
  const sessions = S.sessions.filter(s => on(s.date)), m = S.more, seen = new Set(sessions.map(s => s.pid));
  const people = S.people.filter(p => seen.has(p.id) || p.added <= z || (p.start && p.start <= z)).map(p => { if (!p.left) return p; const c = closed(S, "left:" + p.id); return c ? c >= a ? { ...p, left: false } : p : seen.has(p.id) ? { ...p, left: false } : p; });
  const kpis = S.kpis.map(k => ({ ...k, target: aimAt(S, k.id, k.target, end), reads: k.reads.filter(x => on(x.id)) }));
  const goals = S.goals.filter(g => g.start <= z && (g.status === "Done" ? !closed(S, "goal:" + g.id) ? g.due >= a : closed(S, "goal:" + g.id) >= a : true)).map(g => {
    const done = g.status === "Done" && (closed(S, "goal:" + g.id) || g.due) <= end; return { ...g, status: done || g.status !== "Done" ? now || done ? g.status : "" : "", krs: g.krs.flatMap(k => { const v = krAt(S, g, k, end); return v === undefined ? [] : [{ ...k, now: v }]; }) }; }).filter(g => g.krs.length || now);
  const promises = S.promises.filter(p => p.done ? on(p.done) || (on(p.due) && p.done > z) : on(p.due) || (!p.due ? now : p.due < a && during(S, "promise:" + p.id, false, r, p.due))).map(p => p.done > z ? { ...p, done: "" } : p);
  const clip = (e: Entry): Entry[] => { const f = e.from < a ? a : e.from, to = endOf(e) > z ? z : endOf(e); return e.from && f <= to ? [{ ...e, from: f, to }] : []; };
  let more: More | undefined; if (m) {
    const ppl = Object.fromEntries(people.filter(p => m.people?.[p.id]).map(p => { const x = mate(S, p.id), sk = Object.fromEntries(Object.entries(x.skills).flatMap(([k, v]) => { const w = now ? v : was(S, `skill:${p.id}:${k}`, end); return w === undefined ? [] : [[k, Number(w)]]; }));
      return [p.id, { ...m.people![p.id], skills: sk, tier: now ? x.tier : was(S, "tier:" + p.id, end) ?? x.tier, scorecard: x.scorecard.filter(c => per.has(c.period)), impact: x.impact.filter(by()), checks: x.checks.filter(by()), feedback: x.feedback.filter(by()), rubrics: x.rubrics.filter(by()), reviews: x.reviews.filter(by()), cycles: x.cycles.filter(by("opened")),
        blockers: x.blockers.filter(b => on(b.date) || during(S, "block:" + b.id, b.status === "Cleared", r, b.date)).map(b => b.status === "Cleared" && closed(S, "block:" + b.id) > z ? { ...b, status: "Open" } : b),
        idp: { ...x.idp, goals: x.idp.goals.filter(g => during(S, "grow:" + g.id, g.status === "Done" || Number(g.progress) >= 100, r)).map(g => { const v = now ? g.progress : was(S, "idp:" + g.id, end); return now ? g : { ...g, progress: v ?? 0, status: Number(v) >= 100 || (closed(S, "grow:" + g.id) && closed(S, "grow:" + g.id) <= end) ? "Done" : "In progress" }; }), certs: x.idp.certs.filter(c => c.done ? on(c.done) : now || (c.due && c.due >= a)), stretch: x.idp.stretch.filter(c => !c.start ? now : c.start <= z && (!c.end || c.end >= a)) },
        priv: x.priv.log ? { ...x.priv, log: x.priv.log.filter(by()) } : x.priv }]; }));
    const L = m.lead, back = (k: string, l: Rec[] | undefined, shut: (x: Rec) => boolean, open: string) => (l ?? []).filter(x => during(S, k + x.id, shut(x), r)).map(x => shut(x) && closed(S, k + x.id) > z ? { ...x, status: open } : x);
    more = { ...m, people: ppl as More["people"], upward: m.upward?.filter(by()), exec: m.exec?.filter(by()), self360: m.self360?.filter(by("opened")), wrapups: m.wrapups?.filter(w => w.weekOf <= z && add(w.weekOf, 6) >= a),
      ...(m.time ? { time: { ...m.time, entries: m.time.entries?.flatMap(clip) ?? [], holidays: m.time.holidays?.filter(by()) ?? [] } } : {}), ...(m.team ? { team: { ...m.team, ...(m.team.pulses ? { pulses: m.team.pulses.filter(by()) } : {}) } } : {}),
      ...(L ? { lead: { ...L, wins: L.wins?.filter(by()) ?? [], risks: back("risk:", L.risks, x => x.status === "Closed", "Open"), asks: back("ask:", L.asks, x => x.status === "Agreed" || x.status === "Declined", "Pending"), priorities: back("prio:", L.priorities, x => x.status === "Done", "In progress"), deliverables: L.deliverables ?? [] } } : {}) };
  }
  return { ...S, people, sessions, promises, kpis, goals, ...(more ? { more } : {}) };
}
// Without a chosen period, a leadership pack is about now: goals finished months ago and numbers older than a year would only bury it.
export function recent(S: State): State {
  const t = today(), old = (g: Goal) => (g.status === "Done" || g.status === "Paused") && (closed(S, "goal:" + g.id) || g.due) < add(t, -100), y = add(t, -370), goals = S.goals.filter(g => !old(g)), kpis = S.kpis.map(k => { const l = k.reads.filter(x => x.id >= y); return l.length && l.length < k.reads.length ? { ...k, reads: l } : k; });
  return goals.length === S.goals.length && kpis.every((k, i) => k === S.kpis[i]) ? S : { ...S, goals, kpis };
}

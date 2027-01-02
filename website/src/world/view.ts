// What the world needs to know from the records: numbers, ids and colours. No names and no notes go into it.
import { MEETINGS, dayOf, goalPart, lastMet, latest, next, team, toneOf, weekStart, type State, type Tone, type Track } from "../lib/model";
import { add, gap, today } from "../lib/dates";
import { after90, beats } from "../lib/rounds";
import { from } from "../lib/period";
import { hue } from "../ui/kit";

export type Pin = { id: string; day: number; track: Track; state: 0 | 1 | 2; t: string; s: string; h: string };
export type Look = { day: number; past: number; me: boolean; pins: Pin[]; people: { id: string; hue: number; held: number; ok: boolean; late: boolean }[]; kpis: { id: string; ratio: number; tone: Tone }[]; goals: { id: string; p: number }[]; promises: { id: string; mine: boolean; late: boolean }[] };
/** Day 1 to 90, or how far the quarter is when the first 90 days are over, always on a mountain of 90 layers. */
export function height90(S: State) { if (!after90(S)) return Math.max(0, dayOf(S)); const q = from(S, "quarter"); return Math.max(1, Math.round((gap(q.a, today()) + 1) / (gap(q.a, q.z) + 1) * 90)); }
export function pins(S: State): Pin[] {
  const all = team(S);
  if (after90(S)) { const q = from(S, "quarter"), n = gap(q.a, q.z) + 1; return beats(S, q).filter(b => b.due >= q.a && b.due <= q.z).map(b => ({ id: b.id, day: Math.max(1, Math.min(89, Math.round((gap(q.a, b.due) + 1) / n * 90))), track: "manager" as Track, state: b.done ? 2 : 0, t: b.t, s: b.due, h: "#plan/" + q.a })); }
  return MEETINGS.filter(m => m.day).map(m => { const done = S.sessions.filter(s => s.done && s.tpl === m.id), full = m.track === "person" ? all.length > 0 && all.every(p => done.some(s => s.pid === p.id)) : done.length > 0; return { id: m.id, day: m.day!, track: m.track, state: full ? 2 : done.length ? 1 : 0, t: m.name, s: add(S.start, m.day! - 1), h: "#" + (m.track === "person" ? "people" : full ? "session-" + done[0].id : "meet-" + m.track) }; });
}
export function look(S: State): Look {
  const t = today(), week = weekStart(S), q = after90(S) ? Math.max(1, Math.floor((dayOf(S) - 1) / 91)) : 0;
  return {
    day: height90(S), past: Math.min(7, q), me: true, pins: pins(S),
    people: team(S).slice(0, 40).map(p => { const ok = (lastMet(S, p.id) ?? "") >= week; return { id: p.id, hue: hue(p.id), held: S.sessions.filter(s => s.done && s.pid === p.id).length, ok, late: !ok && next(S, "person", p.id).date < t }; }),
    // How close to the target: 1 is on it. For numbers that should be low, less is taller.
    kpis: S.kpis.slice(0, 9).map(k => { const v = latest(k), g = k.target; return { id: k.id, tone: toneOf(k), ratio: v == null || g == null ? .1 : k.better === "higher" ? g === 0 ? 1 : v / g : v <= 0 ? 1.3 : g / v }; }),
    goals: S.goals.slice(0, 6).map(g => ({ id: g.id, p: goalPart(g) })), promises: S.promises.filter(p => !p.done).slice(0, 24).map(p => ({ id: p.id, mine: p.by === "me", late: !!p.due && p.due < t }))
  };
}

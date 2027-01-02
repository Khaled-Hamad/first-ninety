import content from "../content.json";
import { add, date, gap, today } from "./dates";
import { GUIDES } from "./guides";
import { duties } from "./rounds";
import type { More } from "./more";

export type Track = "manager" | "person" | "team";
export type Meeting = { id: string; track: Track; day: number | null; name: string; goal: string; total: number; segs: { m: number; t: string; p: string[]; tip?: string }[] };
export type Person = { id: string; name: string; role: string; start: string; kind: string; added: string; left?: boolean };
export type Session = { id: string; tpl: string; pid: string; date: string; done: boolean; answers: Record<string, string>; notes: Record<string, string>; asked: string[]; extra?: { id: string; seg: number; q: string }[] };
export type Promise_ = { id: string; text: string; by: "me" | "them"; who: string; due: string; done: string };
export type Kpi = { id: string; name: string; unit: string; target: number | null; better: "higher" | "lower"; reads: { id: string; v: number }[]; cat?: string; owner?: string; def?: string; pillar?: string; src?: string; hist?: { p: string; v: number; d: string }[] };
export type Kr = { id: string; name: string; from: number; now: number; target: number; unit: string; kpi?: string; owner?: string; due?: string };
export type Goal = { id: string; title: string; start: string; due: string; krs: Kr[]; pillar?: string; owner?: string; conf?: string; status?: string };
export type KeyPerson = { id: string; name: string; role: string; status: "meet" | "booked" | "met"; date: string; note: string };
export type Change = { done?: boolean; text?: string; day?: number; line?: string; own?: boolean; gone?: boolean; note?: string; f?: Record<string, string>; steps?: Record<string, boolean>; todo?: { id: string; text: string; done: boolean }[] };
export type State = {
  v: 1; start: string; weekend: "fri" | "sat"; me: { name: string; role: string; team: string; boss: string };
  role: { does: string; not: string; also: string; success: string; decide: string; unclear: string; team: boolean };
  people: Person[]; sessions: Session[]; promises: Promise_[]; work: Record<string, Change>; dates: Record<string, string>;
  keys: KeyPerson[]; asks: { id: string; text: string }[]; heard: { id: string; q: string; who: string; text: string }[];
  kpis: Kpi[]; goals: Goal[]; prefs: { lock: number; away?: number; theme: "auto" | "light" | "dark"; accent?: string; dense?: boolean; slim?: boolean; toured?: boolean; city?: string };
  more?: More;
};
export const uid = () => crypto.randomUUID().slice(0, 13);
export const blank = (name: string, start: string, weekend: "fri" | "sat"): State => ({ v: 1, start, weekend, me: { name, role: "", team: "", boss: "" }, role: { does: "", not: "", also: "", success: "", decide: "", unclear: "", team: false }, people: [], sessions: [], promises: [], work: {}, dates: {}, keys: [], asks: [], heard: [], kpis: [], goals: [], prefs: { lock: 15, theme: "auto" } });

// A talk outside the series. It is added here because the list of planned meetings comes from the current app.
const CHECK: Meeting = { id: "person-check", track: "person", day: null, name: "Quick check-in", goal: "A short talk outside the usual 1:1s, about one thing.", total: 15, segs: [{ m: 15, t: "What is on their mind", p: ["What would you like to talk about?", "What would help most right now?", "What happens next, and who does it?"] }] };
export const MEETINGS = [...content.MEETINGS as Meeting[], CHECK];
export const meeting = (id: string) => MEETINGS.find(m => m.id === id)!;
export const STAGES = content.STAGES, LINES = content.LINES as unknown as Record<string, [string, string]>, PHASES = content.PHASES;
export const SITUATIONS = content.SITUATIONS as unknown as Record<string, [string, string]>;
export const WORDING = content.WORDING as unknown as { g: string; items: [string, string][] }[];
export const QUESTIONS = (content.QUESTIONS as unknown as [string, string[]][]).map(([g, q], i) => ({ g, qs: q.map((text, k) => ({ id: `q${i}-${k}`, text })) }));
export const TRACKS: Record<Track, string> = { manager: "Your manager", person: "Direct reports", team: "The whole team" };

/* time */
export const dayOf = (S: State, d = today()) => gap(S.start, d) + 1;
export function workday(S: State, d: string) { const off = S.weekend === "fri" ? [5, 6] : [6, 0]; while (off.includes(date(d).getDay())) d = add(d, 1); return d; }
export const onDay = (S: State, n: number) => workday(S, add(S.start, n - 1));
export const weekStart = (S: State, d = today()) => add(d, -((date(d).getDay() - (S.weekend === "fri" ? 0 : 1) + 7) % 7));
export const team = (S: State) => S.people.filter(p => !p.left);

/* the work plan: starting tasks plus what was changed */
export type Task = { id: string; stage: string; line: string; day: number; text: string; done: boolean; note: string; own?: boolean; due: string };
export function tasks(S: State): Task[] {
  const first = (content.TASKS as { id: string; stage: string; line: string; day: number; text: string }[]).map(t => ({ ...t, ...S.work[t.id] }));
  const own = Object.entries(S.work).filter(([, v]) => v.own).map(([id, v]) => ({ id, stage: "", line: v.line ?? "learn", day: v.day ?? 1, text: v.text ?? "", ...v }));
  return [...first, ...own].filter(t => !(t as Change).gone).map(t => ({ ...t, stage: stageOf(t.day), done: !!(t as Change).done || (t.id === "r1" && roleParts(S).every(p => p.done)), note: (t as Change).note ?? "", due: t.day < 1 ? add(S.start, -1) : onDay(S, t.day) }))
    .sort((a, b) => a.day - b.day);
}
export function steps(S: State, id: string) { const w = S.work[id], n = GUIDES[id]?.steps.length ?? 0, own = w?.todo ?? []; return { all: n + own.length, done: Array.from({ length: n }, (_, i) => !!w?.steps?.[i]).filter(Boolean).length + own.filter(x => x.done).length }; }
export const stageOf = (day: number) => day < 1 ? "pre" : (STAGES.find(s => s.day >= day) ?? STAGES.at(-1)!).id;

/* meetings: the next one in each series, suggested from the plan until a date is chosen */
export type Next = { key: string; tpl: Meeting; pid: string; date: string; set: boolean };
export function next(S: State, track: Track, pid = ""): Next {
  const held = S.sessions.filter(s => s.done && s.pid === pid && s.tpl !== CHECK.id && meeting(s.tpl)?.track === track), key = track + (pid ? "-" + pid : "");
  const list = MEETINGS.filter(m => m.track === track && m.day), last = held.map(s => s.date).sort().at(-1), person = S.people.find(p => p.id === pid);
  // Someone who joins after the first weeks gets the same series, counted from the day they came. Starters nobody held are let go a month after the 90 days.
  const from = person && person.added > add(S.start, 14) ? person.added : S.start, tpl = today() > add(from, 120) && last ? null : list.find(m => !held.some(s => s.tpl === m.id)) ?? null;
  const weekly = MEETINGS.find(m => m.track === track && !m.day)!, set = S.dates[key];
  // Key meetings far ahead leave room for the regular weekly one.
  const plan = tpl && workday(S, add(from, tpl.day! - 1)), again = last && workday(S, add(last, 7)), use = tpl && (!again || plan! <= add(again, 2)) ? tpl : weekly;
  let at = use === tpl ? plan! : again!;
  if (person && !held.length && at < person.added) at = workday(S, add(person.added, 2));
  return { key, tpl: use, pid, date: set ?? at, set: !!set };
}
export const upcoming = (S: State) => [next(S, "manager"), next(S, "team"), ...team(S).map(p => next(S, "person", p.id))].sort((a, b) => a.date.localeCompare(b.date));
export const withWhom = (S: State, tpl: Meeting, pid: string) => tpl.track === "manager" ? S.me.boss || "Your manager" : tpl.track === "team" ? "The whole team" : S.people.find(p => p.id === pid)?.name ?? "Someone who left";
export const lastMet = (S: State, pid: string) => S.sessions.filter(s => s.done && s.pid === pid).map(s => s.date).sort().at(-1);

/* the role, found out from day 1 */
export function roleParts(S: State) {
  const r = S.role, f = (x: string) => !!x.trim();
  return [
    { id: "job", t: "Your job and responsibilities", done: f(S.me.role) && f(r.does) }, { id: "boss", t: "Who you report to", done: f(S.me.boss) },
    { id: "team", t: "Who reports to you", done: r.team }, { id: "expect", t: "What is expected of you", done: f(r.success) && f(r.decide) }];
}

/* numbers */
export type Tone = "good" | "watch" | "bad" | "none";
export const TONE: Record<Tone, string> = { good: "On target", watch: "Just short", bad: "Off target", none: "No result yet" };
export const reads = (k: Kpi) => [...k.reads].sort((a, b) => a.id.localeCompare(b.id));
export const latest = (k: Kpi) => reads(k).at(-1)?.v ?? null;
export function toneOf(k: Kpi): Tone {
  const v = latest(k), t = k.target; if (v == null || t == null) return "none";
  if (k.better === "higher" ? v >= t : v <= t) return "good";
  const off = t === 0 ? Infinity : Math.abs(v - t) / Math.abs(t); return off <= .1 ? "watch" : "bad";
}
export const fmt = (v: number | null, unit = "") => v == null ? "–" : /^[$€£]$/.test(unit) ? unit + v.toLocaleString("en") : v.toLocaleString("en", { maximumFractionDigits: 2 }) + (unit === "%" ? "%" : unit ? " " + unit : "");
export const krPart = (k: Kr) => k.target === k.from ? (k.now >= k.target ? 1 : 0) : Math.max(0, Math.min(1, (k.now - k.from) / (k.target - k.from)));
export const goalPart = (g: Goal) => g.krs.length ? g.krs.reduce((a, k) => a + krPart(k), 0) / g.krs.length : 0;
export const goalTime = (g: Goal) => Math.max(0, Math.min(1, gap(g.start, today()) / Math.max(1, gap(g.start, g.due))));

// For reminders: how many things fall on each of the next 60 days. Only these numbers leave the page unsealed.
export function dueCounts(S: State) {
  const out: Record<string, number> = {}, from = today(), to = add(from, 60), put = (d: string) => { if (d >= from && d <= to) out[d] = (out[d] ?? 0) + 1; };
  (S.more?.rounds?.first?.closed ? [] : tasks(S).filter(t => !t.done)).forEach(t => put(t.due)); duties(S).forEach(t => put(t.due)); upcoming(S).forEach(n => put(n.date)); S.promises.filter(p => !p.done && p.by === "me" && p.due).forEach(p => put(p.due)); return out;
}

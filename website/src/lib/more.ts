// The team records beyond the first 90 days: skills, leave, growth, reviews, leadership. Field names are those of the current app, so its records come across unchanged.
import M from "../more.json";
import { add, date, gap, iso, today } from "./dates";
import type { Hist } from "./hist";
import { goalPart, goalTime, team, uid, type Person, type State } from "./model";

export type Rec = { id: string; [k: string]: any };
export type Opt = string | { v: string | number; l: string };
export type Spec = { k: string; l?: string; t: string; o?: Opt[] | string; w?: number; req?: boolean; help?: string; ph?: string; rows?: number; add?: string; bank?: string; draft?: string; cols?: Spec[] };
export type Part = { title: string; help?: string; fields: Spec[] };
export type Tier = { id: string; name: string; rubric: { id: string; text: string }[] };
export type Metric = { id: string; name: string; unit: string; better: "higher" | "lower"; target: number | null; tiers: Record<string, number>; desc: string };
export type Lens = { id: string; name: string; dims: string[] };
export type Frame = { framework: string; terms: { person: string; level: string }; periodMode: string; fyStart: number; fyNaming: string; spofLevel: number; spofMin: number; tiers: Tier[]; metrics: Metric[]; skills: { id: string; name: string; cat: string }[]; qbank: Record<string, string[]>; perspectives: { eng: Lens[]; mgr: Lens[] }; fbPrompts: { keep: string; change: string }; pulseLabel: string } & Record<"values" | "impactCircles" | "impactCats" | "competencies" | "pulseDims" | "ratingScale" | "corePriorities", string[]>;
export type Entry = { id: string; eid: string; type: string; from: string; to: string; half: string; hours: string; night: string; status: string; note: string; comp: string };
export type Holiday = { id: string; date: string; name: string; loc: string };
export type Rules = { preset: string; workDays: string; dayHours: number | ""; weekMax: number | ""; breakHours: number | ""; spanMax: number | ""; presenceMax: number | ""; restAfter: number | ""; otDay: number | ""; otNight: number | ""; restDay: string; holiday: string; annualFirst: number | ""; annual: number | ""; annualLong: number | ""; casual: number | ""; minTake: number | ""; basis: string; cover: { day: string; group: string; perDay: number; weeks: number; from: string } } & Record<string, any>;
export type Mate = Rec & { skills: Record<string, number>; idp: { goals: Rec[]; certs: Rec[]; stretch: Rec[]; finalized: string; reviewed: string; notes: string }; scorecard: Rec[]; impact: Rec[]; cycles: Rec[]; reviews: Rec[]; priorities: Rec[]; checks: Rec[]; blockers: Rec[]; feedback: Rec[]; rubrics: Rec[]; know: Record<string, any>; priv: Record<string, any> };
export type Lead = { strategy: Record<string, string>; pillars: Rec[]; priorities: Rec[]; wins: Rec[]; risks: Rec[]; asks: Rec[]; deliverables: Rec[]; summary: { bluf: string; messages: string }; pack: { aud: string; title: string; period: string; sections: string[] } };
export type Brand = { name: string; primary: string; accent: string; head: string; body: string; footer: string; logo: string } & Partial<{ accent2: string; accents: string[]; logoW: number; logoH: number; logoSrc: string; src: Record<string, any>; usePptx: boolean; useDocx: boolean }>;
// One quarter's plan, kept under the date it starts on. "first" holds the first 90 days.
export type Round = Partial<{ focus: string; well: string; hard: string; next: string; closed: string; work: Record<string, { done?: boolean; date?: string; note?: string; steps?: Record<string, boolean> }>; own: Rec[] }>;
export type More = Partial<{ hist: Hist; rounds: Record<string, Round>; frame: Frame; people: Record<string, Partial<Mate>>; spof: Record<string, Record<string, string>>; org: string; title: string; snap: string; upward: Rec[]; topics: Record<string, Rec[]>; slots: Record<string, { time: string; to: string; mins: number }>; exec: Rec[]; self360: Rec[]; wrapups: Rec[]; roadmap: Rec[]; readme: Record<string, string>; year: Record<string, { done: boolean; date: string; note: string }>; time: { entries: Entry[]; holidays: Holiday[]; minStaff: Record<string, string>; rules?: Rules }; lead: Partial<Lead>; team: Record<string, any>; first: Record<string, any>; brand: Brand }>;

const copy = <T,>(x: T): T => structuredClone(x), E: any[] = [];
// Reading never changes the records. Parts that don't exist yet read as empty, and edit() below creates them.
const LISTS = ["scorecard", "impact", "cycles", "reviews", "priorities", "checks", "blockers", "feedback", "rubrics"] as const;
export function mate(S: State, pid: string): Mate { const p = S.more?.people?.[pid] ?? {}; return { id: pid, ...Object.fromEntries(LISTS.map(k => [k, E])), ...p, skills: p.skills ?? {}, know: p.know ?? {}, priv: p.priv ?? {}, idp: { goals: E, certs: E, stretch: E, finalized: "", reviewed: "", notes: "", ...p.idp } } as unknown as Mate; }
export const LEAD0: Lead = { strategy: {}, pillars: [], priorities: [], wins: [], risks: [], asks: [], deliverables: [], summary: { bluf: "", messages: "" }, pack: { aud: "manager", title: "", period: "", sections: M.LD_AUD_SECTIONS.manager } };
export const lead = (S: State): Lead => ({ ...LEAD0, ...S.more?.lead });
export const time = (S: State) => ({ entries: (S.more?.time?.entries ?? E) as Entry[], holidays: (S.more?.time?.holidays ?? E) as Holiday[], minStaff: S.more?.time?.minStaff ?? {} });
export const spof = (S: State, id: string): Record<string, string> => S.more?.spof?.[id] ?? {};
/* writing: a path into the records, created on the way */
export function into(s: State, ...path: string[]): any { let x: any = s.more ??= {}; for (const k of path) x = x[k] ??= k === "" ? [] : {}; return x; }
export function rows(s: State, ...path: string[]): any[] { const k = path.pop()!, x = into(s, ...path); return x[k] ??= []; }
export const put = (o: any, k: string, v: unknown) => { const p = k.split("/"), last = p.pop()!; for (const q of p) o = o[q] ??= {}; if (v === "" || v === null || v === undefined) delete o[last]; else o[last] = v; };
export const peek = (o: any, k: string) => k.split("/").reduce((a, q) => a?.[q], o);
export function forget(s: State, pid: string) {
  const m = s.more; if (!m) return; if (m.people) delete m.people[pid]; if (m.time) m.time.entries = (m.time.entries ?? []).filter(e => e.eid !== pid);
  for (const x of Object.values(m.spof ?? {})) for (const k of ["primary", "backup"]) if (x[k] === pid) x[k] = "";
  for (const w of m.wrapups ?? []) if (w.hygiene) w.hygiene = w.hygiene.filter((h: Rec) => h.eng !== pid); if (m.first?.joiners) { m.first.joiners = m.first.joiners.filter((j: Rec) => j.eid !== pid); for (const j of m.first.joiners) if (j.buddy === pid) j.buddy = ""; }
}

/* levels, skills and measures */
export const PRESETS = M.PRESETS as unknown as Record<string, any>;
export function preset(id: string): Frame {
  const P = PRESETS[id], G = M.GENERIC as any, pick = (k: string) => copy(P[k] ?? G[k]), tiers: Tier[] = P.tiers.map((t: any, i: number) => ({ id: `t${i + 1}`, name: t[0], rubric: t[1].map((text: string, j: number) => ({ id: `t${i + 1}c${j + 1}`, text })) }));
  return { framework: id, terms: copy(P.terms), ...P.calendar, spofLevel: 2, spofMin: 2, tiers, metrics: P.metrics.map((m: any, i: number) => ({ id: `m${i + 1}`, name: m[0], unit: m[1], better: m[2], target: m[3], tiers: Object.fromEntries((m[4] ?? []).slice(0, tiers.length).map((v: number, k: number) => [tiers[k].id, v])), desc: m[5] ?? "" })),
    skills: P.skills.map((k: string[], i: number) => ({ id: `sk${i + 1}`, name: k[0], cat: k[1] })), qbank: Object.fromEntries(M.QBANK_TYPES.map(t => [t.id, copy(P.qbank?.[t.id] ?? G[t.id])])),
    ...Object.fromEntries(["perspectives", "fbPrompts", "values", "impactCircles", "impactCats", "competencies", "pulseDims", "pulseLabel", "ratingScale", "corePriorities"].map(k => [k, pick(k)])) } as Frame;
}
const general = preset("general");
export const chosen = (S: State) => !!S.more?.frame;
export const frame = (S: State): Frame => S.more?.frame ? { ...general, ...S.more.frame } : { ...general, skills: [], tiers: [], metrics: [] };
export const tier = (S: State, id?: string) => frame(S).tiers.find(t => t.id === id);

/* periods: calendar quarters, or the organisation's own year */
export function period(S: State, d = today()) {
  const f = frame(S), x = date(d), y = x.getFullYear(), m = x.getMonth(); if (f.periodMode === "calendar") return `Q${Math.floor(m / 3) + 1} ${y}`;
  const st = (f.fyStart || 7) - 1, late = m >= st, fy = (f.fyNaming === "start" ? (late ? y : y - 1) : late && st > 0 ? y + 1 : y); return `FY${String(fy).slice(2)} Q${Math.floor(((m - st + 12) % 12) / 3) + 1}`;
}
export function quarter(S: State, d = today()) { const x = date(d), st = frame(S).periodMode === "calendar" ? 0 : (frame(S).fyStart || 7) - 1, into = ((x.getMonth() - st + 12) % 12) % 3, a = new Date(x.getFullYear(), x.getMonth() - into, 1); return { start: iso(a), end: iso(new Date(a.getFullYear(), a.getMonth() + 3, 0)) }; }

/* skills */
export const level = (S: State, pid: string, sk: string) => mate(S, pid).skills[sk] ?? null;
export function cover(S: State, sk: string) { const f = frame(S), l = team(S), who = l.filter(p => (level(S, p.id, sk) ?? -1) >= f.spofLevel), rated = l.some(p => level(S, p.id, sk) != null); return { who, rated, thin: rated && who.length < Math.min(f.spofMin, Math.max(1, l.length)) }; }
export const thin = (S: State) => frame(S).skills.filter(k => cover(S, k.id).thin);
export const rated = (S: State) => { const l = team(S), k = frame(S).skills, n = l.length * k.length; return n ? l.reduce((a, p) => a + k.filter(x => level(S, p.id, x.id) != null).length, 0) / n : 0; };

/* growth */
const num = (x: unknown) => x === "" || x == null || !Number.isFinite(Number(x)) ? null : Number(x);
export const mean = (l: number[]) => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
export const goalDone = (g: Rec) => num(g.progress) ?? (g.status === "Done" ? 100 : 0);
export const idpDone = (m: Mate) => mean(m.idp.goals.filter(g => g.title).map(goalDone));
export function score(S: State, pid: string, per = period(S)) {
  const m = mate(S, pid), lv = m.tier as string;
  return frame(S).metrics.map(x => { const e = m.scorecard.find(s => s.period === per && s.metric === x.id), target = num(e?.target) ?? x.tiers?.[lv] ?? num(x.target), v = num(e?.actual); return { x, e, target, v, tone: e?.baseline ? "base" as const : scoreTone(x, v, target) }; });
}
export function scoreTone(m: { better: string }, v: number | null, t: number | null): "good" | "watch" | "bad" | "none" { if (v == null || t == null) return "none" as const; if (m.better === "lower") return v <= t ? "good" : v <= t * 1.25 + .5 ? "watch" : "bad"; return v >= t ? "good" : v >= t * .9 ? "watch" : "bad"; }
export const periods = (S: State) => [...new Set([period(S), ...team(S).flatMap(p => mate(S, p.id).scorecard.filter(x => num(x.actual) != null).map(x => x.period as string))])];
export function voices(S: State, c: Rec, who: "eng" | "mgr") { return frame(S).perspectives[who].flatMap(p => p.dims.map(d => { const v = (c.responses ?? []).filter((r: Rec) => r.persp === p.id).map((r: Rec) => num(r.ratings?.[d])).filter((x: number | null) => x != null) as number[]; return { lens: p.name, dim: d, n: v.length, avg: mean(v) }; })).filter(x => x.n); }
export const latest = <T extends Rec>(l: T[], k = "date"): T | undefined => [...l].sort((a, b) => String(b[k] ?? "").localeCompare(String(a[k] ?? "")))[0];
export function readiness(m: Mate) { return latest([...m.rubrics, ...m.reviews].filter(x => x.readiness))?.readiness as string ?? ""; }
export const pulse = (c?: Rec) => { const v = Object.values(c?.pulse ?? {}).map(Number).filter(n => n >= 1 && n <= 5); return v.length ? Math.round(mean(v.map(n => (n - 1) * 25))!) : null; };

/* time: who is in, who is away */
export const TYPES = M.WFM_TYPES as { id: string; l: string; k: string; c: string; bal?: boolean }[];
export const kind = (id: string) => TYPES.find(t => t.id === id) ?? TYPES[0];
const COVER = { day: "", group: "", perDay: 1, weeks: 8, from: "" };
export const rulesOf = (id: string) => ({ preset: id, privateSick: "Show as Away", ...copy((M.WFM_PRESETS as any)[id]), cover: { ...COVER } }) as Rules;
const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ""; } };
export function rules(S: State): Rules { const r = S.more?.time?.rules; if (r) return { ...rulesOf(r.preset === "egypt" ? "egypt" : "custom"), ...r, cover: { ...COVER, ...r.cover } }; const d = rulesOf(zone() === "Africa/Cairo" ? "egypt" : "custom"); d.workDays = S.weekend === "fri" ? "0,1,2,3,4" : "1,2,3,4,5"; return d; }
const days = (s: string) => s.split(",").filter(Boolean).map(Number);
export const patternOf = (S: State, pid: string) => days(mate(S, pid).workDays || rules(S).workDays);
export const endOf = (e: Entry) => e.to && e.to >= e.from ? e.to : e.from;
export const live = (e: Entry) => !!e.from && e.status !== "Declined" && e.status !== "Cancelled";
export const span = (a: string, b: string) => { const out: string[] = []; for (let d = a; d <= b && out.length < 400; d = add(d, 1)) out.push(d); return out; };
export function holiday(S: State, d: string, pid?: string) { return time(S).holidays.find(h => { if (h.date !== d) return false; const l = (h.loc ?? "").toLowerCase().split(/[,;]/).map(x => x.trim()).filter(Boolean); if (!l.length) return true; const at = pid ? String(mate(S, pid).location ?? "").toLowerCase() : ""; return !!at && l.some(x => at.includes(x)); }); }
export const worksOn = (S: State, pid: string, d: string) => patternOf(S, pid).includes(date(d).getDay());
export function usedDays(S: State, e: Entry) { const l = span(e.from, endOf(e)); if (kind(e.type).k === "duty") return l.length; const n = l.filter(d => worksOn(S, e.eid, d) && !holiday(S, d, e.eid)).length; return e.half && l.length === 1 ? Math.min(.5, n) : n; }
export type Cell = { code: string; c: string; here: number; wait: boolean; oncall: boolean; tip: string; e?: Entry; off: boolean };
export function cell(S: State, pid: string, d: string, hide = false): Cell {
  const l = time(S).entries.filter(e => e.eid === pid && live(e) && d >= e.from && d <= endOf(e)), away = l.find(e => kind(e.type).k === "leave"), duty = l.find(e => e.type === "restday" || e.type === "holiday"), oc = l.find(e => e.type === "oncall"), ot = l.find(e => e.type === "overtime"), works = worksOn(S, pid, d), hol = holiday(S, d, pid);
  const e = away ?? duty ?? (hol || !works ? oc : ot ?? oc), name = (x: Entry) => hide && x.type === "sick" ? "Away" : kind(x.type).l, tip = [hol && "Public holiday: " + hol.name, !works && !hol && "Weekly rest", ...l.map(x => name(x) + (x.half ? x.half === "AM" ? ", morning" : ", afternoon" : "") + (x.hours ? `, ${x.hours} h` : "") + (x.status === "Requested" ? ", waiting for you" : ""))].filter(Boolean).join(". ") || "Working";
  const base = { wait: e?.status === "Requested", oncall: !!oc, tip, e, off: !works || !!hol };
  if (away) return { ...base, code: hide && away.type === "sick" ? "away" : away.type, c: (hide && away.type === "sick" ? "–" : kind(away.type).c) + (away.half ? "½" : ""), here: works && !hol && away.half ? .5 : 0 };
  if (duty) return { ...base, code: duty.type, c: kind(duty.type).c, here: 1 };
  if (hol) return { ...base, code: oc ? "oncall" : "ph", c: oc ? "OC" : "", here: 0 };
  if (!works) return { ...base, code: oc ? "oncall" : "rest", c: oc ? "OC" : "", here: 0 };
  return { ...base, code: ot ? "overtime" : oc ? "oncall" : "in", c: ot ? "+" + (ot.hours || "") : oc ? "OC" : "", here: 1 };
}
export const groups = (S: State) => [...new Set(team(S).map(p => String(mate(S, p.id).group ?? "").trim()).filter(Boolean))].sort();
export const inGroup = (S: State, g: string) => team(S).filter(p => String(mate(S, p.id).group ?? "").trim() === g);
export function staffing(S: State, d: string) { const teamDay = days(rules(S).workDays).includes(date(d).getDay()) && !holiday(S, d); return ["", ...groups(S)].map(g => { const l = g ? inGroup(S, g) : team(S), min = num(time(S).minStaff[g || "__all"]), n = l.reduce((a, p) => a + cell(S, p.id, d).here, 0); return { g, n, min, low: teamDay && min != null && n < min }; }); }
export function balance(S: State, pid: string, year = today().slice(0, 4)) {
  const m = mate(S, pid), p = S.people.find(x => x.id === pid), R = rules(S), start = p?.start ?? "", yrs = start ? gap(start, today()) / 365.25 : null, own = num(m.leaveAllowance);
  const base = own ?? (yrs != null && yrs < 1 && num(R.annualFirst) != null ? num(R.annualFirst)! : yrs != null && yrs >= 10 && num(R.annualLong) != null ? num(R.annualLong)! : num(R.annual) ?? 0), total = base + (year === today().slice(0, 4) ? num(m.leaveCarry) ?? 0 : 0);
  const b = { total, taken: 0, booked: 0, waiting: 0, sick: 0, left: 0, why: own != null ? "set for this person" : base === num(R.annualFirst) && yrs != null && yrs < 1 ? "first year" : yrs != null && yrs >= 10 ? "ten years or more" : "standard" };
  for (const e of time(S).entries) { const k = kind(e.type); if (e.eid !== pid || !live(e) || k.k !== "leave") continue; for (const d of span(e.from, endOf(e))) { if (d.slice(0, 4) !== year || !worksOn(S, pid, d) || holiday(S, d, pid)) continue; const n = e.half && e.from === endOf(e) ? .5 : 1; if (k.bal) b[e.status === "Requested" ? "waiting" : d <= today() ? "taken" : "booked"] += n; else if (e.type === "sick" && e.status !== "Requested") b.sick += n; } }
  b.left = b.total - b.taken - b.booked; return b;
}
export function duty(S: State, pid: string, a: string, z: string) { const o = { oncall: 0, hours: 0, rest: 0 }; for (const e of time(S).entries) { if (e.eid !== pid || !live(e) || e.status === "Requested") continue; const n = span(e.from, endOf(e)).filter(d => d >= a && d <= z).length; if (!n) continue; if (e.type === "oncall") o.oncall += n; if (e.type === "overtime") o.hours += num(e.hours) ?? 0; if (e.type === "restday" || e.type === "holiday") o.rest += n; } return o; }
// What the working-time rules would flag, from a month back to four weeks ahead.
export type Check = { pid: string; d: string; bad: boolean; t: string };
export function checks(S: State, a = add(today(), -30), z = add(today(), 27)): Check[] {
  const R = rules(S), out: Check[] = [], t = today(), D = num(R.dayHours) ?? 8, max = num(R.presenceMax), after = num(R.restAfter), week = num(R.weekMax), at = (d: string) => date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  for (const p of team(S)) {
    const mine = time(S).entries.filter(e => e.eid === p.id && live(e) && e.status !== "Requested");
    for (const e of mine) { if (endOf(e) < a || e.from > z) continue;
      if (e.type === "restday" && !e.comp) for (const d of span(e.from, endOf(e))) { const by = add(d, 13); if (!mine.some(y => y.type === "subst" && y.from > d && y.from <= by)) out.push({ pid: p.id, d, bad: by < t, t: `Worked a rest day on ${at(d)} with no substitute day yet, due by ${at(by)}` }); }
      if (e.type === "holiday" && !e.comp) out.push({ pid: p.id, d: e.from, bad: false, t: `Worked the public holiday on ${at(e.from)}. Record extra pay or a day off` });
      if (e.type === "overtime" && max != null) { const h = D + (num(R.breakHours) ?? 0) + (num(e.hours) ?? 0); if (h > max) out.push({ pid: p.id, d: e.from, bad: true, t: `${h} hours at work on ${at(e.from)}, over the limit of ${max}` }); } }
    const on = (d: string) => { const c = cell(S, p.id, d); return c.here > 0 && !(c.wait && c.code !== "in"); };
    if (after != null) { let run = 0, from = ""; for (const d of span(add(a, -14), z)) { if (on(d)) { if (!run++) from = d; } else run = 0; if (run === after + 1 && d >= a) out.push({ pid: p.id, d, bad: true, t: `More than ${after} days in a row from ${at(from)}` }); } }
    if (week != null) for (let w = add(a, -((date(a).getDay() - (S.weekend === "fri" ? 0 : 1) + 7) % 7)); w <= z; w = add(w, 7)) { const e = add(w, 6), h = span(w, e).reduce((n, d) => n + (on(d) ? D * cell(S, p.id, d).here : 0), 0) + mine.filter(x => x.type === "overtime" && x.from >= w && x.from <= e).reduce((n, x) => n + (num(x.hours) ?? 0), 0); if (h > week) out.push({ pid: p.id, d: w, bad: false, t: `${Math.round(h)} hours in the week of ${at(w)}, ${Math.round(h - week)} over the normal ${week}` }); }
  }
  const load = team(S).map(p => ({ p, n: duty(S, p.id, add(t, -89), t).oncall })), avg = mean(load.map(x => x.n)) ?? 0; for (const x of load) if (x.n >= 3 && x.n > avg * 1.5) out.push({ pid: x.p.id, d: t, bad: false, t: `${x.n} on-call days in 90. The team average is ${Math.round(avg * 10) / 10}` });
  return out.sort((x, y) => +y.bad - +x.bad || x.d.localeCompare(y.d));
}
// What a new entry would mean, shown before it is added.
export function effect(S: State, e: Entry): { bad: boolean; t: string[] } {
  const k = kind(e.type), out: string[] = []; let bad = false; if (!e.eid || !e.from) return { bad, t: out }; const end = endOf(e), others = time(S).entries.filter(x => x.id !== e.id && live(x)), name = (id: string) => S.people.find(p => p.id === id)?.name.split(" ")[0] ?? "";
  if (k.k === "leave") { const n = usedDays(S, e); out.push(`Uses ${n} working ${n === 1 ? "day" : "days"}`); if (k.bal) { const was = time(S).entries.find(x => x.id === e.id), left = balance(S, e.eid).left + (was && kind(was.type).bal && was.status !== "Requested" && live(was) ? usedDays(S, was) : 0) - n; out.push(left < 0 ? `${-left} over the allowance` : `${left} left afterwards`); bad ||= left < 0; }
    if (others.some(x => x.eid === e.eid && kind(x.type).k === "leave" && x.from <= end && endOf(x) >= e.from)) { out.push("Overlaps leave already recorded"); bad = true; }
    const g = String(mate(S, e.eid).group ?? "").trim(), l = [...new Set(others.filter(x => x.eid !== e.eid && kind(x.type).k === "leave" && x.from <= end && endOf(x) >= e.from && (!g || String(mate(S, x.eid).group ?? "").trim() === g)).map(x => name(x.eid)))].filter(Boolean); if (l.length) out.push("Also away: " + l.join(", "));
    const T = { ...S, more: { ...S.more, time: { ...time(S), rules: S.more?.time?.rules, entries: [...others, { ...e, status: "Approved" }] } } } as State, low = span(e.from, end).filter(d => staffing(T, d).some(x => x.low)); if (low.length) { out.push(`Leaves ${low.length} ${low.length === 1 ? "day" : "days"} below the minimum`); bad = true; } }
  if (e.type === "restday") out.push("Plan a substitute rest day in the following week", rules(S).restDay); if (e.type === "holiday") out.push(rules(S).holiday);
  if (e.type === "overtime") { const R = rules(S), h = num(e.hours) ?? 0, n = num(e.night) ?? 0, pay = (h - n) * (1 + (num(R.otDay) ?? 0) / 100) + n * (1 + (num(R.otNight) ?? 0) / 100); out.push(`Paid as ${Math.round(pay * 10) / 10} hours`); const at = (num(R.dayHours) ?? 8) + (num(R.breakHours) ?? 0) + h; if (num(R.presenceMax) != null && at > num(R.presenceMax)!) { out.push(`${at} hours at work that day, over the limit of ${R.presenceMax}`); bad = true; } }
  return { bad, t: out.filter(Boolean) };
}
/* weekend cover: whoever has covered least goes next, and nobody covers two weeks running */
export function rota(S: State) {
  const R = rules(S), C = R.cover, day = C.day === "" ? (S.weekend === "fri" ? 6 : 0) : Number(C.day), pool = C.group ? inGroup(S, C.group) : team(S), t = today(); let d = C.from > t ? C.from : t; while (date(d).getDay() !== day) d = add(d, 1);
  const n = new Map(pool.map(p => [p.id, time(S).entries.filter(e => e.eid === p.id && live(e) && (e.type === "restday" || e.type === "holiday") && e.from >= add(t, -182)).length])); let prev: string[] = []; const taken: Record<string, number> = {};
  return Array.from({ length: Math.max(1, Math.min(26, C.weeks)) }, (_, i) => { const at = add(d, i * 7), on = pool.filter(p => cell(S, p.id, at).here > 0), need = Math.max(0, C.perDay - on.length);
    const pick = pool.filter(p => !on.includes(p) && !prev.includes(p.id) && ["rest", "ph", "oncall"].includes(cell(S, p.id, at).code)).sort((a, b) => n.get(a.id)! - n.get(b.id)! || a.name.localeCompare(b.name)).slice(0, need).map(p => { n.set(p.id, n.get(p.id)! + 1);
      const sub = span(add(at, 1), add(at, 7)).filter(x => cell(S, p.id, x).code === "in").map(x => ({ x, n: pool.reduce((a, q) => a + cell(S, q.id, x).here, 0) - (taken[x] ?? 0) })).sort((a, b) => b.n - a.n)[0]?.x ?? ""; if (sub) taken[sub] = (taken[sub] ?? 0) + 1; return { p, sub, hol: !!holiday(S, at, p.id) }; });
    prev = pick.map(x => x.p.id); return { d: at, on, pick, short: need - pick.length }; });
}
export function ics(name: string, events: { uid: string; from: string; to: string; t: string; note?: string; busy?: boolean }[]) {
  const q = (s: string) => s.replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\r?\n/g, "\\n"), fold = (l: string) => { const out: string[] = []; let cur = "", n = 0; for (const c of l) { const k = new TextEncoder().encode(c).length; if (n + k > 74) { out.push(cur); cur = ""; n = 0; } cur += c; n += k; } return [...out, cur].join("\r\n "); }, now = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Manager360//EN", "X-WR-CALNAME:" + q(name), ...events.flatMap(e => ["BEGIN:VEVENT", `UID:${e.uid}@manager360`, "DTSTAMP:" + now, "DTSTART;VALUE=DATE:" + e.from.replaceAll("-", ""), "DTEND;VALUE=DATE:" + add(e.to, 1).replaceAll("-", ""), "SUMMARY:" + q(e.t), ...(e.note ? ["DESCRIPTION:" + q(e.note)] : []), "TRANSP:" + (e.busy ? "OPAQUE" : "TRANSPARENT"), "END:VEVENT"]), "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
export function teamCalendar(S: State, only?: string) { const a = add(today(), -31), ids = new Set(only ? [only] : team(S).map(p => p.id)), name = (id: string) => S.people.find(p => p.id === id)?.name ?? "";
  return ics(only ? name(only) : "Team leave and cover", [...time(S).entries.filter(e => ids.has(e.eid) && e.status === "Approved" && e.from && endOf(e) >= a && e.type !== "overtime").map(e => ({ uid: e.id, from: e.from, to: endOf(e), t: `${name(e.eid)}: ${e.type === "sick" && rules(S).privateSick !== "Show as sick leave" ? "Away" : kind(e.type).l}`, busy: !!only })), ...time(S).holidays.filter(h => h.date >= a && (!only || holiday(S, h.date, only))).map(h => ({ uid: "h" + h.id, from: h.date, to: h.date, t: "Public holiday: " + h.name }))]); }

/* leadership */
const N = { Low: 1, Medium: 2, High: 3 } as Record<string, number>;
export const weight = (r: Rec) => (N[r.impact] ?? 0) * (N[r.like] ?? 0);
export const risks = (S: State) => lead(S).risks.filter(r => r.risk && r.status !== "Closed").sort((a, b) => weight(b) - weight(a));
export const asks = (S: State) => lead(S).asks.filter(a => a.ask && a.status !== "Agreed" && a.status !== "Declined");
export const wins = (S: State, all = false) => { const q = quarter(S), since = q.start < add(today(), -90) ? q.start : add(today(), -90); return lead(S).wins.filter(w => w.title && w.inc !== "No" && (all || !w.date || w.date >= since)).sort((a, b) => String(b.date ?? "").localeCompare(String(a.date ?? ""))); };
export const due = (S: State) => lead(S).deliverables.filter(d => d.name && !(d.cadence === "One-off" && ["Submitted", "Approved"].includes(d.status))).sort((a, b) => String(a.due || "9").localeCompare(String(b.due || "9")));
const addMonths = (d: string, n: number) => { const x = date(d), t = new Date(x.getFullYear(), x.getMonth() + n, 1); t.setDate(Math.min(x.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate())); return iso(t); };
export function delivered(d: Rec) { d.last = today(); d.log = [...(d.log ?? []).filter((x: Rec) => x.id !== today()), { id: today() }]; const step = ({ Monthly: 1, Quarterly: 3, "Half-yearly": 6, Annual: 12 } as Record<string, number>)[d.cadence]; if (d.cadence !== "Weekly" && !step) { d.status = "Submitted"; return; } let n = d.due || today(); do n = step ? addMonths(n, step) : add(n, 7); while (n <= today()); d.due = n; d.status = "Not started"; }
export const behind = (S: State) => S.goals.filter(g => goalPart(g) + .1 < goalTime(g));

/* the first year, checked against the records where they can tell */
export function year(S: State) {
  const l = team(S), n = l.length, m = l.map(p => mate(S, p.id)), met = (...tpl: string[]) => l.filter(p => S.sessions.some(s => s.done && s.pid === p.id && (!tpl.length || tpl.includes(s.tpl)))).length, of = (k: number, t: string, all = n) => ({ done: all > 0 && k >= all, t: all ? `${k} of ${all} ${t}` : "" }), sp = thin(S), planned = Object.values(S.more?.spof ?? {}).filter(x => x.backup), exec = (t: string, d = false) => { const e = (S.more?.exec ?? []).filter(x => x.type === t && (!d || x.delivered)); return { done: e.length > 0, t: e.length ? "Recorded" : "" }; };
  const auto: Record<string, { done: boolean; t: string }> = { discovery: of(met("person-1"), "first 1:1s held"), weekly: of(met("person-w"), "have a weekly 1:1"), readme: { done: !!S.more?.readme?.shared, t: "" }, matrix: { done: rated(S) >= .95, t: n ? `${Math.round(rated(S) * 100)}% rated` : "" }, backups: { done: rated(S) > .5 && sp.every(k => spof(S, k.id).backup), t: sp.length ? `${sp.filter(k => spof(S, k.id).backup).length} of ${sp.length} have a backup` : "" },
    idps: of(m.filter(x => x.idp.finalized).length, "plans agreed"), day90: exec("day90", true), pulse: of(m.filter(x => x.cycles.some(c => c.type === "Mid-year pulse" && c.responses?.length)).length, "have feedback"), mypulse: { done: (S.more?.self360 ?? []).some(c => c.responses?.length), t: "" }, drills: of(planned.filter(x => x.status === "Drill passed").length, "drills passed", planned.length), midcal: of(m.filter(x => x.reviews.some(r => r.type === "Mid-year calibration")).length, "calibrated"),
    pairing: { done: n > 0 && m.filter(x => x.idp.stretch.some(s => s.title && s.status !== "Planned")).length >= Math.max(1, Math.ceil(n / 3)), t: "" }, effaudit: exec("efficiency"), preaudit: of(m.filter(x => x.targetTier && x.evidenceAudit).length, "checked", m.filter(x => x.targetTier).length), annual360: of(m.filter(x => x.cycles.some(c => c.type === "Annual review" && (c.synth?.keep1 || c.synth?.c1))).length, "summed up"), appraisals: of(m.filter(x => x.reviews.some(r => r.type === "Annual review")).length, "reviews written"), nextyear: exec("nextyear") };
  return M.LIFECYCLE.map(x => { const own = S.more?.year?.[x.id], a = auto[x.id]; return { ...x, auto: !!a, done: !!own?.done || !!a?.done, by: !!own?.done, t: a?.t ?? "", due: add(S.start, x.due - 1) }; });
}
export const first = (p: Person) => p.name.split(" ")[0];
export const fresh = (x: Omit<Rec, "id">): Rec => ({ id: uid(), ...x });
export const BOOK = M;
// What the team records ask of you now, for the Today page.
export function needs(S: State) {
  const t = today(), l = team(S), name = (id: string) => l.find(p => p.id === id)?.name ?? "", by = (d: string) => d && d <= t, out: { k: string; t: string; s: string; h: string }[] = [];
  for (const e of time(S).entries) if (e.status === "Requested" && name(e.eid) && endOf(e) >= t) out.push({ k: e.id, t: `${name(e.eid)} asks for ${kind(e.type).l.toLowerCase()}`, s: "Waiting for your answer", h: "#leave" });
  for (const p of l) { const m = mate(S, p.id); for (const b of m.blockers) if (b.needsMe === "Yes" && b.status !== "Cleared") out.push({ k: b.id, t: b.text, s: `In ${p.name}'s way, needs you`, h: "#person-" + p.id }); for (const g of m.idp.goals) if (by(g.due) && g.status !== "Done") out.push({ k: g.id, t: g.title, s: `${p.name}'s goal is due`, h: `#person-${p.id}/growth` }); }
  for (const k of frame(S).skills) { const x = spof(S, k.id); if (by(x.drill) && x.backup && x.status !== "Drill passed") out.push({ k: k.id, t: `${k.name}: backup drill`, s: name(x.backup) ? `${name(x.backup)} does it alone while you watch` : "", h: "#skills" }); }
  for (const d of lead(S).deliverables) if (by(d.due) && !["Submitted", "Approved"].includes(d.status)) out.push({ k: d.id, t: d.name, s: d.due < t ? "Was due for leadership" : "Due for leadership today", h: "#lead/due" });
  return out;
}

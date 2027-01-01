// Turns a backup of the current app into this site's records. The file itself is only read.
import { blank, meeting, uid, type State } from "./model";
import { add, today } from "./dates";
import { bring } from "./legacy-more";
const str = (x: unknown) => typeof x === "string" ? x : "", num = (x: unknown) => x === null || x === "" || x === undefined || !Number.isFinite(Number(x)) ? null : Number(x), list = (x: unknown): any[] => Array.isArray(x) ? x : [];
const isDay = (x: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(str(x));
// Only the details that were filled in.
const some = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => Array.isArray(v) ? v.length : typeof v === "string" && v)) as Record<string, any>;
const NAMES: Record<string, string> = { hrs: "h", "#": "", num: "" };

export function convert({ notebook: n, workbench }: { notebook: any; workbench: any }): { state: State } {
  const me = n.prep?.me ?? {}, job = n.prep?.job ?? {}, agreed = (id: string) => str(list(n.prep?.agreements).find(a => a.id === id)?.agreed);
  const S = blank(str(me.full) || str(me.first), isDay(n.start) ? n.start : today(), n.weekend === "fri" ? "fri" : "sat");
  S.me = { name: S.me.name, role: str(me.role), team: str(me.team), boss: str(me.mgrName) };
  S.role = { does: str(job.does), not: str(job.not), also: str(job.also), success: agreed("success"), decide: agreed("decide"), unclear: str(job.unclear), team: !!job.all };
  S.people = list(n.people).filter(p => p.id && p.name).map(p => ({ id: String(p.id), name: str(p.name), role: str(p.role), start: isDay(p.start) ? p.start : "", kind: str(p.kind) || "none", added: isDay(p.added) ? p.added : S.start, ...(p.left ? { left: true } : {}) }));
  const byName = (who: unknown) => S.people.find(p => p.name === who)?.id ?? str(who);
  for (const x of list(n.sessions)) {
    const m = meeting(str(x.tpl)); if (!m || !isDay(x.date)) continue;
    const answers: Record<string, string> = {}, notes: Record<string, string> = {}, extra: string[] = [];
    for (const [i, t] of Object.entries(x.notes ?? {})) if (str(t).trim()) notes[i] = str(t);
    for (const [k, v] of Object.entries(x.answers ?? {}) as [string, any][]) {
      if (!str(v?.a).trim()) continue; const [s, q] = k.split(".").map(Number);
      // Wording that no longer matches keeps its own question next to the answer.
      if (m.segs[s]?.p[q] === v.q) answers[k] = v.a; else extra.push(`${str(v.q)}\n${v.a}`);
    }
    if (extra.length) { const end = String(m.segs.length - 1); notes[end] = [notes[end], ...extra].filter(Boolean).join("\n\n"); }
    S.sessions.push({ id: str(x.id) || uid(), tpl: m.id, pid: str(x.pid), date: x.date, done: !!x.done, answers, notes, asked: [] });
  }
  S.promises = list(n.promises).filter(p => str(p.text)).map(p => ({ id: str(p.id) || uid(), text: p.text, by: p.by === "them" ? "them" : "me", who: byName(p.who), due: isDay(p.due) ? p.due : "", done: p.done ? "yes" : "" }));
  for (const [id, v] of Object.entries(n.work ?? {}) as [string, any][]) { if (id.startsWith("x-")) continue; const { done, text, day, line, own, gone, note } = v ?? {}; S.work[id] = JSON.parse(JSON.stringify({ done, text, day, line, own, gone, note })); }
  S.keys = list(n.keys).map(k => ({ id: str(k.id) || uid(), name: str(k.name), role: str(k.role), status: ["booked", "met"].includes(k.status) ? k.status : "meet", date: isDay(k.date) ? k.date : "", note: str(k.note) }));
  S.asks = list(n.asks).map(a => ({ id: str(a.id), text: str(a.text) }));
  for (const [q, v] of Object.entries(n.learn ?? {}) as [string, any][]) for (const a of list(v?.answers)) S.heard.push({ id: str(a.id) || uid(), q, who: str(a.who), text: str(a.text) });
  const lead = find(workbench); 
  for (const k of list(lead?.kpis)) { if (!str(k.name)) continue;
    const r = new Map<string, number>(); for (const h of list(k.hist)) if (isDay(h.d) && num(h.v) != null) r.set(h.d, num(h.v)!); for (const h of list(k.reads)) if (isDay(h.d) && num(h.v) != null) r.set(h.d, num(h.v)!);
    if (!r.size && num(k.cur) != null) r.set(today(), num(k.cur)!);
    S.kpis.push({ id: str(k.id) || uid(), name: k.name, unit: NAMES[k.unit] ?? str(k.unit), target: num(k.target), better: k.better === "lower" ? "lower" : "higher", reads: [...r].map(([id, v]) => ({ id, v })), ...some({ cat: k.cat, owner: k.owner, def: k.def ?? k.desc, pillar: k.pillar, src: k.src, hist: list(k.hist).filter(h => str(h.p) && num(h.v) != null).map(h => ({ p: h.p, v: num(h.v)!, d: str(h.d) })) }) }); }
  for (const o of list(lead?.okrs)) if (str(o.title)) S.goals.push({ id: str(o.id) || uid(), title: o.title, start: isDay(o.start) ? o.start : S.start, due: isDay(o.due) ? o.due : add(S.start, 90), krs: list(o.krs).filter(r => str(r.kr) && num(r.target) != null).map(r => ({ id: str(r.id) || uid(), name: r.kr, from: num(r.base) ?? 0, now: num(r.cur) ?? num(r.base) ?? 0, target: num(r.target)!, unit: NAMES[r.unit] ?? str(r.unit), ...some({ kpi: r.kpi, owner: r.owner, due: r.due }) })), ...some({ pillar: o.pillar, owner: o.owner, conf: o.conf, status: o.status }) });
  bring(S, n, workbench); prepared(S, n); return { state: S };
}
// The preparation notes for the first 1:1s: checklists, introductions, notes about people and topics saved for a next meeting.
function prepared(S: State, n: any) {
  const p = n.prep ?? {}, M = (S.more ??= {}), F = (M.first ??= {}), full = (o: any): any => Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => v === true || str(v).trim())), put = (a: any, k: string, v: any) => { if (typeof v === "string" ? v.trim() && !a[k] : Object.keys(v ?? {}).length) a[k] = typeof v === "string" ? v : { ...v, ...a[k] }; }, who = (k: string) => k === "manager" || k === "team" ? k : "person-" + k;
  const mgr = (F.mgr ??= {}), team = (F.team ??= {}), has = (x: string) => S.people.some(q => q.id === x);
  put(mgr, "intro", str(p.intro)); put(mgr, "cover", full(p.cover)); put(team, "wwm", full(p.wwm)); put(team, "playback", full(p.playback)); put(team, "meeting", full(Object.fromEntries(Object.entries(p.team ?? {}).filter(([k]) => /^m\d/.test(k))))); put(F, "plan", full(p.plan)); put(F, "wwm", full(p.about));
  const steps = list(p.steps).filter(x => str(x.text)).map(x => ({ id: "own-" + str(x.id), phase: str(x.phase), col: str(x.col), text: str(x.text) })); if (steps.length) { F.steps = steps; for (const x of steps) if (p.plan?.[x.id.slice(4)]) (F.plan ??= {})[x.id] = true; }
  const themes = list(p.themes).filter(t => str(t.theme)).map(t => ({ id: str(t.id) || uid(), theme: str(t.theme), action: str(t.action), owner: [str(t.owner), str(t.due)].filter(Boolean).join(", "), quick: t.quick ? "Yes" : "" })); if (themes.length && !F.themes?.length) F.themes = themes;
  const agreed = list(p.agreements).filter(a => str(a.agreed).trim()).map(a => ({ id: str(a.id) || uid(), item: str(a.label), what: str(a.agreed), owner: str(a.owner), by: str(a.by) })); if (agreed.length && !F.agreements?.some((a: any) => a.what)) F.agreements = agreed;
  for (const [k, l] of Object.entries(p.topics ?? {})) { const t = list(l).filter(x => str(x.text)).map(x => ({ id: str(x.id) || uid(), text: str(x.text), done: !!x.done })); if (t.length && (k === "manager" || k === "team" || has(k))) (M.topics ??= {})[who(k)] = t; }
  for (const x of list(n.keys)) if (str(x.email).trim() && S.keys.some(k => k.id === str(x.id))) (M.slots ??= {})["key-" + str(x.id)] ??= { time: str(x.time) || "10:00", to: str(x.email), mins: 30 };
  for (const x of list(n.people)) { const id = String(x.id ?? ""); if (!has(id)) continue; const about = full(x.notes); if (Object.keys(about).length) { const m = ((M.people ??= {})[id] ??= {}) as any; m.about = { ...about, ...m.about }; } if (str(x.email).trim()) { const m = ((M.people ??= {})[id] ??= {}) as any; m.alias ||= str(x.email); }
    if (x.joiner) { let j = (F.joiners ??= []).find((j: any) => j.eid === id); if (!j) F.joiners.push(j = { id: "j-" + id, eid: id, start: isDay(x.joinDate) ? x.joinDate : "", buddy: S.people.find(q => q.name === x.buddy)?.id ?? "" }); const e = full(x.e1); if (Object.keys(e).length) (F.month ??= {})[j.id] = { ...e, ...F.month?.[j.id] }; } }
  if (str(p.me?.mgrEmail).trim()) (M.slots ??= {}).manager ??= { time: "10:00", to: str(p.me.mgrEmail), mins: 30 };
  for (const k of ["mgr", "team"]) if (!Object.keys(F[k]).length) delete F[k]; if (!Object.keys(F).length) delete M.first;
}
// The leadership records sit at different depths in different versions of the file.
function find(x: any, deep = 0): any { if (!x || typeof x !== "object" || deep > 4) return null; if (Array.isArray(x.kpis) && Array.isArray(x.okrs)) return x; for (const v of Object.values(x)) { const f = find(v, deep + 1); if (f) return f; } return null; }

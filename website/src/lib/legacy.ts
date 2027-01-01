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
  bring(S, n, workbench); return { state: S };
}
// The leadership records sit at different depths in different versions of the file.
function find(x: any, deep = 0): any { if (!x || typeof x !== "object" || deep > 4) return null; if (Array.isArray(x.kpis) && Array.isArray(x.okrs)) return x; for (const v of Object.values(x)) { const f = find(v, deep + 1); if (f) return f; } return null; }

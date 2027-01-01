// Some values are only ever overwritten: a goal's progress, a KPI's target, a skill level, a risk's status. This keeps what they were and when they changed,
// so a period can still be looked at years later. It runs after every edit and only adds to the optional `more.hist` part, so older records stay as they are.
import { add, today } from "./dates";
import type { State } from "./model";
import type { Rec } from "./more";
export type Point = { id: string; v: number | string };
export type Hist = { val: Record<string, Point[]>; item: Record<string, { o: string; c: string }> };

// Everything that is overwritten in place, with its value now.
export function values(S: State): [string, number | string][] {
  const out: [string, number | string][] = [], put = (k: string, v: unknown) => { if (v !== "" && v != null) out.push([k, v as number]); };
  for (const g of S.goals) for (const k of g.krs) put("kr:" + k.id, k.now);
  for (const k of S.kpis) put("aim:" + k.id, k.target);
  for (const [pid, m] of Object.entries(S.more?.people ?? {})) {
    for (const [sk, v] of Object.entries(m.skills ?? {})) put(`skill:${pid}:${sk}`, v);
    put("tier:" + pid, m.tier); for (const g of m.idp?.goals ?? []) put("idp:" + g.id, g.progress);
  }
  put("stage", S.more?.team?.stage); return out;
}
// Everything that is opened and closed, and whether it is closed now. own is a date of its own that says when, if it has one.
export function items(S: State): { k: string; shut: boolean; own?: string }[] {
  const L = S.more?.lead ?? {}, of = (p: string, l: Rec[] | undefined, shut: (r: Rec) => boolean, own?: (r: Rec) => string) => (l ?? []).map(r => ({ k: p + r.id, shut: shut(r), own: own?.(r) }));
  return [...of("goal:", S.goals as unknown as Rec[], g => g.status === "Done"), ...of("promise:", S.promises as unknown as Rec[], p => !!p.done, p => p.done), ...of("left:", S.people as unknown as Rec[], p => !!p.left),
    ...of("risk:", L.risks, r => r.status === "Closed"), ...of("ask:", L.asks, r => r.status === "Agreed" || r.status === "Declined"), ...of("prio:", L.priorities, r => r.status === "Done"),
    ...Object.values(S.more?.people ?? {}).flatMap(m => [...of("grow:", m.idp?.goals, g => g.status === "Done" || Number(g.progress) >= 100), ...of("block:", m.blockers, b => b.status === "Cleared")])];
}
export function trace(S: State, was?: State | null) {
  const t = today(), h = S.more?.hist, val: Hist["val"] = {}, item: Hist["item"] = {}, before = new Map(was ? values(was) : []), then = new Map((was ? items(was) : []).map(x => [x.k, x.shut]));
  for (const [k, v] of values(S)) {
    const l = h?.val?.[k] ?? [], last = l.at(-1); if (last && last.v === v) continue;
    const old = before.get(k), from = !last && old !== undefined && old !== v ? [{ id: add(t, -1), v: old }] : [];
    val[k] = [...from, ...l.filter(p => p.id !== t), { id: t, v }];
  }
  // A closed item gets the date it was closed on. One that was already closed before this was kept has no known date, and stays without one.
  for (const { k, shut, own } of items(S)) {
    const x = h?.item?.[k], o = x?.o ?? (then.has(k) ? "" : t), c = shut ? own || x?.c || (then.get(k) === false ? t : "") : "";
    if (!x || x.c !== c) item[k] = { o, c };
  }
  if (!Object.keys(val).length && !Object.keys(item).length) return;
  const m = S.more ??= {}, H = m.hist ??= { val: {}, item: {} }; Object.assign(H.val ??= {}, val); Object.assign(H.item ??= {}, item);
}
// The value on a date. undefined means nobody knows, which is not the same as zero.
export const was = (S: State, k: string, d: string): number | string | undefined => S.more?.hist?.val?.[k]?.filter(p => p.id <= d).at(-1)?.v;
export const opened = (S: State, k: string) => S.more?.hist?.item?.[k]?.o ?? "", closed = (S: State, k: string) => S.more?.hist?.item?.[k]?.c ?? "";

// Periods of time: ready ones such as last quarter, any two dates, their names, and the one to compare with.
import { add, brief, date, full, gap, iso, today } from "./dates";
import { frame, period, quarter } from "./more";
import type { State } from "./model";
export type Range = { a: string; z: string };
export type Unit = "month" | "quarter" | "half" | "year" | "";
const first = (d: string, n = 0) => { const x = date(d); return iso(new Date(x.getFullYear(), x.getMonth() + n, 1)); }, size = { month: 1, quarter: 3, half: 6, year: 12 };
export const from = (S: State, unit: Exclude<Unit, "">, d = today()): Range => {
  if (unit === "month") return { a: first(d), z: add(first(d, 1), -1) }; const q = quarter(S, d); if (unit === "quarter") return { a: q.start, z: q.end };
  const st = frame(S).periodMode === "calendar" ? 0 : (frame(S).fyStart || 7) - 1, into = (date(d).getMonth() - st + 12) % 12, a = first(d, unit === "year" ? -into : -(into % 6)); return { a, z: add(first(a, size[unit]), -1) };
};
export const unitOf = (S: State, r: Range): Unit => (["month", "quarter", "half", "year"] as const).find(u => { const x = from(S, u, r.a); return x.a === r.a && x.z === r.z; }) ?? "";
export const yearName = (S: State, d = today()) => { const p = period(S, d); return frame(S).periodMode === "calendar" ? p.split(" ")[1] : p.split(" ")[0]; };
export const nth = (S: State, d: string) => Number(/Q(\d)/.exec(period(S, d))![1]);
export const start90 = (S: State): Range => ({ a: S.start, z: add(S.start, 89) });
export function nameOf(S: State, r: Range): string {
  const u = unitOf(S, r), f = start90(S); if (u === "month") return date(r.a).toLocaleDateString("en-GB", { month: "long", year: "numeric" }); if (u === "quarter") return period(S, r.a);
  if (u === "year") return yearName(S, r.a); if (u === "half") return `${nth(S, r.a) < 3 ? "First" : "Second"} half of ${yearName(S, r.a)}`; if (r.a === f.a && r.z === f.z) return "First 90 days";
  return r.a === r.z ? full(r.a) : `${r.a.slice(0, 4) === r.z.slice(0, 4) ? date(r.a).toLocaleDateString("en-GB", { day: "numeric", month: "long" }) : full(r.a)} to ${full(r.z)}`;
}
export const dates = (r: Range) => `${full(r.a)} to ${full(r.z)}`;
// The same kind of period, n steps later. Any two dates move by their own length.
export function shift(S: State, r: Range, n: number): Range { const u = unitOf(S, r); if (u) return from(S, u, first(r.a, n * size[u])); const d = gap(r.a, r.z) + 1; return { a: add(r.a, n * d), z: add(r.z, n * d) }; }
const yearAgo = (d: string) => { const x = date(d), y = new Date(x.getFullYear() - 1, x.getMonth(), 1); y.setDate(Math.min(x.getDate(), new Date(y.getFullYear(), y.getMonth() + 1, 0).getDate())); return iso(y); };
export type Against = "prev" | "year" | "";
// A period that is still running is compared with the same number of days of the earlier one, so both are measured fairly.
export function against(S: State, r: Range, how: Against): { r: Range; name: string } | null {
  if (!how) return null; const u = unitOf(S, r), b = how === "prev" ? shift(S, r, -1) : u ? from(S, u, yearAgo(r.a)) : { a: yearAgo(r.a), z: yearAgo(r.z) }, t = today(), name = nameOf(S, b);
  if (r.a <= t && r.z > t) { const z = add(b.a, gap(r.a, t)); if (z < b.z) return { r: { a: b.a, z }, name: `the same days of ${name}` }; } return { r: b, name };
}
export type Ready = Range & { id: string; l: string };
export function ready(S: State): Ready[] {
  const t = today(), one = (id: string, l: string, r: Range) => ({ id, l, ...r }), back = (u: "month" | "quarter" | "year") => shift(S, from(S, u), -1), f = start90(S);
  return [one("month", "This month", from(S, "month")), one("last-month", "Last month", back("month")), one("quarter", "This quarter", from(S, "quarter")), one("last-quarter", "Last quarter", back("quarter")), one("year", "This year", from(S, "year")), one("last-year", "Last year", back("year")),
    one("12", "Last 12 months", { a: add(yearAgo(t), 1), z: t }), one("first", "First 90 days", f), ...(S.start < t ? [one("all", "Since you started", { a: S.start, z: t })] : [])];
}
const ok = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(date(d).getTime());
// In an address: #results/2027-01-01..2027-03-31
export const code = (r: Range) => `${r.a}..${r.z}`;
export function read(s: string): Range | null { const [a, z] = s.split(".."); return ok(a) && ok(z ?? "") && a <= z ? { a, z } : null; }
// Labels of the quarters a period touches, for records that are kept by quarter.
export function labels(S: State, r: Range): string[] { const out: string[] = []; for (let q = from(S, "quarter", r.a); q.a <= r.z && out.length < 80; q = shift(S, q, 1)) out.push(period(S, q.a)); return out; }
export const short = (r: Range) => `${brief(r.a)} to ${brief(r.z)}`;

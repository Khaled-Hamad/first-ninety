// Dates are plain local days, written YYYY-MM-DD.
const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Reports about an earlier period are worked out as if today were that period's last day.
let set = "";
export const today = () => set || iso(new Date());
export function asOf<T>(d: string, f: () => T): T { const was = set; set = d; try { return f(); } finally { set = was; } }
export const date = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const add = (s: string, n: number) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d); };
export const gap = (a: string, b: string) => Math.round((date(b).getTime() - date(a).getTime()) / 864e5);
// The year is added as soon as it isn't this one, so records from several years can't be mixed up.
const yr = (s: string) => Number(s.slice(0, 4)) === new Date().getFullYear() ? {} : { year: "numeric" as const };
export const nice = (s: string) => date(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", ...yr(s) });
export const full = (s: string) => date(s).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export const long = (s: string) => date(s).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
export const brief = (s: string) => date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...yr(s) });
// The same inside a sentence: "was due yesterday".
export const soonIn = (s: string) => { const x = soon(s); return /^(Today|Tomorrow|Yesterday)$/.test(x) ? x.toLowerCase() : x; };
export function soon(s: string) { const n = gap(today(), s); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : n > 1 && n < 7 ? date(s).toLocaleDateString("en-GB", { weekday: "long" }) : nice(s); }

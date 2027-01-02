import { useState } from "react";
import { TONE, fmt, latest, reads, toneOf, type Kpi, type Tone } from "../lib/model";
import { brief, date, nice } from "../lib/dates";
import { useWidth } from "./kit";
import { useBend } from "./motion";

// Round steps that cover the readings and the target.
export function scale(lo: number, hi: number, n = 5) { if (lo === hi) { lo -= 1; hi += 1; } const raw = (hi - lo) / n, e = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].map(x => x * e).find(x => x >= raw)!; const a = Math.floor(lo / s) * s, out: number[] = []; for (let v = a; v < hi + s * .999; v += s) out.push(+v.toFixed(10)); return out; }
// The target needs space on its good side, so that side is visible and the label fits.
function room(t: number[], k: Kpi) { const s = t[1] - t[0]; if (k.target == null) return t; if (k.better === "higher" && k.target > t.at(-1)! - s * .8) t.push(+(t.at(-1)! + s).toFixed(10)); if (k.better === "lower" && k.target < t[0] + s * .8 && t[0] - s >= Math.min(0, ...k.reads.map(r => r.v))) t.unshift(+(t[0] - s).toFixed(10)); return t; }
export function Trend({ k }: { k: Kpi }) {
  const [ref, w] = useWidth<HTMLDivElement>(), [at, setAt] = useState<number | null>(null), r = reads(k), h = w < 560 ? 260 : 360, L = 46, R = 18, T = 18, B = 30;
  const none = !r.length, vs = none ? [0, 1] : r.map(x => x.v).concat(k.target ?? []), ticks = room(scale(Math.min(...vs), Math.max(...vs)), k), lo = ticks[0], hi = ticks.at(-1)!, t0 = none ? 0 : date(r[0].id).getTime(), t1 = none ? 0 : date(r.at(-1)!.id).getTime();
  const x = (d: string) => t1 === t0 ? (L + w - R) / 2 : L + (date(d).getTime() - t0) / (t1 - t0) * (w - L - R), y = (v: number) => T + (hi - v) / (hi - lo) * (h - T - B), pts = useBend(`${k.id} ${r[0]?.id} ${r.length} ${r.at(-1)?.v}`, w ? r.map(p => [x(p.id), y(p.v)]) : []), line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(""), tip = pts.at(-1) ?? [0, 0], up = k.better === "higher", ty = k.target == null ? 0 : y(k.target);
  const seek = (e: React.PointerEvent<SVGSVGElement>) => { const mx = e.clientX - e.currentTarget.getBoundingClientRect().left; setAt(r.reduce((b, p, i) => Math.abs(x(p.id) - mx) < Math.abs(x(r[b].id) - mx) ? i : b, 0)); }, p = at == null ? null : r[at];
  if (none) return <div className="plot none" ref={ref}><p>Add the first number to start the line.</p></div>;
  return <div className="plot" ref={ref}>{w > 0 && <svg width={w} height={h} role="img" tabIndex={0} aria-label={`${k.name}: ${r.length} results, latest ${fmt(latest(k), k.unit)}. Use the arrow keys to read each one.`} onPointerMove={seek} onPointerDown={seek} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={e => { const n = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (n) { e.preventDefault(); setAt(Math.max(0, Math.min(r.length - 1, (at ?? r.length) + n))); } }}>
    <defs><linearGradient id="kp" x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--blue)" stopOpacity=".2" /><stop offset="1" stopColor="var(--blue)" stopOpacity="0" /></linearGradient></defs>
    {k.target != null && <rect className="zone" x={L} width={Math.max(0, w - L - R)} y={up ? T : ty} height={Math.max(0, up ? ty - T : h - B - ty)} />}
    {ticks.map(v => <g key={v}><line className="grid" x1={L} x2={w - R} y1={y(v)} y2={y(v)} /><text x={L - 10} y={y(v) + 4} textAnchor="end">{v.toLocaleString("en")}</text></g>)}
    <path className="area" d={`${line}L${tip[0]} ${h - B}L${pts[0]?.[0] ?? L} ${h - B}Z`} fill="url(#kp)" /><path className="line" d={line} pathLength={1} />
    {k.target != null && <><line className="aim" x1={L} x2={w - R} y1={ty} y2={ty} /><text className="aim-t" x={L + 8} y={up ? ty - 8 : ty + 18}>Target {fmt(k.target, k.unit)}</text></>}
    {p && <line className="cross" x1={x(p.id)} x2={x(p.id)} y1={T} y2={h - B} />}{!p && <circle className="ping" cx={tip[0]} cy={tip[1]} r="12" />}<circle className="end" cx={p ? x(p.id) : tip[0]} cy={p ? y(p.v) : tip[1]} r="6" />
    <text x={L} y={h - 8}>{brief(r[0].id)}</text>{r.length > 1 && <text x={w - R} y={h - 8} textAnchor="end">{brief(r.at(-1)!.id)}</text>}
  </svg>}{p && <div className="tip" style={{ left: Math.max(60, Math.min(w - 60, x(p.id))), top: y(p.v) }}><b>{fmt(p.v, k.unit)}</b><span>{nice(p.id)}</span></div>}</div>;
}
export function Spark({ k }: { k: Kpi }) { const r = reads(k); if (r.length < 2) return <span className="spark" />; const v = r.map(x => x.v), a = Math.min(...v), b = Math.max(...v), q = v.map((n, i) => [3 + i / (v.length - 1) * 90, 27 - (b === a ? .5 : (n - a) / (b - a)) * 22]); return <svg className="spark" viewBox="0 0 98 32" aria-hidden="true"><polyline pathLength={1} points={q.map(p => p.join()).join(" ")} /><circle className={"f-" + toneOf(k)} cx={q.at(-1)![0]} cy={q.at(-1)![1]} r="3.500" /></svg>; }
export function Mix({ list }: { list: Kpi[] }) { const n = (t: Tone) => list.filter(k => toneOf(k) === t).length; return <ul className="mix">{(["good", "watch", "bad", "none"] as Tone[]).filter(n).map(t => <li key={t} className={"m-" + t} style={{ flexGrow: n(t) }}><i /><span><b>{n(t)}</b> {TONE[t].toLowerCase()}</span></li>)}</ul>; }
export const Tag = ({ t }: { t: Tone }) => <span className={"tag g-" + t}><svg viewBox="0 0 12 12" aria-hidden="true">{t === "good" ? <circle cx="6" cy="6" r="5" /> : t === "watch" ? <path d="M6 .8l5.500 10.200H.5z" /> : t === "bad" ? <path d="M6 .5L11.500 6 6 11.500.5 6z" /> : <circle cx="6" cy="6" r="4" fill="none" stroke="currentColor" strokeWidth="2" />}</svg>{TONE[t]}</span>;

// 1:1s held, week by week or month by month, as bars on the dark field. The coral line is today.
import { useState } from "react";
import { useWidth } from "./kit";
import { add, brief, date, gap, iso, today } from "../lib/dates";
import { team, weekStart, type State } from "../lib/model";
import type { Range } from "../lib/period";
import { slice } from "../lib/slice";
type Dot = { d: string; t: string; done?: boolean; h?: string };
export function Weeks({ S, r, who = "", h = 170, dots = [] }: { S: State; r: Range; who?: string; h?: number; dots?: Dot[] }) {
  const [ref, w] = useWidth<HTMLDivElement>(), [at, setAt] = useState(-1), long = gap(r.a, r.z) > 200, steps: Range[] = [];
  if (long) for (let d = r.a; d <= r.z && steps.length < 120; ) { const x = date(d), n = iso(new Date(x.getFullYear(), x.getMonth() + 1, 1)); steps.push({ a: d, z: n > r.z ? r.z : add(n, -1) }); d = n; } else for (let d = weekStart(S, r.a); d <= r.z; d = add(d, 7)) steps.push({ a: d < r.a ? r.a : d, z: add(d, 6) > r.z ? r.z : add(d, 6) });
  const ses = S.sessions.filter(s => s.done && s.pid && (!who || s.pid === who) && s.date >= r.a && s.date <= r.z), n = steps.map(p => ses.filter(s => s.date >= p.a && s.date <= p.z).length), all = who ? 1 : team(slice(S, r)).length, top = Math.max(1, long ? 0 : all, ...n), pad = 2, foot = 26, head = dots.length ? 34 : 22, t = today(), N = steps.length, bw = w / N, x = (d: string) => Math.max(0, Math.min(1, gap(r.a, d) / Math.max(1, gap(r.a, r.z) + 1))) * w, y = (v: number) => h - foot - v / top * (h - foot - head), one = at >= 0 ? steps[at] : null, every = Math.ceil(64 / Math.max(1, bw));
  const lab = (p: Range) => long ? date(p.a).toLocaleDateString("en-GB", { month: "short", ...(date(p.a).getMonth() === 0 ? { year: "2-digit" } : {}) }) : brief(p.a).replace(/ \d{4}$/, "");
  return <div className="weeks" ref={ref} style={{ height: h }}>{w > 0 && <svg width={w} height={h} role="img" tabIndex={0} aria-label={`1:1s held, ${long ? "by month" : "by week"}: ${steps.map((p, i) => `${brief(p.a)} ${n[i]}`).join(", ")}`} onPointerMove={e => setAt(Math.min(N - 1, Math.max(0, Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left) / bw))))} onPointerLeave={() => setAt(-1)} onBlur={() => setAt(-1)} onKeyDown={e => { const k = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (k) { e.preventDefault(); setAt(Math.max(0, Math.min(N - 1, (at < 0 ? (k > 0 ? -1 : N) : at) + k))); } }}>
    <line className="w-base" x1={0} x2={w} y1={h - foot} y2={h - foot} />
    {steps.map((p, i) => { const b = Math.max(1, Math.min(44, bw - pad * 2)), X = i * bw + (bw - b) / 2, H = h - foot - y(n[i]), R = Math.min(4, b / 2, H); return <g key={p.a} style={{ "--i": i } as React.CSSProperties} className={p.a > t ? "w-next" : i === at ? "w-hot" : ""}>{n[i] > 0 ? <path className="w-bar" d={`M${X} ${h - foot}V${y(n[i]) + R}Q${X} ${y(n[i])} ${X + R} ${y(n[i])}H${X + b - R}Q${X + b} ${y(n[i])} ${X + b} ${y(n[i]) + R}V${h - foot}Z`} /> : <rect className="w-none" x={X} width={b} y={h - foot - 3} height={3} rx={1.5} />}{i % every === 0 && <text x={i * bw + bw / 2} y={h - 7} textAnchor="middle">{lab(p)}</text>}</g>; })}
    {dots.map((q, i) => <circle key={i} className={"w-dot" + (q.done ? " on" : "")} cx={Math.max(6, Math.min(w - 6, x(q.d)))} cy={12} r={5} />)}
    {t >= r.a && t < r.z && <line className="w-now" x1={x(t)} x2={x(t)} y1={4} y2={h - foot} />}</svg>}
    {one && <div className="c-tip" style={{ left: Math.max(90, Math.min(w - 90, at * bw + bw / 2)), top: Math.max(54, y(n[at])) }}><b>{n[at]} {n[at] === 1 ? "1:1" : "1:1s"} held</b><span>{brief(one.a)} to {brief(one.z)}</span>{dots.filter(q => q.d >= one.a && q.d <= one.z).map(q => <span key={q.t}>{q.done ? "Done: " : "Due: "}{q.t}</span>)}</div>}</div>;
}
export const WeeksKey = ({ dots }: { dots?: boolean }) => <ul className="c-key"><li className="k-bar">1:1s held</li>{dots && <li className="k-dot">Steps of the plan, filled when done</li>}</ul>;

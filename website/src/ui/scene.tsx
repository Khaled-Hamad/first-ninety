// The landscape behind the dark panels: sky, far peaks and hills, drawn to the size of the panel. The line of the 90 days is the slope in front.
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { still, useGlide } from "./motion";
import { useWidth } from "./kit";

// The same seed always gives the same mountains.
const rand = (seed: number) => () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
const n1 = (v: number) => v.toFixed(1);
// Warm in the morning and evening, clear by day, moonlit at night.
const light = (h = new Date().getHours()) => h >= 5 && h < 10 ? { glow: "#ff9a76", sun: "#ffd2a8", stars: .45 } : h >= 10 && h < 17 ? { glow: "#6fa4ff", sun: "#fff0cf", stars: .3 } : h >= 17 && h < 20 ? { glow: "#f0719a", sun: "#ffc08f", stars: .7 } : { glow: "#7f9dff", sun: "#e6edff", stars: 1 };
function peaks(w: number, h: number, seed: number, step: number, low: number, high: number) {
  const r = rand(seed), p: number[][] = [[-60, h - low * h * .6]]; let x = -60 + step * .5, up = true;
  while (x < w + 90) { const t = Math.max(0, Math.min(1, x / w)), top = low + (high - low) * (.2 + .8 * t ** 1.3); p.push([x, h - h * (up ? top * (.76 + r() * .3) : top * (.42 + r() * .16))]); x += step * (.38 + r() * .36); up = !up; }
  p.push([w + 130, h - h * high * .5]); return p;
}
const poly = (p: number[][], h: number) => `M${p.map(q => q.map(n1).join(" ")).join("L")}V${h + 30}H-60Z`;
// The sunny side of each peak.
const faces = (p: number[][], h: number) => p.slice(1, -1).flatMap((q, i) => { const a = p[i], b = p[i + 2]; return q[1] < a[1] && q[1] < b[1] ? [`M${n1(q[0])} ${n1(q[1])}L${n1(b[0])} ${n1(b[1])}L${n1(q[0] + (b[0] - q[0]) * .36)} ${n1(Math.min(h, b[1] + (b[1] - q[1]) * .5))}L${n1(q[0] - (b[0] - q[0]) * .1)} ${n1(q[1] + (b[1] - q[1]) * .62)}Z`] : []; }).join("");
function hills(w: number, h: number, seed: number, low: number, high: number) { const r = rand(seed), n = Math.max(3, Math.round(w / 260)), p = Array.from({ length: n + 2 }, (_, i) => [(i - .5) * w / n, h - h * (low + (high - low) * Math.max(0, (i - .5) / n)) * (.7 + r() * .5)]); let d = `M-60 ${h + 30}L-60 ${n1(p[0][1])}L${n1(p[0][0])} ${n1(p[0][1])}`; for (let i = 1; i < p.length; i++) { const m = (p[i - 1][0] + p[i][0]) / 2; d += `C${n1(m)} ${n1(p[i - 1][1])} ${n1(m)} ${n1(p[i][1])} ${p[i].map(n1).join(" ")}`; } return d + `V${h + 30}Z`; }

// p is how far along things are: the sun climbs with it. near is the slope in front, where there is one.
export function Scene({ w, h, p = .4, seed = 7, land, slope, tall = .5, calm, fade, sun }: { w: number; h: number; sun?: number; p?: number; seed?: number; land?: string; slope?: (x: number) => number; tall?: number; calm?: boolean; fade?: boolean }) {
  const id = useId().replace(/[^\w]/g, ""), ref = useRef<SVGSVGElement>(null), c = light(), r = rand(seed * 31), small = w < 560, rise = useGlide(p, 1300, -.35);
  const far = peaks(w, h, seed * 17 + 3, small ? 110 : 190, tall * .42, tall * (slope ? .74 : .98)), mid = peaks(w, h, seed * 29 + 5, small ? 90 : 150, tall * .3, tall * .66), sx = w * (sun ?? (slope ? small ? .76 : .7 : fade ? w > 620 ? .735 : .9 : small ? .8 : .78)), rad = Math.max(13, Math.min(34, h * .075, w * .05)), sy = slope ? slope(sx) + rad * (.55 - 2.5 * rise) : fade && w <= 620 ? 34 + h * .1 * (1 - rise) : h - h * tall * (.72 + .3 * rise), stars = Array.from({ length: Math.min(70, Math.round(w * h / 7000)) }, (_, i) => ({ x: r() * w, y: r() * h * .62, r: .5 + r() * 1, o: .25 + r() * .6, t: i % 5 }));
  // The layers lean a little with the pointer, the near ones more.
  useEffect(() => { const s = ref.current, host = s?.closest<HTMLElement>(".night"); if (!s || !host || still() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return; const l = [...s.querySelectorAll<SVGGElement>("[data-z]")]; let f = 0; const go = (x: number, y: number) => { cancelAnimationFrame(f); f = requestAnimationFrame(() => { for (const e of l) e.style.transform = `translate(${(-x * +e.dataset.z!).toFixed(1)}px, ${(-y * +e.dataset.z! * .4).toFixed(1)}px)`; }); }, move = (e: PointerEvent) => { const b = host.getBoundingClientRect(); go((e.clientX - b.left) / b.width - .5, (e.clientY - b.top) / b.height - .5); }, out = () => go(0, 0); host.addEventListener("pointermove", move, { passive: true }); host.addEventListener("pointerleave", out); return () => { cancelAnimationFrame(f); host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", out); }; }, [w > 0]);
  return <svg ref={ref} className="sc" width={w} height={h} aria-hidden="true">
    <defs><radialGradient id={id + "g"}><stop stopColor={c.glow} stopOpacity=".62" /><stop offset=".4" stopColor={c.glow} stopOpacity=".2" /><stop offset="1" stopColor={c.glow} stopOpacity="0" /></radialGradient>
      <linearGradient id={id + "f"} x1="0" y1="0" x2="0" y2="1"><stop stopColor={calm ? "#1d3c8c" : "#2c4fa9"} /><stop offset="1" stopColor={calm ? "#132c6c" : "#17337d"} /></linearGradient><linearGradient id={id + "m"} x1="0" y1="0" x2="0" y2="1"><stop stopColor={calm ? "#19357f" : "#213f90"} /><stop offset="1" stopColor={calm ? "#10265f" : "#122a6a"} /></linearGradient><linearGradient id={id + "s"}><stop stopColor="#0b1c4d" stopOpacity=".94" /><stop offset={small ? ".5" : ".42"} stopColor="#0b1c4d" stopOpacity={small ? ".72" : ".66"} /><stop offset={small ? ".8" : ".72"} stopColor="#0b1c4d" stopOpacity="0" /></linearGradient><linearGradient id={id + "n"} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#16337f" /><stop offset=".75" stopColor="#0c1e53" /></linearGradient></defs>
    <g className="sc-stars" style={{ opacity: c.stars }}>{stars.map((s, i) => <circle key={i} className={"st" + s.t} cx={n1(s.x)} cy={n1(s.y)} r={n1(s.r)} opacity={n1(s.o)} fill="#fff" />)}</g>
    <g data-z="6"><circle className="sc-glow" cx={sx} cy={sy} r={Math.min(h * .62, w * .42)} fill={`url(#${id}g)`} />{!calm && <circle cx={sx} cy={sy} r={rad} fill={c.sun} />}</g>
    <g data-z="11"><path d={poly(far, h)} fill={`url(#${id}f)`} /><path d={faces(far, h)} fill="#8fb0f5" opacity=".16" /></g>
    <g className="sc-mist"><ellipse cx={w * .62} cy={h - h * tall * .34} rx={w * .34} ry={h * .035} fill="#b9cdff" opacity=".1" /><ellipse cx={w * .9} cy={h - h * tall * .46} rx={w * .24} ry={h * .026} fill="#b9cdff" opacity=".12" /></g>
    <g data-z="20"><path d={poly(mid, h)} fill={`url(#${id}m)`} /><path d={faces(mid, h)} fill="#7ea2f2" opacity=".14" /></g>
    {land ? <path d={land} fill={`url(#${id}n)`} /> : <g data-z="30"><path d={hills(w, h, seed * 13, tall * .16, tall * .32)} fill={`url(#${id}n)`} /></g>}{fade && <rect width={w} height={h} fill={`url(#${id}s)`} />}</svg>;
}
// The landscape for a panel without the 90-day line.
export function Back({ seed = 7, p, tall, calm, fade }: { seed?: number; p?: number; tall?: number; calm?: boolean; fade?: boolean }) { const ref = useRef<HTMLDivElement>(null), [b, set] = useState([0, 0]); useLayoutEffect(() => { const e = ref.current!, f = () => set([e.clientWidth, e.clientHeight]); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect(); }, []); return <div className="sc-box" ref={ref} aria-hidden="true">{b[0] > 0 && <Scene w={b[0]} h={b[1]} seed={seed} p={p} tall={tall} calm={calm} fade={fade} />}</div>; }

// The person from the logo, standing on their feet at 0, 0.
export const Figure = ({ s = 1, head = "#ff7a59", body = "#fff" }: { s?: number; head?: string; body?: string }) => <g transform={s === 1 ? undefined : `scale(${s})`}><path d="M-7.500 0V-8.500a7.500 7.500 0 0 1 15 0V0Z" fill={body} /><circle cy="-23" r="5.300" fill={head} /></g>;
export const Flag = ({ h = 30, c = "#ff7a59", pole = "#fff" }: { h?: number; c?: string; pole?: string }) => <g><path d={`M0 0V${-h}`} stroke={pole} strokeWidth="2" strokeLinecap="round" /><path className="wave" d={`M1 ${-h}C${h * .22} ${-h - 4} ${h * .4} ${-h + 4} ${h * .66} ${-h + 1}V${-h * .52}C${h * .4} ${-h * .52 + 3} ${h * .22} ${-h * .52 - 5} 1 ${-h * .52}Z`} fill={c} /></g>;
export const Tent = () => <g><path d="M-19 0L0-24 19 0Z" fill="#ff9a76" /><path d="M0-24L19 0H7Z" fill="#e0603f" /><path d="M-6 0L0-13 6 0Z" fill="#0b1c4d" /></g>;

// A goal as a hill: the flag is the goal, the figure is how far it is, the small post is today.
const up = (x: number) => x * x * (3 - 2 * x);
export function Hill({ p, t, label, h = 104, from }: { p: number; t?: number; label: string; h?: number; from?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>(), q = Math.max(0, Math.min(1, useGlide(p, from == null ? 1100 : 900, from, from != null))), pad = 14, foot = h < 80 ? 2 : 8, top = h < 80 ? 28 : 40, X = (x: number) => pad + x * (w - pad * 2 - 14), Y = (x: number) => h - foot - 8 - up(x) * (h - foot - 8 - top), run = (a: number, b: number) => Array.from({ length: 41 }, (_, i) => a + (b - a) * i / 40).map((x, i) => `${i ? "L" : "M"}${n1(X(x))} ${n1(Y(x))}`).join("");
  return <div className="hill" ref={ref} style={{ height: h }} role="img" aria-label={label}>{w > 0 && <svg width={w} height={h} aria-hidden="true">
    <path className="h-land" d={`M0 ${h}V${n1(Y(0))}L${run(0, 1).slice(1)}L${w} ${n1(Y(1))}V${h}Z`} /><path className="h-done" d={`M0 ${h}V${n1(Y(0))}L${run(0, q).slice(1)}V${h}Z`} /><path className="h-way" d={run(q, 1)} /><path className="h-line" d={`M0 ${n1(Y(0))}L${run(0, q).slice(1)}`} />
    {t != null && <g className="h-now"><line x1={X(t)} x2={X(t)} y1={Y(t) - 12} y2={h} /><text x={X(t)} y={Y(t) - 18} textAnchor={t < .08 ? "start" : t > .9 ? "end" : "middle"}>Today</text></g>}
    <g transform={`translate(${n1(X(1))} ${n1(Y(1))})`}><Flag h={28} pole="var(--ink)" /></g><g transform={`translate(${n1(X(q))} ${n1(Y(q))})`}><Figure s={.92} head="var(--blue)" body="var(--ink)" /></g></svg>}</div>;
}

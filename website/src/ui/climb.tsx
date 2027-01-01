// The 90 days as one rising line. Early days are drawn wider, because most first meetings happen then.
import { useState } from "react";
import { MEETINGS, TRACKS, dayOf, onDay, team, type Meeting, type State } from "../lib/model";
import { nice } from "../lib/dates";
import { useWidth } from "./kit";
const marks = MEETINGS.filter(m => m.day) as (Meeting & { day: number })[];
const X = (d: number) => Math.sqrt(Math.max(0, Math.min(90, d)) / 90), Y = (x: number) => .5 - Math.cos(Math.PI * x ** 1.35) / 2;
export function Climb({ S, h = 240, go, quiet }: { S: State; h?: number; go?: (m: Meeting) => void; quiet?: boolean }) {
  const [ref, w] = useWidth<HTMLDivElement>(), [hot, setHot] = useState<string | null>(null), day = dayOf(S), pad = 14, top = quiet ? 24 : 46, foot = 30;
  const px = (x: number) => pad + x * (w - pad * 2), py = (x: number) => h - foot - 10 - Y(x) * (h - foot - top - 14), dots = Array.from({ length: 81 }, (_, i) => i / 80), line = (l: number[]) => l.map((x, i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(x).toFixed(1)}`).join("");
  const now = X(day), all = team(S), held = (m: Meeting) => m.track === "person" ? all.length > 0 && all.every(p => S.sessions.some(s => s.done && s.tpl === m.id && s.pid === p.id)) : S.sessions.some(s => s.done && s.tpl === m.id);
  const some = (m: Meeting) => m.track === "person" && !held(m) && S.sessions.some(s => s.done && s.tpl === m.id), shown = marks.find(m => m.id === hot), past = [...dots.filter(x => x < now), now];
  return <div className="climb" ref={ref} style={{ height: h }}>{w > 0 && <>
    <svg width={w} height={h} role="group" aria-label={day < 1 ? "Your 90 days. They haven't started yet." : `Your 90 days. Today is day ${day}.`}>
      <defs><linearGradient id="cl" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8fb8ff" stopOpacity=".34" /><stop offset="1" stopColor="#8fb8ff" stopOpacity="0" /></linearGradient></defs>
      <line className="c-base" x1={pad} x2={w - pad} y1={h - foot} y2={h - foot} />
      {[1, 7, 30, 60, 90].map(d => <text key={d} className="c-tick" x={px(X(d))} y={h - 9} textAnchor={d === 90 ? "end" : d === 1 ? "start" : "middle"}>{d === 1 ? "Day 1" : d}</text>)}
      {day >= 1 && <path className="c-fill" d={`${line(past)}L${px(now)} ${h - foot}L${px(0)} ${h - foot}Z`} fill="url(#cl)" />}
      <path className="c-rest" d={line(dots)} />{day >= 1 && <path className="c-done" d={line(past)} pathLength={1} />}
      {day >= 1 && day <= 90 && <g className="c-now"><line x1={px(now)} x2={px(now)} y1={py(now)} y2={h - foot} /><circle className="halo" cx={px(now)} cy={py(now)} r="13" /><circle cx={px(now)} cy={py(now)} r="6.500" /></g>}
      {marks.map(m => { const x = px(X(m.day)), y = py(X(m.day)), on = () => setHot(m.id), act = go ? { tabIndex: 0, role: "link", onClick: () => go(m), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter") go(m); } } : {};
        return <g key={m.id} className={`c-dot t-${m.track}${held(m) ? " held" : some(m) ? " some" : ""}${hot === m.id ? " hot" : ""}`} {...act} aria-label={`${m.name}, ${TRACKS[m.track].toLowerCase()}, ${nice(onDay(S, m.day))}${held(m) ? ", held" : ""}`} onPointerEnter={on} onPointerLeave={() => setHot(null)} onFocus={on} onBlur={() => setHot(null)}><circle className="hit" cx={x} cy={y} r="14" /><circle className="dot" cx={x} cy={y} r="5" /></g>; })}
    </svg>
    {shown && <div className="c-tip" style={{ left: Math.max(96, Math.min(w - 96, px(X(shown.day)))), top: py(X(shown.day)) }}><b>{shown.name}</b><span>{TRACKS[shown.track]}, {nice(onDay(S, shown.day))}</span></div>}
    {!quiet && day >= 1 && day <= 90 && !hot && <span className="c-you" style={{ left: px(now), top: py(now) }}>You are here</span>}
  </>}</div>;
}
export const ClimbKey = () => <ul className="c-key"><li className="t-manager">Your manager</li><li className="t-person">Direct reports</li><li className="t-team">The whole team</li></ul>;

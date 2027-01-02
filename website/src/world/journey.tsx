// The front page as one trip through the 90 days. Scrolling moves the camera, the day and the light.
import { useEffect, useRef } from "react";
import { Mix, Tag, Trend } from "../ui/charts";
import { Face, Logo } from "../ui/kit";
import { DEMO } from "../lib/cloud";
import { fmt, latest, toneOf } from "../lib/model";
import { sample } from "../lib/sample";
import { sampleYears } from "../lib/sample-years";
import { store } from "../lib/store";
import { go } from "../lib/route";
import { WorldHost, useReady } from "./host";

const S = sample(), k = S.kpis[0];
// For every chapter: the day it stands for, and the hour of its light.
const DAYS = [0, 7, 30, 52, 74, 86, 90], HOURS = [19.6, 6.5, 9.5, 14, 16.9, 23, 30.6];
export function Journey() {
  const ref = useRef<HTMLDivElement>(null), w = useReady(), count = useRef<HTMLParagraphElement>(null), look = () => { w?.tell({ hour: null }); store.demo(); go("home"); };
  useEffect(() => {
    if (!w) return; const l = [...ref.current!.querySelectorAll<HTMLElement>(".chap")], f = () => { const y = scrollY + innerHeight / 2, mid = l.map(e => e.offsetTop + e.offsetHeight / 2); let i = 0; while (i < mid.length - 2 && y > mid[i + 1]) i++; const raw = Math.max(0, Math.min(1, (y - mid[i]) / (mid[i + 1] - mid[i]))), t = Math.max(0, Math.min(1, (raw - .18) / .64)); w.between("f" + i, "f" + (i + 1), t); w.tell({ day: DAYS[i] + (DAYS[i + 1] - DAYS[i]) * t, hour: (HOURS[i] + (HOURS[i + 1] - HOURS[i]) * t) % 24 }); const near = raw < .5 ? i : i + 1; count.current?.classList.toggle("left", l[near].classList.contains("end")); l.forEach((e, n) => e.classList.toggle("on", Math.abs(y - mid[n]) < innerHeight * .62)); };
    w.onDay = d => { const e = count.current; if (e) { const t = String(Math.round(d)); if (e.dataset.d !== t) { e.dataset.d = t; e.querySelector("b")!.textContent = t; e.classList.toggle("go", +t > 0); } } };
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f); return () => { removeEventListener("scroll", f); removeEventListener("resize", f); w.onDay = () => {}; w.tell({ hour: null }); };
  }, [w]);
  const acts = <p className="acts">{DEMO ? <><button className="btn light" onClick={look}>Open the sample workspace</button><button className="btn ghost" onClick={() => { w?.tell({ hour: null }); store.demo(sampleYears()); go("home"); }}>The same team two years later</button></> : <><a className="btn light" href="#signin">Sign in</a><button className="btn ghost" onClick={look}>Look around first</button></>}</p>;
  return <div className="front trip" ref={ref}><WorldHost S={S} pose="" first={false} /><p className="count" ref={count} aria-hidden="true"><span>Day</span> <b>0</b></p>
    <header className="bar"><a className="brand" href="#"><Logo />Manager360</a><a className="btn ghost" href="#signin">Sign in</a></header>
    <section className="chap c0 on"><div><h1>Your first 90 days as a manager, and every quarter after.</h1><p>One clear step at a time. Every 1:1 has an agenda. Every promise has a date. Every number has a target. All of it private to you.</p>{acts}</div></section>
    <section className="chap"><div><h2>The snow melts as you climb.</h2><p>Ninety days, from your first morning to the top. Behind you the ground is green. A line of light shows where you are today. What comes next is still under snow.</p></div></section>
    <section className="chap end"><div><h2>Walk into every meeting ready.</h2><p>Sixteen timed agendas for your manager, your team and each person, each one a flag on the trail. Leave with promises you can keep.</p><ol className="agenda" aria-label="Part of a first meeting's agenda">{[["Working styles", 10], ["What success looks like", 15], ["The team you inherit", 10], ["Next steps", 5]].map(([t, m], i) => <li key={t} style={{ "--m": m } as React.CSSProperties}><div className={i === 1 ? "on" : ""}><span>{t}</span><small>{m} min</small></div></li>)}</ol></div></section>
    <section className="chap"><div><h2>See whether it's working.</h2><p>Each number is a tower of stones, and the ring around it is its target. One look tells you what is there and what needs you.</p><div className="focus" aria-label="A sample KPI"><header><div><h3>{k.name}</h3><p><Tag t={toneOf(k)} /><span>Target {fmt(k.target, k.unit)}</span></p></div><p className="num">{fmt(latest(k), k.unit)}</p></header><Trend k={k} /><Mix list={S.kpis} /></div></div></section>
    <section className="chap end"><div><h2>Nobody gets forgotten.</h2><p>Each 1:1 you hold raises the person you held it with. Anyone left behind is easy to see.</p><ul className="crew">{S.people.map((p, i) => <li key={p.id} className={i === 2 ? "over" : ""}><Face id={p.id} name={p.name} size={44} /><span><b>{p.name.split(" ")[0]}</b><small>{i === 2 ? "1 day late" : i === 0 || i === 5 ? "This week" : "Held"}</small></span></li>)}</ul></div></section>
    <section className="chap"><div><h2>From above, a fingerprint.</h2><p>Your records are encrypted on your device with a passphrase only you know. The server keeps them safe, copies them every night and reminds you in the morning, without ever being able to read them.</p><figure><div><small>What you write</small><p>Wants the night handover fixed first.</p></div><div><small>What the server gets</small><code>q7Zk2vXr9Lw0TfYb4MnE8sHcJ1uRaP6dGoVi3xKyNtQ5</code></div></figure></div></section>
    <section className="chap last"><div><h2>Then the next mountain.</h2><p>After day 90 the plan goes on by quarter. Each finished one stays on the horizon behind you, clear of snow.</p>{acts}<small>The people and numbers on this page are made up.</small></div></section></div>;
}

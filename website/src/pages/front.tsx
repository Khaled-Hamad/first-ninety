import { Climb, ClimbKey } from "../ui/climb";
import { Mix, Tag, Trend } from "../ui/charts";
import { Face, Logo } from "../ui/kit";
import { DEMO } from "../lib/cloud";
import { fmt, latest, toneOf } from "../lib/model";
import { sample } from "../lib/sample";
import { sampleYears } from "../lib/sample-years";
import { store } from "../lib/store";
import { go } from "../lib/route";
import { Back } from "../ui/scene";
import { useEffect, useRef } from "react";
import { useWorld } from "../world/host";
import { Journey } from "../world/journey";
// The parts of the page come in as they are scrolled to.
function useReveal() { const ref = useRef<HTMLDivElement>(null); useEffect(() => { const l = [...ref.current!.querySelectorAll(".reveal")], all = () => l.forEach(e => e.classList.add("in")); if (typeof IntersectionObserver === "undefined") return all(); const o = new IntersectionObserver(s => { for (const x of s) if (x.isIntersecting) { x.target.classList.add("in"); o.unobserve(x.target); } }, { rootMargin: "0px 0px -12% 0px" }); l.forEach(e => o.observe(e)); addEventListener("beforeprint", all); return () => { o.disconnect(); removeEventListener("beforeprint", all); }; }, []); return ref; }
const S = sample(), k = S.kpis[0];
// On the website, the sample opens as the separate demo page would: in memory only.
export function Front() { return useWorld() ? <Journey /> : <Flat />; }
function Flat() {
  const look = () => { store.demo(); go("home"); };
  return <div className="front" ref={useReveal()}><header className="night fh"><nav><a className="brand" href="#"><Logo />Manager360</a><a className="btn ghost" href="#signin">Sign in</a></nav>
    <div className="fh-t"><h1>Your first 90 days as a manager, and every quarter after.</h1><div><p>One clear step at a time. Every 1:1 has an agenda. Every promise has a date. Every number has a target. All of it private to you.</p><p className="acts">{DEMO ? <><button className="btn light" onClick={look}>Open the sample workspace</button><button className="btn ghost" onClick={() => { store.demo(sampleYears()); go("home"); }}>The same team two years later</button></> : <><a className="btn light" href="#signin">Sign in</a><button className="btn ghost" onClick={look}>Look around first</button></>}</p></div></div>
    <Climb S={S} h={380} /><ClimbKey /></header>
    <section className="band reveal"><div className="split"><div><h2>Walk into every meeting ready.</h2><p>Sixteen timed agendas for your manager, your team and each person. Pick the questions that matter, write what you hear, and leave with promises you can keep.</p></div>
      <ol className="agenda big-a" aria-label="Part of a first meeting's agenda">{[["Working styles", 10], ["What success looks like", 15], ["The team you inherit", 10], ["First priorities", 10], ["Next steps", 5]].map(([t, m], i) => <li key={t} style={{ "--m": m } as React.CSSProperties}><div className={i === 1 ? "on" : ""}><span>{t}</span><small>{m} min</small></div></li>)}</ol></div></section>
    <section className="band tint reveal"><div className="split flip"><div><h2>See whether it's working.</h2><p>Three to five numbers, each with a target. One look tells you what is on target, what is close and what needs you.</p><Mix list={S.kpis} /></div><div className="focus" aria-label="A sample KPI"><header><div><h3>{k.name}</h3><p><Tag t={toneOf(k)} /><span>Target {fmt(k.target, k.unit)}</span></p></div><p className="num">{fmt(latest(k), k.unit)}</p></header><Trend k={k} /></div></div></section>
    <section className="band reveal"><div className="split"><div><h2>Nobody gets forgotten.</h2><p>Each person gets a series of five 1:1s, from getting to know each other to their own goals. You always see who you have met this week and who is waiting.</p></div><ul className="faces wide-f">{S.people.map((p, i) => <li key={p.id}><span className={i === 2 ? "over" : i === 0 || i === 5 ? "" : "ok"}><Face id={p.id} name={p.name} size={72} /><b>{p.name.split(" ")[0]}</b><small>{i === 2 ? "1 day late" : i === 0 || i === 5 ? "This week" : "Held"}</small></span></li>)}</ul></div></section>
    <section className="night seal reveal"><Back seed={41} tall={.5} /><div><h2>Sealed before it's saved.</h2><p>Notes about real people deserve real privacy. Your records are encrypted on your device with a passphrase only you know. The server keeps them safe, makes a copy every night and reminds you in the morning, without ever being able to read them.</p></div>
      <figure><div><small>What you write</small><p>Wants the night handover fixed first.</p></div><div><small>What the server gets</small><code>q7Zk2vXr9Lw0TfYb4MnE8sHcJ1uRaP6dGoVi3xKyNtQ5</code></div></figure></section>
    <footer><a className="brand" href="#"><Logo />Manager360</a><p>The people and numbers on this page are made up.</p><a href="#signin">Sign in</a></footer></div>;
}

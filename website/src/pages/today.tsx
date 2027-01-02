import { Climb, ClimbKey } from "../ui/climb";
import { useState } from "react";
import { cell, due as sends, kind, mate, needs } from "../lib/more";
import { late, part } from "../lib/late";
import { Mix, Spark, Tag } from "../ui/charts";
import { Face, Icon, Num } from "../ui/kit";
import { Art } from "../ui/art";
import { Back } from "../ui/scene";
import { add, gap, long, soon, soonIn, today } from "../lib/dates";
import { dayOf, fmt, goalPart, lastMet, latest, next, roleParts, tasks, team, toneOf, upcoming, weekStart, withWhom, type Meeting, type State } from "../lib/model";
import { store } from "../lib/store";
import { go } from "../lib/route";
import { firstMorning } from "../lib/guides";
import { TaskRow } from "./taskrow";
import { FIRST, after90, beats, duties, round } from "../lib/rounds";
import { from, shift } from "../lib/period";
import { period } from "../lib/more";
import { Weeks, WeeksKey } from "../ui/weeks";

const Quick = late(part(() => import("./mate")), m => m.Quick, true);
export const openMark = (S: State) => (m: Meeting) => { const done = S.sessions.find(s => s.done && s.tpl === m.id); go(m.track === "person" ? "people" : done ? "session-" + done.id : "meet-" + m.track); };
// What was written down since the week began, newest first.
function logged(S: State) { const a = weekStart(S); return team(S).flatMap(p => { const m = mate(S, p.id), to = "#person-" + p.id, f = (l: any[], t: (x: any) => string, s: string, h = to) => l.filter(x => x.date >= a && t(x)).map(x => ({ k: s + x.id, d: x.date as string, t: t(x), s: `${p.name}. ${s}`, h })); return [...f(m.impact, x => x.title, "Something good", to + "/growth"), ...f(m.checks, x => [x.energy && x.energy + " workload", x.win].filter(Boolean).join(", "), "Check-in"), ...f(m.feedback, x => x.behavior, "Feedback"), ...f(m.blockers, x => x.text, "In their way")]; }).sort((x, y) => y.d.localeCompare(x.d)).slice(0, 6); }
function out(S: State) { const t = today(); return team(S).flatMap(p => { const c = cell(S, p.id, t); return c.e || c.oncall ? [{ p, t: [c.e && kind(c.e.type).l, c.oncall && c.e?.type !== "oncall" && "On call"].filter(Boolean).join(", ") }] : []; }); }
export function Today({ S }: { S: State }) {
  const [log, setLog] = useState(false), notes = logged(S), away = out(S), send = sends(S)[0], theirs = S.promises.filter(p => !p.done && p.by === "them" && p.due && p.due <= today());
  const t = today(), day = dayOf(S), am = firstMorning(S), first = S.me.name.split(" ")[0], hour = new Date().getHours(), up = upcoming(S), n = up[0], ahead = day < 1, late90 = after90(S), q = from(S, "quarter"), shut = !!round(S, FIRST).closed, plan = shut ? [] : tasks(S), jobs = duties(S), steps = jobs.filter(x => x.due <= t), view = { a: add(weekStart(S), -49), z: add(weekStart(S), 41) }, wk = Math.floor(gap(q.a, t) / 7) + 1, wks = Math.ceil((gap(q.a, q.z) + 1) / 7);
  const due = plan.filter(x => !x.done && (ahead ? x.stage === "pre" : x.stage !== "pre" && x.due <= t)), owed = S.promises.filter(p => !p.done && p.by === "me" && p.due && p.due <= t);
  const week = [...jobs.filter(x => x.due > t && x.due <= add(t, 7)).map(x => ({ k: x.k, d: x.due, t: x.t, s: x.s, h: x.h })), ...plan.filter(x => !x.done && x.due > t && x.due <= add(t, 7)).map(x => ({ k: x.id, d: x.due, t: x.text, s: "Task", h: "#task-" + x.id })), ...up.filter(x => x.date > t && x.date <= add(t, 7) && x !== n).map(x => ({ k: x.key, d: x.date, t: withWhom(S, x.tpl, x.pid), s: x.tpl.name, h: "#meet-" + x.key })), ...S.promises.filter(p => !p.done && p.due > t && p.due <= add(t, 7)).map(p => ({ k: p.id, d: p.due, t: p.text, s: p.by === "me" ? "You promised" : "Promised to you", h: "#promises" }))].sort((a, b) => a.d.localeCompare(b.d)).slice(0, 7);
  const soonList = week.length > 0 && <section><header className="sec"><h2>The next seven days</h2></header><ul className="soon">{week.map((x, i) => <li key={x.k}><small>{week[i - 1]?.d === x.d ? "" : soon(x.d)}</small><a href={x.h}><b dir="auto">{x.t}</b><span>{x.s}</span></a></li>)}</ul></section>;
  // Before the first day there is little to put beside the list, so the week goes there.
  const beside = ahead && !am && !away.length && !send?.due && !notes.length && !S.kpis.length && !S.goals.length;
  const parts = roleParts(S), asks = day >= 1 && day <= 30 ? parts.filter(p => !p.done) : [], end = add(weekStart(S), 6), met = team(S).filter(p => (lastMet(S, p.id) ?? "") >= weekStart(S)).length, ask2 = ahead ? [] : needs(S), items = steps.length + due.length + owed.length + ask2.length + theirs.length;
  return <div className="page">
    <header className="top"><div><h1>{hour < 5 || hour >= 18 ? "Good evening" : hour < 12 ? "Good morning" : "Good afternoon"}{first && ", "}<bdi>{first}</bdi></h1><p>{long(t)}</p></div>{team(S).length > 0 && <button className="btn" onClick={() => setLog(true)}><Icon n="plus" />Quick note</button>}</header>{log && <Quick S={S} close={() => setLog(false)} />}
    <section className="night hero" aria-label="What comes next">
      <div className="hero-t"><div><p className="lead">{soon(n.date)}{n.date < t && !["Yesterday"].includes(soon(n.date)) ? ", still to hold" : ""}</p><h2><bdi>{n.tpl.track === "team" ? "Meet your team" : `Meet ${n.tpl.track === "manager" && !S.me.boss ? "your manager" : withWhom(S, n.tpl, n.pid)}`}</bdi></h2><p>{n.tpl.name}, {n.tpl.total} minutes. {n.tpl.goal}</p><a className="btn light" href={"#meet-" + n.key}>Open the agenda</a></div>
        <p className="big">{ahead ? <><b><Num v={1 - day} /></b><span>{1 - day === 1 ? "day to go" : "days to go"}</span></> : late90 ? <><b><Num v={wk} /></b><span>week of {wks} in <a href={"#plan/" + q.a}>{period(S, q.a)}</a></span></> : <><b><Num v={day} /></b><span>{day === 1 ? "day in" : "days in"}</span></>}</p></div>
      {late90 ? <><Back seed={11} calm tall={.5} p={gap(q.a, t) / Math.max(1, gap(q.a, q.z))} />{round(S, q.a).focus && <p className="hfocus" dir="auto">{round(S, q.a).focus}</p>}<Weeks S={S} r={view} h={190} dots={[shift(S, q, -1), q, shift(S, q, 1)].filter(x => x.a > add(S.start, 30)).flatMap(x => beats(S, x)).filter(b => b.due >= view.a && b.due <= view.z).map(b => ({ d: b.due, t: b.t, done: b.done }))} /><WeeksKey dots /></> : <><Climb S={S} go={openMark(S)} /><ClimbKey /></>}
    </section>
    <div className="two">
      <div className="stack"><section><header className="sec"><h2>{ahead ? "Before you start" : "Needs you today"}</h2><span>{items + asks.length ? `${items + asks.length} ${items + asks.length === 1 ? "item" : "items"}` : ""}</span></header>
        {items + asks.length === 0 ? <div className="calm-art"><Art n="rest" /><p><b>Nothing is waiting</b>Your next task is on the <a href="#plan">plan</a>.</p></div> : <ul className="rows">
          {asks.map(p => <li key={p.id}><span className="what"><b>{p.t}</b><small>Find out your role</small></span><a className="btn small" href="#role">Add</a></li>)}
          {owed.map(p => { const who = S.people.find(x => x.id === p.who)?.name ?? p.who; return <li key={p.id}><span className="what"><b dir="auto">{p.text}</b><small className={p.due < t ? "late" : ""}>You promised {who}{p.due < t ? `, due ${soonIn(p.due)}` : ", due today"}</small></span><button className="btn small" aria-label={`Kept: ${p.text}`} onClick={() => store.act("Promise kept", s => { s.promises.find(x => x.id === p.id)!.done = t; })}>Kept</button></li>; })}
          {theirs.map(p => <li key={p.id}><span className="what"><b dir="auto">{p.text}</b><small className={p.due < t ? "late" : ""}>{S.people.find(x => x.id === p.who)?.name ?? (p.who === "team" ? "The team" : S.me.boss || "Your manager")} promised you{p.due < t ? `, due ${soonIn(p.due)}` : ", due today"}</small></span><button className="btn small" aria-label={`Done: ${p.text}`} onClick={() => store.act("Promise kept", s => { s.promises.find(x => x.id === p.id)!.done = t; })}>Done</button></li>)}
          {ask2.map(x => <li key={x.k} className="go"><a href={x.h}><span className="what"><b dir="auto">{x.t}</b><small>{x.s}</small></span><Icon n="right" /></a></li>)}
          {steps.map(x => <li key={x.k} className="go"><a href={x.h}><span className="what"><b dir="auto">{x.t}</b><small className={x.due < t ? "late" : ""}>{x.s}, {x.due < t ? "was due " : "due "}{soonIn(x.due)}</small></span><Icon n="right" /></a></li>)}
          {due.map(x => <TaskRow key={x.id} S={S} x={x} />)}</ul>}
      </section>
      {!beside && soonList}</div>
      <div className="stack">{beside && soonList}
        {am && day < 2 && <section className="am"><header className="sec"><h2>Your first morning</h2><a href="#task-a0">Change</a></header><p className="num">{am.time || "–"}</p><dl className="recall"><div><dt>Where</dt><dd dir="auto">{am.place || "Not known yet"}</dd></div><div><dt>Ask for</dt><dd dir="auto">{am.ask || "Not known yet"}</dd></div>{am.bring && <div><dt>Bring</dt><dd dir="auto">{am.bring}</dd></div>}</dl></section>}
        {!ahead && <section><header className="sec"><h2>1:1s this week</h2>{team(S).length > 0 && <span>{met} of {team(S).length} held</span>}</header>
          {team(S).length ? <ul className="faces">{team(S).map(p => { const ok = (lastMet(S, p.id) ?? "") >= weekStart(S), at = next(S, "person", p.id).date, late = at < t; return <li key={p.id}><a href={"#person-" + p.id} className={ok ? "ok" : late ? "over" : ""}><Face id={p.id} name={p.name} size={52} /><b><bdi>{p.name.split(" ")[0]}</bdi></b><small>{ok ? "Held" : late ? `${gap(at, t)} ${gap(at, t) === 1 ? "day" : "days"} late` : at <= end ? soon(at) : "Next week"}</small></a></li>; })}</ul> : <p className="calm">Add the people who report to you, and each gets a planned series of 1:1s. <a href="#people">Add people</a></p>}</section>}
        {away.length > 0 && <section><header className="sec"><h2>Away or on call today</h2><a href="#leave">Calendar</a></header><ul className="rows">{away.map(x => <li key={x.p.id} className="go"><a href={`#person-${x.p.id}/details`}><span className="what"><b><bdi>{x.p.name}</bdi></b><small>{x.t}</small></span></a></li>)}</ul></section>}
        {send?.due && <section><header className="sec"><h2>Next for leadership</h2><a href="#lead/due">See all</a></header><p dir="auto"><b>{send.name}</b>, {soonIn(send.due)}</p></section>}
        {notes.length > 0 && <section><header className="sec"><h2>Written down this week</h2></header><ul className="rows">{notes.map(x => <li key={x.k} className="go"><a href={x.h}><span className="what"><b dir="auto">{x.t}</b><small>{x.s}, {soonIn(x.d)}</small></span></a></li>)}</ul></section>}
        {S.kpis.length > 0 && <section><header className="sec"><h2>KPIs</h2><a href="#kpis">See all</a></header><Mix list={S.kpis} /><ul className="krows">{[...S.kpis].sort((a, b) => "bad watch none good".indexOf(toneOf(a)) - "bad watch none good".indexOf(toneOf(b))).slice(0, 3).map(k => <li key={k.id}><a href="#kpis"><span><b dir="auto">{k.name}</b><Tag t={toneOf(k)} /></span><Spark k={k} /><strong>{fmt(latest(k), k.unit)}</strong></a></li>)}</ul></section>}
        {S.goals.length > 0 && !S.kpis.length && <section><header className="sec"><h2>Goals</h2><a href="#kpis">See all</a></header>{S.goals.map(g => <p key={g.id} dir="auto">{g.title}: {Math.round(goalPart(g) * 100)}%</p>)}</section>}
      </div>
    </div></div>;
}

// The first page: the weather, where things stand, and the way to every other page. Work itself happens on Today and on the pages behind each part.
import { partOf, useHour } from "../ui/hour";
import { useEffect, useState, type ReactNode } from "react";
import { Art } from "../ui/art";
import { Mix, Spark, Tag } from "../ui/charts";
import { Dialog, Icon, Num, useWidth } from "../ui/kit";
import { Hill, Scene } from "../ui/scene";
import { Sky, Wx } from "../ui/sky";
import { Money } from "../ui/money";
import { DEMO } from "../lib/cloud";
import { PLACES } from "../lib/cities";
import { cityOf, sky, useWeather, type Weather } from "../lib/outside";
import { gap, long, nice, soonIn, today } from "../lib/dates";
import { dayOf, fmt, goalPart, goalTime, latest, tasks, toneOf, withWhom, type State } from "../lib/model";
import { period } from "../lib/more";
import { after90, beats } from "../lib/rounds";
import { from } from "../lib/period";
import { ahead as later, now, rows } from "../lib/now";
import { store } from "../lib/store";
import { glance, many, rest } from "../lib/glance";
import { Folk } from "./today";
import { HomeSpots, Turn } from "../world/pages";
import { useReady, useWorld } from "../world/host";

const deg = (v: number) => `${Math.round(v) || 0}°`;

function Panel({ S, v }: { S: State; v: Weather | null }) { const [ref, w] = useWidth<HTMLDivElement>(), h = ref.current?.clientHeight ?? 0, day = dayOf(S), p = after90(S) ? .7 : Math.max(.12, Math.min(1, day / 90)); return <div className="sc-box" ref={ref} aria-hidden="true">{w > 0 && <><Scene w={w} h={h} seed={23} sun={w < 620 ? .84 : .64} p={p} tall={w < 620 ? .4 : .56} />{v && <Sky k={sky(v.code).k} w={w} h={h} />}</>}</div>; }
function Top({ S, children }: { S: State; children: ReactNode }) {
  const id = S.prefs.city ?? "cairo", off = id === "off", { v, state, again } = useWeather(id), [pick, setPick] = useState(false), city = cityOf(id).name, N = now(S), t = today(), day = dayOf(S), hour = useHour(), who = S.me.name.split(" ")[0], q = from(S, "quarter"), n = N.n, meet = n.tpl.track === "team" ? "the whole team" : n.tpl.track === "manager" && !S.me.boss ? "your manager" : withWhom(S, n.tpl, n.pid);
  const three = useWorld(), w3 = useReady(); useEffect(() => { w3?.weather(v ? sky(v.code).k : "clear"); }, [v?.code, w3]);
  const place = day < 1 ? `Your first day is ${day === 0 ? "tomorrow" : `in ${1 - day} days`}.` : day === 1 ? "Today is your first day." : after90(S) ? `Week ${Math.floor(gap(q.a, t) / 7) + 1} of ${Math.ceil((gap(q.a, q.z) + 1) / 7)} in ${period(S, q.a)}.` : `Day ${day} of your first 90.`;
  const w = v && sky(v.code), mins = v ? Math.round((Date.now() - v.at) / 6e4) : 0;
  const hours = !off && <div className="hq-f">{v ? <><ol aria-label="The next hours">{v.hours.map(h => <li key={h.t}><small>{h.t}</small><Wx k={sky(h.code).k} day={h.day} /><span className="sr">{sky(h.code).t}</span><b>{deg(h.c)}</b></li>)}<li className="tmr"><small>Tomorrow</small><Wx k={sky(v.next.code).k} /><span className="sr">{sky(v.next.code).t}</span><b>{deg(v.next.max)}<i> {deg(v.next.min)}</i></b></li></ol><p className="src">{DEMO ? "Made-up weather for the preview" : <>{mins < 2 ? "Updated just now" : mins < 60 ? `Updated ${mins} minutes ago` : `Updated ${many(Math.round(mins / 60), "hour")} ago`}. <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo.com</a></>}</p></> : null}</div>;
  const top = <section className={"night hero hq at-" + partOf(hour)} aria-label="Today at a glance" data-stage="">{three ? <><HomeSpots S={S} /><Turn /></> : <Panel S={S} v={v} />}
    <div className="hq-t"><div className="hq-hi"><p className="lead">{long(t)}</p><h1>{hour < 5 || hour >= 18 ? "Good evening" : hour < 12 ? "Good morning" : "Good afternoon"}{who && <>, <bdi>{who}</bdi></>}</h1>
        <p className="hq-say">{place} {n.date < t ? <>Your meeting with <bdi>{meet}</bdi> is still to hold.</> : <>You meet <bdi>{meet}</bdi> {/^(today|tomorrow)$/.test(soonIn(n.date)) ? "" : "on "}{soonIn(n.date)}, for {n.tpl.total} minutes.</>}</p><p className="acts"><a className="btn light" href="#today">{day < 1 ? "See what to prepare" : "Open today's list"}</a><a className="btn ghost" href={"#meet-" + n.key}>Open the agenda</a></p></div>
      <div className={"hq-w" + (off ? " off" : "")}>{off ? <button className="btn ghost" onClick={() => setPick(true)}>Show the weather</button> : v && w ? <><p className="hq-deg"><span className="sr">{city}: </span>{deg(v.c)}</p><p className="hq-sky"><Wx k={w.k} day={v.light} /><b>{w.t}</b></p><p>High {deg(v.max)}, low {deg(v.min)}<br />Feels like {deg(v.feels)}. {v.wet >= 20 ? `Rain ${v.wet}%` : `Wind ${Math.round(v.wind)} km/h`}</p></> : <><p className="hq-deg none">–°</p><p className="hq-sky" role="status">{state === "bad" ? "The weather couldn't be loaded" : "Loading the weather…"}</p>{state === "bad" && <p><button className="text" onClick={again}>Try again</button></p>}</>}
        {!off && <button className="hq-city" onClick={() => setPick(true)} aria-label={`${city}. Change the city`}><Icon n="pin" />{city}<Icon n="below" /></button>}</div></div>
    {!three && hours}
    {pick && <Dialog title="Weather" onClose={() => setPick(false)}><div className="field"><label htmlFor="city">City</label><select id="city" value={id} onChange={e => { const c = e.target.value; store.edit(s => { s.prefs.city = c; }); setPick(false); }}>{PLACES.map(p => <optgroup key={p.g} label={p.g}>{p.l.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}<option value="off">Don't show the weather</option></select></div><p className="muted">Only the position of the city is sent to the weather service. Your location is never read.</p></Dialog>}</section>;
  // In the landscape the hours lie on the sheet, under the four numbers.
  return <>{top}{children}{three && hours && <section className="hours">{hours}</section>}</>;
}

/* four numbers, each a way in */
function Glance({ S }: { S: State }) {
  const list = glance(S);
  return <ul className="glance" aria-label="Where things stand">{list.map(([h, n, of, t, s, bad]) => <li key={t}><a href={"#" + h}><strong><Num v={n} />{of && <i>{of}</i>}</strong><b>{t}</b><small className={bad ? "late" : ""}>{s}</small></a></li>)}</ul>;
}
function Next({ S }: { S: State }) {
  const N = now(S), all = rows(S, N), top = all.slice(0, 5), more = top.length < 4 ? later(N).slice(0, 5 - top.length) : [], list = [...top, ...more];
  return <section><header className="sec"><h2>{top.length ? dayOf(S) < 1 ? "Before you start" : "Needs you first" : "Coming up"}</h2><a href="#today">{all.length > 5 ? `All ${all.length} on Today` : "Open Today"}</a></header>
    {list.length ? <ul className="rows">{list.map(x => <li key={x.k} className="go"><a href={x.h}><span className="what"><b dir="auto">{x.t}</b><small className={x.late ? "late" : ""}>{x.s}</small></span><Icon n="right" /></a></li>)}</ul> : <div className="calm-art"><Art n="rest" /><p><b>Nothing is waiting</b>The next week is open too.</p></div>}</section>;
}
/* the plan and the goals as hills */
function Ways({ S }: { S: State }) {
  const t = today(), day = dayOf(S), q = from(S, "quarter"), late = after90(S), l = late ? beats(S, q) : tasks(S), d = l.filter(x => x.done).length, p = l.length ? d / l.length : 0, at = late ? gap(q.a, t) / Math.max(1, gap(q.a, q.z)) : day < 1 ? 0 : Math.min(1, day / 90), goals = S.goals.filter(g => g.status !== "Done" && !(g.status === "Paused" && g.due < t)).slice(0, 5);
  const pc = (x: number) => Math.round(x * 100);
  return <section><header className="sec"><h2>Where you are heading</h2><a href="#kpis">{S.goals.length ? "All goals" : "Add a goal"}</a></header><ul className={"paths" + (goals.length ? "" : " one")}>
    <li><a href="#plan"><h3>{late ? `Plan for ${period(S, q.a)}` : "90-day plan"}</h3><Hill p={p} t={day < 1 || Math.abs(at - p) < .06 ? undefined : at} label={`${pc(p)}% done, ${pc(at)}% of the time gone`} /><p><b>{d} of {l.length}</b> {late ? "steps" : "tasks"} done{day < 1 && !late ? `. Starts ${soonIn(S.start)}` : `. ${late ? `Ends ${nice(q.z)}` : `${many(Math.max(0, 90 - day), "day")} left`}`}</p></a></li>
    {goals.map(g => { const x = goalPart(g), y = goalTime(g); return <li key={g.id}><a href="#kpis"><h3 dir="auto">{g.title}</h3><Hill p={x} t={y} label={`${pc(x)}% done, ${pc(y)}% of the time gone`} /><p><b>{pc(x)}% done</b>, {x + .1 < y ? "behind the calendar" : "on pace"}. Due {nice(g.due)}</p></a></li>; })}
    {!goals.length && <li className="ask"><Art n="kpis" /><p><b>{S.goals.length ? "No open goals" : "No goals yet"}</b>Agree three to five with your manager once you know what matters. Each one becomes a hill here. <a href="#kpis">Open goals</a></p></li>}</ul></section>;
}
function Numbers({ S }: { S: State }) { const order = ["bad", "watch", "none", "good"]; return <section><header className="sec"><h2>KPIs</h2><a href="#kpis">{S.kpis.length ? "See all" : "Add a KPI"}</a></header>{S.kpis.length ? <><Mix list={S.kpis} /><ul className="krows">{[...S.kpis].sort((a, b) => order.indexOf(toneOf(a)) - order.indexOf(toneOf(b))).slice(0, 4).map(k => <li key={k.id}><a href="#kpis"><span><b dir="auto">{k.name}</b><Tag t={toneOf(k)} /></span><Spark k={k} /><strong>{fmt(latest(k), k.unit)}</strong></a></li>)}</ul></> : <p className="calm">Once you know which numbers you are judged on, add three to five of them. They show here with their targets.</p>}</section>; }

export function Home({ S }: { S: State }) {
  return <div className="page home"><Top S={S}><Glance S={S} /></Top>
    <div className="two"><Next S={S} /><Money /></div>
    <Ways S={S} />
    <div className="two"><Numbers S={S} /><Folk S={S} /></div>
    <section><header className="sec"><h2>Everything else</h2></header><ul className="all">{rest(S).map(([h, t, art, s, hot]) => <li key={h}><a href={"#" + h}><Art n={art} /><span><b>{t}</b><small className={hot ? "hot-t" : ""} dir="auto">{s}</small></span></a></li>)}</ul></section></div>;
}

// The labels each page puts into the world.
import { Spot, Spots, world } from "./host";
import { pins } from "./view";
import { Icon } from "../ui/kit";
import { nice, soonIn, today } from "../lib/dates";
import { TRACKS, dayOf, fmt, goalPart, latest, team, toneOf, TONE, lastMet, weekStart, next, type State } from "../lib/model";
import { after90 } from "../lib/rounds";

const Tip = ({ t, s }: { t: string; s?: string }) => <><b dir="auto">{t}</b>{s && <small>{s}</small>}</>;
/** Home: the places around the mountain, each with the one number that matters. */
export function HomeSpots({ S }: { S: State }) {
  const l = team(S), a = weekStart(S), met = l.filter(p => (lastMet(S, p.id) ?? "") >= a).length, on = S.kpis.filter(k => toneOf(k) === "good").length, open = S.promises.filter(p => !p.done), day = dayOf(S);
  return <Spots name="Places"><Spot id="top" href="#plan" cls="place far"><Tip t={after90(S) ? "Quarter plan" : "90-day plan"} s={day < 1 ? "Not started yet" : after90(S) ? "See the steps" : day >= 90 ? "Day 90" : `${90 - day} days to the top`} /></Spot>
    <Spot id="people" href="#people" cls="place"><Tip t="People" s={l.length ? `${met} of ${l.length} met this week` : "Add your team"} /></Spot><Spot id="kpis" href="#kpis" cls="place"><Tip t="KPIs" s={S.kpis.length ? `${on} of ${S.kpis.length} on target` : "Add the first one"} /></Spot>
    <Spot id="promises" href="#promises" cls="place far"><Tip t="Promises" s={open.length ? `${open.length} open` : "None open"} /></Spot>{S.goals.length > 0 && <Spot id="goals" href="#kpis" cls="place far"><Tip t="Goals" s={`${Math.round(S.goals.reduce((n, g) => n + goalPart(g), 0) / S.goals.length * 100)}% done`} /></Spot>}
    {day >= 1 && <Spot id="me" href="#today" cls="you"><b>You are here</b></Spot>}</Spots>;
}
/** The 90 days: every meeting is a pin on the layer of its day. */
export function PinSpots({ S, near }: { S: State; near?: number }) {
  const late = after90(S), day = dayOf(S), l = pins(S).filter(p => near == null || late || Math.abs(p.day - Math.max(1, day)) < near); return <Spots name="Meetings on the way">{l.map(p => <Spot key={p.id} id={"pin:" + p.id} href={p.h} cls={`pin t-${p.track}`} label={`${p.t}, ${late ? "" : TRACKS[p.track].toLowerCase() + ", "}${nice(p.s)}${p.state === 2 ? ", done" : ""}`}><Tip t={p.t} s={`${late ? "" : TRACKS[p.track] + ", "}${nice(p.s)}${p.state === 2 ? ". Done" : ""}`} /></Spot>)}{day >= 1 && <Spot id="me" cls="you"><b>{late ? "This week" : `Day ${day}`}</b></Spot>}{near == null && <Spot id="top" cls="you top"><b>{late ? "End of the quarter" : "Day 90"}</b></Spot>}</Spots>;
}
export function PeopleSpots({ S, only }: { S: State; only?: string }) {
  const t = today(), a = weekStart(S); return <Spots name="Your team">{team(S).slice(0, 40).filter(p => !only || p.id !== only).map(p => { const last = lastMet(S, p.id), ok = (last ?? "") >= a, at = next(S, "person", p.id).date, s = ok ? "Met this week" : at < t ? `1:1 was due ${soonIn(at)}` : `1:1 ${soonIn(at)}`; return <Spot key={p.id} id={"person:" + p.id} href={"#person-" + p.id} cls={"who-s" + (!ok && at < t ? " bad" : "") + (only ? " quiet" : "")} label={`${p.name}. ${s}`}><Tip t={p.name.split(" ")[0]} s={s} /></Spot>; })}</Spots>;
}
export const KpiSpots = ({ S, pick }: { S: State; pick: (id: string) => void }) => <Spots name="KPIs as stacks">{S.kpis.slice(0, 9).map(k => <Spot key={k.id} id={"kpi:" + k.id} onOpen={() => pick(k.id)} cls="num-s" label={`${k.name}: ${fmt(latest(k), k.unit)}. ${TONE[toneOf(k)]}`}><Tip t={fmt(latest(k), k.unit)} s={k.name} /></Spot>)}</Spots>;
export const PromiseSpots = ({ S }: { S: State }) => { const t = today(); return <Spots name="Open promises">{S.promises.filter(p => !p.done).slice(0, 24).map(p => <Spot key={p.id} id={"promise:" + p.id} tap cls={"pin lamp" + (p.due && p.due < t ? " bad" : "")} label={p.text} onOpen={() => document.getElementById("pr-" + p.id)?.scrollIntoView({ block: "center", behavior: "smooth" })}><Tip t={p.text} s={p.due ? `${p.by === "me" ? "You promised" : "Promised to you"}, ${p.due < t ? "was due " : "due "}${soonIn(p.due)}` : p.by === "me" ? "You promised" : "Promised to you"} /></Spot>)}</Spots>; };
export const Turn = () => <p className="turn-hint" aria-hidden="true"><Icon n="left" />Drag to look around<Icon n="right" /></p>;
export { world };

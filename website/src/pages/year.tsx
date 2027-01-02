// The first year after the first 90 days, checked against the records where they can tell, and how you work.
import { Art } from "../ui/art";
import { useState } from "react";
import { Icon, copy } from "../ui/kit";
import { Dot, Facts, Live, Parts, Tabs } from "../ui/forms";
import { BOOK, into, put, year, type Part } from "../lib/more";
import { dayOf, type State } from "../lib/model";
import { add, brief, gap, nice, today } from "../lib/dates";
import { dates, from, nameOf, shift, yearName, type Range } from "../lib/period";
import { beats, chapters, round } from "../lib/rounds";
import { results, show } from "../lib/results";
import { Time, resultsLink } from "./results";
import { store } from "../lib/store";
import { Voices } from "./mate";
import { ForBoss } from "./first";

const TO: Record<string, string> = { discovery: "people", weekly: "people", readme: "me", matrix: "skills", backups: "skills", drills: "skills", day90: "lead/reviews", effaudit: "lead/reviews", nextyear: "lead/reviews", idps: "people", pulse: "people", mypulse: "me", midcal: "people", pairing: "people", preaudit: "people", annual360: "people", appraisals: "people", friction: "learn" };
const PARTS = [["Days 1 to 30", 30, "Listen, hold the first 1:1s and deliver one visible win."], ["Days 31 to 90", 90, "Make skills, backups and measures visible, and agree development plans."], ["Months 4 to 6", 180, "Gather feedback, test the backups and compare results with expectations."], ["Months 7 to 9", 270, "Give people bigger work, and check how time is spent."], ["Months 10 to 12", 400, "Write the yearly reviews and agree next year's plan."]] as const;
export function Year({ S, tab = "" }: { S: State; tab?: string }) {
  const l = [] as [string, string][], first = from(S, "year", S.start); for (let y = first; y.a <= today() || (!l.length && y.a === first.a); y = shift(S, y, 1)) l.push([y.a, yearName(S, y.a)]);
  const at = l.some(y => y[0] === tab) ? tab : tab === "first" || dayOf(S) <= 365 ? "first" : l.at(-1)![0], tabs = <Tabs name="Years" at={at} href={k => "#year/" + k} tabs={[["first", "First year"], ...l]} />;
  return at === "first" ? <First S={S} tabs={tabs} /> : <Whole key={at} S={S} a={at} tabs={tabs} />;
}
// One year of the organization: its quarters side by side, the goals that take all of it, and its numbers.
function Whole({ S, a, tabs }: { S: State; a: string; tabs: React.ReactNode }) {
  const r = from(S, "year", a), t = today(), x = results(S, r), qs: Range[] = []; for (let q = from(S, "quarter", a); q.a <= r.z; q = shift(S, q, 1)) qs.push(q);
  const goals = x.goals.filter(g => gap(g.g.start, g.g.due) > 200), steps = qs.filter(q => q.z >= S.start).flatMap(q => beats(S, q).filter(b => b.later)), known = chapters(S);
  return <div className="page"><header className="top"><Art n="year" /><div><h1>{yearName(S, a)}</h1><p>{dates(r)}</p></div><a className="btn" href={resultsLink(r)}><Icon n="chart" />Results of the year</a></header>{tabs}
    <ul className="qcards">{qs.map(q => { const y = results(S, q), R = round(S, q.a), now = q.a <= t && q.z >= t, plan = known.includes(q.a), old = q.z < S.start, n = S.goals.filter(g => g.start <= q.z && g.due >= q.a).length; return <li key={q.a} className={(now ? "now" : q.a > t ? "ahead" : "") }><a href={plan ? "#plan/" + q.a : q.a > t || old ? undefined : resultsLink(q)}><small>{old ? "Before you started" : now ? "Now" : q.a > t ? "Starts " + brief(q.a) : R.closed ? "Closed" : q.z < add(S.start, 90) ? "First 90 days" : "Not closed yet"}</small><b>{nameOf(S, q)}</b>{R.focus && <p dir="auto">{R.focus}</p>}{y.any ? <dl>{y.facts.filter(f => ["kpi", "held", "goals", "wins"].includes(f.id) && f.v != null).map(f => <div key={f.id}><dd>{show(f)}</dd><dt>{f.l}</dt></div>)}</dl> : q.a > t && n > 0 && <p>{n} {n === 1 ? "goal runs" : "goals run"} into this quarter</p>}</a></li>; })}</ul>
    <section><header className="sec"><h2>Goals for the whole year</h2><a href="#kpis">Open goals</a></header>{goals.length ? <ul className="qgoals">{goals.map(({ g, to }) => <li key={g.id}><div><b dir="auto">{g.title}</b><strong>{to == null ? "Not recorded" : `${Math.round(to * 100)}%`}</strong></div><span className="gbar" aria-hidden="true"><i style={{ width: `${(to ?? 0) * 100}%` }} /></span><small>Due {nice(g.due)}</small></li>)}</ul> : <p className="calm">There is no goal for the whole year yet. One or two give every quarter a direction.</p>}</section>
    {steps.length > 0 && <section><header className="sec"><h2>What comes once a year</h2></header><ul className="rows">{steps.map(b => <li key={b.r.a + b.id} className="go"><a href={`#plan/${b.r.a}~${b.id}`}><span className="what"><b>{b.t}</b><small className={!b.done && b.due < t ? "late" : ""}>{b.done ? "Done" : (b.due < t ? "Was due " : "Due ") + nice(b.due)}</small></span>{b.done && <Dot t="good">Done</Dot>}<Icon n="right" /></a></li>)}</ul></section>}
    <Time S={S} r={(qs.filter(q => q.a <= t).at(-1) ?? qs[0])} /></div>;
}
function First({ S, tabs }: { S: State; tabs: React.ReactNode }) {
  const l = year(S), t = today(), day = dayOf(S), done = l.filter(x => x.done).length, late = l.filter(x => !x.done && x.due < t && day > 0).length, now = PARTS.findIndex(p => day <= p[1]), [open, setOpen] = useState(""), name = (x: typeof l[0]) => x.t;
  const label = Object.fromEntries(BOOK.LIFECYCLE.map(x => [x.id, x.t])), set = (id: string, f: (o: any) => void) => store.edit(s => f(into(s, "year", id)));
  return <div className="page"><header className="top"><Art n="year" /><div><h1>{day < 1 ? "Your first year" : `${done} of ${l.length} steps of the first year done`}</h1><p>The 90-day plan is the start. Steps the site can see in your records tick themselves.</p></div></header>{tabs}
    <div className="yearbar" role="img" aria-label={`Day ${Math.max(0, day)} of 365`}>{PARTS.map(([n, end], i) => <span key={n} className={i < now ? "past" : i === now && day > 0 ? "now" : ""} style={{ flexGrow: Math.min(365, end) - (i ? PARTS[i - 1][1] : 0) }}><i /><small>{n}</small></span>)}</div>
    {late > 0 && <Facts list={[[late, late === 1 ? "step is past its date" : "steps are past their date", "watch"]]} />}
    {PARTS.map(([n, end, why], i) => <section key={n}><header className="sec"><h2>{n}</h2></header><p className="lede">{why}</p><ul className="rows">{l.filter(x => { const d = BOOK.LIFECYCLE.find(y => y.id === x.id)!.due; return d <= end && d > (i ? PARTS[i - 1][1] : 0); }).map(x => <li key={x.id} className={x.done ? "done" : ""}><button className={"tick" + (x.done ? " on" : "")} aria-pressed={x.done} aria-label={`Done: ${label[x.id]}`} disabled={x.done && !x.by} onClick={() => set(x.id, o => { o.done = !o.done; o.date = o.done ? t : ""; })}>{x.done && <Icon n="check" />}</button><button className="what linky" aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? "" : x.id)}><b>{label[x.id]}</b><small className={!x.done && x.due < t && day > 0 ? "late" : ""}>{[x.done ? "Done" : (x.due < t ? "Was due " : "Due ") + nice(x.due), name(x) !== label[x.id] && name(x), S.more?.year?.[x.id]?.note].filter(Boolean).join(". ")}</small>{open === x.id && <span className="sr">Note below</span>}</button>{TO[x.id] && !x.done && <a className="btn small" href={"#" + TO[x.id]}>Open</a>}</li>)}</ul>{l.some(x => x.id === open && BOOK.LIFECYCLE.find(y => y.id === x.id)!.due <= end && BOOK.LIFECYCLE.find(y => y.id === x.id)!.due > (i ? PARTS[i - 1][1] : 0)) && <div className="part"><Live key={open} S={S} f={{ k: "note", l: `Note about "${label[open]}"`, t: "textarea", rows: 2 }} rec={S.more?.year?.[open]} save={(k, v) => set(open, o => put(o, k, v))} /></div>}</section>)}</div>;
}
export function Me({ S }: { S: State }) {
  const R = S.more?.readme ?? {}, parts = BOOK.README_SECTIONS as unknown as Part[], D = BOOK.README as Record<string, string>, all = parts.slice(1).flatMap(p => p.fields), full = all.filter(f => R[f.k]), text = all.filter(f => R[f.k]).map(f => `${f.l}\n${R[f.k]}`).join("\n\n");
  return <div className="page"><header className="top"><Art n="me" /><div><h1>How you work</h1><p>One page your team can read, so nobody has to guess. Share it in your first month.</p></div>{full.length > 0 && <button className="btn main" onClick={async () => { const ok = await copy(`How ${S.me.name || "I"} work${S.me.name ? "s" : ""}\n\n${text}`); store.toast(ok ? "Copied. Paste it where your team reads" : "Copying was blocked"); }}><Icon n="copy" />Copy the page</button>}</header>
    {full.length < all.length && <p className="hint">{full.length} of {all.length} parts written. Each empty part has an example you can start from and change.</p>}
    <div className="stack wide-gap">{parts.slice(1).map(p => <section key={p.title} className="part"><header className="sec"><h2>{p.title}</h2></header>{p.fields.map(f => <Live key={f.k} S={S} f={{ ...f, rows: 3, help: undefined }} rec={R} save={(k, v) => store.edit(s => put(into(s, "readme"), k, v))} extra={!R[f.k] && D[f.k] ? <button type="button" className="text" onClick={() => store.edit(s => { into(s, "readme")[f.k] = D[f.k]; })}>Start from an example</button> : null} />)}</section>)}
      <section className="part"><header className="sec"><h2>Shared</h2>{R.shared && <Dot t="good">Shared {nice(R.shared)}</Dot>}</header><Parts S={S} parts={[{ title: "Record it", fields: parts[0].fields }]} rec={R} path={["readme"]} /></section>
      <ForBoss S={S} /><Voices S={S} path={["self360"]} list={S.more?.self360 ?? []} who="mgr" name="you" /></div></div>;
}

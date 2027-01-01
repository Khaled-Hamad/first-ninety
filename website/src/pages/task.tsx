import { useEffect, useRef, useState } from "react";
import { Dialog, Field, Form, Icon, Text, copy } from "../ui/kit";
import { nice, soonIn, today } from "../lib/dates";
import { GUIDES, draftOf, inviteText, readBox, writeBox, type Box, type Guide } from "../lib/guides";
import { LINES, dayOf, next, steps, tasks, team, uid, type State, type Task } from "../lib/model";
import { CLAUDE } from "../lib/route";
import { store } from "../lib/store";
import { TaskForm } from "./plan";

// The page a task was opened from, so Back goes there.
export const came = { r: "today", name: "Today" };
const say = async (t: string) => store.toast(await copy(t) ? "Copied" : "Copying was blocked. Select the text instead.");
const mark = (id: string, done: boolean) => store.act(done ? "Task done" : "Task reopened", s => { s.work[id] = { ...s.work[id], done }; });

// A row opens the task. Completing it happens on the task's own page.
export function TaskRow({ S, x }: { S: State; x: Task }) {
  const t = today(), p = steps(S, x.id), begun = p.done > 0 || Object.values(S.work[x.id]?.f ?? {}).some(v => v.trim());
  return <li className={"go" + (x.done ? " done" : "")}><a href={"#task-" + x.id}><i className={"state" + (x.done ? " on" : "")} style={{ "--p": p.all ? p.done / p.all : 0 } as React.CSSProperties}>{x.done && <Icon n="check" />}</i><span className="what"><b dir="auto">{x.text}</b><small>{x.done ? "Done" : <><span className={x.due < t ? "late" : ""}>{x.due < t ? "Was due " + soonIn(x.due) : x.due === t ? "Due today" : "By " + soonIn(x.due)}</span>{p.done > 0 ? `, ${p.done} of ${p.all} steps done` : begun ? ", started" : GUIDES[x.id] ? `, about ${GUIDES[x.id].min} min` : ""}</>}</small>{x.note && <small dir="auto">{x.note}</small>}</span><Icon n="right" /></a></li>;
}

export function TaskPage({ S, id }: { S: State; id: string }) {
  const [edit, setEdit] = useState(false), all = tasks(S), x = all.find(t => t.id === id), g: Guide | undefined = GUIDES[id];
  useEffect(() => { if (x) document.title = `${x.text} · Manager360`; }, [x?.text]);
  if (!x) return <div className="page narrow"><header className="top"><div><h1>This task isn't in your plan</h1><p>It may have been removed. <a href="#plan">Open the plan</a></p></div></header></div>;
  const w = S.work[id] ?? {}, t = today(), auto = x.done && !w.done, left = all.filter(y => !y.done && y.id !== id && (dayOf(S) >= 1 || y.stage === "pre")), nx = left[0], own = w.todo ?? [], recall = (g?.recall?.(S) ?? []).filter(r => r[1].trim());
  const set = (f: (c: NonNullable<State["work"][string]>) => void) => store.edit(s => { const c = s.work[id] = { ...s.work[id] }; f(c); });
  return <div className="page task">
    <a className="back" href={"#" + came.r}><Icon n="left" />{came.name}</a>
    <header className="top"><div><h1 dir="auto">{x.text}</h1><p>{x.done ? "Done" : <span className={x.due < t ? "late" : ""}>{x.due < t ? "Was due " : x.due === t ? "Due " : "By "}{soonIn(x.due)}</span>}{g && !x.done && `, about ${g.min} minutes`}. {LINES[x.line]?.[0]}.</p></div><button className="btn" onClick={() => setEdit(true)}><Icon n="edit" />Edit</button></header>
    {g && <p className="why">{g.why}</p>}
    <div className="work">
      <div className="stack">
        <section><header className="sec"><h2>Steps</h2>{steps(S, id).all > 0 && <span>{steps(S, id).done} of {steps(S, id).all}</span>}</header>
          <ul className="steps">{g?.steps.map((s, i) => <li key={i}><label><input type="checkbox" checked={!!w.steps?.[i]} onChange={e => { const v = e.target.checked; set(c => { c.steps = { ...c.steps, [i]: v }; }); }} /><span>{s}</span></label></li>)}
            {own.map(o => <li key={o.id}><label><input type="checkbox" checked={o.done} onChange={e => { const v = e.target.checked; set(c => { c.todo = own.map(q => q.id === o.id ? { ...q, done: v } : q); }); }} /><span dir="auto">{o.text}</span></label><button className="round" aria-label={`Remove step: ${o.text}`} onClick={() => store.act("Step removed", s => { s.work[id] = { ...s.work[id], todo: own.filter(q => q.id !== o.id) }; })}><Icon n="x" /></button></li>)}</ul>
          <AddStep first={!g && !own.length} add={text => set(c => { c.todo = [...own, { id: uid(), text, done: false }]; })} /></section>
        {recall.length > 0 && <section><header className="sec"><h2>What you already wrote</h2></header><dl className="recall">{recall.map(([k, v]) => <div key={k}><dt>{k}</dt><dd dir="auto">{v}</dd></div>)}</dl></section>}
      </div>
      <div className="stack">
        {g?.tool === "invites" && <Invites S={S} />}
        {g?.tool === "keys" && <KeyList S={S} />}
        {g?.tool === "promises" && <Owed S={S} />}
        {g?.boxes && <Boxes S={S} id={id} g={g} />}
        {g?.tool === "search" && <Search name={readBox(S, id, "company")} />}
        {g?.drafts?.map((d, i) => <DraftBox key={i} S={S} id={id} i={i} practice={g.tool === "practice"} />)}
        {g?.links && <div className="links">{g.links.map(([l, r]) => <a className="btn" key={r} href={"#" + r}>{l}<Icon n="right" /></a>)}</div>}
        <Field label="Notes">{n => <Text id={n} area={3} value={x.note} onSave={v => set(c => { c.note = v; })} />}</Field>
      </div>
    </div>
    <footer className="finish">{x.done ? <><p className="ok"><Icon n="check" /><b>{auto ? "Done, because Your role is filled in." : "Done"}</b></p>{!auto && <button className="btn" onClick={() => mark(id, false)}>Reopen</button>}{nx && <a className="btn main" href={"#task-" + nx.id}>Next task<Icon n="right" /></a>}</> : <><p>{steps(S, id).done === steps(S, id).all && steps(S, id).all ? "All steps are ticked." : "Everything here saves as you go."}</p><button className="btn main" onClick={() => mark(id, true)}><Icon n="check" />Mark as done</button></>}</footer>
    {edit && <TaskForm S={S} t={x} first={1} close={() => setEdit(false)} />}</div>;
}
function AddStep({ add, first }: { add: (t: string) => void; first: boolean }) {
  const [v, setV] = useState("");
  return <form className="addstep" onSubmit={e => { e.preventDefault(); if (v.trim()) { add(v.trim()); setV(""); } }}><input aria-label={first ? "First step" : "Another step"} placeholder={first ? "What is the first small step?" : "Add your own step"} dir="auto" maxLength={200} autoComplete="off" value={v} onChange={e => setV(e.target.value)} /><button className="btn" disabled={!v.trim()}>Add step</button></form>;
}
function Boxes({ S, id, g }: { S: State; id: string; g: Guide }) {
  const open = g.boxes!.find(([k]) => /^[as]\d$/.test(k) && !readBox(S, id, k).trim());
  const one = ([k, label, kind, hint]: Box) => <Field key={k} label={label} hint={hint}>{n => <Text id={n} area={kind === "area" ? 3 : undefined} {...(kind === "time" ? { type: "time" } : {})} value={readBox(S, id, k)} onSave={v => store.edit(s => writeBox(s, id, k, v))} />}</Field>;
  return <section className="boxes"><header className="sec"><h2>{g.title ?? "Write it down"}</h2></header>
    {g.picks && open && <div className="picks"><small>Common ones, tap to use:</small>{g.picks.filter(p => !g.boxes!.some(([k]) => readBox(S, id, k) === p)).map(p => <button type="button" key={p} onClick={() => store.edit(s => writeBox(s, id, open[0], p))}>{p}</button>)}</div>}
    {g.boxes!.map(one)}</section>;
}
function DraftBox({ S, id, i, practice }: { S: State; id: string; i: number; practice: boolean }) {
  const d = GUIDES[id].drafts![i], text = draftOf(S, id, i), key = "draft" + i, changed = !!S.work[id]?.f?.[key], gaps = text.match(/\[[^\]]+\]/g)?.length ?? 0;
  return <section className="draft"><header className="sec"><h2>{d.t}</h2></header>
    <Text aria-label={d.t} area={Math.min(16, Math.max(3, text.split("\n").reduce((n, l) => n + Math.ceil((l.length + 1) / 58), 0) + 1))} value={text} onSave={v => store.edit(s => writeBox(s, id, key, v))} />
    <footer><button className="btn small main" onClick={() => void say(text)}><Icon n="copy" />Copy</button>{d.subject && <a className="btn small" href={`mailto:?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(text)}`}>Open in email</a>}<a className="btn small" href={CLAUDE + (practice ? "#speech" : "#document")} target="_blank" rel="noreferrer" onClick={() => void copy(text).then(ok => store.toast(ok ? "Copied. Paste it on the Claude page." : "Copying was blocked. Copy the text yourself first."))}>Improve with Claude</a>{changed && <button className="text" onClick={() => store.act("Draft written again", s => { const f = { ...s.work[id]?.f }; delete f[key]; s.work[id] = { ...s.work[id], f }; })}>Undo my changes</button>}{gaps > 0 && <small>{gaps} {gaps === 1 ? "gap" : "gaps"} to fill, shown in [brackets]</small>}</footer>
    {practice && <Practice text={text} />}</section>;
}
function Practice({ text }: { text: string }) {
  const [on, setOn] = useState(0), [n, setN] = useState(0), [last, setLast] = useState(0), ref = useRef<HTMLParagraphElement>(null), about = Math.max(5, Math.round(text.split(/\s+/).length / 2.3 / 5) * 5);
  useEffect(() => { if (!on) return; const t = setInterval(() => setN(Math.floor((Date.now() - on) / 1000)), 250); return () => clearInterval(t); }, [on]);
  useEffect(() => { if (on) ref.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }, [on]);
  const stop = () => { setLast(Math.max(1, Math.round((Date.now() - on) / 1000))); setOn(0); };
  return <div className="practice">{on ? <><p className="aloud" dir="auto" ref={ref}>{text}</p><div><b role="timer">{Math.floor(n / 60)}:{String(n % 60).padStart(2, "0")}</b><button className="btn light" onClick={stop}>Stop</button></div></> : <><p><b>{last ? `${last} seconds` : "Practice it aloud"}</b><span>{last ? last > 75 ? "Aim for under a minute. Cut one sentence and try again." : last < 20 ? "Quick. Slow down, and pause after your name." : "A good length. Say it once more without looking." : `It should take about ${about} seconds. Under a minute is best.`}</span></p><button className="btn light" onClick={() => { setN(0); setOn(Date.now()); }}>{last ? "Try again" : "Start"}</button></>}</div>;
}
function Search({ name }: { name: string }) {
  if (!name.trim()) return <p className="calm">Write the company name, and searches for its results, news and reviews appear here.</p>;
  return <section><header className="sec"><h2>Look it up</h2></header><div className="links">{[["Results and annual report", "annual report results"], ["Recent news", "news"], ["Customer reviews", "customer reviews"], ["Competitors", "competitors"]].map(([l, q]) => <a className="btn" key={l} target="_blank" rel="noreferrer" href={`https://www.google.com/search?q=${encodeURIComponent(name.trim() + " " + q)}`}>{l}</a>)}</div></section>;
}
function Invites({ S }: { S: State }) {
  const l = team(S);
  return <section><header className="sec"><h2>Your invitations</h2></header>{l.length ? <ul className="rows">{l.map(p => { const met = S.sessions.some(s => s.done && s.pid === p.id); return <li key={p.id}><a className="what" href={"#meet-person-" + p.id}><b dir="auto">{p.name}</b><small>{met ? "First 1:1 held" : nice(next(S, "person", p.id).date)}</small></a>{!met && <button className="btn small" aria-label={`Copy the invitation for ${p.name}`} onClick={() => void say(inviteText(S, p.id))}><Icon n="copy" />Copy</button>}</li>; })}</ul> : <p className="calm">Add the people who report to you, and an invitation with a date appears here for each of them.</p>}</section>;
}
function KeyList({ S }: { S: State }) {
  const [add, setAdd] = useState(false), l = S.keys.filter(k => k.status !== "met"), met = S.keys.length - l.length, move = (id: string, status: "booked" | "met") => store.act(status === "met" ? "Marked as met" : "Marked as booked", s => { s.keys.find(k => k.id === id)!.status = status; });
  return <section><header className="sec"><h2>Key people</h2><button className="btn small" onClick={() => setAdd(true)}><Icon n="plus" />Add</button></header>{l.length ? <ul className="rows">{l.map(k => <li key={k.id}><span className="what"><b dir="auto">{k.name || k.role}</b><small dir="auto">{[k.name && k.role, k.status === "booked" ? "booked" : "to meet"].filter(Boolean).join(", ")}</small></span><button className="btn small" onClick={() => move(k.id, k.status === "meet" ? "booked" : "met")}>{k.status === "meet" ? "Booked" : "Met"}</button></li>)}</ul> : <p className="calm">{met ? "You have met everyone on your list." : "Nobody on your list yet."}</p>}{met > 0 && l.length > 0 && <p className="muted">{met} already met</p>}
    {add && <Dialog title="Add a key person" onClose={() => setAdd(false)}><Form label="Add person" onSubmit={d => { if (!d.name && !d.role) return "Add a name or a role."; store.act("Person added", s => { s.keys.push({ id: uid(), name: d.name, role: d.role, status: "meet", date: "", note: d.note }); }); setAdd(false); }}><Field label="Name" hint="Leave it empty if you only know the role so far">{n => <input id={n} name="name" dir="auto" maxLength={120} autoComplete="off" />}</Field><Field label="Role or team">{n => <input id={n} name="role" dir="auto" maxLength={120} autoComplete="off" />}</Field><Field label="Why they matter">{n => <input id={n} name="note" dir="auto" maxLength={300} autoComplete="off" />}</Field></Form></Dialog>}</section>;
}
function Owed({ S }: { S: State }) {
  const l = S.promises.filter(p => !p.done && p.by === "me");
  return <section><header className="sec"><h2>What you promised</h2><a href="#promises">See all</a></header>{l.length ? <ul className="rows">{l.map(p => <li key={p.id}><span className="what"><b dir="auto">{p.text}</b><small>{p.due ? "Due " + soonIn(p.due) : "No date"}</small></span><button className="btn small" aria-label={`Kept: ${p.text}`} onClick={() => store.act("Promise kept", s => { s.promises.find(q => q.id === p.id)!.done = today(); })}>Kept</button></li>)}</ul> : <p className="calm">You have no open promises.</p>}</section>;
}

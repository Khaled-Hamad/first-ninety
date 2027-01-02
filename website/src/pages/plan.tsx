import { useEffect, useState } from "react";
import { Climb, ClimbKey } from "../ui/climb";
import { Dialog, Field, Form, Glide, Icon, copy } from "../ui/kit";
import { CalendarIn } from "./office";
import { gap, nice, soon, soonIn, today } from "../lib/dates";
import { LINES, PHASES, STAGES, dayOf, onDay, stageOf, tasks, uid, upcoming, withWhom, type State, type Task } from "../lib/model";
import { store } from "../lib/store";
import { openMark } from "./today";
import { TaskRow } from "./taskrow";
import { FIRST, chapters, current } from "../lib/rounds";
import { from, start90 } from "../lib/period";
import { results } from "../lib/results";
import { Chapters, Close, Quarter } from "./quarter";
import { PinSpots, Turn } from "../world/pages";
import { useReady, useWorld } from "../world/host";

export function Plan({ S, tab = "" }: { S: State; tab?: string }) { const [k, open] = tab.split("~"), at = chapters(S).includes(k) ? k : /^\d{4}-\d\d-\d\d$/.test(k) ? from(S, "quarter", k).a : current(S); return at === FIRST ? <First90 S={S} /> : <Quarter key={at} S={S} at={at} open={open} />; }
function First90({ S }: { S: State }) {
  const r = start90(S), over = dayOf(S) > 69;
  const three = useWorld(), w3 = useReady(), [show, setShow] = useState(-1); useEffect(() => { w3?.open(show); }, [w3, show]);
  const day = dayOf(S), now = stageOf(day), [at, setAt] = useState(now), [edit, setEdit] = useState(false), [cal, setCal] = useState(false), all = tasks(S), list = all.filter(t => t.stage === at), stage = STAGES.find(s => s.id === at)!, t = today(), ph = PHASES[Math.max(0, STAGES.indexOf(stage) - 1)], done = all.filter(x => x.done).length;
  return <div className="page">
    <header className="top"><div><h1>90-day plan</h1><p>{day < 1 ? `You start ${soon(S.start) === "Tomorrow" ? "tomorrow" : "on " + nice(S.start)}` : day > 90 ? "Your first 90 days are complete" : `Day ${day}, ${90 - day} to go`}</p></div><div className="acts"><button className="btn" onClick={() => setCal(true)}>Bring in your calendar</button><a className="btn" href="#settings"><Icon n="cal" />Day 1: {nice(S.start)}</a></div>{three && <div className="floors" role="group" aria-label="Open the mountain at a stage">{STAGES.slice(1).map((s, i) => { const l = all.filter(x => x.stage === s.id), d = l.filter(x => x.done).length; return <button key={s.id} aria-pressed={show === i} onClick={() => { setShow(show === i ? -1 : i); setAt(s.id); }}><b>{s.name}</b><small>{l.length && d === l.length ? "All done" : `${d} of ${l.length} done`}</small></button>; }).reverse()}</div>}{three && <><PinSpots S={S} /><Turn /></>}</header><Chapters S={S} at={FIRST} />
    {!three && <section className="night slim"><Climb S={S} h={220} go={openMark(S)} /><ClimbKey /></section>}
    {over && <Close S={S} k={FIRST} r={r} x={results(S, r)} />}
    {day <= 90 && <section><header className="sec"><h2>Coming up</h2><a className="btn small" href="#agendas">All agendas</a></header><ul className="next">{upcoming(S).slice(0, 4).map(n => <li key={n.key}><a href={"#meet-" + n.key} className={"t-" + n.tpl.track}><small className={n.date < t ? "late" : ""}>{soon(n.date)}</small><b><bdi>{withWhom(S, n.tpl, n.pid)}</bdi></b><span>{n.tpl.name}, {n.tpl.total} min</span></a></li>)}</ul></section>}
    <section><header className="sec"><h2>Your work plan</h2><span>{done} of {all.length} done</span></header>
      <div className="tabs glides" role="group" aria-label="Stage"><Glide on={at} />{STAGES.map(s => { const l = all.filter(x => x.stage === s.id), d = l.filter(x => x.done).length; return <button key={s.id} aria-pressed={at === s.id} onClick={() => { setAt(s.id); setShow(STAGES.indexOf(s) - 1); }}><b>{s.name}</b><i><u style={{ width: `${l.length ? d / l.length * 100 : 0}%` }} /></i><small>{d === l.length ? "All done" : `${l.length - d} to do`}{s.id === now ? ", now" : ""}</small></button>; })}</div>
      <p className="aim"><b>{stage.title}.</b> {stage.aim}</p>
      {at !== "pre" && <dl className="foci"><div className="t-manager"><dt>Your manager</dt><dd>{ph.manager}</dd></div><div className="t-person"><dt>Direct reports</dt><dd>{ph.person}</dd></div><div className="t-team"><dt>The whole team</dt><dd>{ph.team}</dd></div></dl>}
      <div className="lines">{Object.entries(LINES).map(([k, [name]]) => { const l = list.filter(x => x.line === k); return l.length > 0 && <section key={k}><h3>{name}</h3><ul className="rows">{l.map(x => <TaskRow key={x.id} S={S} x={x} />)}</ul></section>; })}</div>
      <p className="exit"><b>Ready to move on when:</b> {stage.exit}</p><div className="acts"><button className="btn" onClick={() => setEdit(true)}><Icon n="plus" />Add a task</button><button className="btn" onClick={async () => store.toast(await copy(share(stage, list)) ? `${stage.name} copied. Paste it into an email or a document.` : "Copying was blocked")}><Icon n="copy" />Copy this stage to share</button><button className="btn" onClick={async () => store.toast(await copy(["My first 90 days", ...STAGES.filter(x => x.id !== "pre").map(x => share(x, all.filter(t => t.stage === x.id)))].join("\n\n")) ? "The whole plan is copied" : "Copying was blocked")}><Icon n="copy" />Copy the whole plan</button></div></section>
    {cal && <CalendarIn S={S} close={() => setCal(false)} />}
    {edit && <TaskForm S={S} t={null} first={Math.max(1, Math.min(stage.day, Math.max(day, 1)))} close={() => setEdit(false)} />}</div>;
}
// Without your own notes, so it can go to your manager as it is.
const share = (s: (typeof STAGES)[number], l: Task[]) => [`${s.name}: ${s.title}`, s.aim, ...Object.entries(LINES).flatMap(([k, [name]]) => { const x = l.filter(t => t.line === k); return x.length ? ["", name, ...x.map(t => `${t.done ? "[x]" : "[ ]"} ${t.text} (${nice(t.due)})`)] : []; }), "", `Ready to move on when: ${s.exit}`].join("\n");
export function TaskForm({ S, t, first, close }: { S: State; t: Task | null; first: number; close: () => void }) {
  const was = t?.due ?? "";
  return <Dialog title={t ? "Edit task" : "Add a task"} onClose={close}><Form label={t ? "Save changes" : "Add task"} onSubmit={d => { if (!d.text) return "Write the task first."; if (!d.due) return "Choose a date."; const day = t && d.due === was ? t.day : Math.max(0, gap(S.start, d.due) + 1), id = t?.id ?? "own-" + uid();
    store.act(t ? "Changes saved" : "Task added", s => { s.work[id] = { ...s.work[id], text: d.text, line: d.line, note: d.note, day, ...(t ? {} : { own: true }) }; }); close(); }}>
    <Field label="Task">{id => <input id={id} name="text" dir="auto" maxLength={300} defaultValue={t?.text} />}</Field>
    <div className="pair"><Field label="Due">{id => <input id={id} name="due" type="date" defaultValue={t ? was : onDay(S, first)} />}</Field><Field label="Kind of work">{id => <select id={id} name="line" defaultValue={t?.line ?? "learn"}>{Object.entries(LINES).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}</select>}</Field></div>
    <Field label="Notes">{id => <textarea id={id} name="note" rows={3} dir="auto" defaultValue={t?.note} />}</Field>
    {t && <button type="button" className="text bad" onClick={() => { store.act("Task removed", s => { s.work[t.id] = { ...s.work[t.id], gone: true }; }); close(); }}>Remove this task</button>}</Form></Dialog>;
}

import { useEffect, useState } from "react";
import { Dialog, Empty, Field, Form, Icon, Text } from "../ui/kit";
import { nice, soon, today } from "../lib/dates";
import { meeting, next, uid, withWhom, type Meeting, type Session, type State, type Track } from "../lib/model";
import { store } from "../lib/store";
import { go } from "../lib/route";
import { PromiseForm } from "./people";

const stamp = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export function Meet({ S, k, sid }: { S: State; k?: string; sid?: string }) {
  const track = (k?.split("-")[0] ?? "manager") as Track, pid = k?.startsWith("person-") ? k.slice(7) : "", bad = k && (!["manager", "team", "person"].includes(track) || (track === "person" && !S.people.some(p => p.id === pid)));
  const n = !sid && !bad ? next(S, track, pid) : null, x = sid ? S.sessions.find(s => s.id === sid) : n ? S.sessions.find(s => !s.done && s.pid === pid && s.tpl === n.tpl.id) : undefined;
  if (bad || (sid && !x)) return <div className="page"><Empty t="This meeting isn't here" s="It may have been removed."><a className="btn" href="#plan">Back to the plan</a></Empty></div>;
  return <Agenda key={(k ?? "") + (sid ?? "") + (n?.tpl.id ?? "")} S={S} m={x ? meeting(x.tpl) : n!.tpl} x={x} pid={x?.pid ?? pid} date={x?.done ? x.date : n?.date ?? x!.date} k={n?.key ?? ""} />;
}
function Agenda({ S, m, x, pid, date, k }: { S: State; m: Meeting; x?: Session; pid: string; date: string; k: string }) {
  const [at, setAt] = useState(0), [run, setRun] = useState<number | null>(null), [, beat] = useState(0), [dlg, setDlg] = useState<"" | "date" | "promise" | "finish" | "drop">(""), seg = m.segs[at], who = withWhom(S, m, pid), back = pid ? "person-" + pid : m.track === "person" ? "people" : "plan", [id] = useState(() => x?.id ?? uid());
  useEffect(() => { if (run == null) return; const t = setInterval(() => beat(n => n + 1), 1000); return () => clearInterval(t); }, [run]);
  // Writing the first note starts the record.
  const note = (f: (s: Session) => void) => store.edit(s => { let y = s.sessions.find(q => q.id === id); if (!y) s.sessions.push(y = { id, tpl: m.id, pid, date: today(), done: false, answers: {}, notes: {}, asked: [] }); f(y); });
  const spent = run == null ? 0 : (Date.now() - run) / 1000, before = m.segs.slice(0, at).reduce((a, s) => a + s.m, 0), full = (i: number) => !!x && (!!x.notes[i]?.trim() || Object.entries(x.answers).some(([q, v]) => q.startsWith(i + ".") && v.trim()));
  const over = run != null && spent > (before + seg.m) * 60;
  return <div className="page meet"><a className="back" href={"#" + back}><Icon n="left" />{pid ? who : m.track === "person" ? "People" : "90-day plan"}</a>
    <header className={"night mh t-" + m.track}><div><small>{x?.done ? "Held " + nice(x.date) : soon(date)}, {m.total} minutes</small><h1><bdi>{who}</bdi>: {m.name.toLowerCase()}</h1><p>{m.goal}</p></div>
      <div className="mh-b">{!x?.done && <>{run == null ? <button className="btn light" onClick={() => setRun(Date.now())}><Icon n="clock" />Start the clock</button> : <p className={"clock" + (over ? " over" : "")} role="timer"><b>{stamp(spent)}</b><span>of {m.total}:00</span></p>}{k && <button className="btn ghost" onClick={() => setDlg("date")}>Change the date</button>}</>}</div></header>
    <div className="mgrid"><nav aria-label="Agenda"><ol className="agenda">{m.segs.map((s, i) => <li key={i} style={{ "--m": s.m } as React.CSSProperties}><button aria-current={i === at ? "step" : undefined} onClick={() => setAt(i)}><span>{s.t}</span><small>{full(i) ? <Icon n="check" /> : `${s.m} min`}</small></button></li>)}</ol></nav>
      <section className="talk" key={at}><h2>{seg.t}</h2><p className="muted">{seg.m} minutes{seg.p.length > 4 ? ". Choose the ones that matter most; you won't need them all." : ""}</p>{seg.tip && <p className="hint">{seg.tip}</p>}
        <ul>{seg.p.map((q, i) => <Ask key={q} q={q} v={x?.answers[`${at}.${i}`] ?? ""} save={v => note(s => { if (v.trim()) s.answers[`${at}.${i}`] = v; else delete s.answers[`${at}.${i}`]; })} />)}</ul>
        <Field label="Notes">{fid => <Text id={fid} area={4} value={x?.notes[at] ?? ""} onSave={v => note(s => { if (v.trim()) s.notes[at] = v; else delete s.notes[at]; })} />}</Field>
        <footer><button className="btn" onClick={() => setDlg("promise")}><Icon n="plus" />Add a promise</button><span />{at > 0 && <button className="btn" onClick={() => setAt(at - 1)}>Back</button>}{at < m.segs.length - 1 ? <button className="btn main" onClick={() => setAt(at + 1)}>Next: {m.segs[at + 1].t.toLowerCase()}</button> : !x?.done && <button className="btn main" onClick={() => setDlg("finish")}>Finish</button>}</footer></section></div>
    {x && <button className="text bad" onClick={() => setDlg("drop")}>Delete these notes</button>}
    {dlg === "promise" && <PromiseForm S={S} who={pid || (m.track === "team" ? "team" : "boss")} close={() => setDlg("")} />}
    {dlg === "date" && <Dialog title="When do you meet?" onClose={() => setDlg("")}><Form label="Save date" onSubmit={d => { if (!d.date) return "Choose a date."; store.act("Date saved", s => { s.dates[k] = d.date; }); setDlg(""); }}><Field label="Date">{fid => <input id={fid} name="date" type="date" defaultValue={date} />}</Field></Form></Dialog>}
    {dlg === "finish" && <Dialog title="Finish this meeting" onClose={() => setDlg("")}><p>Your notes are kept, and the next meeting gets planned.</p><Form label="Finish" onSubmit={d => { if (!d.date) return "Choose the date it was held."; go(back); store.act("Meeting saved", s => { let y = s.sessions.find(q => q.id === id); if (!y) s.sessions.push(y = { id, tpl: m.id, pid, date: d.date, done: true, answers: {}, notes: {}, asked: [] }); y.done = true; y.date = d.date; if (k) delete s.dates[k]; }); }}><Field label="Held on">{fid => <input id={fid} name="date" type="date" defaultValue={today()} max={today()} />}</Field></Form></Dialog>}
    {dlg === "drop" && <Dialog title="Delete these notes?" onClose={() => setDlg("")}><p>Everything written in this meeting goes. Promises stay.</p><Form label="Delete" danger onSubmit={() => { go(back); store.act("Notes deleted", s => { s.sessions = s.sessions.filter(q => q.id !== id); }); }}>{null}</Form></Dialog>}</div>;
}
function Ask({ q, v, save }: { q: string; v: string; save: (v: string) => void }) { const [open, setOpen] = useState(!!v); return <li className={open ? "open" : ""}><button aria-expanded={open} onClick={() => setOpen(!open || !!v)}><span>{q}</span><Icon n={open ? "edit" : "plus"} /></button>{open && <Text area={2} autoFocus={!v} aria-label={`Answer: ${q}`} placeholder={q.includes("?") ? "What they said" : "Notes"} value={v} onSave={save} />}</li>; }

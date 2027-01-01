import { useState } from "react";
import { Dialog, Empty, Field, Form, Icon, Ring } from "../ui/kit";
import { nice, soon, soonIn, today } from "../lib/dates";
import { SITUATIONS, lastMet, meeting, next, team, uid, withWhom, type Person, type Promise_, type State } from "../lib/model";
import { store } from "../lib/store";
import { go } from "../lib/route";
import { forget } from "../lib/more";
import { MateTab, Mood, PersonTabs, PTABS, Quick, Said } from "./mate";
import { MyLeave } from "./leave";
import { Joiners } from "./first";

export function People({ S }: { S: State }) {
  const [add, setAdd] = useState(false), t = today(), gone = S.people.filter(p => p.left), series = ["manager", "team"] as const;
  return <div className="page"><header className="top"><div><h1>People & 1:1s</h1><p>{team(S).length ? `${team(S).length} ${team(S).length === 1 ? "person reports" : "people report"} to you` : "Your team, your manager and every conversation"}</p></div><button className="btn main" onClick={() => setAdd(true)}><Icon n="plus" />Add a person</button></header>
    <ul className="duo">{series.map(k => { const n = next(S, k); return <li key={k}><a href={"#meet-" + k} className={"night t-" + k}><small>{soon(n.date)}</small><b><bdi>{withWhom(S, n.tpl, "")}</bdi></b><span>{n.tpl.name}, {n.tpl.total} minutes</span></a></li>; })}</ul>
    {team(S).length ? <ul className="cards">{team(S).map(p => { const n = next(S, "person", p.id), owed = S.promises.filter(x => x.who === p.id && !x.done && x.by === "me").length; return <li key={p.id}><a href={"#person-" + p.id}><Ring S={S} p={p} /><span><b><bdi>{p.name}</bdi></b><small dir="auto">{p.role || "Role not added"}</small></span><span className="foot"><span className={n.date < t ? "late" : ""}>{n.date < t ? "Was due " + soonIn(n.date) : soon(n.date)}</span>{owed > 0 && <span>{owed} {owed === 1 ? "promise" : "promises"} open</span>}</span></a></li>; })}</ul>
      : <Empty t="Nobody here yet" s="Add each person who reports to you. A name is enough to start, and the site plans a series of five 1:1s for them."><button className="btn main" onClick={() => setAdd(true)}>Add a person</button></Empty>}
    <Joiners S={S} />
    {gone.length > 0 && <details className="fold"><summary>Left the team ({gone.length})</summary><ul className="rows">{gone.map(p => <li key={p.id}><span className="what"><b><bdi>{p.name}</bdi></b></span><a className="btn small" href={"#person-" + p.id}>Open</a></li>)}</ul></details>}
    {add && <PersonForm p={null} close={() => setAdd(false)} />}</div>;
}
function PersonForm({ p, close }: { p: Person | null; close: () => void }) {
  return <Dialog title={p ? "Edit person" : "Add a person"} onClose={close}><Form label={p ? "Save changes" : "Add person"} onSubmit={d => { if (!d.name) return "Add a name first."; const v = { name: d.name, role: d.role, start: d.start, kind: d.kind };
    store.act(p ? "Changes saved" : `${d.name} added`, s => { if (p) { const x = s.people.find(q => q.id === p.id)!; Object.assign(x, v); if (d.left) x.left = true; else delete x.left; } else { s.people.push({ id: uid(), ...v, added: today() }); s.role.team = false; } }); close(); }}>
    <Field label="Name">{id => <input id={id} name="name" dir="auto" maxLength={120} defaultValue={p?.name} />}</Field><Field label="Role">{id => <input id={id} name="role" dir="auto" maxLength={120} defaultValue={p?.role} />}</Field>
    <div className="pair"><Field label="Joined on">{id => <input id={id} name="start" type="date" defaultValue={p?.start} />}</Field><Field label="Situation">{id => <select id={id} name="kind" defaultValue={p?.kind ?? "none"}>{Object.entries(SITUATIONS).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}</select>}</Field></div>
    {p && <label className="check"><input type="checkbox" name="left" defaultChecked={p.left} />Has left the team</label>}</Form></Dialog>;
}
export function PersonPage({ S, id, tab }: { S: State; id: string; tab: string }) {
  const p = S.people.find(x => x.id === id), [dlg, setDlg] = useState<"" | "edit" | "drop" | "note">(""), t = today(); if (!p) return <div className="page"><Empty t="This person isn't here" s="They may have been removed."><a className="btn" href="#people">Back to people</a></Empty></div>;
  const at = PTABS.some(t => t[0] === tab) ? tab : "", n = next(S, "person", id), held = S.sessions.filter(s => s.pid === id && s.done).sort((a, b) => b.date.localeCompare(a.date)), sit = SITUATIONS[p.kind] ?? SITUATIONS.none;
  return <div className="page"><a className="back" href="#people"><Icon n="left" />People</a>
    <header className="who"><Ring S={S} p={p} size={104} /><div><h1><bdi>{p.name}</bdi></h1><p dir="auto">{p.role || "Role not added"}{lastMet(S, id) ? `. Last 1:1 ${nice(lastMet(S, id)!)}` : ""}</p></div><div className="acts"><button className="btn" onClick={() => setDlg("edit")}><Icon n="edit" />Edit</button><button className="btn main" onClick={() => setDlg("note")}><Icon n="plus" />Quick note</button></div></header>
    <PersonTabs id={id} at={at} />{at && <MateTab S={S} p={p} tab={at} />}{at === "details" && <MyLeave S={S} pid={id} />}
    {!at && <>{!p.left && <section className="night strip"><div><small>{n.date < t ? "Was due " + soonIn(n.date) : soon(n.date)}</small><h2>{n.tpl.name}</h2><p>{n.tpl.goal}</p></div><a className="btn light" href={"#meet-" + n.key}>Open the agenda</a></section>}
    <div className="two"><div className="stack"><section><header className="sec"><h2>What you talked about</h2><span>{held.length || ""}</span></header>{held.length ? <ol className="log">{held.map(s => <li key={s.id}><a href={"#session-" + s.id}><small>{nice(s.date)}</small><b>{meeting(s.tpl).name}</b></a>{[...Object.values(s.answers), ...Object.values(s.notes)].filter(Boolean).slice(0, 2).map((x, i) => <p key={i} dir="auto">{x}</p>)}</li>)}</ol> : <p className="calm">Your notes appear here after the first 1:1.</p>}</section></div>
      <div className="stack"><Promises S={S} who={id} />{p.kind !== "none" && <section className="advice"><h2>{sit[0]}</h2><p>{sit[1]}</p></section>}<Mood S={S} p={p} /><Said S={S} id={id} /></div></div></>}
    {dlg === "note" && <Quick S={S} pid={id} close={() => setDlg("")} />}{dlg === "edit" && <PersonForm p={p} close={() => setDlg("")} />}
    {at === "details" && <button className="text bad" onClick={() => setDlg("drop")}>Remove {p.name.split(" ")[0]} and their notes</button>}
    {dlg === "drop" && <Dialog title={`Remove ${p.name}?`} onClose={() => setDlg("")}><p>This removes everything about them: 1:1 notes, promises, growth, reviews, leave and private notes. To keep them, choose Edit and mark that they have left the team.</p><Form label="Remove" danger onSubmit={() => { go("people"); store.act(`${p.name} removed`, s => { s.people = s.people.filter(x => x.id !== id); s.sessions = s.sessions.filter(x => x.pid !== id); s.promises = s.promises.filter(x => x.who !== id); delete s.dates["person-" + id]; forget(s, id); }); }}>{null}</Form></Dialog>}</div>;
}

/* promises, for one person or for everyone */
export function Promises({ S, who, all }: { S: State; who?: string; all?: boolean }) {
  const [add, setAdd] = useState(false), t = today(), open = S.promises.filter(p => !p.done && (all || p.who === who)).sort((a, b) => (a.due || "9").localeCompare(b.due || "9")), name = (p: Promise_) => p.who === "boss" ? S.me.boss || "Your manager" : p.who === "team" ? "The team" : S.people.find(x => x.id === p.who)?.name ?? p.who;
  const list = (by: "me" | "them", h: string) => { const l = open.filter(p => p.by === by); return (all || l.length > 0) && <section><h3>{h}</h3>{l.length ? <ul className="rows">{l.map(p => <li key={p.id}><button className="tick" aria-label={`Mark as kept: ${p.text}`} onClick={() => store.act("Promise kept", s => { s.promises.find(x => x.id === p.id)!.done = t; })} /><span className="what"><b dir="auto">{p.text}</b><small className={p.due && p.due < t ? "late" : ""}>{[all && name(p), p.due && (p.due < t ? "was due " : "due ") + soonIn(p.due)].filter(Boolean).join(", ").replace(/^./, c => c.toUpperCase()) || "No date"}</small></span><button className="round" aria-label={`Delete: ${p.text}`} onClick={() => store.act("Promise deleted", s => { s.promises = s.promises.filter(x => x.id !== p.id); })}><Icon n="trash" /></button></li>)}</ul> : <p className="calm">Nothing open.</p>}</section>; };
  return <section><header className="sec"><h2>{all ? "Open promises" : "Promises"}</h2><button className="btn small" onClick={() => setAdd(true)}><Icon n="plus" />Add</button></header>{open.length || all ? <div className={all ? "lines" : "stack"}>{list("me", "You promised")}{list("them", "They promised")}</div> : <p className="calm">No open promises.</p>}
    {add && <PromiseForm S={S} who={who ?? ""} close={() => setAdd(false)} />}</section>;
}
export function PromiseForm({ S, who, close }: { S: State; who: string; close: () => void }) {
  return <Dialog title="Add a promise" onClose={close}><Form label="Add promise" onSubmit={d => { if (!d.text) return "Write the promise first."; store.act("Promise added", s => { s.promises.push({ id: uid(), text: d.text, by: d.by as "me", who: d.who, due: d.due, done: "" }); }); close(); }}>
    <Field label="What was promised">{id => <input id={id} name="text" dir="auto" maxLength={300} />}</Field><div className="pair"><Field label="Who promised">{id => <select id={id} name="by"><option value="me">I did</option><option value="them">They did</option></select>}</Field><Field label="With">{id => <select id={id} name="who" defaultValue={who || "boss"}><option value="boss">{S.me.boss || "Your manager"}</option><option value="team">The team</option>{team(S).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}</Field></div>
    <Field label="Due" hint="Optional">{id => <input id={id} name="due" type="date" />}</Field></Form></Dialog>;
}
export function PromisesPage({ S }: { S: State }) { const kept = S.promises.filter(p => p.done).length; return <div className="page"><header className="top"><div><h1>Promises</h1><p>{kept} kept so far. Small ones kept quickly build the most trust.</p></div></header><Promises S={S} all /></div>; }

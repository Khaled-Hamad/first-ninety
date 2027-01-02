// What a 1:1 is for besides its questions: how they are, what is in the way, feedback, and topics for next time.
import { useState } from "react";
import { Icon, Text } from "../ui/kit";
import { List, Seg } from "../ui/forms";
import { frame, mate, rows, type Rec, type Spec } from "../lib/more";
import { oldId } from "../lib/old";
import { uid, type State } from "../lib/model";
import { nice, today } from "../lib/dates";
import { store } from "../lib/store";

export const BLOCK: Spec[] = [{ k: "text", l: "What is in the way", t: "text", req: true }, { k: "type", l: "Kind", t: "select", o: ["Permissions", "Vendor delay", "Cross-team dependency", "Scope creep", "Tooling", "Other"] }, { k: "needsMe", l: "Does it need you?", t: "chips", o: ["Yes", "No"] }, { k: "owner", l: "Who clears it", t: "text" }, { k: "status", l: "Status", t: "chips", o: ["Open", "In progress", "Cleared"] }];
export const SAID: Spec[] = [{ k: "dir", l: "From", t: "chips", o: [{ v: "Manager → Engineer", l: "You to them" }, { v: "Engineer → Manager", l: "Them to you" }] }, { k: "kind", l: "Kind", t: "chips", o: [{ v: "Reinforcing", l: "Keep doing this" }, { v: "Redirecting", l: "Change this" }] }, { k: "situation", l: "When it happened", t: "text" }, { k: "behavior", l: "What was done", t: "text", req: true }, { k: "impact", l: "What it led to", t: "text" }];
export function CheckIn({ S, pid, sid, date, touch }: { S: State; pid: string; sid: string; date: string; touch: () => void }) {
  const id = "c-" + oldId(sid), m = mate(S, pid), c: Rec = m.checks.find(x => x.id === id) ?? { id }, f = frame(S);
  const save = (k: string, v: unknown) => { touch(); store.edit(s => { const l = rows(s, "people", pid, "checks"); let x = l.find(x => x.id === id); if (!x) l.push(x = { id, date, energy: "", fatigue: "", pulse: {}, note: "" }); x[k] = v; }); };
  return <section className="part chk"><header className="sec"><h2>How they are</h2><span>Two minutes at the start</span></header><div className="two"><div className="stack tight">
    {([["energy", "Workload", ["Light", "Balanced", "Heavy"]], ["fatigue", "Tired from shifts or on-call?", ["None", "Some", "High"]]] as const).map(([k, l, o]) => <div className="field" key={k}><span className="lb">{l}</span><Seg name={l} value={c[k]} opts={o.map(v => ({ v, l: v === "None" ? "No" : v === "High" ? "Very" : v }))} onPick={v => save(k, v)} /></div>)}
    <div className="field"><label htmlFor={id + "w"}>Best thing since last time</label><Text id={id + "w"} value={c.win ?? ""} onSave={v => save("win", v)} /></div><div className="field"><label htmlFor={id + "n"}>About their workload</label><Text id={id + "n"} value={c.note ?? ""} placeholder="Three night shifts in a row" onSave={v => save("note", v)} /></div></div>
    <div className="stack tight">{f.pulseDims.map(d => <div className="rate" key={d}><span>{d}</span><Seg small name={d} value={c.pulse?.[d]} opts={["1", "2", "3", "4", "5"].map(v => ({ v, l: v }))} onPick={v => { const p = { ...c.pulse }; if (v) p[d] = +v; else delete p[d]; save("pulse", p); }} /></div>)}</div></div>
    <div className="two"><List S={S} path={["people", pid, "blockers"]} title="In their way" one="blocker" pid={pid} cols={BLOCK} empty="Nothing is in their way." seed={() => ({ date: today(), status: "Open", needsMe: "Yes" })} sort={(a, b) => +(a.status === "Cleared") - +(b.status === "Cleared")} line={b => ({ t: b.text, s: [b.needsMe === "Yes" && b.status !== "Cleared" ? "Needs you" : "", b.type, b.owner].filter(Boolean).join(", "), tag: b.status === "Cleared" ? <span className="tag g-good">Cleared</span> : null })} />
      <List S={S} path={["people", pid, "feedback"]} title="Feedback" one="feedback" pid={pid} cols={SAID} empty="Say what happened, what they did and what it led to." seed={() => ({ date: today(), dir: "Manager → Engineer", kind: "Reinforcing" })} sort={(a, b) => String(b.date).localeCompare(a.date)} line={x => ({ t: x.behavior, s: [String(x.dir).startsWith("Engineer") ? "From them to you" : x.kind === "Redirecting" ? "To change" : "To keep", x.date && nice(x.date)].filter(Boolean).join(", ") })} /></div></section>;
}
// Topics wait here until the next meeting of this series.
export function Topics({ S, k }: { S: State; k: string }) {
  const l = (S.more?.topics?.[k] ?? []) as Rec[], [v, setV] = useState("");
  return <section className={"topics" + (l.length ? "" : " none")}><header className="sec"><h2>Topics for this meeting</h2></header>{l.length > 0 && <ul className="rows">{l.map(t => <li key={t.id}><button className={"tick" + (t.done ? " on" : "")} aria-pressed={!!t.done} aria-label={`Talked about: ${t.text}`} onClick={() => store.edit(s => { const x = rows(s, "topics", k).find(x => x.id === t.id); x.done = !x.done; })} /><span className="what"><b dir="auto">{t.text}</b></span><button className="round" aria-label={`Remove: ${t.text}`} onClick={() => store.act("Topic removed", s => { const a = rows(s, "topics", k); a.splice(a.findIndex(x => x.id === t.id), 1); })}><Icon n="trash" /></button></li>)}</ul>}
    <form className="addline" onSubmit={e => { e.preventDefault(); if (!v.trim()) return; store.edit(s => { rows(s, "topics", k).push({ id: uid(), text: v.trim(), done: false }); }); setV(""); }}><input value={v} dir="auto" maxLength={300} aria-label="Add a topic" placeholder="Something you want to bring up" onChange={e => setV(e.target.value)} /><button className="btn">Add</button></form></section>;
}

// Chooses a period: ready ones, earlier and later with the arrows, or any two dates.
import { useState } from "react";
import { Dialog, Field, Form, Icon } from "./kit";
import { dates, nameOf, ready, shift, start90, type Range } from "../lib/period";
import { today } from "../lib/dates";
import type { State } from "../lib/model";
export function Own({ r, close, pick }: { r: Range; close: () => void; pick: (r: Range) => void }) {
  return <Dialog title="Choose the dates" onClose={close}><Form label="Show these dates" onSubmit={d => { if (!d.a || !d.z) return "Choose both dates."; if (d.a > d.z) return "The first date has to come before the last one."; pick({ a: d.a, z: d.z }); close(); }}><div className="pair"><Field label="From">{id => <input id={id} name="a" type="date" defaultValue={r.a} />}</Field><Field label="To">{id => <input id={id} name="z" type="date" defaultValue={r.z} />}</Field></div></Form></Dialog>;
}
export function PeriodBar({ S, r, pick }: { S: State; r: Range; pick: (r: Range) => void }) {
  const [own, setOwn] = useState(false), all = ready(S), now = today() <= start90(S).z, l = now ? [...all.filter(x => x.id === "first"), ...all.filter(x => x.id !== "first")] : all, at = l.find(x => x.a === r.a && x.z === r.z);
  return <div className="pbar" role="group" aria-label="Period">{l.map(x => <button key={x.id} aria-pressed={x === at} onClick={() => pick({ a: x.a, z: x.z })}>{x.l}</button>)}<button aria-pressed={!at} onClick={() => setOwn(true)}><Icon n="cal" />Choose dates</button>{own && <Own r={r} close={() => setOwn(false)} pick={pick} />}</div>;
}
export function Steps({ S, r, pick }: { S: State; r: Range; pick: (r: Range) => void }) { const b = shift(S, r, -1), n = shift(S, r, 1); return <div className="psteps"><button className="round" aria-label={`Earlier: ${nameOf(S, b)}`} title={nameOf(S, b)} onClick={() => pick(b)}><Icon n="left" /></button><button className="round" disabled={n.a > today()} aria-label={`Later: ${nameOf(S, n)}`} title={nameOf(S, n)} onClick={() => pick(n)}><Icon n="right" /></button></div>; }
// The smaller form for pages where everything up to now is the usual choice.
export function PeriodPick({ S, r, pick }: { S: State; r: Range | null; pick: (r: Range | null) => void }) {
  const [own, setOwn] = useState(false), l = ready(S), at = r && l.find(x => x.a === r.a && x.z === r.z);
  return <div className="ppick"><Icon n="cal" /><label><span>Period</span><select value={!r ? "" : at?.id ?? "own"} onChange={e => { const v = e.target.value, x = l.find(y => y.id === v); if (v === "own" || v === "change") setOwn(true); else pick(x ? { a: x.a, z: x.z } : null); }}><option value="">Everything up to now</option>{l.map(x => <option key={x.id} value={x.id}>{x.l}: {nameOf(S, x)}</option>)}{r && !at && <option value="own">{nameOf(S, r)}</option>}<option value="change">Choose dates…</option></select></label>{r && <small>{dates(r)}</small>}{own && <Own r={r ?? l[2]} close={() => setOwn(false)} pick={pick} />}</div>;
}

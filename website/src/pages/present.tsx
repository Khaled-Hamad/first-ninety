// The leadership pack on the whole screen, one point at a time, with what to say kept for you.
import { useEffect, useRef, useState } from "react";
import { engine, seal } from "../lib/engine";
import { Icon } from "../ui/kit";
import { look } from "../lib/files/doc";
import type { State } from "../lib/model";
type Slide = { k: string; html: string; say: string };
export function Present({ S, close }: { S: State; close: () => void }) {
  const [l, setL] = useState<Slide[]>([]), [i, setI] = useState(0), [notes, setNotes] = useState(false), [err, setErr] = useState(false), ref = useRef<HTMLDialogElement>(null), b = S.more?.brand, L = look(b), step = (n: number) => setI(x => Math.max(0, Math.min(l.length - 1, x + n))), t = useRef(0), x = l[i];
  useEffect(() => { const d = ref.current!; d.showModal(); d.requestFullscreen?.().catch(() => {}); const f = () => { if (!document.fullscreenElement) close(); }; const w = setTimeout(() => addEventListener("fullscreenchange", f), 800); return () => { clearTimeout(w); removeEventListener("fullscreenchange", f); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); d.close(); }; }, []);
  useEffect(() => { let on = true; engine(S, true).then(e => { if (on) setL(e.slides()); }).catch(e => { console.warn(e); if (on) setErr(true); }); return () => { on = false; }; }, []);
  const key = (e: React.KeyboardEvent) => { const m = ({ ArrowRight: 1, PageDown: 1, " ": 1, ArrowLeft: -1, PageUp: -1 } as Record<string, number>)[e.key]; if (m && !(e.key === " " && (e.target as HTMLElement).closest("button"))) { e.preventDefault(); step(m); } else if (e.key === "Home") setI(0); else if (e.key === "End") setI(l.length - 1); else if (e.key.toLowerCase() === "n") setNotes(!notes); };
  return <dialog ref={ref} className="pres" aria-label="Presentation" onKeyDown={key} onCancel={e => { e.preventDefault(); close(); }} style={{ "--p1": "#" + L.primary, "--p2": "#" + L.accent } as React.CSSProperties}>
    <div className="pr-stage" onTouchStart={e => { t.current = e.touches[0].clientX; }} onTouchEnd={e => { const d = e.changedTouches[0].clientX - t.current; if (Math.abs(d) > 60) step(d < 0 ? 1 : -1); }}>{err ? <p>The slides couldn't be made. Close this and try again.</p> : !x ? <p role="status">Getting the slides ready…</p> : <article key={i} className={"pr-slide" + (x.k === "cover" ? " first" : "")} aria-live="polite"><header>{x.k !== "cover" && <span>{x.k}</span>}{b?.logo && <img src={b.logo} alt={b.name || ""} />}</header><div dangerouslySetInnerHTML={{ __html: seal(x.html) }} /></article>}</div>
    {notes && x && <aside className="pr-notes"><b>What to say</b><p dir="auto">{x.say || "Nothing for this one."}</p></aside>}
    <footer><button className="round" aria-label="Back" disabled={!i} onClick={() => step(-1)}><Icon n="left" /></button><span>{l.length ? `${i + 1} of ${l.length}` : ""}</span><button className="round" aria-label="Next" disabled={i >= l.length - 1} onClick={() => step(1)}><Icon n="right" /></button><nav aria-label="Slides">{l.map((s, j) => <button key={j} aria-label={`Slide ${j + 1}: ${s.k === "cover" ? "title" : s.k}`} aria-current={j === i ? "step" : undefined} onClick={() => setI(j)} />)}</nav><button className="btn" aria-pressed={notes} onClick={() => setNotes(!notes)}>What to say</button><button className="btn" onClick={close}>Close</button></footer></dialog>;
}

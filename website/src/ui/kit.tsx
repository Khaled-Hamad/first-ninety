import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { MEETINGS, type Person, type State } from "../lib/model";
import { Art } from "./art";
import { byKey, still, useGlide } from "./motion";

const P: Record<string, string> = {
  sun: "M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400", pin: "M12 21c-4.500-4.500-7-7.800-7-11a7 7 0 0 1 14 0c0 3.200-2.500 6.500-7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", plan: "M4 19c6 0 5-13 16-14M4 19h16", people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.4-4 3-6 6.5-6s6.100 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.600 3.500 5.500", chart: "M4 4v16h16M8 15l4-5 3 3 5-7",
  key: "M12 3l2.600 5.600 6 .8-4.400 4.200 1.100 6-5.300-3-5.300 3 1.100-6L3.400 9.400l6-.8z", book: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11", role: "M4 8h16v11H4zM9 8V5h6v3M4 13h16", check: "M5 12.500l4.500 4.500L19 7.500", words: "M4 5h16v11H9l-5 4z", gear: "M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM6 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0z",
  bars: "M5 20V11M12 20V4M19 20v-6", plus: "M12 5v14M5 12h14", x: "M6 6l12 12M18 6L6 18", search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.500 4.500", right: "M9 5l7 7-7 7", left: "M15 5l-7 7 7 7", edit: "M4 20l1-4L16 5l3 3L8 19zM13.500 7.500l3 3", lock: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3", cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", more: "M5 12h.01M12 12h.01M19 12h.01", copy: "M8 8h11v12H8zM5 16V4h11", warn: "M12 4l9 16H3zM12 10v4M12 17v.01", down: "M12 4v11M7 11l5 5 5-5M5 20h14", up: "M12 20V9M7 13l5-5 5 5M5 4h14", clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2", bell: "M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4", above: "M6 15l6-6 6 6", below: "M6 9l6 6 6-6", grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM17 14v6M14 17h6", heart: "M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 11.500 19 15 12 20z", file: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6", flag: "M5 21V4h13l-3 4 3 4H5", week: "M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4M12 8v4l3 2", me: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.6-4.500 3.500-6.500 7.500-6.500s6.900 2 7.500 6.500", trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"
};
export const Icon = ({ n }: { n: string }) => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={P[n]} /></svg>;
export const Logo = () => <svg className="logo" viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="116" fill="#1f6fe5" /><g fill="none" stroke="#fff" strokeWidth="54" strokeLinecap="round"><path d="M256 374V300a62 62 0 0 1 124 0v74" strokeOpacity=".6" /><path d="M132 374V300a62 62 0 0 1 124 0v74" /></g><g fill="#fff"><circle cx="194" cy="158" r="36" /><circle cx="318" cy="158" r="36" fillOpacity=".6" /></g></svg>;

export const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => Array.from(x)[0]).join("").toUpperCase() || "?";
export const hue = (id: string) => [212, 168, 268, 24, 334, 192, 48, 300][[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 8];
export const Face = ({ id, name, size = 40 }: { id: string; name: string; size?: number }) => <span className="face" style={{ "--h": hue(id), width: size, height: size, fontSize: size * .36 } as React.CSSProperties} aria-hidden="true">{initials(name)}</span>;

// The ring has one arc for each of the five planned 1:1s. Held ones are filled.
const series = MEETINGS.filter(m => m.track === "person" && m.day);
export function Ring({ S, p, size = 76 }: { S: State; p: Person; size?: number }) {
  const r = 46, c = 2 * Math.PI * r, part = c / series.length, done = series.map(m => S.sessions.some(s => s.done && s.pid === p.id && s.tpl === m.id)), n = done.filter(Boolean).length;
  return <span className="ring" data-id={p.id} style={{ width: size, height: size }} role="img" aria-label={`${n} of ${series.length} planned 1:1s held`}>
    <svg viewBox="0 0 100 100">{done.map((d, i) => <circle key={i} cx="50" cy="50" r={r} className={d ? "on" : ""} style={{ "--i": i } as React.CSSProperties} strokeDasharray={`${part - 9} ${c - part + 9}`} strokeDashoffset={-i * part - 4.5} />)}</svg><Face id={p.id} name={p.name} size={size * .78} /></span>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) { const id = useId(); return <div className="field"><label htmlFor={id}>{label}</label>{children(id)}{hint && <small>{hint}</small>}</div>; }
// Keeps what is being typed here, and hands it over after a pause and on leaving.
export function Text({ value, onSave, area, ...rest }: { value: string; onSave: (v: string) => void; area?: number } & Omit<React.InputHTMLAttributes<HTMLInputElement> & React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value">) {
  const [v, setV] = useState(value), live = useRef({ v: value, sent: value, onSave }), timer = useRef(0); live.current.onSave = onSave;
  useEffect(() => { if (value !== live.current.sent && live.current.v === live.current.sent) { live.current.v = live.current.sent = value; setV(value); } }, [value]);
  const send = () => { clearTimeout(timer.current); const l = live.current; if (l.v !== l.sent) { l.sent = l.v; l.onSave(l.v); } };
  useEffect(() => send, []);
  const p = { ...rest, "data-auto": "1", dir: "auto", value: v, onBlur: send, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { live.current.v = e.target.value; setV(e.target.value); clearTimeout(timer.current); timer.current = window.setTimeout(send, 500); } };
  return area ? <textarea rows={area} {...p} /> : <input type="text" autoComplete="off" {...p} />;
}

// What has been typed into a form and would be lost by closing. Boxes that save by themselves carry data-auto.
const unsaved = (d: HTMLElement) => [...d.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("form textarea, form input")].some(e => e.dataset.typed && !e.dataset.auto && !!e.value.trim());
// On a phone this is a sheet: the top edge can be pulled down to close it.
export function Dialog({ title, onClose, children, wide, instant }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; instant?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId(), [ask, setAsk] = useState(false), drag = useRef<{ y: number; at: [number, number][] } | null>(null), gone = useRef(false), [calm] = useState(() => instant || byKey()), sheet = () => matchMedia("(max-width: 860px)").matches && !instant;
  useLayoutEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); if (matchMedia("(hover: hover)").matches) d.querySelector<HTMLElement>(".dlg > :not(header) :is(input:not([type=checkbox], [type=radio], [type=file]), textarea, select), .dlg > input")?.focus(); return () => d.close(); }, []);
  // from: how far down the sheet already is.
  const leave = (from = 0) => { const d = ref.current; if (!d || gone.current) return; if (unsaved(d)) { back(); return setAsk(true); } quit(from); };
  const quit = (from = 0) => { const d = ref.current; if (!d || gone.current) return; gone.current = true; if (still() || byKey() || instant) return onClose(); d.classList.add("bye"); const a = d.animate(sheet() ? [{ transform: `translateY(${from}px)` }, { transform: "translateY(100%)" }] : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.98)" }], { duration: sheet() ? 220 : 130, easing: "cubic-bezier(.32, .72, 0, 1)", fill: "forwards" }); a.onfinish = a.oncancel = onClose; };
  const back = () => { const d = ref.current!; if (!d.style.transform) return; const from = d.style.transform; d.style.transform = ""; if (!still()) d.animate([{ transform: from }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.32, .72, 0, 1)" }); };
  const pull = { onPointerDown: (e: React.PointerEvent<HTMLElement>) => { if (!sheet() || e.pointerType === "mouse" || drag.current || (e.target as Element).closest("button")) return; e.currentTarget.setPointerCapture(e.pointerId); ref.current!.style.animation = "none"; drag.current = { y: e.clientY, at: [[e.timeStamp, 0]] }; },
    onPointerMove: (e: React.PointerEvent) => { const g = drag.current; if (!g) return; const y = e.clientY - g.y; g.at = [...g.at.slice(-4), [e.timeStamp, y]]; ref.current!.style.transform = `translateY(${y > 0 ? y : y * .12}px)`; },
    onPointerUp: () => { const g = drag.current; if (!g) return; drag.current = null; const [t0, y0] = g.at[0], [t1, y1] = g.at.at(-1)!, v = (y1 - y0) / Math.max(1, t1 - t0); if (y1 > 8 && y1 + v * 180 > ref.current!.offsetHeight * .38) leave(y1); else back(); }, onPointerCancel: () => { drag.current = null; back(); } };
  return <dialog ref={ref} className={[wide && "wide", instant && "instant", calm && "calm-in"].filter(Boolean).join(" ")} aria-labelledby={id} onInput={e => { const t = e.target as HTMLElement; if (t.matches("textarea, input:not([type=checkbox], [type=radio], [type=file], [type=date], [type=time], [type=search])")) t.dataset.typed = "1"; }} onCancel={e => { if (e.target !== ref.current) return; e.preventDefault(); leave(); }} onPointerDown={e => { if (e.target === ref.current) leave(); }}>
    <div className="dlg"><header {...pull}><h2 id={id}>{title}</h2><button type="button" className="round" aria-label="Close" onClick={() => leave()}><Icon n="x" /></button></header>{children}
      {ask && <div className="keep" role="alert"><p>Close without saving what you wrote?</p><button type="button" className="btn small" autoFocus onClick={() => setAsk(false)}>Keep writing</button><button type="button" className="btn small danger" onClick={() => quit()}>Close anyway</button></div>}</div></dialog>;
}
export function Form({ onSubmit, label, children, danger, busy, quiet }: { onSubmit: (d: Record<string, string>) => void | string | Promise<void | string>; label: string; children: ReactNode; danger?: boolean; busy?: string; quiet?: boolean }) {
  const [err, setErr] = useState(""), [wait, setWait] = useState(false), alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  return <form onSubmit={async e => { e.preventDefault(); setErr(""); const d = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()])); setWait(true); const r = await onSubmit(d); if (alive.current) { setWait(false); if (r) setErr(r); } }}>
    {children}<p className="err" role="alert">{err}</p><button className={"btn " + (danger ? "danger" : quiet ? "" : "main")} disabled={wait}>{wait && busy ? busy : label}</button></form>;
}
export const Empty = ({ t, s, art = "lost", children }: { t: string; s: string; art?: string; children?: ReactNode }) => <div className="empty"><Art n={art} big /><h2>{t}</h2><p>{s}</p>{children}</div>;
export function useWidth<T extends HTMLElement>() { const ref = useRef<T>(null), [w, setW] = useState(0); useLayoutEffect(() => { const e = ref.current; if (!e) return; const f = () => setW(e.clientWidth); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect(); }, []); return [ref, w] as const; }
export async function copy(t: string) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }

// A number that counts up to its value. The first number in the text moves, and the rest stays as it is.
export function Num({ v }: { v: string | number }) {
  const t = String(v), m = /^(\D*?)(-?\d[\d,]*)(\.\d+)?(.*)$/.exec(t), to = m ? Number((m[2] + (m[3] ?? "")).replaceAll(",", "")) : 0, x = useGlide(to, 750);
  if (!m || x === to) return <>{t}</>; const n = (m[3]?.length ?? 1) - 1; return <>{m[1]}{m[2].includes(",") ? x.toLocaleString("en", { minimumFractionDigits: Math.max(0, n), maximumFractionDigits: Math.max(0, n) }) : x.toFixed(Math.max(0, n))}{m[4]}</>;
}
// The mark behind what is chosen. It moves to the next choice. Put it first inside an element with the class "glides".
export function Glide({ on, line }: { on: unknown; line?: boolean }) {
  const ref = useRef<HTMLElement>(null), set = () => { const e = ref.current, box = e?.parentElement, a = box?.querySelector<HTMLElement>("[aria-current=page], [aria-pressed=true]"); if (!e || !box) return; if (!a) { e.style.opacity = "0"; e.classList.remove("ready"); return; } let x = 0, y = 0; for (let n: HTMLElement | null = a; n && n !== box; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } const w = a.offsetWidth, h = a.offsetHeight; e.style.opacity = "1"; e.style.width = (line ? w - 28 : w) + "px"; e.style.height = (line ? 3 : h) + "px"; e.style.transform = `translate(${line ? x + 14 : x}px, ${line ? y + h - 1 : y}px)`; if (!e.classList.contains("ready")) requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add("ready"))); };
  useLayoutEffect(set, [on]);
  useLayoutEffect(() => { const box = ref.current?.parentElement; if (!box) return; const o = new ResizeObserver(() => { ref.current?.classList.remove("ready"); set(); }); o.observe(box); return () => o.disconnect(); }, []);
  return <i className="glide" ref={ref} aria-hidden="true" />;
}

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import "../more.css";
import { Glide, Dialog, Field, Form, Icon, Text } from "./kit";
import { nice } from "../lib/dates";
import { BOOK, frame, into, peek, put, rows, tier, mate, type Opt, type Part, type Rec, type Spec } from "../lib/more";
import { team, uid, type State } from "../lib/model";
import { store } from "../lib/store";

const LIST: Record<string, string> = { area: "competencies", circle: "impactCircles", category: "impactCats", value: "values", rating: "ratingScale" };
export function options(S: State, f: Spec, pid = ""): { v: string; l: string }[] {
  const o = f.o, flat = (l: Opt[]) => l.map(x => typeof x === "object" ? { v: String(x.v), l: x.l } : { v: x, l: x });
  if (Array.isArray(o)) return flat(o); if (o === "@tiers") return frame(S).tiers.map(t => ({ v: t.id, l: t.name })); if (o === "@people") return team(S).map(p => ({ v: p.id, l: p.name })); if (o === "@patterns") return BOOK.WFM_PATTERNS.filter(p => p[0]).map(p => ({ v: p[0], l: p[1] }));
  if (o === "@criteria") { const m = mate(S, pid); return (tier(S, m.targetTier) ?? tier(S, m.tier))?.rubric.map(c => ({ v: c.id, l: c.text })) ?? []; } if (o === "@list") return flat((frame(S) as any)[LIST[f.k]] ?? []); return [];
}
export const label = (S: State, f: Spec, v: unknown, pid = "") => v === "" || v == null ? "" : f.t === "date" ? nice(String(v)) : f.o ? options(S, f, pid).find(x => x.v === String(v))?.l ?? String(v) : String(v);
// One choice out of a few. Pressing the chosen one again clears it.
export function Seg({ name, value, opts, onPick, small }: { name: string; value: unknown; opts: { v: string; l: string }[]; onPick: (v: string) => void; small?: boolean }) { return <div className={"seg glides" + (small ? " small" : "")} role="group" aria-label={name}><Glide on={value} />{opts.map(o => <button key={o.v} type="button" aria-pressed={String(value ?? "") === o.v} onClick={() => onPick(String(value ?? "") === o.v ? "" : o.v)}>{o.l}</button>)}</div>; }
const Pick = ({ id, name, opts, value, onChange, none }: { none?: string } & { id?: string; name?: string; opts: { v: string; l: string }[]; value?: string; onChange?: (v: string) => void }) => <select id={id} name={name} {...(onChange ? { value: value ?? "", onChange: e => onChange(e.target.value) } : { defaultValue: value ?? "" })}><option value="">{none ?? "Not chosen"}</option>{opts.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>;

// A field that saves as it is filled in.
export function Live({ S, f, rec, save, pid, extra }: { S: State; f: Spec; rec: any; save: (k: string, v: unknown) => void; pid?: string; extra?: ReactNode }) {
  const v = peek(rec, f.k), gid = useId(), set = (x: string) => save(f.k, f.t === "number" ? x === "" ? "" : Number(x) : x);
  if (f.t === "chips") return <div className="field"><span className="lb" id={gid}>{f.l}</span><Seg name={f.l ?? ""} value={v} opts={options(S, f, pid)} onPick={x => save(f.k, x && typeof (Array.isArray(f.o) && typeof f.o[0] === "object" ? f.o[0].v : "") === "number" ? Number(x) : x)} /></div>;
  if (f.t === "check") return <label className="check"><input type="checkbox" checked={!!v} onChange={e => save(f.k, e.target.checked)} />{f.l}</label>;
  return <div className={f.w === 2 ? "wide" : ""}><Field label={f.l ?? ""} hint={f.help}>{id => f.t === "select" ? <Pick none={f.o === "@patterns" ? "Same as the team" : undefined} id={id} opts={options(S, f, pid)} value={v == null ? "" : String(v)} onChange={set} /> : f.t === "date" ? <input id={id} type="date" value={String(v ?? "")} onChange={e => set(e.target.value)} /> : f.t === "textarea" || f.t === "lines" ? <Text id={id} area={f.rows ?? 3} value={Array.isArray(v) ? v.join("\n") : String(v ?? "")} onSave={set} placeholder={f.ph} /> : <Text id={id} value={String(v ?? "")} inputMode={f.t === "number" ? "decimal" : undefined} placeholder={f.ph} onSave={x => { if (f.t !== "number") return set(x); const n = Number(x.replace(",", ".")); if (x === "" || Number.isFinite(n)) set(x === "" ? "" : String(n)); }} />}</Field>{extra}</div>;
}
export const Fields = ({ children }: { children: ReactNode }) => <div className="fgrid">{children}</div>;

// Adds or changes one record in a dialog.
export function Edit({ S, title, cols, rec, pid, onSave, onDrop, close, note, children }: { S: State; title: string; cols: Spec[]; rec: Rec | null; pid?: string; onSave: (v: Record<string, unknown>) => void | string; onDrop?: () => void; close: () => void; note?: ReactNode; children?: ReactNode }) {
  const [seg, setSeg] = useState<Record<string, string>>({}), long = cols.length > 5;
  return <Dialog title={title} onClose={close} wide={long}><Form label={rec?.id ? "Save changes" : "Add"} onSubmit={d => {
    const v: Record<string, unknown> = {}; for (const c of cols) { const x = c.t === "chips" ? seg[c.k] ?? String(rec?.[c.k] ?? "") : d[c.k] ?? ""; if (c.t === "number" && x) { const n = Number(x.replace(",", ".")); if (!Number.isFinite(n)) return `${c.l} needs a number.`; v[c.k] = n; } else v[c.k] = x; }
    const must = cols.find(c => c.req) ?? cols.find(c => c.t === "text"); if (must && v[must.k] === "") return `Fill in "${must.l}" first.`; const e = onSave(v); if (e) return e; close(); }}>
    {note}<div className={long ? "fgrid" : "stack tight"}>{cols.map(c => <div key={c.k} className={c.t === "textarea" || (c.t === "text" && (c.w ?? 1) >= 3) ? "wide" : ""}>{c.t === "chips" ? <div className="field"><span className="lb">{c.l}</span><Seg name={c.l ?? ""} value={seg[c.k] ?? rec?.[c.k]} opts={options(S, c, pid)} onPick={x => setSeg({ ...seg, [c.k]: x })} /></div> : <Field label={c.l ?? ""} hint={c.help}>{id => c.t === "select" ? <Pick id={id} name={c.k} opts={options(S, c, pid)} value={rec?.[c.k] == null ? "" : String(rec[c.k])} /> : c.t === "date" ? <input id={id} name={c.k} type="date" defaultValue={rec?.[c.k]} /> : c.t === "textarea" ? <textarea id={id} name={c.k} rows={c.rows ?? 3} dir="auto" defaultValue={rec?.[c.k]} placeholder={c.ph} /> : <input id={id} name={c.k} dir="auto" autoComplete="off" inputMode={c.t === "number" ? "decimal" : undefined} defaultValue={rec?.[c.k]} placeholder={c.ph} />}</Field>}</div>)}</div>
    {children}{onDrop && <button type="button" className="text bad" onClick={() => { onDrop(); close(); }}>Remove this</button>}</Form></Dialog>;
}
// A list of records kept at one place, with add, change and remove.
export function List({ S, path, cols, title, one, line, pid, empty, seed, help, sort, top }: { S: State; path: string[]; cols: Spec[]; title?: string; one: string; pid?: string; empty?: string; help?: string; seed?: () => Record<string, unknown>; sort?: (a: Rec, b: Rec) => number; top?: boolean; line?: (r: Rec) => { t: string; s?: string; tag?: ReactNode; side?: ReactNode } }) {
  const [dlg, setDlg] = useState<Rec | "new" | null>(null), list: Rec[] = path.reduce((a: any, k) => a?.[k], S.more) ?? [], head = cols.find(c => c.req) ?? cols.find(c => c.t === "text") ?? cols[0];
  const plain = (r: Rec) => ({ t: label(S, head, r[head.k], pid) || one, s: cols.filter(c => c !== head && r[c.k] !== "" && r[c.k] != null).map(c => c.t === "number" ? `${c.l} ${r[c.k]}` : label(S, c, r[c.k], pid)).join(". "), tag: null, side: null });
  const shown = sort ? [...list].sort(sort) : list;
  return <section className="lst"><header className="sec">{title ? top ? <h2>{title}</h2> : <h3>{title}</h3> : <span />}<button type="button" className="btn small" onClick={() => setDlg("new")}><Icon n="plus" />Add<span className="sr"> {one}</span></button></header>{help && <p className="muted">{help}</p>}
    {shown.length ? <ul className="rows">{shown.map(r => { const l = { ...plain(r), ...line?.(r) }; return <li key={r.id} className="go"><button type="button" onClick={() => setDlg(r)}><span className="what"><b dir="auto">{l.t}</b>{l.s && <small dir="auto">{l.s}</small>}</span>{l.tag}</button>{l.side}</li>; })}</ul> : <p className="calm">{empty ?? "Nothing here yet."}</p>}
    {dlg && <Edit S={S} title={(dlg === "new" ? "Add " : "Change ") + one} cols={cols} rec={dlg === "new" ? (seed ? { id: "", ...seed() } : null) : dlg} pid={pid} close={() => setDlg(null)} onDrop={dlg === "new" ? undefined : () => store.act("Removed", s => { const l = rows(s, ...path); l.splice(l.findIndex(x => x.id === dlg.id), 1); })}
      onSave={v => { store.act(dlg === "new" ? "Added" : "Changes saved", s => { const l = rows(s, ...path); if (dlg === "new") l.push({ id: uid(), ...seed?.(), ...v }); else Object.assign(l.find(x => x.id === dlg.id) ?? {}, v); }); }} />}</section>;
}
// A whole form from its description: fields save as they are filled in, lists open their own dialogs.
export function Parts({ S, parts, path, pid, rec, mid, draft }: { S: State; parts: Part[]; path: string[]; pid?: string; rec: any; mid?: (title: string) => ReactNode; draft?: (k: string) => string | null }) {
  const save = (k: string, v: unknown) => store.edit(s => put(into(s, ...path), k, v));
  return <>{parts.map(p => <section className="part" key={p.title}><header className="sec"><h2>{p.title}</h2></header>{p.help && <p>{p.help}</p>}{mid?.(p.title)}
    <Fields>{p.fields.filter(f => f.t !== "rows" && f.t !== "html" && f.t !== "qa").map(f => { const d = f.draft && !String(peek(rec, f.k) ?? "").trim() ? draft?.(f.draft) : null; return <Live key={f.k + (d ? "" : "x")} S={S} f={f} rec={rec} save={save} pid={pid} extra={d ? <button type="button" className="text" onClick={() => save(f.k, d)}>Draft it from your records</button> : null} />; })}</Fields>
    {p.fields.filter(f => f.t === "rows").map(f => <List key={f.k} S={S} pid={pid} path={[...path, f.k]} cols={f.cols!} title={f.l} one={(f.add ?? "Add an item").replace(/^Add (an? )?/, "").toLowerCase()} />)}</section>)}</>;
}
export function Tabs({ at, tabs, href, name }: { at: string; tabs: [string, string, ReactNode?][]; href: (k: string) => string; name: string }) { const ref = useRef<HTMLElement>(null); useEffect(() => { const n = ref.current, a = n?.querySelector<HTMLElement>("[aria-current]"); if (n && a) n.scrollLeft = a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; }, [at]); return <nav className="ptabs glides" ref={ref} aria-label={name}><Glide on={at} line />{tabs.map(([k, t, n]) => <a key={k} href={href(k)} aria-current={k === at ? "page" : undefined}>{t}{n}</a>)}</nav>; }
export const Dot = ({ t, children }: { t: "good" | "watch" | "bad" | "none"; children: ReactNode }) => <span className={"tag g-" + t}><svg viewBox="0 0 12 12" aria-hidden="true">{t === "good" ? <circle cx="6" cy="6" r="5" /> : t === "watch" ? <path d="M6 .8l5.500 10.200H.5z" /> : t === "bad" ? <path d="M6 .5L11.500 6 6 11.500.5 6z" /> : <circle cx="6" cy="6" r="4" fill="none" stroke="currentColor" strokeWidth="2" />}</svg>{children}</span>;
export const Facts = ({ list }: { list: [string | number, string, ("good" | "watch" | "bad" | "")?][] }) => <dl className="facts">{list.map(([v, l, t]) => <div key={l} className={t ? "f-" + t : ""}><dd>{v}</dd><dt>{l}</dt></div>)}</dl>;

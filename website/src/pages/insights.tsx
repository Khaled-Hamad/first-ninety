// Charts and heat maps over time, for the team and for one person. The numbers are worked out by the same code as the files, so both always agree.
import { Art } from "../ui/art";
import { useEffect, useRef, useState } from "react";
import { Empty, Icon } from "../ui/kit";
import { Seg, Tabs } from "../ui/forms";
import { engine, seal } from "../lib/engine";
import { useSafe } from "../lib/safe";
import { go } from "../lib/route";
import { team, type State } from "../lib/model";
import { useMake } from "./files";
import { prune, type Waiting } from "../lib/prune";

// Where the parts of a chart lead to on this site.
const WAY: Record<string, string> = { wrapup: "wrap", lifecycle: "year", skills: "skills", upward: "lead/talks", schedule: "leave", leader: "lead", kpis: "kpis", exec: "lead/reviews", know: "health", self: "me" }, TAB: Record<string, string> = { sessions: "", impact: "/growth", idp: "/growth", skills: "/growth", feedback: "/reviews", reviews: "/reviews", know: "/lead", profile: "/details", private: "/private", overview: "", report: "/report" };
export function Drawn({ html, turn }: { html: string; turn?: (k: string, v: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // Parts that can be opened get a link's keyboard behaviour as well. Anything else the app's page could do is not offered here.
  useEffect(() => { for (const e of ref.current?.querySelectorAll<HTMLElement>("[data-act]") ?? []) if (!target(e) && !(turn && e.dataset.act === "rpt-set")) { e.removeAttribute("data-act"); if (e.matches("button")) { e.setAttribute("tabindex", "-1"); e.classList.add("still"); } } }, [html]);
  return <div className="rp" ref={ref} onClick={e => { const a = (e.target as HTMLElement).closest<HTMLElement>("[data-act]"), to = a && target(a); if (to) go(to); else if (a?.dataset.act === "rpt-set" && a.dataset.k) turn?.(a.dataset.k, a.dataset.v ?? ""); }} dangerouslySetInnerHTML={{ __html: html }} />;
}
const target = (e: HTMLElement) => way(e.dataset), way = (d: Record<string, string | undefined>) => { if (d.act === "eng" || d.act === "eng-tab") return d.id || d.eid ? `person-${d.id || d.eid}${TAB[d.tab ?? ""] ?? ""}` : ""; if (d.act === "nav") return WAY[d.view ?? ""] ?? ""; if (d.act === "rpt-tab") return "insights/" + d.tab; if (d.act === "wfm-open") return "leave"; return ""; };
// What isn't shown yet, by name, so nothing seems to be missing.
const Later = ({ l, all }: { l: Waiting[]; all: boolean }) => <details className="fold later" open={all || undefined}><summary><b>{l.length === 1 ? "1 more measure appears" : `${l.length} more measures appear`} once there is something to show</b></summary><ul className="rows">{l.map(w => { const to = way(w.d), x = <span className="what"><b>{w.t}</b>{w.s && <small>{w.s}</small>}</span>; return <li key={w.t} className={to ? "go" : ""}>{to ? <a href={"#" + to}>{x}<Icon n="right" /></a> : x}</li>; })}</ul></details>;
const FILES: [string, string][] = [["team-insights", "Slides"], ["team-insights-doc", "Document"], ["team-xlsx", "Excel"]];
export function Insights({ S, tab }: { S: State; tab: string }) {
  const [E, setE] = useState<any>(null), [o, setO] = useState({ weeks: 12, group: "", sort: "attention", ui: {} as Record<string, string> }), [{ html, waiting }, setHtml] = useState<ReturnType<typeof prune>>({ html: "", waiting: [] }), [err, setErr] = useState(false), [show, setShow] = useState(false), m = useMake(S), tabs: [string, string][] = E?.tabs() ?? [], at = tabs.some(t => t[0] === tab) ? tab : tabs[0]?.[0] ?? "", groups: string[] = E?.groups() ?? [], secret = at === "private", shy = useSafe();
  useEffect(() => { let on = true; engine(S).then(e => { if (on) setE(() => e); }).catch(() => on && setErr(true)); return () => { on = false; }; }, [S]);
  useEffect(() => { if (!E || !at || !team(S).length) return; try { setHtml(prune(seal(E.report(at, o)), (k, v) => seal(E.report(at, { ...o, ui: { ...o.ui, [k]: v } })))); setErr(false); } catch (e) { console.warn(e); setErr(true); } }, [E, S, at, o]);
  return <div className="page"><header className="top"><Art n="insights" /><div><h1>Insights</h1><p>How the team, the work and you are doing over time</p></div>{team(S).length > 0 && <div className="acts">{FILES.map(([w, t]) => <button key={w} className="btn" disabled={!!m.say} onClick={() => void m.run(w)}><Icon n="down" />{t}</button>)}</div>}</header>
    {!team(S).length ? <Empty art="insights" t="Nothing to show yet" s="Add the people who report to you. The charts fill up from your 1:1s, wrap-ups, skills, goals and leave."><a className="btn main" href="#people">Add people</a></Empty> : err ? <Empty t="The charts couldn't be drawn" s="Reload the page and try again." /> : !E ? <p className="calm" role="status">Working it out…</p> : <><Tabs name="Insights" at={at} href={k => "#insights/" + k} tabs={tabs} />
      <div className="ctl"><Seg small name="Weeks shown" value={o.weeks} opts={[8, 12, 26, 52].map(v => ({ v: String(v), l: v === 52 ? "A year" : v + " weeks" }))} onPick={v => v && setO({ ...o, weeks: +v })} />{groups.length > 0 && <select className="mini" aria-label="Group" value={o.group} onChange={e => setO({ ...o, group: e.target.value })}><option value="">Everyone</option>{groups.map(g => <option key={g}>{g}</option>)}</select>}{at !== "business" && <select className="mini" aria-label="Order of people" value={o.sort} onChange={e => setO({ ...o, sort: e.target.value })}>{E.sorts().map(([v, l]: [string, string]) => <option key={v} value={v}>{l}</option>)}</select>}</div>
      {secret && shy ? <Empty art="lock" t="Hidden while you share your screen" s="Turn off the safe mode at the top of the page to open this." /> : secret && !show ? <Empty art="lock" t="Only for you" s="Ratings, succession and who might leave. Hidden until you ask, so you can share your screen safely."><button className="btn main" onClick={() => setShow(true)}><Icon n="lock" />Show it</button></Empty> : <>{html.trim() && <Drawn html={html} turn={(k, v) => setO({ ...o, ui: { ...o.ui, [k]: v } })} />}{waiting.length > 0 && <Later l={waiting} all={!html.trim()} />}</>}</>}</div>;
}
export function PersonReport({ S, id }: { S: State; id: string }) {
  const [html, setHtml] = useState(""), [err, setErr] = useState(false); useEffect(() => { let on = true; engine(S).then(e => { if (on) setHtml(seal(e.personal(id))); }).catch(e => { console.warn(e); if (on) setErr(true); }); return () => { on = false; }; }, [S, id]);
  return err ? <p className="calm">The charts couldn't be drawn. Reload the page and try again.</p> : html ? <Drawn html={html} /> : <p className="calm" role="status">Working it out…</p>;
}

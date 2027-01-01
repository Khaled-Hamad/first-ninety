import { useEffect, useRef, useState } from "react";
import { Icon, Logo, Face, Dialog } from "./ui/kit";
import { store, useStore } from "./lib/store";
import { CLAUDE, go, useRoute } from "./lib/route";
import { DEMO } from "./lib/cloud";
import { QUESTIONS, tasks, team, type State } from "./lib/model";
import { Today } from "./pages/today";
import { Plan } from "./pages/plan";
import { TaskPage, came } from "./pages/task";
import { People, PersonPage, PromisesPage } from "./pages/people";
import { Meet } from "./pages/meet";
import { Kpis } from "./pages/kpis";
import { Keys, Learn, Role, Words } from "./pages/more";
import { Settings } from "./pages/settings";
import { NewPassphrase, Recovery, Setup, SignIn, Unlock } from "./pages/gate";
import { Front } from "./pages/front";

const NAV: [string, string, string][] = [["today", "Today", "home"], ["plan", "90-day plan", "plan"], ["people", "People & 1:1s", "people"], ["kpis", "KPIs & goals", "chart"], ["promises", "Promises", "check"], ["keys", "Key people", "key"], ["learn", "What I'm learning", "book"], ["role", "Your role", "role"], ["words", "Hard moments", "words"]];
const isApp = (r: string) => NAV.some(n => n[0] === r) || r === "settings" || /^(person|meet|session|task)-/.test(r);
function Page({ S, r }: { S: State; r: string }) {
  if (r.startsWith("person-")) return <PersonPage S={S} id={r.slice(7)} />;
  if (r.startsWith("task-")) return <TaskPage key={r} S={S} id={r.slice(5)} />;
  if (r.startsWith("meet-")) return <Meet S={S} k={r.slice(5)} />;
  if (r.startsWith("session-")) return <Meet S={S} sid={r.slice(8)} />;
  const P = { plan: Plan, people: People, kpis: Kpis, promises: PromisesPage, keys: Keys, learn: Learn, role: Role, words: Words, settings: Settings }[r]; return P ? <P S={S} /> : <Today S={S} />;
}
export function App() {
  const v = useStore(), r = useRoute(), theme = v.S?.prefs.theme ?? "auto";
  useEffect(() => { void store.start(); }, []);
  useEffect(() => { const e = document.documentElement; if (theme === "auto") { if (v.S) delete e.dataset.mode; } else e.dataset.mode = theme; }, [theme, !!v.S]);
  // A link into the sample opens the sample, so pages can be shared and reloaded.
  useEffect(() => { if (DEMO && v.phase === "out" && isApp(r)) store.demo(); }, [r, v.phase]);
  const toast = v.toast && <div className="toast" role="status" key={v.toast.id}><span>{v.toast.text}</span>{v.toast.undo && <button onClick={() => { const u = v.toast!.undo!; store.hush(); u(); }}>Undo</button>}</div>;
  const body = v.phase === "loading" ? <div className="wait" role="status"><Logo /></div> : v.phase === "open" && v.recovery ? <Recovery k={v.recovery} /> : v.phase === "open" && v.renew ? <NewPassphrase /> : v.phase === "open" && v.S ? (r === "" && DEMO ? <Front /> : <Shell S={v.S} r={r} />) : v.phase === "locked" ? <Unlock /> : v.phase === "new" ? <Setup /> : r === "signin" ? <SignIn /> : <><Front />{v.status.kind === "bad" && <p className="toast" role="alert">{v.status.text}</p>}</>;
  return <>{body}{toast}</>;
}
function Shell({ S, r }: { S: State; r: string }) {
  const { status, email } = useStore(), [find, setFind] = useState(false), [menu, setMenu] = useState(false), at = isApp(r) ? r.split("-")[0] : "today", on = at === "person" || r.startsWith("meet-person") ? "people" : at === "meet" || at === "session" || at === "task" ? "plan" : at, main = useRef<HTMLElement>(null), owed = S.promises.filter(p => !p.done && p.by === "me").length;
  if (at !== "task") { came.r = r || "today"; came.name = on === "plan" && at !== "plan" ? "Back" : on === "people" && at !== "people" ? "Back" : NAV.find(n => n[0] === on)?.[1] ?? "Back"; }
  useEffect(() => { scrollTo(0, 0); setMenu(false); if (at !== "task") document.title = `${NAV.find(n => n[0] === on)?.[1] ?? "Settings"} · Manager360`; }, [r]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setFind(true); } }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);
  // Locks after a quiet spell, also when the device slept through it.
  useEffect(() => { if (DEMO || !email) return; let last = Date.now(); const f = () => { last = Date.now(); }, ev = ["pointerdown", "keydown", "scroll"]; ev.forEach(x => addEventListener(x, f, { passive: true })); const t = setInterval(() => { if (Date.now() - last > S.prefs.lock * 6e4) void store.lock(); }, 10000); return () => { clearInterval(t); ev.forEach(x => removeEventListener(x, f)); }; }, [S.prefs.lock, email]);
  const link = ([id, t, i]: [string, string, string]) => <a key={id} href={"#" + id} aria-current={on === id ? "page" : undefined}><Icon n={i} /><span>{t}</span>{id === "promises" && owed > 0 && <em>{owed}</em>}</a>;
  const write = <a href={CLAUDE} target="_blank" rel="noreferrer"><Icon n="edit" /><span>Write with Claude</span></a>;
  return <div className="shell"><a className="skip" href="#today" onClick={e => { e.preventDefault(); main.current?.focus(); }}>Skip to the page</a>
    <aside><a className="brand" href={DEMO || !email ? "#" : "#today"}><Logo />Manager360</a><button className="seek" onClick={() => setFind(true)}><Icon n="search" />Search<kbd>Ctrl K</kbd></button><nav aria-label="Main">{NAV.slice(0, 5).map(link)}<hr />{NAV.slice(5).map(link)}{write}</nav>
      <footer><a href="#settings" aria-current={on === "settings" ? "page" : undefined}><Face id="me" name={S.me.name || "Me"} size={36} /><span><b><bdi>{S.me.name || "Settings"}</bdi></b><small className={"st-" + status.kind} role="status">{status.text}</small></span></a>{email && <button className="round" aria-label="Lock" onClick={() => void store.lock()}><Icon n="lock" /></button>}</footer></aside>
    <main ref={main} tabIndex={-1} key={r.split("-")[0]}><Page S={S} r={r} /></main>
    <nav className="dock" aria-label="Main">{NAV.slice(0, 4).map(([id, t, i]) => <a key={id} href={"#" + id} aria-current={on === id ? "page" : undefined}><Icon n={i} />{t.split(" ")[0].replace("90-day", "Plan")}</a>)}<button aria-expanded={menu} onClick={() => setMenu(true)}><Icon n="more" />More</button></nav>
    {menu && <Dialog title="More" onClose={() => setMenu(false)}><div className="menu"><button onClick={() => { setMenu(false); setFind(true); }}><Icon n="search" /><span>Search</span></button>{NAV.slice(4).map(link)}{write}<a href="#settings"><Icon n="gear" /><span>Settings</span></a></div><p className={"muted st-" + status.kind}>{status.text}</p></Dialog>}
    {find && <Find S={S} close={() => setFind(false)} />}</div>;
}
function Find({ S, close }: { S: State; close: () => void }) {
  const [q, setQ] = useState(""), [i, setI] = useState(0), list: [string, string, string][] = [...team(S).map(p => [p.name, p.role || "Person", "person-" + p.id] as [string, string, string]), ...NAV.map(n => [n[1], "Page", n[0]] as [string, string, string]), ["Settings", "Page", "settings"], ...tasks(S).filter(t => q.trim() || !t.done).map(t => [t.text, t.done ? "Task, done" : "Task", "task-" + t.id] as [string, string, string]), ...S.keys.map(k => [k.name || k.role, "Key person", "keys"] as [string, string, string]), ...S.promises.filter(p => !p.done).map(p => [p.text, "Promise", "promises"] as [string, string, string]), ...S.kpis.map(k => [k.name, "KPI", "kpis"] as [string, string, string]),
    ...(q.length > 2 ? [...S.sessions.flatMap(s => [...Object.values(s.answers), ...Object.values(s.notes)].map(t => [t, `Notes, ${S.people.find(p => p.id === s.pid)?.name ?? "meeting"}`, "session-" + s.id] as [string, string, string])), ...QUESTIONS.flatMap(g => g.qs.map(x => [x.text, "Question", "learn"] as [string, string, string]))] : [])];
  const hit = list.filter(x => (x[0] + " " + x[1]).toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8), open = (r: string) => { close(); go(r); };
  return <Dialog title="Search" onClose={close}><input className="find" autoFocus dir="auto" aria-label="Search people, tasks, notes, promises and pages" placeholder="People, tasks, notes, pages" value={q} role="combobox" aria-expanded="true" aria-controls="hits" aria-activedescendant={hit[i] ? "hit" + i : undefined} onChange={e => { setQ(e.target.value); setI(0); }} onKeyDown={e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setI(Math.max(0, Math.min(hit.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))); } if (e.key === "Enter" && hit[i]) open(hit[i][2]); }} />
    <ul className="hits" id="hits" role="listbox">{hit.map((x, n) => <li key={n} id={"hit" + n} role="option" aria-selected={n === i} onPointerEnter={() => setI(n)} onClick={() => open(x[2])}><b dir="auto">{x[0].split("\n")[0].slice(0, 90)}</b><small>{x[1]}</small></li>)}</ul>{!hit.length && <p className="calm">Nothing matches "{q}".</p>}</Dialog>;
}

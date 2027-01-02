import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Glide, Icon, Logo, Face, Dialog } from "./ui/kit";
import { arrive } from "./ui/motion";
import { Won, isWin } from "./ui/won";
import { store, useStore } from "./lib/store";
import { CLAUDE, go, useRoute } from "./lib/route";
import { DEMO } from "./lib/cloud";
import { QUESTIONS, blank, dayOf, tasks, team, type State } from "./lib/model";
import { add, today } from "./lib/dates";
import { Home } from "./pages/home";
import { WorldHost, useSheet, useWorld, world } from "./world/host";
import { Today } from "./pages/today";
import { came } from "./pages/taskrow";
import { BackupWatch } from "./pages/security";
import { useAutoLock } from "./lib/lock";
import { NewPassphrase, Recovery, SecondStep, Setup, SignIn, Unlock } from "./pages/gate";
import { Front } from "./pages/front";
import { safe, useSafe } from "./lib/safe";
import { after90, chapters, duties } from "./lib/rounds";
import { code, nameOf, ready } from "./lib/period";
import { period } from "./lib/more";
import { isYears, sampleYears } from "./lib/sample-years";
import { bringAll, late, part } from "./lib/late";

const planP = part(() => import("./pages/plan")), Plan = late(planP, m => m.Plan);
const taskP = part(() => import("./pages/task")), TaskPage = late(taskP, m => m.TaskPage);
const peopleP = part(() => import("./pages/people")), People = late(peopleP, m => m.People), PersonPage = late(peopleP, m => m.PersonPage), PromisesPage = late(peopleP, m => m.PromisesPage);
const meetP = part(() => import("./pages/meet")), Agendas = late(meetP, m => m.Agendas), Meet = late(meetP, m => m.Meet);
const prepareP = part(() => import("./pages/prepare")), Prepare = late(prepareP, m => m.Prepare);
const kpisP = part(() => import("./pages/kpis")), Kpis = late(kpisP, m => m.Kpis);
const moreP = part(() => import("./pages/more")), Keys = late(moreP, m => m.Keys), Learn = late(moreP, m => m.Learn), Role = late(moreP, m => m.Role), Words = late(moreP, m => m.Words);
const settingsP = part(() => import("./pages/settings")), Settings = late(settingsP, m => m.Settings);
const skillsP = part(() => import("./pages/skills")), Skills = late(skillsP, m => m.Skills);
const frameP = part(() => import("./pages/frame")), FramePage = late(frameP, m => m.FramePage);
const leaveP = part(() => import("./pages/leave")), Leave = late(leaveP, m => m.Leave);
const mateP = part(() => import("./pages/mate")), Quick = late(mateP, m => m.Quick, true);
const healthP = part(() => import("./pages/health")), Health = late(healthP, m => m.Health);
const leadP = part(() => import("./pages/lead")), Lead = late(leadP, m => m.Lead);
const wrapP = part(() => import("./pages/wrap")), Wrap = late(wrapP, m => m.Wrap);
const yearP = part(() => import("./pages/year")), Me = late(yearP, m => m.Me), Year = late(yearP, m => m.Year);
const reportsP = part(() => import("./pages/reports")), Reports = late(reportsP, m => m.Reports);
const guideP = part(() => import("./pages/guide")), Guide = late(guideP, m => m.Guide), Shortcuts = late(guideP, m => m.Shortcuts, true), Tour = late(guideP, m => m.Tour, true);
const insightsP = part(() => import("./pages/insights")), Insights = late(insightsP, m => m.Insights);
const resultsP = part(() => import("./pages/results")), Results = late(resultsP, m => m.Results);
// What only some buttons need. It comes last, and not at all when the device asks to save data.
const files = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ? [] : [() => import("./lib/engine").then(m => m.load()), () => import("./lib/files/xlsx"), () => import("./lib/files/docx"), () => import("./lib/files/pptx"), () => import("./lib/files/team-book"), () => import("pptxgenjs"), () => import("jszip"), () => import("docx")];

type Nav = [string, string, string];
const GROUPS: [string, Nav[]][] = [["", [["home", "Home", "home"], ["today", "Today", "sun"], ["plan", "90-day plan", "plan"], ["people", "People & 1:1s", "people"], ["kpis", "KPIs & goals", "chart"], ["promises", "Promises", "check"], ["results", "Results", "bars"]]],
  ["Your team", [["skills", "Skills & backups", "grid"], ["leave", "Leave & schedule", "cal"], ["health", "Team health", "heart"], ["insights", "Insights", "chart"]]],
  ["Leadership", [["wrap", "Weekly wrap-up", "week"], ["lead", "Leadership", "flag"], ["reports", "Reports & files", "file"], ["year", "First year", "plan"]]],
  ["Starting out", [["first", "First 1:1s", "people"], ["keys", "Key people", "key"], ["learn", "What I'm learning", "book"], ["role", "Your role", "role"], ["me", "How you work", "me"], ["words", "Hard moments", "words"]]]];
const NAV = GROUPS.flatMap(g => g[1]);
// Two names move on with time: the 90-day plan becomes the plan of the quarter, and the first year becomes the year.
const called = (S: State, id: string, t: string) => id === "plan" && after90(S) ? "Quarter plan" : id === "year" && dayOf(S) > 365 ? "Year plan" : t;
// A page name can carry a tab after a slash, such as #leave/rules.
const head = (r: string) => r.split("/")[0];
const isApp = (r: string) => NAV.some(n => n[0] === head(r)) || ["settings", "frame", "agendas", "guide"].includes(head(r)) || /^(person|meet|session|task)-/.test(r);
function Page({ S, r }: { S: State; r: string }) {
  const [page, tab = ""] = r.split("/");
  if (r.startsWith("person-")) return <PersonPage key={page} S={S} id={page.slice(7)} tab={tab} />;
  if (r.startsWith("task-")) return <TaskPage key={r} S={S} id={r.slice(5)} />;
  if (r.startsWith("meet-")) return <Meet S={S} k={r.slice(5)} />;
  if (r.startsWith("session-")) return <Meet S={S} sid={r.slice(8)} />;
  if (page === "results") return <Results S={S} tab={tab} />; if (page === "plan") return <Plan S={S} tab={tab} />; if (page === "year") return <Year S={S} tab={tab} />; if (page === "leave") return <Leave S={S} tab={tab} />; if (page === "first") return <Prepare S={S} tab={tab} />; if (page === "agendas") return <Agendas S={S} />; if (page === "lead") return <Lead S={S} tab={tab} />; if (page === "reports") return <Reports S={S} tab={tab} />; if (page === "insights") return <Insights S={S} tab={tab} />; if (page === "frame") return <FramePage S={S} tab={tab} />;
  const P = { skills: Skills, health: Health, wrap: Wrap, me: Me, people: People, kpis: Kpis, promises: PromisesPage, keys: Keys, learn: Learn, role: Role, words: Words, settings: Settings, guide: Guide }[page]; return P ? <P S={S} /> : page === "today" ? <Today S={S} /> : <Home S={S} />;
}
export function App() {
  const v = useStore(), r = useRoute(), theme = v.S?.prefs.theme ?? "auto", { accent = "", dense, slim } = v.S?.prefs ?? {};
  useEffect(() => { void store.start(); }, []);
  // The rest of the site follows once there is a moment, also while the passphrase is being typed.
  useEffect(() => { if (v.phase !== "locked" && v.phase !== "open") return; const t = setTimeout(() => void bringAll(files()), 700); return () => clearTimeout(t); }, [v.phase]);
  useEffect(() => { const e = document.documentElement; if (theme === "auto") { if (v.S) delete e.dataset.mode; } else e.dataset.mode = theme; }, [theme, !!v.S]);
  useEffect(() => { const d = document.documentElement.dataset; for (const [k, x] of [["accent", accent], ["dense", dense ? "1" : ""], ["slim", slim ? "1" : ""]] as const) if (x) d[k] = x; else delete d[k]; }, [accent, dense, slim]);
  // A link into the sample opens the sample, so pages can be shared and reloaded.
  useEffect(() => { if (DEMO && v.phase === "out" && isApp(r)) { const q = new URLSearchParams(location.search); store.demo(q.has("years") ? sampleYears() : q.has("new") ? blank("Sam Rivera", add(today(), +(q.get("new") || 1)), "fri") : undefined); }; }, [r, v.phase]);
  const undo = v.toast?.undo && (() => { const u = v.toast!.undo!; store.hush(); u(); }), toast = v.toast && v.S && isWin(v.toast.text) ? <Won key={v.toast.id} S={v.S} text={v.toast.text} r={r} undo={undo} /> : v.toast && <div className="toast" role="status" key={v.toast.id}><span>{v.toast.text}</span>{undo && <button onClick={undo}>Undo</button>}</div>;
  const body = v.phase === "loading" ? <div className="wait" role="status"><Logo /></div> : v.phase === "open" && v.recovery ? <Recovery k={v.recovery} /> : v.phase === "open" && v.renew ? <NewPassphrase /> : v.phase === "open" && v.S ? (r === "" && DEMO ? <Front /> : <Shell S={v.S} r={r} />) : v.phase === "code" ? <SecondStep /> : v.phase === "locked" ? <Unlock /> : v.phase === "new" ? <Setup /> : r === "signin" ? <SignIn /> : <><Front />{v.status.kind === "bad" && <p className="toast" role="alert">{v.status.text}</p>}</>;
  const on = useWorld(), open = v.phase === "open" && !!v.S && !v.recovery && !v.renew && !(r === "" && DEMO), front = !open && body !== null && (v.phase === "out" && r !== "signin" || v.phase === "open" && r === "" && DEMO && !v.recovery && !v.renew);
  useSheet(open ? r + !!v.S : "", on && open);
  return <>{on && !front && v.phase !== "loading" && <WorldHost S={open ? v.S : null} pose={open ? poseOf(r) : "gate"} focus={r.startsWith("person-") ? "person:" + r.slice(7).split("/")[0] : undefined} />}{body}{toast}</>;
}
// Where the camera goes for a page. Pages about one person or one meeting stay near the place they belong to.
const poseOf = (r: string) => { const h = head(r), d = h.split("-")[0]; return d === "person" ? "person" : d === "meet" || d === "session" ? /person/.test(h) ? "person" : "today" : d === "task" ? "first" : d === "frame" || d === "guide" ? "settings" : d === "agendas" ? "people" : isApp(r) ? d : "home"; };
function Shell({ S, r }: { S: State; r: string }) {
  arrive(head(r).split("-")[0] || "home"); const { status, email } = useStore(), [find, setFind] = useState(false), [menu, setMenu] = useState(false), [quick, setQuick] = useState(false), [keys, setKeys] = useState(false), [tour, setTour] = useState(false), shy = useSafe(), at = isApp(r) ? head(r).split("-")[0] : "home", on = at === "person" || r.startsWith("meet-person") ? "people" : at === "meet" || at === "session" || at === "task" ? "plan" : at === "frame" || at === "guide" ? "settings" : at === "agendas" ? "people" : at, main = useRef<HTMLElement>(null), owed = S.promises.filter(p => !p.done && p.by === "me").length;
  const nav = NAV.find(n => n[0] === on), title = nav && called(S, nav[0], nav[1]);
  if (at !== "task") { came.r = r || "home"; came.name = on === "plan" && at !== "plan" ? "Back" : on === "people" && at !== "people" ? "Back" : title ?? "Back"; }
  useEffect(() => { scrollTo(0, 0); setMenu(false); if (at !== "task") document.title = `${title ?? "Settings"} · Manager360`; }, [r]);
  useEffect(() => { const f = (e: KeyboardEvent) => { const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey, el = document.activeElement; if (ctrl && k === "k") { e.preventDefault(); setFind(true); } if (ctrl && k === "s") { e.preventDefault(); (el as HTMLElement | null)?.blur?.(); void store.flush().then(() => store.toast(DEMO ? "Nothing is saved in this preview" : store.get().status.kind === "ok" ? "Saved" : "Not saved yet")); }
    if (ctrl || e.altKey || document.querySelector("dialog[open], .tour") || el?.matches("input, textarea, select, [contenteditable]")) return; if (k === "/") { e.preventDefault(); setFind(true); } if (k === "l" && team(store.get().S!).length) { e.preventDefault(); setQuick(true); } if (e.key === "?") setKeys(true); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);
  // The menu is longer than most screens, so the page you are on is brought into view.
  useLayoutEffect(() => { const n = document.querySelector<HTMLElement>("aside nav"), a = n?.querySelector<HTMLElement>("[aria-current=page]"); if (!n || !a) return; const t = a.offsetTop, b = t + a.offsetHeight; if (t < n.scrollTop + 8) n.scrollTop = t - 40; else if (b > n.scrollTop + n.clientHeight - 28) n.scrollTop = b - n.clientHeight + 48; }, [on]);
  useEffect(() => { const f = () => setTour(true); addEventListener("tour", f); return () => removeEventListener("tour", f); }, []);
  useAutoLock(!DEMO && !!email, S.prefs.lock, S.prefs.away ?? -1);
  const link = ([id, t0, i]: [string, string, string], _n = 0, _l: unknown = 0, t = called(S, id, t0)) => <a key={id} href={"#" + id} aria-current={on === id ? "page" : undefined} title={S.prefs.slim ? t : undefined}><Icon n={i} /><span>{t}</span>{id === "promises" && owed > 0 && <em>{owed}</em>}</a>;
  const note = team(S).length > 0 && <button className="seek seek-note" title="Quick note" onClick={() => { setMenu(false); setQuick(true); }}><Icon n="plus" /><span>Quick note</span><kbd>L</kbd></button>, group = ([t, l]: [string, Nav[]]) => <Fragment key={t}>{t && <h2>{t}</h2>}{l.map(link)}</Fragment>;
  const write = <a href={CLAUDE} target="_blank" rel="noreferrer"><Icon n="edit" /><span>Write with Claude</span></a>;
  return <div className="shell"><a className="skip" href="#today" onClick={e => { e.preventDefault(); main.current?.focus(); }}>Skip to the page</a>
    <aside><a className="brand" href={DEMO || !email ? "#" : "#home"}><Logo /><span>Manager360</span></a><button className="seek" title="Search" onClick={() => setFind(true)}><Icon n="search" /><span>Search</span><kbd>Ctrl K</kbd></button>{note}<nav className="glides" aria-label="Main"><Glide on={on + S.prefs.slim} />{GROUPS.map(group)}{write}</nav>
      <footer><a href="#settings" aria-current={on === "settings" ? "page" : undefined}><Face id="me" name={S.me.name || "Me"} size={36} /><span><b><bdi>{S.me.name || "Settings"}</bdi></b><small className={"st-" + status.kind} role="status">{status.text}</small></span></a><button className="round slim-b" aria-label={S.prefs.slim ? "Open the menu" : "Make the menu narrow"} title={S.prefs.slim ? "Open the menu" : "Make the menu narrow"} onClick={() => store.edit(s => { s.prefs.slim = !s.prefs.slim; })}><Icon n={S.prefs.slim ? "right" : "left"} /></button>{email && <button className="round" aria-label="Lock" onClick={() => void store.lock()}><Icon n="lock" /></button>}</footer></aside>
    <main ref={main} tabIndex={-1} key={head(r).split("-")[0]}>{shy && <p className="shy" role="status"><Icon n="lock" />Safe to share your screen. Private notes can't be opened.<button className="text" onClick={() => safe.set(false)}>Turn it off</button></p>}{!DEMO && email && <BackupWatch />}<Page S={S} r={r} /></main>
    <nav className="dock" aria-label="Main">{NAV.slice(0, 4).map(([id, t, i]) => <a key={id} href={"#" + id} aria-current={on === id ? "page" : undefined}><Icon n={i} />{id === "plan" ? "Plan" : t.split(" ")[0]}</a>)}<button aria-expanded={menu} onClick={() => setMenu(true)}><Icon n="more" />More</button></nav>
    {(status.kind === "bad" || status.text.startsWith("Offline")) && <p className={"unsent st-" + status.kind} role="status"><Icon n={status.kind === "bad" ? "warn" : "lock"} />{status.text}</p>}
    {menu && <Dialog title="More" onClose={() => setMenu(false)}><div className="menu"><button onClick={() => { setMenu(false); setFind(true); }}><Icon n="search" /><span>Search</span></button>{note}{NAV.slice(4, 7).map(link)}{GROUPS.slice(1).map(group)}{write}<a href="#settings"><Icon n="gear" /><span>Settings</span></a></div><p className={"muted st-" + status.kind}>{status.text}</p></Dialog>}
    {find && <Find S={S} close={() => setFind(false)} quick={() => setQuick(true)} keys={() => setKeys(true)} />}{keys && <Shortcuts close={() => setKeys(false)} />}{tour && <Tour close={() => setTour(false)} />}{quick && <Quick S={S} close={() => setQuick(false)} />}</div>;
}
const DO = "do:";
function Find({ S, close, quick, keys }: { S: State; close: () => void; quick: () => void; keys: () => void }) {
  const acts: [string, () => void][] = [...(team(S).length ? [["Write a quick note", quick] as [string, () => void]] : []), ["Update the KPI numbers", () => go("kpis")], ["Make a leadership pack", () => go("reports/pack")], ["Save the results of a period", () => go("results")], ["Save a file", () => go("reports/files")], ["Bring in an Excel file", () => go("reports/import")], ["All agendas", () => go("agendas")], ["How it works", () => go("guide")], ["Take the tour", () => dispatchEvent(new Event("tour"))], ["Keyboard shortcuts", keys], [safe.get() ? "Stop hiding private notes" : "Safe to share my screen", () => safe.set(!safe.get())], [world.on ? "Turn the 3D landscape off" : "Turn the 3D landscape on", () => world.choose(world.on ? "off" : "on")], ["Light or dark", () => { const dark = getComputedStyle(document.documentElement).colorScheme === "dark"; store.edit(s => { s.prefs.theme = dark ? "light" : "dark"; }); }], ...(DEMO ? [[isYears(S) ? "See the made-up team in its first month" : "See the made-up team two years later", () => { store.demo(isYears(S) ? undefined : sampleYears()); go("home"); }] as [string, () => void]] : [["Lock", () => void store.lock()] as [string, () => void]])];
  const [q, setQ] = useState(""), [i, setI] = useState(0), list: [string, string, string][] = [...team(S).map(p => [p.name, p.role || "Person", "person-" + p.id] as [string, string, string]), ...NAV.map(n => [called(S, n[0], n[1]), "Page", n[0]] as [string, string, string]), ...(q.trim() ? [...ready(S).map(x => [`Results: ${x.l.toLowerCase()}, ${nameOf(S, x)}`, "Results", "results/" + code(x)] as [string, string, string]), ...chapters(S).filter(k => k !== "first").map(k => [`Plan for ${period(S, k)}`, "Page", "plan/" + k] as [string, string, string]), ...duties(S).map(d => [d.t, d.s, d.h.slice(1)] as [string, string, string])] : []), ["Settings", "Page", "settings"], ...acts.filter(a => q.trim()).map(a => [a[0], "Do it", DO + a[0]] as [string, string, string]), ...tasks(S).filter(t => q.trim() || !t.done).map(t => [t.text, t.done ? "Task, done" : "Task", "task-" + t.id] as [string, string, string]), ...S.keys.map(k => [k.name || k.role, "Key person", "keys"] as [string, string, string]), ...S.promises.filter(p => !p.done).map(p => [p.text, "Promise", "promises"] as [string, string, string]), ...S.kpis.map(k => [k.name, "KPI", "kpis"] as [string, string, string]),
    ...(q.length > 2 ? [...S.sessions.flatMap(s => [...Object.values(s.answers), ...Object.values(s.notes)].map(t => [t, `Notes, ${S.people.find(p => p.id === s.pid)?.name ?? "meeting"}`, "session-" + s.id] as [string, string, string])), ...QUESTIONS.flatMap(g => g.qs.map(x => [x.text, "Question", "learn"] as [string, string, string]))] : [])];
  const hit = list.filter(x => (x[0] + " " + x[1]).toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8), open = (r: string) => { close(); if (r.startsWith(DO)) acts.find(a => DO + a[0] === r)?.[1](); else go(r); };
  return <Dialog title="Search" instant onClose={close}><input className="find" autoFocus dir="auto" aria-label="Search people, tasks, notes, promises and pages" placeholder="People, tasks, notes, pages" value={q} role="combobox" aria-expanded="true" aria-controls="hits" aria-activedescendant={hit[i] ? "hit" + i : undefined} onChange={e => { setQ(e.target.value); setI(0); }} onKeyDown={e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setI(Math.max(0, Math.min(hit.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))); } if (e.key === "Enter" && hit[i]) open(hit[i][2]); }} />
    <ul className="hits" id="hits" role="listbox">{hit.map((x, n) => <li key={n} id={"hit" + n} role="option" aria-selected={n === i} onPointerEnter={() => setI(n)} onClick={() => open(x[2])}><b dir="auto">{x[0].split("\n")[0].slice(0, 90)}</b><small>{x[1]}</small></li>)}</ul>{!hit.length && <p className="calm">Nothing matches "{q}".</p>}</Dialog>;
}

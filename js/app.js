import { vault } from "./vault.js?v=5";
import { h, toast, hideToast, dialog, field, iso, parse, addDays, between, today, nice, soft, uid } from "./ui.js?v=5";
import { spring, drag, rubber, project, reduced, phone, tap } from "./motion.js?v=5";
import { TRACKS, PHASES, MEETINGS, milestones, BANK, SITUATIONS, CHECKLIST, WORDING, LIBRARY, PREREAD } from "./plan.js?v=5";
import { cloud, status } from "./cloud.js?v=5";
import { prepKit, emptyPrep } from "./prep.js?v=5";
import { merge } from "./merge.js?v=5";

const root = document.getElementById("app");
let S = null;            // decrypted state, only ever in memory
let tick = null;         // meeting clock
let idle = null;         // auto-lock
let saveTimer = null;

/* ---------- saving ---------- */
function save(later) {
  clearTimeout(saveTimer);
  const go = () => { saveTimer = null; if (!S) return; blend("notebook"); return vault.save(S).then(() => cloud.changed("notebook")).catch(() => toast("Couldn't save. This browser's storage is full or blocked.")); };
  if (later) saveTimer = setTimeout(go, 400); else return go();
}
// Forget everything readable: the notes, the key, and the team records' window.
function shut() {
  S = null; vault.lock(); clearInterval(tick); clearTimeout(idle); clearTimeout(saveTimer); saveTimer = null; cloud.idle();
  delete window.firstNinetyBridge; dropFrame(); document.body.classList.remove("in-m360");
  document.querySelectorAll("dialog").forEach(d => d.close());
}
let locking = false;
async function lock(message) {
  if (!S || locking) return;
  locking = true;
  try {
    await Promise.race([team?.save(), new Promise(ok => setTimeout(ok, 4000))]).catch(() => {});
    if (saveTimer) save();
    await vault.settled();
    if (cloud.pending()) await Promise.race([cloud.sync(), new Promise(ok => setTimeout(ok, 4000))]);
  } finally { locking = false; }
  shut(); gate(message);
}
function touch() {
  if (!S) return;
  clearTimeout(idle);
  // A running meeting keeps the app open for longer.
  const running = S.sessions.some(x => x.startedAt);
  idle = setTimeout(() => lock("Locked after a period without activity."), (running ? 120 : S.autolock) * 60000);
}
["pointerdown", "keydown"].forEach(e => addEventListener(e, touch));
addEventListener("pagehide", () => { if (S && saveTimer) save(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && S && saveTimer) save(); });
addEventListener("storage", e => {
  if (!S) return;
  if (e.key === vault.slot) { shut(); gate("Your notes changed in another tab. Unlock again to see the latest."); } // never overwrite the newer copy
  else if (e.key === vault.mark && frame) { dropFrame(); openTeam(); }
});

/* ---------- signing in ---------- */
function plate(...body) {
  hideToast(); document.title = "First Ninety"; root.className = "gate";
  root.replaceChildren(h("div", { class: "gate-art", "aria-hidden": "true" }, agendaBlocks(MEETINGS["team-1"], null, 4)), h("main", { class: "gate-form" }, h("div", { class: "stack" }, body)));
}
async function start() {
  plate(h("p", { role: "status" }, "Opening your notebook…"));
  let user = null;
  try { user = await cloud.user(); } catch { /* treated as signed out */ }
  if (!user) return plate(h("h1", {}, "Run every meeting of your first 90 days as a manager"),
    h("p", {}, "Timed agendas, the right questions, and a record of every promise. This notebook is private to its owner."),
    vault.exists() && h("p", {}, "Your notes are still on this device. Sign in to open them."),
    h("a", { class: "btn", href: "signin.html" }, "Sign in with Google"));
  const found = await cloud.preflight();
  if (found === "denied") return plate(h("h1", {}, "This account can't open the notebook"), h("p", {}, `You're signed in as ${cloud.email()}. Only the owner's Google account has access.`), h("button", { class: "btn", onclick: async () => { await cloud.signOut(); location.href = "signin.html"; } }, "Use another account"));
  if (found === "signed-out") { await cloud.signOut(); return start(); }
  if (!vault.exists() && found !== "empty") return plate(h("h1", {}, "Couldn't reach your notebook"), h("p", {}, "This device doesn't have a copy yet, so it needs a connection the first time."), h("button", { class: "btn", onclick: start }, "Try again"));
  gate();
}

/* ---------- lock screen ---------- */
function gate(message) {
  hideToast(); // an undo button must not outlive the unlocked notebook
  document.title = "First Ninety";
  root.className = "gate";
  const isNew = !vault.exists();
  root.replaceChildren(
    h("div", { class: "gate-art", "aria-hidden": "true" }, agendaBlocks(MEETINGS["person-1"], null, 4)),
    h("main", { class: "gate-form" }, isNew ? setupForm() : unlockForm(message)));
  root.querySelector("input")?.focus();
}
const pass = (auto, extra) => h("input", { type: "password", required: true, autocomplete: auto, ...extra });

function setupForm() {
  const a = pass("new-password", { minlength: 10 }), b = pass("new-password"), err = h("p", { class: "error", role: "alert" });
  const start = h("input", { type: "date", required: true, value: today() });
  const btn = h("button", { class: "btn" }, "Create my notebook");
  return h("form", { onsubmit: async e => {
    e.preventDefault(); err.textContent = "";
    if (a.value.length < 10) return void (err.textContent = "Use at least 10 characters. A few unrelated words work well.");
    if (a.value !== b.value) return void (err.textContent = "The two passphrases don't match.");
    btn.disabled = true; btn.textContent = "Encrypting…";
    S = { v: 1, start: start.value, weekend: "fri", autolock: 15, people: [], sessions: [], promises: [], checks: {}, dates: {}, prep: emptyPrep() };
    try { await vault.create(a.value, S); enter(); }
    catch { S = null; btn.disabled = false; btn.textContent = "Create my notebook"; err.textContent = "This browser is blocking storage. Leave private browsing and try again."; }
  } },
    h("h1", {}, "Run every meeting of your first 90 days as a manager"),
    h("p", {}, "Timed agendas, the right questions, and a record of every promise. Your notes are encrypted on this device with a passphrase only you know, before a copy is saved to your account."),
    field("Your first day in the job", start),
    field("Choose a passphrase", a, "At least 10 characters. It can't be recovered, so keep it somewhere safe."),
    field("Repeat the passphrase", b), err, btn,
    h("p", { class: "aside" }, `Signed in as ${cloud.email()}. `, h("button", { type: "button", class: "link", onclick: signOut }, "Sign out"), ". Already have a backup? ", h("button", { type: "button", class: "link", onclick: restoreDialog }, "Restore a backup")));
}
function unlockForm(message) {
  const a = pass("current-password"), err = h("p", { class: "error", role: "alert" }), btn = h("button", { class: "btn" }, "Unlock");
  return h("form", { onsubmit: async e => {
    e.preventDefault(); btn.disabled = true; btn.textContent = "Unlocking…"; err.textContent = "";
    try { S = await vault.unlock(a.value); enter(); }
    catch { btn.disabled = false; btn.textContent = "Unlock"; err.textContent = "That passphrase doesn't open this notebook."; a.select(); }
  } },
    h("h1", {}, "Your notebook is locked"), message && h("p", {}, message),
    field("Passphrase", a), err, btn,
    h("p", { class: "aside" }, "Forgot it? The notes can't be recovered, but you can ",
      h("button", { type: "button", class: "link", onclick: restoreDialog }, "restore a backup"), " or ",
      h("button", { type: "button", class: "link", onclick: eraseDialog }, "erase and start again"), "."),
    h("p", { class: "aside" }, `Signed in as ${cloud.email()}. `, h("button", { type: "button", class: "link", onclick: signOut }, "Sign out")));
}
function restoreDialog() {
  const file = h("input", { type: "file", accept: ".json,application/json", required: true }), p = pass("current-password"), err = h("p", { class: "error", role: "alert" });
  dialog("Restore a backup", [h("p", {}, vault.exists() ? "This replaces the notebook on this device." : "Choose the backup file you saved from another device."),
    field("Backup file", file), field("Passphrase for that backup", p), err], {
    label: "Restore backup", submit: async close => {
      err.textContent = "";
      try {
        const text = await file.files[0].text();
        await vault.settled();
        const got = await vault.restore(text, p.value);
        clearTimeout(saveTimer); saveTimer = null; dropFrame(); S = got.state; cloud.changed("notebook"); if (got.workbench) cloud.changed("workbench"); close(); enter(); toast("Backup restored");
      } catch { err.textContent = "That file and passphrase don't match. Check both and try again."; }
    } });
}
function eraseDialog() {
  const t = h("input", { type: "text", required: true, autocomplete: "off" }), err = h("p", { class: "error", role: "alert" });
  dialog("Erase this notebook", [h("p", {}, "This permanently deletes every note, person and promise, and all team records, on this device and in your account. Only a backup file can bring them back."), field("Type ERASE to confirm", t), err], {
    label: "Erase notebook", danger: true, submit: async close => {
      if (t.value.trim() !== "ERASE") return void (err.textContent = "Type ERASE in capital letters.");
      err.textContent = "";
      try { await cloud.wipe(); } catch { return void (err.textContent = "Your account couldn't be reached, so nothing was erased. Check your connection and try again."); }
      await vault.settled(); shut(); await vault.erase(); gate();
    } });
}

async function signOut() { if (S) await lock(); await cloud.signOut(); start(); }

/* ---------- planning ---------- */
const dayOf = date => between(S.start, date) + 1;
const dateOf = day => addDays(S.start, day - 1);
function workday(date) {
  const off = S.weekend === "fri" ? [5, 6] : [6, 0];
  while (off.includes(parse(date).getDay())) date = addDays(date, 1);
  return date;
}
const trackKey = (track, pid) => track === "person" ? pid : track;
const person = id => S.people.find(p => p.id === id);
const who = x => x.track === "person" ? person(x.pid)?.name || "Former team member" : TRACKS[x.track].name;
const here = () => S.people.filter(p => !p.gone);
const past = (track, pid) => S.sessions.filter(x => x.done && x.track === track && (x.pid || null) === (pid || null)).sort((a, b) => a.date < b.date ? -1 : 1);
const drafts = (track, pid) => S.sessions.filter(x => !x.done && x.track === track && (x.pid || null) === (pid || null));

// Every question in a meeting: the planned ones, then any the user added.
const asks = (x, i) => [...MEETINGS[x.tpl].segs[i].p.map((q, k) => [`${i}.${k}`, q]), ...(x.extra || []).filter(e => e.seg === i).map(e => [e.id, e.q])];
const answered = x => MEETINGS[x.tpl].segs.reduce((n, _, i) => n + asks(x, i).filter(([k]) => x.answers?.[k]?.a.trim()).length, 0);
const asked = x => MEETINGS[x.tpl].segs.reduce((n, _, i) => n + asks(x, i).length, 0);
// Opening an agenda to look at it doesn't count as starting the meeting.
const begun = x => !!(x.startedAt || x.spent || Object.values(x.notes).some(n => n.trim()) || Object.values(x.answers || {}).some(a => a.a.trim()) || Object.values(x.ticks).some(Boolean));
// The next meeting is the next milestone, or a regular meeting if the milestone is more than a rhythm away.
function next(track, pid) {
  const mine = drafts(track, pid), busy = mine.find(begun), picked = S.dates[trackKey(track, pid)];
  const own = picked >= today() ? picked : null;
  if (busy) return { track, pid, tpl: MEETINGS[busy.tpl], date: own || today(), draft: busy, live: true };
  const done = past(track, pid), held = new Set(done.map(x => x.tpl));
  const m = milestones(track).find(t => !held.has(t.id));
  const every = track === "person" ? (person(pid)?.every || 7) : 7;
  const last = done.at(-1), log = track === "person" && person(pid)?.log?.[0]?.d, met = !last || log > last.date ? log : last.date; // a 1:1 held in the team records counts too
  let tpl = m, date = m && dateOf(m.day);
  if (met) {
    const regular = addDays(met, every);
    if (!m || between(regular, date) > 2) { tpl = MEETINGS[track + "-w"]; date = regular; }
  }
  if (date < today()) date = today();
  date = workday(date);
  // Spread key 1:1s out, two people a day, instead of putting everyone on the same date.
  if (track === "person" && tpl.day) for (let i = Math.floor(here().findIndex(p => p.id === pid) / 2); i > 0; i--) date = workday(addDays(date, 1));
  return { track, pid, tpl, date: own || date, draft: mine.find(x => x.tpl === tpl.id) };
}
const upcoming = () => [next("manager"), next("team"), ...here().map(p => next("person", p.id))].sort((a, b) => !!b.live - !!a.live || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

// Brings notebooks saved by earlier versions up to date.
function upgrade(st) {
  const base = emptyPrep(); st.prep = { ...base, ...st.prep, me: { ...base.me, ...st.prep?.me } };
  for (const x of st.sessions) {
    x.answers ||= {}; x.extra ||= []; x.picked ||= {};
    // An answer whose question has since moved or changed keeps its own question.
    for (const [k, a] of Object.entries(x.answers)) {
      const m = /^(\d+)\.(\d+)$/.exec(k); if (!m) continue;
      const segs = MEETINGS[x.tpl].segs; if (segs[m[1]]?.p[m[2]] === a.q) continue;
      delete x.answers[k]; if (!a.a.trim()) continue;
      let key = null; segs.forEach((g, i) => { const at = g.p.indexOf(a.q); if (at >= 0 && !x.answers[`${i}.${at}`]) key = `${i}.${at}`; });
      if (!key) { key = uid(); x.extra.push({ id: key, seg: Math.min(+m[1], segs.length - 1), q: a.q }); }
      x.answers[key] = a;
    }
    for (const k of Object.keys(x.notes)) if (+k >= MEETINGS[x.tpl].segs.length) { const last = MEETINGS[x.tpl].segs.length - 1; x.notes[last] = [x.notes[last], x.notes[k]].filter(Boolean).join("\n"); delete x.notes[k]; }
    x.seg = Math.min(x.seg, MEETINGS[x.tpl].segs.length - 1);
  }
  return st;
}
const question = (x, key) => MEETINGS[x.tpl].segs.flatMap((_, i) => asks(x, i)).find(([k]) => k === key)?.[1];
const prep = prepKit({ S: () => S, save: l => save(l), refresh: () => refresh(), go: p => go(p), day: () => dayOf(today()), question, newSession, setDate: (n, d) => { S.dates[trackKey(n.track, n.pid)] = d; save(); } });

/* ---------- two devices ---------- */
cloud.hook({
  isOpen: () => !!S,
  onStatus: () => document.querySelectorAll(".sync").forEach(el => { el.textContent = status.text; el.dataset.kind = status.kind; }),
  async onRemote(name, text) {
    if (name === "notebook") {
      if (saveTimer) { await save(); throw Object.assign(new Error(), { kind: "changed" }); }
      let next;
      try { next = JSON.parse(await vault.read(text)); }
      catch { await vault.setRaw(name, text); shut(); gate("The passphrase was changed on another device. Unlock with the new one."); throw Object.assign(new Error(), { kind: "other-passphrase" }); }
      await vault.setRaw(name, text); S = upgrade(next); refresh();
    } else {
      if (team?.pending()) { await team.save(); throw Object.assign(new Error(), { kind: "changed" }); }
      await vault.read(text); await vault.setRaw(name, text); dropFrame(); openTeam();
    }
  },
  onIdle: () => { if (S && blend("cloud")?.book) { save(true); quiet(); } },
  onConflict: (name, h0) => new Promise(done => {
    const at = new Date(h0.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    const sel = h("select", {}, h("option", { value: "theirs" }, `The copy saved on ${h0.device}, ${at}`), h("option", { value: "mine" }, "The copy on this device"));
    let picked = null;
    dialog("Two versions of your notebook", [h("p", {}, "Your notes or team records changed on two devices before they could sync. Choose the version to keep. The other is saved to your downloads as an encrypted file."), field("Keep", sel)], { label: "Keep this version", submit: close => { picked = sel.value; close(); } }).addEventListener("close", () => done(picked));
  }),
  onLosing: (name, text) => saveFile(name === "notebook" ? text : JSON.stringify({ app: "first-ninety", kind: "backup", notebook: localStorage.getItem(vault.slot), workbench: text }), `first-ninety-backup-other-version-${today()}.json`)
});
addEventListener("online", () => S && cloud.sync());
document.addEventListener("visibilitychange", () => { if (!document.hidden && S) cloud.sync(); });

/* ---------- team records ---------- */
// They run in their own window inside the page, opened quietly after unlocking so both sides stay the same.
let frame = null, team = null;
function dropFrame() { team = null; frame?.remove(); frame = null; }
function openTeam() {
  if (frame || !S) return;
  const item = k => k === "state" ? "workbench" : k;
  window.firstNinetyBridge = {
    get: k => vault.getItem(item(k)), del: k => vault.delItem(item(k)), touch, backup,
    set: async (k, v) => { await vault.setItem(item(k), v); if (k === "state") cloud.changed("workbench"); return true; },
    path: () => view()[0] === "m360" ? view().slice(1).join("/") : "",
    ready(api) { team = api; if (blend("start")?.book) save(true); if (view()[0] === "m360") team.open(view().slice(1).join("/")); else quiet(); },
    blend() { if (blend("team")?.book) { save(true); tally(); } },
    // The window moved to another screen: keep the address and the menu in step.
    route(path) {
      if (view()[0] !== "m360" || !team) return;
      const to = "#m360/" + path; if (location.hash === to) return;
      history[location.hash === "#m360" ? "replaceState" : "pushState"](null, "", to); tally();
    },
    rhythm(eid) { const p = S?.people.find(q => q.eid === eid); return p && { every: p.every || 7, next: p.gone ? "" : next("person", p.id).date }; },
    person(eid) { const p = S.people.find(q => q.eid === eid); go(p ? "person/" + p.id : "people"); }
  };
  frame = h("iframe", { class: "m360", src: "workbench/index.html?v=5", title: "Team records" }); document.body.append(frame);
}
// Copies whatever changed on one side to the other.
function blend(from) {
  if (!S || !team || cloud.busy()) return null;
  try {
    const r = merge(S, team.state(), team.make, MEETINGS, uid);
    if (r.work) team.changed(from !== "team");
    return r;
  } catch (e) { console.error("Couldn't match the notebook and the team records", e); return null; }
}
// Redraws a screen that shows shared facts, unless something is being typed or decided on it.
function quiet() {
  tally();
  if (["today", "people", "person", "promises"].includes(view()[0]) && !document.querySelector("dialog[open]") && !document.activeElement?.matches("input, textarea, select")) refresh();
}

/* ---------- frame and routing ---------- */
const NAV = [[["today", "Today"], ["people", "People"], ["prepare", "Prepare"], ["promises", "Promises"], ["agendas", "Agendas"], ["say", "What to say"]],
  [["m360/today", "Team overview"], ["m360/schedule", "Schedule and leave"], ["m360/reports", "Reports"], ["m360/leader", "Leadership view"], ["m360/lifecycle", "Plan and reviews"], ["m360/exports", "Files and setup"]]];
const MAIN = ["today", "people", "prepare", "promises"]; // the ones that fit along the bottom of a phone
const ABOUT = { agendas: "Every meeting in the plan", say: "Wording for hard moments", "m360/today": "What needs you, everyone at a glance, weekly wrap-up", "m360/schedule": "Shifts, leave requests and cover", "m360/reports": "Business, people, growth and time off", "m360/leader": "Strategy, goals, results and asks for leadership", "m360/lifecycle": "First-year plan, skills, upward and executive reviews", "m360/exports": "Excel, Word and PowerPoint files, imports, framework", settings: "Account, privacy and backup" };
const GROUP = { today: "today", dashboard: "today", know: "today", wrapup: "today", schedule: "schedule", first: "schedule", reports: "reports", leader: "leader", lifecycle: "lifecycle", skills: "lifecycle", upward: "lifecycle", exec: "lifecycle", self: "lifecycle", exports: "exports", import: "exports", settings: "exports", guide: "exports" };
const view = () => (location.hash.slice(1) || "today").split("/");
function enter() {
  root.className = "shell"; upgrade(S); touch();
  navigator.storage?.persist?.().catch(() => {});
  cloud.sync(); route(); openTeam();
}
function go(path) { if (location.hash === "#" + path) route(); else location.hash = path; }
addEventListener("hashchange", () => { if (S) route(); });

// Which menu item the current screen belongs to.
function where() {
  const [v, id] = view();
  if (v === "m360") return id === "engineer" ? "people" : "m360/" + (GROUP[id || "today"] || "today");
  return { person: "people", meeting: S.sessions.find(q => q.id === id)?.pid ? "people" : "today" }[v] || v;
}
function tally() {
  if (!S) return;
  const at = where(), owed = S.promises.filter(p => !p.done && p.by === "me").length, n = root.querySelector(".side .count");
  root.querySelectorAll(".side a[data-k]").forEach(a => { const on = a.dataset.k === at || (a.dataset.k === "more" && !MAIN.includes(at)); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  if (n) { n.hidden = !owed; n.textContent = owed; n.setAttribute("aria-label", `, ${owed} open`); }
}
function route() {
  clearInterval(tick);
  const [v, id, ...rest] = view();
  const views = { today: todayView, people: peopleView, person: personView, agendas: agendasView, meeting: meetingView, promises: promisesView, say: sayView, settings: settingsView, prepare: () => prep.view([id, ...rest]), more: moreView, m360: () => [h("h1", { class: "sr" }, "Team records"), !team && h("p", { class: "opening", role: "status" }, "Opening the team records…")] };
  document.body.classList.toggle("in-m360", v === "m360");
  const body = (views[v] || todayView)(id);
  if (!body) return go("today");
  const link = ([k, label]) => h("a", { href: "#" + k, "data-k": k, class: MAIN.includes(k) ? null : "wide" }, label, k === "promises" ? h("span", { class: "count" }) : null);
  const main = h("main", { class: "view view-" + v, tabindex: "-1" }, body);
  root.replaceChildren(
    h("header", { class: "side" },
      h("a", { class: "brand", href: "#today" }, "First Ninety"),
      h("nav", { "aria-label": "Main" }, NAV.map(g => h("div", { class: "group" }, g.map(link))), h("a", { href: "#more", "data-k": "more", class: "narrow-only" }, "More")),
      h("div", { class: "side-end" }, h("p", { class: "sync", role: "status", "data-kind": status.kind }, status.text), h("a", { href: "#settings", "data-k": "settings" }, "Settings"), h("button", { class: "lock", onclick: () => lock() }, "Lock"))),
    main);
  tally();
  document.title = (main.querySelector("h1")?.textContent || "First Ninety") + " | First Ninety";
  scrollTo(0, 0);
  if (v === "m360") { openTeam(); team?.open([id, ...rest].filter(Boolean).join("/")); } else main.focus({ preventScroll: true });
}
const refresh = () => { const y = scrollY; route(); scrollTo(0, y); };

function moreView() {
  const list = l => h("ul", { class: "list more" }, l.map(([k, label]) => h("li", {}, h("a", { href: "#" + k }, h("strong", {}, label), h("span", {}, ABOUT[k])))));
  return [h("h1", {}, "More"), list([...NAV[0].filter(([k]) => !MAIN.includes(k)), ["settings", "Settings"]]), h("h2", {}, "Team records"), list(NAV[1]), h("p", { class: "sync", "data-kind": status.kind }, status.text)];
}

/* ---------- shared pieces ---------- */
function agendaBlocks(tpl, onpick, px = 7) {
  return h(onpick ? "ol" : "div", { class: `agenda t-${tpl.track}` }, tpl.segs.map((x, i) => {
    const inner = [h("b", {}, x.t), h("span", {}, `${x.m} min`)];
    const css = { "--h": `${Math.max(x.m * px, 30)}px`, "--m": x.m };
    return onpick ? h("li", { css }, h("button", { onclick: () => onpick(i) }, inner)) : h("div", { class: "seg", css }, inner);
  }));
}
function meetingRow(n) {
  return h("li", { class: `meet t-${n.track}` },
    h("div", { class: "meet-main" },
      h("strong", { dir: "auto" }, who(n)),
      h("span", {}, `${n.tpl.name}, ${n.tpl.total} min`)),
    n.live ? h("span", { class: "when" }, "In progress") : h("button", { class: "when link", title: "Change the date", onclick: () => dateDialog(n) }, nice(n.date)),
    h("button", { class: "btn small quiet", onclick: () => openMeeting(n) }, n.live ? "Continue" : "Open"));
}
function dateDialog(n) {
  const i = h("input", { type: "date", required: true, value: n.date, min: today() });
  dialog(`When do you meet ${n.track === "person" ? who(n) : n.track === "manager" ? "your manager" : "the team"}?`, field("Date", i), { label: "Save date", submit: close => { S.dates[trackKey(n.track, n.pid)] = i.value; save(); close(); refresh(); } });
}
function newSession(track, pid, tpl, date) {
  const picked = {};
  if (tpl === "person-1") MEETINGS[tpl].segs.forEach((g, i) => g.p.forEach((q, k) => { if (PREREAD.includes(q)) picked[`${i}.${k}`] = true; }));
  return { id: uid(), track, pid: pid || null, tpl, date, seg: 0, notes: {}, answers: {}, extra: [], picked, ticks: {}, spent: 0, startedAt: null, done: false };
}
function openMeeting(n) {
  let x = n.draft;
  if (!x) {
    S.sessions.push(x = newSession(n.track, n.pid, n.tpl.id, n.date)); save();
  }
  go("meeting/" + x.id);
}
function keepPromise(p, done) {
  p.done = done; save(); refresh();
  toast(done ? "Marked as kept" : "Reopened", () => { p.done = !done; save(); refresh(); });
}
function dropPromise(p) {
  const at = S.promises.indexOf(p); if (at < 0) return;
  S.promises.splice(at, 1); save(); refresh();
  toast("Promise deleted", () => { S.promises.splice(at, 0, p); save(); refresh(); });
}
// Swipe right to keep, left to delete. The checkbox and × do the same without a gesture.
function promiseRow(p, showWho = true) {
  const late = !p.done && p.due && p.due < today();
  const face = h("div", { class: "face" },
    h("label", {}, h("input", { type: "checkbox", checked: p.done, onchange: e => keepPromise(p, e.target.checked) }), h("span", { dir: "auto" }, p.text)),
    h("span", { class: late ? "late" : "meta" }, [showWho && p.who, p.due && (late ? `was due ${soft(p.due)}` : `due ${soft(p.due)}`)].filter(Boolean).join(", ")),
    h("button", { class: "x", "aria-label": `Delete promise: ${p.text}`, onclick: () => dropPromise(p) }, "×"));
  const li = h("li", { class: "promise" + (p.done ? " kept" : "") },
    h("div", { class: "under", "aria-hidden": "true" }, h("span", { class: "yes" }, p.done ? "Reopen" : "Kept"), h("span", { class: "no" }, "Delete")), face);
  let x = 0, base = 0, motion = null, armed = 0, leaving = false;
  const put = v => { x = v; face.style.transform = v ? `translateX(${v}px)` : ""; li.classList.toggle("to-keep", v > 0); li.classList.toggle("to-drop", v < 0); };
  drag(face, "x", {
    can: e => !leaving && e.clientX > 24 && e.clientX < innerWidth - 24, // leave the screen edges to the browser's own back gesture
    grab: () => { if (!motion?.running) return false; motion.stop(); return true; },
    begin: () => { motion?.stop(); base = x; },
    move: dx => {
      put(base + dx);
      const now = Math.abs(x) > li.offsetWidth * .4 ? Math.sign(x) : 0;
      if (now !== armed) { armed = now; li.classList.toggle("armed", !!now); if (now) tap(); }
    },
    end: (dx, v, cancelled) => {
      const w = li.offsetWidth, rest = x + project(v, .995), go = !cancelled && Math.sign(rest) === Math.sign(x) && Math.abs(rest) > w * .4 ? Math.sign(x) : 0;
      armed = 0; li.classList.toggle("armed", !!go);
      const act = () => go > 0 ? keepPromise(p, !p.done) : dropPromise(p);
      if (reduced()) { if (go) act(); else put(0); return; }
      leaving = !!go;
      motion = spring({ from: x, to: go * w, velocity: v, damping: go ? 1 : .8, response: .3, onframe: put, done: go ? act : null });
    }
  });
  return li;
}
const openTemplate = (track, pid, tpl) => openMeeting({ track, pid, tpl, date: today(), draft: drafts(track, pid).find(x => x.tpl === tpl.id) });
function series(track, pid) {
  return h("ul", { class: "list series t-" + track }, [...milestones(track), MEETINGS[track + "-w"]].map(t => {
    const held = t.day && past(track, pid).findLast(x => x.tpl === t.id), open = drafts(track, pid).find(x => x.tpl === t.id), x = held || open;
    const total = x ? asked(x) : t.segs.reduce((n, g) => n + g.p.length, 0), n = x ? answered(x) : 0;
    return h("li", {}, h("i", { class: held ? "done" : "", "aria-hidden": "true" }),
      h("div", {}, h("strong", {}, t.name), h("span", {}, `${held ? "Held " + soft(held.date) : t.day ? "About day " + t.day : "Between key meetings"}, ${t.total} min`)),
      h("span", { class: "tally" }, n ? `${n} of ${total} answered` : `${total} questions`),
      h("button", { class: "btn small quiet", "aria-label": `${held ? "Review" : open && begun(open) ? "Continue" : "Open"} ${t.name}`, onclick: () => held ? go("meeting/" + held.id) : openTemplate(track, pid, t) }, held ? "Review" : open && begun(open) ? "Continue" : "Open"));
  }));
}
function promiseForm(whoName, sid, after) {
  const text = h("input", { type: "text", required: true, placeholder: "What was promised", "aria-label": "What was promised", dir: "auto", maxlength: 300 });
  const by = h("select", { "aria-label": "Who promised" }, h("option", { value: "me" }, "I promised"), h("option", { value: "them" }, whoName ? "They promised" : "Someone promised me"));
  const due = h("input", { type: "date", "aria-label": "Due date", value: addDays(today(), 7) });
  const name = whoName ? null : h("input", { type: "text", placeholder: "With whom", "aria-label": "With whom", required: true, dir: "auto", maxlength: 80 });
  return h("form", { class: "promise-form", onsubmit: e => {
    e.preventDefault(); if (!text.value.trim()) return;
    S.promises.push({ id: uid(), text: text.value.trim(), by: by.value, who: whoName || name.value.trim(), due: due.value, done: false, sid: sid || null });
    save(); toast("Promise added"); after();
  } }, text, by, name, due, h("button", { class: "btn small" }, "Add promise"));
}

/* ---------- today ---------- */
function todayView() {
  const list = upcoming(), n = list[0], d = dayOf(today());
  const target = n.track === "person" ? who(n) : n.track === "manager" ? "your manager" : "the whole team";
  const when = d < 1 ? (d === 0 ? "You start tomorrow." : `You start in ${1 - d} days.`) : d <= 90 ? `Day ${d} of 90.` : `Day ${d}. The first 90 are behind you.`;
  const owed = S.promises.filter(p => !p.done && p.by === "me").sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : 1);
  const listKey = d < 1 ? "before" : "week1";
  const needs = team?.needs() || [];
  const items = CHECKLIST[listKey], open = items.filter((_, i) => !S.checks[listKey + i]);
  return [
    h("section", { class: `lead t-${n.track}` },
      h("div", { class: "lead-text" },
        h("p", { class: "day" }, when),
        h("h1", {}, n.live ? "Carry on with " : `${n.date === today() ? "Today" : nice(n.date)}, meet `, h("bdi", {}, target)),
        h("p", { class: "goal" }, h("b", {}, n.tpl.name + ". "), n.tpl.goal),
        h("div", { class: "row" }, h("button", { class: "btn", onclick: () => openMeeting(n) }, n.live ? "Continue meeting" : "Open the agenda"),
          !n.live && h("button", { class: "btn quiet", onclick: () => dateDialog(n) }, "Change the date"))),
      agendaBlocks(n.tpl, null, Math.min(7, 300 / n.tpl.total))),
    ninety(d),
    h("div", { class: "cols" },
      h("section", {}, h("h2", {}, "Coming up"),
        h("ul", { class: "list" }, list.slice(1, 8).map(meetingRow)),
        !here().length && h("div", { class: "empty" }, h("p", {}, "Add the people who report to you, and each one gets their own series of 1:1s."), h("button", { class: "btn small", onclick: () => personDialog() }, "Add a person")),
        list.length > 8 && h("p", {}, h("a", { href: "#people" }, `See all ${here().length} people`))),
      h("section", {}, h("h2", {}, "What you promised"),
        owed.length ? h("ul", { class: "list" }, owed.slice(0, 6).map(p => promiseRow(p))) : h("p", { class: "empty" }, "No open promises. Add them during a meeting and they appear here until you keep them."),
        needs.length > 0 && [h("h2", { class: "gap" }, "Also waiting for you"), h("ul", { class: "list needs" }, needs.map(q => h("li", {}, h("a", { href: "#m360/" + q.path }, h("strong", { dir: "auto" }, q.title), h("span", { dir: "auto" }, q.sub)))))],
        (open.length > 0 && d <= 14) && [h("h2", { class: "gap" }, listKey === "before" ? "Before you start" : "Week 1 checklist"),
          h("ul", { class: "list checks" }, items.map((t, i) => h("li", {}, h("label", {}, h("input", { type: "checkbox", checked: !!S.checks[listKey + i], onchange: e => { S.checks[listKey + i] = e.target.checked; save(); } }), h("span", {}, t)))))]))
  ];
}
let phasePick = null;
function ninety(d) {
  const current = Math.max(0, PHASES.findIndex(p => d <= p.to));
  const auto = d > 90 ? PHASES.length - 1 : current;
  const box = h("div", { class: "phase-detail", "aria-live": "polite" });
  const show = i => {
    phasePick = i; const p = PHASES[i];
    band.style.setProperty("--from", (p.from - 1) / 90); band.style.setProperty("--to", p.to / 90);
    btns.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    box.replaceChildren(h("h3", {}, p.aim), h("dl", {}, ["manager", "person", "team"].map(t => h("div", { class: "t-" + t }, h("dt", {}, TRACKS[t].name), h("dd", {}, p[t])))));
  };
  const band = h("div", { class: "band", "aria-hidden": "true" });
  const btns = PHASES.map((p, i) => h("button", { class: "phase", onclick: () => show(i) }, p.name));
  const lane = t => {
    const doneIds = t === "person"
      ? milestones(t).filter(m => here().length && here().every(p => past(t, p.id).some(x => x.tpl === m.id))).map(m => m.id)
      : past(t).map(x => x.tpl);
    return h("div", { class: "lane t-" + t }, h("span", { class: "lane-name" }, TRACKS[t].short), h("div", { class: "rail" },
      milestones(t).map(m => h("i", { class: doneIds.includes(m.id) ? "done" : "", css: { "--x": (m.day - 1) / 90 }, title: `${m.name}, about day ${m.day}` }))));
  };
  const el = h("section", { class: "ninety", "aria-label": "Your 90 days" }, h("h2", {}, "Your 90 days, to scale"),
    h("div", { class: "phases" }, btns), h("div", { class: "scale" }, band, ["manager", "person", "team"].map(lane),
      d >= 1 && d <= 90 && h("div", { class: "now", css: { "--x": (d - .5) / 90 }, "aria-hidden": "true" })),
    h("p", { class: "key" }, "Each mark is a key meeting. Filled marks are done."), box);
  show(phasePick ?? auto);
  return el;
}

/* ---------- people ---------- */
function personDialog(p) {
  const name = h("input", { type: "text", required: true, value: p?.name || "", dir: "auto", maxlength: 80, autocomplete: "off" }), role = h("input", { type: "text", value: p?.role || "", dir: "auto", maxlength: 120, autocomplete: "off" });
  const email = h("input", { type: "email", value: p?.email || "", maxlength: 120, autocomplete: "off" }), tenure = h("input", { type: "text", value: p?.tenure || "", placeholder: "3 years", dir: "auto", maxlength: 80, autocomplete: "off" }), joiner = h("input", { type: "checkbox", checked: !!p?.joiner }), gone = h("input", { type: "checkbox", checked: !!p?.gone });
  const kind = h("select", {}, Object.entries(SITUATIONS).map(([k, v]) => h("option", { value: k, selected: (p?.kind || "none") === k }, v[0])));
  const every = h("select", {}, h("option", { value: 7, selected: p?.every !== 14 }, "Every week"), h("option", { value: 14, selected: p?.every === 14 }, "Every two weeks"));
  dialog(p ? "Edit person" : "Add a person", [field("Name", name), field("Role", role), field("Email", email, "Only used to fill in messages and invites."), field("Time in the team", tenure), h("label", { class: "tickline" }, joiner, h("span", {}, "New joiner. Adds a first-month checklist and an onboarding buddy.")), field("How often you meet", every), field("What to keep in mind", kind, "Changes the advice you see. You can update it as you learn more."), p && h("label", { class: "tickline" }, gone, h("span", {}, "Has left the team. Keeps every record and stops planning 1:1s."))], {
    label: p ? "Save changes" : "Add person", submit: close => {
      if (!name.value.trim()) return;
      const v = { name: name.value.trim(), role: role.value.trim(), kind: kind.value, every: +every.value, email: email.value.trim(), tenure: tenure.value.trim(), joiner: joiner.checked, gone: gone.checked };
      if (p) { S.promises.forEach(q => { if (q.who === p.name) q.who = v.name; }); Object.assign(p, v); } else S.people.push({ id: uid(), ...v });
      save(); close(); toast(p ? "Changes saved" : "Person added"); refresh();
    } });
}
function peopleView() {
  const left = S.people.filter(p => p.gone);
  return [h("div", { class: "head" }, h("h1", {}, "People"), h("div", { class: "row" }, h("a", { class: "btn quiet", href: "#m360/import" }, "Import from Excel"), h("button", { class: "btn", onclick: () => personDialog() }, "Add a person"))),
    here().length ? h("ul", { class: "people" }, here().map(p => {
      const n = next("person", p.id), done = past("person", p.id).length;
      return h("li", {}, h("a", { href: "#person/" + p.id }, h("strong", { dir: "auto" }, p.name), h("span", { dir: "auto" }, p.role || "Role not added")),
        h("div", { class: "beads", role: "img", "aria-label": `${done} meetings held` }, milestones("person").map(m => h("i", { class: past("person", p.id).some(x => x.tpl === m.id) ? "done" : "" }))),
        h("span", { class: "nextup" }, n.live ? "Meeting in progress" : `${n.tpl.name}, ${nice(n.date)}`),
        h("button", { class: "btn small quiet", onclick: () => openMeeting(n) }, n.live ? "Continue" : "Open 1:1"));
    })) : h("div", { class: "empty big" }, h("p", {}, "Nobody here yet. Add each person who reports to you to plan their 1:1s, keep notes and track what you promised them.")),
    left.length ? h("details", { class: "record" }, h("summary", {}, h("strong", {}, "Left the team"), h("span", {}, left.length)), h("ul", { class: "list more" }, left.map(p => h("li", {}, h("a", { href: "#person/" + p.id }, h("strong", { dir: "auto" }, p.name), h("span", { dir: "auto" }, p.role || "Role not added")))))) : null];
}
const FORM = { weekly: "Weekly 1:1", monthly: "Monthly career 1:1", quarterly: "Quarterly review", discovery: "Discovery 1:1" };
function personView(id) {
  const p = person(id); if (!p) return null;
  const n = next("person", id), done = past("person", id).reverse(), prom = S.promises.filter(q => q.who === p.name);
  return [h("div", { class: "head" }, h("div", {}, h("h1", { dir: "auto" }, p.name), (p.role || p.tenure) && h("p", { class: "sub", dir: "auto" }, [p.role, p.tenure].filter(Boolean).join(", "))),
    h("div", { class: "row" }, h("button", { class: "btn quiet", onclick: () => personDialog(p) }, "Edit"), h("button", { class: "btn quiet", onclick: () => removePerson(p) }, "Remove"))),
    (!team || team.has(p.eid)) && p.eid && h("nav", { class: "tabs", "aria-label": p.name }, h("a", { href: "#person/" + p.id, "aria-current": "page" }, "1:1s and notes"), h("a", { href: "#m360/engineer/" + p.eid }, "Full record")),
    h("p", { class: "advice" }, h("b", {}, SITUATIONS[p.kind || "none"][0] + ". "), SITUATIONS[p.kind || "none"][1]),
    !p.gone && [h("h2", {}, "Next 1:1"), h("ul", { class: "list" }, meetingRow(n)), h("div", { class: "row" }, h("button", { class: "btn small quiet", onclick: () => prep.invite(n, p.name, p.email) }, "Save a calendar invite"), h("a", { class: "btn small quiet", href: "#prepare/messages/d4/" + p.id }, "Write the invitation"))],
    prep.personParts(p),
    h("h2", {}, "All 1:1s"), series("person", id),
    h("h2", {}, "Promises"), prom.length ? h("ul", { class: "list" }, prom.map(q => promiseRow(q, false))) : null, promiseForm(p.name, null, refresh),
    h("h2", {}, "Past 1:1s"), done.length ? done.map(record) : h("p", { class: "empty" }, "Your answers from each 1:1 will appear here."),
    p.log?.length && (!team || team.has(p.eid)) ? [h("h2", {}, "1:1s in the full record"), h("ul", { class: "list more" }, p.log.map(l => h("li", {}, h("a", { href: `#m360/engineer/${p.eid}/sessions/${l.id}` }, h("strong", {}, FORM[l.t] || "1:1"), h("span", {}, nice(l.d))))))] : null];
}
function removePerson(p) {
  dialog(`Remove ${p.name}?`, h("p", {}, "This deletes their 1:1 notes, promises and full record: skills, scorecards, reviews and leave. It can't be undone. To keep them, choose Edit and mark that they have left the team."), { label: "Remove person", danger: true, submit: close => {
    S.people = S.people.filter(q => q !== p); S.sessions = S.sessions.filter(x => x.pid !== p.id); S.promises = S.promises.filter(q => q.who !== p.name); delete S.dates[p.id]; delete S.prep.topics[p.id];
    save(); close(); go("people"); toast("Person removed");
  } });
}
function record(x) {
  const t = MEETINGS[x.tpl], rows = t.segs.map((g, i) => {
    const qa = asks(x, i).filter(([k]) => x.answers?.[k]?.a.trim()), more = x.notes[i]?.trim();
    return (qa.length || more) && [h("h3", {}, g.t), h("dl", {}, qa.map(([k]) => [h("dt", { dir: "auto" }, x.answers[k].q), h("dd", { dir: "auto" }, x.answers[k].a)]), more && [h("dt", {}, "Other notes"), h("dd", { dir: "auto" }, more)])];
  }).filter(Boolean);
  return h("details", { class: `record t-${x.track}` }, h("summary", {}, h("strong", {}, t.name), h("span", {}, nice(x.date))),
    rows.length ? rows : h("p", {}, "No answers were written down."), h("a", { href: "#meeting/" + x.id }, "Open and edit"));
}

/* ---------- agendas ---------- */
function agendasView() {
  const block = t => h("section", { class: "t-" + t }, h("h2", {}, TRACKS[t].name), h("p", { class: "sub" }, TRACKS[t].purpose),
    h("div", { class: "shelf" }, [...milestones(t), MEETINGS[t + "-w"]].map(m => h("details", { class: "plan t-" + t },
      h("summary", {}, h("strong", {}, m.name), h("span", {}, m.day ? `About day ${m.day}` : "Between key meetings"), h("div", { class: "mini", "aria-label": `${m.total} minutes` }, m.segs.map(g => h("i", { css: { "--m": g.m } })), h("em", {}, `${m.total} min`))),
      h("p", {}, m.goal), h("ol", {}, m.segs.map(g => h("li", {}, h("b", {}, g.t), h("span", {}, `${g.m} min`), h("ul", {}, g.p.map(q => h("li", {}, q)))))),
      t === "person" ? h("p", {}, h("a", { href: "#people" }, "Choose a person to answer these questions")) : h("p", {}, h("button", { class: "btn small", onclick: () => openTemplate(t, null, m) }, "Open and answer"))))),
    t !== "person" && past(t).length ? [h("h3", {}, "Your notes"), past(t).reverse().map(record)] : null);
  return [h("h1", {}, "Agendas"), h("p", { class: "sub" }, "Every meeting in the plan. Bar widths show how the time is split."), ["manager", "person", "team"].map(block)];
}

/* ---------- running a meeting ---------- */
const clock = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
function meetingView(id) {
  const x = S.sessions.find(q => q.id === id); if (!x) return null;
  const t = MEETINGS[x.tpl], p = x.pid && person(x.pid), starts = []; t.segs.reduce((a, g) => (starts.push(a), a + g.m), 0);
  const spent = () => x.spent + (x.startedAt ? (Date.now() - x.startedAt) / 1000 : 0);
  const stage = h("div", { class: "stage" }), time = h("span", { class: "clock", role: "timer" }), hint = h("p", { class: "hint", role: "status" });
  const line = h("div", { class: "nowline", "aria-hidden": "true" });
  const toggle = h("button", { class: "btn", onclick: () => { if (x.startedAt) { x.spent = spent(); x.startedAt = null; } else x.startedAt = Date.now(); save(); touch(); paint(); } });
  const strip = agendaBlocks(t, i => { if (listed()) {
      x.seg = i; save(true); mark(); const c = stage.children[i];
      scrollTo({ top: scrollY + c.getBoundingClientRect().top - (phone() ? 84 : 24), behavior: reduced() ? "auto" : "smooth" });
      c.querySelector("h2").focus({ preventScroll: true }); return;
    }
    if (i === x.seg) return; slide.settle(); x.seg = i; save(true); draw(); }, Math.max(5, Math.min(12, 460 / t.total)));
  strip.append(line);
  const lis = [...strip.querySelectorAll("li")];

  function paint() {
    const sec = spent(), min = sec / 60;
    time.textContent = `${clock(sec)} of ${t.total}:00`;
    toggle.textContent = x.startedAt ? "Pause" : x.spent ? "Resume" : "Start the clock";
    let k = starts.findLastIndex(a => min >= a);
    const f = Math.min(1, (min - starts[k]) / t.segs[k].m), li = lis[k];
    line.style.setProperty("--y", `${li.offsetTop + li.offsetHeight * f}px`);
    line.style.setProperty("--xpx", `${li.offsetLeft + li.offsetWidth * f}px`);
    line.hidden = !sec;
    const msg = !sec ? "" : min >= t.total ? "Time is up. Agree the next steps and close." : k > x.seg ? `The plan says it's time for “${t.segs[k].t}”.` : "";
    if (hint.textContent !== msg) hint.textContent = msg;
  }
  const filled = i => !!x.notes[i]?.trim() || asks(x, i).some(([k]) => x.answers[k]?.a.trim());
  const tally = h("p", { class: "sub tally", role: "status" });
  const count = () => { const n = Object.keys(x.picked).length; tally.textContent = `${answered(x)} of ${asked(x)} answered${n ? `, ${n} picked` : ""}`; };
  const grow = el => { el.style.height = "auto"; el.style.height = Math.max(el.scrollHeight + 2, 48) + "px"; };
  const fit = node => node.querySelectorAll("textarea").forEach(grow);
  const box = (i, value, label, placeholder, write) => h("textarea", { rows: 1, dir: "auto", "aria-label": label, placeholder, value, oninput: e => { write(e.target.value); grow(e.target); lis[i].classList.toggle("noted", filled(i)); count(); save(true); } });
  function panelFor(i, all) {
    const g = t.segs[i], only = S.layout === "picked", shown = asks(x, i).filter(([k]) => !only || x.picked[k]), reload = () => { save(); count(); all ? drawAll(i) : draw(); };
    const own = h("input", { type: "text", list: "bank", dir: "auto", maxlength: 300, placeholder: "Add your own question", "aria-label": `Add a question to ${g.t}`, autocomplete: "off" });
    return h("section", { class: "panel", "data-seg": i },
      h("div", { class: "panel-head" }, h("h2", { tabindex: "-1" }, g.t), h("span", {}, `${g.m} min`)),
      g.tip && h("p", { class: "advice" }, g.tip),
      !shown.length && h("p", { class: "sub" }, "Nothing picked here."),
      h("ol", { class: "asks" }, shown.map(([k, q]) => {
        const extra = x.extra.find(e => e.id === k);
        return h("li", {}, h("div", { class: "ask" }, h("span", { dir: "auto" }, q), h("button", { class: "pick", "aria-pressed": String(!!x.picked[k]), "aria-label": `Pick: ${q}`, onclick: e => { x.picked[k] ? delete x.picked[k] : x.picked[k] = true; e.currentTarget.setAttribute("aria-pressed", String(!!x.picked[k])); e.currentTarget.textContent = x.picked[k] ? "Picked" : "Pick"; count(); save(); } }, x.picked[k] ? "Picked" : "Pick"),
          extra && h("button", { class: "x", "aria-label": `Remove question: ${q}`, onclick: () => {
            const old = x.answers[k]; x.extra = x.extra.filter(e => e !== extra); delete x.answers[k]; delete x.picked[k]; reload();
            toast("Question removed", () => { x.extra.push(extra); if (old) x.answers[k] = old; save(); refresh(); });
          } }, "×")),
          box(i, x.answers[k]?.a || "", `Answer: ${q}`, q.includes("?") ? "Answer" : "Notes", v => { x.answers[k] = { q, a: v }; }));
      })),
      h("form", { class: "own", onsubmit: e => { e.preventDefault(); const q = own.value.trim(); if (!q) return; const id = uid(); x.extra.push({ id, seg: i, q }); x.picked[id] = true; reload(); } }, own, h("button", { class: "btn small quiet" }, "Add question")),
      box(i, x.notes[i] || "", `Other notes on ${g.t}`, "Other notes", v => { x.notes[i] = v; }),
      !all && h("div", { class: "row between" }, h("button", { class: "btn quiet", disabled: i === 0, onclick: () => slide.go(-1) }, "Back"),
        i < t.segs.length - 1 ? h("button", { class: "btn quiet", onclick: () => slide.go(1) }, `Next: ${t.segs[i + 1].t}`) : null));
  }
  let panel = null;
  function mark() {
    lis.forEach((li, i) => { li.firstChild.setAttribute("aria-current", i === x.seg ? "step" : "false"); li.classList.toggle("noted", filled(i)); });
    count(); paint();
  }
  const listed = () => S.layout !== "steps";
  function draw() { stage.classList.remove("all"); panel = panelFor(x.seg); stage.replaceChildren(panel); fit(stage); mark(); }
  function drawAll(focus) {
    stage.classList.add("all"); stage.replaceChildren(...t.segs.map((_, i) => panelFor(i, true))); fit(stage); mark();
    if (focus != null) stage.children[focus].querySelector(".own input").focus({ preventScroll: true });
  }
  const show = () => { slide.settle(); listed() ? drawAll() : draw(); };
  // In the full list, the agenda follows the section being read.
  const follow = () => {
    if (!stage.isConnected) return removeEventListener("scroll", follow);
    if (!listed()) return;
    const line = innerHeight * .35, k = [...stage.children].findLastIndex(c => c.getBoundingClientRect().top < line), i = scrollY + innerHeight > document.documentElement.scrollHeight - 4 && k < 0 ? 0 : Math.max(0, k);
    if (i !== x.seg) { x.seg = i; mark(); }
  };
  addEventListener("scroll", follow, { passive: true });
  const layout = h("div", { class: "phases", role: "group", "aria-label": "Layout" }, [["all", "All questions"], ["picked", "Picked"], ["steps", "One step"]].map(([k, l]) => h("button", { class: "phase", "aria-pressed": String(k === (S.layout || "all")), onclick: e => { S.layout = k; save(); [...layout.children].forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget))); stage.style.removeProperty("--tall"); show(); if (!listed()) level(); } }, l)));

  // On a phone the steps sit side by side, in the same order as the agenda bar. Swipe between them.
  const slide = (() => {
    let at = 0, base = 0, caught = false, motion = null, side = 0, near = null;
    const gap = 24, width = () => stage.offsetWidth + gap, has = d => x.seg + d >= 0 && x.seg + d < t.segs.length;
    const clear = () => { near?.remove(); near = null; side = 0; };
    const put = v => {
      at = v; const want = v > 0 ? -1 : v < 0 ? 1 : 0;
      if (want !== side) { clear(); side = want; if (want && has(want)) { near = panelFor(x.seg + want); near.inert = true; near.classList.add("near"); stage.append(near); fit(near); } }
      panel.style.transform = v ? `translateX(${v}px)` : "";
      if (near) near.style.transform = `translateX(${v + side * width()}px)`;
    };
    const rest = (v, thrown) => { motion = spring({ from: at, to: 0, velocity: v, damping: thrown ? .86 : 1, response: .34, onframe: put, done: clear }); };
    // The new step becomes the current one straight away, so a second swipe can catch it mid-flight.
    const commit = d => {
      const offset = at + d * width();
      document.activeElement?.blur?.(); clear();
      x.seg += d; save(true); panel = panelFor(x.seg); stage.replaceChildren(panel); fit(panel); mark(); put(offset);
    };
    const settle = () => { motion?.stop(); clear(); at = 0; if (panel) panel.style.transform = ""; };
    drag(stage, "x", {
      can: e => !listed() && phone() && e.clientX > 24 && e.clientX < innerWidth - 24 && !document.activeElement?.matches("textarea, input"),
      grab: () => { caught = !!motion?.running; if (caught) motion.stop(); return caught; },
      begin: () => { motion?.stop(); base = at; },
      move: dx => { const v = base + dx; put(has(v > 0 ? -1 : 1) ? v : rubber(v, stage.offsetWidth)); },
      end: (dx, v, cancelled) => {
        // Catching a moving step and flicking again means "one more", so speed decides, not distance.
        const again = caught && Math.abs(dx) > 40 && Math.abs(v) > 400;
        const land = at + project(v, .995), d = (again ? v : land) > 0 ? -1 : 1;
        const go = !cancelled && has(d) && (again || (Math.abs(land) > stage.offsetWidth * .4 && Math.sign(land) === Math.sign(at)));
        if (go) { commit(d); tap(); }
        if (reduced()) settle(); else rest(v, true);
      }
    });
    return { settle, go(d) {
      if (!has(d)) return;
      motion?.stop();
      if (phone() && !reduced()) { commit(d); rest(0); } else { settle(); x.seg += d; save(true); draw(); }
      panel.querySelector("h2").focus({ preventScroll: true });
    } };
  })();
  // Every step gets the height of the tallest, so nothing below the notes jumps between steps.
  function level() {
    const probe = h("div", { class: "stage probe", "aria-hidden": "true" }, t.segs.map((_, i) => panelFor(i)));
    probe.inert = true; probe.style.width = stage.offsetWidth + "px"; stage.parentNode.append(probe); fit(probe);
    stage.style.setProperty("--tall", Math.max(...[...probe.children].map(c => c.offsetHeight)) + "px"); probe.remove();
  }
  const name = who(x), mine = S.promises.filter(q => q.who === name && (!q.done || q.sid === x.id));
  const finish = x.done
    ? h("a", { class: "btn", href: x.pid ? "#person/" + x.pid : "#agendas" }, "Done editing")
    : h("button", { class: "btn", onclick: () => { if (x.startedAt) x.spent = spent(); x.startedAt = null; x.done = true; x.date = today(); delete S.dates[trackKey(x.track, x.pid)]; save(); go(x.pid ? "person/" + x.pid : "today"); toast("Meeting finished and saved"); } }, "Finish meeting");
  if (!x.done) tick = setInterval(paint, 1000);
  const out = [h("div", { class: "head" }, h("div", {}, h("h1", { dir: "auto" }, name), h("p", { class: "sub" }, `${t.name}. ${t.goal}`)),
      !x.done && h("div", { class: "row" }, time, toggle)),
    p && p.kind && p.kind !== "none" && h("p", { class: "advice" }, SITUATIONS[p.kind][1]), hint,
    h("div", { class: "head bar" }, tally, layout), h("datalist", { id: "bank" }, [...new Set([...BANK, ...(LIBRARY[x.track] || []).flatMap(g => g.qs)])].filter(q => !t.segs.some(g => g.p.includes(q))).map(q => h("option", { value: q }))),
    x.track !== "team" && (S.prep.topics[trackKey(x.track, x.pid)] || []).some(q => !q.done) && h("section", { class: "saved" }, h("h2", {}, "Topics you saved for this meeting"), prep.topics(trackKey(x.track, x.pid))),
    h("div", { class: "run" }, strip, stage),
    h("section", { class: "after" }, h("h2", {}, "Promises"), mine.length ? h("ul", { class: "list" }, mine.map(q => promiseRow(q, false))) : h("p", { class: "sub" }, "Write down who will do what before you leave the room."), promiseForm(name, x.id, refresh)),
    h("div", { class: "row end" }, h("button", { class: "btn quiet", onclick: () => print() }, "Print"), h("button", { class: "btn quiet", onclick: () => dialog("Delete this meeting?", h("p", {}, "Its answers are deleted for good. Promises stay on your list."), { label: "Delete meeting", danger: true, submit: close => { S.sessions = S.sessions.filter(q => q !== x); save(); close(); go("today"); toast("Meeting deleted"); } }) }, "Delete"), finish)];
  show();
  new ResizeObserver(() => { if (stage.isConnected && stage.offsetWidth !== level.width) { level.width = stage.offsetWidth; fit(stage); if (!listed()) level(); paint(); } }).observe(stage);
  return out;
}

/* ---------- promises ---------- */
function promisesView() {
  const sort = l => l.sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : 1), open = by => sort(S.promises.filter(p => !p.done && p.by === by)), kept = S.promises.filter(p => p.done).reverse();
  const sec = (title, l, none) => h("section", {}, h("h2", {}, title), l.length ? h("ul", { class: "list" }, l.map(p => promiseRow(p))) : h("p", { class: "empty" }, none));
  return [h("h1", {}, "Promises"), h("p", { class: "sub" }, "Trust comes from follow-through. Check this list once a week."), promiseForm(null, null, refresh),
    h("div", { class: "cols" }, sec("You promised", open("me"), "Nothing open."), sec("Others promised you", open("them"), "Nothing open.")),
    kept.length ? h("details", { class: "record" }, h("summary", {}, h("strong", {}, "Kept"), h("span", {}, kept.length)), h("ul", { class: "list" }, kept.map(p => promiseRow(p)))) : null];
}

/* ---------- wording ---------- */
function sayView() {
  const out = h("div", { class: "say" }), q = h("input", { type: "search", placeholder: "Search, for example raise or late", "aria-label": "Search wording", oninput: () => draw() });
  function draw() {
    const f = q.value.trim().toLowerCase();
    const groups = WORDING.map(g => ({ g: g.g, items: g.items.filter(i => !f || (g.g + i.join(" ")).toLowerCase().includes(f)) })).filter(g => g.items.length);
    out.replaceChildren(...(groups.length ? groups.map(g => h("section", {}, h("h2", {}, g.g), g.items.map(([t, w]) => h("article", {}, h("h3", {}, t), h("blockquote", {}, w),
      h("button", { class: "btn small quiet", "aria-label": `Copy: ${t}`, onclick: async () => { try { await navigator.clipboard.writeText(w); toast("Copied"); } catch { toast("Couldn't copy. Select the text instead."); } } }, "Copy"))))) : [h("p", { class: "empty" }, "No wording matches that. Try a shorter word.")]));
  }
  draw();
  return [h("h1", {}, "What to say"), h("p", { class: "sub" }, "Starting points for hard moments. Change them until they sound like you."), q, out];
}

/* ---------- settings ---------- */
function settingsView() {
  const set = (k, num) => e => { if (!e.target.value) return; S[k] = num ? +e.target.value : e.target.value; save(); touch(); toast("Saved"); };
  const opt = (k, pairs, num) => h("select", { onchange: set(k, num) }, pairs.map(([v, l]) => h("option", { value: v, selected: String(S[k]) === String(v) }, l)));
  return [h("h1", {}, "Settings"),
    h("section", { class: "narrow" }, h("h2", {}, "Your plan"),
      field("Your first day in the job", h("input", { type: "date", value: S.start, onchange: set("start") })),
      field("Weekend", opt("weekend", [["fri", "Friday and Saturday"], ["sat", "Saturday and Sunday"]]), "Suggested dates skip these days.")),
    h("section", { class: "narrow" }, h("h2", {}, "Account"), h("p", {}, `Signed in as ${cloud.email()}.`), h("p", { class: "sync", "data-kind": status.kind }, status.text),
      h("div", { class: "row" }, h("button", { class: "btn quiet", onclick: () => cloud.sync() }, "Sync now"), h("button", { class: "btn quiet", onclick: signOut }, "Sign out"))),
    h("section", { class: "narrow" }, h("h2", {}, "Privacy"),
      h("p", {}, "Your notes are encrypted with your passphrase in this browser. The copy in your account is encrypted too, so Google stores it but can't read it. Only your Google account can download it."),
      field("Lock after", opt("autolock", [[5, "5 minutes without activity"], [15, "15 minutes without activity"], [60, "1 hour without activity"]], true), "During a running meeting it waits two hours."),
      h("button", { class: "btn quiet", onclick: changePass }, "Change passphrase")),
    h("section", { class: "narrow" }, h("h2", {}, "Backup"),
      h("p", {}, "Save a backup now and then, and before any big change. It holds your notes and your team records, encrypted with your passphrase. Company templates you upload for exports stay on each device."),
      h("div", { class: "row" }, h("button", { class: "btn", onclick: backup }, "Save a backup"), h("button", { class: "btn quiet", onclick: restoreDialog }, "Restore a backup"))),
    h("section", { class: "narrow" }, h("h2", {}, "Bring in your prep"), h("p", {}, "Add a backup from the New Role 1:1 Prep app. It fills in what's empty and never replaces what you've written here."), h("button", { class: "btn quiet", onclick: importDialog }, "Import a prep backup")),
    h("section", { class: "narrow" }, h("h2", {}, "Copy your notes"), h("p", {}, "A plain-text summary to paste somewhere else. It isn't encrypted once you copy it."), h("button", { class: "btn quiet", onclick: () => prep.copy(summary(), "Summary") }, "Copy a summary")),
    h("section", { class: "narrow" }, h("h2", {}, "Start again"), h("button", { class: "btn danger", onclick: eraseDialog }, "Erase notebook"))];
}
function saveFile(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  h("a", { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function backup() {
  await team?.save(); await save();
  saveFile(await vault.backup(), `first-ninety-backup-${today()}.json`); toast("Backup saved");
}
function importDialog() {
  const file = h("input", { type: "file", accept: ".json,application/json", required: true }), err = h("p", { class: "error", role: "alert" });
  dialog("Import a prep backup", [h("p", {}, "In the New Role 1:1 Prep app, open Backup and print, choose Download backup, then select that file here."), field("Prep backup file", file), err], { label: "Import", submit: async close => {
    err.textContent = ""; const before = JSON.stringify(S);
    try { const n = prep.importPrep(JSON.parse(await file.files[0].text())); save(); close(); refresh(); toast(n ? `Imported, with ${n} ${n === 1 ? "person" : "people"} added` : "Imported", () => { S = JSON.parse(before); save(); refresh(); }); }
    catch { S = JSON.parse(before); err.textContent = "That file isn't a backup from the New Role 1:1 Prep app."; }
  } });
}
function summary() {
  const out = [`First Ninety summary, ${nice(today())}`], say = t => out.push(t), P = S.prep;
  const qa = x => MEETINGS[x.tpl].segs.forEach((_, i) => { asks(x, i).forEach(([k, q]) => x.answers[k]?.a.trim() && say(`  ${q}\n    ${prep.line(x.answers[k].a)}`)); if (x.notes[i]?.trim()) say(`  Notes: ${prep.line(x.notes[i])}`); });
  const meetings = (track, pid) => S.sessions.filter(x => x.track === track && (x.pid || null) === (pid || null) && (answered(x) || Object.values(x.notes).some(n => n.trim()))).forEach(x => { say(`\n${MEETINGS[x.tpl].name}, ${x.done ? nice(x.date) : "in progress"}`); qa(x); });
  say("\nYOUR MANAGER"); P.agreements.filter(a => a.agreed?.trim()).forEach(a => say(`- ${a.label}: ${prep.line(a.agreed)}`)); meetings("manager");
  for (const p of S.people) { say(`\n${p.name.toUpperCase()}${p.role ? `, ${p.role}` : ""}`); meetings("person", p.id); }
  say("\nTEAM"); P.themes.filter(t => t.theme?.trim()).forEach(t => say(`- ${t.theme}${t.action ? ": " + prep.line(t.action) : ""}`)); meetings("team");
  say("\nOPEN PROMISES"); S.promises.filter(p => !p.done).forEach(p => say(`- ${p.by === "me" ? "Mine" : "Theirs"}, ${p.who}: ${p.text}${p.due ? `, due ${nice(p.due)}` : ""}`));
  return out.join("\n");
}
function changePass() {
  const old = pass("current-password"), a = pass("new-password", { minlength: 10 }), b = pass("new-password"), err = h("p", { class: "error", role: "alert" });
  dialog("Change passphrase", [field("Current passphrase", old), field("New passphrase", a, "At least 10 characters. Older backups keep the old passphrase."), field("Repeat the new passphrase", b), err], { label: "Change passphrase", submit: async close => {
    err.textContent = "";
    if (a.value.length < 10) return void (err.textContent = "Use at least 10 characters.");
    if (a.value !== b.value) return void (err.textContent = "The two new passphrases don't match.");
    if (!await vault.verify(old.value)) return void (err.textContent = "The current passphrase is wrong.");
    await team?.save();
    try { await vault.changePassphrase(a.value, S); } catch { return void (err.textContent = "Couldn't re-encrypt your records, so the passphrase wasn't changed. Try again."); }
    cloud.changed("notebook"); cloud.changed("workbench"); close(); toast("Passphrase changed");
  } });
}

/* ---------- start ---------- */
if (!globalThis.crypto?.subtle) root.append(h("p", { class: "unsupported" }, "Open this app over https. Browsers only allow encryption on secure pages."));
else start();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

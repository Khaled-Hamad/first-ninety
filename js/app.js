import { vault } from "./vault.js?v=28";
import { quick } from "./quick.js?v=28";
import { h, ic, icons, toast, hideToast, toaster, dialog, field, logo, iso, parse, addDays, between, today, nice, soft, uid, owner, hello } from "./ui.js?v=28";
import { spring, drag, rubber, project, reduced, phone, tap } from "./motion.js?v=28";
import { TRACKS, PHASES, MEETINGS, milestones, BANK, SITUATIONS, WORDING, LIBRARY, PREREAD } from "./plan.js?v=28";
import { cloud, status } from "./cloud.js?v=28";
import { prepKit, emptyPrep } from "./prep.js?v=28";
import { merge } from "./merge.js?v=28";
import { merge3, graft, describe, show, same } from "./merge3.js?v=28";
import { history as versions, cover } from "./history.js?v=28";
import { backups } from "./backups.js?v=28";
import { msKit } from "./ms.js?v=28";
import { roleKit } from "./role.js?v=28";
import { workKit } from "./work.js?v=28";

let S = null;            // decrypted state, only ever in memory
let tick = null;         // meeting clock
let idle = null;         // auto-lock
let saveTimer = null;
let last = null;         // the records as last saved or received, to combine two open tabs

/* ---------- saving ---------- */
function save(later) {
  clearTimeout(saveTimer);
  const go = () => { saveTimer = null; if (!S) return; blend("notebook"); last = JSON.stringify(S); return vault.save(S).then(() => cloud.changed("notebook")).catch(() => toast("Couldn't save. This browser's storage is full or blocked.")); };
  if (later) saveTimer = setTimeout(go, 400); else return go();
}
// Forget everything readable: the notes, the key, and the team records' window.
function shut() {
  S = null; last = null; vault.lock(); clearInterval(tick); clearInterval(guard); clearTimeout(idle); clearTimeout(saveTimer); saveTimer = null; cloud.idle();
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
  shut();
  // On a shared computer nothing stays behind, once the cloud has it all.
  if (cloud.place() === "cloud" && status.kind === "ok" && !cloud.pending()) { await vault.forget(); cloud.unlink(); return start(message); }
  gate(cloud.place() === "cloud" ? "Some changes haven't reached the cloud yet, so this device keeps its encrypted copy until they do." : message);
}
function touch() {
  if (!S) return;
  clearTimeout(idle);
  // A running meeting keeps the app open for longer.
  const running = S.sessions.some(x => x.startedAt);
  idle = setTimeout(() => lock("It locked itself after a period without activity."), (running ? 120 : S.autolock) * 60000);
}
["pointerdown", "keydown"].forEach(e => addEventListener(e, touch));
addEventListener("pagehide", () => { if (S && saveTimer) save(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && S && saveTimer) save(); });
addEventListener("storage", e => {
  if (!S) return;
  if (e.key === vault.slot) fromTab(e.newValue);
  else if (e.key === vault.mark && frame) { team ? team.reload() : (dropFrame(), openTeam()); }
});

// Another tab saved. Take its changes in, together with anything typed here in the meantime.
async function fromTab(text) {
  let next;
  try { next = JSON.parse(await vault.read(text)); } catch { shut(); return gate("Your records changed in another tab. Unlock again to see the latest."); }
  if (!S) return;
  const r = merge3(JSON.parse(last || "null"), S, next); take(r.value); last = JSON.stringify(next);
  if (!same(S, next)) save(true); quiet();
}
// Puts newer records in place without disturbing a meeting that is open.
function take(next) { S = S ? graft(S, upgrade(next)) : upgrade(next); tidy(); last = JSON.stringify(S); }
// Two devices can each open the same agenda. Keep the one with notes in it.
function tidy() {
  const open = S.sessions.filter(x => !x.done), key = x => [x.track, x.pid || "", x.tpl].join();
  S.sessions = S.sessions.filter(x => x.done || begun(x) || !open.some(y => y !== x && key(y) === key(x) && (begun(y) || y.id < x.id)));
}

/* ---------- signing in ---------- */
const root = document.getElementById("app");
function plate(...body) {
  hideToast(); document.title = "Manager360"; document.body.classList.remove("open");
  root.replaceChildren(h("main", { class: "card gate" }, h("div", { class: "gate-brand" }, logo(), h("span", {}, "Manager360")), body));
}
async function start(message) {
  plate(h("p", { class: "muted", role: "status" }, "Opening…"));
  let user = null;
  try { user = await cloud.user(); } catch { /* treated as signed out */ }
  if (!user) return plate(h("h1", {}, hello("Welcome")),
    h("p", {}, "Your team records, 1:1s and first 90 days. Private to ", owner() ? h("bdi", {}, owner()) : "its owner", "."),
    vault.exists() && h("p", {}, "Your records are still on this device. Sign in to open them."),
    h("div", { class: "gate-foot" }, h("a", { class: "btn primary", href: "signin.html" }, "Sign in with Google")), about());
  if (cloud.place() === "cloud") { // the download waits for the passphrase, so a locked device holds nothing
    if (vault.exists() && !cloud.pending()) { await vault.forget(); cloud.unlink(); }
    return gate(typeof message === "string" ? message : null);
  }
  const found = await cloud.preflight();
  if (found === "denied") return refused();
  if (found === "signed-out") { await cloud.signOut(); return start(); }
  if (!vault.exists() && found !== "empty" && found !== "ok") return plate(h("h1", {}, "Couldn't reach your records"), h("p", {}, "This device doesn't have a copy yet, so it needs a connection the first time."), h("div", { class: "gate-foot" }, h("button", { class: "btn primary", onclick: () => start() }, "Try again")));
  gate(typeof message === "string" ? message : null);
}
const refused = () => plate(h("h1", {}, "Sign in again"), h("p", {}, `You're signed in as ${cloud.email()}, but that isn't enough to open these records. They need the owner's Google account, and a code from the authenticator app if one is set up.`),
  h("div", { class: "gate-foot" }, h("button", { class: "btn primary", onclick: async () => { await cloud.signOut(); location.href = "signin.html"; } }, "Sign in again")));
const about = () => h("p", { class: "aside" }, h("a", { href: "./?home" }, "About Manager360"));

/* ---------- lock screen ---------- */
function gate(message) {
  plate(vault.exists() || cloud.place() === "cloud" ? unlockForm(message) : setupForm()); // also clears toasts: an undo button must not outlive the unlocked app
  (root.querySelector("[data-quick]") || root.querySelector("input"))?.focus();
}
const pass = (auto, extra) => h("input", { type: "password", required: true, autocomplete: auto, ...extra });

function setupForm() {
  const a = pass("new-password", { minlength: 10 }), b = pass("new-password"), err = h("p", { class: "error", role: "alert" });
  const start = h("input", { type: "date", required: true, value: today() });
  const btn = h("button", { class: "btn primary" }, "Create");
  return h("form", { onsubmit: async e => {
    e.preventDefault(); err.textContent = "";
    if (a.value.length < 10) return void (err.textContent = "Use at least 10 characters. A few unrelated words work well.");
    if (a.value !== b.value) return void (err.textContent = "The two passphrases don't match.");
    btn.disabled = true; btn.textContent = "Encrypting…";
    S = { v: 1, start: start.value, weekend: "fri", autolock: 15, people: [], sessions: [], promises: [], checks: {}, dates: {}, prep: emptyPrep() };
    try { await vault.create(a.value, S); enter(); }
    catch { S = null; btn.disabled = false; btn.textContent = "Create"; err.textContent = "This browser is blocking storage. Leave private browsing and try again."; }
  } },
    h("h1", {}, "Set up Manager360"),
    h("p", {}, "Everything is encrypted on this device with a passphrase only you know, before a copy is saved to your account."),
    field("Your first day in the job", start),
    field("Choose a passphrase", a, "At least 10 characters. It can't be recovered, so keep it somewhere safe."),
    field("Repeat the passphrase", b), err, h("div", { class: "gate-foot" }, btn),
    h("p", { class: "aside" }, "Signed in as ", h("bdi", { title: cloud.email() }, owner(cloud.me().name) || cloud.email()), ". ", h("button", { type: "button", class: "link-btn", onclick: signOut }, "Sign out"), ". Already have a backup? ", h("button", { type: "button", class: "link-btn", onclick: restoreDialog }, "Restore a backup")));
}
function unlockForm(message, typed = false) {
  if (!typed && vault.exists() && quick.ready()) return deviceForm(message);
  if (!message && vault.exists() && quick.stale()) message = "Your passphrase was changed. Type the new one, then turn device unlock on again.";
  else if (!message && vault.exists() && quick.due()) message = "Once a month, type your passphrase so you don't forget it.";
  const a = pass("current-password"), err = h("p", { class: "error", role: "alert" }), btn = h("button", { class: "btn primary" }, "Unlock");
  return h("form", { onsubmit: async e => {
    e.preventDefault(); btn.disabled = true; btn.textContent = "Unlocking…"; err.textContent = "";
    const fetched = !vault.exists();
    if (fetched) {
      const found = await cloud.preflight();
      if (found === "signed-out") { await cloud.signOut(); return start(); }
      if (found === "denied") return refused();
      if (found === "empty") { cloud.setPlace("both"); return gate(); }
      if (!vault.exists()) { btn.disabled = false; btn.textContent = "Unlock"; return void (err.textContent = "The cloud couldn't be reached. This device keeps no copy, so it needs a connection."); }
    }
    try { S = await vault.unlock(a.value); if (quick.stale()) quick.off(); quick.typed(); enter(); if (!await afterCodes(a.value) && !fetched) offerQuick(); }
    catch { if (fetched) { await vault.forget(); cloud.unlink(); } btn.disabled = false; btn.textContent = "Unlock"; err.textContent = "That passphrase isn't right."; a.select(); }
  } },
    h("h1", {}, hello("Welcome back", cloud.me().name)), h("p", {}, "Manager360 is locked. " + (message || "Type your passphrase to open it.")),
    field("Passphrase", a), err, h("div", { class: "gate-foot" }, btn),
    h("p", { class: "aside" }, "Forgot it? Your records can't be recovered, but you can ",
      h("button", { type: "button", class: "link-btn", onclick: restoreDialog }, "restore a backup"), " or ",
      h("button", { type: "button", class: "link-btn", onclick: eraseDialog }, "erase and start again"), "."),
    h("p", { class: "aside" }, "Signed in as ", h("bdi", { title: cloud.email() }, owner(cloud.me().name) || cloud.email()), ". ", h("button", { type: "button", class: "link-btn", onclick: signOut }, "Sign out")), about());
}
// The lock screen on a device that unlocks with a face, a finger or a PIN.
function deviceForm(message) {
  const err = h("p", { class: "error", role: "alert" }), other = () => { root.querySelector(".gate").replaceChildren(root.querySelector(".gate-brand"), unlockForm(null, true)); root.querySelector("input").focus(); };
  const btn = h("button", { type: "button", class: "btn primary", "data-quick": "", onclick: async () => {
    btn.disabled = true; err.textContent = "";
    try { S = await quick.unlock(); enter(); }
    catch (e) { btn.disabled = false; err.textContent = e.name === "NotAllowedError" ? "That was cancelled. Try again, or use your passphrase." : "That didn't work here. Use your passphrase."; }
  } }, "Unlock");
  return h("div", {}, h("h1", {}, hello("Welcome back", cloud.me().name)), h("p", {}, "Manager360 is locked. " + (message || `Use ${quick.name} to open it.`)), err,
    h("div", { class: "gate-foot" }, h("button", { type: "button", class: "btn", onclick: other }, "Use passphrase"), btn),
    h("p", { class: "aside" }, "Signed in as ", h("bdi", { title: cloud.email() }, owner(cloud.me().name) || cloud.email()), ". ", h("button", { type: "button", class: "link-btn", onclick: signOut }, "Sign out")), about());
}
// The code was just given up, so set up the approval that replaces it, with the passphrase that was typed a moment ago.
async function afterCodes(passphrase) {
  if (localStorage.getItem("first-ninety.codes") !== "popup") return false;
  localStorage.removeItem("first-ninety.codes");
  if (quick.on() || cloud.place() === "cloud" || !await quick.able()) return false;
  localStorage.setItem("first-ninety.quick-asked", "1"); quickDialog(null, passphrase); return true;
}
async function offerQuick() {
  if (quick.on() || cloud.place() === "cloud" || localStorage.getItem("first-ninety.quick-asked") || !await quick.able()) return;
  localStorage.setItem("first-ninety.quick-asked", "1");
  setTimeout(() => { if (S) toast(`Next time, open with ${quick.name}?`, () => quickDialog(), "Set up"); }, 1500);
}
function quickDialog(done, known) {
  const p = pass("current-password"), err = h("p", { class: "error", role: "alert" }), kit = quick.setup(cloud.email()), checked = known && kit.check(known);
  dialog(known ? "Approve with this device" : "Unlock with your device", [known && h("p", {}, "The codes are off. This is the last step."), h("p", {}, `Open Manager360 with ${quick.name} instead of typing your passphrase. Anyone who can unlock this device that way can open your records, so use it only on your own device.`),
    h("p", { class: "muted" }, "You still need the passphrase on a new device, and once a month here."), !known && field("Your passphrase", p), err].filter(Boolean), { label: "Turn on", submit: async close => {
    err.textContent = "";
    try { await (checked || kit.check(p.value)); } catch { return void (err.textContent = "That passphrase isn't right."); }
    try { if (!await kit.go()) return void (err.textContent = "Almost done. Press Turn on once more to confirm."); close(); toast("Device unlock is on"); done?.(); }
    catch (e) { err.textContent = e.name === "NotAllowedError" ? "Your device didn't confirm. Press Turn on to try again." : "This browser can't do this yet. Keep using your passphrase, or try a newer browser."; }
  } });
}
function restoreDialog() {
  const file = h("input", { type: "file", accept: ".json,application/json", required: true }), p = pass("current-password"), err = h("p", { class: "error", role: "alert" });
  dialog("Restore a backup", [h("p", {}, vault.exists() ? "This replaces the records on this device." : "Choose the backup file you saved from another device."),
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
  dialog("Erase everything", [h("p", {}, "This permanently deletes every note, person and promise, and all team records, on this device and in your account, with its cloud backups. Backup files you saved to a folder stay there, and only they can bring your records back."), field("Type ERASE to confirm", t), err], {
    label: "Erase everything", danger: true, submit: async close => {
      if (t.value.trim() !== "ERASE") return void (err.textContent = "Type ERASE in capital letters.");
      err.textContent = "";
      try { await versions.wipe(); await cloud.wipe(); } catch { return void (err.textContent = "Your account couldn't be reached, so nothing was erased. Check your connection and try again."); }
      await vault.settled(); shut(); await vault.erase(); await backups.stop(); cloud.setPlace("both"); gate();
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
const prep = prepKit({ S: () => S, save: l => save(l), refresh: () => refresh(), go: p => go(p), day: () => dayOf(today()), question, newSession, send: (k, m) => ms.open(k, m) });
const timeOf = n => { if (n.track === "key") return n.time || ""; const k = trackKey(n.track, n.pid); return S.dates[k] && S.dates[k] === n.date ? S.times?.[k] || "" : ""; };
const plan = (n, d, t) => { if (n.track === "key") { const x = work.key(n.pid); if (x) { Object.assign(x, { date: d, time: t }); if (x.status === "meet") x.status = "booked"; } return save(); } const k = trackKey(n.track, n.pid); S.dates[k] = d; S.times ||= {}; if (t) S.times[k] = t; else delete S.times[k]; save(); };
const unplan = k => { delete S.dates[k]; if (S.times) delete S.times[k]; };
const ms = msKit({ S: () => S, save: () => save(), refresh: () => refresh(), person, here, who, timeOf, plan, keys: () => work.keys(), name: () => owner(cloud.me().name), lastSeg: x => MEETINGS[x.tpl].segs.length - 1,
  due: t => { try { return W().qlDue?.(t) || ""; } catch { return ""; } } });

/* ---------- the cloud and this device ---------- */
const when = at => { const d = new Date(at), day = nice(iso(d)); return `${day === "Today" ? "today" : day === "Yesterday" ? "yesterday" : day}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`; };
const all = () => ({ notebook: S, workbench: team?.state() });
function otherPass(name, text) {
  return vault.setRaw(name, text).then(() => { shut(); gate("The passphrase was changed on another device. Unlock with the new one."); throw Object.assign(new Error(), { kind: "other-passphrase" }); });
}
cloud.hook({
  isOpen: () => !!S,
  onStatus: () => { team?.status(); syncNote?.(); },
  // The cloud has newer records and nothing changed here.
  async onRemote(name, text) {
    if (name === "notebook") {
      if (saveTimer) { await save(); throw Object.assign(new Error(), { kind: "changed" }); }
      let next; try { next = JSON.parse(await vault.read(text)); } catch { return otherPass(name, text); }
      await vault.setRaw(name, text); take(next); quiet();
    } else {
      if (team?.pending()) { await team.save(); throw Object.assign(new Error(), { kind: "changed" }); }
      await vault.read(text); await vault.setRaw(name, text); if (team) await team.reload(); else { dropFrame(); openTeam(); }
    }
  },
  onIdle: () => { if (S && blend("cloud")?.book) { save(true); quiet(); } },
  onSaved: () => { if (S && team && !team.sample() && versions.due()) versions.add(all(), "auto").catch(() => {}); },
  // Both changed. Combine them, and ask only about details that were changed differently in each place.
  async onDiffer(name, { theirs, h: head, round, base, both }) {
    // The team records are stored as text inside the sealed box, so they unwrap twice.
    const open = async text => { const v = JSON.parse(await vault.read(text)); return typeof v === "string" ? JSON.parse(v) : v; };
    let cloudState; try { cloudState = await open(theirs); } catch { return otherPass(name, theirs); }
    const from = base ? await open(base).catch(() => null) : null;
    if (name === "workbench") for (let i = 0; !team && i < 100; i++) await new Promise(ok => setTimeout(ok, 100));
    if (!S || (name === "workbench" && !team)) return null;
    const mine = () => name === "notebook" ? S : team.state(), put = async v => {
      if (name === "notebook") { clearTimeout(saveTimer); saveTimer = null; take(v); await vault.save(S); quiet(); } else await team.put(v);
    };
    round.picks ||= new Map();
    const id = (m, c) => JSON.stringify([m, c]), known = (path, m, c) => round.picks.get(id(m, c));
    if (round.whole === "theirs") return "theirs";
    if (round.whole === "mine") return "mine";
    const r = merge3(from, mine(), cloudState, known), ask = r.clashes.filter(c => !round.picks.has(id(c.mine, c.theirs)));
    if (ask.length || (S.ask === "always" && !round.agreed)) {
      const got = await differDialog(ask, head, mine()); if (!got || !S) return null;
      if (got.whole) {
        const cloudAll = {}; for (const [k, text] of Object.entries(await both())) cloudAll[k] = await open(text);
        await versions.add(got.whole === "mine" ? cloudAll : all(), "replaced"); round.whole = got.whole; await team?.save(); await vault.save(S); toast(`Kept ${got.whole === "mine" ? "this device's version" : "the cloud version"}. The other is in Versions.`); return got.whole;
      }
      round.agreed = true; ask.forEach((c, i) => round.picks.set(id(c.mine, c.theirs), got.picks[i]));
    }
    await put(merge3(from, mine(), cloudState, known).value);
    if (!round.told) { round.told = true; toast(`Combined with changes from ${head.device === cloud.device() ? "another " + head.device : head.device}`); }
    return "mine"; // the combined copy is on this device now, so it goes up
  }
});
function differDialog(clashes, head, mine) {
  return new Promise(done => {
    let got = null;
    const cloudName = `Cloud, saved from ${head.device} ${when(head.at)}`, many = clashes.length > 12, picks = clashes.map(() => "theirs");
    const pick = (i, side, v, label) => h("label", { class: "side-pick" }, h("input", { type: "radio", name: "c" + i, value: side, checked: picks[i] === side, onchange: () => { picks[i] = side; } }), h("span", {}, h("b", {}, label), h("span", { dir: "auto" }, clip(/^\d{4}-\d\d-\d\d$/.test(v) ? parse(v).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : show(v)))));
    const clip = s => s.length > 220 ? s.slice(0, 220) + "…" : s;
    const list = h("div", { class: "clashes" }, many ? h("p", {}, `${clashes.length} details were changed in both places. For those, keep:`, h("select", { "aria-label": "Which to keep", onchange: e => picks.fill(e.target.value) }, h("option", { value: "theirs" }, "The cloud's"), h("option", { value: "mine" }, "This device's")))
      : clashes.map((c, i) => { const d = describe(mine, c.path); return h("fieldset", {}, h("legend", { dir: "auto" }, [d.who, d.what].filter(Boolean).join(": ")), pick(i, "theirs", c.theirs, "Cloud"), pick(i, "mine", c.mine, "This device")); }));
    const way = (value, title, text, more) => h("div", { class: "way" }, h("label", {}, h("input", { type: "radio", name: "way", value, checked: value === "both", onchange: () => { list.inert = value !== "both"; list.classList.toggle("off", value !== "both"); } }), h("span", {}, h("b", {}, title), h("span", {}, text))), more);
    const body = h("div", { class: "ways", role: "radiogroup", "aria-label": "What to keep" },
      way("both", "Combine both", clashes.length ? `Keeps every change. ${clashes.length === 1 ? "One detail was" : `${clashes.length} details were`} changed in both places, so choose:` : "Keeps every change from both. Nothing was changed twice.", clashes.length ? list : null),
      way("theirs", "Keep the cloud version", cloudName),
      way("mine", "Keep this device's version", `${cloud.device()}, with changes the cloud doesn't have yet`));
    dialog("The cloud and this device are different", [h("p", {}, "Both changed before they could sync. Whatever you don't keep stays in Versions, so you can go back."), body], { label: "Continue", submit: close => {
      const w = body.querySelector("[name=way]:checked").value; got = w === "both" ? { picks } : { whole: w }; close();
    } }).addEventListener("close", () => done(got));
  });
}
addEventListener("online", () => S && cloud.sync());
document.addEventListener("visibilitychange", () => { if (!document.hidden && S) cloud.sync(); });
setInterval(() => { if (S && !document.hidden && !document.querySelector("dialog[open]")) cloud.look(); }, 30000);

/* ---------- the Manager360 window ---------- */
// It draws the whole app. The 90-day screens below are built here, next to the decrypted notes, and placed inside it.
let frame = null, team = null, opening = false;
const W = () => frame?.contentWindow || window;
function dropFrame() { team = null; toaster(null); document.body.classList.remove("open"); frame?.remove(); frame = null; }
// "#promises" is the screen "nb-promises", "#m360/reports" is the screen "reports".
const OLD = { today: "nb-plan", settings: "nb-account", more: "today" }, SCREENS = ["plan", "people", "person", "promises", "prepare", "agendas", "meeting", "say", "account", "sync", "key", "learn", "role"];
function pathOf(hash) {
  const [v, ...rest] = hash.replace(/^#/, "").split("/"), eid = v === "person" && person(rest[0])?.eid;
  if (eid && team?.has(eid)) return `engineer/${eid}/first90`;
  return v === "m360" ? rest.join("/") || "today" : OLD[v] || (SCREENS.includes(v) ? ["nb-" + v, ...rest].join("/") : "today");
}
const hashOf = path => "#" + (path.startsWith("nb-") ? path.slice(3) : "m360/" + path);
function openTeam() {
  if (frame || !S) return;
  const item = k => k === "state" ? "workbench" : k;
  window.firstNinetyBridge = {
    me: { ...cloud.me(), name: owner(cloud.me().name), role: S.prep.me.role.trim() }, count: () => here().length, motion: { spring, drag, rubber, project, reduced },
    get: k => vault.getItem(item(k)), del: k => vault.delItem(item(k)), touch, backup, look, go, lock: () => lock(), sync: () => cloud.sync(), status: () => status,
    set: async (k, v) => { await vault.setItem(item(k), v); if (k === "state") cloud.changed("workbench"); return true; },
    ready(api) {
      team = api; Object.assign(icons, api.icons); toaster(api); if (blend("start")?.book) save(true);
      route(); document.body.classList.add("open"); root.replaceChildren(); W().focus(); edges();
      // Shortcuts on the app icon open the app and start the thing.
      const want = new URLSearchParams(location.search).get("do"); if (want) { history.replaceState(null, "", location.pathname + location.hash); setTimeout(() => want === "log" ? api.log() : want === "next" && upcoming()[0] && openMeeting(upcoming()[0]), 60); }
    },
    // How many things are waiting, on the app's icon where the system allows it. Only the number leaves the app.
    badge(n) { try { n ? navigator.setAppBadge?.(n)?.catch?.(() => {}) : navigator.clearAppBadge?.()?.catch?.(() => {}); } catch { /* not available */ } },
    blend() { if (blend("team")?.book) { save(true); if (!location.hash.startsWith("#m360")) setTimeout(quiet); } },
    screen: (name, rest) => views[name]?.(...rest) || null,
    pid: eid => S.people.find(p => p.eid === eid)?.id,
    owed() { const l = S ? S.promises.filter(p => !p.done && p.by === "me") : []; return { open: l.length, late: l.filter(p => p.due && p.due < today()).length }; },
    next() {
      if (!S) return null; const n = upcoming()[0], d = dayOf(today());
      return { title: n.track === "person" ? who(n) : n.track === "manager" ? "Your manager" : "The whole team", sub: `${n.live ? "In progress" : nice(n.date)} · ${n.tpl.name}, ${n.tpl.total} min`, live: n.live, day: d < 1 ? "Not started yet" : d <= 90 ? `Day ${d} of 90` : `Day ${d}` };
    },
    work: () => S ? work.waiting() : [], role: () => S ? role.info() : null, before: () => S ? work.before() : { total: 0, done: 0, list: [] }, tick: id => work.tick(id),
    // The planned 1:1 with one person, from their team record.
    open1on1(eid) { const p = S?.people.find(q => q.eid === eid && !q.gone); if (!p) return false; openMeeting(next("person", p.id)); return true; },
    addPerson: () => personDialog(), firstDay: () => startDialog(), weekend: () => S?.weekend, keyCount: () => S ? work.keys().length : 0,
    openNext: () => openMeeting(upcoming()[0]),
    // The key meetings of the first 90 days, placed by day, for the track on Today.
    track: () => !S ? [] : ["manager", "person", "team"].map(t => ({ t, name: TRACKS[t].short, marks: milestones(t).map(m => ({ day: m.day, name: m.name,
      done: t === "person" ? here().length > 0 && here().every(p => past(t, p.id).some(x => x.tpl === m.id)) : past(t).some(x => x.tpl === m.id) })) })),
    // The window moved to another screen: keep the address in step.
    route(path, title) {
      if (!team) return;
      document.title = title; const to = hashOf(path); if (location.hash === to) return;
      history[opening || !location.hash ? "replaceState" : "pushState"](null, "", to);
    },
    keep: why => versions.add(all(), why).catch(() => {}),
    rhythm(eid) { const p = S?.people.find(q => q.eid === eid); return p && { every: p.every || 7, next: p.gone ? "" : next("person", p.id).date }; }
  };
  frame = h("iframe", { class: "m360", src: "workbench/index.html?v=28", title: "Manager360" }); document.body.append(frame);
  const mine = frame; setTimeout(() => { if (frame === mine && !team) { dropFrame(); S = null; vault.lock(); plate(h("h1", {}, "Manager360 didn't open"), h("p", {}, "Check your connection, then reload this page."), h("div", { class: "gate-foot" }, h("button", { class: "btn primary", onclick: () => location.reload() }, "Reload"))); } }, 20000);
}
// Same theme and accent color for the sign-in, dialogs and lock screen.
function look(theme, accent = "blue") {
  const d = document.documentElement; theme === "light" || theme === "dark" ? d.setAttribute("data-theme", theme) : d.removeAttribute("data-theme");
  accent && accent !== "blue" ? d.setAttribute("data-accent", accent) : d.removeAttribute("data-accent");
  try { localStorage.setItem("first-ninety.look", accent); } catch { /* private window */ }
  // The phone's own bars take the color of the page.
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); c.fillStyle = getComputedStyle(d).getPropertyValue("--page-solid") || getComputedStyle(document.body).backgroundColor; c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data; document.querySelectorAll("meta[name=theme-color]").forEach(m => { m.content = `rgb(${r}, ${g}, ${b})`; });
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => look(document.documentElement.getAttribute("data-theme"), document.documentElement.getAttribute("data-accent") || "blue"));
// The app window can't always see the notch, the home bar or the on-screen keyboard, so this page measures them for it.
const edge = h("div", { class: "edge", "aria-hidden": "true" }); document.body.append(edge);
function edges() {
  const w = W(); if (!w?.document?.documentElement) return;
  const s = getComputedStyle(edge), v = window.visualViewport, to = w.document.documentElement.style, set = (k, n) => n > 0 ? to.setProperty(k, Math.round(n) + "px") : to.removeProperty(k);
  ["Top", "Right", "Bottom", "Left"].forEach((k, i) => set("--sa" + "trbl"[i], parseFloat(s["padding" + k])));
  const zoomed = v && v.scale > 1.02, kb = v && !zoomed ? innerHeight - v.height - v.offsetTop : 0;
  set("--kb", kb > 60 ? kb : 0); set("--vt", v && !zoomed ? v.offsetTop : 0);
}
addEventListener("resize", edges); window.visualViewport?.addEventListener("resize", edges); window.visualViewport?.addEventListener("scroll", edges);
try { look(JSON.parse(localStorage.getItem("manager360.ui") || "{}").theme, localStorage.getItem("first-ninety.look") || "blue"); } catch { /* default theme */ }
// Copies whatever changed on one side to the other.
function blend(from) {
  if (!S || !team || cloud.busy()) return null;
  try {
    const r = merge(S, team.state(), team.make, MEETINGS, uid);
    if (r.work) team.changed(from !== "team");
    return r;
  } catch (e) { console.error("Couldn't match the notebook and the team records", e); return null; }
}
const quiet = () => { if (!document.querySelector("dialog[open]")) team?.refresh(); };
const refresh = () => team?.render();

/* ---------- opening and moving around ---------- */
function enter() {
  upgrade(S); tidy(); last = JSON.stringify(S); touch();
  navigator.storage?.persist?.().catch(() => {});
  cloud.sync(); openTeam();
  clearInterval(guard); guard = setInterval(autoBackup, 60000); setTimeout(autoBackup, 12000);
}
// Daily, weekly and monthly copies: one a day in the cloud whatever happens, and files in the chosen folder.
let guard = 0, nudged = "";
async function autoBackup() {
  if (!S || !team || team.sample() || document.hidden && backups.info()?.day === today()) return;
  if (!S.people.length && !S.sessions.length && !team.state().engineers.length) return; // nothing worth keeping yet
  if (!versions.today()) versions.add(all(), "daily").then(() => backupNote?.()).catch(() => {});
  if (!backups.due()) return;
  if (await backups.state() !== "granted") { if (nudged !== today() && S) { nudged = today(); toast(`Backups to "${backups.info().name}" are paused until you allow the folder again.`, allowFolder, "Allow"); } return; }
  await team.save(); await save(); await backups.run().catch(() => {}); backupNote?.();
}
async function allowFolder() { try { if (await backups.allow()) { await team.save(); await save(); await backups.run(); toast("Backups are running again"); } } catch { toast("Couldn't write to that folder. Choose it again in Account & privacy."); } backupNote?.(); }
function go(path) { if (location.hash === "#" + path) route(); else location.hash = path; }
addEventListener("hashchange", () => { if (S) route(); });
function route() { if (!team) return; opening = true; try { team.open(pathOf(location.hash)); } finally { opening = false; } }

/* ---------- building blocks, in Manager360's own classes ---------- */
const page = (title, sub, actions, ...body) => ({ title, sub, actions: [actions].flat().filter(Boolean), body: body.flat(Infinity).filter(Boolean) });
const sec = (title, icon, meta, ...body) => h("section", { class: "card" }, h("header", { class: "sec-head" }, h("h3", {}, icon && ic(icon), title), meta && (typeof meta === "string" ? h("span", { class: "muted small" }, meta) : meta)), body);
const none = text => h("p", { class: "empty-mini" }, text);
const pill = (text, tone = "") => h("span", { class: "pill " + tone }, text);
const face = (p, size) => team.avatar(p.eid || p.id, p.name, size);
const btn = (label, onclick, kind = "", icon, extra) => h("button", { type: "button", class: "btn " + kind, onclick, ...extra }, icon && ic(icon), label);

/* ---------- shared pieces ---------- */
function agendaBlocks(tpl, onpick, px = 7) {
  return h(onpick ? "ol" : "div", { class: `agenda t-${tpl.track}` }, tpl.segs.map((x, i) => {
    const inner = [h("b", {}, x.t), h("span", {}, `${x.m} min`)];
    const css = { "--h": `${Math.max(x.m * px, 30)}px`, "--m": x.m };
    return onpick ? h("li", { css }, h("button", { type: "button", onclick: () => onpick(i) }, inner)) : h("div", { class: "seg", css }, inner);
  }));
}
const TRACK_ICON = { manager: "up", person: "chat", team: "people" };
const mark = n => { const p = n.track === "person" && person(n.pid); return p ? face(p, "sm") : h("span", { class: `track-ic t-${n.track}` }, ic(TRACK_ICON[n.track])); };
function meetingRow(n) {
  return h("li", { class: "wk-row meet" }, mark(n),
    h("div", { class: "wk-txt grow" }, h("span", { class: "wk-name", dir: "auto" }, who(n)), h("span", { class: "wk-sub" }, `${timeOf(n) ? `At ${timeOf(n)}, ` : ""}${n.tpl.name}, ${n.tpl.total} min`)),
    n.live ? pill("In progress", "info") : h("button", { type: "button", class: "link-btn when", title: "Change the date", onclick: () => dateDialog(n) }, nice(n.date)),
    btn(n.live ? "Continue" : "Open", () => openMeeting(n), "small"));
}
function dateDialog(n) {
  const i = h("input", { type: "date", required: true, value: n.date, min: today() }), t = h("input", { type: "time", value: timeOf(n) });
  dialog(`When do you meet ${n.track === "person" ? who(n) : n.track === "manager" ? "your manager" : "the team"}?`, h("div", { class: "fgrid" }, field("Date", i), field("Time, if you know it", t)), { label: "Save date", submit: close => { plan(n, i.value, t.value); close(); refresh(); } });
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
// Swipe right to keep, left to delete. The checkbox and the bin do the same without a gesture.
function promiseRow(p, showWho = true) {
  const late = !p.done && p.due && p.due < today();
  const face = h("div", { class: "face" },
    h("label", {}, h("input", { type: "checkbox", checked: p.done, onchange: e => keepPromise(p, e.target.checked) }), h("span", { dir: "auto" }, p.text)),
    h("span", { class: late ? "late" : "meta" }, [showWho && p.who, p.due && (late ? `was due ${soft(p.due)}` : `due ${soft(p.due)}`)].filter(Boolean).join(" · ")),
    h("button", { type: "button", class: "icon-btn del", "aria-label": `Delete promise: ${p.text}`, title: "Delete", onclick: () => dropPromise(p) }, ic("trash")));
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
  return h("ul", { class: "wk-list series t-" + track }, [...milestones(track), MEETINGS[track + "-w"]].map(t => {
    const held = t.day && past(track, pid).findLast(x => x.tpl === t.id), open = drafts(track, pid).find(x => x.tpl === t.id), x = held || open;
    const total = x ? asked(x) : t.segs.reduce((n, g) => n + g.p.length, 0), n = x ? answered(x) : 0, verb = held ? "Review" : open && begun(open) ? "Continue" : "Open";
    return h("li", { class: "wk-row" }, h("span", { class: "dot " + (held ? "good" : open && begun(open) ? "watch" : "muted"), title: held ? "Held" : "" }),
      h("div", { class: "wk-txt grow" }, h("span", { class: "wk-name" }, t.name), h("span", { class: "wk-sub" }, `${held ? "Held " + soft(held.date) : t.day ? "About day " + t.day : "Between key meetings"}, ${t.total} min`)),
      h("span", { class: "tally muted small" }, n ? `${n} of ${total} answered` : `${total} questions`),
      btn(verb, () => held ? go("meeting/" + held.id) : openTemplate(track, pid, t), "small", null, { "aria-label": `${verb} ${t.name}` }));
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
  } }, text, by, name, due, h("button", { class: "btn" }, ic("plus"), "Add promise"));
}

/* ---------- 90-day plan ---------- */
function startDialog() {
  const i = h("input", { type: "date", required: true, value: S.start }), old = S.start;
  dialog("Your first day in the job", [h("p", {}, "The plan, suggested meetings and due dates all count from this day. Dates you set yourself stay as they are."), field("Day 1", i)], { label: "Save", submit: close => {
    if (!i.value) return; S.start = i.value; save(); close(); refresh(); toast(`Day 1 is ${nice(S.start)}`, () => { S.start = old; save(); refresh(); });
  } });
}
function planView() {
  const list = upcoming(), n = list[0], d = dayOf(today());
  const target = n.track === "person" ? who(n) : n.track === "manager" ? "your manager" : "the whole team";
  const when = d < 1 ? (d === 0 ? "You start tomorrow" : `You start in ${1 - d} days`) : d <= 90 ? `Day ${d} of 90` : `Day ${d}. The first 90 are behind you`;
  const owed = S.promises.filter(p => !p.done && p.by === "me").sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : 1);
  return page("90-day plan", when, btn(`Day 1: ${nice(S.start)}`, startDialog, "", "cal"),
    h("section", { class: `card lead t-${n.track}` },
      h("div", { class: "lead-text" },
        h("header", { class: "sec-head" }, h("h3", {}, ic("cal"), "Next meeting"), pill(n.live ? "In progress" : nice(n.date), "info")),
        h("h2", {}, n.live ? "Carry on with " : "Meet ", h("bdi", {}, target)),
        h("p", {}, h("b", {}, n.tpl.name + ". "), n.tpl.goal),
        h("div", { class: "btn-row" }, btn(n.live ? "Continue meeting" : "Open the agenda", () => openMeeting(n), "primary"), !n.live && btn("Schedule", () => ms.schedule(n), "", "cal"), !n.live && btn("Change the date", () => dateDialog(n)))),
      agendaBlocks(n.tpl, null, Math.min(5.5, 240 / n.tpl.total))),
    ninety(d), work.section(),
    h("div", { class: "today-grid" },
      h("div", { class: "today-main" }, sec("Coming up", "timer", btn("Bring in your calendar", ms.calendar, "small"), h("ul", { class: "wk-list" }, list.slice(1, 9).map(meetingRow)),
        !here().length && h("div", { class: "callout" }, ic("people"), h("div", {}, d < 1 ? "Once you know who reports to you, add them here. Each one gets their own series of 1:1s." : "Add the people who report to you, and each one gets their own series of 1:1s.", h("div", { class: "btn-row" }, btn("Add a person", () => personDialog(), "small", "plus")))),
        list.length > 9 && h("p", { class: "more-btn" }, h("a", { class: "link-btn small", href: "#people" }, `See all ${here().length} people`)))),
      h("div", { class: "today-side" },
        sec("What you promised", "check", owed.length ? pill(`${owed.length} open`, "muted") : null, owed.length ? h("ul", { class: "nb-list" }, owed.slice(0, 6).map(p => promiseRow(p))) : none("No open promises. Add them during a meeting and they stay here until you keep them.")))));
}
let phasePick = null;
function ninety(d) {
  const current = Math.max(0, PHASES.findIndex(p => d <= p.to));
  const auto = d > 90 ? PHASES.length - 1 : current;
  const box = h("div", { class: "phase-detail", "aria-live": "polite" });
  const show = i => {
    phasePick = i; const p = PHASES[i];
    band.style.setProperty("--from", (p.from - 1) / 90); band.style.setProperty("--to", p.to / 90);
    btns.forEach((b, j) => { b.setAttribute("aria-pressed", String(i === j)); b.classList.toggle("on", i === j); });
    box.replaceChildren(h("h4", {}, p.aim), h("dl", {}, ["manager", "person", "team"].map(t => h("div", { class: "t-" + t }, h("dt", {}, TRACKS[t].name), h("dd", {}, p[t])))));
  };
  const band = h("div", { class: "band", "aria-hidden": "true" });
  const btns = PHASES.map((p, i) => h("button", { type: "button", class: "seg-btn", onclick: () => show(i) }, p.name));
  const lane = t => {
    const doneIds = t === "person"
      ? milestones(t).filter(m => here().length && here().every(p => past(t, p.id).some(x => x.tpl === m.id))).map(m => m.id)
      : past(t).map(x => x.tpl);
    return h("div", { class: "lane t-" + t }, h("span", { class: "lane-name" }, TRACKS[t].short), h("div", { class: "rail" },
      milestones(t).map(m => h("i", { class: doneIds.includes(m.id) ? "done" : "", css: { "--x": (m.day - 1) / 90 }, title: `${m.name}, about day ${m.day}` }))));
  };
  const el = h("section", { class: "card ninety", "aria-label": "Your 90 days" }, h("header", { class: "sec-head" }, h("h3", {}, ic("lifecycle"), "Your 90 days, to scale"), h("div", { class: "seg-ctl" }, btns)), h("div", { class: "scale" }, band, ["manager", "person", "team"].map(lane),
      d >= 1 && d <= 90 && h("div", { class: "now", css: { "--x": (d - .5) / 90 }, "aria-hidden": "true" })),
    h("p", { class: "help" }, "Each mark is a key meeting. Filled marks are done."), box);
  show(phasePick ?? auto);
  return el;
}

/* ---------- people ---------- */
function personDialog(p) {
  const name = h("input", { type: "text", required: true, value: p?.name || "", dir: "auto", maxlength: 80, autocomplete: "off" }), role = h("input", { type: "text", value: p?.role || "", dir: "auto", maxlength: 120, autocomplete: "off" });
  const email = h("input", { type: "email", value: p?.email || "", maxlength: 120, autocomplete: "off" }), tenure = h("input", { type: "text", value: p?.tenure || "", placeholder: "3 years", dir: "auto", maxlength: 80, autocomplete: "off" }), joiner = h("input", { type: "checkbox", checked: !!p?.joiner }), gone = h("input", { type: "checkbox", checked: !!p?.gone });
  const kind = h("select", {}, Object.entries(SITUATIONS).map(([k, v]) => h("option", { value: k, selected: (p?.kind || "none") === k }, v[0])));
  const every = h("select", {}, h("option", { value: 7, selected: p?.every !== 14 }, "Every week"), h("option", { value: 14, selected: p?.every === 14 }, "Every two weeks"));
  dialog(p ? "Edit person" : "Add a person", [field("Name", name), field("Role", role), field("Email", email, "Only used to fill in messages and invites."), field("Time in the team", tenure), h("label", { class: "check" }, joiner, h("span", {}, "New joiner. Adds a first-month checklist and an onboarding buddy.")), field("How often you meet", every), field("What to keep in mind", kind, "Changes the advice you see. You can update it as you learn more."), p && h("label", { class: "check" }, gone, h("span", {}, "Has left the team. Keeps every record and stops planning 1:1s."))], {
    label: p ? "Save changes" : "Add person", submit: close => {
      if (!name.value.trim()) return;
      const v = { name: name.value.trim(), role: role.value.trim(), kind: kind.value, every: +every.value, email: email.value.trim(), tenure: tenure.value.trim(), joiner: joiner.checked, gone: gone.checked };
      if (p) { S.promises.forEach(q => { if (q.who === p.name) q.who = v.name; }); Object.assign(p, v); } else S.people.push({ id: uid(), ...v });
      save(); close(); toast(p ? "Changes saved" : "Person added"); refresh();
    } });
}
function peopleView() {
  const left = S.people.filter(p => p.gone), sample = team.sample();
  return page("People & 1:1s", here().length ? `${here().length} ${here().length === 1 ? "person" : "people"}, each with their own series of 1:1s` : "Each person gets their own series of 1:1s", [h("a", { class: "btn", href: "#m360/import" }, ic("upload"), "Import"), btn("Add a person", () => personDialog(), "primary", "plus")],
    sample && h("div", { class: "banner info" }, ic("spark"), h("div", {}, "The rest of Manager360 still shows the fictional sample team. Choose ", h("b", {}, "Use my people"), " on Today to replace it with these.")),
    h("section", { class: "card" }, here().length ? h("ul", { class: "wk-list people" }, here().map(p => {
      const n = next("person", p.id), done = past("person", p.id).length;
      return h("li", { class: "wk-row" }, h("a", { class: "wk-who", href: "#person/" + p.id }, face(p), h("span", { class: "wk-txt" }, h("span", { class: "wk-name", dir: "auto" }, p.name), h("span", { class: "wk-sub", dir: "auto" }, p.role || "Role not added"))),
        h("div", { class: "beads t-person", role: "img", "aria-label": `${done} ${done === 1 ? "meeting" : "meetings"} held` }, milestones("person").map(m => h("i", { class: past("person", p.id).some(x => x.tpl === m.id) ? "done" : "" }))),
        h("span", { class: "nextup muted small" }, n.live ? "Meeting in progress" : `${n.tpl.name}, ${nice(n.date)}`),
        btn(n.live ? "Continue" : "Open 1:1", () => openMeeting(n), "small"));
    })) : h("div", { class: "empty-state" }, h("p", {}, dayOf(today()) < 1 ? "Nobody here yet. You'll find out who reports to you from your first day. Add them then, and each one gets a planned series of 1:1s." : "Nobody here yet. Add each person who reports to you to plan their 1:1s, keep notes and track what you promised them."))),
    left.length ? h("details", { class: "card nb-more" }, h("summary", {}, h("strong", {}, "Left the team"), h("span", {}, left.length)), h("ul", { class: "wk-list" }, left.map(p => h("li", { class: "wk-row" }, h("a", { class: "wk-who", href: "#person/" + p.id }, face(p, "sm"), h("span", { class: "wk-txt" }, h("span", { class: "wk-name", dir: "auto" }, p.name), h("span", { class: "wk-sub", dir: "auto" }, p.role || "Role not added"))))))) : null);
}
const FORM = { weekly: "Weekly 1:1", monthly: "Monthly career 1:1", quarterly: "Quarterly review", discovery: "Discovery 1:1" };
// Shown as a tab in the person's record, or on its own while the sample team is loaded.
function personView(id) {
  const p = person(id); if (!p) return null;
  const n = next("person", id), done = past("person", id).reverse(), prom = S.promises.filter(q => q.who === p.name), kind = p.kind || "none";
  return page(p.name, [p.role, p.tenure].filter(Boolean).join(", "), null,
    h("div", { class: "banner soft" }, ic("info"), h("div", {}, h("b", {}, SITUATIONS[kind][0] + ". "), SITUATIONS[kind][1]), h("div", { class: "btn-row" }, btn("Edit", () => personDialog(p), "small"), btn("Remove", () => removePerson(p), "small ghost danger-text"))),
    h("div", { class: "today-grid" },
      h("div", { class: "today-main" },
        !p.gone && sec("Next 1:1", "cal", null, h("ul", { class: "wk-list" }, meetingRow(n)), h("div", { class: "btn-row nb-top" }, btn("Schedule", () => ms.schedule(n), "small", "cal"), h("a", { class: "btn small", href: "#prepare/messages/d4/" + p.id }, "Write the invitation"))),
        sec("All 1:1s", "chat", `${done.length} held`, series("person", id)),
        sec("Past 1:1s", "note", null, done.length ? done.map(record) : none("Your answers from each 1:1 will appear here."),
          p.log?.length && team.has(p.eid) ? [h("h4", {}, "Held with the 1:1 forms"), h("ul", { class: "wk-list" }, p.log.map(l => h("li", { class: "wk-row" }, h("a", { class: "wk-who", href: `#m360/engineer/${p.eid}/sessions/${l.id}` }, h("span", { class: "wk-txt" }, h("span", { class: "wk-name" }, FORM[l.t] || "1:1"), h("span", { class: "wk-sub" }, nice(l.d)))))))] : null)),
      h("div", { class: "today-side" },
        sec("Topics for the next 1:1", "list", null, prep.topics(p.id)),
        sec("Promises", "check", null, prom.length ? h("ul", { class: "nb-list" }, prom.map(q => promiseRow(q, false))) : null, promiseForm(p.name, null, refresh)),
        prep.personParts(p))));
}
function removePerson(p) {
  dialog(`Remove ${p.name}?`, h("p", {}, "This deletes their 1:1 notes, promises and full record: skills, scorecards, reviews and leave. It can't be undone. To keep them, choose Edit and mark that they have left the team."), { label: "Remove person", danger: true, submit: close => {
    S.people = S.people.filter(q => q !== p); S.sessions = S.sessions.filter(x => x.pid !== p.id); S.promises = S.promises.filter(q => q.who !== p.name); unplan(p.id); delete S.prep.topics[p.id];
    save(); close(); go("people"); toast("Person removed");
  } });
}
function record(x, lead = "") {
  const t = MEETINGS[x.tpl], rows = t.segs.map((g, i) => {
    const qa = asks(x, i).filter(([k]) => x.answers?.[k]?.a.trim()), more = x.notes[i]?.trim();
    return (qa.length || more) && [h("h4", {}, g.t), h("dl", { class: "nb-qa" }, qa.map(([k]) => [h("dt", { dir: "auto" }, x.answers[k].q), h("dd", { dir: "auto" }, x.answers[k].a)]), more && [h("dt", {}, "Other notes"), h("dd", { dir: "auto" }, more)])];
  }).filter(Boolean);
  return h("details", { class: `nb-more t-${x.track}` }, h("summary", {}, h("strong", {}, lead + t.name), h("span", {}, nice(x.date))),
    rows.length ? rows : h("p", {}, "No answers were written down."), h("div", { class: "btn-row" }, h("a", { class: "btn small", href: "#meeting/" + x.id }, "Open and edit"), btn("Follow up", () => ms.followUp(x), "small")));
}

/* ---------- agendas ---------- */
function agendasView() {
  const block = t => sec(TRACKS[t].name, TRACK_ICON[t], null, h("p", { class: "sec-help" }, TRACKS[t].purpose),
    [...milestones(t), MEETINGS[t + "-w"]].map(m => h("details", { class: "nb-more plan t-" + t },
      h("summary", {}, h("strong", {}, m.name), h("span", {}, m.day ? `About day ${m.day}` : "Between key meetings"), h("div", { class: "mini", role: "img", "aria-label": `${m.total} minutes` }, m.segs.map(g => h("i", { css: { "--m": g.m } })), h("em", {}, `${m.total} min`))),
      h("p", {}, m.goal), h("ol", {}, m.segs.map(g => h("li", {}, h("div", {}, h("b", {}, g.t), h("span", { class: "timebox" }, ic("timer"), `${g.m} min`)), h("ul", { class: "tight" }, g.p.map(q => h("li", {}, q)))))),
      t === "person" ? h("p", {}, h("a", { class: "btn small", href: "#people" }, "Choose a person")) : h("p", {}, btn("Open and answer", () => openTemplate(t, null, m), "small")))),
    t !== "person" && past(t).length ? [h("h4", {}, "Your notes"), past(t).reverse().map(record)] : null);
  return page("Agendas", "Every meeting in the plan. Bar widths show how the time is split.", null, ["manager", "person", "team"].map(block));
}

/* ---------- running a meeting ---------- */
const clock = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
function meetingView(id) {
  const x = S.sessions.find(q => q.id === id); if (!x) return null;
  const t = MEETINGS[x.tpl], p = x.pid && person(x.pid), starts = []; t.segs.reduce((a, g) => (starts.push(a), a + g.m), 0);
  const spent = () => x.spent + (x.startedAt ? (Date.now() - x.startedAt) / 1000 : 0);
  const stage = h("div", { class: "stage" }), time = h("span", { class: "clock", role: "timer" }), hint = h("p", { class: "banner warn", role: "status" });
  const line = h("div", { class: "nowline", "aria-hidden": "true" });
  const toggle = h("button", { type: "button", class: "btn primary", onclick: () => { if (x.startedAt) { x.spent = spent(); x.startedAt = null; } else x.startedAt = Date.now(); save(); touch(); paint(); } });
  const strip = agendaBlocks(t, i => { if (listed()) {
      x.seg = i; save(true); current(); const c = stage.children[i];
      W().scrollTo({ top: W().scrollY + c.getBoundingClientRect().top - (phone() ? 130 : 64), behavior: reduced() ? "auto" : "smooth" });
      c.querySelector("h3").focus({ preventScroll: true }); return;
    }
    if (i === x.seg) return; slide.settle(); x.seg = i; save(true); draw(); }, Math.max(5, Math.min(12, 460 / t.total)));
  strip.append(line);
  const lis = [...strip.querySelectorAll("li")];

  function paint() {
    if (!stage.isConnected) return;
    const sec = spent(), min = sec / 60;
    time.textContent = `${clock(sec)} of ${t.total}:00`;
    toggle.textContent = x.startedAt ? "Pause" : x.spent ? "Resume" : "Start the clock";
    let k = starts.findLastIndex(a => min >= a);
    const f = Math.min(1, (min - starts[k]) / t.segs[k].m), li = lis[k];
    line.style.setProperty("--y", `${li.offsetTop + li.offsetHeight * f}px`);
    line.style.setProperty("--xpx", `${li.offsetLeft + li.offsetWidth * f}px`);
    line.hidden = !sec;
    const msg = !sec ? "" : min >= t.total ? "Time is up. Agree the next steps and close." : k > x.seg ? `The plan says it's time for “${t.segs[k].t}”.` : "";
    if (hint.textContent !== msg) hint.textContent = msg; hint.hidden = !msg;
  }
  const filled = i => !!x.notes[i]?.trim() || asks(x, i).some(([k]) => x.answers[k]?.a.trim());
  const tally = h("span", { class: "muted small tally", role: "status" });
  const count = () => { const n = Object.keys(x.picked).length; tally.textContent = `${answered(x)} of ${asked(x)} answered${n ? `, ${n} picked` : ""}`; };
  const grow = el => { el.style.height = "auto"; el.style.height = Math.max(el.scrollHeight + 2, 48) + "px"; };
  const fit = node => node.querySelectorAll("textarea").forEach(grow);
  const box = (i, value, label, placeholder, write) => h("textarea", { rows: 1, dir: "auto", "aria-label": label, placeholder, value, oninput: e => { write(e.target.value); grow(e.target); lis[i].classList.toggle("noted", filled(i)); count(); save(true); } });
  function panelFor(i, all) {
    const g = t.segs[i], only = S.layout === "picked", shown = asks(x, i).filter(([k]) => !only || x.picked[k]), reload = () => { save(); count(); all ? drawAll(i) : draw(); };
    const own = h("input", { type: "text", list: "bank", dir: "auto", maxlength: 300, placeholder: "Add your own question", "aria-label": `Add a question to ${g.t}`, autocomplete: "off" });
    return h("section", { class: "card panel", "data-seg": i },
      h("header", { class: "sec-head" }, h("h3", { tabindex: "-1" }, h("span", { class: "sec-n" }, i + 1), g.t), h("span", { class: "timebox" }, ic("timer"), `${g.m} min`)),
      g.tip && h("p", { class: "sec-help" }, g.tip),
      !shown.length && none("Nothing picked here."),
      h("ol", { class: "asks" }, shown.map(([k, q]) => {
        const extra = x.extra.find(e => e.id === k);
        return h("li", {}, h("div", { class: "ask" }, h("span", { dir: "auto" }, q), h("button", { type: "button", class: "chip pick" + (x.picked[k] ? " on" : ""), "aria-pressed": String(!!x.picked[k]), "aria-label": `Pick: ${q}`, onclick: e => { x.picked[k] ? delete x.picked[k] : x.picked[k] = true; e.currentTarget.setAttribute("aria-pressed", String(!!x.picked[k])); e.currentTarget.classList.toggle("on", !!x.picked[k]); e.currentTarget.textContent = x.picked[k] ? "Picked" : "Pick"; count(); save(); } }, x.picked[k] ? "Picked" : "Pick"),
          extra && h("button", { type: "button", class: "icon-btn del", "aria-label": `Remove question: ${q}`, onclick: () => {
            const old = x.answers[k]; x.extra = x.extra.filter(e => e !== extra); delete x.answers[k]; delete x.picked[k]; reload();
            toast("Question removed", () => { x.extra.push(extra); if (old) x.answers[k] = old; save(); refresh(); });
          } }, ic("trash"))),
          box(i, x.answers[k]?.a || "", `Answer: ${q}`, q.includes("?") ? "Answer" : "Notes", v => { x.answers[k] = { q, a: v }; }));
      })),
      h("form", { class: "own", onsubmit: e => { e.preventDefault(); const q = own.value.trim(); if (!q) return; const id = uid(); x.extra.push({ id, seg: i, q }); x.picked[id] = true; reload(); } }, own, h("button", { class: "btn" }, "Add question")),
      box(i, x.notes[i] || "", `Other notes on ${g.t}`, "Other notes", v => { x.notes[i] = v; }),
      !all && h("div", { class: "row-between nb-steps" }, h("button", { type: "button", class: "btn", disabled: i === 0, onclick: () => slide.go(-1) }, "Back"),
        i < t.segs.length - 1 ? h("button", { type: "button", class: "btn", onclick: () => slide.go(1) }, `Next: ${t.segs[i + 1].t}`) : null));
  }
  let panel = null;
  function current() {
    lis.forEach((li, i) => { li.firstChild.setAttribute("aria-current", i === x.seg ? "step" : "false"); li.classList.toggle("noted", filled(i)); });
    count(); paint();
  }
  const listed = () => S.layout !== "steps";
  function draw() { stage.classList.remove("all"); panel = panelFor(x.seg); stage.replaceChildren(panel); fit(stage); current(); }
  function drawAll(focus) {
    stage.classList.add("all"); stage.replaceChildren(...t.segs.map((_, i) => panelFor(i, true))); fit(stage); current();
    if (focus != null) stage.children[focus].querySelector(".own input").focus({ preventScroll: true });
  }
  const show = () => { slide.settle(); listed() ? drawAll() : draw(); };
  // In the full list, the agenda follows the section being read.
  const follow = () => {
    if (!stage.isConnected) return W().removeEventListener("scroll", follow);
    if (!listed()) return;
    const line = W().innerHeight * .35, k = [...stage.children].findLastIndex(c => c.getBoundingClientRect().top < line), i = W().scrollY + W().innerHeight > stage.ownerDocument.documentElement.scrollHeight - 4 && k < 0 ? 0 : Math.max(0, k);
    if (i !== x.seg) { x.seg = i; current(); }
  };
  W().addEventListener("scroll", follow, { passive: true });
  const layout = h("div", { class: "seg-ctl", role: "group", "aria-label": "Layout" }, [["all", "All questions"], ["picked", "Picked"], ["steps", "One step"]].map(([k, l]) => h("button", { type: "button", class: "seg-btn" + (k === (S.layout || "all") ? " on" : ""), "aria-pressed": String(k === (S.layout || "all")), onclick: e => { S.layout = k; save(); [...layout.children].forEach(b => { b.setAttribute("aria-pressed", String(b === e.currentTarget)); b.classList.toggle("on", b === e.currentTarget); }); stage.style.removeProperty("--tall"); show(); if (!listed()) level(); } }, l)));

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
      stage.ownerDocument.activeElement?.blur?.(); clear();
      x.seg += d; save(true); panel = panelFor(x.seg); stage.replaceChildren(panel); fit(panel); current(); put(offset);
    };
    const settle = () => { motion?.stop(); clear(); at = 0; if (panel) panel.style.transform = ""; };
    drag(stage, "x", {
      can: e => !listed() && phone() && e.clientX > 24 && e.clientX < innerWidth - 24 && !stage.ownerDocument.activeElement?.matches("textarea, input"),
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
      panel.querySelector("h3").focus({ preventScroll: true });
    } };
  })();
  // Every step gets the height of the tallest, so nothing below the notes jumps between steps.
  function level() {
    const probe = h("div", { class: "stage probe", "aria-hidden": "true" }, t.segs.map((_, i) => panelFor(i)));
    probe.inert = true; probe.style.width = stage.offsetWidth + "px"; stage.parentNode.append(probe); fit(probe);
    stage.style.setProperty("--tall", Math.max(...[...probe.children].map(c => c.offsetHeight)) + "px"); probe.remove();
  }
  const name = who(x), mine = S.promises.filter(q => q.who === name && (!q.done || q.sid === x.id));
  const home = x.pid ? "person/" + x.pid : "plan";
  const finish = x.done ? h("a", { class: "btn primary", href: "#" + home }, "Done editing")
    : btn("Finish meeting", () => { if (x.startedAt) x.spent = spent(); x.startedAt = null; x.done = true; x.date = today(); unplan(trackKey(x.track, x.pid)); save(); go(home); toast("Meeting finished and saved", () => ms.followUp(x), "Follow up"); }, "primary", "check");
  if (!x.done) tick = setInterval(paint, 1000);
  const key = trackKey(x.track, x.pid), advice = p && p.kind && p.kind !== "none";
  const before = past(x.track, x.pid).filter(q => q !== x && q.date <= x.date).at(-1);
  const out = page(name, `${t.name}. ${t.goal}`, x.done ? null : [time, toggle],
    advice && h("div", { class: "banner soft" }, ic("info"), h("div", {}, SITUATIONS[p.kind][1])), hint,
    h("div", { class: "row-between wrap nb-bar" }, tally, layout), h("datalist", { id: "bank" }, [...new Set([...BANK, ...(LIBRARY[x.track] || []).flatMap(g => g.qs)])].filter(q => !t.segs.some(g => g.p.includes(q))).map(q => h("option", { value: q }))),
    before && h("div", { class: "card nb-last" }, record(before, "Last time: ")),
    x.track !== "team" && (S.prep.topics[key] || []).some(q => !q.done) && sec("Topics you saved for this meeting", "list", null, prep.topics(key)),
    h("div", { class: "run" }, h("div", { class: "card rail-card" }, strip), stage),
    sec("Promises", "check", null, mine.length ? h("ul", { class: "nb-list" }, mine.map(q => promiseRow(q, false))) : h("p", { class: "sec-help" }, "Write down who will do what before you leave the room."), promiseForm(name, x.id, refresh)),
    h("div", { class: "btn-row nb-end" }, btn("Delete", () => dialog("Delete this meeting?", h("p", {}, "Its answers are deleted for good. Promises stay on your list."), { label: "Delete meeting", danger: true, submit: close => { S.sessions = S.sessions.filter(q => q !== x); save(); close(); go(home); toast("Meeting deleted"); } }), "ghost danger-text"), btn("Print", () => W().print(), "", "print"), btn("Bring in a transcript", () => ms.transcript(x), "", "upload"), btn("Follow up", () => ms.followUp(x), "", "mail"), finish));
  show();
  new ResizeObserver(() => { if (stage.isConnected && stage.offsetWidth !== level.width) { level.width = stage.offsetWidth; fit(stage); if (!listed()) level(); paint(); } }).observe(stage);
  return out;
}

/* ---------- promises ---------- */
function promisesView() {
  const sort = l => l.sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : 1), open = by => sort(S.promises.filter(p => !p.done && p.by === by)), kept = S.promises.filter(p => p.done).reverse();
  const box = (title, icon, l) => sec(title, icon, pill(`${l.length} open`, l.length ? "muted" : "good"), l.length ? h("ul", { class: "nb-list" }, l.map(p => promiseRow(p))) : none("Nothing open."));
  return page("Promises", "Trust comes from follow-through. Check this list once a week.", null,
    sec("Add a promise", "plus", null, promiseForm(null, null, refresh)),
    h("div", { class: "two-col even" }, box("You promised", "check", open("me")), box("Others promised you", "people", open("them"))),
    kept.length ? h("details", { class: "card nb-more" }, h("summary", {}, h("strong", {}, "Kept"), h("span", {}, kept.length)), h("ul", { class: "nb-list" }, kept.map(p => promiseRow(p)))) : null);
}

/* ---------- wording ---------- */
function sayView() {
  const out = h("div", { class: "say" }), q = h("input", { type: "search", placeholder: "Search, for example raise or late", "aria-label": "Search wording", oninput: () => draw() });
  function draw() {
    const f = q.value.trim().toLowerCase();
    const groups = WORDING.map(g => ({ g: g.g, items: g.items.filter(i => !f || (g.g + i.join(" ")).toLowerCase().includes(f)) })).filter(g => g.items.length);
    out.replaceChildren(...(groups.length ? groups.map(g => sec(g.g, "chat", null, g.items.map(([t, w]) => h("article", {}, h("h4", {}, t), h("blockquote", {}, w),
      btn("Copy", () => prep.copy(w, "Wording"), "small", "copy", { "aria-label": `Copy: ${t}` }))))) : [h("section", { class: "card" }, none("No wording matches that. Try a shorter word."))]));
  }
  draw();
  return page("What to say", "Starting points for hard moments. Change them until they sound like you.", null, h("div", { class: "nb-search" }, q), out);
}

/* ---------- account ---------- */
let backupNote = null;
function backupCard() {
  const cells = n => ["daily", "weekly", "monthly"].map(k => h("td", {}, n ? String(n[k]) : "…")), place = cloud.place();
  const cloudRow = h("tr", {}, h("th", { scope: "row" }, place === "device" ? "This device" : "Cloud"), cells()), fileRow = h("tr", {}), last = h("p", { class: "muted", role: "status" }), row = h("div", { class: "btn-row" });
  const draw = async () => {
    const st = await backups.state(), info = backups.info();
    if (st === "off" || !info) { fileRow.replaceChildren(h("th", { scope: "row" }, "Folder on this computer"), h("td", { colspan: 3 }, !backups.can() ? "Needs Chrome or Edge on a computer" : place === "cloud" ? "Not with Cloud only" : "Not set up")); last.textContent = ""; }
    else { let n = null; if (st === "granted") try { n = await backups.counts(); } catch { /* folder moved */ } fileRow.replaceChildren(h("th", { scope: "row", dir: "auto" }, `Folder "${info.name}"`), ...(n ? cells(n) : [h("td", { colspan: 3 }, st === "prompt" ? "Paused until you allow it" : "Can't be opened")]));
      last.textContent = info.failed && n ? "The last file couldn't be written. It tries again every minute." : info.at ? `Last file: ${when(new Date(info.at).toISOString())}` : ""; }
    const may = backups.can() && place !== "cloud";
    row.replaceChildren(...[may && st === "off" && btn("Choose a folder", pick, "primary", "folder"), st === "prompt" && btn("Allow the folder", allowFolder, "primary"), st === "granted" && btn("Back up now", now, "", "save"), may && st !== "off" && btn("Change folder", pick), st !== "off" && btn("Stop", () => { backups.stop().then(draw); toast("Folder backups are off. The files stay where they are."); }),
      btn("Save a backup file", backup), btn("Restore a backup", restoreDialog)].filter(Boolean));
  };
  const now = async () => { try { await team.save(); await save(); await backups.run(); toast("Backed up"); } catch { toast("Couldn't write to that folder. Allow it or choose another one."); } draw(); };
  const pick = async () => { try { if (await backups.choose()) await now(); } catch { toast("Couldn't use that folder. Choose another one, not a system folder."); } draw(); };
  backupNote = () => { if (row.isConnected) { draw(); tally(); } else backupNote = null; };
  const tally = () => versions.list().then(r => cloudRow.replaceChildren(cloudRow.firstChild, ...cells(cover(r.list.filter(v => place === "device" || v.cloud || !r.reached))))).catch(() => {});
  draw(); tally();
  return sec("Backups", "save", h("span", { class: "pill good" }, "Automatic"),
    h("p", { class: "sec-help" }, "Copies are made by themselves whenever you use the app. Everything in them is encrypted with your passphrase. For a copy outside your Google account, choose a folder on this computer, for example one that OneDrive keeps in step."),
    h("table", { class: "cmp kept" }, h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Copies kept"), ["Daily", "Weekly", "Monthly"].map(x => h("th", { scope: "col" }, x)))), h("tbody", {}, cloudRow, fileRow)), last, row,
    h("p", { class: "muted kept-more" }, "To go back to a cloud copy, open ", h("a", { href: "#sync" }, "Sync & versions"), "."));
}
function quickCard() {
  const on = quick.on(), card = sec("Unlock with your device", "phone", h("span", { class: "pill " + (on ? "good" : "muted") }, on ? "On" : "Off"),
    h("p", { class: "sec-help" }, `Open the app on this device with ${quick.name} instead of typing your passphrase. The passphrase is still asked for once a month and on new devices.`));
  const row = h("div", { class: "btn-row" }), redraw = () => card.replaceWith(quickCard());
  if (on) row.append(btn("Turn off", () => { quick.off(); toast("Device unlock is off"); redraw(); }));
  else if (cloud.place() === "cloud") card.append(h("p", { class: "muted" }, "Not available with Cloud only, because this device keeps nothing between visits."));
  else { const b = btn("Turn on", () => quickDialog(redraw)); row.append(b); quick.able().then(ok => { if (!ok) row.replaceChildren(h("p", { class: "muted" }, "This device or browser doesn't offer it.")); }); }
  card.append(row); return card;
}
function accountView() {
  const coded = h("span", { class: "pill muted" }, "Checking…");
  const setUp = hash => async e => { e.preventDefault(); await lock(); location.href = "signin.html" + hash; }, codeRow = h("div", { class: "btn-row" }, h("a", { class: "btn", href: "signin.html#authenticator", onclick: setUp("#authenticator") }, "Set up or change"));
  cloud.coded().then(on => { if (on) codeRow.prepend(h("a", { class: "btn primary", href: "signin.html#popup", onclick: setUp("#popup") }, "Replace it with a pop-up")); coded.className = "pill " + (on ? "good" : "muted"); coded.textContent = on ? "Used for this sign-in" : "Not used for this sign-in"; });
  const set = (k, num) => e => { if (!e.target.value) return; S[k] = num ? +e.target.value : e.target.value; save(); touch(); toast("Saved"); };
  const opt = (k, pairs, num) => h("select", { onchange: set(k, num) }, pairs.map(([v, l]) => h("option", { value: v, selected: String(S[k]) === String(v) }, l)));
  return page("Account & privacy", `Signed in as ${[owner(cloud.me().name), cloud.email()].filter(Boolean).join(", ")}`, btn("Lock", () => lock(), "", "lock"),
    h("div", { class: "two-col even" },
      h("div", {},
        sec("Privacy", "lock", null, h("p", { class: "sec-help" }, "Everything is encrypted with your passphrase in this browser. The copy in your account is encrypted too, so Google stores it but can't read it. Only your Google account can open this app."),
          field("Lock after", opt("autolock", [[5, "5 minutes without activity"], [15, "15 minutes without activity"], [60, "1 hour without activity"]], true), "During a running meeting it waits two hours."),
          h("div", { class: "btn-row nb-top" }, btn("Change passphrase", changePass))),
        quickCard(),
        sec("Sign-in code", "phone", coded, h("p", { class: "sec-help" }, "After Google, sign-in can also ask for a six-digit code from an app on your phone. Without it, you approve with Google and then with this device. Your Google account also controls the Firebase project behind this app, so turn on Google's 2-Step Verification too."),
          codeRow),
        sec("Your first 90 days", "target", null, h("div", { class: "fgrid" }, field("Your first day in the job", h("input", { type: "date", value: S.start, onchange: set("start") })),
          field("Weekend", opt("weekend", [["fri", "Friday and Saturday"], ["sat", "Saturday and Sunday"]]), "Suggested dates skip these days.")))),
      h("div", {},
        backupCard(),
        sec("Account", "people", null, h("p", { class: "sec-help" }, "See where your records are kept, and go back to an earlier version."), h("div", { class: "btn-row" }, h("a", { class: "btn", href: "#sync" }, ic("history"), "Sync & versions"), btn("Sign out", signOut))),
        sec("Outlook & Teams", "mail", null, ms.section()),
        sec("Bring in and copy out", "upload", null, h("p", { class: "sec-help" }, "Import a backup from the New Role 1:1 Prep app. It fills in what's empty and never replaces what you've written. The summary is plain text and isn't encrypted once you copy it."),
          h("div", { class: "btn-row" }, btn("Import a prep backup", importDialog), btn("Copy a summary", () => prep.copy(summary(), "Summary")))),
        sec("Start again", "warn", null, h("p", { class: "sec-help" }, "Deletes every record on this device and in your account."), h("div", { class: "btn-row" }, btn("Erase everything", eraseDialog, "ghost danger-text"))))));
}
/* ---------- sync and versions ---------- */
let syncNote = null;
const WHY = { auto: "Saved automatically", daily: "Daily backup", manual: "Saved by you", replaced: "The version you didn't keep", restore: "Before going back to an earlier version", sample: "Before the team was replaced", import: "Before an import" };
function syncView() {
  const cloudAt = h("span", {}, "Checking…"), here = h("span", {}), link = h("div", { class: "sync-link", role: "status" }), list = h("div", {}, none("Loading versions…"));
  const place = cloud.place();
  syncNote = () => {
    if (link.isConnected === false && link.dataset.on) { syncNote = null; return; }
    link.dataset.on = "1"; link.dataset.kind = place === "device" ? "off" : status.kind; link.textContent = status.text || "Waiting";
    here.textContent = cloud.pending() && place !== "device" ? "Has changes the cloud doesn't have yet" : place === "device" ? "The only copy of new changes" : "Up to date";
    if (status.kind === "ok" && place !== "device") cloud.info().then(i => { cloudAt.textContent = i ? `Saved from ${i.device}, ${when(i.at)}` : "Nothing saved yet"; }).catch(() => { cloudAt.textContent = "Couldn't be reached"; });
    else if (place === "device") cloudAt.textContent = "Paused. It keeps the last copy it had.";
  };
  const draw = async () => {
    const r = await versions.list().catch(() => ({ list: [], reached: false }));
    list.replaceChildren(!r.reached ? h("p", { class: "sec-help" }, "The cloud can't be reached right now, so this shows the versions on this device.") : "", r.list.length ? h("ul", { class: "wk-list vers" }, r.list.map(v => h("li", { class: "wk-row" },
      h("div", { class: "wk-txt grow" }, h("span", { class: "wk-name", dir: "auto" }, v.label || when(v.at).replace(/^./, c => c.toUpperCase())), h("span", { class: "wk-sub" }, v.sealed ? "Sealed with an earlier passphrase" : [v.label && when(v.at), v.label ? WHY[v.why].replace(/^./, c => c.toLowerCase()) : WHY[v.why], `from ${v.device}`].filter(Boolean).join(", ").replace(/^./, c => c.toUpperCase()))),
      !v.sealed && h("span", { class: "muted small counts" }, `${v.people} ${v.people === 1 ? "person" : "people"}, ${v.meetings} ${v.meetings === 1 ? "meeting" : "meetings"}, ${v.promises} open ${v.promises === 1 ? "promise" : "promises"}`),
      h("span", { class: "vat" }, v.cloud && pill("Cloud", "info"), v.here && pill("This device", "muted")),
      !v.sealed && btn("Go back to this", () => goBack(v), "small"),
      h("button", { type: "button", class: "icon-btn del", "aria-label": `Delete the version from ${when(v.at)}`, title: "Delete", onclick: () => dialog("Delete this version?", h("p", {}, `The version from ${when(v.at)} is removed from the cloud and this device. Your current records aren't touched.`), { label: "Delete version", danger: true, submit: async close => { close(); try { await versions.remove(v); toast("Version deleted"); } catch { toast("Couldn't delete it. Check your connection."); } draw(); } }) }, ic("trash"))))) : none("No versions yet. One is saved about every hour while you work."));
  };
  function goBack(v) {
    const now = { people: here2(S), meetings: S.sessions.filter(x => x.done).length, promises: S.promises.filter(p => !p.done).length }, row = (l, a, b) => h("tr", {}, h("th", { scope: "row" }, l), h("td", {}, a), h("td", {}, b));
    dialog("Go back to this version?", [h("p", {}, `Everything returns to how it was ${when(v.at)}. Today's records are saved as a version first, so you can undo this.`),
      h("table", { class: "cmp" }, h("thead", {}, h("tr", {}, h("th", {}), h("th", { scope: "col" }, "Now"), h("th", { scope: "col" }, "That version"))), h("tbody", {}, row("People", now.people, v.people), row("Finished meetings", now.meetings, v.meetings), row("Open promises", now.promises, v.promises)))],
      { label: "Go back", submit: async close => {
        try { const got = await versions.read(v); await versions.add(all(), "restore"); if (got.notebook) { take(got.notebook); await vault.save(S); cloud.changed("notebook"); } if (got.workbench) await team.put(got.workbench); close(); refresh(); toast("Earlier version is back"); }
        catch { close(); toast("Couldn't open that version. Check your connection."); }
      } });
  }
  const here2 = s => s.people.filter(p => !p.gone).length;
  const choice = (name, now, value, title, text, act) => h("label", { class: "choice" }, h("input", { type: "radio", name, checked: now === value, onchange: () => act(value) }), h("span", {}, h("b", {}, title), h("span", {}, text)));
  const label = h("input", { type: "text", maxlength: 60, placeholder: "Name it, for example Before the review", "aria-label": "Name for this version", dir: "auto" });
  const setPlace = p => { cloud.setPlace(p); if (p === "cloud") { quick.off(); backups.stop(); } toast({ both: "Kept in the cloud and on this device", cloud: "This device's copy goes when you lock", device: "Sync is paused on this device" }[p]); cloud.sync().then(refresh); };
  syncNote(); draw(); setTimeout(() => syncNote?.());
  return page("Sync & versions", "Your records are encrypted before they are kept anywhere", status.text === "Sign in again to sync." ? btn("Sign in again", async () => { await lock(); location.href = "signin.html"; }, "primary") : place !== "device" && btn("Sync now", () => cloud.sync(), "", "swap"),
    h("section", { class: "card sync-map" }, h("div", { class: "end" }, ic("monitor"), h("b", {}, `This device (${cloud.device()})`), here), link, h("div", { class: "end" }, ic("cloud"), h("b", {}, "Cloud"), cloudAt)),
    h("div", { class: "two-col even" },
      sec("Where to keep your records", "save", null, h("div", { class: "choices", role: "radiogroup", "aria-label": "Where to keep your records" },
        choice("place", place, "both", "Cloud and this device", "Syncs by itself and works offline. Best for your own phone and computer.", setPlace),
        choice("place", place, "cloud", "Cloud only", "Removes this device's copy each time you lock. Best for a shared computer. Needs a connection.", setPlace),
        choice("place", place, "device", "This device only", "Pauses sync here. Your other devices won't see new changes.", setPlace))),
      sec("When the cloud and this device differ", "swap", null, h("div", { class: "choices", role: "radiogroup", "aria-label": "When they differ" },
        choice("ask", S.ask || "auto", "auto", "Combine them automatically", "Asks only if the same detail was changed in both places.", v => { S.ask = v; save(); toast("Saved"); }),
        choice("ask", S.ask || "auto", "always", "Always ask me", "Choose the cloud, this device or both each time.", v => { S.ask = v; save(); toast("Saved"); })))),
    sec("Versions", "history", null, h("p", { class: "sec-help" }, "A version of everything is saved about once an hour while you work, and before big changes. Daily versions stay for a month, weekly ones for half a year, monthly ones for a year, and named ones until you delete them."),
      h("form", { class: "own", onsubmit: async e => { e.preventDefault(); const b = e.target.querySelector("button"); b.disabled = true; try { await team.save(); await save(); await versions.add(all(), "manual", label.value.trim()); toast("Version saved"); label.value = ""; } catch { toast("Couldn't save a version. This browser's storage is full or blocked."); } b.disabled = false; draw(); } }, label, h("button", { class: "btn" }, "Save a version now")), list));
}
const role = roleKit({ S: () => S, save: l => save(l), page, sec, btn, face, here, dateOf, day: () => dayOf(today()), addPerson: () => personDialog(), meetManager: () => openMeeting(next("manager")) });
const work = workKit({ role, S: () => S, save: () => save(), refresh: () => refresh(), page, sec, none, pill, btn, face, dateOf, dayOf, workday, day: () => dayOf(today()),
  names: () => [...here().map(p => p.name), S.prep.me.mgrName], schedule: k => ms.schedule({ track: "key", pid: k.id, name: k.name, role: k.role, email: k.email, time: k.time, date: k.date >= today() ? k.date : workday(addDays(today() > S.start ? today() : S.start, 1)), tpl: { total: 30 } }) });
const views = { role: role.view, key: work.keyView, learn: work.learnView, sync: syncView, plan: planView, people: peopleView, person: personView, promises: promisesView, prepare: (...rest) => prep.view(rest), agendas: agendasView, meeting: meetingView, say: sayView, account: accountView };
function saveFile(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  h("a", { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function backup() {
  await team?.save(); await save();
  saveFile(await vault.backup(), `manager360-backup-${today()}.json`); toast("Backup saved");
}
function importDialog() {
  const file = h("input", { type: "file", accept: ".json,application/json", required: true }), err = h("p", { class: "error", role: "alert" });
  dialog("Import a prep backup", [h("p", {}, "In the New Role 1:1 Prep app, open Backup and print, choose Download backup, then select that file here."), field("Prep backup file", file), err], { label: "Import", submit: async close => {
    err.textContent = ""; const before = JSON.stringify(S);
    await versions.add(all(), "import").catch(() => {});
    try { const n = prep.importPrep(JSON.parse(await file.files[0].text())); save(); close(); refresh(); toast(n ? `Imported, with ${n} ${n === 1 ? "person" : "people"} added` : "Imported", () => { S = JSON.parse(before); save(); refresh(); }); }
    catch { S = JSON.parse(before); err.textContent = "That file isn't a backup from the New Role 1:1 Prep app."; }
  } });
}
function summary() {
  const out = [`First 90 days summary, ${nice(today())}`], say = t => out.push(t), P = S.prep;
  const qa = x => MEETINGS[x.tpl].segs.forEach((_, i) => { asks(x, i).forEach(([k, q]) => x.answers[k]?.a.trim() && say(`  ${q}\n    ${prep.line(x.answers[k].a)}`)); if (x.notes[i]?.trim()) say(`  Notes: ${prep.line(x.notes[i])}`); });
  const meetings = (track, pid) => S.sessions.filter(x => x.track === track && (x.pid || null) === (pid || null) && (answered(x) || Object.values(x.notes).some(n => n.trim()))).forEach(x => { say(`\n${MEETINGS[x.tpl].name}, ${x.done ? nice(x.date) : "in progress"}`); qa(x); });
  if (role.lines().length) { say("\nYOUR ROLE"); role.lines().forEach(([l, t]) => say(`- ${l}: ${prep.line(t)}`)); }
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
    let carry; try { carry = await versions.carry(); } catch { return void (err.textContent = "Your saved versions couldn't be read from the cloud, so the passphrase wasn't changed. Check your connection and try again."); }
    try { await vault.changePassphrase(a.value, S); } catch { return void (err.textContent = "Couldn't re-encrypt your records, so the passphrase wasn't changed. Try again."); }
    carry().catch(() => {});
    cloud.changed("notebook"); cloud.changed("workbench"); close(); toast("Passphrase changed");
  } });
}

/* ---------- start ---------- */
if (!globalThis.crypto?.subtle) root.append(h("p", { class: "unsupported" }, "Open this app over https. Browsers only allow encryption on secure pages."));
else start();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

import { vault } from "./vault.js";
import { h, toast, dialog, field, iso, parse, addDays, between, today, nice, uid } from "./ui.js";
import { TRACKS, PHASES, MEETINGS, milestones, BANK, SITUATIONS, CHECKLIST, WORDING } from "./plan.js";

const root = document.getElementById("app");
let S = null;            // decrypted state, only ever in memory
let tick = null;         // meeting clock
let idle = null;         // auto-lock
let saveTimer = null;

/* ---------- saving ---------- */
function save(later) {
  clearTimeout(saveTimer);
  const go = () => { saveTimer = null; return vault.save(S).catch(() => toast("Couldn't save. This browser's storage is full or blocked.")); };
  if (later) saveTimer = setTimeout(go, 400); else return go();
}
async function lock(message) {
  if (!S) return;
  if (saveTimer) save();
  await vault.settled();
  S = null; vault.lock(); clearInterval(tick); clearTimeout(idle);
  document.querySelectorAll("dialog").forEach(d => d.close());
  gate(message);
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
  if (e.key !== vault.slot || !S) return;
  clearTimeout(saveTimer); saveTimer = null; // never overwrite the newer copy
  S = null; vault.lock(); clearInterval(tick);
  document.querySelectorAll("dialog").forEach(d => d.close());
  gate("Your notes changed in another tab. Unlock again to see the latest.");
});

/* ---------- lock screen ---------- */
function gate(message) {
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
    S = { v: 1, start: start.value, weekend: "fri", autolock: 15, people: [], sessions: [], promises: [], checks: {}, dates: {} };
    try { await vault.create(a.value, S); enter(); }
    catch { S = null; btn.disabled = false; btn.textContent = "Create my notebook"; err.textContent = "This browser is blocking storage. Leave private browsing and try again."; }
  } },
    h("h1", {}, "Run every meeting of your first 90 days as a manager"),
    h("p", {}, "Timed agendas, the right questions, and a record of every promise. Your notes are encrypted on this device and never leave it."),
    field("Your first day in the job", start),
    field("Choose a passphrase", a, "At least 10 characters. It can't be recovered, so keep it somewhere safe."),
    field("Repeat the passphrase", b), err, btn,
    h("p", { class: "aside" }, "Already have a notebook? ", h("button", { type: "button", class: "link", onclick: restoreDialog }, "Restore a backup")));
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
      h("button", { type: "button", class: "link", onclick: eraseDialog }, "erase and start again"), "."));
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
        const next = await vault.restore(text, p.value);
        clearTimeout(saveTimer); saveTimer = null; S = next; close(); enter(); toast("Backup restored");
      } catch { err.textContent = "That file and passphrase don't match. Check both and try again."; }
    } });
}
function eraseDialog() {
  const t = h("input", { type: "text", required: true, autocomplete: "off" }), err = h("p", { class: "error", role: "alert" });
  dialog("Erase this notebook", [h("p", {}, "This permanently deletes every note, person and promise on this device. Only a backup file can bring them back."), field("Type ERASE to confirm", t), err], {
    label: "Erase notebook", danger: true, submit: async close => {
      if (t.value.trim() !== "ERASE") return void (err.textContent = "Type ERASE in capital letters.");
      clearTimeout(saveTimer); saveTimer = null; S = null; clearInterval(tick); await vault.settled(); vault.erase(); close(); gate();
    } });
}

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
const past = (track, pid) => S.sessions.filter(x => x.done && x.track === track && (x.pid || null) === (pid || null)).sort((a, b) => a.date < b.date ? -1 : 1);
const draft = (track, pid) => S.sessions.find(x => !x.done && x.track === track && (x.pid || null) === (pid || null));

// Opening an agenda to look at it doesn't count as starting the meeting.
const begun = x => !!(x.startedAt || x.spent || Object.values(x.notes).some(n => n.trim()) || Object.values(x.ticks).some(Boolean));
// The next meeting is the next milestone, or a regular meeting if the milestone is more than a rhythm away.
function next(track, pid) {
  const d = draft(track, pid), picked = S.dates[trackKey(track, pid)];
  const own = picked >= today() ? picked : null;
  if (d) return { track, pid, tpl: MEETINGS[d.tpl], date: own || (d.date < today() ? workday(today()) : d.date), draft: d, live: begun(d) };
  const done = past(track, pid), held = new Set(done.map(x => x.tpl));
  const m = milestones(track).find(t => !held.has(t.id));
  const every = track === "person" ? (person(pid)?.every || 7) : 7;
  const last = done.at(-1);
  let tpl = m, date = m && dateOf(m.day);
  if (last) {
    const regular = addDays(last.date, every);
    if (!m || between(regular, date) > 2) { tpl = MEETINGS[track + "-w"]; date = regular; }
  }
  if (date < today()) date = today();
  date = workday(date);
  // Spread key 1:1s out, two people a day, instead of putting everyone on the same date.
  if (track === "person" && tpl.day) for (let i = Math.floor(S.people.findIndex(p => p.id === pid) / 2); i > 0; i--) date = workday(addDays(date, 1));
  return { track, pid, tpl, date: own || date };
}
const upcoming = () => [next("manager"), next("team"), ...S.people.map(p => next("person", p.id))].sort((a, b) => !!b.live - !!a.live || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

/* ---------- frame and routing ---------- */
const NAV = [["today", "Today"], ["people", "People"], ["agendas", "Agendas"], ["promises", "Promises"], ["say", "What to say"]];
function enter() {
  root.className = "shell"; touch();
  navigator.storage?.persist?.().catch(() => {});
  route();
}
function go(path) { if (location.hash === "#" + path) route(); else location.hash = path; }
addEventListener("hashchange", () => { if (S) route(); });

function route() {
  clearInterval(tick);
  const [view, id] = (location.hash.slice(1) || "today").split("/");
  const views = { today: todayView, people: peopleView, person: personView, agendas: agendasView, meeting: meetingView, promises: promisesView, say: sayView, settings: settingsView };
  const body = (views[view] || todayView)(id);
  if (!body) return go("today");
  const tab = { person: "people", meeting: "today" }[view] || view;
  const owed = S.promises.filter(p => !p.done && p.by === "me").length;
  const link = ([k, label]) => h("a", { href: "#" + k, "aria-current": tab === k ? "page" : null }, label, k === "promises" && owed ? h("span", { class: "count", "aria-label": `, ${owed} open` }, owed) : null);
  const main = h("main", { class: "view view-" + view, tabindex: "-1" }, body);
  root.replaceChildren(
    h("header", { class: "side" },
      h("a", { class: "brand", href: "#today" }, "First Ninety"),
      h("nav", { "aria-label": "Main" }, NAV.map(link)),
      h("div", { class: "side-end" }, h("a", { href: "#settings", "aria-current": tab === "settings" ? "page" : null }, "Settings"), h("button", { class: "lock", onclick: () => lock() }, "Lock"))),
    main);
  document.title = (main.querySelector("h1")?.textContent || "First Ninety") + " | First Ninety";
  scrollTo(0, 0); main.focus({ preventScroll: true });
}
const refresh = () => { const y = scrollY; route(); scrollTo(0, y); };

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
function openMeeting(n) {
  let x = n.draft;
  if (!x) {
    x = { id: uid(), track: n.track, pid: n.pid || null, tpl: n.tpl.id, date: n.date, seg: 0, notes: {}, ticks: {}, spent: 0, startedAt: null, done: false };
    S.sessions.push(x); save();
  }
  go("meeting/" + x.id);
}
function promiseRow(p, showWho = true) {
  const late = !p.done && p.due && p.due < today();
  return h("li", { class: "promise" + (p.done ? " kept" : "") },
    h("label", {}, h("input", { type: "checkbox", checked: p.done, onchange: e => { p.done = e.target.checked; save(); toast(p.done ? "Marked as kept" : "Reopened"); refresh(); } }),
      h("span", { dir: "auto" }, p.text)),
    h("span", { class: late ? "late" : "meta" }, [showWho && p.who, p.due && (late ? `was due ${nice(p.due)}` : `due ${nice(p.due)}`)].filter(Boolean).join(", ")),
    h("button", { class: "x", "aria-label": `Delete promise: ${p.text}`, onclick: () => { S.promises = S.promises.filter(q => q !== p); save(); toast("Promise deleted"); refresh(); } }, "×"));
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
        !S.people.length && h("div", { class: "empty" }, h("p", {}, "Add the people who report to you, and each one gets their own series of 1:1s."), h("button", { class: "btn small", onclick: () => personDialog() }, "Add a person")),
        list.length > 8 && h("p", {}, h("a", { href: "#people" }, `See all ${S.people.length} people`))),
      h("section", {}, h("h2", {}, "What you promised"),
        owed.length ? h("ul", { class: "list" }, owed.slice(0, 6).map(p => promiseRow(p))) : h("p", { class: "empty" }, "No open promises. Add them during a meeting and they appear here until you keep them."),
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
      ? milestones(t).filter(m => S.people.length && S.people.every(p => past(t, p.id).some(x => x.tpl === m.id))).map(m => m.id)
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
  const kind = h("select", {}, Object.entries(SITUATIONS).map(([k, v]) => h("option", { value: k, selected: (p?.kind || "none") === k }, v[0])));
  const every = h("select", {}, h("option", { value: 7, selected: p?.every !== 14 }, "Every week"), h("option", { value: 14, selected: p?.every === 14 }, "Every two weeks"));
  dialog(p ? "Edit person" : "Add a person", [field("Name", name), field("Role", role), field("How often you meet", every), field("What to keep in mind", kind, "Changes the advice you see. You can update it as you learn more.")], {
    label: p ? "Save changes" : "Add person", submit: close => {
      if (!name.value.trim()) return;
      const v = { name: name.value.trim(), role: role.value.trim(), kind: kind.value, every: +every.value };
      if (p) { S.promises.forEach(q => { if (q.who === p.name) q.who = v.name; }); Object.assign(p, v); } else S.people.push({ id: uid(), ...v });
      save(); close(); toast(p ? "Changes saved" : "Person added"); refresh();
    } });
}
function peopleView() {
  return [h("div", { class: "head" }, h("h1", {}, "People"), h("button", { class: "btn", onclick: () => personDialog() }, "Add a person")),
    S.people.length ? h("ul", { class: "people" }, S.people.map(p => {
      const n = next("person", p.id), done = past("person", p.id).length;
      return h("li", {}, h("a", { href: "#person/" + p.id }, h("strong", { dir: "auto" }, p.name), h("span", { dir: "auto" }, p.role || "Role not added")),
        h("div", { class: "beads", role: "img", "aria-label": `${done} meetings held` }, milestones("person").map(m => h("i", { class: past("person", p.id).some(x => x.tpl === m.id) ? "done" : "" }))),
        h("span", { class: "nextup" }, n.live ? "Meeting in progress" : `${n.tpl.name}, ${nice(n.date)}`),
        h("button", { class: "btn small quiet", onclick: () => openMeeting(n) }, n.live ? "Continue" : "Open 1:1"));
    })) : h("div", { class: "empty big" }, h("p", {}, "Nobody here yet. Add each person who reports to you to plan their 1:1s, keep notes and track what you promised them."))];
}
function personView(id) {
  const p = person(id); if (!p) return null;
  const n = next("person", id), done = past("person", id).reverse(), prom = S.promises.filter(q => q.who === p.name);
  return [h("div", { class: "head" }, h("div", {}, h("h1", { dir: "auto" }, p.name), p.role && h("p", { class: "sub", dir: "auto" }, p.role)),
    h("div", { class: "row" }, h("button", { class: "btn quiet", onclick: () => personDialog(p) }, "Edit"), h("button", { class: "btn quiet", onclick: () => removePerson(p) }, "Remove"))),
    h("p", { class: "advice" }, h("b", {}, SITUATIONS[p.kind || "none"][0] + ". "), SITUATIONS[p.kind || "none"][1]),
    h("h2", {}, "Next 1:1"), h("ul", { class: "list" }, meetingRow(n)),
    h("h2", {}, "Promises"), prom.length ? h("ul", { class: "list" }, prom.map(q => promiseRow(q, false))) : null, promiseForm(p.name, null, refresh),
    h("h2", {}, "Past 1:1s"), done.length ? done.map(record) : h("p", { class: "empty" }, "Your notes from each 1:1 will appear here.")];
}
function removePerson(p) {
  dialog(`Remove ${p.name}?`, h("p", {}, "This also deletes the notes and promises you recorded for them. It can't be undone."), { label: "Remove person", danger: true, submit: close => {
    S.people = S.people.filter(q => q !== p); S.sessions = S.sessions.filter(x => x.pid !== p.id); S.promises = S.promises.filter(q => q.who !== p.name); delete S.dates[p.id];
    save(); close(); go("people"); toast("Person removed");
  } });
}
function record(x) {
  const t = MEETINGS[x.tpl], notes = t.segs.map((g, i) => x.notes[i]?.trim() && [h("dt", {}, g.t), h("dd", { dir: "auto" }, x.notes[i])]).filter(Boolean);
  return h("details", { class: `record t-${x.track}` }, h("summary", {}, h("strong", {}, t.name), h("span", {}, nice(x.date))),
    notes.length ? h("dl", {}, notes) : h("p", {}, "No notes were taken."), h("a", { href: "#meeting/" + x.id }, "Open and edit"));
}

/* ---------- agendas ---------- */
function agendasView() {
  const block = t => h("section", { class: "t-" + t }, h("h2", {}, TRACKS[t].name), h("p", { class: "sub" }, TRACKS[t].purpose),
    h("div", { class: "shelf" }, [...milestones(t), MEETINGS[t + "-w"]].map(m => h("details", { class: "plan t-" + t },
      h("summary", {}, h("strong", {}, m.name), h("span", {}, m.day ? `About day ${m.day}` : "Between key meetings"), h("div", { class: "mini", "aria-label": `${m.total} minutes` }, m.segs.map(g => h("i", { css: { "--m": g.m } })), h("em", {}, `${m.total} min`))),
      h("p", {}, m.goal), h("ol", {}, m.segs.map(g => h("li", {}, h("b", {}, g.t), h("span", {}, `${g.m} min`), h("ul", {}, g.p.map(q => h("li", {}, q))))))))),
    t !== "person" && past(t).length ? [h("h3", {}, "Your notes"), past(t).reverse().map(record)] : null);
  return [h("h1", {}, "Agendas"), h("p", { class: "sub" }, "Every meeting in the plan. Bar widths show how the time is split."), ["manager", "person", "team"].map(block)];
}

/* ---------- running a meeting ---------- */
const clock = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
function meetingView(id) {
  const x = S.sessions.find(q => q.id === id); if (!x) return null;
  const t = MEETINGS[x.tpl], p = x.pid && person(x.pid), starts = []; t.segs.reduce((a, g) => (starts.push(a), a + g.m), 0);
  const spent = () => x.spent + (x.startedAt ? (Date.now() - x.startedAt) / 1000 : 0);
  const panel = h("section", { class: "panel" }), time = h("span", { class: "clock", role: "timer" }), hint = h("p", { class: "hint", role: "status" });
  const line = h("div", { class: "nowline", "aria-hidden": "true" });
  const toggle = h("button", { class: "btn", onclick: () => { if (x.startedAt) { x.spent = spent(); x.startedAt = null; } else x.startedAt = Date.now(); save(); touch(); paint(); } });
  const strip = agendaBlocks(t, i => { x.seg = i; save(true); draw(); }, Math.max(5, Math.min(12, 460 / t.total)));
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
  function draw() {
    lis.forEach((li, i) => { li.firstChild.setAttribute("aria-current", i === x.seg ? "step" : "false"); li.classList.toggle("noted", !!x.notes[i]?.trim()); });
    const g = t.segs[x.seg], bank = h("p", { class: "bank", "aria-live": "polite" });
    const note = h("textarea", { rows: 7, dir: "auto", "aria-label": `Notes on ${g.t}`, placeholder: "Notes", value: x.notes[x.seg] || "", oninput: e => { x.notes[x.seg] = e.target.value; lis[x.seg].classList.toggle("noted", !!e.target.value.trim()); save(true); } });
    panel.replaceChildren(...[h("h2", {}, g.t),
      h("ul", { class: "asks" }, g.p.map((q, i) => { const key = `${x.seg}.${i}`; return h("li", {}, h("label", {}, h("input", { type: "checkbox", checked: !!x.ticks[key], onchange: e => { x.ticks[key] = e.target.checked; save(true); } }), h("span", {}, q))); })),
      g.bank && h("div", {}, bank, h("button", { class: "btn small quiet", onclick: () => { const rest = BANK.filter(q => q !== bank.textContent); bank.textContent = rest[Math.floor(Math.random() * rest.length)]; } }, "Suggest a question")),
      g.tip && h("p", { class: "advice" }, g.tip), note,
      h("div", { class: "row between" }, h("button", { class: "btn quiet", disabled: x.seg === 0, onclick: () => { x.seg--; save(true); draw(); } }, "Back"),
        x.seg < t.segs.length - 1 ? h("button", { class: "btn quiet", onclick: () => { x.seg++; save(true); draw(); } }, `Next: ${t.segs[x.seg + 1].t}`) : null)].filter(Boolean));
    paint();
  }
  const name = who(x), mine = S.promises.filter(q => q.who === name && (!q.done || q.sid === x.id));
  const finish = x.done
    ? h("a", { class: "btn", href: x.pid ? "#person/" + x.pid : "#agendas" }, "Done editing")
    : h("button", { class: "btn", onclick: () => { if (x.startedAt) x.spent = spent(); x.startedAt = null; x.done = true; x.date = today(); delete S.dates[trackKey(x.track, x.pid)]; save(); go(x.pid ? "person/" + x.pid : "today"); toast("Meeting finished and saved"); } }, "Finish meeting");
  if (!x.done) tick = setInterval(paint, 1000);
  const out = [h("div", { class: "head" }, h("div", {}, h("h1", { dir: "auto" }, name), h("p", { class: "sub" }, `${t.name}. ${t.goal}`)),
      !x.done && h("div", { class: "row" }, time, toggle)),
    p && p.kind && p.kind !== "none" && h("p", { class: "advice" }, SITUATIONS[p.kind][1]), hint,
    h("div", { class: "run" }, strip, panel),
    h("section", { class: "after" }, h("h2", {}, "Promises"), mine.length ? h("ul", { class: "list" }, mine.map(q => promiseRow(q, false))) : h("p", { class: "sub" }, "Write down who will do what before you leave the room."), promiseForm(name, x.id, refresh)),
    h("div", { class: "row end" }, h("button", { class: "btn quiet", onclick: () => dialog("Delete this meeting?", h("p", {}, "Its notes are deleted for good. Promises stay on your list."), { label: "Delete meeting", danger: true, submit: close => { S.sessions = S.sessions.filter(q => q !== x); save(); close(); go("today"); toast("Meeting deleted"); } }) }, "Delete"), finish)];
  requestAnimationFrame(draw); draw();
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
    h("section", { class: "narrow" }, h("h2", {}, "Privacy"),
      h("p", {}, "Anyone can open this website, but they only ever see an empty notebook of their own. Your notes stay in this browser, encrypted with your passphrase. The app has no server, no accounts and no keys."),
      field("Lock after", opt("autolock", [[5, "5 minutes without activity"], [15, "15 minutes without activity"], [60, "1 hour without activity"]], true), "During a running meeting it waits two hours."),
      h("button", { class: "btn quiet", onclick: changePass }, "Change passphrase")),
    h("section", { class: "narrow" }, h("h2", {}, "Backup"),
      h("p", {}, "Clearing your browser data deletes the notebook. Save a backup regularly, and use it to move to another device. The file is encrypted with your passphrase."),
      h("div", { class: "row" }, h("button", { class: "btn", onclick: backup }, "Save a backup"), h("button", { class: "btn quiet", onclick: restoreDialog }, "Restore a backup"))),
    h("section", { class: "narrow" }, h("h2", {}, "Start again"), h("button", { class: "btn danger", onclick: eraseDialog }, "Erase notebook"))];
}
async function backup() {
  await save();
  const url = URL.createObjectURL(new Blob([vault.raw()], { type: "application/json" }));
  h("a", { href: url, download: `first-ninety-backup-${today()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000); toast("Backup saved");
}
function changePass() {
  const old = pass("current-password"), a = pass("new-password", { minlength: 10 }), b = pass("new-password"), err = h("p", { class: "error", role: "alert" });
  dialog("Change passphrase", [field("Current passphrase", old), field("New passphrase", a, "At least 10 characters. Older backups keep the old passphrase."), field("Repeat the new passphrase", b), err], { label: "Change passphrase", submit: async close => {
    err.textContent = "";
    if (a.value.length < 10) return void (err.textContent = "Use at least 10 characters.");
    if (a.value !== b.value) return void (err.textContent = "The two new passphrases don't match.");
    if (!await vault.verify(old.value)) return void (err.textContent = "The current passphrase is wrong.");
    await vault.create(a.value, S); close(); toast("Passphrase changed");
  } });
}

/* ---------- start ---------- */
if (!globalThis.crypto?.subtle) root.append(h("p", { class: "unsupported" }, "Open this app over https. Browsers only allow encryption on secure pages."));
else gate();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

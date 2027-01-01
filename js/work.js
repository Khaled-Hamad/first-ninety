// The work around the meetings in the first 90 days: dated tasks in five stages, the people to meet
// outside the team, and questions asked of several people so their answers can be compared.
import { h, ic, toast, dialog, field, nice, soft, today, addDays, uid } from "./ui.js?v=28";

export const LINES = { learn: ["Learn the business", "book"], people: ["Build relationships", "people"], expect: ["Settle expectations", "target"], wins: ["Earn early wins", "star"] };
export const STAGES = [
  { id: "pre", name: "Before", title: "Before day one", day: 0, aim: "Arrive rested, with some background and good questions. The role itself becomes clear from day one.", exit: "You can say what the company does, introduce yourself in two minutes, and you know where to be on day one." },
  { id: "w1", name: "Week 1", title: "Week 1", day: 7, aim: "Find out what the role is, who reports to you and what success means here.", exit: "You know your responsibilities, who you report to and who reports to you. You have met them, and you know the top priorities and what you may decide alone." },
  { id: "d30", name: "Day 30", title: "Weeks 2 to 4", day: 30, aim: "Understand how the work really gets done before you change any of it.", exit: "You can name the team's main strength and main risk, and your manager agrees with both." },
  { id: "d60", name: "Day 60", title: "Days 31 to 60", day: 60, aim: "Fix one or two problems that people actually asked you to fix.", exit: "At least one early win is visible to the team and to someone outside it." },
  { id: "d90", name: "Day 90", title: "Days 61 to 90", day: 90, aim: "Turn what you learned into a direction the team helped shape.", exit: "The team has agreed goals with owners, and your manager has told you how you are doing." }];
// id, stage, line, due on day, wording, and the tick it had in the older checklists.
// The role, the team and the reporting lines are only known from the first day, so nothing before it may depend on them.
const TASKS = [
  ["a0", "pre", "expect", 0, "Confirm your start time, where to go and what to bring"],
  ["a1", "pre", "learn", 0, "Read up on the company: its results, products, customers and recent news", "before1"],
  ["a4", "pre", "people", 0, "Prepare a short introduction and practice it aloud", "before3"],
  ["a7", "pre", "wins", 0, "Choose what you will stop doing from your last role"],
  ["a8", "pre", "wins", 0, "Finish your old job well, and take no confidential files", "before4"],
  ["a9", "pre", "wins", 0, "Rest for a few days", "before5"],
  ["b7", "w1", "expect", 1, "Book the first 60 minutes with your manager", "week10"],
  ["r1", "w1", "expect", 1, "Find out your responsibilities, who you report to and who reports to you"],
  ["a2", "w1", "learn", 1, "Ask your manager for an org chart, current goals, onboarding material and recent team reports", "before2"],
  ["a6", "w1", "expect", 2, "Get your title, reporting line and terms confirmed in writing", "before0"],
  ["b8", "w1", "people", 2, "Book a first 1:1 with every direct report, and send the invitations", "week11"],
  ["b1", "w1", "learn", 2, "Get access to every system, dashboard and shared folder you need"],
  ["b9", "w1", "people", 3, "Hold the first team meeting", "week13"],
  ["b5", "w1", "expect", 3, "Agree what success looks like with your manager, and send it back in writing", "week15"],
  ["a3", "w1", "people", 4, "Ask who the key people are outside your team, and request introductions"],
  ["a5", "w1", "expect", 4, "Write down three assumptions about the role that you want to test"],
  ["b2", "w1", "learn", 5, "Learn the numbers your team is measured on, and where each one comes from"],
  ["b3", "w1", "people", 5, "Find a peer manager who can explain how things work here"],
  ["b6", "w1", "expect", 5, "Clarify what you can approve alone: spending, hiring, leave and priorities"],
  ["b10", "w1", "expect", 5, "Set up the recurring meetings", "week14"],
  ["b4", "w1", "people", 7, "List the people your team depends on, and book the first five"],
  ["b11", "w1", "wins", 7, "Start a list of small problems people mention more than once"],
  ["b12", "w1", "wins", 7, "Review your promises before the week ends", "week16"],
  ["c1", "d30", "learn", 14, "Follow one piece of work from request to delivery"],
  ["c2", "d30", "learn", 18, "Sit with a customer, or listen to real customer contact"],
  ["c3", "d30", "learn", 21, "Review the budget, open roles, contracts and planned leave"],
  ["c4", "d30", "people", 25, "Finish first conversations with peers and partner teams"],
  ["c5", "d30", "people", 28, "Work out how decisions get made: in the meeting, or before it"],
  ["c6", "d30", "expect", 30, "Compare your findings with your manager's view and settle the differences"],
  ["c7", "d30", "wins", 30, "Choose one or two early wins that matter to the team and to your manager"],
  ["d1", "d60", "learn", 40, "Check whether the team's measures reward the right behavior"],
  ["d2", "d60", "people", 45, "Go back to key partners with one thing you improved for them"],
  ["d3", "d60", "expect", 45, "Agree with your manager what the team will stop or postpone"],
  ["d5", "d60", "wins", 50, "Deliver the first early win and credit the people who did it"],
  ["d4", "d60", "expect", 60, "Ask your manager what you should do more of, and less of"],
  ["d6", "d60", "wins", 60, "Record the before and after, with a number where you can"],
  ["e1", "d90", "learn", 70, "Write a one-page view: where the team is, where it should go, and why"],
  ["e2", "d90", "people", 75, "Test that view with two peers before you present it"],
  ["e3", "d90", "expect", 80, "Agree three to five team goals, with owners and measures"],
  ["e5", "d90", "wins", 85, "Make one improvement permanent: document it and give it an owner"],
  ["e4", "d90", "expect", 90, "Review your first 90 days with your manager, and agree your own development goal"],
  ["e6", "d90", "wins", 90, "Plan the next 90 days while the lessons are fresh"]
].map(([id, stage, line, day, text, was]) => ({ id, stage, line, day, text, was }));
// Starting tasks that have moved: where they were, and their wording if that changed. An edit saved back then repeats
// both, so what it repeats is not a choice and gives way to the new place. Edits made since carry "at".
const MOVED = { a2: ["pre", 0], a3: ["pre", 0], a5: ["pre", 0], a6: ["pre", 0, "Confirm your title, reporting line and terms in writing, plus your start time and equipment"], b8: ["w1", 1] };
function changes(id, v) {
  const m = MOVED[id]; if (!v || !m || v.at) return v; const o = { ...v };
  if (o.stage === m[0] && o.day === m[1]) { delete o.stage; delete o.day; } if (o.text === m[2]) delete o.text;
  return o;
}
const QUESTIONS = [
  ["How we got here", ["How has the team performed over the last two years, and who says so?", "Which past change failed, and what do people think caused it?", "What is the team proud of that I must not break?"]],
  ["Where we are now", ["What does the team spend its time on that nobody would miss?", "Who do people go to when something is urgent, whatever the org chart says?", "Which risk does everyone know about but nobody raises?", "What do our customers complain about most?", "Which people or skills would hurt us most to lose?"]],
  ["Where we could go", ["What will the business need from this team in a year that it cannot do today?", "What gets in the way: skills, tools, people, process or priorities?", "If we could fix only one thing this year, what would people choose?"]]];
const ROLES = ["Peer manager", "HR partner", "Finance partner", "Internal customer", "Partner team lead", "Previous manager", "Senior leader"];
const STATUS = { meet: "To meet", booked: "Booked", met: "Met" };

export function workKit(ctx) {
  const { page, sec, none, pill, btn, face } = ctx, S = () => ctx.S();
  const work = () => S().work ||= {}, keys = () => S().keys ||= [], learn = () => S().learn ||= {}, mine = () => S().asks ||= [];
  const keep = () => { ctx.save(); ctx.refresh(); };
  // A task is its starting wording plus whatever was changed. Only the changes are stored.
  const tasks = () => { const w = work(); return [...TASKS.map(t => ({ ...t, done: !!(t.was && S().checks[t.was]) || t.id === "r1" && ctx.role.done(), ...changes(t.id, w[t.id]) })), ...Object.entries(w).filter(([, v]) => v.own).map(([id, v]) => ({ ...v, id }))].filter(t => !t.gone).sort((a, b) => a.day - b.day); };
  const set = (id, v) => { work()[id] = { ...work()[id], ...v }; };
  const due = t => t.day < 1 ? addDays(ctx.dateOf(1), -1) : ctx.workday(ctx.dateOf(t.day));
  const stageNow = () => { const d = ctx.day(); return d < 1 ? "pre" : (STAGES.find(s => s.day >= d) || STAGES.at(-1)).id; };
  let picked = null;

  /* ---- the tasks, on the 90-day plan ---- */
  function taskRow(t) {
    const on = due(t), late = !t.done && on < today();
    return h("li", { class: t.done ? "is-done" : "" }, h("label", {}, h("input", { type: "checkbox", checked: t.done, onchange: e => { set(t.id, { done: e.target.checked }); keep(); } }),
      h("span", {}, h("span", { class: "wt", dir: "auto" }, t.text), !t.done && h("span", { class: "wd" + (late ? " late" : "") }, late ? `Was due ${soft(on)}` : on === today() ? "Due today" : `By ${soft(on)}`), t.note && h("span", { class: "wd", dir: "auto" }, t.note))),
      t.id === "r1" && h("a", { class: "btn small", href: "#role" }, "Open"),
      h("button", { type: "button", class: "icon-btn", "aria-label": `Edit: ${t.text}`, title: "Edit", onclick: () => taskDialog(t) }, ic("edit")));
  }
  function taskDialog(t, stage, line) {
    const text = h("input", { type: "text", required: true, maxlength: 300, dir: "auto", value: t?.text || "" }), note = h("textarea", { rows: 3, dir: "auto", value: t?.note || "" });
    const ln = h("select", {}, Object.entries(LINES).map(([k, [l]]) => h("option", { value: k, selected: k === (t?.line || line) }, l))), first = t ? due(t) : ctx.workday(ctx.dateOf(Math.max(1, STAGES.find(s => s.id === stage).day))), on = h("input", { type: "date", required: true, value: stage === "pre" && !t ? due({ day: 0 }) : first });
    const drop = t && h("button", { type: "button", class: "link-btn danger-text", onclick: e => { set(t.id, { gone: true }); keep(); e.target.closest("dialog").querySelector("[aria-label=Close]").click(); toast("Task removed", () => { set(t.id, { gone: false }); keep(); }); } }, "Remove this task");
    dialog(t ? "Edit task" : "Add a task", [field("Task", text), h("div", { class: "fgrid" }, field("Due", on), field("Kind of work", ln)), field("Notes", note), drop].filter(Boolean), { label: t ? "Save changes" : "Add task", submit: close => {
      if (!text.value.trim() || !on.value) return;
      // A date that wasn't touched stays tied to Day 1. A new one moves the task to the stage it falls in.
      const v = { text: text.value.trim(), note: note.value.trim(), line: ln.value }, day = t && on.value === first ? t.day : Math.max(0, ctx.dayOf(on.value));
      const st = t && day === t.day ? t.stage : day < 1 ? "pre" : (STAGES.find(s => s.day >= day) || STAGES.at(-1)).id;
      set(t?.id || "own-" + uid(), { ...v, day, stage: st, at: 2, ...(t ? {} : { own: true, done: false }) }); close(); picked = st; keep(); toast(t ? "Changes saved" : "Task added");
    } });
  }
  async function copy() {
    const all = tasks(), out = [`My first 90 days, starting ${nice(ctx.dateOf(1))}`]; STAGES.forEach(s => { out.push("", `${s.title}: ${s.aim}`); all.filter(t => t.stage === s.id).forEach(t => out.push(`${t.done ? "[x]" : "[ ]"} ${t.text}`)); });
    try { await navigator.clipboard.writeText(out.join("\n")); toast("Plan copied, without your notes"); } catch { toast("Copying was blocked. Try again."); }
  }
  function section() {
    const all = tasks(), now = stageNow(), id = picked || now, s = STAGES.find(x => x.id === id), l = all.filter(t => t.stage === id), done = l.filter(t => t.done).length, there = !!work()["x-" + id]?.done;
    return h("section", { class: "card work" }, h("header", { class: "sec-head" }, h("h3", {}, ic("list"), "Your work plan"), h("span", { class: "muted small" }, `${all.filter(t => t.done).length} of ${all.length} done`)),
      h("div", { class: "seg-ctl", role: "group", "aria-label": "Stage" }, STAGES.map(x => { const left = all.filter(t => t.stage === x.id && !t.done).length; return h("button", { type: "button", class: "seg-btn" + (x.id === id ? " on" : ""), "aria-pressed": String(x.id === id), title: left ? `${left} to do` : "All done", onclick: () => { picked = x.id === now ? null : x.id; ctx.refresh(); } }, x.name, x.id === now && h("i", { class: "here", "aria-label": "You are here" })); })),
      h("p", { class: "aim" }, h("b", {}, `${s.title}. `), s.aim),
      h("div", { class: "lines" }, Object.entries(LINES).map(([k, [name, icon]]) => { const x = l.filter(t => t.line === k); return x.length ? h("div", {}, h("h4", {}, ic(icon), name), h("ul", { class: "nb-list checks" }, x.map(taskRow))) : null; })),
      h("div", { class: "btn-row" }, btn("Add a task", () => taskDialog(null, id, "learn"), "small", "plus"), btn("Copy to share", copy, "small", "copy")),
      h("label", { class: "exit" + (there ? " there" : "") }, h("input", { type: "checkbox", checked: there, onchange: e => { set("x-" + id, { done: e.target.checked }); keep(); } }), h("span", {}, h("b", {}, there ? "You're ready to move on. " : "Ready to move on when: "), s.exit, done < l.length && there ? ` ${l.length - done} ${l.length - done === 1 ? "task is" : "tasks are"} still open.` : "")));
  }
  // For Today: what is late or due now. Once the job has started, what was left from before it stays on the plan only.
  const waiting = () => tasks().filter(t => !t.done && due(t) <= today() && (t.stage !== "pre" || ctx.day() < 1) && !(t.id === "r1" && ctx.role.info().ask)).map(t => ({ id: t.id, text: t.text, late: due(t) < today(), when: soft(due(t)), kind: LINES[t.line]?.[0] || "" }));
  const tick = id => { set(id, { done: true }); ctx.save(); return () => { set(id, { done: false }); ctx.save(); }; };

  // For Today, until the first day: what is left of the stage before it.
  const before = () => { const l = tasks().filter(t => t.stage === "pre"); return { total: l.length, done: l.filter(t => t.done).length, list: l.filter(t => !t.done).map(t => ({ id: t.id, text: t.text, late: due(t) < today(), when: soft(due(t)), kind: LINES[t.line]?.[0] || "" })) }; };

  /* ---- key people outside the team ---- */
  const key = id => keys().find(k => k.id === id);
  function keyDialog(k) {
    const v = (x, o = {}) => h("input", { type: "text", dir: "auto", autocomplete: "off", maxlength: 120, value: k?.[x] || "", ...o }), name = v("name"), role = v("role"), email = v("email", { type: "email" }), err = h("p", { class: "error", role: "alert" });
    const drop = k && h("button", { type: "button", class: "link-btn danger-text", onclick: e => { const i = keys().indexOf(k); keys().splice(i, 1); keep(); e.target.closest("dialog").querySelector("[aria-label=Close]").click(); toast(`${k.name || k.role} removed`, () => { keys().splice(i, 0, k); keep(); }); } }, "Remove this person");
    const chips = !k && h("div", { class: "chips", role: "group", "aria-label": "Common roles" }, ROLES.map(r => h("button", { type: "button", class: "btn small", onclick: () => { role.value = r; name.focus(); } }, r)));
    dialog(k ? "Edit person" : "Add a key person", [field("Name", name, k ? "" : "Leave it empty if you only know the role so far."), field("Role or team", role), chips, field("Email", email, "Only used to fill in invitations."), drop, err].filter(Boolean), { label: k ? "Save changes" : "Add person", submit: close => {
      const x = { name: name.value.trim(), role: role.value.trim(), email: email.value.trim() }; if (!x.name && !x.role) return void (err.textContent = "Add a name or a role.");
      if (k) Object.assign(k, x); else keys().push({ id: uid(), ...x, status: "meet", note: "" }); close(); keep(); toast(k ? "Changes saved" : "Person added");
    } });
  }
  function keyRow(k) {
    const label = k.name || k.role, st = h("select", { "aria-label": `Status of ${label}`, onchange: e => { k.status = e.target.value; keep(); } }, Object.entries(STATUS).map(([v, l]) => h("option", { value: v, selected: v === k.status }, l)));
    return h("li", { class: "keyp" }, h("div", { class: "wk-row" }, face({ id: k.id, name: label }), h("div", { class: "wk-txt grow" }, h("span", { class: "wk-name", dir: "auto" }, label), h("span", { class: "wk-sub", dir: "auto" }, [k.name && k.role, k.status !== "met" && k.date && `${nice(k.date)}${k.time ? ` at ${k.time}` : ""}`].filter(Boolean).join(", ") || (k.name ? "Role not added" : "Name not known yet"))),
      st, k.status !== "met" && btn("Schedule", () => ctx.schedule(k), "small", "cal"), h("button", { type: "button", class: "icon-btn", "aria-label": `Edit ${label}`, title: "Edit", onclick: () => keyDialog(k) }, ic("edit"))),
      h("textarea", { rows: 2, dir: "auto", "aria-label": `What you and ${label} need from each other`, placeholder: "What you need from each other", value: k.note || "", onchange: e => { k.note = e.target.value; ctx.save(); } }));
  }
  function keyView() {
    const l = keys(), n = s => l.filter(k => k.status === s).length, order = { booked: 0, meet: 1, met: 2 }, sorted = [...l].sort((a, b) => order[a.status] - order[b.status] || (a.date || "9").localeCompare(b.date || "9"));
    return page("Key people", l.length ? `${n("met")} met, ${n("booked")} booked, ${n("meet")} still to arrange` : "The people outside your team whose support you will need", btn("Add a person", () => keyDialog(), "primary", "plus"),
      h("section", { class: "card" }, l.length ? h("ul", { class: "wk-list" }, sorted.map(keyRow)) : h("div", { class: "empty-state" }, h("p", {}, ctx.day() < 1 ? "Nobody here yet. You can fill this in from your first day, when your manager can tell you who matters most." : "Nobody here yet. Think of peers, partner teams, HR, finance and your internal customers. Ask your manager who else matters. Your direct reports stay in People & 1:1s."), btn("Add a person", () => keyDialog(), "", "plus"))));
  }

  /* ---- one question, several answers ---- */
  const all = () => [...QUESTIONS.flatMap(([, q], g) => q.map((text, i) => ({ id: `q${g}-${i}`, text, g }))), ...mine().map(a => ({ ...a, own: true }))];
  const answers = id => learn()[id]?.answers || [];
  function question(q) {
    const got = answers(q.id), who = h("input", { type: "text", list: "asked", placeholder: "Who said it", "aria-label": `Who answered: ${q.text}`, dir: "auto", maxlength: 80, autocomplete: "off" }), said = h("textarea", { rows: 2, placeholder: "What you heard", "aria-label": `What you heard: ${q.text}`, dir: "auto", required: true });
    return h("details", { class: "nb-more lq", open: opened.has(q.id), ontoggle: e => e.target.open ? opened.add(q.id) : opened.delete(q.id) }, h("summary", {}, h("strong", { dir: "auto" }, q.text), h("span", {}, got.length ? `${got.length} ${got.length === 1 ? "answer" : "answers"}` : "")),
      got.length ? h("ul", { class: "heard" }, got.map(a => h("li", {}, h("div", {}, h("b", { dir: "auto" }, a.who || "Someone"), h("p", { dir: "auto" }, a.text)), h("button", { type: "button", class: "icon-btn", "aria-label": `Edit the answer from ${a.who || "someone"}`, title: "Edit", onclick: () => answerDialog(q, a) }, ic("edit"))))) : null,
      h("form", { class: "say-form", onsubmit: e => { e.preventDefault(); if (!said.value.trim()) return; (learn()[q.id] ||= { answers: [] }).answers.push({ id: uid(), who: who.value.trim(), text: said.value.trim() }); opened.add(q.id); keep(); toast("Answer saved"); } }, who, said, h("button", { class: "btn small" }, ic("plus"), "Add answer")),
      q.own && h("button", { type: "button", class: "link-btn small danger-text", onclick: () => { const i = mine().findIndex(x => x.id === q.id), old = mine()[i], was = learn()[q.id]; mine().splice(i, 1); delete learn()[q.id]; keep(); toast("Question removed", () => { mine().splice(i, 0, old); if (was) learn()[q.id] = was; keep(); }); } }, "Remove this question"));
  }
  const opened = new Set();
  function answerDialog(q, a) {
    const who = h("input", { type: "text", dir: "auto", maxlength: 80, value: a.who }), text = h("textarea", { rows: 5, dir: "auto", required: true, value: a.text });
    const drop = h("button", { type: "button", class: "link-btn danger-text", onclick: e => { const l = learn()[q.id].answers, i = l.indexOf(a); l.splice(i, 1); keep(); e.target.closest("dialog").querySelector("[aria-label=Close]").click(); toast("Answer removed", () => { l.splice(i, 0, a); keep(); }); } }, "Remove this answer");
    dialog("Edit answer", [h("p", { dir: "auto" }, q.text), field("Who said it", who), field("What you heard", text), drop], { label: "Save changes", submit: close => { if (!text.value.trim()) return; a.who = who.value.trim(); a.text = text.value.trim(); close(); keep(); toast("Changes saved"); } });
  }
  function askDialog() {
    const t = h("input", { type: "text", required: true, maxlength: 300, dir: "auto" });
    dialog("Add a question", field("Question", t, "Something you want to ask more than one person."), { label: "Add question", submit: close => { if (!t.value.trim()) return; const id = "own-" + uid(); mine().push({ id, text: t.value.trim() }); opened.add(id); close(); keep(); } });
  }
  function learnView() {
    const qs = all(), n = qs.filter(q => answers(q.id).length).length, names = [...new Set([...ctx.names(), ...keys().map(k => k.name || k.role)].filter(Boolean))];
    return page("What I'm learning", `${n} of ${qs.length} questions answered`, btn("Add a question", askDialog, "", "plus"),
      h("datalist", { id: "asked" }, names.map(x => h("option", { value: x }))), h("p", { class: "lead-in" }, "Ask several people the same question. Where their answers differ is where to look next."),
      QUESTIONS.map(([t], g) => sec(t, "chat", null, qs.filter(q => q.g === g).map(question))), mine().length ? sec("Your own questions", "chat", null, qs.filter(q => q.own).map(question)) : null);
  }
  return { section, waiting, before, tick, keyView, learnView, key, keys };
}

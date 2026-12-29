// Prepare: checklists, working notes, agreements, themes, the 90-day plan and ready-to-send messages.
import { h, ic, toast, dialog, field, parse, addDays, today, nice, soft, uid } from "./ui.js?v=12";
import * as D from "./prep-data.js?v=12";
import { MEETINGS } from "./plan.js?v=12";

export const emptyPrep = () => ({ me: { first: "", full: "", role: "", team: "", mgrName: "", mgrEmail: "" }, mgr: {}, team: {}, intro: "", cover: {}, about: {}, wwm: {}, agreements: D.AGREEMENTS.map(a => ({ id: a.id, label: a.label, agreed: "", owner: "", by: "" })), themes: [], playback: {}, plan: {}, steps: [], d5: {}, sent: {}, withQs: true, topics: {} });
const filled = v => !!String(v ?? "").trim();
const line = v => String(v ?? "").split(/\n+/).map(x => x.trim()).filter(Boolean).join("; ");
const first = n => String(n || "").trim().split(/\s+/)[0] || "";
const long = d => parse(d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export function prepKit(ctx) {
  const { S, save, refresh, go } = ctx, P = () => S().prep;
  const text = (o, k, label, opt = {}) => {
    const el = h(opt.area ? "textarea" : "input", { type: opt.area ? null : opt.type || "text", rows: opt.area, dir: opt.type ? null : "auto", autocomplete: "off", value: o[k] || "", placeholder: opt.ph, "aria-label": opt.bare ? label : null, oninput: e => { o[k] = e.target.value; save(true); opt.after?.(); } });
    return opt.bare ? el : field(label, el, opt.hint);
  };
  const tick = (map, items, extra) => h("ul", { class: "nb-list checks" }, items.map(it => h("li", {}, h("label", {}, h("input", { type: "checkbox", checked: !!map[it.id], onchange: e => { map[it.id] = e.target.checked; save(); } }), h("span", { dir: "auto" }, it.text)),
    it.go && h("a", { class: "link-btn small", href: "#" + it.go }, it.goLabel || "Open"), it.own && h("button", { type: "button", class: "icon-btn del", "aria-label": `Remove step: ${it.text}`, onclick: () => extra(it) }, ic("trash")))));
  const count = (map, items) => `${items.filter(i => map[i.id]).length} of ${items.length} done`;
  const part = (title, note, ...body) => { const tally = /^\d+ of \d+ done$/.test(note || ""); return h("section", { class: "card" }, h("header", { class: "sec-head" }, h("h3", {}, title), tally && h("span", { class: "muted small" }, note)), note && !tally && h("p", { class: "sec-help" }, note), body); };
  const copy = async (t, what) => { try { await navigator.clipboard.writeText(t); toast(what + " copied"); } catch { toast("Couldn't copy. Select the text instead."); } };
  const button = (label, fn, quiet = true) => h("button", { type: "button", class: "btn small" + (quiet ? "" : " primary"), onclick: fn }, label);

  /* ---- topics saved for a next meeting ---- */
  function topics(key) {
    const list = P().topics[key] ||= [], input = h("input", { type: "text", placeholder: "Add a topic for next time", "aria-label": "Add a topic for next time", dir: "auto", maxlength: 300 });
    return h("div", { class: "topics" }, list.length ? h("ul", { class: "nb-list checks" }, list.map(t => h("li", {}, h("label", {}, h("input", { type: "checkbox", checked: t.done, onchange: e => { t.done = e.target.checked; save(); } }), h("span", { dir: "auto" }, t.text)),
      h("button", { type: "button", class: "icon-btn del", "aria-label": `Remove topic: ${t.text}`, onclick: () => { const at = list.indexOf(t); list.splice(at, 1); save(); refresh(); toast("Topic removed", () => { list.splice(at, 0, t); save(); refresh(); }); } }, ic("trash"))))) : null,
      h("form", { class: "own", onsubmit: e => { e.preventDefault(); if (!input.value.trim()) return; list.push({ id: uid(), text: input.value.trim(), done: false }); save(); refresh(); } }, input, h("button", { class: "btn" }, "Add topic")));
  }

  /* ---- messages ---- */
  const blank = (v, label) => filled(v) ? String(v).trim() : `\u0001${label}\u0002`;
  const plain = t => t.replace(/\u0001([^\u0002]*)\u0002/g, "[$1]");
  const rich = t => t.split(/(\u0001[^\u0002]*\u0002)/).filter(Boolean).map(x => x[0] === "\u0001" ? h("mark", {}, "[" + x.slice(1, -1) + "]") : x);
  function message(id, person) {
    const p = P(), me = p.me, sign = `\n\nBest regards,\n${blank(me.first, "your first name")}`, hi = n => `Hi ${blank(first(n), "first name")},\n\n`;
    if (id === "d1") {
      const s = S().sessions.find(x => x.tpl === "manager-1" && !x.done), qs = p.withQs && s ? Object.keys(s.picked || {}).map(k => ctx.question(s, k)).filter(Boolean) : [];
      return { to: me.mgrEmail, subject: "Agenda for our first 1:1", body: hi(me.mgrName) + "Thank you for making time for our first 1:1. Here is what I would like to cover. Please add anything you want to discuss.\n\n" + D.D1_ITEMS.map((x, i) => `${i + 1}. ${x}`).join("\n") + (qs.length ? "\n\nA few questions I would like to explore:\n" + qs.map(q => "- " + q).join("\n") : "") + "\n\nI will bring a first draft of my 30/60/90-day plan for us to shape together." + sign };
    }
    if (id === "d2") {
      const a = k => line(p.agreements.find(x => x.id === k)?.agreed), by = p.agreements.find(x => x.id === "checkin")?.by, std = D.AGREEMENTS.map(x => x.id);
      return { to: me.mgrEmail, subject: "Recap of our first 1:1 and next steps", body: hi(me.mgrName) + "Thank you for your time today. Here is my summary so that we are aligned:\n\n" + [
        `Success at 90 days: ${blank(a("success"), "what we agreed")}`, `My top three priorities: ${blank(a("priorities"), "priorities")}`, `How often we meet: ${blank(a("cadence"), "1:1 cadence")}`, `Updates: ${blank(a("update"), "update format")}`, `Decisions and escalation: ${blank([a("decide"), a("escalate")].filter(Boolean).join("; "), "decisions and escalation")}`, `People I will meet this month: ${blank(a("people"), "names")}`, `Next check-in on my plan: ${blank(a("checkin") || (by && long(by)), "date")}`,
        ...p.agreements.filter(x => !std.includes(x.id) && filled(x.agreed)).map(x => `${line(x.label) || "Also agreed"}: ${line(x.agreed)}`)].map(x => "- " + x).join("\n") + "\n\nPlease let me know if I have missed or misread anything." + sign };
    }
    if (id === "d3") return { to: S().people.filter(x => !x.gone).map(x => x.email).filter(filled).join("; "), subject: "Hello from your new manager", body: `Hi team,\n\nI am delighted to be joining you as ${blank(me.role, "role title")}. Over the next two weeks I would like to meet each of you 1:1 for 45 minutes, mainly to listen. I want to understand your work, what is going well, what gets in your way and what you need from me.\n\nIf you have a few minutes beforehand, please think about these five questions. Notes are welcome but not required.\n\n` + D.TEAM_QGROUPS[0].qs.map((q, i) => `${i + 1}. ${q}`).join("\n") + "\n\nYou will see an invitation from me shortly. I am looking forward to getting to know you." + sign };
    if (id === "d4") return { to: person?.email, subject: "Getting to know each other: our first 1:1", body: hi(person?.name) + "I would like to use this time to get to know you and to understand your work: what is going well, what gets in your way and what you need from me. There is nothing to prepare beyond the five questions in my introduction note, and notes are optional. If this time does not suit you, please suggest another." + sign };
    const d = p.d5, why = String(d.reason || "").trim().replace(/[.\s]+$/, "");
    return { to: d.buddyEmail, subject: `Would you be ${blank(first(d.joiner), "new joiner")}'s onboarding buddy?`, body: hi(d.buddy) + `${blank(d.joiner, "New joiner")} joins us on ${blank(d.date && long(d.date), "date")} as ${blank(d.role, "role title")}. I would like you to be their onboarding buddy, because ${blank(why, "your reason")}.\n\nThe role covers their first 90 days and involves:\n\n- A regular 1:1 with them throughout those 90 days.\n- Helping them find their way around the office, our tools and how work gets done here.\n- Being their first point of contact for questions, so they always know where to turn.\n\nI expect it to take about ${blank(d.time, "time")} a week at the start, and less once they settle in. I will protect that time, and we will add the role to your goals as a development activity.\n\nWould you be happy to take this on?` + sign };
  }
  function messagesView(id = "d1", pid) {
    const t = D.TEMPLATES.find(x => x.id === id) || D.TEMPLATES[0], people = S().people.filter(x => !x.gone), who = people.find(x => x.id === pid) || (id === "d4" ? people[0] : null), me = P().me;
    const out = h("section", { class: "card mail" });
    const draw = () => {
      const m = message(t.id, who), mailto = `mailto:${String(m.to || "").split(/[;,]/).map(x => encodeURIComponent(x.trim()).replace(/%40/g, "@")).filter(Boolean).join(",")}?subject=${encodeURIComponent(plain(m.subject))}&body=${encodeURIComponent(plain(m.body).replace(/\n/g, "\r\n"))}`;
      const left = (m.subject + m.body).split("\u0001").length - 1, sent = P().sent[t.id];
      out.replaceChildren(h("dl", { class: "mail-head" }, h("div", {}, h("dt", {}, "To"), h("dd", {}, m.to || "No address yet")), h("div", {}, h("dt", {}, "Subject"), h("dd", {}, rich(m.subject)))), h("div", { class: "mail-body" }, rich(m.body)),
        h("p", { class: left ? "late small" : "sec-help" }, left ? `${left} highlighted ${left === 1 ? "blank" : "blanks"} to fill before you send it.` : "Nothing left to fill in."),
        h("div", { class: "btn-row" }, button("Copy message", () => copy(plain(m.body), "Message"), false), button("Copy subject", () => copy(plain(m.subject), "Subject")), h("a", { class: "btn small", href: mailto }, "Open in email"),
          button(sent ? `Sent ${soft(sent)}. Undo` : "Mark as sent", () => { sent ? delete P().sent[t.id] : P().sent[t.id] = today(); save(); draw(); })));
    };
    const f = (o, k, l, opt) => text(o, k, l, { ...opt, after: draw });
    const fields = { d1: [f(me, "first", "Your first name"), f(me, "mgrName", "Your manager's name"), f(me, "mgrEmail", "Your manager's email", { type: "email" }), h("label", { class: "check" }, h("input", { type: "checkbox", checked: P().withQs, onchange: e => { P().withQs = e.target.checked; save(); draw(); } }), h("span", {}, "Include the questions I picked"))],
      d2: [h("p", { class: "sec-help" }, "Filled in from the ", h("a", { href: "#prepare/manager" }, "agreements with your manager"), ".")],
      d3: [f(me, "first", "Your first name"), f(me, "role", "Your role title"), h("p", { class: "sec-help" }, "It goes to every person who has an email address under People.")],
      d4: [people.length ? field("Person", h("select", { onchange: e => go("prepare/messages/d4/" + e.target.value) }, people.map(x => h("option", { value: x.id, selected: x === who }, x.name)))) : h("p", { class: "sec-help" }, h("a", { href: "#people" }, "Add the people who report to you"), " to fill this in.")],
      d5: [f(P().d5, "buddy", "Buddy's name"), f(P().d5, "buddyEmail", "Buddy's email", { type: "email" }), f(P().d5, "joiner", "New joiner's name"), f(P().d5, "date", "Their first day", { type: "date" }), f(P().d5, "role", "Their role title"), f(P().d5, "time", "Time a week at the start", { ph: "An hour" }), f(P().d5, "reason", "Why this colleague", { area: 2 })] }[t.id];
    draw();
    return [h("div", { class: "seg-ctl msgs", role: "group", "aria-label": "Message" }, D.TEMPLATES.map(x => h("button", { type: "button", class: "seg-btn" + (x === t ? " on" : ""), "aria-pressed": String(x === t), onclick: () => go("prepare/messages/" + x.id) }, x.title))), h("p", { class: "sec-help" }, t.when), h("div", { class: "two" }, h("section", { class: "card stack" }, fields), out)];
  }

  /* ---- tabs ---- */
  function managerView() {
    const p = P(), words = h("p", { class: "sec-help" }), say = () => { const n = String(p.intro || "").trim().split(/\s+/).filter(Boolean).length; words.textContent = n ? `${n} words, about ${Math.max(1, Math.round(n / 14)) * 6} seconds spoken.` : "Two minutes is roughly 260 to 300 words."; };
    say();
    const row = a => h("li", { class: "agree" }, a.own ? text(a, "label", "Agreement", { bare: true, ph: "What it's about" }) : h("strong", {}, a.label), text(a, "agreed", `What we agreed: ${a.label}`, { bare: true, area: 2, ph: "What we agreed" }), text(a, "owner", "Owner", { bare: true, ph: "Owner" }), h("input", { type: "date", "aria-label": "By when", value: a.by || "", onchange: e => { a.by = e.target.value; save(); } }),
      a.own ? h("button", { type: "button", class: "icon-btn del", "aria-label": "Remove agreement", onclick: () => { const at = p.agreements.indexOf(a); p.agreements.splice(at, 1); save(); refresh(); toast("Agreement removed", () => { p.agreements.splice(at, 0, a); save(); refresh(); }); } }, ic("trash")) : null);
    return [part("Your details", "They fill in your messages.", h("div", { class: "nb-grid" }, text(p.me, "first", "Your first name"), text(p.me, "role", "Your role title"), text(p.me, "mgrName", "Your manager's name"), text(p.me, "mgrEmail", "Your manager's email", { type: "email" }))),
      h("div", { class: "two-col even" }, part("In the week before", count(p.mgr, D.MGR_PREP), tick(p.mgr, D.MGR_PREP)), part("Leave the first meeting with", "Tick each one once you have it written down.", tick(p.mgr, D.MGR_GOALS))),
      part("Your two-minute introduction", null, text(p, "intro", "Your introduction", { bare: true, area: 8, ph: "Who you are, what you did before, what you're good at, and what you want to get right first.", after: say }), words, h("div", { class: "btn-row" }, button("Copy introduction", () => copy(p.intro || "", "Introduction")))),
      part("What your manager may cover", "Your first few meetings usually walk through three areas. Prepare your side of each.", D.MGR_COVER.map(c => h("details", { class: "nb-more" }, h("summary", {}, h("strong", {}, c.title), h("span", {}, filled(p.cover[c.id]) ? "Notes added" : "")), h("h4", {}, "They may share or ask"), h("p", {}, c.share), h("h4", {}, "Have ready"), h("p", {}, c.ready), text(p.cover, c.id, "Your notes", { area: 3 })))),
      part("About you", "A short \"working with me\" summary helps your manager get to know you quickly.", h("div", { class: "nb-grid" }, D.ABOUT.map(a => text(p.about, a.id, a.label, { area: 2, hint: "Example: " + a.ex }))), h("div", { class: "btn-row" }, button("Copy as text", () => copy("Working with me\n\n" + D.ABOUT.map(a => `${a.label}: ${line(p.about[a.id])}`).join("\n"), "Summary")))),
      part("Agreements with your manager", "Fill these in during the meeting or straight after. They write your recap message for you.", h("ul", { class: "nb-list" }, p.agreements.map(row)), h("div", { class: "btn-row" }, button("Add an agreement", () => { p.agreements.push({ id: uid(), label: "", agreed: "", owner: "", by: "", own: true }); save(); refresh(); }), h("a", { class: "btn small", href: "#prepare/messages/d2" }, "Open the recap message"))),
      h("div", { class: "two-col even" }, part("After the meeting", count(p.mgr, D.MGR_AFTER), tick(p.mgr, D.MGR_AFTER)), part("Topics for your next 1:1", "They appear at the top of that meeting.", topics("manager")))];
  }
  function teamView() {
    const p = P();
    const theme = t => h("li", { class: "theme" }, text(t, "theme", "Theme", { bare: true, ph: "Theme" }), text(t, "action", "Action", { bare: true, ph: "What we'll do" }), text(t, "owner", "Owner", { bare: true, ph: "Owner" }), h("input", { type: "date", "aria-label": "Date", value: t.due || "", onchange: e => { t.due = e.target.value; save(); } }), h("label", { class: "check" }, h("input", { type: "checkbox", checked: t.quick, onchange: e => { t.quick = e.target.checked; save(); } }), h("span", {}, "Quick win")),
      h("button", { type: "button", class: "icon-btn del", "aria-label": "Remove theme", onclick: () => { const at = p.themes.indexOf(t); p.themes.splice(at, 1); save(); refresh(); toast("Theme removed", () => { p.themes.splice(at, 0, t); save(); refresh(); }); } }, ic("trash")));
    const playback = () => ["What I heard", ...p.themes.filter(t => filled(t.theme)).map(t => `- ${line(t.theme)}${filled(t.action) ? ": " + line(t.action) : ""}`), "", "What we will keep", p.playback.keep || "", "", "What we will try", p.playback.try || "", "", "What I need from you", p.playback.need || ""].join("\n");
    return [h("div", { class: "two-col even" }, part("Before you meet the team", count(p.team, D.TEAM_PREP), tick(p.team, D.TEAM_PREP)), part("In the first team meeting", "Hold it before the 1:1s, so everyone hears the same message at the same moment.", tick(p.team, D.TEAM_MEETING))),
      part("What the first 1:1 is for", null, h("p", {}, D.FIRST_1ON1)),
      part("Your \"working with me\" page", "Share it at the first team meeting or with your introduction note.", h("div", { class: "nb-grid" }, D.WWM.map(w => text(p.wwm, w.id, w.label, { area: 2, hint: w.ex && "Example: " + w.ex }))), h("div", { class: "btn-row" }, button("Copy as text", () => copy("Working with me\n\n" + D.WWM.map(w => `${w.label}\n${p.wwm[w.id] || ""}`).join("\n\n"), "Page")))),
      part("Turn what you heard into action", "Within a week of the last first 1:1, group what you heard into themes and play it back. Never name who said what.", p.themes.length ? h("ul", { class: "nb-list" }, p.themes.map(theme)) : null, h("div", { class: "btn-row" }, button("Add a theme", () => { p.themes.push({ id: uid(), theme: "", action: "", owner: "", due: "", quick: false }); save(); refresh(); })),
        h("div", { class: "nb-grid" }, text(p.playback, "keep", "What we will keep", { area: 2 }), text(p.playback, "try", "What we will try", { area: 2 }), text(p.playback, "need", "What I need from you", { area: 2 })), h("div", { class: "btn-row" }, button("Copy playback", () => copy(playback(), "Playback"))))];
  }
  const items = ph => D.PLAN_COLS.flatMap(([c]) => [...ph[c].map((t, i) => ({ id: `${ph.id}-${c}-${i}`, col: c, text: t })), ...P().steps.filter(s => s.phase === ph.id && s.col === c).map(s => ({ ...s, own: true }))]);
  function planView() {
    const p = P(), start = S().start, d = ctx.day();
    return [h("p", { class: "sec-help" }, "Draft it before day one and confirm it with your manager in week one."), D.PHASES.map(ph => {
      const all = items(ph), now = ph.id === "pre" ? d < 1 : d - 1 >= ph.from && d - 1 <= ph.to, when = ph.id === "pre" ? `Until ${soft(addDays(start, -1))}` : `${nice(addDays(start, ph.from))} to ${soft(addDays(start, ph.to))}`;
      const col = h("select", { "aria-label": "Where it belongs" }, D.PLAN_COLS.map(c => h("option", { value: c[0] }, c[1]))), input = h("input", { type: "text", placeholder: "Add your own step", "aria-label": `Add a step to ${ph.title}`, dir: "auto", maxlength: 300 });
      return h("section", { class: "card phase" + (now ? " current" : "") }, h("header", { class: "sec-head" }, h("h3", {}, ph.title, now && h("span", { class: "pill info" }, "You are here")), h("span", { class: "muted small" }, count(p.plan, all))), h("p", { class: "sec-help" }, when),
        h("div", { class: "three" }, D.PLAN_COLS.map(([c, l]) => h("div", {}, h("h4", {}, l), tick(p.plan, all.filter(i => i.col === c), it => { const at = p.steps.findIndex(s => s.id === it.id), old = p.steps.splice(at, 1)[0]; save(); refresh(); toast("Step removed", () => { p.steps.splice(at, 0, old); save(); refresh(); }); })))),
        h("form", { class: "own", onsubmit: e => { e.preventDefault(); if (!input.value.trim()) return; p.steps.push({ id: uid(), phase: ph.id, col: col.value, text: input.value.trim() }); save(); refresh(); } }, col, input, h("button", { class: "btn" }, "Add step")));
    }), part("Pitfalls to avoid", null, h("ul", { class: "tight" }, D.PITFALLS.map(t => h("li", {}, t))))];
  }
  function view(rest = []) {
    const tabs = { manager: ["Manager", managerView], team: ["Team", teamView], plan: ["Plan", planView], messages: ["Messages", () => messagesView(rest[1], rest[2])] }, k = tabs[rest[0]] ? rest[0] : "manager";
    return { title: "Prepare", sub: "Checklists, working notes, your 30/60/90-day plan and messages ready to send", body: [h("nav", { class: "tabs", "aria-label": "Prepare" }, Object.entries(tabs).map(([id, t]) => h("a", { class: "tab" + (id === k ? " on" : ""), href: "#prepare/" + id, "aria-current": id === k ? "page" : null }, t[0]))), tabs[k][1]()].flat(Infinity).filter(Boolean) };
  }

  /* ---- on each person's page ---- */
  function personParts(p) {
    for (const k of ["notes", "e1", "bfit", "bsteps"]) p[k] ||= {};
    const joinerItems = D.E1.flatMap(a => [...a.share.map((t, i) => ({ id: `${a.id}-s${i}`, text: t })), ...a.ask.map((t, i) => ({ id: `${a.id}-a${i}`, text: t }))]);
    return [h("details", { class: "card nb-more", open: D.NOTES.some(n => filled(p.notes[n.id])) }, h("summary", {}, h("strong", {}, "What you know about them"), h("span", {}, `${D.NOTES.filter(n => filled(p.notes[n.id])).length} of ${D.NOTES.length} filled in`)), h("div", { class: "nb-grid" }, D.NOTES.map(n => text(p.notes, n.id, n.label, { area: 2 })))),
      p.joiner && h("details", { class: "card nb-more", open: true }, h("summary", {}, h("strong", {}, "First month in the team"), h("span", {}, count(p.e1, joinerItems))), h("p", {}, "Spread these across the first month. Meet at least every two weeks."),
        h("div", { class: "three" }, D.E1.map(a => h("div", {}, h("h4", {}, a.title), h("p", { class: "mini-h" }, "Share"), tick(p.e1, a.share.map((t, i) => ({ id: `${a.id}-s${i}`, text: t }))), h("p", { class: "mini-h" }, "Ask or agree"), tick(p.e1, a.ask.map((t, i) => ({ id: `${a.id}-a${i}`, text: t })))))),
        h("h4", {}, "Onboarding buddy"), h("p", {}, D.E2_TEXT), h("div", { class: "nb-grid" }, text(p, "joinDate", "Their first day", { type: "date" }), text(p, "buddy", "Buddy's name"), text(p, "buddyEmail", "Buddy's email", { type: "email" })),
        h("p", { class: "mini-h" }, "Check the fit"), tick(p.bfit, D.BUDDY_LOOK.map(b => ({ id: b.id, text: `${b.title}: ${b.text}` }))), h("p", { class: "mini-h" }, "After you choose"), tick(p.bsteps, D.BUDDY_STEPS.map(({ id, text }) => ({ id, text }))),
        h("div", { class: "btn-row" }, button("Write the buddy request", () => { Object.assign(P().d5, { joiner: p.name, date: p.joinDate || "", role: p.role || "", buddy: p.buddy || "", buddyEmail: p.buddyEmail || "" }); save(); go("prepare/messages/d5"); })))].filter(Boolean);
  }

  /* ---- calendar file ---- */
  const icsText = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  function invite(n, name, email) {
    const date = h("input", { type: "date", required: true, value: n.date }), time = h("input", { type: "time", required: true, value: "10:00" });
    dialog("Save a calendar invite", [h("p", {}, "This saves a calendar file. Open it to add the meeting. The file isn't encrypted, but it holds only the title, time and names."), field("Date", date), field("Time", time)], { label: "Save invite", submit: close => {
      const at = new Date(`${date.value}T${time.value}`), z = d => d.toISOString().replace(/[-:]|\.\d{3}/g, ""), title = n.track === "person" ? `1:1 with ${name}` : n.track === "manager" ? "1:1 with my manager" : n.tpl.name;
      const fold = l => { const out = []; let cur = "", size = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (size + b > 73) { out.push(cur); cur = " "; size = 1; } cur += c; size += b; } return [...out, cur].join("\r\n"); };
      const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//First Ninety//EN", "METHOD:PUBLISH", "BEGIN:VEVENT", `UID:${uid()}@first-ninety`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(at)}`, `DTEND:${z(new Date(+at + n.tpl.total * 6e4))}`, `SUMMARY:${icsText(title)}`, email && /^[^\s;:,]+@[^\s;:,]+$/.test(email) && `ATTENDEE;RSVP=TRUE:mailto:${email}`, "END:VEVENT", "END:VCALENDAR"].filter(Boolean).map(fold).join("\r\n") + "\r\n";
      const url = URL.createObjectURL(new Blob([body], { type: "text/calendar" })); h("a", { href: url, download: "1-on-1 meeting.ics" }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
      ctx.setDate(n, date.value); close(); refresh(); toast("Invite saved");
    } });
  }

  /* ---- bring in a backup from the New Role 1:1 Prep app ---- */
  function importPrep(o) {
    if (!o?.me || !o?.mgr || !o?.team) throw new Error("not-prep");
    const st = S(), p = P(), str = v => typeof v === "string" ? v : "", fillIn = (to, from) => { for (const [k, v] of Object.entries(from || {})) if (typeof v !== "object" && filled(v) && !filled(to[k])) to[k] = v; };
    fillIn(p.me, { first: o.me.first, full: o.me.full, role: o.me.role, team: o.me.team, mgrName: o.me.mgrName, mgrEmail: o.me.mgrEmail });
    fillIn(p.mgr, o.mgr.checks); fillIn(p.team, o.team.checks); fillIn(p.about, o.mgr.about); fillIn(p.cover, o.mgr.cover); fillIn(p.wwm, o.team.wwm); fillIn(p.playback, o.team.playback); fillIn(p.plan, o.plan?.checks); fillIn(p.d5, o.d5);
    if (!filled(p.intro)) p.intro = str(o.mgr.intro);
    for (const a of o.mgr.agreements || []) { const mine = p.agreements.find(x => x.id === a.id); if (mine) fillIn(mine, { agreed: a.agreed, owner: a.owner, by: a.by }); else p.agreements.push({ id: String(a.id), label: str(a.label), agreed: str(a.agreed), owner: str(a.owner), by: str(a.by), own: true }); }
    const add = (list, from, f) => { for (const x of from || []) if (x?.id && !list.some(y => y.id === x.id)) list.push(f(x)); };
    add(p.themes, o.team.themes, t => ({ id: t.id, theme: str(t.theme), action: str(t.action), owner: str(t.owner), due: str(t.due), quick: !!t.quick }));
    add(p.steps, o.plan?.custom, s => ({ id: s.id, phase: s.phase, col: s.col, text: str(s.text) }));
    add(p.topics.manager ||= [], o.mgr.running, t => ({ id: t.id, text: str(t.text), done: !!t.done }));
    if (/^\d{4}-\d\d-\d\d$/.test(o.me.start || "")) st.start = o.me.start;
    const answers = (tpl, track, pid, q, groups, custom, prefix, held, date) => {
      const names = new Map(groups.flatMap(g => g.qs.map((t, i) => [`${prefix}-${g.id}-${i + 1}`, t])).concat((custom || []).map(c => [c.id, c.text])));
      const used = Object.entries(q || {}).filter(([k, v]) => names.has(k) && (v.pick || filled(v.note))); if (!used.length && !held) return;
      let s = st.sessions.find(x => x.tpl === tpl && x.pid === pid); if (!s) st.sessions.push(s = ctx.newSession(track, pid, tpl, date || today()));
      for (const [k, v] of used) {
        const name = names.get(k); let key = null;
        MEETINGS[tpl].segs.forEach((g, i) => { const at = g.p.indexOf(name); if (at >= 0) key = `${i}.${at}`; });
        if (!key) { const old = s.extra.find(e => e.q === name); key = old?.id || k; if (!old) s.extra.push({ id: k, seg: 0, q: name }); }
        if (v.pick) s.picked[key] = true;
        if (filled(v.note) && !filled(s.answers[key]?.a)) s.answers[key] = { q: name, a: v.note };
      }
      if (held) { s.done = true; if (date) s.date = date; }
    };
    answers("manager-1", "manager", null, o.mgr.q, D.MGR_QGROUPS, o.mgr.custom, "m");
    let n = 0;
    for (const x of o.team.people || []) {
      if (!filled(x.name)) continue;
      let me = st.people.find(y => y.name.toLowerCase() === x.name.trim().toLowerCase()); if (!me) { st.people.push(me = { id: uid(), name: x.name.trim(), role: str(x.role), kind: "none", every: 7 }); n++; }
      fillIn(me, { role: x.role, email: x.email, tenure: x.tenure, joinDate: x.joinDate, buddy: x.buddy, buddyEmail: x.buddyEmail }); me.joiner ||= !!x.joiner;
      for (const k of ["notes", "e1", "bfit", "bsteps"]) fillIn(me[k] ||= {}, x[k]);
      add(p.topics[me.id] ||= [], x.topics, t => ({ id: t.id, text: str(t.text), done: !!t.done }));
      for (const a of x.actions || []) if (filled(a.text) && !st.promises.some(q => q.id === a.id)) st.promises.push({ id: a.id, text: a.text, by: a.who === "them" ? "them" : "me", who: me.name, due: str(a.due), done: !!a.done, sid: null });
      answers("person-1", "person", me.id, x.q, D.TEAM_QGROUPS, o.team.custom, "t", ["held", "done"].includes(x.status), str(x.when).slice(0, 10));
    }
    return n;
  }
  return { view, personParts, topics, invite, importPrep, copy, filled, line };
}

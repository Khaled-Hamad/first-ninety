// The screens for Outlook and Teams: schedule a meeting, send a follow-up, bring in a calendar or a transcript.
import { h, ic, toast, dialog, field, parse, addDays, today, nice, iso, uid } from "./ui.js?v=24";
import { links, people, LONG, readCalendar, matchTo, readTranscript, likely, same } from "./office.js?v=24";
const VIA = "first-ninety.via", via = (k, v) => { try { const o = JSON.parse(localStorage.getItem(VIA)) || {}; if (v) localStorage.setItem(VIA, JSON.stringify({ ...o, [k]: v })); return o[k]; } catch { return null; } };
const first = n => String(n || "").trim().split(/\s+/)[0] || "";
const time = d => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const long = s => parse(s).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const clock = s => { const m = Math.floor(s / 60); return (m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}` : m) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); };
const open = url => h("a", url.startsWith("mailto:") ? { href: url } : { href: url, target: "_blank", rel: "noopener noreferrer" }).click();
const icsText = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

// "I'll book the training." reads as "Book the training" under "I will:".
const DATED = /\b(by|before|until|today|tomorrow|tonight|next (week|month)|(on )?(sun|mon|tues|wednes|thurs|fri|satur)day)\b/i;
const tidy = s => { const t = s.trim().replace(/^(ok(ay)?|yes|so|and|great)[,.]?\s+/i, "").replace(/^(i['’]ll|i will|i['’]m going to|i need to|(could|can|would|will) you( please)?|please|you['’]ll|you will)\s+/i, "").replace(/[.?!؟\s]+$/, "") || s.trim(); return t[0].toLocaleUpperCase() + t.slice(1); };
export function msKit(ctx) {
  const S = () => ctx.S(), kind = () => S().outlook || "work", mine = () => S().prep.me.first.trim() || first(ctx.name());
  const mail = x => x.track === "key" ? x.email || "" : x.track === "person" ? ctx.person(x.pid)?.email || "" : x.track === "manager" ? S().prep.me.mgrEmail || "" : ctx.here().map(p => p.email).filter(Boolean).join("; ");
  const other = x => x.track === "key" ? x.name || "" : x.track === "person" ? ctx.person(x.pid)?.name || "" : x.track === "manager" ? S().prep.me.mgrName || "" : "";
  const pick = (k, pairs) => h("select", {}, pairs.map(([v, l]) => h("option", { value: v, selected: via(k) === v }, l)));
  // Opens a draft. A long message may not fit in a link, so it's copied for pasting instead.
  function draft(make, m) {
    let url = make(m); const fits = url.length <= LONG;
    if (!fits) url = make({ ...m, body: "" });
    const copied = fits ? null : navigator.clipboard?.writeText(m.body); open(url);
    if (fits) toast("Draft opened. Nothing is sent until you send it."); else Promise.resolve(copied).then(() => toast("The message is long, so it's copied. Paste it into the draft."), () => toast("The message is too long for a draft. Use Just copy it."));
  }

  /* ---- a meeting in Outlook or Teams ---- */
  function schedule(n) {
    const name = first(other(n)), date = h("input", { type: "date", required: true, value: n.date }), at = h("input", { type: "time", required: true, value: ctx.timeOf(n) || "10:00" });
    const mins = h("input", { type: "number", min: 5, max: 480, required: true, value: n.tpl.total }), to = h("input", { type: "text", inputmode: "email", value: mail(n), autocomplete: "off" });
    const title = h("input", { type: "text", required: true, maxlength: 200, dir: "auto", value: n.track === "team" ? "Team meeting" : n.track === "key" ? [mine(), name || n.role].filter(Boolean).join(" and ") + ": introduction" : name && mine() ? `1:1: ${mine()} and ${name}` : name ? `1:1 with ${name}` : "1:1" });
    const body = h("textarea", { rows: 3, dir: "auto", value: n.track === "team" ? "Our regular team meeting. Tell me if there is anything you want to add." : n.track === "key" ? "I've just joined and would like to introduce myself. I'd also like to hear how our teams work together, and what you need from mine." : n.track === "manager" ? "Our 1:1. Tell me if there is anything you want to cover." : "Our 1:1. Your topics come first, so bring anything you want to talk about." });
    const how = pick("meet", [["event", "Outlook on the web"], ["meeting", "Teams meeting"], ["file", "Calendar file for any app"]]), err = h("p", { class: "error", role: "alert" });
    dialog("Schedule this meeting", [h("div", { class: "fgrid three" }, field("Date", date), field("Time", at), field("Minutes", mins)), field("Title", title), field("Invite", to, "Leave it empty to add it to your own calendar only."), field("What they'll read", body, "Only this text goes in the invitation, never your agenda or notes."), field("Open in", how), err], { label: "Open draft", submit: close => {
      const start = new Date(`${date.value}T${at.value}`), m = { subject: title.value.trim(), body: body.value.trim(), to: to.value, start, end: new Date(+start + mins.value * 6e4) };
      if (isNaN(start)) return void (err.textContent = "Choose a date and a time.");
      if (to.value.trim() && !people(to.value).length) return void (err.textContent = "That email address doesn't look right.");
      via("meet", how.value); ctx.plan(n, date.value, at.value); close(); ctx.refresh();
      if (how.value === "file") { saveIcs(m); toast("Calendar file saved. Open it to add the meeting."); } else draft(x => links[how.value](x, kind()), m);
    } });
  }
  function saveIcs(m) {
    const z = d => d.toISOString().replace(/[-:]|\.\d{3}/g, ""), fold = l => { const out = []; let cur = "", size = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (size + b > 73) { out.push(cur); cur = " "; size = 1; } cur += c; size += b; } return [...out, cur].join("\r\n"); };
    const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//First Ninety//EN", "METHOD:PUBLISH", "BEGIN:VEVENT", `UID:${uid()}@first-ninety`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(m.start)}`, `DTEND:${z(m.end)}`, `SUMMARY:${icsText(m.subject)}`, m.body && `DESCRIPTION:${icsText(m.body)}`, ...people(m.to).filter(e => !/[:"]/.test(e)).map(e => `ATTENDEE;RSVP=TRUE:mailto:${e}`), "END:VEVENT", "END:VCALENDAR"].filter(Boolean).map(fold).join("\r\n") + "\r\n";
    const url = URL.createObjectURL(new Blob([body], { type: "text/calendar" })); h("a", { href: url, download: "1-on-1 meeting.ics" }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  /* ---- the follow-up ---- */
  function wording(x) {
    const who = ctx.who(x), own = S().promises.filter(q => q.sid === x.id), list = own.length ? own : S().promises.filter(q => q.who === who && !q.done), line = q => { const t = tidy(q.text); return `- ${t}${q.due ? DATED.test(t) ? ` (${long(q.due)})` : `, by ${long(q.due)}` : ""}`; };
    const part = (by, lead) => { const l = list.filter(q => q.by === by); return l.length ? `${lead}\n${l.map(line).join("\n")}\n\n` : ""; }, team = x.track === "team";
    const thanks = `Thank you for your time ${x.date === today() ? "today" : `on ${long(x.date)}`}.`, me = part("me", "I will:"), them = part("them", team ? "The team will:" : "You will:");
    return { subject: team ? "Follow-up from our team meeting" : "Follow-up from our 1:1", body: `Hi ${team ? "team" : first(other(x)) || "there"},\n\n${thanks}${me || them ? ` Here is what we agreed.\n\n${me}${them}Please tell me if I missed anything.` : " If anything else comes to mind, please send it to me."}\n\nBest regards${mine() ? `,\n${mine()}` : ""}` };
  }
  function followUp(x) {
    const w = wording(x), to = h("input", { type: "text", inputmode: "email", value: mail(x), autocomplete: "off" }), subject = h("input", { type: "text", value: w.subject, dir: "auto", maxlength: 200 }), body = h("textarea", { rows: 14, dir: "auto", value: w.body });
    const how = pick("send", [["mail", "Outlook on the web"], ["email", "This device's email app"], ["chat", "Teams chat"], ["copy", "Just copy it"]]), err = h("p", { class: "error", role: "alert" });
    dialog("Send a follow-up", [h("p", {}, "It's written from the promises you both made. Your notes and answers aren't in it. Read it through and take out anything that isn't for them."), field("To", to), field("Subject", subject, "A Teams chat doesn't use it."), field("Message", body), field("Open in", how), err], { label: "Open draft", submit: async close => {
      const m = { to: to.value, subject: subject.value.trim(), body: body.value.trim() }, k = how.value;
      if (to.value.trim() && !people(to.value).length) return void (err.textContent = "That email address doesn't look right.");
      if (k === "chat" && !people(to.value).length) return void (err.textContent = "Teams needs their work email address.");
      via("send", k); if (k === "copy") { try { await navigator.clipboard.writeText(m.body); close(); toast("Follow-up copied"); } catch { err.textContent = "Couldn't copy. Select the text instead."; } return; }
      close(); draft(y => links[k](y, kind()), m);
    } });
  }

  /* ---- a saved calendar ---- */
  function calendar() {
    const file = h("input", { type: "file", accept: ".ics,text/calendar", multiple: true, required: true }), err = h("p", { class: "error", role: "alert" }), out = h("div", { class: "cal-in" }); let rows = null;
    const who = () => [...ctx.here().map(p => ({ key: p.id, name: p.name, email: p.email, label: p.name })), ...ctx.keys().filter(k => k.name).map(k => ({ key: "key:" + k.id, name: k.name, email: k.email, label: `${k.name} (key person)` })), { key: "manager", name: S().prep.me.mgrName, email: S().prep.me.mgrEmail, label: S().prep.me.mgrName ? `${S().prep.me.mgrName} (your manager)` : "Your manager" }, { key: "team", name: "", label: "The whole team" }];
    file.addEventListener("change", async () => {
      err.textContent = ""; rows = null; out.replaceChildren(); let events = [], guessed = false;
      try { for (const f of file.files) { const r = readCalendar(await f.text()); events.push(...r.events); guessed ||= r.guessed; } } catch { return void (err.textContent = "That isn't a calendar file. It should end in .ics."); }
      if (!events.length) return void (err.textContent = "There are no meetings in that file for the next eight weeks.");
      events.sort((a, b) => a.start - b.start); const list = who(), taken = new Set();
      rows = events.map(e => { let k = matchTo(e, list) || (/^(our |my )?(weekly |monthly )?team (meeting|sync|weekly|huddle)$/i.test(e.title.trim()) ? "team" : ""); if (taken.has(k)) k = ""; else if (k) taken.add(k);
        return { e, el: h("select", { "aria-label": `Who is ${e.title} with?` }, h("option", { value: "" }, "Skip"), list.map(w => h("option", { value: w.key, selected: w.key === k }, w.label))) }; });
      rows.sort((a, b) => !!b.el.value - !!a.el.value); const found = rows.filter(r => r.el.value).length;
      out.replaceChildren(h("p", { class: "sec-help" }, found ? `${found} of ${rows.length} ${found === 1 ? "matches" : "match"} your people. Check them, and choose who the others are with if you need them.` : `None of these ${rows.length} clearly match your people. Choose who each one is with, or leave it on Skip.`), guessed ? h("p", { class: "banner warn" }, "This calendar uses a time zone the app doesn't know. Check the times.") : "",
        h("ul", { class: "wk-list" }, rows.slice(0, 80).map(({ e, el }) => h("li", { class: "wk-row" }, h("div", { class: "wk-txt grow" }, h("span", { class: "wk-name", dir: "auto" }, e.title), h("span", { class: "wk-sub" }, `${nice(iso(e.start))}, ${time(e.start)}${e.repeats ? ", repeats" : ""}`)), el))));
    });
    dialog("Bring in your Outlook calendar", [h("p", {}, "It sets the date and time of the next meeting with each person. In classic Outlook, open your calendar and choose File, then Save Calendar. The file is read in this browser, and only the dates you confirm are saved."), field("Calendar file (.ics)", file), err, out], { label: "Set the dates", wide: true, submit: close => {
      if (!rows) return void (err.textContent ||= "Choose a calendar file first.");
      const set = rows.filter(r => r.el.value).sort((a, b) => a.e.start - b.e.start), used = new Set(); if (!set.length) return void (err.textContent = "Choose who at least one meeting is with.");
      const before = JSON.stringify([S().dates, S().times || {}, ctx.keys()]);
      for (const { e, el } of set) { if (used.has(el.value)) continue; used.add(el.value); const d = iso(e.start); ctx.plan(el.value.startsWith("key:") ? { track: "key", pid: el.value.slice(4) } : { track: ["manager", "team"].includes(el.value) ? el.value : "person", pid: el.value }, d < today() ? today() : d, time(e.start)); }
      close(); ctx.refresh(); toast(`${used.size} ${used.size === 1 ? "date" : "dates"} set`, () => { [S().dates, S().times, S().keys] = JSON.parse(before); ctx.save(); ctx.refresh(); });
    } });
  }

  /* ---- a saved Teams transcript ---- */
  function transcript(x) {
    const file = h("input", { type: "file", accept: ".vtt,.docx,.txt,text/vtt", required: true }), err = h("p", { class: "error", role: "alert" }), out = h("div", { class: "tr-in" }), rows = []; let ready = false;
    const add = (c, side, on, list) => {
      const own = me => side === "both" || !side ? "me" : (side === "own") === same(c.who, me) ? "me" : "them", due = ctx.due(c.text);
      const r = { on: h("input", { type: "checkbox", checked: on, "aria-label": "Keep this" }), by: h("select", { "aria-label": "Keep it as" }, [["me", "I promised"], ["them", x.track === "team" ? "The team promised" : "They promised"], ["note", "Note"]].map(([v, l]) => h("option", { value: v }, l))), text: h("textarea", { rows: 2, dir: "auto", "aria-label": "What was said", value: c.text }), due: h("input", { type: "date", "aria-label": "Due date", value: due || addDays(today(), 7) }), c, own };
      r.by.value = own(spk.value); const show = () => { r.due.hidden = r.by.value === "note"; el.classList.toggle("on", r.on.checked); };
      r.by.addEventListener("change", () => { r.hand = true; show(); }); r.on.addEventListener("change", show); r.text.addEventListener("input", () => { if (!r.on.checked) { r.on.checked = true; show(); } });
      const el = h("li", { class: "tr-row" }, r.on, h("div", {}, h("span", { class: "wk-sub", dir: "auto" }, `${c.who || "Someone"}, ${clock(c.at)}`), r.text, h("div", { class: "tr-opts" }, r.by, r.due))); show(); rows.push(r); on ? list.prepend(el) : list.append(el);
    };
    let spk = h("select", {});
    file.addEventListener("change", async () => {
      err.textContent = ""; ready = false; rows.length = 0; out.replaceChildren(); const f = file.files[0]; if (!f) return; let t;
      if (f.size > 2e7) return void (err.textContent = "That file is too large to be a transcript.");
      try { t = await readTranscript(f.name, await f.arrayBuffer()); } catch { return void (err.textContent = "That doesn't look like a Teams transcript. Download it from the meeting's Recap as .vtt or .docx."); }
      const name = ctx.who(x), guess = t.speakers.find(s => same(s, ctx.name()) || same(s, mine())) || (x.track === "person" && t.speakers.length === 2 ? t.speakers.find(s => !same(s, name)) : "") || "";
      spk = h("select", {}, h("option", { value: "" }, "Not in the list"), t.speakers.map(s => h("option", { value: s, selected: s === guess }, s))); spk.addEventListener("change", () => rows.forEach(r => { if (!r.hand) { r.by.value = r.own(spk.value); r.by.dispatchEvent(new Event("change")); r.hand = false; } }));
      const list = h("ul", { class: "tr-list" }), hits = h("ul", { class: "tr-hits" }), find = h("input", { type: "search", dir: "auto", placeholder: "Search what was said", "aria-label": "Search what was said" }), maybe = likely(t.cues);
      find.addEventListener("keydown", e => { if (e.key === "Enter") e.preventDefault(); });
      find.addEventListener("input", () => { const f2 = find.value.trim().toLocaleLowerCase(); hits.replaceChildren(...(f2.length < 2 ? [] : t.cues.filter(c => c.text.toLocaleLowerCase().includes(f2)).slice(0, 12).map(c => h("li", {}, h("span", { dir: "auto" }, h("b", {}, `${c.who || "Someone"}, ${clock(c.at)}. `), c.text.length > 240 ? c.text.slice(0, 240) + "…" : c.text), h("button", { type: "button", class: "btn small", onclick: e => { add({ ...c, text: c.text.slice(0, 300) }, "", true, list); e.target.disabled = true; e.target.textContent = "Added"; } }, "Add"))))); });
      maybe.forEach(c => add(c, c.side, false, list)); ready = true;
      out.replaceChildren(h("p", { class: "sec-help" }, `${Math.max(1, Math.round(t.length / 60))} min, ${t.speakers.length || "no named"} ${t.speakers.length === 1 ? "speaker" : "speakers"}. ${maybe.length ? "These sound like follow-ups. Tick the ones to keep, and tidy the words." : "Nothing sounded like a follow-up. Search for what you need."}`), t.speakers.length ? field("You are", spk) : "", h("h4", {}, "Search the transcript"), find, hits, list);
    });
    dialog("Bring in a Teams transcript", [h("p", {}, "In Teams, open the meeting's Recap, then Transcript, and download it. It's read in this browser and not kept. Only what you tick is saved."), field("Transcript (.vtt or .docx)", file), err, out], { label: "Save what I ticked", wide: true, submit: close => {
      if (!ready) return void (err.textContent ||= "Choose a transcript first."); const keep = rows.filter(r => r.on.checked && r.text.value.trim()); if (!keep.length) return void (err.textContent = "Tick at least one line, or press Cancel.");
      let p = 0, n = 0; const seg = ctx.lastSeg(x);
      for (const r of keep) { const text = r.text.value.trim().replace(/\s*\n\s*/g, " "); if (r.by.value === "note") { x.notes[seg] = [x.notes[seg], `${r.c.who ? r.c.who + ": " : ""}${text}`].filter(Boolean).join("\n"); n++; } else { S().promises.push({ id: uid(), text: text.slice(0, 300), by: r.by.value, who: ctx.who(x), due: r.due.value, done: false, sid: x.id }); p++; } }
      ctx.save(); close(); ctx.refresh(); toast([p && `${p} ${p === 1 ? "promise" : "promises"}`, n && `${n} ${n === 1 ? "note" : "notes"}`].filter(Boolean).join(" and ") + " saved");
    } });
  }

  /* ---- settings ---- */
  const section = () => {
    const k = h("select", { onchange: e => { S().outlook = e.target.value; ctx.save(); toast("Saved"); } }, [["work", "Work or school"], ["home", "Personal (Outlook.com)"]].map(([v, l]) => h("option", { value: v, selected: kind() === v }, l)));
    return [h("p", { class: "sec-help" }, "Invitations and follow-ups open as drafts in your own Outlook or Teams, and you send them. This app isn't linked to your Microsoft account and can't read it. A draft's text is part of its link, so this browser may keep it in its history."), field("Your Outlook account", k), h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn", onclick: calendar }, ic("cal"), "Bring in your calendar"))];
  };
  const button = (label, fn, icon) => h("button", { type: "button", class: "btn", onclick: fn }, icon && ic(icon), label);
  return { schedule, followUp, transcript, calendar, section, button, mailLinks: m => ({ outlook: links.mail(m, kind()), teams: people(m.to).length ? links.chat(m) : null }), open: (k, m) => draft(y => links[k](y, kind()), m) };
}

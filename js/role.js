// What the new role is: the job, who you report to, who reports to you and what is expected.
// None of it has to be known before the first day, so until then this page only says what is coming.
import { h, ic, field, soft } from "./ui.js?v=28";

export const ROLE_DAYS = 30; // how long Today keeps asking for what is missing
const filled = v => !!String(v ?? "").trim();

export function roleKit(ctx) {
  const { page, sec, btn, face } = ctx, P = () => ctx.S().prep, R = () => P().job ||= {};
  const agreed = id => P().agreements.find(a => a.id === id) || null;
  // The list is confirmed for a team, or for having none. Adding the first person asks again.
  const whole = () => R().all === (ctx.here().length ? "team" : "none");
  const short = t => { const x = String(t || "").trim().split(/\n+/)[0]; return x.length > 90 ? x.slice(0, 88).trimEnd() + "…" : x; };
  // The four things to find out. Each says what is recorded, or what to ask.
  function parts() {
    const me = P().me, r = R(), n = ctx.here().length, ok = [agreed("success"), agreed("decide")].filter(a => filled(a?.agreed)).length;
    return [
      { id: "job", t: "Your job and responsibilities", done: filled(me.role) && filled(r.does), s: filled(me.role) || filled(r.does) ? [me.role, short(r.does)].filter(filled).join(": ") + (filled(me.role) ? filled(r.does) ? "" : ". Responsibilities still to add" : ". Title still to add") : "Your exact title, and what you will own." },
      { id: "boss", t: "Who you report to", done: filled(me.mgrName), s: filled(me.mgrName) ? [me.mgrName, filled(r.also) && "also " + short(r.also)].filter(Boolean).join(", ") : "Your manager, and anyone else who sets your priorities." },
      { id: "team", t: "Who reports to you", done: whole(), s: n ? `${n} ${n === 1 ? "person" : "people"} added${whole() ? "" : ". Confirm when the list is complete"}` : whole() ? "Nobody reports to you directly" : "A name is enough to start. Each person gets a planned series of 1:1s." },
      { id: "expect", t: "What is expected of you", done: ok === 2, s: ok === 2 ? short(agreed("success").agreed) : ok ? "One of two answers recorded" : "What success looks like, and what you may decide alone." }];
  }
  const done = () => parts().every(p => p.done);
  // For Today and the work plan.
  const info = () => { const l = parts(); return { day: ctx.day(), from: ctx.dateOf(1), parts: l, n: l.filter(p => p.done).length, done: l.every(p => p.done), ask: ctx.day() >= 1 && ctx.day() <= ROLE_DAYS && !l.every(p => p.done) }; };

  function view(at) {
    const l = parts(), me = P().me, r = R(), early = ctx.day() < 1, tags = {}, count = () => `${parts().filter(p => p.done).length} of 4 recorded`;
    const tally = h("b", { class: "role-n" }, count()), mark = () => { for (const p of parts()) { tags[p.id].textContent = p.done ? "Recorded" : early ? "From day 1" : "To find out"; tags[p.id].className = "pill " + (p.done ? "good" : early ? "muted" : "info"); } tally.textContent = count(); };
    const text = (o, k, label, opt = {}) => field(label, h(opt.area ? "textarea" : "input", { type: opt.area ? null : opt.type || "text", rows: opt.area, dir: opt.type ? null : "auto", autocomplete: "off", value: o[k] || "", oninput: e => { o[k] = e.target.value; ctx.save(true); mark(); } }), opt.hint);
    const box = (id, icon, ...body) => { const p = l.find(x => x.id === id); tags[id] = h("span", { class: "pill" }); const s = sec(p.t, icon, tags[id], body); s.id = "role-" + id; return s; };
    const people = ctx.here(), ag = (id, label, hint) => { const a = agreed(id); return a && text(a, "agreed", label, { area: 3, hint }); };
    const body = page("Your role", early ? "You'll find this out from your first day" : "What the job is, who is in it with you and what is expected", null,
      h("div", { class: "banner soft role-top" }, ic(early ? "cal" : "info"), h("div", {}, early ? [h("b", {}, `Nothing to fill in before ${soft(ctx.dateOf(1))}. `), "If you hear something early, you can note it here."] : [tally, ". Ask your manager first. Write down what you hear, and correct it as you learn more."]),
        !early && h("div", { class: "btn-row" }, btn("Open the meeting with your manager", ctx.meetManager, "small", "chat"))),
      box("job", "badge", h("div", { class: "nb-grid" }, text(me, "role", "Your title"), text(me, "team", "Your team or department")), h("div", { class: "nb-grid" }, text(r, "does", "What you are responsible for", { area: 4, hint: "One per line." }), text(r, "not", "What is not yours", { area: 4, hint: "Work people may expect from you that belongs to someone else." }))),
      box("boss", "up", h("div", { class: "nb-grid" }, text(me, "mgrName", "Your manager's name"), text(me, "mgrEmail", "Your manager's email", { type: "email" })), h("div", { class: "nb-grid" }, text(r, "also", "Anyone else you report to", { hint: "A second manager or a project lead, and for what." }))),
      box("team", "people", people.length ? h("ul", { class: "wk-list" }, people.map(p => h("li", { class: "wk-row" }, h("a", { class: "wk-who", href: "#person/" + p.id }, face(p), h("span", { class: "wk-txt" }, h("span", { class: "wk-name", dir: "auto" }, p.name), h("span", { class: "wk-sub", dir: "auto" }, p.role || "Role not added")))))) : h("p", { class: "sec-help" }, early ? "You can add the people who report to you once you know who they are." : "Add each person who reports to you directly. A name is enough to start."),
        h("div", { class: "btn-row" }, btn("Add a person", ctx.addPerson, "small" + (people.length || early ? "" : " primary"), "plus"), h("a", { class: "btn small", href: "#m360/import" }, ic("upload"), "Import from Excel")),
        (people.length || !early) && h("label", { class: "check role-all" }, h("input", { type: "checkbox", checked: whole(), onchange: e => { r.all = e.target.checked ? people.length ? "team" : "none" : ""; ctx.save(); mark(); } }), h("span", {}, people.length ? "This is everyone who reports to me" : "Nobody reports to me directly"))),
      box("expect", "target", h("p", { class: "sec-help" }, "These two are also in the agreements with your manager, under Prepare."), h("div", { class: "nb-grid" }, ag("success", "What success looks like at 90 days"), ag("decide", "What you decide alone, and what you decide together"))),
      sec("Still unclear", "chat", null, text(r, "unclear", "Questions about your role to come back to", { area: 3 })));
    mark(); body.ready = () => at && document.getElementById("role-" + at)?.scrollIntoView({ block: "start" });
    return body;
  }
  // For the written summary.
  const lines = () => { const me = P().me, r = R(); return [["Title", me.role], ["Team", me.team], ["Responsible for", r.does], ["Not mine", r.not], ["Reports to", me.mgrName], ["Also reports to", r.also], ["Still unclear", r.unclear]].filter(x => filled(x[1])); };
  return { view, info, done, lines };
}

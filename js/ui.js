import { spring, drag, rubber, project, reduced, phone } from "./motion.js?v=16";
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "css") for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k === "value" || k === "checked") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c);
  return el;
}
// Manager 360's own icon set. It arrives with the app; this one is needed before that.
export const icons = { x: "M6 6l12 12M18 6L6 18" };
const SVG = "http://www.w3.org/2000/svg";
export function ic(name) {
  const s = document.createElementNS(SVG, "svg"), p = document.createElementNS(SVG, "path");
  s.setAttribute("class", "ic"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", icons[name] || ""); s.append(p); return s;
}
// While the app is open its own messages are used. Before that, a plain one.
let team = null, timer;
export const toaster = t => { team = t; };
const toastEl = () => document.getElementById("toast");
export function hideToast() { team?.hush(); clearTimeout(timer); const t = toastEl(); t.classList.remove("on"); t.replaceChildren(); }
export function toast(text, undo, label = "Undo") {
  if (team) return team.toast(text, undo, text.startsWith("Couldn't") ? "bad" : "ok", label);
  const t = toastEl();
  t.replaceChildren(h("span", {}, text), undo ? h("button", { onclick: () => { hideToast(); undo(); } }, label) : "");
  t.classList.add("on");
  clearTimeout(timer); timer = setTimeout(() => t.classList.remove("on"), undo ? 7000 : 3200);
}
// On a phone this is a sheet that can be dragged away. On larger screens it is a centered dialog.
export function dialog(title, body, actions) {
  const sheet = phone(), calm = reduced();
  const titleId = "d" + uid(), scrim = h("div", { class: "scrim" }), handle = h("div", { class: "modal-head handle" }, h("h2", { id: titleId, tabindex: "-1", autofocus: sheet }, title), h("button", { type: "button", class: "icon-btn", "aria-label": "Close", onclick: () => dismiss() }, ic("x")));
  const d = h("dialog", { "aria-labelledby": titleId, class: sheet ? "as-sheet" : "" });
  let p = 1, motion = null, size = 1, committed = false; // p: 0 is open, 1 is gone
  const put = v => {
    p = v; scrim.style.opacity = String(1 - Math.min(1, Math.max(0, v)));
    if (calm) card.style.opacity = String(1 - v);
    else if (sheet) card.style.transform = `translateY(${v * size}px)`;
    else { card.style.opacity = String(1 - v); card.style.transform = `scale(${1 - .03 * v})`; }
  };
  const run = (to, velocity = 0, thrown = false) => {
    motion?.stop();
    const px = sheet && !calm ? size : 400;
    motion = spring({ from: p * px, to: to * px, velocity, damping: thrown ? .8 : 1, response: sheet && !calm ? .32 : .2, onframe: x => put(x / px), done: () => { if (to === 1) d.close(); } });
  };
  const dismiss = () => run(1);
  const commit = () => { committed = true; card.inert = true; run(1); };
  const card = h("form", { class: "modal" + (actions.wide ? " wide" : ""), method: "dialog", onsubmit: e => { e.preventDefault(); if (!committed) actions.submit(commit); } },
    handle, h("div", { class: "modal-body" }, body),
    h("div", { class: "modal-foot" },
      h("button", { type: "submit", class: "btn " + (actions.danger ? "danger" : "primary") }, actions.label),
      h("button", { type: "button", class: "btn", onclick: dismiss }, "Cancel")));
  d.append(scrim, card);
  scrim.addEventListener("click", dismiss);
  d.addEventListener("cancel", e => { e.preventDefault(); dismiss(); });
  if (sheet) {
    let base = 0;
    drag(handle, "y", {
      can: () => !committed,
      grab: () => { if (!motion?.running) return false; motion.stop(); return true; },
      begin: () => { motion?.stop(); base = p * size; },
      move: dy => { const y = base + dy; put((y < 0 ? rubber(y, size) : y) / size); },
      end: (dy, v, cancelled) => run(!cancelled && p * size + project(v) > Math.min(size / 2, 260) ? 1 : 0, v, true)
    });
  }
  // Keep the sheet above the on-screen keyboard.
  const vv = window.visualViewport, fit = () => { d.style.height = vv.height + "px"; d.style.top = vv.offsetTop + "px"; };
  if (vv && sheet) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
  d.addEventListener("close", () => { motion?.stop(); vv?.removeEventListener("resize", fit); vv?.removeEventListener("scroll", fit); d.remove(); });
  document.body.append(d); d.showModal(); if (vv && sheet) fit();
  size = card.offsetHeight || 1; put(1); run(0);
  return d;
}
// The logo, in the color of the chosen theme.
export const logo = () => { const t = document.createElement("template"); t.innerHTML = `<svg class="mark" viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="mk" x1="0" y1="0" x2="0" y2="1"><stop class="mk-a"/><stop class="mk-b" offset="1"/></linearGradient></defs><rect width="512" height="512" rx="116" fill="url(#mk)"/><g fill="none" stroke="#fff" stroke-width="54" stroke-linecap="round"><path d="M256 374V300a62 62 0 0 1 124 0v74" stroke-opacity=".6"/><path d="M132 374V300a62 62 0 0 1 124 0v74"/></g><g fill="#fff"><circle cx="194" cy="158" r="36"/><circle cx="318" cy="158" r="36" fill-opacity=".6"/></g></svg>`; return t.content.firstChild; };
export const field = (label, input, hint) => h("label", { class: "field" }, h("span", { class: "lbl" }, label), input, hint && h("small", { class: "help" }, hint));
// Whose app this is: the name on the Google account, or before sign-in the one in the site's own address (khaled-hamad.github.io).
export const owner = (name = "", host = location.hostname) => name.trim() || (/^(.+)\.github\.io$/.exec(host)?.[1] || "").split("-").filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
export const hello = (lead, name) => { const n = owner(name).split(/\s+/)[0]; return n ? [lead + ", ", h("bdi", {}, n)] : [lead]; };
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const between = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const today = () => iso(new Date());
export function nice(s) {
  const n = between(today(), s);
  if (n === 0) return "Today"; if (n === 1) return "Tomorrow"; if (n === -1) return "Yesterday";
  return parse(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}
// For the middle of a sentence: "due tomorrow", not "due Tomorrow".
export const soft = s => nice(s).replace(/^(Today|Tomorrow|Yesterday)$/, w => w.toLowerCase());
export const uid = () => crypto.randomUUID();

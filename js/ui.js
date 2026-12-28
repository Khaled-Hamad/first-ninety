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
let timer;
export function toast(text) {
  const t = document.getElementById("toast");
  t.textContent = text; t.classList.add("on");
  clearTimeout(timer); timer = setTimeout(() => t.classList.remove("on"), 3200);
}
export function dialog(title, body, actions) {
  const d = h("dialog", { "aria-label": title });
  const close = () => d.close();
  d.append(h("form", { method: "dialog", onsubmit: e => { e.preventDefault(); actions.submit(close); } },
    h("h2", {}, title), body,
    h("div", { class: "row end" },
      h("button", { type: "button", class: "btn quiet", onclick: close }, "Cancel"),
      h("button", { type: "submit", class: "btn" + (actions.danger ? " danger" : "") }, actions.label))));
  d.addEventListener("close", () => d.remove());
  document.body.append(d); d.showModal();
  return d;
}
export const field = (label, input, hint) => h("label", { class: "field" }, h("span", {}, label), input, hint && h("small", {}, hint));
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
export const uid = () => crypto.randomUUID();

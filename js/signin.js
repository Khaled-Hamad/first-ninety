// Signs in with Google, then asks for the authenticator code if one is set up.
// "signin.html#authenticator" sets that up. It always starts with a fresh sign-in, so an open session can't change it.
import { connect, qr } from "../vendor/firebase-popup.js?v=8";
import { FIREBASE } from "./config.js?v=8";
import { h, field } from "./ui.js?v=8";
const auth = connect(FIREBASE), box = document.getElementById("step"), setup = location.hash === "#authenticator";
const WHY = {
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups for this site and try again.",
  "auth/popup-closed-by-user": "The Google window was closed before you finished. Try again.",
  "auth/cancelled-popup-request": "Another Google window was already open. Try again.",
  "auth/network-request-failed": "Google couldn't be reached. Check your connection and try again.",
  "auth/unauthorized-domain": "This web address isn't on the project's list of authorized domains.",
  "auth/admin-restricted-operation": "New accounts are switched off. Sign in with the owner's account.",
  "auth/user-disabled": "This account has been switched off.",
  "auth/invalid-verification-code": "That code isn't right. Codes change every 30 seconds, so try the one showing now.",
  "auth/totp-challenge-timeout": "That took too long. Start again.",
  "auth/multi-factor-info-not-found": "That authenticator was removed. Start again.",
  "auth/too-many-requests": "Too many tries. Wait a few minutes and try again.",
  "auth/operation-not-allowed": "Authenticator codes aren't switched on for this project yet. Finish that step first, then come back.",
  "auth/unsupported-first-factor": "Authenticator codes aren't switched on for this project yet. Finish that step first, then come back.",
  "auth/maximum-second-factor-count-exceeded": "You've reached the number of authenticators Google allows. Remove one first."
};
const why = e => WHY[e.code] || `That didn't work (${e.code || "unknown reason"}). Try again.`;
try { const t = JSON.parse(localStorage.getItem("manager360.ui") || "{}").theme; if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t); } catch { /* default theme */ }

const show = (title, ...body) => { document.title = `${title} | Manager 360`; box.replaceChildren(h("h1", { tabindex: "-1" }, title), ...body.flat().filter(Boolean)); (box.querySelector("[autofocus]") || box.querySelector("h1")).focus(); };
const foot = (...b) => h("div", { class: "gate-foot" }, b);
const alert = () => h("p", { class: "error", role: "alert" });
// Runs one step with its button switched off, and puts any problem into words.
async function work(btn, err, busy, f) { const label = btn.textContent; err.textContent = ""; btn.disabled = true; btn.textContent = busy; try { await f(); } catch (e) { err.textContent = why(e); btn.disabled = false; btn.textContent = label; return e; } }
const codeBox = () => h("input", { type: "text", class: "code", inputmode: "numeric", autocomplete: "one-time-code", maxlength: 7, required: true, autofocus: true, spellcheck: false, placeholder: "000 000" });
const digits = el => el.value.replace(/\D/g, "");
const enter = () => setup ? manage() : location.replace("app.html");

function first() {
  const err = alert(), btn = h("button", { type: "button", class: "btn primary", autofocus: true, onclick: () => work(btn, err, "Waiting for Google…", async () => { const next = await auth.signIn(); next ? askCode(next) : enter(); }) }, "Sign in with Google");
  show(setup ? "Confirm it's you" : "Sign in", h("p", {}, setup ? "Sign in again before you change your authenticator." : "Google opens in a small window. Choose the account your records belong to."), err,
    foot(h("a", { class: "btn", href: setup ? "app.html#account" : "./?home" }, "Back"), btn));
}
function askCode(send) {
  const err = alert(), code = codeBox(), btn = h("button", { class: "btn primary" }, "Continue");
  const form = h("form", { onsubmit: async e => {
    e.preventDefault(); if (btn.disabled) return;
    if (digits(code).length !== 6) return void (err.textContent = "Enter all six digits.");
    const bad = await work(btn, err, "Checking…", async () => { await send(digits(code)); enter(); });
    if (bad) { code.value = ""; code.focus(); }
  } }, field("Six-digit code", code), err, foot(h("button", { type: "button", class: "btn", onclick: first }, "Start again"), btn));
  code.addEventListener("input", () => { if (digits(code).length === 6) form.requestSubmit(); });
  show("Enter your code", h("p", {}, "Open your authenticator app and find Manager 360."), form, h("p", { class: "aside" }, "Lost your phone? Use another authenticator you added, or follow the ", h("a", { href: "https://github.com/Khaled-Hamad/first-ninety#lost-authenticator", rel: "noreferrer" }, "steps to get back in"), "."));
}
function manage(note) {
  const list = auth.factors(), err = alert();
  const add = h("button", { type: "button", class: "btn primary", autofocus: true, onclick: () => work(add, err, "One moment…", async () => enrol(await auth.begin("Manager 360"))) }, list.length ? "Add another" : "Set up");
  show("Authenticator app", note && h("p", { class: "banner good" }, note),
    h("p", {}, list.length ? "Signing in with Google now also needs a code from one of these." : "After Google, sign-in will also ask for a six-digit code from an app such as Google Authenticator or Microsoft Authenticator."),
    list.length ? h("ul", { class: "factors" }, list.map(f => h("li", {}, h("span", {}, h("b", { dir: "auto" }, f.name), h("span", {}, "Added " + new Date(f.at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }))), h("button", { type: "button", class: "btn small", onclick: () => sure(f, list.length === 1), "aria-label": `Remove ${f.name}` }, "Remove")))) : null,
    list.length === 1 && h("p", { class: "aside" }, "Add a second one, on another phone or a computer. If you lose the only one, you can't sign in."), err,
    foot(h("a", { class: "btn", href: "app.html#account" }, "Back to the app"), add));
}
function enrol(s) {
  const rows = qr(s.url), n = rows.length + 8, NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
  svg.setAttribute("viewBox", `0 0 ${n} ${n}`); svg.setAttribute("class", "qr"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "QR code for your authenticator app"); svg.setAttribute("shape-rendering", "crispEdges");
  path.setAttribute("d", rows.flatMap((r, y) => r.map((on, x) => on ? `M${x + 4} ${y + 4}h1v1h-1z` : "")).join("")); svg.append(path);
  const err = alert(), code = codeBox(), name = h("input", { type: "text", maxlength: 40, placeholder: "My phone", dir: "auto" }), btn = h("button", { class: "btn primary" }, "Turn on");
  const form = h("form", { onsubmit: async e => {
    e.preventDefault(); if (btn.disabled) return;
    if (digits(code).length !== 6) return void (err.textContent = "Enter all six digits.");
    const bad = await work(btn, err, "Checking…", async () => { await s.finish(digits(code), name.value.trim() || "My phone"); manage("It's on. The next sign-in on each device asks for a code."); });
    if (bad) { code.value = ""; code.focus(); }
  } }, field("Name this authenticator", name), field("Six-digit code it shows", code), err, foot(h("button", { type: "button", class: "btn", onclick: () => manage() }, "Cancel"), btn));
  show("Scan this code", h("p", {}, "In your authenticator app, add an account and scan this. To have a spare, scan it with a second phone now."), svg,
    h("details", { class: "manual" }, h("summary", {}, "Can't scan it?"), h("p", {}, "Choose to enter a setup key instead, and type:"), h("code", {}, s.key.match(/.{1,4}/g).join(" ")), h("p", {}, "Treat this key like a password. It isn't shown again.")), form);
}
function sure(f, only) {
  const err = alert(), btn = h("button", { type: "button", class: "btn danger", onclick: () => work(btn, err, "Removing…", async () => { await auth.remove(f.id); try { manage("Removed."); } catch { first(); } }) }, "Remove");
  show(`Remove ${f.name}?`, h("p", {}, only ? "It's your only authenticator. Sign-in goes back to Google alone, and if your records are set to need a code, you can't open them until you add one again." : "Codes from it stop working. Your other authenticators stay."), err, foot(h("button", { type: "button", class: "btn", onclick: () => manage() }, "Cancel"), btn));
}
first();

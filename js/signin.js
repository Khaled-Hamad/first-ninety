// Signs in with Google, then asks for the authenticator code if one is set up.
// "signin.html#authenticator" sets that up, and "#popup" replaces it. Both start with a fresh sign-in, so an open session can't change them.
import { connect, qr } from "../vendor/firebase-popup.js?v=20";
import { FIREBASE } from "./config.js?v=20";
import { h, field, hello, owner } from "./ui.js?v=20";
import { quick } from "./quick.js?v=20";
const auth = connect(FIREBASE), box = document.getElementById("step"); let setup = location.hash === "#authenticator", swap = location.hash === "#popup";
const CODES = "first-ninety.codes"; // "keep" once the person chose to stay with codes, "popup" while device unlock still has to be set up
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
  "auth/maximum-second-factor-count-exceeded": "Google allows one authenticator app per account. Replace the one you have."
};
const why = e => WHY[e.code] || `That didn't work (${e.code || "unknown reason"}). Try again.`;
try { const t = JSON.parse(localStorage.getItem("manager360.ui") || "{}").theme; if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t); const a = localStorage.getItem("first-ninety.look"); if (a && a !== "blue") document.documentElement.setAttribute("data-accent", a); } catch { /* default theme */ }

const show = (title, ...body) => { document.title = `${title} | Manager360`; box.replaceChildren(h("h1", { tabindex: "-1" }, title === "Sign in" ? hello("Welcome") : title), ...body.flat().filter(Boolean)); (box.querySelector("[autofocus]") || box.querySelector("h1")).focus(); };
const foot = (...b) => h("div", { class: "gate-foot" }, b);
const alert = () => h("p", { class: "error", role: "alert" });
// Runs one step with its button switched off, and puts any problem into words.
async function work(btn, err, busy, f) { const label = btn.textContent; err.textContent = ""; btn.disabled = true; btn.textContent = busy; try { await f(); } catch (e) { err.textContent = why(e); btn.disabled = false; btn.textContent = label; return e; } }
const codeBox = () => h("input", { type: "text", class: "code", inputmode: "numeric", autocomplete: "one-time-code", maxlength: 7, required: true, autofocus: true, spellcheck: false, placeholder: "000 000" });
const digits = el => el.value.replace(/\D/g, "");
// The same sum an authenticator app does, so a saved recovery key can stand in for a lost phone. The key stays in this tab.
async function codeFrom(key) {
  let bits = ""; for (const c of key) bits += "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0");
  const raw = Uint8Array.from(bits.match(/.{8}/g), b => parseInt(b, 2)), at = new DataView(new ArrayBuffer(8)); at.setBigUint64(0, BigInt(Math.floor(Date.now() / 30000)));
  const mac = new DataView(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]), at)), o = mac.getUint8(19) & 15;
  return String((mac.getUint32(o) & 0x7fffffff) % 1e6).padStart(6, "0");
}
const enter = () => setup ? manage() : swap ? popup() : location.replace("app.html");
// Right after a correct code, the code itself can be given up. Google's own approval and the device's take over.
async function popup() {
  if (!auth.factors().length) return location.replace("app.html" + (swap ? "#account" : ""));
  const able = await quick.able(), err = alert(), btn = h("button", { type: "button", class: "btn primary", autofocus: true, onclick: () => work(btn, err, "One moment…", async () => {
    for (const f of auth.factors()) try { await auth.remove(f.id); } catch (e) { if (e.code !== "auth/user-token-expired") throw e; } // removed, but Google wants a new sign-in
    localStorage.setItem(CODES, "popup"); location.replace("app.html");
  }) }, "Stop the codes");
  show("Replace the code with a pop-up?", h("p", {}, able ? `You'll sign in with Google, then approve with ${quick.name} on this device. No more six-digit codes.` : "You'll sign in with Google, then type your passphrase. No more six-digit codes. This browser can't show an approval pop-up, but your other devices may."),
    h("p", { class: "aside" }, "Your Google account alone then decides who can sign in, so keep Google's 2-Step Verification on. Your records stay locked with your passphrase."), err,
    foot(h("button", { type: "button", class: "btn", onclick: () => { localStorage.setItem(CODES, "keep"); location.replace("app.html" + (swap ? "#account" : "")); } }, "Keep the codes"), btn));
}

function first() {
  const err = alert(), btn = h("button", { type: "button", class: "btn primary", autofocus: true, onclick: () => work(btn, err, "Waiting for Google…", async () => { const next = await auth.signIn(); next ? askCode(next) : enter(); }) }, "Sign in with Google");
  show(setup || swap ? "Confirm it's you" : "Sign in", h("p", {}, setup || swap ? "Sign in again before you change how you sign in." : owner() ? ["This app is private to ", h("bdi", {}, owner()), ". Google opens in a small window, and only your account can open the records."] : "Google opens in a small window. Choose the account your records belong to."), err,
    foot(h("a", { class: "btn", href: setup || swap ? "app.html#account" : "./?home" }, "Back"), btn));
}
function askCode(send) {
  const err = alert(), code = codeBox(), btn = h("button", { class: "btn primary" }, "Continue");
  const form = h("form", { onsubmit: async e => {
    e.preventDefault(); if (btn.disabled) return;
    if (digits(code).length !== 6) return void (err.textContent = "Enter all six digits.");
    const bad = await work(btn, err, "Checking…", async () => { await send(digits(code)); if (setup || swap || localStorage.getItem(CODES) === "keep") await enter(); else await popup(); });
    if (bad) { code.value = ""; code.focus(); }
  } }, field("Six-digit code", code), err, foot(h("button", { type: "button", class: "btn", onclick: first }, "Start again"), btn));
  code.addEventListener("input", () => { if (digits(code).length === 6) form.requestSubmit(); });
  show("Enter your code", h("p", {}, "Open your authenticator app and find Manager360. An older entry may say Manager 360."), form, h("p", { class: "aside" }, "Lost your phone? ", h("button", { type: "button", class: "link-btn", onclick: () => askKey(send) }, "Use your recovery key"), "."));
}
function askKey(send) {
  const err = alert(), key = h("input", { type: "text", class: "key", autocomplete: "off", autocapitalize: "characters", spellcheck: false, required: true, autofocus: true, maxlength: 90 }), btn = h("button", { class: "btn primary" }, "Continue");
  const form = h("form", { onsubmit: async e => {
    e.preventDefault(); if (btn.disabled) return;
    const k = key.value.toUpperCase().replace(/[\s-]/g, "");
    if (!/^[A-Z2-7]{16,}$/.test(k)) return void (err.textContent = "That doesn't look like a recovery key. It has only letters and the digits 2 to 7.");
    const bad = await work(btn, err, "Checking…", async () => { await send(await codeFrom(k)); manage("You're in. If your phone is gone, set up a new one now."); });
    if (bad?.code === "auth/invalid-verification-code") err.textContent = "That key isn't right, or this device's clock is wrong. Check both and try again.";
  } }, field("Recovery key", key), err, foot(h("button", { type: "button", class: "btn", onclick: () => askCode(send) }, "Back"), btn));
  show("Use your recovery key", h("p", {}, "It's the key you saved when you set up your authenticator. It's checked in this browser and never sent."), form,
    h("p", { class: "aside" }, "No key either? The owner of the Firebase project can ", h("a", { href: "https://github.com/Khaled-Hamad/first-ninety#lost-authenticator", rel: "noreferrer" }, "reset the authenticator"), "."));
}
function manage(note) {
  const f = auth.factors()[0], err = alert();
  if (!f) {
    const add = h("button", { type: "button", class: "btn primary", autofocus: true, onclick: () => work(add, err, "One moment…", async () => enrol(await auth.begin("Manager360"))) }, "Set up");
    return show("Authenticator app", note && h("p", { class: "banner" }, note), h("p", {}, "After Google, sign-in will also ask for a six-digit code from an app such as Google Authenticator or Microsoft Authenticator."), err,
      foot(h("a", { class: "btn", href: "app.html#account" }, "Back to the app"), add));
  }
  show("Authenticator app", note && h("p", { class: "banner" }, note), h("p", {}, "It's on. Signing in with Google also needs a code from this app."),
    h("ul", { class: "factors" }, h("li", {}, h("span", {}, h("b", { dir: "auto" }, f.name), h("span", {}, "Added " + new Date(f.at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }))), h("button", { type: "button", class: "btn small", onclick: () => sure(f) }, "Turn off"))),
    h("p", { class: "aside" }, "Google allows one authenticator per account. Your way back in without it is your recovery key. If you didn't save one, or you have a new phone, choose Replace."), err,
    foot(h("button", { type: "button", class: "btn", onclick: () => replace(f) }, "Replace"), h("a", { class: "btn primary", href: "app.html#account", autofocus: true }, "Back to the app")));
}
function replace(f) {
  const err = alert(), btn = h("button", { type: "button", class: "btn primary", autofocus: true, onclick: () => work(btn, err, "One moment…", async () => {
    await auth.remove(f.id);
    // Google may end the session here. Signing in again carries on with the setup.
    let s; try { s = await auth.begin("Manager360"); } catch { setup = true; return first(); }
    enrol(s);
  }) }, "Replace");
  show(`Replace ${f.name}?`, h("p", {}, "Its codes stop working, then you scan a new QR code and get a new recovery key. Have your phone ready and finish it in one go. Afterwards, delete the old Manager360 entry from your authenticator app."), err, foot(h("button", { type: "button", class: "btn", onclick: () => manage() }, "Cancel"), btn));
}
function keep(key) {
  const spaced = key.match(/.{1,4}/g).join(" "), copy = h("button", { type: "button", class: "btn", onclick: async () => { try { await navigator.clipboard.writeText(spaced); copy.textContent = "Copied"; } catch { copy.textContent = "Select it and copy"; } } }, "Copy");
  const saved = h("input", { type: "checkbox" }), done = h("button", { type: "button", class: "btn primary", disabled: true, onclick: () => manage("All set. The next sign-in on each device asks for a code.") }, "Done");
  saved.addEventListener("change", () => done.disabled = !saved.checked);
  show("Save your recovery key", h("p", {}, "Your authenticator is on. If you lose your phone, this key gets you back in. Keep it in a password manager or on paper, not on the same phone."), h("code", { class: "recovery" }, spaced),
    h("p", { class: "aside" }, "Treat it like a password. It isn't shown again."), h("label", { class: "saved" }, saved, "I've saved it"), foot(copy, done));
}
function enrol(s) {
  const rows = qr(s.url), n = rows.length + 8, NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
  svg.setAttribute("viewBox", `0 0 ${n} ${n}`); svg.setAttribute("class", "qr"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "QR code for your authenticator app"); svg.setAttribute("shape-rendering", "crispEdges");
  path.setAttribute("d", rows.flatMap((r, y) => r.map((on, x) => on ? `M${x + 4} ${y + 4}h1v1h-1z` : "")).join("")); svg.append(path);
  const err = alert(), code = codeBox(), name = h("input", { type: "text", maxlength: 40, placeholder: "My phone", dir: "auto" }), btn = h("button", { class: "btn primary" }, "Turn on");
  const form = h("form", { onsubmit: async e => {
    e.preventDefault(); if (btn.disabled) return;
    if (digits(code).length !== 6) return void (err.textContent = "Enter all six digits.");
    const bad = await work(btn, err, "Checking…", async () => { await s.finish(digits(code), name.value.trim() || "My phone"); keep(s.key); });
    if (bad) { code.value = ""; code.focus(); }
  } }, field("Name this authenticator", name), field("Six-digit code it shows", code), err, foot(h("button", { type: "button", class: "btn", onclick: () => manage() }, "Cancel"), btn));
  show("Scan this code", h("p", {}, "In your authenticator app, add an account and scan this."), svg,
    h("details", { class: "manual" }, h("summary", {}, "Can't scan it?"), h("p", {}, "Choose to enter a setup key instead, and type:"), h("code", {}, s.key.match(/.{1,4}/g).join(" ")), h("p", {}, "You can save this key in the next step.")), form);
}
function sure(f) {
  const err = alert(), btn = h("button", { type: "button", class: "btn danger", onclick: () => work(btn, err, "Turning off…", async () => { await auth.remove(f.id); try { manage("Authenticator codes are off."); } catch { first(); } }) }, "Turn off");
  show("Turn off authenticator codes?", h("p", {}, "Sign-in goes back to Google alone. If your records are set to need a code, you can't sync them until you set one up again."), err, foot(h("button", { type: "button", class: "btn", autofocus: true, onclick: () => manage() }, "Cancel"), btn));
}
first();

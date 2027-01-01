// Keeps an encrypted copy in the owner's own Firestore database. Only sealed text from vault.js passes through here.
import { connect } from "../vendor/firebase-auth.js?v=27";
import { FIREBASE } from "./config.js?v=27";
import { vault } from "./vault.js?v=27";

const DOCS = `projects/${FIREBASE.projectId}/databases/(default)/documents`, API = "https://firestore.googleapis.com/v1/";
const LINK = "first-ninety.sync", PART = 700000;
const auth = connect(FIREBASE);
const PLACE = "first-ninety.place"; // where this device keeps records: "both", "cloud" or "device"
let round = {}; // one choice covers both copies in the same round
let declined = ""; // the cloud copy the owner chose not to decide about yet
let running = 0, half = false; // half: one of the two copies came down, the other hasn't yet
let user = null, link = {}, edits = { notebook: 0, workbench: 0 }, chain = Promise.resolve(), timer = null, hooks = {};
export const status = { text: "", kind: "" };
const say = (kind, text) => { status.kind = kind; status.text = text; hooks.onStatus?.(); };

const load = () => { try { link = JSON.parse(localStorage.getItem(LINK)) || {}; } catch { link = {}; } if (link.uid !== user.uid) link = { uid: user.uid }; };
const keep = () => localStorage.setItem(LINK, JSON.stringify(link));
const L = name => link[name] ||= { rev: null, dirty: true };

class CloudError extends Error { constructor(kind) { super(kind); this.kind = kind; } }
async function call(method, path, body, retry = true) {
  let r;
  try { r = await fetch(API + path, { method, headers: { Authorization: "Bearer " + await auth.token(!retry), "Content-Type": "application/json" }, body: body && JSON.stringify(body) }); }
  catch (e) { throw new CloudError(/user-token-expired|user-disabled|user-not-found|invalid-user-token/.test(e.code) ? "signed-out" : "offline"); }
  if (r.ok) return r.json();
  if (r.status === 401 && retry) return call(method, path, body, false);
  const why = (await r.json().catch(() => ({})))?.error?.status;
  if (r.status === 404) return null;
  throw new CloudError(r.status === 403 ? "denied" : r.status === 401 ? "signed-out" : r.status === 409 || why === "FAILED_PRECONDITION" || why === "ALREADY_EXISTS" ? "changed" : r.status === 429 ? "busy" : "error");
}
const doc = name => `${DOCS}/users/${user.uid}/vault/${name}`;
const device = () => { const u = navigator.userAgent, o = /iPhone|iPad/.test(u) ? "iPhone or iPad" : /Android/.test(u) ? "Android" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux computer" : "browser"; return o; };
async function head(name) {
  const d = await call("GET", doc(name)); if (!d) return null;
  const f = d.fields; return { rev: f.rev.stringValue, n: +f.n.integerValue, at: f.at.timestampValue, device: f.device.stringValue, updateTime: d.updateTime };
}
async function fetchText(name, h) {
  const parts = await Promise.all(Array.from({ length: h.n }, (_, i) => call("GET", `${doc(name)}/parts/${h.rev}-${i}`)));
  if (parts.some(p => !p)) throw new CloudError("changed"); // replaced while reading
  return parts.map(p => p.fields.d.stringValue).join("");
}
async function push(name, h) {
  const text = await vault.raw(name), seen = edits[name]; if (!text) return;
  const rev = crypto.randomUUID(), parts = text.match(new RegExp(`[^]{1,${PART}}`, "g"));
  const writes = parts.map((d, i) => ({ update: { name: `${doc(name)}/parts/${rev}-${i}`, fields: { d: { stringValue: d } } } }));
  writes.push({ update: { name: doc(name), fields: { rev: { stringValue: rev }, n: { integerValue: String(parts.length) }, at: { timestampValue: new Date().toISOString() }, device: { stringValue: device() } } }, currentDocument: h ? { updateTime: h.updateTime } : { exists: false } });
  if (h) for (let i = 0; i < h.n; i++) writes.push({ delete: `${doc(name)}/parts/${h.rev}-${i}` });
  await call("POST", `${DOCS}:commit`, { writes }); // all or nothing
  Object.assign(L(name), { rev, dirty: edits[name] !== seen }); keep(); round.pushed = true;
  await matched(name, text);
}
// Remembers the copy both sides agree on. It's what makes combining later changes possible.
const matched = async (name, text) => { await vault.put("base:" + name, text).catch(() => {}); L(name).base = true; keep(); };
async function pull(name, h, got) {
  const seen = edits[name], text = got || await fetchText(name, h);
  if (edits[name] !== seen) return; // typed meanwhile: the next round treats it as a conflict
  half = true; await hooks.onRemote(name, text);
  Object.assign(L(name), { rev: h.rev, dirty: false }); keep(); await matched(name, text);
}
async function syncOne(name) {
  for (let i = 0; i < 3; i++) try {
    load(); // another tab may have synced
    const h = await head(name), l = L(name), mine = !!await vault.raw(name);
    if (!h) { if (mine) await push(name, null); }
    else if (h.rev === l.rev) { if (l.dirty && mine) await push(name, h); else if (!l.base && mine) await matched(name, await vault.raw(name)); }
    else if (!mine || (!l.dirty && l.rev)) await pull(name, h);
    else {
      // Both changed. The app combines them, or asks, and saves the result here first.
      const theirs = await fetchText(name, h), pick = await hooks.onDiffer(name, { theirs, h, round, base: l.base ? await vault.get("base:" + name) : null, both: () => both(name, theirs) });
      if (pick === "mine") await push(name, h);
      else if (pick === "theirs") { l.dirty = false; l.rev ||= "none"; await pull(name, h, theirs); }
      else { declined = h.rev; throw new CloudError("choose"); }
    }
    return;
  } catch (e) { if (e.kind !== "changed" || i === 2) throw e; }
}
// The cloud's full state, for the version history.
async function both(name, text) {
  const out = { [name]: text }, other = name === "notebook" ? "workbench" : "notebook", h = await head(other);
  if (h) out[other] = await fetchText(other, h); return out;
}
const TEXT = { offline: "Offline. Saved on this device.", denied: "Sign in again to sync.", "signed-out": "Google sign-in expired.", busy: "Google is busy. Will try again.", choose: "Two versions. Choose which to keep.", error: "Couldn't sync. Will try again.", changed: "Couldn't sync. Will try again.", "other-passphrase": "The passphrase changed on another device." };

export const cloud = {
  async user() { user = await auth.ready(); if (user) load(); return user; },
  email: () => user?.email || "",
  // The signed-in person, shown as the profile. The photo has to come from Google's own picture address.
  me: () => ({ email: user?.email || "", name: user?.displayName || "", photo: /^https:\/\/lh3\.googleusercontent\.com\//.test(user?.photoURL || "") ? user.photoURL : "" }),
  // Whether this sign-in included an authenticator code. The database rules check the same thing.
  async coded() { try { return !!JSON.parse(atob((await auth.token()).split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).firebase?.sign_in_second_factor; } catch { return false; } },
  hook(h) { hooks = h; },
  // Before unlocking: bring down a newer copy if this device has nothing unsaved.
  async preflight() {
    try {
      if (cloud.place() === "device" && vault.exists()) return "ok";
      let found = "empty";
      for (const name of ["notebook", "workbench"]) {
        const h = await head(name), l = L(name), here = !!await vault.raw(name); if (!h) continue;
        found = "ok"; if (h.rev === l.rev && here) continue;
        if (!here || (!l.dirty && l.rev)) { half = true; const text = await fetchText(name, h); await vault.setRaw(name, text); Object.assign(l, { rev: h.rev, dirty: false }); keep(); await matched(name, text); }
      }
      half = false; return found;
    } catch (e) { return e.kind || "error"; }
  },
  changed(name) { edits[name]++; if (!user) return; load(); const l = L(name); if (!l.dirty) { l.dirty = true; keep(); } if (cloud.place() === "device") return say("ok", "On this device only"); clearTimeout(timer); timer = setTimeout(() => cloud.sync(), 2500); if (status.kind !== "bad") say("wait", "Saved here. Syncing…"); },
  sync() {
    clearTimeout(timer);
    running++;
    return chain = chain.then(async () => {
      if (!user || !hooks.isOpen?.()) return;
      if (cloud.place() === "device") return say("ok", "On this device only");
      say("wait", "Syncing…"); round = {};
      try { await syncOne("notebook"); await syncOne("workbench"); half = false; say("ok", "Synced " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })); }
      catch (e) { const k = e.kind || e.message; say(k === "offline" ? "wait" : "bad", TEXT[k] || TEXT.error); if (["busy", "error", "changed"].includes(k)) timer = setTimeout(() => cloud.sync(), 60000); }
      if (round.pushed && status.kind === "ok") hooks.onSaved?.();
    }).finally(() => { if (!--running && !half) hooks.onIdle?.(); });
  },
  // While copies are moving, the notebook and the team records may be from different moments.
  busy: () => running > 0 || half,
  place: () => { const p = localStorage.getItem(PLACE); return p === "cloud" || p === "device" ? p : "both"; },
  setPlace(p) { localStorage.setItem(PLACE, p); },
  // A quiet look, twice a minute while the app is on screen, for changes saved on another device.
  async look() {
    if (!user || running || cloud.place() === "device" || !navigator.onLine) return;
    try { load(); for (const name of ["notebook", "workbench"]) { const h = await head(name); if (h && h.rev !== L(name).rev && h.rev !== declined && !running) return cloud.sync(); } } catch { /* the next sync reports it */ }
  },
  // When and where the cloud copy was saved.
  async info() { const l = (await Promise.all(["notebook", "workbench"].map(head))).filter(Boolean).sort((a, b) => a.at < b.at ? 1 : -1); return l[0] ? { at: l[0].at, device: l[0].device } : null; },
  device,
  // The version history uses these with its own documents. Paths start inside the owner's own space.
  store: {
    path: p => `${DOCS}/users/${user.uid}/${p}`,
    get: p => call("GET", cloud.store.path(p)),
    list: p => call("GET", cloud.store.path(p) + "?pageSize=200&orderBy=" + encodeURIComponent("at desc")),
    commit: writes => call("POST", `${DOCS}:commit`, { writes })
  },
  pending: () => !!(link.notebook?.dirty || link.workbench?.dirty),
  idle: () => clearTimeout(timer),
  async signOut() { clearTimeout(timer); await auth.signOut(); user = null; },
  // Deletes both encrypted copies from the database.
  async wipe() {
    for (const name of ["notebook", "workbench"]) {
      const h = await head(name); if (!h) continue;
      await call("POST", `${DOCS}:commit`, { writes: [{ delete: doc(name) }, ...Array.from({ length: h.n }, (_, i) => ({ delete: `${doc(name)}/parts/${h.rev}-${i}` }))] });
    }
    link = { uid: user.uid }; keep();
  },
  // After this device forgets its copy, the next sign-in downloads it again.
  unlink() { link = { uid: user.uid }; keep(); }
};

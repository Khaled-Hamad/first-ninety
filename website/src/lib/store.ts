import { useSyncExternalStore } from "react";
import * as box from "./crypto";
import { cloud, CloudError, DEMO } from "./cloud";
import { merge3 } from "./merge";
import { dueCounts, type State } from "./model";
import { sample } from "./sample";
import { trace } from "./hist";
import { forgetOutside } from "./outside";
import { morph, settle } from "../ui/motion";

type Phase = "loading" | "out" | "code" | "new" | "locked" | "open";
type Status = { kind: "ok" | "wait" | "bad"; text: string };
type Toast = { id: number; text: string; undo?: () => void };
type View = { phase: Phase; S: State | null; status: Status; toast: Toast | null; email: string; recovery: string; renew: boolean; why: string };
type Cache = { user: string; rev: number | null; box: string; base: string; dirty: boolean };
const CACHE = "manager360.cache", none: Status = { kind: "ok", text: "" };
let view: View = { phase: "loading", S: null, status: none, toast: null, email: "", recovery: "", renew: false, why: "" };
let keys: box.Keys | null = null, user = "", rev: number | null = null, base = "", boxNow = "", timer = 0, saving: Promise<void> | null = null, dirty = false, edits = 0, toastTimer = 0;
const subs = new Set<() => void>(), locks = new Set<() => void>();
// Opening the records moves from the lock screen into the page. Locking never does, so nothing stays on screen.
const set = (v: Partial<View>) => { const opens = v.phase === "open" && view.phase !== "open" && view.phase !== "loading"; view = { ...view, ...v }; const tell = () => subs.forEach(f => f()); if (opens) morph(tell, "open"); else tell(); };
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => view);

const cached = (): Cache | null => { try { const c = JSON.parse(localStorage.getItem(CACHE)!) as Cache; return c?.user === user ? c : null; } catch { return null; } };
const cache = (b: string, baseBox: string) => { try { localStorage.setItem(CACHE, JSON.stringify({ user, rev, box: b, base: baseBox, dirty } satisfies Cache)); } catch { /* full or blocked: the copy on the server is enough */ } };
let baseBox = "", recKey = ""; // the recovery key just used, kept only until a new passphrase is set or declined

export const store = {
  get: () => view,
  onLock(f: () => void) { locks.add(f); },
  toast(text: string, undo?: () => void) { clearTimeout(toastTimer); set({ toast: { id: Date.now(), text, undo } }); toastTimer = window.setTimeout(() => set({ toast: null }), undo ? 7000 : 3500); },
  hush() { clearTimeout(toastTimer); set({ toast: null }); },

  // Where to start: signed out, a first visit, or locked records.
  async start() {
    if (DEMO) return set({ phase: "out" });
    try {
      const u = await cloud.user(); if (!u) { user = ""; keys = null; if (cloud.problem) location.hash = "signin"; return set({ phase: "out", S: null, email: "" }); }
      if (user === u.id && view.phase === "open") return;
      user = u.id; set({ email: u.email ?? "" });
      // Without the second step the server shows nothing, which must never look like an empty workspace.
      const c = cached(), step = await cloud.step();
      if (step === "out") { await cloud.signOut().catch(() => {}); user = ""; location.hash = "signin"; return set({ phase: "out", S: null, email: "" }); }
      if (step === "code") return set({ phase: "code", S: null, status: none });
      try { const r = await cloud.load(); if (c?.dirty) { boxNow = c.box; rev = c.rev; } else if (r) { boxNow = r.box; rev = r.rev; } else if (step === "unknown") throw new CloudError("offline"); else { boxNow = ""; rev = null; } }
      catch (e) { if (!c) throw e; boxNow = c.box; rev = c.rev; }
      baseBox = c?.dirty ? c.base : boxNow; dirty = !!c?.dirty;
      set({ phase: boxNow ? "locked" : "new", status: none });
    } catch { set({ phase: "out", status: { kind: "bad", text: "Couldn't reach the server. Check your connection and reload." } }); }
  },
  demo(S = sample()) { set({ phase: "open", S, status: { kind: "ok", text: "Sample team, nothing is saved" }, email: "" }); },

  async create(passphrase: string, S: State) {
    const made = await box.create(passphrase), sealed = await box.seal(JSON.stringify(S), made.keys);
    rev = await cloud.save(sealed, null); keys = made.keys; boxNow = baseBox = sealed; base = JSON.stringify(S); dirty = false; cache(sealed, sealed);
    set({ phase: "open", S, status: { kind: "ok", text: "Saved" }, recovery: made.recovery });
  },
  seenRecovery() { set({ recovery: "" }); },
  async unlock(secret: string, how: "pass" | "rec") {
    const got = await box.unlock(boxNow, secret, how); keys = got.keys;
    base = baseBox === boxNow || !baseBox ? got.text : await box.open(baseBox, keys.key);
    recKey = how === "rec" ? secret : "";
    set({ phase: "open", S: JSON.parse(got.text), status: { kind: "ok", text: "Saved" }, renew: !!recKey });
    if (dirty) store.saveSoon(0); else void store.look();
  },
  // After the recovery key was used: a new passphrase without the old one.
  async renew(next: string) { await store.changePassphrase(recKey, "rec", next); store.keepOld(); },
  keepOld() { recKey = ""; set({ renew: false }); },
  uid: () => user, rev: () => rev,
  // What is being typed is handed over first. A slow network doesn't hold the lock open: the sealed copy is already on this device.
  async lock(why = "") { (document.activeElement as HTMLElement | null)?.blur?.(); if (dirty) await Promise.race([store.flush(), new Promise(ok => setTimeout(ok, 3000))]); keys = null; base = recKey = ""; clearTimeout(timer); locks.forEach(f => f()); if (DEMO) return set({ phase: "out", S: null }); set({ phase: boxNow ? "locked" : "new", S: null, toast: null, recovery: "", renew: false, why }); },
  async signOut() { await store.lock(); if (!dirty) localStorage.removeItem(CACHE); forgetOutside(); await cloud.signOut(); user = ""; set({ phase: "out", S: null, email: "" }); },

  edit(f: (S: State) => void) { if (!view.S) return; const S = structuredClone(view.S); f(S); trace(S, view.S); store.put(S); },
  // An edit that can be taken back from the message.
  act(text: string, f: (S: State) => void) { const was = view.S!; settle(); store.edit(f); store.toast(text, () => store.put(structuredClone(was))); },
  put(S: State) { set({ S }); edits++; if (DEMO) return; dirty = true; set({ status: { kind: "wait", text: "Saving…" } }); store.saveSoon(900); },
  saveSoon(ms: number) { clearTimeout(timer); timer = window.setTimeout(() => void store.flush(), ms); },
  async flush() { clearTimeout(timer); while (saving) await saving; if (!dirty || !keys || !view.S) return; saving = save().finally(() => { saving = null; }); await saving; },
  // Looks for changes from other devices.
  async look() {
    if (DEMO || view.phase !== "open" || saving || dirty || !keys) return;
    try { const n = await cloud.head(); if (n !== null && n !== rev && !dirty && !saving) { const r = await cloud.load(), seen = edits; if (!r) return; const text = await box.open(r.box, keys!.key); if (edits !== seen || !keys) return; adopt(r.box); rev = r.rev; base = text; boxNow = baseBox = r.box; cache(r.box, r.box); set({ S: JSON.parse(text), status: { kind: "ok", text: "Updated from " + (r.device || "another device") } }); } } catch { /* tried again later */ }
  },
  // Text kept on this device only, such as a company template.
  sealLocal: (text: string) => keys ? box.seal(text, keys) : Promise.resolve(text), openLocal: (text: string) => keys ? box.open(text, keys.key) : Promise.resolve(text),
  /* versions, backups and the passphrase */
  sealed: async () => { await store.flush(); return boxNow; },
  async keep(name: string) { await store.flush(); await cloud.keep(name, boxNow, rev ?? 1); },
  async openVersion(id: string) { return JSON.parse(await box.open(await cloud.version(id), keys!.key)) as State; },
  async openFile(text: string, secret: string, how: "pass" | "rec") { return JSON.parse((await box.unlock(text, secret, how)).text) as State; },
  async changePassphrase(secret: string, how: "pass" | "rec", next: string) { await store.flush(); keys = await box.changePassphrase(boxNow, secret, how, next); dirty = true; await store.flush(); if (dirty) throw new CloudError("offline"); },
  async erase() { await cloud.erase(); localStorage.removeItem(CACHE); forgetOutside(); keys = null; boxNow = baseBox = base = ""; rev = null; dirty = false; set({ phase: "new", S: null }); }
};
// Another device may have changed the passphrase. The records' own key is the same, so the newer seal is taken over.
const adopt = (b: string) => { const p = box.parse(b); keys = { key: keys!.key, pass: p.pass, rec: p.rec }; };

async function save() {
  for (let i = 0; i < 4; i++) {
    const seen = edits, text = JSON.stringify(view.S), sealed = await box.seal(text, keys!);
    boxNow = sealed; cache(sealed, baseBox);
    try {
      rev = await cloud.save(sealed, rev); base = text; baseBox = sealed; dirty = edits !== seen; cache(sealed, sealed);
      set({ status: dirty ? { kind: "wait", text: "Saving…" } : { kind: "ok", text: "Saved" } }); if (dirty) store.saveSoon(600);
      else void cloud.reminders().then(r => r?.enabled ? cloud.setReminders({ ...r, days: dueCounts(view.S!) }) : undefined).catch(() => {});
      return;
    } catch (e) {
      const kind = e instanceof CloudError ? e.kind : "failed";
      if (kind !== "changed") { set({ status: kind === "offline" ? { kind: "wait", text: "Offline. Kept on this device" } : kind === "denied" ? { kind: "bad", text: "Not allowed to save. Sign in again" } : { kind: "bad", text: "Couldn't save. Trying again" } }); store.saveSoon(20000); return; }
      // Another device saved first: combine both, and keep its copy as a version if the same detail was changed twice.
      try {
        const r = await cloud.load(); if (!r) { rev = null; continue; }
        const theirs = await box.open(r.box, keys!.key); let clash = false;
        const S = merge3(JSON.parse(base) as State, view.S!, JSON.parse(theirs) as State, () => { clash = true; });
        if (clash) { await cloud.keep("Before combining with " + device(r.device), r.box, r.rev); store.toast("Two devices changed the same detail. This device's was kept, and the other copy is under Versions."); }
        // A passphrase changed here has to win over the older seal; otherwise take the newer one.
        if (box.parse(r.box).pass.salt !== box.parse(baseBox).pass.salt) adopt(r.box);
        rev = r.rev; base = theirs; baseBox = r.box; set({ S });
      } catch { set({ status: { kind: "bad", text: "Couldn't combine changes. Trying again" } }); store.saveSoon(20000); return; }
    }
  }
  store.saveSoon(5000);
}
const device = (d: string) => d || "another device";

if (!DEMO && typeof window !== "undefined") {
  setInterval(() => { if (document.visibilityState === "visible") void store.look(); }, 30000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void store.look(); else if (dirty) void store.flush(); });
  window.addEventListener("online", () => void store.flush());
  window.addEventListener("beforeunload", e => { if (dirty) e.preventDefault(); });
}

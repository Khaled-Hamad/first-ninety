// Automatic backup files in a folder the person chose. Each file is the same sealed backup as "Save a backup file",
// so it needs the passphrase. Browsers that can't write to a folder (phones, Safari, Firefox) rely on the cloud copies.
import { vault } from "./vault.js?v=21";
const NOTE = "first-ninety.folder", HOUR = 36e5, KEEP = { daily: 7, weekly: 5, monthly: 12 };
// Files from before the name lost its space still count.
const NAME = /^Manager ?360 (daily|weekly|monthly) (\d{4}-\d{2}(?:-\d{2})?)\.json$/;
const pad = n => String(n).padStart(2, "0"), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/* the folder itself is kept apart from the records, because it isn't one */
const db = () => new Promise((ok, no) => { const r = indexedDB.open("first-ninety-folder", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction("f", mode), r = f(t.objectStore("f")); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
const note = () => { try { return JSON.parse(localStorage.getItem(NOTE)); } catch { return null; } };
const keep = n => localStorage.setItem(NOTE, JSON.stringify(n));
const signs = () => (localStorage.getItem(vault.slot) || "").slice(0, 200) + (localStorage.getItem(vault.mark) || "");
let dir = null, busy = null;
const folder = async () => dir ||= await tx("readonly", s => s.get("dir")) || null;

export const names = (now = new Date()) => { const w = new Date(now); w.setDate(w.getDate() - w.getDay()); return { daily: iso(now), weekly: iso(w), monthly: iso(now).slice(0, 7) }; };
// Which of our own files are past their time. Anything else in the folder is left alone.
export function old(files) {
  return Object.entries(KEEP).flatMap(([kind, n]) => files.filter(f => NAME.exec(f)?.[1] === kind).sort((a, b) => { const x = NAME.exec(a)[2], y = NAME.exec(b)[2]; return x < y ? 1 : x > y ? -1 : a < b ? 1 : -1; }).slice(n));
}
async function list(d) { const out = []; for await (const [n, h] of d.entries()) if (h.kind === "file" && NAME.test(n)) out.push(n); return out; }
async function write(d, name, text) {
  const f = await d.getFileHandle(name, { create: true }), w = await f.createWritable(); await w.write(text); await w.close();
  if ((await (await f.getFile()).text()) !== text) throw new Error("not-written"); // a full disk or a sync clash
}

export const backups = {
  can: () => typeof window.showDirectoryPicker === "function",
  on: () => !!note(), info: note,
  async state() { if (!note()) return "off"; try { const d = await folder(); return d ? await d.queryPermission({ mode: "readwrite" }) : "lost"; } catch { return "lost"; } },
  async choose() { // resolves to false when the person closes the picker
    let d; try { d = await window.showDirectoryPicker({ id: "manager360-backups", mode: "readwrite" }); } catch (e) { if (e.name === "AbortError") return false; throw e; }
    await tx("readwrite", s => s.put(d, "dir")); dir = d; keep({ name: d.name }); return true;
  },
  async allow() { const d = await folder(); return !!d && await d.requestPermission({ mode: "readwrite" }) === "granted"; },
  async stop() { localStorage.removeItem(NOTE); dir = null; await tx("readwrite", s => s.delete("dir")).catch(() => {}); },
  // The day's file follows the day's changes, at most once an hour. The week's and month's files are written once and never touched again.
  due() { const n = note(); return !!n && (n.day !== iso(new Date()) || (n.signs !== signs() && Date.now() - (n.at || 0) > HOUR)); },
  run() {
    return busy ||= (async () => {
      const d = await folder(); if (!d || await d.queryPermission({ mode: "readwrite" }) !== "granted") throw new Error("permission");
      const text = await vault.backup(), sig = signs(), want = names(), have = await list(d);
      for (const [kind, day] of Object.entries(want)) { const n = `Manager360 ${kind} ${day}.json`; if (kind === "daily" || !have.some(f => { const m = NAME.exec(f); return m[1] === kind && m[2] === day; })) await write(d, n, text); }
      for (const n of old(await list(d))) await d.removeEntry(n).catch(() => {});
      keep({ ...note(), day: want.daily, at: Date.now(), signs: sig, failed: false });
    })().catch(e => { if (note()) keep({ ...note(), failed: true }); throw e; }).finally(() => { busy = null; });
  },
  async counts() { const f = await list(await folder()); return Object.fromEntries(Object.keys(KEEP).map(k => [k, f.filter(n => NAME.exec(n)[1] === k).length])); }
};

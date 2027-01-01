// Sealed copies in a folder the person chose, written by this browser while the records are open.
// Only Chrome and Edge on a computer let a page do this. The names differ from the current app's files, so both can share a folder.
import { store } from "./store";
export type BackupState = "off" | "granted" | "prompt" | "denied" | "lost";
type Note = { user: string; name: string; day?: string; at?: number; rev?: number | null; failed?: boolean };
type Kind = "daily" | "weekly" | "monthly";
type Dir = FileSystemDirectoryHandle & { queryPermission(o: object): Promise<PermissionState>; requestPermission(o: object): Promise<PermissionState>; entries(): AsyncIterable<[string, FileSystemHandle]> };
const NOTE = "manager360.folder", HOUR = 36e5, RW = { mode: "readwrite" }, KEEP: Record<Kind, number> = { daily: 7, weekly: 5, monthly: 12 };
const NAME = /^Manager360 website (daily|weekly|monthly) (\d{4}-\d{2}(?:-\d{2})?)\.json$/;
const pad = (n: number) => String(n).padStart(2, "0"), iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const db = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open("manager360-folder", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const d = await db(); try { return await new Promise<T>((ok, no) => { const t = d.transaction("f", mode), r = f(t.objectStore("f")); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
// Belongs to one account: another person signing in on this browser never writes here.
const note = (): Note | null => { try { const n = JSON.parse(localStorage.getItem(NOTE)!) as Note; return n?.user === store.uid() ? n : null; } catch { return null; } };
const keep = (n: Note) => { localStorage.setItem(NOTE, JSON.stringify(n)); }, tell = () => dispatchEvent(new Event("backups"));
let dir: Dir | null = null, busy: Promise<void> | null = null;
const folder = async () => dir ??= await tx<Dir | undefined>("readonly", s => s.get("dir")) ?? null;

export const names = (now = new Date()): Record<Kind, string> => { const w = new Date(now); w.setDate(w.getDate() - w.getDay()); return { daily: iso(now), weekly: iso(w), monthly: iso(now).slice(0, 7) }; };
// Our own files that are past their time. Anything else in the folder is left alone.
export const old = (files: string[]) => (Object.keys(KEEP) as Kind[]).flatMap(k => files.filter(f => NAME.exec(f)?.[1] === k).sort().reverse().slice(KEEP[k]));
async function list(d: Dir) { const out: string[] = []; for await (const [n, h] of d.entries()) if (h.kind === "file" && NAME.test(n)) out.push(n); return out; }
async function write(d: Dir, name: string, text: string) {
  const f = await d.getFileHandle(name, { create: true }), w = await f.createWritable(); await w.write(text); await w.close();
  if (await (await f.getFile()).text() !== text) throw new Error("not-written"); // a full disk or a sync clash
}
export const backups = {
  can: () => "showDirectoryPicker" in window, on: () => !!note(), info: note,
  async state(): Promise<BackupState> { if (!note()) return "off"; try { const d = await folder(); return d ? await d.queryPermission(RW) : "lost"; } catch { return "lost"; } },
  async choose() { // false when the person closes the picker
    let d: Dir; try { d = await (window as unknown as { showDirectoryPicker(o: object): Promise<Dir> }).showDirectoryPicker({ id: "manager360-website", ...RW }); } catch (e) { if ((e as Error).name === "AbortError") return false; throw e; }
    await tx("readwrite", s => s.put(d, "dir")); dir = d; keep({ user: store.uid(), name: d.name }); tell(); return true;
  },
  async allow() { const d = await folder(), ok = !!d && await d.requestPermission(RW) === "granted"; tell(); return ok; },
  async stop() { localStorage.removeItem(NOTE); dir = null; await tx("readwrite", s => s.delete("dir")).catch(() => {}); tell(); },
  // The day's file follows the day's changes, at most once an hour. The week's and month's files are written once.
  due() { const n = note(); return !!n && (n.day !== iso(new Date()) || (n.rev !== store.rev() && Date.now() - (n.at ?? 0) > HOUR) || (!!n.failed && Date.now() - (n.at ?? 0) > HOUR)); },
  run() {
    return busy ??= (async () => {
      const d = await folder(); if (!d || await d.queryPermission(RW) !== "granted") throw new Error("permission");
      const text = await store.sealed(), rev = store.rev(), want = names(), have = await list(d); if (!text) throw new Error("nothing");
      for (const [k, day] of Object.entries(want)) { const n = `Manager360 website ${k} ${day}.json`; if (k === "daily" || !have.includes(n)) await write(d, n, text); }
      for (const n of old(await list(d))) await d.removeEntry(n).catch(() => {});
      const now = note(); if (now) keep({ ...now, day: want.daily, at: Date.now(), rev, failed: false });
    })().catch(e => { const n = note(); if (n) keep({ ...n, failed: true }); throw e; }).finally(() => { busy = null; tell(); });
  },
  async counts(): Promise<Record<string, number>> { const d = await folder(), f = d ? await list(d) : []; return Object.fromEntries(Object.keys(KEEP).map(k => [k, f.filter(n => NAME.exec(n)![1] === k).length])); }
};

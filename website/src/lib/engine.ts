// The current app's own file builders, templates and import, loaded only when one of them is used. They work on a copy of the records in the app's shape.
import { download } from "./files/save";
import { office } from "./files/office";
import { fromOld, toOld } from "./old";
import { store } from "./store";
import type { Brand } from "./more";
import type { State } from "./model";
import { nameOf, type Range } from "./period";
import { last, recent, slice } from "./slice";

const box = { today: "", out: [] as { blob: Blob; name: string }[], log: [] as { text: string; kind: string }[], say: (_: string) => {}, disk: {
  // A company template stays on this device, sealed with the records' own key.
  async get(k: string) { const t = await idb<string | undefined>("readonly", s => s.get(k)); if (!t) return null; try { return JSON.parse(await store.openLocal(t), (key, v) => key === "data" ? bytes(v) : v); } catch { return null; } },
  async set(k: string, v: any) { const t = await store.sealLocal(JSON.stringify({ ...v, data: b64(v.data) })); await idb("readwrite", s => s.put(t, k)); }, async del(k: string) { await idb("readwrite", s => s.delete(k)); } } };
const b64 = (b: ArrayBuffer) => { const u = new Uint8Array(b); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); }, bytes = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const idb = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> => { const d = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open("manager360-templates", 1); r.onupgradeneeded = () => r.result.createObjectStore("t"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); try { return await new Promise<T>((ok, no) => { const t = d.transaction("t", mode), r = f(t.objectStore("t")); t.oncomplete = () => ok(r.result as T); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };

let made: Promise<any> | null = null, seen: State | null = null;
export const load = () => made ??= import("virtual:engine").then(m => m.default(box)).catch(e => { made = null; throw e; });
// The engine with these records in it.
export async function engine(S: State, fresh = false) { const E = await load(); if (seen !== S || fresh) { E.set(toOld(S)); seen = S; } return E; }
export type Made = { path: string; blob: Blob };
const base = (p: string) => p.split("/").pop()!;
// Makes one or more files. One comes as it is, several come in one zip with folders.
export async function make(S: State, what: string, d: Record<string, string> = {}, say = (_: string) => {}, r: Range | null = null): Promise<{ name: string; blob: Blob; n: number } | null> {
  // For a chosen period the files are made from the records of that time, as if today were its last day.
  const end = r ? last(r) : ""; if (r) { S = scoped(S, r); box.today = end; } else if (what.startsWith("lead-")) S = recent(S); const tag = r ? ` (${word(nameOf(S, r))})` : "", named = (n: string) => n.includes(tag) ? n : n.replace(/(\.\w+)?$/, e => tag + e);
  const E = await engine(S, true); box.say = say; box.log.length = 0;
  try { const l = await E.files(what, d) as Made[] | null; if (!l?.length) throw new Error(box.log.at(-1)?.text || "There is nothing to put in this file yet.");
    for (const f of l) f.blob = await office(f.path, f.blob);
    if (l.length === 1) return { name: named(base(l[0].path)), blob: l[0].blob, n: 1 };
    const Z = (await import("jszip")).default, z = new Z(); for (const f of l) z.file(f.path, f.blob); return { name: named(E.zipName(what, d)), blob: await z.generateAsync({ type: "blob", compression: "DEFLATE" }), n: l.length }; } finally { box.say = () => {}; if (r) { box.today = ""; seen = null; } }
}
// The records of one period, with its name beside the team's, which every file shows on its first page.
export const scoped = (S: State, r: Range): State => { const T = slice(S, r); return { ...T, me: { ...T.me, team: `${T.me.team || "Team"} (${nameOf(S, r)})` } }; };
export const word = (t: string) => t.replace(/[\\/:*?"<>|]/g, "-");
export async function template(S: State, kind: string, topic = "") { const E = await engine(S, true); box.out.length = 0; await E.templates(kind, topic); for (const f of box.out) download(f.name, f.blob); }
// A company file: its colours, fonts and logo go to the records, the file itself stays here as the base for new files.
export async function brand(S: State, f: (E: any) => unknown): Promise<{ brand: Brand; text: string }> { const E = await engine(S, true), text = String(await f(E) ?? ""), { on: _, accent1, ...b } = structuredClone(E.get().brand); seen = null; return { brand: { ...b, accent: accent1 }, text }; }
export type Sheet = { name: string; an: { topic: { id: string } | null; headerRow: number }; include: boolean; ignored: boolean; mode: string; create: boolean; result: null | { rows: { r: number; status: "new" | "update" | "skip" | "error"; what: string; msg: string; warn: boolean }[]; notes: string[]; counts: Record<string, number>; examples: number } };
export type Topic = { id: string; title: string; desc: string; group: string; existing: string; modes: [string, string][] };
export async function runImport(S: State) { const E = await engine(S), was = structuredClone(E.get()), text = E.run() as string, now = structuredClone(E.get()); seen = null; return { S: fromOld(S, was, now), text: text.replace(/ Use Undo.*$/, "").replace(/\s*—\s*/g, ", ") }; }

/* where finished files go */
type Kept = { name: string; blob: Blob; n: number };
type Dir = FileSystemDirectoryHandle & { queryPermission(o: object): Promise<PermissionState>; requestPermission(o: object): Promise<PermissionState> };
let kept: Kept[] = []; const RW = { mode: "readwrite" }, W = () => window as any;
const dirOf = () => idb<Dir | undefined>("readonly", s => s.get("dir")).catch(() => undefined);
async function write(d: FileSystemDirectoryHandle, path: string, blob: Blob) { const p = path.split("/").map(x => x.replace(/[\\:*?"<>|]/g, " ")), n = p.pop()!; for (const x of p) d = await d.getDirectoryHandle(x, { create: true }); const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(blob); await w.close(); }
export const files = {
  list: () => kept, clear() { kept = []; seen = null; },
  // Returns the folder's name when the file went there.
  async hand(f: Kept) { kept = [f, ...kept.filter(x => x.name !== f.name)].slice(0, 20); dispatchEvent(new Event("files")); const d = await dirOf(); try { if (d && (await d.queryPermission(RW) === "granted" || await d.requestPermission(RW) === "granted")) { if (f.n > 1) { const z = await (await import("jszip")).default.loadAsync(f.blob); for (const x of Object.values(z.files)) if (!x.dir) await write(d, x.name, await x.async("blob")); } else await write(d, f.name, f.blob); return d.name; } } catch { store.toast("The folder couldn't be used, so the file is in your downloads"); } download(f.name, f.blob); return ""; },
  again: async (f: Kept) => download(f.name, f.blob), canPick: () => "showSaveFilePicker" in window, canFolder: () => "showDirectoryPicker" in window,
  async saveAs(f: Kept) { try { const h = await W().showSaveFilePicker({ suggestedName: f.name }), w = await h.createWritable(); await w.write(f.blob); await w.close(); store.toast("Saved"); } catch (e) { if ((e as Error).name !== "AbortError") download(f.name, f.blob); } },
  async folder() { return (await dirOf())?.name ?? ""; }, async noFolder() { await idb("readwrite", s => s.delete("dir")); },
  async pickFolder() { try { const d = await W().showDirectoryPicker({ id: "manager360-files", ...RW }); await idb("readwrite", s => s.put(d, "dir")); return d.name as string; } catch { return ""; } },
  async templates() { const k = await idb<string[]>("readonly", s => s.getAllKeys()).catch(() => [] as string[]); return { pptx: k.includes("tpl.pptx"), docx: k.includes("tpl.docx") } as Record<string, boolean>; }, dropTemplate: async (k: string) => { await idb("readwrite", s => s.delete("tpl." + k)).catch(() => {}); }
};
// Nothing from the open records is left behind when they are locked.
store.onLock(() => { files.clear(); void made?.then(e => e.set(null)); });
// The app writes its charts as text with every value escaped. As a second safeguard, anything that could run or load something is taken out before it is shown.
export function seal(html: string) {
  const d = new DOMParser().parseFromString(html, "text/html"); d.querySelectorAll("script,iframe,object,embed,link,meta,form,base,foreignObject,animate,set,use").forEach(e => e.remove());
  d.querySelectorAll("*").forEach(e => { for (const a of [...e.attributes]) if (/^on/i.test(a.name) || (/^(href|src|xlink:href|action|formaction)$/i.test(a.name) && !/^(#|data:image\/)/i.test(a.value))) e.removeAttribute(a.name); }); return d.body.innerHTML;
}

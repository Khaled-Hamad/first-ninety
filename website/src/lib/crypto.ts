// Everything is sealed here before it leaves the page, and opened only here.
// A random data key seals the records. That key is itself sealed twice: once with the passphrase and once with
// the recovery key. Changing the passphrase re-seals the small key only, so earlier copies still open.
const ROUNDS = 600_000;
const enc = new TextEncoder(), dec = new TextDecoder();
type Sealed = { iv: string; data: string };
type Wrap = Sealed & { salt: string };
export type Box = Sealed & { app: "manager360"; v: 3; rounds: number; pass: Wrap; rec: Wrap };
export type Keys = { key: CryptoKey; pass: Wrap; rec: Wrap };

export const b64 = (b: ArrayBuffer | Uint8Array) => { const u = b instanceof Uint8Array ? b : new Uint8Array(b); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
export const bytes = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const pipe = async (data: BlobPart, stream: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer());

export async function derive(secret: string, salt: Uint8Array<ArrayBuffer>, rounds = ROUNDS) {
  const raw = await crypto.subtle.importKey("raw", enc.encode(secret.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds }, raw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function wrap(raw: Uint8Array<ArrayBuffer>, secret: string): Promise<Wrap> {
  const salt = random(16), iv = random(12);
  return { salt: b64(salt), iv: b64(iv), data: b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await derive(secret, salt), raw)) };
}
const unwrap = async (w: Wrap, secret: string) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(w.iv) }, await derive(secret, bytes(w.salt)), bytes(w.data)));
const use = (raw: Uint8Array<ArrayBuffer>) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);

// 30 letters and digits without look-alikes, about 150 bits. Spaces, dashes and case don't matter when typing it in.
const SIGNS = "ABCDEFGHJKMNPQRSTVWXYZ23456789".padEnd(32, "+=");
export function newRecoveryKey() { let s = ""; while (s.length < 30) { const v = random(1)[0] & 31; if (v < 30) s += SIGNS[v]; } return s.match(/.{5}/g)!.join("-"); }
export const tidyRecovery = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

export async function create(passphrase: string): Promise<{ keys: Keys; recovery: string }> {
  const raw = random(32), recovery = newRecoveryKey();
  const [pass, rec] = await Promise.all([wrap(raw, passphrase), wrap(raw, tidyRecovery(recovery))]);
  return { keys: { key: await use(raw), pass, rec }, recovery };
}
export async function seal(text: string, k: Keys): Promise<string> {
  const iv = random(12), data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k.key, await pipe(text, new CompressionStream("gzip")));
  return JSON.stringify({ app: "manager360", v: 3, rounds: ROUNDS, pass: k.pass, rec: k.rec, iv: b64(iv), data: b64(data) } satisfies Box);
}
export function parse(text: string): Box {
  const b = JSON.parse(text); if (b?.app !== "manager360" || b.v !== 3 || b.rounds !== ROUNDS || !b.pass?.salt || !b.rec?.salt || !b.iv || !b.data) throw new Error("not-a-box"); return b;
}
export async function open(text: string, key: CryptoKey): Promise<string> {
  const b = parse(text); return dec.decode(await pipe(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(b.iv) }, key, bytes(b.data)), new DecompressionStream("gzip")));
}
// Opens a box with either secret. Throws if it is the wrong one.
export async function unlock(text: string, secret: string, how: "pass" | "rec" = "pass"): Promise<{ text: string; keys: Keys }> {
  const b = parse(text), key = await use(await unwrap(b[how], how === "rec" ? tidyRecovery(secret) : secret));
  return { text: await open(text, key), keys: { key, pass: b.pass, rec: b.rec } };
}
// A new passphrase, proved with the old one or the recovery key. The recovery key stays the same.
export async function changePassphrase(text: string, secret: string, how: "pass" | "rec", next: string): Promise<Keys> {
  const b = parse(text), raw = await unwrap(b[how], how === "rec" ? tidyRecovery(secret) : secret);
  return { key: await use(raw), pass: await wrap(raw, next), rec: b.rec };
}

/* backups made by the current app: the notebook and the team records, both sealed with one passphrase */
type Old = Sealed & { app: string; v: number; rounds: number; salt: string };
export async function openOldBackup(text: string, passphrase: string): Promise<{ notebook: any; workbench: any }> {
  const o = JSON.parse(text), book = o?.kind === "backup" ? JSON.parse(o.notebook) as Old : o as Old, wb = o?.kind === "backup" && o.workbench ? JSON.parse(o.workbench) as Old : null;
  const ok = (b: Old) => b?.app === "first-ninety" && [1, 2].includes(b.v) && b.rounds === ROUNDS && b.salt && b.iv && b.data;
  if (!ok(book) || (wb && !ok(wb))) throw new Error("not-a-backup");
  const read = async (b: Old) => { const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(b.iv) }, await derive(passphrase, bytes(b.salt)), bytes(b.data)); return JSON.parse(dec.decode(b.v === 2 ? await pipe(plain, new DecompressionStream("gzip")) : plain)); };
  return { notebook: await read(book), workbench: wb ? await read(wb) : null };
}

// Everything the user types is encrypted here before it touches storage or the network.
// The passphrase is never stored or sent. Two things are kept: the notebook, and the team records.
const SLOT = "first-ninety.vault", MARK = "first-ninety.wb";
const ROUNDS = 600000;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = buf => { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pipe = async (data, stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());

let key = null, salt = null, queue = Promise.resolve();

async function derive(passphrase, saltBytes) {
  const raw = await crypto.subtle.importKey("raw", enc.encode(passphrase.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations: ROUNDS }, raw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
function check(box) {
  if (!box || box.app !== "first-ninety" || ![1, 2].includes(box.v) || !box.salt || !box.iv || !box.data || box.rounds !== ROUNDS) throw new Error("not-a-backup");
  return box;
}
async function openBox(box, k) {
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(box.iv) }, k, bytes(box.data));
  return dec.decode(box.v === 2 ? await pipe(plain, new DecompressionStream("gzip")) : plain);
}
async function seal(text, k = key, s = salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, await pipe(enc.encode(text), new CompressionStream("gzip")));
  return JSON.stringify({ app: "first-ninety", v: 2, rounds: ROUNDS, salt: b64(s), iv: b64(iv), data: b64(data) });
}
// Company templates are binary, so they need a text form before they are encrypted.
const pack = v => JSON.stringify(v, (_, x) => x instanceof ArrayBuffer ? { $bytes: b64(x) } : x);
const unpack = t => JSON.parse(t, (_, x) => x && typeof x === "object" && typeof x.$bytes === "string" ? bytes(x.$bytes).buffer : x);

/* encrypted team records, in IndexedDB because they can be large */
let dbp = null;
const db = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open("first-ninety", 1); r.onupgradeneeded = () => r.result.createObjectStore("sealed"); r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); }; });
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction("sealed", mode), r = f(t.objectStore("sealed")); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
const rawGet = k => tx("readonly", s => s.get(k)), rawSet = (k, v) => tx("readwrite", s => s.put(v, k)), rawDel = k => tx("readwrite", s => s.delete(k)), rawKeys = () => tx("readonly", s => s.getAllKeys());
const mark = () => localStorage.setItem(MARK, crypto.randomUUID()); // tells other tabs the records changed

export const vault = {
  slot: SLOT, mark: MARK,
  exists: () => !!localStorage.getItem(SLOT),
  async create(passphrase, state) {
    const s = crypto.getRandomValues(new Uint8Array(16)), k = await derive(passphrase, s);
    localStorage.setItem(SLOT, await seal(JSON.stringify(state), k, s));
    key = k; salt = s;
  },
  async changePassphrase(passphrase, state) {
    await queue;
    const s = crypto.getRandomValues(new Uint8Array(16)), k = await derive(passphrase, s), next = [];
    for (const name of await rawKeys()) next.push([name, await seal(await openBox(JSON.parse(await rawGet(name)), key), k, s)]);
    const book = await seal(JSON.stringify(state), k, s);
    await tx("readwrite", st => { for (const [n, v] of next) st.put(v, n); });
    localStorage.setItem(SLOT, book); mark();
    key = k; salt = s;
  },
  async unlock(passphrase) {
    const box = check(JSON.parse(localStorage.getItem(SLOT))), s = bytes(box.salt), k = await derive(passphrase, s);
    const state = JSON.parse(await openBox(box, k));
    key = k; salt = s; return state;
  },
  /* for unlocking with the device: the key itself, only after the passphrase was typed */
  async bits(passphrase) {
    const box = check(JSON.parse(localStorage.getItem(SLOT))), s = bytes(box.salt), raw = await crypto.subtle.importKey("raw", enc.encode(passphrase.normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
    const k = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: s, iterations: ROUNDS }, raw, 256);
    await openBox(box, await crypto.subtle.importKey("raw", k, "AES-GCM", false, ["decrypt"])); return { key: k, salt: box.salt };
  },
  async unlockWith(raw) {
    const box = check(JSON.parse(localStorage.getItem(SLOT))), k = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]), state = JSON.parse(await openBox(box, k));
    key = k; salt = bytes(box.salt); return state;
  },
  saltIs(s) { try { return JSON.parse(localStorage.getItem(SLOT)).salt === s; } catch { return false; } },
  save(state) {
    if (!key) return Promise.resolve();
    // Writes run one after another so an older save can never land last.
    const run = queue.then(async () => { if (key) localStorage.setItem(SLOT, await seal(JSON.stringify(state))); });
    queue = run.catch(() => {});
    return run;
  },
  settled: () => queue,
  lock() { key = null; salt = null; },
  async verify(passphrase) { try { const box = JSON.parse(localStorage.getItem(SLOT)); await openBox(box, await derive(passphrase, bytes(box.salt))); return true; } catch { return false; } },
  // Reads a copy from the cloud with the current key. Fails if it was saved with another passphrase.
  async read(text) { const box = check(JSON.parse(text)); if (box.salt !== b64(salt)) throw new Error("other-passphrase"); return openBox(box, key); },
  raw: async name => name === "notebook" ? localStorage.getItem(SLOT) : (await rawGet(name)) || null,
  async setRaw(name, text) { check(JSON.parse(text)); if (name === "notebook") localStorage.setItem(SLOT, text); else { await rawSet(name, text); mark(); } },
  /* small sealed extras: the last matched copies, and earlier versions */
  seal: text => { if (!key) throw new Error("locked"); return seal(text); },
  put: rawSet, drop: rawDel, get: async k => (await rawGet(k)) || null,
  keys: async prefix => (await rawKeys()).filter(k => String(k).startsWith(prefix)),
  // Removes everything from this device. The copy in the cloud stays.
  async forget() { await queue; localStorage.removeItem("first-ninety.quick"); localStorage.removeItem(SLOT); localStorage.removeItem(MARK); await tx("readwrite", s => s.clear()); },
  /* used by the team records */
  async getItem(name) { const t = await rawGet(name); return t ? unpack(await openBox(JSON.parse(t), key)) : null; },
  async setItem(name, value) { if (!key) throw new Error("locked"); await rawSet(name, await seal(pack(value))); mark(); },
  async delItem(name) { await rawDel(name); mark(); },
  /* backups hold both, still encrypted */
  async backup() { return JSON.stringify({ app: "first-ninety", kind: "backup", notebook: localStorage.getItem(SLOT), workbench: (await rawGet("workbench")) || null }); },
  async restore(text, passphrase) {
    const o = JSON.parse(text), book = o.kind === "backup" ? o.notebook : text, wb = o.kind === "backup" ? o.workbench : null;
    const box = check(JSON.parse(book)), s = bytes(box.salt), k = await derive(passphrase, s), state = JSON.parse(await openBox(box, k));
    if (wb) await openBox(check(JSON.parse(wb)), k); // both must open before anything is replaced
    // Earlier versions stay only if the restored records use the same passphrase.
    const now = localStorage.getItem(SLOT), keepOld = now && JSON.parse(now).salt === box.salt, names = await rawKeys();
    await tx("readwrite", st => { for (const n of names) if (!keepOld || !/^v(er|meta):/.test(n)) st.delete(n); if (wb) st.put(wb, "workbench"); });
    localStorage.setItem(SLOT, book); mark();
    key = k; salt = s; return { state, workbench: !!wb };
  },
  async erase() { this.lock(); localStorage.removeItem("first-ninety.quick"); localStorage.removeItem(SLOT); await tx("readwrite", s => s.clear()); localStorage.removeItem(MARK); }
};

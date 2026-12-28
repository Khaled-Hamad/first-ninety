// Everything the user types is encrypted here before it touches storage.
// The passphrase is never stored, and no code in this app sends data anywhere.
const SLOT = "first-ninety.vault";
const ROUNDS = 600000;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = buf => { let s = ""; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s); };
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

let key = null, salt = null, queue = Promise.resolve();

async function derive(passphrase, saltBytes, rounds) {
  const raw = await crypto.subtle.importKey("raw", enc.encode(passphrase.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations: rounds }, raw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
function check(box) {
  if (!box || box.app !== "first-ninety" || box.v !== 1 || !box.salt || !box.iv || !box.data || box.rounds !== ROUNDS) throw new Error("not-a-backup");
  return box;
}
async function open(box, passphrase) {
  check(box);
  const s = bytes(box.salt), k = await derive(passphrase, s, box.rounds);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(box.iv) }, k, bytes(box.data));
  return { state: JSON.parse(dec.decode(plain)), k, s };
}
async function write(state) {
  const k = key, s = salt, text = enc.encode(JSON.stringify(state));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, text);
  localStorage.setItem(SLOT, JSON.stringify({ app: "first-ninety", v: 1, rounds: ROUNDS, salt: b64(s), iv: b64(iv), data: b64(data) }));
}
export const vault = {
  slot: SLOT,
  exists: () => !!localStorage.getItem(SLOT),
  async create(passphrase, state) {
    salt = crypto.getRandomValues(new Uint8Array(16));
    key = await derive(passphrase, salt, ROUNDS);
    await write(state);
  },
  async unlock(passphrase) {
    const r = await open(JSON.parse(localStorage.getItem(SLOT)), passphrase);
    key = r.k; salt = r.s; return r.state;
  },
  save(state) {
    if (!key) return Promise.resolve();
    // Writes run one after another so an older save can never land last.
    const run = queue.then(() => key ? write(state) : undefined);
    queue = run.catch(() => {});
    return run;
  },
  settled: () => queue,
  lock() { key = null; salt = null; },
  raw: () => localStorage.getItem(SLOT),
  async restore(text, passphrase) {
    const r = await open(JSON.parse(text), passphrase);
    localStorage.setItem(SLOT, text);
    key = r.k; salt = r.s; return r.state;
  },
  async verify(passphrase) { try { await open(JSON.parse(localStorage.getItem(SLOT)), passphrase); return true; } catch { return false; } },
  erase() { this.lock(); localStorage.removeItem(SLOT); }
};

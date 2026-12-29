// Unlocking with Face ID, a fingerprint or the device PIN. Optional, and only for the device it was turned on for.
// The device's passkey gives a secret that never leaves it unprompted. That secret seals the encryption key here.
// The passphrase itself is not stored, and nothing about this goes to the cloud.
import { vault } from "./vault.js?v=16";
const SLOT = "first-ninety.quick", DAYS = 30, enc = new TextEncoder();
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), rand = n => crypto.getRandomValues(new Uint8Array(n));
const read = () => { try { return JSON.parse(localStorage.getItem(SLOT)); } catch { return null; } };
async function wrapKey(secret) {
  const raw = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: enc.encode("manager-360 quick unlock") }, raw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
const prfOf = (cred, need) => { const r = cred?.getClientExtensionResults?.().prf?.results?.first; if (!r && need) throw new Error("unsupported"); return r; };
const ask = (id, salt) => navigator.credentials.get({ publicKey: { challenge: rand(32), userVerification: "required", timeout: 60000, allowCredentials: [{ type: "public-key", id, transports: ["internal"] }], extensions: { prf: { eval: { first: salt } } } } });

export const quick = {
  name: /iPhone|iPad/.test(navigator.userAgent) ? "Face ID or Touch ID" : /Mac/.test(navigator.userAgent) ? "Touch ID" : /Windows/.test(navigator.userAgent) ? "Windows Hello" : "your fingerprint or screen lock",
  able: async () => { try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } },
  on: () => !!read(),
  // Once a month the passphrase is asked for again, so it isn't forgotten.
  due: () => { const q = read(); return !!q && Date.now() - q.typed > DAYS * 864e5; },
  typed() { const q = read(); if (q) { q.typed = Date.now(); localStorage.setItem(SLOT, JSON.stringify(q)); } },
  ready() { const q = read(); return !!q && !quick.due() && vault.saltIs(q.vault); },
  stale() { const q = read(); return !!q && vault.exists() && !vault.saltIs(q.vault); },
  off() { localStorage.removeItem(SLOT); },
  // Runs again from where it stopped, because some browsers want a fresh tap for each prompt.
  // Returns true when it's on, or false when the device needs to confirm once more.
  setup(email) {
    const salt = rand(32); let bits, cred, secret;
    return {
      check: async passphrase => { bits = await vault.bits(passphrase); }, // throws if the passphrase is wrong
      async go() {
        if (!cred) {
          cred = await navigator.credentials.create({ publicKey: {
            rp: { name: "Manager 360" }, user: { id: rand(16), name: email || "Manager 360", displayName: "Manager 360" }, challenge: rand(32), pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
            authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "preferred", userVerification: "required" }, timeout: 60000, extensions: { prf: { eval: { first: salt } } } } });
          if (!cred.getClientExtensionResults().prf?.enabled) throw new Error("unsupported");
          secret = prfOf(cred); if (!secret) return false;
        }
        secret ||= prfOf(await ask(cred.rawId, salt), true);
        const iv = rand(12), data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await wrapKey(secret), bits.key);
        localStorage.setItem(SLOT, JSON.stringify({ v: 1, id: b64(cred.rawId), salt: b64(salt), iv: b64(iv), data: b64(data), vault: bits.salt, typed: Date.now() }));
        new Uint8Array(bits.key).fill(0); return true;
      }
    };
  },
  async unlock() {
    const q = read(), secret = prfOf(await ask(bytes(q.id), bytes(q.salt)), true);
    return vault.unlockWith(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(q.iv) }, await wrapKey(secret), bytes(q.data)));
  }
};

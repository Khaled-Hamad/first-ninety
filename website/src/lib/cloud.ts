// The backend, seen from the page: sign-in, the sealed records, earlier versions and reminders.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined, key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;
export const DEMO = import.meta.env.MODE === "demo";
export const online = !DEMO && !!url && !!key;
let client: SupabaseClient | null = null;
// "implicit" lets a link finish in any browser. With "pkce" a refused request for another link also broke the link already sent.
const sb = () => client ??= createClient(url!, key!, { auth: { flowType: "implicit", detectSessionInUrl: true, persistSession: true } });
const back = () => location.origin + "/";
// An emailed link that failed comes back with an error in the address. It is read once, then removed.
export type LinkProblem = "" | "old" | "google" | "azure";
export type Provider = "google" | "azure";
export type Ways = { google: boolean; azure: boolean; passkey: boolean };
export type Factor = { id: string; name: string; made: string };
const arrived = (): LinkProblem => { const all = [new URLSearchParams(location.search), new URLSearchParams(location.hash.slice(1))]; if (!all.some(p => p.has("error") || p.has("error_code"))) return ""; const code = all.map(p => p.get("error_code")).find(Boolean) ?? ""; history.replaceState(null, "", location.pathname); const s = SENT.get(); return s && !s.email ? s.by ?? "google" : code === "otp_expired" || s ? "old" : "google"; };
// The last link asked for in this browser, so a reload still says which email to open.
type Sent = { email: string; at: number; by?: Provider };
const JOIN = "manager360.join", KEY = "manager360.sent", hold = (v: Sent | null) => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* blocked: the page just forgets it */ } };
export const SENT = { get: (): Sent | null => { try { const v = JSON.parse(localStorage.getItem(KEY)!) as Sent; return v?.at > Date.now() - 36e5 ? v : null; } catch { return null; } } };
export class LinkWait extends Error { constructor(public seconds: number) { super("wait"); } }
export type Row = { rev: number; box: string; updated_at: string; device: string };
export type Version = { id: string; kind: "hourly" | "daily" | "named"; name: string; saved_at: string };
export class CloudError extends Error { constructor(public kind: "offline" | "changed" | "denied" | "failed") { super(kind); } }
const fail = (e: { code?: string; message?: string }, status?: number): never => { throw new CloudError(!status || /fetch/i.test(e.message ?? "") ? "offline" : e.code === "40001" || e.code === "23505" ? "changed" : e.code === "42501" || status === 401 || status === 403 ? "denied" : "failed"); };
export const device = () => { const u = navigator.userAgent; return /iPhone|iPad/.test(u) ? "iPhone or iPad" : /Android/.test(u) ? "Android" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : "Browser"; };

// Asks this device for the person's face, finger or PIN. "required" matters: without it the tap proves only that the device is there.
const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)), to64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function touch(o: { challenge: string; rpId?: string; timeout?: number }) {
  const c = await navigator.credentials.get({ publicKey: { challenge: un64(o.challenge), rpId: o.rpId, timeout: o.timeout, userVerification: "required" } }) as PublicKeyCredential | null; if (!c) throw new DOMException("cancelled", "NotAllowedError");
  const r = c.response as AuthenticatorAssertionResponse;
  return { id: c.id, rawId: c.id, type: "public-key", clientExtensionResults: {}, authenticatorAttachment: c.authenticatorAttachment ?? undefined, response: { clientDataJSON: to64(r.clientDataJSON), authenticatorData: to64(r.authenticatorData), signature: to64(r.signature), ...(r.userHandle ? { userHandle: to64(r.userHandle) } : {}) } };
}
let lastTap: Awaited<ReturnType<typeof touch>> | null = null;

export const cloud = {
  problem: "" as LinkProblem, joined: "", // what came of connecting another account, said once on the next page
  async user() {
    const failed = arrived(); cloud.problem = failed || cloud.problem;
    try { const j = sessionStorage.getItem(JOIN); if (j) { sessionStorage.removeItem(JOIN); const n = j === "azure" ? "Microsoft" : "Google"; cloud.joined = failed ? `Your ${n} account wasn't connected. It may already belong to another sign-in here.` : `Your ${n} account is connected. You can sign in with it from now on.`; } } catch { /* blocked */ }
    const { data } = await sb().auth.getSession(), q = new URLSearchParams(location.search);
    // Links sent before the change above end with a code that can no longer be used.
    if (q.has("code")) { history.replaceState(null, "", location.pathname); if (!data.session) cloud.problem = "old"; }
    if (data.session) { hold(null); cloud.problem = ""; } return data.session?.user ?? null;
  },
  onUser(f: () => void) { const { data } = sb().auth.onAuthStateChange(e => { if (e === "SIGNED_IN" || e === "SIGNED_OUT") f(); }); return () => data.subscription.unsubscribe(); },
  async link(email: string) {
    const { error } = await sb().auth.signInWithOtp({ email, options: { emailRedirectTo: back() } });
    if (error?.status === 429) { const n = /after (\d+) second/.exec(error.message); throw new LinkWait(n ? +n[1] : 0); }
    if (error) throw error; cloud.problem = ""; hold({ email, at: Date.now() });
  },
  // Only the ways in that are switched on at the sign-in service are offered.
  async ways(): Promise<Ways> { try { const r = await fetch(url + "/auth/v1/settings", { headers: { apikey: key! } }), s = r.ok ? await r.json() : {}; return { google: !!s.external?.google, azure: !!s.external?.azure, passkey: !!s.passkeys_enabled && "PublicKeyCredential" in window }; } catch { return { google: false, azure: false, passkey: false }; } },
  async go(provider: Provider) { hold({ email: "", at: Date.now(), by: provider }); const { error } = await sb().auth.signInWithOAuth({ provider, options: { redirectTo: back(), ...(provider === "azure" ? { scopes: "email" } : {}) } }); if (error) { hold(null); throw error; } },
  // One tap. The same signature goes to our own function, which decides whether it also counts as the second step. If it can't, the code is asked.
  async passkey() {
    const s = await sb().auth.passkey.startAuthentication(); if (s.error) throw s.error;
    const o = s.data.options as unknown as { challenge: string; rpId?: string; timeout?: number }, credential = await touch(o);
    const { error } = await sb().auth.passkey.verifyAuthentication({ challengeId: s.data.challenge_id, credential: credential as never }); if (error) throw error;
    cloud.problem = ""; hold(null); lastTap = credential; await cloud.tap();
  },
  async tap() { if (!lastTap) return; const credential = lastTap; try { const { data } = await sb().functions.invoke("tap", { body: { credential } }); if (data?.ok) lastTap = null; } catch { /* the code is asked instead */ } },

  /* the second step */
  // Asks the service, not the page, so a second step added on another device counts here too. "out": this sign-in was ended elsewhere.
  async step(): Promise<"ok" | "code" | "out" | "unknown"> {
    const { data, error } = await sb().auth.getUser();
    if (error) return error.status === 401 || error.status === 403 || error.name === "AuthSessionMissingError" ? "out" : "unknown";
    if (!data.user?.factors?.some(f => f.status === "verified")) return "ok";
    if (await cloud.coded()) return "ok";
    const r = await sb().rpc("signed_in_fully"); return r.data === true ? "ok" : r.error && !r.status ? "unknown" : "code";
  },
  async coded() { const l = await sb().auth.mfa.getAuthenticatorAssuranceLevel(); return l.data?.currentLevel === "aal2"; },
  async factors(): Promise<Factor[]> { const { data, error } = await sb().auth.mfa.listFactors(); if (error) throw error; return data.totp.map(f => ({ id: f.id, name: f.friendly_name || "Authenticator app", made: f.created_at })); },
  async enroll(name: string) {
    // A setup that was left halfway would block this one.
    const l = await sb().auth.mfa.listFactors(); if (l.error) throw l.error;
    for (const f of l.data.all) if (f.status !== "verified") await sb().auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await sb().auth.mfa.enroll({ factorType: "totp", issuer: "Manager360", friendlyName: name }); if (error) throw error;
    return { id: data.id, qr: data.totp.qr_code, secret: data.totp.secret, uri: data.totp.uri };
  },
  async confirm(factorId: string, code: string) { const { error } = await sb().auth.mfa.challengeAndVerify({ factorId, code }); if (error) throw error; },
  // The code may come from any of the person's authenticators.
  async code(code: string) { let last: unknown; for (const f of await cloud.factors()) { try { await cloud.confirm(f.id, code); return await cloud.tap(); } catch (e) { last = e; } } throw last ?? new Error("none"); },
  async unenroll(factorId: string) { const { error } = await sb().auth.mfa.unenroll({ factorId }); if (error) throw error; await sb().auth.refreshSession(); },
  async others() { const { error } = await sb().auth.signOut({ scope: "others" }); if (error) throw error; },

  /* other ways in, for the same account */
  async passkeys(): Promise<Factor[]> { const { data, error } = await sb().auth.passkey.list(); if (error) throw error; return (data ?? []).map(k => ({ id: k.id, name: k.friendly_name || "Passkey", made: k.created_at })); },
  async addPasskey() { const { data, error } = await sb().auth.registerPasskey(); if (error) throw error; try { await sb().functions.invoke("tap", { body: { do: "trust", id: data.id } }); } catch { /* its first sign-in asks for a code once */ } },
  async dropPasskey(passkeyId: string) { const { error } = await sb().auth.passkey.delete({ passkeyId }); if (error) throw error; },
  async linked(): Promise<{ provider: string; email: string }[]> { const { data, error } = await sb().auth.getUserIdentities(); if (error) throw error; return data.identities.map(i => ({ provider: i.provider, email: String(i.identity_data?.email ?? "") })); },
  async connect(provider: Provider) { const { error } = await sb().auth.linkIdentity({ provider, options: { redirectTo: back(), ...(provider === "azure" ? { scopes: "email" } : {}) } }); if (error) throw error; try { sessionStorage.setItem(JOIN, provider); } catch { /* blocked: no message afterwards */ } },
  signOut: () => sb().auth.signOut({ scope: "local" }),
  async load(): Promise<Row | null> { const r = await sb().from("vaults").select("rev, box, updated_at, device").maybeSingle(); if (r.error) fail(r.error, r.status); return r.data; },
  async head(): Promise<number | null> { const r = await sb().from("vaults").select("rev").maybeSingle(); if (r.error) fail(r.error, r.status); return r.data?.rev ?? null; },
  // Saves only over the copy this device last saw. Otherwise somebody else saved first.
  async save(box: string, rev: number | null): Promise<number> {
    if (rev == null) { const r = await sb().from("vaults").insert({ box, device: device() }).select("rev").single(); if (r.error) fail(r.error, r.status); return r.data!.rev; }
    const r = await sb().from("vaults").update({ box, rev: rev + 1, device: device() }).eq("rev", rev).select("rev"); if (r.error) fail(r.error, r.status);
    if (!r.data!.length) throw new CloudError("changed"); return rev + 1;
  },
  async versions(): Promise<Version[]> { const r = await sb().from("versions").select("id, kind, name, saved_at").order("saved_at", { ascending: false }).limit(100); if (r.error) fail(r.error, r.status); return r.data as Version[]; },
  async version(id: string): Promise<string> { const r = await sb().from("versions").select("box").eq("id", id).single(); if (r.error) fail(r.error, r.status); return r.data!.box; },
  async keep(name: string, box: string, rev: number) { const r = await sb().from("versions").insert({ name, box, rev, kind: "named" }); if (r.error) fail(r.error, r.status); },
  async erase() { for (const t of ["versions", "reminders", "push_devices", "vaults"]) { const r = await sb().from(t).delete().not("user_id", "is", null); if (r.error) fail(r.error, r.status); } },

  /* reminders */
  async reminders(): Promise<{ enabled: boolean; hour: number } | null> { const r = await sb().from("reminders").select("enabled, hour").maybeSingle(); if (r.error) fail(r.error, r.status); return r.data; },
  async setReminders(v: { enabled: boolean; hour: number; days: Record<string, number> }) {
    const row = { ...v, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" }, r = await sb().from("reminders").update(row).not("user_id", "is", null).select("hour"); if (r.error) fail(r.error, r.status);
    if (!r.data!.length) { const i = await sb().from("reminders").insert(row); if (i.error) fail(i.error, i.status); }
  },
  async call(what: "key" | "test") { const { data, error } = await sb().functions.invoke("remind", { body: { do: what } }); if (error) throw new CloudError("failed"); return data as { key?: string; sent?: number }; },
  async subscribe() {
    const reg = await navigator.serviceWorker.ready, { key: k } = await cloud.call("key"); if (!k) throw new CloudError("failed");
    const raw = Uint8Array.from(atob(k.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    const s = (await reg.pushManager.getSubscription() ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw })).toJSON();
    await sb().from("push_devices").delete().eq("endpoint", s.endpoint!);
    const r = await sb().from("push_devices").insert({ endpoint: s.endpoint, p256dh: s.keys!.p256dh, auth: s.keys!.auth, device: device() }); if (r.error) fail(r.error, r.status);
  }
};

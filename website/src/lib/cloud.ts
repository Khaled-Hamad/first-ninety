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
export type LinkProblem = "" | "old" | "google";
const arrived = (): LinkProblem => { const all = [new URLSearchParams(location.search), new URLSearchParams(location.hash.slice(1))]; if (!all.some(p => p.has("error") || p.has("error_code"))) return ""; const code = all.map(p => p.get("error_code")).find(Boolean) ?? ""; history.replaceState(null, "", location.pathname); return SENT.get() && !SENT.get()!.email ? "google" : code === "otp_expired" || SENT.get() ? "old" : "google"; };
// The last link asked for in this browser, so a reload still says which email to open.
type Sent = { email: string; at: number };
const KEY = "manager360.sent", hold = (v: Sent | null) => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* blocked: the page just forgets it */ } };
export const SENT = { get: (): Sent | null => { try { const v = JSON.parse(localStorage.getItem(KEY)!) as Sent; return v?.at > Date.now() - 36e5 ? v : null; } catch { return null; } } };
export class LinkWait extends Error { constructor(public seconds: number) { super("wait"); } }
export type Row = { rev: number; box: string; updated_at: string; device: string };
export type Version = { id: string; kind: "hourly" | "daily" | "named"; name: string; saved_at: string };
export class CloudError extends Error { constructor(public kind: "offline" | "changed" | "denied" | "failed") { super(kind); } }
const fail = (e: { code?: string; message?: string }, status?: number): never => { throw new CloudError(!status || /fetch/i.test(e.message ?? "") ? "offline" : e.code === "40001" || e.code === "23505" ? "changed" : e.code === "42501" || status === 401 || status === 403 ? "denied" : "failed"); };
export const device = () => { const u = navigator.userAgent; return /iPhone|iPad/.test(u) ? "iPhone or iPad" : /Android/.test(u) ? "Android" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : "Browser"; };

export const cloud = {
  problem: "" as LinkProblem,
  async user() {
    cloud.problem = arrived() || cloud.problem;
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
  async hasGoogle() { try { const r = await fetch(url + "/auth/v1/settings", { headers: { apikey: key! } }); return r.ok && !!(await r.json()).external?.google; } catch { return false; } },
  async google() { hold({ email: "", at: Date.now() }); const { error } = await sb().auth.signInWithOAuth({ provider: "google", options: { redirectTo: back() } }); if (error) { hold(null); throw error; } },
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

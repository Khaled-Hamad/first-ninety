// The backend, seen from the page: sign-in, the sealed records, earlier versions and reminders.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined, key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;
export const DEMO = import.meta.env.MODE === "demo";
export const online = !DEMO && !!url && !!key;
let client: SupabaseClient | null = null;
const sb = () => client ??= createClient(url!, key!, { auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true } });
export type Row = { rev: number; box: string; updated_at: string; device: string };
export type Version = { id: string; kind: "hourly" | "daily" | "named"; name: string; saved_at: string };
export class CloudError extends Error { constructor(public kind: "offline" | "changed" | "denied" | "failed") { super(kind); } }
const fail = (e: { code?: string; message?: string }, status?: number): never => { throw new CloudError(!status || /fetch/i.test(e.message ?? "") ? "offline" : e.code === "40001" || e.code === "23505" ? "changed" : e.code === "42501" || status === 401 || status === 403 ? "denied" : "failed"); };
export const device = () => { const u = navigator.userAgent; return /iPhone|iPad/.test(u) ? "iPhone or iPad" : /Android/.test(u) ? "Android" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : "Browser"; };

export const cloud = {
  async user() { const { data } = await sb().auth.getSession(); return data.session?.user ?? null; },
  onUser(f: () => void) { const { data } = sb().auth.onAuthStateChange(e => { if (e === "SIGNED_IN" || e === "SIGNED_OUT") f(); }); return () => data.subscription.unsubscribe(); },
  async link(email: string) { const { error } = await sb().auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + "/" } }); if (error) throw error; },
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

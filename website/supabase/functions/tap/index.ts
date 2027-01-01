// Decides whether a Face ID, fingerprint or Windows Hello sign-in counts as both steps.
// It checks the device's signature again and insists on the face, finger or PIN, which the sign-in service doesn't.
import postgres from "npm:postgres@3.4.5";
import { verifyAuthenticationResponse } from "npm:@simplewebauthn/server@14.2.1";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
const ORIGIN = Deno.env.get("TAP_ORIGIN") ?? "https://manager360-tawny.vercel.app", FRESH = 600;
const cors = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const b64 = (s: string) => atob(s.replace(/-/g, "+").replace(/_/g, "/"));
type Claims = { sub: string; session_id: string; aal: string; amr?: { method: string; timestamp: number }[] };

// The sign-in service says whether the token is real and its sign-in still open. Only then is the token read.
async function person(req: Request): Promise<Claims | null> {
  const auth = req.headers.get("authorization"), apikey = req.headers.get("apikey"); if (!auth || !apikey) return null;
  const r = await fetch(Deno.env.get("SUPABASE_URL") + "/auth/v1/user", { headers: { authorization: auth, apikey } }); if (!r.ok) return null;
  const u = await r.json(), c = JSON.parse(b64(auth.replace(/^Bearer /i, "").split(".")[1])) as Claims;
  return c.sub === u.id && c.session_id ? c : null;
}
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: { ...cors, "Access-Control-Allow-Headers": req.headers.get("access-control-request-headers") ?? cors["Access-Control-Allow-Headers"] } });
  if (req.method !== "POST") return reply({ error: "not found" }, 404);
  try {
    const me = await person(req); if (!me) return reply({ error: "not allowed" }, 401);
    const body = await req.json().catch(() => ({})), coded = me.aal === "aal2";

    // A passkey just added in Settings, by someone who is fully signed in.
    if (body.do === "trust") {
      const [full] = coded ? [1] : await sql`select 1 from private.tapped_sessions t join auth.webauthn_credentials c on c.id = t.credential where t.session_id = ${me.session_id} and t.user_id = ${me.sub}`;
      if (!full) return reply({ ok: false });
      const r = await sql`insert into private.trusted_keys (credential, user_id) select id, user_id from auth.webauthn_credentials where id::text = ${String(body.id)} and user_id = ${me.sub} and created_at > now() - interval '10 minutes' on conflict do nothing returning 1`;
      return reply({ ok: r.length > 0 });
    }

    const a = body.credential, signed = me.amr?.find(m => m.method === "passkey")?.timestamp ?? 0;
    if (!a?.id || Date.now() / 1000 - signed > FRESH) return reply({ ok: false, why: "late" });
    const [key] = await sql`select id, credential_id, public_key from auth.webauthn_credentials where user_id = ${me.sub} and credential_id = decode(${Array.from(b64(a.id), c => c.charCodeAt(0).toString(16).padStart(2, "0")).join("")}, 'hex')`;
    if (!key) return reply({ ok: false, why: "unknown" });
    let good = false;
    try {
      // The sign-in service has already used up the challenge. Here each signature is accepted for one sign-in only.
      const v = await verifyAuthenticationResponse({ response: a, expectedChallenge: () => true, expectedOrigin: ORIGIN, expectedRPID: new URL(ORIGIN).hostname, requireUserVerification: true, credential: { id: a.id, publicKey: new Uint8Array(key.public_key), counter: 0 } });
      good = v.verified && v.authenticationInfo.userVerified;
    } catch (e) { console.error("refused", (e as Error).message); }
    if (!good) return reply({ ok: false, why: "unverified" });

    // First time with this passkey: it counts from now on if a code was entered in this very sign-in.
    if (coded) await sql`insert into private.trusted_keys (credential, user_id) values (${key.id}, ${me.sub}) on conflict do nothing`;
    const proof = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(a.response.signature))), x => x.toString(16).padStart(2, "0")).join("");
    const done = await sql`insert into private.tapped_sessions (session_id, user_id, credential, proof) select ${me.session_id}, user_id, credential, ${proof} from private.trusted_keys where credential = ${key.id} and user_id = ${me.sub} on conflict do nothing returning 1`;
    if (Math.random() < .1) await sql`delete from private.tapped_sessions t where not exists (select 1 from auth.sessions s where s.id = t.session_id)`;
    return reply({ ok: done.length > 0, why: done.length ? undefined : "new" });
  } catch (e) { console.error(String(e)); return reply({ error: "failed" }, 500); }
});

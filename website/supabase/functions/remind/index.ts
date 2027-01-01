// Sends the morning reminder: "3 things are due today". It never learns what they are, because the server doesn't know.
import postgres from "npm:postgres@3.4.5";
import webpush from "npm:web-push@3.6.7";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function config() {
  const [c] = await sql`select * from private.push_config`;
  if (!c) throw new Error("not set up");
  if (c.public_key) return c;
  const k = webpush.generateVAPIDKeys();
  await sql`update private.push_config set public_key = ${k.publicKey}, private_key = ${k.privateKey} where public_key is null`;
  return (await sql`select * from private.push_config`)[0];
}
// The signed-in person, as the sign-in service sees them.
async function person(req: Request): Promise<string | null> {
  const auth = req.headers.get("authorization"), apikey = req.headers.get("apikey");
  if (!auth || !apikey) return null;
  const r = await fetch(Deno.env.get("SUPABASE_URL") + "/auth/v1/user", { headers: { authorization: auth, apikey } });
  if (!r.ok) return null;
  const u = await r.json();
  const [ok] = await sql`select 1 from private.invites i join auth.users u on lower(u.email) = i.email where u.id = ${u.id} and u.email_confirmed_at is not null`;
  return ok ? u.id : null;
}
async function send(c: Record<string, string>, user: string, n: number) {
  const list = await sql`select id, endpoint, p256dh, auth from public.push_devices where user_id = ${user}`;
  const text = JSON.stringify({ title: "Manager360", body: n ? `${n} ${n === 1 ? "thing is" : "things are"} due today.` : "Reminders work on this device." });
  let sent = 0;
  for (const d of list) {
    try {
      await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, text,
        { TTL: 6 * 3600, timeout: 8000, vapidDetails: { subject: "https://github.com/khaled-hamad/first-ninety", publicKey: c.public_key, privateKey: c.private_key } });
      sent++;
    } catch (e) {
      // The browser dropped this subscription, so it is forgotten here too.
      if ([404, 410].includes((e as { statusCode?: number }).statusCode ?? 0)) await sql`delete from public.push_devices where id = ${d.id}`;
      else console.error("push failed", (e as { statusCode?: number }).statusCode ?? "no answer");
    }
  }
  return { devices: list.length, sent };
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: { ...cors, "Access-Control-Allow-Headers": req.headers.get("access-control-request-headers") ?? cors["Access-Control-Allow-Headers"] } });
  if (req.method !== "POST") return reply({ error: "not found" }, 404);
  try {
    const body = await req.json().catch(() => ({})), c = await config();
    if (body.do === "run") {
      if (req.headers.get("x-run-key") !== c.run_key) return reply({ error: "not allowed" }, 401);
      let sent = 0; const due = await sql`select * from private.due()`;
      for (const d of due) {
        const r = await send(c, d.user_id, d.n); sent += r.sent;
        if (r.sent) await sql`update public.reminders set last_sent = ${d.today} where user_id = ${d.user_id}`;
      }
      return reply({ due: due.length, sent });
    }
    const user = await person(req);
    if (!user) return reply({ error: "not allowed" }, 401);
    if (body.do === "key") return reply({ key: c.public_key });
    if (body.do === "test") return reply(await send(c, user, 0));
    return reply({ error: "not found" }, 404);
  } catch (e) { console.error(String(e)); return reply({ error: "failed" }, 500); }
});

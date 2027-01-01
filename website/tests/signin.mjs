// Signs in with good and bad links against a made-up sign-in service. Usage: node tests/signin.mjs <built site>
import { chromium } from "playwright"; import { serve, token } from "./server.mjs";
let limit = "", google = false, azure = false, current = 0, bad = 0; const user = { id: "b", email: "b@x.test", aud: "authenticated" }, me = "http://localhost:5600/";
const good = () => `${me}#access_token=${token("b", "b@x.test")}&expires_at=2000000000&expires_in=3600&refresh_token=r&token_type=bearer&type=magiclink`;
const srv = await serve(process.argv[2], 5600, 1, (u, q, r) => {
  const json = (s, o) => { r.writeHead(s, { "content-type": "application/json" }); r.end(JSON.stringify(o)); return true; }, to = l => { r.writeHead(303, { location: l }); r.end(); return true; };
  if (u.pathname.startsWith("/rest/")) return json(200, []);
  if (u.pathname.endsWith("/settings")) return json(200, { external: { google, azure } });
  if (u.pathname.endsWith("/otp")) return limit ? json(429, { code: "over_email_send_rate_limit", msg: limit }) : (current++, json(200, {}));
  // The real service answers a used or replaced link in both the query and the hash.
  if (u.pathname.endsWith("/verify")) { const ok = +u.searchParams.get("token") === current; const e = "error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired"; return to(ok ? good() : `${me}?${e}#${e}`); }
  if (u.pathname.endsWith("/authorize")) return to(["google", "azure"].includes(u.searchParams.get("provider")) && (u.searchParams.get("provider") !== "azure" || u.searchParams.get("scopes") === "email") ? good() : me + "?error=server_error&error_code=unexpected_failure");
  if (u.pathname.endsWith("/user")) return json(200, user);
});
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), errs = [], ok = (n, c) => { if (!c) bad++; console.log(c ? "ok  " : "FAIL", n); }, has = (p, t) => p.getByText(t).first().waitFor().then(() => true, () => false);
const open = async (o = {}) => { const p = await (await b.newContext(o)).newPage(); p.setDefaultTimeout(4000); p.on("pageerror", e => errs.push(e.message)); return p; }, press = (p, n) => p.getByRole("button", { name: n, exact: true }).click(), ask = async p => { await p.getByRole("textbox").fill("b@x.test"); await press(p, "Email me a link"); };
const p = await open({ viewport: { width: 1280, height: 860 } }); await p.goto(me + "#signin"); await ask(p); ok("says which email, and that only the newest works", await has(p, /b@x.test/) && await has(p, "Only the newest email works"));
await press(p, "It didn't arrive, or I need another address"); await ask(p); await has(p, "Check your email"); await p.goto(me + "auth/v1/verify?token=1"); ok("a replaced link is explained", await has(p, "That link didn't work") && await has(p, /Open the email sent at/)); ok("the address is cleaned", !(await p.url()).includes("error")); await p.screenshot({ path: "/tmp/si-old.png" });
await press(p, "It didn't arrive, or I need another address"); limit = "email rate limit exceeded"; await ask(p); ok("the hourly limit points to the link that still works", await has(p, /still works if you haven't used it/)); limit = "For security purposes, you can only request this after 6 seconds."; await ask(p); ok("a short wait isn't called an hour", await has(p, "Wait 6 seconds")); limit = "";
const q = await open(); await q.goto(me + "?code=1f9c"); ok("a link from before the fix is explained", await has(q, "That link didn't work") && !q.url().includes("code"));
await q.goto(me + "auth/v1/verify?token=2"); ok("the newest link works in another browser", await has(q, "Set up your workspace"));
// The real case: two refused requests and an old link came first, then the newest link.
await p.goto(me + "auth/v1/verify?token=2"); ok("the newest link signs in and opens setup", await has(p, "Set up your workspace") && !p.url().includes("access_token")); await p.reload(); ok("stays signed in after a reload", await has(p, "Set up your workspace"));
google = true; const g = await open({ viewport: { width: 390, height: 844 } }); await g.goto(me + "#signin"); await g.getByRole("button", { name: "Continue with Google" }).waitFor(); await g.screenshot({ path: "/tmp/si-google.png" }); await press(g, "Continue with Google"); ok("Google signs in without any email", await has(g, "Set up your workspace") && current === 2);
azure = true; const z = await open(); await z.goto(me + "#signin"); await z.getByRole("button", { name: "Continue with Microsoft" }).waitFor(); await press(z, "Continue with Microsoft"); ok("Microsoft signs in, and a new account is told it may be the wrong one", await has(z, "Set up your workspace") && await has(z, "Already have a workspace?"));
const x = await open(); await x.goto(me + "?error=access_denied&error_description=denied"); ok("a cancelled Google sign-in is explained", await has(x, "Google sign-in didn't finish"));
console.log(errs.length ? "page errors: " + errs.join(" | ") : "no page errors", "failed:", bad); await b.close(); srv.close(); process.exit(bad ? 1 : 0);

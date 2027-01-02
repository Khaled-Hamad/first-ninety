import { useEffect, useState, type ReactNode } from "react";
import { Climb } from "../ui/climb";
import { Back } from "../ui/scene";
import { Field, Form, Icon, Logo, copy } from "../ui/kit";
import { blank } from "../lib/model";
import { cloud, CloudError, LinkWait, online, SENT, type Provider, type Ways } from "../lib/cloud";
import { store, useStore } from "../lib/store";
import { sample } from "../lib/sample";

const art = sample();
const Shell = ({ children }: { children: ReactNode }) => <div className="gate"><div className="gate-t night" aria-hidden="true"><Back seed={7} tall={.8} /></div><div className="gate-l"><a className="brand" href="#"><Logo />Manager360</a><main>{children}</main></div><div className="gate-r night" aria-hidden="true"><Climb S={art} h={420} quiet /></div></div>;
const clock = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const WHY = { old: "That link didn't work", google: "Google sign-in didn't finish", azure: "Microsoft sign-in didn't finish" };
export function SignIn() {
  const [sent, setSent] = useState(() => { const s = SENT.get(); return s?.email ? s : null; }), [why, setWhy] = useState(cloud.problem), [again, setAgain] = useState(false), [ways, setWays] = useState<Ways>({ google: false, azure: false, passkey: false }), [err, setErr] = useState("");
  useEffect(() => { if (online) void cloud.ways().then(setWays); }, []);
  const waiting = sent && !again, google = ways.google || ways.azure, big = "btn" + (waiting ? "" : " main");
  const face = async () => { setErr(""); try { await cloud.passkey(); await store.start(); } catch (e) { if (!/NotAllowed|abort|cancel|timed out/i.test((e as Error).name + (e as Error).message)) setErr("That passkey isn't set up for this site. Sign in another way, then add this device in Settings."); } };
  const to = (p: Provider, n: string) => async () => { setErr(""); try { await cloud.go(p); } catch { setErr(`Couldn't reach ${n}. Try again.`); } };
  const withGoogle = (google || ways.passkey) && <div className="ways">{ways.google && <button className={big} onClick={to("google", "Google")}>Continue with Google</button>}{ways.azure && <button className={ways.google ? "btn" : big} onClick={to("azure", "Microsoft")}>Continue with Microsoft</button>}{ways.passkey && <button className="btn" onClick={() => void face()}>Use Face ID, fingerprint or Windows Hello</button>}<p className="err" role="alert">{err}</p></div>;
  const note = why && <div className="hint" role="alert"><b>{WHY[why]}</b><p>{why === "old" ? `It was used already, it expired, or a newer email replaced it. ${sent ? `Open the email sent at ${clock(sent.at)}.` : "Open the newest email."} Gmail stacks these emails together, so choose the last one.` : "Nothing was changed. Try again."}</p></div>;
  return <Shell>{waiting ? <><h1>Check your email</h1>{note}<p>We sent a sign-in link to <b>{sent.email}</b> at {clock(sent.at)}. Open it within an hour.</p><p>Only the newest email works. Asking for another one switches off the link you already have, and only a couple can be sent each hour.</p>{withGoogle}<button className="text" onClick={() => setAgain(true)}>It didn't arrive, or I need another address</button></> : <><h1>Sign in</h1>{note}<p>{google ? "Use the account you were invited with, or one you connected in Settings. Your records still open only with your passphrase." : "You get a link by email, so there is no password to remember. Your records open with a passphrase only you know."}</p>{withGoogle}
    {online ? <Form label="Email me a link" quiet={google} busy="Sending…" onSubmit={async d => { if (!/^\S+@\S+\.\S+$/.test(d.email)) return "Enter your email address."; try { await cloud.link(d.email); setSent(SENT.get() ?? { email: d.email, at: Date.now() }); setWhy(""); setAgain(false); } catch (e) { if (e instanceof LinkWait) return e.seconds ? `Wait ${e.seconds} seconds, then try again.` : `No more emails can be sent this hour. ${sent ? `The link sent at ${clock(sent.at)} still works if you haven't used it.` : "The newest email you have still works if you haven't used it."}`; return "Couldn't send the link. This site is by invitation, so check the address."; } }}><Field label={google ? "Or get a link by email" : "Email"}>{id => <input id={id} name="email" type="email" autoComplete="email" defaultValue={sent?.email} autoFocus={!google} />}</Field></Form> : <p className="hint">Sign-in opens once the site is connected to its server.</p>}
    {sent && <button className="text" onClick={() => setAgain(false)}>Back to the email sent at {clock(sent.at)}</button>}<button className="text" onClick={() => location.assign("#")}>Back to the front page</button></>}</Shell>;
}
export function Setup() {
  const { email } = useStore();
  return <Shell><h1>Set up your workspace</h1><p>Your records are sealed on this device before they are saved. Nobody else can open them, including whoever runs the server.</p>
    <Form label="Create my workspace" busy="Sealing…" onSubmit={async d => { if (!d.start) return "Choose your first day."; if (d.a.length < 10) return "Use at least 10 characters. A few unrelated words work well."; if (d.a !== d.b) return "The two passphrases don't match."; try { await store.create(d.a, blank(d.name, d.start, d.weekend as "fri")); } catch (e) { return e instanceof CloudError && e.kind === "denied" ? "This address hasn't been invited to this site." : "Couldn't save. Check your connection and try again."; } }}>
      <div className="pair"><Field label="Your name">{id => <input id={id} name="name" dir="auto" autoComplete="name" maxLength={80} />}</Field><Field label="Your first day">{id => <input id={id} name="start" type="date" />}</Field></div><Field label="Your weekend">{id => <select id={id} name="weekend"><option value="fri">Friday and Saturday</option><option value="sat">Saturday and Sunday</option></select>}</Field><Field label="Passphrase" hint="At least 10 characters. Nobody can reset it, so you get a recovery key next.">{id => <input id={id} name="a" type="password" autoComplete="new-password" />}</Field><Field label="Repeat it">{id => <input id={id} name="b" type="password" autoComplete="new-password" />}</Field></Form>
    <p className="muted">Signed in as {email}. <button className="text" onClick={() => void store.signOut()}>Sign out</button></p><p className="muted">Already have a workspace? Then this is a different account. Sign out, and sign in the way you did before.</p></Shell>;
}
export function Unlock() {
  const [rec, setRec] = useState(false), { email, why } = useStore(), [news] = useState(() => { const t = cloud.joined; cloud.joined = ""; return t; });
  return <Shell><h1>Welcome back</h1>{(news || why) && <p className="hint" role="status">{news || why}</p>}<Form key={String(rec)} label="Unlock" busy="Opening…" onSubmit={async d => { if (!d.p) return rec ? "Enter your recovery key." : "Enter your passphrase."; try { await store.unlock(d.p, rec ? "rec" : "pass"); } catch { return rec ? "That key doesn't open these records." : "That passphrase isn't right."; } }}>
    <Field label={rec ? "Recovery key" : "Passphrase"}>{id => <input id={id} name="p" type={rec ? "text" : "password"} autoComplete={rec ? "off" : "current-password"} autoFocus />}</Field></Form><button className="text" onClick={() => setRec(!rec)}>{rec ? "Use the passphrase" : "Use the recovery key"}</button><p className="muted">Signed in as {email}. <button className="text" onClick={() => void store.signOut()}>Sign out</button></p></Shell>;
}
export function Recovery({ k }: { k: string }) {
  const [ok, setOk] = useState(false);
  return <Shell><h1>Save your recovery key</h1><p>If you forget the passphrase, this is the only other way in. Keep it in a password manager or on paper, away from this device.</p><p className="reckey">{k}</p><button className="btn" onClick={async () => store.toast(await copy(k) ? "Copied" : "Copying was blocked. Write it down instead.")}><Icon n="copy" />Copy</button><label className="check"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} />I have saved it somewhere safe</label><button className="btn main" disabled={!ok} onClick={() => store.seenRecovery()}>Open my workspace</button></Shell>;
}
export function NewPassphrase() {
  return <Shell><h1>Set a new passphrase</h1><p>You're in. Choose a new passphrase now if you forgot the old one. Your recovery key stays the same and keeps working.</p>
    <Form label="Save the new passphrase" busy="Sealing…" onSubmit={async d => { if (d.a.length < 10) return "Use at least 10 characters."; if (d.a !== d.b) return "The two passphrases don't match."; try { await store.renew(d.a); store.toast("New passphrase saved"); } catch (e) { return (e as Error).message === "offline" ? "Not saved yet, because the server can't be reached. Keep this page open and try again." : "That didn't work. Try again."; } }}>
      <Field label="New passphrase" hint="At least 10 characters">{id => <input id={id} name="a" type="password" autoComplete="new-password" autoFocus />}</Field><Field label="Repeat it">{id => <input id={id} name="b" type="password" autoComplete="new-password" />}</Field></Form>
    <button className="text" onClick={() => store.keepOld()}>Keep the old one</button></Shell>;
}
// Signed in, but the server waits for a code before it gives out anything.
export function SecondStep() {
  const { email } = useStore(), [lost, setLost] = useState(false), [key, setKey] = useState(false), [err, setErr] = useState("");
  useEffect(() => { void cloud.ways().then(w => setKey(w.passkey)); }, []);
  const tap = async () => { setErr(""); try { await cloud.passkey(); await store.start(); if (store.get().phase === "code") setErr("This device needs a code once. After that, one tap is enough."); } catch (e) { if (!/NotAllowed|abort|cancel|timed out/i.test((e as Error).name + (e as Error).message)) setErr("This device isn't added yet. Enter the code, then add the device in Settings."); } };
  return <Shell><h1>Enter your code</h1><p>Open your authenticator app, or the Passwords app on an iPhone, and type the 6 digits for Manager360.</p>
    <Form label="Continue" busy="Checking…" onSubmit={async d => { const c = d.code.replace(/\D/g, ""); if (c.length !== 6) return "Enter the 6 digits."; try { await cloud.code(c); } catch (e) { const s = (e as { status?: number }).status; return s === 429 ? "Too many tries. Wait a few minutes." : s && s < 500 ? "That code didn't match. Wait for the next one and try again." : "Couldn't check the code. Check your connection and try again."; } await store.start(); }}>
      <Field label="6-digit code">{id => <input id={id} name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus />}</Field></Form>
    {key && <div className="ways"><button className="btn" onClick={() => void tap()}>Use Face ID, fingerprint or Windows Hello instead</button><p className="err" role="alert">{err}</p></div>}
    <button className="text" aria-expanded={lost} onClick={() => setLost(!lost)}>I don't have my phone</button>
    {lost && <div className="hint"><p>Add the setup key you saved to any authenticator app, on any device. It makes the same codes.</p><p>If the key is gone too, whoever runs this site can remove the second step from the database. Your records stay as they are, and still open with your passphrase.</p></div>}
    <p className="muted">Signed in as {email}. <button className="text" onClick={() => void store.signOut()}>Sign out</button></p></Shell>;
}

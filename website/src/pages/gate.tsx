import { useState, type ReactNode } from "react";
import { Climb } from "../ui/climb";
import { Field, Form, Icon, Logo, copy } from "../ui/kit";
import { blank } from "../lib/model";
import { cloud, CloudError, online } from "../lib/cloud";
import { store, useStore } from "../lib/store";
import { sample } from "../lib/sample";

const art = sample();
const Shell = ({ children }: { children: ReactNode }) => <div className="gate"><div className="gate-l"><a className="brand" href="#"><Logo />Manager360</a><main>{children}</main></div><div className="gate-r night" aria-hidden="true"><Climb S={art} h={420} quiet /></div></div>;
export function SignIn() {
  const [sent, setSent] = useState("");
  return <Shell>{sent ? <><h1>Check your email</h1><p>We sent a sign-in link to <b>{sent}</b>. Open it in this browser.</p><button className="text" onClick={() => setSent("")}>Use another address</button></> : <><h1>Sign in</h1><p>You get a link by email, so there is no password to remember. Your records open with a passphrase only you know.</p>
    {online ? <Form label="Email me a link" busy="Sending…" onSubmit={async d => { if (!/^\S+@\S+\.\S+$/.test(d.email)) return "Enter your email address."; try { await cloud.link(d.email); setSent(d.email); } catch (e) { return (e as { status?: number }).status === 429 ? "Too many links were sent. Wait an hour and try again." : "Couldn't send the link. This site is by invitation, so check the address."; } }}><Field label="Email">{id => <input id={id} name="email" type="email" autoComplete="email" autoFocus />}</Field></Form> : <p className="hint">Sign-in opens once the site is connected to its server.</p>}
    <button className="text" onClick={() => location.assign("#")}>Back to the front page</button></>}</Shell>;
}
export function Setup() {
  const { email } = useStore(), d0 = new Date().toLocaleDateString("en-CA");
  return <Shell><h1>Set up your workspace</h1><p>Your records are sealed on this device before they are saved. Nobody else can open them, including whoever runs the server.</p>
    <Form label="Create my workspace" busy="Sealing…" onSubmit={async d => { if (!d.start) return "Choose your first day."; if (d.a.length < 10) return "Use at least 10 characters. A few unrelated words work well."; if (d.a !== d.b) return "The two passphrases don't match."; try { await store.create(d.a, blank(d.name, d.start, d.weekend as "fri")); } catch (e) { return e instanceof CloudError && e.kind === "denied" ? "This address hasn't been invited to this site." : "Couldn't save. Check your connection and try again."; } }}>
      <div className="pair"><Field label="Your name">{id => <input id={id} name="name" dir="auto" autoComplete="name" maxLength={80} />}</Field><Field label="Your first day">{id => <input id={id} name="start" type="date" defaultValue={d0} />}</Field></div><Field label="Your weekend">{id => <select id={id} name="weekend"><option value="fri">Friday and Saturday</option><option value="sat">Saturday and Sunday</option></select>}</Field><Field label="Passphrase" hint="At least 10 characters">{id => <input id={id} name="a" type="password" autoComplete="new-password" />}</Field><Field label="Repeat it">{id => <input id={id} name="b" type="password" autoComplete="new-password" />}</Field></Form>
    <p className="muted">Signed in as {email}. <button className="text" onClick={() => void store.signOut()}>Sign out</button></p></Shell>;
}
export function Unlock() {
  const [rec, setRec] = useState(false), { email } = useStore();
  return <Shell><h1>Welcome back</h1><Form key={String(rec)} label="Unlock" busy="Opening…" onSubmit={async d => { if (!d.p) return rec ? "Enter your recovery key." : "Enter your passphrase."; try { await store.unlock(d.p, rec ? "rec" : "pass"); } catch { return rec ? "That key doesn't open these records." : "That passphrase isn't right."; } }}>
    <Field label={rec ? "Recovery key" : "Passphrase"}>{id => <input id={id} name="p" type={rec ? "text" : "password"} autoComplete={rec ? "off" : "current-password"} autoFocus />}</Field></Form><button className="text" onClick={() => setRec(!rec)}>{rec ? "Use the passphrase" : "Use the recovery key"}</button><p className="muted">Signed in as {email}. <button className="text" onClick={() => void store.signOut()}>Sign out</button></p></Shell>;
}
export function Recovery({ k }: { k: string }) {
  const [ok, setOk] = useState(false);
  return <Shell><h1>Save your recovery key</h1><p>If you forget the passphrase, this is the only other way in. Keep it in a password manager or on paper, away from this device.</p><p className="reckey">{k}</p><button className="btn" onClick={async () => store.toast(await copy(k) ? "Copied" : "Copying was blocked. Write it down instead.")}><Icon n="copy" />Copy</button><label className="check"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} />I have saved it somewhere safe</label><button className="btn main" disabled={!ok} onClick={() => store.seenRecovery()}>Open my workspace</button></Shell>;
}

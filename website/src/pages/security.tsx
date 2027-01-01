import { useEffect, useState, type ReactNode } from "react";
import { Dialog, Field, Form, Icon, copy } from "../ui/kit";
import { cloud, type Factor, type Ways } from "../lib/cloud";
import { backups, type BackupState } from "../lib/backups";
import { store, useStore } from "../lib/store";

export const Line = ({ t, s, children }: { t: string; s: ReactNode; children?: ReactNode }) => <div className="line-i"><div><b>{t}</b><p>{s}</p></div>{children}</div>;
const day = (s: string | number) => new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const moment = (n: number) => new Date(n).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const List = ({ l, drop, what }: { l: Factor[]; drop: (f: Factor) => void; what: string }) => <ul className="rows keys-l">{l.map(f => <li key={f.id}><span className="what"><b dir="auto">{f.name}</b><small>Added {day(f.made)}</small></span><button className="btn small" aria-label={`Remove ${what} ${f.name}`} onClick={() => drop(f)}>Remove</button></li>)}</ul>;

type Setup = { id: string; qr: string; secret: string; uri: string };
type Info = { factors: Factor[]; keys: Factor[]; linked: { provider: string; email: string }[]; ways: Ways };
export function SignInSafety() {
  const [v, setV] = useState<Info | null>(null), [err, setErr] = useState(""), [setup, setSetup] = useState<Setup | null>(null), [drop, setDrop] = useState<{ f: Factor; key: boolean } | null>(null), [busy, setBusy] = useState(false), [coded, setCoded] = useState(true), [ask, setAsk] = useState(false);
  const load = async () => { try { setCoded(await cloud.coded()); const ways = await cloud.ways(), [factors, linked, keys] = await Promise.all([cloud.factors(), cloud.linked(), ways.passkey ? cloud.passkeys() : []]); setV({ ways, factors, linked, keys }); setErr(""); } catch { setErr("Couldn't read how you sign in. Check your connection, then reload the page."); } };
  useEffect(() => { void load(); }, []);
  const run = async (f: () => Promise<unknown>, bad: string) => { setBusy(true); setErr(""); try { await f(); await load(); } catch (e) { if ((e as Error).name !== "NotAllowedError" && !/NotAllowed|abort|cancel/i.test((e as Error).message)) setErr(bad); } setBusy(false); };
  const start = () => on && !coded ? setAsk(true) : begin(), begin = () => run(async () => { const n = v!.factors.length + 1; let name = n === 1 ? "Authenticator app" : `Authenticator app ${n}`; while (v!.factors.some(f => f.name === name)) name += " (new)"; setSetup(await cloud.enroll(name)); }, "Couldn't start the setup. Try again in a moment.");
  const on = !!v?.factors.length, has = (p: string) => v?.linked.find(i => i.provider === p), tie = (p: "google" | "azure", n: string) => v!.ways[p] && <Line t={n} s={has(p) ? `Connected${has(p)!.email ? `: ${has(p)!.email}` : ""}` : `Connect it once here, then sign in with it. Its address can be different from yours here.`}>{!has(p) && <button className="btn" disabled={busy} onClick={() => void run(() => cloud.connect(p), `Couldn't connect ${n}. Try again in a moment.`)}>Connect</button>}</Line>;
  return <section className="part"><header className="sec"><h2>Signing in</h2>{v && <span className={"tag " + (on ? "g-good" : "g-watch")}>{on ? "Second step is on" : "Second step is off"}</span>}</header>
    {v && <><Line t="Second step" s={on ? v.ways.passkey ? "Face ID, a fingerprint or Windows Hello does both steps in one tap. After Google or an emailed link you enter a 6-digit code from your phone instead." : "After you sign in, you also enter a 6-digit code from your phone. The server gives out nothing without it." : "Also ask for a 6-digit code from your phone when you sign in, so that getting into your email isn't enough."}><button className={"btn" + (on ? "" : " main")} disabled={busy} onClick={() => { void start(); }}>{on ? "Add another" : "Set it up"}</button></Line>
      {on && <List l={v.factors} what="authenticator" drop={f => setDrop({ f, key: false })} />}
      {v.ways.passkey && <><Line t="Face ID, fingerprint or Windows Hello" s="Sign in with one tap and no code. Add each phone and computer once, from that device."><button className="btn" disabled={busy} onClick={() => void run(async () => { await cloud.addPasskey(); store.toast("Next time, one tap signs you in on this device"); }, "Couldn't add this device. It may be added already.")}>Add this device</button></Line>{v.keys.length > 0 && <List l={v.keys} what="passkey" drop={f => setDrop({ f, key: true })} />}</>}
      {tie("google", "Google")}{tie("azure", "Microsoft or Outlook")}
      <Line t="Other devices" s="Ends the sign-in on every other phone and computer. Changes they haven't saved stay on them."><button className="btn" disabled={busy} onClick={() => void run(async () => { await cloud.others(); store.toast("Signed out everywhere else"); }, "That didn't work. Try again in a moment.")}>Sign them out</button></Line></>}
    <p className="err" role="alert">{err}</p>
    {setup && <TurnOn x={setup} first={!on} close={() => { setSetup(null); void load(); }} />}
    {ask && <Dialog title="Enter a code first" onClose={() => setAsk(false)}><p>Changing the second step needs a code from the authenticator you have now.</p><Form label="Continue" busy="Checking…" onSubmit={async d => { try { await prove(d.code); } catch (e) { return (e as Error).message; } setAsk(false); await begin(); }}><CodeField /></Form></Dialog>}
    {drop && <Dialog title={`Remove ${drop.f.name}?`} onClose={() => setDrop(null)}><p>{drop.key ? "It can't be used to sign in here any more. Delete it from your device's passwords too, so it isn't offered again." : v!.factors.length > 1 ? "Codes from it stop working. Your other authenticator keeps working." : "This turns the second step off. Signing in to your email or Google account will be enough to reach your sealed records, which still need your passphrase."}</p><Form label="Remove" danger busy="Removing…" onSubmit={async d => { try { if (!drop.key) await prove(d.code); await (drop.key ? cloud.dropPasskey(drop.f.id) : cloud.unenroll(drop.f.id)); } catch (e) { return e instanceof NeedCode ? e.message : "Couldn't remove it. Try again in a moment."; } setDrop(null); void load(); }}>{!drop.key && !coded ? <CodeField /> : null}</Form></Dialog>}</section>;
}
// One tap opens the records, but changing the second step itself still takes a code.
class NeedCode extends Error {}
const prove = async (code = "") => { if (await cloud.coded()) return; const c = code.replace(/\D/g, ""); if (c.length !== 6) throw new NeedCode("Enter the 6 digits the app shows."); try { await cloud.code(c); } catch { throw new NeedCode("That code didn't match. Wait for the next one and try again."); } };
const CodeField = () => <Field label="6-digit code from the app">{id => <input id={id} name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} />}</Field>;
// The setup key is the way back in after losing the phone, so it has to be saved before the step is switched on.
function TurnOn({ x, first, close }: { x: Setup; first: boolean; close: () => void }) {
  return <Dialog title={first ? "Turn on the second step" : "Add another authenticator"} onClose={close}>
    <p>Scan this with an authenticator app. On an iPhone the camera works too, and the Passwords app keeps the code.</p>
    <img className="qr" src={x.qr} width={200} height={200} alt="Setup code to scan. The same key is written below." /><p><a href={x.uri}>On this phone already? Add it here</a></p>
    <div className="savekey"><b>Setup key</b><p>If you lose your phone, this key makes the same codes on a new one. Keep it in a password manager or on paper, not only on the phone.</p><p className="reckey">{x.secret.match(/.{1,4}/g)!.join(" ")}</p><button type="button" className="btn small" onClick={async () => store.toast(await copy(x.secret) ? "Copied" : "Copying was blocked. Write it down instead.")}><Icon n="copy" />Copy</button></div>
    <Form label={first ? "Turn it on" : "Add it"} busy="Checking…" onSubmit={async d => { if (!d.saved) return "Save the setup key first, then tick the box."; const c = d.code.replace(/\D/g, ""); if (c.length !== 6) return "Enter the 6 digits the app shows."; try { await cloud.confirm(x.id, c); } catch { return "That code didn't match. Wait for the next one and try again. If it keeps failing, check that the phone sets its time automatically."; } close(); store.toast(first ? "Second step is on. Your other devices were signed out." : "Authenticator added"); }}>
      <label className="check"><input type="checkbox" name="saved" />I have saved the setup key somewhere other than this phone</label><Field label="6-digit code from the app">{id => <input id={id} name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} />}</Field></Form></Dialog>;
}

export function FolderBackups() {
  const [s, setS] = useState<BackupState | null>(null), [n, setN] = useState<Record<string, number> | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false), info = backups.info();
  const load = async () => { const x = await backups.state(); setS(x); setN(x === "granted" ? await backups.counts().catch(() => null) : null); };
  useEffect(() => { void load(); const f = () => void load(); addEventListener("backups", f); return () => removeEventListener("backups", f); }, []);
  const run = async (f: () => Promise<unknown>) => { setBusy(true); setErr(""); try { await f(); } catch { setErr("Couldn't write to that folder. Check that it still exists and has space, or choose another."); } await load(); setBusy(false); };
  const choose = () => run(async () => { if (await backups.choose()) { await backups.run(); store.toast("First backup saved"); } });
  const ok = s === "granted" && !info?.failed;
  return <section className="part"><header className="sec"><h2>Automatic backup files</h2>{s && backups.can() && <span className={"tag " + (s === "off" ? "" : ok ? "g-good" : "g-bad")}>{s === "off" ? "Off" : ok ? "On" : "Needs you"}</span>}</header>
    <p>Sealed copies in a folder you choose, apart from the server. Anyone who finds one sees only scrambled text: it opens with your passphrase or recovery key and nothing else.</p>
    {!backups.can() ? <p className="hint">This browser can't save to a folder by itself. Turn this on once in Chrome or Edge on your computer. On a phone, use Save a backup file below. The server still keeps a version every night.</p> : s === "off" ? <><p>Choose a folder that OneDrive, Google Drive or iCloud keeps in sync, and there is a copy outside this computer too. A file is saved at most once an hour while you work here. The last 7 days, 5 weeks and 12 months are kept.</p><div className="acts"><button className="btn main" disabled={busy} onClick={() => void choose()}>Choose a folder</button></div></>
      : s && <><Line t={info?.name ?? "Your folder"} s={ok ? `${info?.at ? "Last saved " + moment(info.at) : "Saving the first one"}.${n ? ` ${n.daily} daily, ${n.weekly} weekly and ${n.monthly} monthly files.` : ""}` : s === "prompt" ? "The browser wants your permission again before it saves there. Choose to allow it on every visit." : "The folder can't be reached. Choose it again."}>{s === "prompt" ? <button className="btn main" disabled={busy} onClick={() => void run(async () => { if (await backups.allow()) await backups.run(); })}>Allow</button> : ok ? <button className="btn" disabled={busy} onClick={() => void run(async () => { await backups.run(); store.toast("Backup saved"); })}>{busy ? "Saving…" : "Save one now"}</button> : null}</Line><div className="acts"><button className="btn small" disabled={busy} onClick={() => void choose()}>Choose another folder</button><button className="btn small" disabled={busy} onClick={() => void run(() => backups.stop())}>Turn off</button></div></>}
    <p className="err" role="alert">{err}</p></section>;
}
// Saves in the background while the records are open, and says so only when something needs the person.
export function BackupWatch() {
  const { status } = useStore(), [s, setS] = useState<BackupState>("off"), [hide, setHide] = useState(false);
  useEffect(() => {
    const go = async () => { if (!backups.can() || !backups.on()) return setS("off"); const x = await backups.state(); if (x === "granted" && backups.due()) await backups.run().catch(() => {}); setS(x === "granted" && backups.info()?.failed ? "lost" : x); };
    if (status.kind === "ok") void go(); const t = setInterval(() => void go(), 60000), f = () => void backups.state().then(setS); addEventListener("backups", f); return () => { clearInterval(t); removeEventListener("backups", f); };
  }, [status.kind]);
  if (hide || s === "off" || s === "granted") return null;
  return <div className="notice" role="status"><p>{s === "prompt" ? "Automatic backups are waiting for your permission to use the folder." : "The last automatic backup couldn't be saved."}</p>{s === "prompt" ? <button className="btn small" onClick={async () => { try { if (await backups.allow()) await backups.run(); } catch { /* shown in Settings */ } setS(await backups.state()); }}>Allow</button> : <a className="btn small" href="#settings">Open Settings</a>}<button className="round" aria-label="Hide until next time" onClick={() => setHide(true)}><Icon n="x" /></button></div>;
}

// Pages that load on their own. The first visit brings only what the first screen needs. Once the workspace is open the
// rest follows in the background, so every page also works later without a connection and after a new version is online.
import { useEffect, useState, type ComponentType } from "react";

type Load<T> = () => Promise<T>;
type Part<T> = { at?: T; get: () => Promise<T> };
const parts: Part<unknown>[] = [];
// One file of the site, fetched once. A failed try is forgotten, so the next one starts again.
export function part<T>(load: Load<T>): Part<T> {
  let run: Promise<T> | null = null; const p: Part<T> = { get: () => run ??= load().then(m => p.at = m, e => { run = null; throw e; }) }; parts.push(p); return p;
}
// A component out of such a file. When the file is already here it draws at once, without a step in between.
export function late<T, P extends object>(p: Part<T>, pick: (m: T) => ComponentType<P>, quiet = false): ComponentType<P> {
  return function Late(props: P) {
    const [, draw] = useState(0), [bad, setBad] = useState(false), [n, again] = useState(0);
    useEffect(() => { if (p.at) return; let on = true; p.get().then(() => on && draw(x => x + 1), () => on && setBad(true)); return () => { on = false; }; }, [n]);
    useEffect(() => { if (!bad) return; const f = () => { setBad(false); again(x => x + 1); }; addEventListener("online", f); return () => removeEventListener("online", f); }, [bad]);
    if (p.at) { const C = pick(p.at); return <C {...props} />; }
    if (quiet) return null;
    return bad ? <div className="page narrow"><section className="empty"><h1>This page hasn't loaded yet</h1><p>{navigator.onLine ? "It may have been updated since you opened the site. Your records are safe." : "You are offline. It opens by itself once you are connected. Your records are safe."}</p><div className="acts"><button className="btn main" onClick={() => { setBad(false); again(x => x + 1); }}>Try again</button><button className="btn" onClick={() => location.reload()}>Reload the site</button></div></section></div>
      : <p className="calm opening" role="status">Opening…</p>;
  };
}
// Fetches what is still missing, one after another, and tries again later when the connection drops.
let warm = false;
export async function bringAll(extra: Load<unknown>[] = []) {
  if (warm) return; warm = true;
  for (const f of [...parts.map(p => p.get), ...extra]) for (let n = 0; ; n++) try { await f(); break; } catch {
    if (n > 5) break; await new Promise<void>(ok => { const go = () => { removeEventListener("online", go); clearTimeout(t); ok(); }, t = setTimeout(go, 4000 * 2 ** n); addEventListener("online", go); });
  }
}

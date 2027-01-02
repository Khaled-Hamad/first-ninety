// Dollars, riyals and pounds side by side. Typing in one changes the other two.
import { useState } from "react";
import { amount, convert, money, useRates, type Cur } from "../lib/outside";
import { DEMO } from "../lib/cloud";

const LIST: [Cur, string, string][] = [["USD", "US dollar", "$"], ["SAR", "Saudi riyal", "SAR"], ["EGP", "Egyptian pound", "E£"]];
export function Money() {
  const { v: r, state, again } = useRates(), [from, setFrom] = useState<{ c: Cur; t: string }>({ c: "USD", t: "100" }), n = amount(from.t), day = r && new Date(r.of).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }), old = r && !DEMO && Date.now() - r.of > 3 * 864e5;
  return <section className="cash" aria-label="Currency"><header className="sec"><h2>Currency</h2>{r && <span>{DEMO ? "Made-up rates" : "Daily rates"}</span>}</header>
    <div className="cash-l" role="group" aria-label="Type in any of the three">{LIST.map(([c, name, sign]) => { const on = from.c === c, out = on ? from.t : r && n != null ? money(convert(n, from.c, c, r)) : ""; return <label key={c} className={on ? "on" : ""}><span><b>{name}</b><small>{c}</small></span><input inputMode="decimal" autoComplete="off" enterKeyHint="done" aria-label={`${name}, ${sign}`} style={{ "--n": Math.max(0, out.length - 7) } as React.CSSProperties} value={out} placeholder={r ? "0" : "–"} disabled={!r} maxLength={15} onFocus={e => e.target.select()} onChange={e => setFrom({ c, t: e.target.value })} /></label>; })}</div>
    <p className="err" role="alert">{r && n == null && from.t.trim() ? "Type a number, such as 1,500." : ""}</p>
    {r ? <><p className="cash-r"><span>1 USD = <b>{money(r.EGP)}</b> EGP</span><span>1 SAR = <b>{money(r.EGP / r.SAR)}</b> EGP</span><span>1 USD = <b>{money(r.SAR)}</b> SAR</span></p>
      <p className="src">{DEMO ? "These rates are made up for the preview." : <><span className={old ? "late" : ""}>From {day}{state === "old" ? ", a newer set couldn't be loaded" : ""}.</span> A bank or exchange office gives a slightly different rate. <a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates By Exchange Rate API</a></>}</p></>
      : <p className="src" role="status">{state === "bad" ? <>The rates couldn't be loaded. <button className="text" onClick={again}>Try again</button></> : "Loading today's rates…"}</p>}</section>;
}

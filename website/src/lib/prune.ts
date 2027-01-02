// Takes the measures out of a drawn page that have no data yet, and lists them by name. A real zero stays.
export type Waiting = { t: string; s: string; d: Record<string, string> };
const none = /^(—|–|-|0\/0)$/, text = (e: Element | null | undefined) => (e?.textContent ?? "").replace(/\s+/g, " ").trim(), cap = (s: string) => s.replace(/^./, c => c.toUpperCase());
const data = (e: HTMLElement) => ({ ...e.dataset }) as Record<string, string>;
function blank(c: Element): boolean {
  const ups = [...c.querySelectorAll(".up-card")]; if (ups.length) return ups.every(u => text(u.querySelector(".cnt")) === "0");
  const body = c.querySelector(".ch-body"); if (!body) return false; const kids = [...body.children].filter(k => !k.matches(".hm-legend, .ch-note, .ch-legend"));
  return kids.length > 0 && kids.every(k => { if (k.matches(".ch-empty")) return true;
    if (k.matches(".hbars")) return [...k.querySelectorAll(".hb-v")].every(v => none.test(text(v)));
    const t = k.matches("table.hm") ? k : k.querySelector("table.hm"); return t ? [...t.querySelectorAll("td.hm-c")].every(d => d.matches(".hm-na, .hm-sq0")) : /^0 records in/.test(text([...k.querySelectorAll("svg text")].at(-1))); });
}
// again: draws the same page with another choice of one switch, because a measure may be empty while its neighbour isn't.
export function prune(html: string, again: (k: string, v: string) => string): { html: string; waiting: Waiting[] } {
  const read = (h: string) => new DOMParser().parseFromString(h, "text/html").body, b = read(html), waiting: Waiting[] = [], name = (c: Element) => text(c.querySelector("h3"));
  const add = (t: string, s: string, d: Record<string, string> = {}) => { const o = waiting.find(w => w.t === t); if (!o) waiting.push({ t, s: cap(s), d }); };
  for (const e of b.querySelectorAll<HTMLElement>(".tiles > .tile")) if (none.test(text(e.querySelector(".tile-v")))) { const s = text(e.querySelector(".tile-s")); add(text(e.querySelector(".tile-l")), /^(add|set|log|no |none)/i.test(s) ? s : "", data(e)); e.remove(); }
  for (const c of [...b.querySelectorAll(".card")]) {
    if (!c.isConnected || !blank(c)) continue; const sw = [...c.querySelectorAll<HTMLElement>("[data-act=rpt-set]:not(.on)")], i = name(c);
    if (sw.some(x => { const o = [...read(again(x.dataset.k!, x.dataset.v!)).querySelectorAll(".card")].find(y => name(y) === i); return o && !blank(o); })) continue;
    add(i, text(c.querySelector(".ch-empty"))); c.remove();
  }
  for (const g of b.querySelectorAll(".ch-grid, .tiles")) if (!g.children.length) g.remove(); else if (g.matches(".ch-grid") && g.children.length === 1) g.className = "ch-grid";
  return { html: b.innerHTML, waiting };
}

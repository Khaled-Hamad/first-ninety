// Movement shared by the whole site. Everything here steps aside when the device asks for less motion.
import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

const quiet = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
// Opened from the keyboard, so it should be there at once.
export const byKey = () => performance.now() - last.key < 400;
export const still = () => !quiet || quiet.matches;

// The long version of an entrance plays once per page and visit. After that the page is simply there.
const seen = new Set<string>();
export const intro = { page: "", first: true, at: 0, get on() { return this.first && performance.now() - this.at < 1500; } };
export function arrive(page: string) { if (intro.page === page) return; intro.page = page; intro.first = !seen.has(page); intro.at = performance.now(); seen.add(page); if (typeof document !== "undefined") document.documentElement.dataset.visit = intro.first ? "first" : "again"; }

// Where the last press was, so a small celebration can start under the finger. Keys get no page movement.
const last = { x: 0, y: 0, at: -1e9, key: -1e9, swipe: -1e9 };
if (typeof addEventListener === "function" && typeof document !== "undefined") {
  addEventListener("pointerdown", e => { last.x = e.clientX; last.y = e.clientY; last.at = performance.now(); last.key = -1e9; }, { capture: true, passive: true });
  addEventListener("keydown", () => { last.key = performance.now(); }, { capture: true, passive: true });
  addEventListener("popstate", e => { if ((e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition) last.swipe = performance.now(); });
}

/* going from page to page */
const ORDER = ["home", "today", "plan", "people", "kpis", "promises", "results", "skills", "leave", "health", "insights", "wrap", "lead", "reports", "year", "first", "keys", "learn", "role", "me", "words", "settings"];
const head = (r: string) => r.split("/")[0].split("-")[0] || "home", deep = (r: string) => /^(person|task|meet|session|agendas|frame|guide)/.test(r);
const PANEL = "main :is(.hero, .slim, .rhero, .qhero, .strip, .mh), .gate-r, .gate-t";
const near = (e: Element | null | undefined) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom > 40 && r.top < innerHeight - 40; };
type Doc = Document & { startViewTransition?: (f: () => void) => { finished: Promise<void>; ready: Promise<void>; updateCallbackDone: Promise<void> } };
let busy = 0;
export function morph(apply: () => void, way: string, person = "") {
  const d = document as Doc, root = document.documentElement, t = performance.now();
  if (root.dataset.world) { root.dataset.enter = "world"; root.dataset.way = way; return apply(); } // the camera moves instead of the page
  if (still() || !d.startViewTransition || document.visibilityState === "hidden" || t - last.key < 900 || t - last.swipe < 900) { delete root.dataset.enter; return apply(); }
  const named: HTMLElement[] = [], name = (e: Element | null | undefined, n: string) => { if (near(e)) { (e as HTMLElement).style.viewTransitionName = n; named.push(e as HTMLElement); } }, clear = () => { for (const e of named.splice(0)) e.style.viewTransitionName = ""; };
  // The dark panel and a person's ring travel between pages. Everything else slides with its page.
  const mark = () => { const pressed = t - last.at < 900 ? document.elementFromPoint(last.x, last.y)?.closest("a.night") : null; name(pressed ?? [...document.querySelectorAll(PANEL)].find(near), "panel"); if (person) name(document.querySelector(`main .ring[data-id="${CSS.escape(person)}"]`), "ring"); };
  const mine = ++busy; mark(); root.dataset.way = way; root.dataset.enter = "morph";
  const v = d.startViewTransition(() => { clear(); flushSync(apply); last.at = -1e9; mark(); });
  v.ready.catch(() => {}); v.updateCallbackDone.catch(() => {}); v.finished.catch(() => {}).finally(() => { clear(); if (mine === busy) delete root.dataset.way; });
}
export function turn(from: string, to: string, apply: () => void) {
  const a = head(from), b = head(to); if (a === b) return apply();
  const way = deep(to) && !deep(from) ? "in" : deep(from) && !deep(to) ? "out" : ORDER.indexOf(b) >= ORDER.indexOf(a) ? "next" : "prev", p = /^person-([^/]+)/.exec(to) ?? /^person-([^/]+)/.exec(from);
  morph(apply, way, p?.[1]);
}

/* lists: when one row leaves, the others close the gap */
export function settle() {
  if (still() || typeof document === "undefined") return;
  const was = new Map<Element, number>(); for (const e of document.querySelectorAll("main :is(.rows, .cards, .board ul) > li")) { const y = e.getBoundingClientRect().top; if (y > -200 && y < innerHeight + 400) was.set(e, y); if (was.size > 80) break; }
  if (was.size) requestAnimationFrame(() => { for (const [e, y] of was) { if (!e.isConnected) continue; const d = y - e.getBoundingClientRect().top; if (Math.abs(d) > 1 && Math.abs(d) < 400) e.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(.22, 1, .36, 1)" }); } });
}

/* numbers and lines */
const ease = (t: number) => 1 - (1 - t) ** 4;
// Runs f from 0 to 1. Returns how to stop it.
function run(ms: number, f: (t: number) => void) { let id = 0, t0 = -1; const step = (t: number) => { if (t0 < 0) t0 = t; const p = Math.min(1, (t - t0) / ms); f(ease(p)); if (p < 1) id = requestAnimationFrame(step); }; id = requestAnimationFrame(step); return () => cancelAnimationFrame(id); }
// A value that glides to where it should be: from nothing on the first visit, from the old value after a change.
export function useGlide(v: number, ms = 700, from = 0, always = false) {
  const [x, setX] = useState(() => still() || !intro.on && !always ? v : from), now = useRef(x);
  useLayoutEffect(() => { const a = now.current; if (a === v) return; if (still()) { now.current = v; setX(v); return; } return run(ms, t => { now.current = t === 1 ? v : a + (v - a) * t; setX(now.current); }); }, [v]);
  return x;
}
type P = number[][];
const spread = (p: P, n: number): P => { if (p.length === 1) return Array.from({ length: n }, () => p[0]); const a = p[0][0], w = p.at(-1)![0] - a; let j = 0; return Array.from({ length: n }, (_, i) => { const x = a + w * i / (n - 1); while (j < p.length - 2 && p[j + 1][0] < x) j++; const [x0, y0] = p[j], [x1, y1] = p[j + 1]; return [x, x1 === x0 ? y1 : y0 + (y1 - y0) * Math.max(0, Math.min(1, (x - x0) / (x1 - x0)))]; }); };
// The line of one KPI bends into the line of the next.
export function useBend(key: string, pts: P): P {
  const shown = useRef<{ key: string; pts: P }>({ key, pts }), [mid, setMid] = useState<P | null>(null);
  useLayoutEffect(() => { const s = shown.current; if (s.key === key || still() || !s.pts.length || !pts.length) { shown.current = { key, pts }; setMid(null); return; } const n = 72, a = spread(s.pts, n), b = spread(pts, n); shown.current = { key, pts: a }; setMid(a);
    return run(520, t => { if (t === 1) { shown.current = { key, pts }; setMid(null); } else { const m = a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]); shown.current.pts = m; setMid(m); } }); }, [key]);
  useLayoutEffect(() => { if (!mid) shown.current = { key, pts }; });
  return mid ?? pts;
}

/* a handful of paper for something finished */
const PAPER = ["#ff7a59", "#1a5fe0", "#2fb37e", "#ffc35c", "#a98bf0", "#8db8ff"];
export function burst(n = 18) {
  if (still()) return; const now = performance.now(), hit = now - last.at < 1500, x = hit ? last.x : innerWidth / 2, y = hit ? last.y : innerHeight - 90, box = document.createElement("div"); box.className = "paper-bits"; box.setAttribute("aria-hidden", "true");
  for (let i = 0; i < n; i++) { const e = document.createElement("i"), a = -Math.PI / 2 + (i / (n - 1) - .5) * Math.PI * 1.5 + (Math.random() - .5) * .3, far = 46 + Math.random() * (n > 24 ? 150 : 74), dx = Math.cos(a) * far, dy = Math.sin(a) * far, r = Math.random() * 500 - 250; e.style.cssText = `left:${x}px;top:${y}px;background:${PAPER[i % PAPER.length]};${i % 3 ? "width:5px;height:10px;border-radius:2px" : "width:7px;height:7px;border-radius:50%"}`; box.append(e);
    e.animate([{ transform: "translate(-50%, -50%) scale(.6)", opacity: 1, easing: "cubic-bezier(.16, 1, .3, 1)" }, { transform: `translate(${dx}px, ${dy}px) rotate(${r * .7}deg)`, opacity: 1, offset: .5, easing: "cubic-bezier(.4, 0, .7, .4)" }, { transform: `translate(${dx * 1.15}px, ${dy + 70}px) rotate(${r}deg)`, opacity: 0 }], { duration: 850 + Math.random() * 350, fill: "forwards" }); }
  document.body.append(box); setTimeout(() => box.remove(), 1300);
}

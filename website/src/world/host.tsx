// The 3D world behind the pages. This file is small and always loaded: it decides whether this device gets the world,
// fetches the rest when there is a moment, and ties pages, records and the camera together. Without it the site is as before.
import { useHour } from "../ui/hour";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { World } from "./scene";
import type { State } from "../lib/model";
import { still } from "../ui/motion";
import { look } from "./view";

const KEY = "manager360.3d", SLOW = "manager360.3d.slow";
export type Choice = "auto" | "on" | "off";
const mem = (k: string) => { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } }, keep = (k: string, v: string) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* blocked */ } };
const asked = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("3d");
let choice = (asked === "on" || asked === "off" ? asked : mem(KEY) || "auto") as Choice, failed = false, w: World | null = null, loading: Promise<void> | null = null;
const subs = new Set<() => void>(), tell = () => { version++; subs.forEach(f => f()); }; let version = 0;
const gl = (() => { let ok: boolean | null = null, by = ""; return () => { if (by !== choice) { by = choice; ok = null; } return ok ??= (() => { try { const c = document.createElement("canvas"), x = c.getContext("webgl2", { failIfMajorPerformanceCaveat: choice !== "on" }); if (!x) return false; const i = x.getExtension("WEBGL_debug_renderer_info"), by = String(x.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : x.RENDERER)); x.getExtension("WEBGL_lose_context")?.loseContext(); return choice === "on" || !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(by); } catch { return false; } })(); }; })();
type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
/** Should this device show the world? Automatic says no to weak graphics, saving data, and anything that proved too slow. */
const able = () => typeof document !== "undefined" && !failed && choice !== "off" && (choice === "on" || !(navigator as Nav).connection?.saveData && ((navigator as Nav).deviceMemory ?? 8) >= 3 && !mem(SLOW)) && gl();
export const world = {
  get on() { return able(); }, get w() { return w; }, get choice() { return choice; }, get slow() { return !!mem(SLOW); },
  choose(c: Choice) { choice = c; failed = false; keep(KEY, c === "auto" ? "" : c); keep(SLOW, ""); if (c === "off") drop(); tell(); }
};
// A phone takes the graphics away from a page in the background. The world then starts again on a fresh canvas.
let life = 0;
function drop() { w?.end(); w = null; loading = null; mark(); }
const mark = () => { const d = document.documentElement.dataset; if (able()) d.world = w ? "on" : "soon"; else delete d.world; };
export const useWorld = () => { useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => version, () => version); return able(); };
export const useReady = () => { useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => version, () => version); return w; };

async function start(canvas: HTMLCanvasElement) {
  const { World } = await import("./scene"), fine = matchMedia("(pointer: fine)").matches, big = innerWidth > 900, test = new URLSearchParams(location.search).get("tier"), tier = test === "high" || test === "mid" || test === "low" ? test : fine && big && (navigator.hardwareConcurrency ?? 4) >= 6 ? "high" : (navigator.hardwareConcurrency ?? 4) >= 4 ? "mid" : "low";
  const x = new World(canvas, tier, choice !== "on"); x.onSlow = () => { failed = true; if (choice !== "on") keep(SLOW, "1"); drop(); tell(); }; x.onLost = () => { if (++life > 3) failed = true; drop(); if (document.visibilityState === "visible") tell(); else document.addEventListener("visibilitychange", tell, { once: true }); }; x.still = still(); const h = new URLSearchParams(location.search).get("hour"); if (h) x.fixedHour = +h;
  try { await x.build(); } catch (e) { x.end(); throw e; } w = x;
}

/** Draws the world and moves it with the page. pose: where the camera stands. S: the records, or null while locked. */
export function WorldHost({ S, pose, focus, first }: { S: State | null; pose: string; focus?: string; first?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), on = useWorld(), ready = useReady(), was = useRef({ pose: "", S: null as State | null });
  useLayoutEffect(mark);
  const hour = useHour(); useEffect(() => { w?.wake(2500); }, [hour]);
  useEffect(() => { if (!on || !ref.current || w) return; const c = ref.current; let live = true; const go = () => { loading ??= start(c).then(() => { mark(); tell(); }, e => { console.warn("3D is off:", e); failed = true; loading = null; mark(); tell(); }); }; const t = setTimeout(() => live && go(), 60); return () => { live = false; clearTimeout(t); }; }, [on, life]);
  useEffect(() => () => { if (w) drop(); }, []);
  // The records as shapes. Locking takes them out at once.
  useLayoutEffect(() => { if (!ready) return; const open = !!S && !was.current.S; was.current.S = S; ready.set(S ? look(S) : null); if (open && first !== false) ready.pulse(); }, [ready, S]);
  useLayoutEffect(() => { if (!ready || !pose) return; if (!was.current.pose) ready.intro(); was.current.pose = pose; measure(ready); ready.go(pose, { focus }); }, [ready, pose, focus]);
  useEffect(() => {
    if (!ready) return; const q = matchMedia("(prefers-reduced-motion: reduce)"), calm = () => { ready.still = q.matches; }, size = () => measure(ready), roll = () => { ready.scroll(rolled()); }, o = new ResizeObserver(size); o.observe(document.documentElement);
    // Pressing and dragging on open ground turns the world. A finger that moves up or down still scrolls.
    let at: { x: number; y: number; id: number; go: boolean } | null = null; const free = (e: PointerEvent) => { const t = e.target as Element; return e.clientY < stageEnd() - scrollY && (t === document.documentElement || t === document.body || !!t.closest?.(".world, .spots, .shell > main, .front")) && !t.closest("a, button, input, select, textarea, dialog, h1, h2, p, li"); };
    const down = (e: PointerEvent) => { if (e.button === 0 && free(e)) at = { x: e.clientX, y: e.clientY, id: e.pointerId, go: false }; }, move = (e: PointerEvent) => { if (e.pointerType === "mouse") ready.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); if (!at || at.id !== e.pointerId) return; const dx = e.clientX - at.x, dy = e.clientY - at.y; if (!at.go && Math.hypot(dx, dy) < 5) return; if (!at.go && e.pointerType !== "mouse" && Math.abs(dy) > Math.abs(dx)) { at = null; return; } at.go = true; document.documentElement.dataset.turning = "1"; ready.turn(dx, e.pointerType === "mouse" ? dy : 0, true); at.x = e.clientX; at.y = e.clientY; }, up = () => { if (at?.go) ready.turn(0, 0, false); at = null; delete document.documentElement.dataset.turning; };
    addEventListener("resize", size); addEventListener("scroll", roll, { passive: true }); q.addEventListener("change", calm); for (const [n, f] of [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up]] as const) addEventListener(n, f, { passive: true }); size();
    return () => { o.disconnect(); removeEventListener("resize", size); removeEventListener("scroll", roll); q.removeEventListener("change", calm); for (const [n, f] of [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up]] as const) removeEventListener(n, f); };
  }, [ready]);
  return on ? <div className="world" aria-hidden="true"><canvas ref={ref} key={life} /><i className="w-veil" /></div> : null;
}
// The stage is the open part at the top of a page. What follows it lies on a sheet over the world.
const STAGE = "[data-stage], main .page > .top, main .page > .who";
const stageEnd = () => { const l = document.querySelectorAll<HTMLElement>(STAGE), e = [...l].find(x => x.hasAttribute("data-stage")) ?? l[0]; return e ? e.getBoundingClientRect().bottom + scrollY : innerHeight; };
function measure(x: World) { const s = document.querySelector("aside"), side = s && getComputedStyle(s).display !== "none" ? s.getBoundingClientRect().right : 0, end = Math.min(innerHeight, Math.max(160, stageEnd())); x.size(innerWidth, innerHeight, side, end); x.scroll(rolled()); }
// The front page moves the camera itself as it scrolls, so there the picture stays where it is.
const rolled = () => document.querySelector(".trip") ? 0 : scrollY;
/** Tells the style sheet where the sheet begins. Runs with every page, also before the world is there. */
export function useSheet(key: string, on: boolean) {
  useLayoutEffect(() => { const root = document.documentElement; if (!on) { root.style.removeProperty("--sheet"); return; } const f = () => { const l = document.querySelector(STAGE); root.style.setProperty("--sheet", l ? `${Math.round(stageEnd() - (document.querySelector(".shell > main")?.getBoundingClientRect().top ?? 0) - scrollY)}px` : "0px"); if (w) measure(w); }; f(); const o = new ResizeObserver(f), m = document.querySelector(".shell > main"); if (m) o.observe(m); for (const e of document.querySelectorAll(STAGE)) o.observe(e); const t = new MutationObserver(f); if (m) t.observe(m, { childList: true, subtree: false }); const p = m?.querySelector(".opening"); if (p) t.observe(m!, { childList: true, subtree: true }); return () => { o.disconnect(); t.disconnect(); }; }, [key, on]);
}

/** A label that stays with something in the world. It is a real link, so it works with the keyboard and a screen reader. */
export function Spot({ id, href, cls = "", label, children, onOpen, tap }: { id: string; href?: string; cls?: string; label?: string; children?: ReactNode; onOpen?: () => void; tap?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), x = useReady(); useEffect(() => x && ref.current ? x.join({ el: ref.current, id }) : undefined, [x, id]);
  const hot = (on: boolean) => () => x?.point(on ? id : ""), p = { onPointerEnter: hot(true), onPointerLeave: hot(false), onFocus: hot(true), onBlur: hot(false), "aria-label": label };
  return <div className={"spot " + cls} ref={ref} data-off="1">{href ? <a href={href} {...p}>{children}</a> : onOpen || tap ? <button onClick={onOpen} {...p}>{children}</button> : <span {...(label ? { "aria-label": label } : {})}>{children}</span>}</div>;
}
export const Spots = ({ name, children }: { name?: string; children: ReactNode }) => { const x = useReady(), [late, set] = useState(false); useEffect(() => { const t = setTimeout(() => set(true), still() ? 0 : 450); return () => clearTimeout(t); }, []); return x ? <nav className={"spots" + (late ? " in" : "")} aria-label={name ?? "In the landscape"}>{children}</nav> : null; };

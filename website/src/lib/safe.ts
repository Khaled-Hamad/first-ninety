import { useSyncExternalStore } from "react";
// Screen-share safe: while it is on, nothing that is only for you can be opened. It is never stored, and a reload turns it off.
let on = false; const subs = new Set<() => void>();
export const safe = { get: () => on, set(v: boolean) { on = v; document.documentElement.classList.toggle("safe", v); subs.forEach(f => f()); } };
export const useSafe = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => on);

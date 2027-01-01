import { useEffect } from "react";
import { store } from "./store";
// Locks after a quiet spell, and after the page was left for as long as the person allows.
// The clock is checked before a touch counts as activity: otherwise the first click after a night's sleep would keep the records open.
export function useAutoLock(on: boolean, idle: number, away: number) {
  useEffect(() => {
    if (!on) return; let last = Date.now(), left = document.hidden ? Date.now() : 0, done = false, t2 = 0;
    const lock = (why: string) => { if (!done) { done = true; void store.lock(why); } };
    const check = () => {
      const now = Date.now();
      if (now - last > idle * 6e4) lock(`Locked after ${idle} minutes without activity.`);
      else if (left && away >= 0 && now - left >= away * 6e4) lock("Locked because you left the page.");
      return done;
    };
    const act = () => { if (!check()) last = Date.now(); };
    const see = () => { if (document.hidden) { left = Date.now(); if (away >= 0) t2 = window.setTimeout(check, away * 6e4); if (away === 0) check(); } else { clearTimeout(t2); if (!check()) left = 0; } };
    const ev = ["pointerdown", "keydown", "scroll"]; ev.forEach(x => addEventListener(x, act, { passive: true, capture: true })); document.addEventListener("visibilitychange", see);
    const t = setInterval(check, 10000); return () => { clearInterval(t); clearTimeout(t2); ev.forEach(x => removeEventListener(x, act, { capture: true })); document.removeEventListener("visibilitychange", see); };
  }, [on, idle, away]);
}

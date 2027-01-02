// The hour of the day, for everything on the page that changes with it. ?hour=17.5 in the address tries another one.
import { useSyncExternalStore } from "react";
const test = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("hour");
export const hourNow = (d = new Date()) => test !== null && test !== "" && +test >= 0 && +test < 24 ? +test : d.getHours() + d.getMinutes() / 60;
export type Part = "dawn" | "day" | "dusk" | "night";
export const partOf = (h: number): Part => h >= 5 && h < 8 ? "dawn" : h >= 8 && h < 16.5 ? "day" : h >= 16.5 && h < 19 ? "dusk" : "night";
// A page that stays open moves on with the day: looked at every minute and when you come back to it.
const watch = (f: () => void) => { const t = setInterval(f, 60000); document.addEventListener("visibilitychange", f); return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); }; };
const tenth = () => Math.floor(hourNow() * 10) / 10;
export const useHour = () => useSyncExternalStore(watch, tenth, () => 12);

// The only two things this site asks from outside services: the weather of a city, and daily exchange rates.
// The requests carry the city's position or nothing at all: no name, no records, no cookies and no page address. The answers stay on this device so the page also works offline.
import { useEffect, useReducer } from "react";
import { DEMO } from "./cloud";
import { CITIES } from "./cities";
import { iso } from "./dates";

export type Kind = "clear" | "part" | "cloud" | "fog" | "rain" | "snow" | "storm";
export type Hour = { t: string; c: number; code: number; day: boolean };
export type Weather = { city: string; at: number; day: string; c: number; feels: number; wind: number; code: number; light: boolean; max: number; min: number; wet: number; hours: Hour[]; next: { max: number; min: number; code: number } };
export type Rates = { at: number; of: number; next: number; SAR: number; EGP: number };
const WORDS: [number[], Kind, string][] = [[[0], "clear", "Clear"], [[1], "part", "Mostly clear"], [[2], "part", "Partly cloudy"], [[3], "cloud", "Cloudy"], [[45, 48], "fog", "Fog"], [[51, 53, 55, 56, 57], "rain", "Drizzle"], [[61, 63, 66], "rain", "Rain"], [[65, 67], "rain", "Heavy rain"], [[71, 73, 75, 77, 85, 86], "snow", "Snow"], [[80, 81, 82], "rain", "Showers"], [[95, 96, 99], "storm", "Thunderstorm"]];
export const sky = (code: number): { k: Kind; t: string } => { const w = WORDS.find(x => x[0].includes(code)); return w ? { k: w[1], t: w[2] } : { k: "cloud", t: "Cloudy" }; };
export const cityOf = (id?: string) => CITIES.find(c => c.id === (id || "cairo")) ?? CITIES[0];

const KEY = "manager360.outside", MIN = 6e4, num = (x: unknown) => { if (typeof x !== "number" || !Number.isFinite(x)) throw new Error("answer"); return x; };
type Kept = { wx?: Weather; fx?: Rates };
const read = (): Kept => { try { return JSON.parse(localStorage.getItem(KEY)!) ?? {}; } catch { return {}; } };
let kept: Kept = DEMO || typeof localStorage === "undefined" ? {} : read();
const keep = (v: Kept) => { kept = { ...kept, ...v }; if (!DEMO) try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* full or blocked: it is asked again next time */ } };
export const forgetOutside = () => { kept = {}; try { localStorage.removeItem(KEY); } catch { /* blocked */ } };
const ask = async (u: string) => { const r = await fetch(u, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };

export function readWeather(city: string, j: any, at = Date.now()): Weather {
  const n = j.current, h = j.hourly, d = j.daily, from = h.time.findIndex((t: string) => t > n.time); if (from < 0) throw new Error("answer");
  return { city, at, day: String(n.time).slice(0, 10), c: num(n.temperature_2m), feels: num(n.apparent_temperature), wind: num(n.wind_speed_10m), code: num(n.weather_code), light: n.is_day === 1, max: num(d.temperature_2m_max[0]), min: num(d.temperature_2m_min[0]), wet: Number(d.precipitation_probability_max?.[0]) || 0,
    hours: Array.from({ length: 6 }, (_, i) => from + 1 + i * 2).filter(i => i < h.time.length).map(i => ({ t: String(h.time[i]).slice(11, 16), c: num(h.temperature_2m[i]), code: num(h.weather_code[i]), day: h.is_day[i] === 1 })), next: { max: num(d.temperature_2m_max[1]), min: num(d.temperature_2m_min[1]), code: num(d.weather_code[1]) } };
}
export function readRates(j: any, at = Date.now()): Rates { if (j.result !== "success" || j.base_code !== "USD") throw new Error("answer"); const pos = (x: unknown) => { if (num(x) <= 0) throw new Error("answer"); return x as number; }; return { at, of: pos(j.time_last_update_unix) * 1000, next: pos(j.time_next_update_unix) * 1000, SAR: pos(j.rates?.SAR), EGP: pos(j.rates?.EGP) }; }
async function weather(id: string) { const c = cityOf(id); return readWeather(c.id, await ask(`https://api.open-meteo.com/v1/forecast?latitude=${c.at[0]}&longitude=${c.at[1]}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`)); }
const rates = async () => readRates(await ask("https://open.er-api.com/v6/latest/USD"));

// The preview can't reach other sites, so it shows made-up numbers and says so.
const madeUp = (id: string): Weather => { const h = new Date().getHours(), lit = (x: number) => x % 24 >= 6 && x % 24 < 18, t = (x: number) => Math.round(15 + 5 * Math.cos(((x - 14) / 24) * 2 * Math.PI)); return { city: id, at: Date.now(), day: iso(new Date()), c: t(h), feels: t(h) - 1, wind: 14, code: 2, light: lit(h), max: 20, min: 10, wet: 5, hours: Array.from({ length: 6 }, (_, i) => h + 2 + i * 2).map((x, i) => ({ t: `${String(x % 24).padStart(2, "0")}:00`, c: t(x), code: [2, 1, 3, 1, 0, 0][i], day: lit(x) })), next: { max: 21, min: 11, code: 1 } }; };

/* asked only while the page is open and in view, and again when the connection is back */
type Seen<T> = { v: T | null; state: "load" | "ok" | "old" | "bad"; again: () => void };
const busy = new Set<string>(), failed = new Map<string, number>();
function useAsked(key: string, fresh: () => boolean, get: () => Promise<Kept>) {
  const [, draw] = useReducer((x: number) => x + 1, 0), name = key;
  const run = async (force = false) => { if (!key || DEMO || busy.has(name) || (!force && (fresh() || Date.now() - (failed.get(name) ?? 0) < 2 * MIN))) return; busy.add(name); draw(); try { keep(await get()); failed.delete(name); } catch { failed.set(name, Date.now()); } busy.delete(name); tell(); };
  useEffect(() => { if (!key || DEMO) return; const f = () => { if (document.visibilityState === "visible") void run(); }, on = () => void run(true); listeners.add(draw); void run(); const i = setInterval(f, 5 * MIN); document.addEventListener("visibilitychange", f); addEventListener("online", on); return () => { listeners.delete(draw); clearInterval(i); document.removeEventListener("visibilitychange", f); removeEventListener("online", on); }; }, [key]);
  return { again: () => void run(true), busy: busy.has(name), failed: failed.has(name) };
}
const listeners = new Set<() => void>(), tell = () => listeners.forEach(f => f());
// city "off" means that nothing is asked.
export function useWeather(id: string): Seen<Weather> {
  const off = id === "off", mine = () => kept.wx?.city === id && Date.now() - kept.wx.at < 6 * 60 * MIN ? kept.wx : null, a = useAsked(off ? "" : "wx " + id, () => !!mine() && Date.now() - mine()!.at < 30 * MIN, async () => ({ wx: await weather(id) }));
  if (DEMO) return { v: off ? null : madeUp(id), state: "ok", again: a.again }; const v = mine(); return { v, state: v ? a.failed ? "old" : "ok" : a.failed && !a.busy ? "bad" : "load", again: a.again };
}
export function useRates(): Seen<Rates> {
  // A new set comes once a day. If it is late, it is asked for again every hour.
  const a = useAsked("fx", () => !!kept.fx && (Date.now() < kept.fx.next || Date.now() - kept.fx.at < 60 * MIN), async () => ({ fx: await rates() }));
  if (DEMO) return { v: { at: Date.now(), of: Date.now(), next: 0, SAR: 3.75, EGP: 50 }, state: "ok", again: a.again }; const v = kept.fx ?? null; return { v, state: v ? a.failed ? "old" : "ok" : a.failed && !a.busy ? "bad" : "load", again: a.again };
}

/* money */
export type Cur = "USD" | "SAR" | "EGP";
export const convert = (v: number, a: Cur, b: Cur, r: Rates) => { const per = { USD: 1, SAR: r.SAR, EGP: r.EGP }; return v / per[a] * per[b]; };
// Arabic digits and separators work too.
export const amount = (s: string): number | null => { const t = s.replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/٫/g, ".").replace(/[\s,٬]/g, ""); return /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null; };
export const money = (v: number) => v.toLocaleString("en", { maximumFractionDigits: v !== 0 && v < 1 ? 4 : 2, minimumFractionDigits: v >= 1 && v % 1 ? 2 : 0 });

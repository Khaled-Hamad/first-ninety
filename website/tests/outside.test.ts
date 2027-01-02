// What comes from outside is checked before it is shown, and the sums are right.
import { expect, test } from "vitest";
import { amount, convert, money, readRates, readWeather, sky, cityOf } from "../src/lib/outside"; import { CITIES } from "../src/lib/cities";
import { now, rows } from "../src/lib/now"; import { sample } from "../src/lib/sample"; import { sampleYears } from "../src/lib/sample-years"; import { blank } from "../src/lib/model"; import { add, today } from "../src/lib/dates";
import { renderToString } from "react-dom/server"; import { createElement } from "react"; import { Home } from "../src/pages/home";
export const fx = { result: "success", base_code: "USD", time_last_update_unix: 1798848000, time_next_update_unix: 1798934400, rates: { USD: 1, SAR: 3.75, EGP: 48.6 } };
test("currency", () => {
  const r = readRates(fx); expect(convert(100, "USD", "EGP", r)).toBeCloseTo(4860); expect(convert(4860, "EGP", "SAR", r)).toBeCloseTo(375); expect(convert(5, "SAR", "SAR", r)).toBe(5);
  expect(amount("1,500.5")).toBe(1500.5); expect(amount("١٬٥٠٠٫٥")).toBe(1500.5); expect(amount("abc")).toBeNull(); expect(amount("-5")).toBeNull(); expect(amount("")).toBeNull(); expect(amount("1.2.3")).toBeNull();
  expect(money(4860)).toBe("4,860"); expect(money(13.3333)).toBe("13.33"); expect(money(.0206)).toBe("0.0206"); expect(money(0)).toBe("0"); expect(money(12.5)).toBe("12.50");
  for (const bad of [{ ...fx, result: "error" }, { ...fx, rates: { SAR: 3.75 } }, { ...fx, rates: { SAR: 3.75, EGP: 0 } }, { ...fx, rates: { SAR: "3.75", EGP: 48 } }, {}]) expect(() => readRates(bad)).toThrow();
});
test("weather", () => {
  const time = Array.from({ length: 72 }, (_, i) => `2027-01-0${2 + Math.floor(i / 24)}T${String(i % 24).padStart(2, "0")}:00`), j = { current: { time: "2027-01-02T17:15", temperature_2m: 17.6, apparent_temperature: 16, wind_speed_10m: 9, weather_code: 2, is_day: 0 }, hourly: { time, temperature_2m: time.map((_, i) => i), weather_code: time.map(() => 0), is_day: time.map(() => 1) }, daily: { weather_code: [2, 61, 3], temperature_2m_max: [20, 18, 19], temperature_2m_min: [10, 9, 11], precipitation_probability_max: [0, 60, 0] } };
  const w = readWeather("cairo", j); expect(w.hours.map(h => h.t)).toEqual(["19:00", "21:00", "23:00", "01:00", "03:00", "05:00"]); expect(w.next).toEqual({ max: 18, min: 9, code: 61 }); expect(sky(61)).toEqual({ k: "rain", t: "Rain" }); expect(sky(999).t).toBe("Cloudy");
  expect(() => readWeather("cairo", { ...j, current: { ...j.current, temperature_2m: null } })).toThrow(); expect(() => readWeather("cairo", {})).toThrow();
  expect(cityOf().name).toBe("Cairo"); expect(cityOf("gone").name).toBe("Cairo"); expect(new Set(CITIES.map(c => c.id)).size).toBe(CITIES.length);
});
test("Home opens in every stage and agrees with Today", () => {
  for (const S of [sample(), sampleYears(), ...[1, 0, -3, -89, -95, -400, 40].map(n => blank("", add(today(), n), "fri"))]) { const was = JSON.stringify(S), N = now(S), h = renderToString(createElement(Home, { S })); expect(rows(S, N)).toHaveLength(N.count); expect(h).not.toMatch(/NaN|undefined|Infinity/); expect(JSON.stringify(S)).toBe(was); }
});

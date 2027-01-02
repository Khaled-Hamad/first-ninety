// The light of the real hour, in the colours a camera would see. The upper sky is kept deep enough for white words.
type Key = { h: number; top: string; mid: string; low: string; mist: string; sun: string; power: number; sky: string; earth: string; fill: number; stars: number; az: number; el: number };
const NIGHT = { top: "#040a18", mid: "#0c1a33", low: "#26395a", mist: "#1a2942", sun: "#b4c8f0", power: 1.25, sky: "#50699c", earth: "#1a2230", fill: 1.45, stars: 1, az: -.75, el: .7 };
const KEYS: Key[] = [
  { h: 0, ...NIGHT },
  { h: 4.8, ...NIGHT, mid: "#13233f", low: "#3c4d6e", mist: "#27374f", stars: .8, az: -1, el: .55 },
  { h: 6.3, top: "#1c3557", mid: "#5d7397", low: "#f0a877", mist: "#a48c8e", sun: "#ffa468", power: 3.4, sky: "#7f93b8", earth: "#33291f", fill: .95, stars: .15, az: 1.2, el: .2 },
  { h: 7.6, top: "#1a4c8c", mid: "#5592ca", low: "#f2d3ae", mist: "#a0b2c8", sun: "#ffd3a0", power: 4.1, sky: "#94b2d6", earth: "#3b3424", fill: 1.05, stars: 0, az: 1.1, el: .36 },
  { h: 10, top: "#0f4690", mid: "#3a86cc", low: "#a9d0ee", mist: "#78a8d6", sun: "#ffeccd", power: 4.3, sky: "#9fc0e2", earth: "#454031", fill: 1.15, stars: 0, az: .95, el: .66 },
  { h: 14, top: "#0e4490", mid: "#3783ca", low: "#a5cdec", mist: "#76a6d5", sun: "#fff0da", power: 4.3, sky: "#a2c3e5", earth: "#464232", fill: 1.15, stars: 0, az: -.8, el: .74 },
  { h: 16.3, top: "#184888", mid: "#4f8bc2", low: "#f3d2a6", mist: "#a9b0bb", sun: "#ffd09a", power: 4.2, sky: "#94afd2", earth: "#403626", fill: 1.05, stars: 0, az: -1.12, el: .38 },
  { h: 17.5, top: "#1c3358", mid: "#63708f", low: "#f59c64", mist: "#a98483", sun: "#ff9a5c", power: 3.6, sky: "#7d8db3", earth: "#33271d", fill: .95, stars: .05, az: -1.28, el: .2 },
  { h: 18.5, top: "#0e1c36", mid: "#36476b", low: "#b9776c", mist: "#5b5870", sun: "#d8a0a0", power: 1.5, sky: "#5f74a4", earth: "#221f22", fill: 1.25, stars: .4, az: -1.3, el: .3 },
  { h: 19.8, ...NIGHT, mid: "#102038", low: "#33456a", mist: "#213149", stars: .85, az: -.9, el: .55 },
  { h: 24, ...NIGHT }];
type Shade = "top" | "mid" | "low" | "mist" | "sun" | "sky" | "earth";
export type Light = Omit<Key, "h" | Shade> & Record<Shade, number[]>;
const rgb = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
export function light(h: number): Light {
  const x = (h % 24 + 24) % 24, i = Math.max(1, KEYS.findIndex(k => k.h > x)), a = KEYS[i - 1], b = KEYS[i], t = (x - a.h) / (b.h - a.h), out: Record<string, number | number[]> = {};
  for (const k of Object.keys(a) as (keyof Key)[]) { const p = a[k], q = b[k]; if (k !== "h") out[k] = typeof p === "string" ? rgb(p).map((v, n) => v + (rgb(q as string)[n] - v) * t) : p + ((q as number) - p) * t; }
  return out as unknown as Light;
}
export const hourNow = (d = new Date()) => d.getHours() + d.getMinutes() / 60;

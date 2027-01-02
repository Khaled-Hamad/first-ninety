// The light of the real hour. Colours are kept deep enough that white words stay readable on the sky.
type Key = { h: number; top: string; mid: string; low: string; mist: string; sun: string; power: number; sky: string; earth: string; fill: number; lit: string; ahead: string; ground: string; stars: number; az: number; el: number };
const KEYS: Key[] = [
  { h: 0, top: "#050b26", mid: "#0b1a4e", low: "#1c3580", mist: "#14265f", sun: "#a9c0ff", power: 1.5, sky: "#5f7fe0", earth: "#0a1438", fill: 1.15, lit: "#eef2ff", ahead: "#21409c", ground: "#122a6c", stars: 1, az: -.75, el: .78 },
  { h: 4.6, top: "#071033", mid: "#122664", low: "#33489a", mist: "#1f3272", sun: "#a9c0ff", power: 1.4, sky: "#6480dc", earth: "#0c1740", fill: 1.15, lit: "#eef2ff", ahead: "#23429e", ground: "#142c6e", stars: .8, az: -1, el: .6 },
  { h: 6.4, top: "#142a78", mid: "#5a55a8", low: "#ff9d7c", mist: "#a8709a", sun: "#ffb48a", power: 3.1, sky: "#7f88e6", earth: "#3a2a5c", fill: 1.05, lit: "#fff3ea", ahead: "#2f4cae", ground: "#26388a", stars: .25, az: 1.25, el: .3 },
  { h: 9, top: "#1746b4", mid: "#4682e6", low: "#b4d0fb", mist: "#86aef0", sun: "#ffeed6", power: 3.1, sky: "#8fb2ff", earth: "#2a4288", fill: 1.25, lit: "#ffffff", ahead: "#2d5cc8", ground: "#214aa8", stars: 0, az: 1, el: .62 },
  { h: 14, top: "#1546ba", mid: "#3f7ee8", low: "#a9caff", mist: "#82adf2", sun: "#fff6e4", power: 3, sky: "#94b6ff", earth: "#2c4690", fill: 1.3, lit: "#ffffff", ahead: "#2e5ecc", ground: "#224cac", stars: 0, az: -.7, el: .86 },
  { h: 16.6, top: "#173a9e", mid: "#4f6fd2", low: "#ffbf92", mist: "#9a93cc", sun: "#ffcf9a", power: 3.3, sky: "#8d9cf0", earth: "#3c3670", fill: 1.1, lit: "#fff6ea", ahead: "#3154b8", ground: "#274298", stars: 0, az: -1.15, el: .4 },
  { h: 18, top: "#131f66", mid: "#5b3f92", low: "#ff8a73", mist: "#8a5590", sun: "#ff9f7c", power: 2.7, sky: "#7a78da", earth: "#2c2050", fill: 1.1, lit: "#ffefe6", ahead: "#2f449e", ground: "#22327e", stars: .35, az: -1.4, el: .24 },
  { h: 19.6, top: "#070f31", mid: "#172663", low: "#4a4a96", mist: "#252f70", sun: "#a9c0ff", power: 1.5, sky: "#627ede", earth: "#0c1740", fill: 1.15, lit: "#eef2ff", ahead: "#23429e", ground: "#142c6e", stars: .8, az: -.9, el: .6 },
  { h: 24, top: "#050b26", mid: "#0b1a4e", low: "#1c3580", mist: "#14265f", sun: "#a9c0ff", power: 1.5, sky: "#5f7fe0", earth: "#0a1438", fill: 1.15, lit: "#eef2ff", ahead: "#21409c", ground: "#122a6c", stars: 1, az: -.75, el: .78 }];
export type Light = Omit<Key, "h" | "top" | "mid" | "low" | "mist" | "sun" | "sky" | "earth" | "lit" | "ahead" | "ground"> & Record<"top" | "mid" | "low" | "mist" | "sun" | "sky" | "earth" | "lit" | "ahead" | "ground", number[]>;
const rgb = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
export function light(h: number): Light {
  const x = (h % 24 + 24) % 24, i = Math.max(1, KEYS.findIndex(k => k.h > x)), a = KEYS[i - 1], b = KEYS[i], t = (x - a.h) / (b.h - a.h), out: Record<string, number | number[]> = {};
  for (const k of Object.keys(a) as (keyof Key)[]) { const p = a[k], q = b[k]; if (k !== "h") out[k] = typeof p === "string" ? rgb(p).map((v, n) => v + (rgb(q as string)[n] - v) * t) : p + ((q as number) - p) * t; }
  return out as unknown as Light;
}
export const hourNow = (d = new Date()) => d.getHours() + d.getMinutes() / 60;

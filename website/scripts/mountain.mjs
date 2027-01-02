// Shapes the mountain once, by letting rain run over it, and packs the result into src/world/ground.ts.
// Only needed when the shape changes: node scripts/mountain.mjs
import fs from "node:fs"; import zlib from "node:zlib";
const N = 448, SIZE = 44, C = SIZE / (N - 1), HALF = SIZE / 2, DH = .11, TOP = 90 * DH, LAKE = -.42, STEP = .0035;
const SPOT = [[-.44, 16.4, 3.9], [.47, 16.2, 3.3], [1.02, 15.6, 2.7]], at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
let seed = 7; const rnd = () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; }, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// gradient noise
const grad = (i, j, x, y) => { const a = hash(i, j) * Math.PI * 2; return Math.cos(a) * x + Math.sin(a) * y; }, noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = t => t * t * t * (t * (t * 6 - 15) + 10); return 1.5 * lerp(lerp(grad(i, j, u, v), grad(i + 1, j, u - 1, v), f(u)), lerp(grad(i, j + 1, u, v - 1), grad(i + 1, j + 1, u - 1, v - 1), f(u)), f(v)); };
const fbm = (x, y, o = 5) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += noise(x, y) * a; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; a *= .5; } return s; };
const ridged = (x, y, o = 6) => { let s = 0, a = .55, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x, y)); n = n * n * w; w = Math.min(1, n * 1.7); s += n * a; x = x * 2.07 + 3.1; y = y * 2.07 + 8.3; a *= .5; } return s; };
const H = new Float32Array(N * N), X = i => i * C - HALF;
function base(x, z) {
  const wx = x + fbm(x * .12 + 3, z * .12, 3) * 3.2, wz = z + fbm(x * .12 + 40, z * .12 + 9, 3) * 3.2, keep = sm(0, 3.5, Math.hypot(x, z)), px = lerp(x, wx, keep), pz = lerp(z, wz, keep), r = Math.hypot(px, pz), a = Math.atan2(px, pz);
  const R = 12.4 * (1 + .11 * Math.cos(3 * a + .7) + .07 * Math.cos(5 * a + 2.1)), k = Math.max(0, 1 - r / R), face = .5 + .5 * sm(.5, 1.5, Math.abs(a));
  // long arms run down from the top
  const arm = (1 - Math.abs(Math.sin(a * 2.5 + .5 + fbm(x * .14, z * .14, 3) * 1.6))) ** 1.8, mid = sm(0, .2, k) * sm(0, .16, 1 - k);
  let h = TOP * (.6 * k ** 1.72 + .4 * k) + mid * face * (arm * 1.5 - .4) + mid * (ridged(x * .17 + 2, z * .17 + 6) - .62) * 2.9 * face + fbm(x * .5, z * .5) * .5 * sm(0, .1, k);
  const bx = x - 4.3, bz = z + 2.6; h += Math.exp(-(bx * bx + bz * bz) / 4.2) * 2.1; // a shoulder
  const gx = x + 5.2, gz = z + 3.4; h += Math.exp(-(gx * gx + gz * gz) / 5) * 1.5;
  // foothills behind, shores in front, and then the lake
  const out = Math.hypot(x, z), back = sm(-.2, .9, -Math.cos(Math.atan2(x, z))), edge = sm(15, 21.6, out + fbm(x * .16 + 20, z * .16, 4) * 7);
  h += (.34 + back * 1.9 * ridged(x * .16 + 30, z * .16 + 2, 5)) * (1 - sm(0, .5, k)) + fbm(x * .28 + 9, z * .28, 5) * .75 * (1 - sm(0, .3, k)); return lerp(h, -2.6, edge);
}
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = base(X(i), X(j));
const flat = () => { for (const [a, r, s] of SPOT) { const [sx, sz] = at(a, r); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X(i), z = X(j), d = Math.hypot(x - sx, z - sz) / s + fbm(x * .5, z * .5, 3) * .16, w = 1 - sm(.62, 1.3, d); if (w > 0) H[j * N + i] = lerp(H[j * N + i], fbm(x * .9, z * .9, 3) * .05 - .01, w); } } };
flat();
// Rain: every drop takes ground along where it runs fast and leaves it where it slows down.
const brush = []; const B = 3; { let s = 0; for (let y = -B; y <= B; y++) for (let x = -B; x <= B; x++) { const w = Math.max(0, B - Math.hypot(x, y)); if (w) { brush.push([x, y, w]); s += w; } } for (const b of brush) b[2] /= s; }
const rain = (drops, str) => { for (let n = 0; n < drops; n++) { let x = 4 + rnd() * (N - 9), y = 4 + rnd() * (N - 9), dx = 0, dy = 0, v = 1, w = 1, s = 0;
  for (let t = 0; t < 70; t++) { const i = x | 0, j = y | 0, u = x - i, q = y - j, p = j * N + i, a = H[p], b = H[p + 1], c = H[p + N], d = H[p + N + 1], gx = (b - a) * (1 - q) + (d - c) * q, gy = (c - a) * (1 - u) + (d - b) * u, h0 = a * (1 - u) * (1 - q) + b * u * (1 - q) + c * (1 - u) * q + d * u * q;
    dx = dx * .06 - gx * .94; dy = dy * .06 - gy * .94; const l = Math.hypot(dx, dy); if (l < 1e-9) break; dx /= l; dy /= l; x += dx; y += dy; if (x < 4 || y < 4 || x > N - 5 || y > N - 5) break;
    const i2 = x | 0, j2 = y | 0, u2 = x - i2, q2 = y - j2, p2 = j2 * N + i2, h1 = H[p2] * (1 - u2) * (1 - q2) + H[p2 + 1] * u2 * (1 - q2) + H[p2 + N] * (1 - u2) * q2 + H[p2 + N + 1] * u2 * q2, dh = h1 - h0; if (h1 < LAKE - .3) break;
    const cap = Math.max(-dh, .003) * v * w * 2.6; if (s > cap || dh > 0) { const m = dh > 0 ? Math.min(dh, s) : (s - cap) * .12; s -= m; H[p] += m * (1 - u) * (1 - q); H[p + 1] += m * u * (1 - q); H[p + N] += m * (1 - u) * q; H[p + N + 1] += m * u * q; }
    else { const m = Math.min((cap - s) * str, -dh); for (const [bx, by, bw] of brush) H[p + by * N + bx] -= m * bw; s += m; } v = Math.sqrt(Math.max(0, v * v - dh * 9)); w *= .985; } } };
rain(150000, .3);
// Loose slopes slide until they rest.
for (let it = 0; it < 14; it++) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const p = j * N + i; for (const q of [p + 1, p - 1, p + N, p - N]) { const d = H[p] - H[q] - C * 1.75; if (d > 0) { H[p] -= d * .22; H[q] += d * .22; } } }
flat();
// The top is in the middle, exactly as high as 90 days, and nothing else comes near it.
const mid = H[(N >> 1) * N + (N >> 1)];
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X(i), z = X(j), r = Math.hypot(x, z), p = j * N + i; H[p] += (TOP + .05 - mid) * Math.exp(-r * r / 5) + Math.exp(-r * 2.2) * .5 - .5 * Math.exp(-r * r / .5) * (r > 0 ? 1 : 1); H[p] = Math.min(H[p], TOP - .01 - r * (.62 + .3 * fbm(x * .5 + 3, z * .5, 4)) + Math.max(0, r - 6) ** 2); if (r < 1.2) H[p] = Math.max(H[p], TOP - .02 - r * 1.5); }
// pack: what the three neighbours don't already say
const Q = Int32Array.from(H, h => Math.round(h / STEP)), g = (i, j) => i < 0 || j < 0 ? 0 : Q[j * N + i], lo = new Uint8Array(N * N), hi = new Uint8Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = g(i, j) - (i && j ? g(i - 1, j) + g(i, j - 1) - g(i - 1, j - 1) : i ? g(i - 1, j) : g(i, j - 1)), z = d << 1 ^ d >> 31; lo[j * N + i] = z & 255; hi[j * N + i] = z >> 8; }
const z = zlib.deflateRawSync(Buffer.concat([lo, hi]), { level: 9 }); fs.writeFileSync(new URL("../src/world/ground.ts", import.meta.url), `// Made by scripts/mountain.mjs. Don't edit by hand.\nexport const N = ${N}, SIZE = ${SIZE}, STEP = ${STEP}, LAKE = ${LAKE};\nexport const DATA = "${z.toString("base64")}";\n`);
fs.writeFileSync("/tmp/h.bin", Buffer.from(H.buffer)); let m = 0; for (const h of H) m = Math.max(m, h); console.log(Math.round(z.length / 1024), "KB, top", m);

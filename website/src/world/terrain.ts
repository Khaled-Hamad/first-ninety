// The shape of the world, as numbers only. The mountain is 90 days high. Its ground comes from scripts/mountain.mjs,
// where rain has run over it, so it has the ridges and gullies of a real one. Distances are in world units.
import { DATA, LAKE, N, SIZE, STEP } from "./ground";
export { LAKE, N, SIZE };
export const DH = .11, TOP = 90;
/** Where the plan changes stage. */
export const CUTS = [7, 30, 60];
/** Places around the mountain: direction (0 is the front, in radians), distance from the middle. */
export const SPOT = { people: { a: -.44, r: 16.4 }, kpis: { a: .47, r: 16.2 }, goals: { a: 1.02, r: 15.6 }, promises: { a: 1.52, r: 13.6 } };
export const at = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r];

let H: Float32Array | null = null;
/** Unpacks the ground. Everything below needs it. */
export async function load() {
  if (H) return H; const raw = Uint8Array.from(atob(DATA), c => c.charCodeAt(0)), b = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()), q = new Int32Array(N * N), g = new Float32Array(N * N), M = N * N;
  for (let j = 0, p = 0; j < N; j++) for (let i = 0; i < N; i++, p++) { const z = b[p] | b[p + M] << 8, d = z >>> 1 ^ -(z & 1); q[p] = d + (i && j ? q[p - 1] + q[p - N] - q[p - N - 1] : i ? q[p - 1] : j ? q[p - N] : 0); g[p] = q[p] * STEP; }
  return H = g;
}
/** How high the ground is, in world units. */
export function ground(x: number, z: number) {
  const u = (x / SIZE + .5) * (N - 1), v = (z / SIZE + .5) * (N - 1); if (!H || u < 0 || v < 0 || u >= N - 1 || v >= N - 1) return -2.6; const i = u | 0, j = v | 0, a = u - i, b = v - j, p = j * N + i;
  return (H[p] * (1 - a) + H[p + 1] * a) * (1 - b) + (H[p + N] * (1 - a) + H[p + N + 1] * a) * b;
}
/** What the shader needs to know of every place: which way it faces, how open it lies, where water runs, how deep the lake is. */
export function maps() {
  const h = H!, n = N * N, d = SIZE / (N - 1), A = new Uint8Array(n * 4), deep = new Uint8Array(n), flow = new Float32Array(n).fill(1), soft = (r: number) => { const t = new Float32Array(n), o = new Float32Array(n), w = 1 / (2 * r + 1), line = (s: Float32Array, e: Float32Array, a: number, b: number) => { for (let j = 0; j < N; j++) { let x = 0; for (let k = -r; k <= r; k++) x += s[j * b + Math.max(0, k) * a]; for (let i = 0; i < N; i++) { e[j * b + i * a] = x * w; x += s[j * b + Math.min(N - 1, i + r + 1) * a] - s[j * b + Math.max(0, i - r) * a]; } } }; line(h, t, 1, N); line(t, o, N, 1); return o; }, s1 = soft(3), s2 = soft(10), s3 = soft(26);
  const order = new Uint32Array(n); { const k = new Uint32Array(4097); const b = new Uint16Array(n); for (let p = 0; p < n; p++) { b[p] = Math.max(0, Math.min(4095, (h[p] + 2.7) / 12.8 * 4095)); k[4095 - b[p] + 1]++; } for (let i = 1; i < 4097; i++) k[i] += k[i - 1]; for (let p = 0; p < n; p++) order[k[4095 - b[p]]++] = p; }
  for (const p of order) { const i = p % N, j = p / N | 0; if (!i || !j || i === N - 1 || j === N - 1) continue; let to = -1, m = 0; for (const q of [p - 1, p + 1, p - N, p + N, p - N - 1, p - N + 1, p + N - 1, p + N + 1]) { const f = h[p] - h[q]; if (f > m) { m = f; to = q; } } if (to >= 0) flow[to] += flow[p]; }
  for (let j = 0, p = 0; j < N; j++) for (let i = 0; i < N; i++, p++) { const x = (h[p + (i < N - 1 ? 1 : 0)] - h[p - (i ? 1 : 0)]) / (2 * d), z = (h[p + (j < N - 1 ? N : 0)] - h[p - (j ? N : 0)]) / (2 * d), l = 1 / Math.hypot(x, 1, z), open = .78 + (h[p] - s1[p]) * 1.5 + (h[p] - s2[p]) * .42 + (h[p] - s3[p]) * .11;
    A[p * 4] = (-x * l * .5 + .5) * 255; A[p * 4 + 1] = (-z * l * .5 + .5) * 255; A[p * 4 + 2] = Math.max(.16, Math.min(1, open)) * 255; A[p * 4 + 3] = Math.min(1, Math.log2(flow[p]) / 11) * 255; deep[p] = Math.max(0, Math.min(1, (LAKE - h[p]) / 2)) * 255; }
  return { face: A, deep };
}
/** A piece of the ground as triangles. cells: how fine. Leaves out what lies deep under the lake. */
export function surface(cells: number, size = SIZE, round = 1e9) {
  const M = cells + 1, pos = new Float32Array(M * M * 3), idx: number[] = []; for (let j = 0, p = 0; j < M; j++) for (let i = 0; i < M; i++, p++) { const x = (i / cells - .5) * size * .9999, z = (j / cells - .5) * size * .9999; pos.set([x, ground(x, z), z], p * 3); }
  const y = (p: number) => pos[p * 3 + 1], far = (p: number) => Math.hypot(pos[p * 3], pos[p * 3 + 2]) > round; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) { const a = j * M + i, b = a + 1, c = a + M, d = c + 1; if (Math.max(y(a), y(b), y(c), y(d)) < LAKE - .45 || far(a)) continue; if (Math.abs(y(a) - y(d)) < Math.abs(y(b) - y(c))) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d); }
  return { pos, idx: new Uint32Array(idx) };
}

/** The way up: switchbacks on the front of the mountain, so the whole climb shows at one look. */
export const bend = (day: number) => { const t = Math.max(0, Math.min(1, day / TOP)); return Math.sin(t ** .86 * Math.PI * 3.6 - .55) * (.86 - .42 * t) + .06; };
/** Where the height of a day lies, in a direction. Seen from the top, so it stays on the mountain itself. */
function ledge(day: number): [number, number, number] {
  const a = bend(day), sx = Math.sin(a), sz = Math.cos(a), want = day * DH - .03; if (day >= TOP) return [0, ground(0, 0), 0];
  let r = 0; while (r < 15 && ground(sx * r, sz * r) > want) r += .06; let lo = r - .06, hi = r; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (ground(sx * m, sz * m) > want) lo = m; else hi = m; } return [sx * lo, want, sz * lo];
}
let path: [number, number][] = [];
/** The trail, in steps of a quarter of a day. Bumps make the line jump, so it is drawn a little smoother than the ground is. */
export function trail() {
  if (path.length) return path; let l = Array.from({ length: TOP * 4 + 1 }, (_, i) => { const p = ledge(Math.max(.4, i / 4)); return [p[0], p[2]] as [number, number]; });
  for (let k = 0; k < 5; k++) l = l.map((p, i) => { if (!i || i > TOP * 4 - 3) return p; const a = l[i - 1], b = l[i + 1]; return [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4]; }); return path = l;
}
/** Where one stands on a day: on the trail. */
export function way(day: number): [number, number, number] { const l = trail(), t = Math.max(0, Math.min(TOP, day)) * 4, i = Math.min(l.length - 2, t | 0), f = t - i, x = l[i][0] + (l[i + 1][0] - l[i][0]) * f, z = l[i][1] + (l[i + 1][1] - l[i][1]) * f; return [x, ground(x, z), z]; }

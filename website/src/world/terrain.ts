// The shape of the world, as numbers only. The mountain is a stack of 90 layers, one for each day, like an architect's
// model cut from card. Heights are counted in days: 0 is the foot, 90 the top. Ground below the foot is negative.
export const DH = .11, TOP = 90;
/** Where the plan changes stage. Between these the stack can open. */
export const CUTS = [7, 30, 60];

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (x: number, y: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
export function noise(x: number, y: number) { const i = Math.floor(x), j = Math.floor(y), u = fade(x - i), v = fade(y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; }
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Places around the mountain: direction (0 is the front, in radians), distance from the middle, size, height in layers. */
export const SPOT = { people: { a: -.44, r: 16.4, s: 4.1, h: 0 }, kpis: { a: .47, r: 16.2, s: 3.4, h: 0 }, goals: { a: 1.02, r: 15.6, s: 2.7, h: -1 }, promises: { a: 1.6, r: 13.4, s: 2.6, h: -1 } };
export const at = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r];

export function height(x: number, z: number) {
  const r = Math.hypot(x, z), a = Math.atan2(x, z), R = 10.9 * (1 + .1 * Math.cos(3 * a + .7) + .07 * Math.cos(5 * a + 2.1) + .05 * noise(Math.sin(a) * 2.4 + 9, Math.cos(a) * 2.4)), u = r / R;
  let h: number;
  if (u < 1) {
    const k = 1 - u, body = 91.5 * (.52 * k ** 1.75 + .48 * k), mid = smooth(0, .22, u) * smooth(0, .35, k);
    // Ridges run down from the top, so the contours have a face and not just a round cone.
    const ridge = (1 - Math.abs(Math.sin(a * 2.5 + .5 + noise(x * .16, z * .16) * .9))) ** 1.6;
    h = body + mid * (ridge * 11 - 3.4 + noise(x * .33 + 4, z * .33) * 5 + noise(x * .8, z * .8 + 7) * 1.5);
    const bx = x - 4.1, bz = z + 2.2, b = Math.exp(-(bx * bx + bz * bz) / 3.4) * 20; h += b * smooth(.1, .4, u);
    h = Math.max(h, k * 6);
  } else h = -(u - 1) * 7 - smooth(1.5, 3.1, u) * 16 + noise(x * .17 + 3, z * .17) * 3 * smooth(1, 1.3, u) + noise(x * .5, z * .5) * .8 * smooth(1, 1.2, u);
  for (const s of Object.values(SPOT)) { const [sx, sz] = at(s.a, s.r), d = Math.hypot(x - sx, z - sz) / s.s, w = 1 - smooth(.86, 1.45, d + noise(x * .4, z * .4) * .1); if (w > 0) h = lerp(h, s.h - .5, w); }
  return h;
}
/** Another mountain on the horizon: one for each quarter. */
export const peak = (seed: number) => (x: number, z: number) => { const r = Math.hypot(x, z), a = Math.atan2(x, z), R = 8.6 * (1 + .16 * Math.cos(3 * a + seed) + .09 * Math.cos(5 * a + seed * 2.3)), k = 1 - r / R; if (k < 0) return k * 20; const ridge = (1 - Math.abs(Math.sin(a * 2 + seed + noise(x * .2 + seed, z * .2)))) ** 1.5; return 30 * (.5 * k ** 1.8 + .5 * k) + smooth(0, .3, k) * smooth(0, .3, 1 - k) * (ridge * 5 - 1 + noise(x * .4 + seed * 7, z * .4) * 2.4); };

export type Mesh = { pos: Float32Array; nor: Int8Array; lay: Float32Array; n: number };
type Opt = { size: number; cells: number; dh: number; from?: number; cap?: number; only?: (h: number) => boolean; cuts?: number[] };
/** Cuts a height field into flat layers with upright edges. lay holds: layer, kind (0 flat, 1 edge, 2 cut face), height in layers, steepness. */
export function terrace(f: (x: number, z: number) => number, o: Opt): Mesh {
  const N = o.cells, c = o.size / N, half = o.size / 2, H = new Float32Array((N + 1) ** 2), low = o.from ?? 0, cap = o.cap ?? 1e9, cuts = o.cuts ?? [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = Math.min(cap, f(i * c - half, j * c - half));
  let size = 1 << 20, n = 0, pos = new Float32Array(size * 3), nor = new Int8Array(size * 3), lay = new Float32Array(size * 4);
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, l: number, k: number, h: number, g: number) => {
    if (n === size) { size *= 2; const p = new Float32Array(size * 3), q = new Int8Array(size * 3), r = new Float32Array(size * 4); p.set(pos); q.set(nor); r.set(lay); pos = p; nor = q; lay = r; }
    pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z; nor[n * 3] = nx * 127; nor[n * 3 + 1] = ny * 127; nor[n * 3 + 2] = nz * 127; lay[n * 4] = l; lay[n * 4 + 1] = k; lay[n * 4 + 2] = h; lay[n * 4 + 3] = g; n++;
  };
  const h = (i: number, j: number) => H[Math.max(0, Math.min(N, j)) * (N + 1) + Math.max(0, Math.min(N, i))];
  // A corner: x, z, height, and how the ground rises there.
  type V = [number, number, number, number, number];
  const corner = (i: number, j: number): V => [i * c - half, j * c - half, h(i, j), (h(i + 1, j) - h(i - 1, j)) / (2 * c), (h(i, j + 1) - h(i, j - 1)) / (2 * c)];
  const mix = (a: V, b: V, l: number): V => { const t = (l - a[2]) / (b[2] - a[2]); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), l, lerp(a[3], b[3], t), lerp(a[4], b[4], t)]; };
  const clip = (p: V[], l: number, above: boolean) => { const out: V[] = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ia = above ? a[2] >= l : a[2] <= l, ib = above ? b[2] >= l : b[2] <= l; if (ia) out.push(a); if (ia !== ib) out.push(mix(a, b, l)); } return out; };
  const flat = (p: V[], y: number, l: number, k: number, up = 1) => { for (let i = 1; i < p.length - 1; i++) for (const v of up > 0 ? [p[0], p[i], p[i + 1]] : [p[0], p[i + 1], p[i]]) put(v[0], y, v[1], 0, up, 0, l, k, v[2], Math.hypot(v[3], v[4])); };
  const tri = (a: V, b: V, d: V) => {
    const lo = Math.min(a[2], b[2], d[2]), hi = Math.max(a[2], b[2], d[2]); if (hi < low) return;
    const all = [a, b, d], i0 = Math.max(low, Math.floor(lo)), i1 = Math.floor(hi);
    for (let i = i0; i <= i1; i++) {
      const band = i0 === i1 && lo >= i ? all : clip(clip(all, i, true), i + 1, false); if (band.length > 2) flat(band, (i + 1) * o.dh, i + 1, 0);
      if (i > lo && i <= hi) { // the edge of this layer
        const cut: V[] = []; for (const [p, q] of [[a, b], [b, d], [d, a]] as const) if (p[2] < i !== q[2] < i) cut.push(mix(p, q, i));
        if (cut.length === 2) { let [p, q] = cut; const nn = (v: V) => { const m = Math.hypot(v[3], v[4]) || 1; return [-v[3] / m, -v[4] / m]; }, [ax, az] = nn(p), dx = q[0] - p[0], dz = q[1] - p[1]; if (dz * ax - dx * az > 0) [p, q] = [q, p]; const [px, pz] = nn(p), [qx, qz] = nn(q), y0 = i * o.dh, y1 = y0 + o.dh;
          for (const [v, y, vx, vz, t] of [[p, y0, px, pz, 0], [p, y1, px, pz, 1], [q, y1, qx, qz, 1], [p, y0, px, pz, 0], [q, y1, qx, qz, 1], [q, y0, qx, qz, 0]] as [V, number, number, number, number][]) put(v[0], y, v[1], vx, 0, vz, i + 1, 1, t, 1); }
      }
    }
    for (const k of cuts) if (hi > k) { const p = lo >= k ? all : clip(all, k, true); if (p.length > 2) { flat(p, k * o.dh, k, 2); flat(p, k * o.dh, k + 1, 2, -1); } }
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = corner(i, j), b = corner(i + 1, j), d = corner(i, j + 1), e = corner(i + 1, j + 1); if (o.only && !o.only(Math.max(a[2], b[2], d[2], e[2]))) continue; if (i + j & 1) { tri(a, d, b); tri(b, d, e); } else { tri(a, d, e); tri(a, e, b); } }
  return { pos: pos.slice(0, n * 3), nor: nor.slice(0, n * 3), lay: lay.slice(0, n * 4), n };
}

/** The way up: switchbacks on the front of the mountain, so the whole climb shows at one look. */
export const bend = (day: number) => { const t = Math.max(0, Math.min(1, day / TOP)); return Math.sin(t ** .86 * Math.PI * 3.6 - .55) * (.86 - .42 * t) + .06; };
/** Where a day's layer can be stood on, in a direction. */
export function ledge(day: number, a = bend(day)): [number, number, number] {
  const want = Math.max(-1, Math.min(TOP - .4, day - .55)), sx = Math.sin(a), sz = Math.cos(a); if (day >= TOP) return [0, TOP * DH, 0];
  let r = 14.5; while (r > 0 && height(sx * r, sz * r) < want) r -= .12; let lo = r, hi = r + .12; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (height(sx * m, sz * m) < want) hi = m; else lo = m; }
  return [sx * lo, Math.max(0, Math.ceil(day)) * DH, sz * lo];
}

// The shapes of things: hikers, trees, stones, grass. Small enough to be made when the page opens.
import { BufferAttribute, type BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, IcosahedronGeometry, LatheGeometry, Matrix4, SphereGeometry, Vector2, Vector3, BufferGeometry as Geo } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const wob = (x: number, y: number, z: number) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
type Paint = string | number;
// A part is painted, or takes the colour of the one who wears it (a number: how bright).
const part = (g: BufferGeometry, p: Paint) => { const n = g.attributes.position.count, a = new Float32Array(n * 4), c = typeof p === "string" ? new Color(p) : null; for (let i = 0; i < n; i++) a.set(c ? [c.r, c.g, c.b, 1] : [p as number, 0, 0, 0], i * 4); g.setAttribute("part", new BufferAttribute(a, 4)); g.deleteAttribute("uv"); return g.index ? g.toNonIndexed() : g; };
const limb = (a: [number, number, number], b: [number, number, number], r: number, p: Paint, r2 = r) => {
  const A = new Vector3(...a), d = new Vector3(...b).sub(A), l = d.length(), g = new CapsuleGeometry(r, l, 4, 9), q = g.attributes.position, up = new Vector3(0, 1, 0), n = d.clone().normalize(); for (let i = 0; i < q.count; i++) { const k = 1 + (r2 / r - 1) * Math.max(0, Math.min(1, q.getY(i) / l + .5)); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); }
  const o = up.clone().cross(n); if (o.length() > 1e-5) g.applyMatrix4(new Matrix4().makeRotationAxis(o.normalize(), Math.acos(Math.max(-1, Math.min(1, n.y))))); g.translate(A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2); g.computeVertexNormals(); return part(g, p);
};
const ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number, p: Paint) => part(new SphereGeometry(1, 16, 12).scale(rx, ry, rz).translate(x, y, z), p);
// A soft box, for the rucksack.
const pack = (x: number, y: number, z: number, w: number, h: number, d: number, p: Paint) => { const g = new SphereGeometry(1, 18, 14), q = g.attributes.position, f = (v: number) => Math.sign(v) * Math.abs(v) ** .45; for (let i = 0; i < q.count; i++) { const k = Math.cbrt(Math.abs(q.getX(i)) ** 3 + Math.abs(q.getY(i)) ** 3 + Math.abs(q.getZ(i)) ** 3) || 1; q.setXYZ(i, f(q.getX(i) / k) * w, f(q.getY(i) / k) * h, f(q.getZ(i) / k) * d); } g.computeVertexNormals(); return part(g.translate(x, y, z), p); };
/** Someone on a walk, seen from behind: hood up, rucksack on, looking at the mountain. About one unit tall. */
export function hiker() {
  const coat = new LatheGeometry([[.001, .43], [.105, .43], [.128, .47], [.12, .58], [.128, .7], [.118, .79], [.07, .845], [.001, .86]].map(([x, y]) => new Vector2(x, y)), 20).scale(1.12, 1, .78), dark = "#23272f", boot = "#3a2a1e", bag = "#39424c";
  return mergeGeometries([part(coat, 1), limb([-.062, .08, .01], [-.06, .46, 0], .043, dark, .06), limb([.07, .08, -.05], [.06, .46, 0], .043, dark, .06), ball(-.062, .035, -.022, .046, .037, .082, boot), ball(.07, .035, -.082, .046, .037, .082, boot),
    limb([-.135, .775, 0], [-.19, .6, -.02], .044, 1, .038), limb([-.19, .6, -.02], [-.185, .5, -.14], .037, 1, .03), limb([.135, .775, 0], [.19, .6, -.02], .044, 1, .038), limb([.19, .6, -.02], [.19, .52, -.15], .037, 1, .03), ball(-.185, .49, -.155, .031, .033, .034, "#20242c"), ball(.19, .51, -.165, .031, .033, .034, "#20242c"),
    ball(0, .925, -.004, .082, .096, .088, .92), ball(0, .865, .012, .078, .05, .075, .78), part(new CylinderGeometry(.133, .131, .035, 20).scale(1.12, 1, .8).translate(0, .445, 0), "#2a2f38"), pack(0, .68, .15, .105, .15, .068, bag), pack(0, .6, .222, .07, .06, .022, "#2c343d"), part(new CylinderGeometry(.036, .036, .23, 12).rotateZ(Math.PI / 2).translate(0, .862, .15), "#b9873f"),
    limb([-.187, .53, -.16], [-.22, .0, -.24], .0075, "#c9ced6"), limb([.192, .55, -.17], [.235, .0, -.27], .0075, "#c9ced6")]);
}
/** A conifer: branches in rings, each a little ragged. */
export function conifer(rings = 7, sides = 7, seed = 1) {
  const pos: number[] = [], v = (a: number, r: number, y: number) => [Math.cos(a) * r, y, Math.sin(a) * r]; for (let i = 0; i < rings; i++) { const t = i / rings, y = .12 + t * .8, R = .215 * (1 - t) ** .85 + .018, top = y + .3 * (1 - t * .55); for (let k = 0; k < sides; k++) { const o = i * .9 + seed, a = (k / sides) * Math.PI * 2 + o, b = ((k + 1) / sides) * Math.PI * 2 + o, m = (a + b) / 2, w = .74 + wob(i, k, seed) * .5; const A = v(a, R * .62, y + .035), M = v(m, R * w, y - .055 * w), B = v(b, R * .62, y + .035), T = [0, Math.min(1.02, top), 0]; pos.push(...T, ...M, ...A, ...T, ...B, ...M, ...A, ...M, 0, y + .06, 0, ...M, ...B, 0, y + .06, 0); } }
  const g = new Geo(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals(); const n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < n.count; i++) { const q = new Vector3(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(.45).add(new Vector3(p.getX(i), .09, p.getZ(i)).normalize().multiplyScalar(.75)).normalize(); n.setXYZ(i, q.x, q.y, q.z); }
  const stem = new CylinderGeometry(.014, .026, .2, 5).translate(0, .07, 0).toNonIndexed(); stem.deleteAttribute("uv"); const c = new Float32Array((pos.length / 3 + stem.attributes.position.count) * 3); for (let i = 0; i < pos.length / 3; i++) { const r = Math.hypot(pos[i * 3], pos[i * 3 + 2]) * 4.6, l = .35 + .75 * r; c.set([l, l, l], i * 3); } for (let i = pos.length / 3; i < c.length / 3; i++) c.set([.9, .5, .36], i * 3);
  const o = mergeGeometries([g, stem]); o.setAttribute("color", new BufferAttribute(c, 3)); return o;
}
/** A weathered stone. flat: a slab to stand on. */
export function stone(seed = 1, flat = false) {
  if (flat) { const g = new CylinderGeometry(1, 1.02, 1, 26, 3).translate(0, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); if (r < .01) continue; const k = 1 + .045 * Math.sin(a * 3 + seed) + .03 * Math.sin(a * 7 + seed * 2) + .018 * Math.sin(a * 13) - (y > .9 || y < .1 ? .05 : 0) + .05 * Math.sin(a * 5 + y * 4 + seed); p.setX(i, x * k); p.setZ(i, z * k); if (r > .5) p.setY(i, y + .07 * Math.sin(a * 4 + seed) + .04 * Math.sin(a * 9)); } g.computeVertexNormals(); g.deleteAttribute("uv"); return g; }
  const g = new IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .8 + .2 * Math.sin(x * 2.3 + seed) * Math.cos(z * 2.1 + seed * 1.7) + .14 * Math.sin(y * 3.7 + x * 2. + seed * 3); p.setXYZ(i, Math.round(x * k * 6) / 6 * .5 + x * k * .5, y * k * .66, z * k * .88); } g.computeVertexNormals(); g.deleteAttribute("uv"); return g;
}
/** A tuft of grass. */
export function tuft() {
  const pos: number[] = [], col: number[] = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .46 * Math.sqrt(i / 16), x = Math.cos(a) * r, z = Math.sin(a) * r, h = .55 + wob(i, 3, 1) * .6, l = .22 + r * .6, w = .019, dx = Math.cos(a + 1.3) * w, dz = Math.sin(a + 1.3) * w, tx = x + Math.cos(a) * l, tz = z + Math.sin(a) * l, mx = x + Math.cos(a) * l * .3, mz = z + Math.sin(a) * l * .3; pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, mx, h * .6, mz, mx - dx * .8, h * .6, mz - dz * .8, x - dx, 0, z - dz, mx + dx * .8, h * .6, mz + dz * .8, mx - dx * .8, h * .6, mz - dz * .8, mx + dx * .8, h * .6, mz + dz * .8, tx, h, tz); for (const k of [.35, .35, .8, .8, .35, .8, .8, .8, 1.25]) col.push(k, k, k * .9); }
  const g = new Geo(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3)); return g;
}

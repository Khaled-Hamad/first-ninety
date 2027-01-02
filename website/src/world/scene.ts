// Everything that is drawn in 3D. It knows nothing about records: it gets numbers and ids from view.ts, never names.
import { ACESFilmicToneMapping, BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DynamicDrawUsage, Group, HalfFloatType, HemisphereLight, InstancedMesh, LatheGeometry, Matrix3, Mesh, MeshBasicMaterial, NoBlending, Object3D, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type Material, type Texture } from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { CUTS, DH, LAKE, SPOT, TOP, at, bend, ground, load, surface, trail, way } from "./terrain";
import { AIR, SKY, WATER, geo, land, plain, textures, type Uni } from "./mats";
import { conifer, hiker, stone, tuft } from "./stuff";
import { hourNow } from "../ui/hour";
import { light } from "./light";
import { poses, type Pose } from "./poses";
import type { Look } from "./view";

export type Tier = "high" | "mid" | "low";
export type Spot = { el: HTMLElement; id: string };
const TONES = { good: "#2fc48a", watch: "#ffb547", bad: "#ff5b66", none: "#8ea3d8" }, TRACK = { manager: "#8db8ff", person: "#62dcae", team: "#d0b2ff" }, CORAL = "#ff6a45";
/** How large people and things stand beside the mountain. */
const SIZE = { people: .5, kpis: .62, goals: .9 };
const ease = (t: number) => t < 0 ? 0 : t > 1 ? 1 : 1 - (1 - t) ** 3;

export class World {
  private r: WebGLRenderer; private scene = new Scene(); private cam = new PerspectiveCamera(30, 1, .3, 260); private sun = new DirectionalLight(); private hemi = new HemisphereLight(); 
  private u = { uDay: { value: 0 }, uBuild: { value: 0 }, uBand: { value: new Vector2(-9, -9) }, uLine: { value: 0 }, uPulse: { value: -99 }, uTime: { value: 0 }, uMist: { value: new Color() }, uLow: { value: new Color() }, uTop: { value: new Color() }, uMid: { value: new Color() }, uSun: { value: new Color() }, uDir: { value: new Vector3() }, uShade: { value: new Color(.2, .34, .7) }, uStars: { value: 0 }, uSeal: { value: 0 }, uGlow: { value: 1 }, uPx: { value: 1 }, uFog: { value: 0 }, uCloud: { value: 0 } };
  private want = { day: 0, build: 0, line: 0, stage: -1, seal: 0, hour: 12, cloud: 0, wet: 0, snow: 0 }; private cloud = 0; private drops!: Points; private hour = 12; private look: Look | null = null; private tier: Tier = "mid"; private small = false;
  private cur: Pose; private vel: Record<string, number> = {}; private goal: Pose; private drag = { a: 0, e: 0, va: 0, on: false }; private mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  private view = { w: 1, h: 1, left: 0, stage: 1, scroll: 0 }; private raf = 0; private last = 0; private until = 0; private calm = 0; private time = 0; private dead = false; private first = true;
  private discs!: InstancedMesh; private bodies!: InstancedMesh; private rocks!: InstancedMesh; private trees!: InstancedMesh; private minis: Mesh[] = []; private tex!: Uni; private rings!: InstancedMesh; private pins!: InstancedMesh; private sticks!: InstancedMesh; private lamps!: InstancedMesh; private flags!: InstancedMesh; private me = new Group(); private top = new Group(); private range: Mesh[] = [];
  private anchors = new Map<string, Vector3>(); private spots = new Set<Spot>(); private lit = new Map<string, number>(); private hot = ""; private grow = { people: 0, kpis: 0, pins: 0 }; private o = new Object3D(); private flare = 0;
  private post: { rt: WebGLRenderTarget; a: WebGLRenderTarget; b: WebGLRenderTarget; quad: Mesh; cam: OrthographicCamera; s: Scene; pick: ShaderMaterial; blur: ShaderMaterial; mix: ShaderMaterial } | null = null;
  private frames: number[] = []; onSlow: () => void = () => {}; onLost: () => void = () => {}; onDay: (d: number) => void = () => {}; fixedHour: number | null = null; still = false;

  constructor(private canvas: HTMLCanvasElement, tier: Tier, strict: boolean) {
    this.small = tier !== "high"; this.tier = tier;
    this.r = new WebGLRenderer({ canvas, antialias: tier !== "low", alpha: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: strict }); this.r.outputColorSpace = SRGBColorSpace; this.r.toneMapping = ACESFilmicToneMapping; this.r.toneMappingExposure = 1.02; this.r.shadowMap.enabled = tier !== "low"; this.r.shadowMap.type = PCFShadowMap; this.r.shadowMap.autoUpdate = false;
    canvas.addEventListener("webglcontextlost", this.lost); this.hour = this.want.hour = hourNow(); this.cam.layers.enable(1); this.goal = { wide: 1.25, ...poses.gate }; this.cur = { ...this.goal };
  }
  private lost = (e: Event) => { e.preventDefault(); if (!this.dead) this.onLost(); };

  /* building, in steps so the page stays quick */
  async build() {
    const rest = () => new Promise<void>(ok => setTimeout(ok, 0)), fine = { high: 400, mid: 280, low: 170 }[this.tier]; await load(); await rest();
    this.scene.add(this.sun, this.sun.target, this.hemi); this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(this.tier === "high" ? 4096 : 2048); const sc = this.sun.shadow.camera; sc.left = sc.bottom = -21; sc.right = sc.top = 21; sc.near = 10; sc.far = 90; this.sun.shadow.bias = -.0005; this.sun.shadow.normalBias = .05;
    this.tex = textures(Math.min(8, this.r.capabilities.getMaxAnisotropy())); Object.assign(this.u, this.tex); await rest();
    const s = surface(fine), m = new Mesh(geo(s.pos, s.idx, new BufferGeometry()), land(this.u)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m); await rest();
    this.sky(); this.lake(); this.falling(); await rest(); this.far(); await rest(); this.things(); await rest(); this.wood(); this.light(true);
    if (this.tier === "high") this.effects(); await this.r.compileAsync(this.scene, this.cam).catch(() => {}); return this;
  }
  private sky() {
    const u = this.u, m = new ShaderMaterial({ uniforms: u, side: BackSide, depthWrite: false, vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }`, fragmentShader: SKY });
    const s = new Mesh(new SphereGeometry(100, 32, 20), m); s.frustumCulled = false; s.renderOrder = -2; this.scene.add(s);
    const n = this.small ? 320 : 700, p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { const a = i * 2.39996, y = .05 + ((i * .61803) % 1) ** 1.4 * .95, q = Math.sqrt(1 - y * y); p.set([Math.cos(a) * q * 95, y * 95, Math.sin(a) * q * 95], i * 3); k[i] = (i * .7548) % 1; }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(p, 3)); g.setAttribute("k", new BufferAttribute(k, 1)); const st = new Points(g, new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute float k; varying float vK; uniform float uTime, uPx; void main(){ vK = k * (.75 + .25 * sin(uTime * (.6 + k * 2.) + k * 40.)); vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; gl_PointSize = (1. + 1.7 * k * k) * uPx; }`, fragmentShader: `varying float vK; uniform float uStars; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.9, .94, 1.), (1. - smoothstep(.2, .5, d)) * vK * uStars); }` })); st.frustumCulled = false; st.renderOrder = -1; this.scene.add(st);
  }
  // Rain and snow. They fall in front of the camera only.
  private falling() { const n = this.small ? 260 : 620, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(i * .7548 % 1) * 2 - 1, i * .5698 % 1, i * .3819 % 1], i * 3); const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(p, 3));
    this.drops = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uTime: this.u.uTime, uPx: this.u.uPx, uA: { value: 0 }, uSnow: { value: 0 } }, vertexShader: `uniform float uTime, uPx, uSnow; varying float vZ; void main(){ float z = position.z, s = mix(1.5 + z, .1 + z * .1, uSnow), y = fract(position.y - uTime * s); vZ = z; gl_Position = vec4(position.x * 1.1 + (y - .5) * mix(.1, .05 * sin(uTime + z * 30.), uSnow), y * 2.2 - 1.1, 0., 1.); gl_PointSize = mix(26. + 34. * z, 4. + 6. * z, uSnow) * uPx; }`, fragmentShader: `varying float vZ; uniform float uA, uSnow; void main(){ vec2 q = gl_PointCoord - .5; float rain = (1. - smoothstep(.0, .035, abs(q.x + q.y * .1))) * (1. - smoothstep(.1, .5, abs(q.y))), snow = 1. - smoothstep(.15, .5, length(q)); gl_FragColor = vec4(vec3(.86, .92, 1.), mix(rain * .34, snow * .75, uSnow) * uA * (.35 + .65 * vZ)); }` })); this.drops.frustumCulled = false; this.drops.renderOrder = 9; this.drops.visible = false; this.scene.add(this.drops); }
  // The lake. On a good device it mirrors what stands around it.
  private lake() {
    const g = new PlaneGeometry(420, 420), mirror = this.tier !== "low", shader = { name: "lake", uniforms: { tDiffuse: { value: null }, textureMatrix: { value: null }, color: { value: null } }, vertexShader: WATER.vertex, fragmentShader: WATER.fragment(mirror) }; let w: Mesh;
    if (mirror) { const r = new Reflector(g, { textureWidth: this.tier === "high" ? 1024 : 512, textureHeight: this.tier === "high" ? 1024 : 512, clipBias: .002, multisample: 0, shader }); Object.assign((r.material as ShaderMaterial).uniforms, this.u); w = r; } else w = new Mesh(g, new ShaderMaterial({ uniforms: { ...this.u, tDiffuse: { value: null }, textureMatrix: { value: this.cam.matrixWorld } }, vertexShader: shader.vertexShader, fragmentShader: shader.fragmentShader }));
    w.rotation.x = -Math.PI / 2; w.position.y = LAKE; w.frustumCulled = false; w.renderOrder = 2; this.scene.add(w);
  }
  // The mountains to come and the ones behind you, one for each quarter. Snow has gone from those that are done.
  private peak(geo: BufferGeometry, turn: number) { const on = { value: 10 }, q = new Mesh(geo, land({ ...this.u, uOn: on, uTurn: { value: new Matrix3() } }, true)); q.userData.on = on; q.rotation.y = turn; q.updateMatrix(); const c = Math.cos(turn), s = Math.sin(turn); ((q.material as Material).userData.turn = new Matrix3()).set(c, 0, s, 0, 1, 0, -s, 0, c); return q; }
  private far() {
    const s = surface(this.small ? 100 : 136, 40, 19.5), g = geo(s.pos, s.idx, new BufferGeometry()), place = [[2.62, 50, 1.3, .62], [-2.68, 56, 1.5, .6], [3.06, 72, 2, .5], [-2.15, 60, 1.3, .6], [2.12, 62, 1.4, .6], [-2.95, 96, 2.5, .55], [2.8, 104, 2.6, .5]];
    place.forEach(([a, r, k, h], i) => { const q = this.peak(g, i * 2.3 + 1.1), [x, z] = at(a, r); q.position.set(x, -.3, z); q.scale.set(k, k * h, k); this.range.push(q); this.scene.add(q); });
  }
  private many(g: BufferGeometry, m: Material, n: number, cast = true) { const i = new InstancedMesh(g, m, n); i.count = 0; i.castShadow = cast; i.receiveShadow = true; i.frustumCulled = false; i.instanceMatrix.setUsage(DynamicDrawUsage); this.scene.add(i); return i; }
  private things() {
    const u = this.u; this.discs = this.many(stone(2, true), plain(u, { stone: true }), 1400); this.bodies = this.many(hiker(), plain(u, { parts: true }), 64); this.rings = this.many(new TorusGeometry(1, .022, 6, 56).rotateX(Math.PI / 2), new MeshBasicMaterial(), 120, false);
    const cloth = new PlaneGeometry(1, .62, 10, 4).translate(.52, -.31, 0), tip = new PlaneGeometry(1, .7, 8, 4).translate(.5, -.35, 0), q = tip.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, -.35 + (q.getY(i) + .35) * (1 - q.getX(i) * .92)); tip.computeVertexNormals();
    this.pins = this.many(tip, plain(u, { cloth: true, both: true }, { emissive: "#fff", emissiveIntensity: .05 }), 80, false); this.sticks = this.many(new CylinderGeometry(.011, .014, 1, 6).translate(0, .5, 0), plain(u), 90); this.flags = this.many(cloth, plain(u, { cloth: true, both: true }, { emissive: "#ff4a22", emissiveIntensity: .22 }), 40, false);
    this.trees = this.many(conifer(this.small ? 5 : 7, 6), plain(u, { snowy: true, wind: .012 }, { vertexColors: true }), 5200); this.rocks = this.many(stone(3), plain(u, { stone: true, snowy: true }), 900);
    const lamp = new MeshBasicMaterial({ color: "#fff" }); this.lamps = this.many(new LatheGeometry([[.16, -.2], [.17, -.2], [.27, -.06], [.31, .16], [.29, .36], [.2, .48], [0, .5]].map(([x, y]) => new Vector2(x, y)), 28), lamp, 60, false); lamp.side = 2;
    lamp.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP, vNw;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position; vNw = normalize(mat3(viewMatrix) * normalize(vec3(position.x, .15, position.z)));"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vP, vNw; uniform float uTime; uniform sampler2D tN;").replace("#include <opaque_fragment>", "float gl = smoothstep(.56, -.2, vP.y), rim = pow(1. - abs(vNw.z), 2.), a = atan(vP.z, vP.x), rib = smoothstep(.0, .06, abs(fract(a * 1.2732) - .5)); outgoingLight = outgoingLight * mix(.22, 1.5, gl * gl) * (1. - rim * .5) * (.8 + .2 * rib) * (.82 + texture2D(tN, vec2(a * .2, vP.y)).r * .36) + vec3(1., .62, .24) * pow(gl, 3.) * .9; \n#include <opaque_fragment>"); };
    const coral = plain(u, { parts: true }, { color: CORAL, emissive: CORAL, emissiveIntensity: .1 }), a = new Mesh(hiker(), coral); a.castShadow = true; this.me.add(a); this.me.scale.setScalar(.44); this.scene.add(this.me);
    const pole = new Mesh(new CylinderGeometry(.016, .022, 1.25, 8).translate(0, .6, 0), plain(u, {}, { color: "#8c7a63" })); pole.castShadow = true; this.top.add(pole); this.scene.add(this.top); this.path();
  }
  // The trail: trodden behind you, only a hint ahead.
  private path() {
    const l = trail(), pos: number[] = [], day: number[] = [], idx: number[] = []; let k = 0, run = 0; for (let i = 0; i < l.length - 1; i++) { const [ax, az] = l[i], [bx, bz] = l[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / .07)); for (let j = 0; j < n; j++) { const t = j / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, d = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / d, nz = (bx - ax) / d; run += d / n; for (const s of [-1, 0, 1]) { const w = .062, px = x + nx * w * s, pz = z + nz * w * s; pos.push(px, ground(px, pz) + .016, pz); day.push((i + t) / 4, s, run); } if (k) { const a = (k - 1) * 3; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } k++; } }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("way", new BufferAttribute(new Float32Array(day), 3)); g.setIndex(idx);
    const m = new Mesh(g, new ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: `attribute vec3 way; varying vec3 vA, vW; void main(){ vA = way; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: `varying vec3 vA, vW; uniform float uDay, uSeal, uGlow;\n${AIR}
      void main(){ float d = uDay - vA.x, been = smoothstep(-.3, .1, d), n = texture2D(tN, vW.xz * 1.9).r, e = 1. - smoothstep(.45, 1., abs(vA.y) + (n - .5) * .9); vec3 lum = uSun * .62 + uMid * .5; vec3 c = mix(vec3(.5, .62, .85), vec3(.5, .4, .28), been) * (.7 + n * .6) * lum; float step_ = smoothstep(.1, .3, abs(fract(vA.z * 5.) - .5)); c += vec3(1., .42, .2) * been * exp(-d * .28) * .9 * uGlow; gl_FragColor = vec4(air(c, vW), e * mix(.6 * step_, .92, been) * (1. - uSeal * .7));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 1; this.scene.add(m);
  }
  // Forest, stones and grass. Where they stand doesn't change, so this runs once.
  private wood() {
    let k = 11; const rnd = () => { k = k + 0x6d2b79f5 | 0; let t = Math.imul(k ^ k >>> 15, 1 | k); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, clump = (x: number, z: number) => Math.sin(x * .9 + 1.3 * Math.sin(z * .5)) * Math.cos(z * .8 + 1.1 * Math.sin(x * .6)) + .5 * Math.sin(x * 2.3 + z * 1.7), c = new Color(), l = trail(), clear = Object.entries(SPOT).filter(([n]) => n !== "promises").map(([n, s]) => [...at(s.a, s.r), n === "people" ? 2.5 : 2.2]), cell = new Set<string>(); for (const [x, z] of l) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) cell.add(`${Math.round(x * 4) + i},${Math.round(z * 4) + j}`);
    const free = (x: number, z: number, wide = 0) => !cell.has(`${Math.round(x * 4)},${Math.round(z * 4)}`) && clear.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + wide), slope = (x: number, z: number) => Math.hypot(ground(x + .12, z) - ground(x - .12, z), ground(x, z + .12) - ground(x, z - .12)) / .24;
    const want = { high: 4400, mid: 2400, low: 900 }[this.tier]; for (let i = 0; i < want * 14 && this.trees.count < want; i++) { const a = rnd() * Math.PI * 2, r = 5 + Math.sqrt(rnd()) * 15.5, [x, z] = at(a, r), y = ground(x, z), h = y / DH; if (y < LAKE + .12 || h > 40 || !free(x, z, .25) || slope(x, z) > .95 || clump(x, z) < .1 + h * .02 - (r > 15 ? .25 : 0) + rnd() * .5) continue; const s = (.34 + rnd() * .34) * (1 - h * .011), g = .75 + rnd() * .5; this.put(this.trees, x, y - .02, z, s * (.85 + rnd() * .3), s, s * (.85 + rnd() * .3), c.setRGB(.052 * g, .092 * g, .05 * g * (.8 + rnd() * .5)), rnd() * 6.3); }
    const stones = { high: 850, mid: 420, low: 160 }[this.tier]; for (let i = 0; i < stones * 6 && this.rocks.count < stones; i++) { const [x, z] = at(rnd() * Math.PI * 2, 3 + Math.sqrt(rnd()) * 17), y = ground(x, z), q = slope(x, z), s = .025 + rnd() ** 4 * .2; if (y < LAKE - .1 || q > .6 || !free(x, z, -.9 + s * 3)) continue; const g = .42 + rnd() * .2; this.put(this.rocks, x, y - s * .12, z, s, s * (.7 + rnd() * .4), s, c.setRGB(g, g * .95, g * .88), rnd() * 6.3); } this.flush([this.trees, this.rocks]);
    if (this.tier === "low") return; const n = this.tier === "high" ? 7000 : 2600, t = this.many(tuft(), plain(this.u, { wind: .25, both: true, melt: true }, { vertexColors: true }), n, false); for (let i = 0; i < n * 5 && t.count < n; i++) { const [ax, az, r] = clear[i % 2], a = rnd() * 6.3, q = Math.sqrt(rnd()) * (r + 2.4), x = ax + Math.cos(a) * q, z = az + Math.sin(a) * q, y = ground(x, z); if (y < LAKE + .16 || slope(x, z) > .7 || clump(x * 2.3, z * 2.3) < -.5 + rnd() * .6) continue; const s = .045 + rnd() * .06, g = .8 + rnd() * .6; this.put(t, x, y - .004, z, s * 1.2, s, s * 1.2, c.setRGB(.15 * g, .19 * g, .06 * g), rnd() * 6.3); } this.flush([t]); t.layers.set(1); if (this.tier === "mid") { this.trees.layers.set(1); this.rocks.layers.set(1); }
  }
  private effects() {
    const V = `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`, mk = (f: string, u: Record<string, { value: unknown }>) => new ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, blending: NoBlending }), t = () => ({ value: null as unknown });
    const pick = mk(`varying vec2 vU; uniform sampler2D tA; void main(){ vec3 c = texture2D(tA, vU).rgb; float l = max(c.r, max(c.g, c.b)), s = l - min(c.r, min(c.g, c.b)); c = min(c, vec3(6.)); gl_FragColor = vec4(c * (smoothstep(1.5, 3.2, l) * .7 + smoothstep(.75, 1.3, s) * step(c.b, c.r) * .5), 1.); }`, { tA: t() });
    const blur = mk(`varying vec2 vU; uniform sampler2D tA; uniform vec2 uD; void main(){ vec3 c = texture2D(tA, vU).rgb * .1964; for (int i = 1; i < 6; i++) { float f = float(i), w = exp(-f * f * .09) * .1964; c += (texture2D(tA, vU + uD * f * 1.4).rgb + texture2D(tA, vU - uD * f * 1.4).rgb) * w; } gl_FragColor = vec4(c * .78, 1.); }`, { tA: t(), uD: { value: new Vector2() } });
    const mix = mk(`varying vec2 vU; uniform sampler2D tA, tB; uniform float uTime; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ vec3 c = texture2D(tA, vU).rgb + texture2D(tB, vU).rgb * .7; vec2 q = vU - .5; c *= 1. - dot(q, q) * .3; gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>\n gl_FragColor.rgb += (h(gl_FragCoord.xy) - .5) / 160.; }`, { tA: t(), tB: t(), uTime: this.u.uTime });
    const o = { type: HalfFloatType }, s = new Scene(), quad = new Mesh(new PlaneGeometry(2, 2), pick); quad.frustumCulled = false; s.add(quad); this.post = { rt: new WebGLRenderTarget(4, 4, { ...o, samples: 4 }), a: new WebGLRenderTarget(4, 4, o), b: new WebGLRenderTarget(4, 4, o), quad, cam: new OrthographicCamera(-1, 1, 1, -1, 0, 1), s, pick, blur, mix };
  }

  /* what it shows */
  set(l: Look | null, jump = false) {
    this.look = l; this.want.day = l ? l.day : 0; if (!l) { this.u.uDay.value = 0; this.grow = { people: 0, kpis: 0, pins: 0 }; } if (jump) this.u.uDay.value = this.want.day;
    this.range.forEach((m, i) => { m.userData.on.value = l && i < l.past ? 82 : 8 + i * 2; }); this.place(); this.dirty(); this.wake();
  }
  go(name: string, o: { jump?: boolean; focus?: string } = {}) {
    const p = poses[name] ?? poses.home, g = { wide: 1.25, ...p }; this.want.line = p.line ?? 0; this.want.stage = -1; this.want.seal = p.seal ?? 0; this.want.build = p.build ?? 110; this.drag.a = this.drag.e = this.drag.va = 0;
    if (p.at === "me") { const d = Math.max(.6, Math.min(TOP, this.want.day)), [x, y, z] = way(d); g.ta = Math.atan2(x, z); g.tr = Math.hypot(x, z); g.ty = y + p.ty; g.az = g.ta * .62 + p.az; }
    if (o.focus) { const q = this.anchors.get(o.focus); if (q) { g.ta = Math.atan2(q.x, q.z); g.tr = Math.hypot(q.x, q.z); g.ty = q.y - .35; g.az = g.ta * .8 + p.az; } }
    this.goal = g; if (o.jump || this.first || this.still) { this.cur = { ...g, az: near(g.az, g.az), ta: g.ta }; this.vel = {}; this.first = false; if (this.still) { this.u.uBuild.value = this.want.build; this.u.uDay.value = this.want.day; this.u.uSeal.value = this.want.seal; this.u.uLine.value = this.want.line; this.now(); } } this.wake();
  }
  /** Opens the mountain at one stage: 0 to 3, or -1 for the whole. */
  open(stage: number) { this.want.stage = stage; this.wake(); }
  tell(k: Partial<{ day: number; build: number; seal: number; hour: number | null }>) { if (k.day != null) this.want.day = k.day; if (k.build != null) this.want.build = k.build; if (k.seal != null) this.want.seal = k.seal; if (k.hour !== undefined) this.fixedHour = k.hour; if (this.still) { if (k.day != null) this.u.uDay.value = k.day; if (this.discs) { this.place(); this.dirty(); } } this.wake(); }
  /** Between two places on the front page, by scrolling. */
  between(a: string, b: string, t: number) { const p = poses[a], q = poses[b], g = { ...p } as unknown as Record<string, number>, x = t * t * (3 - 2 * t); for (const k of ["ta", "tr", "ty", "az", "el", "size", "sx", "sy", "py"] as const) { const from = p[k] ?? 0, to = k === "ta" || k === "az" ? near(q[k], p[k]) : q[k] ?? 0; g[k] = from + (to - from) * x; } g.size *= 1 + Math.sin(x * Math.PI) * .25; g.wide = (p.wide ?? 1.25) + ((q.wide ?? 1.25) - (p.wide ?? 1.25)) * x; g.pace = 1.5; this.goal = g as unknown as Pose; this.want.seal = (p.seal ?? 0) + ((q.seal ?? 0) - (p.seal ?? 0)) * x; this.want.build = 110; this.want.line = 0; this.want.stage = -1; if (this.first || this.still) { this.cur = { ...this.goal }; this.first = false; } if (this.still) { this.u.uBuild.value = 110; this.u.uSeal.value = this.want.seal; this.u.uLine.value = 0; this.now(); } this.wake(); }
  private now() { if (this.look) this.grow = { people: 1, kpis: 1, pins: 1 }; if (this.discs) { this.place(); this.dirty(); } }
  /** The weather outside, as Home knows it. */
  weather(k: string) { const c = ({ clear: 0, part: .1, cloud: .55, fog: .6, rain: .7, snow: .6, storm: .85 } as Record<string, number>)[k] ?? 0; this.want.cloud = c; this.want.wet = k === "rain" || k === "storm" ? 1 : 0; this.want.snow = k === "snow" ? 1 : 0; this.wake(); }
  /** The first time: the layers settle one after another. */
  intro() { if (this.still) return; this.u.uBuild.value = -8; this.u.uDay.value = 0; this.grow = { people: 0, kpis: 0, pins: 0 }; this.wake(6000); }
  pulse() { if (this.still) return; this.u.uPulse.value = -4; this.flare = 1; this.wake(4000); }
  point(id: string) { if (this.hot === id) return; this.hot = id; this.place(); this.dirty(); this.wake(1200); }
  size(w: number, h: number, left: number, stage: number) { const v = this.view; if (v.w === w && v.h === h && v.left === left && v.stage === stage) return; const s = v.w !== w || v.h !== h; Object.assign(v, { w, h, left, stage }); if (s) this.fit(); this.wake(); }
  private fit() { const { w, h } = this.view, top = this.tier === "high" ? 2 : this.tier === "mid" ? 1.6 : 1, px = Math.min(devicePixelRatio || 1, top, Math.sqrt((this.tier === "high" ? 3.9e6 : 2.1e6) / (w * h))); this.r.setPixelRatio(px); this.r.setSize(w, h, false); this.u.uPx.value = px * (this.small ? 1.2 : 1.35); if (this.post) { const W = Math.round(w * px), H = Math.round(h * px); this.post.rt.setSize(W, H); this.post.a.setSize(W >> 2, H >> 2); this.post.b.setSize(W >> 2, H >> 2); } }
  scroll(y: number) { if (this.view.scroll === y) return; this.view.scroll = y; this.wake(1500); }
  pointer(x: number, y: number) { this.mouse.x = x; this.mouse.y = y; this.wake(4000); }
  turn(dx: number, dy: number, on: boolean) { this.drag.on = on; if (on) { const d = -dx / Math.max(320, this.view.w) * 3.4; this.drag.a += d; this.drag.va = d * 60; this.drag.e = Math.max(-.3, Math.min(.5, this.drag.e + dy / 700)); } this.wake(); }
  join(s: Spot) { this.spots.add(s); this.wake(1500); return () => { this.spots.delete(s); }; }
  has(id: string) { return this.anchors.has(id); }
  private dirty() { this.r.shadowMap.needsUpdate = true; }
  private put(m: InstancedMesh, x: number, y: number, z: number, sx: number, sy: number, sz: number, c: string | Color, ry = 0) { if (m.count >= m.instanceMatrix.count) return; const o = this.o; o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count, c instanceof Color ? c : this.col(c)); m.count++; }
  private cols = new Map<string, Color>(); private col(c: string) { let v = this.cols.get(c); if (!v) this.cols.set(c, v = new Color(c)); return v; }
  private place() {
    if (!this.discs) return; const l = this.look, all = [this.discs, this.bodies, this.rings, this.pins, this.sticks, this.flags]; for (const m of all) m.count = 0; this.anchors.clear(); const A = (id: string, x: number, y: number, z: number) => this.anchors.set(id, new Vector3(x, y, z)), day = this.u.uDay.value, B = this.u.uBuild.value;
    const d = Math.max(0, Math.min(TOP, day)), [mx, my, mz] = way(d < 1 ? 0 : d); this.me.position.set(mx, my + .01, mz); this.me.rotation.y = d < 1 ? 0 : Math.atan2(mx, mz) * .7 + .25; this.me.visible = !!l && l.me && B > d - 2; A("me", mx, my + .62, mz);
    const ty = ground(0, 0); this.top.position.set(0, ty, 0); this.top.visible = B > 88; if (B > 88) this.put(this.flags, .03, ty + 1.18, 0, .62, .62, .62, CORAL, -.25); A("top", 0, ty + 1.35, 0); A("plan", 0, ty * .62, 0);
    for (const [k, s] of Object.entries(SPOT)) { const [x, z] = at(s.a, s.r); A(k, x, Math.max(LAKE, ground(x, z)) + (k === "promises" ? 2.9 : k === "people" ? 1.15 : 1.8), z); }
    for (const m of this.minis) if (m) m.visible = false; if (!l) return this.flush(all);
    for (const p of l.pins) { const g = ease(this.grow.pins * 1.7 - p.day / TOP * .7); if (g <= 0) continue; const [x, y, z] = way(p.day), hot = this.hot === "pin:" + p.id, tall = (.5 + (hot ? .14 : 0)) * g, a = bend(p.day), px = x + Math.sin(a) * .1, pz = z + Math.cos(a) * .1, k = (hot ? .34 : .26) * g, y0 = ground(px, pz) - .02; this.put(this.sticks, px, y0, pz, 1, tall, 1, "#a08d74"); this.put(this.pins, px, y0 + tall - .005, pz, k, k, k, p.state === 2 ? TRACK[p.track] : p.state === 1 ? shade(TRACK[p.track], .75) : shade(TRACK[p.track], .5), a * .6 - .2); A("pin:" + p.id, px + k * .4, y + tall + .06, pz); }
    // the team: each person stands on one disc for every 1:1 held
    const S = SPOT.people, [cx, cz] = at(S.a, S.r), n = l.people.length, rows = n > 24 ? 4 : n > 16 ? 3 : n > 8 ? 2 : 1, per = Math.ceil(n / rows), Z = SIZE.people, gap = Math.min(1.28, 7.4 / Math.max(1, per)) * Z, sz = Math.min(1, gap / Z / 1.05) * Z; const turn = S.a * .9, ca = Math.cos(turn), sa = Math.sin(turn);
    l.people.forEach((p, i) => { const g = ease(this.grow.people * 2 - i / Math.max(1, n)); const row = Math.floor(i / per), inRow = Math.min(per, n - row * per), lx = (i % per - (inRow - 1) / 2) * gap, lz = ((rows - 1) / 2 - row) * 1.35 * Z - ((i % per - (inRow - 1) / 2) * gap / Z) ** 2 * .05 * Z, x = cx + lx * ca + lz * sa, z = cz - lx * sa + lz * ca, hot = this.hot === "person:" + p.id, stack = 1 + Math.min(12, p.held), base = ground(x, z) - .01; let y = base;
      for (let k = 0; k < stack; k++) { const t = ease(g * 2 - k / stack); if (t <= 0) break; this.put(this.discs, x, y + (1 - t) * .5, z, (.44 - k * .008 + Math.sin(k * 2.7 + i) * .018) * sz * t, .084 * sz / Math.min(1, sz / Z), (.42 - k * .008) * sz * t, SLAB[(k + i) % 4], k * 1.9 + i); y += .086 * sz / Math.min(1, sz / Z); }
      const c = new Color().setHSL(p.hue / 360, .62, .36), s = sz * g * (hot ? 1.14 : 1); this.put(this.bodies, x, y, z, s, s, s, c, turn + Math.sin(i * 2.3) * .35); this.put(this.rings, x, base + .05, z, .58 * sz * g, .58 * sz, .58 * sz * g, p.late ? TONES.bad : p.ok ? TONES.good : "#a9c1ff"); A("person:" + p.id, x, y + 1.16 * sz, z); });
    // numbers: a stack of discs up to where each one is, and a ring where it should be
    const K = SPOT.kpis, [kx, kz] = at(K.a, K.r), kn = l.kpis.length, ZK = SIZE.kpis, kg = Math.min(1.3, 5.2 / Math.max(1, kn)) * ZK, kt = K.a * .9, kc = Math.cos(kt), ks = Math.sin(kt), full = 2 * ZK, lay = .125 * ZK;
    l.kpis.forEach((p, i) => { const g = ease(this.grow.kpis * 2 - i / Math.max(1, kn)), lx = (i - (kn - 1) / 2) * kg, lz = (i % 2 ? .3 : -.3) * ZK, x = kx + lx * kc + lz * ks, z = kz - lx * ks + lz * kc, R = Math.min(.44 * ZK, kg * .38), hot = this.hot === "kpi:" + p.id, N = Math.round(Math.max(.08, Math.min(1.35, p.ratio)) * full / lay * g), kb = ground(x, z) - .02; for (let k = 0; k < N; k++) { const top = k === N - 1, q = R * (1.04 + Math.sin(k * 2.9 + i * 1.7) * .075 + Math.sin(k * 5.3 + i) * .04); this.put(this.discs, x + Math.sin(k * 1.7 + i) * R * .03, kb + k * lay, z + Math.cos(k * 2.3 + i) * R * .03, q, lay * (.98 + .2 * Math.max(0, Math.sin(k * 4.1 + i))), q * (.94 + Math.sin(k * 3.7) * .05), top ? TONES[p.tone] : SLAB[(k * 3 + i) % 4], k * 2.1 + i); }
      if (p.tone !== "none") this.put(this.rings, x, kb + full, z, R * (hot ? 1.55 : 1.34), R * 1.3, R * (hot ? 1.55 : 1.34), "#fff3dc"); A("kpi:" + p.id, x, kb + Math.max(full, N * lay) + .2, z); });
    // goals: small mountains of their own. The snow goes up as far as the work is.
    const G = SPOT.goals, gn = Math.min(6, l.goals.length), W = SIZE.goals; l.goals.slice(0, 6).forEach((p, i) => { const g = ease(this.grow.kpis * 1.6 - .3 - i * .08); const m = this.minis[i] ?? this.mini(i); m.visible = g > 0; if (g <= 0) return; const t = G.a * .95, lx = (i - (gn - 1) / 2) * Math.min(1.9, 5 / Math.max(1, gn)) * W, [gx, gz] = at(G.a, G.r), x = gx + lx * Math.cos(t), z = gz - lx * Math.sin(t), k = Math.min(1, 2.6 / Math.max(2, gn)) * W, y = ground(x, z); m.position.set(x, y - .02, z); m.scale.set(.098 * k, .15 * k * g, .098 * k); m.userData.on.value = Math.max(2, p.p * 96); const ty = y + ground(0, 0) * .15 * k * g; this.put(this.sticks, x, ty - .02, z, .7, .36 * k, .7, "#8c7a63"); this.put(this.flags, x, ty + .33 * k, z, .24 * k, .24 * k, .24, p.p >= 1 ? TONES.good : CORAL, t); A("goal:" + p.id, x, ty + .5, z); });
    this.flush(all);
  }
  private mini(i: number) { const s = surface(64, 30, 12.5), q = this.peak(geo(s.pos, s.idx, new BufferGeometry()), i * 1.9 + .6); q.castShadow = q.receiveShadow = true; this.minis[i] = q; this.scene.add(q); return q; }
  private flush(l: InstancedMesh[]) { for (const m of l) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  // Promises are lanterns on a string. Kept ones fly off.
  private float(dt: number) {
    const m = this.lamps, l = this.look; m.count = 0; if (!l) return this.flush([m]); const [cx, cz] = at(SPOT.promises.a, SPOT.promises.r), seen = new Set<string>(), low = Math.max(LAKE, ground(cx, cz)) + .5;
    l.promises.forEach((p, i) => { seen.add(p.id); const t = this.lit.get(p.id) ?? 0, v = Math.min(1, t + dt * .9); this.lit.set(p.id, v); const a = i * 2.39996, r = .35 + Math.sqrt(i) * .6, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, hot = this.hot === "promise:" + p.id, y = low + (p.late ? .5 : 1.3 + (i * .618 % 1) * 2) * ease(v) + Math.sin(this.time * .7 + i * 2) * .09, k = (hot ? .66 : .52) * ease(v); this.put(m, x + Math.sin(this.time * .4 + i) * .05, y, z, k, k, k, p.late ? "#ff4a38" : p.mine ? "#ff9a4a" : "#8fb4ff"); this.anchors.set("promise:" + p.id, new Vector3(x, y + .7 * k, z)); });
    for (const [id, v] of this.lit) if (!seen.has(id)) { const t = v <= 1 ? 1.001 : v + dt * .35, i = [...id].reduce((a, c) => a + c.charCodeAt(0), 0); if (t > 2.6 || v < 1 && !this.look) { this.lit.delete(id); continue; } this.lit.set(id, t); const q = t - 1, k = Math.max(0, 1 - q * .55) * .55; this.put(m, cx + Math.sin(i + q * 2) * .8 + q * 1.5, low + 1.4 + q * q * 5 + q * 2, cz + Math.cos(i) * .8, k, k, k, "#ffd9a0"); }
    this.flush([m]);
  }
  private light(now: boolean) {
    const u = this.u, want = this.fixedHour ?? this.hour; if (!now && Math.abs(want - this.shown) < .004) return; if (now) this.shown = want; const l = light(this.shown), v = (c: Color, a: number[]) => c.setRGB(a[0], a[1], a[2], SRGBColorSpace); v(u.uTop.value, l.top); v(u.uMid.value, l.mid); v(u.uLow.value, l.low); v(u.uMist.value, l.mist); v(u.uSun.value, l.sun); v(this.sun.color, l.sun); v(this.hemi.color, l.sky); v(this.hemi.groundColor, l.earth); u.uSun.value.multiplyScalar(Math.min(1, l.power / 3.6));
    const k = this.cloud, grey = (c: Color, to: number) => { const m = (c.r + c.g + c.b) / 3; c.lerp(this.tmp.setRGB(m * .93 * to, m * .99 * to, m * 1.07 * to), k * .8); }; grey(u.uTop.value, 1); grey(u.uMid.value, .92); grey(u.uLow.value, .8); grey(u.uMist.value, .92); u.uCloud.value = k; u.uFog.value = Math.max(0, k - .25) * 1.1; u.uSun.value.multiplyScalar(1 - k * .85); this.sun.intensity = l.power * (1 - k * .55); this.hemi.intensity = l.fill * 1.5 * (1 + k * .25); u.uStars.value = l.stars * (1 - k); u.uGlow.value = .8 + l.stars * .5; const d = u.uDir.value.set(Math.sin(l.az) * Math.cos(l.el), Math.sin(l.el), Math.cos(l.az) * Math.cos(l.el)); this.sun.position.copy(d).multiplyScalar(45); this.dirty();
    // In the sky the sun stands behind the mountain, where it can be seen. The light itself comes from the front, so the face is lit.
    const a = Math.PI - l.az * (l.stars > .5 ? .2 : .12), e = l.stars > .5 ? .1 : Math.max(.045, Math.min(.4, l.el * l.el * .8)); d.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  }
  private shown = 12; private tmp = new Color();

  /* time */
  wake(ms = 26000) { this.until = Math.max(this.until, performance.now() + (this.still ? 50 : ms)); if (!this.raf && !this.dead && this.discs) { this.last = 0; this.raf = requestAnimationFrame(this.tick); } }
  private spring(k: keyof Pose & string, to: number, dt: number, w: number) { const o = this.cur as unknown as Record<string, number>, v = this.vel[k] ?? 0, x = o[k] - to, c = (v + w * x) * dt, e = Math.exp(-w * dt); o[k] = to + (x + c) * e; this.vel[k] = (v - w * c) * e; return Math.abs(o[k] - to) + Math.abs(this.vel[k]) * .2; }
  private tick = (now: number) => {
    this.raf = 0; if (this.dead) return; const raw = this.last ? now - this.last : 16; this.last = now; const dt = Math.min(.05, raw / 1000), u = this.u, g = this.goal; let busy = 0;
    if (raw < 400) this.watch(raw);
    // the camera: every part is a spring, so a new page can take over at any moment
    const c = this.cur; c.az = near(c.az, g.az); c.ta = near(c.ta, g.ta); for (const k of ["ta", "tr", "ty", "az", "el", "size", "sx", "sy", "wide", "py", "side"] as const) busy += this.spring(k, g[k] ?? (k === "py" ? .17 : k === "side" ? 1 : 1.25), dt, this.still ? 60 : 3.6 * (g.pace ?? 1));
    const d = this.drag; if (!d.on) { d.a += d.va * dt; d.va *= Math.exp(-dt * 3.2); busy += Math.abs(d.va); } const m = this.mouse; m.sx += (m.x - m.sx) * Math.min(1, dt * 3); m.sy += (m.y - m.sy) * Math.min(1, dt * 3);
    const go = (x: number, to: number, w: number) => { const n = x + (to - x) * (1 - Math.exp(-dt * w)); return Math.abs(to - n) < .002 ? to : n; }, was = [u.uDay.value, u.uBuild.value, u.uLine.value, this.grow.people, this.grow.kpis, this.grow.pins].join();
    const B = u.uBuild.value; u.uBuild.value = B < this.want.build ? Math.min(this.want.build, B + dt * Math.max(14, Math.min(64, (this.want.build - B) * 1.6))) : go(B, this.want.build, 5); if (B > 20 || this.want.build < 20) u.uDay.value = go(u.uDay.value, this.want.day, this.want.day > u.uDay.value ? 1.9 : 4); u.uSeal.value = go(u.uSeal.value, this.want.seal, 3); const [lo, hi] = this.want.stage < 0 ? [-9, -9] : [this.want.stage ? CUTS[this.want.stage - 1] : 0, CUTS[this.want.stage] ?? 99]; u.uBand.value.set(lo, hi); u.uLine.value = go(u.uLine.value, this.want.line, 4);
    if (this.look && B > 50) for (const k of ["people", "kpis", "pins"] as const) this.grow[k] = Math.min(1, this.grow[k] + dt * .85);
    if (was !== [u.uDay.value, u.uBuild.value, u.uLine.value, this.grow.people, this.grow.kpis, this.grow.pins].join()) { busy += 1; this.place(); this.dirty(); }
    if (u.uPulse.value > -50) { u.uPulse.value += dt * 62; if (u.uPulse.value > 120) u.uPulse.value = -99; busy += 1; }
    const wantH = this.fixedHour ?? (this.hour = hourNow()); if (Math.abs(wantH - this.shown) > .004) { let dh = wantH - this.shown; if (Math.abs(dh) > 12) dh -= Math.sign(dh) * 24; this.shown = (this.shown + dh * (this.still ? 1 : 1 - Math.exp(-dt * 2.2)) + 24) % 24; this.light(false); this.light2(); busy += 1; }
    if (this.cloud !== this.want.cloud) { this.cloud = this.still ? this.want.cloud : go(this.cloud, this.want.cloud, 1.4); this.light2(); busy += 1; } const dm = this.drops.material as ShaderMaterial, du = dm.uniforms.uA; du.value = go(du.value, this.want.wet + this.want.snow, 2); dm.uniforms.uSnow.value = this.want.snow; this.drops.visible = du.value > .01;
    const live = now < this.until; this.calm = this.still ? 0 : go(this.calm, live ? 1 : 0, live ? 3 : 1); this.time += dt * this.calm; u.uTime.value = this.time; this.float(dt * (this.still ? 99 : 1)); this.me.children[0].scale.y = 1 + Math.sin(this.time * 2.2) * .018;
    this.aim(); this.draw(); this.label(); this.onDay(u.uDay.value);
    if (live || busy > .004 || this.calm > .02) this.raf = requestAnimationFrame(this.tick); else this.last = 0;
  };
  private light2() { const t = this.shown; this.shown = t; const keep = this.fixedHour; this.fixedHour = t; this.light(true); this.fixedHour = keep; }
  private eye = new Vector3(); private aimAt = new Vector3();
  private aim() {
    const c = this.cur, v = this.view, p = this.cam, tx = Math.sin(c.ta) * c.tr, tz = Math.cos(c.ta) * c.tr, sl = Math.min(1, v.scroll / Math.max(1, v.stage)), az = c.az + this.drag.a + this.mouse.sx * -.09 + Math.sin(this.time * .11) * .025, el = Math.max(.03, Math.min(1.54, c.el + this.drag.e + this.mouse.sy * .035 + sl * .12));
    const free = v.w - v.left, wide = free / v.stage, tan = Math.tan(p.fov * Math.PI / 360), need = Math.max(c.size, c.size * (c.wide ?? 1.25) * (wide > 1.3 ? c.side ?? 1 : 1) / Math.max(.4, wide)), dist = need / 2 / tan * (v.h / v.stage);
    this.aimAt.set(tx, c.ty, tz); this.eye.set(tx + Math.sin(az) * Math.cos(el) * dist, c.ty + Math.sin(el) * dist, tz + Math.cos(az) * Math.cos(el) * dist);
    // never inside a hillside
    const r = Math.hypot(this.eye.x, this.eye.z), floor = Math.max(LAKE, ground(this.eye.x, this.eye.z)) + .22; if (this.eye.y < floor) this.eye.y = floor;
    p.position.copy(this.eye); p.up.set(0, 1, 0); p.lookAt(this.aimAt); p.aspect = v.w / v.h; p.near = Math.max(.2, dist * .03); p.far = 260; p.updateProjectionMatrix();
    // The subject stands in the free part of the window: right of the menu, in the middle of the stage.
    const sx = v.left + free * (.5 + (wide > 1 ? c.sx : 0)), sy = v.stage * (.5 + (wide > 1 ? c.sy : (c.py ?? .17))) - v.scroll * .55; p.setViewOffset(v.w, v.h, v.w / 2 - sx, v.h / 2 - sy, v.w, v.h); p.updateMatrixWorld();
  }
  private draw() {
    const q = this.post, r = this.r; if (!q) return r.render(this.scene, this.cam);
    r.setRenderTarget(q.rt); r.render(this.scene, this.cam); const pass = (m: ShaderMaterial, to: WebGLRenderTarget | null) => { q.quad.material = m; r.setRenderTarget(to); r.render(q.s, q.cam); };
    q.pick.uniforms.tA.value = q.rt.texture; pass(q.pick, q.a); for (const k of [1, 2.2]) { q.blur.uniforms.tA.value = q.a.texture; q.blur.uniforms.uD.value.set(k / q.a.width, 0); pass(q.blur, q.b); q.blur.uniforms.tA.value = q.b.texture; q.blur.uniforms.uD.value.set(0, k / q.a.height); pass(q.blur, q.a); } q.mix.uniforms.tA.value = q.rt.texture; q.mix.uniforms.tB.value = q.a.texture; pass(q.mix, null);
  }
  private p = new Vector3();
  private label() {
    const v = this.view; for (const s of this.spots) { const a = this.anchors.get(s.id), e = s.el; if (!a) { e.dataset.off = "1"; continue; } const p = this.p.copy(a).project(this.cam), x = (p.x + 1) / 2 * v.w, y = (1 - p.y) / 2 * v.h, high = Math.max(y, 88), off = p.z > 1 || x < v.left + 8 || x > v.w - 8 || y < 16 || y > v.stage - v.scroll - 6 || this.hidden(a); if (off) e.dataset.off = "1"; else delete e.dataset.off; e.style.transform = `translate(${x.toFixed(1)}px, ${high.toFixed(1)}px)`; }
  }
  // Is a hillside between the camera and this point?
  private hidden(a: Vector3) { if (Math.hypot(a.x, a.z) < .5) return false; for (let i = 1; i < 14; i++) { const t = i / 16 * Math.min(1, 14 / this.eye.distanceTo(a)), x = a.x + (this.eye.x - a.x) * t, y = a.y + (this.eye.y - a.y) * t, z = a.z + (this.eye.z - a.z) * t; if (ground(x, z) > y + .04) return true; } return false; }
  // Too slow for this device: first fewer pixels, then no shadows, then the flat version takes over.
  private slow = 0;
  private watch(ms: number) { const f = this.frames; f.push(ms); if (f.length < 50) return; const mid = [...f].sort((a, b) => a - b)[25]; f.length = 0; if (this.still || document.visibilityState !== "visible") return; if (mid < 27) { this.slow = 0; return; } if (++this.slow < 2) return; this.slow = 0; if (this.tier === "high") { this.tier = "mid"; this.post = null; this.trees.layers.set(1); this.rocks.layers.set(1); this.fit(); } else if (this.tier === "mid") { this.tier = "low"; this.r.shadowMap.enabled = false; this.sun.castShadow = false; this.r.toneMapping = ACESFilmicToneMapping; this.scene.traverse(o => { const m = (o as Mesh).material as Material | undefined; if (m) m.needsUpdate = true; }); this.fit(); } else if (mid > 48) this.onSlow(); }
  get info() { return { tier: this.tier, tris: this.r.info.render.triangles, calls: this.r.info.render.calls, busy: !!this.raf }; }
  end() { this.dead = true; cancelAnimationFrame(this.raf); this.canvas.removeEventListener("webglcontextlost", this.lost); this.scene.traverse(o => { const m = o as Mesh; m.geometry?.dispose(); (m.material as Material | undefined)?.dispose?.(); }); this.post?.rt.dispose(); this.post?.a.dispose(); this.post?.b.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
const near = (x: number, to: number) => { while (x - to > Math.PI) x -= Math.PI * 2; while (to - x > Math.PI) x += Math.PI * 2; return x; };
const SLAB = ["#8a8377", "#958d80", "#7f7a71", "#8f887d"];
const shade = (c: string, k: number) => new Color(c).lerp(new Color("#5d6570"), 1 - k);

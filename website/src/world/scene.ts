// Everything that is drawn in 3D. It knows nothing about records: it gets numbers and ids from view.ts, never names.
import { AmbientLight, BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, Group, HalfFloatType, HemisphereLight, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshLambertMaterial, NoBlending, NoToneMapping, Object3D, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Points, RGBADepthPacking, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget, type Material } from "three";
import { CUTS, DH, SPOT, TOP, at, bend, height, ledge, peak, terrace, type Mesh as Data } from "./terrain";
import { hourNow, light } from "./light";
import { poses, type Pose } from "./poses";
import type { Look } from "./view";

export type Tier = "high" | "mid" | "low";
export type Spot = { el: HTMLElement; id: string };
const TONES = { good: "#2fc48a", watch: "#ffb547", bad: "#ff5b66", none: "#8ea3d8" }, TRACK = { manager: "#8db8ff", person: "#62dcae", team: "#d0b2ff" }, CORAL = "#ff7a59";
const ease = (t: number) => t < 0 ? 0 : t > 1 ? 1 : 1 - (1 - t) ** 3;

export class World {
  private r: WebGLRenderer; private scene = new Scene(); private cam = new PerspectiveCamera(30, 1, .3, 260); private sun = new DirectionalLight(); private hemi = new HemisphereLight(); private amb = new AmbientLight("#fff", .1);
  private u = { uDay: { value: 0 }, uBuild: { value: 0 }, uGap: { value: new Vector4() }, uPulse: { value: -99 }, uTime: { value: 0 }, uLit: { value: new Color() }, uAhead: { value: new Color() }, uGround: { value: new Color() }, uMist: { value: new Color() }, uLow: { value: new Color() }, uTop: { value: new Color() }, uMid: { value: new Color() }, uSun: { value: new Color() }, uDir: { value: new Vector3() }, uStars: { value: 0 }, uSeal: { value: 0 }, uGlow: { value: 1 }, uPx: { value: 1 } };
  private want = { day: 0, build: 0, gap: [0, 0, 0, 0], seal: 0, hour: 12, cloud: 0, wet: 0, snow: 0 }; private cloud = 0; private drops!: Points; private hour = 12; private look: Look | null = null; private tier: Tier = "mid"; private small = false;
  private cur: Pose; private vel: Record<string, number> = {}; private goal: Pose; private drag = { a: 0, e: 0, va: 0, on: false }; private mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  private view = { w: 1, h: 1, left: 0, stage: 1, scroll: 0 }; private raf = 0; private last = 0; private until = 0; private calm = 0; private time = 0; private dead = false; private first = true;
  private discs!: InstancedMesh; private bodies!: InstancedMesh; private heads!: InstancedMesh; private rings!: InstancedMesh; private pins!: InstancedMesh; private sticks!: InstancedMesh; private stones!: InstancedMesh; private lamps!: InstancedMesh; private flags!: InstancedMesh; private me = new Group(); private top = new Group(); private range: Mesh[] = [];
  private anchors = new Map<string, Vector3>(); private spots = new Set<Spot>(); private lit = new Map<string, number>(); private hot = ""; private grow = { people: 0, kpis: 0, pins: 0 }; private o = new Object3D(); private flare = 0;
  private post: { rt: WebGLRenderTarget; a: WebGLRenderTarget; b: WebGLRenderTarget; quad: Mesh; cam: OrthographicCamera; s: Scene; pick: ShaderMaterial; blur: ShaderMaterial; mix: ShaderMaterial } | null = null;
  private frames: number[] = []; onSlow: () => void = () => {}; onLost: () => void = () => {}; onDay: (d: number) => void = () => {}; fixedHour: number | null = null; still = false;

  constructor(private canvas: HTMLCanvasElement, tier: Tier, strict: boolean) {
    this.small = tier !== "high"; this.tier = tier;
    this.r = new WebGLRenderer({ canvas, antialias: tier !== "low", alpha: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: strict }); this.r.outputColorSpace = SRGBColorSpace; this.r.toneMapping = NoToneMapping; this.r.shadowMap.enabled = tier !== "low"; this.r.shadowMap.type = PCFShadowMap; this.r.shadowMap.autoUpdate = false;
    canvas.addEventListener("webglcontextlost", this.lost); this.hour = this.want.hour = hourNow(); this.goal = { wide: 1.25, ...poses.gate }; this.cur = { ...this.goal };
  }
  private lost = (e: Event) => { e.preventDefault(); if (!this.dead) this.onLost(); };

  /* building, in steps so the page stays quick */
  async build() {
    const rest = () => new Promise<void>(ok => setTimeout(ok, 0)), cells = this.tier === "high" ? 200 : this.tier === "mid" ? 140 : 100;
    this.scene.add(this.sun, this.sun.target, this.hemi, this.amb); this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(this.tier === "high" ? 2048 : 1024); const sc = this.sun.shadow.camera; sc.left = sc.bottom = -21; sc.right = sc.top = 21; sc.near = 10; sc.far = 90; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .03;
    this.sky(); this.falling(); await rest(); this.land(terrace(height, { size: 25, cells, dh: DH, only: h => h >= 0, cuts: CUTS }), true); await rest();
    this.land(terrace((x, z) => Math.min(-.02, height(x, z)), { size: this.small ? 64 : 78, cells: this.small ? 110 : 170, dh: DH, from: -15 }), false); await rest(); this.far(); await rest(); this.things(); this.light(true);
    if (this.tier === "high") this.effects(); await this.r.compileAsync(this.scene, this.cam).catch(() => {}); return this;
  }
  private geo(d: Data) { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(d.pos, 3)); g.setAttribute("normal", new BufferAttribute(d.nor, 3, true)); g.setAttribute("lay", new BufferAttribute(d.lay, 4)); return g; }
  // Opening between the stages, and layers settling into place from above.
  private static MOVE = /* glsl */`attribute vec4 lay; varying vec4 vLay; varying vec3 vW; uniform vec4 uGap; uniform float uBuild;
    float lift(float l){ float y = 0.; if (l > ${CUTS[0]}.5) y += uGap.x; if (l > ${CUTS[1]}.5) y += uGap.y; if (l > ${CUTS[2]}.5) y += uGap.z; float d = max(0., l - uBuild); return y + d * d * .012 + d * .05; }`;
  private land(d: Data, mountain: boolean) {
    const m = new MeshLambertMaterial({ color: "#fff", side: mountain ? DoubleSide : 0 }), u = this.u;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + World.MOVE).replace("#include <begin_vertex>", `#include <begin_vertex>\nvLay = lay; ${mountain ? "transformed.y += lift(lay.x);" : ""} vW = (modelMatrix * vec4(transformed, 1.)).xyz;`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec4 vLay; varying vec3 vW; uniform float uDay, uBuild, uPulse, uTime, uSeal, uGlow; uniform vec3 uLit, uAhead, uGround, uMist, uLow; float gRim, gOn, gNow, gPulse;
          float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
          float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }`)
        .replace("#include <color_fragment>", /* glsl */`
          float L = vLay.x, px = length(fwidth(vW)) + .0006; ${mountain ? "if (L > uBuild + 11.) discard;" : ""}
          float steep = max(vLay.w, .35), outer = (vLay.z - (L - 1.)) / steep, inner = (L - vLay.z) / steep, shade = 1.; gRim = 0.;
          if (vLay.y < .5) { shade = mix(.5, 1., smoothstep(0., .17, inner)); gRim = 1. - smoothstep(.006, .012 + px, outer); }
          else if (vLay.y < 1.5) { shade = mix(.66, 1., vLay.z); gRim = smoothstep(1. - min(.9, px * 9.), 1., vLay.z) * .5; }
          else { float c = abs(fract(vLay.z * .5) - .5); shade = .93 - .1 * (1. - smoothstep(0., .1, c)); }
          ${mountain ? `gOn = 1. - smoothstep(uDay, uDay + .9, L - .02); gNow = (1. - smoothstep(.0, .95, abs(L - ceil(uDay - .001)))) * step(.5, uDay) * (1. - uSeal); gPulse = exp(-pow((L - uPulse) * .42, 2.));
          vec3 paper = uLit * (.965 + .05 * h1(L)), ahead = mix(uAhead * (.86 + .2 * h1(L + 9.)), uAhead * 1.25, smoothstep(40., 90., L) * .4); vec3 base = mix(ahead, paper, gOn);
          base = mix(base, mix(base, vec3(1., .48, .35), .9), gNow); shade = mix(shade, mix(.5, 1., shade), gOn);` : `gOn = 0.; gNow = 0.; gPulse = 0.; vec3 base = uGround * (.9 + .13 * h1(L + 3.));`}
          diffuseColor.rgb = base * shade;`)
        .replace("#include <emissivemap_fragment>", /* glsl */`
          ${mountain ? `float near = exp(-abs(L - uDay) * .34) * step(.5, uDay) * (1. - uSeal);
          totalEmissiveRadiance += vec3(1., .36, .2) * (gNow * (vLay.y > .5 ? .62 : .34) + near * .17) * uGlow;
          totalEmissiveRadiance += mix(vec3(.5, .68, 1.) * .34, vec3(1.) * .3, gOn) * gRim * (1. - gNow) * mix(1., 2.2, uSeal);
          totalEmissiveRadiance += vec3(1., .6, .42) * gPulse * 1.15;` : `totalEmissiveRadiance += uAhead * gRim * .62;`}`)
        .replace("#include <opaque_fragment>", /* glsl */`#include <opaque_fragment>
          { float wisp = n2(vW.xz * .32 + uTime * .035) * .6 + n2(vW.xz * .9 - uTime * .05) * .25, far = length(vW.xz); float m = smoothstep(.18, -.95, vW.y + wisp * .8 - .5); m = max(m, smoothstep(20., 37., far)); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uMist, uLow, smoothstep(26., 60., far) * .5), m); }`);
    };
    const mesh = new Mesh(this.geo(d), m); mesh.castShadow = mountain; mesh.receiveShadow = true;
    if (mountain) { const q = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide }); q.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + World.MOVE).replace("#include <begin_vertex>", "#include <begin_vertex>\nvLay = lay; transformed.y += lift(lay.x);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vLay; uniform float uBuild;").replace("void main() {", "void main() { if (vLay.x > uBuild + 11.) discard;"); }; mesh.customDepthMaterial = q; }
    mesh.frustumCulled = false; this.scene.add(mesh);
  }
  private sky() {
    const u = this.u, m = new ShaderMaterial({ uniforms: u, side: BackSide, depthWrite: false, vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }`,
      fragmentShader: `varying vec3 vD; uniform vec3 uTop, uMid, uLow, uMist, uSun, uDir; uniform float uStars; void main(){ vec3 d = normalize(vD); float y = d.y; vec3 c = mix(uLow, uMid, smoothstep(-.02, .17, y)); c = mix(c, uTop, smoothstep(.12, .6, y)); float s = max(0., dot(d, uDir)); c += uSun * (pow(s, 900.) * 1.6 + pow(s, 60.) * .22 + pow(s, 7.) * .13) * smoothstep(-.06, .05, y); c = mix(uMist, c, smoothstep(-.05, .035, y)); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n }` });
    const s = new Mesh(new SphereGeometry(100, 32, 20), m); s.frustumCulled = false; s.renderOrder = -2; this.scene.add(s);
    // A sea of cloud under everything.
    const sea = new Mesh(new PlaneGeometry(400, 400, 1, 1).rotateX(-Math.PI / 2), new ShaderMaterial({ uniforms: u, vertexShader: `varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: `varying vec3 vW; uniform vec3 uMist, uLow, uMid; uniform float uTime; float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
      void main(){ vec2 p = vW.xz; float r = length(p), n = n2(p * .09 + uTime * .02) * .55 + n2(p * .24 - uTime * .025) * .3 + n2(p * .6 + uTime * .03) * .15; vec3 c = mix(uMist * .86, mix(uMist, uLow, .35) * 1.05, smoothstep(.3, .75, n)); c = mix(c, uMist, smoothstep(50., 130., r)); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n }` })); sea.position.y = -1.12; this.scene.add(sea);
    const n = this.small ? 320 : 700, p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { const a = i * 2.39996, y = .05 + ((i * .61803) % 1) ** 1.4 * .95, q = Math.sqrt(1 - y * y); p.set([Math.cos(a) * q * 95, y * 95, Math.sin(a) * q * 95], i * 3); k[i] = (i * .7548) % 1; }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(p, 3)); g.setAttribute("k", new BufferAttribute(k, 1)); const st = new Points(g, new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute float k; varying float vK; uniform float uTime, uPx; void main(){ vK = k * (.75 + .25 * sin(uTime * (.6 + k * 2.) + k * 40.)); vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; gl_PointSize = (1. + 1.7 * k * k) * uPx; }`, fragmentShader: `varying float vK; uniform float uStars; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.9, .94, 1.), (1. - smoothstep(.2, .5, d)) * vK * uStars); }` })); st.frustumCulled = false; st.renderOrder = -1; this.scene.add(st);
  }
  // Rain and snow. They fall in front of the camera only.
  private falling() { const n = this.small ? 260 : 620, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(i * .7548 % 1) * 2 - 1, i * .5698 % 1, i * .3819 % 1], i * 3); const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(p, 3));
    this.drops = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uTime: this.u.uTime, uPx: this.u.uPx, uA: { value: 0 }, uSnow: { value: 0 } }, vertexShader: `uniform float uTime, uPx, uSnow; varying float vZ; void main(){ float z = position.z, s = mix(1.5 + z, .1 + z * .1, uSnow), y = fract(position.y - uTime * s); vZ = z; gl_Position = vec4(position.x * 1.1 + (y - .5) * mix(.1, .05 * sin(uTime + z * 30.), uSnow), y * 2.2 - 1.1, 0., 1.); gl_PointSize = mix(26. + 34. * z, 4. + 6. * z, uSnow) * uPx; }`, fragmentShader: `varying float vZ; uniform float uA, uSnow; void main(){ vec2 q = gl_PointCoord - .5; float rain = (1. - smoothstep(.0, .035, abs(q.x + q.y * .1))) * (1. - smoothstep(.1, .5, abs(q.y))), snow = 1. - smoothstep(.15, .5, length(q)); gl_FragColor = vec4(vec3(.86, .92, 1.), mix(rain * .34, snow * .75, uSnow) * uA * (.35 + .65 * vZ)); }` })); this.drops.frustumCulled = false; this.drops.renderOrder = 9; this.drops.visible = false; this.scene.add(this.drops); }
  // The mountains to come and the ones behind you, one for each quarter.
  private far() {
    const place = [[2.62, 46, 1.25], [-2.68, 52, 1.5], [3.06, 64, 1.9], [-2.15, 58, 1.2], [2.12, 60, 1.35], [-2.95, 84, 2.3], [2.8, 90, 2.2]], geos = [1, 4.2].map(s => this.geo(terrace(peak(s), { size: 21, cells: this.small ? 50 : 76, dh: .3, only: h => h >= 0 })));
    place.forEach(([a, r, k], i) => { const u = this.u, on = { value: 0 }, m = new MeshLambertMaterial(); m.userData.on = on;
      m.onBeforeCompile = s => { Object.assign(s.uniforms, u, { uOn: on, uHaze: { value: Math.min(.84, .2 + r * .0078) } }); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 lay; varying vec4 vLay; varying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLay = lay; vW = (modelMatrix * vec4(transformed, 1.)).xyz;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vLay; varying vec3 vW; uniform float uOn, uHaze; uniform vec3 uLit, uAhead, uMist, uLow;").replace("#include <color_fragment>", `float inner = (vLay.x - vLay.z) / max(vLay.w, .3); diffuseColor.rgb = mix(uAhead, uLit, uOn) * (vLay.y < .5 ? mix(.62, 1., smoothstep(0., .3, inner)) : mix(.7, 1., vLay.z));`).replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uMist, uLow, .35), max(uHaze, smoothstep(3.2, -1.2, vW.y)));"); };
      const q = new Mesh(geos[i % 2], m), [x, z] = at(a, r); q.position.set(x, -1.2, z); q.scale.setScalar(k); q.rotation.y = i * 1.7; this.range.push(q); this.scene.add(q); });
  }
  private many(g: BufferGeometry, m: Material, n: number, cast = true) { const i = new InstancedMesh(g, m, n); i.count = 0; i.castShadow = cast; i.receiveShadow = true; i.frustumCulled = false; i.instanceMatrix.setUsage(DynamicDrawUsage); this.scene.add(i); return i; }
  private things() {
    const q = this.small ? 20 : 36, lam = () => new MeshLambertMaterial(), body = new LatheGeometry([[0, 0], [.235, 0], [.26, .03], [.26, .34], [.245, .47], [.19, .58], [.1, .645], [0, .66]].map(([x, y]) => new Vector2(x, y)), q), head = new SphereGeometry(.185, q, 16);
    this.discs = this.many(new CylinderGeometry(1, 1, 1, q * 2).translate(0, .5, 0), lam(), 1400); this.bodies = this.many(body, lam(), 64); this.heads = this.many(head.clone().translate(0, .88, 0), lam(), 64); this.rings = this.many(new TorusGeometry(1, .035, 8, q * 2).rotateX(Math.PI / 2), new MeshBasicMaterial(), 120, false);
    this.pins = this.many(new SphereGeometry(1, 20, 14), new MeshBasicMaterial(), 80); this.sticks = this.many(new CylinderGeometry(.018, .018, 1, 6).translate(0, .5, 0), lam(), 80, false); this.stones = this.many(new CylinderGeometry(1, 1, 1, 12).translate(0, .5, 0), lam(), TOP);
    const lamp = new MeshBasicMaterial({ color: "#fff" }); this.lamps = this.many(new LatheGeometry([[0, -.2], [.17, -.2], [.27, -.06], [.31, .16], [.29, .36], [.2, .48], [0, .5]].map(([x, y]) => new Vector2(x, y)), q), lamp, 60, false);
    lamp.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vY;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvY = position.y;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vY;").replace("#include <opaque_fragment>", "float gl = smoothstep(.5, -.16, vY); outgoingLight = mix(outgoingLight * .62, mix(outgoingLight, vec3(1., .95, .84), .6) * 1.25, gl);\n#include <opaque_fragment>"); };
    const cloth = new PlaneGeometry(1, .62, 10, 4).translate(.52, -.31, 0), fm = new MeshLambertMaterial({ side: DoubleSide, emissive: "#ff5a35", emissiveIntensity: .55 }); fm.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.z += sin(position.x * 5. - uTime * 3.4) * .1 * position.x; transformed.y += sin(position.x * 4. - uTime * 2.6) * .03 * position.x;"); }; this.flags = this.many(cloth, fm, 40, false);
    const white = new MeshLambertMaterial({ color: "#fff", emissive: "#fff", emissiveIntensity: .12 }), cor = new MeshLambertMaterial({ color: CORAL, emissive: CORAL, emissiveIntensity: .45 }), a = new Mesh(body, white), b = new Mesh(head.clone().translate(0, .88, 0), cor); a.castShadow = b.castShadow = true; this.me.add(a, b); this.me.scale.setScalar(.82); this.scene.add(this.me);
    const pole = new Mesh(new CylinderGeometry(.03, .035, 1.9, 8).translate(0, .95, 0), white); pole.castShadow = true; this.top.add(pole); this.scene.add(this.top);
  }
  private effects() {
    const V = `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`, mk = (f: string, u: Record<string, { value: unknown }>) => new ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, blending: NoBlending }), t = () => ({ value: null as unknown });
    const pick = mk(`varying vec2 vU; uniform sampler2D tA; void main(){ vec3 c = texture2D(tA, vU).rgb; float l = max(c.r, max(c.g, c.b)), s = l - min(c.r, min(c.g, c.b)); gl_FragColor = vec4(c * (smoothstep(.92, 1.5, l) + smoothstep(.55, .95, s) * step(c.b, c.r) * .55), 1.); }`, { tA: t() });
    const blur = mk(`varying vec2 vU; uniform sampler2D tA; uniform vec2 uD; void main(){ vec3 c = texture2D(tA, vU).rgb * .1964; for (int i = 1; i < 6; i++) { float f = float(i), w = exp(-f * f * .09) * .1964; c += (texture2D(tA, vU + uD * f * 1.4).rgb + texture2D(tA, vU - uD * f * 1.4).rgb) * w; } gl_FragColor = vec4(c * .78, 1.); }`, { tA: t(), uD: { value: new Vector2() } });
    const mix = mk(`varying vec2 vU; uniform sampler2D tA, tB; uniform float uTime; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ vec3 c = texture2D(tA, vU).rgb + texture2D(tB, vU).rgb * .85; vec2 q = vU - .5; c *= 1. - dot(q, q) * .32; gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n gl_FragColor.rgb += (h(gl_FragCoord.xy) - .5) / 160.; }`, { tA: t(), tB: t(), uTime: this.u.uTime });
    const o = { type: HalfFloatType }, s = new Scene(), quad = new Mesh(new PlaneGeometry(2, 2), pick); quad.frustumCulled = false; s.add(quad); this.post = { rt: new WebGLRenderTarget(4, 4, { ...o, samples: 4 }), a: new WebGLRenderTarget(4, 4, o), b: new WebGLRenderTarget(4, 4, o), quad, cam: new OrthographicCamera(-1, 1, 1, -1, 0, 1), s, pick, blur, mix };
  }

  /* what it shows */
  set(l: Look | null, jump = false) {
    this.look = l; this.want.day = l ? l.day : 0; if (!l) { this.u.uDay.value = 0; this.grow = { people: 0, kpis: 0, pins: 0 }; } if (jump) this.u.uDay.value = this.want.day;
    this.range.forEach((m, i) => { (m.material as Material).userData.on.value = l && i < l.past ? 1 : 0; }); this.place(); this.dirty(); this.wake();
  }
  go(name: string, o: { jump?: boolean; focus?: string } = {}) {
    const p = poses[name] ?? poses.home, g = { wide: 1.25, ...p }; this.want.gap = p.gap ? [...p.gap, 0] : [0, 0, 0, 0]; this.want.seal = p.seal ?? 0; this.want.build = p.build ?? 110; this.drag.a = this.drag.e = this.drag.va = 0;
    if (p.at === "me") { const d = Math.max(.6, Math.min(TOP, this.want.day)), [x, y, z] = ledge(d); g.ta = Math.atan2(x, z); g.tr = Math.hypot(x, z); g.ty = y + p.ty; g.az = g.ta * .62 + p.az; }
    if (o.focus) { const q = this.anchors.get(o.focus); if (q) { g.ta = Math.atan2(q.x, q.z); g.tr = Math.hypot(q.x, q.z); g.ty = q.y - .35; g.az = g.ta * .8 + p.az; } }
    this.goal = g; if (o.jump || this.first || this.still) { this.cur = { ...g, az: near(g.az, g.az), ta: g.ta }; this.vel = {}; this.first = false; if (this.still) { this.u.uBuild.value = this.want.build; this.u.uDay.value = this.want.day; this.u.uSeal.value = this.want.seal; this.grow = { people: 1, kpis: 1, pins: 1 }; } } this.wake();
  }
  /** Opens the mountain at one stage: 0 to 3, or -1 for the whole. */
  open(stage: number) { this.want.gap = stage < 0 ? [.55, .55, .55, 0] : [...[0, 1, 2].map(i => i === stage - 1 || i === stage ? 1.25 : .28), 0]; this.wake(); }
  tell(k: Partial<{ day: number; build: number; seal: number; hour: number | null }>) { if (k.day != null) this.want.day = k.day; if (k.build != null) this.want.build = k.build; if (k.seal != null) this.want.seal = k.seal; if (k.hour !== undefined) this.fixedHour = k.hour; if (this.still) { if (k.day != null) this.u.uDay.value = k.day; if (this.discs) { this.place(); this.dirty(); } } this.wake(); }
  /** Between two places on the front page, by scrolling. */
  between(a: string, b: string, t: number) { const p = poses[a], q = poses[b], g = { ...p } as unknown as Record<string, number>, x = t * t * (3 - 2 * t); for (const k of ["ta", "tr", "ty", "az", "el", "size", "sx", "sy", "py"] as const) { const from = p[k] ?? 0, to = k === "ta" || k === "az" ? near(q[k], p[k]) : q[k] ?? 0; g[k] = from + (to - from) * x; } g.size *= 1 + Math.sin(x * Math.PI) * .25; g.wide = (p.wide ?? 1.25) + ((q.wide ?? 1.25) - (p.wide ?? 1.25)) * x; g.pace = 1.5; this.goal = g as unknown as Pose; this.want.seal = (p.seal ?? 0) + ((q.seal ?? 0) - (p.seal ?? 0)) * x; this.want.build = 110; this.want.gap = [0, 0, 0, 0]; if (this.first || this.still) { this.cur = { ...this.goal }; this.first = false; } if (this.still) { this.u.uBuild.value = 110; this.u.uSeal.value = this.want.seal; this.u.uGap.value.set(0, 0, 0, 0); this.grow = { people: 1, kpis: 1, pins: 1 }; } this.wake(); }
  /** The weather outside, as Home knows it. */
  weather(k: string) { const c = ({ clear: 0, part: .1, cloud: .55, fog: .6, rain: .7, snow: .6, storm: .85 } as Record<string, number>)[k] ?? 0; this.want.cloud = c; this.want.wet = k === "rain" || k === "storm" ? 1 : 0; this.want.snow = k === "snow" ? 1 : 0; this.wake(); }
  /** The first time: the layers settle one after another. */
  intro() { if (this.still) return; this.u.uBuild.value = -8; this.u.uDay.value = 0; this.grow = { people: 0, kpis: 0, pins: 0 }; this.wake(6000); }
  pulse() { if (this.still) return; this.u.uPulse.value = -4; this.flare = 1; this.wake(4000); }
  point(id: string) { if (this.hot === id) return; this.hot = id; this.place(); this.dirty(); this.wake(1200); }
  size(w: number, h: number, left: number, stage: number) { const v = this.view; if (v.w === w && v.h === h && v.left === left && v.stage === stage) return; const s = v.w !== w || v.h !== h; Object.assign(v, { w, h, left, stage }); if (s) this.fit(); this.wake(); }
  private fit() { const { w, h } = this.view, top = this.tier === "high" ? 2 : this.tier === "mid" ? 1.6 : 1, px = Math.min(devicePixelRatio || 1, top, Math.sqrt((this.tier === "high" ? 5.2e6 : 2.6e6) / (w * h))); this.r.setPixelRatio(px); this.r.setSize(w, h, false); this.u.uPx.value = px * (this.small ? 1.2 : 1.35); if (this.post) { const W = Math.round(w * px), H = Math.round(h * px); this.post.rt.setSize(W, H); this.post.a.setSize(W >> 2, H >> 2); this.post.b.setSize(W >> 2, H >> 2); } }
  scroll(y: number) { if (this.view.scroll === y) return; this.view.scroll = y; this.wake(1500); }
  pointer(x: number, y: number) { this.mouse.x = x; this.mouse.y = y; this.wake(4000); }
  turn(dx: number, dy: number, on: boolean) { this.drag.on = on; if (on) { const d = -dx / Math.max(320, this.view.w) * 3.4; this.drag.a += d; this.drag.va = d * 60; this.drag.e = Math.max(-.3, Math.min(.5, this.drag.e + dy / 700)); } this.wake(); }
  join(s: Spot) { this.spots.add(s); this.wake(1500); return () => { this.spots.delete(s); }; }
  has(id: string) { return this.anchors.has(id); }
  private gapAt(l: number) { const g = this.u.uGap.value, b = Math.max(0, l - this.u.uBuild.value); return (l > CUTS[0] ? g.x : 0) + (l > CUTS[1] ? g.y : 0) + (l > CUTS[2] ? g.z : 0) + b * b * .012 + b * .05; }
  private dirty() { this.r.shadowMap.needsUpdate = true; }
  private put(m: InstancedMesh, x: number, y: number, z: number, sx: number, sy: number, sz: number, c: string | Color, ry = 0) { if (m.count >= m.instanceMatrix.count) return; const o = this.o; o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count, c instanceof Color ? c : this.col(c)); m.count++; }
  private cols = new Map<string, Color>(); private col(c: string) { let v = this.cols.get(c); if (!v) this.cols.set(c, v = new Color(c)); return v; }
  private place() {
    if (!this.discs) return; const l = this.look, all = [this.discs, this.bodies, this.heads, this.rings, this.pins, this.sticks, this.stones, this.flags]; for (const m of all) m.count = 0; this.anchors.clear(); const A = (id: string, x: number, y: number, z: number) => this.anchors.set(id, new Vector3(x, y, z)), day = this.u.uDay.value, B = this.u.uBuild.value;
    // the path: one stone on each day's layer
    for (let d = 1; d <= TOP; d++) { if (d > B + 6) break; const [x, y, z] = way(d), on = d <= day; this.put(this.stones, x, y + this.gapAt(d) + .002, z, on ? .1 : .07, .05, on ? .1 : .07, on ? CORAL : "#8fb0ff"); }
    const d = Math.max(0, Math.min(TOP, day)), [mx, my, mz] = d < 1 ? [way(1)[0] * 1.05, 0, way(1)[2] * 1.05] : way(Math.ceil(d)); this.me.position.set(mx, my + this.gapAt(Math.ceil(d)) + .04, mz); this.me.visible = !!l && l.me && B > d - 2; A("me", mx, my + this.gapAt(Math.ceil(d)) + 1.15, mz);
    const ty = TOP * DH + this.gapAt(TOP); this.top.position.set(0, ty, 0); this.top.visible = B > 88; if (B > 88) this.put(this.flags, .03, ty + 1.86, 0, 1.15, 1.15, 1, CORAL, -.25); A("top", 0, ty + 2.1, 0); A("plan", 0, ty * .62, 0);
    for (const [k, s] of Object.entries(SPOT)) { const [x, z] = at(s.a, s.r); A(k, x, (s.h) * DH + (k === "promises" ? 3.6 : k === "people" ? 2 : 2.7), z); }
    if (!l) return this.flush(all);
    for (const p of l.pins) { const g = ease(this.grow.pins * 1.7 - p.day / TOP * .7); if (g <= 0) continue; const [x, y0, z] = way(p.day), y = y0 + this.gapAt(Math.ceil(p.day)), hot = this.hot === "pin:" + p.id, tall = (.62 + (hot ? .18 : 0)) * g, a = bend(p.day), ox = Math.sin(a) * .1, oz = Math.cos(a) * .1, k = (hot ? .2 : .135) * g; this.put(this.sticks, x + ox, y, z + oz, 1, tall, 1, "#fff"); this.put(this.pins, x + ox, y + tall, z + oz, k, k, k, p.state === 2 ? TRACK[p.track] : p.state === 1 ? shade(TRACK[p.track], .72) : shade(TRACK[p.track], .46)); A("pin:" + p.id, x + ox, y + tall + k + .05, z + oz); }
    // the team: each person stands on one disc for every 1:1 held
    const S = SPOT.people, [cx, cz] = at(S.a, S.r), n = l.people.length, rows = n > 24 ? 4 : n > 16 ? 3 : n > 8 ? 2 : 1, per = Math.ceil(n / rows), gap = Math.min(1.28, 7.4 / Math.max(1, per)), sz = Math.min(1, gap / 1.05), base = (S.h) * DH; const turn = S.a * .9, ca = Math.cos(turn), sa = Math.sin(turn);
    l.people.forEach((p, i) => { const g = ease(this.grow.people * 2 - i / Math.max(1, n)); const row = Math.floor(i / per), inRow = Math.min(per, n - row * per), lx = (i % per - (inRow - 1) / 2) * gap, lz = ((rows - 1) / 2 - row) * 1.35 - ((i % per - (inRow - 1) / 2) * gap) ** 2 * .05, x = cx + lx * ca + lz * sa, z = cz - lx * sa + lz * ca, hot = this.hot === "person:" + p.id, stack = 1 + Math.min(12, p.held); let y = base;
      for (let k = 0; k < stack; k++) { const t = ease(g * 2 - k / stack); if (t <= 0) break; this.put(this.discs, x, y + (1 - t) * .8, z, (.46 - k * .006) * sz * t, .075, (.46 - k * .006) * sz * t, k === 0 ? "#3f6fd8" : k % 2 ? "#ffffff" : "#dfe8ff"); y += .088; }
      const c = new Color().setHSL(p.hue / 360, .78, .64), s = sz * g * (hot ? 1.14 : 1); this.put(this.bodies, x, y, z, s, s, s, "#fff", turn); this.put(this.heads, x, y, z, s, s, s, c); this.put(this.rings, x, base + .06, z, .54 * sz * g, 1, .54 * sz * g, p.late ? TONES.bad : p.ok ? TONES.good : "#a9c1ff"); A("person:" + p.id, x, y + 1.2 * sz, z); });
    // numbers: a stack of discs up to where each one is, and a ring where it should be
    const K = SPOT.kpis, [kx, kz] = at(K.a, K.r), kn = l.kpis.length, kg = Math.min(1.3, 5.2 / Math.max(1, kn)), kt = K.a * .9, kc = Math.cos(kt), ks = Math.sin(kt), kb = K.h * DH, full = 2, lay = .1;
    l.kpis.forEach((p, i) => { const g = ease(this.grow.kpis * 2 - i / Math.max(1, kn)), lx = (i - (kn - 1) / 2) * kg, lz = (i % 2 ? .3 : -.3), x = kx + lx * kc + lz * ks, z = kz - lx * ks + lz * kc, R = Math.min(.46, kg * .4), hot = this.hot === "kpi:" + p.id, N = Math.round(Math.max(.08, Math.min(1.35, p.ratio)) * full / lay * g); for (let k = 0; k < N; k++) this.put(this.discs, x, kb + k * lay, z, R, lay * .84, R, k === N - 1 ? TONES[p.tone] : k > N - 5 ? mixed("#ffffff", TONES[p.tone], (k - N + 5) / 7) : k % 2 ? "#ffffff" : "#e3ebff"); if (p.tone !== "none") this.put(this.rings, x, kb + full, z, R * (hot ? 1.5 : 1.3), 1.4, R * (hot ? 1.5 : 1.3), "#ffffff"); A("kpi:" + p.id, x, kb + Math.max(full, N * lay) + .3, z); });
    // goals: small mountains of ten layers, filled as far as they are, with a flag to reach
    const G = SPOT.goals, gn = Math.min(6, l.goals.length); l.goals.slice(0, 6).forEach((p, i) => { const g = ease(this.grow.kpis * 1.6 - .3 - i * .08); if (g <= 0) return; const t = G.a * .95, lx = (i - (gn - 1) / 2) * Math.min(2.1, 5 / Math.max(1, gn)), x = at(G.a, G.r)[0] + lx * Math.cos(t), z = at(G.a, G.r)[1] - lx * Math.sin(t), y = G.h * DH, k = Math.min(1, 2.6 / Math.max(2, gn)); for (let q = 0; q < 12; q++) { const R = (.95 * (1 - q / 12) ** .8 + .08) * k * g; this.put(this.discs, x + Math.sin(q * .5 + i) * .05, y + q * .13 * g, z + Math.cos(q * .5 + i) * .05, R, .115, R, q + .5 <= p.p * 12 ? (q + 1.5 > p.p * 12 ? CORAL : "#ffffff") : "#3b67d0"); } const ty = y + 12 * .13 * g; this.put(this.sticks, x, ty, z, 1.2, .8, 1.2, "#fff"); this.put(this.flags, x, ty + .78, z, .5, .5, 1, p.p >= 1 ? TONES.good : CORAL, t); A("goal:" + p.id, x, ty + 1.05, z); });
    this.flush(all);
  }
  private flush(l: InstancedMesh[]) { for (const m of l) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  // Promises are lanterns on a string. Kept ones fly off.
  private float(dt: number) {
    const m = this.lamps, l = this.look; m.count = 0; if (!l) return this.flush([m]); const [cx, cz] = at(SPOT.promises.a, SPOT.promises.r), seen = new Set<string>();
    l.promises.forEach((p, i) => { seen.add(p.id); const t = this.lit.get(p.id) ?? 0, v = Math.min(1, t + dt * .9); this.lit.set(p.id, v); const a = i * 2.39996, r = .5 + Math.sqrt(i) * .82, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, hot = this.hot === "promise:" + p.id, y = .25 + (p.late ? .5 : 1.3 + (i * .618 % 1) * 2) * ease(v) + Math.sin(this.time * .7 + i * 2) * .09, k = (hot ? 1.15 : .95) * ease(v); this.put(m, x + Math.sin(this.time * .4 + i) * .05, y, z, k, k, k, p.late ? "#ff6a5e" : p.mine ? "#ffb27a" : "#9fc0ff"); this.anchors.set("promise:" + p.id, new Vector3(x, y + .7 * k, z)); });
    for (const [id, v] of this.lit) if (!seen.has(id)) { const t = v <= 1 ? 1.001 : v + dt * .35, i = [...id].reduce((a, c) => a + c.charCodeAt(0), 0); if (t > 2.6 || v < 1 && !this.look) { this.lit.delete(id); continue; } this.lit.set(id, t); const q = t - 1, k = Math.max(0, 1 - q * .55); this.put(m, cx + Math.sin(i + q * 2) * .8 + q * 1.5, 1.8 + q * q * 5 + q * 2, cz + Math.cos(i) * .8, k, k, k, "#ffd9a0"); }
    this.flush([m]);
  }
  private light(now: boolean) {
    const u = this.u, want = this.fixedHour ?? this.hour; if (!now && Math.abs(want - this.shown) < .004) return; if (now) this.shown = want; const l = light(this.shown), v = (c: Color, a: number[]) => c.setRGB(a[0], a[1], a[2], SRGBColorSpace); v(u.uTop.value, l.top); v(u.uMid.value, l.mid); v(u.uLow.value, l.low); v(u.uMist.value, l.mist); v(u.uSun.value, l.sun); v(u.uLit.value, l.lit); v(u.uAhead.value, l.ahead); v(u.uGround.value, l.ground); v(this.sun.color, l.sun); v(this.hemi.color, l.sky); v(this.hemi.groundColor, l.earth);
    const k = this.cloud, grey = (c: Color, to: number) => { const m = (c.r + c.g + c.b) / 3; c.lerp(this.tmp.setRGB(m * .86 * to, m * .98 * to, m * 1.16 * to), k * .72); }; grey(u.uTop.value, 1); grey(u.uMid.value, .92); grey(u.uLow.value, .8); grey(u.uMist.value, .86); u.uSun.value.multiplyScalar(1 - k * .85); this.sun.intensity = l.power * (1 - k * .55); this.hemi.intensity = l.fill * 1.5 * (1 + k * .25); u.uStars.value = l.stars * (1 - k); u.uGlow.value = .75 + l.stars * .6; const d = u.uDir.value.set(Math.sin(l.az) * Math.cos(l.el), Math.sin(l.el), Math.cos(l.az) * Math.cos(l.el)); this.sun.position.copy(d).multiplyScalar(45); this.dirty();
    // In the sky the sun stands behind the mountain, where it can be seen. The light itself comes from the front, so the face is lit.
    const a = Math.PI - l.az * .55, e = Math.min(.34, l.el * .5) ; d.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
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
    const go = (x: number, to: number, w: number) => { const n = x + (to - x) * (1 - Math.exp(-dt * w)); return Math.abs(to - n) < .002 ? to : n; }, was = [u.uDay.value, u.uBuild.value, ...u.uGap.value.toArray(), this.grow.people, this.grow.kpis, this.grow.pins].join();
    const B = u.uBuild.value; u.uBuild.value = B < this.want.build ? Math.min(this.want.build, B + dt * Math.max(14, Math.min(64, (this.want.build - B) * 1.6))) : go(B, this.want.build, 5); if (B > 20 || this.want.build < 20) u.uDay.value = go(u.uDay.value, this.want.day, this.want.day > u.uDay.value ? 1.9 : 4); u.uSeal.value = go(u.uSeal.value, this.want.seal, 3); const gv = u.uGap.value; gv.set(go(gv.x, this.want.gap[0], 4), go(gv.y, this.want.gap[1], 4), go(gv.z, this.want.gap[2], 4), 0);
    if (this.look && B > 50) for (const k of ["people", "kpis", "pins"] as const) this.grow[k] = Math.min(1, this.grow[k] + dt * .85);
    if (was !== [u.uDay.value, u.uBuild.value, ...gv.toArray(), this.grow.people, this.grow.kpis, this.grow.pins].join()) { busy += 1; this.place(); this.dirty(); }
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
    const r = Math.hypot(this.eye.x, this.eye.z), floor = (r < 24 ? Math.max(-4, height(this.eye.x, this.eye.z)) * DH : 0) + .55; if (this.eye.y < floor) this.eye.y = floor;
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
  private hidden(a: Vector3) { if (Math.hypot(a.x, a.z) < .5) return false; for (let i = 1; i < 14; i++) { const t = i / 16 * Math.min(1, 14 / this.eye.distanceTo(a)), x = a.x + (this.eye.x - a.x) * t, y = a.y + (this.eye.y - a.y) * t, z = a.z + (this.eye.z - a.z) * t; const h = height(x, z); if (h > 0 && h * DH + (this.u.uGap.value.x + this.u.uGap.value.y + this.u.uGap.value.z > .1 ? -9 : 0) > y + .05) return true; } return false; }
  // Too slow for this device: first fewer pixels, then no shadows, then the flat version takes over.
  private slow = 0;
  private watch(ms: number) { const f = this.frames; f.push(ms); if (f.length < 50) return; const mid = [...f].sort((a, b) => a - b)[25]; f.length = 0; if (this.still || document.visibilityState !== "visible") return; if (mid < 27) { this.slow = 0; return; } if (++this.slow < 2) return; this.slow = 0; if (this.tier === "high") { this.tier = "mid"; this.post = null; this.fit(); } else if (this.tier === "mid") { this.tier = "low"; this.r.shadowMap.enabled = false; this.sun.castShadow = false; this.scene.traverse(o => { const m = (o as Mesh).material as Material | undefined; if (m) m.needsUpdate = true; }); this.fit(); } else if (mid > 48) this.onSlow(); }
  get info() { return { tier: this.tier, tris: this.r.info.render.triangles, calls: this.r.info.render.calls, busy: !!this.raf }; }
  end() { this.dead = true; cancelAnimationFrame(this.raf); this.canvas.removeEventListener("webglcontextlost", this.lost); this.scene.traverse(o => { const m = o as Mesh; m.geometry?.dispose(); (m.material as Material | undefined)?.dispose?.(); }); this.post?.rt.dispose(); this.post?.a.dispose(); this.post?.b.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
const near = (x: number, to: number) => { while (x - to > Math.PI) x -= Math.PI * 2; while (to - x > Math.PI) x += Math.PI * 2; return x; };
const shade = (c: string, k: number) => new Color(c).lerp(new Color("#16307a"), 1 - k), mixed = (a: string, b: string, t: number) => new Color(a).lerp(new Color(b), Math.max(0, t));
const spots = new Map<number, [number, number, number]>(); const way = (d: number) => { let p = spots.get(d); if (!p) spots.set(d, p = ledge(d)); return p; };

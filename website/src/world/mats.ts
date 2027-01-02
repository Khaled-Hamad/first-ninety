// What things are made of: rock, snow, grass, water, air. All of it is worked out in code, so there are no picture files.
import { BufferAttribute, type BufferGeometry, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, type MeshLambertMaterialParameters, RedFormat, RepeatWrapping, RGBAFormat, type Texture } from "three";
import { CUTS, DH, LAKE, N, SIZE, maps } from "./terrain";

export type Uni = Record<string, { value: unknown }>;
/** One grainy picture that repeats, used for everything: height, its slope in two directions, and cracks. */
function grain() {
  const M = 256, F = new Float32Array(M * M), C = new Float32Array(M * M), h = (x: number, y: number, s: number) => { let k = Math.imul(x + s * 131, 374761393) + Math.imul(y + s * 17, 668265263) | 0; k = Math.imul(k ^ k >>> 13, 1274126177); return ((k ^ k >>> 16) >>> 0) / 4294967296; }, f = (t: number) => t * t * (3 - 2 * t);
  for (let o = 0, n = 4, a = .5; o < 6; o++, n *= 2, a *= .54) { const g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = h(i % n, i / n | 0, o + 1); for (let j = 0, p = 0; j < M; j++) { const v = j * n / M, y = v | 0, b = f(v - y), y1 = (y + 1) % n; for (let i = 0; i < M; i++, p++) { const u = i * n / M, x = u | 0, c = f(u - x), x1 = (x + 1) % n, e = (g[y * n + x] * (1 - c) + g[y * n + x1] * c) * (1 - b) + (g[y1 * n + x] * (1 - c) + g[y1 * n + x1] * c) * b; F[p] += (e - .5) * a; C[p] += (1 - Math.abs(e * 2 - 1)) ** 3 * a; } } }
  const d = new Uint8Array(M * M * 4), c = (v: number) => Math.max(0, Math.min(255, v * 255)); for (let j = 0, p = 0; j < M; j++) for (let i = 0; i < M; i++, p++) { const l = j * M + (i + M - 1) % M, r = j * M + (i + 1) % M, u = ((j + M - 1) % M) * M + i, w = ((j + 1) % M) * M + i; d[p * 4] = c(F[p] * 1.35 + .5); d[p * 4 + 1] = c((F[r] - F[l]) * 2.6 + .5); d[p * 4 + 2] = c((F[w] - F[u]) * 2.6 + .5); d[p * 4 + 3] = c(C[p] * .9); }
  const t = new DataTexture(d, M, M, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function textures(aniso: number): { tN: { value: Texture }; tMap: { value: Texture }; tDeep: { value: Texture } } {
  const m = maps(), face = new DataTexture(m.face, N, N, RGBAFormat), deep = new DataTexture(m.deep, N, N, RedFormat), g = grain(); deep.unpackAlignment = 1; for (const t of [face, deep]) { t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; } g.anisotropy = face.anisotropy = aniso; return { tN: { value: g }, tMap: { value: face }, tDeep: { value: deep } };
}
/** Air between you and a thing: the further and the lower, the more of it, and brighter towards the sun. */
export const AIR = /* glsl */`
  uniform vec3 uTop, uMid, uLow, uMist, uSun, uDir; uniform float uFog, uBuild, uTime, uCloud; uniform sampler2D tN;
  vec3 skyAt(vec3 d){ float y = d.y; vec3 c = mix(uLow, uMid, smoothstep(-.01, .2, y)); c = mix(c, uTop, smoothstep(.14, .7, y)); float s = max(0., dot(d, uDir)); return c + uSun * (pow(s, 48.) * .22 + pow(s, 7.) * (.03 + .12 * clamp(uSun.r - uSun.b, 0., 1.))) * (1. - uCloud * .8); }
  vec3 air(vec3 c, vec3 w){ vec3 v = w - cameraPosition; float d = length(v), h = mix(length(v.xz), d, .25), low = exp(-max(0., w.y + .4) * .42), f = 1. - exp(-h * (.0032 + uFog * .012) - max(0., h - 16.) * low * (.0052 + uFog * .03)); vec3 a = mix(uMist, uLow, .2) + uSun * pow(max(0., dot(v / d, uDir)), 5.) * (.03 + .2 * clamp(uSun.r - uSun.b, 0., 1.));
    float hide = smoothstep(uBuild - 6., uBuild + 16., w.y * ${(1 / DH).toFixed(3)} + (texture2D(tN, w.xz * .03 + uTime * .004).r - .5) * 26.) * (1. - smoothstep(102., 110., uBuild)); return mix(mix(c, a, clamp(f, 0., .93)), a, hide * .96); }`;
const ROCK = /* glsl */`
  vec4 tri(vec3 p, vec3 n){ vec3 b = pow(abs(n), vec3(4.)); b /= b.x + b.y + b.z; return texture2D(tN, p.zy) * b.x + texture2D(tN, p.xz) * b.y + texture2D(tN, p.xy) * b.z; }
  vec3 bump(vec3 p, vec3 n, float k){ vec3 b = pow(abs(n), vec3(4.)); b /= b.x + b.y + b.z; vec2 x = texture2D(tN, p.zy).gb - .5, y = texture2D(tN, p.xz).gb - .5, z = texture2D(tN, p.xy).gb - .5; return normalize(n - k * (vec3(0., x.y, x.x) * b.x + vec3(y.x, 0., y.y) * b.y + vec3(z.x, z.y, 0.) * b.z)); }`;
export const geo = (pos: Float32Array, idx: Uint32Array, g: BufferGeometry) => { g.setAttribute("position", new BufferAttribute(pos, 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(new BufferAttribute(idx, 1)); return g; };

/** The ground. far: a mountain on the horizon, which is the same rock from another side. */
export function land(u: Uni, far = false) {
  const m = new MeshLambertMaterial({ color: "#fff" });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW, vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position; vW = (modelMatrix * vec4(position, 1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW, vP; uniform sampler2D tMap; uniform float uDay, uSeal, uPulse, uGlow, uLine${far ? ", uOn" : ""}; uniform vec2 uBand; uniform vec3 uShade; uniform mat3 normalMatrix; ${far ? "uniform mat3 uTurn;" : ""}\n${AIR}\n${ROCK}`)
      .replace("#include <normal_fragment_maps>", /* glsl */`
        vec4 g = texture2D(tMap, vP.xz / ${SIZE.toFixed(1)} + .5); vec3 n0; n0.xz = (g.rg - .5) * 2.; n0.y = sqrt(max(.01, 1. - dot(n0.xz, n0.xz))); n0 = normalize(n0);
        float H = vP.y * ${(1 / DH).toFixed(4)}, steep = 1. - n0.y; vec4 big = texture2D(tN, vP.xz * .045), a1 = tri(vP * .21, n0), a2 = tri(vP * .9, n0);
        vec3 n1 = bump(vP * .21, n0, .55 + steep * .9); n1 = bump(vP * .9, n1, .4 + steep * .5); ${far ? "" : "float near = 1. - smoothstep(4., 15., length(vW - cameraPosition)); vec4 a3 = tri(vP * 3.7, n0); float close = 1. - smoothstep(1.5, 5., length(vW - cameraPosition)); vec4 a4 = tri(vP * 15., n0); n1 = bump(vP * 3.7, n1, .55 * near); n1 = bump(vP * 15., n1, .6 * close);"}
        float L = H + (big.r - .5) * 9. + (a1.r - .5) * 5.;
        // rock lies bare where it is steep, and in bands
        float bare = smoothstep(.2, .36, steep + (a1.r - .5) * .26 + (a2.r - .5) * .12), band = texture2D(tN, vec2(vP.y * .5 + a1.r * .22 + big.r * .5, .37)).r;
        vec3 rock = mix(vec3(.15, .145, .142), vec3(.37, .345, .315), clamp(band * .75 + a2.r * .6 - .15, 0., 1.)); rock = mix(rock, vec3(.3, .215, .155), smoothstep(.5, .72, big.r + (a1.r - .5) * .4) * .6); rock *= .55 + .6 * a1.r + (a2.r - .5) * .7; rock *= 1. - .5 * smoothstep(.45, .8, a2.a);
        vec3 scree = mix(vec3(.25, .235, .215), vec3(.4, .375, .34), a2.r) * (.8 + (a1.r - .5) * .6);
        vec3 grass = mix(vec3(.055, .095, .028), vec3(.16, .185, .06), a1.r * .7 + a2.r * .3); grass = mix(grass, vec3(.24, .2, .085), smoothstep(.45, .68, big.r + (a2.r - .5) * .35) * .55); ${far ? "" : "grass *= mix(1., .55 + a3.r * .95, near) * mix(1., .35 + a4.r * 1.3, close);"}
        float green = 1. - smoothstep(40., 66., L); vec3 soft = mix(scree, grass, green * smoothstep(.1, .4, a1.r + .2 - steep * .5)); soft = mix(soft, scree * .85, smoothstep(.5, .75, g.a) * .7 * (1. - bare));
        vec3 base = mix(soft, rock, bare); base = mix(base, vec3(.3, .275, .22) * (.75 + a2.r * .5), (1. - smoothstep(-3.2, -1.6, H + (a1.r - .5) * 2.)) * (1. - bare)); base *= mix(1., .5, 1. - smoothstep(${(LAKE / DH).toFixed(2)}, ${(LAKE / DH + .9).toFixed(2)}, H));
        // the snow line: everything above today is still under snow
        float line = ${far ? "uOn" : "uDay"}, over = H - line, melt = smoothstep(-.6, 2.4, over + (a1.r - .5) * 4.5 * min(1., line)), hold = 1. - smoothstep(.36, .56, steep + (a2.r - .5) * .3 - (1. - smoothstep(60., 95., H)) * .05 - .03); float patchy = smoothstep(.5, .8, g.a * .6 + (1. - g.b) * .7 + (a1.r - .5) * .6) * smoothstep(-26., -2., over) * .8 * step(4., line);
        float snow = clamp(melt * mix(.16, 1., hold) + patchy * hold * (1. - melt), 0., 1.) * step(${(LAKE / DH).toFixed(2)}, H); snow = smoothstep(.28, .62, snow + (a2.r - .5) * .22);
        vec3 white = mix(vec3(.5, .6, .76), vec3(.76, .78, .81), smoothstep(.25, .85, g.b + (a1.r - .5) * .5 + (a2.r - .5) * .2)); vec3 ns = normalize(mix(n0, n1, .6)); n1 = normalize(mix(n1, ns, snow)); base = mix(base, white, snow);
        base *= mix(.42, 1.06, g.b) ; diffuseColor.rgb = mix(base, base * uShade, uSeal);
        normal = normalize(normalMatrix * n1);`)
      .replace("#include <emissivemap_fragment>", far ? "" : /* glsl */`
        { float w = fwidth(H) + .02, d = abs(H - uDay), on = step(.5, uDay) * (1. - uSeal);
          totalEmissiveRadiance += vec3(1., .36, .17) * ((1. - smoothstep(.1, .1 + w * 1.6, d)) * 1.5 + exp(-d * .75) * .2) * on * uGlow;
          float q = H / 2.5, wq = fwidth(q) + .004, iso = 1. - smoothstep(wq * .55, wq * 1.7, min(fract(q), 1. - fract(q))); totalEmissiveRadiance += vec3(.72, .84, 1.) * iso * uSeal * .85 * clamp(.34 / wq, .0, 1.) * smoothstep(-2., 4., H);
          float cut = min(abs(H - ${CUTS[0]}.), min(abs(H - ${CUTS[1]}.), abs(H - ${CUTS[2]}.))); totalEmissiveRadiance += vec3(1.) * (1. - smoothstep(.07, .07 + w * 1.5, cut)) * uLine * .75;
          float inb = step(uBand.x, H) * step(H, uBand.y); totalEmissiveRadiance += diffuseColor.rgb * inb * step(-1., uBand.x) * .42; diffuseColor.rgb *= mix(1., mix(.42, 1.15, inb), step(-1., uBand.x));
          totalEmissiveRadiance += vec3(1., .6, .36) * exp(-pow((H - uPulse) * .3, 2.)) * .8; }`)
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n gl_FragColor.rgb = air(gl_FragColor.rgb, vW);");
    if (far) s.fragmentShader = s.fragmentShader.replace("normal = normalize(normalMatrix * n1);", "normal = normalize(mat3(viewMatrix) * (uTurn * n1));");
    else s.fragmentShader = s.fragmentShader.replace("uniform mat3 normalMatrix;", "").replace("normal = normalize(normalMatrix * n1);", "normal = normalize(mat3(viewMatrix) * n1);");
    s.fragmentShader = s.fragmentShader.replace("uniform mat3 normalMatrix;", ""); };
  m.customProgramCacheKey = () => far ? "far" : "land"; return m;
}
/** Anything else that stands in the landscape. stone: rocky surface. snowy: white on top while it is above the snow line. cloth: moves in the wind. */
export function plain(u: Uni, o: { stone?: boolean; snowy?: boolean; wind?: number; both?: boolean; cloth?: boolean; parts?: boolean; melt?: boolean } = {}, p: MeshLambertMaterialParameters = {}) {
  const m = new MeshLambertMaterial({ color: "#fff", ...(o.both ? { side: DoubleSide } : {}), ...p });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vW, vN0; uniform float uTime, uDay; ${o.parts ? "attribute vec4 part; varying vec4 vPart;" : ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>
        mat4 M = modelMatrix;\n#ifdef USE_INSTANCING\n M = modelMatrix * instanceMatrix;\n#endif\n
        ${o.cloth ? "transformed.z += sin(position.x * 5. - uTime * 3.4) * .1 * position.x; transformed.y += sin(position.x * 4. - uTime * 2.6) * .03 * position.x;" : ""} vec3 w0 = (M * vec4(transformed, 1.)).xyz;
        ${o.wind ? `{ float k = position.y * position.y * ${o.wind.toFixed(3)}; transformed.x += sin(uTime * 1.3 + w0.x * 1.7 + w0.z) * k; transformed.z += cos(uTime * 1.1 + w0.z * 1.9) * k * .6; }` : ""} ${o.melt ? "transformed *= smoothstep(.2, 1., uDay);" : ""}
        vW = (M * vec4(transformed, 1.)).xyz; vN0 = normalize(mat3(M) * objectNormal); ${o.parts ? "vPart = part;" : ""}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW, vN0; uniform float uDay; ${o.parts ? "varying vec4 vPart;" : ""}\n${AIR}\n${ROCK}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 nw = normalize(vN0); ${o.parts ? "if (vPart.a > .5) diffuseColor.rgb = vPart.rgb; else diffuseColor.rgb *= vPart.r;" : ""} ${o.stone ? "vec4 s1 = tri(vW * 1.3, nw), s2 = tri(vW * 5., nw); diffuseColor.rgb *= (.45 + s1.r * .7 + (s2.r - .5) * .8) * (1. - .4 * smoothstep(.45, .8, s2.a));" : ""}
        ${o.snowy ? "float sn = smoothstep(-1., 3., vW.y * " + (1 / DH).toFixed(3) + " - uDay) * smoothstep(-.1, .5, nw.y + (texture2D(tN, vW.xz * 1.7 + vW.y).r - .5) * .9); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .76, .82), sn);" : ""}`)
      .replace("#include <normal_fragment_maps>", o.stone ? "normal = normalize(mat3(viewMatrix) * bump(vW * 5., bump(vW * 1.3, nw, .7), .7));" : o.parts ? "normal = normalize(mat3(viewMatrix) * bump(vW * 3.1, bump(vW * 1.1, nw, .8), .45)); diffuseColor.rgb *= .78 + .42 * tri(vW * 3.1, nw).r;" : o.melt ? "normal = normalize(mat3(viewMatrix) * vec3(.0, 1., .12));" : o.cloth ? "normal = normalize(normal + (texture2D(tN, vW.xy * .6 + uTime * .1).gbr - .5) * .3);" : "")
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n gl_FragColor.rgb = air(gl_FragColor.rgb, vW);"); };
  m.customProgramCacheKey = () => "p" + JSON.stringify(o); return m;
}
export const WATER = {
  vertex: /* glsl */`uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; vU = textureMatrix * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
  fragment: (mirror: boolean) => /* glsl */`varying vec4 vU; varying vec3 vW; uniform sampler2D tDiffuse, tDeep; uniform float uSeal; uniform vec3 uShade;\n${AIR}
    void main(){ vec3 v = vW - cameraPosition; float d = length(v); v /= d; float t = uTime * .012, calm = smoothstep(.25, .7, texture2D(tN, vW.xz * .012 + t * .2).r);
      vec2 r = (texture2D(tN, vW.xz * .16 + vec2(t, t * .7)).gb + texture2D(tN, vW.xz * .41 - vec2(t * 1.3, -t)).gb - 1.) + (texture2D(tN, vW.xz * 1.3 + vec2(-t, t * 2.)).gb - .5) * .6 * (1. - smoothstep(8., 40., d)); r *= mix(.35, 1., calm);
      vec3 n = normalize(vec3(r.x * .2, 1., r.y * .2)); float cosv = max(.0, dot(-v, n)), fr = .03 + .97 * pow(1. - cosv, 4.2); vec3 q = reflect(v, n); q.y = abs(q.y);
      vec3 sky = skyAt(q), ref = ${mirror ? "texture2DProj(tDiffuse, vU + vec4(r * .22 * vU.w * min(1., 6. / d), 0., 0.)).rgb" : "sky"};
      vec2 uv = vW.xz / ${SIZE.toFixed(1)} + .5; float deep = all(lessThan(abs(uv - .5), vec2(.498))) ? texture2D(tDeep, uv).r : 1.; float lum = dot(mix(uMid, uSun, .4), vec3(.33)); vec3 body = mix(vec3(.1, .2, .17), vec3(.012, .05, .075), smoothstep(0., .5, deep)) * (.25 + lum * 1.3) * (1. - uCloud * .3);
      vec3 c = mix(body, ref, clamp(fr * 1.05 + .05, 0., 1.)); c += uSun * pow(max(0., dot(q, uDir)), 700.) * 1.1 * (1. - uCloud); c = mix(c, vec3(.8) * lum, (1. - smoothstep(.0, .022, deep + (r.x + r.y) * .012)) * .35); c = mix(c, c * uShade, uSeal);
      float f = smoothstep(40., 170., d); gl_FragColor = vec4(mix(air(c, vW), mix(uMist, uLow, .35), f), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` };
export const SKY = /* glsl */`varying vec3 vD; uniform float uStars;\n${AIR}
  float puff(vec2 p){ return texture2D(tN, p * .052).r * .62 + texture2D(tN, p * .17 + uTime * .0006).r * .28 + texture2D(tN, p * .53).r * .12; }
  void main(){ vec3 d = normalize(vD); vec3 c = skyAt(d); float s = max(0., dot(d, uDir)); c += uSun * (smoothstep(.99978, .99986, s) * 4. + pow(s, 1400.) * .55 + pow(s, 160.) * .28) * (1. - uCloud) * smoothstep(-.03, .03, d.y);
    c += vec3(.5, .6, 1.) * uStars * .05 * smoothstep(.45, .75, texture2D(tN, d.xz * .5 + d.y * .3).r) * smoothstep(.1, .5, d.y);
    if (d.y > .0) { vec2 p = d.xz / (d.y + .16) * 2.6 + uTime * .0035; float cover = mix(.6, .3, uCloud), n = puff(p), k = smoothstep(cover, cover + .17, n), l = puff(p + uDir.xz * .55), lit = clamp(.62 + (n - l) * 3.4 - (n - cover) * 1.5, 0., 1.); vec3 dark = mix(uMid, uLow, .45) * .82, bright = mix(uLow, vec3(1.), .35) * (.55 + .45 * length(uSun)) + uSun * (.18 + pow(s, 5.) * .5); c = mix(c, mix(dark, bright, lit * (1. - uCloud * .45)), k * .92 * smoothstep(.03, .2, d.y)); 
      float ci = smoothstep(.5, .85, texture2D(tN, p * vec2(.03, .11) + .3).r) * .28 * (1. - uCloud); c = mix(c, bright, ci * smoothstep(.1, .4, d.y)); }
    c = mix(mix(uMist, uLow, .35), c, smoothstep(-.02, .05, d.y)); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/* The stage of the yellow thread: renderer, one sun with one shadow map, ground that fades into the page, door, two sacks, thread, camera.
   Everything on it is a sum of ONE number k (0..1), so it runs forwards and backwards. It draws only when something changes.
   The places: 0 the closed door, OUT the flower is out, .50 the open mouth of the second sack, POUR the slices, .93 rest.

   const stage = await createStage(canvas, { base: './', room: () => ({ top, bottom }) });   room: the free strip in pixels between the words and the buttons of an upright first screen
   await stage.warm();  await stage.more();    more: the loose slices, they may come later
   stage.grab(x, y) / stage.letGo()     the visitor holds the needle: it stays under this point of the canvas and the thread runs tight to it
   stage.go(k)            wish for a place in the story; the picture glides there
   stage.jump(k)          be there at once
   stage.pour = (p, dt, k) => {}   the loose slices (pour.js sets it). p runs 0..1 between stage.pourAt.start and .end (k), dt in seconds since the last picture. Called for every new picture, also backwards and while p rests at 0 or 1.
   stage.pourAt = { start, end, mouth, mouthRadius, mouthY, from, group, light }   everything the slices need; add their meshes to .group */
import * as T from 'three';
import { sackShapes, createSack, patch } from './sack.js';
import { createThread } from './thread.js';
import { createTray } from './tray.js';

export const PAGE = 0xF1F2F0, OUT = .36;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }, part = (k, a, b) => clamp((k - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t;

/* a calm curve through [place, ...numbers]: no overshoot, no corners */
function track(keys) {
  const n = keys.length, d = keys[0].length - 1, m = keys.map(() => new Float64Array(d)); const h = i => keys[i + 1][0] - keys[i][0], s = (i, j) => (keys[i + 1][j + 1] - keys[i][j + 1]) / h(i);
  for (let j = 0; j < d; j++) for (let i = 1; i < n - 1; i++) { const a = s(i - 1, j), b = s(i, j); if (a * b > 0) { const w1 = 2 * h(i) + h(i - 1), w2 = h(i) + 2 * h(i - 1); m[i][j] = (w1 + w2) / (w1 / a + w2 / b) } }
  const out = new Float64Array(d);
  return k => { let i = 0; while (i < n - 2 && k > keys[i + 1][0]) i++; const H = h(i), t = clamp((k - keys[i][0]) / H), t2 = t * t, t3 = t2 * t; for (let j = 0; j < d; j++) out[j] = (2 * t3 - 3 * t2 + 1) * keys[i][j + 1] + (t3 - 2 * t2 + t) * H * m[i][j] + (3 * t2 - 2 * t3) * keys[i + 1][j + 1] + (t3 - t2) * H * m[i + 1][j]; return out };
}

/* stage.bin: see make.py */
async function load(url) {
  const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); let b = new Uint8Array(await r.arrayBuffer());
  if (b[0] === 31 && b[1] === 139) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = b[0] | b[1] << 8 | b[2] << 16, head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), o = 4 + n;
  for (const p of Object.values(head.parts)) {
    let a; if (p.t[1] === '1') { a = p.t === 'i1' ? new Int8Array(p.n) : new Uint8Array(p.n); a.set(new a.constructor(b.buffer, b.byteOffset + o + p.at, p.n)) }
    else { a = p.t === 'u2' ? new Uint16Array(p.n) : new Int16Array(p.n); const q = o + p.at; for (let i = 0; i < p.n; i++) a[i] = b[q + i] | b[q + p.n + i] << 8 }
    if (p.row) for (let i = p.row; i < p.n; i++) a[i] += a[i - p.row];
    if (p.s) { const f = new Float32Array(p.n), k = 1 / p.s; for (let i = 0; i < p.n; i++) f[i] = a[i] * k; a = f } p.a = a;
  } return head;
}
const picture = async (url, o) => { const r = await fetch(url), t = new T.Texture(await createImageBitmap(await r.blob(), { imageOrientation: o.flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; if (o.color) t.colorSpace = T.SRGBColorSpace; if (o.repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = o.sharp || 4; t.needsUpdate = true; return t };

const POUR = { start: .475, end: .870 };
const B = new T.Vector3(-4.3, 0, 1.3), YAW = 3.4, PIN = Math.atan2(.80, .60); // second sack; side on which the thread climbs it

/* camera: place, eye x y z, look-at x y z, opening angle */
const WIDE = [
  [0, -.30, 1.42, 4.62, -.66, .60, 0, 26], [.05, -.32, 1.38, 4.46, -.62, .60, 0, 26], [.20, -.66, .98, 2.55, -.10, .43, .45, 30], [.33, -.46, .46, 2.30, -.02, .20, .72, 32],
  [.41, -.36, .19, 1.56, -1.80, .08, 1.30, 40], [.455, -1.50, .42, 1.86, -3.05, .22, 1.36, 40], [.505, -2.46, 1.34, 2.74, -4.36, .76, 1.36, 37], [.58, -2.86, 1.50, 2.66, -4.46, 1.05, 1.42, 43],
  [.68, -2.96, 1.60, 2.80, -4.48, 1.05, 1.40, 42], [.79, -3.02, 1.62, 3.70, -4.62, .90, 1.34, 34], [.90, -3.06, 1.33, 4.78, -4.84, .62, 1.30, 26], [1, -3.04, 1.29, 4.86, -4.86, .62, 1.30, 26]];
const TALL = [
  [0, .10, 1.72, 5.70, .03, .83, 0, 31], [.05, .08, 1.66, 5.5, .03, .82, 0, 31], [.20, -.42, .98, 2.95, -.06, .43, .45, 33], [.33, -.25, .60, 2.85, .0, .20, .80, 35],
  [.41, -.30, .40, 1.84, -1.90, .10, 1.50, 50], [.455, -1.30, .66, 2.25, -3.30, .24, 1.38, 50], [.505, -2.26, 1.56, 3.56, -4.36, .92, 1.36, 45], [.58, -2.62, 1.72, 3.90, -4.42, 1.46, 1.42, 49],
  [.68, -2.72, 1.78, 4.10, -4.42, 1.50, 1.40, 48], [.79, -2.96, 1.82, 4.95, -4.38, 1.34, 1.36, 42], [.90, -3.35, 1.72, 6.05, -4.36, .96, 1.30, 31], [1, -3.33, 1.70, 6.15, -4.36, .96, 1.30, 31]];
/* sun: place, direction x y z, warmth 0..1 */
const SUN = [[0, -.88, .52, .44, 1], [.32, -.86, .50, .44, 1], [.42, -.62, .42, .66, 1], [.50, -.50, .46, .70, 1], [.66, -.56, .54, .62, .9], [.80, -.66, .58, .54, .85], [.90, -.78, .53, .60, 1], [1, -.78, .54, .64, 1]];
/* the square the shadow map looks at: place, middle x y z, half size */
const SHADE = [[0, .1, .75, 0, 1.85], [.10, .05, .65, .1, 1.7], [.22, 0, .46, .45, 1.3], [.34, .05, .28, .85, 1.25], [.372, -2.2, .35, 1.2, 2.85], [.42, -2.6, .35, 1.35, 2.4], [.47, -3.4, .42, 1.42, 1.9], [.52, -4.2, .85, 1.35, 1.6], [.60, -4.25, .95, 1.30, 1.6], [.86, -4.25, .90, 1.30, 1.6], [1, -4.2, .62, 1.3, 1.45]];
/* where the needle is held while the page scrolls, as a place on the screen (-1..1) */
const HOLDW = [[0, -.22, -.90], [.05, -.22, -.90], [.13, -.46, -.72], [.24, -.56, -.60], [.36, -.62, -.62], [1, -.62, -.62]], HOLDT = [[0, -.50, -.66], [.05, -.50, -.66], [.14, -.56, -.70], [.36, -.54, -.62], [1, -.54, -.62]];

export async function createStage(canvas, { base = './', fine = Math.min(innerWidth, innerHeight) > 600, ratio = fine ? 1.75 : 1.5, onframe = null, room = null } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setClearColor(PAGE, 1); renderer.toneMapping = T.NoToneMapping; renderer.info.autoReset = false;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const aniso = Math.min(fine ? 8 : 4, renderer.capabilities.getMaxAnisotropy()), u = n => new URL(base + n, document.baseURI).href;
  const [data, jute, juteN, heapT, wood, floorT] = await Promise.all([load(u('stage.bin')), picture(u(fine ? 'jute.webp' : 'jute-s.webp'), { color: 1, repeat: 1, sharp: aniso }), picture(u(fine ? 'jute-n.webp' : 'jute-n-s.webp'), { repeat: 1, sharp: aniso }), picture(u(fine ? 'heap.webp' : 'heap-s.webp'), { color: 1, sharp: aniso }), picture(u('wood.webp'), { repeat: 1, sharp: aniso }), picture(u('floor.webp'), { repeat: 1, sharp: aniso })]);
  const P = data.parts, scene = new T.Scene, camera = new T.PerspectiveCamera(28, 1, .03, 30);

  /* ---------- light ---------- */
  const sun = { dir: new T.Vector3(-1, 1, 1).normalize(), lit: new T.Color, light: new T.DirectionalLight(0xffffff, 2.75), warm: 1 }, L = sun.light, sky = new T.HemisphereLight(0xf2f5ff, 0xf3e6d2, 1.22);
  L.castShadow = true; L.shadow.mapSize.set(fine ? 2048 : 1024, fine ? 2048 : 1024); L.shadow.radius = fine ? 2.4 : 1.6; L.shadow.camera.near = .1; L.shadow.camera.far = 14; scene.add(L, L.target, sky);

  /* ---------- ground: the colour of the page, darkened by shadow and by what stands on it ---------- */
  const ao = (p) => { const t = new T.DataTexture(p.a, p.shape[1], p.shape[0], T.RedFormat); t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t };
  const gu = T.UniformsUtils.merge([T.UniformsLib.lights, { page: { value: new T.Color(PAGE) }, floorT: { value: null }, aoA: { value: null }, aoB: { value: null }, boxA: { value: new T.Vector4(...data.floorA) }, boxB: { value: new T.Vector4(...data.floorB) }, atB: { value: new T.Vector3(B.x, B.z, YAW) }, eye: { value: new T.Vector3 }, uHalf: { value: 1 }, uSoft: { value: 1 }, uSun: { value: sun.dir }, uDoors: { value: new T.Vector2(-.93, 1.41) } }]); gu.uSun.value = sun.dir;
  gu.floorT.value = floorT; gu.aoA.value = ao(P.floorA); gu.aoB.value = ao(P.floorB);
  const paleStuff = wall => new T.ShaderMaterial({ lights: true, uniforms: gu, defines: { WALL: wall, TAPS: fine ? 16 : 9 }, side: T.DoubleSide,
    vertexShader: `#include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 vW; void main(){ vec3 transformed = position; vec4 worldPosition = modelMatrix * vec4(position, 1.); vec4 mvPosition = viewMatrix * worldPosition; vW = worldPosition.xyz;
      #undef HAS_NORMAL
      #include <shadowmap_vertex>
      gl_Position = projectionMatrix * mvPosition; }`,
    fragmentShader: `#include <common>
      #include <bsdfs>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      uniform vec3 page, atB, eye, uSun; uniform float uHalf, uSoft; uniform vec2 uDoors; uniform sampler2D floorT, aoA, aoB; uniform vec4 boxA, boxB; varying vec3 vW;
      float box(vec2 q){ vec2 e = smoothstep(vec2(0.), vec2(.06), q) * smoothstep(vec2(1.), vec2(.94), q); return e.x * e.y; }
      // the shadow gets softer the farther it falls from the thing that throws it
      float softShadow(float wide){ vec4 c = vDirectionalShadowCoord[0]; vec3 p = c.xyz / c.w; p.z += directionalLightShadows[0].shadowBias; if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. || p.z > 1.) return 1.;
        float r = max(wide / (2. * uHalf), 1.3 / directionalLightShadows[0].shadowMapSize.x), phi = interleavedGradientNoise(gl_FragCoord.xy) * PI2, s = 0.; ${Array.from({ length: fine ? 16 : 9 }, (_, i) => `s += texture(directionalShadowMap[0], vec3(p.xy + vogelDiskSample(${i}, TAPS, phi) * r, p.z));`).join(' ')} 
        vec2 e = smoothstep(vec2(0.), vec2(.05), p.xy) * smoothstep(vec2(1.), vec2(.95), p.xy); return mix(1., s / float(TAPS), e.x * e.y); }
      void main(){
      #if WALL > 0
        // a lime wall in the colour of the page: near the things it has light, shadow and a foot, farther away it is simply the page
        #if WALL == 1
          float fade = smoothstep(1.7, .25, max(uDoors.x - vW.x, vW.x - uDoors.y)) * smoothstep(3.6, 2.4, vW.y), side = max(uDoors.x - vW.x, vW.x - uDoors.y), wide = .02; vec2 tq = vW.xy;
        #else
          float fade = smoothstep(2.1, .9, abs(vW.x - atB.x - .35)) * smoothstep(2.3, 1.3, vW.y), side = 9., wide = .055; vec2 tq = vW.xy + 7.;
        #endif
        float t = texture2D(floorT, tq * .43).r * .6 + texture2D(floorT, tq.yx * .9 + .3).r * .4, a = 1. - .42 * exp(-vW.y / .10) - .16 * exp(-vW.y / .5) - .30 * exp(-max(side, 0.) / .07);
        float lit = softShadow(wide); vec3 k = mix(vec3(.50, .515, .56) * mix(.6, 1., a), vec3(1., .975, .925) * mix(.80, 1., a), lit) * ((t / .955 - 1.) * 1.6 + 1.);
        gl_FragColor = vec4(page * mix(vec3(1.), min(vec3(1.), k), fade), 1.);
      #else
        float d = distance(vW.xz, eye.xz), close = smoothstep(3.2, .5, d);                       // far away the ground is simply the page
        vec2 qa = (vW.xz - boxA.xy) / boxA.zw; float a = mix(1., texture2D(aoA, qa).r, box(qa));
        vec2 r = vW.xz - atB.xy; float c = cos(atB.z), s = sin(atB.z); vec2 o = vec2(c * r.x - s * r.y, s * r.x + c * r.y); vec2 qb = (o - boxB.xy) / boxB.zw; a *= mix(1., texture2D(aoB, qb).r, box(qb));
        float t = texture2D(floorT, vW.xz * .62).r * .5 + texture2D(floorT, vW.zx * .23 + .4).r * .5; float fineT = texture2D(floorT, vW.xz * 2.9).r;
        float grain = mix(1., (t / .955 - 1.) * 1.1 + 1., smoothstep(7., 1.5, d)); grain *= mix(1., (fineT / .955 - 1.) * 2.2 + 1., close);
        a *= 1. - .5 * smoothstep(uDoors.x - .2, uDoors.x, vW.x) * smoothstep(uDoors.y + .2, uDoors.y, vW.x) * exp(-max(0., vW.z + .58) / .07);
        a *= 1. - .30 * smoothstep(1.9, .8, abs(vW.x - atB.x - .35)) * exp(-abs(vW.z - .15) / .09);
        float away = min(max(0., distance(vW.xz, vec2(0.)) - .40), max(0., distance(vW.xz, atB.xy) - .36));
        float lit = softShadow(.004 + .042 * uSoft * away); float close2 = smoothstep(4.2, .6, d); vec3 warm = mix(vec3(1.), vec3(1.0, .960, .880), close2);
        vec3 shade = mix(vec3(.40, .415, .465), vec3(.56, .575, .615), smoothstep(.1, 1.9, away));     // open sky fills the shadow: cool, and lighter farther out
        vec3 k = mix(shade * mix(.40, 1., a * a), warm * mix(.72, 1., a), lit);
        gl_FragColor = vec4(page * min(vec3(1.), k * grain), 1.);
      #endif
        #include <colorspace_fragment>
      }` });
  const ground = new T.Mesh(new T.PlaneGeometry(50, 50).rotateX(-Math.PI / 2), paleStuff(0)); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = -1;
  scene.add(ground);
  const wallA = new T.Mesh(new T.PlaneGeometry(1, 1), paleStuff(1)), wallB = new T.Mesh(new T.PlaneGeometry(4.4, 2.5).translate(B.x + .35, 1.25, .15), paleStuff(2)); for (const w of [wallA, wallB]) { w.receiveShadow = true; w.frustumCulled = false; scene.add(w) }

  /* ---------- the closed door ---------- */
  const dg = new T.BufferGeometry, col = new Float32Array(P.doorC.n / 4 * 3), dao = new Float32Array(P.doorC.n / 4), nn = new Float32Array(P.doorN.n); for (let i = 0; i < dao.length; i++) { for (let x = 0; x < 3; x++) { col[i * 3 + x] = P.doorC.a[i * 4 + x] / 255; nn[i * 3 + x] = P.doorN.a[i * 3 + x] / 127 } dao[i] = P.doorC.a[i * 4 + 3] / 255 }
  dg.setAttribute('position', new T.BufferAttribute(P.door.a, 3)); dg.setAttribute('normal', new T.BufferAttribute(nn, 3)); dg.setAttribute('uv', new T.BufferAttribute(P.doorUV.a, 2)); dg.setAttribute('color', new T.BufferAttribute(col, 3)); dg.setAttribute('aoD', new T.BufferAttribute(dao, 1)); dg.setIndex(new T.BufferAttribute(new Uint16Array(P.doorI.a), 1));
  const door = new T.Mesh(dg, patch(new T.MeshLambertMaterial({ vertexColors: true, map: wood, shadowSide: T.DoubleSide }), 'door', {}, { top: 'attribute float aoD; varying float vA;', begin_vertex: '#same\nvA = aoD;' }, {
    top: 'varying float vA;', map_fragment: 'vec4 g = texture2D(map, vMapUv); float paint = clamp((g.r / .80 - 1.) * 1.35 + 1., .0, 1.9); diffuseColor.rgb *= paint;',
    aomap_fragment: `reflectedLight.indirectDiffuse *= vA; vec3 hD = normalize(directionalLights[0].direction + geometryViewDir); float sD = pow(max(0., dot(normal, hD)), 22.); float frD = pow(1. - max(0., dot(normal, geometryViewDir)), 4.);
      reflectedLight.directDiffuse += directLight.color * sD * .020 * paint; reflectedLight.indirectDiffuse += vec3(.80,.82,.80) * (.012 + .10 * frD) * vA;` })); door.castShadow = door.receiveShadow = true; scene.add(door);
  // the gate has two leaves: the second one stands where the picture would show the cut edge of the first. Three in one list (left, middle, right), two of them drawn
  { const n = dao.length, m = P.doorI.a.length, a2 = dao.slice(); for (let i = 0; i < n; i++) { const y = P.door.a[i * 3 + 1], x = P.door.a[i * 3]; if (y > .1 && Math.abs(x) < .75) a2[i] = Math.max(dao[i], Math.min(1, .52 + y * .25) * (dao[i] > .3 ? 1 : .5)) }
    const three = (name, size, f = (v, leaf) => v, src = dg.getAttribute(name).array) => { const o = new Float32Array(n * size * 3); for (let l = 0; l < 3; l++) for (let i = 0; i < n * size; i++) o[l * n * size + i] = f(src[i], l, i); return [name, new T.BufferAttribute(o, size)] };
    const all = [three('position', 3, (v, l, i) => l === 1 ? v : v + [(l - 1) * 2.34, -.002, -.004][i % 3]), three('normal', 3), three('uv', 2), three('color', 3), three('aoD', 1, (v, l, i) => l === 1 ? v : a2[i])]; for (const [k, v] of all) dg.setAttribute(k, v);
    const ix = new Uint16Array(m * 3); for (let l = 0; l < 3; l++) for (let i = 0; i < m; i++) ix[l * m + i] = P.doorI.a[i] + l * n; dg.setIndex(new T.BufferAttribute(ix, 1)); dg.boundingSphere = new T.Sphere(new T.Vector3(.24, 1.6, -.9), 4) }
  /* the opening in the wall: only the strip beside the gate that the picture can show */
  function hangDoors() { const m = P.doorI.a.length; dg.setDrawRange(tall ? 0 : m, m * 2); const l = tall ? -.93 - 2.34 : -.93, r = tall ? 1.41 : 1.41 + 2.34; gu.uDoors.value.set(l, r); wallA.position.set(l - 3, 2, -.94); wallA.scale.set(6, 4, 1); wallA.updateMatrix(); wallA.updateMatrixWorld(true) }


  /* ---------- the sacks ---------- */
  const shapes = sackShapes(data, { fine }), tex = { jute, juteN, heap: heapT }, first = createSack(shapes, tex, sun), second = createSack(shapes, tex, sun); second.group.position.copy(B); second.group.rotation.y = YAW; scene.add(first.group, second.group); first.setFull(1); second.setFull(0);

  /* ---------- the thread: over the ground, once around itself, up the second sack, needle stuck in its fold ---------- */
  const y0 = .003, g = (x, z, y = y0) => new T.Vector3(x, y, z), foot = r => g(B.x + Math.cos(PIN) * r, B.z + Math.sin(PIN) * r), up = (y, r, side = 0) => { const a = PIN + side; return new T.Vector3(B.x + Math.cos(a) * r, y, B.z + Math.sin(a) * r) };
  const rad = (y, st) => { const p = second.surface(PIN, y, st).p; return Math.hypot(p.x - B.x, p.z - B.z) }, rise = .097, s0 = second.surface(PIN, .705, 0), s1 = second.surface(PIN, .705 + rise, 1), clear = y => Math.max(rad(y, 0), rad(y + rise * smooth(y / .7), 1)) + .012, rE = rad(.705, 0), side = new T.Vector3(-Math.sin(PIN), 0, Math.cos(PIN)), lift = s1.p.clone().sub(s0.p), liftNow = new T.Vector3;
  const way = [g(.12, .84), g(.24, 1.00), g(.12, 1.16), g(-.18, 1.17), g(-.44, 1.05), g(-.46, .88), g(-.31, .84), g(-.24, .97), g(-.36, 1.11), g(-.66, 1.15), g(-1.0, 1.08), g(-1.4, 1.26), g(-1.75, 1.60), g(-2.15, 1.65), g(-2.45, 1.36), g(-2.85, 1.28), g(-3.18, 1.58), g(-3.40, 1.92), g(-3.64, 2.02), foot(.76), foot(.655), up(.16, clear(.16) + .03), up(.42, clear(.42)), up(.60, clear(.60)), up(.66, Math.max(clear(.66), rE + .012)), up(.705, rE + .008, -.03)];
  const thread = createThread({ data, sack: first, sun, fine, ground: { points: way, pin: side.clone().multiplyScalar(-1).addScaledVector(s0.n, -.22).add(new T.Vector3(0, .34, 0)) } }); scene.add(thread.group);

  /* ---------- slices ---------- */
  const pourGroup = new T.Group; scene.add(pourGroup);

  const tray = createTray(T, { sun }); tray.mesh.visible = false; scene.add(tray.mesh);

  let slices = null; const stage = { T, scene, camera, renderer, sun, door, sacks: [first, second], thread, fine, k: 0, wish: 0, frames: 0, drew: 0, shadows: 0, pour: null, ready: false,
    pourAt: { ...POUR, mouth: new T.Vector3(B.x, .82, B.z), mouthRadius: .40, mouthY: { empty: .80, full: .90 }, tray, group: pourGroup, light: L, sky, uSun: sun.dir, sack: second },
    /* how full the second sack is while the slices arrive: p 0..1 */
    OUT, fill: p => { const x = part(p, .22, .955); return .30 * (1 - (1 - x) ** 1.9) + .35 * x + .35 * smooth(x) } };

  let W = 0, H = 0, tall = false, need = true, raf = 0, last = 0, lastP = -1, sig = '', tight = 0, dpr = 1, slow = 0, calm = 1, odd = 0, seen = true;
  const eye = new T.Vector3, look = new T.Vector3, q = new T.Matrix4, v = new T.Vector3, v2 = new T.Vector3, WARM = new T.Color(1, .875, .685), NOON = new T.Color(1, .93, .82);
  const hold = { on: false, x: 0, y: 0, g: 0 }, ray = new T.Vector3, hand = new T.Vector3, lens = { s: 1, y: 0 };
  const sunT = track(SUN), shT = track(SHADE); let camT = track(WIDE), nee = null, hoT = track(HOLDW);
  /* where the needle is (length along the way) for every k; the first place differs for wide and tall screens */
  function plan() { const n = thread.length, X = thread.lengthAt, start = tall ? 1.46 : 1.98; camT = track(tall ? TALL : WIDE); hoT = track(tall ? HOLDT : HOLDW); nee = track([[0, start], [.02, start], [.34, X(tall ? -.62 : -1.0)], [.40, X(-1.5)], [.455, X(-2.95)], [.49, n - .70], [.53, n], [1, n]]); hangDoors(); frameFirst(); slices?.lay(camT) }
  /* An upright first screen: the pile begins under the words, the thread ends above the buttons, whatever the window. The lens is moved, not the camera. */
  function frameFirst() {
    camera.lensShift = null; lens.s = 1; lens.y = 0; const r = tall && room?.(); if (!r || !(r.bottom > r.top)) return; const m = camT(0); camera.position.set(m[0], m[1], m[2]); camera.lookAt(m[3], m[4], m[5]); camera.fov = m[6]; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const a = v.set(0, 1.115, -.05).project(camera).y, b = v.set(.05, 0, 1.22).project(camera).y, w = v.set(.60, .6, .3).project(camera).x, A = 1 - 2 * r.top / H, Z = 1 - 2 * r.bottom / H; lens.s = Math.min((A - Z) / (a - b), 1.02 / w); const mid = (A - Z - (a - b) * lens.s) * .3; lens.y = Z + mid - b * lens.s;
  }
  /* the place in the world under a point of the picture: on the ground, or upright in front of the sack */
  function reach(x, y, o) { ray.set(x, y, .5).unproject(camera).sub(eye).normalize(); const t = ray.y < -.001 ? (.02 - eye.y) / ray.y : 99, z = 1.02; o.copy(eye).addScaledVector(ray, t); if (o.z < z || t > 20) { o.copy(eye).addScaledVector(ray, ray.z < -.001 ? (z - eye.z) / ray.z : 1); if (o.y < .02) o.y = .02 } o.x = clamp(o.x, -2.2, 1.6); o.y = Math.min(o.y, 1.1); return o }

  function place(k, dt) {
    const s = sunT(k); sun.dir.set(s[0], s[1], s[2]).normalize(); sun.warm = s[3]; L.color.copy(NOON).lerp(WARM, s[3]); sun.lit.copy(L.color);
    const h = shT(k), half = h[3], size = L.shadow.mapSize.x, tx = 2 * half / size; v.set(h[0], h[1], h[2]);
    // the square moves in whole dots, or the shadow edge would crawl
    q.lookAt(sun.dir, v2.set(0, 0, 0), T.Object3D.DEFAULT_UP); const e = q.elements, a = Math.round((v.x * e[0] + v.y * e[1] + v.z * e[2]) / tx) * tx, b = Math.round((v.x * e[4] + v.y * e[5] + v.z * e[6]) / tx) * tx, c = v.x * e[8] + v.y * e[9] + v.z * e[10];
    v.set(e[0] * a + e[4] * b + e[8] * c, e[1] * a + e[5] * b + e[9] * c, e[2] * a + e[6] * b + e[10] * c); L.target.position.copy(v); L.position.copy(v).addScaledVector(sun.dir, 7);
    const sc = L.shadow.camera; if (sc.right !== half) { sc.left = sc.bottom = -half; sc.right = sc.top = half; sc.updateProjectionMatrix() } L.shadow.bias = -.00012; L.shadow.normalBias = .0035 + tx * (fine ? 1.6 : 2.4);

    const pull = part(k, .02, OUT), p = part(k, POUR.start, POUR.end), n = nee(k)[0]; const f = stage.fill(p); second.setFull(f); gu.uHalf.value = half; gu.uSoft.value = 1 - .72 * smooth(part(k, .33, .38)) * (1 - smooth(part(k, .46, .52)));
    const m = camT(k); eye.set(m[0], m[1], m[2]); look.set(m[3], m[4], m[5]); camera.position.copy(eye); camera.lookAt(look); const fov = tall ? m[6] : m[6] * (camera.aspect < 1.45 ? 1 + (1.45 - camera.aspect) * .55 : 1), first1 = 1 - smooth(part(k, .04, .20)), zoom = lerp(1, lens.s, first1), shift = lens.y * first1, f2 = Math.atan(Math.tan(fov * Math.PI / 360) / zoom) * 360 / Math.PI;
    if (Math.abs(camera.fov - f2) > .001 || camera.lensShift !== shift) { camera.fov = f2; camera.updateProjectionMatrix(); camera.lensShift = shift; camera.projectionMatrix.elements[9] = -shift; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert() } camera.updateMatrixWorld();
    // the needle: on its way along the ground, or held up while the flower comes undone, by the page or by the visitor's hand
    const auto = smooth(part(k, .025, .085)) * (1 - smooth(part(k, OUT - .025, OUT + .03))), grip = Math.max(auto, hold.g), h2 = hoT(k); thread.setPulled(pull, tight);
    if (grip > .0005) { const w = hold.g; reach(lerp(h2[0], hold.x, w), lerp(h2[1], hold.y, w), hand) } thread.setNeedle(n, n, liftNow.copy(lift).multiplyScalar(second.full), hand, grip > .0005 ? grip : 0, .012 + .11 * (1 - Math.max(tight, hold.g * .8)));
    gu.eye.value.set(lerp(eye.x, look.x, .55), 0, lerp(eye.z, look.z, .55));
    // only what the camera is near: two sacks are never drawn together
    const near2 = k > .365; first.group.visible = door.visible = wallA.visible = k < .43; wallB.visible = k > .40; tray.at(p); first.heap.visible = !near2; second.group.visible = near2; thread.flower.castShadow = k < .5;
    if (stage.pour) stage.pour(p, dt, k);
  }
  function draw(dt) {
    const k = stage.k; place(k, dt); const now = k.toFixed(6) + tight.toFixed(3) + tall + hold.g.toFixed(3) + (hold.g ? hand.x.toFixed(4) + hand.y.toFixed(4) : ''); if ((now !== sig || stage.shadowDirty) && (calm > .7 || stage.shadowDirty || ++odd % 2)) { renderer.shadowMap.needsUpdate = true; stage.shadows++; stage.shadowDirty = false; sig = now }
    renderer.info.reset(); renderer.render(scene, camera); stage.drew++;
  }
  const next = () => new Promise(r => { const c = new MessageChannel; c.port1.onmessage = r; c.port2.postMessage(0) });
  /* glide towards the wished place, then stop drawing altogether */
  function frame(t) {
    raf = 0; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; const d = stage.wish - stage.k, was = stage.k;
    stage.k = Math.abs(d) < .00006 ? stage.wish : stage.k + d * (1 - Math.exp(-dt * 12)); const speed = Math.abs(stage.k - was) / dt, goal = clamp(speed * 7); tight += (goal - tight) * (1 - Math.exp(-dt * (goal > tight ? 14 : 4.5))); if (tight < .015) tight = 0;
    const g0 = hold.g; hold.g += ((hold.on ? 1 : 0) - hold.g) * (1 - Math.exp(-dt * (hold.on ? 16 : 5.5))); if (hold.g < .004 && !hold.on) hold.g = 0; else if (hold.g > .996 && hold.on) hold.g = 1;
    if (stage.k !== was || tight || hold.g !== g0 || need) { need = false; draw(dt); onframe?.(stage) }
    // a slow device gets fewer dots, then a shadow only every second picture
    if (dt > .024 && stage.k !== was) slow++; else slow = Math.max(0, slow - 2); if (slow > 30 && calm > .6) { slow = 0; calm *= .82; stage.resize(); if (calm < .6) slices?.half() }
    if (stage.k !== stage.wish || tight || hold.g !== g0 || need) run();
  }
  const run = () => { if (!raf && seen && stage.ready) raf = requestAnimationFrame(frame) };
  Object.assign(stage, {
    go(k) { stage.wish = clamp(k); if (!raf) last = performance.now() - 16; run() }, jump(k) { stage.wish = stage.k = clamp(k); tight = 0; need = true; run() }, again() { need = true; stage.shadowDirty = true; run() },
    grab(x, y) { hold.on = true; hold.x = x / W * 2 - 1; hold.y = 1 - y / H * 2; need = true; if (!raf) last = performance.now() - 16; run() }, letGo() { hold.on = false; run() }, get held() { return hold.on },
    visible(on) { seen = on; if (on) { need = true; run() } },
    resize(w = canvas.clientWidth, h = canvas.clientHeight) { if (!w || !h) return; const r = Math.min(devicePixelRatio || 1, ratio * calm); if (w === W && h === H && r === dpr) return; W = w; H = h; dpr = r; tall = w / h < .95; renderer.setPixelRatio(r); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = 0; plan(); need = true; run() },
    refit() { plan(); need = true; run() },
    /* a point of the world in page pixels of the canvas */
    toScreen(p, o = {}) { v.copy(p).project(camera); o.x = (v.x * .5 + .5) * W; o.y = (-v.y * .5 + .5) * H; o.front = v.z < 1; return o },
    /* a still at once, for the finished pictures and the tests */
    still(k) { stage.wish = stage.k = k; tight = 0; stage.shadowDirty = true; draw(.016) },
    /* build every program and send every picture to the graphics chip before the first scroll */
    async warm() {
      const was = stage.k; for (const t of [jute, juteN, heapT, wood, floorT, gu.aoA.value, gu.aoB.value]) { renderer.initTexture(t); await next() }
      const vis = []; scene.traverse(o => { vis.push([o, o.visible]); o.visible = true }); await renderer.compileAsync(scene, camera); for (const [o, x] of vis) o.visible = x;
      for (const k of [.18, .42, .62]) { stage.k = k; stage.shadowDirty = true; draw(.016); renderer.getContext().flush(); await next() } stage.k = was; stage.shadowDirty = true; draw(.016); stage.ready = true; need = true; run();
    },
    /* the loose slices: 560 KB that nobody needs for the first half */
    async more() {
      if (slices) return; const { createPour } = await import('./pour.js'), made = await createPour(stage); made.lay(camT); made.at(.5); await renderer.compileAsync(scene, camera); slices = stage.slices = made; stage.pour = made.at; made.mesh.matrixAutoUpdate = made.close.matrixAutoUpdate = false;
      // use them once, each in its own short task, and show the present place again before anybody sees it
      for (const x of [.40, .62]) { await next(); const at = stage.k; stage.k = x; stage.shadowDirty = true; draw(.016); stage.k = at; stage.shadowDirty = true; draw(.016) } stage.again();
    },
    memory() { let tex = 0; for (const t of [jute, juteN, heapT, wood, floorT, ...(slices?.textures || [])]) tex += t.image.width * t.image.height * 4 * 4 / 3; const s = L.shadow.mapSize.x; return { textures: tex / 1048576, shadow: s * s * 4 / 1048576, screen: W * H * dpr * dpr * 4 * (4 + 4 + 1) / 1048576 } }
  });
  scene.updateMatrixWorld(); scene.traverse(o => { if (o.isMesh && o !== thread.needle || o.isLineSegments || o.isGroup) o.matrixAutoUpdate = false }); // almost nothing here moves as a whole
  stage.resize(); return stage;
}

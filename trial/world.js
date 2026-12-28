/* The stage of the yellow thread: renderer, one sun with one shadow map, ground that fades into the page, door, two sacks, thread, camera.
   Everything on it is a sum of ONE number k (0..1, and on to LAST through the eight piles, which index.html joins from piles.js and pick.js), so it runs forwards and backwards. It draws only when something changes.
   The only thing with a clock is the shiver of the branch after the pick; it always comes to rest at the picture that k says.
   The story is counted in screens of scrolling. AT names its places in screens, PLACE the same as k. On upright phones the stop of the mango is a little shorter: toK, toScreens.

   const stage = await createStage(canvas, { base: './', room: () => ({ top, bottom }), words: () => y });   room: the free strip in pixels between the words and the buttons of an upright first screen; words: where 'It starts green.' begins there
   await stage.warm();  await stage.more();    more: the branch, the loose slices, the fresh slices; they may come later
   stage.grab(x, y) / stage.letGo()     the visitor holds the needle: it stays under this point of the canvas and the thread runs tight to it
   stage.go(k)            wish for a place in the story; the picture glides there
   stage.jump(k)          be there at once
   stage.pour = (p, dt, k) => {}   the loose slices (pour.js sets it). p runs 0..1 between stage.pourAt.start and .end (k), dt in seconds since the last picture. Called for every new picture, also backwards and while p rests at 0 or 1. With p = 0 the fresh slices lie on the tray instead (fresh.js).
   stage.pourAt = { start, end, mouth, mouthRadius, mouthY, from, group, light }   everything the slices need; add their meshes to .group */
import * as T from 'three';
import { sackShapes, createSack, patch } from './sack.js';
import { createThread } from './thread.js';
import { createTray } from './tray.js';
import { AT, PLACE, OUT, OFF, OLD, WAS, MORE, LONG, LAST, A, Z, S, E } from './places.js';

export const PAGE = 0xF1F2F0;
export * from './places.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }, part = (k, a, b) => clamp((k - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t;

/* a calm curve through [place, ...numbers]: no overshoot, no corners */
function track(keys, in_, out_) {
  const n = keys.length, d = keys[0].length - 1, m = keys.map(() => new Float64Array(d)); const h = i => keys[i + 1][0] - keys[i][0], s = (i, j) => (keys[i + 1][j + 1] - keys[i][j + 1]) / h(i);
  for (let j = 0; j < d; j++) for (let i = 1; i < n - 1; i++) { const a = s(i - 1, j), b = s(i, j); if (a * b > 0) { const w1 = 2 * h(i) + h(i - 1), w2 = h(i) + 2 * h(i - 1); m[i][j] = (w1 + w2) / (w1 / a + w2 / b) } }
  if (in_) m[0].set(in_); if (out_) m[n - 1].set(out_); const out = new Float64Array(d);
  return k => { let i = 0; while (i < n - 2 && k > keys[i + 1][0]) i++; const H = h(i), t = clamp((k - keys[i][0]) / H), t2 = t * t, t3 = t2 * t; for (let j = 0; j < d; j++) out[j] = (2 * t3 - 3 * t2 + 1) * keys[i][j + 1] + (t3 - 2 * t2 + t) * H * m[i][j] + (3 * t2 - 2 * t3) * keys[i + 1][j + 1] + (t3 - t2) * H * m[i + 1][j]; return out };
}

/* The tables below count in the screens of the story before the sun and the sorting were put in (WAS long); a(x), z(x): the numbers of its first and last part.
   The first and the last part keep their own curves up to FROM and after TO, so that their pictures stay as they are; the stop between them goes on at the same speed.
   more: the sun and the sorting, in the screens of today. They take over at AT.spread and give back at the old place `back`, both at the same speed */
const a = x => x * OLD, z = x => WAS - (1 - x) * OLD, FROM = a(.366), TO = z(.56);
function chain(first, middle, late, more, back) {
  const f = track(first), l = track(late), e = 1e-4, end = (t, s) => { const a = [...t(s)], b = [...t(s - e)], c = [...t(s + e)]; return [a, a.map((_, i) => (c[i] - b[i]) / 2 / e)] }, [x, dx] = end(f, FROM), [y, dy] = end(l, TO), m = track([[FROM, ...x], ...middle, [TO, ...y]], dx, dy), old = s => s <= FROM ? f(s) : s >= TO ? l(s) : m(s);
  const [u, du] = end(old, AT.spread), [w, dw] = end(old, back), n = track([[AT.spread, ...u], ...more, [back + MORE, ...w]], du, dw);
  return k => { const s = k * LONG; return s <= AT.spread ? old(s) : s >= back + MORE ? old(s - MORE) : n(s) }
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

const POUR = { start: Z(.475), end: Z(.870) }, HELD = Z(.475 + .12 * .395);   // HELD: the tray is over the sack
const BRANCH = new T.Vector3(-1.55, 1.6, .95);   // end of the main twig of the branch
const B = new T.Vector3(-4.3, 0, 1.3), YAW = 3.4, PIN = Math.atan2(.80, .60); // second sack; side on which the thread climbs it

/* camera: place, eye x y z, look-at x y z, opening angle. First part, mango, pour */
const WIDE = [[
  [a(0), -.30, 1.42, 4.62, -.66, .60, 0, 26], [a(.05), -.32, 1.38, 4.46, -.62, .60, 0, 26], [a(.20), -.66, .98, 2.55, -.10, .43, .45, 30], [a(.33), -.46, .46, 2.30, -.02, .20, .72, 32], [a(.41), -.36, .19, 1.56, -1.80, .08, 1.30, 40], [a(.455), -1.50, .42, 1.86, -3.05, .22, 1.36, 40]], [
  [2.48, -1.18, .88, 3.10, -2.10, 1.06, .99, 33], [2.82, -1.62, 1.10, 3.90, -2.04, 1.36, .95, 30], [3.28, -1.64, 1.12, 3.84, -2.08, 1.33, .95, 30],
  [3.68, -2.24, 1.16, 3.00, -2.16, .05, 1.42, 34], [5.10, -2.26, 1.14, 2.90, -2.17, .04, 1.42, 34], [5.28, -2.28, 1.19, 3.06, -2.50, .30, 1.42, 37], [5.42, -2.36, 1.28, 3.22, -3.14, .74, 1.41, 40], [5.58, -2.48, 1.38, 3.20, -3.92, .98, 1.40, 42], [5.82, -2.62, 1.45, 2.94, -4.32, 1.06, 1.40, 43]], [
  [z(.455), -1.50, .42, 1.86, -3.05, .22, 1.36, 40], [z(.505), -2.46, 1.34, 2.74, -4.36, .76, 1.36, 37], [z(.58), -2.86, 1.50, 2.66, -4.46, 1.05, 1.42, 43], [z(.68), -2.96, 1.60, 2.80, -4.48, 1.05, 1.40, 42], [z(.79), -3.02, 1.62, 3.70, -4.62, .90, 1.34, 34], [z(.90), -3.06, 1.33, 4.78, -4.84, .62, 1.30, 26], [WAS, -3.04, 1.29, 4.86, -4.86, .62, 1.30, 26]]];
const TALL = [[
  [a(0), .10, 1.72, 5.70, .03, .83, 0, 31], [a(.05), .08, 1.66, 5.5, .03, .82, 0, 31], [a(.20), -.42, .98, 2.95, -.06, .43, .45, 33], [a(.33), -.25, .60, 2.85, .0, .20, .80, 35], [a(.41), -.30, .40, 1.84, -1.90, .10, 1.50, 50], [a(.455), -1.30, .66, 2.25, -3.30, .24, 1.38, 50]], [
  [2.48, -1.10, .86, 3.40, -1.70, .92, 1.00, 42], [2.82, -1.62, 1.00, 4.30, -1.72, 1.20, .95, 36], [3.28, -1.64, 1.02, 4.24, -1.76, 1.18, .95, 36],
  [3.68, -1.80, 1.86, 3.22, -1.91, .07, 1.45, 48], [5.10, -1.82, 1.84, 3.16, -1.89, .06, 1.45, 47], [5.28, -1.88, 1.80, 3.55, -2.14, .30, 1.44, 47], [5.42, -2.06, 1.76, 3.90, -2.84, .70, 1.42, 47], [5.58, -2.30, 1.72, 4.10, -3.86, 1.08, 1.41, 48], [5.82, -2.52, 1.71, 3.92, -4.34, 1.32, 1.40, 48]], [
  [z(.455), -1.30, .66, 2.25, -3.30, .24, 1.38, 50], [z(.505), -2.26, 1.56, 3.56, -4.36, .92, 1.36, 45], [z(.58), -2.62, 1.72, 3.90, -4.42, 1.46, 1.42, 49], [z(.68), -2.72, 1.78, 4.10, -4.42, 1.50, 1.40, 48], [z(.79), -2.96, 1.82, 4.95, -4.38, 1.34, 1.36, 42], [z(.90), -3.35, 1.72, 6.05, -4.36, .96, 1.30, 31], [WAS, -3.33, 1.70, 6.15, -4.36, .96, 1.30, 31]]];
/* sun: place, direction x y z, warmth 0..1. While the picture shows only the branch before the empty page the sun moves in front of it from the left to the right; over the tray it crosses back, high over the slices, once */
const cross = (t, h = Math.sin(Math.PI * t)) => [.80 - 1.35 * t, .46 - .02 * t + .62 * h, .50 + .18 * t + .32 * h, 1 - .75 * h], DAY = [0, .125, .25, .375, .5, .625, .75, .875, 1].map(t => [lerp(4.54, 5.18, t), ...cross(t)]);
const SUN = [[[a(0), -.88, .52, .44, 1], [a(.32), -.86, .50, .44, 1], [a(.42), -.62, .42, .66, 1], [a(.50), -.50, .46, .70, 1]],
  [[2.10, -.66, .44, .62, 1], [2.42, -.20, .56, .80, .9], [2.8, .34, .58, .74, .9], [3.3, .52, .54, .66, .95], [3.66, .80, .46, .50, 1], ...DAY],
  [[z(.42), -.62, .42, .66, 1], [z(.50), -.50, .46, .70, 1], [z(.66), -.56, .54, .62, .9], [z(.80), -.66, .58, .54, .85], [z(.90), -.78, .53, .60, 1], [WAS, -.78, .54, .64, 1]]];
/* the square the shadow map looks at: place, middle x y z, half size */
const SHADE = [[[a(0), .1, .75, 0, 1.85], [a(.10), .05, .65, .1, 1.7], [a(.22), 0, .46, .45, 1.3], [a(.34), .05, .28, .85, 1.25], [a(.372), -2.2, .35, 1.2, 2.85], [a(.42), -2.6, .35, 1.35, 2.4]],
  [[2.42, -1.35, 1.0, 1.0, 1.7], [2.8, -1.62, 1.52, 1.0, 1.05], [3.3, -1.68, 1.46, 1.0, 1.05], [3.54, -1.80, .50, 1.35, .95], [3.66, -1.9, .10, 1.45, .72], [5.05, -1.9, .10, 1.45, .72], [5.40, -2.9, .55, 1.42, 1.75]],
  [[z(.47), -3.4, .42, 1.42, 1.9], [z(.52), -4.2, .85, 1.35, 1.6], [z(.60), -4.25, .95, 1.30, 1.6], [z(.86), -4.25, .90, 1.30, 1.6], [WAS, -4.2, .62, 1.3, 1.45]]];
/* the sun and the sorting, in the screens of today: the eye goes near for the slice, then back and higher, so that the three pieces lie open. The sun: over the tray from the right to the left, high at noon, as the visitor moves it */
const NEARW = [[AT.sun, -2.25, 1.20, 3.02, -2.18, .05, 1.42, 34], [AT.dried, -2.25, 1.20, 3.02, -2.18, .05, 1.42, 34], [AT.near, -2.30, .82, 2.95, -2.13, .27, 1.45, 28], [6.16, -2.30, .82, 2.95, -2.13, .27, 1.45, 28], [AT.sort, -2.24, 1.44, 3.00, -2.16, .04, 1.42, 34], [AT.sorted - .08, -2.24, 1.42, 2.99, -2.16, .04, 1.42, 34]];
const NEART = [[AT.sun, -1.82, 1.86, 3.20, -1.90, .06, 1.45, 47], [AT.dried, -1.82, 1.86, 3.20, -1.90, .06, 1.45, 47], [AT.near, -1.86, .84, 3.05, -1.90, .16, 1.45, 40], [6.10, -1.86, .84, 3.05, -1.90, .16, 1.45, 40], [AT.sort, -1.86, 1.98, 3.12, -1.90, .02, 1.45, 47], [AT.sorted - .08, -1.86, 1.97, 3.12, -1.90, .02, 1.45, 47]];
/* the sun of the visitor: t 0..1 from the right to the left, at noon it stands behind the tray, so that the shadow walks round its front like that of a sundial */
const sunny = (t, h = Math.sin(Math.PI * t)) => [.80 - 1.60 * t, .46 - .10 * t + .60 * h, .50 + .10 * t - 1.05 * h, 1 - .75 * h + .5 * t ** 4], NEARS = [...[0, .125, .25, .375, .5, .625, .75, .875, 1].map(t => [lerp(AT.sun, AT.dried, t), ...sunny(t)]), [AT.up, ...sunny(1)], [AT.near, -.46, .74, .50, .75], [6.16, -.46, .74, .50, .75], [AT.sort, ...cross(.93)], [AT.rise - .12, ...cross(.93)]];
const NEARQ = [[AT.sun, -1.9, .10, 1.45, .72], [AT.broken, -1.9, .10, 1.45, .72], [AT.sort, -1.9, .14, 1.45, .84], [AT.sorted, -1.9, .14, 1.45, .84]];
/* where the needle is held while the page scrolls, as a place on the screen (-1..1) */
const HOLDW = [[0, -.22, -.90], [.05, -.22, -.90], [.13, -.46, -.72], [.24, -.56, -.60], [.36, -.62, -.62], [1, -.62, -.62]], HOLDT = [[0, -.50, -.66], [.05, -.50, -.66], [.14, -.56, -.70], [.36, -.54, -.62], [1, -.54, -.62]];

/* the shadow of a leafy twig on the ground, drawn here once: it tells of the branch before the picture shows it */
function twigShade() {
  const n = 256, a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = a.height = b.width = b.height = n; const x = a.getContext('2d'), y = b.getContext('2d'); let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  x.lineCap = 'round'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(250, 20); x.bezierCurveTo(190, 62, 150, 84, 92, 104); x.stroke(); x.lineWidth = 2.2; x.beginPath(); x.moveTo(176, 72); x.bezierCurveTo(166, 110, 150, 134, 132, 150); x.stroke();
  const leaf = (px, py, d, l) => { x.save(); x.translate(px, py); x.rotate(d); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * .30, -l * .115, l * .66, -l * .10, l, 0); x.bezierCurveTo(l * .66, l * .10, l * .30, l * .115, 0, 0); x.fill(); x.restore() };
  for (const [px, py, m, d] of [[92, 104, 9, 2.5], [132, 150, 9, 2.0], [205, 52, 6, 2.2]]) for (let i = 0; i < m; i++) leaf(px + (R() - .5) * 12, py + (R() - .5) * 12, d + (i / (m - 1) - .5) * 2.9 + (R() - .5) * .3, 46 + R() * 22);
  x.lineWidth = 1.6; x.beginPath(); x.moveTo(136, 146); x.quadraticCurveTo(150, 180, 146, 204); x.stroke(); x.beginPath(); x.ellipse(146, 220, 13, 17, .2, 0, 7); x.fill();
  for (let i = 0; i < 16; i++) { const q = i * 2.4, r = 1.15 * Math.sqrt(i); y.globalAlpha = 1 / (i + 1); y.globalCompositeOperation = i ? 'source-over' : 'copy'; y.drawImage(a, Math.cos(q) * r, Math.sin(q) * r) }   // soft, as the sun makes it from high up
  const t = new T.CanvasTexture(b); t.anisotropy = 4; return t;
}

export async function createStage(canvas, { base = './', fine = Math.min(innerWidth, innerHeight) > 600 || innerWidth > 1000 && matchMedia('(pointer: fine)').matches, ratio = fine ? 1.75 : 1.5, onframe = null, room = null, words = null } = {}) {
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
  // the light into which the door, its step and the wall go together: everywhere at once, or on an upright window from the side to which the camera walks (uSweep: 1 / width of the picture)
  const MIST = 'float mist(){ return uSweep > 0. ? smoothstep(0., 1., uHaze * 1.9 - .9 * gl_FragCoord.x * uSweep) : uHaze; }';
  const gu = T.UniformsUtils.merge([T.UniformsLib.lights, { page: { value: new T.Color(PAGE) }, floorT: { value: null }, aoA: { value: null }, aoB: { value: null }, boxA: { value: new T.Vector4(...data.floorA) }, boxB: { value: new T.Vector4(...data.floorB) }, atB: { value: new T.Vector3(B.x, B.z, YAW) }, eye: { value: new T.Vector3 }, uHalf: { value: 1 }, uSoft: { value: 1 }, uSun: { value: sun.dir }, uDoors: { value: new T.Vector2(-.93, 1.41) }, uWallB: { value: 0 }, uHaze: { value: 0 }, uFaint: { value: 0 }, uWarm: { value: 1 }, uSweep: { value: 0 }, uSpot: { value: new T.Vector4 }, uView: { value: new T.Vector2(1, 1) } }]); gu.uSun.value = sun.dir;
  gu.floorT.value = floorT; gu.aoA.value = ao(P.floorA); gu.aoB.value = ao(P.floorB);
  const paleStuff = wall => new T.ShaderMaterial({ lights: true, uniforms: gu, defines: { WALL: wall, TAPS: fine ? 16 : 9 }, side: T.DoubleSide, transparent: wall === 2, depthWrite: wall !== 2,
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
      uniform vec3 page, atB, eye, uSun; uniform vec4 uSpot; uniform vec2 uView; uniform float uHalf, uSoft, uWallB, uHaze, uSweep, uFaint, uWarm; uniform vec2 uDoors; uniform sampler2D floorT, aoA, aoB; uniform vec4 boxA, boxB; varying vec3 vW;
      float box(vec2 q){ vec2 e = smoothstep(vec2(0.), vec2(.06), q) * smoothstep(vec2(1.), vec2(.94), q); return e.x * e.y; }
      // the shadow gets softer the farther it falls from the thing that throws it
      float softShadow(float wide){ vec4 c = vDirectionalShadowCoord[0]; vec3 p = c.xyz / c.w; p.z += directionalLightShadows[0].shadowBias; if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. || p.z > 1.) return 1.;
        float r = max(wide / (2. * uHalf), 1.3 / directionalLightShadows[0].shadowMapSize.x), phi = interleavedGradientNoise(gl_FragCoord.xy) * PI2, s = 0.; ${Array.from({ length: fine ? 16 : 9 }, (_, i) => `s += texture(directionalShadowMap[0], vec3(p.xy + vogelDiskSample(${i}, TAPS, phi) * r, p.z));`).join(' ')} 
        vec2 e = smoothstep(vec2(0.), vec2(.05), p.xy) * smoothstep(vec2(1.), vec2(.95), p.xy); return mix(1., s / float(TAPS), e.x * e.y); }
      ${MIST}
      void main(){ float haze = mist();
      #if WALL > 0
        // a lime wall in the colour of the page: near the things it has light, shadow and a foot, farther away it is simply the page
        #if WALL == 1
          float fade = (1. - haze) * smoothstep(1.7, .25, max(uDoors.x - vW.x, vW.x - uDoors.y)) * smoothstep(3.6, 2.4, vW.y), side = max(uDoors.x - vW.x, vW.x - uDoors.y), wide = .02; vec2 tq = vW.xy;
        #else
          float fade = uWallB * smoothstep(1.95, .9, abs(vW.x - atB.x - .35)) * smoothstep(2.3, 1.3, vW.y), side = 9., wide = .055; vec2 tq = vW.xy + 7.;
        #endif
        float t = texture2D(floorT, tq * .43).r * .6 + texture2D(floorT, tq.yx * .9 + .3).r * .4, a = 1. - .42 * exp(-vW.y / .10) - .16 * exp(-vW.y / .5) - .30 * exp(-max(side, 0.) / .07);
        float lit = softShadow(wide); vec3 k = mix(vec3(.50, .515, .56) * mix(.6, 1., a), vec3(1., .975, .925) * mix(.80, 1., a), lit) * ((t / .955 - 1.) * 1.6 + 1.);
        #if WALL == 1
        gl_FragColor = vec4(page * mix(vec3(1.), min(vec3(1.), k), fade), 1.);
        #else
        gl_FragColor = vec4(page * min(vec3(1.), k), fade);                                      // its ends melt into the ground behind it
        #endif
      #else
        float d = distance(vW.xz, eye.xz), close = smoothstep(3.2, .5, d);                       // far away the ground is simply the page
        vec2 qa = (vW.xz - boxA.xy) / boxA.zw; float a = mix(1., texture2D(aoA, qa).r, box(qa) * (1. - haze));
        vec2 r = vW.xz - atB.xy; float c = cos(atB.z), s = sin(atB.z); vec2 o = vec2(c * r.x - s * r.y, s * r.x + c * r.y); vec2 qb = (o - boxB.xy) / boxB.zw; a *= mix(1., texture2D(aoB, qb).r, box(qb) * uWallB);
        float t = texture2D(floorT, vW.xz * .62).r * .5 + texture2D(floorT, vW.zx * .23 + .4).r * .5; float fineT = texture2D(floorT, vW.xz * 2.9).r;
        float grain = mix(1., (t / .955 - 1.) * 1.1 + 1., smoothstep(7., 1.5, d)); grain *= mix(1., (fineT / .955 - 1.) * 2.2 + 1., close);
        a *= 1. - .5 * (1. - haze) * smoothstep(uDoors.x - .2, uDoors.x, vW.x) * smoothstep(uDoors.y + .2, uDoors.y, vW.x) * exp(-max(0., vW.z + .58) / .07);
        a *= 1. - .30 * uWallB * smoothstep(1.9, .8, abs(vW.x - atB.x - .35)) * exp(-abs(vW.z - .15) / .09);
        float away = min(max(0., distance(vW.xz, vec2(0.)) - .40), max(0., distance(vW.xz, atB.xy) - .36));
        float lit = mix(softShadow(.004 + .042 * uSoft * away), 1., haze * smoothstep(.1, -.25, vW.z)); float close2 = smoothstep(4.2, .6, d); vec3 warm = mix(vec3(1.), mix(vec3(1., .985, .955), vec3(1.0, .960, .880), uWarm), close2);
        vec3 shade = mix(vec3(.40, .415, .465), vec3(.56, .575, .615), smoothstep(.1, 1.9, away));     // open sky fills the shadow: cool, and lighter farther out
        vec3 k = mix(shade * mix(.40, 1., a * a), warm * mix(.72, 1., a), lit); k = mix(k, vec3(1.), uFaint);                      // behind the branch only the page
        gl_FragColor = vec4(page * min(vec3(1.), k * grain), 1.);
        // where the sun stands while the visitor moves it: a soft patch of its light on the ground at the upper edge of the picture. x y in the picture, how much, how warm
        if (uSpot.z > 0.) { vec2 g = (gl_FragCoord.xy / uView - uSpot.xy) * vec2(uView.x / uView.y, 1.); float r2 = dot(g, g), halo = exp(-r2 / .060) * (uView.x < uView.y ? 1. - smoothstep(.86, .955, gl_FragCoord.y / uView.y) : 1.), core = exp(-r2 / .0052); vec3 c = gl_FragColor.rgb;
          c = mix(c, vec3(1., .800, .420), halo * uSpot.z * mix(.40, .82, uSpot.w)); c = mix(c, mix(vec3(1.), vec3(1., .955, .80), uSpot.w), min(1., core * 1.25) * uSpot.z); gl_FragColor.rgb = c; }
      #endif
        #include <colorspace_fragment>
      }` });
  const ground = new T.Mesh(new T.PlaneGeometry(50, 50).rotateX(-Math.PI / 2), paleStuff(0)); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = -1;
  scene.add(ground);
  const wallA = new T.Mesh(new T.PlaneGeometry(1, 1), paleStuff(1)), wallB = new T.Mesh(new T.PlaneGeometry(4.4, 2.5).translate(B.x + .35, 1.25, .15), paleStuff(2)); for (const w of [wallA, wallB]) { w.receiveShadow = true; w.frustumCulled = false; scene.add(w) }

  /* ---------- the closed door ---------- */
  const dg = new T.BufferGeometry, col = new Float32Array(P.doorC.n / 4 * 3), dao = new Float32Array(P.doorC.n / 4), nn = new Float32Array(P.doorN.n); for (let i = 0; i < dao.length; i++) { for (let x = 0; x < 3; x++) { col[i * 3 + x] = P.doorC.a[i * 4 + x] / 255; nn[i * 3 + x] = P.doorN.a[i * 3 + x] / 127 } dao[i] = P.doorC.a[i * 4 + 3] / 255 }
  dg.setAttribute('position', new T.BufferAttribute(P.door.a, 3)); dg.setAttribute('normal', new T.BufferAttribute(nn, 3)); dg.setAttribute('uv', new T.BufferAttribute(P.doorUV.a, 2)); dg.setAttribute('color', new T.BufferAttribute(col, 3)); dg.setAttribute('aoD', new T.BufferAttribute(dao, 1)); dg.setIndex(new T.BufferAttribute(new Uint16Array(P.doorI.a), 1));
  const door = new T.Mesh(dg, patch(new T.MeshLambertMaterial({ vertexColors: true, map: wood, shadowSide: T.DoubleSide }), 'door', { uHaze: gu.uHaze, uSweep: gu.uSweep, page: gu.page }, { top: 'attribute float aoD; varying float vA;', begin_vertex: '#same\nvA = aoD;' }, {
    top: 'varying float vA; uniform float uHaze, uSweep; uniform vec3 page; ' + MIST, opaque_fragment: '#same\ngl_FragColor.rgb = mix(gl_FragColor.rgb, page, mist());', map_fragment: 'vec4 g = texture2D(map, vMapUv); float paint = clamp((g.r / .80 - 1.) * 1.35 + 1., .0, 1.9); diffuseColor.rgb *= paint;',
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
  const way = [g(.12, .84), g(.24, 1.00), g(.12, 1.16), g(-.18, 1.17), g(-.44, 1.05), g(-.46, .88), g(-.31, .84), g(-.24, .97), g(-.36, 1.11), g(-.66, 1.15), g(-1.0, 1.08), g(-1.34, .92), g(-1.72, .78), g(-2.12, .80), g(-2.50, .74), g(-2.85, .92), g(-3.10, 1.38), g(-3.36, 1.80), g(-3.64, 2.02), foot(.76), foot(.655), up(.16, clear(.16) + .03), up(.42, clear(.42)), up(.60, clear(.60)), up(.66, Math.max(clear(.66), rE + .012)), up(.705, rE + .008, -.03)];
  const thread = createThread({ data, sack: first, sun, fine, ground: { points: way, pin: side.clone().multiplyScalar(-1).addScaledVector(s0.n, -.22).add(new T.Vector3(0, .34, 0)) } }); scene.add(thread.group);

  const twig = new T.Mesh(new T.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { t: { value: twigShade() }, uA: { value: 0 }, uTurn: { value: 0 }, page: gu.page },
    vertexShader: 'varying vec2 vQ; uniform float uTurn; void main(){ vQ = uv; vec3 p = position; float a = uTurn * (.35 + length(p.xz - vec2(.7, -.7)) * .5); p.xz += vec2(-p.z - .7, p.x - .7) * a; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: `uniform sampler2D t; uniform float uA; uniform vec3 page; varying vec2 vQ; void main(){ float a = texture2D(t, vQ).a * uA; gl_FragColor = vec4(page * vec3(.60, .615, .655), a);
      #include <colorspace_fragment>
    }` })); twig.position.set(-1.78, .0012, .80); twig.rotation.y = .5; twig.frustumCulled = false; twig.visible = false; twig.name = 'shadow of a twig'; scene.add(twig);

  /* ---------- slices ---------- */
  const pourGroup = new T.Group; scene.add(pourGroup);

  const tray = createTray(T, { sun, shade: fine ? 1 : .82 }); tray.mesh.visible = false; scene.add(tray.mesh);
  let branch = null, fresh = null, leafOne = null, snap = null, sort = null; const gone = new Float64Array(3), turn = [0, 1, 2], rise3 = new Float64Array(3), beck = { n: -1, t: 9 }, held3 = { i: -1, x: 0, y: 0, from: new T.Vector3, set: false, high: 0 }, stamp = { n: 0 }, SPOT = { p: new T.Vector3, r: 0 }; const leaf = { bend: 0, picked: 0, fall: 0, shiver: 0, swing: 0, show: 1 }, loopAt = { p: new T.Vector3, t: new T.Vector3, r: 0 }, needleAt = new T.Vector3, beside = new T.Vector3; let jumped = true;

  /* when things are in the picture: checked in test.py, their coming and going must never be seen */
  const TAKE = PLACE.open, SEEN = { first: S(2.15), branch: [S(2.15), S(3.68)], tray: S(2.90), second: E(5.12), leaf: [S(1.78), S(2.80)] }, HAND = { wide: [-2.40, .90, .86], tall: [-2.00, .93, .72] }, DRAW = new T.Vector3(-.66, -.42, -.20), goneT = track([[PLACE.lift, 0], [PLACE.loop, .36], [PLACE.wound, .62], [PLACE.ready, 1]]);
  const LATER = [tray.mesh, wallB, thread.air.mesh, twig]; let slices = null; const stage = { T, scene, camera, renderer, sun, door, sacks: [first, second], thread, fine, k: 0, wish: 0, frames: 0, drew: 0, shadows: 0, pour: null, ready: false, moving: false, pace: 12, soft: 1, first: A, later: Z,
    pourAt: { ...POUR, mouth: new T.Vector3(B.x, .82, B.z), mouthRadius: .40, mouthY: { empty: .80, full: .90 }, tray, group: pourGroup, light: L, sky, uSun: sun.dir, sack: second },
    /* how full the second sack is while the slices arrive: p 0..1 */
    /* the places where something comes into or leaves the drawing, for test.py */
    tray, seams: { door: SEEN.first, tray: SEEN.tray, branch: SEEN.branch[1], thread: PLACE.land, lift: PLACE.lift, mango: TAKE, sack: SEEN.second, leaf: SEEN.leaf[0], leafs: SEEN.leaf[1] },
    OUT, fill: p => { const x = part(p, .22, .955); return .30 * (1 - (1 - x) ** 1.9) + .35 * x + .35 * smooth(x) } };

  let W = 0, H = 0, tall = false, need = true, raf = 0, last = 0, lastP = -1, sig = '', tight = 0, dpr = 1, slow = 0, calm = 1, odd = 0, seen = true;
  const eye = new T.Vector3, look = new T.Vector3, q = new T.Matrix4, v = new T.Vector3, v2 = new T.Vector3, WARM = new T.Color(1, .875, .685), NOON = new T.Color(1, .93, .82);
  const hold = { on: false, x: 0, y: 0, g: 0 }, ray = new T.Vector3, hand = new T.Vector3, lens = { s: 1, y: 0, up: 0, hand: 0, near: 1, rim: 0 }; stage.lens = lens;
  const sunT = chain(...SUN, NEARS, 5.14), shT = chain(...SHADE, NEARQ, 5.05); let camT = chain(...WIDE, NEARW, 5.08), nee = null, hoT = track(HOLDW);
  /* where the needle is (length along the way) for every k; the first place differs for wide and tall screens */
  function plan() { const n = thread.length, X = thread.lengthAt, start = tall ? 1.46 : 1.98; camT = tall ? chain(...TALL, NEART, 5.08) : chain(...WIDE, NEARW, 5.08); hoT = track(tall ? HOLDT : HOLDW); nee = chain([[0, start], [a(.02), start], [a(.34), X(tall ? -.62 : -1.0)], [a(.40), X(-1.4)], [a(.455), X(-2.6)]], [[AT.lift, X(-1.22)], [2.33, X(-1.22)], [AT.ready, X(-.36)], [AT.land, X(-.36)], [AT.land + 1e-5, X(-2.62)], [4.98, X(-2.62)], [z(.49), n - .70], [z(.53), n]], [[z(.54), n], [WAS, n]], [[AT.dried, X(-2.62)], [AT.near, X(tall ? -2.62 : -2.12)], [6.18, X(tall ? -2.62 : -2.12)], [6.34, X(tall ? -2.62 : -2.26)], [AT.sort, X(-2.62)]], 4.98); hangDoors(); frameFirst(); slices?.lay(camT); if (branch) branch.reach = tall ? .13 : .20 }
  /* An upright first screen: the pile begins under the words, the thread ends above the buttons, whatever the window. The lens is moved, not the camera. */
  const aim = m => { camera.position.set(m[0], m[1], m[2]); camera.lookAt(m[3], m[4], m[5]); camera.fov = m[6]; camera.updateProjectionMatrix(); camera.updateMatrixWorld() };
  function frameFirst() {
    camera.lensShift = null; lens.s = 1; lens.y = lens.up = lens.hand = 0; if (tall && words) { const m = camT(PLACE.give), h = HAND.tall; aim(m); const Y = d => v.set(h[0] + DRAW.x * .1, h[1] + DRAW.y * .1 - .252 + d, h[2]).project(camera).y, y = Y(0), need = Math.max(0, 1 - 2 * (words() - 18) / H - y), a = Y(.1) - y; lens.hand = Math.min(.235, need / a * .1); lens.up = Math.max(0, need - lens.hand / .1 * a) }   // the point of the needle ends above the headline: a shorter thread first, and only then a higher picture, for that would show the tray too early
    // the slice before the eye: in an upright window without much height the tray under it would reach into the words. It stays where its far edge is and gets smaller until its near edge ends above them
    lens.near = 1; lens.rim = 0; if (tall && words) { aim(camT(PLACE.near)); const g = tray.ground; let far = -9, close = 9; for (let i = 0; i < 24; i++) { const y = v.set(g.x + Math.cos(i * .2618) * .474, g.y + .088, g.z + Math.sin(i * .2618) * .474).project(camera).y; far = Math.max(far, y); close = Math.min(close, y) } close = Math.min(close, v.set(g.x, g.y + .02, g.z + .47).project(camera).y); const s = (far - (1 - 2 * (words() - 14) / H)) / (far - close); if (s > .4 && s < 1) { lens.near = s; lens.rim = far * (1 - s) } }
    const r = tall && room?.(); if (!r || !(r.bottom > r.top)) return; aim(camT(0));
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

    const a1 = k * LONG / OLD, z1 = 1 - (1 - k) * LONG / OLD, P = PLACE;                       // the old numbers of the first and of the last part
    const pull = part(a1, .02, .36), p = part(k, POUR.start, POUR.end), n = nee(k)[0]; const f = stage.fill(p); second.setFull(f); gu.uHalf.value = half; gu.uWarm.value = 1 + (s[3] - 1) * smooth(part(k, P.spread, P.sun)) * (1 - smooth(part(k, P.near, P.sort))) * 1.35;   // the ground shows the hour, too, while the sun is the visitor's
    { const t = part(k, P.sun, P.dried), h = Math.sin(Math.PI * t); gu.uSpot.value.set(tall ? lerp(.95, .05, t) : lerp(.965, .37, t), (tall ? .775 : .825) + .085 * h, smooth(part(k, P.spread, P.sun)) * (1 - smooth(part(k, P.dried, P.up + S(.08)))), 1 - .85 * h) }
    gu.uSoft.value = 1 - .72 * smooth(part(a1, .33, .38)) * (1 - smooth(part(z1, .46, .52)));
    const m = camT(k); eye.set(m[0], m[1], m[2]); look.set(m[3], m[4], m[5]); camera.position.copy(eye); camera.lookAt(look); const fov = tall ? m[6] : m[6] * (camera.aspect < 1.45 ? 1 + (1.45 - camera.aspect) * .55 : 1), first1 = 1 - smooth(part(a1, .04, .20)), nearW = lens.near < 1 ? smooth(part(k, P.up, P.near)) * (1 - smooth(part(k, P.down, P.sort))) : 0, zoom = lerp(1, lens.s, first1) * lerp(1, lens.near, nearW), shift = lens.rim * nearW + lens.y * first1 + lens.up * smooth(part(k, S(2.35), S(2.72))) * (1 - smooth(part(k, P.give + S(.03), S(3.62)))), f2 = Math.atan(Math.tan(fov * Math.PI / 360) / zoom) * 360 / Math.PI;
    if (Math.abs(camera.fov - f2) > .001 || camera.lensShift !== shift) { camera.fov = f2; camera.updateProjectionMatrix(); camera.lensShift = shift; camera.projectionMatrix.elements[9] = -shift; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert() } camera.updateMatrixWorld();
    // the needle: on its way along the ground, or held up while the flower comes undone, by the page or by the visitor's hand
    const early = k < P.lift, held1 = early ? hold.g : 0, auto = smooth(part(a1, .025, .085)) * (1 - smooth(part(a1, .325, PLACE.lift * LONG / OLD - .001))), grip = Math.max(auto, held1), h2 = hoT(a1); thread.setPulled(pull, tight);
    if (grip > .0005) { const w = held1; reach(lerp(h2[0], hold.x, w), lerp(h2[1], hold.y, w), hand) } thread.setNeedle(n, n, liftNow.copy(lift).multiplyScalar(second.full), hand, grip > .0005 ? grip : 0, .012 + .11 * (1 - Math.max(tight, held1 * .8)));
    gu.eye.value.set(lerp(eye.x, look.x, .55), 0, lerp(eye.z, look.z, .55));
    mango(k, dt);
    // only what the camera is near: the first sack, the branch and the second sack are never drawn together
    const near1 = k < SEEN.first, near2 = k > SEEN.second; first.group.visible = door.visible = wallA.visible = near1; if (!near1) thread.flower.visible = thread.holes.visible = false; first.heap.visible = near1; second.group.visible = wallB.visible = near2; gu.uWallB.value = near2 ? smooth(part(k, SEEN.second, E(5.50))) : 0; gu.uFaint.value = smooth(part(k, S(2.38), S(2.65))) * (1 - smooth(part(k, S(3.30), S(3.48)))); gu.uHaze.value = smooth(part(k, S(2.0), SEEN.first));
    thread.span(near1 ? -1 : near2 ? thread.lengthAt(k < E(5.6) ? -.36 : -1.4) : nee(PLACE.ready)[0] - .02, n + .02);
    // parts of the thread that change no point of the picture there, whatever the window: looked for at 213 places in six windows (screens, with a margin)
    { const s = k * LONG, air = s > 2.5 && s < 3.5; thread.strip.visible = !(air || s > .3 && s < 1.85 || s > 8 && s < 9.45); thread.loose.visible = !air; thread.loose.castShadow = !(s > 2.12 && s < 7.75) }
    // before the branch is seen: its shadow, and one leaf on the ground
    const shade = smooth(part(k, S(1.86), S(2.06))) * (1 - smooth(part(k, S(2.30), S(2.55)))); twig.visible = shade > 0; twig.material.uniforms.uA.value = shade * .9; twig.material.uniforms.uTurn.value = .10 * Math.sin(k * LONG * 7.5); if (leafOne) leafOne.visible = k > SEEN.leaf[0] && k < SEEN.leaf[1];
    const rise = part(k, P.rise, HELD), lies = k > SEEN.tray, dry = part(k, P.sun, P.dried), fell = part(k, P.cut - S(.16), P.spread); tray.at(p, rise, lies && (!!fresh || !stage.asked || !stage.settled), part(k, POUR.end, POUR.end + S(.42))); if (fresh) { fresh.show(lies && p <= 0); if (lies && p <= 0) { fresh.at(part(k, P.open, P.peeled), part(k, P.peeled - S(.02), P.cut), fell, dry); if (k < TAKE) fresh.cut.visible = false } }
    if (sort) { sort.show(lies && p <= 0); if (lies && p <= 0) { oddOnes(k, dt); sort.at(gone[0], gone[1], gone[2], rise3, fell, dry) } }
    if (snap) { const s = k * LONG; snap.at(part(s, AT.up, AT.near), s < AT.near ? 0 : breaks(s), p) }
    if (stage.pour) stage.pour(p, dt, k);
  }
  /* the slice before the eye: it bends, and then, within a hand's breadth of scrolling, it breaks and its halves spring apart; they fall, and lie still */
  const BREAK = [[AT.near + .03, 0], [AT.crack, .17], [AT.down, .72], [AT.broken, 1]];
  const breaks = s => { if (s <= BREAK[0][0]) return 0; for (let i = 1; i < 4; i++) if (s <= BREAK[i][0]) return lerp(BREAK[i - 1][1], BREAK[i][1], (s - BREAK[i - 1][0]) / (BREAK[i][0] - BREAK[i - 1][0])); return 1 };
  /* the three pieces that do not belong: they go in the order in which the visitor takes them, else from the first to the third. The next one lifts a little */
  function oddOnes(k, dt) {
    const s = k * LONG, H = sort.hand; if (s < AT.broken) { turn[0] = 0; turn[1] = 1; turn[2] = 2; H.side.fill(0) } let n0 = 0, air = false;
    for (let n = 0; n < 3; n++) { gone[turn[n]] = part(s, OFF[n][0], OFF[n][1] - .003); rise3[turn[n]] = part(s, AT.sort - .10, AT.sort) * (n ? .35 + .65 * part(s, OFF[n - 1][0] + .10, OFF[n - 1][1]) : 1); if (gone[turn[n]] >= 1) n0 = n + 1; else if (gone[turn[n]] > 0) air = true }
    /* whose turn it is hops once, with a glint, when the picture has come to rest: at the beginning and after each piece. Then it lies still */
    if (s < AT.sort - .03 || n0 > 2 || air) { beck.n = -1; beck.t = 9 } else if (beck.n !== n0 && stage.k === stage.wish) { beck.n = n0; beck.t = dt && !held3.quiet ? 0 : 9 } else if (beck.t < BECK) beck.t += dt;
    const t = beck.t, up = t < .42 ? Math.sin(Math.PI * t / .42) : t < BECK ? .28 * Math.sin(Math.PI * (t - .42) / (BECK - .42)) : 0; let live = t < BECK;
    /* a piece in the hand: it lies under the finger, a little above the slices, until it is let go. Then it flies from there, or it goes back to its place */
    for (let i = 0; i < 3; i++) { const o = i * 3, at = H.off, mine = held3.i === i; H.glint[i] = i === turn[n0] && t < BECK ? Math.exp(-(((t - .26) / .11) ** 2)) : 0;
      if (gone[i] >= 1) { at[o] = at[o + 1] = at[o + 2] = 0; continue } if (gone[i] > 0) continue;
      if (mine) { sort.where(i, SPOT); if (!held3.set) held3.high = at[o + 1]; under(held3, SPOT.p.y - at[o + 1] + held3.high, v); if (!held3.set) { held3.set = true; held3.from.copy(v); held3.from.x -= wide3(at, o, 0); held3.from.z -= wide3(at, o, 1) } v.sub(held3.from); const l = Math.hypot(v.x, v.z), m = l > .62 ? .62 / l : 1, c = Math.cos(tray.yaw), n = Math.sin(tray.yaw); at[o] = (c * v.x - n * v.z) * m; at[o + 2] = (n * v.x + c * v.z) * m; at[o + 1] = held3.high; if (held3.high < .0515) { held3.high += (.052 - held3.high) * (1 - Math.exp(-dt * 16)); live = true } }
      else { const kept = asked.includes(i), back = kept ? 1 : Math.exp(-dt * 11); if (!kept && (at[o] || at[o + 2])) { at[o] *= back; at[o + 2] *= back; at[o + 1] *= back; if (Math.hypot(at[o], at[o + 2]) < .0006) at[o] = at[o + 1] = at[o + 2] = 0; else live = true } if (!kept && !at[o] && !at[o + 2]) { const d = (i === turn[n0] ? .034 * up : 0) - at[o + 1]; if (Math.abs(d) < .0004) at[o + 1] += d; else { at[o + 1] += d * (1 - Math.exp(-dt * 40)); live = true } } else if (kept && at[o + 1] < .034 && !mine) { at[o + 1] = Math.min(.034, at[o + 1] + dt * .30); if (at[o + 1] < .034) live = true } } }
    if (live) stage.moving = true; if (live || held3.i >= 0) stamp.n++;
  }
  const BECK = .78, asked = [], wide3 = (a, o, j) => { const c = Math.cos(tray.yaw), n = Math.sin(tray.yaw); return j ? -n * a[o] + c * a[o + 2] : c * a[o] + n * a[o + 2] };      // from the space of the tray to the scene
  const under = (h, y, o) => { ray.set(h.x, h.y, .5).unproject(camera).sub(eye).normalize(); return o.copy(eye).addScaledVector(ray, clamp((y - eye.y) / Math.min(-.08, ray.y), .2, 6)) };   // the place at this height under a point of the picture
  /* stop 1: the thread goes up, round the stalk, tightens; the stalk gives, the branch springs back, mango and thread fall */
  function mango(k, dt) {
    const P = PLACE, t = part(k, P.ready + S(.02), P.give), s = leaf; s.bend = t * t * (1.5 - .5 * t); s.picked = part(k, P.give, P.give + S(.03)); s.fall = part(k, P.give + S(.01), P.land - S(.06)); s.show = k < TAKE ? 1 : 0;
    const see = !!branch && k > SEEN.branch[0] && k < TAKE; if (branch) { branch.group.visible = see; branch.wood.visible = branch.leaves.visible = k < SEEN.branch[1]; branch.mango.count = k < SEEN.branch[1] ? 3 : 1 }
    if (see) { if (jumped) { branch.shake.reset(); s.shiver = s.swing = 0 } if (k < SEEN.branch[1] - S(.03)) stage.moving = branch.shake.step(s, dt); else { branch.shake.reset(); s.shiver = s.swing = 0; stage.moving = false } jumped = false; const hop = part(k, P.land - S(.06), P.land); branch.end.h = .030 * 4 * hop * (1 - hop); branch.at(s) } else { stage.moving = false; jumped = true }
    if (!branch || k <= P.lift || k >= P.land) { thread.air.off(); return }
    branch.stalkPoint(s, loopAt); const h = tall ? HAND.tall : HAND.wide, down = part(k, P.give + S(.02), P.land), u = hold.g * smooth((v2.copy(loopAt.p).project(camera).x - hold.x) / (tall ? .26 : .20));   // a hand on the other side of the stalk cannot hold the needle: it hangs where it was, and the branch still follows the hand
    needleAt.set(h[0], h[1] + lens.hand, h[2]).addScaledVector(DRAW, s.bend * (tall ? .10 : .20));
    if (u > .0005) { ray.set(hold.x, hold.y, .5).unproject(camera).sub(eye).normalize(); const d = (h[2] - eye.z) / Math.min(-.05, ray.z); hand.copy(eye).addScaledVector(ray, clamp(d, .5, 5)); if (hand.y < .3) hand.y = .3; const l = v.copy(hand).sub(loopAt.p).length(); if (l < .16) hand.copy(loopAt.p).addScaledVector(v, .16 / Math.max(l, .01)); needleAt.lerp(hand, u) }
    thread.air.set({ from: nee(k)[0], loop: loopAt, end: needleAt, gone: goneT(k)[0], slack: lerp(1, .55, smooth(part(k, P.wound, P.ready))) * (1 - smooth(part(k, P.ready, P.ready + S(.26)))), fall: down, to: thread.lengthAt(-2.62), behind: branch.middle(1, beside) });
  }
  function draw(dt) {
    const k = stage.k; place(k, dt); const now = k.toFixed(6) + tight.toFixed(3) + tall + hold.g.toFixed(3) + (hold.g ? hand.x.toFixed(4) + hand.y.toFixed(4) : '') + (stage.moving ? leaf.shiver.toFixed(4) + leaf.swing.toFixed(4) : '') + stamp.n; if ((now !== sig || stage.shadowDirty) && (calm > .7 || stage.k === stage.wish || stage.shadowDirty || ++odd % 2)) { renderer.shadowMap.needsUpdate = true; stage.shadows++; stage.shadowDirty = false; sig = now }
    renderer.info.reset(); renderer.render(scene, camera); stage.drew++;
  }
  const next = () => new Promise(r => { const c = new MessageChannel; c.port1.onmessage = r; c.port2.postMessage(0) });
  /* glide towards the wished place, then stop drawing altogether */
  function frame(t) {
    raf = 0; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; const d = stage.wish - stage.k, was = stage.k;
    stage.k = Math.abs(d) < .00006 || stage.pace > 99 ? stage.wish : stage.k + d * (1 - Math.exp(-dt * stage.pace * stage.soft)); if (stage.soft < 1) stage.soft = Math.min(1, stage.soft + dt / .2); const speed = Math.abs(stage.k - was) / dt, goal = clamp(speed * 7); tight += (goal - tight) * (1 - Math.exp(-dt * (goal > tight ? 14 : 4.5))); if (tight < .015) tight = 0;
    const g0 = hold.g; hold.g += ((hold.on ? 1 : 0) - hold.g) * (1 - Math.exp(-dt * (hold.on ? 16 : 5.5))); if (hold.g < .004 && !hold.on) hold.g = 0; else if (hold.g > .996 && hold.on) hold.g = 1;
    if (stage.k !== was || tight || hold.g !== g0 || stage.moving || need) { need = false; draw(dt); onframe?.(stage) }
    // a slow device gets fewer dots, then a shadow only every second picture
    if (dt > .024 && stage.k !== was) slow++; else slow = Math.max(0, slow - 2); if (slow > 30 && calm > .6) { slow = 0; calm *= .82; stage.resize(); if (calm < .6) slices?.half() }
    if (stage.k !== stage.wish || tight || hold.g !== g0 || stage.moving || need) run();
  }
  const run = () => { if (!raf && seen && stage.ready) raf = requestAnimationFrame(frame) };
  Object.assign(stage, {
    go(k) { stage.wish = clamp(k, 0, LAST); if (!raf) last = performance.now() - 16; run() }, jump(k) { stage.wish = stage.k = clamp(k, 0, LAST); tight = 0; jumped = need = true; run() }, again() { need = true; stage.shadowDirty = true; run() },
    grab(x, y) { hold.on = true; hold.x = x / W * 2 - 1; hold.y = 1 - y / H * 2; need = true; if (!raf) last = performance.now() - 16; run() }, letGo() { hold.on = false; run() }, get held() { return hold.on },
    visible(on) { seen = on; if (on) { need = true; run() } },
    resize(w = canvas.clientWidth, h = canvas.clientHeight) { if (!w || !h) return; const r = Math.min(devicePixelRatio || 1, ratio * calm); if (w === W && h === H && r === dpr) return; W = w; H = h; dpr = r; tall = w / h < .95; renderer.setPixelRatio(r); renderer.setSize(w, h, false); gu.uSweep.value = tall ? 1 / canvas.width : 0; gu.uView.value.set(canvas.width, canvas.height); camera.aspect = w / h; camera.fov = 0; plan(); need = true; run() },
    refit() { plan(); need = true; run() },
    /* what lies under this point of the canvas: 0, 1, 2 an odd piece that is still there, 3 the slice before the eye, -1 nothing. At least 48 pixels wide each */
    hit(x, y) {
      const s = stage.k * LONG; if (snap && s > AT.near - .1 && s < AT.crack) return snap.pick(x / W * 2 - 1, 1 - y / H * 2, 14) ? 3 : -1; if (!sort || s < AT.sort - .06 || s > AT.sorted) return -1;
      let best = -1, near = 9e9; for (let i = 0; i < 3; i++) if (gone[i] < .5) { sort.where(i, SPOT); v.copy(SPOT.p).project(camera); const px = (v.x * .5 + .5) * W, py = (.5 - v.y * .5) * H, r = Math.max(24, SPOT.r * .8 * H / (2 * Math.tan(camera.fov * Math.PI / 360) * eye.distanceTo(SPOT.p))), d = Math.hypot(px - x, py - y) / r; if (d < 1 && d < near) { near = d; best = i } } return best },
    /* the visitor sends this piece off: it becomes number n of the three to go, over the side to which it was pulled (-1, 0, 1) */
    take(i, n, side = 0) { const j = turn.indexOf(i); if (n < 0 || n > 2 || j < n) return false; turn.splice(j, 1); turn.splice(n, 0, i); if (sort) sort.hand.side[i] = side; asked.push(i); stamp.n++; stage.shadowDirty = need = true; run(); return true },
    /* nobody waits any more for a piece that was sent off */
    calm() { asked.length = 0; need = true; run() },
    /* a piece in the hand, at this point of the canvas; without a piece: the hand has let go */
    lift(i = -1, x = 0, y = 0) { if (i !== held3.i) { held3.i = i; held3.set = false; held3.high = 0 } held3.x = x / W * 2 - 1; held3.y = 1 - y / H * 2; need = true; stamp.n++; if (!raf) last = performance.now() - 16; run() },
    get order() { return turn }, get gone() { return gone },
    /* a point of the world in page pixels of the canvas */
    toScreen(p, o = {}) { v.copy(p).project(camera); o.x = (v.x * .5 + .5) * W; o.y = (-v.y * .5 + .5) * H; o.front = v.z < 1; return o },
    /* one picture that nobody sees, at place k and as act() makes it: the present one is painted over it in the same moment. For programs that are needed soon */
    unseen(k, act, undo) { const at = stage.k, j = jumped; stage.k = k; act(); stage.shadowDirty = true; draw(0); stage.k = at; undo(); jumped = j; stage.shadowDirty = true; draw(0); need = true; run() },
    /* a still at once, for the finished pictures and the tests */
    still(k) { stage.wish = stage.k = k; tight = 0; jumped = true; stage.shadowDirty = true; held3.quiet = true; draw(.016); held3.quiet = false },
    /* build every program and send every picture to the graphics chip before the first scroll */
    async warm() {
      const was = stage.k; for (const t of [jute, juteN, heapT, wood, floorT, gu.aoA.value, gu.aoB.value]) { renderer.initTexture(t); await next() }
      place(was, 0); const wait = LATER.filter(o => !o.visible).map(o => [o, o.parent]); for (const [o] of wait) o.removeFromParent();   // the programs of the later scenes come in more(): the one of the tray alone takes longer than all others together
      const vis = []; scene.traverse(o => { vis.push([o, o.visible]); o.visible = true }); await renderer.compileAsync(scene, camera); for (const [o, x] of vis) o.visible = x; for (const [o, p] of wait) p.add(o);
      stage.k = A(.18); stage.shadowDirty = true; draw(.016); renderer.getContext().flush(); await next(); stage.k = was; stage.shadowDirty = true; draw(.016); stage.ready = true; need = true; run();
    },
    /* what nobody needs for the first view: first the branch, then the loose slices, then the fresh ones. Every program is built and used once, in short tasks, long before it is seen */
    async more() {
      if (stage.asked) return; stage.asked = true; const still = o => o.traverse(x => { x.matrixAutoUpdate = false }), send = async list => { for (const t of new Set(list)) { renderer.initTexture(t); await next() } };
      const rehearse = async (places, act = () => { stage.shadowDirty = true; draw(0) }) => { for (const x of places) { await next(); const at = stage.k, b = leaf.shiver, c = leaf.swing, n = turn.slice(), sides = sort && sort.hand.side.slice(), hop = { ...beck }; stage.k = x; act(); stage.k = at; n.forEach((i, j) => { turn[j] = i }); if (sides) sort.hand.side.set(sides); jumped = true; act(); Object.assign(beck, hop); leaf.shiver = b; leaf.swing = c } stage.again() };
      let missing = null, data = null, b = null, f = null; const need = async what => { try { await what() } catch (e) { missing ||= e } };      // whatever does not arrive, the rest still runs
      for (const o of LATER) await renderer.compileAsync(o, camera, scene);
      await rehearse([Z(.62)]); tray.matrix(0, tray.mesh.matrix, 0);
      await need(async () => { const { loadBranch, createBranch } = await import('./branch.js'); data = await loadBranch(T, { base, fine, sharp: aniso }); await next();
        b = createBranch(T, { data, sun, fine, position: BRANCH, pull: new T.Vector3(-.88, -.24, -.12), reach: tall ? .13 : .20 }); b.group.visible = false; b.group.updateMatrixWorld(true); still(b.group); await send(b.textures); await renderer.compileAsync(b.group, camera, scene); scene.add(b.group); leafOne = b.fallen(new T.Vector3(-1.50, .004, 1.40), 2.35); leafOne.visible = false; leafOne.matrixAutoUpdate = false; scene.add(leafOne); branch = stage.branch = b; await rehearse([PLACE.ready]) });
      await need(async () => { const { createPour } = await import('./pour.js'), made = await createPour(stage); made.lay(camT); await next(); await renderer.compileAsync(pourGroup, camera, scene); made.mesh.matrixAutoUpdate = made.close.matrixAutoUpdate = false;
        await need(async () => { const { createFresh } = await import('./fresh.js'); f = await createFresh(T, { slices: made, tray, fine, peel: data?.skin }); made.startFrom(f); tray.matrix(0, tray.mesh.matrix, 0); if (b) f.receive(b, data); still(f.group); await send(f.textures); f.show(true); f.at(0, 0); await renderer.compileAsync(f.group, camera, scene); f.show(false); scene.add(f.group); fresh = stage.fresh = f });
        if (!f) { pourGroup.clear(); return }                                     // without their places on the tray the slices have nowhere to start from: the pile rises by itself
        slices = stage.slices = made; stage.pour = made.at; await rehearse([Z(.62), PLACE.sun, PLACE.land - S(.1), PLACE.open + S(.1)]);
        await need(async () => { const { createOdd } = await import('./odd.js'), o = await createOdd(T, { slices: made, fresh: f, tray, sun, fine, base }); still(o.group); o.show(true); await send(o.textures); await renderer.compileAsync(o.group, camera, scene); scene.add(o.group); sort = stage.sort = o; stage.seams.odd = POUR.start; await rehearse([PLACE.sort]) }); stage.sorted = true; stage.again();   // the odd pieces are there, or they will not come
        await need(async () => { const { createSnap } = await import('./snap.js'), o = await createSnap(T, { stage, fresh: f, pour: made, eye: new T.Vector3(-2, 1.5, 3), leave: sort }); await send(o.textures); await next(); o.group.visible = true; await renderer.compileAsync(o.group, camera, scene); o.show(true); o.group.visible = false; scene.add(o.group); snap = stage.snap = o; stage.seams.snap = PLACE.up; stage.seams.halves = lerp(POUR.start, POUR.end, o.gone); await rehearse([PLACE.near, S(AT.crack + .1)]) }) });
      stage.settled = true; stage.again();
      // the way through the whole story, worked out but not drawn: the browser gets to know the code before the first scroll. One place in each task
      await rehearse(Array.from({ length: 120 }, (_, i) => (i * 37 % 120 + .5) / 120), () => place(stage.k, 0)); if (missing) throw missing;
    },
    memory() { let tex = 0; for (const t of new Set([jute, juteN, heapT, wood, floorT, thread.lineT, ...(slices?.textures || []), ...(branch?.textures || []), ...(fresh?.textures || []), ...(sort?.textures || []), ...(snap?.textures || [])])) tex += t.image.width * t.image.height * (t.type === T.FloatType ? 16 : 4 * 4 / 3); const s = L.shadow.mapSize.x; return { textures: tex / 1048576, shadow: s * s * 4 / 1048576, screen: W * H * dpr * dpr * 4 * (4 + 4 + 1) / 1048576 } }
  });
  scene.updateMatrixWorld(); scene.traverse(o => { if (o.isMesh && o !== thread.needle || o.isLineSegments || o.isGroup) o.matrixAutoUpdate = false }); // almost nothing here moves as a whole
  stage.resize(); return stage;
}

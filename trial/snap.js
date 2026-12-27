/* One dried slice comes up from the tray, close to the eye, and snaps. Its skin and its outline come from the client's photos: see make_snap.py.

   const snap = await createSnap(T, { stage, tray: stage.pourAt.tray, fresh, pour });  scene.add(snap.group)
   snap.at(up, broken, p = 0)   up 0..1: it leaves the tray and is held before the camera; broken 0..1: it bends, breaks, the halves spring apart, all of it drops back on
                      the tray and lies still at 1. p: the time of the pour; the halves leave the tray with the others. No clock: runs both ways. Set camera and tray first.
   snap.pick(x, y, r)  is this place of the picture (-1..1, y up) on the slice, or nearer to it than r pixels?  snap.middle: where it is in the picture, the same measure
   eye, leave: from where the slice is chosen, and the odd pieces that must keep what they lie on
   snap.show(on)      off: draws nothing and gives the slice back to fresh.js
   snap.frame         where it is held: { x, y, high } for wide and tall pictures; high = part of the picture height it takes
   The slice is one of those that lie on the tray (snap.twin, a slice of the pour). While this one is drawn its twin is hidden here: its size in fresh.rest is set to nothing
   and pour.list says it is buried. Nothing has to be changed in fresh.js or pour.js; both are put right again at up = 0.
   One draw call, one more for the shadow. */
import { load } from './slices-b/slices.js';
import { LIE } from './tray.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t;
const CRUMBS = 20, PARTS = CRUMBS + 2, COLS = 9;                  // COLS: numbers of the pour for each slice, in fours
const V = [0, .035, .13, .30, .5, .70, .87, .965, 1], AT = .485, BAND = .036;   // rows across; where it breaks; how far fibres may reach over the break
const LINE = [.012, .004, -.012, .011, .006, -.016, -.008, .006, .002];   // the break, row by row: slanted and stepped, as brittle things break
const BOW = .52, BACK = Math.atan(BOW), TILT = .55;                   // how far it bends before it breaks
const T_ = { bend: .15, crack: .17, apart: .42, land: .72, still: .97 };                // places of broken; from the crack on the halves fall, faster and faster, as things do
const FRAME = { wide: { x: .19, y: .215, high: .36 }, tall: { x: .0, y: .252, high: .30 } };

export async function createSnap(T, { stage, tray = stage.pourAt.tray, camera = stage.camera, fresh, pour, seed = 21, eye = camera.position, leave = null } = {}) {
  const at_ = f => new URL(f, import.meta.url).href, L = new T.TextureLoader, tex = (f, c) => L.loadAsync(at_(f)).then(t => { t.flipY = false; t.anisotropy = stage.fine ? 8 : 4; t.colorSpace = c ? T.SRGBColorSpace : T.NoColorSpace; return t });
  const [J, map, relief, d0] = await Promise.all([fetch(at_('snap.json')).then(r => r.json()), tex('snap.webp', 1), tex('snap-n.webp'), load(T, pour.detail)]), dh = await load(T, 'high', { like: d0 });
  let s = seed; const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }, S = v => (R() * 2 - 1) * v;
  let since = performance.now(); const breathe = () => performance.now() - since < 7 ? null : new Promise(r => { const c = new MessageChannel; c.port1.onmessage = () => { since = performance.now(); r() }; c.port2.postMessage(0) });

  /* ---------- what lies on the tray: a map of heights with the name of the slice on top ---------- */
  const rest = fresh.rest.image.data, data = pour.data, count = pour.count, gridOf = (d, name) => { const D = d.J.detail[name], H = D.rows / 2; return { R: D.rows, H, C: D.cols, a: d.table.image.data, u: D.u.map(x => x * 2), t: Array.from({ length: H }, (_, r) => clamp((D.v[r] * 2048 - 2.5) / 147)) } };
  const G = gridOf(dh, 'high'), one = i => { const o = (i * COLS + 6) * 4, z = data[o + 2] * rest[i * 16 + 11]; return { k: data[o + 3] >> 1, mir: data[o + 3] % 2 ? -1 : 1, z, w: z * (data[o + 7] % 1), color: [data[o + 4], data[o + 5], data[o + 6]] } };
  const N = 128, cell = 1 / N, bowl = r => r < .30 ? r * .02 : r < .385 ? .006 + (r - .30) * .235 : r < .425 ? .026 + (r - .385) * .65 : .052 + (r - .425) * 1.3, H = new Float32Array(N * N), who = new Int16Array(N * N).fill(-1), cellOf = v => clamp(Math.floor((v + .5) * N), 0, N - 1);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = bowl(Math.hypot((i + .5) * cell - .5, (j + .5) * cell - .5));
  const v = new T.Vector3, v2 = new T.Vector3, q0 = new T.Quaternion, q1 = new T.Quaternion, q2 = new T.Quaternion, E = new T.Euler, X = new T.Vector3(1, 0, 0), M4 = new T.Matrix4;
  const lay = (skip, H, who, cells) => { for (let i = 0; i < count; i++) if (i !== skip) { const o = one(i), b = i * 16; q0.set(rest[b + 12], rest[b + 13], rest[b + 14], rest[b + 15]); for (let c = 0; c < G.C - 1; c++) for (let r = 0; r < G.R; r++) { const a = (o.k * G.C * (G.R + 1) + c * (G.R + 1) + r) * 4, e = a + (G.R + 1) * 4; for (let g = 0; g < 2; g++) { v.set(mix(G.a[a], G.a[e], g / 2) * o.z, mix(G.a[a + 1], G.a[e + 1], g / 2) * o.z, mix(G.a[a + 2], G.a[e + 2], g / 2) * o.mir * o.w).applyQuaternion(q0); const x = cellOf(v.z + rest[b + 10]) * N + cellOf(v.x + rest[b + 8]), y = v.y + rest[b + 9]; if (cells) cells[i]++; if (y > H[x]) { H[x] = y; who[x] = i } } } } };
  await breathe(); lay(-1, H, who);
  /* the twin: lies on top, hollow side up, long, near the middle and the eye, not cut from this mango */
  const seen = new Float32Array(count); for (let i = 0; i < N * N; i++) if (who[i] >= 0) seen[who[i]]++;
  const cut = new Set(fresh.pieces.map(b => b.id)), eyeIn = v2.copy(eye).applyMatrix4(tray.matrix(0, M4, 0).invert()).setY(0).normalize().clone(); let twin = -1, best = -1; const spots = leave ? [0, 1, 2].map(n => [leave.poses[n * 10], leave.poses[n * 10 + 2], n === 1 ? .06 : .10]) : [], held_ = i => !!leave && leave.pieces.some(p => p.touches.includes(i));   // leave: what odd.js has laid on the slices stays as it is
  for (let i = 0; i < count; i++) { const o = one(i), b = i * 16; if (o.mir < 0 || cut.has(i) || held_(i) || spots.some(([x, z, r]) => Math.hypot(rest[b + 8] - x, rest[b + 10] - z) < r + .03)) continue; q0.set(rest[b + 12], rest[b + 13], rest[b + 14], rest[b + 15]); v.set(0, 1, 0).applyQuaternion(q0); if (v.y < .7) continue; const r = Math.hypot(rest[b + 8], rest[b + 10]), near = rest[b + 8] * eyeIn.x + rest[b + 10] * eyeIn.z, sc = seen[i] / (N * N) * 160 + (r < .30 ? 0 : (.30 - r) * 6) + near * 1.0 + ([0, 1, 2, 4, 7, 10].includes(o.k) ? .4 : 0) - Math.abs(o.color[0] - .72) * 2; if (sc > best) { best = sc; twin = i } }
  await breathe(); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = bowl(Math.hypot((i + .5) * cell - .5, (j + .5) * cell - .5)); lay(twin, H, who);
  const tw = one(twin), tb = twin * 16, tp = new T.Vector3(rest[tb + 8], rest[tb + 9], rest[tb + 10]), tq = new T.Quaternion(rest[tb + 12], rest[tb + 13], rest[tb + 14], rest[tb + 15]), keep = [rest[tb + 11], pour.list[twin].t3, pour.list[twin].y];

  /* ---------- the two shapes: how it lies on the tray, and as the photo shows it. x along it, y out of the hollow, z to the free edge ---------- */
  const O = J.outline, edge = (u, j) => { const f = clamp(u) * (O.length - 1), i = Math.min(O.length - 2, f | 0); return mix(O[i][j], O[i + 1][j], f - i) };
  const U = u => .045 + .945 * u, tip = u => { const e = clamp(Math.min(u / .075, (1 - u) / .06)); return .34 + .66 * Math.sqrt(1 - (1 - e) ** 2) }, W_ = (u, v) => .5 + (v - .5) * tip(u), rough = (u, a) => a ? .0045 * Math.sin(u * 39 + 1) + .0035 * Math.sin(u * 63 + 2.2) : .0035 * Math.sin(u * 34) + .003 * Math.sin(u * 71 + 1);   // the ends are blunt and round
  const held = (u0, v0, out) => {                                 // the hollow side
    const u = U(u0), v = W_(u0, v0), ax = edge(u, 0), az = edge(u, 1), bx = edge(u, 2), bz = edge(u, 3), w = Math.hypot(ax - bx, az - bz), t = 2 * v - 1, e = Math.abs(t), end = 2 * u - 1, g = .30 + .12 * Math.sin(u * 5 + .6), q = t > g ? (t - g) / (1 - g) : (g - t) / (1 + g);   // g: the groove runs nearer to the skin; to the free edge the slice is a broad flat lip
    out[0] = mix(ax, bx, v); out[2] = mix(az, bz, v) * .92 + rough(u, v < .5) * (2 * v - 1) ** 6; out[1] = w * (.45 + .55 * smooth(Math.min(u0 / .16, (1 - u0) / .16))) * ((t > g ? .27 * q ** 1.7 : .15 * q ** 2.0) + .36 * t * Math.sin((u - .46) * 3.0)) + .085 * end * end + .030 * Math.sin(u * 6.6 + .4) + e ** 4 * (.009 * Math.sin(u * 17 + 2 + t) + .005 * Math.sin(u * 37 + 2 * t)) + .003 * Math.sin(t * 8 + u * 5) - .055; return out;
  };
  const Lw = (() => { let a = 9, b = -9; for (let c = 0; c < G.C; c++) for (let r = 0; r < G.R; r++) { const x = G.a[(tw.k * G.C * (G.R + 1) + c * (G.R + 1) + r) * 4]; a = Math.min(a, x); b = Math.max(b, x) } return (b - a) * tw.z * 1.04 })();
  const lying = (u, v, side, out) => { let c = 0; while (c < G.C - 2 && G.u[c + 1] < u) c++; let r = 0; while (r < G.H - 2 && G.t[r + 1] < v) r++; const f = clamp((u - G.u[c]) / (G.u[c + 1] - G.u[c])), g = clamp((v - G.t[r]) / (G.t[r + 1] - G.t[r])), get = (c, r, j) => G.a[(tw.k * G.C * (G.R + 1) + c * (G.R + 1) + (side ? G.R - 1 - r : r)) * 4 + j]; for (let j = 0; j < 3; j++) out[j] = mix(mix(get(c, r, j), get(c + 1, r, j), f), mix(get(c, r + 1, j), get(c + 1, r + 1, j), f), g) * (j === 2 ? tw.w : tw.z); return out };
  const A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0], D_ = [0, 0, 0], e_ = .012, normal = (f, u, v, sign) => { const u0 = clamp(u - e_), u1 = clamp(u + e_), v0 = clamp(v - e_ * 2), v1 = clamp(v + e_ * 2); f(u1, v, A); f(u0, v, B); f(u, v1, C); f(u, v0, D_); const a = A[0] - B[0], b = A[1] - B[1], c = A[2] - B[2], d = C[0] - D_[0], e = C[1] - D_[1], g = C[2] - D_[2], x = b * g - c * e, y = c * d - a * g, z = a * e - b * d, l = Math.hypot(x, y, z) * sign || 1; return [x / l, y / l, z / l] };
  const thick = (u, v) => (.0100 - .0058 * Math.abs(2 * v - 1) ** 2.2) * (1 + .22 * Math.sin(u * 23 + v * 5)) * (.55 + .45 * smooth(Math.min(u, 1 - u) / .05));
  const point = (u, v, side) => {                                 // place and turn of both shapes; side 0 hollow, 1 back
    const a = [0, 0, 0]; held(u, v, a); const n = normal(held, u, v, 1); if (side) { const h = thick(u, v), o = smooth((v - .82) / .18) * tip(u), g = U(u); a[0] += -n[0] * h + (edge(g, 4) - edge(g, 2)) * o; a[1] -= n[1] * h + .006 * o; a[2] += -n[2] * h + (edge(g, 5) - edge(g, 3)) * o }
    const b = [0, 0, 0], q = [0, 0, 0]; lying(u, v, side, b); lying(u, v, 1 - side, q); let m = normal((u, v, o) => lying(u, v, side, o), u, v, 1); if ((m[0] * (b[0] - q[0]) + m[1] * (b[1] - q[1]) + m[2] * (b[2] - q[2])) * (side ? -1 : 1) < 0) m = m.map(x => -x); return { a, b, n: side ? n.map(x => -x) : n, m: side ? m.map(x => -x) : m };
  };
  const pa = [], na = [], pb = [], nb = [], uv = [], kk = [], ix = [], [y0, hf, y1, hs, y2, hb] = J.rows, [tw_, th_] = J.size, row = (kind, v) => (kind === 1 ? y2 + 1.5 + v * (hb - 3) : kind === 3 ? y1 + 1.5 + v * (hs - 3) : y0 + 1.5 + v * (hf - 3)) / th_;
  const put = (p, part, kind, u, v, w, n = p.n, m = p.m) => { pa.push(...p.a); na.push(...n); pb.push(...p.b); nb.push(...m); uv.push(clamp(U(u), .001, .999), row(kind, kind < 2 ? W_(u, w) : w)); kk.push(part, kind, u, v); return pa.length / 3 - 1 }, quad = (a, b, c, d) => ix.push(a, b, c, b, d, c);
  const lineAt = v => { let i = 0; while (i < V.length - 2 && V[i + 1] < v) i++; return AT + mix(LINE[i], LINE[i + 1], clamp((v - V[i]) / (V[i + 1] - V[i]))) }, NC = stage.fine ? 22 : 19, across = (a, b) => { const l = Math.hypot(...a.map((x, j) => x - b[j])) || 1; return a.map((x, j) => (x - b[j]) / l) }, both = (a, b) => { const n = a.map((x, j) => x + b[j]), l = Math.hypot(...n) || 1; return n.map(x => x / l) };
  for (let part = 0; part < 2; part++) {
    const us = (c, v) => { const l = lineAt(v), n = NC, a = l - BAND, b = l + BAND; if (part === 0) return c <= n ? a * (c / n) ** 1.3 : c === n + 1 ? l : b; return c === 0 ? a : c === 1 ? l : 1 - (1 - b) * (1 - (c - 2) / n) ** 1.3 }, cols = NC + 3, F = [], K = [], P = [[], []];
    for (let c = 0; c < cols; c++) { F.push([]); K.push([]); P[0].push([]); P[1].push([]); for (let r = 0; r < V.length; r++) { const u = us(c, V[r]), p = point(u, V[r], 0), b = point(u, V[r], 1); P[0][c].push(p); P[1][c].push(b); F[c].push(put(p, part, 0, u, V[r], V[r])); K[c].push(put(b, part, 1, u, V[r], V[r])) } }
    await breathe();
    for (let c = 0; c < cols - 1; c++) for (let r = 0; r < V.length - 1; r++) { quad(F[c][r], F[c + 1][r], F[c][r + 1], F[c + 1][r + 1]); quad(K[c][r], K[c][r + 1], K[c + 1][r], K[c + 1][r + 1]) }
    for (const [r, r1, kind] of [[0, 1, 2], [V.length - 1, V.length - 2, 3]]) { let was = null; for (let c = 0; c < cols; c++) { const f = P[0][c][r], b = P[1][c][r], u = us(c, V[r]), n = across(f.a, P[0][c][r1].a), m = across(f.b, P[0][c][r1].b), now = [put(f, part, kind, u, V[r], kind === 3 ? .10 : .01, both(n, f.n), both(m, f.m)), put(b, part, kind, u, V[r], kind === 3 ? .92 : .075, both(n, b.n), both(m, b.m))]; if (was) quad(was[0], now[0], was[1], now[1]); was = now } }
    { const c = part ? cols - 1 : 0, c1 = part ? cols - 2 : 1; let was = null; for (let r = 0; r < V.length; r++) { const f = P[0][c][r], b = P[1][c][r], u = us(c, V[r]), n = across(f.a, P[0][c1][r].a), m = across(f.b, P[0][c1][r].b), now = [put(f, part, 2, u, V[r], V[r], both(n, f.n), both(m, f.m)), put(b, part, 2, u, V[r], V[r], both(n, b.n), both(m, b.m))]; if (was) quad(was[0], now[0], was[1], now[1]); was = now } }
    /* the broken face, drawn in three steps through the thickness so that threads can stand out of it */
    { const n = [part ? -1 : 1, 0, 0]; let was = null; for (let r = 0; r < V.length; r++) { const u = lineAt(V[r]) + (part ? .004 : -.004), f = point(u, V[r], 0), b = point(u, V[r], 1), now = []; for (let j = 0; j < 3; j++) { const w = j / 2, o = { a: f.a.map((x, i) => mix(x, b.a[i], w)), b: f.b.map((x, i) => mix(x, b.b[i], w)) }; if (j === 1) o.a[0] += (part ? 1 : -1) * (.004 + .006 * R()); now.push(put(o, part, 4, w, V[r], 0, n, n)) } if (was) for (let j = 0; j < 2; j++) quad(was[j], was[j + 1], now[j], now[j + 1]); was = now } }
  }
  /* crumbs: small chips with flat sides, longer along the fibre, and a few loose threads */
  const crumbs = [], ico = new T.IcosahedronGeometry(1, 0).attributes.position; for (let i = 0; i < CRUMBS; i++) {
    const v = .06 + .88 * R(), thread = i % 6 === 5, big = i < 4 ? 1 : .2 + .5 * R(), z = thread ? [.022 + .012 * R(), .0014, .0014] : [.020 * big, .009 * (.5 + .5 * big), .014 * big], p = [0, 0, 0]; held(lineAt(v), v, p); p[1] -= .012; crumbs.push({ p, z, thread });
    const w = new Map, shape = []; for (let j = 0; j < 60; j++) { const key = [0, 1, 2].map(x => ico.array[j * 3 + x].toFixed(3)).join(); if (!w.has(key)) w.set(key, .62 + .55 * R()); const f = w.get(key); shape.push([0, 1, 2].map(x => ico.array[j * 3 + x] * f * z[x])) }
    for (let j = 0; j < 60; j += 3) { const [a, b, c] = [shape[j], shape[j + 1], shape[j + 2]], n = v2.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize().toArray(); for (const q of [a, b, c]) ix.push(put({ a: q, b: q.map(x => x * Lw), n, m: n }, i + 2, 5, .4 + .3 * v + q[0] * .8, v, clamp(.2 + .6 * v + q[2] * 2, .02, .98))) }
  }
  const geo = new T.BufferGeometry, F32 = (a, n) => new T.BufferAttribute(new Float32Array(a), n); geo.setAttribute('position', F32(pa, 3)); geo.setAttribute('normal', F32(na, 3)); geo.setAttribute('pb', F32(pb, 3)); geo.setAttribute('nb', F32(nb, 3)); geo.setAttribute('uv', F32(uv, 2)); geo.setAttribute('kind', F32(kk, 4)); geo.setIndex(ix); geo.boundingSphere = new T.Sphere(new T.Vector3, 9);
  const LV = geo.attributes.kind.array; { const a = new Float32Array(LV.length / 4); for (let i = 0; i < a.length; i++) a[i] = LV[i * 4 + 1] < 4 ? LV[i * 4 + 2] - lineAt(LV[i * 4 + 3]) : 9; geo.setAttribute('away', new T.BufferAttribute(a, 1)) }

  /* ---------- colour and light ---------- */
  const own = { uP: { value: new Float32Array(PARTS * 4) }, uQ: { value: new Float32Array(PARTS * 4) }, uL: { value: Lw }, uShape: { value: 0 }, uBend: { value: 0 }, uCrack: { value: 0 }, uNear: { value: 0 }, uOld: { value: 1 }, uGround: { value: new T.Vector4 }, uMean: { value: new T.Vector3(...J.mean) }, uGain: { value: new T.Vector3(1, 1, 1) }, map: { value: map }, relief: { value: relief }, uGlow: { value: 1 } };
  const MOVE = /* glsl */`
attribute vec3 pb, nb; attribute vec4 kind; attribute float away; uniform vec4 uP[${PARTS}], uQ[${PARTS}]; uniform float uL, uShape, uBend, uCrack;
vec3 turned(vec4 q, vec3 v){ vec3 t = 2. * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
vec3 placed(out vec3 n){ int i = int(kind.x + .5); vec3 p = mix(pb, position * uL, uShape); n = normalize(mix(nb, normal, uShape));
  if (i < 2) { float x = (p.x - ${((AT - .5) * 1).toFixed(4)} * uL) / uL, r = sqrt(x * x + .0009); p.y += uBend * uL * (r - .03); n = normalize(vec3(n.x - uBend * x / r * n.y, n.yz)); if (kind.y > 3.5 && uCrack < .5) p = vec3(0.); }
  n = turned(uQ[i], n); return uP[i].xyz + turned(uQ[i], p) * uP[i].w; }`;
  const mat = new T.ShaderMaterial({ lights: true, side: T.DoubleSide, alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: Object.assign(T.UniformsUtils.merge([T.UniformsLib.lights]), own),
    vertexShader: `#include <common>
      #include <shadowmap_pars_vertex>
      ${MOVE} varying vec3 vN, vW; varying vec2 vU; varying vec4 vK; varying float vAway;
      void main(){ vec3 n; vec3 transformed = placed(n); vN = n; vW = transformed; vU = uv; vK = kind; vAway = away; vec4 worldPosition = vec4(transformed + n * .004, 1.); vec4 mvPosition = viewMatrix * vec4(transformed, 1.);
      #undef HAS_NORMAL
      #include <shadowmap_vertex>
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      { mat4 S = directionalShadowMatrix[0]; vDirectionalShadowCoord[0].z -= length(vec3(S[0][2], S[1][2], S[2][2])) * .0075; }   // thin things let the light through to their far side
      #endif
      gl_Position = projectionMatrix * mvPosition; }`,
    fragmentShader: `#include <common>
      #include <bsdfs>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      uniform sampler2D map, relief; uniform float uCrack, uNear, uGlow, uOld; uniform vec3 uGain, uMean; varying vec3 vN, vW; varying vec2 vU; varying vec4 vK; varying float vAway;
      float hs(float n){ return fract(sin(n * 91.7 + 3.1) * 4375.5); } float ns(float x){ float i = floor(x), f = x - i; return mix(hs(i), hs(i + 1.), f * f * (3. - 2. * f)); }
      // where the break runs, finer than the corners of the shape: small teeth, and here and there a thread that was pulled out of the other half
      float teeth(float v, float k){ float a = (ns(v * 30. + k * 7.) - .5) * .011 + (ns(v * 85. + k) - .5) * .004, x = v * 30. + k * 3.3, i = floor(x), h = hs(i + 11.), f = abs(x - i - .5) * 2.; if (h > .70) a += (hs(i + 40.) > .5 ? 1. : -1.) * (.010 + .022 * hs(i + 70.)) * smoothstep(.50, .0, f); return a; }
      void main(){
        float kind = floor(vK.y + .5), part = vK.x, open = 1., torn = 0.; vec3 view = normalize(cameraPosition - vW), N = normalize(vN);
        if (uCrack > .5 && kind < 3.5) { float d = (vAway - teeth(vK.w, kind == 1. ? 1. : 0.)) * (part < .5 ? -1. : 1.), w = max(fwidth(vAway), 1e-5); open = clamp(d / w + .5, 0., 1.); if (open <= 0.) discard; torn = smoothstep(.026, .0, d + .026 * (ns(vK.w * 75. + part * 9.) - .35)) * (kind < 1.5 ? 1. : .35) * mix(.2, 1., uNear); }
        vec2 at = vU; if (kind == 4.) at = vec2(.30 + vK.w * .42 + .012 * vK.z, (30. + 46. * vK.z) / ${th_.toFixed(1)});
        vec3 c = texture2D(map, at).rgb, e = texture2D(relief, at).xyz; float thin = e.z;
        if (kind == 4.) { float line_ = ns(vK.w * 150.), dot_ = ns(vK.w * 70. + 9.) * ns(vK.z * 5. + vK.w * 40.); c = mix(c, vec3(.98, .72, .36), .70) * (.74 + .32 * line_ + .26 * dot_); c = mix(c, vec3(.30, .15, .065), smoothstep(.84, 1., vK.z) * .6); thin = .5; e.xy = vec2(.5 + (line_ - .5) * .5, .5); }
        if (kind == 3.) c = mix(c * 1.35, vec3(.60, .40, .20), .30 + .55 * smoothstep(.35, .75, ns(vK.z * 14. + 3.))); if (kind == 2.) { c = mix(c, vec3(.74, .56, .31), .20); thin = .85; } if (kind == 5.) { c = mix(c, vec3(.74, .54, .27), .4); thin = .5; }
        c = mix(c, mix(c, vec3(.66, .46, .21), .5) * (.64 + .34 * ns(vK.w * 110.)), torn * .75);
        if (uOld > 0.) { float g = dot(c, vec3(.3, .59, .11)) / dot(uMean, vec3(.3, .59, .11)); c = mix(c, uMean * mix(1.18, clamp(g, .7, 1.4), .30), uOld * .85); }   // among the others it is as plain as they are
        c *= uGain;
        // small relief, turned into the picture with the way the skin runs over it
        if (kind < 1.5) { vec3 dx = dFdx(vW), dy = dFdy(vW); vec2 ux = dFdx(vU), uy = dFdy(vU); vec3 a = cross(dy, N), b = cross(N, dx), t = a * ux.x + b * uy.x, s = a * ux.y + b * uy.y; float l = inversesqrt(max(max(dot(t, t), dot(s, s)), 1e-20)); N = normalize(N - (t * (e.x - .5019) + s * (e.y - .5019)) * l * .8 * mix(.2, 1., uNear)); }
        if (dot(N, view) < 0.) { if (kind > 3.5) N = -N; else if (uCrack > .5 && kind < 1.5 && torn > .05) { N = -N; c = vec3(.62, .42, .19) * uGain * (.52 + .4 * ns(vK.w * 110.)); } }
        vec3 sun = directionalLights[0].direction; sun = (inverse(viewMatrix) * vec4(sun, 0.)).xyz; float raw = dot(N, sun), wrap = .04 + .14 * thin + .35 * uOld, lit = mix(getShadowMask(), 1., uNear);
        vec3 key = directionalLights[0].color * saturate((raw + wrap) / (1. + wrap)) * lit, sky = mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, N.y * .5 + .5), below = mix(hemisphereLights[0].skyColor, hemisphereLights[0].groundColor, N.y * .5 + .5);
        float hollow = kind < .5 ? mix(.80, 1., pow(abs(vK.w * 2. - 1.), 1.5)) : 1.; vec3 light = (key + sky * hollow) / PI;
        if (kind == 4.) light = max(light, vec3(.80, .76, .70) * mix(.55, 1., uNear)); float lum = dot(light, vec3(.3, .59, .11)), day = smoothstep(.05, 1.05, lum); vec3 o = mix(c * mix(mix(.42, .34, uNear), mix(1.30, 1.06, uNear), day) * mix(vec3(1., .975, .94), vec3(1.05, 1., .92), day), c * light * mix(1.25, 1.06, uNear), mix(.25, .72, uNear));
        // light that comes through from behind: the bright ground, and the sun where it falls on the far side. It turns amber on its way, threads stay dark
        vec3 behind = below * 1.15 + directionalLights[0].color * (saturate(-raw) + .10) * lit; o += c * vec3(1.02, .74, .40) * behind / PI * thin * thin * uGlow * mix(.25, 1., uNear);
        float top = max(o.r, .001); o *= top < .82 ? 1. : (1. - .18 * exp((.82 - top) / .18)) / top;
        gl_FragColor = vec4(o, open);
        #include <colorspace_fragment>
      }` });
  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide }); depth.onBeforeCompile = x => { Object.assign(x.uniforms, own); x.vertexShader = x.vertexShader.replace('#include <common>', '#include <common>\n' + MOVE).replace('#include <begin_vertex>', 'vec3 nn; vec3 transformed = placed(nn); if (uGround.w > 0.) { float up_ = transformed.y - uGround.y; transformed.xz += uGround.xz * up_; transformed.y = uGround.y + up_ * (1. - uGround.w); }').replace('void main() {', 'uniform vec4 uGround; void main() {') }; depth.customProgramCacheKey = () => 'snap-shadow';
  const mesh = new T.Mesh(geo, mat); mesh.customDepthMaterial = depth; mesh.castShadow = true;   // it takes no shadow: the odd pieces would lay theirs on the halves, which are to be found at one glance
  mesh.frustumCulled = false; mesh.name = 'snap'; mesh.matrixAutoUpdate = false; const group = new T.Group; group.name = 'snap'; group.matrixAutoUpdate = false; group.add(mesh); group.visible = false;

  /* ---------- where everything comes to lie, in the space of the tray ---------- */
  const inside = [[], []]; for (let i = 0; i < pa.length / 3; i++) if (kk[i * 4] < 2 && kk[i * 4 + 1] < 2) inside[kk[i * 4]].push(pa[i * 3] * Lw, pa[i * 3 + 1] * Lw, pa[i * 3 + 2] * Lw);
  const mid = inside.map(a => { const m = [0, 0, 0]; for (let i = 0; i < a.length; i++) m[i % 3] += a[i] / a.length * 3; return new T.Vector3(...m) });
  const lies = (a, m, q, x, z, into) => { const gap = []; for (let i = 0; i < a.length; i += 3) { v.set(a[i] - m.x, a[i + 1] - m.y, a[i + 2] - m.z).applyQuaternion(q); gap.push(H[cellOf(v.z + z) * N + cellOf(v.x + x)] - v.y) } gap.sort((a, b) => b - a); return gap[gap.length * into | 0] };
  /* the halves fall to the near side of the pile, on top of it, hollow side up, one beside the other, clear of the odd pieces: there the eye finds them again. ex, ez: a place seen from the camera, right and towards it */
  const half = [], ey = Math.atan2(eyeIn.x, eyeIn.z), place = (ex, ez) => [Math.cos(ey) * ex + Math.sin(ey) * ez, -Math.sin(ey) * ex + Math.cos(ey) * ez];
  for (let part = 0; part < 2; part++) { let low = 9, o = null; for (let n = 0; n < 110; n++) { if (n % 12 === 0) await breathe(); const g = part ? 1 : -1, ex = .02 + g * (.045 + .13 * R()), ez = .02 + .25 * R(), [x, z] = place(ex, ez); if (Math.hypot(x, z) > .31) continue; q0.setFromEuler(E.set(.28 + S(.22), ey - .5 + S(.55), S(.22), 'YXZ')); const y = lies(inside[part], mid[part], q0, x, z, .015), tight = lies(inside[part], mid[part], q0, x, z, .6), c = (y - tight) * 1.2 - y * .55 - ez * .10 + spots.reduce((a, [X, Z, r]) => a + Math.max(0, r + .055 - Math.hypot(x - X, z - Z)), 0) + (part ? Math.max(0, .125 - Math.hypot(x - half[0].p.x, z - half[0].p.z)) : 0); if (c < low) { low = c; o = { p: new T.Vector3(x, y, z), q: q0.clone() } } } half.push(o);
    /* the second one may lie on the first */ for (let i = 0; i < inside[part].length; i += 3) { v.fromArray(inside[part], i).sub(mid[part]).applyQuaternion(o.q).add(o.p); const x = cellOf(v.z) * N + cellOf(v.x); H[x] = Math.max(H[x], v.y) } }
  for (const [i, c] of crumbs.entries()) { const a = R() * 6.283, r = .03 + .10 * R() ** .8, x = (half[0].p.x + half[1].p.x) / 2 + Math.cos(a) * r, z = (half[0].p.z + half[1].p.z) / 2 + Math.sin(a) * r, k = Math.min(1, .36 / Math.hypot(x, z)); q0.setFromEuler(E.set(S(.3), R() * 6.283, S(.3), 'YXZ')); c.end = { p: new T.Vector3(x * k, H[cellOf(z * k) * N + cellOf(x * k)] + c.z[1] * Lw * .7, z * k), q: q0.clone() }; c.t = T_.crack + .008 * R(); c.land = .52 + .34 * R(); c.out = new T.Vector3(S(.060), S(.030) + .014, S(.03)); c.axis = new T.Vector3(S(1), S(1), S(1)).normalize(); c.spin = S(16) }

  /* ---------- the movement ---------- */
  own.uGain.value.set(1, 1, 1); const gain = [1, 1, 1], gain0 = [0, 1, 2].map(j => clamp(tw.color[j] * LIE * .98 / J.mean[j], .4, 2.4));
  const camP = new T.Vector3, camQ = new T.Quaternion, trayQ = new T.Quaternion, hp = new T.Vector3, hq = new T.Quaternion, base = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), J.turn).multiply(new T.Quaternion().setFromAxisAngle(X, Math.PI / 2)), a0 = new T.Vector3, a1 = new T.Vector3, c0 = new T.Vector3, bq = new T.Quaternion, wp = new T.Vector3, wq = new T.Quaternion, AX = [new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0)], UP = AX[2], arcs = [0, 1, 2].map(i => new T.Vector4().fromArray(data, (twin * COLS + i) * 4)), side = data[(twin * COLS + 8) * 4], breakAt = new T.Vector3((AT - .5) * Lw, -.02 * Lw, 0), handle = [new T.Vector3, new T.Vector3, new T.Vector3], flat = [new T.Vector2, new T.Vector2, new T.Vector2], middle = { x: 0, y: 0, half: 0 }; { const p = [0, 0, 0]; [.10, .5, .92].forEach((u, i) => { held(u, .5, p); handle[i].fromArray(p).multiplyScalar(Lw) }) }
  const P = own.uP.value, Q = own.uQ.value; let on = true, hidden = false;
  /* the slices on which the halves come down: hit, they jump by a few millimetres and lie as before (their places are the table of fresh.js) */
  const near3 = []; for (let i = 0; i < count; i++) if (i !== twin && !held_(i)) { const b = i * 16, d = Math.min(...half.map(h => Math.hypot(rest[b + 8] - h.p.x, rest[b + 10] - h.p.z))); near3.push([d, b, rest[b + 9], half.map(h => Math.hypot(rest[b + 8] - h.p.x, rest[b + 10] - h.p.z)).indexOf(d)]) } near3.sort((a, b) => a[0] - b[0]); near3.length = 5; let jolt = 0;
  const nudge = s => { if (s === jolt) return; jolt = s; for (const [n, [, b, y]] of near3.entries()) { const t = s * 1.25 - n * .05; rest[b + 9] = y + (t > 0 && t < 1 ? (.013 - .0015 * n) * Math.sin(Math.PI * Math.min(1, t * 1.7)) + .003 * Math.sin(Math.PI * clamp((t - .59) / .41)) : 0) } fresh.rest.needsUpdate = true };
  const swap = hide => { if (hidden === hide) return; hidden = hide; rest[tb + 11] = hide ? 1e-5 : keep[0]; fresh.rest.needsUpdate = true; pour.list[twin].t3 = hide ? -1 : keep[1]; pour.list[twin].y = hide ? -9 : keep[2] };
  const set = (i, p, q, size = 1) => { i *= 4; P[i] = p.x; P[i + 1] = p.y; P[i + 2] = p.z; P[i + 3] = size; Q[i] = q.x; Q[i + 1] = q.y; Q[i + 2] = q.z; Q[i + 3] = q.w };
  const spring = x => x <= 0 ? 0 : 1 - Math.exp(-5.5 * x) * Math.cos(11 * x);
  const flies = (t, out, sink) => { const [a, b, c] = arcs; if (t < b.w) { const l = b.w - a.w, u = (t - a.w) / l; out.set(mix(a.x, b.x, u), mix(a.y, b.y, u) + 31 * l * l * u * (1 - u), mix(a.z, b.z, u)) } else { const l = Math.max(1e-5, c.w - b.w), u = clamp((t - b.w) / l); out.set(mix(b.x, c.x, u), mix(b.y, c.y, u) + 31 * l * l * u * (1 - u) - Math.max(0, t - c.w) * sink, mix(b.z, c.z, u)) } return out };
  const project = () => { const tall = camera.aspect < .95; for (let i = 0; i < 3; i++) { v.copy(handle[i]).applyQuaternion(hq).add(hp).project(camera); flat[i].set(v.x * camera.aspect, v.y) } middle.x = flat[1].x / camera.aspect; middle.y = flat[1].y; middle.half = flat[0].distanceTo(flat[2]) * .16 };

  const api = {
    group, mesh, twin, middle, textures: [map, relief], triangles: ix.length / 3, uniforms: own, half, crumbs, frame: FRAME,
    gone: arcs[2].w + .10,                                         // the time of the pour at which it is no longer drawn
    show(v) { on = v; if (!v) { group.visible = false; swap(false); nudge(0) } },
    at(up, broken = 0, p = 0) {
      group.visible = on && up > 0 && p < api.gone; swap(on && up > 0); { const t = (broken - T_.land) / (T_.still - T_.land); nudge(on && up > 0 && t > 0 && t < 1 ? t : 0) } if (!group.visible) return;
      trayQ.setFromRotationMatrix(tray.mesh.matrix); camera.matrixWorld.decompose(camP, camQ, v); const f = camera.aspect < .95 ? api.frame.tall : api.frame.wide, tan = Math.tan(camera.fov * Math.PI / 360), size = .885 * Lw, D = size / (2 * tan * f.high);
      /* held: before the camera, a little turned while it comes, so that the light runs over it */
      const e = smooth(up), come = smooth(up) ** .72, turn = 1 - e; v.set(f.x * tan * D * camera.aspect * 2, f.y * tan * D * 2, -D).applyQuaternion(camQ).add(camP); a0.copy(tp).applyMatrix4(tray.mesh.matrix);
      const far = a0.distanceTo(camP), d = far * (D / far) ** come, k = (far - d) / (far - D); hp.copy(a0).lerp(v, k); hp.y += .10 * Math.sin(Math.PI * Math.min(1, up * 1.6)) * (1 - k);
      hq.copy(camQ).multiply(q1.setFromAxisAngle(AX[2], -.30 + .22 * smooth((up - .55) / .45))).multiply(q2.setFromAxisAngle(AX[1], .07)).multiply(base); q0.copy(trayQ).multiply(tq); q0.slerp(hq, smooth((up - .04) / .80)); if (up < 1) hq.copy(q0);
      const b0 = clamp((broken - T_.crack) / (T_.apart - T_.crack)); if (broken > 0) hq.multiply(q1.setFromAxisAngle(X, TILT * smooth(Math.min(broken, T_.bend) / T_.bend) * (1 - smooth(b0))));   // while it bends it turns its edge a little to the eye: the bow is seen
      const near = smooth(k * 1.15), b = broken, bend = b < T_.crack ? smooth(b / T_.bend) : 0; own.uShape.value = smooth(up / .55); own.uBend.value = -BOW * bend; own.uCrack.value = b > T_.crack ? 1 : 0; own.uOld.value = 1 - smooth(up / .45);
      const fell = clamp((b - T_.crack) / (T_.land - T_.crack)), n2 = near * (1 - smooth((fell - .35) / .65)); own.uNear.value = n2; c0.copy(half[0].p).add(half[1].p).multiplyScalar(.5).applyMatrix4(tray.mesh.matrix); { const up = Math.max(.05, hp.y - c0.y), w = smooth(k * 1.4); own.uGround.value.set((c0.x - hp.x) / up * w, c0.y, (c0.z - hp.z) / up * w, .88 * w) }   /* its shadow lies on the pile below it, where the halves will fall, not where the low sun would throw it beside the tray */ { const w = smooth(fell * 2); for (let i = 0; i < 3; i++) gain[i] = mix(mix(gain0[i], .84, w), 1, n2) } own.uGain.value.fromArray(gain);
      if (b <= T_.crack) { set(0, hp, hq); set(1, hp, hq); for (let i = 2; i < PARTS; i++) set(i, hp, hq, 0); project(); return }
      /* the crack: the bend springs back, the halves jump apart and swing out */
      const x = (b - T_.crack) / (T_.apart - T_.crack), out = spring(x), back = BACK * Math.exp(-6 * x) * Math.cos(16 * x);
      for (let i = 0; i < 2; i++) { const g = i ? 1 : -1, h = half[i];
        bq.setFromAxisAngle(AX[0], -g * (back + .52 * out)).multiply(q1.setFromAxisAngle(AX[1], g * .20 * out)).multiply(q2.setFromAxisAngle(AX[2], -.10 * g * out));
        c0.copy(mid[i]).sub(breakAt).applyQuaternion(bq).add(breakAt); c0.x += g * .085 * Lw * out; c0.y += .03 * Lw * out; a1.copy(c0).applyQuaternion(hq).add(hp); wq.copy(hq).multiply(bq);
        if (fell > 0) { const u = fell; wp.copy(h.p).applyMatrix4(tray.mesh.matrix); a1.x = mix(a1.x, wp.x, u); a1.z = mix(a1.z, wp.z, u); a1.y = mix(a1.y, wp.y, u * u);
          const s = clamp((b - T_.land) / (T_.still - T_.land)), hop = s > 0 && s < 1 ? s < .55 ? .016 * 4 * (s / .55) * (1 - s / .55) : .004 * 4 * ((s - .55) / .45) * (1 - (s - .55) / .45) : 0; a1.y += hop;
          q0.copy(trayQ).multiply(h.q); const rock = s < 1 ? (1 - s) ** 2 * Math.cos(s * 14) * .20 * g * smooth(u * 2 - 1) : 0; if (rock) q0.multiply(q1.setFromAxisAngle(AX[1], rock)); wq.slerp(q0, smooth(u)); }
        if (p > 0 && b >= 1) { const t0 = arcs[0].w + i * .006, s0 = Math.min(.11, t0 - .06), l = clamp((p - s0) / (t0 - s0)) ** 2; if (p < t0) { v.set(.446, .02, side + g * .02); a1.copy(h.p).lerp(v, l).applyMatrix4(tray.mesh.matrix) } else { flies(p - i * .006, a1, .9); a1.x += g * .012 * clamp((p - t0) * 30); wq.multiply(q1.setFromAxisAngle(crumbs[i].axis, (p - t0) * 26 * g)) } }
        a1.sub(c0.copy(mid[i]).applyQuaternion(wq)); set(i, a1, wq) }
      for (let i = 0; i < CRUMBS; i++) { const c = crumbs[i], u = clamp((b - c.t) / (c.land - c.t)), s = clamp((b - c.land) / .10); a1.fromArray(c.p).multiplyScalar(Lw).applyQuaternion(hq).add(hp); wp.copy(c.end.p); if (p > 0 && b >= 1) { const t0 = arcs[0].w - .02 + .04 * i / CRUMBS, s0 = Math.min(.11, t0 - .06), l = clamp((p - s0) / (t0 - s0)) ** 2; v.set(.446, .02, side + (i / CRUMBS - .5) * .08); wp.lerp(v, l) } wp.applyMatrix4(tray.mesh.matrix);
        const j = Math.sin(Math.min(1, u * 1.15) * Math.PI) * (1 - u * .4); v.copy(c.out).applyQuaternion(camQ); a1.x = mix(a1.x, wp.x, u); a1.z = mix(a1.z, wp.z, u); a1.y = mix(a1.y, wp.y, u * u); a1.x += v.x * j; a1.z += v.z * j; a1.y += v.y * j + (s > 0 && s < 1 ? .008 * 4 * s * (1 - s) : 0); wq.copy(trayQ).multiply(c.end.q).multiply(q1.setFromAxisAngle(c.axis, c.spin * (1 - Math.min(1, u * .9 + s * .1)))); let size = 1; if (p > 0 && b >= 1) { const t0 = arcs[0].w - .02 + .04 * i / CRUMBS; if (p > t0) { flies(p - t0 + arcs[0].w, v, 2); a1.x += v.x - arcs[0].x; a1.y += v.y - arcs[0].y; a1.z += v.z - arcs[0].z; if (p - t0 > arcs[1].w - arcs[0].w) size = 0 } } set(i + 2, a1, wq, size) }
      project();
    },
    pick(x, y, r = 22) { if (!group.visible) return false; const px = r * 2 / (stage.renderer.domElement.clientHeight || 800), h = middle.half + px; x *= camera.aspect; for (let i = 0; i < 2; i++) { const a = flat[i], b = flat[i + 1], dx = b.x - a.x, dy = b.y - a.y, t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)), ex = a.x + dx * t - x, ey = a.y + dy * t - y; if (ex * ex + ey * ey < h * h) return true } return false },
  };
  return api;
}

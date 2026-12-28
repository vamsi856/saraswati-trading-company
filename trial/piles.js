/* Eight real piles in one sack, one after the other. The picture depends on x (0..7) alone: a whole number is a pile at rest, between two of them the old pile
   runs down into the sack, its middle first, while pieces of the new kind fall in and heap up as slices do: a cone that grows out of the hollow until it reaches the cloth.
   Where both meet one simply stands higher than the other, slice by slice; nothing is faded.
   Every pile is the client's photo of it on the relief of that photo, and the pieces that fall and lie loose are cut out of the same photo (make_piles.py).
   The first pile, pale, is the heap that lies in the sack already: same shape, same picture, so at x = 0 nothing changes.

   const piles = await createPiles(T, { stage, wake });          needs stage.pourAt.sack, stage.renderer, stage.fine, or { sack, renderer, fine }; wake: draw again, something has arrived
   if (pour) piles.adopt(pour);                                   call it before the first pour: the slices that fall into the sack are drawn here from then on, get the faces of real slices while they fall, and go down with the pale pile
   piles.lead(t)     after pour.at and before piles.at, only when the camera comes from somewhere else: 0 the picture is still the one of the story (its slices stay with pour.js, nothing of this is drawn), 1 (as it is without this call) it is this stop.
                     On the way the loose slices settle between those of the pile, one after the other: they are drawn for a camera further away and would look cut out of paper from here. Those that lie on the ground beside the sack leave the picture at its lower edge, which would cut them
   piles.at(x, dt)   after pour.at. Returns true while a pile that arrived late still changes places (then draw again; dt in seconds, only for this)
   piles.tilt(a)     degrees, -25 .. 25: the goods turn and lean in the mouth of the sack, their edge stays on the cloth
   piles.want(i)     true when pile i can be shown; otherwise it is loaded, also when it is no neighbour, and a promise comes back: it fails when the file fails. A later call tries again
   piles.change(a, b, u)   pile a goes and pile b comes, u 0..1, also when they are no neighbours. Both have to be there (want)
   piles.seen        the pile that takes up more of the picture just now. A name beside the sack has to be the name of this one: a file may be late or missing
   const v = piles.frame(room, W, H); piles.aim(camera, v, t)     the camera of this stop. frame: once after every change of the window; room { left, top, right, bottom } in pixels is where nothing else stands (pick.room()):
                     the whole mouth and some cloth lie in it. aim: in every picture, after the stage has placed its own camera; t 0..1 leads from there to here
   createPiles() fails with one clear error when piles.json is not there: catch it, the pale sack stays as it is, and use the flat version of the stop.
   At x = 0 and without a tilt nothing of this is drawn: the sack shows its own heap.   piles.show(false) does the same for any x.   piles.has(i), piles.textures, piles.memory(), piles.dispose() */
import { patch } from './sack.js';
/* the camera of this stop: eye and the point it looks at, on wide and on upright windows. How large and where in the window comes from the free room */
const VIEW = { wide: [-3.30, 2.42, 3.62, -4.76, .80, 1.33], tall: [-3.62, 2.85, 4.25, -4.32, .88, 1.30] };
export const ORDER = ['pale', 'dark', 'broad', 'mixed', 'halves', 'light', 'golden', 'red'];
/* how high the relief stands, in widths of a sack; how thick a single piece is, in parts of its length */
const HIGH = { dark: .050, broad: .064, mixed: .060, halves: .070, light: .048, golden: .052, red: .050 }, THICK = { halves: .080, broad: .036, mixed: .040 }, CUP = { halves: 1.45 }, TIP = .36;
/* the pieces that stay: how many (wide, phone), how high they may lie on each other, how many of their points in a hundred have to be free of what lies below, how much sharper the photo on them is drawn (small in the photo, large here) */
const STAY = { broad: [22, 14], mixed: [17, 11], halves: [12, 9], red: [24, 16] }, PILE = { broad: .034, mixed: .034, halves: .085, red: .045 }, FREE = { halves: .93, red: .86 }, CRISP = { halves: 1.1, red: 1. };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }, TAU = Math.PI * 2;

/* ---------- when what happens, in parts of one change (u 0..1) ---------- */
const GONE = .62, FROM = .20, UNDER = .80, FULL = .95;        // the old pile is down; the new one begins to show, hides the old one wholly, has reached the cloth
const DEEP = .44, FLANK = .62, SOFT = .04, G = 46, PUSH = 1.3, AIR = .25, IN = .028;       // how far down; how steep slices lie; how round the line is where cone and rest meet; the fall; how far inside the edge goods stay under it
const SINK = [.06, .62, .20];                    // the loose pale slices settle into the pile: from, to (parts of the way of the camera), how deep
const AWAY = 1.1;                                 // how far the slices on the ground move towards the eye while the camera comes near
const NEAR = 4.63;                                // the side of the sack that looks at the camera: the lower edge of the photos lies there, they were taken from that side

/* the face of a pile at s (0 middle .. 1 cloth): height and slope. The same sum here and in the shader */
const FACE = /* glsl */`
uniform highp sampler2D uRim; uniform vec4 uPile; uniform vec3 uMid; uniform vec2 uLean;   // uPile: how far it has run down, how high its cone is, how it is turned, how far the change is
vec2 rimAt(float a){ float q = fract(a / 6.2831853) * 160.; int i = int(q) % 160; return mix(texelFetch(uRim, ivec2(i, 0), 0).xy, texelFetch(uRim, ivec2((i + 1) % 160, 0), 0).xy, fract(q)); }
float apex(float u){ float t = clamp((u - ${FROM.toFixed(3)}) / ${(FULL - FROM).toFixed(3)}, 0., 1.); return uMid.y - ${(DEEP + .04).toFixed(3)} + ${(DEEP + .04 + .30).toFixed(3)} * (1.6 * t - .6 * t * t); }
float runs(float s, float n, float d){ return smoothstep(0., 1., d * 1.55 - .43 * s - .12 * n); }
vec2 rest(float s, vec2 rim){ return vec2(rim.y * s + uMid.y * (1. - s) - .030 + .200 * (1. - pow(s, 2.5)) + .012 * sin(s * 3.), rim.y - uMid.y - .5 * pow(s, 1.5) + .036 * cos(s * 3.)); }
vec2 face(float s, vec2 rim, float n, float down, float top){
  vec2 f = rest(s, rim); float c = top - ${FLANK.toFixed(2)} * rim.x * s + (n - .5) * .055, m = clamp(.5 + .5 * (f.x - c) / ${SOFT.toFixed(2)}, 0., 1.);
  f = vec2(mix(f.x, c, m) - ${SOFT.toFixed(2)} * m * (1. - m), mix(f.y, -${FLANK.toFixed(2)} * rim.x, m));
  if (down > 0.) { float e = runs(s, n, down), l = uMid.y - ${DEEP.toFixed(2)} + .17 * s * s; f = vec2(mix(f.x, l, e), mix(f.y, .34 * s, e) + (f.x - l) * .9 * e * (1. - e)); }
  return f; }
vec2 slope(vec2 f, float s, vec2 d, float r){ return d * f.y / r + uLean * (1. - s * s); }
float leans(vec2 p, float s){ return dot(uLean, p) * (1. - s * s); }`;
const restAt = (s, Y, cy) => Y * s + cy * (1 - s) - .030 + .2 * (1 - s ** 2.5) + .012 * Math.sin(s * 3);

const LIGHT = low => `vec3 base = diffuseColor.rgb; float lum = dot(outgoingLight, vec3(.3,.6,.1)) / max(.02, dot(base, vec3(.3,.6,.1))); lum = mix(${low}, 1.15, smoothstep(.26, 1.42, lum));`;

export async function createPiles(T, { stage = null, sack = stage?.pourAt.sack, renderer = stage?.renderer, fine = stage?.fine ?? true, base = './', order = ORDER, wake = () => stage?.again(), sharp = fine ? 8 : 4 } = {}) {
  const url = n => new URL(base + n, document.baseURI).href, J = await fetch(url('piles.json')).then(r => { if (!r.ok) throw Error(r.status); return r.json() }).catch(e => { throw Error('piles.json: ' + e.message) }), S = J.sack, mid = new T.Vector3(...S.c), N = order.length, own = i => order[i] === 'pale';
  const rim = new Float32Array(160 * 4); for (let i = 0; i < 160; i++) { rim[i * 4] = S.R[i]; rim[i * 4 + 1] = S.Y[i] } const rimT = new T.DataTexture(rim, 160, 1, T.RGBAFormat, T.FloatType); rimT.needsUpdate = true;
  const rimAt = a => { const q = (a / TAU % 1 + 1) % 1 * 160, i = q | 0, f = q - i, j = (i + 1) % 160; return [S.R[i % 160] * (1 - f) + S.R[j] * f, S.Y[i % 160] * (1 - f) + S.Y[j] * f] };
  const group = new T.Group; group.name = 'piles'; sack.group.add(group);
  const PHI = Math.PI / 2 - NEAR, turn = { a: 0 }, lean = new T.Vector2, shared = { uRim: { value: rimT }, uMid: { value: mid }, uLean: { value: lean }, uMine: { value: 1 }, uSink: { value: 1 } };

  /* ---------- shapes that all piles share ---------- */
  function round() {                                             // rings around the middle: s, angle, place in the photo
    const R = fine ? 80 : 38, C = fine ? 200 : 100, p = new Float32Array((R + 1) * (C + 1) * 3), ix = []; let q = 0;
    for (let j = 0; j <= R; j++) for (let i = 0; i <= C; i++) { const s = (j / R) ** .92, z = s * 40, k = Math.min(39, z | 0); p[q++] = s; p[q++] = i / C * TAU; p[q++] = (S.arc[k] + (S.arc[k + 1] - S.arc[k]) * (z - k)) * .985 }
    const skin = n => { for (let j = 0; j < R; j += n) for (let i = 0; i < C; i += n) { const a = j * (C + 1) + i, b = a + n, d = a + n * (C + 1), e = d + n; if (j) ix.push(a, b, d); ix.push(b, e, d) } }; skin(1); const n = ix.length; skin(2);
    const g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(ix), 1)); g.setDrawRange(0, n); g.userData = { fine: n, all: ix.length }; return g;
  }
  const C = 13, RO = fine ? 5 : 3, V = C * RO * 2, along = Array.from({ length: C }, (_, c) => .5 - .5 * Math.cos(Math.PI * c / (C - 1)));      // points along a piece, closer together at its ends
  const bodyIx = (() => { const ix = [], F = C * RO, at = (c, r, b) => c * RO + r + (b ? F : 0); for (let c = 0; c < C - 1; c++) for (let r = 0; r < RO - 1; r++) { const a = at(c, r), b = at(c + 1, r), d = at(c, r + 1), e = at(c + 1, r + 1); ix.push(a, d, b, b, d, e, a + F, b + F, d + F, b + F, e + F, d + F) }
    for (let c = 0; c < C - 1; c++) for (const r of [0, RO - 1]) { const a = at(c, r), b = at(c + 1, r); r ? ix.push(a, a + F, b, b, a + F, b + F) : ix.push(a, b, a + F, b, b + F, a + F) }
    for (let r = 0; r < RO - 1; r++) for (const c of [0, C - 1]) { const a = at(c, r), b = at(c, r + 1); c ? ix.push(a, b, a + F, b, b + F, a + F) : ix.push(a, a + F, b, b, a + F, b + F) }
    const n = ix.length; for (let c = 0; c < C - 1; c += 3) for (let r = 0; r < RO - 1; r += 2) { const a = at(c, r), b = at(c + 3, r), d = at(c, r + 2), e = at(c + 3, r + 2); ix.push(a, d, b, b, d, e) } return { ix, fine: n, all: ix.length } })();   // the last ones only throw the shadow

  /* one kind of single piece: its outline from the photo, bent hollow, given a thickness. Two dots of the table for each point: place + u, direction + v */
  async function bodies(k, who) {
    const P = J.piles[k].pieces, a = new Float32Array(P.length * V * 8), th = THICK[k] || .034, wide = 1 + J.strip, info = []; let since = performance.now();
    for (const [m, o] of P.entries()) {
      if (performance.now() - since > 3) { await soon(who); since = performance.now() }
      const len = o.at[1] - o.at[0], zm = (Math.min(...o.lo) + Math.max(...o.hi)) / 2, wmax = Math.max(...o.hi.map((h, i) => h - o.lo[i])) / 2 / len, tw = (m % 3 - 1) * (k === 'halves' ? .1 : .55);
      /* the outline was measured at nine places: a soft line through them, and its ends run together, or they would look cut off with scissors */
      const at9 = u => Math.acos(1 - 2 * u) / Math.PI * 8, line = (A, z) => { const i = Math.min(7, z | 0), f = z - i, a = A[Math.max(0, i - 1)], b = A[i], c = A[i + 1], d = A[Math.min(8, i + 2)]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))) }, L = (A, u) => { const z = at9(u), lo = line(o.lo, z), hi = line(o.hi, z), q = Math.min(1, Math.min(z, 8 - z) / 1.7), m = (lo + hi) / 2; return m + ((A === o.lo ? lo : hi) - m) * (TIP + (1 - TIP) * Math.sin(q * Math.PI / 2)) };
      const pt = (u, v) => { u = clamp(u); v = clamp(v); const lo = L(o.lo, u), hi = L(o.hi, u), z = (lo + (hi - lo) * v - zm) / len, half = (hi - lo) / 2 / len, w = 2 * v - 1, l = 2 * u - 1, y = o.cup * (CUP[k] || 1) * half * (.35 + .65 * half / wmax) * w * w + o.curl * l * l * Math.abs(l) ** .3 + .010 * Math.sin(u * 11 + m) * Math.cos(v * 5 + m), t = tw * (u - .5); return [u - .5, y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)] };
      let low = 9; for (let c = 0; c < C; c++) for (let r = 0; r < RO; r++) {
        const u = along[c], v = r / (RO - 1), p = pt(u, v), e = .06, A = pt(u + e, v), B = pt(u - e, v), D = pt(u, v + e), E = pt(u, v - e), x = [A[0] - B[0], A[1] - B[1], A[2] - B[2]], z = [D[0] - E[0], D[1] - E[1], D[2] - E[2]]; let n = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; const h = Math.hypot(...n) || 1; n = n.map(q => q / h);
        const thin = th * (.35 + .65 * Math.sin(Math.PI * clamp(.12 + .76 * v)) * Math.sin(Math.PI * clamp(.1 + .8 * u))), tu = o.at[0] + u * len, tv = (1 + L(o.lo, u) + (L(o.hi, u) - L(o.lo, u)) * v) / wide, i = m * V * 8;
        for (const b of [0, 1]) { const q = i + (c * RO + r + b * C * RO) * 8, y = p[1] - n[1] * thin * b; a.set([p[0] - n[0] * thin * b, y, p[2] - n[2] * thin * b, b ? o.at[0] + (.05 + .9 * u) * len : tu, ...n.map(q => b ? -q : q), b ? (1 + L(o.lo, u) + (L(o.hi, u) - L(o.lo, u)) * (.14 + .72 * v)) / wide : tv], q); low = Math.min(low, y) } }
      const pts = []; for (let c = 0; c < C; c++) for (let r = 0; r < RO; r++) { const i = (m * V + c * RO + r) * 8; pts.push([a[i], a[i + 1] - th, a[i + 2]]) } info.push({ low, size: o.size, wide: wmax, pts, odd: o.odd });
    }
    const t = new T.DataTexture(a, V * 2, P.length, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return { t, info };
  }

  /* where the pieces of one pile come down: few, many, then the last ones, which stay in sight. The same way every time */
  const cone = u => { const t = clamp((u - FROM) / (FULL - FROM)); return mid.y - DEEP - .04 + (DEEP + .34) * (1.6 * t - .6 * t * t) }, runs = (s, d) => smooth(d * 1.55 - .43 * s - .06);
  const front = u => { let s = 0; for (let i = 1; i <= 24; i++) { const q = i / 24, r = restAt(q, mid.y, mid.y), e = runs(q, clamp(u / GONE)), old = r + (mid.y - DEEP + .17 * q * q - r) * e; if (cone(u) - FLANK * .45 * q > old) s = q; else break } return s };
  /* how high a piece has to lie so that the slices under it do not stick out through it: nearly all of its points are above them, its tips may lean on them */
  const HI = (k, x, z) => { const w = Math.atan2(z, x), [R] = rimAt(w), q = Math.min(1, Math.hypot(x, z) / R), H = J.piles[k].high, n = 48, g = (.5 + .5 * q * Math.cos(w + PHI)) * n - .5, h = (.5 + .5 * q * Math.sin(w + PHI)) * n - .5, c = (i, j) => (H.charCodeAt(clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)) - 35) / 90, i = Math.floor(g), j = Math.floor(h), f = g - i, e = h - j; return ((c(i, j) * (1 - f) + c(i + 1, j) * f) * (1 - e) + (c(i, j + 1) * (1 - f) + c(i + 1, j + 1) * f) * e - .45) * HIGH[k] * (1 - .35 * q ** 6) };
  /* how far from the middle goods may reach at this height: under the edge of the sack they stay inside the cloth, above it they may lie over it. The same sum in the shader */
  const reach = (r, y) => r[0] - IN + Math.max(0, (y - r[1] - .010) * 3);
  async function flights(k, info, who) {                              // a sum of 10 to 50 ms: in slices, so that nothing that moves has to wait for it
    let since = performance.now();     let s = 7 + order.indexOf(k) * 31; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }, pm = v => (rnd() * 2 - 1) * v;
    const few = k === 'halves' || k === 'broad' || k === 'mixed', stay = (STAY[k] || [28, 18])[fine ? 0 : 1], fly = fine ? few ? 66 : 106 : few ? 33 : 50, n = stay + fly, a = [0, 1, 2, 3].map(() => new Float32Array(n * 4)), spots = [], need = [], pile = PILE[k] || .030, free = FREE[k] || .74, part = FREE[k] ? .62 : few ? .38 : .24;
    const Q = new T.Quaternion, Q2 = new T.Quaternion, E = new T.Euler, UP = new T.Vector3(0, 1, 0), W = new T.Vector3, D = J.piles[k].deep, dark = (w, q) => (D.charCodeAt((Math.min(23, (.5 + .5 * q * Math.sin(w + PHI)) * 24 | 0)) * 24 + Math.min(23, (.5 + .5 * q * Math.cos(w + PHI)) * 24 | 0)) - 35) / 90;
    const TN = 44, top = new Float32Array(TN * TN), cell = (x, z) => clamp((z / .9 + .5) * TN | 0, 0, TN - 1) * TN + clamp((x / .9 + .5) * TN | 0, 0, TN - 1);      // how high the pieces that lie there already stand above the pile
    const kind = () => { let r = rnd(), m = 0; while (m < info.length - 1 && (r -= info[m].odd ?? 1 / info.length) > 0) m++; return m };   // dark pieces as often as the photo has them
    for (let i = 0; i < n; i++) {
      if (performance.now() - since > 3) { await soon(who); since = performance.now() }
      const on = i < stay; let m = kind(), t1, q0, w;
      if (on) { t1 = .69 + .28 * ((i + rnd()) / stay) ** .7; let best = -9; for (let e = 0; e < 40; e++) { const q1 = .86 * Math.sqrt(rnd()), w1 = rnd() * TAU, x = Math.cos(w1) * q1, z = Math.sin(w1) * q1; let far = 9; for (const o of spots) far = Math.min(far, Math.hypot(o[0] - x, o[1] - z)); const v = Math.min(far, part) * 3 + dark(w1, q1) * (k === 'broad' ? 2.4 : 1.5); if (v > best) { best = v; q0 = q1; w = w1 } } }   // apart from each other, and first where the photo has a dark hole
      else { t1 = FROM + .03 + .72 * ((i - stay + rnd()) / fly) ** .9; q0 = Math.min(.74, front(t1) * .9) * Math.sqrt(rnd()); w = rnd() * TAU }
      if (on) { const X = Math.cos(w) * q0, Z = Math.sin(w) * q0, by = spots.filter(s => Math.hypot(s[0] - X, s[1] - Z) < (few ? .95 : .62)).map(s => s[2]); for (let e = 0; e < 12 && by.includes(m); e++) m = e < 6 ? kind() : (m + 1) % info.length; spots.push([X, Z, m]) }      // two of the same shape never lie side by side
      const o = info[m], size = Math.min(o.size * .9, .25 + .09 * o.size) * (.90 + .20 * rnd()), [R, RY] = rimAt(w), P = new Float32Array(o.pts.length * 3); let least = 1e9, x = 0, z = 0, y = 0; const pose = [0, 0, 0, 1];
      /* a piece that stays is turned and moved inwards until it neither reaches over the edge of the sack or into its cloth nor cuts through the pieces that lie there */
      for (let e = 0, E1 = on ? FREE[k] ? 36 : 20 : 1; e < E1; e++) {
        const q = q0 * (1 - .03 * Math.max(0, e - 6)), sl = on ? (-.5 * q ** 1.5) / R : -FLANK, x1 = Math.cos(w) * q * R, z1 = Math.sin(w) * q * R, y0 = restAt(q, RY, mid.y); need.length = 0; let out = 0;
        Q.setFromUnitVectors(UP, W.set(-Math.cos(w) * sl, 1, -Math.sin(w) * sl).normalize()); Q2.setFromEuler(E.set(pm(.20), rnd() * TAU, pm(.11), 'YXZ')); Q.multiply(Q2);
        const pts = o.pts.map(v => { W.set(...v).multiplyScalar(size).applyQuaternion(Q); const X = x1 + W.x, Z = z1 + W.z, l = Math.hypot(X, Z), r = rimAt(Math.atan2(Z, X)), g = restAt(Math.min(1, l / r[0]), r[1], mid.y); need.push(HI(k, X, Z) + (on ? Math.min(pile, top[cell(X, Z)]) + g - y0 : 0) - W.y); return [X, Z, W.y, l, r, g] });
        need.sort((m, n) => m - n); const y1 = need[need.length * (on ? free : .5) | 0]; for (const [, , h, l, r] of pts) out += Math.max(0, l - reach(r, y0 + y1 + h) + .004) + Math.max(0, l - r[0] - .012);
        const cost = out * 40 + (need[need.length - 1] - y1) * (few ? 2 : 1) + Math.max(0, y1) * (few ? 4 : 2) + e * .004; if (cost < least) { least = cost; x = x1; z = z1; y = y1; Q.toArray(pose); pts.forEach((p, i) => P.set([p[0], p[1], y0 + y1 + p[2] - p[5]], i * 3)); if (out === 0 && cost < .03) break }
      }
      if (on) for (let j = 0; j < P.length; j += 3) { const X = P[j], Z = P[j + 1], high = P[j + 2] + .012 - Math.max(0, HI(k, X, Z)); for (const [e, f] of [[0, 0], [.014, 0], [-.014, 0], [0, .014], [0, -.014]]) { const c = cell(X + e, Z + f); top[c] = Math.max(top[c], high) } }
      a[0].set([x, z, t1, y], i * 4); a[1].set(pose, i * 4); W.set(pm(1), pm(.4), pm(1)).normalize(); a[2].set([W.x, W.y, W.z, (rnd() < .5 ? -1 : 1) * (14 + 26 * rnd())], i * 4); a[3].set([m, size, on ? 1 : 0, (-.10 + pm(.22)) * .9], i * 4);
    }
    const g = new T.InstancedBufferGeometry; g.setAttribute('position', new T.BufferAttribute(new Float32Array(V * 3), 3)); ['iAt', 'iPose', 'iSpin', 'iKind'].forEach((q, j) => g.setAttribute(q, new T.InstancedBufferAttribute(a[j], 4))); g.setIndex(bodyIx.ix); g.setDrawRange(0, bodyIx.fine); g.instanceCount = n; g.userData = { stay, fine: bodyIx.fine, all: bodyIx.all }; return g;
  }

  /* ---------- the pile ---------- */
  const heapVert = pale => (pale ? 'attribute float aoH, rim; varying float vHao;' : 'uniform sampler2D uRelief; uniform float uHigh; varying vec2 vU; varying vec4 vG; varying float vTurn;') + ' varying float vRim, vDeep;' + FACE + (pale ? `
    vec3 stand(out vec3 N){ float s = pow(rim, .92); vec3 p = position; vec2 q = p.xz - uMid.xz; float a = atan(q.y, q.x); vec2 r0 = rimAt(a), r1 = r0; N = normal;
      if (uPile.z != 0.) { float c = cos(uPile.z), n = sin(uPile.z); r1 = rimAt(a + uPile.z); q = vec2(c * q.x - n * q.y, n * q.x + c * q.y) * r1.x / r0.x; N.xz = vec2(c * N.x - n * N.z, n * N.x + c * N.z); p.xz = uMid.xz + q; p.y += (r1.y - r0.y) * s; }
      float n = .5 + .5 * sin(p.x * 31. + 1.3) * sin(p.z * 27. + .4), top = 9.; if (uPile.w < 1.) top = uPile.y;
      if (uPile.x > 0. || top < 9.) p.y += face(s, r1, n, uPile.x, top).x - rest(s, r1).x; p.y += leans(q, s); vRim = rim; vHao = aoH; vDeep = p.y - r1.y; return p; }` : `
    vec3 stand(out vec3 N){ float s = position.x, a = position.y + uPile.z; vec2 r = rimAt(a), d = vec2(cos(a), sin(a)), q = d * r.x * s; vU = .5 + .5 * position.z * vec2(cos(position.y + ${PHI.toFixed(5)}), sin(position.y + ${PHI.toFixed(5)}));
      vec3 h = textureLod(uRelief, vU, 0.).rgb; vec2 f = face(s, r, .5 + .5 * sin(q.x * 31. + 1.3) * sin(q.y * 27. + .4), uPile.x, uPile.w < 1. ? uPile.y : 9.); float most = uHigh * (1. - .35 * pow(s, 6.));
      vec2 g = slope(f, s, d, r.x); N = normalize(vec3(-g.x, 1., -g.y)); vG = vec4(g, most * .5 / r.x, s); vTurn = ${PHI.toFixed(5)} - uPile.z; vRim = s;
      float y = f.x + leans(q, s); vDeep = y - r.y; return vec3(uMid.x + q.x, y + (h.r - .45) * most, uMid.z + q.y); }`);
  const heapFrag = pale => ({
    top: pale ? 'varying float vHao, vRim, vDeep;' : `uniform sampler2D uPhoto, uRelief; uniform mat3 normalMatrix; uniform vec2 uDot; varying vec2 vU; varying vec4 vG; varying float vRim, vDeep, vTurn; float gSky, gWall;`,
    ...(pale ? {} : {
      map_fragment: `diffuseColor.rgb *= texture2D(uPhoto, vec2(vU.x, vU.y * ${(1 / (1 + J.strip)).toFixed(6)})).rgb;`,
      normal_fragment_maps: `{ vec3 a = texture2D(uRelief, vU).rgb; gSky = a.g; vec2 e = vec2(uDot.x, 0.), g = vec2(texture2D(uRelief, vU + e.xy).b - texture2D(uRelief, vU - e.xy).b, texture2D(uRelief, vU + e.yx).b - texture2D(uRelief, vU - e.yx).b) / (2. * uDot.x) * vG.z * uDot.y;
        gWall = smoothstep(1.1, 3.2, length(g));
        float c = cos(vTurn), s = sin(vTurn); g = vec2(c * g.x + s * g.y, -s * g.x + c * g.y); g *= 1. / sqrt(1. + dot(g, g) * .30); g += vG.xy; normal = normalize(normalMatrix * vec3(-g.x, 1., -g.y)); }` }),
    aomap_fragment: `reflectedLight.indirectDiffuse *= ${pale ? 'mix(.55, 1., vHao)' : 'mix(.42, 1.06, gSky)'};`,
    opaque_fragment: (pale ? `vec3 base = diffuseColor.rgb; float lum = dot(outgoingLight, vec3(.3,.6,.1)) / max(.02, dot(base, vec3(.3,.6,.1)));
      lum = mix(.74, 1.13, smoothstep(.22, 1.12, lum)); vec3 warm = mix(vec3(.93,.96,1.06), vec3(1.03,1.,.94), smoothstep(.6, 1., lum));` : LIGHT('.85') + ' vec3 warm = vec3(1.);') + `
      float edge2 = smoothstep(1., .84, vRim); outgoingLight = base * lum * warm * mix(.50, 1., edge2) * mix(.42, 1., smoothstep(-.42, -.12, vDeep))${pale ? '' : ' * (1. - .55 * gWall)'};
      #same` });
  const lightShadow = m => { m.onBeforeShadow = () => { const { fine: n, all } = m.geometry.userData; m.geometry.setDrawRange(n, all - n) }; m.onAfterShadow = () => m.geometry.setDrawRange(0, m.geometry.userData.fine) };
  function heapMesh(g, pale) {
    const U = { ...shared, uPile: { value: new T.Vector4(0, 9, 0, 1) }, uRelief: { value: null }, uPhoto: { value: null }, uHigh: { value: .08 }, uDot: { value: new T.Vector2(1 / 512, .5) } }, name = pale ? 'pile-pale' : 'pile';
    const m = patch(new T.MeshLambertMaterial(pale ? { map: sack.heap.material.map } : {}), name, U, { top: heapVert(pale), beginnormal_vertex: 'vec3 objectNormal; vec3 stood = stand(objectNormal);', begin_vertex: 'vec3 transformed = stood;' }, heapFrag(pale));
    const o = new T.Mesh(g, m); o.customDepthMaterial = patch(new T.MeshDepthMaterial(), name + '-depth', U, { top: heapVert(pale), begin_vertex: 'vec3 nobody; vec3 transformed = stand(nobody);' });
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.visible = false; o.name = name; lightShadow(o); o.U = U; group.add(o); return o;
  }

  /* ---------- the single pieces ---------- */
  const PIECE = FACE + /* glsl */`
    uniform highp sampler2D uBody; attribute vec4 iAt, iPose, iSpin, iKind; varying vec3 vP, vOut; varying float vNear;
    vec4 qmul(vec4 a, vec4 b){ return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
    vec3 turned(vec3 v, vec4 q){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
    vec3 stand(out vec3 N){
      vec4 A = texelFetch(uBody, ivec2(gl_VertexID * 2, int(iKind.x)), 0), B = texelFetch(uBody, ivec2(gl_VertexID * 2 + 1, int(iKind.x)), 0); float u = uPile.w, tau = iAt.z - u; vP = vec3(A.w, B.w, gl_VertexID < ${C * RO} ? 1. : .86);
      N = B.xyz; if (tau > ${AIR.toFixed(2)} || iKind.z < .5 && (tau < -.10 || uPile.x > 0.)) return vec3(0., -9., 0.);
      vec2 p = iAt.xy; float a = atan(p.y, p.x) + uPile.z, l = length(p); vec2 r = rimAt(a); float s = min(1., l / r.x), y; vec4 q = iPose;
      if (tau > 0.) { y = face(s, r, .5, 0., apex(iAt.z)).x + ${PUSH.toFixed(1)} * tau + ${(G / 2).toFixed(1)} * tau * tau; q = qmul(q, vec4(iSpin.xyz * sin(iSpin.w * tau * .5), cos(iSpin.w * tau * .5))); }
      else { float e = uPile.x > 0. ? runs(s, .5, uPile.x) : 0., t = clamp(-tau / .045, 0., 1.); s *= 1. - .42 * e; l *= 1. - .42 * e; y = face(s, r, .5, uPile.x, u < 1. ? uPile.y : 9.).x + .05 * t * (1. - t) - (iKind.z < .5 ? -tau * .5 : .02 * e); q = qmul(q, vec4(iSpin.xyz * sin(e * iSpin.w * .02), cos(e * iSpin.w * .02))); }
      vec2 d = vec2(cos(a), sin(a)) * l; if (tau > 0.) d = d * (1. - .74 * tau / ${AIR.toFixed(2)}) + vec2(iKind.w, iSpin.x * .2) * tau;   // they come as one stream and spread as they fall
      y += leans(d, s) + iAt.w;
      vec3 o = turned(A.xyz * iKind.y, q); N = turned(N, q); float c = cos(uPile.z), n = sin(uPile.z); o.xz = vec2(c * o.x - n * o.z, n * o.x + c * o.z); N.xz = vec2(c * N.x - n * N.z, n * N.x + c * N.z);
      vec2 e = d + o.xz; float m = length(e), h = y + o.y; vec2 k = rimAt(atan(e.y, e.x)); float far = k.x - ${IN.toFixed(3)} + max(0., (h - k.y - .010) * 3.); if (m > far) e *= far / m; vNear = clamp((far - m) / .05, 0., 1.);   // under the edge everything stays inside the cloth, whatever the pile does
      return vec3(uMid.x + e.x, h, uMid.z + e.y); }`;
  function pieceMesh() {
    const U = { ...shared, uPile: { value: null }, uBody: { value: null }, uPhoto: { value: null }, uCrisp: { value: 0 } };
    const m = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), 'pile-piece', U, { top: PIECE, beginnormal_vertex: 'vec3 objectNormal; vec3 stood = stand(objectNormal); vOut = normalMatrix * objectNormal;', begin_vertex: 'vec3 transformed = stood;', project_vertex: '#same\n{ float z = mvPosition.z + .020 * vNear; gl_Position.z = (projectionMatrix[2][2] * z + projectionMatrix[3][2]) / -z * gl_Position.w; }   // a bump of the relief lower than this does not show through' }, {
      top: 'uniform sampler2D uPhoto; uniform float uCrisp; varying vec3 vP, vOut;', map_fragment: 'vec3 seen = texture2D(uPhoto, vP.xy).rgb; if (uCrisp > 0.) seen = clamp(seen + uCrisp * (seen - textureLod(uPhoto, vP.xy, 2.2).rgb), seen * .6, seen * 1.35); diffuseColor.rgb *= seen;', normal_fragment_maps: 'normal = normalize(vOut);', opaque_fragment: LIGHT('.85') + ' outgoingLight = base * lum * vP.z;\n#same' });
    const o = new T.Mesh(new T.BufferGeometry, m); o.customDepthMaterial = patch(new T.MeshDepthMaterial({ side: T.DoubleSide }), 'pile-piece-depth', U, { top: PIECE, begin_vertex: 'vec3 nobody; vec3 transformed = stand(nobody);' }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.visible = false; o.name = 'pieces'; lightShadow(o); o.U = U; group.add(o); return o;
  }
  /* ---------- pictures: the present pile and its neighbours, one dot-mover after the other ---------- */
  const turnOver = r => { const c = new MessageChannel; c.port1.onmessage = r; c.port2.postMessage(0) }, kept = {}, all = order.map((k, i) => ({ k, i, ready: own(i), wait: [] })), settle = (o, ok) => { for (const w of o.wait.splice(0)) w[ok ? 0 : 1]() }; let line = Promise.resolve(), keep = [], middle = -1, far = -1, dead = false;
  const file = (k, h) => `piles-${k}${h ? '-h' : ''}${fine ? '' : h ? 's' : '-s'}.webp`, fetched = n => kept[n] ||= fetch(url(n)).then(r => { if (!r.ok) throw Error(n + ' ' + r.status); return r.blob() }).catch(e => { delete kept[n]; throw e });
  async function picture(n, photo) { const t = new T.Texture(await createImageBitmap(await fetched(n), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; t.generateMipmaps = !!photo; t.minFilter = photo ? T.LinearMipmapLinearFilter : T.LinearFilter; if (photo) { t.colorSpace = T.SRGBColorSpace; t.anisotropy = sharp } t.needsUpdate = true; t.addEventListener('dispose', () => t.image?.close?.()); return t }
  const strip = await picture(`piles-pale${fine ? '' : '-s'}.webp`, true).catch(() => null);
  const ring = round(), pale = heapMesh(sack.heap.geometry, true), slots = [0, 1].map(() => { const h = heapMesh(ring, false), p = pieceMesh(); p.U.uPile.value = h.U.uPile.value; return { h, p } });

  /* the next slice of a sum or the next picture goes to the graphics chip only after the page has drawn once: tasks that follow each other directly do not let it draw, on a slow computer for 0.1 s and more.
     Only when somebody looks at the sack and waits for a pile, or when nothing moves, there is no pause */
  const awaited = o => shown.late || o?.wait.length > 0, next = o => new Promise(r => { if (awaited(o)) return void turnOver(r); let t = 0; const go = () => { if (t < 0) return; clearTimeout(t); t = -1; turnOver(r) }; t = setTimeout(go, 100); requestAnimationFrame(go) });
  /* the sums that nobody needs yet are done while the page stands still */
  const still = () => !stage || !stage.moving && stage.k === stage.wish, soon = async o => { await (still() ? new Promise(turnOver) : next(o)); while (!o.busy && !dead && !still()) await new Promise(r => setTimeout(r, 120)) };
  const make = o => o.making ||= (async () => { const b = await bodies(o.k, o); return o.made = { body: b.t, g: await flights(o.k, b.info, o) } })().catch(e => { o.making = null; throw e });
  async function ahead() { for (const o of all) if (!own(o.i) && !dead) { while (!dead && !still()) await new Promise(r => setTimeout(r, 120)); await make(o).catch(() => {}); await next(o) } }
  // made: shapes and ways of the pieces, some kilobytes. They stay when the pictures are let go, so that a pile that comes back costs no sum
  const drop = o => { if (own(o.i) || !o.ready) return; for (const q of [o.photo, o.relief, o.body, o.g]) q.dispose(); o.photo = o.relief = o.body = o.g = null; o.ready = false };
  const using = i => shown.a === i || shown.b === i;
  function want(o) {
    if (o.ready || o.busy) return; o.busy = true; fetched(file(o.k)).catch(() => {}); fetched(file(o.k, 1)).catch(() => {});
    line = line.then(async () => { const got = []; try { if (!keep.includes(o.i)) return; for (const h of [0, 1]) { const t = await picture(file(o.k, h), !h); got.push(t); renderer.initTexture(t); await next(o) } await make(o); const { body, g } = o.made; if (dead || !keep.includes(o.i)) { got.forEach(t => t.dispose()); return } got.push(body); renderer.initTexture(body); Object.assign(o, { photo: got[0], relief: got[1], body, g, ready: true, failed: 0 }); settle(o, true); wake?.() } catch (e) { got.forEach(t => t.dispose()); o.failed = (o.failed || 0) + 1; if (o.failed > 1) settle(o, false); if (o.failed < 4) setTimeout(() => { if (keep.includes(o.i)) want(o) }, 1500 * o.failed) } finally { o.busy = false } });
  }
  function around(x) { if (far === x) far = middle = -1; if (middle >= 0 && Math.abs(x - middle) <= .7) return; middle = Math.round(x); far = -1; load() }
  /* never more than three: the present one and its neighbours, or the present one, the one that was chosen far away and one neighbour */
  function load() { keep = [middle, far, middle + 1, middle - 1].filter((i, n, l) => i >= 0 && i < N && l.indexOf(i) === n).slice(0, 3); for (const o of all) if (!keep.includes(o.i)) settle(o, true); spare(); for (const i of keep) want(all[i]) }
  /* a pile that was still in the picture when the next ones were called is let go as soon as it has left it */
  function spare() { for (const o of all) if (o.ready && !keep.includes(o.i) && !using(o.i)) drop(o) }

  /* ---------- the picture ---------- */
  const shown = { a: 0, b: -1, u: 0, x: 0, late: false, on: true }; let rider = null, pour = null, takes = null, hid = false;
  function set(slot, i, down, u) {                              // pile i: it runs down (0..1), or it arrives (u 0..1; 1 = it lies there)
    const p = own(i) ? pale : slots[slot].h, o = all[i], q = p.U.uPile.value; q.set(down, u < 1 ? cone(u) : 9, turn.a, u); p.visible = u > FROM; if (own(i)) return;
    const c = slots[slot].p; p.U.uPhoto.value = c.U.uPhoto.value = o.photo; p.U.uRelief.value = o.relief; p.U.uHigh.value = HIGH[o.k]; p.U.uDot.value.x = 1 / o.relief.image.width; c.U.uBody.value = o.body; c.U.uCrisp.value = CRISP[o.k] || 0; c.geometry = o.g; o.g.instanceCount = u < 1 ? o.g.attributes.iAt.count : o.g.userData.stay; c.visible = true;
  }
  function draw(a, b, u) {                                       // u 0: a at rest, 1: b at rest
    if (u >= 1) { a = b; u = 0 } shown.a = a; shown.b = u > 0 ? b : -1; shown.u = u; pale.visible = false; for (const s of slots) s.h.visible = s.p.visible = false;
    if (u < UNDER) set(0, a, clamp(u / GONE), 1); if (u > 0) set(1, b, 0, u);
  }
  const has = i => i >= 0 && i < N && all[i].ready;
  /* the loose pale slices that end on the pile: from the tray on they are drawn here, with the faces of real slices, and they go down with the pale pile. Every other slice stays with pour.js */
  function ride(on) {
    if (!rider) return; if (!shared.uMine.value) { rider.count = 0; rider.visible = false; return } const k = on && shown.a !== 0 && shown.b !== 0 ? 0 : 1, m = pour.mesh, a = m.geometry.attributes.aId, b = rider.geometry.attributes.aId; let n = 0, r = 0;
    for (let i = 0, e = m.count; i < e; i++) { const j = a.array[i]; if (takes[j]) b.array[r++] = j; else a.array[n++] = j } if (r) { a.needsUpdate = b.needsUpdate = true; m.count = n } rider.count = r; rider.visible = k > 0 && r > 0 && shared.uSink.value < 1;
    if (!on) pale.U.uPile.value.set(0, 9, 0, 1);
  }
  function go(x, dt) {
    const lo = Math.min(N - 1, Math.floor(x)), hi = Math.min(N - 1, lo + 1), u = x - lo, ok = has(lo) && (!u || has(hi)), S = shown;
    if (!S.late && ok) { S.x = x; draw(lo, hi, u); return false }
    // something is not there yet: what stands in the sack stays, and changes places as soon as the other one has come
    if (!S.late) { S.late = true; if (S.b >= 0) { S.from = S.a; S.to = S.b; S.v = S.u } else { S.from = S.to = S.a; S.v = 1 } if (!has(S.from)) { S.from = S.to = has(lo) ? lo : has(hi) ? hi : 0; S.v = 1 } }
    const step = dt === undefined ? 9 : dt * 1.15;
    if (S.v < 1) { if (!has(S.to)) S.to = S.from; S.v = Math.min(1, S.v + step); S.x = S.to; draw(S.from, S.to, S.v); return true }
    const p = S.to; if (ok && (p === lo || p === hi)) { if (S.x !== clamp(S.x, lo, hi)) S.x = p; const d = x - S.x; S.x = Math.abs(d) <= step ? x : S.x + Math.sign(d) * step; draw(lo, hi, S.x - lo); if (S.x === x) { S.late = false; return false } S.to = p; return true }
    const g = has(Math.round(x)) ? Math.round(x) : has(lo) && lo !== p ? lo : has(hi) ? hi : p; if (g !== p) { S.from = p; S.to = g; S.v = 0; draw(p, g, 0); return true } draw(p, p, 0); return false;
  }
  /* the face of a loose pale slice: one of eight real ones, cut out of the photo (piles-pale.webp), in the light of the pile it falls on */
  function faces(x) {
    const f = x.fragmentShader, a = f.indexOf('{ vec3 base = diffuseColor.rgb; float lum'), b = f.indexOf('/ top); }', a), c = 'diffuseColor.rgb = c * min(1., .93 / max(c.r, .001)); }'; if (!strip || a < 0 || b < 0 || !f.includes(c)) return;
    x.vertexShader = x.vertexShader.replace('mat4 flyPose;', 'varying float vMine; uniform float uMine;\nmat4 flyPose;').replace(/(vSkin = floor)/, 'vMine = smoothstep(a.w, b.w, uP) * uMine; $1');                       // while it falls it changes from the look it had on the tray to the real face
    const P = J.piles.pale.pieces, cut = new Float32Array(9 * 8 * 4); P.forEach((o, m) => J.cols.forEach((u, i) => cut.set([o.lo[i] / J.strip, o.hi[i] / J.strip, o.at[0], o.at[1]], (m * 9 + i) * 4))); x.uniforms.uCuts = { value: x.uniforms.uCuts?.value || Object.assign(new T.DataTexture(cut, 9, 8, T.RGBAFormat, T.FloatType), { needsUpdate: true }) }; x.uniforms.uFaces = { value: strip };
    x.fragmentShader = (f.slice(0, a) + 'vec3 raw = outgoingLight; ' + f.slice(a, b + 9) + ` vec3 oldLight = outgoingLight; outgoingLight = raw; { ${LIGHT('.85')} outgoingLight = mix(oldLight, base * lum, vMine); }` + f.slice(b + 9)).replace(c, c + `
        { vec2 p = vMapUv / vec2(.5, uCellF.y); p -= floor(p); float u = clamp((p.x - .10) / .80, .03, .97), v = clamp((p.y - (p.y < .47 ? .035 : .525)) / .37, 0., 1.), h = fract(dot(vPour.rgb, vec3(91.7, 37.3, 53.1))), m = floor(h * 8.) + (h < .25 && fract(h * 57.) > .25 ? 4. : 0.), q = acos(1. - 2. * u) / 3.14159265 * 8.; int i = int(min(7., q)), j = int(m);
          vec4 A = texelFetch(uCuts, ivec2(i, j), 0), B = texelFetch(uCuts, ivec2(i + 1, j), 0); vec2 e = mix(A.xy, B.xy, q - float(i)); diffuseColor.rgb = mix(diffuseColor.rgb, textureLod(uFaces, vec2(mix(A.z, A.w, u), mix(e.x, e.y, .06 + .88 * v)), 0.).rgb * (.86 + .16 * fract(h * 57.)), vMine); }`).replace('#include <common>', '#include <common>\nvarying float vMine; uniform highp sampler2D uCuts; uniform sampler2D uFaces;');
  }
  const hadQ = new T.Quaternion, hadQ2 = new T.Quaternion, hadP = new T.Vector3, hadP2 = new T.Vector3;
  const api = {
    group, order, textures: [], slots, pale, shown, has, turn,
    at(x, dt) {
      const S = shown, own0 = !S.on || own(0) && x <= 0 && !turn.a && !S.late && !(x > 0); if (S.on) around(clamp(x, 0, N - 1));
      if (own0) { S.a = 0; S.b = -1; S.u = S.x = 0; group.visible = false; if (hid) { hid = false; sack.heap.visible = true } ride(false); spare(); return false }      // the sack as the story left it
      group.visible = hid = true; sack.heap.visible = false; const more = go(clamp(x, 0, N - 1), dt); ride(true); spare(); return more;
    },
    get seen() { return shown.b >= 0 && shown.u > .5 ? shown.b : shown.a },
    want(i) { if (!(i >= 0 && i < N)) return true; if (middle < 0) around(shown.a); if (!keep.includes(i)) { far = Math.abs(i - middle) === 1 ? -1 : i; load() } const o = all[i]; if (o.ready) return true; if (o.failed > 1) o.failed = 0; want(o); return new Promise((ok, no) => o.wait.push([ok, no])) },
    change(a, b, u) { if (!has(a) || !has(b)) return api.at(has(b) ? b : a); shown.late = false; group.visible = hid = true; sack.heap.visible = false; draw(a, b, u); ride(true); return false },
    frame(room, W, H) {
      const tall = W / H < .95, V = VIEW[tall ? 'tall' : 'wide'], eye = new T.Vector3(...V.slice(0, 3)), f = new T.Vector3(...V.slice(3)).sub(eye).normalize(), r = new T.Vector3().crossVectors(f, new T.Vector3(0, 1, 0)).normalize(), u = new T.Vector3().crossVectors(r, f), p = new T.Vector3, b = [9, 9, -9, -9];
      const see = (x, y, z) => { p.set(x, y, z).applyMatrix4(sack.group.matrixWorld).sub(eye); const d = p.dot(f), X = p.dot(r) / d, Y = p.dot(u) / d; b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y) }; sack.group.updateWorldMatrix(true, false);
      for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, [R, Y] = rimAt(a), c = Math.cos(a), s = Math.sin(a); see(mid.x + c * R * 1.05, Y, mid.z + s * R * 1.05); see(mid.x + c * R * .5, mid.y + .27, mid.z + s * R * .5) }   // the edge, the top of the goods
      const C = sack.shapes.full; let top = -9; for (let i = 1; i < C.length; i += 3) top = Math.max(top, C[i]); for (let i = 0; i < C.length; i += 3) if (C[i + 1] > top - .15) see(C[i], C[i + 1], C[i + 2]);   // a hand of the cloth, as it really bulges
      const rw = Math.max(40, room.right - room.left), rh = Math.max(40, room.bottom - room.top), s = Math.min(rw / (b[2] - b[0]), rh / (b[3] - b[1])), low = room.bottom - (rh - s * (b[3] - b[1])) * .3;   // what is left over: more of it above, there the goods fall
      return { eye: V.slice(0, 3), look: V.slice(3), fov: Math.atan(H / 2 / s) * 360 / Math.PI, x: (room.left + room.right) / W - 1 - (b[0] + b[2]) / W * s, y: 1 - 2 * low / H - 2 * b[1] * s / H };
    },
    aim(c, v, t = 1) {
      if (t <= 0) return; const y0 = c.lensShift || 0; hadQ.copy(c.quaternion); hadP.copy(c.position); c.position.fromArray(v.eye); c.lookAt(v.look[0], v.look[1], v.look[2]); if (t < 1) { c.quaternion.slerpQuaternions(hadQ, hadQ2.copy(c.quaternion), t); c.position.lerpVectors(hadP, hadP2.copy(c.position), t) }
      c.fov += (v.fov - c.fov) * Math.min(1, t); c.updateProjectionMatrix(); const e = c.projectionMatrix.elements; e[8] = -v.x * Math.min(1, t); e[9] = -(y0 + (v.y - y0) * Math.min(1, t)); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(); c.lensShift = NaN;   // so that the stage sets its own lens again as soon as this stop is left
    },
    lead(t) {
      shared.uMine.value = t; shared.uSink.value = clamp((t - SINK[0]) / (SINK[1] - SINK[0])); if (!pour) return; const s = AWAY * t * t; for (const m of [pour.mesh, pour.close]) { if (t === 1) m.visible = false; if (m.matrix.elements[12] !== s * .40) { m.matrix.elements[12] = m.matrixWorld.elements[12] = s * .40; m.matrix.elements[14] = m.matrixWorld.elements[14] = s * .92 } } },
    /* a in degrees. The goods turn with the hand and their top goes to that side, across the line of sight */
    tilt(a) { a = clamp(a, -25, 25) * Math.PI / 180; turn.a = a; const s = Math.sin(a) * .42; lean.set(-Math.sin(NEAR) * s, Math.cos(NEAR) * s); lean.multiplyScalar(-1) },
    show(on) { shown.on = on; if (!on && hid) { hid = group.visible = false; sack.heap.visible = true } },
    /* takes over the loose slices of pour.js that lie on the pale pile */
    adopt(p) {
      pour = p; takes = new Uint8Array(p.list.length); let ids = 0; for (let i = 0; i < p.count; i++) if (!p.list[i].stay) { takes[i] = 1; ids++ }
      const g0 = p.mesh.geometry, g = new T.BufferGeometry; for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, g0.attributes[n]); g.setAttribute('aId', new T.InstancedBufferAttribute(new Float32Array(ids), 1)); g.setIndex(g0.index); g.boundingSphere = g0.boundingSphere; const n = g0.drawRange.count; g.setDrawRange(0, n);
      const c = Math.cos(sack.group.rotation.y).toFixed(6), s = Math.sin(sack.group.rotation.y).toFixed(6), at = sack.group.position, also = (from, key, lit) => { const own = from.userData; from.userData = {}; const m = from.clone(); from.userData = own; m.onBeforeCompile = x => { from.onBeforeCompile(x); Object.assign(x.uniforms, shared, { uPile: pale.U.uPile }); x.vertexShader = x.vertexShader.replace('mat4 flyPose;', FACE + '\nuniform float uSink; mat4 flyPose;').replace(/(vSkin = floor)/, `{ vec2 w = at.xz - vec2(${at.x.toFixed(4)}, ${at.z.toFixed(4)}), l = vec2(${c} * w.x - (${s}) * w.y, (${s}) * w.x + ${c} * w.y) - uMid.xz; float a = atan(l.y, l.x) + uPile.z; vec2 r = rimAt(a); float k = min(1., length(l) / r.x);
          float down = (uPile.x > 0. || uPile.w < 1.) ? face(k, r, .5, uPile.x, uPile.w < 1. ? uPile.y : 9.).x - rest(k, r).x : 0.; float e = uPile.x > 0. ? runs(k, .5, uPile.x) : 0.; vec2 t = vec2(cos(a), sin(a)) * length(l) * (1. - .42 * e), z = t + uMid.xz; if (uPile.z != 0. || uPile.x > 0.) flyPose[3].xz = vec2(${at.x.toFixed(4)}, ${at.z.toFixed(4)}) + vec2(${c} * z.x + (${s}) * z.y, -(${s}) * z.x + ${c} * z.y); flyPose[3].y += down - .02 * e + leans(t, k); float w0 = .45 * fract(aId * .618034); flyPose[3].y -= ${SINK[2].toFixed(2)} * smoothstep(w0, w0 + .55, uSink); }\n  $1`); if (lit) faces(x) }; m.customProgramCacheKey = () => key; return m };
      rider = new T.InstancedMesh(g, also(p.mesh.material, 'pile-rider' + (strip ? 1 : 0), true), ids); rider.customDepthMaterial = also(p.mesh.customDepthMaterial, 'pile-rider-depth'); rider.castShadow = rider.receiveShadow = true; rider.frustumCulled = false; rider.visible = false; rider.name = 'pale slices on the pile'; if (g0.index.count > n) { rider.onBeforeShadow = () => g.setDrawRange(n, Infinity); rider.onAfterShadow = () => g.setDrawRange(0, n) }
      p.mesh.parent.add(rider); api.rider = rider;
    },
    /* build every program before it is needed: call it inside the preparations of the stage */
    async warm(camera, scene) { const g = own(0) ? all[1] : all[0]; if (middle < 0) around(0); want(g); while (!g.ready && !(g.failed > 0)) await new Promise(r => setTimeout(r, 30)); if (g.ready) { set(0, g.i, 0, 1); slots[1].h.U = slots[1].h.U; set(1, g.i, 0, .5) } const on = [pale, ...slots.flatMap(s => [s.h, s.p]), rider].filter(Boolean), was = on.map(o => o.visible); on.forEach(o => { o.visible = true }); await renderer.compileAsync(group, camera, scene); if (rider) await renderer.compileAsync(rider, camera, scene); on.forEach((o, i) => { o.visible = was[i] }); ahead() },
    memory() { let b = rim.byteLength + (strip ? strip.image.width * strip.image.height * 5.34 : 0); for (const o of all) if (o.photo) b += o.photo.image.width * o.photo.image.height * 4 * 4 / 3 + o.relief.image.width * o.relief.image.height * 4 + o.body.image.data.byteLength; return { MB: b / 1048576, piles: all.filter(o => o.photo).map(o => o.k) } },
    dispose() { dead = true; keep = []; for (const o of all) settle(o, false); for (const o of all) drop(o); for (const q of [pale, ...slots.flatMap(s => [s.h, s.p])]) { q.material.dispose(); q.customDepthMaterial.dispose() } rider?.removeFromParent(); ring.dispose(); rimT.dispose(); strip?.dispose(); group.removeFromParent(); sack.heap.visible = true }
  };
  group.traverse(o => { o.matrixAutoUpdate = false }); group.updateMatrixWorld(true); return api;
}

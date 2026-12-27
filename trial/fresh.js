/* The green mango that is peeled and falls open into slices on the empty woven tray, the slices of the other mangoes that drop onto it, and the drying.
   The slices ARE the slices of the pour: same number, same shape, size, colour and skin edge, read from pour.data. This file only works out where
   each of them lies on the tray, once fresh and once dried, and takes the curl out of the dried shapes to get the fresh ones.
   One mango gives CUT of them. They lie lowest; the others come down on top of them, each in its turn, so that none ever passes through another.

   const fresh = await createFresh(T, { slices: pour, tray: stage.pourAt.tray, fine, peel: data.skin });  group.add(fresh.group)
   fresh.at(q, o, r, d)   q 0..1 the peel comes off; o 0..1 closed mango .. its slices lie on the tray; r 0..1 the other slices drop onto the tray;
                      d 0..1 fresh .. dried. No clock: runs both ways.
   fresh.show(on)     off: draws nothing
   fresh.receive(branch, data)   sets the landing place of the falling mango of branch.js. Call it once, when the tray lies where it stays
   fresh.rest         float texture, one line per slice: [fresh place, delay] [fresh turn] [dried place, 0] [dried turn], in the space of the tray: the pour starts from the last two
   fresh.mango        { pose }: Matrix4 in the space of the tray: where the closed mango of branch.js (its own zero point, 1 = its natural size) is at o = 0
   Everything hangs on tray.mesh.matrix: move the tray and the slices go with it. */
import { load, material } from './slices-b/slices.js';
import { LIE } from './tray.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t;
const SLABS = 5, CUT = SLABS * 4, STEP = [.36, .70];             // cuts on each side of the stone; slices from one mango, two halves from each cut; places of the two half dried shapes
const DROP = { dur: .13, high: 1.55 };                           // how long a slice falls, as a part of the whole rain, and from how high: above every picture
const STROKES = [1.62, 1.15, .70, .22, -.24, -.72, -1.18, -1.66], WIDE = .235, NEXT = .083, FRONT = (q, i) => clamp((q - i * NEXT) / .24), FLY = (q, i) => clamp((q - i * NEXT - .24) / .17);   // the peel comes off in strips along the fruit: their middles around it, half their width, how far each has come
/* how a mango is cut by hand: broad halves with one straight and one round side, slabs, strips, short end pieces, and pieces with the hollow of the stone.
   For every dried shape: length (times the dried one), width, thickness, and the two sides along x 0..1 */
const arch = (x, p, e) => Math.pow(Math.max(.012, 1 - Math.abs(2 * x - 1) ** p), e), CUTS_ = {
  half: (w, s = 0) => [x => w * .82 * arch(x ** (1 + s), 2.2, .60), x => w * .18 * arch(x, 7, .5)],
  slab: (w, s = 0) => [x => w * .54 * arch(x ** (1 + s), 3.2, .52), x => w * .46 * arch(x, 3.8, .52)],
  strip: (w, b = 0) => [x => w * .5 * arch(x, 9, .34) + b * (1 - (2 * x - 1) ** 2), x => w * .5 * arch(x, 9, .34) - b * (1 - (2 * x - 1) ** 2)],
  end: (w, s = 0) => [x => w * .60 * arch(x ** (1 + s), 2, .5), x => w * .40 * arch(x ** (1 + s), 2.6, .5)],
  hollow: (w, s = 0) => [x => w * .86 * arch(x ** (1 + s), 2.4, .55), x => w * (.14 * arch(x, 8, .4) - .46 * Math.exp(-(((x - .5) / .20) ** 2)))] };
const FRESH = [['strip', 1.04, .25, .078, .03], ['half', 1.02, .50, .046, .22], ['slab', .96, .36, .052, -.12], ['hollow', .90, .44, .050, .15], ['half', 1.10, .52, .044, -.15], ['half', 1.16, .50, .048, .10],
  ['strip', .84, .17, .072, -.035], ['strip', .98, .23, .066, .045], ['slab', 1.06, .45, .046, .25], ['end', .78, .35, .058, .35], ['half', 1.06, .54, .044, .05], ['hollow', .96, .46, .050, -.12]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* ---------- the mango: the same sums as in make_branch.py, turned: long axis x (stalk at -x), beak side up y, across the flat stone z ---------- */
const LEN = .192, RAW = (ph, v) => {
  const th = v * Math.PI, c = Math.cos(th), s = Math.sin(th), cx = Math.cos(ph), belly = clamp(cx), w = s ** .93 * (1 + .10 * c - .035 * Math.cos(2 * th)); let x = cx * .735 * w * (cx < 0 ? 1.055 : .975), y = c, z = Math.sin(ph) * .640 * w * (1 - .05 * c);
  x += .185 * (y - .10) ** 2 * (y > 0 ? .75 : 1) - .055; y -= .115 * x * Math.max(0, c) ** 1.4; if (c > 0) y -= .085 * Math.exp(-((s / .21) ** 2));
  const n = Math.exp(-(((v - .735) / .100) ** 2)) * belly ** 2.4; x += .056 * n - .030 * Math.exp(-(((v - .555) / .105) ** 2)) * belly ** 1.8; y -= .024 * n;
  const r = 1 + .012 * Math.sin(3 * ph + 1.1 + 2.3 * th) * s + .009 * Math.sin(2 * ph - 3.1 * th + .4) * s; return [x * r, y, z * r];
}, TOP = RAW(0, 0), K0 = LEN / (TOP[1] - Math.min(...Array.from({ length: 41 }, (_, i) => RAW(i / 40 * 6.2832, .985)[1])));
const skin = (ph, v) => { const p = RAW(ph, v); return [-(p[1] - TOP[1]) * K0 - LEN / 2, (p[0] - TOP[0]) * K0, p[2] * K0] };
const skinNormal = (ph, v) => { const e = .02; v = clamp(v, .02, .98); return unit(cross(sub(skin(ph, v + e * .5), skin(ph, v - e * .5)), sub(skin(ph + e, v), skin(ph - e, v))).map(x => -x)) };
const rimAt = (z, v, up) => { let ph = Math.PI / 2; const m = skin(ph, v)[2]; if (m <= z) return ph; let a = 0, b = ph; for (let i = 0; i < 15; i++) { ph = (a + b) / 2; skin(up ? ph : Math.PI - ph, v)[2] < z ? a = ph : b = ph } return up ? ph : Math.PI - ph };   // where the skin crosses the cut at z, beak side or back
const reach = z => { const f = (a, b) => { for (let i = 0; i < 24; i++) { const m = (a + b) / 2; skin(Math.PI / 2, m)[2] > z ? b = m : a = m } return b }; return [f(.0, .45), f(1., .45)] };
const STONE = [.066, .0385, .0175], stoneAt = (x, y) => STONE[2] * Math.max(0, 1 - ((x - .002) / STONE[0]) ** 2 - ((y - .002) / STONE[1]) ** 2) ** .42;

/* ---------- the dried shapes with the curl taken out again ---------- */
function grid(d, detail) {                                       // where every point of the shared net lies on a slice: u along it, t across (skin edge at +1)
  const D = d.J.detail[detail], R = D.rows, C = D.cols, H = R / 2, u = D.u.map(x => x * 2), t = []; for (let r = 0; r < H; r++) t.push(clamp((D.v[r] * 2048 - 2.5) / 147 * 2 - 1, -1, 1));
  return { R, C, H, W: C * (R + 1), u, t, at: (k, c, r) => { const o = (k * C * (R + 1) + c * (R + 1) + r) * 4, a = d.table.image.data; return [a[o], a[o + 1], a[o + 2]] } };
}
function normals(g, P) {                                         // of the two faces, and of the cut edge, kept apart so that a fresh cut stays sharp
  const face = [], edge = []; for (let c = 0; c < g.C; c++) for (let r = 0; r <= g.R; r++) {
    const q = r % g.R, lo = q < g.H ? 0 : g.H, a = P[Math.max(0, c - 1) * (g.R + 1) + q], b = P[Math.min(g.C - 1, c + 1) * (g.R + 1) + q], e = P[c * (g.R + 1) + Math.max(lo, q - 1)], f = P[c * (g.R + 1) + Math.min(lo + g.H - 1, q + 1)];
    face.push(unit(cross(sub(b, a), sub(f, e))));
    const o = c * (g.R + 1), skin = q === g.H - 1 || q === g.H, mid = i => P[o + i].map((x, j) => (x + P[o + g.R - 1 - i][j]) / 2), out = unit(sub(mid(skin ? g.H - 1 : 0), mid(skin ? g.H - 2 : 1))), tip = c === 0 ? -1 : c === g.C - 1 ? 1 : 0;
    edge.push(tip ? unit(add(out, unit(sub(b, a)), tip * 1.2)) : out);
  } return { face, edge };
}
function uncurl(T, g, k, f, w) {                                 // f: how much of the curl is there, w: how much of the shrinking is done
  const { C, H, R } = g, mid = [], fr = [], M = new T.Matrix4, q = [], V = a => new T.Vector3(...a), A = a => [a.x, a.y, a.z];
  for (let c = 0; c < C; c++) mid.push(g.t.map((_, i) => { const a = g.at(k, c, i), b = g.at(k, c, R - 1 - i); return { p: a.map((x, j) => (x + b[j]) / 2), h: len(sub(a, b)) } }));
  const spine = mid.map(m => { const a = m[H / 2 - 1 | 0].p, b = m[H / 2 | 0].p, o = H % 2 ? b : a.map((x, j) => (x + b[j]) / 2); return o });
  for (let c = 0; c < C; c++) { const t = unit(sub(spine[Math.min(C - 1, c + 1)], spine[Math.max(0, c - 1)])); const lo = c < 2 ? 2 : c > C - 3 ? C - 3 : c; let b = sub(mid[lo][H - 1].p, mid[lo][0].p); b = unit(add(b, t, -dot(b, t))); fr.push([t, b, cross(t, b)]); q.push(new T.Quaternion().setFromRotationMatrix(M.makeBasis(V(t), V(b), V(fr[c][2])))) }
  const step = i => len(sub(spine[i + 1], spine[i])), m0 = C / 2 | 0, flat = new T.Quaternion().setFromRotationMatrix(M.makeBasis(new T.Vector3(1, 0, 0), new T.Vector3(0, 0, -1), new T.Vector3(0, 1, 0))), Q = [], S = [];
  Q[m0] = flat.clone().slerp(q[m0], f); S[m0] = [0, 0, 0]; const I = new T.Quaternion, turn = (a, b) => I.clone().slerp(q[a].clone().invert().multiply(q[b]), f), [kind, FL, FW, FT, FS] = FRESH[k], long = mix(FL, 1, w);
  const go = (a, b, sign) => { const s = Math.min(a, b), l = step(s) * long, loc = V(unit(sub(spine[s + 1], spine[s]))).applyQuaternion(q[a].clone().invert()), v = new T.Vector3(1, 0, 0).lerp(loc, f).normalize().multiplyScalar(l * sign).applyQuaternion(Q[a]); return add(S[a], A(v)) };
  for (let c = m0; c < C - 1; c++) { Q[c + 1] = Q[c].clone().multiply(turn(c, c + 1)); S[c + 1] = go(c, c + 1, 1) }
  for (let c = m0; c > 0; c--) { Q[c - 1] = Q[c].clone().multiply(turn(c, c - 1)); S[c - 1] = go(c, c - 1, -1) }
  const arcs = mid.map(m => { const a = [0]; for (let i = 1; i < H; i++) a.push(a[i - 1] + len(sub(m[i].p, m[i - 1].p))); const c = H % 2 ? a[H >> 1] : (a[H / 2 - 1] + a[H / 2]) / 2; return a.map(x => x - c) });
  const [top, foot] = CUTS_[kind](FW, FS), outline = (x, t) => { const a = top(x), b = -foot(x); return b + Math.max(.012, a - b) * (t + 1) / 2 };
  const P = []; for (let c = 0; c < C; c++) {
    const x = g.u[c], a = arcs[c].map((s, i) => mix(outline(x, g.t[i]), s, w)), B = mid[c].map(m => { const r = sub(m.p, spine[c]); return [dot(r, fr[c][1]), dot(r, fr[c][2])] }), pts = [], ang = i => Math.atan2(B[i + 1][1] - B[i][1], B[i + 1][0] - B[i][0]) * f;
    const walk = (i, j, p) => { const l = a[j] - a[i], w0 = ang(Math.min(i, j)); return [p[0] + Math.cos(w0) * l, p[1] + Math.sin(w0) * l] };
    const h0 = H >> 1; pts[h0] = [Math.cos(ang(Math.min(h0, H - 2))) * a[h0], Math.sin(ang(Math.min(h0, H - 2))) * a[h0]]; for (let i = h0; i < H - 1; i++) pts[i + 1] = walk(i, i + 1, pts[i]); for (let i = h0; i > 0; i--) pts[i - 1] = walk(i, i - 1, pts[i]);
    const col = []; for (let r = 0; r <= R; r++) { const n = r % R, i = n < H ? n : R - 1 - n, w0 = ang(Math.min(i, H - 2)), th = mix(FT * (.62 + .38 * Math.min(1, Math.min(x, 1 - x) * 9)) * (1 - .30 * Math.abs(g.t[i]) ** 3), mid[c][i].h, w) * (n < H ? .5 : -.5), o = new T.Vector3(0, pts[i][0] - Math.sin(w0) * th, pts[i][1] + Math.cos(w0) * th).applyQuaternion(Q[c]); col.push(add(S[c], A(o))) } P.push(...col);
  }
  const m = [0, 0, 0]; for (const p of P) for (let j = 0; j < 3; j++) m[j] += p[j] / P.length; return P.map(p => sub(p, m));
}

/* ---------- one slice of the mango, in the space of the slice it becomes: cut j (from the stone outwards), strip 0 back half, 1 beak side ---------- */
const USED = [0, 1, 2, 3, 4, 6, 9, 12, 15, 18, 21, 24, 26, 27, 28, 29, 30, 31];   // columns of the fine net that the cut mango needs
function piece(g, z0, z1, side, strip, mir, cap, inner) {
  const up = strip === 0 ? -1 : 1, ey = [0, 0, -side], ez = [0, -mir * up, 0], ex = cross(ey, ez), P = [], N = [], F = [], M = [], A = reach(z0), Z = reach(z1);   // y of the slice looks to the stone, its skin edge is z = -mir
  const span = strip === 0 ? [.5, 0] : [.5, 1];
  let used = 0; for (let c = 0; c < g.C; c++) { if (!USED.includes(c)) { for (let r = 0; r <= g.R; r++) for (const L of [P, N, F, M]) L.push([0, 0, 0]); continue } used++; const u = ex[0] > 0 ? g.u[c] : 1 - g.u[c], line = ([a, b], z) => { const v = mix(a, b, mix(u, .5 - .5 * Math.cos(Math.PI * u), .5)), p0 = rimAt(z, v, false), p2 = rimAt(z, v, true); return [v, z, p0, p2, skin(p0, v), skin(p2, v), skinNormal(p0, v), skinNormal(p2, v)] }, near = line(A, z0), far = cap ? near : line(Z, z1); for (let r = 0; r <= g.R; r++) {
    const n = r % g.R, front = n < g.H, i = front ? n : g.R - 1 - n, w = mix(...span, (g.t[i] + 1) / 2), [v, z, p0, p2, B, T_, n0, n2] = front ? near : far; let p = B.map((q, k) => mix(q, T_[k], w)), ph = w > .5 ? p2 : p0, nf = [0, 0, front ? -1 : 1];
    if (cap && !front) { ph = mix(p0, p2, w); p = skin(ph, v); nf = skinNormal(ph, v) } else { p[2] = z; if (inner && front) p[2] = Math.min(stoneAt(p[0], p[1]), z1 - .0035) }
    P.push([p[0], p[1], p[2] * side]); const nr = cap && !front ? nf : w > .5 ? n2 : n0; N.push([nr[0], nr[1], nr[2] * side]); F.push([nf[0], nf[1], nf[2] * side]); M.push([ph / 6.28319 * side, v, 1 + (cap ? 2 : 0)]);
  } }
  const m = [0, 0, 0]; for (const p of P) for (let j = 0; j < 3; j++) m[j] += p[j] / used / (g.R + 1); const into = v => [dot(v, ex), dot(v, ey), dot(v, ez)];
  return { mid: m, basis: [ex, ey, ez], P: P.map(p => into(sub(p, m))), N: N.map(into), F: F.map(into), M };
}
function stone(g) { const P = [], N = [], M = []; for (let c = 0; c < g.C; c++) for (let r = 0; r <= g.R; r++) { const n = r % g.R, front = n < g.H, i = front ? n : g.R - 1 - n, q = -Math.cos(Math.PI * g.u[c]), a = Math.sin(g.t[i] * Math.PI / 2) * Math.sqrt(Math.max(0, 1 - q * q)), x = q * STONE[0] + .002, y = a * STONE[1] + .002, z = stoneAt(x, y) * 1.02 * (front ? 1 : -1); P.push([x, y, z]); N.push(unit([q / STONE[0], a / STONE[1], z / STONE[2] / STONE[2] + (front ? 9 : -9)])); M.push([q, a, 0]) } return { P, N, M } }

const GL = /* glsl */`
uniform highp sampler2D uFly, uRest, uKeys, uPieces, uAct; uniform mat4 uTray; uniform float uD, uShut, uRain;
attribute float aId; attribute float aPiece;
varying vec4 vPour, vFn, vRn, vMg; varying float vSkin;
mat4 flyPose; float aShape, gDry, gCut; vec3 gN, gE, gM; vec4 gQ;
vec4 fly(int c){ return texelFetch(uFly, ivec2(c, int(aId + .5)), 0); }
vec4 rest(int c){ return texelFetch(uRest, ivec2(c, int(aId + .5)), 0); }
void lieFresh(){
  vec4 w = fly(6), e = fly(7), a = rest(0), b = rest(1), c = rest(2), f = rest(3); float narrow = fract(e.w);
  float own = fract(aId * .618 + .17), late = fract(aId * .414 + .05), u = a.w < 0. ? 1. : clamp((uRain * (1. + ${DROP.dur}) - a.w) / ${DROP.dur}, 0., 1.); gDry = clamp(uD * 1.32 - late * .32, 0., 1.); float s = smoothstep(0., 1., gDry); vec3 p = mix(a.xyz, c.xyz, s), size = c.w * vec3(w.zz, w.z * mix(mix(1., narrow, .25), narrow, s)); vec4 q = normalize(mix(b, f, s)); gCut = 1.;
  if (u < 1.) { float up = 1. - u; p += vec3((own - .5) * .30 * up, ${DROP.high.toFixed(2)} * (1. - u * u), (late - .5) * .24 * up); vec3 x = normalize(vec3(own - .5, .35, late - .5)); float g = up * (2.2 + 3. * own); q = vec4(q.w * x * sin(g) + q.xyz * cos(g) + cross(x * sin(g), q.xyz), q.w * cos(g) - dot(x * sin(g), q.xyz)); if (u <= 0.) size *= .0001; }   // still coming down
  #ifdef PIECES
  { int i = int(aPiece + .5); vec4 m = texelFetch(uAct, ivec2(0, i), 0), n = texelFetch(uAct, ivec2(1, i), 0); if (m.w < 1.) { p = m.xyz; q = n; gCut = m.w; } if (i == ${CUT}) { size = vec3(1.); gCut = 0.; } }
  #endif
  vec3 q2 = q.xyz * 2.; float xx = q.x * q2.x, yy = q.y * q2.y, zz = q.z * q2.z, xy = q.x * q2.y, xz = q.x * q2.z, yz = q.y * q2.z, wx = q.w * q2.x, wy = q.w * q2.y, wz = q.w * q2.z;
  flyPose = uTray * mat4(vec4(1. - yy - zz, xy + wz, xz - wy, 0.) * size.x, vec4(xy - wz, 1. - xx - zz, yz + wx, 0.) * size.y, vec4(xz + wy, yz - wx, 1. - xx - yy, 0.) * size.z, vec4(p, 1.));
  aShape = w.w; vSkin = floor(e.w) * .5; vPour = vec4(e.xyz * ${LIE.toFixed(2)}, 1.);
}
vec3 freshPos(out float mir){
  float kf = floor(aShape * .5 + .01); int k = int(kf); mir = 1. - 2. * (aShape - 2. * kf);
  int i = gDry < ${STEP[0].toFixed(2)} ? 0 : gDry < ${STEP[1].toFixed(2)} ? 1 : 2; float u = i == 0 ? gDry / ${STEP[0].toFixed(2)} : i == 1 ? (gDry - ${STEP[0].toFixed(2)}) / ${(STEP[1] - STEP[0]).toFixed(2)} : (gDry - ${STEP[1].toFixed(2)}) / ${(1 - STEP[1]).toFixed(2)};
  #define KEY(j) texelFetch(uKeys, ivec2(gl_VertexID, k * 9 + (j)), 0).xyz
  vec3 p = mix(KEY(i), i < 2 ? KEY(i + 1) : texelFetch(uTable, ivec2(gl_VertexID, k), 0).xyz, u); p.z *= mir;
  gN = i < 2 ? mix(KEY(3 + i), KEY(4 + i), u) : KEY(5); gE = i < 2 ? mix(KEY(6 + i), KEY(7 + i), u) : KEY(8); gN.z *= mir; gE.z *= mir; gM = vec3(0.);
  #ifdef PIECES
  { int o = int(aPiece + .5) * 4;
    #define CUTS(j) texelFetch(uPieces, ivec2(gl_VertexID, o + (j)), 0).xyz
    p = mix(CUTS(0), p, gCut); gN = mix(CUTS(1), gN, gCut); gE = mix(CUTS(2), gE, gCut); gM = CUTS(3); }
  #endif
  return p;
}
#define instanceMatrix flyPose
`;

export async function createFresh(T, { slices: pour, tray, fine = true, count = pour.count, yaw = -.62, mangoAt = [.0, -.035], peel = null, seed = 5 } = {}) {
  const detail = pour.detail, d = await load(T, detail), dh = await load(T, 'high', { like: d }), dl = detail === 'low' ? d : await load(T, 'low', { like: d }), K = d.J.shapes.length, COLS = pour.data.length / 4 / (count + pour.close.instanceMatrix.count);
  let s = seed, since = performance.now(); const breathe = () => performance.now() - since < 7 ? null : new Promise(r => { const c = new MessageChannel; c.port1.onmessage = () => { since = performance.now(); r() }; c.port2.postMessage(0) });   // one short task after the other, so that the page keeps moving
  const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }, S = v => (R() * 2 - 1) * v;
  const own = i => { const o = (i * COLS + 6) * 4, a = pour.data, n = a[o + 7] % 1; const L = a[o + 2] * long[a[o + 3] >> 1], l = L * (fine ? .84 : 1.22), top = fine ? .150 : .232, k = Math.min(l, top + (l - top) * .45) / L, z = a[o + 2] * k; return { size: z, grow: k, green: a[o + 7] >= 2, k: a[o + 3] >> 1, mir: a[o + 3] % 2 ? -1 : 1, wideF: z * mix(1, n, .25), wideD: z * n } };
  const floats = (a, w, h) => { const t = new T.DataTexture(a, w, h, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t };

  /* ---------- the shapes on the way from fresh to dried ---------- */
  const keys = async (data, name) => { const g = grid(data, name), a = new Float32Array(g.W * K * 9 * 4); g.fresh = []; for (let k = 0; k < K; k++) for (const [j, [f, w]] of [[.10, 0], [.42, .58], [.74, .88]].entries()) { await breathe(); const P = uncurl(T, g, k, f, w), n = normals(g, P); if (!j) g.fresh.push(P); [P, n.face, n.edge].forEach((L, m) => L.forEach((p, i) => a.set(p, ((k * 9 + m * 3 + j) * g.W + i) * 4))) } g.tex = floats(a, g.W, K * 9); return g };
  const G = await keys(d, detail), GH = await keys(dh, 'high'), GL_ = dl === d ? G : await keys(dl, 'low');

  /* ---------- which slices come out of this mango: the ones whose fresh length fits ---------- */
  const longest = P => { let a = 9, b = -9; for (const p of P) { a = Math.min(a, p[0]); b = Math.max(b, p[0]) } return b - a }, lens = G.fresh.map(longest), long = d.J.shapes.map((_, k) => { const P = []; for (let c = 0; c < G.C; c++) P.push(G.at(k, c, 0), G.at(k, c, G.H - 1)); return longest(P) }), slabs = [];
  const CUTS = [0, .0185, .0285, .0385, .0480, .0625];
  for (const side of [1, -1]) for (let j = 0; j < SLABS; j++) for (const strip of [0, 1]) { const [a, b] = reach(CUTS[j]); slabs.push({ side, j, strip, long: skin(Math.PI / 2, b)[0] - skin(Math.PI / 2, a)[0] }) }
  const taken = new Set; for (const b of [...slabs].sort((a, b) => b.long - a.long)) { let best = -1, v = 9; for (let i = 0; i < count; i++) if (!taken.has(i)) { const o = own(i), e = Math.abs(o.size * lens[o.k] - b.long * .94) + (FRESH[o.k][0] === 'half' ? 0 : FRESH[o.k][0] === (b.j ? 'slab' : 'hollow') ? .008 : .06) + (o.green ? .02 : 0); if (e < v) { v = e; best = i } } taken.add(best); b.id = best }

  /* ---------- where they lie: dropped one after another on a map of heights, once fresh and once dried ---------- */
  const N = 96, cell = 1 / N, bowl = r => r < .30 ? r * .02 : r < .385 ? .006 + (r - .30) * .235 : r < .425 ? .026 + (r - .385) * .65 : .052 + (r - .425) * 1.3;
  const map = () => { const h = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = bowl(Math.hypot((i + .5) * cell - .5, (j + .5) * cell - .5)); return h }, HF = map(), HD = map(), q0 = new T.Quaternion, q1 = new T.Quaternion, V = new T.Vector3, E = new T.Euler;
  const seenAt = new Int32Array(N * N); let round = 0; const cellOf = v => clamp(Math.floor((v + .5) * N), 0, N - 1), h = (H, x, z) => H[cellOf(z) * N + cellOf(x)];
  const PROBE = []; for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) PROBE.push([a * .042, b * .022]);
  /* how high and how sloped the pile is under a slice lying here: mean height, slope along it, slope across it */
  const under = (H, x, z, turn, k = 1) => { const c = Math.cos(turn), n = Math.sin(turn); let m = 0, a = 0, b = 0, top = 0; for (const [u, w] of PROBE) { const y = h(H, x + c * u * k + n * w, z - n * u * k + c * w); m += y; a += y * u * k; b += y * w; top = Math.max(top, y) } return [m / 15, a / (.05292 * k * k), b / .00484, top] };
  const lo = new Float32Array(N * N), hi = new Float32Array(N * N), hit = new Int32Array(N * N);
  function drop(H, g, P, size, wide, mir, x, z, turn, flip, wild, steep, into, thick) {   // into: how far it settles between the others, thick: how much of its own height it adds
    const [, a, b] = under(H, x, z, turn, size * 5), n = g.C * (g.R + 1), pts = new Float32Array(n * 3); q0.setFromEuler(E.set(-clamp(b, -steep, steep) + S(wild), turn, clamp(a, -steep, steep) + S(wild * .4), 'YXZ')); if (flip) q0.multiply(q1.set(1, 0, 0, 0));
    for (let i = 0; i < n; i++) V.set(P[i][0] * size, P[i][1] * size, P[i][2] * mir * wide).applyQuaternion(q0).toArray(pts, i * 3);
    let m = 0; round++; for (let c = 0; c < g.C - 1; c++) for (let r = 0; r < g.R; r++) { const A = (c * (g.R + 1) + r) * 3, B = A + 3, C = A + (g.R + 1) * 3, D = C + 3; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const u = i / 4, v = j / 3, f = e => (pts[A + e] * (1 - v) + pts[B + e] * v) * (1 - u) + (pts[C + e] * (1 - v) + pts[D + e] * v) * u, o = cellOf(z + f(2)) * N + cellOf(x + f(0)), y = f(1); if (seenAt[o] !== round) { seenAt[o] = round; hit[m++] = o; lo[o] = hi[o] = y } else { if (y < lo[o]) lo[o] = y; if (y > hi[o]) hi[o] = y } } }
    const gap = []; for (let i = 0; i < m; i++) gap.push(H[hit[i]] - lo[hit[i]]); gap.sort((a, b) => b - a); const y = gap[Math.round((m - 1) * into)]; for (let i = 0; i < m; i++) H[hit[i]] = Math.max(H[hit[i]], y + mix(lo[hit[i]], hi[hit[i]], thick));
    return [x, y, z, q0.x, q0.y, q0.z, q0.w];
  }
  const dry = d.J.shapes.map((_, k) => { const P = []; for (let c = 0; c < GL_.C; c++) for (let r = 0; r <= GL_.R; r++) P.push(GL_.at(k, c, r)); return P });
  /* places for the others: a loose heap, higher in the middle. The first to leave the tray lie next to its lip (+x) */
  const spots = []; const free = count - CUT; for (let i = 0; i < free; i++) { await breathe(); let best, v = -1; for (let q = 0; q < 5; q++) { const e = (fine ? .372 : .345) * R() ** (fine ? .50 : .56), a = R() * 6.2832, p = [Math.cos(a) * e, Math.sin(a) * e]; let m = 9; for (const o of spots) m = Math.min(m, Math.hypot(o[0] - p[0], o[1] - p[1])); if (m > v) { v = m; best = p } } spots.push(best) }
  spots.sort((a, b) => b[0] - a[0]); for (const p of spots) p[2] = p[0] + S(.16); spots.sort((a, b) => b[2] - a[2]);
  const rest = new Float32Array(count * 16), others = []; for (let i = 0; i < count; i++) if (!taken.has(i)) others.push(i); others.sort((a, b) => pour.list[a].t0 - pour.list[b].t0); others.forEach((id, i) => spots[i].push(id));
  const put = (id, F, D, late) => { if (F[3] * D[3] + F[4] * D[4] + F[5] * D[5] + F[6] * D[6] < 0) for (let i = 3; i < 7; i++) D[i] *= -1; rest.set([F[0], F[1], F[2], late, F[3], F[4], F[5], F[6], D[0], D[1], D[2], own(id).grow, D[3], D[4], D[5], D[6]], id * 16) };
  const lay = (id, x, z, turn, flip, when = -1) => { const o = own(id), F = drop(HF, GL_, GL_.fresh[o.k], o.size, o.wideF, o.mir, x, z, turn, flip, .05, .30, .10, .9), D = drop(HD, GL_, dry[o.k], o.size, o.wideD, o.mir, x * .985 + S(.008), z * .985 + S(.008), turn + S(.22), flip, .13, .30, fine ? .10 : .16, fine ? .74 : .60); put(id, F, D, when); return F };
  /* the order in which they come down: from the rim inwards, not one after the other along it. Each turns until it lies low */
  const rain = () => { spots.sort((a, b) => (Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1])) * 1.6 + R() * .5 - .25); const o = spots.map(p => [p, -Math.hypot(p[0], p[1]) * .9 + R()]).sort((a, b) => a[1] - b[1]); return o.map(x => x[0]) };
  const others2 = async () => { const O = rain(); others.length = 0; for (const [n, p] of O.entries()) { others.push(p[3]); await breathe(); const r = Math.hypot(p[0], p[1]), tangent = -Math.PI / 2 - Math.atan2(p[1], p[0]), room = clamp((.43 - r) / .08); let best = 0, v = 9; for (let i = 0; i < 10; i++) { const a = (R() < .5 ? 0 : Math.PI) + tangent + S(mix(.45, 1.57, room)), u = under(HF, p[0], p[1], a), e = u[0] * .5 + u[3] + .012 * Math.abs(u[1]); if (e < v) { v = e; best = a } } lay(p[3], p[0], p[1], best, R() < .30, n / free) } };

  /* ---------- the mango: how it stands, how its slices fall ---------- */
  const [mx, mz] = mangoAt; let foot = 0; for (let a = -.04; a <= .041; a += .01) foot = Math.max(foot, h(HF, mx + a * Math.cos(yaw), mz - a * Math.sin(yaw)) * .8 + .001);
  let low = 9; for (let v = .1; v < .9; v += .02) low = Math.min(low, skin(Math.PI, v)[1]); const base = foot - low, QY = new T.Quaternion().setFromAxisAngle(V.set(0, 1, 0), yaw), pieces = [], rows = new Float32Array(GH.W * (CUT + 1) * 4 * 4), M = new T.Matrix4, AX = new T.Vector3(1, 0, 0);
  const world = p => { V.set(...p).applyQuaternion(QY); return [V.x + mx, V.y + base, V.z + mz] }, store = (n, L) => L.forEach((a, m) => a.forEach((p, i) => rows.set(p, ((n * 4 + m) * GH.W + i) * 4)));
  /* The near half falls open first, cut by cut from the outside, towards the eye. The other half stands a moment with the stone in it, then its outer cuts fall away,
     the stone tips over, and the last two cuts come down over it. `way`: to which side a cut falls */
  const START = b => b.side > 0 ? .06 + (SLABS - 1 - b.j) * .058 : b.j > 1 ? .50 + (SLABS - 1 - b.j) * .045 : .645 + b.j * .075;
  slabs.sort((a, b) => START(a) - START(b) || a.strip - b.strip); for (const [n, b] of slabs.entries()) {
    await breathe();
    const o = own(b.id), z0 = CUTS[b.j], z1 = CUTS[b.j + 1], cap = b.j === SLABS - 1, c = piece(GH, z0, z1, b.side, b.strip, o.mir, cap, !b.j), div = p => [p[0] / o.size, p[1] / o.size, p[2] / o.wideF], way = b.side < 0 && b.j < 2 ? 1 : b.side;
    store(n, [c.P.map(div), c.F, c.N, c.M]); const q = new T.Quaternion().setFromRotationMatrix(M.makeBasis(...c.basis.map(a => new T.Vector3(...a))));
    const end = QY.clone().multiply(new T.Quaternion().setFromAxisAngle(AX, way * Math.PI / 2)).multiply(q), e = V.set(1, 0, 0).applyQuaternion(end).toArray(), out = (way === b.side ? .012 + b.j * .030 + b.strip * (.066 + .010 * b.j) : -.034 + b.strip * .070) + .018 + S(.010), along = S(.050 + .030 * b.j), p = world([along, 0, way * out]);
    const F = lay(b.id, p[0], p[2], Math.atan2(-e[2], e[0]) + S(.22 + .16 * b.j), way !== b.side), t0 = START(b);
    let footY = 9; for (let i = 0; i < 9; i++) footY = Math.min(footY, skin(rimAt(z0, .3 + i * .05, false), .3 + i * .05)[1]); pieces.push({ ...b, way, q, mid: c.mid, end, F, footY, footZ: b.side * (way === b.side ? z1 : z0), t0, t1: Math.min(1, t0 + .23 + .02 * b.strip) });
  }
  { const c = stone(GH); store(CUT, [c.P, c.N, c.N, c.M]) }
  await others2();
  const act = new Float32Array((CUT + 1) * 8), actT = floats(act, 2, CUT + 1), qa = new T.Quaternion, qb = new T.Quaternion, qc = new T.Quaternion;
  function move(o, r) {
    pieces.forEach((b, n) => {
      const e = clamp((o - b.t0) / (b.t1 - b.t0)), gap = smooth((o - Math.max(.015, b.t0 - .10)) / .10) * (b.side > 0 ? (b.j + .35) * .0030 : b.j > 1 ? b.j * .0030 : 0) * b.side, fall = e < .78 ? (e / .78) ** 2.1 : 1 - .035 * Math.sin((e - .78) / .22 * Math.PI), th = fall * Math.PI / 2, slide = smooth((e - .30) / .70), sink = smooth(e / .35), floor = foot - base + .004;
      const zz = b.mid[2] - b.footZ, yy = b.mid[1] - b.footY, c = Math.cos(th), s = Math.sin(th) * b.way, p = world([b.mid[0], b.footY + yy * c - zz * s - (b.footY - floor) * sink, b.footZ + gap + yy * s + zz * c]), t = world([b.mid[0], floor - zz * b.way, b.footZ + gap + yy * b.way]), k = n * 8;
      for (let j = 0; j < 3; j++) act[k + j] = p[j] + (b.F[j] - t[j]) * slide;
      qa.copy(QY).multiply(qb.setFromAxisAngle(AX, b.way * th)).multiply(b.q); qc.set(b.F[3], b.F[4], b.F[5], b.F[6]).multiply(qb.copy(b.end).invert()); qb.identity().slerp(qc, slide).multiply(qa); act[k + 3] = e >= 1 ? 1 : Math.min(.999, smooth((e - .30) / .70)); act.set([qb.x, qb.y, qb.z, qb.w], k + 4);
    });
    const e = clamp((o - .585) / .16), th = e ** 2 * Math.PI / 2, s = Math.sin(th), c = Math.cos(th), y0 = -STONE[1] + .002, w = world([0, mix(y0, foot - base + STONE[2], e ** 2) - y0 * c - .055 * smooth((r - .55) / .35), -y0 * s]); qa.copy(QY).multiply(qb.setFromAxisAngle(AX, th)); act.set([...w, 0, qa.x, qa.y, qa.z, qa.w], CUT * 8); actT.needsUpdate = true;
  }

  /* ---------- two draw calls: the slices, and the ones that were the mango (finer net) ---------- */
  const restT = floats(rest, 4, count), U = { uRest: { value: restT }, uPieces: { value: floats(rows, GH.W, (CUT + 1) * 4) }, uAct: { value: actT }, uD: { value: 0 }, uShut: { value: 1 }, uRain: { value: 0 }, uPeel: { value: new Float32Array(STROKES.length) }, uTray: { value: tray.mesh.matrix }, tPeel: { value: peel || await new T.TextureLoader().loadAsync(new URL('branch-mango.webp', import.meta.url).href).then(t => { t.flipY = false; t.wrapS = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t }) } }, src = [pour.mesh.material, pour.mesh.customDepthMaterial];
  const make = (data, g, n, cut) => {
    const m = material(T, data, { through: 1 }), b = new T.BufferGeometry, id = new T.InstancedBufferAttribute(new Float32Array(n), 1), pc = new T.InstancedBufferAttribute(new Float32Array(n), 1), low = !cut && GL_ !== G;
    b.setAttribute('position', new T.BufferAttribute(data.p, 3)); b.setAttribute('normal', new T.BufferAttribute(data.n, 3)); b.setAttribute('uv', new T.BufferAttribute(data.uv, 2)); b.setAttribute('aId', id); b.setAttribute('aPiece', pc); b.boundingSphere = new T.Sphere(new T.Vector3, 9);
    let ix = data.ix; if (cut) { const c = GH.C, r = GH.R, cs = USED.filter(x => x < c), rs = r === 14 ? [0, 1, 2, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14] : Array.from({ length: r + 1 }, (_, i) => i); if (cs.at(-1) !== c - 1) cs.push(c - 1); ix = []; const w = r + 1; for (let i = 0; i < cs.length - 1; i++) for (let j = 0; j < rs.length - 1; j++) { const a = cs[i] * w + rs[j], b2 = cs[i] * w + rs[j + 1], e = cs[i + 1] * w + rs[j], f = cs[i + 1] * w + rs[j + 1]; rs[j] < r / 2 ? ix.push(a, b2, e, b2, f, e) : ix.push(a, b2, f, a, f, e) } for (let j = 1; j < rs.length - 2; j++) { ix.push(0, rs[j + 1], rs[j]); const o = (c - 1) * w; ix.push(o, o + rs[j], o + rs[j + 1]) } }
    b.setIndex(low ? [...ix, ...dl.ix] : ix); b.setDrawRange(0, ix.length);
    const lit = (mat, from, shade) => { mat.onBeforeCompile = x => {
      from.onBeforeCompile(x); Object.assign(x.uniforms, U, { uKeys: { value: shade && low ? GL_.tex : g.tex }, uTable: { value: shade && low ? dl.table : data.table } });
      const a = x.vertexShader.indexOf('uniform highp sampler2D uFly'), e = x.vertexShader.indexOf('#define instanceMatrix flyPose'); if (a < 0 || e < 0) throw Error('fresh.js no longer fits pour.js');
      const tab = 'uniform highp sampler2D uTable;'; let v = x.vertexShader.slice(0, a) + (cut ? '#define PIECES\n' : '') + '@@' + x.vertexShader.slice(e + '#define instanceMatrix flyPose'.length).replace(tab, ''); v = v.replace('@@', () => tab + GL);
      v = v.replace('takeOff();', 'lieFresh();').replace(/= slicePos\(mir\);/, '= freshPos(mir);').replace('#include <project_vertex>', shade ? '#include <project_vertex>' : `{ mat3 f = mat3(normalize(flyPose[0].xyz), normalize(flyPose[1].xyz), normalize(flyPose[2].xyz)); vFn = vec4(normalMatrix * (f * gN), gDry); vRn = vec4(normalMatrix * (f * gE), fract(aId * .618 + .31)); transformedNormal = normalize(mix(${cut ? 'mix(vFn.xyz, vRn.xyz, uShut)' : 'vFn.xyz'}, normalize(transformedNormal), gDry)); vMg = vec4(gM, ${cut ? 'aPiece > ' + (CUT - .5).toFixed(1) + ' ? 2. : 1. - gCut' : '0.'}); }\n#include <project_vertex>`);
      x.vertexShader = v; if (!shade) x.fragmentShader = paint(x.fragmentShader);
    }; const key = from.customProgramCacheKey(); mat.customProgramCacheKey = () => key + '-fresh' + (cut ? 'cut' : '') };
    lit(m.m, src[0]); lit(m.depth, src[1], true);
    const mesh = new T.InstancedMesh(b, m.m, n); mesh.customDepthMaterial = m.depth; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; mesh.matrixAutoUpdate = false; if (low) { mesh.onBeforeShadow = () => b.setDrawRange(ix.length, Infinity); mesh.onAfterShadow = () => b.setDrawRange(0, ix.length) }
    return { mesh, id, pc, each: ix.length / 3 };
  };
  const all = make(d, G, count, false), cut = make(dh, GH, CUT + 1, true); all.mesh.name = 'fresh slices'; cut.mesh.name = 'mango'; const group = new T.Group; group.name = 'fresh'; group.add(all.mesh, cut.mesh); group.matrixAutoUpdate = false;
  pieces.forEach((b, n) => { cut.id.array[n] = b.id; cut.pc.array[n] = n }); cut.pc.array[CUT] = CUT; { let n = 0; for (const p of others) all.id.array[n++] = p; for (const b of [...pieces].reverse()) all.id.array[n++] = b.id }
  const mango = { pose: new T.Matrix4().compose(new T.Vector3(mx, base, mz), QY, new T.Vector3(1, 1, 1)).multiply(new T.Matrix4().set(0, -1, 0, -LEN / 2, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)) };
  const peeled = createPeel(T, { map: U.tPeel.value, world, tray }); group.add(peeled.mesh);
  let on = true, wasO = 0, wasR = 0; move(0, 0);
  return {
    group, mesh: all.mesh, cut: cut.mesh, rest: restT, mango, pieces, uniforms: U, textures: [G.tex, GH.tex, GL_.tex, U.uPieces.value, restT, actT], triangles: () => (all.mesh.visible ? all.mesh.count * all.each : 0) + (cut.mesh.visible ? cut.mesh.count * cut.each : 0), peel: peeled.mesh,
    show(v) { on = v; group.visible = v },
    /* tells the branch where its mango has to land, so that branch.at({ picked: 1, fall: 1 }) shows it exactly where the cut one takes over */
    receive(branch, data) { const p = new T.Vector3, q = new T.Quaternion; new T.Matrix4().multiplyMatrices(tray.mesh.matrix, mango.pose).decompose(p, q, new T.Vector3); branch.end.q.copy(q); branch.end.p.copy(p.add(new T.Vector3(...data.middle).applyQuaternion(q))); branch.end.h = 0; branch.end.set = true },
    at(q, o, r, dd) {
      if (!on) return; const over = r < 1 ? 0 : Math.round(clamp((dd - .22) / .56) * CUT); if (o !== wasO || r !== wasR) { wasO = o; wasR = r; move(o, r) } U.uRain.value = r; STROKES.forEach((_, i) => { U.uPeel.value[i] = FRONT(q, i) * 1.02 }); peeled.at(q); U.uShut.value = 1 - smooth((o - .012) / .03); U.uD.value = dd;
      cut.mesh.count = r < 1 ? CUT + 1 : CUT - over; cut.mesh.visible = over < CUT; all.mesh.count = r < 1 ? Math.min(free, Math.ceil(r * (1 + DROP.dur) * free)) : free + over; all.mesh.visible = all.mesh.count > 0;   // while they dry, the slices of this mango go over to the coarser net, one after the other
    }
  };
}

/* ---------- the peel: strips that lift off behind the knife, roll up, and fly over the far rim of the tray, where nobody sees them any more ---------- */
function createPeel(T, { map, world, tray }) {
  const N = STROKES.length, L = 30, C = 4, n = N * L * C, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = [], RING = .0265, from = .03, to = .975, vAt = j => mix(from, to, j / (L - 1));
  const strips = STROKES.map((c, i) => { const at = v => skin(c, v), P = [], len_ = [0], wide = []; for (let j = 0; j < L; j++) { const v = vAt(j); P.push(at(v)); if (j) len_.push(len_[j - 1] + len(sub(P[j], P[j - 1]))); const s = sub(skin(c + .05, v), skin(c - .05, v)); wide.push(len(s) / .1 * WIDE * .96 * Math.min(1, .25 + 6 * Math.min(v - from, to - v))) }
    for (let j = 0; j < L; j++) for (let a = 0; a < C; a++) { const o = (i * L + j) * C + a; uv.set([(c + (a / (C - 1) * 2 - 1) * WIDE) / 6.28319, vAt(j)], o * 2); if (j < L - 1 && a < C - 1) ix.push(o, o + 1, o + C, o + 1, o + C + 1, o + C) } return { c, len: len_, wide, turn: (i % 2 ? 1 : -1) * (.8 + .13 * i) } });
  const g = new T.BufferGeometry, A = new T.BufferAttribute(pos, 3), B = new T.BufferAttribute(nor, 3); A.setUsage(T.DynamicDrawUsage); B.setUsage(T.DynamicDrawUsage); g.setAttribute('position', A); g.setAttribute('normal', B); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new T.MeshLambertMaterial({ map, side: T.DoubleSide }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader
    .replace('#include <map_fragment>', `float outer = step(0., dot(normalize(vNormal), normalize(vViewPosition))); vec3 skinC = texture2D(map, vec2(vMapUv.x, max(vMapUv.y, .003))).rgb; diffuseColor.rgb = mix(vec3(.62, .69, .33), skinC, outer);`)
    .replace('#include <normal_fragment_maps>', 'normal = normalize(vNormal) * (outer * 2. - 1.);').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse += directLight.color * pow(saturate(dot(normal, normalize(directionalLights[0].direction + geometryViewDir))), 30.) * .05;') }; m.customProgramCacheKey = () => 'mango-peel';
  const mesh = new T.Mesh(g, m); mesh.name = 'peel'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.visible = false; mesh.matrixAutoUpdate = false; const X = new T.Vector3, Y = new T.Vector3, Q = new T.Quaternion, AX = new T.Vector3; let was = -1;
  return { mesh, at(q) {
    mesh.visible = q > 0 && q < 1; if (!mesh.visible || q === was) return; was = q;
    strips.forEach((s, i) => { const f = FRONT(q, i), u = FLY(q, i), gone = f <= 0 || u >= 1; let k = i * L * C * 3; const last = k + L * C * 3;
      if (gone) { if (!s.gone) pos.fill(0, k, last); s.gone = true; return } s.gone = false;                 // not begun or already away: folded into one point, nothing to work out
      const vf = mix(from, to, f), jf = f * (L - 1), j0 = Math.min(L - 2, jf | 0), sf = mix(s.len[j0], s.len[j0 + 1], jf - j0), P = skin(s.c, vf), N_ = skinNormal(s.c, vf), t = unit(sub(skin(s.c, Math.min(.99, vf + .01)), skin(s.c, vf - .01))), T_ = unit(add(t, N_, -dot(t, N_))), S_ = cross(T_, N_), c0 = world(add(P, N_, RING));
      const O = world([0, 0, 0]), [px, py, pz] = world(P), [nx, ny, nz] = sub(world(N_), O), [tx, ty, tz] = sub(world(T_), O), [sx, sy, sz] = sub(world(S_), O);   // everything in the space of the tray, once for each strip
      // over the rim in an arc, turning once
      const high = u ** 1.6, lift = mix(.21, .15, i / (N - 1)) * 4 * high * (1 - high), gx = mix(c0[0], -.17 + i * .046, u), gy = mix(c0[1], .026, u) + lift, gz = mix(c0[2], -.512 - .012 * (i % 3), u); Q.setFromAxisAngle(AX.set(.8, .2, s.turn * .4).normalize(), -u * 3.4);
      for (let j = 0; j < L; j++) { const d = Math.max(0, sf - s.len[j]), r = RING * (1 + .10 * d / .2), th = d / r, sn = Math.sin(th), cs = Math.cos(th), w = s.wide[j], a1 = -r * sn, a2 = r * (1 - cs) + .0012, ux = nx * cs + tx * sn, uy = ny * cs + ty * sn, uz = nz * cs + tz * sn, cx = px + tx * a1 + nx * a2, cy = py + ty * a1 + ny * a2, cz = pz + tz * a1 + nz * a2;
        for (let a = 0; a < C; a++, k += 3) { const e = a / (C - 1) * 2 - 1, o = e * w + s.turn * .0068 * th, b = -.22 * w * e * e, m = e * .42; X.set(cx + sx * o + ux * b, cy + sy * o + uy * b, cz + sz * o + uz * b); Y.set(ux + sx * m, uy + sy * m, uz + sz * m);
          if (u > 0) { X.x -= c0[0]; X.y -= c0[1]; X.z -= c0[2]; X.applyQuaternion(Q); X.x += gx; X.y += gy; X.z += gz; Y.applyQuaternion(Q) } pos[k] = X.x; pos[k + 1] = X.y; pos[k + 2] = X.z; nor[k] = Y.x; nor[k + 1] = Y.y; nor[k + 2] = Y.z } } });
    A.needsUpdate = B.needsUpdate = true; mesh.matrix.copy(tray.mesh.matrix); mesh.matrixWorldNeedsUpdate = true;
  } };
}

/* ---------- colour and light: the fresh flesh lies over the finished colour of the pour and goes away with the water ---------- */
function paint(f) {
  const want = (a, b) => { if (!f.includes(a)) throw Error('fresh.js: missing ' + a); f = f.replace(a, () => b) };
  want('#include <common>', `#include <common>
varying vec4 vFn, vRn, vMg; uniform sampler2D tPeel; uniform float uShut, uPeel[${STROKES.length}]; float fWet, fEdge, fSkin, fSheen, fWhole = 0.;
float fFib, fGrain; float fh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float fn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(fh(i), fh(i + vec2(1., 0.)), f.x), mix(fh(i + vec2(0., 1.)), fh(i + 1.), f.x), f.y); }
// 1 where the peel is still on. ph around the fruit, v along it. peelLeft: here and there a soft trace of pale green stays between two strips
float peelOn(float ph, float v){ float x = (${STROKES[0].toFixed(2)} - ph) / ${(2 * WIDE).toFixed(2)}, i = clamp(floor(x + .5), 0., ${(STROKES.length - 1).toFixed(1)}), f = uPeel[int(i)]; return step(f, v); }
float peelLeft(float ph, float v){ float x = (${STROKES[0].toFixed(2)} - ph) / ${(2 * WIDE).toFixed(2)}, b = floor(x), d = abs(x - b - .5); return smoothstep(.17, .02, d + .10 * fn(vec2(v * 9. + b * 7.3, b * 3.1))) * smoothstep(.42, .80, fn(vec2(v * 4.5 + b * 11.7, b * 5.9))); }`);
  want('#include <color_fragment>', `
{ float v = fract(vMapUv.y / uCellF.y), u = fract(vMapUv.x * 2.), t = v < .47 ? clamp(v / .44, 0., 1.) : clamp((.9326 - v) / .4326, 0., 1.), id = vRn.w, dry = vFn.w;
  float skinE = smoothstep(.434, .440, v) * (1. - smoothstep(.500, .506, v)), cutE = smoothstep(.928, .936, v); fEdge = max(skinE, cutE); fWet = 1. - smoothstep(.10, .92, dry);
  float has = step(.75, vSkin); vec2 along = vec2(u * 5. + id * 31., (t + step(.47, v) * 3.) * 17. + 1.6 * sin(u * 4. + id * 9.)); float calm = clamp(1.2 - 9. * fwidth(t), 0., 1.), fib = mix(.5, fn(along) * .6 + fn(along * vec2(2.3, 3.1)) * .4, calm), grain = mix(.5, fn(along * vec2(9., 2.7)), calm); fFib = fib; fGrain = grain;  // threads run along the slice
  vec3 flesh = mix(vec3(.82, .785, .53), vec3(.69, .700, .355), smoothstep(.35, 1., t)) * (.88 + .20 * fh(vec2(id, 3.))); flesh = mix(flesh, vec3(.70, .72, .42), .55 * smoothstep(.10, .0, min(u, 1. - u))); flesh *= .935 + .085 * smoothstep(.15, .85, fib) + .05 * (grain - .5); flesh = mix(flesh, flesh * vec3(.90, .96, .80), smoothstep(.55, .2, fn(vec2(u * 3. + id * 17., t * 2.))) * .9);   // wetter, clearer places
  float under = exp(-(1. - t) / .055) * .75; flesh = mix(flesh, vec3(.30, .41, .125), under * mix(.30, 1., has));                          // greener just below the skin
  vec3 green = vec3(.085, .185, .030) * (.92 + .16 * fib);
  vec3 c = mix(flesh, mix(vec3(.50, .56, .235), green, has), skinE);
  if (vMg.w > .001) { // still the mango: its peel; the stone is pale, with long threads
    if (vMg.w > 1.5) { float th = fn(vec2(vMg.x * 5. + vMg.y, vMg.y * 26.)) * .6 + fn(vec2(vMg.x * 11., vMg.y * 60.)) * .4; c = mix(vec3(.55, .45, .24), vec3(.70, .61, .37), smoothstep(.15, .85, th)) * mix(.75, 1., smoothstep(1.02, .75, length(vMg.xy))); fEdge = 0.; }
    else { float cap = step(1.5, vMg.z), on = max(max(skinE, cap * step(.47, v) * (1. - cutE)), uShut), still = peelOn(vMg.x * 6.28319, vMg.y), here = smoothstep(.02, .20, vMg.w); fSkin = on * still * here;
      float fx = abs(fract((${STROKES[0].toFixed(2)} - vMg.x * 6.28319) / ${(2 * WIDE).toFixed(2)}) - .5) * 2.; vec3 bare = mix(vec3(.60, .64, .290), vec3(.70, .695, .375), smoothstep(.0, .5, fx + .5 * fn(vec2(vMg.x * 17., vMg.y * 6.)) - .25) * .5 + .5 * fn(vec2(vMg.x * 30., vMg.y * 4.))) * (.94 + .08 * fn(vec2(vMg.x * 90., vMg.y * 3.))); /* each stroke leaves a flat band, paler where the knife went deeper */ bare = mix(bare, vec3(.50, .575, .235), .60 * peelLeft(vMg.x * 6.28319, vMg.y)); fWhole = clamp(vMg.w, 0., 1.);  c = mix(c, bare, on * (1. - still) * here); c = mix(c, texture2D(tPeel, vec2(vMg.x, max(vMg.y, .003))).rgb, fSkin); fEdge = max(fEdge, 0.); } }
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(c, diffuseColor.rgb * vec3(1.06, 1.12, 1.05), .60 * smoothstep(.12, .62, dry)), fWet); fSheen = (1. - smoothstep(.02, .30, dry)) * (1. - .75 * fSkin); }`);
  want('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, mix(.30, .52, max(fSkin, .9 * fWhole)), fSheen);`);
  want('#include <clearcoat_normal_fragment_begin>', `
{ vec3 n = normalize(mix(vFn.xyz, vRn.xyz, max(fEdge, uShut * step(.5, fSkin)))); float w = smoothstep(.15, .90, vFn.w); vec3 b = normal; n = normalize(n + (1. - fSkin) * (1. - fEdge) * .10 * (vec3(fFib, fGrain, fn(vMapUv * 190.)) - .5)); normal = normalize(mix(n, b, w)); gThin = mix(.55 * (1. - fSkin), gThin, w); gOpen = mix(1., gOpen, w); }
#include <clearcoat_normal_fragment_begin>`);
  if (f.includes('vec3(.34, .19, .065)')) want('vec3(.34, .19, .065)', 'mix(vec3(.34, .19, .065), vec3(.26, .29, .10), fWet)');
  want('#include <opaque_fragment>', `{ float back = 1. - saturate(dot(normal, geometryViewDir)); outgoingLight = mix(outgoingLight, (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 1.12 + vec3(.80, .86, .78) * (.014 + .050 * pow(back, 2.2) + .25 * (1. - .85 * uShut) * pow(back, 5.)), fSkin); } { float shade = 1. - smoothstep(.25, .9, dot(outgoingLight, vec3(.3, .59, .11)) / max(.05, dot(diffuseColor.rgb, vec3(.3, .59, .11)))); outgoingLight += fWet * (1. - fSkin) * shade * diffuseColor.rgb * vec3(.20, .195, .13); } outgoingLight += fSheen * (min(reflectedLight.directSpecular * mix(2.2, mix(1.3, 2.2, fSkin), fWhole), vec3(.32)) + vec3(.80, .84, .86) * (.022 + (.26 - .20 * uShut) * pow(1. - saturate(dot(normal, geometryViewDir)), 4.)));\n#include <opaque_fragment>`);
  return f;
}

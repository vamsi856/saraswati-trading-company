/* The pour: loose dried slices (shapes of slices-b) slide down a tipping tray and fall through the sun into the open sack.
   It starts from the dried slices as fresh.js has left them on the tray (pour.startFrom). Five of them come past the lens.
   Every slice has up to three arcs: into the sack or onto the rim, off the rim, a last small hop. Its place and turn are worked out in the
   vertex shader from those points and ONE time p (0..1), so the pour runs forwards and backwards and stands still wherever the page stands.
   One gravity for all. JavaScript only picks which slices have to be drawn: released already and not yet buried under the pile.

   const pour = await createPour(stage, { count: 180, detail: 'mid' });  pour.lay(camera track);  stage.pour = pour.at;  pour.half() drops every second slice */
import { load, material } from './slices-b/slices.js';
import { heapRise } from './sack.js';
import { RADIUS, LIE } from './tray.js';

const G = 62;                                                    // gravity, sack widths per p squared: a fall into the sack takes about a quarter of the pour
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) };
const fall = (y0, y1, vy) => (vy + Math.sqrt(Math.max(.0001, vy * vy + 2 * G * (y0 - y1)))) / G;   // how long from y0 to y1 when thrown up with vy
const hop = h => Math.sqrt(2 * G * h);                           // speed upwards for a hop of height h
const COLS = 9;

const FLY = /* glsl */`
uniform highp sampler2D uFly, uRest; uniform vec4 uTrayQ; uniform float uCount; uniform float uP; uniform vec4 uMouth; uniform mat4 uTray;
attribute float aId; varying vec4 vPour; varying float vSkin;     // own colour, light from the sky, dark edge of skin
mat4 flyPose; float aShape;
vec4 fly(int c){ return texelFetch(uFly, ivec2(c, int(aId + .5)), 0); }
vec3 arc(vec4 a, vec4 b){ float T = max(b.w - a.w, 1e-5), u = clamp((uP - a.w) / T, 0., 1.); vec3 p = mix(a.xyz, b.xyz, u); p.y += .5 * ${G.toFixed(1)} * T * T * u * (1. - u); return p; }
vec4 qmul(vec4 a, vec4 b){ return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
void takeOff(){
  vec4 a = fly(0), b = fly(1), c = fly(2), d = fly(3), q = fly(4), s = fly(5), w = fly(6), e = fly(7), l = fly(8);
  bool tray = aId < uCount; vec4 r = tray ? texelFetch(uRest, ivec2(2, int(aId + .5)), 0) : vec4(1.), rq = tray ? texelFetch(uRest, ivec2(3, int(aId + .5)), 0) : vec4(0., 0., 0., 1.); float lies = 1., free = tray ? smoothstep(a.w, b.w, uP) : 1.; w.z *= mix(r.w, 1., free); e.xyz *= mix(${LIE.toFixed(2)}, 1., free);
  vec3 at = uP < b.w ? arc(a, b) : uP < c.w ? arc(b, c) : arc(c, d);
  if (uP < a.w) { // still on the tray: it lies where the drying left it, then slides to the lip
    float s0 = min(.11, a.w - .06); lies = clamp((uP - s0) / (a.w - s0), 0., 1.); lies *= lies; at = (uTray * vec4(mix(r.xyz, vec3(${(RADIUS * .97).toFixed(3)}, .02, l.x), lies), 1.)).xyz; }
  float turn = -(w.y * (d.w - max(uP, c.w)) * step(uP, d.w) + w.x * max(0., c.w - max(uP, b.w)) + s.w * max(0., b.w - max(uP, a.w)));
  q = qmul(q, vec4(s.xyz * sin(turn * .5), cos(turn * .5))); if (uP < a.w && tray) { vec4 q0 = qmul(uTrayQ, rq); q = normalize(mix(dot(q0, q) < 0. ? -q0 : q0, q, lies * lies)); }      // it arrives exactly in the pose in which it stays
  vec3 q2 = q.xyz * 2.; float xx = q.x * q2.x, yy = q.y * q2.y, zz = q.z * q2.z, xy = q.x * q2.y, xz = q.x * q2.z, yz = q.y * q2.z, wx = q.w * q2.x, wy = q.w * q2.y, wz = q.w * q2.z;
  flyPose = mat4(vec4(1. - yy - zz, xy + wz, xz - wy, 0.) * w.z, vec4(xy - wz, 1. - xx - zz, yz + wx, 0.) * w.z, vec4(xz + wy, yz - wx, 1. - xx - yy, 0.) * w.z * fract(e.w), vec4(at, 1.));
  aShape = w.w; float in1 = 1. - smoothstep(uMouth.w, uMouth.w * 1.25, distance(at.xz, uMouth.xz));
  vSkin = floor(e.w) * .5; vPour = vec4(e.xyz, mix(1., mix(.24, 1., smoothstep(uMouth.y - .52, uMouth.y + .06, at.y)), in1));
}
#define instanceMatrix flyPose
`;

export async function createPour(stage, { count = stage.fine ? 230 : 108, detail = stage.fine ? 'mid' : 'low', seed = 11 } = {}) {
  const T = stage.T, d = await load(T, detail, { normalUrl: new URL('slice-n.webp', import.meta.url).href }), at = stage.pourAt, B = at.sack.group.position, yaw = at.sack.group.rotation.y, K = d.J.shapes.length;
  let s = seed; const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }, S = v => (R() * 2 - 1) * v;

  /* ---------- the ground they land on: height of the pile and place of the rim, both in world space ---------- */
  const lx = (x, z) => Math.cos(yaw) * (x - B.x) - Math.sin(yaw) * (z - B.z), lz = (x, z) => Math.sin(yaw) * (x - B.x) + Math.cos(yaw) * (z - B.z);
  const N = 40, H = new Float32Array(N * N).fill(-1), hp = at.sack.heap.geometry.attributes.position.array, cell = v => clamp(Math.round((v / .9 + .5) * (N - 1)), 0, N - 1);
  for (let i = 0; i < hp.length; i += 3) { const j = cell(hp[i + 2]) * N + cell(hp[i]); H[j] = Math.max(H[j], hp[i + 1]) }
  for (let r = 0; r < 6; r++) { const o = H.slice(); for (let j = 0; j < N * N; j++) if (o[j] < 0) { let a = 0, n = 0; for (const e of [-1, 1, -N, N]) if (o[j + e] >= 0) { a += o[j + e]; n++ } if (n) H[j] = a / n } }
  const pile = (x, z, p) => { const a = lx(x, z), b = lz(x, z); return heapRise(a, b, Math.max(0, H[cell(b) * N + cell(a)]), at.sack.shapes.heapBase, stage.fill(p)) };
  const rim = (ang, p) => { const { full, emp } = at.sack.shapes, f = smooth(clamp(stage.fill(p) * 1.08 - .04)), a0 = ang + yaw; let best = -1, o = null; for (let k = 0; k < full.length; k += 3) { let e = Math.abs(Math.atan2(full[k + 2], full[k]) - a0) % (2 * Math.PI); e = Math.min(e, 2 * Math.PI - e); if (e > .07) continue; const y = emp[k + 1] + (full[k + 1] - emp[k + 1]) * f; if (y > best) { best = y; o = k } } const x = emp[o] + (full[o] - emp[o]) * f, z = emp[o + 2] + (full[o + 2] - emp[o + 2]) * f, r = Math.hypot(x, z); return { r, y: best } };

  /* ---------- one slice after the other ---------- */
  /* the colours of the real pale lot, measured in its photo: cream faces, straw, tan, a few light brown; some with a darker edge of skin */
  const COLOURS = [[.42, [.83, .600, .335]], [.80, [.70, .445, .200]], [.93, [.62, .360, .145]], [1, [.47, .260, .105]]], paint = () => { const q = R(), c = COLOURS.find(o => q <= o[0])[1], l = .90 + .22 * R(), w = 1 + S(.10); return [c[0] * l, c[1] * l, c[2] * l * w] };
  const shape = () => (R() < .55 ? 1 + (R() < .35 ? 1 : 0) : 0) + (stage.fine ? .52 + .44 * R() ** .8 : .80 + 0.17 * R() ** .8);   // whole part: strength of the skin edge; rest: how narrow
  const tray = at.tray, TM = new T.Matrix4, lipAt = (t, side) => new T.Vector3(RADIUS * .97, .02, side).applyMatrix4(tray.matrix(t, TM));
  const E = new T.Euler, Q = new T.Quaternion, Q2 = new T.Quaternion, V = new T.Vector3, UP = new T.Vector3(0, 1, 0), tab = d.table.image, NEAR = 5, all = count + NEAR, data = new Float32Array(all * COLS * 4), list = [];
  const low = (k, mir, q) => { let y = 9; for (let i = 0; i < tab.width; i += 2) { const o = (k * tab.width + i) * 4; V.set(tab.data[o], tab.data[o + 1], tab.data[o + 2] * mir).applyQuaternion(q); y = Math.min(y, V.y) } return -y };
  /* a slice on the ground lies as low as its shape allows, it never balances on a tip */
  const settle = (k, mir, turn, side) => { let best = 9; const q = new T.Quaternion; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { q.setFromEuler(E.set(side + a * .22, turn, b * .16, 'YXZ')); let lo = 9, hi = -9; for (let i = 0; i < tab.width; i += 3) { const o = (k * tab.width + i) * 4; V.set(tab.data[o], tab.data[o + 1], tab.data[o + 2] * mir).applyQuaternion(q); lo = Math.min(lo, V.y); hi = Math.max(hi, V.y) } if (hi - lo < best) { best = hi - lo; Q.copy(q) } } return Q };
  const out = Math.round(count * .04), knocks = Math.round(count * .10), lie = [];
  /* places on the ground beside the sack: on the sunny side the camera sees, never on the thread, never two on one spot */
  const free = () => { for (let q = 0; ; q++) { const front = R() < .3, a = front ? 1.32 + .40 * R() : 1.95 + 1.0 * R(), r = front ? .68 + .12 * R() : .70 + .42 * R(), x = Math.cos(a) * r, z = Math.sin(a) * r; if (q > 60 || lie.every(o => Math.hypot(o[0] - x, o[1] - z) > .21)) { lie.push([x, z]); return [a, r] } } };
  for (let i = 0; i < count; i++) {
    // few at first, then the stream, then the last ones one by one
    const u = clamp((i + .5 + S(2.2)) / count, .001, .999), when = .285 + .56 * (u + .11 * Math.sin(2 * Math.PI * u)), size = .155 + .095 * R() ** 1.7, mir = R() < .5 ? 1 : -1, k = R() * K | 0;
    const kind = i % Math.round(count / out) === 4 ? 'miss' : i % Math.round(count / knocks) === 6 ? 'knock' : 'in', P = [], a = R() * 6.283, r = .27 * Math.sqrt(R());
    let from; const side = S(.15), vy = -.6 - 1.8 * R(), leave = (t1, y1) => { let t0 = t1 - .17; for (let q = 0; q < 4; q++) { from = lipAt(t0, side).toArray(); t0 = t1 - fall(from[1], y1, vy) } from = lipAt(t0, side).toArray(); return t0 };
    let x = B.x + Math.cos(a) * r, z = B.z + Math.sin(a) * r;
    if (kind === 'in') { const y1 = pile(x, z, when), t1 = when, t0 = leave(t1, y1 + .03), h = .008 + .035 * R(), x2 = x + S(.05), z2 = z + S(.05), t2 = t1 + fall(y1 + .03, pile(x2, z2, t1 + .05), hop(h)); P.push([...from, t0], [x, y1 + .03, z, t1], [x2, 0, z2, t2], null) }
    else {
      const miss = kind === 'miss', spot = miss ? free() : null, ang = miss ? spot[0] + S(.18) : R() * 6.283, e = rim(ang, when), rr = e.r + (miss ? .035 : -.02), y1 = e.y + .025, t1 = when - .02, t0 = leave(t1, y1);
      x = B.x + Math.cos(ang) * rr; z = B.z + Math.sin(ang) * rr; P.push([...from, t0], [x, y1, z, t1]);
      if (miss) { const far = spot[1] / 1.09, x2 = B.x + Math.cos(spot[0]) * far, z2 = B.z + Math.sin(spot[0]) * far, t2 = t1 + fall(y1, .03, hop(.02 + .035 * R())), t3 = t2 + fall(.03, .02, hop(.03)); P.push([x2, .03, z2, t2], [x2 + (x2 - B.x) * .09, 0, z2 + (z2 - B.z) * .09, t3]) }
      else { const b = ang + S(.5), q = .20 * R(), x2 = B.x + Math.cos(b) * q, z2 = B.z + Math.sin(b) * q, t2 = t1 + fall(y1, pile(x2, z2, when + .07) + .03, hop(.02 + .035 * R())); P.push([x2, pile(x2, z2, t2) + .03, z2, t2], [x2 - Math.cos(b) * .04, 0, z2 - Math.sin(b) * .04, t2 + fall(.03, .0, hop(.012))]) }
    }
    if (!P[3]) P[3] = [...P[2]];
    // how it lies in the end: along the slope, hollow up more often than down
    const late = P[3][3] - (kind === 'miss' ? .93 : .97); if (late > 0) for (const a of new Set(P)) a[3] -= late;
    const e = P[3], land = e[3], g = .05, n = kind === 'miss' ? UP.clone() : new T.Vector3(pile(e[0] - g, e[2], land) - pile(e[0] + g, e[2], land), 2 * g, pile(e[0], e[2] - g, land) - pile(e[0], e[2] + g, land)).normalize();
    const flat = kind === 'miss' ? .25 : when > .78 ? .5 : 1; // the last ones, which stay in sight, lie down properly
    Q.setFromUnitVectors(UP, n); Q2.setFromEuler(E.set((R() < .62 ? 0 : Math.PI) + S(.45 * flat), R() * 6.283, S(.26 * flat), 'YXZ')); Q.multiply(Q2).normalize(); if (kind === 'miss') settle(k, mir, R() * 6.283, R() < .62 ? 0 : Math.PI);
    e[1] = kind === 'miss' ? low(k, mir, Q) * size + .001 : pile(e[0], e[2], land) + low(k, mir, Q) * size * (when > .78 ? .22 : .5); if (kind === 'in') P[2][1] = e[1];
    const ax = V.set(1.2 * S(1), S(.5), S(1)).normalize().toArray(), spin = v => (R() < .5 ? -1 : 1) * v;
    data.set([...P[0], ...P[1], ...P[2], ...P[3], Q.x, Q.y, Q.z, Q.w, ...ax, spin(22 + 26 * R()), spin(12 + 26 * R()), spin(5 + 6 * R()), size * 1.08, k * 2 + (mir < 0 ? 1 : 0), ...paint(), shape(), side, R(), 0, 0], i * COLS * 4);
    list.push({ t0: P[0][3], t3: land, x: e[0], y: e[1], z: e[2], deep: size * .16, stay: kind === 'miss' });
  }
  for (let i = 0; i < count; i++) if (list[i].t0 < 0) throw Error('slice ' + i + ' starts before the pour');

  /* the ones that come close: each flies through a point in front of the lens [p, right, up, away] and drops beside the camera */
  const own = Array.from({ length: NEAR }, (_, i) => ({ k: [11, 3, 4, 0, 11][i], m: R() < .5 ? 0 : 1, ax: [S(1), S(.5), S(1)], a: R(), b: R(), c: R(), col: [[.81, .587, .325], [.69, .428, .186], [.81, .58, .30], [.68, .42, .18]][R() * 4 | 0], sh: 1 + .62 + .34 * R(), turn: R() * 6.283 }));
  const CLOSE = stage.fine ? [[.34, .10, .16, 1.00], [.43, .30, .04, .86], [.52, -.06, .15, .92], [.60, .26, .12, .78], [.68, .06, .07, .95]] : [[.34, .25, .02, 1.45], [.43, -.27, -.04, 1.45], [.52, .27, .04, 1.40], [.60, -.27, .00, 1.45], [.68, .26, -.02, 1.45]];
  let fly = null; function lay(cam) {
    const eye = new T.Vector3, f = new T.Vector3, r = new T.Vector3, u = new T.Vector3, X = new T.Vector3;
    for (let i = 0; i < NEAR; i++) {
      const o = own[i], n = count + i; let A, Bn, C, D, size, w = [0, 0, 0]; settle(o.k, o.m ? -1 : 1, o.turn, o.a < .7 ? 0 : Math.PI);
      const c = CLOSE[i], m = cam(at.start + c[0] * (at.end - at.start)), dt = .15; size = (stage.fine ? .115 : .135) + .03 * o.a; eye.set(m[0], m[1], m[2]); f.set(m[3], m[4], m[5]).sub(eye).normalize(); r.crossVectors(f, UP).normalize(); u.crossVectors(r, f); X.copy(eye).addScaledVector(f, c[3]).addScaledVector(r, c[1]).addScaledVector(u, c[2]);
      const t0 = c[0] - dt, p0 = lipAt(t0, .06), v = X.clone().sub(p0).divideScalar(dt); v.y += .5 * G * dt; const y1 = low(o.k, o.m ? -1 : 1, Q) * size, T1 = (v.y + Math.sqrt(v.y * v.y + 2 * G * (p0.y - y1))) / G, L = p0.clone().addScaledVector(v, T1); A = [...p0.toArray(), t0]; Bn = [L.x, y1, L.z, t0 + T1]; const h = .05; C = [L.x + v.x * h, y1, L.z + v.z * h, t0 + T1 + h]; D = [...C]; w = [16 + 12 * o.b, 8, 0];
      list[n] = { t0 };
      data.set([...A, ...Bn, ...C, ...D, Q.x, Q.y, Q.z, Q.w, ...new T.Vector3(...o.ax).normalize().toArray(), w[0], w[1], w[2], size, o.k * 2 + o.m, ...o.col, o.sh, .06, .9, 0, 0], n * COLS * 4);
    }
    if (fly) fly.needsUpdate = true;
  }

  /* ---------- one draw call ---------- */
  fly = new T.DataTexture(data, COLS, all, T.RGBAFormat, T.FloatType); fly.needsUpdate = true;
  const g = new T.BufferGeometry, id = new T.InstancedBufferAttribute(new Float32Array(all), 1); id.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', new T.BufferAttribute(d.p, 3)); g.setAttribute('normal', new T.BufferAttribute(d.n, 3)); g.setAttribute('uv', new T.BufferAttribute(d.uv, 2)); g.setAttribute('aId', id); g.boundingSphere = new T.Sphere(new T.Vector3(), 9);
  const U = { uFly: { value: fly }, uP: { value: 0 }, uRest: { value: null }, uCount: { value: 0 }, uTrayQ: { value: new T.Quaternion }, uTray: { value: tray.mesh.matrix }, uMouth: { value: new T.Vector4(B.x, .84, B.z, .42) }, uCellF: { value: new T.Vector2(...d.J.cell) } }, mat = material(T, d, { through: 1 });
  const nearShape = await load(T, 'high', { like: d }), nearMat = material(T, nearShape, { through: 1 });
  const wrap = (m, lit) => { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = x => { was(x); Object.assign(x.uniforms, U);
    x.vertexShader = x.vertexShader.replace('attribute float aShape;', '').replace('#include <common>', '#include <common>\n' + FLY).replace('#include <uv_vertex>', 'takeOff();\n#include <uv_vertex>');
    if (lit) x.fragmentShader = x.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vPour; varying float vSkin; uniform vec2 uCellF;
      // the same face of the same slice once more, k times finer, folded back at its ends: it must never run into the empty strips between the slices of the picture, they would lie across the slice as stripes
      vec2 finer(vec2 p, vec2 k, float o){ p /= vec2(.5, uCellF.y); vec2 c = floor(p); p -= c; float b = p.y < .47 ? .035 : .525; vec2 q = abs(fract(vec2(p.x, (p.y - b) / .37) * k * .5 + o) * 2. - 1.); return (c + vec2(.10 + .80 * q.x, b + .37 * q.y)) * vec2(.5, uCellF.y); }`)
      // the drawn skin gives light and dark, every slice has its own colour. The same skin once more, finer, for the fibres
      .replace('#include <map_fragment>', `#include <map_fragment>
      { const vec3 Y = vec3(.3, .59, .11); float l = dot(diffuseColor.rgb, Y) / .36, d = dot(texture2D(map, finer(vMapUv, vec2(1.7, 3.3), .13)).rgb, Y) / .36, d2 = dot(texture2D(map, finer(vMapUv, vec2(2.6, 6.1), .37)).rgb, Y) / .36, v = fract(vMapUv.y / uCellF.y);
        float open = texture2D(uAux, vMapUv).r; float f = pow(l, 1.4) * mix(1., d * d, ${stage.fine ? .42 : .25}) * mix(1.03, d2 * d2, ${stage.fine ? .42 : .20}) * mix(.66, 1.12, smoothstep(.15, .85, open)); f = clamp(f, .46, 1.45); vec3 c = vPour.rgb * pow(vec3(f), f < 1. ? vec3(.78, 1., 1.28) : vec3(1., .93, .80));
        float rimA = exp(-pow((v - .47) / .055, 2.)), rimB = exp(-pow(min(v, .93 - v) / .05, 2.)) ; c = mix(c, mix(c, vec3(.89, .70, .42), .62), rimB * .85);
        c = mix(c, vec3(.33, .150, .050) * mix(.7, 1.3, clamp(d, 0., 1.4)), clamp(rimA * 1.5 * mix(.5, 1.3, clamp(d2, 0., 1.)), 0., 1.) * (vSkin > .75 ? .85 : vSkin * .7)); diffuseColor.rgb = c * min(1., .93 / max(c.r, .001)); }`)
      // lit like the pile they join: the sun decides how bright, the photo decides the colour
      .replace('#include <opaque_fragment>', `{ vec3 base = diffuseColor.rgb; float lum = dot(outgoingLight, vec3(.3, .59, .11)) / max(.02, dot(base, vec3(.3, .59, .11))), day = smoothstep(.05, 1.05, lum);
        outgoingLight = mix(base * mix(.42, 1.30, day) * mix(vec3(.97, .98, 1.), vec3(1.05, 1., .92), day), outgoingLight * 1.25, .25);
        float top = max(outgoingLight.r, .001); outgoingLight *= (top < .82 ? 1. : (1. - .18 * exp((.82 - top) / .18)) / top); }\n#include <opaque_fragment>`)
      .replace('gOpen = a.r;', 'gOpen = a.r * vPour.a;');
  }; m.customProgramCacheKey = () => key + '-pour' };
  for (const q of [mat, nearMat]) { wrap(q.m, true); wrap(q.depth); wrap(q.dist) }
  // the shadow is drawn from the light shapes: their triangles follow the fine ones in the same list, their points have their own table
  let shade = d.table; const fine = d.ix.length;
  if (detail === 'low') g.setIndex(d.ix); else {
    const D = d.J.detail.low, r = D.rows, c = D.cols, W = c * (r + 1), raw = Uint8Array.from(atob(D.pos), x => x.charCodeAt(0)), q = new Int16Array(raw.buffer), a = new Float32Array(W * K * 4), ix = [];
    for (let k = 0; k < K; k++) for (let i = 0; i < c; i++) for (let j = 0; j <= r; j++) for (let x = 0; x < 3; x++) a[(k * W + i * (r + 1) + j) * 4 + x] = q[(k * c * r + i * r + j % r) * 3 + x] / 32767 * .8;
    for (let i = 0; i < c - 1; i++) for (let j = 0; j < r; j++) { const o = i * (r + 1) + j, e = o + r + 1; j < r / 2 ? ix.push(o, o + 1, e, o + 1, e + 1, e) : ix.push(o, o + 1, e + 1, o, e + 1, e) }
    for (let j = 1; j < r - 1; j++) { ix.push(0, j + 1, j); const o = (c - 1) * (r + 1); ix.push(o, o + j, o + j + 1) }
    shade = new T.DataTexture(a, W, K, T.RGBAFormat, T.FloatType); shade.needsUpdate = true; g.setIndex([...d.ix, ...ix]); const own = mat.depth.onBeforeCompile; mat.depth.onBeforeCompile = x => { own(x); x.uniforms.uTable = { value: shade } };
  }
  g.setDrawRange(0, fine);
  const mesh = new T.InstancedMesh(g, mat.m, count); mesh.customDepthMaterial = mat.depth; mesh.customDistanceMaterial = mat.dist; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; mesh.name = 'slices'; at.group.add(mesh); if (shade !== d.table) { mesh.onBeforeShadow = () => g.setDrawRange(fine, Infinity); mesh.onAfterShadow = () => g.setDrawRange(0, fine) }
  // the few close to the lens have finer shapes
  const g2 = new T.BufferGeometry, id2 = new T.InstancedBufferAttribute(new Float32Array(NEAR), 1); g2.setAttribute('position', new T.BufferAttribute(nearShape.p, 3)); g2.setAttribute('normal', new T.BufferAttribute(nearShape.n, 3)); g2.setAttribute('uv', new T.BufferAttribute(nearShape.uv, 2)); g2.setAttribute('aId', id2); g2.setIndex(nearShape.ix); g2.boundingSphere = g.boundingSphere;
  const close = new T.InstancedMesh(g2, nearMat.m, NEAR); close.customDepthMaterial = nearMat.depth; close.castShadow = close.receiveShadow = true; close.frustumCulled = false; close.count = 0; close.name = 'close slices'; at.group.add(close);
  for (const t of [d.color, d.normal, d.aux, d.table, nearShape.table, shade, fly]) stage.renderer.initTexture(t);

  let step = 1;
  const pour = {
    /* the table of fresh.js: where every slice lies on the tray before it leaves. Without it (fresh.js did not arrive) the slices only show up at the lip */
    startFrom(fresh) { U.uRest.value = fresh.rest; U.uCount.value = count },
    mesh, close, list, data, count, detail, live: 0, trianglesEach: d.triangles, textures: [d.color, d.normal, d.aux],
    lay,
    at(p) {
      U.uP.value = p; U.uTrayQ.value.setFromRotationMatrix(tray.mesh.matrix); let n = 0; const a = id.array; let same = true;
      if (p > 0) for (let i = 0; i < count; i += step) { const o = list[i]; if (!U.uCount.value && p < o.t0 - .30) continue; if (p > o.t3 && !o.stay && pile(o.x, o.z, p) > o.y + o.deep) continue; if (a[n] !== i) { a[n] = i; same = false } n++ }
      if (!same) id.needsUpdate = true; mesh.count = pour.live = n; mesh.visible = n > 0;
      n = 0; for (let i = count; i < all; i++) if (p > list[i].t0) id2.array[n++] = i; id2.needsUpdate = true; close.count = n; close.visible = n > 0;
    },
    half() { step = 2; stage.again() } };
  return pour;
}

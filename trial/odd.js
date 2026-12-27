/* The three things that do not belong among the dried slices: 0 a woody stalk with its collar, 1 half a seed shell, 2 a dark crumbled slice with its crumbs.
   They come down with the last slices, still fresh and dull like them (a green stalk, a wet pale shell, a slice with brown places), and dry with them:
   the stalk turns to wood, the shell pale and stringy, the slice black and crumbly. So nothing appears later, and nothing has to be explained.
   Where they lie is worked out here, on the slices as fresh.js has laid them, at five moments of the drying. Shapes and picture: make_odd.py.

   const odd = await createOdd(T, { slices: pour, fresh, tray, sun, fine, base });  scene.add(odd.group)     after createFresh
   odd.at(k1, k2, k3, here, r, d)   k: 0 it lies there .. 1 it is gone behind the far rim. here: whose turn it is, 0, 1 or 2; it lifts by 5 mm; -1 or 3: nobody. Numbers between
                      them fade from one to the next; or three numbers, how far each of them has risen. r, d: the same two numbers fresh.at gets; without them 1, 1 (all down, all dry). No clock: runs both ways
   odd.hand           what a hand does to a piece: .off, three times x y z in the space of the tray, .side, over which side it leaves (-1, 0, 1), .glint 0..1. Change it before at()
   odd.where(i, o)    { p, r } middle and half size in the scene, for the touch area; follows the flight. Give an object of your own as o or read it before the next call
   odd.pieces[i]      { name, touches: numbers of the slices under it: do not take one of these away while it lies there }
   odd.show(on)       off: draws nothing.   One draw call and one for the shadow, odd.triangles each time
   Everything hangs on tray.mesh.matrix. `away`: the way they fly, in the scene, away from the camera; they end behind the rim, hidden from a camera up to 43 degrees above the rim (looked at along "away") */
import { load } from './slices-b/slices.js';
import { patch } from './sack.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t, fract = x => x - Math.floor(x);
const DROP = { dur: .13, high: 1.55 }, KEYS = [0, .25, .5, .75, 1], LIFT = .024, DOWN = -.0165;        // DROP as in fresh.js; DOWN: the ground, seen from the tray
/* the tray from its middle to the top of the rim, as in tray.js */
const PROF = [[0, 0], [.12, .001], [.24, .004], [.33, .011], [.385, .026], [.425, .052], [.448, .078], [.455, .092], [.468, .094], [.474, .084], [.4741, -9]];
const bowl = r => { let i = 1; while (i < PROF.length - 1 && r > PROF[i][0]) i++; const [a, b] = PROF[i - 1], [c, d] = PROF[i]; return r > c ? -9 : mix(b, d, (r - a) / (c - a)) };
/* place on the tray (right, towards the eye) and turn, for many slices and for few; flight: side of the far rim where it ends, height of the hop, turns, axis; end: how far out, how high, how it leans there, and its size: what is big gets smaller while it goes down behind the rim, or it would look out */
const LIE = [
  { name: 'stalk', fine: [-.200, .100, .50], few: [-.120, .235, .42], to: -.30, high: .37, turns: 1, axis: [.25, .35, 1], end: [.494, .037, -1.309, .9] },
  { name: 'seed shell', fine: [.170, .150, -.35], few: [.155, .130, -.36], to: .0, high: .40, turns: 1, axis: [1, .2, .35], end: [.502, .030, .85, .55] },
  { name: 'crumbled slice', fine: [.035, -.130, .25], few: [-.040, -.145, .20], to: .30, high: .35, turns: 1, axis: [.8, -.3, .6], end: [.506, .024, -2.225, .8] }];

async function read(url) {
  const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); let b = new Uint8Array(await r.arrayBuffer());
  if (b[0] === 31 && b[1] === 139) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const l = b[0] | b[1] << 8 | b[2] << 16, h = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + l))); let o = 4 + l;
  const list = (n, w, sign) => { const m = n * w, a = new Int32Array(m); for (let j = 0; j < w; j++) { let v = 0; for (let i = 0; i < n; i++) { const q = j * n + i; v = v + (b[o + q] | b[o + m + q] << 8) & 65535; a[i * w + j] = sign ? v << 16 >> 16 : v } } o += m * 2; return a };
  return { ...h, p: Float32Array.from(list(h.n, 3, true), x => x / 32768 * h.s), uv: Float32Array.from(list(h.n, 2), x => x / 65536), ix: Uint16Array.from(list(h.t, 3)), shade: b.slice(o, o += h.n), part: b.slice(o, o + h.n) };
}

const VERT = `attribute float aPart, aShade; uniform mat4 uPose[NP]; varying float vShade, vPart; mat4 pose;`, TURN = 'pose = uPose[int(aPart + .5)];';
export async function createOdd(T, { slices: pour, fresh, tray, sun = null, fine = true, base = './', away = [0, -1] } = {}) {
  const u = n => new URL(base + n, document.baseURI).href, [D, map, S] = await Promise.all([read(u('odd.bin')), new T.TextureLoader().loadAsync(u('odd.webp')), load(T, pour.detail)]); map.flipY = false; map.colorSpace = T.SRGBColorSpace; map.anisotropy = fine ? 8 : 4;
  const NC = D.crumbs.length, NP = 3 + NC, K = KEYS.length; let since = performance.now(); const breathe = () => performance.now() - since < 6 ? null : new Promise(r => { const c = new MessageChannel; c.port1.onmessage = () => { since = performance.now(); r() }; c.port2.postMessage(0) });

  /* ---------- the slices as they lie at one moment of the drying: a small map of heights around each place ---------- */
  const N = 68, CELL = .0052, HALF = N * CELL / 2, count = pour.count, R = S.J.detail[pour.detail].rows, C = S.J.detail[pour.detail].cols, W = C * (R + 1), rest = fresh.rest.image.data, table = S.table.image.data, keys = fresh.textures[0].image.data, COLS = pour.data.length / 4 / (count + pour.close.instanceMatrix.count), P = new Float32Array(W * 3);
  if (fresh.textures[0].image.width !== W) throw Error('odd.js no longer fits fresh.js');
  const V = new T.Vector3, Q = new T.Quaternion, Q2 = new T.Quaternion, E = new T.Euler, M = new T.Matrix4, SC = new T.Vector3, STEP = [.36, .70];
  function slice(i, d) {
    const o = i * 16, f = (i * COLS + 6) * 4, z = pour.data[f + 2], sh = pour.data[f + 3], n = fract(pour.data[f + 7]), k = sh >> 1, mir = sh % 2 ? -1 : 1, dry = clamp(d * 1.32 - fract(i * .414 + .05) * .32), s = smooth(dry), size = rest[o + 11] * z, wide = rest[o + 11] * z * mix(mix(1, n, .25), n, s);
    Q.set(...[4, 5, 6, 7].map(j => mix(rest[o + j], rest[o + 8 + j], s))).normalize(); const j = dry < STEP[0] ? 0 : dry < STEP[1] ? 1 : 2, t = j === 0 ? dry / STEP[0] : j === 1 ? (dry - STEP[0]) / (STEP[1] - STEP[0]) : (dry - STEP[1]) / (1 - STEP[1]);
    for (let v = 0; v < W; v++) { const a = ((k * 9 + j) * W + v) * 4, b = (k * W + v) * 4, e = c => mix(keys[a + c], j < 2 ? keys[a + W * 4 + c] : table[b + c], t); V.set(e(0) * size, e(1) * size, e(2) * mir * wide).applyQuaternion(Q); P[v * 3] = V.x + mix(rest[o], rest[o + 8], s); P[v * 3 + 1] = V.y + mix(rest[o + 1], rest[o + 9], s); P[v * 3 + 2] = V.z + mix(rest[o + 2], rest[o + 10], s) }
  }
  async function heights(x0, z0, d) {
    const H = new Float32Array(N * N), who = new Int16Array(N * N).fill(-1); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = bowl(Math.hypot(x0 - HALF + (i + .5) * CELL, z0 - HALF + (j + .5) * CELL));
    for (let i = 0; i < count; i++) { const o = i * 16; if (Math.abs(rest[o + 8] - x0) > HALF + .1 || Math.abs(rest[o + 10] - z0) > HALF + .1) continue; await breathe(); slice(i, d);
      for (let c = 0; c < C - 1; c++) for (let r = 0; r < R; r++) { const a = (c * (R + 1) + r) * 3, b = a + 3, e = a + (R + 1) * 3, f = e + 3, n = Math.min(12, 1 + Math.ceil(Math.hypot(P[e] - P[a], P[e + 2] - P[a + 2]) / CELL * 1.3)), m = Math.min(12, 1 + Math.ceil(Math.hypot(P[b] - P[a], P[b + 2] - P[a + 2]) / CELL * 1.3));
        for (let g = 0; g < n; g++) for (let h = 0; h < m; h++) { const s = g / n, t = h / m, at = q => mix(mix(P[a + q], P[b + q], t), mix(P[e + q], P[f + q], t), s), x = Math.floor((at(0) - x0 + HALF) / CELL), z = Math.floor((at(2) - z0 + HALF) / CELL); if (x < 0 || z < 0 || x >= N || z >= N) continue; const y = at(1), k = z * N + x; if (y > H[k]) { H[k] = y; who[k] = i } } } }
    return { H, who };
  }

  /* ---------- each piece comes to rest where its middle is lowest and nothing goes through anything ---------- */
  const own = [0, 1, 2].map(k => { const a = []; for (let i = 0; i < D.n; i++) if (D.part[i] === k) a.push(D.p[i * 3], D.p[i * 3 + 1], D.p[i * 3 + 2]); return a }), yaw = tray.yaw, cy = Math.cos(yaw), sy = Math.sin(yaw), local = (x, z) => [cy * x - sy * z, sy * x + cy * z];
  const poses = new Float32Array(K * NP * 10), pieces = [], ends = [-1, 0, 1].map(() => new Float32Array(NP * 7)), at = (k, n) => (k * NP + n) * 10;            // at five moments of the drying: place, turn, size
  const grown = (n, d) => n === 2 ? [mix(1.10, 1, d), mix(1.5, 1, d), mix(1.42, 1, d)] : n === 1 ? [1, 1, 1] : fine ? [1, mix(1.12, 1, d), mix(1.12, 1, d)] : [1.06, 1.45, 1.45];   // on a small picture the stalk is thicker, or it is lost among the slices
  for (const [n, L] of LIE.entries()) {
    const a = fine ? L.fine : L.few, [x0, z0] = local(a[0], a[1]), turn = a[2] - yaw, pts = own[n], m = pts.length; let px = 0, pz = 0; const touches = new Set, below = new Set;
    for (let k = 0; k < K; k++) { const { H, who } = await heights(x0, z0, KEYS[k]), s = grown(n, KEYS[k]);
      const fit = (rx, rz, mark, lie = -9) => { Q.setFromEuler(E.set(rx, turn, rz, 'YXZ')); M.makeRotationFromQuaternion(Q); const e = M.elements; let y = lie; for (let i = 0; i < m; i += 3) { const p = pts[i] * s[0], q = pts[i + 1] * s[1], w = pts[i + 2] * s[2], x = e[0] * p + e[4] * q + e[8] * w, h = e[1] * p + e[5] * q + e[9] * w, z = e[2] * p + e[6] * q + e[10] * w, c = clamp(Math.floor((z + HALF) / CELL), 0, N - 1) * N + clamp(Math.floor((x + HALF) / CELL), 0, N - 1), v = H[c] - h; if (v > y) y = v; if (mark && who[c] >= 0 && (mark === below || H[c] - h > y - .006)) mark.add(who[c]) } return y };
      let v = 9, bx = 0, bz = 0; const seek = (cx, cz, span, step) => { for (let i = -span; i <= span; i++) for (let j = -span; j <= span; j++) { const x = cx + i * step, z = cz + j * step, y = fit(x, z) + .045 * (Math.abs(x) + Math.abs(z)); if (y < v) { v = y; bx = x; bz = z } } };
      k ? seek(px, pz, 3, .06) : seek(0, 0, 5, .09); await breathe(); seek(bx, bz, 3, .015); px = bx; pz = bz; const y = fit(bx, bz); if (!k) fit(bx, bz, below); else if (k === K - 1) fit(bx, bz, touches, y); Q.setFromEuler(E.set(bx, turn, bz, 'YXZ')); poses.set([x0, y - .0012, z0, Q.x, Q.y, Q.z, Q.w, ...s], at(k, n));
      if (n === 2) D.crumbs.forEach(([x, z, r], i) => { const c = Math.cos(turn), q = Math.sin(turn), X = c * x + q * z, Z = -q * x + c * z, h = (a, b) => H[clamp(Math.floor((Z + b + HALF) / CELL), 0, N - 1) * N + clamp(Math.floor((X + a + HALF) / CELL), 0, N - 1)], top = Math.max(h(0, 0), h(r * .5, 0), h(-r * .5, 0), h(0, r * .5), h(0, -r * .5)), g = smooth((KEYS[k] - .4) / .5); Q.setFromEuler(E.set(0, i * 2.4, 0)); poses.set([x0 + X, top + r * .32, z0 + Z, Q.x, Q.y, Q.z, Q.w, g, g, g], at(k, 3 + i)) }) }   // the slice crumbles while it dries
    let late = .90; for (const i of below) late = Math.max(late, rest[i * 16 + 3] + .02); pieces.push({ name: L.name, touches: [...touches], late: Math.min(1, late) });   // it comes down after every slice that lies under it
  }

  /* ---------- where they end: on the ground close behind the far rim ---------- */
  const A0 = Math.atan2(away[1], away[0]), out = (a, r) => local(Math.cos(a) * r, Math.sin(a) * r);
  for (const side of [-1, 0, 1]) { const E_ = ends[side + 1], to = L => side ? A0 + side * (.86 + .07 * L.to) : A0 + L.to;      // pulled to one side it leaves over that side of the far rim
    LIE.forEach((L, n) => { const a = to(L), [x, z] = out(a, L.end[0] - (side ? .010 : 0)); Q.setFromEuler(E.set(L.end[2], Math.PI / 2 - a - yaw, 0, 'YXZ')); E_.set([x, DOWN + L.end[1], z, Q.x, Q.y, Q.z, Q.w], n * 7) });
    for (let i = 0; i < NC; i++) { const [x, z] = out(to(LIE[2]) + (i / (NC - 1) - .5) * .30, .500 + .008 * (i % 2) - (side ? .012 : 0)); E_.set([x, DOWN + D.crumbs[i][2] * .4, z, 0, 0, 0, 1], (3 + i) * 7) } }

  /* ---------- one draw call ---------- */
  const g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(D.p, 3)); g.setAttribute('uv', new T.BufferAttribute(D.uv, 2)); g.setAttribute('aPart', new T.BufferAttribute(D.part, 1)); g.setAttribute('aShade', new T.BufferAttribute(D.shade, 1, true)); g.setIndex(new T.BufferAttribute(D.ix, 1)); g.computeVertexNormals(); g.boundingSphere = new T.Sphere(new T.Vector3, 9);
  const U = { uPose: { value: Array.from({ length: NP }, () => new T.Matrix4) }, uD: { value: 1 }, uGlint: { value: new Float32Array(3) } }, top = VERT.replace('NP', NP), begin = 'vec3 transformed = (pose * vec4(position, 1.)).xyz;';
  const m = patch(new T.MeshLambertMaterial({ map, side: T.DoubleSide }), 'odd', U, { top, beginnormal_vertex: `${TURN} vec3 objectNormal = normalize(mat3(pose) * normal);`, begin_vertex: begin + ' vShade = aShade; vPart = aPart;' }, {
    top: 'varying float vShade, vPart; uniform float uD, uGlint[3]; float wet;',
    opaque_fragment: 'float shine = uGlint[int(min(vPart, 2.) + .5)]; outgoingLight += shine * (outgoingLight * .45 + pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.2) * vec3(.52, .40, .18));\n#same',
    map_fragment: `vec3 c = texture2D(map, vMapUv).rgb; float l = dot(c, vec3(.3, .59, .11)); wet = 1. - smoothstep(.10, .82, uD);
      vec3 young = vPart < .5 ? mix(vec3(.13, .20, .05), vec3(.30, .38, .13), smoothstep(.03, .25, l)) : vPart < 1.5 ? vec3(.86, .87, .60) * mix(.55, 1.06, smoothstep(.10, .75, l)) : mix(vec3(.82, .84, .50), vec3(.52, .45, .19), .7 * smoothstep(.12, .015, l));
      young = mix(young, vPart < .5 ? vec3(.20, .17, .07) : vPart < 1.5 ? young : vec3(.40, .26, .11), smoothstep(.05, .55, uD) * .9);      // it browns before it blackens
      diffuseColor.rgb = mix(c, young, wet);`,
    aomap_fragment: 'reflectedLight.indirectDiffuse *= vShade * mix(vec3(1.16, 1.02, .80), vec3(1.12, 1.14, .98), wet); reflectedLight.directDiffuse *= mix(1., vShade, .35);' });
  const depth = patch(new T.MeshDepthMaterial({ side: T.DoubleSide }), 'odd-shadow', U, { top, begin_vertex: TURN + begin });
  const mesh = new T.Mesh(g, m), group = new T.Group; mesh.customDepthMaterial = depth; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = mesh.matrixAutoUpdate = group.matrixAutoUpdate = false; mesh.name = 'odd pieces'; group.name = 'odd'; group.add(mesh);

  /* ---------- the pose of every part for the numbers of this moment ---------- */
  const spin = LIE.map(L => new T.Vector3(...L.axis).normalize()), axes = Array.from({ length: NC }, (_, i) => new T.Vector3(Math.sin(i * 2.1), Math.cos(i * 1.3), Math.sin(i * 3.7 + 1)).normalize()), p = new T.Vector3, q0 = new T.Quaternion, q1 = new T.Quaternion, was = new Float64Array(20).fill(-9), now = new Float64Array(20), hand = { off: new Float32Array(9), side: new Int8Array(3), glint: U.uGlint.value }, mid = new Float32Array(9), GONE = new T.Matrix4().makeScale(0, 0, 0).setPosition(0, DOWN, 0); let on = true;
  function part(n, i, k, lift, r, d) {                             // n: part, i: piece it belongs to
    const f = clamp(d) * (K - 1), k0 = Math.min(K - 2, f | 0), t = f - k0, a = at(k0, n), b = at(k0 + 1, n), P = poses, e = n * 7, ends_ = ends[hand.side[i] + 1]; if (k >= 1 || r <= 0) { U.uPose.value[n].copy(GONE); return }
    p.set(mix(P[a], P[b], t), mix(P[a + 1], P[b + 1], t), mix(P[a + 2], P[b + 2], t)); q0.set(P[a + 3], P[a + 4], P[a + 5], P[a + 6]); q1.set(P[b + 3], P[b + 4], P[b + 5], P[b + 6]); q0.slerp(q1, t); SC.set(mix(P[a + 7], P[b + 7], t), mix(P[a + 8], P[b + 8], t), mix(P[a + 9], P[b + 9], t));
    if (r < 1) { const o = 1 - r; p.x += o * (i - 1) * .10; p.y += DROP.high * (1 - r * r); p.z += o * .06; q1.setFromAxisAngle(spin[i], o * (3 + i)); q0.premultiply(q1) }
    if (lift > 0) { p.y += lift; q1.setFromAxisAngle(spin[i], lift * 7); q0.premultiply(q1) }
    p.x += hand.off[i * 3]; p.y += hand.off[i * 3 + 1]; p.z += hand.off[i * 3 + 2];
    if (k > 0) { const L = LIE[i], c = n - 3, w = 1 - Math.pow(Math.max(0, 1 - k / .88), 1.2), high = c < 0 ? L.high : L.high * (.78 + .05 * (c * 7 % 9)), s = c < 0 ? 0 : Math.sin(Math.PI * k) * ((c * 5 % 9) / 8 - .5) * .16; p.x = mix(p.x, ends_[e], w) + s; p.y = mix(p.y, ends_[e + 1], k) + 4 * high * k * (1 - k); p.z = mix(p.z, ends_[e + 2], w); SC.multiplyScalar(mix(1, L.end[3], smooth((k - .78) / .18)));
      q1.set(ends_[e + 3], ends_[e + 4], ends_[e + 5], ends_[e + 6]); q0.slerp(q1, smooth(w)); q1.setFromAxisAngle(c < 0 ? spin[i] : axes[c], (c < 0 ? L.turns : 2) * 2 * Math.PI * w); q0.premultiply(q1) }
    U.uPose.value[n].compose(p, q0, SC); if (n < 3) { mid[n * 3] = p.x; mid[n * 3 + 1] = p.y; mid[n * 3 + 2] = p.z }
  }
  const odd = {
    group, mesh, pieces, poses, ends, hand, triangles: D.t, textures: [map], uniforms: U,
    show(v) { on = v; group.visible = v },
    at(k1 = 0, k2 = 0, k3 = 0, here = -1, r = 1, d = 1) {
      if (!on) return; now[0] = k1; now[1] = k2; now[2] = k3; if (here.length) { now[3] = here[0]; now[6] = here[1]; now[7] = here[2] } else now[3] = here; now[4] = r; now[5] = d; mesh.visible = (k1 < 1 || k2 < 1 || k3 < 1) && r * (1 + DROP.dur) > .88; mesh.matrix.copy(tray.mesh.matrix); mesh.matrixWorldNeedsUpdate = true;
      now.set(hand.off, 8); now.set(hand.side, 17); let same = true; for (let i = 0; i < 20; i++) if (was[i] !== now[i]) { same = false; was[i] = now[i] } if (same || !mesh.visible) return;
      U.uD.value = d; for (let i = 0; i < 3; i++) { const k = clamp(now[i]), lift = LIFT * smooth(here.length ? here[i] : 1 - Math.abs(here - i)) * (1 - k), fall = clamp((r * (1 + DROP.dur) - pieces[i].late) / DROP.dur); part(i, i, k, lift, fall, d); if (i === 2) for (let c = 0; c < NC; c++) part(3 + c, 2, k, 0, fall, d) }
    },
    where(i, o = SPOT) { o.p.set(mid[i * 3], mid[i * 3 + 1], mid[i * 3 + 2]).applyMatrix4(tray.mesh.matrix); o.r = .095; return o }
  }, SPOT = { p: new T.Vector3, r: 0 };
  odd.at(); return odd;
}

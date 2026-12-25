/* The yellow thread: the sewn flower, the needle holes it leaves, the loose end with its needle, and its way along the ground.
   One number undoes the flower: setPulled(0) whole .. setPulled(1) undone. One number moves the needle: setNeedle(length in units).
   air.set({...}) takes the thread off the ground, round a stalk and back to the needle, and lets it fall again; air.off() ends that. */
import * as T from 'three';
import { patch } from './sack.js';

const R = .0031; // half the thickness of the thread
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => t * t * (3 - 2 * t);

/* Wool in light: two strands turned around each other, fine fibres, a soft shine across the thread. vAcross 0..1 around, vAlong in units */
const YARN_V = 'varying float vAcross, vAlong, vDim; varying vec3 vTan;';
const YARN_COLOR = `float w = fwidth(vAlong) * 90.; float turn = vAcross * 2. + vAlong * 74.; float ply = abs(fract(turn) - .5) * 2.;
  float groove = smoothstep(.0, .34, ply); float far = smoothstep(.55, 1.6, w); groove = mix(groove, .82, far);
  float fib = sin((vAcross * 14. + vAlong * 74.) * 6.2832) * .5 + .5; fib = mix(fib, .5, smoothstep(.1, .5, w));
  diffuseColor.rgb *= mix(.60, 1.08, groove) * (.90 + .16 * fib) * vDim; diffuseColor.g *= mix(.84, 1., groove);`;
const YARN_ROUND = `#same
  { float tw = vAcross * 2. + vAlong * 74.; float soft = 1. - smoothstep(.55, 1.6, fwidth(vAlong) * 90.); vec3 along = normalize(vTan); float lean = (fract(tw) - .5) * 1.15, hair = sin((vAcross * 9. + vAlong * 120.) * 6.2832 + sin(vAlong * 311.) * 2.) * .16;
    normal = normalize(normal + along * (lean + hair) * soft); }`;
const YARN_SHINE = `
  { vec3 L = directionalLights[0].direction; vec3 H = normalize(L + geometryViewDir); float th = dot(normalize(vTan), H); float s = pow(max(0., 1. - th * th), 34.);
    reflectedLight.directDiffuse += directLight.color * vec3(1., .93, .72) * s * .060 * clamp(dot(normal, L) * 3., 0., 1.) * mix(.5, 1., vDim); }
  float ndy = abs(dot(normalize(vNormal), geometryViewDir)); reflectedLight.indirectDiffuse *= mix(.55, 1., ndy); reflectedLight.indirectDiffuse += diffuseColor.rgb * pow(1. - ndy, 2.5) * .22;`;

export function createThread({ data, sack, ground, tex, fine, sun }) {
  const P = data.parts, N = P.stitch.shape[0], S = P.stitch.a, SN = P.stitchN.a, SB = P.stitchB.a, group = new T.Group;
  const uPull = { value: 0 }, uFrom = { value: new T.Vector3 }, uMid = { value: new T.Vector3 }, uTo = { value: new T.Vector3 }, uNeedle = { value: 0 }, uTip = { value: new T.Vector3 }, uSlide = { value: 0 }, uLift = { value: new T.Vector3 };

  /* ---------- the flower ---------- */
  const RINGS = fine ? 8 : 6, SIDES = fine ? 6 : 5, sp = [], si = [];
  for (let r = 0; r <= RINGS; r++) for (let s = 0; s <= SIDES; s++) sp.push(r / RINGS, s / SIDES, 0);
  for (let r = 0; r < RINGS; r++) for (let s = 0; s < SIDES; s++) { const a = r * (SIDES + 1) + s, b = a + SIDES + 1; si.push(a, a + 1, b, a + 1, b + 1, b) }
  // the shadow needs only the rough shape of a stitch: a coarse list behind the fine one, over the same points
  const FINE = si.length, rs = fine ? [0, 2, 4, 6, 8] : [0, 3, 6], ss = fine ? [0, 2, 4, 6] : [0, 2, 3, 5]; for (let r = 0; r < rs.length - 1; r++) for (let s = 0; s < 3; s++) { const a = rs[r] * (SIDES + 1), b = rs[r + 1] * (SIDES + 1), c = ss[s], d = ss[s + 1]; si.push(a + c, a + d, b + c, a + d, b + d, b + c) }
  const sg = new T.InstancedBufferGeometry; sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.setAttribute('normal', new T.Float32BufferAttribute(sp, 3)); sg.setIndex(si); sg.instanceCount = N;
  const A = new Float32Array(N * 3), B = new Float32Array(N * 3), M = new Float32Array(N * 3), O = new Float32Array(N * 4); let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // order[i]: which stitch comes out as number i. The last one sewn (at the lower right petal) goes first.
  const first = 3, order = []; for (let k = 0; k < 8; k++) { const p = (first + 8 - k) % 8; for (let i = 0; i < N; i++) if (P.petal.a[i] === p) order.push(i) }
  order.forEach((q, i) => { for (let x = 0; x < 3; x++) { A[i * 3 + x] = S[q * 6 + x]; B[i * 3 + x] = S[q * 6 + 3 + x]; M[i * 3 + x] = SN[q * 3 + x] } O[i * 4] = i; O[i * 4 + 1] = SB[q]; O[i * 4 + 2] = rnd(); O[i * 4 + 3] = rnd() });
  const inst = (g, n, a, s) => g.setAttribute(n, new T.InstancedBufferAttribute(a, s));
  inst(sg, 'aA', A, 3); inst(sg, 'aB', B, 3); inst(sg, 'aN', M, 3); inst(sg, 'aO', O, 4);
  const STITCH = `attribute vec3 aA, aB, aN; attribute vec4 aO; uniform float uPull; uniform vec3 uFrom;
  void stitch(float t, float around, out vec3 pos, out vec3 nor, out vec3 tan, out float gone){
    float f = clamp((uPull - aO.x) / 3.2, 0., 1.); gone = step(1., f);
    float up = smoothstep(0., .45, f), off = smoothstep(.22, .72, f), out2 = smoothstep(.66, 1., f);
    vec3 b = mix(aB, uFrom, off), a = mix(aA, uFrom, out2); float len = distance(aA, aB);
    float r = ${R} * (.90 + .24 * aO.z), ends = smoothstep(0., .13, t) * smoothstep(1., .87, t), bow = 4. * t * (1. - t);
    float endsB = mix(ends, smoothstep(0., .13, t), up);
    vec3 c = mix(a, b, t); vec3 dir = normalize(b - a + vec3(1e-5)); vec3 side = normalize(cross(aN, dir)); vec3 n = cross(dir, side);
    float h = mix(-r * 1.3, r * .62, mix(endsB, 1., out2)) + bow * (aO.y + .0016 + .010 * len / .06 * .22) + bow * up * (.014 + .012 * aO.w);
    c += n * h + side * bow * (aO.w - .5) * .0022;
    float slope = (1. - 2. * t) * 4. * (aO.y + .003 + up * .016) + (1. - up) * (smoothstep(.13, 0., t) - smoothstep(.87, 1., t)) * r * 9.; tan = normalize(dir * max(len, .02) + n * slope);
    vec3 n2 = normalize(cross(tan, side)); n2 = dot(n2, n) < 0. ? -n2 : n2; float a1 = around * 6.28318; vec3 ring = side * cos(a1) * 1.10 + n2 * sin(a1) * .90;
    float thin = r * (.72 + .28 * smoothstep(0., .22, bow)) * (1. - gone); pos = c + ring * thin; nor = normalize(ring); }`;
  const sm = patch(new T.MeshLambertMaterial({ color: 0xFBC20F }), 'stitch', { uPull, uFrom }, {
    top: YARN_V + STITCH, beginnormal_vertex: 'vec3 sPos, objectNormal, sTan; float sGone; stitch(position.x, position.y, sPos, objectNormal, sTan, sGone);',
    begin_vertex: 'vec3 transformed = sPos; vAcross = position.y; vAlong = position.x * distance(aA, aB) + aO.z * 3.; vTan = normalMatrix * sTan; vDim = mix(.62, 1., smoothstep(.0, .2, position.x) * smoothstep(1., .84, position.x)) * (.94 + .1 * aO.w) * mix(.66, 1., clamp(dot(objectNormal, aN) * .9 + .5, 0., 1.));'
  }, { top: YARN_V, map_fragment: YARN_COLOR, normal_fragment_maps: YARN_ROUND, aomap_fragment: YARN_SHINE });
  const flower = new T.Mesh(sg, sm); flower.frustumCulled = false; flower.castShadow = flower.receiveShadow = true; sg.setDrawRange(0, FINE); flower.onBeforeShadow = () => sg.setDrawRange(FINE, si.length - FINE); flower.onAfterShadow = () => sg.setDrawRange(0, FINE);
  flower.customDepthMaterial = patch(new T.MeshDepthMaterial(), 'stitch-depth', { uPull, uFrom }, { top: STITCH, begin_vertex: 'vec3 transformed, sN, sT; float sG; stitch(position.x, position.y, transformed, sN, sT, sG);' });

  /* ---------- needle holes and the pressed, unfaded cloth under every stitch ---------- */
  const hg = new T.InstancedBufferGeometry, hp = [], hi = []; for (let i = 0; i <= 4; i++) hp.push(i / 4, -1, 0, i / 4, 1, 0); for (let i = 0; i < 4; i++) { const a = i * 2; hi.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) }
  hg.setAttribute('position', new T.Float32BufferAttribute(hp, 3)); hg.setIndex(hi); hg.instanceCount = N; for (const n of ['aA', 'aB', 'aN', 'aO']) hg.setAttribute(n, sg.getAttribute(n));
  const holes = new T.Mesh(hg, new T.ShaderMaterial({ uniforms: { uPull }, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: `attribute vec3 aA, aB, aN; attribute vec4 aO; uniform float uPull; varying vec2 vP; varying float vF, vS; varying float vL;
      void main(){ vec3 d = aB - aA; float L = length(d); d /= L; float m = .009, w = .0085, x = mix(-m, L + m, position.x), t = clamp(x / L, 0., 1.); vec3 s = normalize(cross(aN, d)); vP = vec2(x, position.y * w); vL = L; vS = aO.z; vF = smoothstep(.45, 1., clamp((uPull - aO.x) / 3.2, 0., 1.));
        vec3 p = aA + d * x + s * position.y * w + aN * (.0022 + 4. * t * (1. - t) * aO.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 vP; varying float vF, vS, vL;
      void main(){ if (vF <= .003) discard; vec2 a = vP, b = vP - vec2(vL, 0.); a.x *= .82; b.x *= .82; float r = min(length(a), length(b)), hole = 1. - smoothstep(.0015, .0032, r + (vS - .5) * .0008), ring = smoothstep(.0085, .0045, r) * (1. - hole);
        float in_ = smoothstep(-.004, .004, vP.x) * smoothstep(vL + .004, vL - .004, vP.x), press = in_ * smoothstep(.0062, .0012, abs(vP.y));
        float al = max(hole * .84, max(ring * .22, press * .20)) * vF; vec3 c = mix(mix(vec3(.80,.50,.17), vec3(.95,.66,.30), ring), vec3(.035,.02,.008), hole); gl_FragColor = vec4(c, al);
        #include <colorspace_fragment>
      }` }));
  holes.frustumCulled = false; holes.renderOrder = 1;

  /* where the loose end leaves the cloth: a gliding middle of the stitches that are coming out */
  const from = new Float32Array((N + 1) * 3); for (let i = 0; i <= N; i++) { let w = 0; const c = [0, 0, 0]; for (let j = i - 9; j <= i + 9; j++) { const q = clamp(j, 0, N - 1), g = Math.exp(-((j - i) ** 2) / 22); w += g; for (let x = 0; x < 3; x++) c[x] += g * (.35 * A[q * 3 + x] + .65 * B[q * 3 + x] + M[q * 3 + x] * .012) } for (let x = 0; x < 3; x++) from[i * 3 + x] = c[x] / w }

  /* ---------- the way along the ground ---------- */
  const curve = new T.CatmullRomCurve3(ground.points, false, 'centripetal'); curve.arcLengthDivisions = 900; const len = curve.getLength(), SEG = Math.round(len * (fine ? 72 : 48)), HANG = fine ? 40 : 26, W = fine ? 7 : 5;
  const n0 = (x, s) => Math.sin(x * 1.1 + s) * .6 + Math.sin(x * 2.9 + s * 2.1) * .4;
  const path = [], tang = []; for (let i = 0; i <= SEG; i++) { const s = i / SEG * len, p = curve.getPointAt(i / SEG), t = curve.getTangentAt(i / SEG), flat = smooth(clamp(s / .5)) * smooth(clamp((len - s) / .9)); p.x += -t.z * n0(s * 6, 1) * .010 * flat; p.z += t.x * n0(s * 6, 1) * .010 * flat; if (p.y < .02) p.y = Math.max(p.y, R * .85); path.push(p) }
  // where the thread crosses itself the later part lies on top
  for (let i = 0; i < SEG; i++) for (let j = i + 24; j < SEG; j++) { const d = Math.hypot(path[i].x - path[j].x, path[i].z - path[j].z); if (d < .03 && path[j].y < .05) path[j].y = Math.max(path[j].y, R + R * 2 * smooth(1 - d / .03)) }
  for (let i = 0; i <= SEG; i++) tang.push(path[Math.min(SEG, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize());
  const total = (HANG + 1 + SEG + 1) * (W + 1), c = new Float32Array(total * 3), t3 = new Float32Array(total * 3), k = new Float32Array(total * 3), li = []; let v = 0;
  for (let r = 0; r <= HANG + SEG + 1; r++) for (let s = 0; s <= W; s++, v++) { const h = r <= HANG, i = r - HANG - 1, p = h ? path[0] : path[i], q = h ? tang[0] : tang[i]; c.set([p.x, p.y, p.z], v * 3); t3.set([q.x, q.y, q.z], v * 3); k.set([h ? r / HANG - 1.0001 : i / SEG * len, s / W, h ? 1 : 0], v * 3) }
  for (let r = 0; r < HANG + SEG + 1; r++) for (let s = 0; s < W; s++) { const a = r * (W + 1) + s, b = a + W + 1; li.push(a, a + 1, b, a + 1, b + 1, b) }
  const lg = new T.BufferGeometry; lg.setAttribute('position', new T.BufferAttribute(c, 3)); lg.setAttribute('normal', new T.BufferAttribute(t3, 3)); lg.setAttribute('aK', new T.BufferAttribute(k, 3)); lg.setIndex(li);
  const LOOSE = `attribute vec3 aK; uniform vec3 uFrom, uMid, uTo, uTip, uHand; uniform vec3 uLift; uniform float uNeedle, uSlide, uGrip, uSag, uRaise;
  void loose(out vec3 pos, out vec3 nor, out vec3 tan, out float along){
    vec3 cen = position; tan = normal; float r = ${R};
    if (aK.z > .5) { float t = aK.x + 1.0001, u = 1. - t; cen = u*u*u*uFrom + 3.*u*u*t*uMid + 3.*u*t*t*(uTo - normal * .30 + vec3(0., .006, 0.)) + t*t*t*uTo; tan = normalize(3.*u*u*(uMid-uFrom) + 6.*u*t*(uTo - normal * .30 - uMid) + 3.*t*t*normal * .30); along = (t - 1.) * distance(uFrom, uTo) * 1.1; }
    else { along = aK.x; float past = step(uNeedle, aK.x); float near = uNeedle - aK.x; cen += uLift * smoothstep(.02, .70, cen.y) * step(${(len - 1.4).toFixed(3)}, aK.x);
      float rise = smoothstep(.10, .0, near); cen.y += rise * .010 * uRaise * step(cen.y, .05); cen = mix(cen, uTip, past); r *= 1. - past; }
    // held: the slack is taken up and the thread runs straight from the last stitch to the needle, a little lower in the middle
    if (uGrip > 0.) { float u = aK.z > .5 ? (aK.x + 1.0001) * .35 : .35 + .65 * min(1., aK.x / max(uNeedle, .01)); vec3 l = mix(uFrom, uHand, u); l.y = max(l.y - uSag * 4. * u * (1. - u), ${R} * .9); cen = mix(cen, l, uGrip);
      tan = normalize(mix(tan, normalize(uHand - uFrom - vec3(0., uSag * 4. * (1. - 2. * u), 0.)), uGrip)); }
    if (aK.z < .5 && aK.x > uNeedle) cen = uTip;   // whatever lies behind the needle is gathered in its eye
    vec3 side = normalize(cross(vec3(0., 1., 0.02), tan) + vec3(1e-5)); vec3 up = cross(tan, side); float a = aK.y * 6.28318; nor = side * cos(a) + up * sin(a); pos = cen + nor * r; }`;
  const uHand = { value: new T.Vector3 }, uGrip = { value: 0 }, uSag = { value: 0 }, uRaise = { value: 1 }, lu = { uRaise, uFrom, uMid, uTo, uTip, uNeedle, uSlide, uLift, uHand, uGrip, uSag };
  const lm = patch(new T.MeshLambertMaterial({ color: 0xFBC20F }), 'loose', lu, {
    top: YARN_V + LOOSE, beginnormal_vertex: 'vec3 sPos, objectNormal, sTan; float sAlong; loose(sPos, objectNormal, sTan, sAlong);',
    begin_vertex: 'vec3 transformed = sPos; vAcross = aK.y; vAlong = sAlong - uSlide; vTan = normalMatrix * sTan; vDim = mix(1., mix(.60, 1., smoothstep(-.9, .5, objectNormal.y)), step(sPos.y, .03));'
  }, { top: YARN_V, map_fragment: YARN_COLOR, normal_fragment_maps: YARN_ROUND, aomap_fragment: YARN_SHINE });
  const loose = new T.Mesh(lg, lm); loose.frustumCulled = false; loose.castShadow = loose.receiveShadow = true;
  loose.customDepthMaterial = patch(new T.MeshDepthMaterial(), 'loose-depth', lu, { top: LOOSE, begin_vertex: 'vec3 transformed, sN, sT; float sA; loose(transformed, sN, sT, sA); if (aK.z < .5 && position.y < .05) transformed = mix(position, transformed, smoothstep(0., .25, uGrip));' });

  /* the shadow of the thread on the ground: a soft strip of its own, sharp at any distance and free of the shadow map */
  const rp = new Float32Array((SEG + 1) * 6), rt = new Float32Array((SEG + 1) * 6), rk = new Float32Array((SEG + 1) * 4), ri = []; for (let i = 0; i <= SEG; i++) for (let s = 0; s < 2; s++) { const v = i * 2 + s; rp.set([path[i].x, path[i].y, path[i].z], v * 3); rt.set([tang[i].x, tang[i].y, tang[i].z], v * 3); rk[v * 2] = i / SEG * len; rk[v * 2 + 1] = s * 2 - 1; if (i < SEG && s) ri.push(v - 1, v, v + 1, v, v + 2, v + 1) }
  const rg = new T.BufferGeometry; rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.setAttribute('normal', new T.BufferAttribute(rt, 3)); rg.setAttribute('aK', new T.BufferAttribute(rk, 2)); rg.setIndex(ri);
  const uLand = { value: new T.Vector3(1e3, 0, 0) };   // a piece that is still falling: from, to, how near it is to the ground
  const strip = new T.Mesh(rg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { uNeedle, uGrip, uLand, sun: { value: sun.dir }, page: { value: new T.Color(0xF1F2F0) } },
    vertexShader: `attribute vec2 aK; uniform float uNeedle, uGrip; uniform vec3 uLand; uniform vec3 sun; varying vec2 vQ; void main(){ vec3 c = position; vec2 way = -sun.xz / sun.y; vec2 s = normalize(vec2(-normal.z, normal.x)); float across = abs(dot(s, normalize(way))), h = c.y, w = ${R} * (1.7 + 1.0 * across) + h * .03; c.xz += way * (h * .92) + s * aK.y * w; float end = max(uNeedle, uLand.y), on = step(aK.x, end) * mix(1., uLand.z, step(uLand.x, aK.x)) * (1. - smoothstep(.03, .10, h)) * (1. - smoothstep(0., .25, uGrip)); c.y = .0009; vQ = vec2(aK.y, on); if (aK.x > end) c = vec3(position.x, -.01, position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(c, 1.); }`,
    fragmentShader: `uniform vec3 page; varying vec2 vQ; void main(){ float a = 1. - smoothstep(.35, 1., abs(vQ.x)); gl_FragColor = vec4(page * vec3(.36, .35, .36), a * .82 * vQ.y);
      #include <colorspace_fragment>
    }` })); strip.frustumCulled = false; strip.renderOrder = 1;

  /* ---------- the needle: steel, with a long eye ---------- */
  const NL = .25, nr = .0062, np = [], ni = []; const ringN = 10, tip = (x, r1, r2, ox) => { const b = np.length / 3; for (let s = 0; s <= ringN; s++) { const a = s / ringN * Math.PI * 2; np.push(ox + Math.cos(a) * r1, Math.sin(a) * r2, x) } return b };
  const join = (a, b) => { for (let s = 0; s < ringN; s++) ni.push(a + s, b + s, a + s + 1, a + s + 1, b + s, b + s + 1) };
  // z runs from the eye (0) to the point (NL)
  { const z = [.052, .058, .075, .13, .19, .235, NL], w = [1.18, 1.08, 1, 1, .82, .40, .04]; let b = null; z.forEach((q, i) => { const a = tip(q, nr * w[i], nr * w[i] * .94, 0); if (b !== null) join(b, a); b = a });
    for (const s of [-1, 1]) { let b = null; [[.0, .1, .2], [.003, .9, .62], [.010, 1.15, .50], [.030, 1.2, .46], [.046, 1.0, .5], [.056, .4, .6]].forEach(([q, o, r]) => { const a = tip(q, nr * r * .62, nr * .8 * (q ? 1 : .4), s * nr * o * .88); if (b !== null) join(b, a); b = a }) } }
  const ng = new T.BufferGeometry; ng.setAttribute('position', new T.Float32BufferAttribute(np, 3)); ng.setIndex(ni); ng.computeVertexNormals();
  const needle = new T.Mesh(ng, patch(new T.MeshLambertMaterial({ color: 0xb9bcbb, side: T.DoubleSide }), 'steel', {}, {}, {
    aomap_fragment: `vec3 rf = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); float sk = smoothstep(-.12, .30, rf.y); vec3 env = mix(vec3(.10,.095,.085), vec3(.86,.87,.86), sk); env = mix(env, vec3(.20,.21,.22), smoothstep(.55, .75, rf.y) * smoothstep(.98, .8, rf.y) * .6);
      vec3 hL = normalize(directionalLights[0].direction + geometryViewDir); float sp = pow(max(0., dot(normal, hL)), 140.);
      reflectedLight.directDiffuse = reflectedLight.directDiffuse * .16 + directLight.color * sp * .7; reflectedLight.indirectDiffuse = env * .66;` }));
  needle.castShadow = needle.receiveShadow = true; needle.frustumCulled = false;
  group.add(flower, holes, strip, loose, needle);

  /* ---------- the thread in the air: from the ground up to a stalk, twice round it, on to the needle. Its middle line is worked out here for every picture, the rest in the shader ---------- */
  const AN = fine ? 168 : 112, AW = fine ? 6 : 4, IN = Math.round(AN * .36), COIL = Math.round(AN * .26), line = new Float32Array((AN + 1) * 4), flat3 = new Float32Array(AN + 1), lineT = new T.DataTexture(line, AN + 1, 1, T.RGBAFormat, T.FloatType), ag = new T.BufferGeometry, ak = [], ai = [];
  for (let r = 0; r <= AN; r++) for (let s = 0; s <= AW; s++) ak.push(r, s / AW, 0); for (let r = 0; r < AN; r++) for (let s = 0; s < AW; s++) { const a = r * (AW + 1) + s, b = a + AW + 1; ai.push(a, a + 1, b, a + 1, b + 1, b) }
  ag.setAttribute('position', new T.Float32BufferAttribute(ak, 3)); ag.setAttribute('normal', new T.Float32BufferAttribute(ak, 3)); ag.setIndex(ai);
  const AIR = `uniform highp sampler2D uLine; vec4 dot4(int i){ return texelFetch(uLine, ivec2(clamp(i, 0, ${AN}), 0), 0); }
  void air(out vec3 pos, out vec3 nor, out vec3 tan, out float along){ int i = int(position.x + .5); vec4 c = dot4(i); vec3 d = dot4(i + 1).xyz - dot4(i - 1).xyz; float l = length(d); tan = l > 1e-6 ? d / l : vec3(1., 0., 0.); along = c.w; float r = ${R} * step(1e-6, distance(dot4(i + 1).xyz, c.xyz) + distance(dot4(i - 1).xyz, c.xyz));
    vec3 side = normalize(cross(vec3(.02, 1., 0.05), tan) + vec3(1e-5)), up = cross(tan, side); float a = position.y * 6.28318; nor = side * cos(a) + up * sin(a); pos = c.xyz + nor * r; }`;
  const au = { uLine: { value: lineT } }, am = patch(new T.MeshLambertMaterial({ color: 0xFBC20F }), 'air', au, { top: YARN_V + AIR, beginnormal_vertex: 'vec3 sPos, objectNormal, sTan; float sAlong; air(sPos, objectNormal, sTan, sAlong);',
    begin_vertex: 'vec3 transformed = sPos; vAcross = position.y; vAlong = sAlong; vTan = normalMatrix * sTan; vDim = mix(1., mix(.60, 1., smoothstep(-.9, .5, objectNormal.y)), step(sPos.y, .03));' }, { top: YARN_V, map_fragment: YARN_COLOR, normal_fragment_maps: YARN_ROUND, aomap_fragment: YARN_SHINE });
  const airM = new T.Mesh(ag, am); airM.name = 'thread in the air'; airM.frustumCulled = false; airM.castShadow = airM.receiveShadow = true; airM.visible = false; airM.customDepthMaterial = patch(new T.MeshDepthMaterial(), 'air-depth', au, { top: AIR, begin_vertex: 'vec3 transformed, sN, sT; float sA; air(transformed, sN, sT, sA);' }); group.add(airM);
  const V3 = () => new T.Vector3, vA = V3(), vT = V3(), vL = V3(), vS = V3(), vF = V3(), vI = V3(), vO = V3(), vP = V3(), vG = V3(), c1 = V3(), c2 = V3(), c3 = V3(), e1 = V3(), e2 = V3(), e3 = V3();
  const cubic = (o, a, b, c, d, t) => { const s = 1 - t; return o.set(0, 0, 0).addScaledVector(a, s * s * s).addScaledVector(b, 3 * s * s * t).addScaledVector(c, 3 * s * t * t).addScaledVector(d, t * t * t) };
  const turnTo = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d < 0) d += 2 * Math.PI; return b + d };
  const zAxis = new T.Vector3(0, 0, 1);
  const air = { mesh: airM, tip: V3(), dir: V3(),
    /* from: length along the way where the thread leaves the ground. loop: { p, t, r } of the stalk. end: where the needle is. gone 0..1: how much of this has been drawn already
       (IN of it goes up, COIL round the stalk, the rest to the needle). slack 0..1: how much both sides hang through. fall 0..1 and to: it drops onto its way along the ground, needle at length `to`. behind: middle of a fruit it must not touch */
    set({ from, loop, end, gone = 1, slack = 0, fall = 0, to = from, behind = null }) {
      airM.visible = true; uRaise.value = 1 - fall * fall; at(from - .025, vA); vA.y += .0084 * uRaise.value; dirAt(from - .025, vT);   // it begins inside the end of the thread on the ground
      vL.copy(loop.p); const d = vA.distanceTo(vL), rr = loop.r + R * .92;
      vS.crossVectors(loop.t, zAxis).normalize(); vF.crossVectors(vS, loop.t);                  // the stalk's own cross
      vI.copy(vL).sub(vA).normalize(); vO.copy(end).sub(vL).normalize(); const angle = v => Math.atan2(-v.dot(vS), v.dot(vF)), b0 = angle(vI), b1 = turnTo(angle(vO), b0 + .6) + 2 * Math.PI;
      const ring = (o, u) => { const b = b0 + (b1 - b0) * u; return o.copy(vL).addScaledVector(vS, Math.cos(b) * rr).addScaledVector(vF, Math.sin(b) * rr).addScaledVector(loop.t, (u - .5) * R * 5.2) };
      ring(c3, 0); c1.copy(vA).addScaledVector(vT, d * (.12 + .32 * slack)); c1.y = Math.max(c1.y, vA.y + d * .02); c2.copy(c3).addScaledVector(vI, -d * .30); c2.y -= d * .22 * slack; c2.z -= d * (.24 + .10 * smooth(clamp(gone * 1.6))); c1.y += d * .22 * (1 - slack);
      ring(e3, 1); const q = e3.distanceTo(end); e1.copy(e3).lerp(end, .33); e2.copy(e3).lerp(end, .70); e1.y -= q * .42 * slack; e2.y -= q * .40 * slack; e1.x += q * .10 * slack; e1.z -= q * .16 * clamp((vL.z - end.z) / .2);
      const lim = clamp(gone) * AN + IN * .025 / (3 * d * (.12 + .32 * slack)) * (1 - clamp(gone * 8)), f = fall,   // the needle starts at the end of the thread on the ground, not where this one begins
         fy = f * f, fx = smooth(f), spread = (o, t) => { if (t <= IN) cubic(o, vA, c1, c2, c3, t / IN); else if (t <= IN + COIL) ring(o, (t - IN) / COIL); else { const u = (t - IN - COIL) / (AN - IN - COIL); cubic(o, e3, e1, e2, end, u) }
        if (o.y < R) o.y = R * .9; if (f > 0) { const s = from + (to - from) * t / AN; at(s, vG); vG.y += .010 * smooth(clamp(1 - (to - s) / .10)) * f * f; o.x += (vG.x - o.x) * fx; o.z += (vG.z - o.z) * fx; o.y += (vG.y - o.y) * fy } return o };
      let way = from; for (let i = 0; i <= AN; i++) { const x = vP.x, y = vP.y, z = vP.z; spread(vP, Math.min(i, lim)); if (i) way += Math.hypot(vP.x - x, vP.y - y, vP.z - z); line.set([vP.x, vP.y, vP.z, way], i * 4) } 
      // the turns open and the corners go while it falls
      const soft = .5 * Math.min(1, 6 * f * (1 - f)); if (soft > 0) for (let q = 0; q < 14; q++) for (const w of [9, 5, 3]) for (let x = 0; x < 3; x++) { for (let i = 0; i <= AN; i++) flat3[i] = line[i * 4 + x]; for (let i = 1; i < AN; i++) { const j = Math.min(w, i, AN - i); line[i * 4 + x] = flat3[i] * (1 - soft) + (flat3[i - j] + flat3[i + j]) * .5 * soft } }
      // it passes on the far side of the fruit that stays on the branch, also while it falls
      if (behind) for (let i = 0; i <= AN; i++) { const o = i * 4, w = smooth(clamp((.25 - Math.hypot(line[o] - behind.x, line[o + 1] - behind.y)) / .13)), z = behind.z - .098; if (w && line[o + 2] > z) line[o + 2] += (z - line[o + 2]) * w }
      lineT.needsUpdate = true;
      air.tip.copy(vP); spread(air.dir, Math.max(0, lim - 1.2)); air.dir.subVectors(vP, air.dir); if (air.dir.lengthSq() < 1e-9) air.dir.copy(vT); air.dir.normalize(); if (f > 0) { dirAt(to, vG); vG.y *= .3; air.dir.lerp(vG, f * f).normalize() }
      uTip.value.copy(vA); uLand.value.set(from, f > .97 ? to : 0, smooth(clamp((f - .97) / .03))); air.on = true;
      needle.position.copy(air.tip).addScaledVector(air.dir, -.010); needle.quaternion.setFromUnitVectors(zAxis, air.dir); if (f > 0) needle.position.y = Math.max(needle.position.y, .0062);
    },
    off() { if (airM.visible || air.on !== false) { airM.visible = false; uRaise.value = 1; uLand.value.set(1e3, 0, 0); air.on = false } } };

  const tmp = new T.Vector3, at = (s, o) => { const x = clamp(s / len) * SEG, i = Math.min(SEG - 1, x | 0), f = x - i; return o.copy(path[i]).lerp(path[i + 1], f) }, dirAt = (s, o) => { const x = clamp(s / len) * SEG, i = Math.min(SEG - 1, x | 0); return o.copy(tang[i]).lerp(tang[i + 1], x - i).normalize() };
  const look = new T.Vector3, endDir = ground.pin ? ground.pin.clone().normalize() : null;
  uTo.value.copy(path[0]);
  return { group, flower, holes, loose, needle, strip, air, lineT, pointEnd: o => o.set(0, 0, NL).applyQuaternion(needle.quaternion).add(needle.position), length: len, count: N, tip: uTip.value, from: uFrom.value, at, dirAt, path,
    /* length along the way where the thread passes this x for the last time */
    lengthAt(x) { for (let i = SEG; i > 0; i--) if (path[i - 1].x >= x && path[i].x < x) return i / SEG * len; return 0 },
    /* p 0..1: how much of the flower is undone. tight 0..1: how hard the loose end is being pulled right now */
    setPulled(p, tight = 0) {
      const u = clamp(p) * (N + 3.2), i = clamp(u - 1.4, 0, N), a = Math.min(N - 1, i | 0), f = i - a; uPull.value = u;
      for (let x = 0; x < 3; x++) uFrom.value.setComponent(x, from[a * 3 + x] + (from[(a + 1) * 3 + x] - from[a * 3 + x]) * f);
      const q = uFrom.value, d = uTo.value, y = q.y * (.50 - .22 * (1 - tight)) ; uMid.value.set(q.x + (d.x - q.x) * .42, y, q.z + (d.z - q.z) * (.46 - .10 * (1 - tight)) + .05);
      holes.visible = u > .5; flower.visible = u < N + 3.1;
    },
    /* draw only the thread between two lengths along the way: what the camera has left behind costs nothing. a < 0: with the loose end at the flower */
    span(a, b) { const i0 = a < 0 ? 0 : HANG + 1 + Math.max(0, Math.floor(a / len * SEG) - 1), i1 = HANG + 1 + Math.min(SEG, Math.ceil(b / len * SEG) + 2); lg.setDrawRange(i0 * W * 6, Math.max(0, i1 - i0) * W * 6); const s0 = Math.max(0, i0 - HANG - 1), s1 = Math.min(SEG, i1 - HANG - 1); rg.setDrawRange(s0 * 6, Math.max(0, s1 - s0) * 6) },   // and no shadow without its thread
    /* s: how far the needle is along the way. slide: thread that has been drawn through (turns the strands) */
    setNeedle(s, slide = 0, lift = null, hand = null, grip = 0, sag = 0) {
      s = clamp(s, 0, len); uNeedle.value = s; uSlide.value = slide; at(s, uTip.value); dirAt(s, look); if (lift) { uLift.value.copy(lift); if (s > len - 1.4) { const y = clamp((uTip.value.y - .02) / .68); uTip.value.addScaledVector(lift, smooth(y)) } } const low = uTip.value.y < .05; const pin = endDir ? smooth(clamp((s - (len - .16)) / .16)) : 0;
      if (low) { look.y *= .3; look.normalize() } if (pin) look.lerp(endDir, pin).normalize();
      uGrip.value = grip; if (grip > 0) { uHand.value.copy(hand); uSag.value = sag; tmp.copy(hand).sub(uFrom.value); tmp.y += 4 * sag * .35; look.lerp(tmp.normalize(), grip).normalize(); uTip.value.lerp(hand, grip) }
      needle.position.copy(uTip.value).addScaledVector(look, -.010); needle.quaternion.setFromUnitVectors(zAxis, look); if (low) needle.position.y = Math.max(needle.position.y, .0062);
    } };
}

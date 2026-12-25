/* The jute sack: cloth with a folded top, the heap of the real pale photo inside, and stray fibres.
   Both sacks of the prototype share their shapes; each has its own fullness: setFull(0) empty .. setFull(1) heaped. */
import * as T from 'three';

/* small helper: put own code into three's materials. after/before: { chunk: code } */
export function patch(m, key, uniforms, vert, frag) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    for (const [k, v] of Object.entries(vert || {})) s.vertexShader = k === 'top' ? v + '\n' + s.vertexShader : s.vertexShader.replace(`#include <${k}>`, v.replace('#same', `#include <${k}>`));
    for (const [k, v] of Object.entries(frag || {})) s.fragmentShader = k === 'top' ? v + '\n' + s.fragmentShader : s.fragmentShader.replace(`#include <${k}>`, v.replace('#same', `#include <${k}>`));
  };
  m.customProgramCacheKey = () => key; return m;
}
const smooth = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* closed grid (rows x columns) -> geometry with one doubled column for the picture seam; step 2 = the light version for phones */
function grid(pos, nv, nu, step) {
  const rows = []; for (let j = 0; j < nv; j += step) rows.push(j); if (rows[rows.length - 1] !== nv - 1) rows.push(nv - 1);
  const cols = []; for (let i = 0; i < nu; i += step) cols.push(i); cols.push(0);
  const R = rows.length, C = cols.length, at = new Uint32Array(R * C), idx = new Uint16Array((R - 1) * (C - 1) * 6); let q = 0;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) at[r * C + c] = rows[r] * nu + cols[c];
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { const a = r * C + c, b = a + 1, d = a + C, e = d + 1; idx.set([a, d, b, b, d, e], q); q += 6 }
  return { R, C, at, idx };
}
/* a second, coarser skin over the same points, only for the shadow: it costs a quarter */
function twoSkins(g, idx, R, C, flip) {
  const a = [...idx], cut = n => { const o = []; for (let i = 0; i < n - 1; i += 2) o.push(i); o.push(n - 1); return o }, rs = cut(R), cs = cut(C);
  for (let r = 0; r < rs.length - 1; r++) for (let c = 0; c < cs.length - 1; c++) { const p = rs[r] * C + cs[c], b = rs[r] * C + cs[c + 1], d = rs[r + 1] * C + cs[c], e = rs[r + 1] * C + cs[c + 1]; flip ? a.push(p, b, d, b, e, d) : a.push(p, d, b, b, d, e) }
  g.setIndex(new T.BufferAttribute(new Uint16Array(a), 1)); g.setDrawRange(0, idx.length); g.userData = { fine: idx.length, all: a.length };
}
const lightShadow = m => { const { fine, all } = m.geometry.userData; if (!fine) return; m.onBeforeShadow = () => m.geometry.setDrawRange(fine, all - fine); m.onAfterShadow = () => m.geometry.setDrawRange(0, fine) };
const pick3 = (src, at, f = 1) => { const o = new Float32Array(at.length * 3); for (let i = 0; i < at.length; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = src[at[i] * 3 + k] * f; return o };
/* normals from the full grid, so the light version keeps the folds of the fine one */
function gridNormals(p, nv, nu, sign) {
  const o = new Float32Array(p.length);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const l = (j * nu + (i + nu - 1) % nu) * 3, r = (j * nu + (i + 1) % nu) * 3, u = (Math.max(0, j - 1) * nu + i) * 3, d = (Math.min(nv - 1, j + 1) * nu + i) * 3, k = (j * nu + i) * 3;
    const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2];
    const x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, n = sign / (Math.hypot(x, y, z) || 1); o[k] = x * n; o[k + 1] = y * n; o[k + 2] = z * n;
  } return o;
}

/* how high the pile stands at one place: it does not rise as one lid, each handful comes in its own time. The same sum in the shader and here. */
const RISE = `float rise(vec3 p, float edge, float f){ float w = .5 + .25 * (sin(p.x * 31. + 1.3) * sin(p.z * 27. + .4) + sin(p.x * 17. - p.z * 23. + 2.)), c = length(p.xz) / .4; f = clamp(f * 1.17 - .09 * w - .08 * c * c, 0., 1.); return mix(.07 + (p.y - edge) * .30, p.y, f); }`;
export function heapRise(x, z, y, edge, f) { const w = .5 + .25 * (Math.sin(x * 31 + 1.3) * Math.sin(z * 27 + .4) + Math.sin(x * 17 - z * 23 + 2)), c = Math.hypot(x, z) / .4; f = clamp(f * 1.17 - .09 * w - .08 * c * c); return (.07 + (y - edge) * .30) * (1 - f) + y * f }

/* An empty sack does not hang in straight pleats: it leans, twists a little and sinks into itself. Foot and thread side stay where they are. */
function slump(p, nv, nu, nw) {
  for (let i = 0; i < nv * nu; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], a = Math.atan2(z, x), t = smooth(clamp(y / .22)), u = clamp(y / .8), roll = i >= (nw - 14) * nu ? .35 : 1;
    const turn = t * (.045 * Math.sin(y * 5.1 + 1.2 * Math.sin(a + 1)) + .10 * u * Math.sin(a + 2.1) + .05 * u * Math.sin(3 * a + y * 4)); let r = 1 + t * roll * (.010 * Math.sin(y * 11 + 2 * a + 1.5 * Math.sin(3 * a)) * Math.sin(a * 2 + 1.1) + .026 * Math.sin(y * 6.3 - 3 * a + 2.6));
    // creases where the cloth has sunk: each runs a part of the way around, never level
    for (const [q, w, h, slant, wave] of [[1.1, .75, .30, .16, 1.3], [2.0, .6, .50, -.20, 2.1], [-.4, .8, .42, .13, .4], [3.0, .7, .24, -.12, 3.3], [-1.9, .9, .52, .10, .2]]) { let d = Math.atan2(Math.sin(a - q), Math.cos(a - q)); const on = Math.exp(-((d / w) ** 4)), v = (y - h - slant * d - .018 * Math.sin(d * 7 + wave)) / .050; r += t * roll * on * (.026 * Math.exp(-((v - 1.2) ** 2)) - .030 * Math.exp(-(v * v * 1.3))) }
    const c = Math.cos(turn) * r, s = Math.sin(turn) * r;
    p[i * 3] = c * x - s * z; p[i * 3 + 2] = s * x + c * z; p[i * 3 + 1] = y - t * .022 * u * (1 + Math.sin(a * 2 + 2.4));
  }
}

/* one set of shapes for all sacks */
export function sackShapes(data, { fine }) {
  const step = fine ? 1 : 2, P = data.parts, [nv, nu] = P.full.shape, full = P.full.a, emp = new Float32Array(full.length); for (let i = 0; i < full.length; i++) emp[i] = full[i] + P.empty.a[i]; slump(emp, nv, nu, data.nw);
  const g = grid(full, nv, nu, step), nF = gridNormals(full, nv, nu, 1), nE = gridNormals(emp, nv, nu, 1), G = new T.BufferGeometry, n = g.at.length;
  const uv = new Float32Array(n * 2), ao = new Uint8Array(n * 4), rows = P.rows.a, around = 10, tile = 3.33 / around;
  for (let i = 0; i < n; i++) { const r = i / g.C | 0, c = i % g.C, a = g.at[i], row = a / nu | 0; uv[i * 2] = c / (g.C - 1) * around; uv[i * 2 + 1] = rows[row] / tile; ao[i * 4] = P.fullAO.a[a]; ao[i * 4 + 1] = P.emptyAO.a[a]; ao[i * 4 + 2] = row >= data.nw - 1 ? 255 : 0; ao[i * 4 + 3] = clamp((row - (nv - 5)) / 4) * 255 }
  G.setAttribute('position', new T.BufferAttribute(pick3(full, g.at), 3)); G.setAttribute('normal', new T.BufferAttribute(pick3(nF, g.at), 3));
  G.setAttribute('pE', new T.BufferAttribute(pick3(emp, g.at), 3)); G.setAttribute('nE', new T.BufferAttribute(pick3(nE, g.at), 3));
  G.setAttribute('uv', new T.BufferAttribute(uv, 2)); G.setAttribute('ao', new T.BufferAttribute(ao, 4, true)); if (fine) twoSkins(G, g.idx, g.R, g.C); else G.setIndex(new T.BufferAttribute(g.idx, 1)); G.boundingSphere = new T.Sphere(new T.Vector3(0, .5, 0), .85);

  // the heap
  const [hv, hu] = P.heap.shape, h = grid(P.heap.a, hv, hu, step), H = new T.BufferGeometry, hn = h.at.length, huv = new Float32Array(hn * 2), hao = new Uint8Array(hn); for (let i = 0; i < hn; i++) { huv[i * 2] = P.heapUV.a[h.at[i] * 2]; huv[i * 2 + 1] = P.heapUV.a[h.at[i] * 2 + 1]; hao[i] = P.heapAO.a[h.at[i]] }
  const hN = gridNormals(P.heap.a, hv, hu, 1); if (hN[hu * 20 * 3 + 1] < 0) for (let i = 0; i < hN.length; i++) hN[i] = -hN[i];
  const hp = pick3(P.heap.a, h.at), rim = new Float32Array(hn); let base = 9; for (let c = 0; c < hu; c++) base = Math.min(base, P.heap.a[((hv - 1) * hu + c) * 3 + 1]);
  for (let i = 0; i < hn; i++) rim[i] = (i / h.C | 0) / (h.R - 1);
  H.setAttribute('position', new T.BufferAttribute(hp, 3)); H.setAttribute('normal', new T.BufferAttribute(pick3(hN, h.at), 3)); H.setAttribute('uv', new T.BufferAttribute(huv, 2)); H.setAttribute('aoH', new T.BufferAttribute(hao, 1, true)); H.setAttribute('rim', new T.BufferAttribute(rim, 1)); for (let i = 0; i < h.idx.length; i += 3) { const x = h.idx[i + 1]; h.idx[i + 1] = h.idx[i + 2]; h.idx[i + 2] = x } // seen from above
  twoSkins(H, h.idx, h.R, h.C, true); H.boundingSphere = new T.Sphere(new T.Vector3(0, .6, 0), .9);

  // stray fibres: short curved hairs that stand off the cloth, more of them on the fold and at the hem
  let s = 77; const rnd = () => { s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 7, 61 | s) ^ s; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const N = fine ? 1100 : 500, K = 4, a = new Float32Array(N * K * 2 * 3), e = new Float32Array(a.length), fn = new Float32Array(a.length), fe = new Float32Array(a.length), t = new Float32Array(N * K * 2); let w = 0;
  for (let i = 0; i < N; i++) {
    const hem = rnd(), row = hem < .13 ? nv - 1 - (rnd() * 4 | 0) : hem < .36 ? data.nw - 6 + (rnd() * 14 | 0) : 12 + rnd() * (data.nw - 26) | 0, j = (row * nu + (rnd() * nu | 0)) * 3, L = .006 + .024 * rnd() ** 2.6;
    const d = [rnd() - .5, rnd() - .5 - (hem < .13 ? .5 : 0), rnd() - .5], c = [rnd() - .5, rnd() - .7, rnd() - .5], up = .25 + rnd() * .8;
    for (let k = 0; k < K; k++) for (let q = 0; q < 2; q++, w++) { const u = (k + q) / K; for (let x = 0; x < 3; x++) { const o = L * (d[x] * 1.5 * u + c[x] * 1.5 * u * u); a[w * 3 + x] = full[j + x] + nF[j + x] * L * up * u + o; e[w * 3 + x] = emp[j + x] + nE[j + x] * L * up * u + o; fn[w * 3 + x] = nF[j + x]; fe[w * 3 + x] = nE[j + x] } t[w] = u }
  }
  const FG = new T.BufferGeometry; FG.setAttribute('position', new T.BufferAttribute(a, 3)); FG.setAttribute('pE', new T.BufferAttribute(e, 3)); FG.setAttribute('normal', new T.BufferAttribute(fn, 3)); FG.setAttribute('nE', new T.BufferAttribute(fe, 3)); FG.setAttribute('t', new T.BufferAttribute(t, 1)); FG.boundingSphere = G.boundingSphere;
  return { cloth: G, heap: H, fibres: FG, full, emp, nu, nv, nw: data.nw, heapBase: base };
}

const MORPH = 'uniform float uFull; attribute vec3 pE; attribute vec3 nE;';
export function createSack(shapes, tex, sun, { shadow = true } = {}) {
  const uFull = { value: 1 }, uFill = { value: 1 }, G = new T.Group;
  const m = patch(new T.MeshLambertMaterial({ map: tex.jute, normalMap: tex.juteN, normalScale: new T.Vector2(1, 1), side: T.DoubleSide }), 'jute', { uFull }, {
    top: MORPH + 'attribute vec4 ao; varying vec4 vAo; varying float vY; varying vec2 vBig;',
    beginnormal_vertex: 'vec3 objectNormal = normalize(mix(nE, normal, uFull));\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif',
    shadowmap_vertex: 'if (dot(transformedNormal, mvPosition.xyz) > 0.) transformedNormal = -transformedNormal; // the side we look at\n#same',
    begin_vertex: 'vec3 transformed = mix(pE, position, uFull); vAo = vec4(mix(ao.y, ao.x, uFull), ao.zw, 0.); { vec2 c = modelMatrix[3].xz; vAo.w = dot(normalize((modelMatrix * vec4(transformed, 1.)).xz - c), normalize(cameraPosition.xz - c)); } vY = transformed.y; vBig = uv*.37+.2;'
  }, {
    top: 'varying vec4 vAo; varying float vY; varying vec2 vBig;',
    map_fragment: `vec4 cloth = texture2D(map, vMapUv); vec3 big = texture2D(map, vBig).rgb; float inner = gl_FrontFacing ? 0. : (1. - vAo.y) * smoothstep(.35, .0, vAo.w);   // the inside is only seen on the far wall
      float deep = clamp(vAo.x, 0., 1.) * mix(1., .10 + .75 * smoothstep(.30, .86, vY), inner);
      cloth.rgb *= mix(1., dot(big, vec3(.45)) / .47, .16);                     // so the repeat never shows
      cloth.rgb *= mix(vec3(.88,.82,.74), vec3(1.), smoothstep(.0, .13, vY));      // the foot has stood on dusty ground
      cloth.rgb = mix(cloth.rgb, cloth.rgb * cloth.rgb * 1.25, (1. - deep) * .55);  // light that bounces inside a fold turns warm and deep
      diffuseColor *= cloth;`,
    aomap_fragment: `float ndv = abs(dot(normalize(vNormal), geometryViewDir)); float fuzz = pow(1. - ndv, 3.);
      reflectedLight.indirectDiffuse *= mix(.10, 1.12, deep) * vec3(1.03, 1., .95); reflectedLight.directDiffuse *= mix(.55, 1., smoothstep(.05, .45, deep));
      reflectedLight.indirectDiffuse += diffuseColor.rgb * fuzz * .30 * deep;`
  });
  const cloth = new T.Mesh(shapes.cloth, m); cloth.castShadow = shadow; cloth.receiveShadow = true; lightShadow(cloth);
  cloth.customDepthMaterial = patch(new T.MeshDepthMaterial({ side: T.DoubleSide }), 'jute-depth', { uFull }, { top: MORPH, begin_vertex: 'vec3 transformed = mix(pE, position, uFull);' });

  // the heap keeps the colours of the photo: light only changes how bright they are
  const fill = `float f = uFill, q = rim * rim; vec3 transformed = position; transformed.y = rise(position, uBase, f); transformed.xz *= mix(.90, 1., f * f);`;
  const hm = patch(new T.MeshLambertMaterial({ map: tex.heap }), 'heap', { uFill, uBase: { value: shapes.heapBase } }, {
    top: 'uniform float uFill, uBase; attribute float aoH, rim; varying float vHao, vRim;' + RISE, begin_vertex: fill + ' vHao = aoH; vRim = rim;'
  }, {
    top: 'varying float vHao, vRim; uniform float uFill;',
    aomap_fragment: 'reflectedLight.indirectDiffuse *= mix(.55, 1., vHao);',
    opaque_fragment: `vec3 base = diffuseColor.rgb; float lum = dot(outgoingLight, vec3(.3,.6,.1)) / max(.02, dot(base, vec3(.3,.6,.1)));
      lum = mix(.74, 1.13, smoothstep(.22, 1.12, lum)); float edge2 = smoothstep(1., .84, vRim);                     // shadow stays readable, sun never bleaches
      vec3 warm = mix(vec3(.93,.96,1.06), vec3(1.03,1.,.94), smoothstep(.6, 1., lum));
      outgoingLight = base * lum * warm * mix(.50, 1., edge2) * mix(.45, 1., smoothstep(.0, .75, uFill));
      #same`
  });
  const heap = new T.Mesh(shapes.heap, hm); heap.castShadow = shadow; heap.receiveShadow = true; lightShadow(heap);
  heap.customDepthMaterial = patch(new T.MeshDepthMaterial(), 'heap-depth', { uFill, uBase: { value: shapes.heapBase } }, { top: 'uniform float uFill, uBase; attribute float rim;' + RISE, begin_vertex: fill });

  const fm = new T.ShaderMaterial({ uniforms: { uFull, sun: { value: sun.dir }, sunC: { value: sun.lit } }, transparent: true, depthWrite: false,
    vertexShader: MORPH + 'attribute float t; uniform vec3 sun; varying float vL, vT; void main(){ vec3 p = mix(pE, position, uFull), n = normalize(mat3(modelMatrix) * mix(nE, normal, uFull)); vL = .34 + .80 * clamp(dot(n, sun) * .8 + .2, 0., 1.); vT = t; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_Position.z -= .0006 * gl_Position.w; }',
    fragmentShader: 'varying float vL, vT; void main(){ gl_FragColor = vec4(vec3(.72,.50,.255) * vL, .55 * (1. - vT * .7)); #include <colorspace_fragment>\n }'.replace(' #include', '\n#include') });
  const fibres = new T.LineSegments(shapes.fibres, fm); fibres.renderOrder = 3;
  G.add(cloth, heap, fibres);
  return { group: G, cloth, heap, fibres, shapes,
    /* f: 0 empty .. 1 heaped. The cloth fills out a little later than the pile rises. */
    setFull(f) { f = clamp(f); uFill.value = f; uFull.value = smooth(clamp(f * 1.08 - .04)); heap.visible = f > .002 },
    get full() { return uFull.value },
    /* point and outward direction on the cloth, in world space, for an angle around the sack and a height; state 0..1 */
    surface(angle, y, state = 1) {
      const p = state > .5 ? shapes.full : shapes.emp, o = new T.Vector3(0, y, 0), a0 = angle + G.rotation.y; let far = 0; // world angle -> own angle; the outermost layer counts
      for (let k = 0; k < p.length; k += 3) { if (Math.abs(p[k + 1] - y) > .02) continue; const a = Math.atan2(p[k + 2], p[k]); let d = Math.abs(a - a0) % (2 * Math.PI); d = Math.min(d, 2 * Math.PI - d); if (d > .05) continue; const r = Math.hypot(p[k], p[k + 2]); if (r > far) { far = r; o.set(p[k], y, p[k + 2]) } }
      const out = new T.Vector3(o.x, 0, o.z).normalize(); G.updateMatrixWorld(); return { p: o.applyMatrix4(G.matrixWorld), n: out.transformDirection(G.matrixWorld) };
    } };
}

// Loose dried mango slices: 12 modelled shapes (24 with their mirror images) in ONE draw call.
//   import { create, load } from './slices.js'
//   const mesh = await create(THREE, { count: 180, detail: 'low' })
// detail 'low' = 124 triangles a slice, for many; 'mid' = 308, for many on a big screen; 'high' = 860, for one close by.
// All shapes share one grid, so the shape is picked per instance from a small table of positions (attribute aShape = shape * 2 + mirror).
// One slice is about 0.6 to 1.05 units long: scale the instances or the mesh to the scene.
//   mesh.setSlice(i, matrix, shape?, mirror?, tint?)   place one slice (remember mesh.instanceMatrix.needsUpdate, set here)
//   mesh.layHeap(n?)                                    put them in the settled heap made by make.py, lowest first
//   mesh.heapMatrix(i, target)                          where slice i lies in that heap, for landing a falling one
//   mesh.setPile(x, y, z, radius, height, amount)       darkens the sky light deep inside a heap (mesh space); amount 0 = off
const base = new URL('.', import.meta.url).href;
const cache = {};

export function load(THREE, detail = 'low', { normalUrl = null, like = null } = {}) {
  return cache[detail + (like ? '+' : '')] ||= (async () => {
    const size = detail === 'high' ? 'high' : 'low', L = new THREE.TextureLoader();
    const tex = async (f, srgb) => {
      const t = await L.loadAsync(f.includes('/') ? f : base + f);
      t.flipY = false; t.anisotropy = detail === 'high' ? 8 : 4;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
      return t;
    };
    const [J, color, normal, aux] = like ? [like.J, like.color, like.normal, like.aux] : await Promise.all([
      fetch(base + 'slices.json').then(r => r.json()),
      tex(`color-${size}.webp`, true), tex(normalUrl || `normal-${size}.webp`), tex('masks.webp')]);
    const D = J.detail[detail], R = D.rows, C = D.cols, K = J.shapes.length;
    const raw = Uint8Array.from(atob(D.pos), c => c.charCodeAt(0)), q = new Int16Array(raw.buffer);
    // table: one line per shape; the file is column by column, then a doubled seam row closes the loop
    const W = C * (R + 1), pos = new Float32Array(W * K * 4);
    for (let k = 0; k < K; k++) for (let c = 0; c < C; c++) for (let r = 0; r <= R; r++) {
      const s = (k * C * R + c * R + r % R) * 3, d = (k * W + c * (R + 1) + r) * 4;
      for (let a = 0; a < 3; a++) pos[d + a] = q[s + a] / 32767 * .8;
      pos[d + 3] = 1;
    }
    const table = new THREE.DataTexture(pos, W, K, THREE.RGBAFormat, THREE.FloatType);
    table.needsUpdate = true;
    const p = new Float32Array(W * 3), uv = new Float32Array(W * 2), n = new Float32Array(W * 3), ix = [];
    for (let c = 0; c < C; c++) for (let r = 0; r <= R; r++) {
      const i = c * (R + 1) + r;
      p.set(pos.subarray(i * 4, i * 4 + 3), i * 3); n[i * 3 + 1] = 1;
      uv[i * 2] = D.u[c]; uv[i * 2 + 1] = r < R ? D.v[r] : D.wrap;
      if (c < C - 1 && r < R) { const a = i, b = i + 1, e = i + R + 1, f = e + 1; r < R / 2 ? ix.push(a, b, e, b, f, e) : ix.push(a, b, f, a, f, e); /* same diagonal on both faces, so a thin twisted slice never cuts through itself */ }
    }
    for (let r = 1; r < R - 1; r++) { ix.push(0, r + 1, r); const o = (C - 1) * (R + 1); ix.push(o, o + r, o + r + 1); }
    return { J, color, normal, aux, table, p, uv, n, ix, triangles: ix.length / 3 };
  })();
}

const PARS = `
attribute float aShape;
uniform highp sampler2D uTable;
vec3 slicePos(out float mir){
  float k = floor(aShape * .5 + .01); mir = 1. - 2. * (aShape - 2. * k);
  vec3 q = texelFetch(uTable, ivec2(gl_VertexID, int(k)), 0).xyz; q.z *= mir; return q;
}`;

export function material(THREE, d, opts = {}) {
  const U = {
    uTable: { value: d.table }, uObjN: { value: d.normal }, uAux: { value: d.aux },
    uCell: { value: new THREE.Vector2(...d.J.cell) },
    uPile: { value: new THREE.Vector4(0, 0, 0, 1) }, uPileH: { value: new THREE.Vector2(1, 0) },
    uThrough: { value: opts.through ?? 1 },      // light in the thin edges, 0 = none
    uRelief: { value: opts.relief ?? 1 },
  };
  const m = new THREE.MeshStandardMaterial({ map: d.color, roughness: opts.roughness ?? .86, metalness: 0, side: THREE.DoubleSide });
  m.userData.uniforms = U;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>${PARS}
uniform vec2 uCell; varying mat3 vRot; varying vec3 vIn;`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
  float mir; vec3 slicePoint = slicePos(mir);
  { float k = floor(aShape * .5 + .01); vMapUv = uv + vec2(mod(k, 2.) * uCell.x, floor(k * .5) * uCell.y); }`)
      .replace('#include <begin_vertex>', `vec3 transformed = slicePoint;
  { mat3 im = mat3(instanceMatrix); im = mat3(normalize(im[0]), normalize(im[1]), normalize(im[2]) * mir); vRot = normalMatrix * im; }
  vIn = (instanceMatrix * vec4(slicePoint, 1.)).xyz;`)
      // let the light reach the far side of its own thin wall: move the shadow test towards the sun by about one thickness
      .replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  { mat4 S = directionalShadowMatrix[0]; float per = length(vec3(S[0][2], S[1][2], S[2][2]));
    vDirectionalShadowCoord[0].z -= per * .036 * length(modelMatrix * vec4(instanceMatrix[0].xyz, 0.)); }
#endif`);
    let L = THREE.ShaderChunk.lights_physical_pars_fragment;
    L = L.replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF', `
  float raw = dot(geometryNormal, directLight.direction), wr = .10 + .32 * gThin * uThrough;
  vec3 soft = directLight.color * saturate((raw + wr) / (1. + wr)) / (1. + .6 * wr);
  soft += directLight.color * saturate(-raw) * gThin * uThrough * vec3(.34, .19, .065);
  reflectedLight.directDiffuse += soft * mix(1., gOpen, .35) * diffuseBRDF`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uObjN, uAux; uniform vec4 uPile; uniform vec2 uPileH; uniform float uThrough, uRelief;
varying mat3 vRot; varying vec3 vIn; float gThin, gOpen;`)
      .replace('#include <lights_physical_pars_fragment>', L)
      .replace('#include <normal_fragment_maps>', `
  normal = normalize(vRot * (texture2D(uObjN, vMapUv).xyz * 2. - 1.));
  { vec3 a = texture2D(uAux, vMapUv).rgb; gThin = a.g; gOpen = a.r;
    vec2 h = (vIn.xz - uPile.xz) / uPile.w; float deep = uPile.y + uPileH.x * max(0., 1. - dot(h, h)) - vIn.y;
    gOpen *= mix(1., exp(-max(deep, 0.) * 3.8), uPileH.y); }`)
      .replace('#include <aomap_fragment>', `
  { vec3 a = material.diffuseColor; // light bounced between pale slices stays warm
    vec3 o = max(vec3(gOpen), ((gOpen * (2.0404 * a - .3324) + (-4.7951 * a + .6417)) * gOpen + (2.7552 * a + .6903)) * gOpen);
    reflectedLight.indirectDiffuse *= o; reflectedLight.indirectSpecular *= gOpen;
    reflectedLight.directSpecular *= .55; }`);
  };
  m.customProgramCacheKey = () => 'mango-slice-b';
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  const dist = new THREE.MeshDistanceMaterial({ side: THREE.DoubleSide });
  for (const q of [depth, dist]) {
    q.onBeforeCompile = s => {
      s.uniforms.uTable = U.uTable;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + PARS)
        .replace('#include <begin_vertex>', 'float mir; vec3 transformed = slicePos(mir);');
    };
    q.customProgramCacheKey = () => 'mango-slice-b-shadow';
  }
  return { m, depth, dist };
}

export async function create(THREE, { count = 90, detail = 'low', shapes = null, seed = 3, ...opts } = {}) {
  const d = await load(THREE, detail), H = d.J.heap, K = d.J.shapes.length;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(d.p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(d.n, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2));
  g.setIndex(d.ix);
  const kind = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  g.setAttribute('aShape', kind);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), .62); // covers every shape
  const { m, depth, dist } = material(THREE, d, opts);
  const mesh = new THREE.InstancedMesh(g, m, count);
  mesh.customDepthMaterial = depth; mesh.customDistanceMaterial = dist;
  mesh.castShadow = mesh.receiveShadow = true;
  let s = seed; const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const I = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    kind.array[i] = shapes ? shapes[i % shapes.length] * 2 : H[i % H.length][0];
    mesh.setMatrixAt(i, I);
    const v = .80 + .29 * R() ** .8, w = R() - .5 + (.95 - v); // slices differ: the darker ones are browner
    mesh.setColorAt(i, c.setRGB(v, v * (1 - .06 * w), v * (1 - .22 * w)));
  }
  mesh.shapeNames = d.J.shapes; mesh.trianglesEach = d.triangles; mesh.uniforms = m.userData.uniforms;
  mesh.setSlice = (i, matrix, shape, mirror = 0, tint) => {
    mesh.setMatrixAt(i, matrix); mesh.instanceMatrix.needsUpdate = true;
    if (shape != null) { kind.array[i] = shape % K * 2 + (mirror ? 1 : 0); kind.needsUpdate = true; }
    if (tint) { mesh.setColorAt(i, tint); mesh.instanceColor.needsUpdate = true; }
  };
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  mesh.heapMatrix = (i, M) => { const h = H[i % H.length]; return M.compose(P.set(h[1], h[2], h[3]), Q.set(h[4], h[5], h[6], h[7]).normalize(), S.setScalar(h[8])); };
  mesh.setPile = (x, y, z, r, h, k = 1) => { mesh.uniforms.uPile.value.set(x, y, z, r); mesh.uniforms.uPileH.value.set(h, k); };
  mesh.layHeap = (n = count) => {
    for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, mesh.heapMatrix(i, I)); kind.array[i] = H[i % H.length][0]; }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = kind.needsUpdate = true;
    const f = Math.min(1, n / H.length); mesh.setPile(0, 0, 0, 1.75 * f ** .4, d.J.heapHeight * f ** .6, 1); mesh.computeBoundingSphere();
  };
  return mesh;
}

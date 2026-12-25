/* The branch with three green mangoes. Shapes and pictures come from make_branch.py. One unit = about 55 cm, seen from +z, zero point = end of the main twig.
   const data = await loadBranch(T, { base: './', fine, sharp: 4 });
   const branch = createBranch(T, { data, sun, fine, position: new T.Vector3(x, y, z), pull: new T.Vector3(-.8, -.25, .35), ground: 0 });  scene.add(branch.group)
   branch.at(state)             everything is a sum of these numbers, there is no hidden time:
     bend   0..1   how far the thread pulls the stalk
     picked 0..1   0 the mango hangs on its stalk, above 0 it is loose, 1 the branch is back. true/false works, but let it run over a small piece of the
                   way, or the branch jumps when the page goes backwards. Leave bend where it was when the stalk gave: the mango falls from there
     fall   0..1   way of the loose mango to its landing place, even steps in time (it speeds up by itself)
     shiver, swing left-over movement of the branch and its speed, about -1..1, both 0 at rest. Only branch.shake makes them
     show   0..1   0 = the picked mango is not drawn (the join has taken over)
   branch.shake.step(state, dt) puts shiver and swing into the state after a pick, true while something still moves; .reset() at a jump
   branch.stalkPoint(state)     { p, t, r } place where the thread is looped, direction of the stalk there, half thickness of the stalk
   branch.fruit(state)          { position, quaternion, scale, matrix, middle, down } the picked mango. position is where its stalk was, middle its centre
   reach: how far the end of the twig is pulled at bend 1, in units (.20; about .13 for an upright phone). Put the pictures in the memory count: branch.textures
   branch.fallen(place, yaw)    a mesh of its own: one leaf lying on the ground
   branch.middle(i, target)     middle of one of the mangoes that stay
   branch.land(point, yaw)      where it lands (a point on the ground or tray) and which way its tip points
   All points are places in the scene, so set the place of the group before asking. Leave group turned as it is: +z towards the camera. */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) };
export const LOOP = .70; // place of the thread on the stalk: 0 at the twig, 1 at the mango

export async function loadBranch(T, { base = './', fine = true, sharp = 4 } = {}) {
  const u = n => new URL(base + n, document.baseURI).href;
  const picture = async (n, color, repeat) => {
    const b = await (await fetch(u(n))).blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let i = await createImageBitmap(b, o);
    if (!fine && i.width > 256 && n !== 'branch-leaf-b.webp') { const w = i.width, h = i.height; i.close(); i = await createImageBitmap(b, { ...o, resizeWidth: w * .75 | 0, resizeHeight: h * .75 | 0, resizeQuality: 'high' }) }
    const t = new T.Texture(i); t.flipY = false; if (color) t.colorSpace = T.SRGBColorSpace; t.wrapS = n.includes('mango') || repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping; if (repeat) t.wrapT = T.RepeatWrapping; t.anisotropy = sharp; t.needsUpdate = true; return t };
  const bin = async () => {
    const r = await fetch(u('branch.bin')); if (!r.ok) throw Error('branch.bin ' + r.status); let b = new Uint8Array(await r.arrayBuffer());
    if (b[0] === 31 && b[1] === 139) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const n = b[0] | b[1] << 8 | b[2] << 16, head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), o = 4 + n, not = fine ? '_light' : '_fine';
    for (const [k, p] of Object.entries(head.parts)) { if (k.endsWith(not)) { delete head.parts[k]; continue }
      const a = p.t === 'u2' ? new Uint16Array(p.n) : new Int16Array(p.n), q = o + p.at; for (let i = 0; i < p.n; i++) a[i] = b[q + i] | b[q + p.n + i] << 8;
      if (p.row) for (let i = p.row; i < p.n; i++) a[i] += a[i - p.row]; if (p.s) { const f = new Float32Array(p.n); for (let i = 0; i < p.n; i++) f[i] = a[i] / p.s; p.a = f } else p.a = a }
    return head };
  const [head, skin, leaf, leafB, grain] = await Promise.all([bin(), picture('branch-mango.webp', 1), picture('branch-leaf.webp', 1), picture('branch-leaf-b.webp'), picture('branch-grain.webp', 0, 1)]);
  return { ...head, skin, leaf, leafB, grain };
}

/* own code in three's materials, as in sack.js */
function patch(T, m, key, uniforms, vert, frag, light) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, uniforms);
    for (const [k, v] of Object.entries(vert || {})) s.vertexShader = k === 'top' ? v + '\n' + s.vertexShader : s.vertexShader.replace(`#include <${k}>`, v.replace('#same', `#include <${k}>`));
    for (const [k, v] of Object.entries(frag || {})) s.fragmentShader = k === 'top' ? v + '\n' + s.fragmentShader : s.fragmentShader.replace(`#include <${k}>`, v.replace('#same', `#include <${k}>`));
    if (light) s.fragmentShader = s.fragmentShader.replace('#include <lights_lambert_pars_fragment>', T.ShaderChunk.lights_lambert_pars_fragment.replace(/reflectedLight\.directDiffuse \+= [^;]+;/, light)) };
  m.customProgramCacheKey = () => 'branch-' + key; return m;
}

/* the wood gives way more and more towards its end: s = 0 at the root, 1 at the end of the main twig. The same sum in the shader and here */
const follow = s => s * s * (3 - s) * .5;
const MOVE = `uniform vec3 uPull; uniform float uLong; float follow(float s){ return s * s * (3. - s) * .5; }
  vec3 turnBy(vec3 p, float s){ float a = length(uPull) * (3. * s - 1.5 * s * s) / uLong; if (a < 1e-5) return p; vec3 x = normalize(cross(vec3(0., -1., 0.), uPull)); return p * cos(a) + cross(x, p) * sin(a) + x * dot(x, p) * (1. - cos(a)); }`;
/* one flat strip (x -1..1 across, y 0..1 along) becomes a leaf: a round stalk, then a long blade that folds, waves, turns and hangs */
const LEAF = `attribute vec4 iB, iQ, iA, iC, iO; uniform vec2 uSwing; ${MOVE}
  vec3 byQ(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  vec3 leafAt(float x, float t){
    float L = iA.x, b = clamp((t - .10) / .90, 0., 1.), blade = smoothstep(.085, .15, t), w = iA.y * pow(b, .74) * pow(1. - b, .96) / .3145 + .0003;
    float go = uSwing.x * cos(iC.z) + uSwing.y * sin(iC.z), go2 = uSwing.y * cos(iC.z) - uSwing.x * sin(iC.z);
    float k = iA.z + go * .55; k = abs(k) < .02 ? .02 : k; float a = k * t, tw = iC.x * t * t + go2 * .30 * t;
    vec2 flatOne = vec2(x * w, w * (iA.w * (sqrt(x * x + .012) - .11) + iC.y * .17 * x * x * sin(t * 12. + iC.z + x * 1.6) - iC.y * .10 * sin(t * 9. + iC.z * 2.))), round1 = vec2(sin(x * 3.14159), cos(x * 3.14159)) * (.0027 + .0014 * smoothstep(.05, .0, t));
    vec2 c = mix(round1, flatOne, blade); c = vec2(c.x * cos(tw) - c.y * sin(tw), c.x * sin(tw) + c.y * cos(tw)); c.x += L * t * t * (iO.w + go2 * .12);
    return vec3(c.x, -L * (1. - cos(a)) / k + c.y * cos(a), L * sin(a) / k + c.y * sin(a)); }
  vec3 leafPlace(vec3 p){ return turnBy(byQ(iQ, p), iB.w) + iB.xyz + uPull * follow(iB.w); }`;
/* a fruit stalk is a curve with four points that the page moves: position = (cos * r, sin * r, t) */
const WOOD = `attribute vec4 aE; uniform vec3 uRope[12]; ${MOVE}
  void woodAt(vec3 p, vec3 n, out vec3 q, out vec3 m){
    int j = int(aE.y + .5); if (j == 0) { q = p + uPull * follow(aE.x); m = n; return; }
    int o = (j - 1) * 4; vec3 A = uRope[o], B = uRope[o + 1], C = uRope[o + 2], D = uRope[o + 3]; float t = min(p.z, 1.), s = 1. - t; vec3 c = s*s*s * A + 3. * s*s*t * B + 3. * s*t*t * C + t*t*t * D, d = normalize(s*s * (B - A) + 2. * s*t * (C - B) + t*t * (D - C));
    vec3 x = normalize(cross(d, vec3(.3, .1, 1.))), y = cross(d, x); q = c + x * p.x + y * p.y; m = x * n.x + y * n.y; }`;

const EYE = `vec3 around(vec3 d){ return mix(vec3(.70, .68, .62), vec3(.84, .88, .95), smoothstep(-.35, .45, d.y)); } // what a surface mirrors here: pale ground below, open sky above
  vec3 lift(vec3 n, vec2 dh, float k){ vec3 p = -vViewPosition, a = dFdx(p), b = dFdy(p), r1 = cross(b, n), r2 = cross(n, a); float det = dot(a, r1); vec3 g = sign(det) * k * (dh.x * r1 + dh.y * r2); return normalize(abs(det) * n - g); }
  vec4 rise2(sampler2D t, vec2 q){ vec2 h = texture2D(t, q).rg; return vec4(texture2D(t, q + dFdx(q)).rg - h, texture2D(t, q + dFdy(q)).rg - h); } // xz: change of red to the right and up, yw: of green`;

export function createBranch(T, { data, sun = null, fine = true, position = null, pull = new T.Vector3(-.86, -.20, .34), reach = .20, ground = 0 } = {}) {
  const P = data.parts, D = fine ? '_fine' : '_light', group = new T.Group; group.name = 'branch'; if (position) group.position.copy(position);
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), U = { uPull: { value: V() }, uLong: { value: data.length }, uSwing: { value: new T.Vector2 }, uRope: { value: Array.from({ length: 12 }, () => V()) } };
  const attr = (a, n) => new T.BufferAttribute(a, n);

  /* ---------- wood: branch, twigs, fruit stalks ---------- */
  const wg = new T.BufferGeometry; wg.setAttribute('position', attr(P['wood' + D].a, 3)); wg.setAttribute('normal', attr(P['woodN' + D].a, 3)); wg.setAttribute('uv', attr(P['woodUV' + D].a, 2)); wg.setAttribute('aE', attr(P['woodE' + D].a, 4)); wg.setIndex(attr(P['woodI' + D].a, 1));
  const wood = new T.Mesh(wg, patch(T, new T.MeshLambertMaterial({ side: T.DoubleSide }), 'wood', { ...U, tG: { value: data.grain } },
    { top: WOOD + ' varying vec2 vU; varying vec4 vE;', beginnormal_vertex: 'vec3 wP, objectNormal; woodAt(position, normal, wP, objectNormal); vU = uv; vE = aE;', begin_vertex: 'vec3 transformed = wP;' },
    { top: 'varying vec2 vU; varying vec4 vE; uniform sampler2D tG;', lights_lambert_pars_fragment: '#same\n' + EYE,
      map_fragment: `float bark = texture2D(tG, vU * vec2(1., .55)).g; float g = vE.z; vec3 cB = mix(vec3(.105, .078, .050), vec3(.300, .245, .170), smoothstep(.25, .75, bark)), cG = mix(vec3(.085, .125, .030), vec3(.205, .245, .080), smoothstep(.2, .8, bark)); diffuseColor.rgb = mix(cB, cG, g);`,
      normal_fragment_maps: 'normal = lift(normal, rise2(tG, vU * vec2(1., .55)).yw, mix(.0042, .0014, g));', aomap_fragment: 'reflectedLight.indirectDiffuse *= .74;' }));
  const depth = (key, vert) => patch(T, new T.MeshDepthMaterial({ side: T.DoubleSide }), key, U, vert);
  wood.customDepthMaterial = depth('wood-shadow', { top: WOOD, begin_vertex: 'vec3 transformed, wM; woodAt(position, vec3(1., 0., 0.), transformed, wM);' });

  /* ---------- leaves ---------- */
  const [nx, ny] = fine ? [6, 17] : [4, 11], lp = [], li = []; for (let j = 0; j <= ny; j++) { const t = j / ny, row = j < 3 ? [0, .075, .125][j] : .125 + .875 * (q => q - .062 * Math.sin(q * 2 * Math.PI))((j - 2) / (ny - 2)); for (let i = 0; i <= nx; i++) { const x = i / nx * 2 - 1; lp.push(Math.sign(x) * Math.abs(x) ** .9, row, 0) } }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; li.push(a, c, b, b, c, d) }
  const lg = new T.InstancedBufferGeometry, [LN, LW] = P.leaves.shape, rows = P.leaves.a; lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setIndex(li); lg.instanceCount = Math.min(LN, fine ? 78 : 50);
  [['iB', 0], ['iQ', 4], ['iA', 8], ['iC', 12], ['iO', 16]].forEach(([n, o]) => { const a = new Float32Array(LN * 4); for (let i = 0; i < LN; i++) for (let k = 0; k < 4; k++) a[i * 4 + k] = rows[i * LW + o + k]; lg.setAttribute(n, new T.InstancedBufferAttribute(a, 4)) });
  const leafStuff = V => patch(T, new T.MeshLambertMaterial({ side: T.DoubleSide }), 'leaf', { ...V, tL: { value: data.leaf }, tB: { value: data.leafB } }, {
    top: LEAF + ' varying vec2 vU; varying vec3 vK;',
    beginnormal_vertex: `float lx = position.x, lt = position.y; vec3 l0 = leafAt(lx, lt); float ex = lx > 0. ? -.04 : .04, et = lt > .5 ? -.012 : .012; vec3 objectNormal = normalize(cross((leafAt(lx, lt + et) - l0) * sign(et), (leafAt(lx + ex, lt) - l0) * sign(ex)) + vec3(0., 1e-9, 0.));
      objectNormal = turnBy(byQ(iQ, objectNormal), iB.w); vU = vec2(lx, lt); vK = vec3(lt < .5 ? mix(iO.x, iO.y, lt * 2.) : mix(iO.y, iO.z, lt * 2. - 1.), iC.w, fract(iC.z * 7.3));`,
    begin_vertex: 'vec3 transformed = leafPlace(l0);',
    // a leaf lit from behind must not lie in its own shadow: step out on the side of the sun
    shadowmap_vertex: `#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      transformedNormal *= dot(transformedNormal, (viewMatrix * vec4(uSunW, 0.)).xyz) < 0. ? -1. : 1.;
      #endif
      #same`,
    common: '#same\nuniform vec3 uSunW;'
  }, { top: 'varying vec2 vU; varying vec3 vK; uniform sampler2D tL, tB; float gThin, gGloss;', lights_lambert_pars_fragment: '#same\n' + EYE,
    map_fragment: `float up = gl_FrontFacing ? 0. : 1., ly = clamp((vU.y - .09) / .91, .002, .998); vec2 q = vec2((clamp(vU.x, -.99, .99) * .5 + .5) * .5 + .5 * up, ly); if (up > .5) q.x = 1.5 - q.x; vec3 c = texture2D(tL, q).rgb;
      float stem = smoothstep(.14, .09, vU.y); c = mix(c, vec3(.215, .245, .085), stem); c *= mix(.80, 1.16, vK.y); c.r *= mix(.90, 1.20, vK.z); c.b *= mix(1.05, .85, vK.z); diffuseColor.rgb = c; gThin = (1. - stem) * .9; gGloss = up > .5 ? .30 : 1.;`,
    normal_fragment_maps: `normal = lift(normal, rise2(tB, q).xz, .0019 * (1. - stem));`,
    aomap_fragment: `{ vec3 V = geometryViewDir, n = normal; float f = pow(1. - saturate(dot(n, V)), 5.), ao = vK.x; vec3 r = inverseTransformDirection(reflect(-V, n), viewMatrix), nw = inverseTransformDirection(n, viewMatrix);
      reflectedLight.indirectDiffuse *= mix(.42, 1., ao); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.26, .32, .06) * gThin * (1. - ao * .4) * saturate(.5 - .5 * nw.y);
      reflectedLight.indirectDiffuse += around(r) * (.024 + .36 * f) * mix(.45, 1., gGloss) * ao * ao; }` },
    `float raw = dot(geometryNormal, directLight.direction); vec3 H = normalize(directLight.direction + geometryViewDir); float nh = saturate(dot(geometryNormal, H)), fr = .045 + .6 * pow(1. - saturate(dot(H, geometryViewDir)), 5.);
     reflectedLight.directDiffuse += saturate(raw) * directLight.color * BRDF_Lambert(material.diffuseColor);
     reflectedLight.directDiffuse += saturate(-raw) * gThin * directLight.color * material.diffuseColor * vec3(.40, .42, .12);
     reflectedLight.directDiffuse += saturate(raw) * directLight.color * fr * gGloss * (.50 * pow(nh, 14.) + .42 * pow(nh, 48.));`);
  U.uSunW = { value: sun?.dir || V(-.5, .46, .7).normalize() }; const sunny = m => { const was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); s.uniforms.uSunW = U.uSunW }; return m }, leaves = new T.Mesh(lg, sunny(leafStuff(U)));
  leaves.customDepthMaterial = depth('leaf-shadow', { top: LEAF, begin_vertex: 'vec3 transformed = leafPlace(leafAt(position.x, position.y));' });

  /* one leaf that lies on the ground already, made of the same strip and the same program */
  function fallen(at, yaw, long = .29) {
    const g = new T.InstancedBufferGeometry; g.setAttribute('position', lg.getAttribute('position')); g.setIndex(li); g.instanceCount = 1; const own = { ...U, uPull: { value: V() }, uSwing: { value: new T.Vector2 } }, q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw);
    for (const [n, a] of [['iB', [at.x, at.y, at.z, 0]], ['iQ', [q.x, q.y, q.z, q.w]], ['iA', [long, .034, -.34, .42]], ['iC', [.30, .055, 1.3, .55]], ['iO', [.95, .95, .95, .10]]]) g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(a), 4));
    const m = new T.Mesh(g, sunny(leafStuff(own))); m.customDepthMaterial = patch(T, new T.MeshDepthMaterial({ side: T.DoubleSide }), 'leaf-shadow', own, { top: LEAF, begin_vertex: 'vec3 transformed = leafPlace(leafAt(position.x, position.y));' }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'fallen leaf'; return m;
  }

  /* ---------- three mangoes; a coarser skin is kept behind the fine one, only for the shadow ---------- */
  const mg = new T.BufferGeometry, p1 = P['fruit' + D].a, p2 = P['fruitS' + D].a, i1 = P['fruitI' + D].a, i2 = P['fruitSI' + D].a, join = (a, n) => { const o = new Float32Array(a.length + n); o.set(a); return o }, n1 = p1.length / 3, n2 = p2.length / 3;
  { const p = join(p1, p2.length); p.set(p2, p1.length); mg.setAttribute('position', attr(p, 3)); mg.setAttribute('normal', attr(join(P['fruitN' + D].a, n2 * 3), 3)); mg.setAttribute('uv', attr(join(P['fruitUV' + D].a, n2 * 2), 2)); const ix = new Uint16Array(i1.length + i2.length); ix.set(i1); for (let i = 0; i < i2.length; i++) ix[i1.length + i] = i2[i] + n1; mg.setIndex(attr(ix, 1)); mg.setDrawRange(0, i1.length) }
  const open = new Float32Array(12); data.sky.forEach((s, i) => open.set([...s, [.5, .15, .85][i]], i * 4)); const iS = new T.InstancedBufferAttribute(open, 4); mg.setAttribute('iS', iS); mg.boundingSphere = new T.Sphere(V(), 9);
  const mango = new T.InstancedMesh(mg, patch(T, new T.MeshLambertMaterial({ map: data.skin }), 'fruit', { tG: { value: data.grain }, uBare: U.uBare = { value: 0 } }, {
    top: 'attribute vec4 iS; varying vec4 vS; varying vec3 vL; uniform float uBare;', begin_vertex: '#same\nvS = iS; vL = position; if (gl_InstanceID == 0 && uv.y < 0.) transformed *= 1. - uBare;   // the falling mango loses its last bit of stalk' }, {
    top: 'varying vec4 vS; varying vec3 vL; uniform sampler2D tG; float gWax;', lights_lambert_pars_fragment: '#same\n' + EYE,
    map_fragment: `float stub = step(vMapUv.y, -.0001); vec2 q = vec2(vMapUv.x, max(vMapUv.y, .003)); vec3 c = texture2D(map, q).rgb; float pole = smoothstep(0., .14, vMapUv.y) * smoothstep(1., .86, vMapUv.y), peel = texture2D(tG, vMapUv * vec2(10., 6.)).r, bark = texture2D(tG, vL.xy * 14.).g;
      c *= mix(.93, 1.07, vS.w) * mix(vec3(1.), vec3(1.06, 1., .90), vS.w); c = mix(c, mix(vec3(.10, .085, .040), vec3(.30, .25, .135), bark) , stub); diffuseColor.rgb = c; gWax = (1. - stub) * (.75 + .5 * peel) * (.35 + 1.3 * texture2D(tG, vMapUv * vec2(2., 1.) + .37).r);`,
    normal_fragment_maps: '{ vec4 a = rise2(tG, vMapUv * vec2(10., 6.)), b = rise2(tG, vL.xy * 14.); normal = lift(normal, mix(a.xz * pole, b.yw, stub), mix(.00022, .0030, stub)); }',
    aomap_fragment: `{ vec3 V = geometryViewDir, n = normal; float nv = saturate(dot(n, V)), f = pow(1. - nv, 5.); vec3 r = inverseTransformDirection(reflect(-V, n), viewMatrix), nw = inverseTransformDirection(n, viewMatrix);
      float o = nw.y > 0. ? mix(vS.y, vS.x, nw.y) : mix(vS.y, vS.z, -nw.y), neck = 1. - .55 * exp(-dot(vL.xz, vL.xz) / .00042) * (1. - stub) * step(-.05, vL.y); o *= neck;
      reflectedLight.indirectDiffuse *= mix(.35, 1., o); reflectedLight.directDiffuse *= mix(.6, 1., neck);
      reflectedLight.indirectDiffuse += around(r) * (.022 + .34 * f) * o * gWax;                    // the pale room mirrored in a dull skin
      reflectedLight.indirectDiffuse += vec3(.80, .86, .78) * .050 * pow(1. - nv, 2.2) * o * gWax; }  // wax seen from the side` },
    /* light enters the skin a little way: the edge of the shade is soft and greener */
    `float raw = dot(geometryNormal, directLight.direction); vec3 H = normalize(directLight.direction + geometryViewDir); float nh = saturate(dot(geometryNormal, H)), fr = .040 + .5 * pow(1. - saturate(dot(H, geometryViewDir)), 5.);
     vec3 wrap = saturate((vec3(raw) + vec3(.10, .16, .05)) / vec3(1.10, 1.16, 1.05)); reflectedLight.directDiffuse += wrap * directLight.color * BRDF_Lambert(material.diffuseColor);
     reflectedLight.directDiffuse += saturate(raw * 1.4) * directLight.color * fr * gWax * (.62 * pow(nh, 9.) + 1.0 * pow(nh, 34.) * .55);`), 3);
  mango.onBeforeShadow = () => mg.setDrawRange(i1.length, i2.length); mango.onAfterShadow = () => mg.setDrawRange(0, i1.length); mango.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for (const [m, n] of [[wood, 'wood'], [leaves, 'leaves'], [mango, 'mangoes']]) { m.name = 'branch ' + n; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m) }

  /* ---------- the numbers become places ---------- */
  const S = data.stalks.map(s => ({ ...s, p: s.p.map(a => V(...a)), f: follow(s.s) })), dirP = pull.clone().normalize(), Y = V(0, 1, 0), DOWN = V(0, -1, 0), REST = .16; // without its fruit the twig stands a little higher
  const mid = V(...data.middle), hull = data.hull.map(a => V(...a)), pulled = s => (s.bend || 0) * (1 - +(s.picked || 0)) - REST * +(s.picked || 0), a1 = V(), a2 = V(), q1 = new T.Quaternion, q2 = new T.Quaternion, one = V();
  const end = { p: V(position?.x ?? group.position.x - .2, ground, (position?.z ?? group.position.z) + .15), yaw: .5, q: new T.Quaternion, h: 0, set: false };
  /* how the wood is moved, and the four points of stalk i */
  const wood1 = (s, o) => o.copy(dirP).multiplyScalar(reach * (pulled(s) + (s.shiver || 0)));
  function rope(s, i, D, o) {
    const r = S[i], x = s.shiver || 0, v = s.swing || 0, ph = [.4, 1.1, .7][i], loose = i ? 0 : +(s.picked || 0), lag = -(x * Math.cos(ph) * .35 + v * Math.sin(ph) * .75) * reach * [1 + .6 * loose, 1, .55][i], b = i ? 0 : (s.bend || 0) * (1 - loose);
    for (let k = 0; k < 4; k++) { const w = [0, .18, .66, 1][k]; o[k].copy(r.p[k]).addScaledVector(D, r.f).addScaledVector(dirP, lag * w * w); if (b) o[k].addScaledVector(dirP, b * [0, .10, .235, .165][k]); if (loose) { o[k].y += loose * [0, .006, .022, .034][k]; o[k].x -= loose * [0, 0, .010, .026][k] } }
    if (b) { const l0 = r.p[0].distanceTo(r.p[3]), a = o[3].distanceTo(o[0]); if (a > l0 * 1.12) { const f = l0 * 1.12 / a; a1.copy(o[3]).sub(o[0]).multiplyScalar(f - 1); o[3].add(a1); o[2].add(a1) } } return o;
  }
  const point = (o, t, p) => { const s = 1 - t; return p.set(0, 0, 0).addScaledVector(o[0], s * s * s).addScaledVector(o[1], 3 * s * s * t).addScaledVector(o[2], 3 * s * t * t).addScaledVector(o[3], t * t * t) };
  const tangent = (o, t, p) => { const s = 1 - t; return p.set(0, 0, 0).addScaledVector(o[0], -s * s).addScaledVector(o[1], s * s - 2 * s * t).addScaledVector(o[2], 2 * s * t - t * t).addScaledVector(o[3], t * t).normalize() };
  /* a hanging mango: its weight keeps it upright, the stalk turns it only in part */
  const hang = (o, i, p, q) => { p.copy(o[3]); tangent(o, 1, a2).lerp(DOWN, .45).normalize(); q.setFromUnitVectors(DOWN, a2).multiply(q2.setFromAxisAngle(Y, S[i].yaw)); return q };
  const R = Array.from({ length: 4 }, () => V()), D1 = V(), M = new T.Matrix4, Z = V(0, 0, 1);
  function lying() { if (end.set) return; end.set = true; // on its flat side
    end.q.setFromUnitVectors(Z, Y); q2.setFromAxisAngle(Y, end.yaw); end.q.premultiply(q2); q2.setFromAxisAngle(a1.set(1, 0, 0).applyQuaternion(end.q), .10); end.q.premultiply(q2); let low = 9; for (const h of hull) low = Math.min(low, a1.copy(h).sub(mid).applyQuaternion(end.q).y); end.h = -low * S[0].size }
  function fruit(s, o = { position: V(), quaternion: new T.Quaternion, matrix: new T.Matrix4, middle: V(), scale: 1, down: V() }) {
    const loose = +(s.picked || 0) > 0, f = loose ? clamp(s.fall || 0) : 0, held = loose ? { bend: s.bend || 0, picked: 0 } : s; rope(held, 0, wood1(held, D1), R); hang(R, 0, o.position, o.quaternion); o.scale = S[0].size * (s.show ?? 1); o.position.add(group.position);
    o.middle.copy(mid).multiplyScalar(S[0].size).applyQuaternion(o.quaternion).add(o.position);
    if (f > 0) { lying(); const e = f * f; o.middle.x += (end.p.x - o.middle.x) * f; o.middle.z += (end.p.z - o.middle.z) * f; o.middle.y += (end.p.y + end.h - o.middle.y) * e; o.quaternion.slerp(end.q, clamp(f * f * (1.7 - .7 * f))); o.position.copy(mid).multiplyScalar(-S[0].size).applyQuaternion(o.quaternion).add(o.middle) }
    o.down.set(0, -1, 0).applyQuaternion(o.quaternion); o.matrix.compose(o.position, o.quaternion, one.setScalar(o.scale)); return o;
  }
  const now = fruit({}), ropes = U.uRope.value, back = new T.Matrix4;
  function at(s) {
    wood1(s, D1); U.uPull.value.copy(D1); U.uSwing.value.set(s.shiver || 0, s.swing || 0); const D0 = D1.clone();
    for (let i = 0; i < 3; i++) { const o = [ropes[i * 4], ropes[i * 4 + 1], ropes[i * 4 + 2], ropes[i * 4 + 3]]; rope(s, i, D0, o); if (i) { hang(o, i, a1, q1); mango.setMatrixAt(i, M.compose(a1, q1, one.setScalar(S[i].size))) } }
    fruit(s, now); mango.setMatrixAt(0, M.copy(now.matrix).premultiply(back.makeTranslation(-group.position.x, -group.position.y, -group.position.z))); mango.instanceMatrix.needsUpdate = true;
    U.uBare.value = (s.picked || 0) > 0 ? smooth(((s.fall || 0) - .35) / .4) : 0; const f = smooth((+(s.picked || 0) > 0 ? s.fall || 0 : 0) * 3); const low = smooth(((s.fall || 0) - .7) / .3); /* close to the ground little light comes from below */ for (let k = 0; k < 3; k++) open[k] = data.sky[0][k] * (1 - f) + [1, .97 - .12 * low, .60 - .45 * low][k] * f; iS.needsUpdate = true;
  }

  /* what is left over when the stalk gives: a damped spring, the only thing here that knows time. The branch goes on from where it was, whatever number jumps */
  const shake = { x: 0, v: 0, was: null, reset() { this.x = this.v = 0; this.was = null },
    step(s, dt) { const p = +(s.picked || 0), W = 2 * Math.PI * 1.9, C = .15; if (this.was !== null && p > this.was) this.x = clamp(this.x + ((s.bend || 0) + REST) * (p - this.was), -1.3, 1.3); else if (p < this.was) { const f = p / this.was; this.x *= f; this.v *= f } this.was = p; // backwards it calms down before the mango is on its stalk again
      for (let t = Math.min(dt, .1); t > 1e-6; t -= .004) { const h = Math.min(t, .004); this.v += (-W * W * this.x - 2 * C * W * this.v) * h; this.x += this.v * h }
      if (Math.abs(this.x) < .004 && Math.abs(this.v) < .004 * W) this.x = this.v = 0; s.shiver = this.x; s.swing = this.v / W; return !!(this.x || this.v) } };

  at({});
  return { group, at, mango, leaves, wood, fallen, shake, fruit, end,
    stalkPoint(s, o = { p: V(), t: V(), r: 0 }) { rope(s, 0, wood1(s, D1), R); point(R, LOOP, o.p).add(group.position); tangent(R, LOOP, o.t); o.r = .0044; return o },
    land(p, yaw = end.yaw) { end.p.copy(p); end.yaw = yaw; end.set = false },
    /* middle of hanging mango i as it was drawn last */
    middle(i, o) { mango.getMatrixAt(i, M); return o.copy(mid).applyMatrix4(M).add(group.position) },
    set reach(v) { reach = v },
    textures: [data.skin, data.leaf, data.leafB, data.grain], triangles: { mango: i1.length, leaves: li.length / 3 * lg.instanceCount, wood: P['woodI' + D].n / 3, shadowMango: i2.length } };
}

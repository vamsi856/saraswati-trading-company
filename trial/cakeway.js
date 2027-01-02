/* The way of the camera from the open tamarind pod to the oilcake, along the thread, and the change of the scene there: the story's one sun, its shadow and its ground go over from pod.js to cake.js. Built like podway.js, and comes after it in every picture.
   const way = createCakeway(T, { stage, pod, cake, podway });      once; adds cake.group and the next piece of the thread to the scene, unseen
   way.size(room, W, H, keep)   once for every size of the window, after podway.size; room: where no words stand (room() of khali.js); keep: rectangles in pixels behind which the thread must not run. frame() and aside() are its two halves, for the loading
   way.at(w, u, dt)       in every picture, last of all, after podway.at(1, 1, dt). w 0..1 the way, u 0..1 the cake, dt in seconds. Up to w = 0 nothing is touched
   Everything that is changed here is set anew by the stage and by podway.js in every picture, so nothing has to be given back. */
const clamp = t => Math.min(1, Math.max(0, t)), soft = t => t * t * (3 - 2 * t), go = w => soft(1 - (1 - w) ** 1.5), mix = (a, b, t) => a + (b - a) * t;
/* where the thread goes on: straight ahead over the ground, out of the window. The first points of the thread of shutter.js, so that the stop after this one can take it from there without a joint: x and z in the scene */
const FAR = [[-5.459, 2.543], [-6.609, 2.229]], TURN = 74;      // so many turns of the yarn in a metre, as in thread.js

export function createCakeway(T, { stage, pod, cake, podway }) {
  const { scene, camera, sun, thread } = stage, L = sun.light, G = scene.children.find(o => o.isMesh && o.renderOrder === -1).material.uniforms, A = new Float64Array(7), B = new Float64Array(7), v3 = () => new T.Vector3, p = v3(), q = v3(), dir = v3(), to = v3(), tint = new T.Color, warm = new T.Color; let tall = false, part = -1;
  const solids = [cake.mesh, cake.pile, cake.grit], own = [...solids, cake.dark, cake.dust]; for (const o of own) o.layers.enable(1); cake.group.visible = false; scene.add(cake.group); cake.group.updateMatrixWorld(true);

  /* ---------- the next piece of the thread ---------- */
  const SEG = thread.path.length - 1, STEP = thread.length / SEG, k0 = Math.round(thread.lengthAt(-3.52) / STEP), from = k0 * STEP, off = Math.round(2 * TURN) / TURN;      // off: whole turns back, so that it lies before the needle, behind which nothing is drawn
  const points = [...[2, 1, 0].map(i => thread.path[k0 - i].clone()), ...[.10, .24].map(d => thread.path[k0].clone().addScaledVector(thread.dirAt(from, v3()), d)), ...FAR.map(([x, z]) => new T.Vector3(x, .003, z))], curve = new T.CatmullRomCurve3(points, false, 'centripetal'); curve.arcLengthDivisions = 400;
  const len = curve.getLength(), W_ = stage.fine ? 7 : 5, n = 44, pos = [], tan = [], k3 = [], ix = [], sp = [], st = [], sk = [], si = [];
  for (let i = 0; i < n; i++) { const s = i < 3 ? i * STEP : 2 * STEP + (len * .66 - 2 * STEP) * ((i - 2) / (n - 3)) ** 1.25; if (i < 3) { p.copy(points[i]); thread.dirAt((k0 - 2 + i) * STEP, q) } else { curve.getPointAt(s / len, p); curve.getTangentAt(s / len, q); p.y = Math.max(p.y, .003) }
    for (let j = 0; j <= W_; j++) { const v = i * (W_ + 1) + j; pos.push(p.x, p.y, p.z); tan.push(q.x, q.y, q.z); k3.push(from - 2 * STEP + s - off, j / W_, 0); if (i < n - 1 && j < W_) ix.push(v, v + 1, v + W_ + 1, v + 1, v + W_ + 2, v + W_ + 1) }
    for (let j = 0; j < 2; j++) { const v = i * 2 + j; sp.push(p.x, p.y, p.z); st.push(q.x, q.y, q.z); sk.push(from - 2 * STEP + s - off, j * 2 - 1); if (i < n - 1 && j && i > 1) si.push(v - 1, v, v + 1, v, v + 2, v + 1) } }
  const shape = (a, b, c, w, i) => { const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(c, w)); g.setIndex(i); return g };
  const yarn = new T.Group, line = new T.Mesh(shape(pos, tan, k3, 3, ix), thread.loose.material), shade = new T.Mesh(shape(sp, st, sk, 2, si), thread.strip.material); yarn.name = 'the thread goes on'; yarn.visible = false; line.receiveShadow = true; shade.renderOrder = 1; for (const o of [line, shade]) { o.frustumCulled = false; o.matrixAutoUpdate = false; o.layers.set(1); yarn.add(o) } thread.group.add(yarn); yarn.matrixAutoUpdate = false; yarn.updateMatrixWorld(true);
  const own3 = [...thread.path.filter((o, i) => i < k0 && Math.hypot(o.x - cake.place.x, o.z - cake.place.z) < 1.6), ...Array.from({ length: 40 }, (_, i) => curve.getPointAt(i / 60))], beside = v3(), step = v3();      // the thread near the cake, and how far it is moved there
  const end = (k0 - 2.5) * STEP;      // span() rounds up by two and a half pieces and then ends exactly where this one begins

  /* the thread would run behind the button at the top right: it lies as much further aside there as this needs, in every state of the cake, but never too near to the cake, and beside the slabs that lie there at rest, not behind their tips. In small windows there is no such place: there it goes out of the window as a whole, also between two of its points. keep: round at both ends, like the button and the flower */
  function* look(room, W, H, keep = []) {
    const c = new T.PerspectiveCamera(30, W / H, .01, 20), all = own3.flatMap((o, i) => own3[i + 1] && o.distanceTo(own3[i + 1]) < .2 ? [0, .5].map(f => v3().copy(o).lerp(own3[i + 1], f)) : [o]), side = v3(), back = v3(), P = cake.place;
    const views = [0, .15, .3, .5, .6, .7, .85, 1].map(u => { cake.view(u, B); c.position.fromArray(B); c.lookAt(p.fromArray(B, 3)); c.fov = B[6]; c.updateProjectionMatrix(); c.updateMatrixWorld(); if (!u) { back.set(B[3] - B[0], 0, B[5] - B[2]).normalize(); side.set(-back.z, 0, back.x) } return new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).elements });
    /* where a point of the ground or of the thread is seen, in pixels: into X_, Y_; false: behind the camera */
    let X_ = 0, Y_ = 0; const on = (e, X, Y, Z) => { const w = e[3] * X + e[7] * Y + e[11] * Z + e[15]; if (w < .02) return false; X_ = ((e[0] * X + e[4] * Y + e[8] * Z + e[12]) / w * .5 + .5) * W; Y_ = (.5 - (e[1] * X + e[5] * Y + e[9] * Z + e[13]) / w * .5) * H; return true };
    /* the outline round the slabs at rest: its edges as lines, a x + b y > c outside */
    const dots = (cake.slabs || []).map(o => { p.copy(o).applyMatrix4(cake.group.matrixWorld); return on(views[3], p.x, p.y, p.z) ? [X_, Y_] : null }).filter(Boolean).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = l => { const h = []; for (const o of l) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (o[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (o[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(o) } h.pop(); return h }, ring = dots.length > 2 ? [...half(dots), ...half([...dots].reverse())] : [];
    const edges = ring.map((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l; return [nx, ny, nx * a[0] + ny * a[1]] }), pill = keep.map(r => { const h = Math.min(r.bottom - r.top, r.right - r.left) / 2; return { a: r.left + h, b: r.right - h, y: (r.top + r.bottom) / 2, h } });
    /* does the line between two dots touch the window with 20 pixels round it */
    const x0 = -20, x1 = W + 20, y0 = -20, y1 = H * .9, cuts = (a, b, c, d) => { let t0 = 0, t1 = 1; for (const [f, g, lo, hi] of [[a, c - a, x0, x1], [b, d - b, y0, y1]]) { if (Math.abs(g) < 1e-9) { if (f < lo || f > hi) return false; continue } const p = (lo - f) / g, q = (hi - f) / g; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)) } return t0 <= t1 };
    const near = (x, z) => all.reduce((d, o) => Math.min(d, Math.hypot(o.x + x - P.x, o.z + z - P.z)), 9), least = .295;
    /* how good a place beside the button is: 1 = all the room that is wanted, 0 = too near to the button or the slabs, or so little of the thread is left in the window at one of the three rests that it looks like something lost */
    const good = (x, z) => { let g = 1; for (let i = 0; i < 8; i++) { let long = 0, a = 0, b = 0, was = false; for (let j = 0; j < all.length; j++) { const o = all[j], v = on(views[i], o.x + x, o.y, o.z + z); if (v) { for (const r of pill) { g = Math.min(g, (Math.hypot(X_ - Math.min(r.b, Math.max(r.a, X_)), Y_ - r.y) - r.h) / 14); if (g < .6) return 0 } if (i === 3 && edges.length) { let far = -1e9; for (const [q, w, e] of edges) far = Math.max(far, q * X_ + w * Y_ - e); g = Math.min(g, far / 12); if (g < .3) return 0 } }
      const now = v && X_ > 0 && X_ < W && Y_ > 0 && Y_ < H; if (now && was && o.distanceTo(all[j - 1]) < .2) long += Math.hypot(X_ - a, Y_ - b); a = X_; b = Y_; was = now } if ((i === 0 || i === 3 || i === 7) && long < 90) return 0 } return g };
    const outside = (x, z) => views.every(e => { let a = 0, b = 0, was = false; return !all.some((o, i) => { const v = on(e, o.x + x, o.y, o.z + z), hit = v && cuts(was && o.distanceTo(all[i - 1]) < .2 ? a : X_, was && o.distanceTo(all[i - 1]) < .2 ? b : Y_, X_, Y_); a = X_; b = Y_; was = v; return hit }) });
    yield; beside.set(0, 0, 0); let most = good(0, 0), n = 0; if (most >= 1) return;
    for (const none of [false, true]) { for (let r = .005; r < (none ? 1.1 : .2); r += r < .1 ? .005 : .02) { if (++n % 2) yield; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; step.copy(side).multiplyScalar(Math.cos(a) * r).addScaledVector(back, Math.sin(a) * r); if (near(step.x, step.z) < least - 1e-6) continue; if (none) { if (outside(step.x, step.z)) { beside.copy(step); return } continue } const g = good(step.x, step.z); if (g > most) { most = g; beside.copy(step); } if (most >= 1) return } } if (most) return }
  }

  return {
    yarn, end,
    /* the programs, one after the other, also those of the shadow; calm() waits for a moment in which nothing moves */
    async warm(calm) { const r = stage.renderer; for (const o of own) { await calm(); const v = o.visible, g = cake.group.visible; o.visible = cake.group.visible = true; const done = r.compileAsync(o, camera, scene); o.visible = v; cake.group.visible = g; await done }
      for (const o of solids) { await calm(); const was = r.getRenderTarget(); r.setRenderTarget(L.shadow.map); const done = r.compileAsync(new T.Mesh(o.geometry, o.customDepthMaterial), L.shadow.camera, scene); r.setRenderTarget(was); await done } },
    /* what is drawn for the first time takes long: so every part is drawn once before, alone, in a picture that nobody sees. first(i): from now on only part i, first(): all */
    parts: 8, first(i = -1) { part = i; if (i < 0) for (const o of own) { o.layers.enable(1); if (solids.includes(o)) o.castShadow = true } },
    size(room, W, H, keep) { this.frame(room, W, H); this.aside(room, W, H, keep) },
    /* the same for the first time, in slices: calm() waits between them. rooms() gives room, W, H, keep */
    async settle(rooms, calm) { const [room, W, H, keep] = rooms(); tall = W / H < .95; for (let i = 0; i < cake.frames; i++) { cake.frame(room, W, H, i); await calm() } for (const _ of look(room, W, H, keep)) await calm() },
    frame(room, W, H) { tall = W / H < .95; cake.frame(room, W, H) },
    aside(...a) { for (const _ of look(...a)); },
    at(w, u, dt) {
      w = w < 1e-5 ? 0 : w > 1 - 1e-5 ? 1 : w; const on = cake.group.visible = yarn.visible = w > 0; if (!on) return;
      const e = go(w), f = soft(clamp((w - .10) / .7)); camera.layers.set(1); podway.shift(1 - f, step.copy(beside).multiplyScalar(f)); if (e > .55) pod.group.visible = false;      // by then it is out of the window
      dir.copy(sun.dir); to.copy(L.target.position); tint.copy(L.color); if (cake.at(u, dt)) stage.moving = true; if (cake.dirty || w < 1) stage.shadowDirty = true; pod.view(1, A); cake.view(u, B); cake.lead(tall);
      if (part >= 0) own.forEach((o, i) => { o.layers.set(i === part % 5 ? 1 : 2); if (o.castShadow !== undefined && i < 3) o.castShadow = part > 4 && i === part % 5 });      // 5 to 7: with their shadows
      if (w < 1) {                                                             // from the sun of the pod to that of the cake; on the way its shadow reaches farther
        sun.dir.lerpVectors(dir, p.copy(sun.dir), w).normalize(); L.color.lerpColors(tint, warm.copy(L.color), w); L.target.position.lerpVectors(to, q.copy(L.target.position), w); L.position.copy(L.target.position).addScaledVector(sun.dir, 3); L.updateMatrixWorld(); L.target.updateMatrixWorld();
        const c = L.shadow.camera, h = .36 + .26 * Math.min(1, 6.4 * w * (1 - w)); c.left = c.bottom = -h; c.right = c.top = h; c.updateProjectionMatrix(); G.uHalf.value = h; G.uSoft.value = -.04 }
      sun.lit.copy(L.color); G.uWallB.value = 0;
      thread.strip.visible = thread.loose.visible = true; thread.loose.castShadow = false; thread.span(thread.lengthAt(podway.start || -2.5), end);
      camera.position.fromArray(A).lerp(p.fromArray(B), e); camera.lookAt(p.fromArray(A, 3).lerp(q.fromArray(B, 3), e)); if (tall && w < 1) { const s = (4 * e * (1 - e)) ** 1.5; camera.position.x -= .46 * s; camera.position.y += .12 * s }      // the narrow window would be empty between the two: there the camera goes over to the thread and along it
      camera.fov = mix(A[6], B[6], e); camera.updateProjectionMatrix(); camera.lensShift = NaN; camera.updateMatrixWorld(); G.eye.value.set(camera.position.x, 0, camera.position.z);
    }
  };
}

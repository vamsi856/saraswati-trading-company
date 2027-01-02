/* The way of the camera from the last pile to the tamarind pod, and the change of the scene there: the story's one sun, its shadow and its ground go over to pod.js and come back.
   const way = createPodway(T, { stage, pod });      once; adds pod.group to the scene, unseen
   way.size(room, W, H, keep)   once for every size of the window; room: where no words stand (room() of imli.js); keep: rectangles in pixels behind which the thread must not run
   way.at(t, u, dt)        in every picture, last of all: everything else of the story has set its camera and its light already. t 0..1 the way, u 0..1 the pod, dt in seconds. Up to t = 0 nothing is touched
   way.shift(f, q), way.start   for the way that comes after this one (cakeway.js): how much of its way aside the thread has gone, 0..1, and what is added to that, a vector; where the drawn part of it begins, 0: it is not drawn at the open pod
   way.line()              after at(): how low in the window, in pixels, the thread runs left of the room, where the words of wide windows are: they may stand below it, not across it. -1: it is not there
   Everything that is changed here is set anew by the stage in every picture, so nothing has to be given back. What the camera has left behind is not hidden but stands on a layer that the camera does not look at. */
const clamp = t => Math.min(1, Math.max(0, t)), soft = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
/* the places between the sack and the pod, eye and the point it looks at: down to the ground where the thread comes from the sack, then along it */
const PATH = { wide: [[-2.62, .74, 2.72, -3.62, .10, 1.86], [-2.14, .40, 1.86, -3.00, .02, 1.32]], tall: [[-2.50, 1.22, 3.10, -3.46, .10, 1.72], [-1.80, 1.04, 2.04, -2.92, .0, 1.18]] };

export function createPodway(T, { stage, pod }) {
  const { scene, camera, sun, thread } = stage, L = sun.light, G = scene.children.find(o => o.isMesh && o.renderOrder === -1).material.uniforms, V = new Float64Array(7), v3 = () => new T.Vector3, eyes = [v3(), v3(), v3(), v3()], looks = [v3(), v3(), v3(), v3()], eye = new T.CatmullRomCurve3(eyes, false, 'catmullrom', .5), look = new T.CatmullRomCurve3(looks, false, 'catmullrom', .5), p = v3(), q = v3(), dir = v3(), to = v3(), tint = new T.Color, warm = new T.Color; const away = v3();
  let start = -2;      // where the drawn part of the thread begins, outside the window
  let tall = false, part = -1;
  pod.group.visible = false; scene.add(pod.group); pod.group.updateMatrixWorld(true);
  for (const o of scene.children) if (o.isLight || o === L.target || o.isMesh && o.renderOrder === -1) o.layers.enable(1);
  for (const o of [thread.strip, thread.loose, pod.mesh, pod.web, pod.dark]) o.layers.enable(1);
  const low5 = thread.path.filter(o => o.x < -1.9 && o.y < .12), hub0 = v3(), n5 = v3();
  let wide5 = 1, high5 = 1, left5 = 0, set = 0; const shift = (f, q = null) => { if (f === set && !q) return; set = q ? -1 : f; thread.group.position.copy(away).multiplyScalar(f); if (q) thread.group.position.add(q); thread.group.updateMatrix(); thread.group.updateMatrixWorld(true) };
  return {
    shift, get start() { return start },
    /* the programs, one after the other; calm() waits for a moment in which nothing moves */
    async warm(calm) { for (const o of [pod.mesh, pod.web, pod.dark]) { await calm(); const v = o.visible; o.visible = pod.group.visible = true; const done = stage.renderer.compileAsync(o, camera, scene); o.visible = v; pod.group.visible = false; await done }
      // those of the shadow, too, made as the shadow map asks for them
      for (const o of [pod.mesh, pod.web]) { await calm(); const m = o.customDepthMaterial, r = stage.renderer, was = r.getRenderTarget(); m.side = T.DoubleSide; r.setRenderTarget(L.shadow.map); const done = r.compileAsync(new T.Mesh(o.geometry, m), L.shadow.camera, scene); r.setRenderTarget(was); await done } },
    /* what is drawn for the first time takes long: so every part is drawn once before, alone, in a picture that nobody sees. first(i): from now on only part i of PARTS, first(): all */
    parts: 5, first(i = -1) { part = i; if (i < 0) { pod.mesh.castShadow = pod.web.castShadow = pod.dark.visible = true } },
    /* size() in two halves, for the loading: together they take too long there */
    frame(room, W, H) { wide5 = W; high5 = H; left5 = room.left; tall = W / H < .95; PATH[tall ? 'tall' : 'wide'].forEach((k, i) => { eyes[i + 1].fromArray(k); looks[i + 1].fromArray(k, 3) }); pod.lead(tall); pod.frame(room, W, H) },
    size(room, W, H, keep) { this.frame(room, W, H); this.aside(room, W, H, keep) },
    aside(room, W, H, keep = []) {
      /* the thread would end behind the button at the top right: it is moved aside there as much as this needs, in every state of the pod */
      const c = new T.PerspectiveCamera(30, W / H, .01, 20), near = thread.path.filter(o => Math.hypot(o.x - pod.place.x, o.z - pod.place.z) < 1.1).flatMap((o, i, all) => all[i + 1] ? [0, .25, .5, .75].map(f => v3().copy(o).lerp(all[i + 1], f)) : [o]), low = { left: 0, right: W, top: room.top + (room.bottom - room.top) * .5, bottom: H }, views = [0, .1, .2, .3, .4, .6, .8, 1].map(u => { pod.view(u, V); c.position.fromArray(V); c.lookAt(p.fromArray(V, 3)); c.fov = V[6]; c.updateProjectionMatrix(); c.updateMatrixWorld(); if (!u) away.set(V[3] - V[0], 0, V[5] - V[2]).normalize(); return new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse) }), M = 18, on = (r, m) => X > r.left - m && X < r.right + m && Y > r.top - m && Y < r.bottom + m, whole = { left: 0, right: W, top: 0, bottom: H };
      // every point goes through every view only once: to move it aside by d adds d times the same four numbers
      let X = 0, Y = 0; const by = ({ elements: e }, o, w, a, i) => { for (let j = 0; j < 4; j++) a[i + j] = e[j] * o.x + e[4 + j] * o.y + e[8 + j] * o.z + e[12 + j] * w; return a }, at4 = views.map(m => { const a = new Float64Array(near.length * 4); near.forEach((o, i) => by(m, o, 1, a, i * 4)); return [a, by(m, away, 0, [], 0)] }), put = (i, d, [a, b]) => { const w = a[i * 4 + 3] + d * b[3]; X = ((a[i * 4] + d * b[0]) / w * .5 + .5) * W; Y = (.5 - (a[i * 4 + 1] + d * b[1]) / w * .5) * H; return (a[i * 4 + 2] + d * b[2]) / w < 1 };
      // graze: a mere speck of it in the edge of the window. clear: nothing of it behind these rectangles, and its cut end is not seen
      const graze = (d, m, seen) => { let deep = -99; for (const i of seen) if (put(i, d, m)) deep = Math.max(deep, Math.min(X, W - X, Y, H - Y)); return deep > -7 && deep < 14 };
      const clear = (d, x, rects) => { const seen = near.flatMap((o, i) => o.x < x ? [i] : []); return at4.every((m, n) => !(put(seen[0], d, m) && on(whole, 0)) && !(n && graze(d, m, seen)) && !seen.some(i => put(i, d, m) && rects.some(r => on(r, M)))) };
      let d = .3; start = 0; search: for (const [x, rects] of [[-2, [low, ...keep]], [-2.25, [low, ...keep]], [-2.5, [low, ...keep]], [-2.25, keep]]) for (let i = 0; i < 37; i++) { const e = i < 15 ? (i & 1 ? 1 : -1) * Math.ceil(i / 2) * .01 : .08 + (i - 15) * .01; if (clear(e, x, rects)) { d = e; start = x; break search } }      // as little as is enough, nearer or further away. In a very low window nothing is: there it lies uncut in the corner until the open pod, where it is outside the window, and is gone from then on; on upright windows it goes under the words
      away.multiplyScalar(d); set = -1 },
    line() { let y = -1; if (thread.strip.visible && pod.group.visible) for (const o of low5) { n5.copy(o).add(thread.group.position).project(camera); if (n5.z < 1 && n5.x > -1.05 && (n5.x * .5 + .5) * wide5 < left5) y = Math.max(y, (.5 - n5.y * .5) * high5) } return y },
    at(t, u, dt) {
      t = t < 1e-5 ? 0 : t > 1 - 1e-5 ? 1 : t; const on = pod.group.visible = t > 0; camera.layers.set(t < 1 ? 0 : 1); shift(on ? soft(clamp((t - .72) / .28)) : 0); if (!on) return;      // the thread goes aside while the sack is out of sight
      const e = soft(clamp(t)), b = 1 - e, c = L.shadow.camera, h0 = c.right, soft0 = G.uSoft.value, wall0 = G.uWallB.value, bias0 = L.shadow.bias, normal0 = L.shadow.normalBias; dir.copy(sun.dir); to.copy(L.target.position); tint.copy(L.color);
      if (pod.at(u, dt)) stage.moving = true; if (pod.dirty) stage.shadowDirty = true; pod.view(u, V); pod.lead(tall);
      if (part >= 0) { const o = [pod.dark, pod.web, pod.mesh, pod.web, pod.mesh][part]; for (const x of [pod.dark, pod.web, pod.mesh]) x.visible = x === o; o.castShadow = part > 2 }      // 3 and 4: with their shadows
      if (t < 1) {                                                             // from the sun of the sack to that of the pod
        /* the sun turns by a quarter of the sky. As long as the sack is in the picture it keeps its shadow and the dark at its foot; so the square of the shadow first grows over both, the sun turns when the sack is on its way out, and only then the square closes round the pod */
        const [t0, t1] = tall ? [.50, .66] : [.66, .78], both = soft(clamp((t - .26) / .26)), turn = soft(clamp((t - t0) / (1 - t0))), shut = soft(clamp((t - t1) / (1 - t1))), sharp = soft(clamp((t - .46) / .24));
        sun.dir.lerpVectors(dir, p.copy(sun.dir), turn).normalize(); L.color.lerpColors(tint, warm.copy(L.color), turn); L.target.position.lerpVectors(to, hub0.copy(L.target.position), .5 * both + .5 * shut); L.position.copy(L.target.position).addScaledVector(sun.dir, mix(7, 3, shut)); L.updateMatrixWorld(); L.target.updateMatrixWorld();
        const h = mix(mix(h0, 1.62, both), c.right, shut); c.left = c.bottom = -h; c.right = c.top = h; c.updateProjectionMatrix(); L.shadow.bias = mix(bias0, L.shadow.bias, shut); L.shadow.normalBias = mix(normal0, L.shadow.normalBias, shut); G.uHalf.value = h; G.uSoft.value = mix(soft0, G.uSoft.value, sharp); G.uWallB.value = wall0 * (1 - soft(clamp((t - t1) / .16))) } else G.uWallB.value = 0;
      sun.lit.copy(L.color);
      const m = camera.projectionMatrix.elements, x = m[8], y = m[9]; eyes[0].copy(camera.position); camera.getWorldDirection(looks[0]).multiplyScalar(3).add(camera.position); eyes[3].fromArray(V); looks[3].fromArray(V, 3);
      if (t === 1) { if (start) thread.span(thread.lengthAt(start), thread.length - .9); else if (tall || u >= .4) thread.strip.visible = thread.loose.visible = false; thread.loose.castShadow = false }      // only what can be seen from there
      eye.getPoint(e, camera.position); camera.lookAt(look.getPoint(e, p)); camera.fov = mix(camera.fov, V[6], e); camera.updateProjectionMatrix(); m[8] = x * b; m[9] = y * b; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.lensShift = NaN; camera.updateMatrixWorld();      // NaN: the stage sets its own lens again as soon as this stop is left
      G.eye.value.set(mix(G.eye.value.x, V[0], e), 0, mix(G.eye.value.z, V[2], e));
    }
  };
}

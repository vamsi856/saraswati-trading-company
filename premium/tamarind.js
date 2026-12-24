/* Tamarind: a cut-paper pod. The shell cracks into four pieces, and the pulp stretches into strands that sag, thin and snap.
   Works by drag, by the Pull button and by scrolling. Drawn on one 2D canvas behind the words; idle when nothing moves.
   Fires window event 'goods' {product, choice} when the visitor picks a seed or cake form (cake.js fires it too), and the
   bridge at the end writes that choice into the enquiry note, but only while that product is ticked. */
(() => {
  const ART = /*ART*/{"at":{"shell":[0,0,1356,386,124,272],"back":[0,394,1356,386,124,272],"sprig":[1364,394,628,371,-52,-48],"s0":[0,788,371,304,124,272],"s1":[380,788,382,271,420,378],"s2":[770,788,377,232,756,426],"s3":[1156,788,394,216,1086,414],"p2":[1558,788,283,200,520,432],"p1":[0,1100,276,192,300,380],"p3":[284,1100,285,189,754,446],"p0":[578,1100,247,184,112,278],"p4":[834,1100,285,161,976,444],"p5":[1128,1100,255,137,1222,412],"d2":[1392,1100,116,116,542,142],"d1":[1516,1100,124,111,338,144],"d0":[1648,1100,119,103,140,148]},"lobes":[[240.594,369.4313,0.5925,75.8],[443.5332,473.0743,0.3535,104.6],[664.6161,528.859,0.1469,114.6],[892.336,543.1936,-0.0148,112.6],[1119.9107,525.2997,-0.1372,99.2],[1344.3329,483.1972,-0.2302,69.2]]}/*END*/;
  const sec = document.getElementById('tamarind'), box = document.getElementById('pod-box');
  const S = window.Stage, seeds = sec ? [...sec.querySelectorAll('[name=seed]')] : [];
  const say = (product, choice) => dispatchEvent(new CustomEvent('goods', { detail: { product, choice } }));
  seeds.forEach(r => r.addEventListener('change', () => say('tamarind', r.value)));
  if (sec && box && S && !S.reduced) scene();

  function scene() {
    const N = 6, L = ART.lobes, SUN = [.58, .82], TAU = Math.PI * 2, { clamp, map, lerp } = S;
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), rnd = (a, b) => a + Math.random() * (b - a);
    cv.className = 'pod-cv'; cv.setAttribute('aria-hidden', 'true');
    let img, inner, lim = 1e9, f = 1, W = 0, H = 0, D = 1, k = 1, ox = 0, oy = 0, px = 1, busy = 1, ready = false, dark = {};
    // springs: every moving thing is {x, y, r} with a speed and a target
    const spring = (o, tx, ty, tr, K, C, dt) => { o.vx += ((tx - o.x) * K - o.vx * C) * dt; o.vy += ((ty - o.y) * K - o.vy * C) * dt; o.vr += ((tr - o.r) * K - o.vr * C) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.vr * dt };
    const body = o => Object.assign({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 }, o);
    // where each piece of shell comes to lie, in pod units, clear of the pulp and the branch
    const shell = [[-40, 372, -.34], [128, 336, .30], [-76, -306, .26], [34, -330, -.40]].map((t, i) => body({ t, i, open: 0 }));
    const lobes = L.map(([x, y, a, w], i) => body({ X: x, Y: y, a, ry: w * .79, rx: 134 * (i % 5 ? 1 : .93) }));
    const seed = L.map((l, i) => body({ on: 1, z: 0, vz: 0, k: 'd' + i % 3, turn: rnd(0, TAU), fly: 0, wait: 0 }));
    const twig = { r: 0, v: 0 }, bits = [];
    let open = 0, crackT = 0, gap = 3, side = 1, pull = [0, 0], auto = null, held = null, hand = false, withSeed = true, strands = [];
    const U = v => v / k;                       // CSS px to pod units
    function weave() {                          // seven strands for one gap: five of pulp, two of fibre
      const lo = S.phone ? 54 : 90, hi = S.phone ? 92 : 140;
      strands = [-.80, -.52, -.26, .02, .30, .56, .82].map((s, i) => { const fibre = i === 1 || i === 4;
        return { s, e: s + rnd(-.16, .16), fibre, T: lo + (hi - lo) * (fibre ? rnd(.82, 1) : [.1, 0, .45, .95, 0, .3, .02][i] + rnd(0, .06)), w: fibre ? 1.5 : rnd(17, 27), my: 0, vy: 0, mx: rnd(-.12, .12), cut: 0, ct: 0, a: rnd(-1, 1), b: rnd(-1, 1) } }) }
    weave();

    function size() {
      const r = sec.getBoundingClientRect(), b = box.getBoundingClientRect(); W = r.width; H = r.height; D = Math.min(devicePixelRatio || 1, S.phone ? 2 : 1.75);
      cv.width = Math.round(W * D); cv.height = Math.round(H * D);
      k = S.phone ? b.width / 1600 * 1.24 : Math.min(b.width / 1600 * 1.03, H / 1010); ox = b.left - r.left + (S.phone ? -30 : 40) * k; oy = b.top - r.top + (b.height - 900 * k) / 2 + 60 * k; px = 1 / k; busy = 1;
      // pulled left, the pulp stops 32px short of the words; the other half gives way instead
      let right = 0; for (const e of sec.querySelectorAll('.words>*')) { const c = document.createRange(); c.selectNodeContents(e); right = Math.max(right, c.getBoundingClientRect().right) } lim = S.phone || right > b.left + b.width * .3 ? 1e9 : Math.max(U(12), (ox + (L[0][0] - 124) * k + r.left - right - 32) / k);
    }
    const put = (n, x, y, r, sc = 1, sy = sc) => { const [sx, sy0, w, h, X, Y] = ART.at[n], cx = X + w / 2, cy = Y + h / 2, c = Math.cos(r), s = Math.sin(r), q = k * D;
      g.setTransform(c * sc * q, s * sc * q, -s * sy * q, c * sy * q, (ox + (cx + x) * k) * D, (oy + (cy + y) * k) * D); n === 'back' && inner ? g.drawImage(inner, -w / 2, -h / 2, w, h) : g.drawImage(img, sx * f, sy0 * f, w * f, h * f, -w / 2, -h / 2, w, h) };
    const cast = (n, x, y, r, d, a, sc = 1) => { const [, , w, h, X, Y] = ART.at[n], s = dark[n], c = Math.cos(r), i = Math.sin(r), q = k * D;
      g.globalAlpha = a; g.setTransform(c * sc * q, i * sc * q, -i * sc * q, c * sc * q, (ox + (X + w / 2 + x + SUN[0] * d) * k) * D, (oy + (Y + h / 2 + y + SUN[1] * d) * k) * D); g.drawImage(s, -w / 2 - 24, -h / 2 - 24, w + 48, h + 48); g.globalAlpha = 1 };
    function shadows() {                        // a small blurred silhouette per sprite, made once
      for (const n in ART.at) { const [x, y, w, h] = ART.at[n], c = document.createElement('canvas'), q = .25, m = c.getContext('2d'); c.width = (w + 48) * q; c.height = (h + 48) * q; const big = 4000;
        m.shadowColor = '#22100A'; m.shadowBlur = 9 * q * 2; m.shadowOffsetX = big; m.drawImage(img, x * f, y * f, w * f, h * f, 24 * q - big, 24 * q, w * q, h * q); dark[n] = c } }

    function pale() {                           // the inside of the shell, a little lighter than the pulp, so the strands show against it
      const [x, y, w, h] = ART.at.back, c = inner = document.createElement('canvas'), m = c.getContext('2d'); c.width = w * f; c.height = h * f; m.drawImage(img, x * f, y * f, w * f, h * f, 0, 0, c.width, c.height); m.globalCompositeOperation = 'source-atop'; m.fillStyle = 'rgba(226,190,138,.5)'; m.fillRect(0, 0, c.width, c.height) }

    function crack(from) { if (open) return; open = 1; crackT = 0; busy = 1; twig.v += .5;
      shell.forEach(p => { p.wait = .16 + Math.abs(p.i - from) * .07; p.hit = 0 }) }
    function shut() { open = 0; auto = null; pull = [0, 0]; hand = false; crackT = 0; shell.forEach(p => { p.x = p.y = p.r = p.vx = p.vy = p.vr = 0; p.hit = 0 }); lobes.forEach(l => { l.x = l.y = l.r = l.vx = l.vy = l.vr = 0 }); bits.length = 0; weave(); busy = 1 }
    function chips(i) { const t = [.262, .505, .742], c = i < 3 ? t[i] : t[2], a = L[Math.min(5, Math.round(c * 6))]; for (let j = 0; j < 9; j++) bits.push({ x: a[0] - 110 + rnd(-30, 30), y: a[1] + rnd(-90, 90), vx: rnd(-420, 420), vy: rnd(-460, 200), r: rnd(0, 6), vr: rnd(-9, 9), s: rnd(5, 15), n: 3 + (j % 3), t: 0, c: ['#A87541', '#7A5129', '#DDBB86'][j % 3], g: 900 }) }
    const lobeAt = (x, y) => { let b = 0, d = 1e9; lobes.forEach((l, i) => { const q = Math.hypot(l.X + l.x - x, (l.Y + l.y - y) * 1.1); if (q < d) { d = q; b = i } }); return [b, d] };
    const intact = () => strands.reduce((n, s) => n + !s.cut, 0);
    function grab(i, dir) { const b = clamp(dir > 0 ? i : i + 1, 1, N - 1); if (b !== gap || dir !== side) { gap = b; side = dir; weave() } }

    function step(dt) {
      let E = 0; const energy = (o, s = 1) => E += (Math.abs(o.vx) + Math.abs(o.vy)) * s + Math.abs(o.vr) * 60;
      if (open) crackT += dt;
      for (const p of shell) { if (!open) continue; if (crackT < p.wait) { const j = map(crackT, 0, .1) * 2.2; p.x = p.t[0] * .006 * j; p.y = Math.sign(p.t[1]) * j; E = 99; continue }
        if (!p.hit) { p.hit = 1; p.vr += p.t[2] * 5; chips(p.i); for (const l of lobes) l.vy += rnd(-60, 60) }
        spring(p, ...p.t, 62, 11.5, dt); energy(p) }
      // where the hand is, or the button, or the scroll
      let P = pull; if (held) P = held.p; else if (auto) { auto.t += dt; const t = auto.t, a = auto.d; const e = t < .25 ? 0 : t < 1.75 ? Math.pow((t - .25) / 1.5, 1.35) : t < 2 ? 1 : 0; P = [a[0] * e, a[1] * e + Math.sin(t * 9) * 3 * e]; if (t > 2.1) auto = null; E = 99 }
      const left = intact(), far = Math.hypot(...P), hold = far ? 1 - .30 * left / 7 : 1,   // the strands resist until they go
        lead = side < 0 ? -lim * Math.tanh(-P[0] / lim) : P[0], yields = (lead - P[0]) * hold, rise = U(S.phone ? 34 : 62) * clamp(Math.abs(P[0]) / U(S.phone ? 80 : 130)) ** 1.4;   // and the half that moves comes up out of the shell
      lobes.forEach((l, i) => { const mine = side > 0 ? i >= gap : i < gap, n = Math.abs(i - (side > 0 ? gap : gap - 1)), give = mine ? hold * (1 + n * .035) : .10 * (left / 7) * Math.exp(-n * .8);
        spring(l, mine ? lead * give : P[0] * give + yields, P[1] * give * (mine ? 1 - n * .09 : 1) - (mine ? Math.abs(lead) * .03 * n + rise : 0), mine ? clamp(P[0] * -.00022 * side + P[1] * .0003, -.2, .2) : 0, held && mine ? 420 : 170, held && mine ? 34 : 18, dt); energy(l) });
      const a = lobes[gap - 1], b = lobes[gap], d = Math.hypot(b.x - a.x, b.y - a.y) * k;    // how far apart, in CSS px
      let n = 0; for (const s of strands) { s.ct += dt; const slack = s.T * .8, sag = s.cut ? 0 : d < slack ? Math.sqrt(slack * slack - d * d) * .15 * Math.min(1, d / 30) : 0;
        s.vy += ((sag - s.my) * 170 - s.vy * 9) * dt; s.my += s.vy * dt; E += Math.abs(s.vy) * .4;
        if (!s.cut && d > s.T && n < 1) { n++; s.cut = 1; s.ct = 0; const t = side * (s.fibre ? 40 : 90); a.vx -= t * .5; b.vx += t; twig.v += .12; const M = mid(s, a, b); if (!s.fibre) for (let j = 0; j < 3; j++) bits.push({ x: M[0], y: M[1], vx: rnd(-160, 160), vy: rnd(-140, 60), r: 0, vr: 0, s: rnd(3, 6.5), n: 0, t: 0, c: '#5A2614', g: 1000 }) }
        if (s.cut && s.ct < 1) E = Math.max(E, 20) }
      if (!held && d < 9 && strands.some(s => s.cut)) { weave(); for (const l of lobes) l.vy += rnd(-40, 40) }     // back together, it sticks again
      seed.forEach((s, i) => { if (s.wait > 0) { s.wait -= dt; E = 99; return } if (!s.fly) return; E = 99; s.t += dt;
        if (s.fly > 0) { s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; if (s.t > 1.5) { s.fly = 0; s.on = 0 } }
        else { const t = Math.min(1, s.t / .42); s.x = 0; s.y = -560 * (1 - t) * (1 - t * .3) ; s.r = (1 - t) * 3; if (t === 1) { s.fly = 0; s.x = s.y = s.r = 0; lobes[i].vy += 170; twig.v += .1 } } });
      for (let i = bits.length; i--;) { const q = bits[i]; q.t += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; E = 99; if (q.t > 1.3) bits.splice(i, 1) }
      twig.v += (-twig.r * 90 - twig.v * 5) * dt; twig.r += twig.v * dt; E += Math.abs(twig.v) * 60;
      return E }

    const end = (l, s, sg) => { const c = Math.cos(l.a + l.r), n = Math.sin(l.a + l.r), u = sg * l.rx * (.90 - .36 * s * s), v = s * l.ry * .74; return [l.X + l.x + u * c - v * n, l.Y + l.y + u * n + v * c] };
    const mid = (s, a, b) => { const p = end(a, s.s, 1), q = end(b, s.e, -1); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] };
    const pt = (p, c, q, t) => { const u = 1 - t; return [u * u * p[0] + 2 * u * t * c[0] + t * t * q[0], u * u * p[1] + 2 * u * t * c[1] + t * t * q[1]] };
    function ribbon(p, c, q, wide, dx = 0, dy = 0) {     // a strip whose half width is wide(t)
      const A = [], B = [], M = 22; for (let i = 0; i <= M; i++) { const t = i / M, o = pt(p, c, q, t), e = pt(p, c, q, Math.min(1, t + .01)), s = pt(p, c, q, Math.max(0, t - .01)); let nx = s[1] - e[1], ny = e[0] - s[0]; const l = Math.hypot(nx, ny) || 1, w = wide(t); nx *= w / l; ny *= w / l; A.push([o[0] + nx + dx, o[1] + ny + dy]); B.push([o[0] - nx + dx, o[1] - ny + dy]) }
      g.beginPath(); A.forEach((v, i) => i ? g.lineTo(...v) : g.moveTo(...v)); for (let i = M; i >= 0; i--) g.lineTo(...B[i]); g.closePath() }
    const world = () => g.setTransform(k * D, 0, 0, k * D, ox * D, oy * D);
    function strand(s, a, b, d, pass) {
      const p = end(a, s.s, 1), q = end(b, s.e, -1), root = U(s.fibre ? 2.6 : (S.phone ? 13 : 24) * (.46 + .54 * Math.exp(-d / 60))), base = S.phone ? .6 : 1;
      if (!s.cut) { const m = [(p[0] + q[0]) / 2 + s.mx * U(d) * .3, (p[1] + q[1]) / 2 + U(s.my) * 2], thin = s.fibre ? U(1.4) : U(Math.max(1.8, s.w * base / (1 + d / 30))), wide = t => thin + (root - thin) * Math.pow(Math.abs(2 * t - 1), s.fibre ? 6 : 2.7);
        if (pass === 0) { ribbon(p, m, q, wide, SUN[0] * U(7), SUN[1] * U(7)); g.fillStyle = 'rgba(40,18,6,.20)'; g.fill(); return }
        const h = clamp(d / 110); ribbon(p, m, q, wide); g.fillStyle = s.fibre ? '#C39A62' : `rgb(${lerp(112, 168, h) | 0},${lerp(52, 88, h) | 0},${lerp(22, 30, h) | 0})`; g.fill(); if (s.fibre) return;
        g.save(); g.clip(); ribbon(p, m, q, wide, SUN[0] * U(1.6), SUN[1] * U(1.6)); g.lineWidth = U(1.5); g.strokeStyle = 'rgba(30,10,4,.55)'; g.stroke(); g.restore();   // the shaded side
        ribbon(p, m, q, t => Math.min(wide(t) * .28, U(2.6)), -wide(.5) * .38 * SUN[0], -wide(.5) * .38 * SUN[1] - U(.4)); g.fillStyle = 'rgba(250,206,146,.92)'; g.fill(); return }
      // snapped: two ends whip back, curl and settle as short threads
      const e = Math.exp(-s.ct * 7), w = Math.cos(s.ct * 26) * e; for (const [o, dir, z] of [[p, 1, s.a], [q, -1, s.b]]) { const len = U(lerp(s.fibre ? 26 : 13, d * .46, e)), t = [o[0] + dir * len, o[1] + U(z * 9 + w * 16 * z + 5)], c = [o[0] + dir * len * .55, o[1] - U(z * 7 + w * 20)], wide = v => lerp(root * .8, U(s.fibre ? .9 : 1.5), Math.pow(v, .55));
        if (pass === 0) { ribbon(o, c, t, wide, SUN[0] * U(6), SUN[1] * U(6)); g.fillStyle = 'rgba(40,18,6,.20)'; g.fill(); continue }
        ribbon(o, c, t, wide); g.fillStyle = s.fibre ? '#C39A62' : '#7A3A1A'; g.fill(); if (!s.fibre) { g.beginPath(); g.arc(t[0], t[1], U(2.6), 0, TAU); g.fill(); ribbon(o, c, t, v => wide(v) * .2, -U(1), -U(1.4)); g.fillStyle = 'rgba(226,160,104,.6)'; g.fill() } } }

    function draw() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); if (!ready) return;
      const [, , sw, sh, sx, sy] = ART.at.sprig, tx = 48 - sx - sw / 2, ty = 172 - sy - sh / 2, c = Math.cos(twig.r), s = Math.sin(twig.r), rx = tx - tx * c + ty * s, ry = ty - tx * s - ty * c;   // the branch turns about its cut end
      cast('sprig', rx, ry, twig.r, 26, .20); put('sprig', rx, ry, twig.r);
      const n = open ? 'back' : 'shell'; cast(n, 0, 0, 0, 30, .22); cast(n, 0, 0, 0, 10, .26); put(n, 0, 0, 0); if (!open) return;
      const a = lobes[gap - 1], b = lobes[gap], d = Math.hypot(b.x - a.x, b.y - a.y) * k, order = side > 0 ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0];
      for (const i of order) { const l = lobes[i], q = Math.hypot(l.x, l.y); cast('p' + i, l.x, l.y, l.r, 8 + Math.min(14, q * .06), .42) }
      if (d > 2) { world(); for (const s of strands) strand(s, a, b, d, 0); for (const s of strands) strand(s, a, b, d, 1) }
      for (const i of order) { const l = lobes[i]; put('p' + i, l.x, l.y, l.r) }
      seed.forEach((e, i) => { if (!e.on) return; const l = lobes[i], q = ART.at[e.k], X = l.X + l.x + e.x - q[4] - q[2] / 2, Y = l.Y + l.y + e.y - 3 - q[5] - q[3] / 2, z = Math.min(1, Math.abs(e.y) / 200), m = (i % 5 ? 1 : .84) * (1 + z * .18), r = l.a + l.r + e.r; if (e.wait > 0 && e.fly < 0) return; cast(e.k, X, Y, r, 6 + z * 40, .5 - z * .3, m); put(e.k, X, Y, r, m) });
      for (const p of shell) { const h = Math.min(1, Math.hypot(p.x, p.y) / 240), up = Math.sin(h * Math.PI); cast('s' + p.i, p.x, p.y, p.r, 5 + 20 * h + up * 46, .34 - up * .14); put('s' + p.i, p.x, p.y, p.r, 1 + up * .08, (1 + up * .08) * (1 - up * .22)) }
      world(); for (const q of bits) { g.globalAlpha = 1 - map(q.t, .9, 1.3); g.fillStyle = q.c; g.beginPath(); if (!q.n) g.ellipse(q.x, q.y, q.s, q.s * 1.25, 0, 0, TAU); else for (let i = 0; i < q.n + 1; i++) { const t = i / (q.n + 1) * TAU + q.r, m = q.s * (i % 2 ? 1 : .7); g.lineTo(q.x + Math.cos(t) * m, q.y + Math.sin(t) * m) } g.fill() } g.globalAlpha = 1 }

    const drop = on => { withSeed = on; busy = 1; seed.forEach((s, i) => { s.wait = i * .055; s.t = 0; if (on) { s.on = 1; s.fly = -1; s.x = s.y = s.r = 0 } else if (s.on) { s.fly = 1; s.x = s.y = s.r = 0; s.vx = rnd(-150, 190); s.vy = rnd(-620, -470); s.vr = rnd(-9, 9); lobes[i].vy += 60 } }) };
    seeds.forEach(r => r.addEventListener('change', () => { if (!open) crack(2); drop(r.value === 'With seed') }));
    const btn = document.getElementById('pull-btn'); if (btn) btn.onclick = () => { hand = true; busy = 1; const go = open && crackT > .5; if (!open) crack(2); held = null; if (auto) return; pull = [0, 0]; grab(1 + (Math.random() * 4 | 0), 1); auto = { t: go ? .2 : -.55, d: [U(S.phone ? 128 : 205), U(8)] } };

    // the hand
    const at = e => { const r = sec.getBoundingClientRect(); return [(e.clientX - r.left - ox) / k, (e.clientY - r.top - oy) / k] };
    box.addEventListener('pointerdown', e => { if (e.button || !ready) return; const p = at(e), [i, d] = lobeAt(...p); hand = true; busy = 1; if (!open) return crack(clamp(Math.round((p[0] - 124) / 340), 0, 3));
      const s = shell.find(s => { const q = ART.at['s' + s.i]; return Math.hypot(q[4] + q[2] / 2 + s.x - p[0], (q[5] + q[3] / 2 + s.y - p[1]) * 1.3) < 140 }); if (s && d > 120) { s.vy += p[1] < 500 ? -420 : 420; s.vr += rnd(-4, 4); return }
      auto = null; held = { i, a: p, p: [0, 0], set: 0, id: e.pointerId }; pull = [0, 0]; box.setPointerCapture(e.pointerId); box.classList.add('grab') });
    box.addEventListener('pointermove', e => { if (!held || held.id !== e.pointerId) return; const p = at(e), x = p[0] - held.a[0], y = p[1] - held.a[1]; if (!held.set && Math.abs(x) * k > 4) { held.set = 1; grab(held.i, x > 0 ? 1 : -1) } if (!held.set) return;
      const m = U(S.phone ? 200 : 330), c = v => m * Math.tanh(v / m), dir = side > 0 ? Math.max(0, x) : Math.min(0, x); held.p = [c(dir), c(y) * .6]; busy = 1 });
    const off = () => { if (held) { held = null; pull = [0, 0]; busy = 1 } box.classList.remove('grab') }; box.addEventListener('pointerup', off); box.addEventListener('pointercancel', off); box.addEventListener('lostpointercapture', off);

    // scrolling does the same work: crack as it arrives, stretch as you read, snap as you leave
    let was = null; function scroll() { const r = box.getBoundingClientRect(), q = (r.top + r.height / 2) / innerHeight; if (was !== null && Math.abs(q - was) < .0004) return; const out = q > 1.6 || q < -.6; was = q;
      if (out) { if (open && !hand) shut(); hand = false; return } if (q < .74) crack(2);
      sec.style.setProperty('--drift', ((q - .5) * -120).toFixed(1) + 'px'); busy = 1;
      if (!hand) pull = [U(S.phone ? 142 : 238) * Math.pow(map(q, .72, .16), 1.1), 0] }

    const load = () => { img = new Image(); img.onload = () => { f = img.naturalWidth / 2048; shadows(); pale(); ready = true; box.classList.add('on'); sec.classList.add('on'); size(); if (withSeed !== seeds[0]?.checked) { withSeed = false; seed.forEach(s => s.on = 0) } }; img.src = `gl/pod${S.phone ? '-s' : ''}.webp` };
    sec.prepend(cv); new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); load() } }, { rootMargin: '150% 0px' }).observe(sec);
    new ResizeObserver(size).observe(sec);
    S.tick(sec, dt => { if (!ready) return; scroll(); if (!busy) return; let e = 0; const n = Math.max(1, Math.ceil(dt / .009)); for (let i = 0; i < n; i++) e = step(dt / n); draw(); busy = held || auto || e > 2.5 ? 1 : 0 });
  }

  // ---- the enquiry note. The choice joins the note only once that product is ticked, and leaves with it.
  const note = document.querySelector('#quote [name=note]'); if (!note || !document.getElementById('tamarind')) return;
  const NAME = { tamarind: 'Tamarind', oilcakes: 'Oilcakes' }, want = {}, mine = {}; let ticked = [], lock = false;
  function write() { if (lock) return; let lines = note.value.split('\n'), before = note.value;
    for (const p in NAME) { const line = want[p] && ticked.includes(p) ? `${NAME[p]}: ${want[p].toLowerCase()}` : '';
      if (line === (mine[p] || '')) continue; const i = lines.indexOf(mine[p]); if (mine[p] && i >= 0) line ? lines[i] = line : lines.splice(i, 1); else if (line) lines.push(line); mine[p] = line }
    const v = lines.filter((l, i) => l || (i && i < lines.length - 1)).join('\n'); if (v === before) return; lock = true; note.value = v; note.dispatchEvent(new Event('input', { bubbles: true })); lock = false }
  addEventListener('goods', e => { if (NAME[e.detail?.product]) { want[e.detail.product] = e.detail.choice; write() } });
  addEventListener('quote', e => { ticked = e.detail.list.map(x => x.key); queueMicrotask(write) });   // after every listener has seen this one, so the slip never prints a stale line
  ticked = [...document.querySelectorAll('#quote [type=checkbox]:checked')].map(x => x.name);
})();

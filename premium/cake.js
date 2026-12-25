/* Oilcake: a round pressed cake seen from above. It lands with weight, cracks from the exact point you tap (Voronoi cells,
   small near the blow and larger away from it), and each piece crumbles into meal. The form switch and the drawing keep in step.
   Everything is laid out in the 900 x 900 page of cake.webp. The canvas goes idle as soon as nothing moves. */
(() => {
  const box = document.getElementById('cake-box'), cv = document.getElementById('cake'), S = window.Stage, radios = [...document.querySelectorAll('#oilcakes [name=form]')];
  let said = ''; const KEPT = 'oilcake-choice', say = v => { if (v === said) return; said = v; try { sessionStorage.setItem(KEPT, v) } catch {} dispatchEvent(new CustomEvent('goods', { detail: { product: 'oilcakes', choice: v } })) };
  // after Back or a reload the browser sets the switch again. If that is what the visitor chose, and not the scroll, it stays theirs
  const theirs = v => { try { return performance.getEntriesByType('navigation')[0]?.type !== 'navigate' && sessionStorage.getItem(KEPT) === v } catch { return false } };
  const picks = f => radios.forEach(r => { for (const n of ['click', 'change']) r.addEventListener(n, () => f(r.value)) });   // click too: pressing the choice that is already on is also a choice
  picks(say);
  if (!box || !cv || !S || S.reduced) return;
  const g = cv.getContext('2d'), TAU = Math.PI * 2, SUN = [.58, .82], C = 450, R0 = 392, { clamp, lerp } = S, rnd = (a, b) => a + Math.random() * (b - a);
  const rim = t => R0 * (1 + .010 * Math.sin(3 * t + .6) + .007 * Math.sin(7 * t + 2.1) + .0045 * Math.sin(17 * t + .9) + .003 * Math.sin(29 * t + 4));   // same outline as goods_art.py
  const HUSK = ['#E6CE9A', '#D9BC83', '#C9A868', '#8A6630', '#6E5025', '#4F3718', '#A8542A', '#B08C50'], EDGE = [...Array(240)].map((_, i) => { const t = i / 240 * TAU, r = rim(t) * .997; return [C + r * Math.cos(t), C + r * Math.sin(t)] });
  let D = 1, k = 1, pad = 0, W = 0, cakeImg, mealImg, ready = false, busy = 1, state = 'none', goal = 'Cake', clock = 0, touched = false, blow = [C, C];
  let held = -1;                              // >= 0: the scroll is spreading the cracks, and they may run on to this moment of the crack clock
  let whole, shade, pieces = [], cracks = [], bits = [], stray = [], chips = [], fall = null, settle = { y: 0, v: 0 }, old = 0, done = 0;
  const layer = document.createElement('canvas'), L = layer.getContext('2d'), brush = document.createElement('canvas'), dab = document.createElement('canvas'), dc = dab.getContext('2d');   // the still layer meal is stamped on

  // ---- geometry
  const seeded = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
  const clip = (P, mx, my, nx, ny) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = (a[0] - mx) * nx + (a[1] - my) * ny, db = (b[0] - mx) * nx + (b[1] - my) * ny; if (da <= 0) o.push(a); if (da < 0 !== db < 0 && da !== db) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) } } return o };
  const rough = new Map();
  function torn(a, b) {                       // a rough line between two corners, the same from either side
    const q = p => [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2]; a = q(a); b = q(b); const flip = a[0] > b[0] || a[0] === b[0] && a[1] > b[1]; if (flip) [a, b] = [b, a];
    const key = a + '|' + b; let P = rough.get(key); if (!P) { const r = seeded((a[0] * 7919 + a[1] * 104729 + b[0] * 1301 + b[1] * 15485863) | 0); r(); P = [a, b]; for (let amp = .17, len = Math.hypot(b[0] - a[0], b[1] - a[1]); len > 9; len /= 2, amp *= .86) P = P.flatMap((p, i) => { const n = P[i + 1]; if (!n) return [p]; const dx = n[0] - p[0], dy = n[1] - p[1], o = (r() - .5) * amp; return [p, [(p[0] + n[0]) / 2 - dy * o, (p[1] + n[1]) / 2 + dx * o]] }); rough.set(key, P) }
    return flip ? [...P].reverse() : P }
  const onRim = p => { const x = p[0] - C, y = p[1] - C; return Math.hypot(x, y) > rim(Math.atan2(y, x)) * .997 - 2.2 };
  const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c };
  const trace = (c, P) => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath() };
  const sheet = (w, h, q) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * q); c.height = Math.ceil(h * q); const m = c.getContext('2d'); m.scale(q, q); return [c, m] };

  // ---- one broken piece as three sprites: soft shadow, broken side, top
  function cut(P, inner, sx = 0, sy = 0, deep = 9) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, A = 0, cx = 0, cy = 0; P.forEach((p, i) => { const n = P[(i + 1) % P.length], z = p[0] * n[1] - n[0] * p[1]; A += z; cx += (p[0] + n[0]) * z; cy += (p[1] + n[1]) * z; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]) }); cx /= 3 * A; cy /= 3 * A;
    const m = 16, w = x1 - x0 + m * 2, h = y1 - y0 + m * 2, q = k * D, X = m - x0, Y = m - y0, o = { P, cx, cy, w, h, ox: x0 - m - cx, oy: y0 - m - cy, q, area: Math.abs(A / 2), x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, eat: null, open: 0 };
    const [top, t] = sheet(w, h, q); t.translate(X, Y); t.save(); trace(t, P); t.clip(); t.drawImage(cakeImg, sx, sy, 900, 900); t.restore(); t.globalCompositeOperation = 'source-atop'; t.lineCap = 'round';
    const turn = Math.sign(A), r = seeded(P.length * 77 + (cx * 13 | 0));      // broken edges: pale crumb where they face the sun, deep shade where they turn away
    for (let i = 0; i < P.length; i++) { if (!inner[i]) continue; const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = -((b[1] - a[1]) * SUN[0] - (b[0] - a[0]) * SUN[1]) / l * turn, j = r();
      t.strokeStyle = f > 0 ? `rgba(236,212,160,${.20 + f * .62})` : `rgba(58,36,12,${.18 - f * .50})`; t.lineWidth = 5 + j * 6; t.beginPath(); t.moveTo(...a); t.lineTo(...b); t.stroke();
      if (j < .75) { t.fillStyle = HUSK[r() * 8 | 0]; t.globalAlpha = .9; const e = r(), nx = (a[1] - b[1]) / l * -turn, ny = (b[0] - a[0]) / l * -turn, d = -2 - r() * 7; t.beginPath(); t.ellipse(a[0] + (b[0] - a[0]) * e + nx * d, a[1] + (b[1] - a[1]) * e + ny * d, 1.2 + r() * 2.6, 1 + r() * 1.6, r() * 3, 0, TAU); t.fill(); t.globalAlpha = 1 } }
    const [side, s] = sheet(w, h, q); s.translate(X, Y); for (let i = deep; i > 0; i--) { s.save(); s.translate(SUN[0] * i, SUN[1] * i); trace(s, P); s.fillStyle = i === deep ? '#3E2810' : i > deep * .55 ? '#573B18' : i > deep * .25 ? '#6B4C20' : '#80602C'; s.fill(); s.restore() }
    s.globalCompositeOperation = 'source-atop'; for (let i = 0; i < P.length; i++) { s.fillStyle = HUSK[r() * 8 | 0]; s.globalAlpha = .5; const e = r() * deep; s.fillRect(P[i][0] + SUN[0] * e, P[i][1] + SUN[1] * e, 1 + r() * 3, 1 + r() * 2) }
    o.top = top; o.side = side; o.dark = blurred(top, w, h); return o }
  function blurred(src, w, h) { const q = .25, c = document.createElement('canvas'), M = 40; c.width = (w + M * 2) * q; c.height = (h + M * 2) * q; const m = c.getContext('2d'), far = 3000; m.shadowColor = '#101A04'; m.shadowBlur = 5; m.shadowOffsetX = far; m.drawImage(src, M * q - far, M * q, w * q, h * q); return c }

  let all = false, todo = [];                              // outlines waiting to be cut: a few each frame while the cracks are still running
  const carve = n => { while (n-- > 0 && todo.length) { const src = todo.shift(); pieces.push(Object.assign(cut(...src), { src })) } };
  function shatter(x, y) {
    const n = S.phone ? 14 : 24; let lo = 5, hi = 220, pts; const ph = rnd(0, TAU), J = [...Array(400)].map(() => [rnd(-.5, .5), rnd(.80, 1.2)]);
    for (let it = 0; it < 22; it++) { const c = (lo + hi) / 2; pts = J.map(([a, b], i) => { const r = c * Math.pow(i + .35, .80) * b, t = ph + i * 2.39996 + a * .7; return [x + r * Math.cos(t), y + r * Math.sin(t)] }).filter(p => Math.hypot(p[0] - C, p[1] - C) < R0 * .90); pts.length > n ? lo = c : hi = c } pts = pts.slice(0, n);
    all = false; rough.clear(); pieces = pts.map(p => { let P = EDGE; for (const q of pts) if (q !== p) P = clip(P, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, q[0] - p[0], q[1] - p[1]); if (P.length < 3) return null; const out = [], inn = [];
      P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < .6) return; const edge = onRim(a) && onRim(b), T = edge ? [a, b] : torn(a, b); T.slice(0, -1).forEach(v => { out.push(v); inn.push(!edge) }) }); return out.length > 2 ? [out, inn] : null }).filter(Boolean); todo = pieces; pieces = [];
    cracks = [...rough.values()].map(P => ({ P, d: P.map(p => Math.hypot(p[0] - x, p[1] - y)) })); blow = [x, y] }

  // ---- bits in the air: crumbs, dust and stray lumps share one little physics
  const puff = (x, y, n, sp, o = {}) => { for (let i = 0; i < n && bits.length < 420; i++) { const a = o.a !== undefined ? o.a + rnd(-.7, .7) : rnd(0, TAU), v = sp * rnd(.25, 1); bits.push({ x: x + rnd(-1, 1) * (o.sp || 6), y: y + rnd(-1, 1) * (o.sp || 6), vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: 0, vz: rnd(60, 260) * (o.up || 1), c: chips[Math.random() * chips.length | 0], s: rnd(.45, 1.25) * (o.s || 1), r: rnd(0, TAU), vr: rnd(-14, 14), keep: o.keep !== false }) } };
  function setChips() { chips = HUSK.concat(HUSK[7], HUSK[7], HUSK[2], HUSK[3]).map((col, i) => { const [c, m] = sheet(18, 18, k * D * 1.2), n = 4 + i % 4; m.translate(9, 9); m.beginPath(); for (let j = 0; j < n; j++) { const a = (j + rnd(-.25, .25)) / n * TAU, r = rnd(4, 6.6); m.lineTo(Math.cos(a) * r, Math.sin(a) * r * .8) } m.closePath(); m.fillStyle = col; m.fill(); m.globalCompositeOperation = 'source-atop'; m.lineWidth = 2; m.strokeStyle = 'rgba(255,240,205,.55)'; m.translate(.9, 1.2); m.stroke(); m.translate(-1.8, -2.4); m.strokeStyle = 'rgba(40,24,8,.45)'; m.stroke(); return c }) }
  function setStray() { const r = seeded(9); r(); stray = [[62, 742, 25], [104, 806, 15], [846, 96, 19], [812, 52, 12], [868, 742, 17], [48, 118, 14], [822, 806, 27]].map(([x, y, s]) => { const n = 9, P = [...Array(n)].map((_, i) => { const a = i / n * TAU, q = s * (.78 + r() * .42); return [Math.cos(a) * q, Math.sin(a) * q * .8] }), u = 200 + r() * 420, v = 200 + r() * 420; const o = cut(P, P.map(() => true), -u, -v, 6); o.X = x + o.cx; o.Y = y + o.cy; o.z = o.vz = 0; return o }) }
  const hop = f => stray.forEach(o => { o.vz = rnd(.6, 1) * 330 * f; o.vr = rnd(-5, 5) * f; const a = Math.atan2(o.Y - C, o.X - C); if (Math.hypot(o.X + o.x - C, o.Y + o.y - C) < 545) { o.vx += Math.cos(a) * 60 * f; o.vy += Math.sin(a) * 60 * f } });

  // ---- meal: dabs of the drawn heap, pressed onto the still layer where the crumbs fall
  function setBrush() { const s = 84; brush.width = brush.height = s; const m = brush.getContext('2d'), r = seeded(5); r(); for (let i = 0; i < 520; i++) { const a = r() * TAU, d = Math.pow(r(), .62) * 40; m.beginPath(); m.arc(42 + Math.cos(a) * d, 42 + Math.sin(a) * d, 1.6 + r() * 4.6 * (1 - d / 46), 0, TAU); m.fill() } }
  let dabs = [];                              // collected through a frame, then pressed in one go: one canvas switch instead of dozens
  function press() { if (!dabs.length) return; const q = layer.width / 900, n = layer.width; if (dab.width !== n) dab.width = dab.height = n; dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, n, n);
    for (const [x, y, s] of dabs) { const a = rnd(0, TAU), c = Math.cos(a) * s * q, i = Math.sin(a) * s * q; dc.setTransform(c, i, -i, c, (C + (x - C) * .80) * q, (C + (y - C) * .80) * q); dc.drawImage(brush, -42, -42) }
    dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'source-in'; dc.drawImage(mealImg, 0, 0, n, n); L.setTransform(1, 0, 0, 1, 0, 0); L.drawImage(dab, 0, 0); dabs = [] }
  function crumble(o, x, y, wait = 0) { if (o.eat) return; const pts = [], st = 27; let b = [1e9, 1e9, -1e9, -1e9]; o.P.forEach(p => { b = [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])] });
    for (let i = b[0] - 8; i < b[2] + 14; i += st) for (let j = b[1] - 8; j < b[3] + 14; j += st) { const X = i + rnd(-9, 9), Y = j + rnd(-9, 9); if (inside(o.P, X, Y) || o.P.some(p => Math.hypot(p[0] - X, p[1] - Y) < 14)) pts.push([X, Y, 0]) }
    pts.forEach(p => p[2] = Math.hypot(p[0] + o.x - x, p[1] + o.y - y) + rnd(0, 26)); pts.sort((a, c) => a[2] - c[2]); o.eat = { pts, i: 0, t: -wait, n: pts.length, T: clamp(.22 + pts.length * .007, .25, .55) }; o.drop = 0; busy = 1 }
  function eating(o, dt) { const e = o.eat; e.t += dt; if (e.t < 0) return; const to = Math.min(e.n, Math.ceil(clamp(e.t / e.T) * e.n)), t = o.top.getContext('2d'), s = o.side.getContext('2d'), per = (S.phone ? 150 : 300) / (S.phone ? 14 : 24);
    if (e.i >= to) return; const now = e.pts.slice(e.i, to), m = o.dark.getContext('2d'), kd = o.q; e.i = to;
    for (const c of [t, s]) { c.globalCompositeOperation = 'destination-out'; for (const [x, y] of now) { const a = rnd(0, TAU), u = Math.cos(a) * kd, v = Math.sin(a) * kd; c.setTransform(u, v, -v, u, (x - o.cx - o.ox) * kd, (y - o.cy - o.oy) * kd); c.drawImage(brush, -40, -40, 80, 80); c.drawImage(brush, -30, -30, 60, 60) } }
    m.setTransform(.25, 0, 0, .25, 0, 0); m.globalCompositeOperation = 'destination-out'; for (const [x, y] of now) { m.drawImage(brush, x - o.cx - o.ox - 6, y - o.cy - o.oy - 6, 92, 92); m.drawImage(brush, x - o.cx - o.ox - 2, y - o.cy - o.oy - 2, 84, 84) }
    for (const [x, y] of now) { const X = x + o.x, Y = y + o.y; dabs.push([X, Y, rnd(.85, 1.25)]); if (Math.random() < per / e.n) puff(X, Y, 1, 200, { a: Math.atan2(Y - blow[1], X - blow[0]), sp: 10 }) }
    if (e.i >= e.n) o.gone = true }

  // ---- the story: whole, broken, meal. goal is what was asked for; tell() walks there one step at a time
  function resize() { const w = box.clientWidth; if (!w) return; W = w * 1.28; D = Math.min(devicePixelRatio || 1, S.phone ? 2 : 1.75); cv.width = cv.height = Math.round(W * D); const was = k * D; k = w / 900 * 1.05; pad = (W - 900 * k) / 2; busy = 1;
    if (cakeImg && Math.abs(was - k * D) > .002) { const keep = document.createElement('canvas'); keep.width = layer.width; keep.height = layer.height; if (layer.width) keep.getContext('2d').drawImage(layer, 0, 0); layer.width = layer.height = Math.round(900 * k * D); if (keep.width) L.drawImage(keep, 0, 0, layer.width, layer.height); whole = cut(EDGE, EDGE.map(() => false)); setChips(); setStray(); pieces = pieces.map(p => { if (p.eat) return p; const { src, x, y, r, open } = p; return Object.assign(cut(...src), { src, x, y, r, open }) });   // the same pieces, cut again at the new size
    } }
  const land = () => { state = 'air'; fall = 0; old = 1; busy = 1 };
  function hit(x, y) { shatter(x, y); state = 'crack'; clock = 0; busy = 1; puff(x, y, 10, 210, { up: .8 }) }
  function part() { state = 'pieces'; clock = 0; for (const p of pieces) { const dx = p.cx - blow[0], dy = p.cy - blow[1], d = Math.hypot(dx, dy) || 1, go = 13 + 38 * Math.min(1.5, d / R0) + rnd(-3, 5); p.vx = dx / d * go * 6.5; p.vy = dy / d * go * 6.5; p.vr = rnd(-.55, .55); p.open = 1 } hop(.45); puff(blow[0], blow[1], S.phone ? 12 : 22, 420, { sp: 24 }) }
  const crumbleAll = () => { all = true; const [x, y] = pieces.length ? blow : [C, C]; for (const p of pieces) crumble(p, x, y, Math.hypot(p.cx - x, p.cy - y) / 900 + rnd(0, .08)) };
  function tell(dt) { clock = held >= 0 ? Math.min(clock + dt, Math.max(clock, held)) : clock + dt;
    if (state === 'crack' && goal === 'Cake' && held < 0) { carve(99); land() }
    else if (state === 'whole' && goal !== 'Cake') hit(...(blow[2] ? blow : [C - 60 + rnd(-60, 60), C - 40 + rnd(-60, 60)]));
    else if (state === 'pieces' && goal === 'Meal' && clock > .42 && pieces.some(p => !p.eat)) crumbleAll();
    else if ((state === 'pieces' && goal === 'Cake' && !pieces.some(p => p.eat)) || (state === 'meal' && goal !== 'Meal' && clock > .1)) land() }
  const ask = (v, tapped) => { goal = v; touched = true; held = -1; busy = 1; const r = radios.find(r => r.value === v); if (tapped && r && !r.checked) { r.checked = true; say(v) } };

  function step(dt) { let E = 0;
    if (state === 'air') { E = 9; fall += dt / .50; if (fall >= 1) { state = 'whole'; clock = 0; fall = null; settle.y = 0; settle.v = 210; pieces = []; rest = []; hop(1); const n = S.phone ? 22 : 40; for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.1, .1), r = rim(a); puff(C + Math.cos(a) * r, C + Math.sin(a) * r, 1, 330, { a, keep: false, s: .8 }) } } }
    settle.v += (-settle.y * 520 - settle.v * 19) * dt; settle.y += settle.v * dt; E += Math.abs(settle.v) * .04;
    if (state === 'crack') { if (held < 0 || clock < held) E = 9; if (clock > .30) { carve(99); part() } }
    if (old && state !== 'air') { old = Math.max(0, old - dt * 5); E = 9; if (!old) { L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(0, 0, layer.width, layer.height) } }
    for (const p of pieces) { const f = Math.exp(-6.5 * dt); p.vx *= f; p.vy *= f; p.vr *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; E += Math.hypot(p.vx, p.vy) * .02; if (p.eat && !p.gone) { E = 9; eating(p, dt) } }
    if (state === 'pieces' && pieces.length) { pieces = pieces.filter(p => !p.gone); const left = pieces.filter(p => !p.eat).length; if (goal === 'Pieces' && !all && left <= (S.phone ? 4 : 7)) { ask('Meal', true); crumbleAll() } if (!pieces.length) { state = 'meal'; clock = 0; done = 0 } }
    if (state === 'meal' && done < 1) { done = Math.min(1, done + dt * 2.2); E = 9 }
    if (state !== 'none' && state !== 'air' && out < 1) { out = Math.min(1, out + dt * 2.6); E = 9 }
    for (const o of stray) { if (o.z > 0 || o.vz > 0) { o.vz -= 1500 * dt; o.z += o.vz * dt; if (o.z <= 0) { o.z = 0; o.vz = o.vz < -120 ? -o.vz * .28 : 0; o.vr *= .5 } o.r += o.vr * dt; o.x += o.vx * dt; o.y += o.vy * dt; E = 9 } else { o.vx = o.vy = 0 } }
    for (let i = bits.length; i--;) { const b = bits[i]; E = 9; b.vz -= 1300 * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz = b.vz < -90 ? -b.vz * .3 : 0; b.vx *= .55; b.vy *= .55; b.vr *= .4 } b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
      if (!b.z && !b.vz) { const f = Math.exp(-14 * dt); b.vx *= f; b.vy *= f; if (Math.hypot(b.vx, b.vy) < 9) { bits.splice(i, 1); if (state !== 'air') { rest.push(b); if (rest.length > 260) rest.shift() } } } }
    return E }
  let rest = [], out = 0;                     // out: how far the lumps have rolled out from under the landed cake

  const mat = (x, y, r, s = 1) => { const c = Math.cos(r) * s * k * D, n = Math.sin(r) * s * k * D; g.setTransform(c, n, -n, c, (pad + x * k) * D, (pad + y * k) * D) };
  const dark = (o, x, y, r, d, a, s = 1) => { g.globalAlpha = a; mat(x + SUN[0] * d, y + SUN[1] * d, r, s); g.drawImage(o.dark, o.ox - 40, o.oy - 40, o.w + 80, o.h + 80); g.globalAlpha = 1 };
  const chip = b => { const q = 18 * b.s; g.globalAlpha = .34; mat(b.x + SUN[0] * (2 + b.z * .5), b.y + SUN[1] * (2 + b.z * .5), 0); g.fillStyle = '#2A1C08'; g.beginPath(); g.ellipse(0, 0, 4.6 * b.s, 3.4 * b.s, b.r, 0, TAU); g.fill(); g.globalAlpha = 1; mat(b.x, b.y - b.z * .35, b.r, 1 + b.z * .004); g.drawImage(b.c, -q / 2, -q / 2, q, q) };
  function draw() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    const flat = (im, a) => { if (a <= 0) return; g.globalAlpha = a; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(im, pad * D, pad * D, 900 * k * D, 900 * k * D); g.globalAlpha = 1 };
    if (old || state !== 'whole') flat(layer, state === 'air' ? 1 : old || 1); if (state === 'meal' || (old && done)) flat(mealImg, state === 'air' ? done : old ? old : done * done * (3 - 2 * done));
    if (out > 0) for (const o of stray) { const z = o.z, u = 1 - (1 - out) ** 3, X = lerp(C + (o.X - C) * .72, o.X, u) + o.x, Y = lerp(C + (o.Y - C) * .72, o.Y, u) + o.y, r = o.r - (1 - u) * 4; dark(o, X, Y, r, 6 + z * .5, .42 - Math.min(.2, z * .003)); mat(X, Y - z * .4, r, 1 + z * .0035); g.drawImage(o.side, o.ox, o.oy, o.w, o.h); g.drawImage(o.top, o.ox, o.oy, o.w, o.h) }
    rest.forEach(chip);
    if (state === 'pieces' || (state === 'air' && pieces.length)) { for (const p of pieces) { const a = p.eat ? (1 - clamp(p.eat.i / p.eat.n)) ** .5 : 1; dark(p, p.cx + p.x, p.cy + p.y, p.r, 18, .30 * a); dark(p, p.cx + p.x, p.cy + p.y, p.r, 8, .30 * a) } for (const y of ['side', 'top']) for (const p of pieces) { mat(p.cx + p.x, p.cy + p.y, p.r); g.drawImage(p[y], p.ox, p.oy, p.w, p.h) } }
    if (state === 'air') { const z = 1 - fall * fall, s = 1 + z * .26, o = whole; dark(o, C, C, z * .22, 20 + z * 84, .12 + .24 * (1 - z), 1 + z * .06); g.globalAlpha = clamp(fall * 7); mat(C, C - z * 24, z * .22, s); g.drawImage(o.top, o.ox, o.oy, o.w, o.h); g.globalAlpha = 1 }
    if (state === 'whole' || state === 'crack') { const o = whole, y = settle.y, s = 1 - Math.abs(y) * .0016; dark(o, C, C, 0, 20 - y, .34); dark(o, C, C, 0, 8 - y * .4, .34); mat(C, C + y, 0, s); g.drawImage(o.top, o.ox, o.oy, o.w, o.h);
      if (state === 'crack') { const front = 940 * Math.pow(clamp(clock / .24), .8); g.lineCap = g.lineJoin = 'round'; mat(0, 0, 0); for (const pass of [0, 1]) { g.beginPath(); for (const c of cracks) { let pen = false; c.P.forEach((p, i) => { if (c.d[i] < front) { pen ? g.lineTo(p[0] + pass * -1.6, p[1] + pass * -2.2) : g.moveTo(p[0] + pass * -1.6, p[1] + pass * -2.2); pen = true } else pen = false }) } g.strokeStyle = pass ? '#3A240C' : 'rgba(240,218,170,.8)'; g.lineWidth = pass ? 2 + clamp(clock / .3) * 2.6 : 3.4; g.stroke() } } }
    bits.forEach(chip) }

  // ---- hands
  const at = e => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) - pad) / k, ((e.clientY - r.top) - pad) / k] };
  function poke(x, y, first) { if (first && !['none', 'air', 'whole'].includes(state) && Math.hypot(x - C, y - C) < R0) touched = true;
    if (state === 'air' && first) { if (Math.hypot(x - C, y - C) < R0) { blow = [x, y, 1]; ask('Pieces', true) } }   // it breaks there as soon as it has landed
    else if (state === 'whole' && first) { if (Math.hypot(x - C, y - C) > R0) return; blow = [x, y, 1]; ask('Pieces', true); hit(x, y) }
    else if (state === 'crack' && held >= 0 && first) { if (Math.hypot(x - C, y - C) > R0) return; ask('Pieces', true); puff(x, y, 10, 210, { up: .8 }) }   // a tap finishes what the scroll began
    else if (state === 'pieces' && clock > .16) { const local = p => { const c = Math.cos(-p.r), s = Math.sin(-p.r), X = x - p.cx - p.x, Y = y - p.cy - p.y; return [p.cx + X * c - Y * s, p.cy + X * s + Y * c] }, live = pieces.filter(p => !p.eat);
      const p = live.find(p => inside(p.P, ...local(p))) || (first && live.find(p => { const [X, Y] = local(p); return p.P.some(v => Math.hypot(v[0] - X, v[1] - Y) < 26) })); if (p) { crumble(p, x, y); touched = true; for (const o of pieces) if (o !== p) { const dx = o.cx + o.x - x, dy = o.cy + o.y - y, d = Math.hypot(dx, dy); o.vx += dx / d * 900 / (20 + d); o.vy += dy / d * 900 / (20 + d); o.vr += rnd(-.1, .1) } } }
    else if (state === 'meal' && Math.hypot(x - C, y - C) < 380) puff(x, y, first ? 12 : 2, 190, { sp: 14, s: .9 });
    busy = 1 }
  // a mouse acts on the press. A finger may only be passing by to scroll, so it acts when it lifts without having moved, or once it moves clearly sideways
  let down = null, from = null; const stop = () => { down = from = null };
  box.addEventListener('pointerdown', e => { if (e.button || !ready || down !== null) return; down = e.pointerId; if (e.pointerType === 'touch') from = [e.clientX, e.clientY, at(e)]; else poke(...at(e), true) });
  box.addEventListener('pointermove', e => { if (down !== e.pointerId) return; if (from) { const dx = Math.abs(e.clientX - from[0]), dy = Math.abs(e.clientY - from[1]); if (dx < 12 || dx < dy * 1.5) return; poke(...from[2], true); from = null } poke(...at(e), false) });
  box.addEventListener('pointerup', e => { if (down === e.pointerId && from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 16) poke(...at(e), true); if (down === e.pointerId) stop() });
  for (const n of ['pointercancel', 'pointerleave']) box.addEventListener(n, e => { if (down === e.pointerId) stop() });
  picks(v => { blow = [blow[0], blow[1]]; ask(v) });

  // ---- scrolling: it lands as it arrives. If nobody touches it, cracks spread as it nears the middle of the screen (CRACK), it comes apart there (SNAP)
  // and crumbles as it leaves (CRUMBLE), just before the crumbs fall onto the scale. Cracks never heal; the cake is whole again once it is out of sight.
  const CRACK = .62, SNAP = .46, CRUMBLE = .07, show = v => { goal = v; radios.forEach(r => r.checked = r.value === v) };
  function scroll() { const r = box.getBoundingClientRect(), q = (r.top + r.height / 2) / innerHeight; if (state === 'none' && r.top + r.height * .25 < innerHeight && r.bottom > 0) { land(); old = 0; out = 0 }
    if (touched) return;
    if (state === 'whole' && goal === 'Cake' && q < CRACK && q > CRUMBLE && clock > .25) { hit(C + 70 + rnd(-40, 40), C - 60 + rnd(-40, 40)); held = 0 }
    if (state === 'crack' && held >= 0) { held = Math.max(held, clamp((CRACK - q) / (CRACK - SNAP)) * .235); if (q < SNAP) { held = -1; show('Pieces') } }
    if (state === 'pieces' && goal === 'Pieces' && q < CRUMBLE) { show('Meal'); busy = 1 } }
  // out of sight: a new whole cake for the next time. Not in scroll(), because ticks stop as soon as the cake has left the screen
  const renew = () => { held = -1; goal = 'Cake'; pieces = []; todo = []; rest = []; bits = []; dabs = []; done = old = 0; fall = null; settle = { y: 0, v: 0 }; L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(0, 0, layer.width, layer.height);
    state = 'whole'; clock = 1; busy = 1; radios.forEach(r => r.checked = r.value === 'Cake'); draw() };
  new IntersectionObserver(e => { if (!e[e.length - 1].isIntersecting && ready && !touched && (goal !== 'Cake' || state === 'crack')) renew() }, { rootMargin: '15% 0px' }).observe(box);
  const get = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `gl/${n}.webp` });
  new IntersectionObserver((e, o) => { if (!e.some(x => x.isIntersecting)) return; o.disconnect(); Promise.all([get('cake'), get('meal')]).then(([a, b]) => { cakeImg = a; mealImg = b; box.classList.add('on'); setBrush(); k = 0; resize(); goal = radios.find(r => r.checked)?.value || 'Cake'; if (theirs(goal)) { touched = true; said = goal } ready = true; new ResizeObserver(resize).observe(box) }).catch(() => {}) }, { rootMargin: '150% 0px' }).observe(box);
  S.tick(box, dt => { if (!ready) return; scroll(); carve(2); if (!busy && goal === ({ whole: 'Cake', pieces: 'Pieces', meal: 'Meal' })[state]) return; if (held >= 0 && state === 'crack' && clock >= held && !bits.length && !busy) return; if (state !== 'none') tell(dt); let e = 0; const n = Math.max(1, Math.ceil(dt / .012)); for (let i = 0; i < n; i++) e = Math.max(e, step(dt / n)); press(); draw(); busy = e > .06 ? 1 : 0 });
})();

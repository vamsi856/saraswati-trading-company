/* The slice that comes along (home page). One dried slice hangs on the rim of the scale's pan, tips off as the scale leaves, falls beside the
   form (on a phone down the narrow margin at its right edge, turned edge-on, and it tumbles wherever there is room), knocks on the corner of
   the question list, lands on a few of its rows and comes down in the last scene, exactly where one of the eight loose slices lies. From there
   on it is that slice: table.js draws it, this one is gone.
   Everything is a function of the scroll (q), so it runs both ways. The path is a list of pieces {a, b, f(t, q)} in scroll px, built from where
   things stand; it is built again whenever something moves (an answer opens, the slip grows, the window changes).
   While the slice is on its way its place in the last scene is covered with a patch of the table, so there is never a double.
   Still page (no 3D): the same way, and it stays lying on the last question. Reduced motion or no script: nothing here exists. */
(() => {
  const S = window.Stage, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('.home #main'), order = $('#order'), scale = $('#scale-box'), form = $('.w-form', order || document), list = $('.home .faq'), lay = $('#contact.lay'), stage = $('#lay-stage'), slot = $('#lay-slot'); if (!S || S.reduced || !main || !order || !scale || !form || !list || !lay || !stage || !slot) return;
  const { clamp, lerp, map } = S, ease = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) * (1 - t), RAD = Math.PI / 180, rows = $$('details', list), one = v => v.toFixed(2);
  // slice 4 of the atlas: picture 394 x 116, the slice in it 362 long. In the last scene it is number 7 (makeLay in table.js: HOME, rest)
  const CW = 394 / 361.8, CH = 116 / 361.8, ME = 7, L0 = 297 / 450, TILT = Math.sin(ME * 7.3) * .5, LEAN = [-9, 12, -7, 10], SWAY = [.22, .85, .3, .7];

  const box = document.createElement('div'); box.className = 'along'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<i></i><i></i><i></i>'; const [shadow, body, dark] = box.children;
  const patch = document.createElement('div'); patch.className = 'along-patch'; patch.setAttribute('aria-hidden', 'true'); patch.hidden = box.hidden = true;
  let there = false, dirty = true; // there: the picture is in
  const near = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; near.disconnect(); const i = new Image(); i.src = 'gl/along-slice.webp'; i.decode().then(() => { main.append(box); stage.append(patch); there = dirty = true }, () => {}) }, { rootMargin: '150% 0px' }); near.observe(order); near.observe(lay);

  /* ---------- where things stand, in px of #main ---------- */
  let G = null, path = [], V = innerHeight, W = 0, end = 0, T = null, fixed = null; // fixed: where the visitor left that slice, when it is not its usual place
  const pos = e => { let x = 0, y = 0, n = e; while (n && n !== main) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent } return { x, y, w: e.offsetWidth, h: e.offsetHeight } }; // transforms do not count: a row that is pressed stands where it stands
  const lines = (els, m) => els.flatMap(e => { if (e.matches('input,select,textarea,.btn,.slip')) { const r = e.getBoundingClientRect(); return r.width ? [[r.left - m.left, r.top - m.top, r.right - m.left, r.bottom - m.top]] : [] } const c = document.createRange(); c.selectNodeContents(e); const w = e.getBoundingClientRect().right; return [...c.getClientRects()].filter(r => r.width > 1 && r.left < w).map(r => [r.left - m.left, r.top - m.top + r.height * .16, Math.min(r.right, w) - m.left, r.bottom - m.top - r.height * .16]) }); // a line of words without the air above and below its letters
  const thick = r => Math.sqrt(.25 + .75 * Math.cos(r) ** 2); // how broad it looks when it has turned round its long axis: never thinner than half
  const reach = (a, s, r = 0) => { const c = Math.abs(Math.cos(a * RAD)), d = Math.abs(Math.sin(a * RAD)), h = .115 * thick(r); return [G.l * s * (.5 * c + h * d), G.l * s * (.5 * d + h * c)] }; // half the room the slice takes, across and down
  const keep = p => { p.x = Math.min(p.x, G.w - 3 - reach(p.a, p.s, p.roll)[0]); return p }; // never over the edge of the screen

  function place() { // the last place of the slice: number 7 of the loose eight. The still page has none
    const b = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } }, st = b(stage), sl = b(slot), w = sl.w, h = sl.h, r = Math.min(w * (S.phone ? .37 : .345), h * (S.phone ? .37 : .345), 232);
    G.l = L0 * r; G.lay = b(lay).y - main.getBoundingClientRect().top; if (!S.live) { T = null; if (S.phone) G.l = Math.min(G.l, w * .19); return }
    const t = .5 * Math.PI / 4, sx = Math.sin(t), sy = -Math.cos(t), rx = Math.min(w / 2 - r * .16, r * 1.62), ry = Math.min(h / 2 - r * .12, r * 1.4);
    T = fixed ? { ...fixed } : { x: sl.x - st.x + w / 2 + rx * sx ** .75, y: sl.y - st.y + h / 2 - ry * (-sy) ** .75, a: (Math.atan2(sy, sx) + Math.PI / 2 + TILT) / RAD } }

  function measure() {
    const m = main.getBoundingClientRect(), old = G, w = m.width; if (!w) return; if (Math.abs(w - W) > 1 || Math.abs(innerHeight - V) > 120) { V = innerHeight; W = w; fixed = null; shift = 0; was = null }
    G = { off: m.top + scrollY, rows: rows.map(e => { const p = pos(e), s = $('summary', e); return { ...p, c: p.y + s.offsetHeight / 2, sh: s.offsetHeight, end: Math.max(0, ...lines([s], m).map(o => o[2])) } }), form: pos(form) };
    place();
    // the pan: from the drawing's own numbers, so a pan that hangs lower or the phone's strip does not matter
    const svg = $('.scale-svg', scale), k = svg && !scale.matches('.strip,.line') ? svg.getScreenCTM() : null, home = pos(scale);
    if (k && k.a) { const f = k.a, b = scale.getBoundingClientRect(), lab = $('.scale-total', scale)?.getBoundingClientRect(), cs = getComputedStyle(scale), stuck = cs.position === 'sticky', y0 = scaleTop(); G.pan = { f, x: k.e + 588 * f - m.left, y: k.f + 246 * f - b.top + y0, top: y0, stick: stuck ? parseFloat(cs.top) || 0 : null, slack: stuck ? Math.max(0, G.form.y + G.form.h - y0 - home.h) : 0, right: home.x + home.w, low: lab ? lab.top - b.top + y0 : 1e6, words: Math.max(home.x + home.w * .5, (lab?.right ?? 0) - m.left) } } else G.pan = old?.pan && Math.abs(old.w - w) < 1 ? old.pan : null;
    G.w = w; G.cols = G.pan ? G.pan.right < G.form.x : innerWidth > 800;
    const sums = rows.map(e => $('summary', e)); G.words = lines([...$$('.w-form :is(h2,.lead,label,.note,.small),.w-form :is(input,select,textarea,.btn,.slip)', order), ...$$('.sec.split h2'), ...sums, ...rows.filter(e => e.open).map(e => $('p', e)), ...$$('.words>*,.hint', lay)].filter(Boolean), m);
    const at = where(), now = performance.now(); quick = now - latest < 140 && old && old.w === w && !!old.pan === !!G.pan; clearTimeout(later); if (quick) later = setTimeout(measure, 150); build(); latest = now; quick = false; if (at) { const g = path[at.i]; shift = lerp(g.a, g.b, at.t) - S.y; hold() } dirty = true; if (at) frame(0, -1); // before this frame is shown: an answer that opens must not leave it a step behind
  }
  const scaleTop = () => pos(form).y - (S.phone ? scale.offsetHeight : 0); // where the scale stands before it sticks
  const load = () => (scale.scaleState?.p || 0) * G.pan.f; // how far the goods press the pan down just now
  const rim = (q, empty) => { const p = G.pan, s = empty ? null : scale.scaleState; let y = p.y + (s ? load() : 0); if (p.stick !== null) y += clamp(q - G.off + p.stick - p.top, 0, p.slack); return { x: p.x, y, jolt: s ? clamp(s.pv * .035, -7, 7) : 0 } };

  /* ---------- the path ---------- */
  function onRim(t, q, empty) { // 0 lies across the rim, 1 is about to let go. It turns round the rim, and slides out as it does
    const r = rim(q, empty), e = t * t, a = lerp(15, 68, e) + r.jolt * (1 - t), s = .7, d = G.l * s * lerp(.10, .40, t ** 1.6), n = G.l * s * .10;
    return { x: r.x + Math.cos(a * RAD) * d + Math.sin(a * RAD) * n, y: r.y + Math.sin(a * RAD) * d - Math.cos(a * RAD) * n, a, s, z: 0, roll: 0, sh: .5 } }
  const way = (t, u) => u < 0 ? 1 - (1 - t) ** -u : t ** u; // sideways: more at once (u < 0) or more towards the end
  const drop = (D, u) => { const b = 8 * D + 16 * u; return (b + Math.sqrt(b * b - 64 * D * D)) / 32 }; // how high the arc must be so that it rises u px before it falls D px

  function build() {
    const R = G.rows, n = R.length, P = [], add = (a, b, f, o) => { P.push({ a, b, f, ...o }); return P[P.length - 1] }, edge = R[0].x + R[0].w, Z = S.phone ? .85 : .95, flat = a => { a %= 180; return a > 90 ? a - 180 : a <= -90 ? a + 180 : a };
    // it lands on the first row, on the last, and on the one with the most room between them: few hops, long enough to be read at a normal scroll
    const K = [0], hops = Math.max(1, Math.round((n - 1) / 2.5)); for (let k = 1; k < hops; k++) { const u = k * (n - 1) / hops, a = Math.floor(u), b = Math.ceil(u); K.push(R[b].end < R[a].end ? b : a) } if (n > 1) K.push(n - 1);
    // how it lies there: flat where there is room beside the words, steeper where there is little, and upright at the edge of the last row if its answer is open, to slide down beside it
    const lie = K.map((i, k) => { const r = R[i]; let best; for (const st of i === n - 1 && r.h - r.sh > 8 ? [88] : [0, 22, 38, 54, 68, 82]) { const a = st || LEAN[k % 4], [ex, ey] = reach(a, Z), tr = Math.max(r.x, ...G.words.filter(o => o[1] < r.c + ey + 2 && o[3] > r.c - ey - 2 && o[0] >= r.x - 2).map(o => o[2])), lo = tr + 12 + ex, hi = edge + (st > 40 || S.phone ? Math.min(13, G.w - edge - 5) : -14) - ex; best = { a, x: lo > hi ? hi : G.cols ? lo + Math.min(hi - lo, 250) * SWAY[k % 4] : hi - (i === n - 1 ? 0 : Math.min(hi - lo, 60) * (1 - SWAY[k % 4])) }; if (lo <= hi) break } return best }), last = lie[K.length - 1];
    const hopIn = V * .15, L1 = G.off + R[0].c - V * .47, land = K.map(i => L1 + R[i].c - R[0].c), stay = K.map((i, k) => Math.min(60, .34 * (k < K.length - 1 ? R[K[k + 1]].c - R[i].c : R[i].sh * 1.2))); let turn = lie[0].a;
    corner = null; go = null;
    if (G.pan) {
      const p = G.pan, q0 = Math.min(G.off + p.y - V * (G.cols ? .25 : .34), L1 - hopIn - V * .5), q1 = q0 + V * .085, dq = .06 * (q1 - q0), A = onRim(1, q1, 1), B = onRim(.94, q1 - dq, 1), v = { x: (A.x - B.x) / dq, y: (A.y - B.y) / dq, a: (A.a - B.a) / dq }, q2 = L1 - hopIn, D = q2 - q1, c = R[0], low = G.form.y + G.form.h; go = q1; corner = q2;
      add(-1e7, q0, (t, q) => onRim(0, q), { rim: 1 }); add(q0, q1, (t, q) => onRim(t, q), { rim: 1 }); let up, X, Y, f;
      if (G.cols) { // down the gap between scale and form, once round its long axis, onto the left corner of the first row
        const wide = G.form.x - 14 - p.words > G.l * Z + 16, side = G.form.x - 14; up = wide ? 262 : 80; X = c.x + 6; Y = c.y - reach(up, Z)[1] + 3; turn += wide ? 360 : 180; const vX = v.x * D, vY = Math.min(v.y * D, .5 * (Y - A.y));
        f = t => { const a = wide ? A.a + (up - A.a) * (.35 * t + .65 * ease(t)) : A.a + (up - A.a) * ease(t) + 15 * Math.sin(t * 7.2) * (1 - t) * Math.min(1, t * 5), y = A.y + vY * t + (Y - A.y - vY) * t * t, s = lerp(A.s, Z, t), r = reach(a, s); let x = A.x + vX * Math.min(t, .12) + (X - A.x - vX * .12) * ease(t); x = Math.max(x, lerp(A.x, p.words + 8 + r[0], clamp((y + r[1] - A.y) / (p.low - A.y - 10)))); x = Math.min(x, side - r[0] + Math.max(0, y - r[1] - low) * 1.4); return { x, y, a, s, z: 34 * Math.sin(Math.PI * clamp(t * 1.1)) * (1 - t * .2), roll: wide ? .9 * Math.sin(Math.PI * t) : Math.PI * 2 * ease(clamp(t * 1.04)), sh: lerp(.5, 1, clamp(t * 3)) } };
      } else { const [w, l] = reach(90, Z); Y = c.y - l + 3; X = clamp(Math.max(0, ...G.words.filter(o => o[1] < Y + l && o[3] > Y - l - 90).map(o => o[2])) + 5 + w, edge - 9, edge + 6); const s = chute(A, v, D, X, Y, Z); f = s.f; up = s.up; turn = up - 90 + flat(turn) } // down the margin of the phone, onto the right corner
      add(q1, q2, t => { const o = f(t); o.y += load() * (1 - ease(clamp(t * (G.cols ? 3 : 8)))); return o }, { load: 1 }); // it lets go of the pan where the pan is, however much lies on it
      const x1 = lie[0].x, D2 = R[0].c - Y, h = drop(D2, G.cols ? Math.min(74, Y - low - reach(40, Z)[1] - 8) : 26), a1 = turn;
      const topple = (u, v, w) => t => ({ x: lerp(X, x1, way(t, v)), y: Y + D2 * t - 4 * h * w * t * (1 - t), a: lerp(up, a1, t ** u), s: Z, z: 46 * 4 * t * (1 - t), roll: Math.sin(Math.PI * t) * .8, sh: 1 }), T0 = []; for (const w of [1, .6, .25]) for (const u of [1, 1.5, 2.2, 3]) for (const v of [1, -1.6, 1.8]) T0.push([topple(u, v, w)]);
      const r = clear('corner', T0, Y - 40, R[0].c); add(q2, L1, r[0]);
    }
    hits = []; K.forEach((i, k) => { // stands on row i, then hops to the next one
      const r = R[i], a0 = land[k], end_ = k === K.length - 1, b0 = end_ && !T ? 1e7 : a0 + stay[k], X = lie[k].x, A = turn, d = k % 2 ? -1 : 1, bounce = S.phone ? 6 : 9; hits.push({ i, a: a0, b: b0 });
      add(!k && !G.pan ? -1e7 : a0, b0, (t, q) => { const w = clamp((q - a0) / stay[k]), u = clamp(w / .5), z = bounce * 4 * u * (1 - u); return { x: X, y: r.c + press(i, Math.max(q, a0 + (G.pan ? 0 : 20))) - z, a: A + d * 6 * Math.exp(-4 * w) * Math.sin(w * 7), s: Z, z, roll: 0, sh: 1 } }, { row: i });
      if (end_) return; const j = R[K[k + 1]], x1 = lie[k + 1].x, D = j.c - r.c, to = flat(lie[k + 1].a), y = (h, t) => r.c + 2 * (1 - t) + D * t - 4 * h * t * (1 - t), tries = [], near = to + 180 * Math.round((A - to) / 180);
      // over the words between in one arc, with little turn
      const arc = (rise, u) => { const h = drop(D, rise); return [t => ({ x: lerp(X, x1, way(t, u)), y: y(h, t), a: lerp(A, near, ease(t)) + d * 8 * Math.sin(Math.PI * t), s: Z, z: 52 * 4 * t * (1 - t), roll: -d * .8 * Math.sin(Math.PI * t), sh: 1 }), near] };
      for (const u of [1, -1.7, 1.7, -2.4, 2.4]) tries.push(arc(S.phone ? 30 : 46, u), arc(S.phone ? 16 : 24, u));
      // no room for that: it tips up, drops past the words upright and falls flat again
      const lo = Math.max(r.x, ...G.words.filter(o => o[1] > r.c + 12 && o[3] < j.c - 12 && o[0] >= r.x - 2).map(o => o[2])), xm = Math.min(lo + 9 + reach(90, Z)[0], G.w - 4 - reach(90, Z)[0]);
      const tip = (to, x1) => { for (const rise of [30, 14]) for (const b of [.72, .8, .88, .93, .64]) for (const a of [.45, .34, .25, .55]) for (const w of [1, -1]) { const h = drop(D, rise), up = 90 + 180 * (w > 0 ? Math.ceil((A - 81) / 180) : Math.floor((A - 99) / 180)), end = to + 180 * (w > 0 ? Math.ceil((up - to) / 180) : Math.floor((up - to) / 180));
        tries.push([t => { const e = ease(clamp(t / a)), g = ease(clamp((t - b) / (1 - b))); return { x: X + (xm - X) * e + (x1 - xm) * g, y: y(h, t), a: A + (up - A) * e + (end - up) * g, s: Z, z: 34 * 4 * t * (1 - t), roll: 0, sh: 1 } }, end, to, x1]) } };
      tip(to, x1); const up_ = quick && chosen['up' + k]; let c = up_ ? { m: 1 } : clear('hop' + k, tries, r.c - 40, j.c); if (!quick) chosen['up' + k] = false; if (c.m) { const w = edge + Math.min(13, G.w - edge - 5) - reach(82, Z)[0]; tries.length = 0; tip(82, w); const c2 = clear('tip' + k, tries, r.c - 40, j.c); if (c2.m < c.m) { chosen['up' + k] = true; c = c2; lie[k + 1].x = w; lie[k + 1].a = 82 } } // an open answer reaches to the very edge above that row: it stays upright there
      turn = c[1]; add(b0, land[k + 1], c[0]) });
    path = P; lastAngle = turn; if (!T) { end = land[K.length - 1] + stay[K.length - 1]; return }
    // off the last row, down onto the table, a short skid, and there it lies. If the last answer is open, it slides down beside its words
    const z = R[n - 1], ans = z.h - z.sh > 8 ? G.words.filter(o => o[1] > z.y + z.sh - 6 && o[3] < z.y + z.h + 4 && o[0] >= z.x - 2) : [], q3 = hits[K.length - 1].b, q4 = q3 + V * .05 + (ans.length ? (z.h - z.sh) * .7 : 0), X = last.x, A = turn, tx = T.x, ty = G.lay + T.y, dir = tx < X ? -1 : 1, slip = { x: X + (G.cols ? dir * G.l * .12 : 0), y: z.y + z.h + 2, a: A + dir * 16 };
    hits[K.length - 1].b = q4; // it presses the row until it has slid off
    if (ans.length) { const [ex, ey] = reach(88, Z); slip.y += ey * .9; slip.x = Math.max(X, Math.min(Math.max(...ans.map(o => o[2])) + 10 + ex, edge + Math.min(13, G.w - edge - 5) - ex)); slip.a = A + ((88 - A) % 180 + 270) % 180 - 90 }
    end = Math.min(Math.max(q4 + V * .2, G.off + ty - V * .5), G.off + G.lay - 8);
    let aT = T.a; while ((aT - slip.a) * dir < (ans.length ? 30 : 70)) aT += 360 * dir; while ((aT - slip.a) * dir > (S.phone ? 200 : 430)) aT -= 360 * dir; // a short drop is no time for a full turn
    add(q3, q4, t => { const e = t * t, k = ans.length ? out(clamp(t * 3)) : e; return { x: lerp(X, slip.x, k), y: lerp(z.c + 2, slip.y, e), a: lerp(A, slip.a, ans.length ? ease(clamp(t * 2.4 - .3)) : e), s: Z, z: 0, roll: 0, sh: 1 } });
    const D = q4 < end ? end - q4 : 1, vy = Math.min(2 * (slip.y - z.c - 2) / (q4 - q3) * D, .7 * (ty - slip.y)), vx = ans.length ? 0 : 2 * (slip.x - X) / (q4 - q3) * D, HIT = .8, sa = aT - dir * (S.phone ? 5 : 13);
    const skid = (t, x) => { const u = clamp(t / .55), h = (S.phone ? 2 : 7) * 4 * u * (1 - u); return { x: lerp(x, tx, out(t)), y: ty - h, a: lerp(sa, aT, out(clamp(t * 1.5))), s: 1, z: h, roll: 0, sh: 1 } };
    // the fall and the skid together: the first way that is clear of the words, with a longer skid if need be
    const falls = [], sx = tx - dir * Math.min(26, 12 + Math.abs(tx - slip.x) * .2), far = G.cols ? 1e6 : G.w - 4 - reach(sa, 1)[0]; for (const o of [0, 14, 28, 42, 58, 74]) { const x1 = Math.min(sx - dir * o, Math.max(sx, far)); for (const w of [1, -2.2, 2, 3.4]) for (const u of [1, 2, -2.2, 4]) falls.push([T => { if (T > HIT) return skid((T - HIT) / (1 - HIT), x1); const t = T / HIT, k = S.phone ? clamp(t * 1.25) : t; return { x: slip.x + vx * t * (1 - t) + (x1 - slip.x) * way(ans.length && G.cols ? out(t) : t, w), y: slip.y + vy * t + (ty - slip.y - vy) * t * t, a: lerp(slip.a, sa, way(k, u)), s: lerp(Z, 1, t), z: 38 * Math.sin(Math.PI * t), roll: -dir * Math.PI * 2 * ease(S.phone ? clamp(t * 1.15) : t), sh: 1 } }]) }
    const best = clear('fall', falls, slip.y, ty); add(q4, end, best[0]); lastAngle = aT;
  }
  /* phone: the only way past the form is the margin at its right edge. The slice drops into it upright and turned edge-on, slides down beside the
     fields, and wherever the lines leave room (beside the heading, beside the buttons) it swings out and goes half over */
  function chute(A, v, D, X, Y, Z) {
    const s = .7, inner = G.form.x + G.form.w, room = G.w - inner, cx = inner + room / 2, hl = G.l * s / 2, k = clamp((room - 7) / (G.l * s * .235), .52, .85), r0 = Math.acos(Math.sqrt((k * k - .25) / .75)), need = inner - 2 * hl - 14;
    const shut = [[G.pan.low, G.form.y], ...G.words.filter(o => o[2] > need && o[3] > A.y && o[1] < Y).map(o => [o[1], o[3]])].sort((a, b) => a[0] - b[0]), free = []; let y0 = A.y + hl; for (const o of [...shut, [Y - hl * .3]]) { if (o[0] - y0 > 2.6 * hl) free.push({ a: y0 + 6, b: Math.min(o[0], Y - hl * .3) - 6 }); y0 = Math.max(y0, o[1] || 0) }
    for (const g of free) g.x = clamp(G.w - hl - 24, Math.max(0, ...G.words.filter(o => o[3] > g.a && o[1] < g.b).map(o => o[2])) + 14 + hl, G.w - hl - 7);
    const at = (y, F) => { let x = cx, a = 90 + Math.min(1.6, 50 / hl) * Math.sin(y / 47), n = 0; for (const g of F) { const u = clamp((y - g.a) / (g.b - g.a)), w = Math.sin(Math.PI * u) ** 2; x += (g.x - cx) * w; a += 180 * ease(u); n += w } return { x, y, a, s, z: 8 + 34 * n, roll: (1 - n) * (Math.PI / 2 + (Math.PI / 2 - r0) * Math.sin(y / 74)), sh: 1 } };
    // a little later and shorter, until it is clear of the corners above and below
    const clean = g => { for (let i = 1; i < 32; i++) if (over(at(lerp(g.a, g.b, i / 32), [g]), -1.5)) return false; return true }, open = free.map(g => [0, 8, 16, 24, 32].map(d => ({ ...g, a: g.a + d, b: g.b - d })).find(clean)).filter(Boolean);
    // it gathers speed for a moment and then falls a little faster than the page moves
    const t0 = V * .16, c = (Y - A.y - v.y * t0 / 2) / (D - t0 / 2), fall = d => d < t0 ? A.y + v.y * d + (c - v.y) * d * d / 2 / t0 : A.y + (v.y + c) * t0 / 2 + c * (d - t0);
    return { up: 90 + 180 * open.length, f: t => { const d = t * D, y = fall(d), p = at(y, open), e = 1 - ease(clamp((y - A.y) / (hl * 3))), g = ease(clamp((y - Y + 90) / 90)), w = d * Math.exp(-d / 34); p.x = lerp(lerp(p.x, A.x, e) + v.x * w, X, g); p.a = p.a + (A.a - 90) * e + v.a * w; p.roll *= (1 - e) * (1 - g); p.s = lerp(s, Z, g); p.sh = lerp(1, .5, e); p.z *= 1 - e; return p } } }
  // does it lie on a word, or reach over the edge of the screen? Seven points along the slice are tried, each as thick as the slice
  const REACH = [-1, -.67, -.33, 0, .33, .67, 1];
  let close = null; const over = (p, air) => { const c = Math.cos(p.a * RAD), d = Math.sin(p.a * RAD), h = G.l * p.s * .5, m = h * .22 + air; for (const o of close || G.words) if (p.x + h + 9 > o[0] && p.x - h - 9 < o[2] && p.y + h > o[1] && p.y - h < o[3]) for (const u of REACH) { const x = p.x + u * h * c, y = p.y + u * h * d; if (x + m > o[0] && x - m < o[2] && y + m > o[1] && y - m < o[3]) return true } return false };
  const clash = (f, most) => { let n = 0; for (let i = 1; i < 40 && n < most; i++) { const p = f(i / 40), x = p.x; keep(p); n += over(p, -1.5) + (x - p.x > 6) } return n };
  // While an answer opens everything moves in every frame: then the ways chosen last are kept, and looked at again when it has come to rest
  let chosen = {}, quick = false, latest = -1e9, later = 0;
  const clear = (key, list, y0, y1) => { if (quick && chosen[key] < list.length) { const o = list[chosen[key]]; o.m = 0; return o }
     close = G.words.filter(o => o[1] < y1 + G.l && o[3] > y0 - G.l); let best = null, m = 1e9; for (const o of list) { const c = clash(o[0], m); if (c < m) { m = c; best = o } if (!c) break } best.m = m; close = null; chosen[key] = list.indexOf(best); return best }; // the first way that touches nothing, or else the one that touches least

  /* a row gives under the slice: a dip as it lands that fades within some 25px of scroll, then a little lower while the slice lies there. Its own small slice nods */
  let hits = [], corner = null, lastAngle = 0; const dip = b => b <= 0 ? 0 : (S.phone ? 4.6 : 5.6) * b / 6 * Math.exp(1 - b / 6);
  const press = (i, q) => { const h = hits.find(h => h.i === i), b = h ? q - h.a : 0; return (b <= 0 ? 0 : (dip(b) + 2 * ease(clamp(b / 10))) * (1 - ease(clamp((q - h.b) / 14)))) + (i || corner === null ? 0 : .7 * dip(q - corner)) };
  const pushed = rows.map(() => 0); function push(q) { rows.forEach((e, i) => { const v = q === null ? 0 : Math.round(press(i, q) * 10) / 10; if (v === pushed[i]) return; pushed[i] = v; e.style.transform = v ? `translateY(${v}px)` : ''; e.classList.toggle('along-on', v > 0) }) }

  /* ---------- which piece, and where in it ---------- */
  let shift = 0, was = null, last = null, given = false, slack = null, rush = null, seen = null, panP = 0, stamp = 0, held = null, wake = 0, go = null, grip = null; // shift: an answer opened above the slice. It stays on its row, and the difference is worked off by scrolling on
  const piece = q => { let i = 0; while (i < path.length - 1 && q >= path[i].b) i++; return i }, hold = () => { const m = Math.max(0, G.off + G.lay - S.y) * .6; shift = clamp(shift, -m, m) };
  const where = () => { if (!path.length || was === null || given || box.hidden) return null; const q = S.y + shift, i = piece(q), g = path[i]; return g.a < -1e6 || q >= end ? null : { i, t: clamp((q - g.a) / (g.b - g.a)) } };
  const pose = q => { if (T && q >= end) return { x: T.x, y: G.lay + T.y, a: lastAngle, s: 1, z: 0, roll: 0, sh: 1 }; const g = path[piece(q)], p = g.f(clamp((q - g.a) / (g.b - g.a)), q); return g.rim ? p : keep(p) };
  function draw(p) {
    const k = p.s * (1 + p.z / 1400), c = Math.cos(p.roll), thin = (c < 0 ? -1 : 1) * thick(p.roll), at = 1 + p.z * .055, big = p.s * (1 + p.z * .0016), t = `rotate(${one(p.a)}deg) scale(${k.toFixed(4)},${(k * thin).toFixed(4)})`;
    body.style.transform = dark.style.transform = `translate(${one(p.x)}px,${one(p.y)}px) ${t}`; shadow.style.transform = `translate(${one(p.x + 5 * at)}px,${one(p.y + 7 * at)}px) rotate(${one(p.a)}deg) scale(${big.toFixed(4)},${(big * thin).toFixed(4)})`;
    shadow.style.opacity = (p.sh / (1 + p.z * .011)).toFixed(3); const n = Math.sin(p.roll), lit = n * (Math.sin(p.a * RAD) * .58 - Math.cos(p.a * RAD) * .82); dark.style.opacity = clamp(-lit * .75 + (c < 0 ? .18 : 0), 0, .8).toFixed(3) }
  const show = v => { if (box.hidden === !v) return; box.hidden = !v };
  // while its place is empty nobody can take hold of the slice that is not there: a finger scrolls the page
  function cover(v) { if (patch.hidden === v) patch.hidden = !v; grip ||= $('.lay-grip', stage); if (grip && grip.classList.contains('along-away') !== v) grip.classList.toggle('along-away', v); // the newest grip stands first: number 7
    if (v && dirty) { const w = G.l * CW + 6, h = G.l * CH + 6; patch.style.cssText = `width:${one(w + 5)}px;height:${one(h + 5)}px;margin:${one(-(h + 5) / 2)}px 0 0 ${one(-(w + 5) / 2)}px;transform:translate(${one(T.x + 2.5)}px,${one(T.y + 3.5)}px) rotate(${one(T.a)}deg)` } }
  // the patch would cut a slice that somebody has left there: then this one stays in the last scene
  const taken = it => { const w = G.l * CW / 2 + 8, h = G.l * CH / 2 + 8, m = T.a * RAD, c = Math.cos(m), d = Math.sin(m), r = G.l / L0; return it.some((s, k) => { if (k === ME) return false; const e = Math.cos(s[2]), f = Math.sin(s[2]); for (let u = -4; u < 5; u++) for (const v of [-.09, 0, .09]) { const x = s[0] + (u / 4 * .36 * e - v * f) * r - T.x, y = s[1] + (u / 4 * .36 * f + v * e) * r - T.y; if (Math.abs(x * c + y * d) < w && Math.abs(y * c - x * d) < h) return true } return false }) };
  const table = () => S.live && window.Table?.ready ? window.Table.state() : null;
  function frame(dt, now) {
    if (now === stamp && now > 0) return; stamp = now; if (!there || !G || !path.length) return; const y = S.y; if (S.reduced) { show(false); cover(false); push(null); return }
    if (was !== null && y !== was) { const d = Math.abs(y - was); wake = 1.2; shift = d > V * .9 ? 0 : Math.sign(shift) * Math.max(0, Math.abs(shift) - d * .5); hold() }
    const q = y + shift, g = path[piece(q)], p = g.rim || g.load ? scale.scaleState : null, live = S.live && T; if (!G.pan && y !== was && !scale.matches('.strip,.line') && $('.scale-svg', scale)) { was = null; shift = 0; return measure() } if (y === was && !dirty && !slack && !rush && !(given && q < end && (wake -= dt) > 0) && !(p && Math.abs(p.p - panP) + Math.abs(p.pv) > .02)) return; if (p) panP = p.p; was = y;
    if (go !== null && last !== null && last < go && q >= go && q < go + V * .4 && scale.scaleState) { scale.scaleState.pv -= 16; scale.scaleState.awake = true } last = q; // the pan is lighter by one slice, and swings
    if (dirty) { box.style.setProperty('--w', G.l * CW + 'px'); box.style.setProperty('--h', G.l * CH + 'px') }
    // who draws it: this file until it lies in the last scene, table.js from then on
    if (live) {
      if (!given && (q >= end || scrollY > end + V * .5)) { given = true; slack = rush = held = null }
      else if (given && q < end && scrollY < end + V * .5 && (held === null || q < held - 40)) { held = null; const s = table(), it = s && s.home === 'lay-stage' ? s.items[ME] : null;
        if (!it) { given = false; fixed = null; const o = T; place(); if (Math.abs(o.x - T.x) + Math.abs(o.y - T.y) > .5) build(); dirty = true }
        else if (s.laid[ME] < 0 && !s.flood) { if (seen && s.items.every((o, k) => Math.hypot(o[0] - seen[k][0], o[1] - seen[k][1]) < .05)) { // it lies loose and all are still: pick it up from there
              const o = T; T = { x: it[0], y: it[1], a: it[2] / RAD }; if (taken(s.items)) T = o; else { given = false; fixed = T; if (Math.abs(o.x - T.x) + Math.abs(o.y - T.y) + Math.abs(o.a - T.a) > .1) build(); dirty = true; const at = pose(q), far = Math.hypot(T.x - at.x, T.y + G.lay - at.y);
                if (far < 200) slack = { x: T.x - at.x, y: T.y + G.lay - at.y, a: ((T.a - at.a + 180) % 360 + 360) % 360 - 180, s: 1 - at.s, k: 1 }; else for (const e of [box, patch]) e.animate([{ opacity: 0 }, { opacity: 1 }], 160) } } seen = s.items } else seen = null } // too far away by now: it does not fly through the page, it is simply there
      if (given) { show(false); cover(false); push(null); if (q >= end) seen = null; dirty = false; return }
    } else given = false;
    cover(!!live); const at = pose(q);
    if (slack) { slack.k *= Math.exp(-dt * 9); if (slack.k < .01) slack = null; else { at.x += slack.x * slack.k; at.y += slack.y * slack.k; at.a += slack.a * slack.k; at.s += slack.s * slack.k } }
    if (rush) { rush.t = Math.min(1, rush.t + dt / .2); const e = out(rush.t); at.x = lerp(rush.x, T.x, e); at.y = lerp(rush.y, T.y + G.lay, e); at.a = lerp(rush.a, rush.to, e); at.s = lerp(rush.s, 1, e); at.z *= 1 - e; at.roll *= 1 - e; if (rush.t >= 1) { rush = null; given = true; held = q; show(false); cover(false); push(null); return } }
    now_ = at; draw(at); show(true); push(rush || given ? null : q); dirty = false;
  }
  let now_ = null;
  // the visitor takes a slice in the last scene before this one has come down: it hurries, or is simply his if it is this one
  stage.addEventListener('pointerdown', e => { const g = e.target.closest?.('.lay-grip'); if (!g || given || patch.hidden) return; const r = g.getBoundingClientRect(), s = stage.getBoundingClientRect(); if (box.hidden || !now_ || Math.hypot(r.left + r.width / 2 - s.left - T.x, r.top + r.height / 2 - s.top - T.y) < 12) { given = true; held = S.y + shift; show(false); cover(false); push(null) } else { let to = T.a; while (to - now_.a > 180) to -= 360; while (to - now_.a < -180) to += 360; rush = { t: 0, x: now_.x, y: now_.y, a: now_.a, s: now_.s, to } } seen = null }, true);

  const again = () => { latest = -1e9; fixed = null; shift = 0; slack = rush = seen = held = null; given = false; push(null); measure() };
  addEventListener('table-still', again); addEventListener('table-ready', again); addEventListener('load', measure); addEventListener('pageshow', e => { if (e.persisted) { was = null; measure() } });
  measure(); new ResizeObserver(measure).observe(main); addEventListener('resize', () => requestAnimationFrame(measure)); document.fonts?.ready.then(measure);
  for (const e of [order, list.closest('section'), lay]) S.tick(e, frame);
  window.Along = { get state() { return { given, q: S.y + shift, end, shift, seg: path.length ? piece(S.y + shift) : -1, T, l: G?.l, lay: G?.lay, off: G?.off, on: !box.hidden, patch: !patch.hidden, hit: hits.map(h => h.a), rows: hits.map(h => h.i), corner, go, at: now_, there } }, pose: q => pose(q), get words() { return G.words }, reach };
})();

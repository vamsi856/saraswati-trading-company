/* The mango story on the amchoor page, "From green mango to dry slice". One number, p (0..1), runs it and runs it backwards just as well:
     LEAF the leaf is swept off      PEEL the skin comes off in five strips, from the stem to the tip, and pale flesh lies under it
     CUT  a cut runs down the fruit, the slab beside it tips over onto its face and slides to its place; eight times, faster and faster
     SUN  the logo flower goes round over the two rows, and each slice dries where it has passed: green to brown, narrower, a little bent
     PULL the camera draws back from the table until the real pile comes into sight, and the eight dry slices land on it, on the flower
   Only the first landing of the mango runs by the clock, once, as soon as its whole place on the table is in view. Until it has landed the picture
   waits at LEAF, then it catches up with the scroll position (p is what is drawn, want is where the visitor is; the one glides to the other). Small knocks (o.v, o.h) also run by the clock:
   they give things weight and always die away to the exact place p says. Drawn on one canvas, and only when something has changed.
   Parts and measures come from src/goods_story.py. Without this script, on a low window or with reduced motion the still drawings stay (story_part.py). */
(() => {
  const ART = /*ART*/{"q":1.25,"body":[0,0,728,495,124.8,178.4],"leaf":[0,495,409,213,404.8,161.6],"bare":708,"cut":-1.33,"slabs":[[170.6,253.7,-148.7,155.4,-149.8,156.6],[106.2,170.6,-190.1,182.2,-190.3,182.2],[44.5,106.2,-215.9,186.1,-216.2,182.9],[-17.2,44.5,-228.6,182.7,-228.8,166.8],[-78.9,-17.2,-235.5,166.6,-235.9,138.6],[-140.6,-78.9,-237.5,137.4,-237.4,97.1],[-205.0,-140.6,-243.3,96.0,-243.7,33.5],[-282.8,-205.0,-248.5,32.4,-243.7,33.5]],"lines":[[[146,211],[160,174],[178,136],[186,102],[188,72],[185,44],[179,18],[171,-8],[161,-32],[150,-56],[138,-79],[125,-102],[110,-124],[94,-145],[76,-166],[58,-186],[36,-205],[13,-222],[-12,-239],[-40,-254],[-70,-268],[-107,-279],[-152,-286],[-189,-297]],[[132,218],[140,185],[151,149],[154,119],[152,90],[147,63],[139,38],[130,13],[120,-12],[109,-35],[97,-59],[84,-81],[70,-104],[55,-126],[39,-147],[22,-168],[3,-188],[-18,-207],[-40,-225],[-65,-242],[-91,-258],[-124,-271],[-164,-280],[-197,-293]],[[103,232],[100,205],[98,176],[92,150],[83,125],[73,101],[62,77],[51,53],[40,29],[28,5],[16,-18],[4,-41],[-9,-64],[-22,-87],[-35,-110],[-48,-133],[-63,-155],[-78,-176],[-95,-197],[-113,-218],[-132,-237],[-158,-254],[-188,-268],[-212,-285]],[[70,249],[52,229],[35,208],[18,187],[1,166],[-15,145],[-29,123],[-43,100],[-55,77],[-67,54],[-79,30],[-91,7],[-102,-17],[-112,-41],[-121,-66],[-131,-91],[-140,-115],[-150,-140],[-159,-165],[-169,-189],[-181,-213],[-197,-234],[-216,-254],[-230,-276]],[[42,263],[13,249],[-18,235],[-44,219],[-67,201],[-88,182],[-105,161],[-121,140],[-134,117],[-147,94],[-159,71],[-170,47],[-180,22],[-187,-3],[-194,-30],[-200,-56],[-205,-83],[-209,-110],[-213,-137],[-217,-165],[-221,-192],[-230,-217],[-240,-242],[-244,-269]],[[28,270],[-7,259],[-44,248],[-74,234],[-101,218],[-124,200],[-143,180],[-159,159],[-174,137],[-187,114],[-198,90],[-209,67],[-218,42],[-225,16],[-230,-11],[-234,-39],[-237,-67],[-239,-95],[-240,-124],[-240,-153],[-241,-182],[-247,-209],[-251,-236],[-252,-265]]],"round":[[92,227],[133,196],[166,148],[184,84],[173,6],[138,-76],[83,-155],[14,-217],[-62,-260],[-137,-278],[-194,-281],[-225,-272],[-242,-252],[-247,-224],[-239,-190],[-236,-137],[-234,-67],[-223,14],[-195,94],[-148,170],[-88,221],[-26,248],[22,251],[60,244]],"cell":[437,238],"px":1.3333,"slices":[[399,142,-1.264,[-7,-7,-16,-24,-33,-34,-34,-39,-46,-46,-45,-49,-52,-52,-49,-46,-44,-40,-38,-34,-32,-23,-7,-7],[10,10,19,29,38,43,48,52,52,50,49,47,45,42,41,42,42,41,44,48,46,37,26,26]],[395,145,-1.368,[6,6,-10,-19,-26,-32,-33,-41,-46,-48,-50,-53,-52,-53,-51,-46,-48,-47,-41,-29,-11,12,22,22],[28,28,44,46,45,43,41,38,37,41,44,44,46,50,50,52,52,54,55,50,38,36,34,34]],[393,114,-1.256,[-20,-20,-28,-32,-29,-28,-29,-30,-28,-30,-33,-31,-32,-37,-42,-42,-39,-35,-31,-26,-24,-23,-19,-19],[-6,-6,4,16,26,30,32,33,32,33,39,42,43,42,40,38,36,33,28,25,17,6,-5,-5]],[367,181,-1.471,[16,16,15,-2,-22,-37,-41,-43,-49,-64,-68,-69,-69,-68,-68,-64,-59,-50,-40,-29,-20,-9,-9,-9],[39,39,40,49,49,49,48,46,44,44,48,53,56,56,55,56,58,64,65,58,42,13,13,13]],[397,123,-1.345,[-22,-22,-29,-29,-28,-29,-33,-36,-39,-42,-45,-47,-47,-45,-43,-41,-42,-42,-41,-40,-36,-28,-20,-20],[-3,-3,3,5,9,16,23,30,35,36,42,45,43,45,44,40,37,33,27,21,13,3,-6,-6]],[382,117,-1.4,[1,1,-8,-20,-27,-33,-37,-39,-40,-42,-44,-45,-44,-41,-34,-31,-30,-33,-33,-30,-25,-17,-10,-10],[21,21,26,33,36,39,41,42,41,42,42,42,39,39,40,39,37,39,40,39,33,26,18,18]],[399,123,-1.298,[-4,-4,-15,-25,-32,-35,-34,-34,-36,-42,-45,-45,-45,-46,-44,-39,-34,-34,-35,-36,-35,-34,-28,-28],[13,13,21,24,25,24,23,22,20,18,22,25,31,36,42,45,43,36,31,25,18,4,-12,-12]],[322,117,-1.449,[-10,-10,-10,-10,-10,-2,-10,-23,-27,-31,-33,-35,-38,-42,-44,-39,-30,-22,-15,-2,13,13,13,13],[6,6,6,6,22,31,33,35,36,39,39,40,43,42,40,36,33,35,36,36,28,28,28,28]]]}/*END*/;
  const sec = document.querySelector('.story'), S = window.Stage; if (!sec || !S) return; sec.dataset.on = 1;
  const STILL = matchMedia('(prefers-reduced-motion: reduce),(min-width:801px) and (max-height:579px),(max-width:800px) and (max-height:519px)');
  const { clamp, map, lerp } = S, SUN = [.58, .82], TAU = Math.PI * 2, box = sec.querySelector('.story-in'), gl = sec.querySelector('img').src.replace(/[^/]*$/, '');
  const LEAF = [.015, .08], PEEL = [.05, .073, .095, .116, .135], STRIP = .10, CUTS = [.20, .232, .260, .284, .305, .323, .339, .339], WIDE = k => .125 - .004 * k, SHINE = [.40, .755], SINK = [.748, .769], PULL = [.77, .975], N = 8, DRY = .72;
  const [CW, CH] = ART.cell, U = 1 / ART.px, smooth = t => t * t * (3 - 2 * t), hump = t => Math.sin(Math.PI * clamp(t)), out = (t, n) => 1 - Math.pow(1 - t, n);
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Drawing: a green mango is peeled and cut into eight slices, the sun dries them, and they join a pile of dried slices');
  let W = 0, H = 0, D = 1, cy = 0, p = 0, want = 0, since = 9, ready = false, asked = false, dead = false, dirty = true, draws = 0, land = -1, sm = 1, ss = 1, pitch = 0, rowH = 0, R = 0, sunPath = [], sunLen = 1, cam = {}, seen = false;
  let mango, turned, bare, slabDark = [], fullDark, leaf, leafDark, fresh, dry, darkFresh, sliceDark = [], mixed, mx, pile, pileDark, flower;

  // slab k (0 at the stem) becomes slice CELL[k]: right column first, one up, one down. Only the last one, the tip, falls to the left
  const CELL = [3, 7, 2, 6, 1, 5, 0, 4], at = k => CUTS[k];
  const body = () => ({ h: 0, v: 0, r: 0, w: 0 }), fruit = body(), twig = body(), things = CELL.map(body);

  // ---------- parts, made once ----------
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')] };
  const load = src => { const i = new Image(); i.src = src; return i.decode().then(() => i) };
  // soft silhouettes: each [distance, blur, strength] towards the lower right, in drawing units, at a quarter of the size
  const soft = (src, [sx, sy, sw, sh], w, h, m, list) => { const q = .25, far = 4000, [c, x] = sheet((w + 2 * m) * q, (h + 2 * m) * q); x.shadowColor = '#22140A'; for (const [a, d, b, k, r = 0] of list) { const co = Math.cos(-r), si = Math.sin(-r); x.globalAlpha = a; x.shadowBlur = 2 * b * q; x.shadowOffsetX = far + (SUN[0] * co - SUN[1] * si) * d * q; x.shadowOffsetY = (SUN[0] * si + SUN[1] * co) * d * q; x.drawImage(src, sx, sy, sw, sh, m * q - far, m * q, w * q, h * q) } c.m = m; return c };
  const tint = (src, col) => { const [c, x] = sheet(src.width, src.height); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c };
  const pause = () => new Promise(r => setTimeout(r));
  const cell = n => [n % 2 * CW, (n >> 1) * CH];
  const T = { u0: 0, v0: 0, w: 0, h: 0 };                   // the fruit turned so that the cuts run along x
  async function make() {
    const need = Math.min(innerWidth * .93, 900) * Math.min(devicePixelRatio || 1, 2) > 980 ? 1500 : 900;
    [mango, fresh, dry, pile] = await Promise.all([gl + 'story-mango.webp', gl + 'story-fresh.webp', gl + 'story-dry.webp', gl.replace(/gl\/$/, `img/light-${need}.webp`)].map(load)); await pause();
    const s = ART.slabs, q = ART.q, [bx, by, bw, bh, X, Y] = ART.body, [lx, ly, lw, lh] = ART.leaf; let c, x;
    T.u0 = Math.min(...s.map(v => v[2])) - 3; T.w = Math.max(...s.map(v => v[3])) + 3 - T.u0; T.v0 = s[7][0] - 2; T.h = s[0][1] + 2 - T.v0;
    [turned, x] = sheet(T.w * q, T.h * q); x.scale(q, q); x.translate(-T.u0, -T.v0); x.rotate(-ART.cut); x.drawImage(mango, bx, by, bw, bh, X - 450, Y - 350, bw / q, bh / q);
    [bare, x] = sheet(T.w * q, T.h * q); x.scale(q, q); x.translate(-T.u0, -T.v0); x.rotate(-ART.cut); x.drawImage(mango, bx, ART.bare, bw, bh, X - 450, Y - 350, bw / q, bh / q);
    slabDark = s.map(([a, b, u0, u1]) => soft(turned, [(u0 - T.u0) * q, (a - T.v0) * q, (u1 - u0) * q, (b - a) * q], u1 - u0, b - a, 150, [[.30, 58, 28, 1, ART.cut], [.34, 22, 12, 1, ART.cut]]));
    await pause(); fullDark = soft(turned, [0, 0, turned.width, turned.height], T.w, T.h, 150, [[.30, 58, 28, 1, ART.cut], [.34, 22, 12, 1, ART.cut]]);
    [leaf, x] = sheet(lw, lh); x.drawImage(mango, lx, ly, lw, lh, 0, 0, lw, lh); leafDark = soft(leaf, [0, 0, lw, lh], lw / q, lh / q, 40, [[.42, 0, 8, 1]]); await pause();
    sliceDark = CELL.map((_, n) => soft(fresh, [...cell(n), CW, CH], CW * U, CH * U, 40, [[.60, 0, 8, 1]])); darkFresh = tint(fresh, '#5E6B2C'); await pause();
    [mixed, mx] = sheet(CW * 2, CH * 4); await pause(); pileDark = soft(pile, [0, 0, pile.width, pile.height], 900, 654, 60, [[.42, 14, 14, 1]]);
    flower = new Path2D(); for (const a of document.querySelectorAll('.logo svg path')) flower.addPath(new Path2D(a.getAttribute('d')), new DOMMatrix().rotate(+(a.getAttribute('transform') || '').replace(/[^\d.-]/g, '')));
  }

  // everything is drawn once before anybody can see it, a piece per frame, so that the graphics card has it all when the scene begins
  async function warm() {
    const was = [p, land]; size(); if (W) for (const v of [.12, .3, .5, .6, .82, .9]) { if (seen) break; p = v; land = 1; draw(); [p, land] = was; await new Promise(requestAnimationFrame) }
    dirty = true }

  // ---------- places ----------
  function size() {
    const w = box.clientWidth, h = box.clientHeight, d = Math.min(devicePixelRatio || 1, S.phone ? 2 : 1.75); if (!w || !sec.classList.contains('run') || !cv.isConnected) return;
    if (w !== W || h !== H || d !== D) { W = w; H = h; D = d; cv.width = Math.round(W * D); cv.height = Math.round(H * D) }
    const low = S.phone ? 56 : 0; cy = (H - low) / 2 + (S.phone ? 6 : 0); const free = H - low, len = Math.min(.375 * free, W * .49); // the call bar of phones lies on the last 56px
    ss = len / 300; pitch = Math.min(W * .232, len * .74); rowH = Math.min(free * .455, len * (S.phone ? 1.24 : 1.17)); sm = Math.min(W * .88 / 585, free * .66 / 400, ss * 1.02); R = Math.min(len * .46, pitch * .98);
    // the way of the sun: in from the right, back along the upper row, round, along the lower row, and up to the middle
    const xs = [-1.5, -.5, .5, 1.5].map(v => v * pitch - W * (S.phone ? .012 : 0)), y = rowH / 2, P = [[W / 2 + R * 1.2, -y * 1.25], [xs[3], -y], [xs[1], -y], [xs[0], -y], [xs[0] - pitch * .42, 0], [xs[0], y], [xs[2], y], [xs[3], y * .98], [xs[3] + pitch * .3, y * .1], [xs[2], -y * .36], [0, -y * .1]];
    sunPath = []; let L = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < 24; j++) { const t = j / 24, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t), q = [f(0), f(1)], o = sunPath[sunPath.length - 1]; if (o) L += Math.hypot(q[0] - o[0], q[1] - o[1]); sunPath.push([...q, L, i]) } } sunLen = L;
    things.forEach((o, n) => { const c = n % 4, r = n >> 2; o.x = xs[c]; o.y = (r ? 1 : -1) * y; o.a = ART.slices[n][2];
      o.s = [-1, 0, 1].map(t => { const X = o.x + Math.cos(o.a) * t * len * .45, Y = o.y + Math.sin(o.a) * t * len * .45; let m = 1e9, s = 0; for (const q of sunPath) if (r ? q[3] > 3 && q[3] < 8 : q[3] < 4) { const d = Math.abs(q[0] - X) + Math.abs(q[1] - Y) * .05; if (d < m) { m = d; s = q[2] } } return s }) });
    // the pile, as large as the stage allows, and how far the camera must go back so that our slices are as long as those in the photo
    const pw = Math.min(W * .93, free * .92), ph = pw * 654 / 900, z = pw * .118 / len, py = free * (S.phone ? .11 : .135), Y = H / 2 + .1 * H + ph / 2 / z, F = (Y - py / z) / (1 - 1 / z);
    cam = { pw, ph, z, Y, F, py, r: Math.min(pw * .42, free * .40), sy: py - ph * .30 };
    // where each slice comes to lie on the pile: part of its width and height from the middle, turn
    [[-.30, .07, .5], [.09, .15, -.35], [.27, .01, .9], [.17, -.15, -.5], [-.22, -.09, -.8], [-.10, -.20, .2], [.00, -.05, 2.6], [.06, -.29, -.15]].forEach((v, n) => { const o = things[n]; o.tx = v[0] * pw / z; o.ty = Y + v[1] * ph / z; o.ta = v[2] });
    dirty = true;
  }

  // ---------- drawing. Lengths in css px, sizes of parts in drawing units ----------
  let B = [1, 0, 0, 0];
  const frame = (x, y, a, k = 1) => { const c = Math.cos(a) * D * k, s = Math.sin(a) * D * k; B = [c, s, (W / 2 + x) * D, (cy + y) * D]; g.setTransform(c, s, -s, c, B[2], B[3]) };
  const lean = (m, x) => { const [c, s, X, Y] = B; g.setTransform(c - s * m, s + c * m, -s, c, X + s * m * x, Y - c * m * x) };   // the same frame, sideways by m for every step along x, from x on
  const shade = (c, x, y, a, w, h, alpha, kx = 1, ky = 1) => { if (alpha < .004) return; g.globalAlpha = alpha; frame(x, y, a); const m = c.m; g.drawImage(c, (-w / 2 - m) * kx, (-h / 2 - m) * ky, (w + 2 * m) * kx, (h + 2 * m) * ky); g.globalAlpha = 1 };
  const M = 23, X0 = Array.from({ length: M + 1 }, (_, i) => Math.round(i * CW / M));
  // one slice, drawn in M strips along its length so that it can twist and bend. f(t) gives [width, sideways] for t -1..1
  function strips(src, n, k, f) { const [sx, sy] = cell(n), u = U * k; for (let i = 0; i < M; i++) { const [w] = f((X0[i] + X0[i + 1]) / CW - 1), o = f(X0[i] * 2 / CW - 1)[1], o1 = f(X0[i + 1] * 2 / CW - 1)[1], x = (X0[i] - CW / 2) * u; if (w < .004) continue; const e = i < M - 1 ? 1 : 0; lean((o1 - o) * k / (X0[i + 1] - X0[i]) / u, x); g.drawImage(src, sx + X0[i], sy, X0[i + 1] - X0[i] + e, CH, x, (o - CH * U / 2 * w) * k, (X0[i + 1] - X0[i] + e) * u, CH * U * w * k) } lean(0, 0) }
  const whole = (src, n, k, w = 1) => g.drawImage(src, ...cell(n), CW, CH, -CW * U / 2 * k, -CH * U / 2 * w * k, CW * U * k, CH * U * w * k);
  // colour of a slice that is half dry, one strip at a time, on a sheet of its own
  function blend(n, d) { const [x, y] = cell(n); mx.globalAlpha = 1; mx.clearRect(x, y, CW, CH); for (let i = 0; i < M; i++) { const v = d((X0[i] + X0[i + 1]) / CW - 1), w = X0[i + 1] - X0[i], a = smooth(map(v, 0, .72)), b = 1 - smooth(map(v, .72, 1)); if (b > 0) { mx.globalAlpha = b; mx.drawImage(fresh, x + X0[i], y, w, CH, x + X0[i], y, w, CH) } if (a > 0) { mx.globalAlpha = a; mx.drawImage(dry, x + X0[i], y, w, CH, x + X0[i], y, w, CH) } } }

  // ---- the peel. ART.lines are six lines from the stem to the tip, five strips lie between them. t runs a strip: up to FREE the knife goes along it, then it is off
  const FREE = .66, knife = t => { t = map(t, 0, FREE); return .55 * t + .45 * smooth(t) }, E = ART.lines.length - 1, K = ART.lines[0].length - 1;
  const spot = (j, t) => { const v = clamp(t) * K, i = Math.min(K - 1, v | 0), a = ART.lines[j][i], b = ART.lines[j][i + 1]; return [lerp(a[0], b[0], v - i), lerp(a[1], b[1], v - i)] };
  const mid = (j, t) => { const a = spot(j, t), b = spot(j + 1, t); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
  const long = PEEL.map((_, j) => { let L = 0; for (let i = 0; i < K; i++) { const a = mid(j, i / K), b = mid(j, (i + 1) / K); L += Math.hypot(a[0] - b[0], a[1] - b[1]) } return L });
  // what is left of the skin: one outline round all of it, because an upper strip is always further on than the one below it
  function skin(strip, mk, paint) {
    const f = strip.map(knife), wide = (j, t) => { const [x, y] = spot(j, t); if (j && j < E) return [x * mk, y * mk]; const c = spot(E >> 1, t), d = Math.hypot(x - c[0], y - c[1]) || 1; return [(x + (x - c[0]) / d * 9) * mk, (y + (y - c[1]) / d * 9) * mk] };
    const edge = new Path2D(), all = new Path2D(); let first = true;
    for (let j = 0; j < E; j++) { if (f[j] >= 1) continue; const lo = j ? f[j - 1] : 1, hi = f[j]; if (first) { const [x, y] = wide(j, 1); all.moveTo(x, y) }
      for (let i = 14, from = first ? 1 : lo; i >= 0; i--) { const [x, y] = wide(j, lerp(hi, from, i / 14)); all.lineTo(x, y); if (!first) edge.lineTo(x, y); else if (!i) edge.moveTo(x, y) }
      const a = wide(j, hi), b = wide(j + 1, hi), c = wide(j, hi - .02), d = wide(j + 1, hi - .02); all.bezierCurveTo(...c, ...d, ...b); edge.bezierCurveTo(...c, ...d, ...b); first = false }
    for (let i = 0; i <= 24; i++) all.lineTo(...wide(E, lerp(f[E - 1], 1, i / 24))); const tip = spot(E >> 1, 1); all.lineTo(tip[0] * mk - 2 * mk, tip[1] * mk - 14 * mk); all.closePath();
    // the skin is a little thicker than nothing: a soft dark line on the flesh and a pale cut edge
    g.save(); g.beginPath(); g.clip(outline(mk)); g.lineJoin = 'round'; g.strokeStyle = 'rgba(52,64,18,.13)'; for (const w of [10, 6.5, 3.6]) { g.lineWidth = w * mk; g.stroke(edge) } g.restore();
    g.save(); g.clip(all); paint(); g.restore(); g.save(); g.clip(outline(mk)); g.lineWidth = 1.5 * mk; g.strokeStyle = '#D3DC97'; g.stroke(edge); g.restore();
  }
  const outline = mk => { const o = new Path2D(); for (const [x, y] of ART.round) o.lineTo(x * mk, y * mk); o.closePath(); return o };
  // the strip that has come off: held at the knife, folded over so that its pale inner side shows, and its free end rolled up, green side out
  function ribbon(j, t, mk, my, mr) {
    const f = knife(t), off = map(t, FREE * .94, 1), e = off * off, L = long[j] * f, c = mid(j, f), a0 = mid(j, Math.max(0, f - .06)), a1 = mid(j, Math.min(1, f + .01)); if (L < 12) return null;
    const dir = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]), side = j < E / 2 ? 1 : -1, B0 = 12, turn = Math.PI * .93, bend = B0 * turn, n = 72, X = [], F = [], Wd = [], first = Math.min(L, bend * 1.15), r0 = 6 + 36 * smooth(map(L, 0, 380)), rolled = r0 * (turn + 1.45); let x = 0, h = 0, s0 = 0;
    for (let i = 0; i <= n; i++) { const s = i < 12 ? first * i / 12 : lerp(first, L, (i - 12) / (n - 12)), a = Math.min(s / B0, turn) - Math.max(0, s - Math.max(first, L - rolled)) / r0 - .30 * Math.sin(s / 50 + j * 2) * map(s, bend * .6, bend * 1.6) * map(s, L - rolled, L - rolled * 1.6), roll = off * 1.1 * map(s, 0, L);
      x -= Math.cos(a) * (s - s0); h += Math.max(0, Math.sin(a)) * (s - s0); s0 = s; const u = spot(j, f - s / long[j]), v = spot(j + 1, f - s / long[j]), k = Math.cos(roll);
      X.push(x); F.push(-Math.cos(a) * k); Wd.push((Math.hypot(u[0] - v[0], u[1] - v[1]) / 2 * (1 + h * .0011) + 1.5) * map(L, 6, 50) * (1 + .16 * Math.sin(Math.PI * clamp((s - L + rolled) / rolled * 1.02)) - .10 * map(s, L - rolled * 1.9, L - rolled)) * Math.sqrt(k * k * .97 + .03)) }
    const [cx, cy_] = rot(c[0] * mk, c[1] * mk, ART.cut + mr), far = W / 2 + 330 * mk, ang = ART.cut + mr + dir + side * e * 1.5, bow = v => side * (v * v * .0007 + 9 * Math.sin(v / 60)) * (1 + off), pt = (i, k) => [X[i] * mk, (bow(X[i]) + Wd[i] * k) * mk];
    const piece = (a, b) => { const q = new Path2D(); for (let i = a; i <= b; i++) q.lineTo(...pt(i, -1)); for (let i = b; i >= a; i--) q.lineTo(...pt(i, 1)); q.closePath(); return q };
    const parts = []; for (let i = 0, a = 0; i < n; i++) if (i === n - 1 || (F[i] > 0) !== (F[i + 1] > 0)) { const b = i === n - 1 ? n : i + 1; if (b > a) parts.push([a, b, F[(a + b) >> 1] > 0]); a = i }
    return { x: cx - far * e, y: cy_ + my - side * (e * 210 + hump(off) * 26) * mk, ang, lift: 1 + off * 1.8, all: piece(0, n), paint() {
      g.lineJoin = 'round';
      for (const [a, b, inner] of parts) { const q = piece(a, b), x0 = X[a] * mk, x1 = X[b] * mk, G = g.createLinearGradient(x0, 0, Math.abs(x1 - x0) < .5 ? x0 + 1 : x1, 0), [r_, g_, b_] = inner ? [224, 229, 166] : [128, 156, 66];
        for (let i = a; i <= b; i++) { const c = Math.abs(F[i]), k = (inner ? .70 + .33 * Math.pow(c, .8) - .16 * smooth(map(X[i], X[n] - r0 * .8, X[n] + r0 * .7)) : .34 + .74 * Math.pow(c, .9) * (i < b - (b - a) * .45 ? 1 : .92)); G.addColorStop(clamp((X[i] - X[a]) / ((X[b] - X[a]) || 1)), `rgb(${r_ * k | 0},${g_ * k | 0},${b_ * k | 0})`) }
        g.fillStyle = G; g.fill(q); g.save(); g.clip(q); const line = (k, w, c) => { g.lineWidth = w * mk; g.strokeStyle = c; g.beginPath(); for (let i = a; i <= b; i++) i === a ? g.moveTo(...pt(i, k)) : g.lineTo(...pt(i, k)); g.stroke() };
        if (inner) { for (const w of [15, 8]) { line(-1, w, 'rgba(128,158,58,.16)'); line(1, w, 'rgba(112,140,48,.20)') } if (L > 90) for (const k of [-.6, -.27, .12, .38, .66]) line(k, 1, 'rgba(120,140,60,.20)') }   // green shines through near the edges, fibres run along it
        else { line(1, 14, 'rgba(40,58,14,.22)'); line(-.4, 9, 'rgba(230,236,170,.16)') } line(-1, 2.6, inner ? '#8AA24C' : '#D3DC97'); line(1, 2.6, inner ? '#748B3A' : '#C2CD85'); g.restore() } } };
  }
  // their shadows, drawn very small and stretched: that makes them soft for nothing
  let dim, dx_; function ribbons(list) {
    if (!list.length) return; const q = 1 / 9, w = Math.ceil(W * q) + 2, h = Math.ceil(H * q) + 2; if (!dim) [dim, dx_] = sheet(w, h); if (dim.width !== w || dim.height !== h) { dim.width = w; dim.height = h } dx_.setTransform(1, 0, 0, 1, 0, 0); dx_.clearRect(0, 0, w, h); dx_.fillStyle = '#22180A';
    for (const o of list) { const c = Math.cos(o.ang) * q, s = Math.sin(o.ang) * q; dx_.setTransform(c, s, -s, c, (W / 2 + o.x + SUN[0] * 15 * o.lift) * q + 1, (cy + o.y + SUN[1] * 15 * o.lift) * q + 1); dx_.fill(o.all) }
    g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = .088; for (const [x, y] of [[-14, -11], [-9, -5], [-5, -13], [-8, -9]]) g.drawImage(dim, x, y, w * 9, h * 9); g.globalAlpha = 1; for (const o of list) { frame(o.x, o.y, o.ang); o.paint() }
  }

  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const slabAt = k => { const [a, b, , , e0, e1] = ART.slabs[k]; return rot((e0 + e1) / 2 * sm, (a + b) / 2 * sm, ART.cut) };
  const MY = 18;                                          // the drawing of the fruit sits a little low on its sheet

  function sunNow(s) { let i = sunPath.findIndex(q => q[2] >= s); if (i < 0) i = sunPath.length - 1; const b = sunPath[i], a = sunPath[Math.max(0, i - 1)], t = b[2] > a[2] ? (s - a[2]) / (b[2] - a[2]) : 0; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)] }

  function draw() {
    dirty = false; draws++; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); const pull = map(p, ...PULL), z = Math.exp(Math.log(cam.z) * smooth(pull)), foc = cam.F * (1 - 1 / z), arc = map(p, ...SHINE), s = arc * sunLen, sink = smooth(map(p, ...SINK));
    const sun = arc > 0 ? sunNow(s) : null, go = smooth(map(pull, 0, .8));

    // the fruit, or what is left of it
    const fall = land < 1 ? 1 - Math.max(0, land) ** 2 : 0, came = clamp(land * 5), up = fall * 1.15 + fruit.h, mk = sm * (1 + up * .62), mr = fruit.r - fall * .20, gone = CUTS.filter(v => p > v).length, my = -MY * sm;
    if (gone < N) {
      const sh = 1 + up * 3.2, al = came * (1 - clamp(fall * .75)) * (1 - .5 * fruit.h), far = 40 * sm * (sh - 1), big = mk * (1 + fall * .15); g.globalCompositeOperation = 'lighter';
      if (!gone) { const [x, y] = rot(T.u0 + T.w / 2, T.v0 + T.h / 2, ART.cut + mr); shade(fullDark, x * mk + SUN[0] * far, y * mk + my + SUN[1] * far, ART.cut + mr, T.w, T.h, al, big, big) }
      else for (let k = gone; k < N; k++) { const [a, b, u0, u1] = ART.slabs[k], [x, y] = rot((u0 + u1) / 2, (a + b) / 2, ART.cut + mr); shade(slabDark[k], x * mk + SUN[0] * far, y * mk + my + SUN[1] * far, ART.cut + mr, u1 - u0, b - a, al, mk, mk) }
      g.globalCompositeOperation = 'source-over' }

    // slices: what each one is doing now
    const k0 = CELL.map((n, k) => ({ n, k, o: things[n], t: map(p, at(k), at(k) + WIDE(k)) })).filter(v => v.t > 0);
    const paint = [];
    for (const { n, k, o, t } of k0) {
      // slab 6 stands behind the tip: it goes out sideways and tips over first, and only then up, or its flat end would look like the neck of a bottle
      const [a, b, , , e0, e1] = ART.slabs[k], left = k === 7 ? -1 : 1, st = slabAt(k), ph = Math.pow(k === 6 ? map(t, .02, .46) : map(t, .10, .60), k === 6 ? 1.35 : 1.9), mv = map(t, k === 6 ? .2 : .08, 1), m = out(Math.pow(mv, 1.35), 2.5), gap = out(map(t, 0, .14), 2) * 13 * sm * left + (k === 6 ? hump(map(t, .02, .8)) * 58 * sm : 0);
      const x = lerp(st[0] + gap, o.x, m), y = lerp(st[1] + my + gap * .25, o.y, m), r = lerp(ART.cut, o.a, m) + hump(map(t, .2, 1)) * .10 * left * (n > 3 ? -1 : 1);
      const T0 = (b - a) * sm, len = lerp((e1 - e0) * sm / (ART.slices[n][0] * U), ss, smooth(map(t, .1, .75)));       // px per unit along the slice
      paint.push({ n, k, o, x: x + (left < 0 ? T0 * .5 * (1 - ph) * clamp(t * 6) : 0), y, r, t, ph, left, len, thick: (b - a) * sm });
    }
    const act = paint.map(v => {
      const { n, o } = v, w = { ...v, dry: 0, bend: 0, k: ss, X: v.x, Y: v.y, lift: 0, on: 0 };
      if (arc > 0) { const f = map(s, o.s[1] - .75 * R, o.s[1] + 1.35 * R), h = Math.min(1, f + map(arc, .97, 1)); w.dry = h; w.f = t => clamp(smooth(map(s, lerp(o.s[1], t < 0 ? o.s[0] : o.s[2], Math.abs(t)) - .7 * R, lerp(o.s[1], t < 0 ? o.s[0] : o.s[2], Math.abs(t)) + .75 * R)) + map(arc, .97, 1)); w.bend = hump(Math.pow(h, 1.25)); w.thin = smooth(map(h, .35, 1)) }
      else { w.thin = 0; w.f = () => 0 }
      if (pull > 0) { const q = map(pull, .06 + o.q * .045, .60 + o.q * .045), e = smooth(q); w.X = lerp(o.x, o.tx, smooth(clamp(q * 1.12))); w.Y = lerp(o.y, o.ty, e); w.r = lerp(v.r, o.ta, e) + hump(q) * .35 * (n % 2 ? 1 : -1); w.lift = Math.pow(hump(Math.pow(q, 1.7)), 1.2) * 1.1; w.on = q }
      w.lift += o.h; w.x = w.X * z; w.y = (w.Y - foc) * z; w.k = ss * z * (1 + w.lift * .22) * lerp(1, .95, w.thin || 0); return w });

    const shadows = list => { for (const v of list) { const { n, o } = v, flat = Math.sin(v.ph * Math.PI / 2), wide = flat * lerp(1, DRY, v.thin);
      let dx = SUN[0], dy = SUN[1], ln = 11 * (1 + v.lift * 5 + v.bend * .8) + (1 - flat) * 16; if (sun && arc < 1) { const X = v.x - sun[0], Y = v.y - sun[1], d = Math.hypot(X, Y) || 1, near = map(d, R * 2.6, R * .5) * (1 - sink); dx = lerp(dx, X / d, near * .85); dy = lerp(dy, Y / d, near * .85); ln *= 1 - near * .25 }
      const k = v.k; shade(sliceDark[n], v.x + dx * ln * k, v.y + dy * ln * k, v.r, CW * U, CH * U, flat * (1 - Math.min(.55, v.lift * .5)), k * (v.t < 1 ? v.len / ss : 1), k * wide);
      if (v.ph < 1 && v.t < 1) { const [a, b, u0, u1] = ART.slabs[v.k0]; g.globalCompositeOperation = 'lighter'; shade(slabDark[v.k0], v.x, v.y, v.r, u1 - u0, b - a, (1 - flat) * (1 - flat), sm, sm); g.globalCompositeOperation = 'source-over' } } };
    act.forEach((v, i) => v.k0 = paint[i].k);

    const things_ = list => { for (const v of list) { const { n } = v, cos = Math.cos(v.ph * Math.PI / 2);
      frame(v.x, v.y, v.r);
      if (v.t < .999 && v.ph < 1) {                          // tipping: the skin turns away on one side while the cut face comes up on the other, one end a little ahead
        const [a, b, u0, u1, e0, e1] = ART.slabs[v.k0], [L0, , , top, low] = ART.slices[n], k = v.len, q = ART.q, T0 = (b - a) * sm, tw = .22 * Math.sin(Math.PI * v.ph) * (n % 2 ? 1 : -1), E = v.left > 0 ? low : top;
        const F = t => { const f = clamp(v.ph + tw * t) * Math.PI / 2; return [Math.sin(f), Math.cos(f)] }, dim = Math.pow(1 - v.ph, 1.3) * .62, [X, Y] = cell(n);
        mx.globalAlpha = 1; mx.clearRect(X, Y, CW, CH); mx.drawImage(fresh, X, Y, CW, CH, X, Y, CW, CH); mx.globalAlpha = dim; mx.drawImage(darkFresh, X, Y, CW, CH, X, Y, CW, CH);
        strips(mixed, n, k, t => { const [w] = F(t); return [w * ss / k, -v.left * (1 - w) * T0 / 2 / k] });
        // the skin stays joined to the edge of the face, inside one clean outline
        const n2 = v.k0 % 7 ? 40 : 110, half = CW / L0 * (e1 - e0) / 2, mid = (e0 + e1) / 2, kx = CW * U * k / 2 / half, G = [];
        for (let i = 0; i <= n2; i++) { const t0 = lerp(-1, 1, i / n2), [w, c] = F(t0), j = (t0 + 1) / 2 * 23, tip = Math.min(1, Math.abs(t0) * CW / L0); G.push([t0 * half * kx, lerp(E[j | 0], E[Math.min(23, (j | 0) + 1)], j % 1) * ss * w - v.left * ((1 - w) * T0 / 2 + .8 * c), (T0 * lerp(1, Math.pow(1 - tip * tip, .6), w) + .8) * c * v.left]) }
        g.save(); g.beginPath(); G.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); for (let i = n2; i >= 0; i--) g.lineTo(G[i][0], G[i][1] + G[i][2]); g.closePath(); g.clip();
        for (let i = 0; i < n2; i++) { const [x, y, h0] = G[i], [x1, y1, h1] = G[i + 1], ua = mid + x / kx, du = (x1 - x) / kx + .8, th = Math.max(Math.abs(h0), Math.abs(h1)); if (ua + du < u0 || ua > u1 || th < .3) continue; lean((y1 - y) / (x1 - x), x); g.drawImage(bare, (ua - T.u0) * q, (a - T.v0) * q, du * q, (b - a) * q, x, v.left > 0 ? y : y - th, du * kx, th) }
        g.restore();
        continue }
      const k = v.k, base = lerp(1, DRY, v.thin); if (v.dry <= 0) { whole(fresh, n, k); continue } let src = dry; if (v.dry < 1) { blend(n, v.f); src = mixed }
      if (v.bend < .01) { whole(src, n, k, base); continue }
      const bend = v.bend * (n % 2 ? -13 : 13); strips(src, n, k, t => [base * (1 - v.bend * (.05 + .17 * t * t)), bend * (t * t - .33)]) } };

    const free = act.filter(v => v.on < .5), high = act.filter(v => v.on >= .5);
    if (pull <= 0) { shadows(act); things_(act) }
    if (gone < N) {
      const [a0] = ART.slabs[N - 1], b0 = ART.slabs[gone][1], q = ART.q; g.globalAlpha = came; frame(0, my, ART.cut + mr);
      const strip = PEEL.map(v => map(p, v, v + STRIP)), body_ = src => g.drawImage(src, 0, 0, turned.width, (b0 - T.v0) * q, T.u0 * mk, T.v0 * mk, T.w * mk, (b0 - T.v0) * mk);
      if (strip[0] <= 0) body_(turned); else { body_(bare); if (strip[E - 1] < FREE) skin(strip, mk, () => body_(turned)); } g.globalAlpha = 1;
      if (gone < 7) { const l = map(p, at(gone) - (gone ? at(gone) - at(gone - 1) : .03) * .92, at(gone) - .002); if (l > 0) { const [a, , , , e0, e1] = ART.slabs[gone], e = lerp(e1, e0, l); g.lineWidth = 1.4 + 1.6 * sm * l; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,236,.75)'; g.beginPath(); g.moveTo(e1 * mk, (a + 1.6) * mk); g.lineTo(e * mk, (a + 1.6) * mk); g.stroke(); g.strokeStyle = 'rgba(84,104,40,.9)'; g.beginPath(); g.moveTo(e1 * mk, a * mk); g.lineTo(e * mk, a * mk); g.stroke() } }
      ribbons(strip.map((t, j) => t > 0 && t < 1 ? ribbon(j, t, mk, my, mr) : null).filter(Boolean));
    }
    // the leaf: held by the stem, then swept off to the right
    const lf = map(p, ...LEAF); if (lf < 1) { const [, , w, h, X, Y] = ART.leaf, q = ART.q, e = Math.pow(lf, 1.8), ax = 336 / q, ay = 190 / q, px = X + ax - 450, py = Y + ay - 350, [x, y] = rot(px, py, mr), out_ = W / 2 + 420 * sm, lx = x * mk + e * out_, ly = y * mk + my - hump(lf) * 26 * sm - e * 60 * sm, r = mr + twig.r + e * 1.5, d = 15 * mk * (1 + up * 1.5 + smooth(clamp(lf * 4)) * 1.6);
      const cx = (w / q / 2 - ax) * mk, c2 = (h / q / 2 - ay) * mk, [ox, oy] = rot(cx, c2, r); shade(leafDark, lx + ox + d, ly + oy + d * 1.4, r, w / q, h / q, 1 - clamp(fall), mk, mk); g.globalAlpha = came; frame(lx, ly, r); g.drawImage(leaf, -ax * mk, -ay * mk, w / q * mk, h / q * mk); g.globalAlpha = 1 }

    // the sun: light that lies over the goods; when it has gone round it lies on the table, under the slices and the pile, like the flower on the home page
    const sunAt = (x, y, r, spin, a, mode) => { if (a <= 0) return; g.globalAlpha = a; g.globalCompositeOperation = mode; frame(x, y, spin, r / 100); g.fillStyle = '#FBC20F'; g.fill(flower); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 };
    if (sun) { const x = lerp(sun[0], 0, go), y = lerp(sun[1], cam.sy, go), r = lerp(R, cam.r, go), end = -Math.round(sunLen / R * .55 / (TAU / 4)) * TAU / 4, sp = lerp(-s / R * .55, end, go);
      if (pull <= 0) { sunAt(x, y, r, sp, 1 - sink, 'multiply'); if (sink > 0) sunAt(x, y, r, sp, 1, 'destination-over') } else sunAt(x, y, r, sp, 1, 'source-over') }
    if (pull > 0) {
      const w = cam.pw / cam.z * z, h = cam.ph / cam.z * z, y = (cam.Y - foc) * z; shadows(free); things_(free);
      if (cy + y - h / 2 < H + 40) { shade(pileDark, 0, y, 0, 900, 654, 1, w / 900, h / 654); frame(0, y, 0); g.drawImage(pile, -w / 2, -h / 2, w, h) }
      shadows(high); things_(high) }
  }

  // ---------- time ----------
  const hop = (o, dt, e) => { if (!o.h && !o.v) return false; o.v -= 17 * dt; o.h += o.v * dt; if (o.h <= 0) { o.h = 0; o.v = o.v < -.5 ? -o.v * e : 0 } return true };
  const swing = (o, dt, K, C) => { if (!o.r && !o.w) return false; o.w += (-o.r * K - o.w * C) * dt; o.r += o.w * dt; if (Math.abs(o.r) < .0006 && Math.abs(o.w) < .01) o.r = o.w = 0; return true };
  // the fall starts when the resting fruit and its shadow would be in view, above the call bar; or when the visitor has stopped with most of the stage in view
  let lastY = -1, still_ = 0;
  function begin(dt) {
    if (want > .12) { land = 1; p = want; return } if (want > 0) { land = 0; return }
    if (scrollY !== lastY) { lastY = scrollY; still_ = 0 } else if ((still_ += dt) > 1.2 && still_ < 1.3) still_ = 2; else return;
    const top = box.getBoundingClientRect().top, vh = innerHeight; if (top + cy + 236 * sm < vh - (S.phone ? 56 : 0) || still_ >= 2 && top < vh * .45) land = 0;
  }
  function step(dt) {
    if (!ready || !sec.classList.contains('run')) return;
    if (land < 0) { begin(dt); if (land >= 0) dirty = true }
    else if (land < 1) { land = Math.min(1, land + dt / (want > LEAF[0] ? .34 : .46)); dirty = true; if (land === 1) { fruit.v = 1.75; fruit.w = 1.0; twig.w = 3.8; since = 0 } }
    if (land === 1 && p !== want) { since += dt; const d = want - p; move(Math.abs(d) < .0006 || since > 1.5 ? want : p + d * (1 - Math.exp(-dt * 13 * clamp(since / .22)))) }
    if (hop(fruit, dt, .28)) { dirty = true; if (!fruit.h && fruit.v > 0) { fruit.w -= .35; twig.w += 1.6 } }
    if (swing(fruit, dt, 190, 11)) dirty = true; if (swing(twig, dt, 150, 7)) dirty = true;
    for (const o of things) if (hop(o, dt, .3)) dirty = true;
    if (dirty) draw();
  }
  // where the visitor is. Drawn at once, unless the mango is still in the air; past the story there is nobody to wait for
  function at_(v) {
    const was = want; want = v; if (land < 0 && !ready || v >= .985 && land < 1) { if (v > LEAF[0]) { land = 1; since = 9 } }
    if (land === 1 && (since > 1.5 || p === was || v >= .985)) move(v); else if (land < 1) { const q = Math.min(v, LEAF[0]); if (q !== p) move(q) }
  }
  function move(v) {
    const was = p; p = v; dirty = true; if (!ready) return;
    const d = v - was; if (d <= 0 || d > .06) return;               // knocks only on the way forward, and not after a jump
    PEEL.forEach(t => { if (was < t && v >= t) fruit.w += .30 });
    CELL.forEach((n, k) => { const hit = at(k) + WIDE(k) * .60, cut = at(k); if (was < hit && v >= hit) things[n].v = 1.9; if (was < cut && v >= cut && k < 7) { fruit.w -= .42; } });
    things.forEach((o, n) => { const hit = PULL[0] + (PULL[1] - PULL[0]) * (.60 + o.q * .045); if (was < hit && v >= hit) o.v = 2.2 });
  }
  [7, 5, 3, 4, 6, 2, 0, 1].forEach((n, i) => things[n].q = i);

  // ---------- start, and every change of window ----------
  function start() {
    if (asked || dead) return; asked = true; box.append(cv);
    new IntersectionObserver(([e]) => { if (e.isIntersecting) seen = true }, { threshold: .1 }).observe(box);
    const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect();
      const go = () => make().then(warm).then(() => { ready = true; sec.classList.remove('late'); size() }, () => { dead = true; sec.classList.remove('late'); refit() }); document.readyState === 'complete' ? go() : addEventListener('load', go);
    }, { rootMargin: '120% 0px' }); near.observe(sec);
    // on a very slow line the three still drawings stand in until the parts are here
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !ready) setTimeout(() => { if (!ready && !dead) sec.classList.add('late') }, 700) }).observe(box);
    new ResizeObserver(() => { size(); if (ready) draw() }).observe(box);
    S.scene(sec, at_); S.tick(box, step);
  }
  // Turning a phone, or another window size, changes the length of the story (or takes it away altogether). Whoever was in the middle of it stays at the same
  // moment: note() keeps where they were, from the last scroll event before the change, and refit() puts them back there.
  let geo = null, note = null, keep = 0;
  const measure = () => { const r = sec.getBoundingClientRect(), run = sec.classList.contains('run'); geo = { run, top: r.top + scrollY, h: r.height, ext: Math.max(1, r.height - box.offsetHeight), vh: innerHeight, vw: innerWidth } };
  const mark = () => { if (!geo) return; const y = scrollY, c = y + geo.vh / 2, d = (y - geo.top) / geo.ext; note = { y, in: c > geo.top && c < geo.top + geo.h, past: c >= geo.top + geo.h, end: geo.top + geo.h, p: clamp(d), over: d < 0 ? (y - geo.top) / geo.vh : d > 1 ? (y - geo.top - geo.ext) / geo.vh : 0 }; if (geo.run) keep = note.p };
  const ANCHOR = CSS.supports('overflow-anchor', 'auto');
  function refit() {
    const on = !STILL.matches && !dead && !navigator.connection?.saveData, was = geo, n = note; if (on !== sec.classList.contains('run')) sec.classList.toggle('run', on); if (on) start();
    measure(); if (was && n && (was.run !== on || on && (Math.abs(was.top - geo.top) > 1 || Math.abs(was.h - geo.h) > 1))) {
      let y = null; if (n.in) y = on ? geo.top + (was.run ? n.p : keep) * geo.ext + (was.run ? n.over * geo.vh : 0) : geo.top + geo.h / 2 - geo.vh / 2; else if (n.past && was.run !== on && !ANCHOR) y = n.y + geo.top + geo.h - n.end;
      if (y !== null) { scrollTo({ top: y, behavior: 'instant' }); S.measure(); S.snap() } }
    mark(); if (on) { size(); if (ready) draw() }
  }
  addEventListener('scroll', mark, { passive: true }); addEventListener('resize', refit); STILL.addEventListener('change', refit);
  refit(); new ResizeObserver(() => { if (geo && innerWidth === geo.vw && innerHeight === geo.vh) measure() }).observe(document.body);
  window.Story = { state: () => ({ p, want, land, ready, dead, draws, W, H, moving: [fruit, twig, ...things].some(o => o.h || o.v || o.r || o.w), fruit: sm * (1 + ((land < 1 ? 1 - Math.max(0, land) ** 2 : 0) * 1.15 + fruit.h) * .62), low: cy + 236 * sm }) };   // for tests
})();

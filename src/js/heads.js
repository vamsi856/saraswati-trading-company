/* Four headlines of the home page do what they say, once, while their scene is worked, and are plain set type again afterwards.
     You be the sun                the letters take the colour of the drying slices as the sun goes by   (Dry.state().sun)
     Pull it apart                 the words are drawn apart by the same strands as the pod, and spring back when those give
     Break the cake                the letters jump at the moment the cake comes apart, lie unevenly for a moment, and straighten
     Put your order on the scale   the line goes down with the pan when goods land on it   (event 'quote', scaleState of scale.js)
   The heading itself is never touched: its text stays in place, unsplit, for wrapping, selection and screen readers. While something moves,
   a copy made of single letters lies exactly on top of it (aria-hidden, class hd) and the heading's own ink is clear. At rest the copy is gone.
   tamarind.js and cake.js keep their state to themselves, so their timing is repeated here in short: see PULL and BREAK. */
(() => {
  const S = window.Stage, $ = (s, r = document) => r.querySelector(s); if (!S || !$('#heap') || !('IntersectionObserver' in window)) return;
  const { clamp, map } = S, plainInk = matchMedia('(forced-colors: active)'), all = [], ss = t => t * t * (3 - 2 * t);

  /* ---------- one headline: where every letter stands, a copy to move, and back to plain type ---------- */
  function type(h, o = {}) {
    if (!h) return null; const text = h.textContent, T = { h, L: [], fs: 0, w: 0, on: false, seen: false, show, put, drop }; let copy = null;
    function show() {
      if (T.on) return true; const n = h.firstChild; if (S.reduced || plainInk.matches || !T.seen || h.childNodes.length !== 1 || n.nodeType !== 3 || h.textContent !== text) return false;   // a translated page keeps its own words
      const at = h.getBoundingClientRect(), r = document.createRange(), cs = getComputedStyle(h); T.fs = parseFloat(cs.fontSize); T.L = []; T.x = at.left; T.y = at.top; copy = document.createElement('span'); copy.className = 'hd' + (o.over ? ' hd-over' : ''); copy.setAttribute('aria-hidden', 'true');
      let word = 0, line = -1, top = -1e9; [...text].forEach((c, i) => { r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (c === ' ') return word++; if (b.top > top + T.fs * .3) { line++; top = b.top }
        const l = { c, i: T.L.length, word, line, x: b.left - at.left, y: b.top - at.top, w: b.width, was: '', el: glyph(c, b, at) }; l.cx = l.x + l.w / 2; if (o.shade) l.sh = glyph(c, b, at, 'hd-sh'); T.L.push(l) });
      copy.append(...T.L.flatMap(l => l.sh ? [l.sh] : []), ...T.L.map(l => l.el)); T.w = Math.max(...T.L.map(l => l.x + l.w)); T.words = word + 1; T.lines = line + 1; h.append(copy); if (!o.over) h.classList.add('hd-on'); return T.on = true }
    function glyph(c, b, at, k = '') { const e = document.createElement('i'); e.textContent = c; if (k) e.className = k; e.style.cssText = `left:${(b.left - at.left).toFixed(3)}px;top:${(b.top - at.top).toFixed(3)}px;line-height:${b.height.toFixed(3)}px`; return e }
    // everything in em: x, y, z (height above the page: moves the shadow), r in degrees, k lean in degrees, s stretch
    function put(l, x, y, r = 0, z = 0, k = 0, s = 1) { const f = T.fs, t = `translate(${(x * f).toFixed(2)}px,${((y - z) * f).toFixed(2)}px) rotate(${r.toFixed(2)}deg) skewX(${k.toFixed(2)}deg) scaleX(${s.toFixed(4)})`; if (t !== l.was) { l.was = t; l.el.style.transform = t; if (l.sh) { l.sh.style.transform = `translate(${((x + z * .75) * f).toFixed(2)}px,${((y + z * .35) * f).toFixed(2)}px) rotate(${r.toFixed(2)}deg)`; l.sh.style.opacity = z > .004 ? Math.min(.2, z * 4).toFixed(3) : 0 } } }
    function drop() { if (T.on) { copy.remove(); copy = null; h.classList.remove('hd-on'); T.on = false; T.L = [] } o.reset?.() }
    new IntersectionObserver(e => { T.seen = e[e.length - 1].isIntersecting; if (!T.seen) drop() }).observe(h); all.push(T); return T }
  const dropAll = () => all.forEach(T => T.drop());
  let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; dropAll() } }); addEventListener('beforeprint', dropAll); addEventListener('pageshow', e => e.persisted && dropAll());
  document.fonts?.addEventListener?.('loadingdone', dropAll); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', dropAll);

  const spring = (l, a, v, to, K, C, dt) => { l[v] += ((to - l[a]) * K - l[v] * C) * dt; l[a] += l[v] * dt }, still = (l, a, v, to, e = .001) => Math.abs(l[a] - to) < e && Math.abs(l[v]) < e * 12;
  const steps = (dt, f) => { const n = Math.max(1, Math.ceil(dt / .009)); for (let i = 0; i < n; i++) f(dt / n) };

  /* ---------- You be the sun. The letters cool again by themselves when the sun has stood still for a second and no finger is down. ---------- */
  (() => { const stage = $('#stage'), T = type($('.s-dry h2'), { over: true, reset() { warm = 0 } }); if (!T || !stage) return; let idle = 9, down = false, warm = 0; const wake = () => idle = 0, up = () => { if (down) idle = 0; down = false };
    addEventListener('scroll', wake, { passive: true }); addEventListener('dry', wake); stage.addEventListener('pointermove', wake, { passive: true }); stage.addEventListener('pointerleave', wake); stage.addEventListener('pointerdown', () => { down = true; idle = 0 }, true);
    for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, up, true);
    S.tick(stage, dt => { idle += dt; const lit = idle < 1 || down; if (!lit && !T.on) return; const D = stage.dataset.at === 'dry' && T.seen && document.documentElement.classList.contains('live') && window.Dry?.state(); warm = clamp(warm + (lit ? dt / .3 : -dt / .7)); if (!D || D.sun[2] < .004 || !warm) return T.on && T.drop();
      const [x, , str] = D.sun, W = stage.clientWidth, tall = S.phone || W / stage.clientHeight < .9, x1 = tall ? 0 : 2 * D.at[0] - W, R = S.phone ? 175 : 290; if (!T.show()) return;
      // upright, the sun goes over the table right below the words: every letter is lit from where the sun is. Wide, the table lies beside the words, and the light goes along the line as the sun goes along the table.
      const pos = tall ? (x - T.x + stage.getBoundingClientRect().left) / T.w : -.2 + 2 * map(x, x1 - R * .5, W + R * .55);
      for (const l of T.L) { const d = pos - l.cx / T.w, a = ss(map(d, -.26, .1)) * (1 - ss(map(d, .22, .85))) * Math.min(1, str * 1.6) * ss(warm), t = a.toFixed(2); if (t !== l.was) { l.was = t; l.el.style.opacity = t } } }) })();

  /* ---------- PULL. tamarind.js: from .72 to .16 of the screen height the scroll pulls the right half; a hand or the button takes over until the pod is out of sight.
     Seven strands hold, each up to its own length; when most have gone, the line lets go too. The pull opens the word spaces, evenly, so that any frame is a line one could have set;
     letters lean only while they fly back. Nobody pulls for .6s: the line goes back by itself, and the next stretch of scrolling takes it up again. ---------- */
  (() => { const sec = $('#tamarind'), box = $('#pod-box'), btn = $('#pull-btn'); if (!sec || !box) return; const T = type($('h2', sec), { reset }); let y = null, open = 0, hand = false, auto = -1, drag = null, P = [0, 0], cut = 0, busy = false, fresh = true, quiet = 0, tired = false, y0 = 0, grip = 1; const far = { x: 0, y: 0, vx: 0, vy: 0 }, near = { x: 0, vx: 0 };
    const HOLD = [.03, .13, .33, .48, .93, .95, .98], WORD = .33, LETTER = .013;   // where between shortest and longest each strand goes; how far the spaces open, in em
    function reset() { fresh = true; busy = tired = false; quiet = 0; grip = 1 }
    const work = () => { busy = true; tired = false; quiet = 0; grip = 1 };
    btn?.addEventListener('click', () => { hand = true; if (auto < 0 || auto > 2.1) auto = open > .5 ? .2 : -.55; open ||= .001; work() });
    box.addEventListener('pointerdown', ev => { hand = true; if (box.classList.contains('grab')) { drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, s: 0 }; auto = -1 } open ||= .001; work() });
    box.addEventListener('pointermove', ev => { if (drag?.id !== ev.pointerId) return; const x = ev.clientX - drag.x; if (!drag.s && Math.abs(x) > 4) drag.s = Math.sign(x); const m = S.phone ? 200 : 330, c = v => m * Math.tanh(v / m); P = [c(Math.max(0, x * drag.s)), c(ev.clientY - drag.y) * .6]; busy = true });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(n, () => { if (drag) { drag = null; P = [0, 0]; busy = true } });
    S.tick(sec, dt => { if (open) open += dt; if (scrollY === y && !busy) return; quiet += dt;
      if (scrollY !== y) { y = scrollY; quiet = 0; const r = box.getBoundingClientRect(), q = (r.top + r.height / 2) / innerHeight; if (q > 1.6 || q < -.6) { hand = false; open = 0 } else if (q < .74) open ||= .001; if (!hand) P = [(S.phone ? 142 : 238) * Math.pow(map(q, .72, .16), 1.1), 0]; busy = true }
      if (auto > -1 && hand) { auto += dt; if (auto > 2.1) auto = -1; const t = auto, u = t < .25 ? 0 : t < 1.75 ? Math.pow((t - .25) / 1.5, 1.35) : t < 2 ? 1 : 0; P = [(S.phone ? 128 : 205) * u, 8 * u] } else auto = -1;
      if (drag || auto > -1) quiet = 0; if (quiet > .6) { tired = true; y0 = y; grip = 0 } else if (tired && (grip = map(Math.abs(y - y0), 0, innerHeight * .09)) === 1) tired = false;
      if (!T?.seen) return; const lo = S.phone ? 54 : 90, more = S.phone ? 38 : 50, len = i => lo + more * HOLD[i];
      if (fresh) { fresh = false; cut = P[0] * .6 > lo * .8 ? 7 : 0; far.x = P[0] * (cut ? 1 : .7); far.y = 0; near.x = far.vx = far.vy = near.vx = 0 }   // came in when it was torn already: nothing to do
      const K = drag ? 420 : 170, C = drag ? 34 : 18; let d = 0; steps(dt, h => { const left = 7 - cut, hold = 1 - .3 * left / 7, rise = (S.phone ? 34 : 62) * clamp(P[0] / (S.phone ? 80 : 130)) ** 1.4; spring(far, 'x', 'vx', P[0] * hold, K, C, h); spring(far, 'y', 'vy', P[1] * hold - rise, K, C, h); spring(near, 'x', 'vx', P[0] * .1 * left / 7, 170, 18, h); d = Math.hypot(far.x - near.x, far.y); if (cut < 7 && d > len(cut)) cut++; if (!drag && d < 9) cut = 0 });
      const torn = cut > 3, e = !torn && d > lo * .04 ? Math.pow(clamp(d / len(3)), 1.5) * grip : 0; if (!T.on && (e < .004 || !T.show())) return busy = P[0] > 0 && far.vx * far.vx > 1 || auto > -1;
      const L = T.L, end = WORD * (T.words - 1) + LETTER * (L.length - 1), room = clamp((innerWidth - T.x * 2 - T.w) / T.fs / end);   // a narrow phone gives less room to the right
      const back = quiet > .6; let rest = !e; for (const l of L) { if (l.X === undefined) { l.X = l.vX = 0; l.tx = (l.word * WORD + l.i * LETTER) * room }
        const Kx = torn ? 340 - l.word * 40 : back ? 130 : 420, Cx = torn ? 15.5 : back ? 17 : 38, to = l.tx * e; steps(dt, h => spring(l, 'X', 'vX', to, Kx, Cx, h)); rest = rest && still(l, 'X', 'vX', 0, .0015); T.put(l, l.X, 0, 0, 0, clamp(l.vX * .8, -5, 1.4), 1 + .03 * e) }
      if (rest) { const keep = [tired, y0, grip, quiet]; T.drop();[tired, y0, grip, quiet] = keep; fresh = false; busy = auto > -1 || !!drag } else busy = true }) })();

  /* ---------- BREAK. cake.js: the scroll starts the crack at .62 of the screen height and lets it go at .46 (the switch jumps to Pieces);
     the crack runs .30s in all, then the cake comes apart. Only the breaking of a whole cake counts: how long meal takes to become a cake again is not known here. ---------- */
  (() => { const sec = $('#oilcakes'), box = $('#cake-box'), radio = sec ? [...sec.querySelectorAll('[name=form]')] : []; if (!box || radio.length !== 3) return; const T = type($('h2', sec), { shade: true, reset() { t = -1 } }); let was = -1, crack = 0, up = 0, y = null, held = 0, wait = -1, t = -1;
    //            B    r     e    a     k     t    h     e    c     a    k     e
    const TURN = [-2.6, 3.4, -1.4, 4.2, -3.2, 2.2, -3.8, 1.6, -2.4, 4.6, -1.8, 3.6], DROP = [.018, -.03, .036, -.012, .03, -.034, .014, .04, -.022, .03, -.036, .02], HOP = [.9, 1.15, .8, 1.05, .95, 1.2, .85, 1.1, .9, 1.2, 1, 1.15], v = (A, l) => A[l.i % A.length];
    S.tick(sec, dt => { const on = radio.findIndex(r => r.checked); if (scrollY !== y && on === 0) { y = scrollY; const r = box.getBoundingClientRect(), q = (r.top + r.height / 2) / innerHeight; if (r.top + r.height * .25 >= innerHeight || r.bottom <= 0) crack = held = 0; else up ||= .001; held = q < .62 && q > .07 ? Math.max(held, clamp((.62 - q) / .16) * .235) : held }
      if (on === 0) { if (up) up += dt; if (held && up > .8) crack = Math.min(crack + dt, held) }
      if (on !== was) { if (was === 0) wait = .3 - crack + Math.max(0, .5 - up); else if (on === 0) { wait = -1; const b = box.getBoundingClientRect(); if (was > 0 && b.bottom > 0 && b.top < innerHeight) up = .001 } if (on) up = 1; crack = held = 0; was = on }
      if (wait >= 0 && (wait -= dt) < 0) { wait = -1; if (T.on) T.drop(); if (T.show()) blow() }
      if (t < 0) return; t += dt; let rest = true;
      for (const l of T.L) { const u = t - l.wait; if (u < 0) { rest = false; continue }
        steps(dt, h => { if (l.z > 0 || l.vz > 0) { l.vz -= 17 * h; l.z += l.vz * h; if (l.z <= 0) { l.z = 0; l.vz = l.vz < -.7 ? -l.vz * .3 : 0 } }
          if (u < l.lie) { const f = Math.exp(-9 * h); l.vX *= f; l.vY *= f; l.vr *= f; l.X += l.vX * h; l.Y += l.vY * h; l.r += l.vr * h } else { spring(l, 'X', 'vX', 0, 210, 25, h); spring(l, 'Y', 'vY', 0, 210, 25, h); spring(l, 'r', 'vr', 0, 210, 25, h) } });
        if (u < l.lie || !still(l, 'r', 'vr', 0, .06) || !still(l, 'Y', 'vY', 0) || !still(l, 'X', 'vX', 0)) rest = false; T.put(l, l.X, l.Y, l.r, l.z) }
      if (rest) T.drop() });
    function blow() { const c = box.getBoundingClientRect(), bx = c.left + c.width / 2 - T.x, by = c.top + c.height / 2 - T.y; t = 0; for (const l of T.L) { const m = T.L.filter(o => o.word === l.word); l.off = m.indexOf(l) - (m.length - 1) / 2 } const D = T.L.map(l => Math.hypot(l.cx - bx, l.y + T.fs * .7 - by)), near = Math.min(...D), span = Math.max(...D) - near || 1;
      T.L.forEach((l, i) => { const d = (D[i] - near) / span, dx = (l.cx - bx) / D[i], dy = (l.y + T.fs * .7 - by) / D[i], go = .05 - .025 * d; l.wait = d * .07; l.lie = .62 + d * .16; l.X = l.Y = l.r = l.z = 0; l.vz = v(HOP, l) * (1.75 - .5 * d); l.vX = (dx * go + l.off * .022) * 9; l.vY = (dy * go * .4 + v(DROP, l)) * 9; l.vr = v(TURN, l) * 9 }) } })();

  /* ---------- Put your order on the scale: the line hangs on the pan, and a slow hand brings it level again. A product that lands gives the full weight, a light one a little less;
     beside a field in which somebody types, the line only just gives. ---------- */
  (() => { const sec = $('#order'), box = $('#scale-box'), form = $('#quote'); if (!sec || !box || !form) return; const T = type($('h2', sec), { reset() { run = false } }), SOFT = { amchoor: 1, tamarind: 2.2, oilcakes: 3.4 }; let run = false, slow = 0, had = [], soft = 5.5, most = .24;
    const typing = () => form.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox],[type=radio]),textarea,select');
    addEventListener('quote', ev => { const st = box.scaleState, now = ev.detail.list.map(x => x.key), neu = now.find(k => !had.includes(k)); had = now; if (!st || ev.detail.auto || !now.length || !T?.seen) return; soft = SOFT[neu] || 5.5; if (!run) { slow = st.p; run = true; most = typing() ? .07 : .24 } });
    S.tick(sec, dt => { if (!run) return; const st = box.scaleState, d = st.p - slow; slow += d * (1 - Math.exp(-dt / .42)); most += ((typing() ? .07 : .24) - most) * (1 - Math.exp(-dt * 9)); if (!T.on) { if (Math.abs(d) < .2) { if (!st.awake) run = false; return } if (!T.show()) return run = false; for (const l of T.L) { l.u = l.cx / T.w * 2 - 1; l.Y = l.vY = 0 } }
      const load = most * Math.tanh(d / soft) * (d < 0 ? .45 : 1); let rest = !st.awake && Math.abs(d) < .1; for (const l of T.L) { const to = load * (1 - .36 * l.u * l.u); steps(dt, h => spring(l, 'Y', 'vY', to, 620 - 260 * Math.abs(l.u), 34, h)); if (!still(l, 'Y', 'vY', 0, .002)) rest = false; T.put(l, 0, l.Y, -load * l.u * T.fs / T.w * 82) }
      if (rest) T.drop() }) })();
})();

/* How things arrive on every page. Goods have weight here: they fall, give a little, and lie still.
   1. Footer: the flower opens and the name comes up out of the ground line, both held by the scroll. A mouse can rock the letters.
   2. Sample piles are poured: single slices fall, and where they land the pile's own photo grows from the floor up.
   3. Product headers: the picture is set down and the loose goods (scale.js) jump.
   4. Lists are stacked, slices drop onto the question rows, each product tile gets its own goods. Other headings and paragraphs just stand.
   Anything hidden here (class arr-wait) is hidden by this file only, and only while it is below the window. Links are never hidden. */
(() => {
  const S = window.Stage, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  if (!S || S.reduced || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const { clamp, lerp } = S, home = !!$('#heap'), PH = S.phone, f1 = v => v.toFixed(1), f3 = v => v.toFixed(3), root = $('link[rel=stylesheet][href$="style.css"]')?.getAttribute('href').replace('style.css', '') || '';
  const rng = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const live = new Set(), finish = [];                    // running effects that can be cut short, and what to do when everything has to be finished now
  const play = (el, k, o) => { const a = el.animate(k, { easing: 'linear', ...o }); live.add(a); const end = () => live.delete(a); a.finished.then(end, end); return a };
  const finishAll = () => { finish.forEach(f => f()); live.forEach(a => a.finish()) };

  /* ---------- weight: height above the ground over time. z0 = drop height, v0 = upward speed, g = gravity, e = how much a bounce keeps ---------- */
  function flight({ z0 = 0, v0 = 0, g = 4200, e = .2, tail = 0 }) {
    const hop = [], out = []; let t = 0, z = z0, v = v0;
    for (let i = 0; i < 4; i++) { const T = (v + Math.sqrt(v * v + 2 * g * z)) / g; hop.push([t, T, z, v]); v = (g * T - v) * e; t += T; z = 0; if (v * v / (2 * g) < .5) break }
    const hit = hop[0][1], dur = t + tail, n = Math.max(12, Math.ceil(dur * 60));
    for (let i = 0; i <= n; i++) { const s = dur * i / n, h = hop.find(h => s < h[0] + h[1]), q = h ? s - h[0] : 0; out.push({ s, z: h ? Math.max(0, h[2] + h[3] * q - g * q * q / 2) : 0 }) }
    return { hit, dur, out } }

  /* ---------- 4a. things that are set down one on the other, the lowest first; every landing presses those below ---------- */
  function drop(el, d, wait, { tilt = 0, under = [] } = {}) {
    const F = flight({ z0: d, g: 4600, e: .19, tail: .16 }); el.classList.remove('arr-wait');
    play(el, F.out.map(({ s, z }) => ({ offset: Math.min(1, s / F.dur), opacity: clamp(s / .09, .001), transform: `translate3d(0,${(-z).toFixed(2)}px,0) rotate(${(s < F.hit ? tilt : tilt * Math.exp(-(s - F.hit) * 22) * Math.cos((s - F.hit) * 40)).toFixed(3)}deg)` })), { duration: F.dur * 1000, delay: wait, fill: 'backwards' });
    under.forEach((u, i) => press(u, wait + F.hit * 1000 + i * 14, 2.7 * Math.pow(.66, i))); return wait + F.hit * 1000 }
  const press = (el, wait, px) => { if (px > .3) play(el, [0, .28, .62, 1].map((o, i) => ({ offset: o, translate: `0 ${[0, px, -px * .22, 0][i].toFixed(2)}px` })), { duration: 190, delay: wait, composite: 'add', easing: 'ease-out' }) };

  /* ---------- who waits, and when it comes: a group starts when its top is inside the window, or when the visitor stops while a part of it shows.
     What was jumped over is simply there ---------- */
  let sy = scrollY, st = performance.now(), speed = 0, still = 0; const queue = new Set(), bar = $('.bar'), BAR = PH && bar ? bar.offsetHeight : 0;
  const rest = () => { clearTimeout(still); if (queue.size) still = setTimeout(() => queue.forEach(f => f()), 220) };
  addEventListener('scroll', () => { const t = performance.now(), d = t - st; if (d > 8) { speed = d > 160 ? 0 : lerp(speed, Math.abs(scrollY - sy) / d, .6); sy = scrollY; st = t } rest() }, { passive: true }); addEventListener('resize', rest);
  const arrive = (el, go, skip, { up = .16, deep = 140, focus = el } = {}) => { let done = false; const end = f => { if (done) return; done = true; io.disconnect(); queue.delete(look); f() };
    const look = () => { const r = el.getBoundingClientRect(); if (r.height && r.top < innerHeight - BAR - 24) end(r.bottom < 40 || document.hidden ? skip : go) };
    const io = new IntersectionObserver(es => { const e = es[es.length - 1]; if (!e.isIntersecting) return; end(e.boundingClientRect.bottom < 40 || speed > 5 || document.hidden ? skip : go) }, { rootMargin: `100000px 0px -${Math.round(Math.min(innerHeight * up, deep) + BAR)}px 0px` });   // the huge top margin: something that was jumped over counts as seen
    io.observe(el); queue.add(look); focus.addEventListener('focusin', () => end(skip)); finish.push(() => end(skip)) };
  const below = el => el.getBoundingClientRect().top >= innerHeight, wait = l => l.forEach(e => e.classList.add('arr-wait')), show = l => l.forEach(e => e.classList.remove('arr-wait'));

  const later = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 900 }) : setTimeout(f, 300);      // what is far down the page is prepared after the first picture has landed

  if (!home) {
    const rise = $$('.rise'); rise.forEach(e => { e.classList.remove('rise'); e.style.removeProperty('--d') });      // app.js would fade these in
    // lists: the last line lands first, the heading comes last, as the lid. A line with a link in it stays where it is
    $$('.tell>div').forEach((box, c) => { if (!below(box)) return; const all = [$('h2', box), ...$$('li', box)].reverse(), it = all.filter(e => !$('a', e)); wait(it);
      arrive(box, () => { const w = PH ? 0 : c * 150, top = box.getBoundingClientRect().top; it.forEach((e, i) => drop(e, Math.min(96, e.getBoundingClientRect().top - top - 6), w + i * 72, { tilt: i % 2 ? .9 : -1.2, under: all.slice(0, all.indexOf(e)).reverse() })) }, () => show(it)) });
    const aside = $('.c-grid aside'), talk = aside && $('h2', aside); if (talk && below(talk)) { wait([talk]); arrive(talk, () => drop(talk, 64, 0, { tilt: -1, under: $$('.lines>div', aside) }), () => show([talk])) }
    faq(); later(() => $$('.others a').forEach(tile));
  }

  // questions: the rows stay, readable and ready to press. The slice that marks each row drops onto it, and the row gives
  function faq() { const box = $('.faq'); if (!box || !below(box)) return; const rows = $$('details', box); box.classList.add('arr-wait');
    arrive(box, () => { box.classList.remove('arr-wait'); rows.forEach((r, i) => { const w = i * 85, F = flight({ z0: 52, g: 2500, e: .34, tail: .12 }), sm = $('summary', r), a = i % 2 ? 34 : -46, o = { duration: F.dur * 1000, delay: w, fill: 'backwards', pseudoElement: '::before' };
      play(sm, F.out.map(({ s, z }) => ({ offset: Math.min(1, s / F.dur), translate: `${f1(lerp(-9, 0, clamp(s / (F.dur - .12))))}px ${f1(-z)}px`, rotate: f1(a * Math.pow(1 - clamp(s / (F.dur - .08)), 1.5)) + 'deg' })), o); play(sm, [{ opacity: 0 }, { opacity: 1 }], { ...o, duration: 80 }); press(r, w + F.hit * 1000, 2.6) }) }, () => box.classList.remove('arr-wait')) }

  /* ---------- 4b. each tile gets its own goods, thrown in from the right as in the page headers. They lie where no words are ---------- */
  function sprite(kind, i, size) { const el = document.createElement('i'), sl = kind === 'slice', c = sl ? [0, 1, 4, 7, 2, 8, 6, 3][i % 8] : i % 5, y = sl ? c / 5 | 0 : kind === 'seed' ? 2 : 0, w = (sl ? 150 : kind === 'seed' ? 76 : 92) * size, h = sl ? w * .46 : w, at = o => `<i style="background-image:url(${root}gl/${sl ? 'slices-10' : 'bits'}.webp);background-position:${c % 5 * 25}% ${(y + o) * 33.333}%"></i>`;
    el.className = 'arr-bit'; el.style.cssText = `width:${f1(w)}px;height:${f1(h)}px;margin:${f1(-h / 2)}px 0 0 ${f1(-w / 2)}px`; el.innerHTML = at(sl ? 2 : 1) + at(0); return el }
  function tile(a, n) {
    const kind = a.classList.contains('f-tamarind') ? 'seed' : a.classList.contains('f-oilcakes') ? 'bit' : 'slice', layer = document.createElement('div'), P = []; let busy = 0; layer.className = 'arr-goods'; layer.setAttribute('aria-hidden', 'true'); a.prepend(layer);
    const lay = () => { const b = a.getBoundingClientRect(), small = innerWidth <= 800, k = small ? .62 : .84, q = rng(kind.length * 7 + n), no = $$('b,span', a).map(e => { const c = document.createRange(); c.selectNodeContents(e); const t = c.getBoundingClientRect(); return [t.left - b.left - 12, t.top - b.top - 2, t.right - b.left + 12, t.bottom - b.top + 4] }), got = [], hit = (x, y, w, h, o) => x + w > o[0] && x - w < o[2] && y + h > o[1] && y - h < o[3];
      for (let t = 0; t < 900 && got.length < (small ? 4 : kind === 'slice' ? 5 : 6); t++) { const s = k * (.86 + q() * .28), r = kind === 'slice' ? q() * 360 - 180 : q() * 80 - 40, c = Math.abs(Math.cos(r / 57.3)), d = Math.abs(Math.sin(r / 57.3)), hw = kind === 'slice' ? (150 * c + 58 * d) * s / 2 : 34 * s, hh = kind === 'slice' ? (150 * d + 58 * c) * s / 2 : 34 * s;   // half the room it takes, turned as it is
        if (hh * 2 > b.height - 16) continue; const x = lerp(b.width - hw - 12, b.width * .4 + hw, Math.pow(q(), 1.3)), y = lerp(hh + 6, b.height - hh - 10, q()); if (no.some(o => hit(x, y, hw, hh, o)) || got.some(o => hit(x, y, hw + 3, hh + 3, o[4]))) continue; got.push([x, y, r, s, [x - hw, y - hh, x + hw, y + hh]]) }
      P.forEach(p => p.el.remove()); P.length = 0; got.sort((u, v) => v[0] - u[0]).forEach(([x, y, r, s], i) => { const el = sprite(kind, i, s), [c, d] = el.children; el.style.left = f1(x) + 'px'; el.style.top = f1(y) + 'px'; c.style.transform = `translate(3px,4.5px) rotate(${f1(r)}deg)`; d.style.transform = `rotate(${f1(r)}deg)`; layer.append(el); P.push({ el, c, d, x, y, r, s }) }) };
    const move = (p, F, x0, y0, spin, w) => { const o = { duration: F.dur * 1000, delay: w, fill: 'backwards' }, E = 1 - Math.exp(-F.dur * 5.2), at = F.out.map(({ s, z }) => { const u = (1 - Math.exp(-s * 5.2)) / E; return { o: Math.min(1, s / F.dur), z, x: x0 * (1 - u), y: y0 * (1 - u), r: p.r + spin * (1 - u) } });
      play(p.c, at.map(k => ({ offset: k.o, transform: `translate(${f1(k.x + 3 + k.z * .42)}px,${f1(k.y + 4.5 + k.z * .34)}px) rotate(${f1(k.r)}deg)`, opacity: f3(1 / (1 + k.z / 90)) })), o); play(p.d, at.map(k => ({ offset: k.o, transform: `translate(${f1(k.x)}px,${f1(k.y - k.z)}px) rotate(${f1(k.r)}deg) scale(${f3(1 + k.z / 900)})` })), o); busy = performance.now() + w + F.dur * 1000 };
    let W = innerWidth; const start = () => { lay(); layer.classList.remove('arr-wait') }; layer.classList.add('arr-wait');
    arrive(a, () => { start(); const q = rng(31 + n); P.forEach((p, i) => { const F = flight({ z0: 46 + q() * 34, v0: 90, g: 1900, e: .42, tail: .34 }); move(p, F, a.offsetWidth - p.x + 90 + q() * 60, -30 + q() * 50, (kind === 'slice' ? 150 : 260) * (q() < .5 ? -1 : 1) * (.6 + q() * .7), n * 110 + (P.length - 1 - i) * 62) }) }, start);
    addEventListener('resize', () => { if (innerWidth !== W && P.length) { W = innerWidth; lay() } }); document.fonts?.ready.then(() => P.length && performance.now() > busy && lay());
    a.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || performance.now() < busy || S.reduced) return; P.forEach((p, i) => move(p, flight({ v0: 200 + 50 * (i % 3), g: 1900, e: .36, tail: .1 }), 0, 0, i % 2 ? 24 : -20, i * 34)) });
  }

  /* ---------- 3. product headers: the fall itself is in the style sheet (arr-land), so it starts with the first paint and never jumps back.
     Here: the shadow that belongs to it, and the loose goods that jump when it lands ---------- */
  header(); function header() {
    const box = $('.p-hero .p-art'), im = box && $('.art', box); if (!im || scrollY > 60) return;
    const own = im.getAnimations().find(a => a.animationName?.startsWith('arr-land')), from = window.navigation?.activation?.from?.url, home = new URL(root || './', location.href).pathname, HIT = 280;
    const jump = (at, f) => setTimeout(() => { if (S.reduced) return; const a = box.getBoundingClientRect(), cx = a.left + a.width * .5, cy = a.top + a.height * .6; $$('.stray:not([hidden])').map(s => { const r = s.children[1].getBoundingClientRect(); return [s, Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy)] }).forEach(([s, d], i) => { const F = flight({ v0: f * (1 - .5 * clamp(d / (PH ? 420 : 1000))) * (.8 + i * 7 % 5 / 10) * (PH ? .72 : 1), g: 2300, e: .34 }), o = { duration: F.dur * 1000, delay: d * .16 };
      play(s.children[1], F.out.map(({ s, z }) => ({ offset: Math.min(1, s / F.dur), translate: `${f1(z * .06)}px ${f1(-z)}px` })), o); play(s.children[0], F.out.map(({ s, z }) => ({ offset: Math.min(1, s / F.dur), translate: `${f1(z * .4)}px ${f1(z * .3)}px`, opacity: f3(1 / (1 + z / 50)) })), o) }) }, Math.max(0, at));
    // the home page's own pod or cake is on its way here (view transition): it needs no second landing
    if (from && im.src.includes('/gl/') && 'CSSViewTransitionRule' in window && new URL(from).pathname === home) { own?.cancel(); im.style.animation = 'none'; return void jump(430, 260) }
    if (!own) return;
    const go = () => { const t = own.currentTime || 0; if (t > HIT - 40) return; const h = parseFloat(getComputedStyle(im).getPropertyValue('--fall')) || 50; shade(box, im, h, own, HIT); jump(HIT - t, 420) };
    if (im.complete) im.naturalWidth ? go() : own.finish(); else { own.pause(); own.currentTime = 0; const on = () => { own.play(); scrollY < 60 ? go() : own.finish() }; im.addEventListener('load', on, { once: true }); im.addEventListener('error', on, { once: true }) }   // a slow line: it falls when it is there
  }
  // the shadow of the picture while it is off the ground: the same outline, dark, soft and further away the higher it is.
  // It is made from a tiny copy decoded beside the main thread; if that comes too late, the picture falls without it
  function shade(box, im, z, own, HIT) { const q = .16, M = 60, w = im.offsetWidth, h = im.offsetHeight, nr = im.naturalWidth / im.naturalHeight, iw = Math.min(w, h * nr), ih = iw / nr; if (!window.createImageBitmap) return;
    fetch(im.currentSrc || im.src, { cache: 'force-cache' }).then(r => r.blob()).then(f => createImageBitmap(f, { resizeWidth: Math.ceil(iw * q), resizeHeight: Math.ceil(ih * q) })).then(pic => { const t = own.currentTime ?? 999; if (t > HIT - 60 || scrollY > 60) return pic.close();
    const c = document.createElement('canvas'); c.width = Math.ceil((w + M * 2) * q); c.height = Math.ceil((h + M * 2) * q); const g = c.getContext('2d'); g.shadowColor = '#2A1C06'; g.shadowBlur = 5; g.shadowOffsetX = 3000; g.drawImage(pic, (M + (w - iw) / 2) * q - 3000, (M + (h - ih) / 2) * q, iw * q, ih * q); pic.close();
    c.className = 'arr-shade'; c.setAttribute('aria-hidden', 'true'); c.style.cssText = `left:${im.offsetLeft - M}px;top:${im.offsetTop - M}px;width:${w + M * 2}px;height:${h + M * 2}px`; box.prepend(c);
    const at = (k, o) => ({ transform: `translate(${f1(9 + z * .5 * k)}px,${f1(13 + z * .5 * k)}px) scale(${f3(.985 + .02 * k)})`, opacity: o }), a = play(c, [{ ...at(1, .2), offset: 0 }, { ...at(1, .2), offset: .14, easing: 'cubic-bezier(.33,0,.67,.33)' }, { ...at(0, .3), offset: .65 }, { ...at(0, 0), offset: 1 }], { duration: 430, fill: 'both' }), bye = () => c.remove(); a.currentTime = t; a.finished.then(bye, bye) }).catch(() => { }) }

  /* ---------- 2. piles ---------- */
  // where there are slices in each photo: 16 x 12 cells, one hex word a row
  const MAP = { light: '01000fe01ff83ffc3ffe3ffe7fff7ffe7ffe3ffc00f80010', golden: '01000ff01ffc3ffefffe7ffffffefffe7ffc7ff80fe00080', red: '000007f03ff83ffc7ffe7ffefffffffe7fff1ffe1e7c0010', pale: '03f81ffe3ffe3ffe7ffe7ffe7ffe7ffe7ffe1ffe1ffc03e0', dark: '08003ff07ffcfffe7fffffff7ffe7ffe3ffc3ff80fe00000', broad: '04000ff81ffc1ffc1ffe7ffe7fff7ffe1ffe1ffe07f80480', mixed: '00001fe03ff03ff87ffc7ffc7ffc3ffc3fff0ffe1ffc02c0', halves: '04800fe01ff83ff87ffefffefffe7ffc7ff83ff81ff00180' };
  const inMap = (m, x, y) => { const c = clamp(x * 16 | 0, 0, 15), r = clamp(y * 12 | 0, 0, 11); return parseInt(m.substr(r * 4, 4), 16) >> 15 - c & 1 };
  const WIDE = { broad: 1.2, mixed: 1.1, halves: 1 };     // the coarse cuts have bigger slices
  let SLICES = null; const SW = 150, SH = 70, SN = 6;       // loose slices in the colours of each pile (goods_arrive.py)
  const running = new Set(); let raf = 0; const loop = t => { raf = 0; for (const p of running) p.frame(t); if (running.size) raf = requestAnimationFrame(loop) };
  let blob = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, .9], [.45, .55], [.75, .16], [1, 0]].forEach(([o, a]) => f.addColorStop(o, `rgba(42,28,6,${a})`)); g.fillStyle = f; g.fillRect(0, 0, 64, 64); blob = () => c; return c };
  const lens = (g, x, y, l, w, r) => { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(-l / 2, 0); g.quadraticCurveTo(-l * .1, -w, l / 2, -w * .1); g.quadraticCurveTo(l * .06, w, -l / 2, 0); g.fill(); g.restore() };

  // four stencils of a ragged patch of slices, drawn once and used for every pile
  let masks = () => { const n = 128, q = n / 2.7, c = document.createElement('canvas'), g = c.getContext('2d'), r = rng(77); c.width = n * 4; c.height = n; g.fillStyle = '#000';
    for (let k = 0; k < 4; k++) { g.save(); g.translate(n * (k + .5), n / 2); g.beginPath(); g.ellipse(0, 0, q * .56, q * .54, 0, 0, 7); g.fill(); for (let j = 0; j < 9; j++) { const a = j / 9 * 6.283 + r() * .5, d = q * (.42 + r() * .2); lens(g, Math.cos(a) * d, Math.sin(a) * d, q * (.9 + r() * .4), q * .2, a + (r() - .5) * 2.4) } g.restore() } const v = [c, n]; masks = () => v; return v };
  let cutAt = 0;
  /* All positions are rounded to the screen's own pixels, as the browser does with the photo, so that the two are the same picture.
     whole: the place is empty and the pile is made. Only single slices ever fall; each one that lands uncovers a patch of the photo under it, lowest first.
     Otherwise the pile stands from the first paint, and one good handful lands on it so that it gives. */
  function pour(im, order, whole) {
    const lot = im.closest('.lot'), key = (im.currentSrc || im.src).match(/([a-z]+)-\d+\.webp/)?.[1], m = MAP[key]; let over = false, cv;
    const stop = () => { if (over) return; over = true; running.delete(run); im.classList.remove('arr-wait'); if (cv) { cv.remove(); cv.width = 0 } [run.atlas, run.pile].forEach(c => c && (c.width = 0)) };
    const run = { lot, stop, frame: null }, r = rng(key ? key.charCodeAt(0) * 31 + key.length : 1); if (!m || !im.offsetWidth) return stop();
    const ratio = im.naturalWidth / im.naturalHeight, css = getComputedStyle(im), BW = parseFloat(css.width), BH = parseFloat(css.height), iw = Math.min(BW, BH * ratio), ih = iw / ratio, small = innerWidth <= 800, up = small ? 30 : 46, edge = lot.getBoundingClientRect(), sx = Math.floor(clamp(Math.min(edge.left, document.documentElement.clientWidth - edge.right), 0, small ? 15 : 27)), dn = 12, D = Math.min(devicePixelRatio || 1, 2), px = v => Math.round(v * D), ix = edge.left + (BW - iw) / 2, top = edge.top + scrollY, iy = top + BH - ih, ox = (px(ix) - px(edge.left - sx)) / D, oy = (px(iy) - px(top - up)) / D, PW = px(ix + iw) - px(ix), PZ = px(iy + ih) - px(iy), G = 4300, V = 320;
    let cells = 0; for (let i = 0; i < 192; i++) cells += inMap(m, (i % 16 + .5) / 16, ((i / 16 | 0) + .5) / 12); const s = Math.sqrt(iw * ih * cells / 192 / 40), L = s * 1.7 * (WIDE[key] || 1), fat = WIDE[key] ? 1.15 : 1, H = [], P = [], mid = iw / 2;
    // patches of the photo: a loose honeycomb over the pile. They overlap, and together they are the photo
    if (whole) for (let y = s * .3, j = 0; y < ih + s * .3; y += s * .86, j++) for (let x = (j % 2 ? .75 : .25) * s; x < iw + s * .3; x += s) { const u = x / iw, v = y / ih, near = [[0, 0], [.05, 0], [-.05, 0], [0, .06], [0, -.06]].some(([a, b]) => u + a > 0 && u + a < 1 && v + b > 0 && v + b < 1 && inMap(m, u + a, v + b)); if (near) { const X = Math.round((x + (r() - .5) * s * .2) * D), Y = Math.round((y + (r() - .5) * s * .2) * D); H.push({ X, Y, x: X / D, y: Y / D, q: (1 - y / ih) * 1.25 + Math.abs(x - mid) / iw * .28 + (r() - .5) * .2 }) } }
    H.sort((a, b) => a.q - b.q);
    // one slice: where it lands and when. It leaves the hand near the middle, already on its way, and the heap spreads it
    const slice = (x, y, T, k, e, stay, flat = 1.2) => { for (let t = 0; t < 7 && !(inMap(m, x / iw, y / ih) && inMap(m, x / iw, y / ih + .05)); t++) { x = lerp(x, mid, .16); y = lerp(y, ih * .5, .16) } const top = 8 - oy + r() * (up + (BH - ih) * .5) * .8, h = Math.max(24, y - top), t = (Math.sqrt(V * V + 2 * G * h) - V) / G * 1000, B = 2 * e * (V + G * t / 1000) / G * 1000, g = r() + r() - 1;
      P.push({ x, y, h, T: t, t0: T - t, B, e, stay, k: k * (.86 + r() * .3), x0: mid + g * iw * .16 + (x - mid) * .22, a: (r() * 2 - 1) * flat + (r() < .5 ? 0 : 3.14), spin: (r() - .5) * 5, tip: r() * 6.28, i: r() * SN | 0, f: r() < .5 ? -1 : 1, z: P.length }) };
    const spot = (lo, hi) => { for (let t = 0; t < 60; t++) { const u = .2 + r() * .6, v = lo + r() * (hi - lo); if (inMap(m, u, v)) return [u * iw, v * ih] } return [mid, ih * .5] };
    const FIRST = 210, POUR = 400; let end;
    if (whole) { H.forEach((p, i) => { const k = i / H.length; p.t = FIRST + 40 + POUR * Math.pow(k, .92); slice(lerp(p.x, mid, .1) + (r() - .5) * s * .4, p.y + (r() - .5) * s * .3, p.t, 1, .1 + r() * .12, 45); if (small ? i % 3 === 1 : i % 2) slice(lerp(p.x, mid, .12) + (r() - .5) * s, p.y + (r() - .3) * s * .8, p.t + 12 + r() * 40, .92, .12 + r() * .14, 35) });
      for (let i = 0; i < 5; i++) slice(...spot(.2, .5), FIRST + POUR + 26 + i * 17, 1.08, .22, 40, .5); end = 860 }
    else { for (let i = 0; i < 17; i++) slice(...spot(.16, .36 + i % 3 * .1), FIRST + 20 + i * 15 + r() * 24, 1.3, .2 + r() * .1, 110, .6); end = 880 }
    const cw = Math.ceil(s * 1.35 * D) * 2, cols = Math.max(1, Math.min(H.length, Math.floor(2048 / cw))), row = Object.keys(MAP).indexOf(key), mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return [c, c.getContext('2d')] };
    let at, pile, pg, laid = 0;
    const make = pic => { let g; [at, g] = mk(cols * cw, Math.ceil(H.length / cols) * cw); [pile, pg] = mk(PW, PZ); run.atlas = at; run.pile = pile; const [M, n] = masks(); g.imageSmoothingQuality = 'high'; H.forEach((p, i) => { p.u = i % cols * cw; p.v = (i / cols | 0) * cw; g.drawImage(M, (i % 4) * n, 0, n, n, p.u, p.v, cw, cw) });
      g.globalCompositeOperation = 'source-atop'; H.forEach(p => { const c = cw / 2, x0 = Math.max(0, p.X - c), y0 = Math.max(0, p.Y - c), w = Math.min(PW, p.X + c) - x0, h = Math.min(PZ, p.Y + c) - y0; g.save(); g.beginPath(); g.rect(p.u, p.v, cw, cw); g.clip(); g.globalCompositeOperation = 'source-in'; g.drawImage(pic, x0 * pic.width / PW, y0 * pic.height / PZ, w * pic.width / PW, h * pic.height / PZ, p.u + x0 - p.X + c, p.v + y0 - p.Y + c, w, h); g.restore() }); pic.close?.() };
    cv = document.createElement('canvas'); cv.className = 'arr-pour'; cv.setAttribute('aria-hidden', 'true'); cv.width = Math.ceil((BW + sx * 2) * D); cv.height = Math.ceil((BH + up + dn) * D); cv.style.cssText = `left:${-sx}px;top:${-up}px;width:${cv.width / D}px;height:${cv.height / D}px`; const c = cv.getContext('2d');
    let t0 = 0, pic = null, bye = false; const put = (a, k, l, x, y) => { const q = Math.cos(a) * D, w = Math.sin(a) * D; c.setTransform(q * k, w * k, -w * l, q * l, (ox + x) * D, (oy + y) * D) };
    run.frame = t => { if (scrollY > foot) return stop(); if (!pic || !SLICES?.naturalWidth) { if (t > born + 1500 || SLICES?.complete && !SLICES.naturalWidth) stop(); return } if (whole && !at) { if (cutAt !== t) { cutAt = t; make(pic) } return } if (!cv.parentNode) lot.append(cv);
      t0 ||= Math.max(born + order * 85, t); const n = t - t0; if (n < 0) return; if (n >= end) return stop(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, cv.width, cv.height);
      if (!bye && n > end - 125) { bye = true; im.classList.remove('arr-wait'); play(cv, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }) }      // the photo itself, under exactly the same picture
      if (!whole) { if (!run.gave && n > FIRST + 45) { run.gave = true; play(im, [['1 1', 0], ['1.016 .94', .16], ['1.012 .955', .34], ['.994 1.016', .56], ['1.003 .994', .78], ['1 1', 1]].map(([v, o]) => ({ scale: v, offset: o })), { duration: 560, easing: 'ease-out' }) } }
      else { const full = clamp((n - FIRST) / POUR), w = iw * lerp(.3, .86, full), h = ih * lerp(.1, .2, full); c.setTransform(D, 0, 0, D, (ox + mid + 5) * D, (oy + ih * .87) * D); c.globalAlpha = .5 * clamp((n - FIRST + 120) / 200); c.drawImage(blob(), -w / 2, -h / 2, w, h);      // one shadow on the floor, as wide as the heap is by now
        c.setTransform(1, 0, 0, 1, 0, 0); while (laid < H.length && n > H[laid].t + 60) { const p = H[laid++]; pg.drawImage(at, p.u, p.v, cw, cw, p.X - cw / 2, p.Y - cw / 2, cw, cw) } const X = Math.round(ox * D), Y = Math.round(oy * D); c.globalAlpha = 1; c.drawImage(pile, X, Y);
        for (let i = laid; i < H.length && n > H[i].t; i++) { const p = H[i], k = clamp((n - p.t) / 60); c.drawImage(at, p.u, p.v, cw, cw, X + p.X - cw / 2, Y + p.Y - cw / 2 - Math.round((1 - k) * (1 - k) * s * .45 * D), cw, cw) } }
      // shadows of what is still in the air: only on the heap, never on the empty page beside it
      if (whole) { c.globalCompositeOperation = 'source-atop'; for (const p of P) { const q = (n - p.t0) / p.T; if (q <= .4 || q >= 1 || small && p.z % 2) continue; c.globalAlpha = .34 * q; const w = L * p.k * 1.25; c.setTransform(D, 0, 0, D, (ox + p.x + (1 - q) * 12 + 3) * D, (oy + p.y + (1 - q) * 12 + 4) * D); c.drawImage(blob(), -w / 2, -w * .24, w, w * .48) } c.globalCompositeOperation = 'source-over' }
      for (const p of P) { const q = n - p.t0; if (q < 0) continue; let x = p.x, y = p.y, a = p.a, k = 1, o = 1, f = .92; const u = q / 1000;
        if (q < p.T) { const e = q / p.T; y = p.y - p.h + V * u + G * u * u / 2; x = lerp(p.x0, p.x, e * .9); a += p.spin * (1 - e) + .12 * p.f; k = 1.16 - .16 * e; f = lerp(Math.cos(p.tip + e * 5), .92, e * e); if (Math.abs(f) < .5) f = f < 0 ? -.5 : .5; o = Math.min(1, q / 30) }
        else { const b = q - p.T; if (b < p.B) { const e = b / p.B; y = p.y - p.h * p.e * p.e * 4.6 * e * (1 - e); x = lerp(p.x0, p.x, .9 + .1 * e); a += .12 * p.f * (1 - e) * (1 - 2 * e) } else { o = 1 - (b - p.B - p.stay) / 120; if (o <= 0) continue; o = Math.min(1, o) } }
        c.globalAlpha = o; const w = L * p.k * k; put(a, p.f, f * fat, x, y); c.drawImage(SLICES, p.i * SW, row * SH, SW, SH, -w / 2, -w * SH / SW / 2, w, w * SH / SW) } };
    const born = performance.now() + 40, foot = im.getBoundingClientRect().bottom + scrollY, use = v => { if (over) { v.close?.(); return } pic = v; raf ||= requestAnimationFrame(loop) }; running.add(run);
    if (!whole) use(im); else if (window.createImageBitmap) fetch(im.currentSrc || im.src, { cache: 'force-cache' }).then(r => r.blob()).then(f => createImageBitmap(f, { resizeWidth: PW, resizeHeight: PZ, resizeQuality: 'high' })).then(use, () => use(im)); else use(im) }

  if (!home) {
    const lots = $$('.lot'); if (lots.length) { SLICES = new Image(); SLICES.decoding = 'async'; SLICES.src = root + 'gl/arrive-slices.webp' }
    const ready = (im, f, no) => { const ok = () => im.decode().then(f, no); if (im.complete && im.currentSrc) return im.naturalWidth ? ok() : no(); im.loading = 'eager'; im.addEventListener('load', ok, { once: true }); im.addEventListener('error', no, { once: true }) };
    lots.forEach((l, i) => { const im = $('img', l); if (!im) return; const col = () => lots.filter(o => Math.abs(o.offsetTop - l.offsetTop) < 4).indexOf(l); let live = true; const off = () => { live = false; im.classList.remove('arr-wait') };
      l.addEventListener('focusin', () => running.forEach(p => p.lot === l && p.stop()));      // whoever walks along with the Tab key sees every pile complete
      if (below(im)) { im.classList.add('arr-wait'); im.addEventListener('error', off, { once: true }); arrive(im, () => ready(im, () => live && !l.hidden && im.getBoundingClientRect().bottom > 0 ? pour(im, col(), true) : off(), off), off, { up: .1, deep: 84, focus: l }) }
      else if (scrollY < 60 && im.getBoundingClientRect().top < innerHeight - 60) ready(im, () => setTimeout(() => live && !l.hidden && pour(im, col() + 1, false), 160), off);    // seen at once: it is never taken away
      finish.push(off) });
    // the filter and the close-up photograph the page for their own movement: everything has to stand before that
    const calm = () => { running.forEach(p => p.stop()) }; finish.push(calm);
    addEventListener('click', e => { if (e.target.closest?.('.filter button')) finishAll(); else { const l = e.target.closest?.('.lot'); if (l) { running.forEach(p => p.lot === l && p.stop()); live.forEach(a => l.contains(a.effect?.target) && a.finish()) } } }, true);
    let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; calm() } }); addEventListener('pagehide', calm); addEventListener('pageswap', calm);
  }

  /* ---------- 1. the footer ---------- */
  later(sign); function sign() {
    const el = $('.sign'), foot = $('.foot'), word = el && $('span', el), petals = el ? $$('path', el) : []; if (!word || petals.length !== 8) return;
    const text = word.textContent, TO = [0, 45, 90, 135, 180, -135, -90, -45], ORDER = [0, 1, 7, 2, 6, 3, 5, 4];   // a bud pointing up; each petal comes out from under its neighbour
    let L = [], P = -1, base = .85, goal = 1, fresh = true, last = -1, hx = 0, ht = 0;
    // letters one by one, but exactly where the type puts them (its kerning included)
    function split() { word.textContent = text; const n = word.firstChild, r = document.createRange(), em = parseFloat(getComputedStyle(word).fontSize), x0 = word.getBoundingClientRect().left, X = [...text].map((_, i) => { r.setStart(n, i); r.setEnd(n, i + 1); return r.getBoundingClientRect().left - x0 });
      word.replaceChildren(...[...text].map(c => Object.assign(document.createElement('b'), { textContent: c }))); const k = [...word.children], got = k.map(e => e.offsetWidth && e.getBoundingClientRect()); let sum = 0; k.forEach((e, i) => { const d = X[i] - (got[i].left - x0) - sum; sum += d; e.style.marginLeft = (d / em).toFixed(4) + 'em' });
      const probe = document.createElement('i'); probe.style.cssText = 'display:inline-block;width:0;height:0'; word.append(probe); const w = word.getBoundingClientRect(); base = clamp((probe.getBoundingClientRect().bottom - w.top) / em, .6, 1); probe.remove(); word.style.setProperty('--ground', `${(w.height / em - base - .022).toFixed(3)}em`); word.style.setProperty('--base', base.toFixed(3) + 'em');
      L = k.map((e, i) => ({ e, a: L[i]?.a || 0, w: L[i]?.w || 0, x: got[i].left - x0 + got[i].width / 2, half: got[i].width * .4, was: '' })); last = -1; P = P < 0 ? P : P - 1e-6 }
    const u_ = (p, a, b) => clamp((p - a) / (b - a));
    function draw(p) {
      petals.forEach((e, i) => { const n = ORDER.indexOf(i), u = u_(p, n * .05, n * .05 + .32), s = u - 1, o = u <= 0 ? 0 : 1 + 2.3 * s * s * s + 1.3 * s * s; e.setAttribute('transform', u >= 1 ? `rotate(${i * 45})` : `rotate(${(TO[i] - 45 * Math.sign(TO[i]) * (1 - o)).toFixed(2)}) scale(${(lerp(.45, 1, o) * Math.min(1, u * 4)).toFixed(4)})`) });
      word.classList.toggle('arr-rise', p < 1);
      L.forEach((l, i) => { const u = u_(p, .12 + i * .068, .46 + i * .068); let y = 0, lean = 0; if (u < .64) { const s = u / .64; y = 1.02 - 1.075 * (1 - Math.pow(1 - s, 2.4)); lean = -5 * (1 - s) } else if (u < .88) y = -.055 * (1 - ((u - .64) / .24) ** 2); l.y = y; l.lean = lean; put(l) }) }
    function put(l) { const a = l.a + l.lean, c = l.a > 0 ? l.half : -l.half, t = !l.y && !a ? '' : l.a ? `translate(${c.toFixed(2)}px,${l.y.toFixed(4)}em) rotate(${a.toFixed(3)}deg) translate(${(-c).toFixed(2)}px,0)` : `translate(0,${l.y.toFixed(4)}em) rotate(${a.toFixed(3)}deg)`; if (t !== l.was) { l.was = t; l.e.style.transform = t } }
    // how far: from the name's top edge coming in (above the phone's call bar) to a little before the end of the page. At the end it is always complete
    function aim() { const f = foot.getBoundingClientRect(), s = el.getBoundingClientRect(), left = f.bottom - innerHeight, all = f.bottom - s.top - (PH && bar ? bar.offsetHeight : 0); const from = all - s.height * .42; return clamp((from - left) / Math.max(40, from - 8)) }
    new ResizeObserver(() => fresh = true).observe(document.body); addEventListener('resize', () => fresh = true); let done = false;
    S.tick(el, dt => { if (done) return; if (scrollY !== last || fresh) { last = scrollY; fresh = false; goal = aim() } if (P < 0) { P = goal; draw(P) } else if (P !== goal) { const d = goal - P, s = Math.max(Math.abs(d) * (1 - Math.exp(-dt * 7)), dt * .3); P = s >= Math.abs(d) ? goal : P + Math.sign(d) * s; draw(P) }
      for (const l of L) if (l.a || l.w) {   // a block rocking on its edge: it tips, falls back, knocks over to the other edge, and stands
        const was = l.a; l.w -= Math.sign(l.a || l.w) * 210 * dt; l.a = clamp(l.a + l.w * dt, -9, 9); if (Math.abs(l.a) === 9) l.w *= -.2; if (was && was > 0 !== l.a > 0) l.w *= .56; if (Math.abs(l.a) < .12 && Math.abs(l.w) < 9) l.a = l.w = 0; put(l) } });
    el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || P < 1 || done) return; const x = e.clientX - word.getBoundingClientRect().left, dt = (e.timeStamp - ht) / 1000, v = dt > 0 && dt < .1 ? (x - hx) / dt : 0; for (const l of L) if (v && Math.min(hx, x) < l.x + l.half && Math.max(hx, x) > l.x - l.half) { const k = clamp(v * .028, -52, 52); if (Math.abs(k) > Math.abs(l.w)) l.w = k; if (!l.a) l.a = Math.sign(k) * .02 } hx = x; ht = e.timeStamp });
    const full = () => { L.forEach(l => l.a = l.w = 0); P = 1; draw(1) }; finish.push(() => { full(); last = -1 }); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => { done = e.matches; if (done) full() });
    split(); document.fonts?.ready.then(split); document.fonts?.addEventListener?.('loadingdone', split); addEventListener('resize', () => { if (L.length) split() });
  }

  addEventListener('beforeprint', finishAll); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => e.matches && finishAll());
  addEventListener('pageshow', e => { if (e.persisted) { running.forEach(p => p.stop()); live.forEach(a => a.finish()) } });
})();

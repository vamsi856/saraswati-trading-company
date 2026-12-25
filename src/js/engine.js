/* Stage: one rAF loop and smoothed scroll progress for every scene. Native scrolling is never hijacked.
   Stage.scene(el, p => {}, {pre}) p runs 0..1 while the sticky child of el is held (pre:true adds the approach: -1..0).
   Stage.tick(el, (dt, t) => {}) runs each frame only while el is on screen. Stage.reduced / Stage.phone are live flags. */
(() => {
  // Decided by the small script in <head> (build.py LIVE), before anything is painted.
  const live = /(^| )(live|low)( |$)/.test(document.documentElement.className); // low: it would be live, but the window is too low just now
  const mq = matchMedia('(prefers-reduced-motion: reduce)'), ph = matchMedia('(max-width: 800px)');
  const scenes = [], ticks = []; let y = scrollY, last = 0, vh = innerHeight;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const S = window.Stage = { get reduced() { return mq.matches }, get phone() { return ph.matches }, get y() { return y }, clamp, live, measure: () => measure(), snap: () => { y = scrollY }, // snap: no gliding after a jump
   
    map: (v, a, b) => clamp((v - a) / (b - a)), lerp: (a, b, t) => a + (b - a) * t,
    scene(el, fn, o = {}) { if (el) { scenes.push({ el, fn, o, p: null }); measure() } },
    tick(el, fn) { if (!el) return; const k = { fn, on: false }; ticks.push(k); new IntersectionObserver(e => { k.on = e[e.length - 1].isIntersecting }, { rootMargin: '10%' }).observe(el) } };
  function measure() { vh = innerHeight; for (const s of scenes) { const r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.h = r.height; const k = s.el.firstElementChild; s.v = k && getComputedStyle(k).position === 'sticky' ? k.offsetHeight : vh } }
  let rw = innerWidth, rh = innerHeight; addEventListener('resize', () => { if (ph.matches && innerWidth === rw && Math.abs(innerHeight - rh) < 120) return; rw = innerWidth; rh = innerHeight; measure() }); addEventListener('load', measure); new ResizeObserver(measure).observe(document.body);
  function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    y = S.reduced || Math.abs(scrollY - y) < .3 ? scrollY : y + (scrollY - y) * (1 - Math.exp(-dt * 11));
    for (const s of scenes) { let p = (y - s.top) / Math.max(1, s.h - s.v); if (s.o.pre && p < 0) p = Math.max(-1, (y - s.top) / vh); p = clamp(p, s.o.pre ? -1 : 0, 1); if (p !== s.p) { s.p = p; s.fn(p) } }
    if (!document.hidden) for (const k of ticks) if (k.on) k.fn(dt, t / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* Pictures that only decorate a later scene wait until the visitor is about one screen away (css: .near). The pinned page says itself when the samples come. */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('near'); io.unobserve(e.target) } }), { rootMargin: '100% 0px' });
  document.querySelectorAll('.home .pull,.home .faq').forEach(e => io.observe(e)); const pk = document.querySelector('.home .picker'); if (pk) { if (live) addEventListener('table-still', () => io.observe(pk)); else io.observe(pk) }

  /* The bar: out of the way on the way down, back on the way up, at the top, and whenever something in it has focus. */
  const bar = document.querySelector('.top'), nav = document.getElementById('nav'), order = document.getElementById('order'); if (!bar) return;
  let from = scrollY, hid = false; const show = v => { if (hid === !v) return; hid = !v; bar.classList.toggle('away', hid) };
  addEventListener('scroll', () => { const d = scrollY - from; if (scrollY < 90 || nav?.classList.contains('open') || bar.contains(document.activeElement) && document.activeElement.matches(':focus-visible')) { from = scrollY; return show(true) }
    if (Math.abs(d) < 8) return; from = scrollY; const o = ph.matches && order?.getBoundingClientRect(); show(d < 0 && !(o && o.top < vh * .4 && o.bottom > vh * .4)) }, { passive: true });
  bar.addEventListener('focusin', () => show(true));
})();

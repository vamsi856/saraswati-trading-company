/* Stage: one rAF loop and smoothed scroll progress for every scene. Native scrolling is never hijacked.
   Stage.scene(el, p => {}, {pre}) p runs 0..1 while the sticky child of el is held (pre:true adds the approach: -1..0).
   Stage.tick(el, (dt, t) => {}) runs each frame only while el is on screen. Stage.reduced / Stage.phone are live flags. */
(() => {
  const mq = matchMedia('(prefers-reduced-motion: reduce)'), ph = matchMedia('(max-width: 800px)');
  const scenes = [], ticks = []; let y = scrollY, last = 0, vh = innerHeight;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const S = window.Stage = { get reduced() { return mq.matches }, get phone() { return ph.matches }, get y() { return y }, clamp,
    map: (v, a, b) => clamp((v - a) / (b - a)), lerp: (a, b, t) => a + (b - a) * t,
    scene(el, fn, o = {}) { if (el) { scenes.push({ el, fn, o, p: null }); measure() } },
    tick(el, fn) { if (!el) return; const k = { fn, on: false }; ticks.push(k); new IntersectionObserver(e => { k.on = e[e.length - 1].isIntersecting }, { rootMargin: '10%' }).observe(el) } };
  function measure() { vh = innerHeight; for (const s of scenes) { const r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.h = r.height } }
  addEventListener('resize', measure); addEventListener('load', measure); new ResizeObserver(measure).observe(document.body);
  function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    y = S.reduced || Math.abs(scrollY - y) < .3 ? scrollY : y + (scrollY - y) * (1 - Math.exp(-dt * 11));
    for (const s of scenes) { let p = (y - s.top) / Math.max(1, s.h - vh); if (s.o.pre && p < 0) p = Math.max(-1, (y - s.top) / vh); p = clamp(p, s.o.pre ? -1 : 0, 1); if (p !== s.p) { s.p = p; s.fn(p) } }
    if (!document.hidden) for (const k of ticks) if (k.on) k.fn(dt, t / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

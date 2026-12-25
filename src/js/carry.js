/* What ties the scenes together on the live page. Does nothing on the still page and on inner pages.
   1. One ground colour under the whole page. It blends as a new scene comes up, so no scene starts with a hard edge.
   2. Things that travel: a bit of tamarind shell rolls down and stops beside the cake, and cake crumbs fall onto the empty pan. */
(() => {
  const S = window.Stage, $ = (s, r = document) => r.querySelector(s), main = $('#main'), stage = $('#stage'), pull = $('#tamarind'), cake = $('#oilcakes'), order = $('#order'); if (!S || !S.live || !main || !stage || !pull || !cake || !order) return;
  const { map, lerp, clamp } = S, TABLE = [241, 242, 240], STEPS = [[pull, [231, 211, 180]], [cake, [144, 169, 84]], [order, TABLE]], bar = $('.top'), ease = t => t * t * (3 - 2 * t);
  const ground = document.createElement('div'); ground.className = 'ground'; document.body.prepend(ground);
  const box = document.createElement('div'); box.className = 'carry'; box.setAttribute('aria-hidden', 'true'); main.append(box);

  // the shell bit is piece s2 of the pod art, so it is the same shell that just broke
  const ART = [770, 788, 377, 232], shell = document.createElement('div'); shell.className = 'shell'; shell.innerHTML = '<i></i><i></i>'; box.append(shell);
  const COL = ['#A98549', '#74562A', '#C9A868', '#8A6630', '#B08C50', '#6E5025', '#D9BC83', '#8C6A35', '#A98549'], crumbs = COL.map((c, i) => { const n = 5 + i % 3, r = 7 + i * 5 % 8, at = (f, ox, oy) => [...Array(n)].map((_, k) => { const a = k / n * 6.283 + i, q = r * (.75 + (i * 7 + k * 5) % 6 / 14); return `${(20 + ox + Math.cos(a) * q * f).toFixed(1)} ${(20 + oy + Math.sin(a) * q * .82 * f).toFixed(1)}` }).join('L'), p = at(1, 0, 0);
    const d = document.createElement('div'); d.innerHTML = `<svg><path d="M${p}Z" fill="#14160D" opacity=".2"/></svg><svg><path d="M${p}Z" fill="${c}" stroke="#4A3516" stroke-width="1.6" stroke-linejoin="round"/><path d="M${at(.62, -r * .16, -r * .2)}Z" fill="#E2C78C" opacity=".42"/><path d="M${at(.3, r * .22, r * .24)}Z" fill="#4A3516" opacity=".4"/></svg>`; box.append(d); return { el: d, x: ((i * 37) % 100) / 100 - .5, wait: (i * 29 % 100) / 100, spin: i % 2 ? 1 : -1, was: 0, shown: null } });

  let g = {}, w = 0, last = null, colour = '';
  function measure() {
    const m = main.getBoundingClientRect(), at = e => { const r = e.getBoundingClientRect(); return { x: r.left - m.left, y: r.top - m.top, w: r.width, h: r.height } }, b = at($('#cake-box')), pan = $('.scale-pan', order), k = !pan ? null : g.pan && $('.scale-box.strip,.scale-box.line') ? g.pan : at(pan);
    g = { off: m.top + scrollY, tops: STEPS.map(([e]) => at(e).y), cake: b, pan: k, text: S.phone ? 1e5 : at($('.words', cake)).x, vh: innerHeight, W: m.width }; w = S.phone ? 74 : 118; const f = w / ART[2]; shell.style.width = w + 'px'; shell.style.height = ART[3] * f + 'px';
    for (const i of shell.children) { i.style.backgroundSize = 2048 * f + 'px auto'; i.style.backgroundPosition = `${-ART[0] * f}px ${-ART[1] * f}px` } shell.children[0].style.translate = `${w * .05}px ${w * .07}px`; last = null }
  measure(); new ResizeObserver(measure).observe(main); addEventListener('load', measure);
  addEventListener('table-ready', () => { colour = ''; last = null }); addEventListener('table-still', () => { $('#scale-box')?.style.removeProperty('--ground'); stage.style.background = bar.style.background = '' });

  S.tick(main, () => {
    if (!document.documentElement.classList.contains('live')) return; const y = S.y; if (y === last) return; const down = last === null || y >= last; last = y; const vh = g.vh, top = i => (g.tops[i] + g.off - y) / vh;
    let c = TABLE; STEPS.forEach(([, to], i) => { const t = ease(map(-top(i), -.86, -.48)); if (t > 0) c = c.map((v, k) => lerp(v, to[k], t)) });
    const css = `rgb(${c.map(Math.round)})`; if (css !== colour) { colour = css; ground.style.background = bar.style.background = stage.style.background = css; $('#scale-box')?.style.setProperty('--ground', css); window.Table?.ground?.(...c) }
    // shell: rolls out of the tamarind scene, bounces twice, lies still at the cake's upper right
    const p = map(-top(1), -1.02, -.30), show = p > 0 && top(1) > -1.6; shell.style.visibility = show ? 'visible' : 'hidden'; if (show) { const b = g.cake, x1 = Math.min(b.x + b.w * (S.phone ? .86 : .93), g.W - w - 6, g.text - w - 14), y1 = b.y + b.h * (S.phone ? -.10 : .01), x0 = Math.min(g.W - w * 1.2, x1 + (S.phone ? 60 : 420)), y0 = g.tops[1] - vh * (S.phone ? .05 : .16), e = 1 - (1 - p) ** 2.2, hop = Math.abs(Math.sin(p * Math.PI * 2.5)) * (1 - p) ** 1.3 * vh * (S.phone ? .05 : .10); // phone: from below the last line of text, so it never covers a word
     
      shell.style.transform = `translate(${lerp(x0, x1, e).toFixed(1)}px,${(lerp(y0, y1, e) - hop).toFixed(1)}px)`; const turn = `rotate(${((1 - e) * 560 + 18).toFixed(1)}deg)`; shell.children[1].style.transform = turn; shell.children[0].style.transform = `translate(${hop * .4}px,${hop * .7}px) ${turn}` }
    // crumbs: fall from the cake to the pan and knock the scale as they land
    const q = map(-top(2), -1.05, -.34); for (const k of crumbs) { const t = map(q, k.wait * .42, k.wait * .42 + .58), on = t > 0 && t < 1 && !!g.pan; if (k.shown !== on) k.el.style.visibility = (k.shown = on) ? 'visible' : 'hidden';
      if (t >= 1 && k.was < 1 && down) { const s = $('#scale-box')?.scaleState; if (s) { s.pv += 26; s.nv += .1; s.awake = true } } k.was = t; if (!on) continue;
      const a = g.cake, b = g.pan, x0 = a.x + a.w * (.5 + k.x * .8), x1 = b.x + b.w * (.5 + k.x * .55), y0 = g.tops[2] - (S.phone ? vh * .02 : vh * .10 + k.wait * vh * .08), y1 = b.y + b.h * .32, f = clamp(t * 6); k.el.style.opacity = f; k.el.style.transform = `translate(${(lerp(x0, x1, t) - 20).toFixed(1)}px,${(lerp(y0, y1, t * t) - 20).toFixed(1)}px)`; const turn = `rotate(${(t * 210 * k.spin).toFixed(0)}deg) scale(${S.phone ? 1 : 1.45})`; k.el.children[1].style.transform = turn; k.el.children[0].style.transform = `translate(7px,10px) ${turn}` }
  });
})();

/* Scene 6: a round-dial trade scale. The enquiry form is the source of truth: this file only listens to the 'quote'
   event from app.js, and changes a quantity by writing to the real input and sending a real 'input' event.
   The dial is always truthful: ticks, numbers and needle are all drawn from the same range while it rescales.
   Also here: loose goods lying about on inner pages, and picture-to-picture page changes. Does nothing where its elements are missing. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], S = window.Stage; if (!S) return;
  const { clamp, lerp } = S, calm = () => S.reduced, root = $('link[rel=stylesheet][href$="style.css"]')?.getAttribute('href').replace('style.css', '') || '';
  const rng = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const SHEET = root + 'gl/slices-10.webp', f1 = v => v.toFixed(1);

  /* ---------- drawings shared by the scale and the loose goods ---------- */
  const COL = [['#8A5A2C', '#A87542', '#6E4520'], ['#7A4C22', '#99683A', '#603A18'], ['#9B6833', '#BD8850', '#7C5024']];
  function pod(i) { // a tamarind pod: bumpy tapered arc, lit along its top edge
    const [fill, lit, dark] = COL[i % 3], n = 5 + i % 3, R = 150 + 34 * (i % 4), half = (76 + 7 * (i % 3)) / R, w = 17 + i % 3, P = [];
    for (let k = 0; k <= 60; k++) { const t = k / 60, a = -Math.PI / 2 - half + 2 * half * t; P.push([a, w * Math.pow(Math.sin(Math.PI * clamp(t, .02, .98)), .38) * (.84 + .16 * Math.abs(Math.sin(Math.PI * n * t)))]) }
    const f = ([a, h], q) => `${f1((R + h * q) * Math.cos(a))} ${f1((R + h * q) * Math.sin(a) + R - 6)}`, line = (q, A = P) => A.map(p => f(p, q)).join('L'), back = q => [...P].reverse().map(p => f(p, q)).join('L');
    const e = f(P[0], 0).split(' ');
    return { d: `M${line(1)}L${back(-1)}Z`, body: `<path d="M${e[0]} ${e[1]}l-13 9" stroke="#5B3A1C" stroke-width="5" stroke-linecap="round"/><path d="M${line(1)}L${back(-1)}Z" fill="${fill}"/><path d="M${line(-.2)}L${back(-1)}Z" fill="${dark}"/><path d="M${line(.52, P.slice(7, 54))}" fill="none" stroke="${lit}" stroke-width="4" stroke-linecap="round" stroke-dasharray="26 9 12 9"/>` };
  }
  function disc(i) { // one pressed oilcake, seen from just above its edge
    const r = rng(40 + i), c = [['#8C6A35', '#A98549', '#74562A'], ['#7D5C2C', '#9A773F', '#664A21'], ['#8C6A35', '#B08C50', '#74562A']][i % 3]; let s = '';
    for (let k = 0; k < 34; k++) { const a = r() * 6.283, q = Math.sqrt(r()) * .92; s += `<ellipse cx="${f1(70 * q * Math.cos(a))}" cy="${f1(-13 + 17 * q * Math.sin(a))}" rx="${f1(1 + r() * 1.6)}" ry="${f1(.6 + r() * .6)}" fill="${['#D9BC83', '#6E5025', '#C9A868'][k % 3]}"/>` }
    return { d: 'M-72-13A72 18 0 0 1 72-13V9A72 18 0 0 1-72 9Z', body: `<path d="M-72-13V9A72 18 0 0 0 72 9V-13Z" fill="${c[0]}"/><path d="M20 4.3V26.3A72 18 0 0 0 72 9V-13A72 18 0 0 1 20 4.3Z" fill="${c[2]}"/><ellipse cy="-13" rx="72" ry="18" fill="${c[1]}"/><ellipse cy="-13" rx="50" ry="12.2" fill="none" stroke="#8F6D38" stroke-width="2.6"/><ellipse cy="-13" rx="26" ry="6.2" fill="none" stroke="#8F6D38" stroke-width="2.4"/>${s}` };
  }
  const MAJ = 'M0-13.4C-4-30-19.4-52-19.4-78C-19.4-92-11-100 0-100S19.4-92 19.4-78C19.4-52 4-30 0-13.4Z', MIN = 'M0-11.5C-4-25-15.4-42-15.4-62C-15.4-74-8.5-80.5 0-80.5S15.4-74 15.4-62C15.4-42 4-25 0-11.5Z';
  const flower = [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="${a % 90 ? MIN : MAJ}" transform="rotate(${a})"/>`).join('');

  /* ---------- the scale ---------- */
  const box = $('#scale-box'), q = $('#quote');
  if (box && q && window.quoteState) scale();
  function scale() {
    const CX = 320, CY = 536, PY = 246, H = 830, kinds = ['amchoor', 'tamarind', 'oilcakes'];
    const pods = [0, 1, 2, 3, 4, 5].map(pod), discs = [0, 1, 2].map(disc);
    const sym = [...Array(10)].map((_, i) => ['', 's'].map((s, j) => `<symbol id="sc-a${i}${s}" viewBox="0 0 260 120"><image href="${SHEET}" x="${-260 * (i % 5)}" y="${-120 * ((i / 5 | 0) + 2 * j)}" width="1300" height="480"/></symbol>`).join('')).join('')
      + pods.map((p, i) => `<g id="sc-t${i}">${p.body}</g><path id="sc-t${i}s" d="${p.d}" fill="#14160D" opacity=".2"/>`).join('') + discs.map((p, i) => `<g id="sc-o${i}">${p.body}</g><path id="sc-o${i}s" d="${p.d}" fill="#14160D" opacity=".2"/>`).join('');
    const HOUSING = 'M254 352L266 330H374L386 352A206 206 0 0 1 514 610C522 690 548 728 566 792Q568 806 552 806H88Q72 806 74 792C92 728 118 690 126 610A206 206 0 0 1 254 352Z';
    box.classList.add('ready');
    box.innerHTML = `<div class="scale-in"><svg class="scale-svg" viewBox="0 0 640 ${H}" role="img" aria-label="Drawing of a round-dial scale showing the total of your list"><defs>${sym}<clipPath id="sc-f"><circle cx="${CX}" cy="${CY}" r="178"/></clipPath></defs>
<g fill="#14160D" opacity=".09"><path d="${HOUSING}" transform="translate(23 14)"/><path id="sc-ps" d="M48 246C60 292 150 316 226 318V360H414V318C490 316 580 292 592 246A272 30 0 0 0 48 246Z"/></g>
<path d="M104 800H190V824H112ZM450 800H536L528 824H450Z" fill="#14160D"/>
<g id="sc-stem"><path d="M292 300H348V372H292Z" fill="#B9BDB0"/><path d="M292 300H308V372H292Z" fill="#F7F8F4"/><path d="M334 300H348V372H334Z" fill="#8F9486"/></g>
<path d="${HOUSING}" fill="#26311A"/><path d="M386 352A206 206 0 0 1 514 610C522 690 548 728 566 792Q568 806 552 806H470C500 760 470 700 452 676A206 206 0 0 0 386 352Z" fill="#1C2512"/><path d="M254 352L266 330H374L380 341H272L262 360A206 206 0 0 0 134 612C126 692 104 728 88 780L76 786C94 726 118 690 126 610A206 206 0 0 1 254 352Z" fill="#46572E"/>
<circle cx="${CX}" cy="${CY}" r="191" fill="#D5D9CB"/><path d="M${CX - 135} ${CY + 135}A191 191 0 0 1 ${CX + 135} ${CY - 135}L${CX + 126} ${CY - 126}A178 178 0 0 0 ${CX - 126} ${CY + 126}Z" fill="#fff"/><path d="M${CX - 135} ${CY + 135}A191 191 0 0 0 ${CX + 135} ${CY - 135}L${CX + 126} ${CY - 126}A178 178 0 0 1 ${CX - 126} ${CY + 126}Z" fill="#A9AE9D"/>
<circle cx="${CX}" cy="${CY}" r="178" fill="#DCE0D2"/><circle cx="${CX + 5}" cy="${CY + 7}" r="178" fill="#fff" clip-path="url(#sc-f)"/>
<g transform="translate(${CX} ${CY})"><g id="sc-ticks" stroke="#14160D"></g><g id="sc-nums" text-anchor="middle" fill="#14160D"></g><g fill="#FBC20F" transform="scale(.44)">${flower}</g>
<path d="M-9 0-3-172Q0-178 3-172L9 0 6 40Q12 58 0 62-12 58-6 40Z" id="sc-ns" fill="#14160D" opacity=".16"/><path d="M-9 0-3-172Q0-178 3-172L9 0 6 40Q12 58 0 62-12 58-6 40Z" id="sc-n" fill="#14160D"/><circle r="15" fill="#14160D"/><circle r="5" cx="-3" cy="-4" fill="#fff"/></g>
<g id="sc-pan"><path d="M48 246A272 30 0 0 1 592 246 272 34 0 0 1 48 246Z" fill="#CDD2C2"/><path d="M48 246A272 30 0 0 1 592 246C592 240 470 228 330 229 170 230 74 240 66 254Q50 251 48 246Z" fill="#AEB4A1"/><g id="sc-goods"></g>
<path d="M48 246A272 34 0 0 0 592 246C580 292 490 316 414 318H226C150 316 60 292 48 246Z" fill="#fff"/><path d="M592 246C580 292 490 316 414 318H352C450 306 508 292 540 263 576 256 591 250 592 246Z" fill="#D9DDCF"/><path d="M48 246A272 34 0 0 0 592 246" fill="none" stroke="#26311A" stroke-width="8" stroke-linecap="round"/><path d="M48 246A272 30 0 0 1 592 246" fill="none" stroke="#26311A" stroke-width="5" id="sc-back"/></g></svg>
<button type="button" class="scale-pan"></button><p class="scale-tip" aria-hidden="true">Press the pan<br>to add more</p></div><p class="scale-total" aria-hidden="true"></p><p class="vh" role="status"></p>`;
    const id = s => $('#sc-' + s, box), svg = $('svg', box), btn = $('.scale-pan', box), total = $('.scale-total', box), live = $('[role=status]', box);
    const ticks = id('ticks'), nums = id('nums'), needle = id('n'), nshade = id('ns'), pan = id('pan'), stem = id('stem'), pshade = id('ps'), goods = id('goods');
    // the far rim belongs behind the goods
    goods.before(id('back'));

    /* dial: angle = value / range. While the range changes, every tick slides and the next decade comes in. */
    const T = {}, N = {}; let drawn = 0;
    const say = v => v < 1000 ? String(v) : (v / 1000).toLocaleString('en-US') + ' t';
    function dial(R) {
      if (Math.abs(R / drawn - 1) < 1e-4) return; drawn = R; const seen = {}, k0 = Math.ceil(Math.log10(R / 100) - .55);
      for (let k = k0 + 4; k-- > k0;) { const s = 10 ** k, u = Math.log10(s * 360 / R / 3.6); let d = '', m = '';
        const big = clamp(u, 0, 1), a = 172, len = 9 + 15 * big, step = s * 360 / R; if (step < 360 || k === k0) for (let i = 0; i * step < 359.9; i++) { const top = i % 10 === 0 && (k < k0 + 3); if (top && i) continue; if (i === 0 && k !== k0) continue;
          const t = i * step * Math.PI / 180, l = i === 0 ? 24 : i % 5 === 0 && u < .9 ? len + 7 * (1 - big) : len, x = Math.sin(t), y = -Math.cos(t), z = `M${f1(x * a)} ${f1(y * a)}L${f1(x * (a - l))} ${f1(y * (a - l))}`; i === 0 ? m += z : d += z }
        const p = T[k - k0] ||= ticks.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')); p.setAttribute('d', d + m); p.setAttribute('stroke-width', f1(1.8 + 2.8 * big)); p.setAttribute('opacity', f1(clamp(1 + u * 2.2)));
        const o = clamp((u - .55) / .35); if (o > 0 && step < 360) for (let i = 1; i < 10 && i * step < 356; i++) { const v = i * s, g = i * step, w = o * clamp((354 - g) / 9), t = g * Math.PI / 180, txt = say(v), e = N[txt] ||= nums.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'text')); if (!e.textContent) e.textContent = txt;
          const fs = Math.min(29, 126 / txt.length) * (.7 + .3 * big); const ax = Math.sin(t), ay = -Math.cos(t), far = 144 - Math.abs(ax) * txt.length * fs * .26 - Math.abs(ay) * fs * .36; e.setAttribute('x', f1(ax * far)); e.setAttribute('y', f1(ay * far + fs * .36)); e.setAttribute('font-size', f1(fs)); e.setAttribute('opacity', w.toFixed(2)); seen[txt] = 1 } }
      const z = N['0'] ||= nums.appendChild(Object.assign(document.createElementNS('http://www.w3.org/2000/svg', 'text'), { textContent: '0' })); z.setAttribute('y', '-117'); z.setAttribute('font-size', 29); seen['0'] = 1;
      for (const t in N) if (!seen[t]) { N[t].remove(); delete N[t] }
    }

    /* goods: each product has its own heap, grown piece by piece so more kilos simply add pieces on top */
    const count = { amchoor: k => Math.min(56, Math.round(9 + 8.4 * Math.log10(1 + k) ** 1.1)), tamarind: k => Math.min(12, Math.round(3 + 1.7 * Math.log10(1 + k))), oilcakes: k => Math.min(8, Math.round(1 + 1.25 * Math.log10(1 + k))) };
    function slots(kind, n, cx, w) {
      const r = rng(kind.length * 77), out = []; if (kind === 'oilcakes') { const two = w > 200; for (let i = 0; i < n; i++) { const c = two ? i % 2 : 0, h = two ? i >> 1 : i; out.push({ x: cx + (two ? (c ? 74 : -74) : 0) + (r() - .5) * 13, y: 254 - h * 23.5, a: (r() - .5) * 3, s: 1, v: i % 3 }) } return out }
      const am = kind === 'amchoor', bin = 6, col = new Float32Array(120), thick = am ? 10.5 : 25, foot = am ? 34 : 60;
      for (let i = 0; i < n; i++) { let best = null; // of a few random spots take the lowest, minus a pull to the middle: that is how a poured heap finds its slope
        for (let t = 0; t < (am ? 7 : 4); t++) { const g = r() * 2 - 1, x = cx + g * (w / 2 - foot * .55), lo = Math.max(0, (x - foot) / bin | 0), hi = Math.min(119, (x + foot) / bin | 0); let l = 0, rr = 0, m = 0; for (let b = lo; b <= hi; b++) { const h = col[b]; m = Math.max(m, h); b < x / bin ? l += h : rr += h }
          const c = (hi - lo + 1) / 2, y = m * .5 + (l + rr) / c / 2 * .5, cost = y + Math.abs(x - cx) * (am ? .5 : .32); if (!best || cost < best.cost) best = { x, y, lo, hi, cost, tilt: clamp((l - rr) / c * .62, -30, 30) } }
        const { x, y, lo, hi, tilt } = best; for (let b = lo; b <= hi; b++) col[b] = Math.max(col[b], y + thick * (1.25 - .8 * Math.abs(b * bin - x) / foot));
        out.push({ x, y: (am ? 266 : 252) - y - r() * 4, a: tilt + (r() - .5) * (am ? 50 : 20), s: am ? .42 + r() * .08 : .86 + r() * .16, v: am ? [0, 1, 4, 7, 2, 8, 6, 3, 1, 5, 0, 7, 4, 9, 6][i % 15] : i % 6, f: r() < .5 ? -1 : 1 }) }
      return out }
    const shelf = kinds.reduce((o, k) => (o[k] = [], o), {}), G = {}; for (const k of kinds) { G[k] = document.createElementNS('http://www.w3.org/2000/svg', 'g') } goods.append(G.tamarind, G.oilcakes, G.amchoor);
    function make(kind, s) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), am = kind === 'amchoor', ref = am ? `sc-a${s.v}` : kind === 'tamarind' ? `sc-t${s.v}` : `sc-o${s.v}`, at = am ? ' x="-130" y="-60" width="260" height="120"' : '';
      g.innerHTML = `<use href="#${ref}s"${at}/><use href="#${ref}"${at}/>`; G[kind].append(g); const [b, c] = g.children; return { kind, g, b, c, x: 0, y: 0, a: 0, vy: 0, h: 0, hv: 0, mode: 'fall', o: 1, wait: 0 } }
    function put(i) { const s = i.slot, k = s.s, lift = i.mode === 'fall' ? 2 : 1, y = i.y - i.h; const m = `scale(${f1(k * 100) / 100 * (s.f || 1)} ${f1(k * 100) / 100})`, r = `rotate(${f1(i.a)})`;
      i.b.setAttribute('transform', `translate(${f1(i.x + 4 * lift)} ${f1(y + 5.6 * lift + i.h * .5)}) ${r} ${m}`); i.c.setAttribute('transform', `translate(${f1(i.x)} ${f1(y)}) ${r} ${m}`); if (i.o < 1) i.g.setAttribute('opacity', f1(Math.max(0, i.o))) }

    /* state: two springs (needle, pan), one eased range, and the falling pieces */
    const st = { kg: 0, on: 0, R: 100, lr: 2, n: 0, nv: 0, p: 0, pv: 0, press: 0, hand: 0, awake: true }; let list = [], leaving = [], moving = [];
    const rangeFor = k => { let r = 100; while (k >= r) r *= 10; return r };
    function arrange(jump) {
      const has = list.map(x => x.key), W = has.length === 1 ? { amchoor: 330, tamarind: 300, oilcakes: 290 } : has.length === 2 ? { amchoor: 300, tamarind: 240, oilcakes: 160 } : { amchoor: 250, tamarind: 180, oilcakes: 150 };
      const order = kinds.filter(k => has.includes(k)), sum = order.reduce((s, k) => s + W[k], 0), gap = order.length > 1 ? Math.min(6, (486 - sum) / (order.length - 1)) : 0; let x = CX - (sum + gap * (order.length - 1)) / 2, fresh = 0;
      for (const kind of kinds) { const it = list.find(l => l.key === kind), n = it ? Math.round(count[kind](Math.max(0, it.kg)) * (kind === 'amchoor' ? W[kind] / 330 : 1)) : 0, mine = shelf[kind];
        while (mine.length > n) { const i = mine.pop(); i.mode = 'gone'; i.vy = -260 - 200 * Math.random(); if (jump) i.g.remove(); else leaving.push(i) }
        if (!it) continue; const S_ = slots(kind, n, x + W[kind] / 2, W[kind]); x += W[kind] + gap;
        S_.forEach((s, i) => { let m = mine[i]; if (!m) { m = make(kind, s); m.slot = s; m.x = s.x + (Math.random() - .5) * 70; m.a = s.a + (Math.random() - .5) * 150; m.y = -90 - fresh * (kind === 'amchoor' ? 26 : 90) - Math.random() * 50; m.vy = 260; fresh++; mine.push(m) } m.slot = s; if (jump) { m.x = s.x; m.y = s.y; m.a = s.a; m.h = 0; m.mode = 'rest' } else if (m.mode === 'rest' && (Math.abs(m.x - s.x) + Math.abs(m.y - s.y) > .5)) m.mode = 'slide' }) }
      return fresh }
    const all = () => kinds.flatMap(k => shelf[k]);
    function paint() {
      const a = st.n * 360; needle.setAttribute('transform', `rotate(${a.toFixed(2)})`); nshade.setAttribute('transform', `translate(5 7) rotate(${a.toFixed(2)})`);
      const y = st.p.toFixed(1); pan.setAttribute('transform', `translate(0 ${y})`); stem.setAttribute('transform', `translate(0 ${y})`); pshade.setAttribute('transform', `translate(23 ${(14 + st.p).toFixed(1)})`); dial(10 ** st.lr) }
    const wantP = () => 5 * Math.min(1, st.on ? 1 : 0) + 3.2 * Math.log10(1 + st.on) + st.press * 26;
    function jump() { st.on = st.kg; st.R = rangeFor(st.kg); st.lr = Math.log10(st.R); st.n = st.on / st.R; st.nv = st.pv = 0; st.p = wantP(); all().forEach(put); paint() }
    function step(dt) {
      if (!st.awake) return; let busy = false; const falling = all().some(i => i.mode === 'fall' && !i.hit); if (!falling || st.hand) st.on = st.kg;
      st.R = rangeFor(st.on); const lt = Math.log10(st.R); st.lr += (lt - st.lr) * (1 - Math.exp(-dt * 5.5)); if (Math.abs(lt - st.lr) < .0008) st.lr = lt; else busy = true;
      const tn = clamp(st.on / 10 ** st.lr + st.press * (st.on ? .05 : .34) * (st.hand ? 1 : 0), 0, 1), tp = wantP();
      for (let s = 0; s < 2; s++) { const h = dt / 2; st.nv += (120 * (tn - st.n) - 11 * st.nv) * h; st.n += st.nv * h; if (st.n < -.02) { st.n = -.02; st.nv *= -.35 } st.pv += (120 * (tp - st.p) - 11 * st.pv) * h; st.p += st.pv * h; if (st.p > 46) { st.p = 46; st.pv *= -.3 } }
      if (Math.abs(st.nv) + Math.abs(tn - st.n) > .0006 || Math.abs(st.pv) + Math.abs(tp - st.p) > .06) busy = true; else { st.n = tn; st.p = tp; st.nv = st.pv = 0 }
      for (const i of all()) { if (i.mode === 'rest') { if (!i.h && !i.hv) continue; i.hv -= 1500 * dt; i.h += i.hv * dt; if (i.h <= 0) { i.h = 0; i.hv = 0 } busy = true; put(i); continue }
        const e = 1 - Math.exp(-dt * (i.mode === 'fall' ? 7 : 12)), s = i.slot; i.x += (s.x - i.x) * e; busy = true;
        if (i.mode === 'fall') { i.a += (s.a - i.a) * e * .8; i.vy += 2300 * dt; i.y += i.vy * dt; if (i.y >= s.y) { i.y = s.y; if (!i.hit) { i.hit = 1; st.on = Math.max(st.on, st.kg * all().filter(x => x.hit).length / all().length); const w = i.kind === 'amchoor' ? 13 : i.kind === 'tamarind' ? 40 : 105; st.pv += w; st.nv += w * .0032 } if (i.vy > 330) i.vy *= -.17; else i.mode = 'slide' } }
        else { i.y += (s.y - i.y) * e; i.a += (s.a - i.a) * e; if (Math.abs(s.x - i.x) + Math.abs(s.y - i.y) + Math.abs(s.a - i.a) < .3) { i.x = s.x; i.y = s.y; i.a = s.a; i.mode = 'rest' } }
        put(i) }
      for (const i of leaving) { i.vy += 500 * dt; i.y += i.vy * dt; i.a += 90 * dt * (i.slot.f || 1); i.o -= dt * 3.4; put(i); if (i.o <= 0) i.g.remove(); busy = true } leaving = leaving.filter(i => i.o > 0);
      paint(); if (!busy && !st.hand) st.awake = false }

    /* words */
    let sayT; const kgText = k => k >= 1000 ? `${(k / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 })} tonne${k === 1000 ? '' : 's'}` : `${k.toLocaleString('en-US')} kg`;
    let active = null; const rowOf = k => $(`[type=checkbox][name="${k}"]`, q)?.closest('.q-row'), nameOf = k => rowOf(k).dataset.p;
    function words(d) { const t = !d.list.length ? 'Nothing on the pan yet' : d.kg > 0 ? 'Total ' + kgText(d.kg) + ', dial up to ' + kgText(rangeFor(d.kg)) : box.classList.contains('used') ? 'Add a quantity' : 'Add a quantity or press the pan'; const [t1, t2] = t.split(', dial'); total.innerHTML = t2 ? `<span>${t1}</span><i>, dial${t2}</i><b hidden>${d.list.map(x => nameOf(x.key)).join(', ')}</b>` : `<span>${t}</span>`; total.classList.toggle('long', t.length > 42); clearTimeout(sayT); sayT = setTimeout(() => { if (live.textContent !== t) live.textContent = d.list.length ? t : '' }, 700);
      box.classList.toggle('has', !!d.list.length); $$('.q-row', q).forEach(r => r.classList.toggle('active', !!active && r === rowOf(active)));
      btn.setAttribute('aria-label', active ? `Add ${nextStep().toLocaleString('en-US')} ${unit()} of ${nameOf(active)}` : 'Press the pan') }
    const field = () => $('[type=number]', rowOf(active)), unit = () => $('select', rowOf(active)).value, KG = { kg: 1, quintal: 100, tonne: 1000 };
    function nextStep(down) { const n = +field().value || 0, u = KG[unit()], k = n * u - (down ? .5 * u : 0), s = k < 100 ? 10 : k < 1000 ? 50 : 500; return Math.max(1, Math.round(s / u)) }
    function add(dir = 1) { if (!active) return false; const f = field(), n = +f.value || 0, s = nextStep(dir < 0), v = clamp(+(dir > 0 ? Math.floor(n / s + 1e-9) * s + s : Math.ceil(n / s - 1e-9) * s - s).toFixed(3), 0, +f.max || 1e5); f.value = v || ''; f.dispatchEvent(new Event('input', { bubbles: true })); return v < 1e5 }

    addEventListener('quote', e => { const d = e.detail; const was = list.map(x => x.key), now = d.list.map(x => x.key), neu = now.find(k => !was.includes(k)); if (neu) active = neu; if (!active || !now.includes(active)) active = now[now.length - 1] || null;
      list = d.list; st.kg = Math.max(0, d.kg); arrange(calm()); st.awake = true; if (calm()) jump(); words(d); slip(d) });
    q.addEventListener('focusin', e => { const r = e.target.closest('.q-row'), k = r && $('[type=checkbox]', r); if (k?.checked) { active = k.name; words(window.quoteState()) } });

    /* press the pan: a tap is one step, holding climbs, pressing deeper climbs faster */
    let hold = 0, y0 = 0, deep = 0, t0 = 0, finger = false, before = null;   // a finger may be about to scroll: it counts only after 200ms of holding still, and a scroll puts the old number back
    const loop = () => { if (!st.hand) return; const d = clamp(deep + (performance.now() - t0) / 5200, .12, 1); st.press = Math.max(st.press, .3 + d * .5); st.awake = true; add(); hold = setTimeout(loop, lerp(270, 48, d)) };
    const release = e => { if (!st.hand) return; if (finger && active) { const f = field(); if (e?.type === 'pointercancel') { if (f.value !== before) { f.value = before; f.dispatchEvent(new Event('input', { bubbles: true })) } } else if (e?.type === 'pointerup' && f.value === before) add() } finger = false; clearTimeout(hold); const f = st.press; st.hand = 0; st.press = 0; st.awake = true; btn.classList.remove('down'); if (!calm()) { st.pv -= 150 * f; for (const i of all()) if (i.mode === 'rest') i.hv = (90 + 150 * Math.random()) * f } else jump() };
    btn.addEventListener('pointerdown', e => { if (e.button) return; btn.setPointerCapture(e.pointerId); y0 = e.clientY; t0 = performance.now(); deep = 0; st.hand = 1; st.press = .5; st.pv += 90; st.awake = true; btn.classList.add('down'); box.classList.add('used'); finger = e.pointerType === 'touch'; if (active) { before = field().value; if (finger) hold = setTimeout(loop, 200); else { add(); hold = setTimeout(loop, 380) } } if (calm()) st.press = 0 });
    btn.addEventListener('pointermove', e => { if (!st.hand || finger) return; deep = clamp((e.clientY - y0) / 90); if (!calm()) { st.press = clamp(.45 + deep * .55); st.awake = true } });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) btn.addEventListener(t, release); btn.addEventListener('contextmenu', e => e.preventDefault());
    btn.addEventListener('keydown', e => { const d = { Enter: 1, ' ': 1, ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); add(d); if (!calm()) st.pv += 110 * d; st.awake = true; box.classList.add('used') });
    btn.addEventListener('click', e => { if (!e.detail && !e.pointerType) add() }); // assistive technology

    /* the slip prints line by line above the send buttons, and shows exactly what they send */
    let el = $('#slip'); if (!el) { el = document.createElement('div'); el.id = 'slip'; el.className = 'slip'; el.hidden = true; el.innerHTML = '<h3>Your message</h3><pre></pre>' }
    const paper = document.createElement('div'), win = document.createElement('div'); paper.className = 'paper'; win.className = 'slip-win'; paper.append(...el.childNodes); const bad = document.createElement('p'); bad.className = 'slip-bad'; bad.hidden = true; paper.append(bad); win.append(paper); el.append(win); q.insertBefore(el, $('.acts', q)); const pre = $('pre', el);
    function slip(d) { const h0 = el.hidden ? 0 : paper.offsetHeight; if (pre.textContent === d.msg && bad.textContent === d.bad) return; el.hidden = !d.msg; pre.textContent = d.msg; bad.textContent = d.bad; bad.hidden = !d.bad; el.classList.remove('torn'); if (!d.msg || calm()) return;
      const grow = paper.offsetHeight - h0; if (grow > 4) { paper.getAnimations().forEach(a => a.cancel()); const n = Math.max(2, Math.round(grow / 9)); paper.animate([{ transform: `translateY(${-grow}px)` }, { transform: 'none' }], { duration: Math.min(900, n * 34), easing: `steps(${n})` }) } }
    q.addEventListener('submit', () => { const d = window.quoteState(); if (d.msg && !d.bad) el.classList.add('torn') });

    /* phone: an empty scale scrolls away with the page. Once something is on it, it stays as a slim strip above the form (class strip),
       and becomes one line while the keyboard is open (class line) */
    const vv = window.visualViewport, typing = () => q.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox]),textarea');
    const fit = () => { const open = S.phone && list.length > 0 && typing() && (!vv || innerHeight - vv.height > 140 || screen.height - vv.height > 330 && vv.height < 480); box.classList.toggle('line', open); box.style.setProperty('--vt', open && vv ? Math.max(0, vv.offsetTop) + 'px' : '0px') };
    // the call bar leaves while the form is in view
    /* The full scale scrolls away like anything else; when only its last edge is left, the strip takes that place, so nothing jumps.
       A first tick while the pan is already out of sight brings the strip at once (early), so the goods are seen to land.
       It goes again when the form has passed. While it shows, html.weighing keeps the site's own bar clear of it. */
    const EDGE = .15, home_ = box.parentNode, panGone = () => home_.getBoundingClientRect().top < innerHeight * -.12; let early = false;
    function slim() {
      const h = box.offsetHeight, p = home_.getBoundingClientRect(), last = p.top < innerHeight * EDGE - h; if (last || !panGone() || !list.length) early = false;
      const on = S.phone && list.length > 0 && (last || early) && q.getBoundingClientRect().bottom > innerHeight * EDGE;
      box.classList.toggle('strip', on); document.documentElement.classList.toggle('weighing', on && p.bottom > h);
    }
    addEventListener('scroll', slim, { passive: true });
    addEventListener('resize', () => requestAnimationFrame(() => { slim(); fit() }));
    // first product ticked after the scale has gone: the strip drops in from above, and the ticked row moves clear of it if it lies underneath
    let had = false;
    addEventListener('quote', e => {
      const has = list.length > 0, came = has && !had && S.phone && !e.detail.auto; had = has; if (came && panGone()) early = true; slim(); fit(); if (!came || !box.classList.contains('strip') || box.classList.contains('line')) return;
      if (!calm()) box.animate([{ transform: 'translateY(-16svh)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      const r = active && rowOf(active)?.getBoundingClientRect(), low = innerHeight * EDGE + 16; if (r && r.top < low) scrollBy({ top: r.top - low, behavior: calm() ? 'instant' : 'smooth' });
    });
    new IntersectionObserver(([e]) => document.documentElement.classList.toggle('ordering', e.isIntersecting), { rootMargin: '-45% 0px -45% 0px' }).observe(q);
    vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit); q.addEventListener('focusin', fit); q.addEventListener('focusout', () => setTimeout(fit, 60));
    const view = () => { const p = matchMedia('(max-width: 800px)').matches, vb = p ? [0, 26, 640, 700] : [0, 0, 640, H]; svg.setAttribute('viewBox', vb.join(' ')); $('.scale-in', box).style.aspectRatio = vb[2] + '/' + vb[3]; btn.style.top = (210 - vb[1]) / vb[3] * 100 + '%'; btn.style.height = 116 / vb[3] * 100 + '%'; $('.scale-tip', box).style.top = (352 - vb[1]) / vb[3] * 100 + '%' };
    matchMedia('(max-width: 800px)').addEventListener('change', view); view();

    const d = window.quoteState(); list = d.list; active = d.list[0]?.key || null; st.kg = Math.max(0, d.kg); arrange(calm()); jumpStart(); words(d); slip(d);
    function jumpStart() { if (calm()) return jump(); paint(); all().forEach(put) }
    S.tick(box, step); box.scaleState = st;
  }

  /* ---------- loose goods on inner pages: sweep them aside, as on the home page ---------- */
  const at = $('.p-hero,.s-head,.nf'); if (at && !$('#heap')) loose(at);
  function loose(sec) {
    const kind = sec.classList.contains('f-tamarind') ? 'seed' : sec.classList.contains('f-oilcakes') ? 'bit' : 'slice', layer = document.createElement('div'); layer.className = 'loose'; layer.setAttribute('aria-hidden', 'true'); sec.prepend(layer);
    const r = rng(kind === 'seed' ? 9 : kind === 'bit' ? 23 : 5), max = { slice: 15, seed: 15, bit: 17 }[kind], P = []; let W, H, awake = true, no = [];
    const art = i => { if (kind === 'slice') { const c = [0, 1, 4, 7, 2, 8, 6, 3, 5, 9][i % 10], X = c % 5 * 25, Y = c / 5 | 0; return [2, 0].map(o => `<i style="background-image:url(${SHEET});background-position:${X}% ${(Y + o) * 33.333}%"></i>`).join('') }
      const pts = kind === 'bit' && [...Array(6)].map((_, k) => { const a = k * 1.047 + r() * .7, q = 27 + r() * 20; return [Math.cos(a) * q, Math.sin(a) * q * .8] }), poly = (s, y) => pts.map(p => `${f1(p[0] * s)} ${f1(p[1] * s + y)}`).join('L');
      return kind === 'seed' ? `<svg viewBox="-50 -50 100 100"><path d="M-30-6C-28-26-6-30 12-25 30-20 35-2 27 13 18 28-8 28-20 20-28 14-31 4-30-6Z" fill="#14160D" opacity=".2"/></svg><svg viewBox="-50 -50 100 100"><path d="M-30-6C-28-26-6-30 12-25 30-20 35-2 27 13 18 28-8 28-20 20-28 14-31 4-30-6Z" fill="#2A130B"/><path d="M-20-6C-17-17-4-20 8-18 20-15 24-4 19 5 12 16-6 17-13 11-19 7-21 0-20-6Z" fill="#4A2413"/><ellipse cx="-7" cy="-9" rx="7" ry="3.4" transform="rotate(-24 -7 -9)" fill="#A06A44"/></svg>`
        : `<svg viewBox="-50 -50 100 100"><path d="M${poly(1, 0)}Z" fill="#14160D" opacity=".2"/></svg><svg viewBox="-50 -50 100 100"><path d="M${poly(1, 2)}Z" fill="#74562A"/><path d="M${poly(.9, -4)}Z" fill="${['#A98549', '#B08C50', '#9A773F'][i % 3]}"/>${[...Array(9)].map(() => `<ellipse cx="${f1((r() - .5) * 38)}" cy="${f1((r() - .5) * 26 - 4)}" rx="${f1(1.4 + r() * 2)}" ry="1.3" fill="${r() < .5 ? '#D9BC83' : '#6E5025'}"/>`).join('')}</svg>` };
    function place(first) { const b = sec.getBoundingClientRect(); W = b.width; H = b.height; const pad = 26; no = $$('h1,p,.btn,.filter', sec).map(e => { const c = document.createRange(); c.selectNodeContents(e); const t = e.matches('.btn,.filter') ? e.getBoundingClientRect() : c.getBoundingClientRect(); return [t.left - b.left - pad, t.top - b.top - pad, t.right - b.left + pad, t.bottom - b.top + pad] }); const ar = $('.p-art', sec)?.getBoundingClientRect(), words = no; if (ar) no = [...no, [ar.left - b.left + ar.width * .1, ar.top - b.top + ar.height * .1, ar.right - b.left - ar.width * .1, ar.bottom - b.top - ar.height * .12]];
      const size = S.phone ? .62 : 1, q = rng(11), got = [], n = Math.round(max * (S.phone ? .6 : 1)); for (let t = 0; t < 900 && got.length < n; t++) { const x = (1 - Math.pow(q(), 1.5)) * (W + 40) - 10, y = (1 - Math.pow(q(), 1.7)) * (H + 20), m = 34 * size; if (no.some(o => x > o[0] - m && x < o[2] + m && y > o[1] - m && y < o[3] + m) || got.some(o => Math.hypot(o[0] - x, o[1] - y) < 74 * size)) continue; got.push([x, y, q() * 360 - 180, size * (.82 + q() * .34)]) }
      no = words; got.forEach((g, i) => { let p = P[i]; if (!p) { const el = document.createElement('div'); el.className = 'stray ' + kind; el.innerHTML = art(i); layer.append(el); p = P[i] = { el, a: el.children[0], b: el.children[1], vx: 0, vy: 0, va: 0, l: 0 } } p.x = g[0]; p.y = g[1]; p.r = g[2]; p.s = g[3]; p.el.hidden = false; if (first && !calm()) { const v = 1500 + q() * 2600; p.vx = -v; p.vy = -v * .18 * (q() - .2); p.va = (q() - .5) * 2200; p.x += v / 9; p.y -= p.vy / 9; p.r -= p.va / 8 } }); for (let i = got.length; i < P.length; i++) P[i].el.hidden = true; draw(); awake = true }
    const one = p => { const t = `rotate(${f1(p.r)}deg) scale(${(p.s * (1 + p.l * .06)).toFixed(3)})`, d = 1 + p.l; p.a.style.transform = `translate3d(${f1(p.x + 4 * d)}px,${f1(p.y + 5.6 * d)}px,0) ${t}`; p.b.style.transform = `translate3d(${f1(p.x)}px,${f1(p.y)}px,0) ${t}` }, draw = () => P.forEach(one);
    let hx, hy, ht = 0; sec.addEventListener('pointermove', e => { if (calm()) return; const b = sec.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, dt = (e.timeStamp - ht) / 1000; if (dt > 0 && dt < .12) { const vx = (x - hx) / dt, vy = (y - hy) / dt, R = S.phone ? 58 : 82, sp = Math.hypot(vx, vy), k = Math.min(1, 2600 / (sp || 1)), n = Math.max(1, Math.ceil(Math.hypot(x - hx, y - hy) / 30));
          for (const p of P) for (let j = 1; j <= n; j++) { const px = p.x - lerp(hx, x, j / n), py = p.y - lerp(hy, y, j / n), d = Math.hypot(px, py) || 1; if (d < R) { const w = 1 - d / R; p.vx = lerp(p.vx, vx * k * .8 + px / d * 420 * w, .55); p.vy = lerp(p.vy, vy * k * .8 + py / d * 420 * w, .55); p.va += (px * vy - py * vx) * k * .02; awake = true; break } } } hx = x; hy = y; ht = e.timeStamp }, { passive: true });
    S.tick(sec, dt => { if (!awake) return; awake = false; const f = Math.exp(-9 * dt), g = Math.exp(-8 * dt); for (const p of P) { for (const o of no) if (p.x > o[0] && p.x < o[2] && p.y > o[1] && p.y < o[3]) { const l = p.x - o[0], rr = o[2] - p.x, u = p.y - o[1], d = o[3] - p.y, m = Math.min(l + (o[0] < 90 ? 1e4 : 0), rr, u, d), q = 3400 * dt; m === rr ? p.vx += q : m === l ? p.vx -= q : m === u ? p.vy -= q : p.vy += q } const v = Math.hypot(p.vx, p.vy); if (v < 2 && Math.abs(p.va) < 2 && p.l < .01) { p.l = 0; continue } awake = true; p.x += p.vx * (1 - f) / 9; p.y += p.vy * (1 - f) / 9; p.r += p.va * (1 - g) / 8; p.vx *= f; p.vy *= f; p.va *= g; p.l += (clamp(v / 500) - p.l) * (1 - Math.exp(-14 * dt)); if (p.x < 8 && p.vx < 0 || p.x > W + 30 && p.vx > 0 && p.vx < 900) p.vx *= -.4; if (p.y < 0 && p.vy < 0 || p.y > H && p.vy > 0) p.vy *= -.4; one(p) } });
    let w = innerWidth; place(true); addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; place() } }); document.fonts?.ready.then(() => P.some(p => Math.abs(p.vx) > 40) || place());
  }

  /* ---------- samples page: piles move to their new places, a tapped pile grows into its close view ---------- */
  const vt = fn => !calm() && document.startViewTransition ? document.startViewTransition(fn) : (fn(), null);
  const lots = $$('.zoomable .lot'); if (lots.length) { const z = $('.zoom'), zi = $('img', z), ask = document.createElement('a'); ask.className = 'btn'; ask.textContent = 'Ask about this one'; const bar = document.createElement('div'); bar.className = 'zoom-ask'; bar.append(ask); z.append(bar);
    $$('.filter button').forEach(b => { const go = b.onclick; b.onclick = () => { lots.forEach((l, i) => l.style.viewTransitionName = 'lot-' + i); const t = vt(go); const end = () => lots.forEach(l => l.style.viewTransitionName = ''); t ? t.finished.then(end, end) : end() } });
    lots.forEach(l => { const b = $('button', l), go = b?.onclick; if (!go) return; b.onclick = () => { const im = $('img', b); ask.href = '../contact/?product=amchoor&lot=' + encodeURIComponent($('b', l).textContent); im.style.viewTransitionName = 'pile'; const t = vt(async () => { im.style.viewTransitionName = ''; go(); zi.style.viewTransitionName = 'pile'; await Promise.race([zi.decode().catch(() => {}), new Promise(r => setTimeout(r, 500))]) }); const end = () => zi.style.viewTransitionName = im.style.viewTransitionName = ''; t ? t.finished.then(end, end) : end() } }) }

  /* ---------- page changes: the product's picture travels to the next page, and onto the scale when you ask for a price ---------- */
  addEventListener('pageswap', e => { const to = e.activation?.entry?.url, a = $('.p-art'); if (e.viewTransition && a && to && /\/contact\/(\?|$)/.test(to)) a.style.viewTransitionName = 'scale' });
  addEventListener('pageshow', e => { if (e.persisted) $('.p-art')?.style.removeProperty('view-transition-name') });
})();

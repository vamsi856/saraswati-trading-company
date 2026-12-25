/* The order slip comes out of its machine. scale.js writes the words (they are always complete and right at once); this file only moves the paper.
   1. First product ticked: the paper feeds out of the slot line by line, once the slot can be seen. Lifted while it moves, it lies down when the machine stops.
   2. A changed line is printed again by the print head. A new line pushes only what stands below it down; the lines above never move. Typed letters just appear.
      A lot at once (a pasted note): no print head. The paper is pulled from its old edge to its new one, and each new row shows as soon as there is paper for it.
   3. Sent: torn off from left to right, away upwards. When the visitor returns (or nothing opened) the machine feeds a fresh copy.
   Without this file, with reduced motion and in print the slip simply lies there. No work per frame: everything is a short Web Animation. */
(() => {
  const S = window.Stage, $ = (s, r = document) => r.querySelector(s), q = $('#quote'), el = $('#slip'), paper = $('.paper', el || document), pre = $('pre', el || document);
  if (!S || !q || !el || !paper || !pre || !window.quoteState || !('IntersectionObserver' in window) || !paper.animate) return;
  const { clamp } = S, win = paper.parentNode, bad = $('.slip-bad', paper), ROW = 27, make = (t, c) => Object.assign(document.createElement(t), { className: c });

  // the white sheet and its shadow are layers of their own, so the paper can grow without moving the words that are already on it
  const roll = make('div', 'slip-roll'), shade = make('div', 'slip-sheet slip-shade'), sheet = make('div', 'slip-sheet'), stub = make('div', 'slip-stub');
  roll.append(shade, sheet, ...paper.childNodes); paper.append(roll); win.prepend(stub); el.classList.add('fed');

  let state = 'none', lines = [], tops = [], high = 0, tall = 0, bads = false, run = null, last = 0, sentAt = 0, home = 0, timer = 0, was = false; // none, wait (in the machine), out, gone (sent)
  const T = new Set(), play = (e, k, o) => { const a = e.animate(k, { easing: 'linear', fill: 'backwards', ...o }); T.add(a); const end = () => o.fill === 'both' || T.delete(a); a.finished.then(end, end); return a };
  const stop = () => { T.forEach(a => a.cancel()); T.clear(); run = null };
  const set = s => { state = s; el.classList.toggle('wait', s === 'wait'); el.classList.toggle('off', s === 'gone'); if (s !== 'gone') { el.classList.remove('sent'); clearTimeout(timer) } };

  /* line feed: n quick pulls with a moment of rest after each. at(1) is the start, at(0) the end */
  const beat = (n, ms, at) => { const k = []; for (let i = 0; i < n; i++) k.push({ offset: i / n, ...at(1 - i / n), easing: 'cubic-bezier(.3,.1,.25,1)' }, { offset: (i + .62) / n, ...at(1 - (i + 1) / n) }); return [[...k, { offset: 1, ...at(0) }], { duration: n * ms }] };
  const rest = (d, u) => u === 1 ? d : Math.round(d * u / ROW) * ROW, pulled = (d, n, ms, x = 0, y = 0) => beat(n, ms, u => ({ transform: `translate(${x}px,${y + rest(d, u)}px)` })); // comes to rest on whole rows only
  const feed = (from, n, ms) => beat(n, ms, u => ({ transform: `translateY(${(from * u).toFixed(1)}px)` })); // from: px still inside the machine
  const knock = (n, ms) => { const k = []; for (let i = 0; i < n; i++) k.push({ offset: i / n, transform: 'none' }, { offset: (i + .28) / n, transform: 'translateY(1.5px)' }, { offset: (i + .75) / n, transform: 'none' }); play(el, [...k, { offset: 1, transform: 'none' }], { duration: n * ms, pseudoElement: '::before' }) }; // the machine gives a little with every pull
  function print(out = 0) { // the whole slip. out: px that already hang from the slot
    stop(); set('out'); const h = paper.offsetHeight, n = clamp(Math.ceil(h / ROW), 3, 12), ms = Math.min(900 / n, 98), all = n * ms; // a tall slip comes several rows at a pull: never more than .9 s
    play(roll, ...feed(out - h, n, ms)); knock(n, ms);
    play(shade, [{ transform: `translate(4px,${out ? 6 : -8}px)` }, { offset: ms / (all + 260), transform: 'translate(14px,11px)' }, { offset: all / (all + 260), transform: 'translate(14px,11px)', easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: 'translate(4px,6px)' }], { duration: all + 260 });
  }

  /* some lines: every line that has something to do becomes an element for that moment. The text of the <pre> stays exactly the message */
  const above = () => { // where each line stands, seen from the top of the <pre> (scale.js has just written it: one text node)
    const n = pre.firstChild, y = pre.getBoundingClientRect().top, c = document.createRange(); let at = 0, was = 0; return lines.map(t => { c.setStart(n, at); c.setEnd(n, Math.min(n.length, at + 1)); at += t.length + 1; const r = c.getClientRects()[0]; return was = r ? Math.round(r.top - y) : was + ROW }) };
  function draw(r, at) {
    T.forEach(a => { if (a.line) { a.cancel(); T.delete(a) } }); const out = [], act = [], n = pre.firstChild;
    if (r.t === undefined) { let sum = 0, from = 0; const c = document.createRange(), left = pre.getBoundingClientRect().left, rects = (a, b) => { c.setStart(n, a); c.setEnd(n, Math.min(n.length, b)); return [...c.getClientRects()].filter(e => e.width) }; // measured in the plain text, before anything is taken apart: that costs no second layout
      const jobs = lines.map((t, i) => { const j = r.jobs[i], a = from; from += t.length + 1; if (!j?.print) return; const b = rects(a, a + t.length), y0 = b[0]?.top || 0; j.w = Math.max(1, ...b.map(e => e.right - left)); j.rows = b.length ? Math.round((b[b.length - 1].top - y0) / ROW) + 1 : 1; j.row = j.x = 0;
        if (j.same) { const e = rects(a, a + j.same).pop(); if (e) { j.row = clamp(Math.round((e.top - y0) / ROW), 0, j.rows - 1); j.x = clamp((e.right - left) / j.w, 0, .96) } } // where the first new letter stands
        if (j.rows - j.row > MANY) return void (r.jobs[i] = null); // a lot of new words on the same paper: simply there
        sum += j.ms = Math.max(160, j.w * (j.rows - j.row - j.x) / .75); return j }).filter(Boolean), k = Math.min(1, 900 / (sum || 1));
      for (const j of jobs) { j.ms *= k; j.wait = Math.max(r.next, j.from); r.next = j.wait + j.ms + 20; r.end = Math.max(r.end, r.next + 60) } }
    lines.forEach((t, i) => { const j = r.jobs[i]; if (i) out.push('\n'); if (!j) return out.push(t); const l = make('span', 'slip-line'), x = make('span', 'slip-ink'), hd = make('span', 'slip-head'); x.textContent = t; l.append(x); if (j.print) l.append(hd); out.push(l); act.push([j, l, x, hd]) });
    pre.replaceChildren(...out); const go = (...a) => { const an = play(...a); an.line = true; if (at) an.currentTime = at };
    for (const [j, l, x, hd] of act) { if (j.slide) go(l, ...pulled(j.slide, j.n, r.ms)); if (j.cut) go(x, ...beat(j.n, r.ms, u => ({ clipPath: `inset(-3px -9px ${rest(j.slide, u) - rest(j.cut[0], u) - j.cut[1]}px)` }))); if (!j.print) continue;
      const ink = [], head = [], all = j.rows - j.row - j.x, cut = (r, p) => { const a = r * ROW - (r ? 0 : 3), b = (r + 1) * ROW + 3, q = (p * 101).toFixed(1); return `polygon(0 -3px,101% -3px,101% ${a}px,${q}% ${a}px,${q}% ${b}px,0 ${b}px)` }; // row after row, each from left to right
      for (let r = j.row, done = 0; r < j.rows; r++) for (const p of [r === j.row ? j.x : 0, 1]) { if (p === 1) done += 1 - (r === j.row ? j.x : 0); const o = Math.min(1, done / all); ink.push({ offset: o, clipPath: cut(r, p) }); head.push({ offset: o * j.ms / (j.ms + 70), opacity: 1, transform: `translate(${(p * 100).toFixed(1)}%,${r * ROW}px)` }) }
      go(x, ink, { duration: j.ms, delay: j.wait }); go(hd, [...head, { opacity: 0, transform: head[head.length - 1].transform }], { duration: j.ms + 70, delay: j.wait, fill: 'none' }) }
  }
  const MANY = 5; // rows. More than this at once is not printed letter by letter
  function edit(old, was, grow, words, typing, badNew) { // grow: px the paper became longer, words: px the <pre> did
    const now = lines, t = performance.now(), fast = t - last < 300, same = old.length === now.length; last = t;
    if (run && t < run.t + run.end && same && Math.abs(grow) < 4) return draw(run, t - run.t); // still printing: carry on with the new letters
    // px to pull. Shorter again: the paper only settles, what stood below is not drawn up the whole way
    const len = d => d > 0 ? Math.min(d, ROW) : d, pull = Math.abs(grow) > 4 ? len(-grow) : 0, big = -Math.min(-grow, len(-words)) > (MANY + .5) * ROW, count = d => big ? Math.min(8, Math.round(-pull / ROW)) : Math.max(1, Math.round(Math.abs(d) / ROW)), n = count(pull), r = { jobs: {}, next: 0, end: 0, ms: big ? 68 : 90 }; let any = false; run = null;
    if (pull) { const g = Math.min(pull, 20); play(sheet, ...pulled(g, n, r.ms)); play(shade, ...pulled(g, n, r.ms, 4, 6)); if (grow > 0) knock(n, r.ms); r.end = n * r.ms; if (!badNew && !bad.hidden) play(bad, ...pulled(g, n, r.ms)) }
    // a line that was already there only moves; the others are new
    let k = 0; const N = now.length, d = now.map((s, i) => { const o = same ? i : old.indexOf(s, k); if (o < 0 || old[o] !== s) return null; k = o + 1; return len(was[o] - tops[i]) });
    now.forEach((s, i) => {
      if (d[i] !== null) { if (Math.abs(d[i]) > 4) { r.jobs[i] = { slide: d[i], n: count(d[i]) }; any = true } return }
      let a = i, b = i; while (a >= 0 && d[a] === null) a--; while (b < N && d[b] === null) b++; const up = a < 0 ? 0 : d[a], down = b < N ? d[b] : len(-words), at = j => j < N ? tops[j] : tall, room = up - down; // the kept lines above and below, and how far they still have to go
      const show = () => { r.jobs[i] = { slide: up, n: count(down), cut: [down, at(b) - at(i + 1)] }; any = true }; // uncovered row by row by whatever moves away below it
      if (big) return room > 4 && show();
      const q = same ? old[i] : ''; let p = 0, e = 0; while (p < q.length && p < s.length && q[p] === s[p]) p++; while (e < q.length - p && e < s.length - p && q[q.length - 1 - e] === s[s.length - 1 - e]) e++;
      if (same && (fast || typing && Math.max(q.length, s.length) - p - e <= 2)) return room > 4 && b < N && show(); r.jobs[i] = { print: 1, same: p, from: pull < 0 ? Math.min(n, 1 + Math.round(-up / ROW)) * r.ms : 0 }; any = true });
    if (badNew) play(bad, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 300, delay: r.end });
    if (any) { draw(r, 0); r.t = t; run = r }
  }

  const seen = () => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight * .92 && r.height > 0 };
  const plain = () => { stop(); set(el.hidden ? 'none' : 'out'); high = 0 };
  function change(d, auto) {
    paper.getAnimations().forEach(a => a.cancel()); const old = lines, was = tops, now = lines = d.msg ? d.msg.split('\n') : [];
    if (!d.msg) { stop(); return set('none') }
    if (S.reduced) return plain();
    const h = paper.offsetHeight, ph = pre.offsetHeight, grow = h - high, words = ph - tall, badNew = !bad.hidden && !bads, known = high > 0; if (ph !== tall || now.length !== old.length || !known) tops = above(); high = h; tall = ph; bads = !bad.hidden;
    if (state === 'none') { stop(); set('wait'); return look() }
    if (state === 'gone') return back();
    if (state === 'wait' || now.join('\n') === old.join('\n') && Math.abs(grow) < 4) return;
    if (auto || !known || !seen()) { T.forEach(a => a.line && a.cancel()); run = null; return }
    const f = document.activeElement; edit(old, was, grow, words, q.contains(f) && f.matches('input:not([type=checkbox]),textarea'), badNew);
  }
  // another width or another font: the old places are worth nothing, the next change is simply there
  let wide = innerWidth; const forget = () => { high = 0 }; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; forget() } }); document.fonts?.ready.then(forget);
  // out of the machine when the slot is in view. Already passed (End key, a jump): it is simply there
  const io = new IntersectionObserver(es => { const e = es[es.length - 1]; if (!e.isIntersecting || state !== 'wait') return; if (S.reduced || e.boundingClientRect.bottom < 0 || document.hidden) plain(); else print() }, { rootMargin: '1000000px 0px -14% 0px' });
  const look = () => { io.unobserve(el); io.observe(el) };

  /* sent. The window is already opening (app.js did that first); nothing here is waited for */
  const TEAR = 540, REST = 260; // ms. A new tab covers this page after about a third of a second, so the paper must be on its way by then
  function tear() {
    if (S.reduced || state !== 'out' || !seen()) return; stop(); set('gone'); sentAt = performance.now(); was = false; home = 0;
    const r = paper.getBoundingClientRect(), up = -(r.bottom + 90), w = r.width, d = Math.min(clamp(620 / w, .9, 1.7), 400 / r.height), at = (ms, x, y, a, easing) => ({ offset: ms / TEAR, transform: `translate(${x}px,${y.toFixed(0)}px) rotate(${(a * d).toFixed(2)}deg)`, easing });
    play(roll, [at(0, 0, 0, 0, 'cubic-bezier(.2,.7,.4,1)'), at(50, 0, 3, -1.3, 'cubic-bezier(.4,0,.6,1)'), at(90, -1, 10, -1.5, 'cubic-bezier(.3,0,.6,1)'), at(125, -2, 14, -.5, 'cubic-bezier(.4,0,.8,.6)'), at(TEAR, 14, up, 2.2)], { duration: TEAR, fill: 'both' }).finished.then(() => el.classList.add('sent'), () => {});
    play(shade, [{ transform: 'translate(4px,6px)' }, { offset: 125 / TEAR, transform: 'translate(9px,11px)' }, { transform: 'translate(28px,30px)' }], { duration: TEAR, fill: 'both' });
    play(el, [{ transform: 'none' }, { offset: .36, transform: 'translateY(2px)', easing: 'ease-out' }, { offset: .62, transform: 'translateY(-1px)' }, { transform: 'none' }], { duration: 250, pseudoElement: '::before' }); // the slot is pulled, then let go
    clearTimeout(timer); timer = setTimeout(() => { if (!document.hidden && document.hasFocus()) back() }, TEAR + 900); // nothing opened: the visitor still needs it
  }
  function back() { if (state !== 'gone' || document.hidden) return; const now = performance.now(); if (was) home = home || now; const left = Math.max(home + (was ? REST : 0), sentAt + TEAR + 120) - now; // back from WhatsApp: first the empty slot with its torn edge, then the fresh copy
    clearTimeout(timer); if (left > 0) { timer = setTimeout(back, left); return } if (S.reduced || el.hidden) return plain(); if (!seen()) { stop(); set('wait'); return look() } print(18) }
  q.addEventListener('submit', () => { const d = window.quoteState(); if (d.msg && !d.bad) tear() });
  const away = () => { was = true; home = 0 }; document.addEventListener('visibilitychange', () => document.hidden ? away() : back()); addEventListener('blur', away); addEventListener('focus', back); addEventListener('pageshow', e => { if (e.persisted) { away(); back() } });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { if (S.reduced) plain() });

  addEventListener('quote', e => change(e.detail, e.detail.auto)); change(window.quoteState(), true);
})();

/* The hands and words of the stop "Eight real piles": petals, name and line, tilt, 'Look closely', 'Put this on my list', the plain list. Without 3D: it works with any object that has
     at(x, dt)          x 0..7, whole numbers are a pile at rest. dt in seconds, for a picture that has something to catch up; it returns true as long as it wants to be called again (piles.js)
     change(low, high, u)   may be missing. Pile low goes and pile high comes, u 0..1, also when they are no neighbours: somebody chose a pile further away. Backwards u runs from 1 to 0.
                        Without it the picture runs through all the piles between them
     tilt(a)            -FULL..FULL, 0 at rest
     want(i)            may be missing. true when pile i can be shown, otherwise it starts loading and returns a promise; so long the old pile, its name and its line stay.
                        The promise fails when the file does: then the plain photo of that pile is shown instead, and when that is missing too the old pile stays with its own name
   The markup comes from make_pick.py, the looks from pick.css.

   The page is the only state: it tells x with pick.at(x), and whoever chooses a pile makes the page go there. What is seen follows the page and may be a moment late. */

/* the way through the stop, in screens: every pile lies still for REST and changes into the next one in CHANGE. REST is short, so that one notch of a wheel already
   lets the first pieces fall; a page never stops exactly at a whole number, so SNAP of a change counts as arrived */
export const REST = .10, CHANGE = .52, SCREENS = 8 * REST + 7 * CHANGE, placeOf = i => i * (REST + CHANGE) + REST / 2;
const SNAP = .01, snap = x => Math.abs(x - Math.round(x)) < SNAP ? Math.round(x) : x;
export const xAt = s => { const n = Math.min(7, Math.max(0, Math.floor(s / (REST + CHANGE)))), r = s - n * (REST + CHANGE) - REST; return n === 7 ? 7 : snap(n + Math.min(1, Math.max(0, r / CHANGE))) };
/* the changes as places nobody stays at: [from, to] in screens */
export const AIR = Array.from({ length: 7 }, (_, i) => [i * (REST + CHANGE) + REST, (i + 1) * (REST + CHANGE)]);
/* what the page does by itself once nobody moves it any more: null, or { to: where (in screens), wait: ms, sec: how long }. The last bit of a change ends soon; from the middle it goes on
   slowly, a whole change in 1.4 s, so that it never runs away from the hand. up: the last movement was backwards */
export const landing = (s, up) => { const i = AIR.findIndex(a => s > a[0] + SNAP * CHANGE && s < a[1] - SNAP * CHANGE); if (i < 0) return null; const l = (s - AIR[i][0]) / CHANGE, left = up ? l : 1 - l; return { to: placeOf(up ? i : i + 1), wait: left < .25 ? 380 : 450, sec: .25 + 1.15 * left } };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = t => t * t * (3 - 2 * t);
/* from lots.js: enlarging ends where one pixel of the photo would cover more than two of the screen; how a picture lies in a box */
const ZOOM = 2.5, LIFT = 100, zoomFor = (fileW, cssW) => Math.max(1.2, Math.min(ZOOM, 2 * fileW / (cssW * (window.devicePixelRatio || 1)))), fit = (w, h, W, H) => { const s = Math.min(W / w, H / h); return [w * s, h * s] };
const icon = d => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
const button = (what, label, d) => `<button class="ico" type="button" data-do="${what}" aria-label="${label}">${icon(d)}</button>`;

/* without 3D: one plain photo that changes at once */
export const flatModel = (room, photo, names) => { const img = document.createElement('img'); let now = -1; room.replaceChildren(img); return { at(x) { const i = Math.round(x); if (i === now) return; now = i; img.src = photo(i, 900); img.alt = 'Pile of amchoor: ' + names[i].toLowerCase() }, tilt() { } } };

/* root    the element .pick        all    the section with the plain list
   model   see above; none = flat   page   { go(i) }: moves the page to the place of pile i, at once; the page answers with pick.at(i). mark(), may be missing: remembers the place and returns what brings the page back to it
   hands   the element that takes the sideways pull (touch-action: pan-y). Leave it out to call grab(), pull(px) and drop() yourself
   photo   (key, width) => address of the untouched photo, width 480, 900 or 1500
   draw    called after every at() and tilt(), for a picture that is only drawn when something moves
   pace    how closely the picture follows the page, 1/s; Infinity when x comes smoothed already.    full: what tilt() gets at the strongest pull
   the following is only for the story, where the list also stands in the page below:
   keep    the list stays in the page and is only borrowed by its dialog        links   false: the page itself opens at #pile-dark
   early   true while the page stands before the first pile: Page Down goes to it, not past it
   hint    true: once, when the first pile lies still, the goods lean a little and come back, so that somebody sees that they can be tilted
   ask     (keys) => address where a price for these piles can be asked: the line of the list becomes that link
   change  called when another pile is seen or the list has changed */
export function createPick({ root, all, model, page, hands, photo, draw = () => { }, pace = 14, full = 25, keep = false, links = true, early = () => false, hint = false, ask = null, tell = null, change = () => { } }) {
  const $ = (s, r = root) => r.querySelector(s), html = document.documentElement, set = $('.petals'), radios = [...set.querySelectorAll('input')], labels = radios.map(r => r.parentNode), keys = radios.map(r => r.value), N = keys.length, room = $('.pick-room');
  const info = keys.map(k => { const li = $('#pile-' + k, all), i = $('img', li); return { key: k, name: $('h3', li).textContent, line: $('p', li).textContent, w: +i.getAttribute('width'), h: +i.getAttribute('height') } }), names = info.map(p => p.name), src = (i, w) => photo(keys[i], w);
  const title = $('.pick-cap h3'), line = $('.pick-cap p'), listed = $('.pick-listed'), bList = $('[data-do=list]'), bLook = $('[data-do=look]'), live = document.createElement('p'); live.className = 'vh'; live.setAttribute('aria-live', 'polite'); root.append(live); root.classList.add('live');
  let still = !model, lost = false, shownStop = true; if (still) model = flatModel(room, src, names);

  /* ---- what is seen: x is the page, shown the picture. run: a change that plays by itself after a choice; to: the pile that was chosen ---- */
  const TIME = .85, S = { x: 0, shown: -1, to: null, run: null, lap: 0, cur: -1, radio: -1, more: false, real: 0, seen: 0, start: false }, gone = new Map, coming = new Set;   // real: the pile that stands there in 3D; seen: the one the visitor sees, its name is the name
  let raf = 0, last = 0, calm = 0, said = 0, byHand = false, started = false;
  /* a pile that cannot be loaded must not lock the stop: gone holds its plain photo, or null when that is missing too. Whoever comes back later has it tried again */
  const lost1 = (i, p) => gone.set(i, { p, t: performance.now() }), here = i => {
    if (!model.want) return true; const g = gone.get(i); if (g && (i === S.seen || performance.now() - g.t < 3000)) return true; if (g) g.t = performance.now(); const r = coming.has(i) && !g ? null : model.want(i); if (r === true || r === undefined) { gone.delete(i); return true } if (g) { r.then(() => { if (i !== S.seen) gone.delete(i) }, () => { }); return true }
    if (r) { coming.add(i); const done = () => { coming.delete(i); wake() }; r.then(done, () => { const p = new Image; p.alt = 'Pile of amchoor: ' + names[i].toLowerCase(); p.src = src(i, 900); p.decode().then(() => lost1(i, p), () => lost1(i, null)).then(done) }) } return false };
  let card = null; const plain = p => { if (p === card) return; card?.remove(); card = p; if (p) room.append(p); root.classList.toggle('plain', !!p) };
  /* the picture between two piles; one of them may have no 3D. Returns true as long as the model wants to be called again */
  const between = (a, b, t, play) => { const v = t > .5 ? b : a; if (!gone.has(a) && !(t && gone.has(b))) { plain(null); S.real = S.seen = v; return play() }
    const g = gone.get(v); if (!g) S.real = v; S.seen = g && !g.p ? S.real : v; plain(g?.p || null); return model.at(S.real) === true };
  const mark = () => {                                                       // petals follow the page, name and line the picture
    const r = S.to ?? clamp(Math.round(S.x), 0, N - 1), c = S.seen;
    if (r !== S.radio) { S.radio = r; radios[r].checked = true; labels.forEach((l, i) => l.classList.toggle('on', i === r)) }
    if (c !== S.cur) { S.cur = c; title.textContent = names[c]; line.textContent = info[c].line; set.classList.toggle('odd', c % 2 === 1); lists() } };
  const show = dt => { const r = S.run, n = S.shown, lo = Math.floor(n), turn = v => set.style.setProperty('--turn', (S.lap * N + v).toFixed(4));
    if (r && r.t > 0 && r.t < 1) { const e = soft(r.t), up = r.b > r.a; S.more = false; between(r.a, r.b, r.t, () => { if (model.change) model.change(up ? r.a : r.b, up ? r.b : r.a, up ? e : 1 - e); else model.at(r.a + (r.b - r.a) * e, dt) }); turn(r.a + r.way * e) }
    else { S.more = between(lo, Math.min(N - 1, lo + 1), n - lo, () => model.at(n, dt)) === true; turn(n) } mark(); draw() };
  const wake = () => { if (!raf) { last = performance.now() - 16; raf = requestAnimationFrame(step) } };
  function move(dt) {                                                        // one picture further; false when there is nothing to do or something has to arrive first
    const r = S.run;
    if (r) { const on = S.to === null || S.to === r.b || r.t >= .5, hurry = S.to === r.b ? 1 : 4; r.t = clamp(r.t + (on ? 1 : -1) * dt / TIME * hurry); if (r.t === 1 || r.t === 0) { S.shown = r.t ? r.b : r.a; if (r.t) S.lap += Math.round((r.a + r.way - r.b) / N); S.run = null; if (S.to === S.shown) S.to = null } return true }
    if (S.to !== null) { const n = Math.round(S.shown), d = n - S.shown; if (d) { S.shown = Math.abs(d) < dt * 5 ? n : S.shown + Math.sign(d) * dt * 5; return true }   // first the change that is going on comes to its nearer end
      if (n === S.to) { S.to = null; S.start = false; return true } if (!here(S.to)) return false; if (S.start) { S.start = false; S.shown = S.to; S.to = null; return true } let way = ((S.to - n) % N + N) % N; if (way > N / 2) way -= N; S.run = { a: n, b: S.to, t: 0, way }; return true }
    const d = S.x - S.shown; if (!d) return false; let z = Math.abs(d) < .0008 ? S.x : S.shown + d * (1 - Math.exp(-dt * pace));
    const n = d > 0 ? Math.floor(S.shown + 1e-9) : Math.ceil(S.shown - 1e-9), next = n + Math.sign(d); if ((z - n) * Math.sign(d) > 0) { if (!here(next)) { if (Math.abs(S.x - n) >= 1) { S.to = Math.round(S.x); return true } z = n } else if ((z - next) * Math.sign(d) > 0) z = next }   // never past a pile that is not there; who is far ahead goes straight to his pile
    if (z === S.shown) return false; S.shown = z; return true }
  function step(now) { raf = 0; const dt = clamp((now - last) / 1000, .001, .05); last = now; const a = move(dt), b = swing(dt); if (a || S.more) show(dt); else if (b) draw(); if (a || b || S.more) raf = requestAnimationFrame(step); else rest() }
  /* once everything lies still: say it once, let the address and the keyboard agree with the page */
  const rest = () => { clearTimeout(calm); calm = setTimeout(() => { const i = Math.round(S.x); if (raf || S.to !== null || S.run || S.shown !== i || S.x !== i || !shownStop) return;
    if (i !== said) { said = i; const c = S.seen; live.textContent = byHand && c === i ? info[i].line : `${names[c]}. ${info[c].line}` } byHand = false;             // a radio input has said its name itself
    if (!T.known && !still && !early() && !document.querySelector('dialog[open]')) { T.known = true; T.show = .001; wake() }
    if (!still && location.hash.startsWith('#pile-') && location.hash !== '#pile-' + keys[i]) history.replaceState(history.state, '', '#pile-' + keys[i]);
    const f = radios.indexOf(document.activeElement); if (f >= 0 && f !== i) radios[i].focus({ preventScroll: true }) }, 450) };
  /* the page says where it is */
  /* the first picture: a pile that has not arrived yet is not shown, and not named: the pale one stands in the sack until then */
  const begin = x => { const i = Math.round(x); S.run = null; if (still || here(i)) { S.shown = x; S.to = null } else { S.shown = S.real; S.to = i; S.start = true; wake() } show() };
  const at = x => { x = snap(clamp(x, 0, N - 1)); if (S.to !== null && Math.abs(x - S.to) > .5) { S.to = null; S.start = false } S.x = x;
    if (S.shown < 0 || still) { begin(still ? Math.round(x) : x); rest() } else { mark(); wake() } if (!started) { started = true; if (!still) { if (links) fromLink(true); sync() } } };
  const choose = i => { if (i < 0 || i >= N) return; S.to = i; mark(); if (still) at(i); else { page.go(i); wake() } };
  set.addEventListener('change', e => { byHand = true; choose(radios.indexOf(e.target)) });
  /* Page Down, Page Up and the space bar go from pile to pile while the stop fills the window; before the first and after the last one they do what they always do */
  document.addEventListener('keydown', e => { const space = e.key === ' ', d = e.key === 'PageDown' || space && !e.shiftKey ? 1 : e.key === 'PageUp' || space ? -1 : 0; if (!d || still || !shownStop || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]')) return;
    if (e.target.closest?.(space ? 'a,button,input,select,textarea,summary,[contenteditable]' : 'select,textarea,[contenteditable]')) return; const b = root.getBoundingClientRect(); if (Math.abs(b.top) > 2 || b.bottom < innerHeight * .8) return;
    if (e.repeat && S.run) { e.preventDefault(); return } const i = d > 0 && early() ? 0 : S.to !== null ? S.to + d : d > 0 ? Math.floor(S.x) + 1 : Math.ceil(S.x) - 1; if (i < 0 || i >= N) return; e.preventDefault(); byHand = false; choose(i) });
  // links: #pile-dark opens at that pile. Coming back or loading again keeps the place of the page
  const fromLink = first => { const i = keys.indexOf(location.hash.replace('#pile-', '')); if (i < 0 || !location.hash.startsWith('#pile-') || first && performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return; if (!first) { choose(i); return } page.go(i); S.x = i; begin(i) };
  const onhash = () => { if (!still) fromLink() }; addEventListener('hashchange', onhash);

  /* ---- the sideways pull tilts the pile; let go, it swings back ---- */
  const T = { a: 0, v: 0, s0: 0, held: false, show: 0, known: !hint }, bend = s => s / Math.sqrt(1 + s * s), back = a => a / Math.sqrt(Math.max(.02, 1 - a * a)), wide = () => Math.min(620, (hands || root).clientWidth) * .42;
  const lean = () => model.tilt(T.a * full), swing = dt => { if (T.show) { T.show = Math.min(1, T.show + dt / 1.5); T.a = T.show < 1 ? .30 * Math.sin(Math.PI * T.show) ** 2 : 0; T.v = 0; if (T.show === 1) T.show = 0; lean(); return true } if (T.held || !T.a && !T.v) return false; const k = 90, c = 13.5; for (let n = 0; n < 4; n++) { T.v += (-k * T.a - c * T.v) * dt / 4; T.a = clamp(T.a + T.v * dt / 4, -1, 1) } if (Math.abs(T.a) < .0015 && Math.abs(T.v) < .01) T.a = T.v = 0; lean(); return true };
  let px = 0, pt = 0; const grab = () => { T.held = true; T.known = true; T.show = 0; T.s0 = back(T.a); T.v = 0; px = 0; pt = performance.now() };
  const pull = d => { const now = performance.now(), a = bend(T.s0 + d / wide()); if (now > pt) T.v = T.v * .5 + (a - T.a) / Math.max(.004, (now - pt) / 1000) * .5; pt = now; T.a = a; lean(); draw() };
  const drop = () => { if (!T.held) return; T.held = false; if (performance.now() - pt > 80) T.v = 0; T.v = clamp(T.v, -6, 6); wake() };
  if (hands) { let id = null, x0 = 0, y0 = 0, sure = false; const end = () => { if (id === null) return; id = null; sure = false; hands.classList.remove('dragging'); drop() };
    hands.addEventListener('pointerdown', e => { if (e.button || id !== null || still || !shownStop || e.target.closest('a,button,input,label')) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; sure = false });
    addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (!sure) { const a = Math.abs(e.clientX - x0), b = Math.abs(e.clientY - y0), far = e.pointerType === 'mouse' ? 4 : 8; if (Math.max(a, b) < far) return; if (b > a) { if (e.pointerType !== 'mouse') id = null; return } sure = true; x0 = e.clientX; grab(); hands.classList.add('dragging'); try { hands.setPointerCapture(id) } catch { } } pull(e.clientX - x0) });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === id) end() }) }

  /* ---- my list: only the button writes on it, it lives as long as the page ---- */
  const mine = []; let said1 = ''; const lists = () => { const on = mine.includes(keys[S.cur]); bList.setAttribute('aria-pressed', on); labels.forEach((l, i) => l.classList.toggle('listed', mine.includes(keys[i])));
    const n = mine.length, first = on ? names[S.cur] : n ? names[keys.indexOf(mine[n - 1])] : ''; const some = n ? `${first}${n > 1 ? ` and ${n - 1} more` : ''}` : ''; said1 = n ? 'On your list: ' + some : '';
    if (!ask) listed.textContent = said1; else if (n) { const a = listed.firstElementChild || listed.appendChild(document.createElement('a')); a.href = ask(mine); a.textContent = tell?.(mine) || `Get a price for my list: ${n > 1 ? n + ' piles' : some}` } else if (tell?.(mine)) { const a = listed.firstElementChild || listed.appendChild(document.createElement('a')); a.href = ask(mine); a.textContent = tell(mine) } else listed.replaceChildren(); change() };
  const put = (key, on = !mine.includes(key)) => { const i = mine.indexOf(key), k = keys.indexOf(key); if (k < 0 || on === (i >= 0)) return; if (on) mine.push(key); else mine.splice(i, 1); lists(); root.dispatchEvent(new CustomEvent('pile-list', { bubbles: true, detail: { key, name: names[k], on, list: mine.map(k => ({ key: k, name: names[keys.indexOf(k)] })) } })) };
  bList.addEventListener('click', () => { put(keys[S.cur]); live.textContent = said1 });

  /* ---- dialogs. The back button and the back gesture close them, so an open one is a step in the history of the tab ---- */
  const sheets = {}, able = !!HTMLDialogElement.prototype.showModal; let place = null;
  /* When a dialog goes, the browser would put the page back to the pixel where it stood: after a turned phone that is another pile. So the step below the dialog gives that up as long as it is open (the step of the dialog itself
     does not: a reload keeps its place), and the page itself goes to its place in the story */
  const stay = on => { if ('scrollRestoration' in history) history.scrollRestoration = on ? 'manual' : 'auto' };
  const open = (name, push = true) => { const d = sheets[name]; if (!d || d.open) return; const f = document.activeElement; d.opener = f && f !== document.body ? f : name === 'look' ? bLook : link; place ||= page.mark?.() || null; if (push) stay(true); if (push) { history.pushState({ ...history.state, pick: name }, ''); stay(false) } html.classList.toggle('pick-bar', innerWidth > html.clientWidth); html.classList.add('pick-held'); d.showModal(); d.onshow() };
  const sync = () => { const want = history.state?.pick; for (const [n, d] of Object.entries(sheets)) if (d.open && n !== want) d.close(); if (want) open(want, false); else if (place) { const back = place; place = null; stay(false); back(); requestAnimationFrame(back) } }; addEventListener('popstate', sync);
  const sheet = (name, cls, inner, label) => { const d = sheets[name] = document.createElement('dialog'); d.className = 'pick-sheet ' + cls; d.innerHTML = inner; d.setAttribute(label[0], label[1]); d.onshow = () => { }; document.body.append(d); $('[data-do=close]', d).addEventListener('click', () => d.close());
    d.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) html.classList.remove('pick-held', 'pick-bar'); if (history.state?.pick === name) history.back(); if (d.opener?.isConnected) d.opener.focus({ preventScroll: true }); d.opener = null }); return d };

  /* 'Look closely': the untouched photo, a glass under the mouse or above the finger, two fingers, the wheel or the buttons to enlarge */
  if (able) {
    const d = sheet('look', 'pick-look', `<h2 id="pick-look-name"></h2>${button('close', 'Close', 'M4 4 16 16M16 4 4 16')}<div class="pick-field"><img alt="" draggable="false"><div class="pick-glass" aria-hidden="true" hidden></div></div>${button('less', 'Make smaller', 'M3.500 10H16.500')}${button('more', 'Enlarge', 'M10 3.500V16.500M3.500 10H16.500')}`, ['aria-labelledby', 'pick-look-name']);
    const name = $('h2', d), field = $('.pick-field', d), img = $('img', field), glass = $('.pick-glass', field), less = $('[data-do=less]', d), more = $('[data-do=more]', d); $('[data-do=close]', d).autofocus = true;
    let i = 0, W = 0, H = 0, w = 1, h = 1, s = 1, x = 0, y = 0, max = 2, big = '', gx = 0, gy = 0;
    const lay = soft => { const mx = Math.max(0, (w * s - W) / 2), my = Math.max(0, (h * s - H) / 2); x = clamp(x, -mx, mx); y = clamp(y, -my, my); img.classList.toggle('soft', !!soft); img.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) scale(${s})`; field.classList.toggle('big', s > 1.001); less.setAttribute('aria-disabled', s <= 1.001); more.setAttribute('aria-disabled', s >= max - .001) };
    const size = () => { if (!d.open) return; W = field.clientWidth; H = field.clientHeight;[w, h] = fit(info[i].w, info[i].h, W, H); img.style.width = w + 'px'; img.style.height = h + 'px'; max = zoomFor(info[i].w, w); s = clamp(s, 1, max); hide(); lay() };
    const zoom = (z, cx = 0, cy = 0, soft) => { z = clamp(z, 1, max); hide(); x = cx - (cx - x) * z / s; y = cy - (cy - y) * z / s; s = z; if (s === 1) x = y = 0; lay(soft) };
    const hide = () => { glass.hidden = true };
    // a point of the field in, the same point of the photo enlarged in the middle of the glass
    const look = (px, py, finger) => { const L = (W - w) / 2, O = (H - h) / 2; if (finger) py -= LIFT; gx = clamp(px, L, L + w); gy = clamp(py, O, O + h); glass.hidden = false; const R = glass.clientWidth / 2, B = glass.offsetWidth / 2; glass.style.backgroundImage = `url("${big}")`; glass.style.backgroundSize = `${w * max}px ${h * max}px`; glass.style.backgroundPosition = `${R - (gx - L) * max}px ${R - (gy - O) * max}px`; glass.style.transform = `translate(${gx - B}px,${gy - B}px)` };
    d.onshow = () => { i = d.pile ?? (S.start ? S.to : S.cur); d.pile = null; name.textContent = names[i]; img.alt = 'Pile of amchoor: ' + names[i].toLowerCase(); img.src = big = src(i, 900); s = 1; x = y = 0; size(); const me = i, b = new Image; b.src = src(i, 1500); b.decode().then(() => { if (i !== me) return; big = img.src = b.src; if (!glass.hidden) look(gx, gy) }, () => { }) };
    new ResizeObserver(size).observe(field); less.onclick = () => zoom(s / Math.sqrt(max) < 1.05 ? 1 : s / Math.sqrt(max), 0, 0, true); more.onclick = () => zoom(s * Math.sqrt(max) > max * .95 ? max : s * Math.sqrt(max), 0, 0, true);
    const spot = e => { const r = field.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, on = new Map; let far = 0, mid = null, tap = 0, moved = 0;
    const pair = () => { const [a, b] = [...on.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, (a[0] + b[0]) / 2 - W / 2, (a[1] + b[1]) / 2 - H / 2] };
    field.addEventListener('pointerdown', e => { if (e.button || on.size > 1) return; on.set(e.pointerId, spot(e)); try { field.setPointerCapture(e.pointerId) } catch { } if (on.size === 2) { hide(); moved = 99;[far, ...mid] = pair() } else { moved = 0; if (s > 1.001) field.classList.add('held'); else look(...spot(e), e.pointerType !== 'mouse') } });
    field.addEventListener('pointermove', e => { const p = spot(e), was = on.get(e.pointerId); if (!was) { if (e.pointerType === 'mouse' && s <= 1.001) look(...p); return } on.set(e.pointerId, p); moved += Math.abs(p[0] - was[0]) + Math.abs(p[1] - was[1]);
      if (on.size === 2) { const [f, mx, my] = pair(); x += mx - mid[0]; y += my - mid[1]; zoom(s * f / far, mx, my); far = f; mid = [mx, my] } else if (s > 1.001) { x += p[0] - was[0]; y += p[1] - was[1]; lay() } else if (e.pointerType === 'mouse' || moved < 90) look(...p, e.pointerType !== 'mouse'); else look(...p, true) });
    const up = e => { if (!on.delete(e.pointerId)) return; field.classList.remove('held'); if (e.pointerType !== 'mouse') hide(); if (e.type === 'pointerup' && moved < 10) { const now = e.timeStamp, p = spot(e); if (now - tap < 320) { zoom(s > 1.001 ? 1 : max, p[0] - W / 2, p[1] - H / 2, true); tap = 0 } else tap = now } };
    field.addEventListener('pointerup', up); field.addEventListener('pointercancel', up); field.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !on.size) hide() }); for (const n of ['dragstart', 'mousedown']) field.addEventListener(n, e => e.preventDefault());   // the focus stays on its button
    d.addEventListener('wheel', e => { e.preventDefault(); const p = spot(e); zoom(s * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * (e.ctrlKey ? .01 : .0022)), p[0] - W / 2, p[1] - H / 2) }, { passive: false });
    const ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }; document.addEventListener('keydown', e => { if (!d.open) return; const a = ARROW[e.key]; if (a) { e.preventDefault(); const n = e.shiftKey ? 90 : 30; if (s > 1.001) { x -= a[0] * n * 2; y -= a[1] * n * 2; lay() } else if (glass.hidden) look(W / 2, H / 2); else look(gx + a[0] * n, gy + a[1] * n) } else if (e.key === '+' || e.key === '=') more.click(); else if (e.key === '-') less.click() });
    d.addEventListener('close', () => { on.clear(); hide() });
  }
  bLook.addEventListener('click', () => able ? open('look') : location.assign(src(S.cur, 1500)));
  /* the photos of the list open it too, each with its own pile. Without script they are plain links to the large photo */
  if (able) for (const [i, k] of keys.entries()) $(`#pile-${k} a`, all)?.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); sheets.look.pile = i; open('look') });

  /* 'All eight as a list': the section itself, taken into a dialog as long as the story runs */
  const link = $('.pick-note a'), home = document.createComment('the list'); all.before(home);
  if (!still && able) { const d = sheet('list', 'pick-list', `<header><h2>${$('h2').textContent}</h2>${button('close', 'Close', 'M4 4 16 16M16 4 4 16')}</header>`, ['aria-label', link.textContent]); const gap = document.createElement('div'); if (!keep) d.append(all); else d.addEventListener('close', () => { gap.replaceWith(all) });
    d.onshow = () => { if (keep && all.parentNode !== d) { gap.style.height = all.offsetHeight + 'px'; all.replaceWith(gap); d.append(all) } d.scrollTop = 0 }; $('[data-do=close]', d).autofocus = true }
  link.addEventListener('click', e => { if (still || !sheets.list || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); open('list') });

  return {
    at(x) { if (!lost) at(x) }, choose: k => choose(typeof k === 'number' ? k : keys.indexOf(k)), grab, pull, drop, put, relist: lists, look: () => open('look'),
    quiet() { T.known = true; T.show = 0 },                                   // no hint any more
    get busy() { return !!raf }, get index() { return S.cur }, get shown() { return S.shown }, get list() { return mine.slice() }, keys,
    /* the free place for the pile, in pixels of the window: words and buttons never stand in it */
    room() { const r = room.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom } },
    /* the stop comes and goes with the story */
    show(on) { if (on === shownStop) return; shownStop = on; root.classList.toggle('show', on); root.inert = !on; if (on) rest(); else { clearTimeout(calm); drop() } },
    /* the page goes back to finished pictures: no hands, no words of a single pile, only the heading, the small line and the list */
    leave() { if (lost) return; still = lost = true; for (const d of Object.values(sheets)) if (d.open) d.close(); cancelAnimationFrame(raf); raf = 0; clearTimeout(calm); plain(null); live.remove(); root.classList.remove('live', 'show'); root.inert = false },
    /* the 3D is lost: from now on a plain photo that changes at once, and the list stands in the page again. The place of the page means nothing any more */
    flatten() { if (still) return; still = lost = true; if (sheets.list?.open) sheets.list.close(); home.after(all); cancelAnimationFrame(raf); raf = 0; T.a = T.v = 0; T.held = false; const i = clamp(Math.round(S.x), 0, N - 1); model = flatModel(room, src, names); S.run = S.to = null; S.shown = -1; gone.clear(); coming.clear(); plain(null); at(i) },
  };
}

/* The hands and words of the stop "Crack it open." (tamarind): crack, pull apart, with or without seed, 'Put tamarind on my list'. The markup comes from make_imli.py, the looks from imli.css, the pod from pod.js.
   The page is the only state: it tells u (0 whole pod .. 1 two halves at rest, see pod.js) with imli.at(u); whoever presses, taps or pulls makes the page go there. So plain scrolling does everything, both ways.
   Nothing here draws. wake() asks the page for new pictures as long as pod.moving() says so.
   Make the hands first and give them the pod with join(pod) as soon as it is drawn: so the buttons are there while the 3D still loads.

   root    the element .imli
   pod     pull(a), seed(choice), hit(x, y); null = not there yet (join) or, without hands, never: the finished picture of imli.css changes with the choice
   page    { go(u, sec) }: the page moves to that place of the stop in so many seconds, and stops at once when somebody scrolls
   hands   the element that takes tap and sideways pull (touch-action: pan-y); left out where there is no 3D
   own     true: the page has its own hand for the whole story and gives this stop its part of it: touches(x, y), tug(dx), let_(), tap()
   change  called when the choice or the list has changed */
/* the places where the pod rests, and what the button does there */
export const REST = { whole: 0, open: .40, apart: 1 }, SCREENS = 3;
const NEXT = [{ to: REST.open, sec: 1.9 }, { to: REST.apart, sec: 2.8 }, { to: REST.whole, sec: 1.6 }], MID = [.28, .96], LOOK = .97;   // up to here the button cracks it; up to here it pulls it apart. A choice of seed can be seen from LOOK on
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* what the page does by itself once nobody moves it any more, so that no shell stands half cracked, no string hangs taut and no seed in the air: null, or { to, wait: ms, sec }. up: the last movement was backwards.
   From the first crack to the open pod, and from the first pull until everything lies still. One small step away from a place of rest is never undone */
export const landing = (u, up) => { const air = u > .095 && u < .395 ? [REST.whole, REST.open] : u > (up ? .405 : .45) && u < .955 ? [REST.open, REST.apart] : null; if (!air) return null; const to = air[up ? 0 : 1]; return { to, wait: 420, sec: .35 + 3.2 * Math.abs(to - u) } };

/* Does the page's own movements for it, and never under a resting finger, a held mouse button or a held scroll bar: only when the last one has let go, the wait of landing() begins.
   get() gives { u, up, busy }: busy = still gliding or drawing; go(u, sec) moves the page; stop() ends such a ride: called when somebody takes hold of the page or scrolls.
   The page calls settle() whenever it has come to rest, and hush() when it moves. A page with its own guard (the story has one: fingers and bar in index.html) only needs landing(). */
export function createCalm({ get, go, stop = () => { } }) {
  let wait = 0, fingers = 0, mouse = false; const off = [], on = (n, f) => { addEventListener(n, f, { passive: true, capture: true }); off.push(() => removeEventListener(n, f, { capture: true })) };
  const hush = () => { clearTimeout(wait); wait = 0 }, settle = () => { hush(); if (fingers || mouse) return; const s = get(), l = s.busy ? null : landing(s.u, s.up); if (l) wait = setTimeout(() => { wait = 0; if (!fingers && !mouse && !get().busy) go(l.to, l.sec) }, l.wait) };
  const touch = e => { fingers = e.touches.length; if (fingers) { hush(); if (e.type === 'touchstart') stop() } else settle() }, free = () => { if (mouse) { mouse = false; settle() } };
  for (const n of ['touchstart', 'touchend', 'touchcancel']) on(n, touch); on('wheel', () => { hush(); stop() });
  on('pointerdown', e => { if (e.pointerType !== 'mouse') return; mouse = true; hush(); if (e.target === document.documentElement) stop() });       // the scroll bar belongs to <html>
  on('pointerup', e => { if (e.pointerType === 'mouse') free() }); on('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) free() }); on('blur', e => { if (e.target === window) { fingers = 0; free() } });      // some browsers do not tell when the scroll bar is let go: the next movement does
  return { settle, hush, get held() { return !!fingers || mouse }, dispose() { hush(); off.forEach(f => f()) } };
}

export function createImli({ root, pod = null, page = { go() { } }, hands = null, own = false, wake = () => { }, change = () => { } }) {
  const $ = s => root.querySelector(s), radios = [...root.querySelectorAll('[name=seed]')], bCrack = $('[data-do=crack]'), says = [...bCrack.children], bList = $('[data-do=list]'), room = $('.imli-room'), link = $('.imli-price a'), lotText = $('.imli-price .lot'), href = link.getAttribute('href').split('&')[0];
  const live = document.createElement('p'); live.className = 'imli-live'; live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; live.setAttribute('aria-live', 'polite'); root.append(live); document.documentElement.classList.add('js'); if (pod) root.classList.add('live'); let plays = !!(hands || pod || own);       // false: only the finished picture, now or for good
  let u = 0, step = 0, seed = null, onList = false, shown = true, calm = 0, said = 'The pod is whole.';
  const state = () => u < MID[0] ? 0 : u < MID[1] ? 1 : 2;
  const mark = () => { const s = state(); if (s === step) return; step = s; says.forEach((e, i) => e.classList.toggle('now', i === s)) };     // the two hidden words only keep the width of the button
  /* once everything lies still: say it once, politely */
  const words = () => step === 0 ? u < .10 ? 'The pod is whole.' : 'The shell has its first cracks.' : step === 1 ? 'The shell is off. The sticky pulp lies open.' : 'The pulp is pulled apart. ' + (seed === 'without' ? 'The seeds have rolled out.' : seed === 'unsure' ? 'One seed has rolled out, the others are still inside.' : 'The seeds are still inside.');
  const rest = () => { clearTimeout(calm); calm = setTimeout(() => { if (!shown || !pod || (u > .165 && u < .395) || (u > .42 && u < MID[1])) return; const w = words(); if (w !== said) live.textContent = said = w }, 500) };
  const at = x => { u = clamp(x, 0, 1); mark(); rest() };
  const next = () => { const n = NEXT[step], way = Math.abs(n.to - u); page.go(n.to, step === 2 ? n.sec : clamp(n.sec * way / .45, .5, n.sec)) };
  bCrack.addEventListener('click', next);

  /* ---- with or without seed: the pod shows it, the price link says it ---- */
  const lot = () => seed ? radios.find(r => r.value === seed).dataset.lot : '';
  const choose = c => { seed = c; pod?.seed(c); link.setAttribute('href', href + (c ? '&lot=' + encodeURIComponent(lot()) : '')); lotText.textContent = c ? ', ' + lot().toLowerCase() : ''; if (pod) wake(); rest(); if (onList) tell(); change() };
  radios.forEach(r => r.addEventListener('change', () => { if (!r.checked) return; choose(r.value); if (plays && u < LOOK) page.go(REST.apart, clamp(3.4 * (1 - u), .6, 3)) }));
  // coming back or loading again: the browser keeps the choice
  const kept = () => { const r = radios.find(r => r.checked); if (r && r.value !== seed) choose(r.value) }; kept(); addEventListener('pageshow', kept);

  /* ---- my list: only this button writes on it ---- */
  const tell = () => root.dispatchEvent(new CustomEvent('imli-list', { bubbles: true, detail: { key: 'tamarind', name: 'Tamarind', seed, lot: lot(), on: onList } }));
  const put = (on = !onList) => { if (on === onList) return; onList = on; bList.setAttribute('aria-pressed', on); tell(); change() };
  bList.addEventListener('click', () => put());

  /* ---- the hand: a tap on the pod goes on to the next state, a sideways pull moves the pod under the finger and springs back; a strong one cracks it, or pulls it apart ---- */
  let id = null, x0 = 0, y0 = 0, t0 = 0, sure = false, a = 0; const off = [];
  const on = (el, n, f) => { el.addEventListener(n, f); off.push(() => el.removeEventListener(n, f)) }, spot = e => { const r = hands.getBoundingClientRect(); return pod.hit((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2) };
  const drop = () => { if (id === null) return; id = null; sure = false; hands.classList.remove('dragging'); pod?.pull(0); wake() };
  const pull = dx => { const s = dx / Math.min(190, (hands || root).clientWidth * .30); a = s / Math.sqrt(1 + s * s); pod?.pull(a); wake() }, strong = () => pod && Math.abs(a) > .72 && step < 2, tap = () => { if (step < 2) next() };
  if (hands) {
    on(hands, 'pointerdown', e => { if (!pod || e.button || id !== null || !shown || e.target.closest('a,button,input,label,summary,.imli-panel') || !spot(e)) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; sure = false; a = 0 });
    on(window, 'pointermove', e => {
      if (id === null) { if (e.pointerType === 'mouse' && shown && pod) hands.classList.toggle('over-pod', !e.target.closest?.('.imli-panel') && spot(e)); return } if (e.pointerId !== id) return;
      if (!sure) { const h = Math.abs(e.clientX - x0), v = Math.abs(e.clientY - y0); if (Math.max(h, v) < (e.pointerType === 'mouse' ? 4 : 8)) return; if (v > h) { if (e.pointerType !== 'mouse') id = null; return } sure = true; x0 = e.clientX; hands.classList.add('dragging'); try { hands.setPointerCapture(id) } catch { } }
      pull(e.clientX - x0) });
    on(window, 'pointerup', e => { if (e.pointerId !== id) return; const tap = !sure && e.timeStamp - t0 < 500 && Math.hypot(e.clientX - x0, e.clientY - y0) < 8, far = sure && strong(); drop(); if (tap && step < 2 || far) next() });
    on(window, 'pointercancel', e => { if (e.pointerId === id) drop() }); on(window, 'blur', drop);
  }
  return {
    /* the 3D is there and its first picture is drawn: it takes the choice that was made meanwhile and the place of the finished picture */
    join(p) { if (!plays || pod) return; pod = p; if (seed) p.seed(seed); root.classList.add('live'); rest() },
    at, touches: (x, y) => !!pod && shown && pod.hit(x, y), tug: pull, let_() { const far = strong(); a = 0; pod?.pull(0); wake(); if (far) next(); return far }, tap,
    choose: c => { const r = radios.find(r => r.value === c); if (r) { r.checked = true; choose(c) } }, next, put,
    get seed() { return seed }, get lot() { return lot() }, get listed() { return onList }, get step() { return step },
    /* the free place for the pod, in pixels of the window: words and buttons never stand in it. For pod.frame() */
    room() { const r = room.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom } }, roomElement: room,
    /* the stop comes and goes with the story */
    show(v) { if (v === shown) return; shown = v; root.classList.toggle('show', v); root.inert = !v; if (v) rest(); else { clearTimeout(calm); drop() } },
    /* the 3D is lost: the finished picture takes its place (the page sets .flat on <html>) */
    flatten() { if (!plays) return; drop(); plays = false; pod = null; off.forEach(f => f()); clearTimeout(calm); live.textContent = ''; root.classList.remove('live'); root.inert = false; shown = true },
    dispose() { drop(); off.forEach(f => f()); removeEventListener('pageshow', kept); clearTimeout(calm); live.remove(); root.classList.remove('live') },
  };
}

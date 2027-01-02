/* The hands and words of the stop "Break the cake." (khali, the oilcake): break it, feed or manure, cake or pieces or meal, 'Put khali on my list'. The markup comes from make_khali.py, the looks from khali.css, the cake from cake.js. Built like imli.js.
   The page is the only state: it tells u (0 whole cake .. .5 pieces .. 1 meal, see cake.js) with khali.at(u); whoever presses, taps or chooses a form makes the page go there. So plain scrolling does everything, both ways.
   Scrolling never chooses and never changes a choice. It only moves the small line under the form that can be seen just now (.seen).
   Nothing here draws. wake() asks the page for new pictures as long as cake.moving() says so.
   Make the hands first and give them the cake with join(cake) as soon as it is drawn: so the buttons are there while the 3D still loads.

   root    the element .khali
   cake    press(x, y), hit(x, y); null = not there yet (join) or, without hands, never: the finished picture of khali.css changes with the choice
   page    { go(u, sec) }: the page moves to that place of the stop in so many seconds, and stops at once when somebody scrolls
   hands   the element that takes the tap (touch-action: pan-y); left out where there is no 3D
   own     true: the page has its own hand for the whole story and gives this stop its part of it: touches(x, y), tap(x, y), both -1..1, y up
   change  called when a choice or the list has changed
   follow() goes to the form that is chosen: for a page that knows that somebody has chosen it before these hands were there */
/* the places where the cake rests in its three forms, and what the button does there */
export const REST = { cake: 0, pieces: .5, meal: 1 }, SCREENS = 3;
const FORMS = ['cake', 'pieces', 'meal'], NEXT = [{ to: REST.pieces, sec: 2.4 }, { to: REST.meal, sec: 2.8 }, { to: REST.cake, sec: 1.8 }], MID = [.27, .86];   // up to here the button breaks it; up to here it crumbles it
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* what the page does by itself once nobody moves it any more, so that no piece hangs in the air: null, or { to, wait: ms, sec }. up: the last movement was backwards.
   On purpose it does nothing where everything lies: the closed cake with its first cracks (.145) and the slabs that are half crumbled (from .42 on) are places where one may stay; test_khali.py and test.py want it so */
export const landing = (u, up) => { if (!(u > .152 && u < .400)) return null; const to = up ? .145 : .42; return { to, wait: 420, sec: .35 + 3.2 * Math.abs(to - u) } };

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

export function createKhali({ root, cake = null, page = { go() { } }, hands = null, own = false, wake = () => { }, change = () => { } }) {
  const $ = s => root.querySelector(s), all = s => [...root.querySelectorAll(s)], uses = all('[name=khali-use]'), forms = all('[name=khali-form]'), bBreak = $('[data-do=break]'), says = [...bBreak.children], bList = $('[data-do=list]'), room = $('.khali-room'), link = $('.khali-price a'), lotText = $('.khali-price .lot'), href = link.getAttribute('href').split('&')[0];
  const live = document.createElement('p'); live.className = 'khali-live'; live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; live.setAttribute('aria-live', 'polite'); root.append(live); document.documentElement.classList.add('js'); if (cake) root.classList.add('live'); let plays = !!(hands || cake || own);       // false: only the finished picture, now or for good
  let u = 0, step = -1, use = null, form = null, onList = false, shown = true, calm = 0, said = 'The cake is whole.'; const off = [];
  const on = (el, n, f, o) => { el.addEventListener(n, f, o); off.push(() => el.removeEventListener(n, f, o)) };
  /* the two hidden words only keep the width of the button; the line under the form tells what one sees, not what one has chosen */
  const mark = () => { const s = u < MID[0] ? 0 : u < MID[1] ? 1 : 2; if (s === step) return; step = s; says.forEach((e, i) => e.classList.toggle('now', i === s)); forms.forEach(r => r.parentElement.classList.toggle('seen', plays && r.value === FORMS[s])) };
  /* once everything lies still: say it once, politely */
  const words = () => u < .10 ? 'The cake is whole.' : u < .16 ? 'The cake is cracked.' : u < .57 ? 'The cake lies in pieces.' : 'The pieces are crumbled to coarse meal.';
  const rest = () => { clearTimeout(calm); calm = setTimeout(() => { if (!shown || !cake || (u >= .16 && u < .40) || (u >= .57 && u < .93)) return; const w = words(); if (w !== said) live.textContent = said = w }, 500) };
  const at = x => { u = clamp(x, 0, 1); mark(); rest() };
  const go = (to, sec) => page.go(to, clamp(sec * Math.abs(to - u) / .5, .5, sec * 1.35)), next = () => go(NEXT[step].to, step === 2 ? NEXT[2].sec / 2 : NEXT[step].sec);
  bBreak.addEventListener('click', next); mark();

  /* ---- what it is for, and in which form: the price link says it, the picture shows the form ---- */
  /* lot() is what the enquiry gets; people read it the other way round: "for khali: pieces, use not sure yet" */
  const lotOf = (l, v) => v ? l.find(r => r.value === v).dataset.lot : '', lot = () => [lotOf(uses, use), lotOf(forms, form)].filter(Boolean).join(' ');
  const tellLink = () => { const l = lot(); link.setAttribute('href', href + (l ? '&lot=' + encodeURIComponent(l) : '')); lotText.textContent = l ? ': ' + [form, use === 'unsure' ? 'use not sure yet' : use].filter(Boolean).join(', ') : ''; if (onList) tell(); change() };
  const choose = (c = {}) => { if ('use' in c) use = c.use; if ('form' in c) form = c.form; if (form) root.classList.remove('was-pieces', 'was-meal'); tellLink() };
  uses.forEach(r => r.addEventListener('change', () => { if (r.checked) choose({ use: r.value }) }));
  const show = () => { if (plays && form && Math.abs(REST[form] - u) > .004) go(REST[form], 2.4) };
  forms.forEach(r => { r.addEventListener('change', () => { if (!r.checked) return; choose({ form: r.value }); show() }); r.addEventListener('click', () => { if (r.checked && r.value === form) show() }) });       // the second: chosen before, scrolled away, pressed again
  // coming back or loading again: the browser keeps the choice
  const kept = () => { const a = uses.find(r => r.checked)?.value ?? null, b = forms.find(r => r.checked)?.value ?? null; if (a !== use || b !== form) choose({ use: a, form: b }) }; kept(); on(window, 'pageshow', kept);

  /* ---- my list: only this button writes on it ---- */
  const tell = () => root.dispatchEvent(new CustomEvent('khali-list', { bubbles: true, detail: { key: 'oilcakes', name: 'Oilcakes', use, form, lot: lot(), on: onList } }));
  const put = (v = !onList) => { if (v === onList) return; onList = v; bList.setAttribute('aria-pressed', v); tell(); change() };
  bList.addEventListener('click', () => put());

  /* ---- the hand: a press on the cake gives a jolt, dust and crumbs there, and goes on to the next form. At the end only the jolt ---- */
  let id = null, x0 = 0, y0 = 0, t0 = 0; const hand = [];
  if (hands) {
    const spot = e => { const r = hands.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2] }, on_ = (el, n, f) => { el.addEventListener(n, f); hand.push(() => el.removeEventListener(n, f)) }, words_ = e => !!e.target.closest?.('a,button,input,label,summary,.khali-panel,.khali-head');
    on_(hands, 'pointerdown', e => { if (!cake || e.button || id !== null || !shown || words_(e) || !cake.hit(...spot(e))) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp });
    on_(window, 'pointermove', e => { if (id === null && e.pointerType === 'mouse' && shown && cake) hands.classList.toggle('over-cake', !words_(e) && cake.hit(...spot(e))) });
    on_(window, 'pointerup', e => { if (e.pointerId !== id) return; id = null; if (!cake || e.timeStamp - t0 > 700 || Math.hypot(e.clientX - x0, e.clientY - y0) > 9) return; tap(...spot(e)) });
    on_(window, 'pointercancel', e => { if (e.pointerId === id) id = null }); on_(window, 'blur', () => { id = null });
  }
  const tap = (x, y) => { if (!cake || !cake.press(x, y)) return; wake(); if (step < 2) next() };
  return {
    touches: (x, y) => !!cake && shown && cake.hit(x, y), tap,
    /* the 3D is there and its first picture is drawn: it takes the place of the finished picture. A form that was chosen meanwhile has already moved the page */
    join(c) { if (!plays || cake) return; cake = c; root.classList.add('live'); rest() },
    at, next, put, follow: () => { if (shown) show() }, choose(c) { for (const [l, v] of [[uses, c.use], [forms, c.form]]) if (v !== undefined) l.forEach(r => { r.checked = r.value === v }); choose(c) },
    get use() { return use }, get form() { return form }, get lot() { return lot() }, get listed() { return onList }, get step() { return step },
    /* the free place for the cake, in pixels of the window: words and buttons never stand in it. For cake.frame() */
    room() { const r = room.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom } }, roomElement: room,
    /* the stop comes and goes with the story */
    show(v) { if (v === shown) return; shown = v; root.classList.toggle('show', v); root.inert = !v; if (v) rest(); else { clearTimeout(calm); id = null } },
    /* the 3D is lost: the finished picture takes its place (the page sets .flat on <html>): that of the form which is chosen, and as long as none is, of the one that was seen */
    flatten() { if (!plays) return; plays = false; if (!form && u > .2) root.classList.add('was-' + FORMS[Math.max(1, step)]); cake = null; id = null; hand.forEach(f => f()); hands?.classList.remove('over-cake'); clearTimeout(calm); live.textContent = ''; step = -1; mark(); root.classList.remove('live'); root.inert = false; shown = true },
    dispose() { hand.forEach(f => f()); off.forEach(f => f()); clearTimeout(calm); live.remove(); root.classList.remove('live') },
  };
}

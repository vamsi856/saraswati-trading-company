/* Shared behaviour for the business and premium sites. Everything degrades to plain links and text. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, WA = '918959190161', MAIL = 'agrawalrounak@gmail.com';
  // menu
  const b = $('.burger'), nav = $('#nav');
  if (b) { const set = o => { nav.classList.toggle('open', o); b.setAttribute('aria-expanded', o); b.textContent = o ? 'Close' : 'Menu' };
    b.onclick = () => set(!nav.classList.contains('open')); addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); b.focus() } }) }
  // videos play only while visible, and always have a pause button
  $$('.vid').forEach(box => { const v = $('video', box), k = $('.vbtn', box); let held = calm;
    const label = () => { k.textContent = v.paused ? 'Play' : 'Pause'; k.setAttribute('aria-label', k.textContent + ' video: ' + v.getAttribute('aria-label')) };
    v.onplay = v.onpause = label; label(); k.onclick = () => { held = !v.paused; v.paused ? v.play() : v.pause() };
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !held) v.play().catch(() => {}); else if (!e.isIntersecting) v.pause() }, { threshold: .2 }).observe(v) });
  // sample filter
  $$('.filter button').forEach(f => f.onclick = () => { $$('.filter button').forEach(x => x.setAttribute('aria-pressed', x === f)); $$('.zoomable .lot').forEach(l => l.hidden = f.dataset.f !== 'All' && l.dataset.tone !== f.dataset.f) });
  // sample close-up
  const d = $('.zoom'); if (d) { $$('.zoomable .lot').forEach(l => { const im = $('img', l), t = document.createElement('button'); t.type = 'button'; t.setAttribute('aria-label', 'Look closer: ' + $('b', l).textContent); im.replaceWith(t); t.append(im);
      t.onclick = () => { const z = $('img', d); z.src = im.srcset.split(', ').pop().split(' ')[0]; z.alt = im.alt; $('p', d).textContent = $('b', l).textContent + '. ' + $('span', l).textContent; d.showModal() } });
    $('button', d).onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close() } }
  // map loads only when asked for
  const m = $('.map'); if (m) $('button', m).onclick = () => { const f = document.createElement('iframe'); f.src = m.dataset.map; f.title = 'Map: Hotel Satkar Gali, Raipur'; f.loading = 'lazy'; m.replaceChildren(f) };
  // enquiry
  const q = $('#quote'); if (q) {
    const rows = $$('.q-row', q), err = $('.err', q), KG = { kg: 1, quintal: 100, tonne: 1000 };
    const read = () => rows.map(r => ({ p: r.dataset.p, key: $('[type=checkbox]', r).name, on: $('[type=checkbox]', r).checked, n: +$('[type=number]', r).value || 0, u: $('select', r).value })).filter(x => x.on);
    const sync = () => { rows.forEach(r => { const on = $('[type=checkbox]', r).checked; $('[type=number]', r).disabled = $('select', r).disabled = !on });
      const list = read(); if (list.length) err.hidden = true; dispatchEvent(new CustomEvent('quote', { detail: { list, kg: list.reduce((s, x) => s + x.n * KG[x.u], 0) } })) };
    q.addEventListener('input', sync);
    const P = new URLSearchParams(location.search), row = rows.find(r => $('[type=checkbox]', r).name === P.get('product'));
    if (row) { $('[type=checkbox]', row).checked = true; const n = parseInt(P.get('qty')); if (n > 0) $('[type=number]', row).value = n }
    window.addToQuote = (key, note) => { const r = rows.find(r => $('[type=checkbox]', r).name === key); if (r) $('[type=checkbox]', r).checked = true; const t = q.elements.note; if (note && !t.value.includes(note)) t.value = (t.value ? t.value + '\n' : '') + note; sync() };
    q.onsubmit = e => { e.preventDefault(); const list = read(), bad = rows.find(r => $('[type=checkbox]', r).checked && !$('[type=number]', r).checkValidity());
      if (!list.length || bad) { err.textContent = bad ? 'Quantity must be a whole number from 1 to 100,000.' : 'Tick at least one product first.'; err.hidden = false; $(bad ? '[type=number]' : '[type=checkbox]', bad || rows[0]).focus(); return }
      const f = q.elements, msg = ['Hello Saraswati Trading Company, I would like a price for:', ...list.map(x => `- ${x.p}${x.n ? `: ${x.n} ${x.u}` : ' (quantity to discuss)'}`), f.city.value && 'Delivery city: ' + f.city.value, f.note.value && 'Note: ' + f.note.value, f.who.value && 'Name: ' + f.who.value].filter(Boolean).join('\n');
      const mail = e.submitter?.dataset.via === 'mail', url = mail ? `mailto:${MAIL}?subject=${encodeURIComponent('Price enquiry: ' + list.map(x => x.p).join(', '))}&body=${encodeURIComponent(msg)}` : `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
      if (mail) location.href = url; else if (!window.open(url, '_blank', 'noopener')) { /* noopener returns null; the tab still opens */ } };
    sync() }
  // quiet entrances
  if (!calm && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.sec h2,.lot,.steps li,.tell li,.range a>*,.others a,.watch>div>*,.contact>*,.vids>div>*,.faq details,.prose p').forEach(el => { if (el.getBoundingClientRect().top < innerHeight) return; el.classList.add('rise'); el.style.setProperty('--d', Math.min(5, [...el.parentNode.children].indexOf(el)) * 70 + 'ms'); io.observe(el) }) }
})();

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
    const rows = $$('.q-row', q), err = $('.err', q), KG = { kg: 1, quintal: 100, tonne: 1000 }, WRONG = 'Quantity must be a number from 0.01 to 100,000.', tidy = n => +n.toFixed(3); err.hidden = true; // premium shows it when Send is pressed before this file is here (build.py)
    const badRow = () => rows.find(r => $('[type=checkbox]', r).checked && !$('[type=number]', r).checkValidity());
    const read = () => rows.map(r => ({ p: r.dataset.p, key: $('[type=checkbox]', r).name, on: $('[type=checkbox]', r).checked, n: tidy(+$('[type=number]', r).value || 0), u: $('select', r).value })).filter(x => x.on);
    // The one place the message is written. The paper slip shows it and the send buttons send it.
    const message = list => { const f = q.elements; return ['Hello Saraswati Trading Company, I would like a price for:', ...list.map(x => `- ${x.p}${x.n ? `: ${x.n} ${x.u}` : ' (quantity to discuss)'}`), f.use?.value && 'For: ' + f.use.value, f.city.value && 'Delivery city: ' + f.city.value, f.note.value && 'Note: ' + f.note.value, f.who.value && 'Name: ' + f.who.value, ...(window.Leads ? Leads.lines(list) : [])].filter(Boolean).join('\n') };
    const state = window.quoteState = () => { const list = read().map(x => ({ ...x, kg: tidy(x.n * KG[x.u]) })); return { list, kg: tidy(list.reduce((s, x) => s + x.kg, 0)), msg: list.length ? message(list) : '', bad: badRow() ? WRONG : '' } };
    // lines that addToQuote wrote belong to their product: they leave the note when it is unticked, and come back with it. The visitor's own words stay.
    const added = new Map(), note = q.elements.note, linesOf = () => note.value ? note.value.split('\n') : [];
    // after Back the browser refills the boxes, but not disabled ones: they stay open until it has done so (pageshow)
    let filling = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    const sync = auto => { rows.forEach(r => { const on = $('[type=checkbox]', r).checked, k = $('[type=checkbox]', r).name; $('[type=number]', r).disabled = $('select', r).disabled = !on && !filling;
        for (const [t, a] of added) if (a.key === k && a.on !== on) { const l = linesOf(), i = l.indexOf(t); if (on) { if (i < 0) l.push(t); a.on = true } else { if (i >= 0) l.splice(i, 1); else { added.delete(t); continue } a.on = false } note.value = l.join('\n') } });
      const detail = { ...state(), auto: auto === true }; if (detail.list.length && !detail.bad && !err.hidden) { err.hidden = true; $$('[aria-describedby]', q).forEach(i => { i.removeAttribute('aria-describedby'); i.removeAttribute('aria-invalid') }) } dispatchEvent(new CustomEvent('quote', { detail })) };
    q.addEventListener('input', sync);
    const P = new URLSearchParams(location.search), row = rows.find(r => $('[type=checkbox]', r).name === P.get('product'));
    if (row) { $('[type=checkbox]', row).checked = true; const n = tidy(parseFloat(P.get('qty'))); if (n > 0) $('[type=number]', row).value = n; const lot = P.get('lot'); if (/^[A-Za-z ]{3,40}$/.test(lot || '')) q.elements.note.value = lot }
    window.addToQuote = (key, line) => { const r = rows.find(r => $('[type=checkbox]', r).name === key); if (r) $('[type=checkbox]', r).checked = true; if (line && !linesOf().includes(line)) { note.value = [...linesOf(), line].join('\n'); added.set(line, { key, on: true }) } sync() };
    const link = (mail, list, msg) => mail ? `mailto:${MAIL}?subject=${encodeURIComponent('Price enquiry: ' + list.map(x => x.p).join(', ') + (window.Leads ? ` (${Leads.ref()})` : ''))}&body=${encodeURIComponent(msg)}` : `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
    q.onsubmit = e => { e.preventDefault(); const list = read(), bad = badRow();
      if (!list.length || bad) { err.textContent = bad ? WRONG : 'Tick at least one product first.'; err.hidden = false; const f = $(bad ? '[type=number]' : '[type=checkbox]', bad || rows[0]); (bad || rows[0]).after(err); err.id = 'q-err'; rows.forEach(r => $$('input', r).forEach(i => { i.removeAttribute('aria-describedby'); i.removeAttribute('aria-invalid') })); f.setAttribute('aria-describedby', 'q-err'); if (bad) f.setAttribute('aria-invalid', 'true'); f.focus(); return }
      const msg = message(list);
      const mail = e.submitter?.dataset.via === 'mail', url = link(mail, list, msg);
      if (mail) location.href = url; else window.open(url, '_blank', 'noopener');
      if (window.Leads) return Leads.ready(mail, link); // premium says more (leads.js)
      let after = $('.after', q); if (!after) { after = document.createElement('p'); after.className = 'after'; after.setAttribute('role', 'status'); q.append(after) }
      const a = document.createElement('a'), k = document.createElement('button'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = mail ? 'Open email again' : 'Open WhatsApp'; k.type = 'button'; k.className = 'btn alt'; k.textContent = 'Copy message';
      k.onclick = () => navigator.clipboard.writeText(msg).then(() => k.textContent = 'Copied', () => k.textContent = 'Could not copy'); after.replaceChildren('Nothing opened? ', a, ' ', k) };
    sync(); addEventListener('pageshow', () => setTimeout(() => { filling = false; sync(true) })) }
  // quiet entrances
  if (!calm && !$('#heap') && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.sec h2,.lot,.steps li,.tell li,.range a>*,.others a,.watch>div>*,.contact>*,.vids>div>*,.faq details,.prose p').forEach(el => { if (el.getBoundingClientRect().top < innerHeight) return; el.classList.add('rise'); el.style.setProperty('--d', Math.min(5, [...el.parentNode.children].indexOf(el)) * 70 + 'ms'); io.observe(el) }) }
})();

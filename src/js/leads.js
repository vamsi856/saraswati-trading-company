/* Enquiries the owner can keep track of. Loaded before app.js, premium only.
   1. "Ref: 25DEC-K7Q": made with the first product, kept while the visit lasts. A new one only when the visitor has pressed Send and then asks for other products altogether.
   2. "Found you through: visiting card": from ?src= in the link. Only the names in WORDS count; what stands in the address is never used as text.
   3. What the page says after Send was pressed. It cannot know whether the message was sent, so it never says so; it does know when the order has changed since.
   Both lines are part of the message the visitor reads before pressing Send. They live in this tab only (sessionStorage: no cookie, gone with the tab) and go nowhere else. */
window.Leads = (() => {
  const $ = (s, r = document) => r.querySelector(s), hindi = document.documentElement.lang === 'hi', KEEP = 'enquiry', VISIT = 12 * 36e5; // a phone brings old tabs back days later: that is a new visit
  const WORDS = { card: ['visiting card', 'विज़िटिंग कार्ड'], shop: ['your shop', 'आपकी दुकान'], bag: ['tag on a sack', 'बोरी पर लगा टैग'], google: ['Google', 'Google'], insta: ['Instagram', 'Instagram'], market: ['online marketplace', 'ऑनलाइन मार्केटप्लेस'] };
  const known = s => typeof s === 'string' && Object.hasOwn(WORDS, s), AZ = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  const load = () => { try { const o = JSON.parse(sessionStorage.getItem(KEEP)); if (Date.now() - o.at < VISIT) return { ref: /^\d\d[A-Z]{3}-[2-9A-HJKMNP-Z]{3}$/.test(o.ref) ? o.ref : '', asked: Array.isArray(o.asked) ? o.asked : [], src: known(o.src) ? o.src : '' } } catch {} };
  const save = () => { now.at = Date.now(); try { sessionStorage.setItem(KEEP, JSON.stringify(now)); return true } catch { return false } };
  const blank = () => ({ ref: '', asked: [], src: '' }); let now = load() || blank(), again = null; // asked: the products of the messages that were handed over. again: the last one handed over from this page
  const url = new URL(location.href), came = url.searchParams.get('src'); if (known(came)) now.src = came;
  if ((now.ref || now.src) && save() && url.searchParams.has('src')) { url.searchParams.delete('src'); history.replaceState(history.state, '', url) } // a link copied from here must not carry the tag on to somebody else
  // the visit went on without this page: Back brings it out of the browser's cache as it was left (app.js then writes the slip anew), or its tab lay open for days
  const fresh = () => { if (now.at && Date.now() - now.at >= VISIT) { now = blank(); again = null; return true } };
  addEventListener('pageshow', e => { if (!e.persisted || fresh()) return; const s = load(); if (!s) return; if (s.src) now.src = s.src; if (!again || s.ref === now.ref) { now.ref = s.ref; now.asked = s.asked } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && fresh() && window.quoteState) dispatchEvent(new CustomEvent('quote', { detail: { ...window.quoteState(), auto: true } })) });

  function make() { // always one digit among the three, so it never spells a word
    const d = new Date(), pick = () => { const a = new Uint8Array(1); do crypto.getRandomValues(a); while (a[0] >= 248); return AZ[a[0] % 31] }; let s; do s = pick() + pick() + pick(); while (!/\d/.test(s));
    return String(d.getDate()).padStart(2, '0') + MONTHS[d.getMonth()] + '-' + s }
  function ref(keys) { if (!now.ref || now.asked.length && keys.length && !keys.some(k => now.asked.includes(k))) { now.ref = make(); now.asked = []; save() } return now.ref }
  const lines = keys => { fresh(); return [now.src && (hindi ? `आपका पता यहाँ से चला: ${WORDS[now.src][1]}` : `Found you through: ${WORDS[now.src][0]}`), 'Ref: ' + ref(keys)].filter(Boolean) };
  const asked = keys => { now.asked = [...new Set([...now.asked, ...keys])]; save() };

  /* The plain WhatsApp links end with an open question ("Quantity: ") for the visitor to finish, so the two lines go in before it.
     A page of this site opened in a second tab (Ctrl, Shift, middle button) starts with an empty store, so its address takes the tag along; there it is removed again.
     Both only for the moment the link is used: an address copied from the right-button menu goes out plain, or somebody else would write under this visitor's number. */
  const HOME = new URL('.', document.currentScript.src).pathname;
  for (const t of ['click', 'auxclick']) document.addEventListener(t, e => { const a = e.target.closest?.('a[href]:not(.again-wa)'); if (!a || e.button === 2) return; const was = a.getAttribute('href'), u = new URL(a.href);
    if (u.host === 'wa.me') { const cut = (u.searchParams.get('text') || '').match(/^(.*[,.।]) (.*)$/s), keys = a.dataset.key ? [a.dataset.key] : []; if (!cut) return;
      a.href = u.origin + u.pathname + '?text=' + encodeURIComponent([cut[1], ...lines(keys), cut[2]].join('\n')); asked(keys) }
    else if (now.src && (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) && u.origin === location.origin && u.pathname.startsWith(HOME) && !/\.\w+$/.test(u.pathname)) { u.searchParams.set('src', now.src); a.href = u }
    else return; setTimeout(() => a.setAttribute('href', was)) }, true);

  /* after Send was pressed. The place for the sentence is there from the start, so a screen reader hears it. Class small: along.js keeps its slice off such lines */
  const q = $('#quote');
  if (q) { const box = document.createElement('div'); box.className = 'next-step'; box.innerHTML = '<p class="small" role="status"></p><div class="small" hidden><a class="again-wa" rel="noopener">Open again</a><button type="button" aria-live="polite">Copy message</button><a>Call</a></div>'; $('.acts', q).after(box);
    const say = $('p', box), row = $('div', box), open = $('a', row), copy = $('button', row), call = $('a:last-child', row); call.href = $('.bar a[href^="tel:"]').href;
    let back = 0; const reset = () => { clearTimeout(back); copy.textContent = 'Copy message' };
    copy.onclick = async () => { let done = true; try { const d = window.quoteState(); await navigator.clipboard.writeText(d.msg); took(d) } catch { done = false } clearTimeout(back); copy.textContent = done ? 'Copied' : 'Could not copy'; back = setTimeout(reset, 2500) };
    const took = d => asked(d.list.map(x => x.key));
    // "ready" only while WhatsApp holds exactly what stands on the slip. After a change it still holds the old message, and the links carry the new one
    const show = d => { const ok = again && d.msg && !d.bad, at = again?.mail ? 'your email' : 'WhatsApp', text = !ok ? '' : d.msg === again.msg ? `Your message is ready. Press Send in ${at}.` : `Your message has changed. Open it again in ${at}.`; if (say.textContent !== text) say.textContent = text; row.hidden = !ok; if (ok) open.href = again.link(again.mail, d.list, d.msg) };
    const handed = () => { const d = window.quoteState(); again.msg = d.msg; took(d); reset(); show(d) };
    open.onclick = handed; open.onauxclick = e => { if (e.button === 1) handed() };
    addEventListener('quote', e => { reset(); show(e.detail) });
    var ready = (mail, link) => { again = { mail, link }; open.target = mail ? '' : '_blank'; handed() } }
  return { lines: list => lines(list.map(x => x.key)), ref: () => now.ref, ready };
})();

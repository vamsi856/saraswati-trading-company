"""The order slip (slip.js): fed out line by line, one line printed again, torn off when sent, back when the visitor returns.
Nothing is ever sent: wa.me is answered here and the email button's own action is taken away first. Usage: slip.py <built root>"""
import sys, threading, functools, http.server, urllib.parse
from playwright.sync_api import sync_playwright


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


http.server.ThreadingHTTPServer.request_queue_size = 64  # a busy computer must not refuse a file
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=sys.argv[1]))
threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_port}/premium/"
ARGS = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"]
N = "[data-p=Amchoor] input[type=number]"
HELP = """(() => { const $ = s => document.querySelector(s); window.cls = 0; window.hits = []; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput && !e.sources.every(x => x.node?.className === 'scale-total')) { cls += e.value; hits.push([Math.round(e.value * 1e4) / 1e4, Math.round(e.startTime), ...e.sources.slice(0, 4).map(x => x.node?.id || x.node?.className || x.node?.nodeName)]) } })).observe({ type: 'layout-shift', buffered: true });
 window.slipNow = () => { const b = e => e?.getBoundingClientRect(), el = $('#slip'), r = $('.slip-roll') || $('.paper'), p = b($('.paper')), q = b(r), o = +getComputedStyle(r).opacity;
  return { hidden: el.hidden, cls: el.className, off: Math.round((q.top - p.top - parseFloat(getComputedStyle($('.paper')).paddingTop)) * 10) / 10, seen: o, run: document.getAnimations().filter(a => a.effect?.target?.closest?.('.slip') && a.playState === 'running').length, text: $('#slip pre').textContent, want: quoteState().msg, slot: b(el).top } };
 // where everything on the paper stands, frame by frame
 window.watch = ms => new Promise(done => { const out = [], t0 = performance.now(), f = () => { const w = $('.slip-win').getBoundingClientRect().top, s = $('.slip-sheet:not(.slip-shade)'); out.push([performance.now() - t0, $('#slip h3').getBoundingClientRect().top - w, s ? s.getBoundingClientRect().bottom - w : 0, $('.slip-head') ? 1 : 0]); performance.now() - t0 < ms ? requestAnimationFrame(f) : done(out) }; f() });
 const mine = () => document.getAnimations().filter(a => a.effect?.target?.closest?.('.slip')), len = a => a.effect.getComputedTiming().endTime;
 // the animations that run now, stepped by hand every 10 ms: a busy computer cannot blur that
 window.stepped = look => { const F = mine(); F.forEach(a => a.pause()); const end = Math.max(0, ...F.map(len)), out = []; for (let t = 0; t < end + 10; t += 10) { F.forEach(a => a.currentTime = Math.min(t, len(a) - .01)); out.push(look(t)) } F.forEach(a => a.finish()); return { end: Math.round(end), out } };
 // a new note: where the paper ends, what is shown of it and where the line below it stands (px below the slot)
 window.noted = v => { const f = $('[name=note]'), top = () => $('.slip-win').getBoundingClientRect().top, edge = () => Math.round($('.slip-sheet:not(.slip-shade)').getBoundingClientRect().bottom - top()), before = edge(); f.value = v; f.dispatchEvent(new Event('input', { bubbles: true }));
  const heads = document.querySelectorAll('.slip-head').length, first = Math.min(...mine().filter(a => a.effect.target.className === 'slip-ink').map(a => a.effect.getTiming().delay)), L = [...document.querySelectorAll('.slip-line')], name = L.find(l => l.textContent.startsWith('Name:')), ink = L.filter(l => l !== name && !/^(Ref|Found you through): /.test(l.textContent)).map(l => l.querySelector('.slip-ink'));
  const r = stepped(() => { let low = -1e4; for (const i of ink) { const b = i.getBoundingClientRect(), c = getComputedStyle(i).clipPath, n = c.startsWith('inset') ? parseFloat(c.slice(6).split(' ')[2]) : c.startsWith('polygon') ? b.height - parseFloat(c.split(' ').pop()) + 3 : 0; if (b.height - n > 0) low = Math.max(low, b.bottom - Math.max(0, n)) } return [edge(), Math.round(low - top()), name ? Math.round(name.getBoundingClientRect().top - top()) : 0] }); return { before, heads, first, ...r } } })()"""
LINES = "\n".join(f"{i}. dry slices, light colour, bags of 25 kg" for i in range(1, 26))
FIVE = ("We need dry and clean material without seed for our masala factory in Nagpur, packed in 25 kg bags. " * 5).strip()
bad = []


def ok(c, what, extra=""):
    print("  ok " if c else "  BAD", what, "" if c else extra, flush=True)
    if not c: bad.append(what)


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=ARGS)
    errs, sent = [], []

    def new(size=(390, 844), phone=True, **k):
        c = b.new_context(viewport={"width": size[0], "height": size[1]}, is_mobile=phone, has_touch=phone, **k)
        c.set_default_timeout(8000)
        c.route("https://wa.me/**", lambda r: (sent.append(urllib.parse.unquote(r.request.url).split("text=")[1]), r.fulfill(body="ok")))
        c.add_init_script("addEventListener('DOMContentLoaded',()=>{" + HELP + "})")
        pg = c.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        return pg

    def show(pg, sel="#slip", at="center"):
        pg.evaluate("([s,a]) => document.querySelector(s).scrollIntoView({behavior: 'instant', block: a})", [sel, at])

    def now(pg): return pg.evaluate("slipNow()")

    def still(pg):  # up to 6 seconds: a busy computer is slow, an animation that never ends is a fault
        try: pg.wait_for_function("(s => !s.run && !/\\b(wait|off)\\b/.test(s.cls))(slipNow())", timeout=6000)
        except Exception: pass
        return now(pg)

    def flat(s): return s["off"] == 0 and s["seen"] == 1 and not s["run"] and "off" not in s["cls"].split() and s["text"] == s["want"]

    for size, phone in (((390, 844), True), ((1440, 900), False)):
        w = f"{size[0]}: "
        pg = new(size, phone)
        pg.goto(U + "?gl=force")
        pg.wait_for_timeout(1500)
        show(pg, "#quote", "start")
        pg.wait_for_timeout(500)
        pg.evaluate("(() => { cls = 0; hits.length = 0 })()")  # what the page does while it loads is not this test's business
        # ticked while the slot is out of sight: the paper waits in the machine, the words are ready
        show(pg, "[name=amchoor]", "end")
        pg.wait_for_timeout(300)
        pg.click("[name=amchoor]")
        pg.wait_for_timeout(300)
        s = now(pg)
        ok("wait" in s["cls"] and s["text"] == s["want"] and s["text"], w + "ticked out of sight: the paper waits, the words are ready", s)
        h = pg.evaluate("document.querySelector('.paper').offsetHeight")
        fr = pg.evaluate("(document.querySelector('#slip').scrollIntoView({behavior: 'instant', block: 'center'}), watch(1300))")
        y = [round(f[1]) for f in fr]
        ok(y[0] < -h * .5 and y[-1] > 0 and all(b_ >= a - 1 for a, b_ in zip(y, y[1:])), w + "comes out of the slot, only ever forwards", y)
        s = still(pg)
        ok(flat(s), w + "lies flat and still afterwards", s)

        # the pan: a changed number is printed again and nothing else moves
        pg.wait_for_timeout(400)
        pg.evaluate("document.querySelector('.scale-pan').focus({preventScroll: true})")
        pg.keyboard.press("Enter")
        fr = pg.evaluate("watch(700)")
        ok(any(f[3] for f in fr) and len({round(f[1], 1) for f in fr}) == 1 and len({round(f[2], 1) for f in fr}) == 1, w + "a new quantity: printed again in its line, the paper stays", fr[:6])
        ok(flat(still(pg)), w + "still again", now(pg))
        # holding: too quick to print each one, the words are right all the time
        r = pg.evaluate("""async n => { const f = document.querySelector(n), wrong = []; let c = 0; for (let i = 0; i < 25; i++) { f.value = 100 + i * 10; f.dispatchEvent(new Event('input', {bubbles: true})); if (document.querySelector('#slip pre').textContent !== quoteState().msg) wrong.push(i); await new Promise(r => setTimeout(r, 48)) } return wrong }""", N)
        ok(not r, w + "holding the pan: the slip is right at every step", r)
        # typing: the first letter adds a line at the bottom, everything above stays, no letter is lost
        pg.wait_for_timeout(500)
        pg.evaluate("document.querySelector('[name=city]').focus({preventScroll: true})")
        pg.wait_for_timeout(300)
        pg.evaluate("window.seenAll = watch(1500), 0")
        for ch in "Nagpur":
            pg.keyboard.type(ch)
            pg.wait_for_timeout(60)
        fr = pg.evaluate("seenAll")
        up = [f[2] for f in fr]
        ok(max(f[1] for f in fr) - min(f[1] for f in fr) < .6, w + "typing: the lines above never move", [round(f[1], 1) for f in fr])
        ok(all(b_ >= a - .6 for a, b_ in zip(up, up[1:])), w + "typing: the paper only grows", [round(v, 1) for v in up])
        ok(flat(still(pg)) and "Delivery city: Nagpur" in now(pg)["text"], w + "typing: right and still at the end", now(pg))
        # a second product and a product less
        pg.evaluate("document.activeElement.blur()")
        for k, v in ((1, "a product more"), (0, "a product less")):
            pg.click("[name=tamarind]")
            show(pg)
            pg.wait_for_timeout(900)
            s = still(pg)
            ok(flat(s) and ("Tamarind" in s["text"]) == bool(k), w + v + ": complete and still", s)
        c = pg.evaluate("[cls, hits]")
        ok(c[0] < .001, w + "no layout shift", c)
        # a wrong amount and a long note: the lines that did not change are never printed again
        T = "[...document.querySelectorAll('.slip-line')].filter(l => l.querySelector('.slip-head')).map(l => l.textContent)"
        pg.evaluate("n => { const f = document.querySelector(n); f.value = -5; f.dispatchEvent(new Event('input', {bubbles: true})) }", N)
        pg.wait_for_timeout(900)
        ok(flat(still(pg)) and pg.locator(".slip-bad").is_visible(), w + "a wrong amount is said on the slip", now(pg))
        pg.evaluate("n => { const f = document.querySelector(n); f.value = 340; f.dispatchEvent(new Event('input', {bubbles: true})) }", N)
        pg.wait_for_timeout(900)
        pg.evaluate("addToQuote('oilcakes', 'Broken pieces for feed, please send a photo of the lot that is in stock today')")
        again = pg.evaluate(T)
        still(pg)
        ok(len(again) == 2 and "Oilcakes" in again[0] and "Broken" in again[1], w + "only the two new lines are printed", again)
        ok(flat(still(pg)), w + "long note: complete and still", now(pg))
        pg.evaluate("document.querySelector('[name=oilcakes]').click()")
        pg.wait_for_timeout(700)
        ok(pg.inner_text("#slip pre") == now(pg)["want"], w + "read out and copied as plain lines", pg.inner_text("#slip pre"))

        pg.wait_for_timeout(300)
        pg.evaluate("(() => { cls = 0; hits.length = 0 })()")  # these changes came from this file, not from a hand
        # the feed again, stepped by hand so that a busy computer cannot blur it: rows with a rest between them
        pg.evaluate("[0, 1].forEach(() => document.querySelector('[name=amchoor]').click())")
        show(pg)
        y = pg.evaluate("""async () => { let a; while (!(a = document.querySelector('.slip-roll').getAnimations()[0])) await new Promise(requestAnimationFrame); a.pause(); const end = a.effect.getComputedTiming().endTime, out = []; for (let t = 0; t < end; t += 8) { a.currentTime = t; out.push(Math.round(document.querySelector('#slip h3').getBoundingClientRect().top)) } a.play(); return out }""")
        rests = sum(1 for v in set(y) if y.count(v) >= 3)
        ok(rests >= 5 and y == sorted(y), w + f"line by line, not in one slide ({rests} rests)", y)
        still(pg)
        pg.fill(N, "340")
        pg.evaluate("document.activeElement.blur()")
        pg.wait_for_timeout(700)
        # a long note at once: the paper goes from its old edge to its new one, never an empty hole, never words over words
        pg.evaluate("(() => { const f = document.querySelector('[name=who]'); f.value = 'Ramesh'; f.dispatchEvent(new Event('input', {bubbles: true})) })()")
        show(pg)
        for what, v in (("25 lines", LINES), ("5 sentences", FIVE)):
            still(pg)
            r = pg.evaluate("v => noted(v)", v)
            e = [o[0] for o in r["out"]]
            ok(r["end"] <= 600 and not r["heads"] and r["first"] == 0 and abs(e[0] - r["before"]) <= 1 and e == sorted(e) and e[-1] > e[0] + 150, w + what + " pasted: the paper grows from where it was, in .6 s", (r["end"], r["heads"], r["before"], e))
            gap = [o[2] - o[1] for o in r["out"] if o[1] > 0]
            ok(max(map(abs, gap)) <= 2, w + what + " pasted: the words fill the paper all the time", gap)
            if v == LINES:  # a tall slip: fed and torn in the same time, and it stays on the screen
                pg.evaluate("[0, 1].forEach(() => document.querySelector('[name=amchoor]').click())")
                show(pg, at="start")
                pg.wait_for_function("document.querySelector('.slip-roll').getAnimations().length")
                r = pg.evaluate("[document.querySelector('.slip-roll').getAnimations()[0].effect.getComputedTiming().endTime, document.querySelector('#slip').getAnimations({subtree: true}).filter(a => a.effect.pseudoElement).length]")
                ok(r[0] <= 901 and r[1] == 1, w + "a tall slip feeds in .9 s, the machine gives with it", r)
                still(pg)
                show(pg, "[data-via=wa]", "end")
                pg.evaluate("window.opened = window.open, window.open = () => null, 0")
                r = pg.evaluate("""() => { const r = document.querySelector('.slip-roll'), s = document.querySelector('.slip-sheet:not(.slip-shade)'); document.querySelector('[data-via=wa]').click(); return stepped(() => [Math.round(s.getBoundingClientRect().right - innerWidth), new DOMMatrix(getComputedStyle(r).transform).f]) }""")["out"]
                ok(max(o[0] for o in r) <= 0 and r[16][1] < r[13][1] < 20 and r[36][1] < -100, w + "torn: free after .13 s, well away after .36 s, never past the edge of the screen", r)
                pg.evaluate("window.open = window.opened, dispatchEvent(new Event('focus'))")
                still(pg)
                show(pg)
                still(pg)
            r = pg.evaluate("noted('')")
            ok(r["end"] <= 100 and flat(still(pg)), w + what + " taken out: nothing is drawn up for seconds", r["end"])
        show(pg)
        r = pg.evaluate("noted('Pale slices, cut thin and very dry, packed in clean bags of twenty five kilos')")
        ok(r["heads"] == 1 and r["first"] <= 90 and all(o[1] <= o[2] + 1 for o in r["out"][r["first"] // 10 + 1:]), w + "a short note is printed as soon as there is a row for it", r)
        still(pg)
        pg.evaluate("noted('')")
        still(pg)
        pg.wait_for_timeout(200)  # the last change of this file is counted a moment later
        pg.evaluate("(() => { cls = 0; hits.length = 0 })()")
        # sent: WhatsApp first, then the paper; back again when the visitor returns
        sent.clear()
        show(pg, "[data-via=wa]", "end")
        pg.wait_for_timeout(400)
        want = now(pg)["want"]
        pg.evaluate("(() => { const o = window.open; window.open = (...a) => { window.first = document.querySelector('#slip').classList.contains('off'); return o.apply(window, a) } })()")
        with pg.context.expect_page() as pop:
            pg.click("[data-via=wa]")
        s = now(pg)
        ok(pg.evaluate("window.first") is False and "off" in s["cls"].split(), w + "WhatsApp opens before the paper moves", s)
        pop.value.wait_for_load_state()
        pg.wait_for_timeout(300)
        ok(sent == [want], w + "exactly the words on the slip are sent", (sent, want))
        pop.value.close()
        pg.bring_to_front()
        ok(flat(still(pg)), w + "the slip is back when the visitor returns", now(pg))
        # away and back, as with a real new tab: for a moment only the torn edge hangs in the slot, then the fresh copy
        still(pg)
        pg.evaluate("window.open = () => null, window.hide = v => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => v}); document.dispatchEvent(new Event('visibilitychange')) }, 0")
        pg.click("[data-via=wa]")
        pg.evaluate("hide(true)")
        pg.wait_for_timeout(1700)
        a = now(pg)
        r = pg.evaluate("""async () => { const t0 = performance.now(), off = () => document.querySelector('#slip').classList.contains('off'); hide(false); dispatchEvent(new Event('focus')); const stub = document.querySelector('.slip-stub').getBoundingClientRect().height; while (off()) await new Promise(r => setTimeout(r, 5)); delete document.hidden; return [stub, performance.now() - t0] }""")
        ok("off" in a["cls"].split() and r[0] > 10 and 240 < r[1] < 700, w + "back again: first the torn edge, then a fresh copy", (a, r))
        ok(flat(still(pg)), w + "and it lies there complete", now(pg))
        # nothing opened at all: it comes back by itself. Changed while it is away: back with the new words
        pg.evaluate("window.open = () => null, 0")
        pg.click("[data-via=wa]")
        pg.wait_for_timeout(200)
        box = pg.locator("#quote .acts").bounding_box()
        pg.wait_for_timeout(520)
        a = now(pg)
        ok(a["seen"] == 0 and flat(still(pg)), w + "nothing opened: gone, then back by itself", (a, now(pg)))
        ok(pg.locator("#quote .acts").bounding_box() == box, w + "the buttons never move meanwhile")
        pg.click("[data-via=wa]")
        pg.wait_for_timeout(100)
        pg.evaluate("n => { const f = document.querySelector(n); f.value = 750; f.dispatchEvent(new Event('input', {bubbles: true})) }", N)
        ok(flat(still(pg)) and "750" in now(pg)["text"], w + "changed while it was away: back with the new words", now(pg))
        pg.evaluate("(() => { document.querySelector('#quote').onsubmit = e => e.preventDefault() })()")
        pg.click("[data-via=mail]")
        pg.wait_for_timeout(150)
        ok("off" in now(pg)["cls"].split(), w + "sent by email: torn off too")
        c = pg.evaluate("[cls, hits]")
        ok(c[0] < .001, w + "no layout shift, sent and back", c)
        # turned / resized and scrolled in the middle of it
        pg.set_viewport_size({"width": size[1], "height": size[0]} if phone else {"width": 1000, "height": 800})
        pg.wait_for_timeout(500)
        pg.set_viewport_size({"width": size[0], "height": size[1]})
        pg.wait_for_timeout(300)
        show(pg)
        ok(flat(still(pg)), w + "resized in the middle of it: right place", now(pg))
        ok(pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), w + "nothing sticks out")
        pg.context.close()

    # jumped over: finished without having been seen; back up it is simply there
    pg = new()
    pg.goto(U + "?gl=force")
    pg.wait_for_timeout(1200)
    pg.evaluate("document.querySelector('[name=oilcakes]').click()")
    pg.wait_for_timeout(200)
    pg.keyboard.press("End")
    pg.wait_for_function("scrollY + innerHeight > document.documentElement.scrollHeight - 300")
    pg.wait_for_timeout(1300)
    s = still(pg)
    ok(flat(s) and s["slot"] < 0, "End key: the slip above is finished", s)
    # sent with the slip out of sight, everything unticked, ticked again
    show(pg)
    pg.evaluate("document.querySelector('[name=oilcakes]').click()")
    ok(now(pg)["hidden"], "nothing ticked: no slip")
    pg.evaluate("document.querySelector('[name=oilcakes]').click()")
    pg.wait_for_timeout(120)
    pg.emulate_media(media="print")
    ok(pg.evaluate("getComputedStyle(document.querySelector('.slip-roll')).transform") == "none", "printed on paper in the middle of it: complete")
    pg.emulate_media(media="screen")
    pg.context.close()

    # the contact page: its product comes with the address, leave and come Back
    pg = new((1440, 900), False)
    pg.goto(U + "contact/?product=tamarind&qty=250")
    pg.wait_for_timeout(500)
    show(pg)
    pg.wait_for_timeout(1500)
    ok(flat(still(pg)) and "250" in now(pg)["text"], "contact page: printed", now(pg))
    pg.goto(U + "samples/")
    pg.go_back()
    pg.wait_for_timeout(900)
    show(pg)
    pg.wait_for_timeout(1500)
    ok(flat(still(pg)) and "Tamarind" in now(pg)["text"], "Back: the slip is there", now(pg))
    pg.context.close()

    # less motion, the file missing, a low window
    for what, k, size, block in (("reduced motion", {"reduced_motion": "reduce"}, (390, 844), 0), ("slip.js missing", {}, (390, 844), 1), ("low window", {}, (844, 390), 0)):
        pg = new(size, **k)
        if block: pg.route("**/slip.js*", lambda r: r.abort())
        pg.goto(U)
        pg.wait_for_timeout(900)
        show(pg)
        pg.evaluate("document.querySelector('[name=amchoor]').click()")
        show(pg)
        if "reduced" in what: ok(flat(now(pg)), what + ": there at once", now(pg))
        pg.wait_for_timeout(1700)
        s = now(pg)
        ok(s["text"] == s["want"] and s["seen"] == 1 and not s["run"] and (block or s["off"] == 0), what + ": complete", s)
        pg.evaluate("window.open = () => null, 0")
        pg.click("[data-via=wa]")
        pg.wait_for_timeout(200)
        if "reduced" in what: ok(now(pg)["off"] == 0 and now(pg)["seen"] == 1, what + ": the slip stays when sent", now(pg))
        pg.context.close()

    pg = new()
    pg.goto(U)
    pg.evaluate("document.querySelector('[name=amchoor]').click(), addToQuote('amchoor', 'Pale slices, cut thin and very dry, packed in clean bags of twenty five kilos')")
    wide = []
    for w in (320, 360, 430, 600, 768, 820, 1024, 1280, 1920):
        pg.set_viewport_size({"width": w, "height": 900})
        show(pg)
        pg.wait_for_timeout(200)
        r = pg.evaluate("(() => { const a = document.querySelector('.slip-roll').getBoundingClientRect(), p = document.querySelector('#slip pre'); return [document.documentElement.scrollWidth - innerWidth, p.scrollWidth - p.clientWidth, a.right - innerWidth] })()")
        if r[0] > 0 or r[1] > 0 or r[2] > 0: wide.append((w, r))
    ok(not wide, "320 to 1920 wide: nothing sticks out", wide)
    pg.context.close()
    ok(not errs, "no errors", errs)
    b.close()
print("slip", "OK" if not bad else f"{len(bad)} PROBLEMS: {bad}")
sys.exit(bool(bad))

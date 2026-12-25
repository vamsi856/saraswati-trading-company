"""How things arrive on the premium pages (arrive.js): footer, piles, headers, lists, tiles, questions.
Whatever happens (jumps, filter, close-up, resize, Back, reduced motion, no script) everything ends finished and visible.
Usage: arrive.py <built root> <shots folder> [a|b]   a: jumps, piles, footer.  b: stopping at the edge, Tab key, broken pictures, widths, Back, no motion, no script"""
import sys, os, threading, functools, http.server
from playwright.sync_api import sync_playwright

root, shots = sys.argv[1:3]
PART = (sys.argv[3:] or ["ab"])[0]
os.makedirs(shots, exist_ok=True)


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


http.server.ThreadingHTTPServer.request_queue_size = 64  # a busy computer must not refuse a file
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_port}/premium/"
ARGS = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"]
PHONE, DESK = {"width": 390, "height": 844}, {"width": 1440, "height": 900}
INNER = ["amchoor/", "tamarind/", "oilcakes/", "samples/", "contact/", "list/", "hi/"]
# what is not finished: things still hidden, drawing over the page, moving, or a name that is not whole
LEFT = """() => { const l = [];
 document.querySelectorAll('.arr-wait').forEach(e => l.push('hidden ' + e.tagName + ' ' + (e.textContent || e.currentSrc || '').slice(0, 24)));
 document.querySelectorAll('.arr-pour,.arr-shade').forEach(e => l.push(e.className)); document.querySelectorAll('.rise:not(.in)').forEach(e => l.push('rise'));
 document.getAnimations().forEach(a => { const c = a.effect?.target?.closest?.('.lot,.tell,.sec,.others,.faq,.p-hero,.c-grid'); if (c && a.playState === 'running') l.push('moving ' + a.effect.target.tagName) });
 document.querySelectorAll('.lot:not([hidden]) img,.p-art .art,.tell li,.sec h2,.others b,.prose p,.faq summary').forEach(e => { let o = 1; for (let k = e; k; k = k.parentElement) o *= +getComputedStyle(k).opacity; if (o < .99) l.push('faint ' + e.tagName) }); return l }"""
NAME = """() => { const b = [...document.querySelectorAll('.sign span b')], p = [...document.querySelectorAll('.sign path')]; return b.every(e => !e.style.transform) && p.every((e, i) => e.getAttribute('transform') === `rotate(${i * 45})`) && !document.querySelector('.arr-rise') && document.querySelector('.sign span').textContent === 'Saraswati' }"""
# frame by frame while a pile is poured: haze = share of see-through pixels in the empty margins beside the pile, above the floor; mass = how much of the space above the pile's own
# place is filled at most; soft = frames in which the canvas is half faded; under = the photo stands complete under a canvas that starts to fade
WATCH = """() => { window.W = { haze: 0, mass: 0, soft: 0, bare: 0, n: 0 }; const t0 = performance.now(); (function f() {
 for (const c of document.querySelectorAll('.arr-pour')) { const o = +getComputedStyle(c).opacity, im = c.parentNode.querySelector('img'); if (o > .02 && o < .98) { W.soft++; if (getComputedStyle(im).opacity !== '1') W.bare++ }
  if (!c.width || o < 1) continue; const w = c.width, h = c.height, g = c.getContext('2d'), side = Math.round(w * .09), a = [g.getImageData(0, h * .2 | 0, side, h * .5 | 0), g.getImageData(w - side, h * .2 | 0, side, h * .5 | 0)]; let n = 0, m = 0; a.forEach(d => { for (let i = 3; i < d.data.length; i += 4) { m++; if (d.data[i] > 6 && d.data[i] < 130) n++ } });
  if (!m) continue; W.haze = Math.max(W.haze, n / m); const x0 = w * .3 | 0, d = g.getImageData(x0, h * .12 | 0, w * .4 | 0, h * .14 | 0).data; let q = 0; for (let i = 3; i < d.length; i += 4) q += d[i] > 40; if (getComputedStyle(im).opacity < .5) W.mass = Math.max(W.mass, q / (d.length / 4)); W.n++ }
 if (performance.now() - t0 < 1900) requestAnimationFrame(f) })() }"""
PROG = """() => [...document.querySelectorAll('.sign span b')].filter(e => !/em\\)/.test(e.style.transform)).length"""
bad = []


def ok(c, what, extra=""):
    print("  ok " if c else "  BAD", what, "" if c else extra, flush=True)
    if not c: bad.append(what)


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=ARGS)
    errs = []

    def new(size=PHONE, block=None, **k):
        c = b.new_context(viewport=size, is_mobile=size["width"] < 800, has_touch=size["width"] < 800, **k)
        c.add_init_script("window.CLS=0;new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)CLS+=e.value})).observe({type:'layout-shift'})")
        pg = c.new_page()
        if block: pg.route(block, lambda r: r.abort())
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        return pg

    jump = lambda pg, y: pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", y)

    if "a" in PART:
        # 1. End key on every page: straight to a finished page, above and below
        for size, name in ((PHONE, "phone"), (DESK, "desktop")):
            pg = new(size)
            for u in INNER if name == "phone" else INNER[:5]:
                pg.goto(U + u)
                pg.wait_for_timeout(350)
                ok(not pg.evaluate("document.querySelectorAll('.arr-wait:is(p,h2):not(.tell *,aside *)').length"), f"{name} {u}: plain headings and paragraphs just stand") if u == "contact/" else None
                pg.evaluate("document.activeElement.blur()")
                pg.keyboard.press("End")
                pg.wait_for_timeout(250)
                jump(pg, 1e6)
                pg.wait_for_timeout(350)
                up = pg.evaluate("() => [...document.querySelectorAll('.arr-wait')].filter(e => e.getBoundingClientRect().bottom < 0).length")
                pg.wait_for_timeout(1150)
                left, whole = pg.evaluate(LEFT), pg.evaluate(NAME)
                ok(not left and whole and not up, f"{name} {u}: End key leaves a finished page", (left[:5], whole, up))
            pg.context.close()

        # 2. the piles, scrolled to: poured, then gone without a trace. Idle afterwards, nothing shifts
        for size, name in ((PHONE, "phone"), (DESK, "desktop")):
            pg = new(size)
            pg.goto(U + "samples/")
            pg.wait_for_timeout(1500)
            ok(pg.evaluate("getComputedStyle(document.querySelector('.lot img')).opacity") == "1", f"{name}: the first pile was never hidden")
            s0 = pg.evaluate("CLS")
            pg.evaluate("""() => { window.F = []; let l = performance.now(); (function f(t) { F.push(t - l); l = t; if (F.length < 160) requestAnimationFrame(f) })(l) }""")
            jump(pg, pg.evaluate("document.querySelector('.lot:nth-child(5) img').getBoundingClientRect().top + scrollY - innerHeight * .4"))
            pg.wait_for_timeout(330)
            n = pg.evaluate("document.querySelectorAll('.arr-pour').length")
            pg.screenshot(path=f"{shots}/pour-{name}.png")
            ok(n >= 2, f"{name}: piles are being poured", n)
            pg.wait_for_timeout(1500)
            ok(pg.evaluate("document.querySelectorAll('.arr-pour').length") == 0 and not [x for x in pg.evaluate(LEFT) if "IMG" in x and "hidden" not in x], f"{name}: the piles stand, the canvases are gone", pg.evaluate(LEFT))
            f = sorted(pg.evaluate("F")[2:])
            print(f"       frames while pouring: median {f[len(f) // 2]:.1f} ms, p95 {f[int(len(f) * .95)]:.1f} ms")
            ok(f[len(f) // 2] < 20, f"{name}: smooth while pouring", f[len(f) // 2])
            ok(pg.evaluate("CLS") - s0 < .001, f"{name}: nothing shifts", pg.evaluate("CLS") - s0)
            quiet = pg.evaluate("""async () => { let n = 0; const m = new MutationObserver(l => n += l.length); m.observe(document.body, { subtree: true, attributes: true, childList: true }); const q = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (...a) { n++; return q.apply(this, a) }; await new Promise(r => setTimeout(r, 600)); m.disconnect(); return n }""")
            ok(quiet == 0, f"{name}: idle afterwards", quiet)

            # what is seen while it is poured (a second pour, because reading the canvas back is slow)
            pg.goto(U + "samples/?2")
            pg.wait_for_timeout(1300)
            pg.evaluate(WATCH)
            jump(pg, pg.evaluate("document.querySelector('.lot:nth-child(5) img').getBoundingClientRect().top + scrollY - innerHeight * .4"))
            pg.wait_for_timeout(2100)
            w = pg.evaluate("W")
            print("       ", {k: round(v, 3) for k, v in w.items()})
            ok(w["n"] > 5 and w["haze"] < .02, f"{name}: no shadows in the air beside a pile", w)
            ok(w["mass"] < .85, f"{name}: single slices with air between them, no block", w)
            ok(w["soft"] >= 3 and not w["bare"], f"{name}: the canvas fades out over the finished photo", w)
            if name == "desktop":
                pg.context.close()
                continue
            # 3. the filter and the close-up in the middle of it
            pg.reload()
            jump(pg, 0)
            pg.wait_for_timeout(300)
            pg.evaluate("document.querySelectorAll('.filter button')[3].click()")
            pg.wait_for_timeout(1300)
            shown = pg.evaluate("[...document.querySelectorAll('.lot:not([hidden])')].map(l => l.dataset.tone + getComputedStyle(l.querySelector('img')).opacity)")
            ok(shown and set(shown) == {"Dark1"} and not pg.evaluate("document.querySelectorAll('.arr-pour,.lot .arr-wait').length"), f"{name}: filter in the middle of it", shown)
            pg.evaluate("document.querySelectorAll('.filter button')[0].click()")
            pg.wait_for_timeout(900)
            ok(pg.evaluate("[...document.querySelectorAll('.lot img')].filter(i => getComputedStyle(i).opacity === '1').length") == 8, f"{name}: all eight are back")
            pg.reload()
            pg.wait_for_timeout(500)
            jump(pg, pg.evaluate("document.querySelector('.lot:nth-child(5) img').getBoundingClientRect().top + scrollY - innerHeight * .4"))
            pg.wait_for_timeout(300)
            pg.evaluate("document.querySelector('.lot:nth-child(5) button').click()")
            pg.wait_for_timeout(1200)
            r = pg.evaluate("[document.querySelector('.zoom').open, document.querySelector('.zoom img').naturalWidth > 0, document.querySelectorAll('.arr-pour').length, getComputedStyle(document.querySelector('.lot:nth-child(5) img')).opacity]")
            ok(r == [True, True, 0, "1"], f"{name}: close-up in the middle of it", r)
            pg.keyboard.press("Escape")
            pg.wait_for_timeout(700)
            ok(not pg.evaluate("document.querySelector('.zoom').open"), f"{name}: close-up closes")
            pg.context.close()

        # 4. the name in the footer follows the scroll both ways and is whole at the end. Letters stand exactly where the type puts them
        for size, name in ((PHONE, "phone"), (DESK, "desktop")):
            pg = new(size)
            pg.goto(U + "contact/")
            pg.wait_for_timeout(900)
            end = pg.evaluate("document.documentElement.scrollHeight - innerHeight")
            got = []
            for back in (420, 130, 60, 0, 60, 130, 420, 0):
                jump(pg, end - back)
                pg.wait_for_timeout(850)
                got.append(pg.evaluate(PROG) if back != 0 else (9 if pg.evaluate(NAME) else -1))
            ok(got[3] == 9 and got[-1] == 9 and got[6] == 0 and got[1] == got[5] and got[2] == got[4] and got[1] <= got[2], f"{name}: the name goes with the scroll, down and up", got)
            off = pg.evaluate("""() => { const w = document.querySelector('.sign span'), a = [...w.children].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().left }), c = w.cloneNode(); c.textContent = 'Saraswati'; w.replaceWith(c); const n = c.firstChild, x = a.map((_, i) => { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); return r.getBoundingClientRect().left }); c.replaceWith(w); return Math.max(...a.map((v, i) => Math.abs(v - x[i]))) }""")
            ok(off < .6, f"{name}: letters stand where the type puts them", off)
            if name == "desktop":
                r = pg.evaluate("(() => { const r = document.querySelector('.sign span').getBoundingClientRect(); return [r.left, r.top + r.height / 2, r.width] })()")
                for i in range(12):
                    pg.mouse.move(r[0] - 40 + (r[2] + 40) * i / 11, r[1])
                    pg.wait_for_timeout(12)
                lean = pg.evaluate("[...document.querySelectorAll('.sign span b')].filter(e => e.style.transform).length")
                pg.wait_for_timeout(2200)
                ok(lean >= 3 and pg.evaluate(NAME), "the mouse rocks the letters, and they stand again", lean)
            pg.context.close()

    if "b" in PART:
        for size in (PHONE, DESK):  # a header picture that has already failed when the script starts: its words stand straight, where the picture would be
            pg = new(size, "**/gl/cake.webp")
            pg.goto(U + "oilcakes/", wait_until="load")
            pg.wait_for_timeout(1500)
            t = pg.evaluate("() => { const e = document.querySelector('.p-art .art'), s = getComputedStyle(e); return [e.naturalWidth, s.transform, s.translate, s.rotate, s.scale] }")
            ok(t == [0, "none", "none", "none", "none"], f"{size['width']} wide: words of a missing header picture stand straight", t)
            pg.context.close()
        # 5a. stopping with a group just inside the window: it comes, nothing stays empty
        for size, name in ((PHONE, "phone"), (DESK, "desktop")):
            pg = new(size)
            for u, sel, at in (("amchoor/", ".tell", .8), ("samples/", ".lot:nth-child(5) img", .85), ("contact/", ".c-grid aside h2", .84), ("tamarind/", ".others", .84)):
                pg.goto(U + u)
                pg.wait_for_timeout(900)
                y = pg.evaluate("([s, a]) => document.querySelector(s).getBoundingClientRect().top + scrollY - innerHeight * a", [sel, at])
                for k in (90, 45, 0):
                    jump(pg, y - k)
                    pg.wait_for_timeout(50)
                pg.wait_for_timeout(1250)
                left = pg.evaluate("s => { const e = document.querySelector(s), k = [e, ...e.querySelectorAll('.arr-wait')]; return k.filter(x => x.classList.contains('arr-wait') && x.getBoundingClientRect().top < innerHeight - 105).length }", sel)
                ok(not left, f"{name} {u}: stopping with {sel} at the lower edge leaves nothing empty", left)
            pg.context.close()

        # 5b. the Tab key: the pile that has the focus is complete at once
        pg = new(DESK)
        pg.goto(U + "samples/")
        pg.wait_for_timeout(900)
        seen, poor = set(), []
        for _ in range(26):
            pg.keyboard.press("Tab")
            r = pg.evaluate("(() => { const l = document.activeElement.closest('.lot'); return l && [l.querySelector('b').textContent, getComputedStyle(l.querySelector('img')).opacity, l.querySelectorAll('.arr-pour').length] })()")
            if r:
                seen.add(r[0])
                if r[1:] != ["1", 0]: poor.append(r)
            pg.wait_for_timeout(45)
        ok(len(seen) == 8 and not poor, "Tab key: the pile with the focus is always complete", (len(seen), poor[:3]))
        pg.context.close()

        # 5c. a picture that cannot be loaded shows its text, whenever it failed; the others are poured as always
        for size, name in ((PHONE, "phone"), (DESK, "desktop")):
            pg = new(size, block="**/dark-*.webp")
            pg.goto(U + "samples/")
            pg.wait_for_timeout(700)
            for _ in range(5):
                pg.evaluate("scrollBy(0, 170)")
                pg.wait_for_timeout(120)
            pg.wait_for_timeout(1300)
            r = pg.evaluate("(() => { const m = document.querySelector('.lot:nth-child(5) img'); return [getComputedStyle(m).opacity, m.classList.contains('arr-wait'), m.naturalWidth] })()")
            ok(r == ["1", False, 0], f"{name}: a broken picture shows its text", r)
            pg.context.close()

        # 5d. nothing big is decoded for the shadow while the page opens (it cost 100 ms on a slow phone)
        pg = new(PHONE)
        pg.add_init_script("window.BIG=0;const q=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(i,...a){if(i instanceof HTMLImageElement&&i.closest('.p-art'))BIG++;return q.call(this,i,...a)}")
        for u in ("amchoor/", "oilcakes/"):
            pg.goto(U + u)
            pg.wait_for_timeout(700)
            ok(pg.evaluate("BIG") == 0, f"{u}: the header picture is not decoded twice", pg.evaluate("BIG"))
        pg.context.close()

        # 5. widths, and a resize in the middle: no overflow, nothing left over
        pg = new(DESK)
        for u in ("samples/", "tamarind/", "contact/"):
            pg.goto(U + u)
            pg.add_style_tag(content=".act{display:none!important}")  # the canvas of choices.js is measured by its own test
            wide = []
            for w in (320, 360, 600, 801, 1024, 1440, 1920):
                pg.set_viewport_size({"width": w, "height": 900})
                pg.wait_for_timeout(80)
                wide.append(pg.evaluate("Math.max(0, document.documentElement.scrollWidth - innerWidth)"))
            jump(pg, 1e6)
            pg.wait_for_timeout(1900)
            out = pg.evaluate("""() => [...document.querySelectorAll('.arr-bit')].filter(e => { const t = e.closest('a'), r = e.getBoundingClientRect(), b = t.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x < b.left || x > b.right || y < b.top || y > b.bottom || [...t.querySelectorAll('b,span')].some(s => { const g = document.createRange(); g.selectNodeContents(s); const q = g.getBoundingClientRect(); return x > q.left && x < q.right && y > q.top && y < q.bottom }) }).length""")
            left = pg.evaluate(LEFT)
            ok(not any(wide) and not left and out == 0 and pg.evaluate(NAME), f"{u}: 320 to 1920 wide and resized on the way", (wide, left[:4], out))
        pg.context.close()

        # 6. Back: at the same place, everything standing
        pg = new(DESK)
        pg.goto(U + "amchoor/")
        pg.wait_for_timeout(900)
        jump(pg, pg.evaluate("document.querySelector('.others').getBoundingClientRect().top + scrollY - 200"))
        pg.wait_for_timeout(250)
        pg.click(".others a")
        pg.wait_for_url("**/tamarind/")
        pg.wait_for_timeout(700)
        pg.go_back()
        pg.wait_for_timeout(1700)
        ok("amchoor" in pg.url and not [x for x in pg.evaluate(LEFT) if "faint" in x and "IMG" not in x], "Back: everything stands", pg.evaluate(LEFT)[:5])
        pg.context.close()

        # 7. reduced motion, and no script: the page as it is, at once
        pg = new(PHONE, reduced_motion="reduce")
        for u in ("samples/", "contact/", "amchoor/"):
            pg.goto(U + u)
            pg.wait_for_timeout(300)
            left = pg.evaluate(LEFT)
            ok(not left and not pg.evaluate("document.querySelectorAll('.arr-goods,.sign b,.arr-rise').length"), f"{u}: reduced motion, all there and still", left[:4])
        pg.context.close()
        pg = new(PHONE, block="**/*.js")
        for u in ("samples/", "amchoor/", ""):
            pg.goto(U + u)
            pg.wait_for_timeout(900)
            left = pg.evaluate(LEFT)
            ok(not left and pg.evaluate("document.querySelector('.sign span').offsetWidth > 100"), f"{u or 'home'}: scripts blocked, all there", left[:4])
        pg.context.close()
        pg = new(PHONE)  # switched to reduced while things wait
        pg.goto(U + "amchoor/")
        pg.wait_for_timeout(500)
        pg.emulate_media(reduced_motion="reduce")
        pg.wait_for_timeout(300)
        ok(not [x for x in pg.evaluate(LEFT) if "hidden" in x or "faint" in x], "motion switched off while the page is open: nothing stays hidden", pg.evaluate(LEFT)[:4])
        pg.context.close()

    ok(not errs, "no errors", errs[:4])
    b.close()
print("arrive", "OK" if not bad else f"{len(bad)} PROBLEMS: {bad}")
sys.exit(bool(bad))

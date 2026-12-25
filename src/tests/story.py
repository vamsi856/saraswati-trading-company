"""The mango story on the premium amchoor page: runs both ways, always ends finished, rests when nothing moves, and leaves the still drawings when it may not run.
Usage: story.py <built root> <shots folder> [phone | desktop | land | turn | still]   (no part: all five, one browser after the other)"""
import sys, os, io, threading, functools, http.server
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops, ImageStat

root, shots = sys.argv[1:3]
PART = sys.argv[3] if len(sys.argv) > 3 else None
if not PART:  # each part in a run of its own: none is longer than about a minute
    import subprocess
    sys.exit(max([subprocess.call([sys.executable, __file__, root, shots, p]) for p in ("phone", "desktop", "land", "turn", "still")]))
os.makedirs(shots, exist_ok=True)


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


class Srv(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # the usual 5 turns requests away when the page asks for many files at once

    def handle_error(s, *a): pass


srv = Srv(("127.0.0.1", 0), functools.partial(H, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_port}/premium/amchoor/"
ARGS = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"]
PHONE, DESK = {"width": 390, "height": 844}, {"width": 1440, "height": 900}
INIT = """window.__cls=0;new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)window.__cls+=e.value})).observe({type:'layout-shift',buffered:true})"""
PLACE = "() => { const s = document.querySelector('.story'), b = s.querySelector('.story-in'), r = s.getBoundingClientRect(); return [r.top + scrollY, r.height - b.offsetHeight] }"
STILLS = """async () => { const s = document.querySelector('.story'); s.scrollIntoView(); const im = [...s.querySelectorAll('img')]; for (let i = 0; i < 50 && (i < 5 || !im.every(v => v.complete && v.naturalWidth)); i++) await new Promise(r => setTimeout(r, 100)); const b = im.map(i => i.getBoundingClientRect());
 return { run: s.classList.contains('run'), h: s.offsetHeight, seen: im.every((i, k) => i.complete && i.naturalWidth && b[k].width > 60 && getComputedStyle(i).opacity === '1'), canvas: [...s.querySelectorAll('canvas')].some(c => c.offsetWidth) } }"""
bad = []


def ok(c, what, extra=""):
    print("  ok " if c else "  BAD", what, "" if c else extra, flush=True)
    if not c: bad.append(what)
    return c


with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome", args=ARGS)
    errs = []

    def new(size, quiet=False, **kw):
        ph = size["width"] <= 800
        c = b.new_context(viewport=size, is_mobile=ph, has_touch=ph, device_scale_factor=2 if ph else 1, **kw)
        c.add_init_script(INIT)
        pg = c.new_page()
        if not quiet: pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" else None)
        return pg

    def ready(pg):  # if the computer stood still for so long that a picture could not be read, once more from the start
        try: pg.wait_for_function("window.Story?.state().ready", timeout=20000)
        except Exception:
            print("       not ready after 20 s, loaded again:", pg.evaluate("window.Story?.state()"), flush=True)
            pg.reload()
            pg.wait_for_function("window.Story?.state().ready")

    def state(pg): return pg.evaluate("Story.state()")

    def go(pg, p, wait=900):
        top, ext = pg.evaluate(PLACE)
        pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", top + p * ext)
        pg.wait_for_timeout(wait)
        for _ in range(60):  # on a busy computer the glide and the little knocks take longer
            s = pg.evaluate("window.Story?.state()")
            if not s or not s["moving"] and s["p"] == s["want"] and abs(s["want"] - min(1, max(0, p))) < 1.5 / ext: break
            pg.wait_for_timeout(100)

    def shot(pg, name=None):
        pg.add_style_tag(content=".top,.bar,.story~*,.split{visibility:hidden!important}")  # what comes and goes around the picture
        im = Image.open(io.BytesIO(pg.locator(".story-in").screenshot())).convert("RGB")
        if name: im.save(f"{shots}/{name}.png")
        return im

    def diff(a, c): return 99 if a.size != c.size else sum(ImageStat.Stat(ImageChops.difference(a, c)).mean) / 3

    def skin(im):  # share of the picture that is dark green peel
        px = im.resize((200, round(200 * im.height / im.width))).get_flattened_data() if hasattr(im, "get_flattened_data") else im.resize((200, round(200 * im.height / im.width))).getdata()
        return sum(g > r_ * 1.2 and g > b_ * 1.9 and g < 150 for r_, g, b_ in px) / len(px)

    def ink(im): return sum(im.convert("L").resize((80, 80)).histogram()[:235]) / 6400

    for n, size in [v for v in (("phone", PHONE), ("desktop", DESK)) if v[0] == PART]:
        pg = new(size)
        pg.goto(U)
        ready(pg)
        ok(pg.evaluate("document.querySelector('.p-art img').getBoundingClientRect().width > 100 && getComputedStyle(document.querySelector('h1')).opacity === '1'"), f"{n}: heading and picture are there at once")
        first = {}
        for p in (0, .13, .27, .38, .55, .7, .84, 1):
            go(pg, p, 750 if p else 2200)  # the first one waits for the landing
            first[p] = shot(pg, f"{n}-{int(p * 100):03}")
            ok(ink(first[p]) > .06, f"{n}: something to see at {p}", ink(first[p]))
        ok(skin(first[0]) > .03 and skin(first[.13]) > .01 and max(skin(first[.27]), skin(first[.38])) < .001, f"{n}: the fruit is peeled before it is cut, as the text says", [skin(first[p]) for p in (0, .13, .27, .38)])
        ok(pg.evaluate(PLACE)[1] / size["height"] < 1.9, f"{n}: the story is not longer than 190 percent of the window", pg.evaluate(PLACE))
        pg.wait_for_timeout(600)
        a = state(pg)
        pg.wait_for_timeout(900)
        ok(a["draws"] == state(pg)["draws"] and not a["moving"], f"{n}: rests at the end", a)
        back = [(p, diff(first[p], (go(pg, p, 1000), shot(pg))[1])) for p in (.55, .27, .13, 0)]
        ok(all(d < .25 for _, d in back), f"{n}: scrolling back shows the same pictures", back)
        # End key, from the top, in one go
        pg.evaluate("scrollTo({top: 0, behavior: 'instant'})")
        pg.wait_for_timeout(300)
        pg.keyboard.press("End")
        pg.wait_for_timeout(1200)
        s = state(pg)
        ok(s["p"] == 1 and s["land"] == 1 and not s["moving"], f"{n}: End key leaves it finished", s)
        go(pg, 1, 700)
        ok(diff(first[1], shot(pg)) < .25, f"{n}: the finished picture after the jump", diff(first[1], shot(pg)))
        # away from it nothing is drawn
        pg.evaluate("scrollTo({top: 1e6, behavior: 'instant'})")
        pg.wait_for_timeout(900)
        d0 = state(pg)["draws"]
        pg.wait_for_timeout(700)
        ok(state(pg)["draws"] == d0, f"{n}: nothing is drawn off screen")
        # the whole page by wheel, with frame times and layout shift
        ext = pg.evaluate(PLACE)[1]
        pg.mouse.move(size["width"] / 2, size["height"] / 2)
        pg.evaluate("window.__cls = 0")  # what the web font did at the very start is not the story's
        for turn in range(4):  # other programs can hold up a pass: the best of four counts
            if turn: pg.wait_for_timeout(6000)
            go(pg, -.45)
            pg.evaluate("() => { const f = window.__f = []; let l = performance.now(); (function g(t) { f.push(t - l); l = t; if (window.__f === f && f.length < 4000) requestAnimationFrame(g) })(l) }")
            for _ in range(int(ext * 1.5 / 60)):
                pg.mouse.wheel(0, 60)
                pg.wait_for_timeout(30)
            f = sorted(pg.evaluate("__f.slice(5)"))
            med, p95 = f[len(f) // 2], f[int(len(f) * .95)]
            print(f"       {n}: frame ms median {med:.1f}, p95 {p95:.1f}, worst {f[-1]:.1f}, {len(f)} frames")
            if med < 18 and p95 < 26: break
        ok(med < 18 and p95 < 26, f"{n}: smooth", (med, p95))
        ok(pg.evaluate("__cls") < .001, f"{n}: no layout shift", pg.evaluate("__cls"))
        # Back
        go(pg, .55)
        x = shot(pg)
        pg.evaluate("location.href = '../tamarind/'")
        pg.wait_for_url("**/tamarind/")
        pg.go_back()
        ready(pg)
        pg.wait_for_timeout(1500)
        ok(diff(x, shot(pg)) < .25, f"{n}: Back shows the same moment", diff(x, shot(pg)))
        # other widths
        for w, h in ((320, 568), (360, 740)) if n == "phone" else ((1024, 768), (1920, 1080)):
            pg.set_viewport_size({"width": w, "height": h})
            pg.wait_for_timeout(500)
            for p in (0, .38, 1):
                go(pg, p, 550)
                im = shot(pg, f"w{w}-{int(p * 100):03}")
                st = state(pg)
                edge = im.convert("L").crop((0, 0, 2, im.height)).getextrema()[0], im.convert("L").crop((im.width - 2, 0, im.width, im.height)).getextrema()[0]
                ok(min(edge) > 225 and ink(im) > .06 and st["W"] == pg.evaluate("document.querySelector('.story-in').clientWidth"), f"{w} wide: whole picture inside at {p}", (edge, ink(im), st))
            ok(pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{w} wide: no overflow")
        pg.context.close()

    # the landing: whole in the window, never broken off, whatever the scrolling
    LOG = """() => { window.__l = []; (function g(t) { const s = Story.state(), b = document.querySelector('.story-in').getBoundingClientRect().top; __l.push([t, s.fruit, s.land, s.p, s.want, b + s.low]); if (__l.length < 3000) requestAnimationFrame(g) })(performance.now()) }"""

    def landing(pg, what, floor):
        pg.wait_for_timeout(1700)
        pg.wait_for_function("(s => s.land === 1 && s.p === s.want && !s.moving)(Story.state())", timeout=15000)
        L = pg.evaluate("__l")
        rest = L[-1][1]
        air = [i for i, v in enumerate(L) if 0 <= v[2] < 1]
        if not ok(len(air) > 8, f"{what}: the mango falls", (len(air), L[-1])): return
        jump = max(abs(b[1] - a[1]) / a[1] * 16.7 / max(16.7, b[0] - a[0]) for a, b in zip(L[air[0]:], L[air[0] + 1:]))
        ok(jump < .08, f"{what}: no jump in size", jump)
        end = air[-1] + 1
        ok(max(v[1] for v in L[end + 1:end + 40]) > rest * 1.02, f"{what}: it bounces")
        ok(max(L[i][3] for i in air) <= .0151, f"{what}: the leaf waits for the landing", max(L[i][3] for i in air))
        ok(L[-1][3] == L[-1][4], f"{what}: then the picture catches up", L[-1])
        if floor: ok(L[end][5] <= floor + 1, f"{what}: the fruit and its shadow are in the window when it lands", (L[end][5], floor))
        print(f"       {what}: fall {L[end][0] - L[air[0]][0]:.0f} ms, largest change of size {jump * 100:.1f}% a frame")

    def flick(pg, cdp, dist, ms):
        x, y, n = 195, 700, max(3, ms // 16)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
        for i in range(1, n + 1):
            pg.wait_for_timeout(12)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y - dist * i / n}]})
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})

    def fresh(size):
        pg = new(size)
        pg.goto(U)
        ready(pg)
        return pg

    for n, size, steps in (("desktop, quick wheel", DESK, (8, 130)), ("desktop, wheel", DESK, (8, 120)), ("desktop, very quick", DESK, (14, 200)), ("phone, flicks", PHONE, None)) if PART == "land" else ():
        pg = fresh(size)
        top, _ = pg.evaluate(PLACE)
        pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", top - size["height"] * (.75 if steps else 1.1))
        pg.wait_for_timeout(500)
        pg.evaluate(LOG)
        if steps:
            pg.mouse.move(700, 450)
            for _ in range(steps[0]):
                pg.mouse.wheel(0, steps[1])
                pg.wait_for_timeout(16)
        else:
            cdp = pg.context.new_cdp_session(pg)
            for _ in range(4):
                flick(pg, cdp, 500, 90)
                pg.wait_for_timeout(120)
        landing(pg, n, None)
        pg.context.close()
    for w, h in ((1440, 900), (1366, 600), (1920, 1080), (390, 844), (360, 640), (320, 568)) if PART == "land" else ():
        pg = fresh({"width": w, "height": h})
        top, _ = pg.evaluate(PLACE)
        pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", top - h * .6)
        pg.wait_for_timeout(300)
        pg.evaluate(LOG)
        for _ in range(int(h * .6 / 12)):
            pg.mouse.wheel(0, 12)
            pg.wait_for_timeout(16)
        landing(pg, f"{w}x{h}, calm", h - (56 if w <= 800 else 0))
        pg.context.close()
    for size in (PHONE, DESK) if PART == "land" else ():  # somebody who stops to read above the stage sees white paper, not the shadow of a mango that is not there
        pg = fresh(size)
        top, _ = pg.evaluate(PLACE)
        seen = []
        for k in (.72, .6, .52, .47):
            pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", top - size["height"] * k)
            pg.wait_for_timeout(700)
            seen.append((k, state(pg)["land"], pg.evaluate("() => [...document.querySelectorAll('.story canvas')].filter(c => c.width).reduce((n, c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) n += d[i] > 2; return n }, 0)")))
        wait = [s for s in seen if s[1] < 0]
        ok(len(wait) > 1 and not any(s[2] for s in wait), f"{size['width']} wide: nothing is painted before the mango comes", seen)
        pg.context.close()
    if PART == "land":  # stopping with half of the stage in view must not leave it empty
        pg = fresh(DESK)
        top, _ = pg.evaluate(PLACE)
        pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", top - 380)
        pg.wait_for_timeout(2600)
        for _ in range(50):
            if state(pg)["land"] == 1: break
            pg.wait_for_timeout(100)
        ok(state(pg)["land"] == 1, "stopping short of the stage: the mango comes all the same", state(pg))
        pg.context.close()

    # turning the phone and changing the window: the visitor stays at the same moment, there and back
    def mid(pg): return pg.evaluate("() => { const r = document.querySelector('.story').getBoundingClientRect(); return [r.top, r.bottom, innerHeight] }")

    for n, size, other in (("phone turned", PHONE, {"width": 844, "height": 390}), ("low window", DESK, {"width": 1440, "height": 560}), ("other window", DESK, {"width": 1000, "height": 700})) if PART == "turn" else ():
        pg = new(size)
        pg.goto(U)
        ready(pg)
        for p in (.1, .3, .5, .6, .9, 1):
            go(pg, p, 700 if p > .1 else 2200)  # the first one waits for the landing
            p0 = state(pg)["want"]
            x = shot(pg)
            pg.set_viewport_size(other)
            pg.wait_for_timeout(700)
            t, b_, vh = mid(pg)
            if n == "other window": ok(abs(state(pg)["want"] - p0) < .03, f"{n}, {p}: the same moment", state(pg)["want"])
            else:
                s = pg.evaluate("() => { const s = document.querySelector('.story'); return [s.classList.contains('run'), [...s.querySelectorAll('img')].every(i => i.complete && i.naturalWidth)] }")
                ok(s == [False, True] and abs((t + b_) / 2 - vh / 2) < 4, f"{n}, {p}: the still row stands in the middle", (s, t, b_, vh))
            pg.set_viewport_size(size)
            pg.wait_for_timeout(700)
            s = state(pg)
            ok(abs(s["want"] - p0) < .03 and s["p"] == s["want"], f"{n} and back, {p}: the same moment", (p0, s["want"]))
            ok(abs(s["want"] - p0) > .0005 or diff(x, shot(pg)) < 1.5, f"{n} and back, {p}: the same picture", diff(x, shot(pg)))
        if n != "other window":
            # somebody who has read on meanwhile is not pulled back, and below the story the page does not move
            go(pg, .5, 600)
            pg.set_viewport_size(other)
            pg.wait_for_timeout(500)
            pg.evaluate("document.querySelector('.faq, footer').scrollIntoView({behavior: 'instant', block: 'center'})")
            pg.wait_for_timeout(400)
            pg.set_viewport_size(size)
            pg.wait_for_timeout(700)
            ok(state(pg)["want"] == 1 and mid(pg)[1] < 0, f"{n}, read on, and back: not pulled back", (state(pg), mid(pg)))
        pg.context.close()
    if PART == "turn":  # a browser without scroll anchoring (older Safari): the length the story loses above the window must not carry the reader away
        for real in (True, False):
            pg = new(PHONE)
            if not real:
                pg.add_init_script("CSS.supports = (f => (...a) => a[0] === 'overflow-anchor' ? false : f.apply(CSS, a))(CSS.supports)")
            pg.goto(U)
            ready(pg)
            if not real: pg.add_style_tag(content="html,body,body *{overflow-anchor:none!important}")
            pg.evaluate("document.querySelector('.story').nextElementSibling.scrollIntoView({behavior: 'instant', block: 'start'})")
            pg.wait_for_timeout(900)
            at = pg.evaluate("() => document.querySelector('.story').nextElementSibling.getBoundingClientRect().top")
            pg.set_viewport_size({"width": 844, "height": 390})
            pg.wait_for_timeout(700)
            now = pg.evaluate("() => document.querySelector('.story').nextElementSibling.getBoundingClientRect().top")
            ok(abs(now - at) < 390, f"turned below the story, {'with' if real else 'without'} scroll anchoring: still there", (at, now))
            pg.context.close()

    # when it may not run
    for what, kw, block in (("reduced motion", {"reduced_motion": "reduce"}, None), ("no script", {"java_script_enabled": False}, None), ("story.js missing", {}, "**/story.js"), ("engine.js missing", {}, "**/engine.js"), ("a picture missing", {}, "**/story-dry.webp")) if PART == "still" else ():
        pg = new(PHONE, True, **kw)
        if block: pg.route(block, lambda r: r.abort())
        pg.goto(U)
        pg.wait_for_timeout(700)
        if what == "no script":  # the page cannot be asked anything: look at it
            pg.locator(".story").scroll_into_view_if_needed()
            pg.wait_for_timeout(500)
            im = Image.open(io.BytesIO(pg.locator(".story").screenshot(path=f"{shots}/no-script.png")))
            ok(im.height < 1400 and ink(im) > .1, f"{what}: the still drawings", im.size)
        else:
            s = pg.evaluate(STILLS)
            ok(not s["run"] and s["seen"] and not s["canvas"] and s["h"] < 700, f"{what}: the still drawings", s)
        pg.context.close()

    if PART == "still":  # on paper
        pg = new(DESK)
        pg.goto(U)
        ready(pg)
        pg.emulate_media(media="print")
        pg.wait_for_timeout(500)
        s = pg.evaluate(STILLS)
        ok(s["seen"] and s["h"] < 700 and not s["canvas"], "print: the still drawings", s)
    ok(not errs, "no errors", errs)
    b.close()
print("story", PART, "OK" if not bad else f"{len(bad)} PROBLEMS: {bad}")
sys.exit(bool(bad))

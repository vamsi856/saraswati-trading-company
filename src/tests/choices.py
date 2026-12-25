"""The forms on the tamarind and oilcakes pages act out their difference (js/choices.js). They must always end on the plain pictures, and never be in the way.
Usage: choices.py <built root> <shots folder> [tamarind|oilcakes]   About 75 seconds a page on a quiet computer."""
import sys, os, io, time, threading, functools, http.server
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

root, shots = sys.argv[1:3]
only = sys.argv[3:]
os.makedirs(shots, exist_ok=True)


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


http.server.ThreadingHTTPServer.request_queue_size = 64  # a busy computer must not refuse a file
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=root))
srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_port}/premium/"
ARGS = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"]
PHONE, DESK = {"width": 390, "height": 844}, {"width": 1440, "height": 900}
bad = []
# counts drawing on canvases, layout shifts, frame times and the time the page's own script takes in each frame
SPY = """(() => { window.draws = 0; window.cls = 0; window.fr = []; window.work = []; const raf = requestAnimationFrame; window.requestAnimationFrame = f => raf(t => { const a = performance.now(); f(t); if (window.timing) window.work.push(performance.now() - a) }); const c = CanvasRenderingContext2D.prototype, f = c.clearRect; c.clearRect = function (...a) { window.draws++; return f.apply(this, a) };
 new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.cls += e.value }).observe({ type: 'layout-shift', buffered: true });
 let t0 = 0; const k = t => { if (t0 && window.timing) window.fr.push(t - t0); t0 = t; raf(k) }; raf(k) })()"""
STATE = """() => [...document.querySelectorAll('.forms a')].map(a => { const i = a.querySelector('img'), c = a.querySelector('canvas'); return { acting: a.classList.contains('acting'), seen: +getComputedStyle(i).opacity, top: Math.round(i.getBoundingClientRect().top), canvas: c && !c.hidden && getComputedStyle(c).display !== 'none' ? c.width : 0 } })"""
RECTS = "[...document.querySelectorAll('.forms,.forms h2,.forms a,.forms img,.forms b,.forms span,.forms i,.forms .small')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height].map(v => Math.round(v * 10) / 10).join() }).join(';')"
BELOW = "scrollTo({ top: document.querySelector('.forms').getBoundingClientRect().top + scrollY - innerHeight - 80, behavior: 'instant' })"
MID = "i => { const m = document.querySelectorAll('.forms img')[i].getBoundingClientRect(); scrollTo({ top: m.top + scrollY - (innerHeight - m.height) / 2, behavior: 'instant' }) }"


# notes every start of an act: [card, ...]
STARTS = "window.starts = [], document.querySelectorAll('.forms a').forEach((a, i) => { let was = a.classList.contains('acting'); new MutationObserver(() => { const on = a.classList.contains('acting'); if (on && !was) starts.push(i + 1); was = on }).observe(a, { attributes: true, attributeFilter: ['class'] }) })"
# the lower 22 % of the first picture stays in the window
SLIVER = "(() => { const r = document.querySelector('.forms img').getBoundingClientRect(); return r.top + r.height * .78 })()"


def ok(c, what, extra=""):
    print("  ok " if c else "  BAD", what, "" if c else extra, flush=True)
    if not c: bad.append(what)


def rested(st, page): return all(not s["acting"] and s["seen"] == 1 and (s["canvas"] == 0 or page == "tamarind" and i == 1) for i, s in enumerate(st))


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=ARGS)
    errs = []

    def new(size, **k):
        cx = b.new_context(viewport=size, **k)
        cx.add_init_script(SPY)
        pg = cx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" and "ERR_" not in m.text else None)
        return pg

    def arm(pg, page):
        pg.goto(U + page + "/")
        pg.wait_for_timeout(250)
        pg.evaluate(BELOW)
        pg.wait_for_function("document.querySelectorAll('.forms .acting').length === document.querySelectorAll('.forms a').length", timeout=15000)
        pg.wait_for_timeout(150)

    def rest(pg, page, limit=15000):     # wait until all is played, as long as it needs
        end = time.time() + limit / 1000
        while time.time() < end and not rested(pg.evaluate(STATE), page): pg.wait_for_timeout(100)
        return rested(pg.evaluate(STATE), page)

    def finger(cdp, kind, *at): cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y} for x, y in at]})

    def shot(pg, i):
        pg.evaluate(MID, i)
        pg.mouse.move(2, 2)
        pg.wait_for_timeout(250)
        return np.asarray(Image.open(io.BytesIO(pg.locator(".forms img").nth(i).screenshot())).convert("RGB")).astype(int)

    for page, n in (("tamarind", 2), ("oilcakes", 3)):
        if only and page not in only: continue
        for size, name, k in ((PHONE, "phone", dict(is_mobile=True, has_touch=True, device_scale_factor=2)), (DESK, "desktop", {})):
            at = f"{page} {name}:"
            still = new(size, reduced_motion="reduce", **k)
            still.goto(U + page + "/")
            still.evaluate(BELOW)
            still.wait_for_timeout(300)
            ok(still.evaluate("!document.querySelector('.forms canvas') && !document.querySelector('.forms.can-act')") and rested(still.evaluate(STATE), page), f"{at} reduced motion: the plain pictures, no canvas")
            still.close()
            still = new(size, **k)     # the same page without this script
            still.route("**/choices.js*", lambda r: r.abort())
            still.goto(U + page + "/")
            still.evaluate(BELOW)
            still.wait_for_timeout(300)
            flat = still.evaluate(RECTS)
            pg = new(size, **k)
            arm(pg, page)
            st = pg.evaluate(STATE)
            ok(all(s["acting"] for s in st), f"{at} waiting below the window", st)
            ok(pg.evaluate(RECTS) == flat, f"{at} layout as without the script while waiting")
            d0 = pg.evaluate("timing = 1, draws")
            pg.wait_for_timeout(500)
            quiet = pg.evaluate("timing = 0, work.length = 0, fr.splice(0).sort((a, b) => a - b).at(-2)")     # frames of the waiting page: how busy is this computer?
            ok(pg.evaluate("draws") == d0, f"{at} nothing is drawn while it waits")
            cls0 = pg.evaluate("cls")
            pg.evaluate("timing = 1")
            for i in range(n if name == "phone" else 1):     # as a visitor: a little scrolling, a stop at each picture
                pg.evaluate(MID, i)
                pg.wait_for_timeout(700)
                if i == 0: ok(pg.evaluate(STATE)[0]["acting"], f"{at} it plays when it comes into view")
            pg.screenshot(path=f"{shots}/{page}-{name}-mid.png")
            rest(pg, page)
            pg.wait_for_timeout(100)
            pg.evaluate("timing = 0")
            st = pg.evaluate(STATE)
            ok(rested(st, page), f"{at} all finished", st)
            pg.screenshot(path=f"{shots}/{page}-{name}-end.png")
            ok(pg.evaluate(RECTS) == flat, f"{at} layout unchanged afterwards")
            ok(pg.evaluate("cls") - cls0 < .0005, f"{at} no layout shift", pg.evaluate("cls") - cls0)
            fr = pg.evaluate("fr.sort((a, b) => a - b), [fr[fr.length >> 1], fr[fr.length * .95 | 0], fr.length]")
            print(f"      frames: median {fr[0]:.1f} ms, p95 {fr[1]:.1f} ms, {fr[2]} frames")
            wk = pg.evaluate("work.sort((a, b) => a - b), [work[work.length >> 1], work[work.length * .95 | 0], work.at(-1)]")
            print(f"      script in a frame: median {wk[0]:.1f} ms, p95 {wk[1]:.1f} ms, longest {wk[2]:.1f} ms")
            if quiet > 25: print(f"      this computer is busy ({quiet:.0f} ms a frame while nothing plays): the frame times say nothing")
            else: ok(fr[0] < 20 and fr[1] < 40, f"{at} smooth", fr)
            ok(wk[1] < 8, f"{at} little work in a frame", wk)
            d0 = pg.evaluate("draws")
            pg.wait_for_timeout(500)
            ok(pg.evaluate("draws") == d0, f"{at} idle afterwards")
            for i in range(n):
                if page == "tamarind" and i == 1: continue   # its seeds lie beside the pod
                diff = np.abs(shot(pg, i) - shot(still, i)).max(2)
                ok((diff > 6).mean() < .001, f"{at} picture {i + 1} is exactly today's picture", (diff > 6).mean())
            if name == "desktop":     # a mouse, then the keyboard: again, and back to rest
                pg.mouse.move(2, 300)
                for i in range(n):
                    pg.locator(".forms img").nth(i).hover()
                    pg.wait_for_timeout(250)
                    ok(pg.evaluate(STATE)[i]["acting"], f"{at} picture {i + 1} plays again under the mouse")
                ok(rest(pg, page), f"{at} and rests again", pg.evaluate(STATE))
                pg.mouse.move(2, 2)
                pg.evaluate("document.querySelector('.forms').previousElementSibling.setAttribute('tabindex', -1), document.querySelector('.forms').previousElementSibling.focus({ preventScroll: true })")
                pg.keyboard.press("Tab")
                pg.wait_for_timeout(250)
                ok(pg.evaluate(STATE)[0]["acting"] and pg.evaluate("document.activeElement === document.querySelector('.forms a')"), f"{at} plays again on keyboard focus")
            still.close()
            pg.close()

        # a jump that leaves only a strip of the first picture: it is finished, and the others still play
        for how, size in (("scrollTo", {"width": 320, "height": 640}), ("scrollTo", {"width": 768, "height": 1024}), ("find in page", PHONE), ("one wheel step on a busy page", PHONE)):
            pg = new(size, is_mobile=True, has_touch=True)
            arm(pg, page)
            if how == "scrollTo": pg.evaluate("scrollTo({ top: scrollY + %s, behavior: 'instant' })" % SLIVER)
            elif how == "find in page": pg.evaluate("w => window.find(w)", "seeds taken out" if page == "tamarind" else "crushed fine")
            else:
                pg.mouse.move(size["width"] - 6, 300)
                d = pg.evaluate(SLIVER)
                pg.evaluate("() => { setTimeout(() => { const t = performance.now(); while (performance.now() - t < 700); }, 30) }")
                pg.mouse.wheel(0, d)
            pg.wait_for_timeout(500)
            got = rest(pg, page)
            st = pg.evaluate(STATE)
            ok(got and (page == "oilcakes" and how == "find in page" or st[0]["top"] < 0), f"{page}: {how}, {size['width']} wide, leaves a strip of picture 1: all finished", st)
            pg.close()

        # a mouse that lies still while the page scrolls does not start anything; one that comes in does
        pg = new(DESK)
        arm(pg, page)
        pg.evaluate(MID, 0)
        rest(pg, page)
        pg.evaluate(STARTS)
        bb = pg.locator(".forms img").nth(1).bounding_box()
        pg.evaluate("scrollBy({ top: -500, behavior: 'instant' })")
        pg.wait_for_timeout(150)
        x, y = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
        pg.mouse.move(x, y - 3)
        pg.mouse.move(x, y)
        pg.wait_for_timeout(100)
        pg.evaluate("starts.length = 0")
        for d in (100, -100, 100):
            for _ in range(5):
                pg.mouse.wheel(0, d)
                pg.wait_for_timeout(50)
            pg.wait_for_timeout(450)
        ok(pg.evaluate("document.querySelectorAll('.forms a')[1].matches(':hover')") and not pg.evaluate("starts"), f"{page}: scrolling under a resting mouse starts nothing", pg.evaluate("starts"))
        pg.mouse.move(3, 300)
        pg.mouse.move(x, pg.locator(".forms img").nth(1).bounding_box()["y"] + 60, steps=3)
        pg.wait_for_timeout(100)
        ok(2 in pg.evaluate("starts"), f"{page}: a mouse that comes in does", pg.evaluate("starts"))
        pg.close()

        # taps and scrolling fingers start nothing, a finger that stays does
        pg = new(PHONE, is_mobile=True, has_touch=True)
        cdp = pg.context.new_cdp_session(pg)
        arm(pg, page)
        pg.evaluate("addEventListener('click', e => { e.preventDefault(); window.clicks = (window.clicks || 0) + 1 })")
        pg.evaluate(MID, 0)
        rest(pg, page)
        pg.evaluate(STARTS)
        r = pg.locator(".forms img").nth(0).bounding_box()
        q = r["y"] + r["height"] / 2
        for ms in (60, 140):
            finger(cdp, "touchStart", (100, q))
            pg.wait_for_timeout(ms)
            finger(cdp, "touchEnd")
            pg.wait_for_timeout(350)
        ok(pg.evaluate("clicks") == 2 and not pg.evaluate("starts"), f"{page}: a tap reaches the link and starts nothing", [pg.evaluate("window.clicks"), pg.evaluate("starts")])
        for ms in (0, 100):
            r = pg.locator(".forms img").nth(0).bounding_box()
            q = r["y"] + r["height"] / 2
            finger(cdp, "touchStart", (100, q))
            if ms: pg.wait_for_timeout(ms)
            for i in range(1, 13):
                finger(cdp, "touchMove", (100, q - i * 12 * (1 if ms else -1)))
                pg.wait_for_timeout(12)
            finger(cdp, "touchEnd")
            pg.wait_for_timeout(500)
        ok(not pg.evaluate("starts"), f"{page}: a finger that scrolls starts nothing", pg.evaluate("starts"))
        pg.evaluate(MID, 0)
        pg.wait_for_timeout(200)
        r = pg.locator(".forms img").nth(0).bounding_box()
        finger(cdp, "touchStart", (100, r["y"] + r["height"] / 2))
        pg.wait_for_timeout(420)
        ok(pg.evaluate("starts") == [1], f"{page}: a finger that stays plays it again", pg.evaluate("starts"))
        finger(cdp, "touchEnd")
        ok(rest(pg, page), f"{page}: and it rests again")
        pg.close()

        # jumps, turns, printing and leaving in the middle
        pg = new(PHONE, is_mobile=True, has_touch=True)
        arm(pg, page)
        pg.evaluate("scrollTo({ top: 1e6, behavior: 'instant' })")
        pg.wait_for_timeout(400)
        ok(rested(pg.evaluate(STATE), page), f"{page}: a jump to the end leaves it finished", pg.evaluate(STATE))
        pg.evaluate(MID, 0)
        pg.wait_for_timeout(300)
        ok(rested(pg.evaluate(STATE), page), f"{page}: still finished on the way back up")
        pg.close()
        pg = new(DESK)
        arm(pg, page)
        pg.evaluate(MID, 0)
        pg.wait_for_timeout(900)
        pg.emulate_media(media="print")
        ok(all(s["seen"] == 1 and not s["canvas"] for s in pg.evaluate(STATE)), f"{page}: printing in the middle shows the pictures")
        pg.emulate_media(media="screen")
        pg.evaluate("dispatchEvent(new Event('pagehide'))")
        ok(rested(pg.evaluate(STATE), page), f"{page}: leaving in the middle finishes it, so Back can bring the kept page")
        pg.reload()
        arm(pg, page)
        pg.evaluate(MID, 0)
        pg.wait_for_timeout(600)
        pg.set_viewport_size({"width": 1000, "height": 800})
        pg.wait_for_timeout(300)
        ok(rested(pg.evaluate(STATE), page), f"{page}: a new window size in the middle finishes it", pg.evaluate(STATE))
        for w in (320, 390, 768, 820, 1024, 1920):
            pg.set_viewport_size({"width": w, "height": 900})
            pg.wait_for_timeout(120)
            r = pg.evaluate("""() => { const c = document.querySelector('.forms canvas:not([hidden])'), i = c && c.parentNode.querySelector('img'), a = c && c.getBoundingClientRect(), b = i && i.getBoundingClientRect(); return [document.documentElement.scrollWidth <= innerWidth, !c || a.left <= b.left && a.right >= b.right && a.left > b.left - 40] }""")
            ok(all(r), f"{page}: {w} wide, no sideways scrolling, loose things in place", r)
        pg.close()
        pg = new(DESK)
        arm(pg, page)
        pg.evaluate(MID, 0)
        pg.wait_for_timeout(700)
        want = pg.evaluate("document.querySelectorAll('.forms a')[1].href")
        pg.locator(".forms a").nth(1).click(no_wait_after=True)
        pg.wait_for_url("**/contact/**", timeout=4000)
        ok(pg.url == want, f"{page}: the link works in the middle of it", pg.url)
        pg.wait_for_timeout(500)
        pg.go_back()
        pg.wait_for_timeout(700)
        pg.evaluate(MID, 0)
        pg.wait_for_timeout(1500)
        ok(rested(pg.evaluate(STATE), page), f"{page}: finished after Back", pg.evaluate(STATE))
        pg.close()
        pg = new(DESK)
        pg.route("**/choices.js*", lambda r: r.abort())
        pg.goto(U + page + "/")
        pg.evaluate(MID, 0)
        pg.wait_for_timeout(400)
        ok(rested(pg.evaluate(STATE), page), f"{page}: without the script the pictures are there")
        pg.close()
    ok(not errs, "no errors", errs)
    b.close()
print("choices", "OK" if not bad else f"{len(bad)} PROBLEMS: {bad}")
sys.exit(bool(bad))

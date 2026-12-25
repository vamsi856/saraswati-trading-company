"""Scrolling through "Now look at real piles" shows all eight varieties, both ways; name, petal and picture always belong together; a petal, the arrow keys and #samples agree with the scroll.
Usage: piles.py <built root> <shots folder> [phone desktop slow turned early]   (phone and desktop measure frame times: run those alone)"""
import sys, os, threading, functools, http.server
from playwright.sync_api import sync_playwright

root, shots = sys.argv[1:3]
PART = sys.argv[3:] or ['phone', 'desktop', 'slow', 'turned', 'early']
os.makedirs(shots, exist_ok=True)


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


http.server.ThreadingHTTPServer.request_queue_size = 64  # a busy computer must not refuse a file
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_port}/premium/"
ROUND = ["pale", "dark", "broad", "mixed", "halves", "light", "golden", "red"]
NOW = """() => { const r = document.querySelector('.picker input:checked'), i = document.querySelector('.pile-img'); return { k: r.value, name: document.querySelector('#lot-n').textContent === r.dataset.n && document.querySelector('#lot-d').textContent === r.dataset.d, pic: i.getAttribute('src').includes(r.value + '-'), on: document.querySelector('#stage').dataset.at } }"""
WATCH = """() => { window.K = [document.querySelector('.picker input:checked').value]; window.F = []; let l = performance.now(); (function f(t) { F.push(t - l); l = t; const k = document.querySelector('.picker input:checked').value; if (k !== K.at(-1)) K.push(k); if (!window.STOP) requestAnimationFrame(f) })(l) }"""
UP, SIDE = {"width": 390, "height": 844}, {"width": 844, "height": 390}
bad = []


def late(pg, what, ms):  # a file that takes its time; end() lets go of it before the page is closed
    pg.route(what, lambda r: (pg.wait_for_timeout(ms), r.continue_()))


def end(pg):
    pg.unroute_all(behavior="ignoreErrors"); pg.context.close()


def ok(c, what, extra=""):
    print("  ok " if c else "  BAD", what, "" if c else extra, flush=True)
    if not c: bad.append(what)


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"])
    errs = []
    for w, h in ((390, 844), (1440, 900)):
        ph = w < 800
        if ('phone' if ph else 'desktop') not in PART: continue
        c = b.new_context(viewport={"width": w, "height": h}, is_mobile=ph, has_touch=ph)
        pg = c.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(U + "?gl=force#samples", wait_until="load")
        pg.wait_for_function("document.querySelector('.s-lots').classList.contains('lots-gl')", timeout=15000)
        pg.wait_for_timeout(1500)
        n = pg.evaluate(NOW)
        ok(n["k"] == "pale" and n["on"] == "lots", f"{w}: the link to the samples opens at the first pile", n)
        each = h * (.36 if ph else .34)
        # calm scrolling: every variety once, in order, and back again
        pg.evaluate(WATCH)
        for _ in range(int(h * 2.75 / 40)): pg.mouse.wheel(0, 40); pg.wait_for_timeout(30)
        pg.wait_for_timeout(900)
        K, F = pg.evaluate("[K, F]")
        ok(K == ROUND, f"{w}: scrolling down shows all eight, one after the other", K)
        F = sorted(F[5:])
        print(f"       frames while the piles change: median {F[len(F) // 2]:.1f} ms, p95 {F[int(len(F) * .95)]:.1f} ms, worst {F[-1]:.1f} ms")
        ok(F[len(F) // 2] < 18 and F[int(len(F) * .95)] < 26, f"{w}: smooth while the piles change")
        ok(pg.evaluate(NOW)["on"] == "lots", f"{w}: the last pile is still the scene in front")
        pg.screenshot(path=f"{shots}/last-{w}.png")
        pg.evaluate("window.K = ['red']")
        for _ in range(int(h * 2.75 / 40)): pg.mouse.wheel(0, -40); pg.wait_for_timeout(30)
        pg.wait_for_timeout(900)
        K = pg.evaluate("K")
        ok(K == ROUND[::-1], f"{w}: scrolling up goes back through them", K)
        # a fling: whatever was passed, the end is right and whole
        for y in (h * 1.6, h * -1.1, h * .9):
            pg.mouse.wheel(0, y); pg.wait_for_timeout(1800); n = pg.evaluate(NOW)
            ok(n["name"] and n["pic"], f"{w}: after a jump name, petal and picture belong together ({n['k']})", n)
        # a petal: that pile, nothing in between, and the scroll goes on from there
        for k in ("golden", "broad"):
            pg.evaluate("window.K = [document.querySelector('.picker input:checked').value]")
            pg.evaluate("k => document.querySelector(`.picker input[value=${k}]`).click()", k)
            pg.wait_for_timeout(1500)
            K = pg.evaluate("K")
            ok(len(K) == 2 and K[1] == k and pg.evaluate(NOW)["name"], f"{w}: a petal shows its pile at once ({k})", K)
        pg.mouse.wheel(0, each); pg.wait_for_timeout(1500)
        ok(pg.evaluate(NOW)["k"] == "mixed", f"{w}: scrolling goes on from the chosen pile", pg.evaluate(NOW))
        pg.locator(".picker input:checked").focus(); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(1500)
        n = pg.evaluate(NOW)
        ok(n["k"] == "halves" and n["name"] and pg.evaluate("document.activeElement.value") == "halves", f"{w}: the arrow key moves on by one and keeps the focus", n)
        # ask about it: the pile that was on screen is the one in the order
        pg.click("#want"); pg.wait_for_timeout(1500)
        ok("Dried halves" in pg.input_value("#quote [name=note]"), f"{w}: 'Ask about this one' takes the pile that was on screen", pg.input_value("#quote [name=note]"))
        pg.evaluate("window.STOP = 1"); c.close()
    # a slow line: the name never runs ahead of the picture
    if 'slow' in PART:
        c = b.new_context(viewport={"width": 1440, "height": 900}); pg = c.new_page()
        late(pg, "**/img/dark-900.webp", 2500)
        pg.goto(U + "?gl=force#samples", wait_until="load"); pg.wait_for_function("document.querySelector('.s-lots').classList.contains('lots-gl')", timeout=15000)
        pg.mouse.wheel(0, 420); pg.wait_for_timeout(300)
        n = pg.evaluate(NOW); ok(n["k"] in ("pale", "dark") and n["name"] and n["pic"], "slow line: name and picture together", n)
        pg.wait_for_timeout(4500); ok(pg.evaluate(NOW)["k"] == "dark", "slow line: the pile comes when it is loaded", pg.evaluate(NOW)); end(pg)
    # the phone on its side: what is chosen there stays, and the scroll goes on from it. What the scroll had shown comes back too
    if 'turned' in PART:
        c = b.new_context(viewport=UP, is_mobile=True, has_touch=True); pg = c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(U + "?gl=force#samples", wait_until="load"); pg.wait_for_function("document.querySelector('.s-lots').classList.contains('lots-gl')", timeout=15000); pg.wait_for_timeout(1200)
        pg.mouse.wheel(0, 844 * .8); pg.wait_for_timeout(1500); k = pg.evaluate(NOW)["k"]; y = pg.evaluate("scrollY")
        pg.set_viewport_size(SIDE); pg.wait_for_timeout(1200); ok(pg.evaluate(NOW)["k"] == k, "turned: the same pile on the still page")
        pg.set_viewport_size(UP); pg.wait_for_timeout(1800); ok(pg.evaluate(NOW)["k"] == k and abs(pg.evaluate("scrollY") - y) < 4, f"turned back: the same pile, the same place ({k})", (pg.evaluate(NOW), y, pg.evaluate("scrollY")))
        pg.set_viewport_size(SIDE); pg.wait_for_timeout(1200); pg.evaluate("document.querySelector('.picker input[value=light]').click()"); pg.wait_for_timeout(400)
        pg.set_viewport_size(UP); pg.wait_for_timeout(1800); n = pg.evaluate(NOW); ok(n["k"] == "light" and n["name"] and n["on"] == "lots", "chosen on its side: that pile stays", n)
        pg.mouse.wheel(0, 844 * .36); pg.wait_for_timeout(1500); ok(pg.evaluate(NOW)["k"] == "golden", "and scrolling goes on from it", pg.evaluate(NOW)); end(pg)
    # opened on its side, a pile chosen there, then turned up for the first time
    if 'early' in PART:
        c = b.new_context(viewport=SIDE, is_mobile=True, has_touch=True); pg = c.new_page(); pg.goto(U + "?gl=force#samples", wait_until="load"); pg.wait_for_timeout(900)
        pg.evaluate("document.querySelector('.picker input[value=mixed]').click()"); pg.wait_for_timeout(400); pg.set_viewport_size(UP); pg.wait_for_timeout(5000)
        n = pg.evaluate(NOW); ok(n["k"] == "mixed" and n["name"] and n["on"] == "lots", "opened on its side, chosen, turned up: that pile stays", n); end(pg)
    # a petal pressed while the 3D is still on its way
    if 'early' in PART:
        c = b.new_context(viewport={"width": 1440, "height": 900}); pg = c.new_page(); late(pg, "**/atlas.webp", 1800)
        pg.goto(U + "?gl=force#samples", wait_until="commit"); pg.wait_for_function("window.Lots && window.Table && document.querySelector('.picker')"); pg.wait_for_timeout(500)
        pg.evaluate("document.querySelector('.picker input[value=halves]').click()"); pg.wait_for_timeout(6000); n = pg.evaluate(NOW); ok(n["k"] == "halves" and n["name"], "chosen before the 3D was there: that pile stays", n); end(pg)
    # reduced motion: no pinned scene, the petals still choose
    if 'slow' in PART:
        c = b.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce"); pg = c.new_page(); pg.goto(U, wait_until="load")
        pg.evaluate("document.querySelector('.picker input[value=red]').click()"); pg.wait_for_timeout(400)
        n = pg.evaluate(NOW); ok(n["k"] == "red" and n["name"] and n["pic"], "reduced motion: a petal shows its pile", n); end(pg)
    ok(not errs, "no errors", errs)
    b.close()
print("piles OK" if not bad else f"piles {len(bad)} PROBLEMS: {bad}")
sys.exit(bool(bad))

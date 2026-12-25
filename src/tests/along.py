"""The slice that comes along on the premium home page (along.js): from the pan, over the question rows, into the last scene.
Usage: along.py <built root> <shots folder>"""
import functools
import http.server
import os
import sys
import threading
from playwright.sync_api import sync_playwright

root, shots = sys.argv[1:3]
os.makedirs(shots, exist_ok=True)


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


class Srv(http.server.ThreadingHTTPServer):
    def handle_error(s, *a): pass


srv = Srv(("127.0.0.1", 0), functools.partial(H, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_port}/premium/"
DESK, PHONE, SIDE = {"width": 1440, "height": 900}, {"width": 390, "height": 844}, {"width": 844, "height": 390}
ARGS = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"]
bad = []

# the whole way in steps of 3px of scroll: does the slice (63 points of it) ever lie on a word, a field or a button? How far does it move per step?
WAY = """() => { const s = Along.state, m = document.querySelector('#main').getBoundingClientRect(), words = [...document.querySelectorAll('.w-form :is(h2,.lead,label,.note,.small,input,select,textarea,.btn,.slip),.sec.split h2,.faq summary,.faq details[open] p,.lay .words>*,.lay .hint,.scale-total')].flatMap(e => {
   const box = e.matches('input,select,textarea,.btn,.slip') || e.matches('.scale-total') && innerWidth > 800, w = e.getBoundingClientRect().right, c = document.createRange(); c.selectNodeContents(e); return (box ? [e.getBoundingClientRect()] : [...c.getClientRects()]).filter(r => r.width > 1 && r.left < w).map(r => { const a = box ? 0 : r.height * .16; return [r.left - m.left, r.top - m.top + a, Math.min(r.right, w) - m.left, r.bottom - m.top - a, (e.textContent || e.name).trim().slice(0, 24)] }) });
 const out = {}; let far = 0, was = null; for (let q = s.off - 1500; q <= s.end; q += 3) { const p = Along.pose(q); if (!p) { was = null; continue } if (was) far = Math.max(far, Math.hypot(p.x - was.x, p.y - was.y)); was = p;
  const l = s.l * p.s * .5, h = l * .23, c = Math.cos(p.a / 57.29578), d = Math.sin(p.a / 57.29578), k = Math.sqrt(.25 + .75 * Math.cos(p.roll) ** 2);
  for (const w of words) { let n = 0; for (let u = -1; u < 1.01; u += .1) for (const v of [-.9, 0, .9]) { const x = p.x + u * l * c - v * h * k * d, y = p.y + u * l * d + v * h * k * c; if (x > w[0] && x < w[2] && y > w[1] && y < w[3]) n++ } if (n > 1) out[w[4]] = Math.max(out[w[4]] || 0, n) } }
 return { out, far, wide: document.documentElement.scrollWidth - innerWidth } }"""
# one movement: in steps of 1px of scroll from the let-go to the end the slice is there, all of it on the screen, and never jumps
SEEN = """() => { const s = Along.state, W = document.documentElement.clientWidth, H = innerHeight, r = { gone: 0, cut: 0, high: 0, jump: 0 }; let was = null; for (let q = s.go; q <= s.end; q++) { const p = Along.pose(q); if (!p) { r.gone++; continue }
  const k = Math.sqrt(.25 + .75 * Math.cos(p.roll) ** 2), l = s.l * p.s, e = l * (.5 * Math.abs(Math.cos(p.a / 57.29578)) + .11 * k * Math.abs(Math.sin(p.a / 57.29578))), v = p.y - (q - s.off); if (p.x + e > W + .5 || p.x - e < -.5) r.cut++; if (v < 0 || v > H - 60) r.high++; if (was) r.jump = Math.max(r.jump, Math.hypot(p.x - was.x, p.y - was.y)); was = p } return r }"""
# how high the slice stands in steps of half a px around the moment it lets go of the pan: the biggest step upwards on the page
KINK = "() => { const g = Along.state.go; let up = 0, was = null; for (let q = g - 25; q < g + 90; q += .5) { const y = Along.pose(q).y; if (was !== null) up = Math.max(up, was - y); was = y } return [up, document.getElementById('scale-box').scaleState.p] }"
S = "(({at, ...s}) => ({...s, at}))(Along.state)"
ON_ROW = """i => { const s = Along.state, r = document.querySelectorAll('.faq summary')[i].getBoundingClientRect(), m = document.querySelector('#main').getBoundingClientRect(), b = document.querySelector('.along i:nth-child(2)').getBoundingClientRect(); return { off: (b.top + b.bottom) / 2 - (r.top + r.bottom) / 2, right: b.left > r.left, on: s.on } }"""


def ok(c, what, extra=""):
    print("  ok " if c else "  BAD", what, "" if c else extra, flush=True)
    if not c: bad.append(what)


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=ARGS)
    errs = []

    def new(size, q="?gl=force", **kw):
        if size["width"] < 800: kw |= {"is_mobile": True, "has_touch": True}
        pg = b.new_context(viewport=size, **kw).new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" else None)
        pg.add_init_script("window.__cls=0;try{new PerformanceObserver(l=>{for(const e of l.getEntries())__cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch{}")
        pg.goto(U + q)
        for _ in range(3):  # a busy computer can miss the table's own time limit: open the page again
            if q != "?gl=force" or size["height"] < 580: break
            try:
                pg.wait_for_function("document.documentElement.classList.contains('gl-ready')", timeout=15000)
                break
            except Exception:
                pg.reload()
        return pg

    def go(pg, y, ms=750):
        pg.evaluate("y => scrollTo({ top: y, behavior: 'instant' })", y)
        pg.wait_for_timeout(ms)

    def there(pg):
        pg.evaluate("document.getElementById('order').scrollIntoView({ behavior: 'instant' })")
        pg.wait_for_function("window.Along && Along.state.there")
        pg.wait_for_timeout(500)
        return pg.evaluate(S)

    for name, size in (("desktop", DESK), ("phone", PHONE)):
        pg = new(size)
        s = there(pg)
        pg.evaluate("__cls = 0")  # the web font has come in before this
        go(pg, s["off"] + s["lay"] - size["height"] * 1.05)
        t = pg.evaluate("Table.state().items[7]")
        ok(abs(t[0] - s["T"]["x"]) < .1 and abs(t[1] - s["T"]["y"]) < .1 and abs(t[2] * 57.29578 - s["T"]["a"]) < .1, f"{name}: goes to the very place of slice 7 (table.js)", (t, s["T"]))
        w = pg.evaluate(WAY)
        ok(not w["out"], f"{name}: never on a word, a field or a button", w["out"])
        ok(w["far"] < 24, f"{name}: no jump on the way", w["far"])
        n = pg.evaluate(SEEN)
        ok(not n["gone"] and not n["cut"] and not n["high"] and n["jump"] < 8, f"{name}: one movement, always whole on the screen", n)
        k, h = s["rows"], s["hit"]  # the rows it lands on
        ok(len(k) == 3 and k[0] == 0 and k[-1] == 5 and min(b - a for a, b in zip(h, h[1:])) > 150, f"{name}: few and long hops", (k, h))
        turn = pg.evaluate("Along.state.hit.map(q => Along.pose(q + 55).a)")
        ok(name == "phone" or max(abs(a - b) for a, b in zip(turn, turn[1:])) < 50, f"{name}: it turns little from row to row", turn)
        dips = []
        for d in (6, 16, 40):
            go(pg, h[1] + d, 500)
            dips.append(pg.evaluate("i => parseFloat(document.querySelectorAll('.faq details')[i].style.transform.slice(11)) || 0", k[1]))
        ok(dips[0] > 4.5 and dips[1] > 2.8 and 1.5 < dips[2] < 2.6, f"{name}: the row dips for some 25px of scroll and stays a little lower", dips)
        ok(pg.evaluate("i => document.querySelectorAll('.faq details')[i].classList.contains('along-on') && document.querySelectorAll('.along-on').length === 1", k[1]), f"{name}: the small slice of that row nods, only that one")
        ok(w["wide"] <= 0, f"{name}: no sideways overflow", w["wide"])
        # on a row: it stands on it, the row is lower, and a click goes to the row
        go(pg, h[1] + 20)
        r = pg.evaluate(ON_ROW, k[1])
        ok(r["on"] and abs(r["off"]) < 9, f"{name}: stands on the middle row", r)
        ok(pg.evaluate("() => { const c = document.querySelector('.along i:nth-child(2)').getBoundingClientRect(); return !!document.elementFromPoint(Math.min(innerWidth - 24, (c.left + c.right) / 2), (c.top + c.bottom) / 2)?.closest('summary') }"), f"{name}: a click on it is a click on the question")
        pg.screenshot(path=f"{shots}/{name}-row.png")
        a = pg.evaluate("Along.state.at")
        cls = pg.evaluate("__cls")  # what a visitor opens may move things, scrolling may not
        # an answer above it opens: it stays on its row all the time
        pg.evaluate("document.querySelectorAll('.faq summary')[1].click()")
        off = []
        for _ in range(9):
            pg.wait_for_timeout(70)
            off.append(round(pg.evaluate(ON_ROW, k[1])["off"], 1))
        ok(max(map(abs, off)) < 9, f"{name}: an answer above it opens, it stays on its row", off)
        ok(not pg.evaluate(WAY)["out"], f"{name}: with an answer open still never on a word", pg.evaluate(WAY)["out"])
        pg.screenshot(path=f"{shots}/{name}-open.png")
        pg.evaluate("document.querySelectorAll('.faq summary')[1].click()")
        pg.wait_for_timeout(700)
        cls -= pg.evaluate("__cls")
        # on to the last scene: it is handed over, once, and nothing is left behind
        end = pg.evaluate("Along.state.end")
        go(pg, end - 60)
        s1 = pg.evaluate(S)
        ok(s1["on"] and s1["patch"] and not s1["given"], f"{name}: just before the end it is on its way and its place is empty", s1)
        go(pg, end + 6)
        s2 = pg.evaluate(S)
        ok(s2["given"] and not s2["on"] and not s2["patch"], f"{name}: at the end the last scene has it", s2)
        ok(pg.evaluate("[...document.querySelectorAll('.faq details')].every(e => !e.style.transform && !e.className)"), f"{name}: no row is left pressed down")
        pg.screenshot(path=f"{shots}/{name}-end.png")
        # and backwards
        go(pg, h[1] + 20, 1100)
        c = pg.evaluate("Along.state.at")
        ok(pg.evaluate("Along.state.on") and abs(c["x"] - a["x"]) < 1 and abs(c["y"] - a["y"]) < 1, f"{name}: scrolled back up it stands where it stood", (a, c))
        go(pg, s["off"] + pg.evaluate("document.getElementById('order').offsetTop") - size["height"] * .4, 1100)
        ok(pg.evaluate("Along.state.on && Along.state.seg") == 0, f"{name}: further up it hangs on the pan again", pg.evaluate(S))
        # idle
        pg.wait_for_timeout(1500)  # the scale has come to rest
        n = pg.evaluate("new Promise(k => { let n = 0; const o = new MutationObserver(l => n += l.length); o.observe(document.querySelector('.along'), { attributes: true, subtree: true }); o.observe(document.querySelector('.faq'), { attributes: true, subtree: true }); setTimeout(() => k(n), 900) })")
        ok(n == 0, f"{name}: nothing is written while nobody scrolls", n)
        # jumps
        for key in ("End", "Home", "End"):
            pg.evaluate("k => scrollTo({ top: k === 'End' ? 1e6 : 0, behavior: 'instant' })", key)
            pg.wait_for_timeout(500)
        go(pg, end + size["height"] * .3, 900)
        s3 = pg.evaluate(S)
        ok(s3["given"] and not s3["on"] and not s3["patch"], f"{name}: after jumps to the end the slice lies in the last scene", s3)
        ok(cls + pg.evaluate("__cls") < .002, f"{name}: no layout shift", cls + pg.evaluate("__cls"))
        if name == "desktop":
            # the visitor lays that very slice on a petal and goes back up: there is no second one
            go(pg, end + 40)
            g = pg.evaluate("() => { const s = Along.state.T, r = document.getElementById('lay-stage').getBoundingClientRect(), g = Table.state().geo; return [r.left + s.x, r.top + s.y, r.left + g.cx, r.top + g.cy - g.r * .6] }")
            pg.mouse.move(g[0], g[1]); pg.mouse.down(); pg.mouse.move(g[2], g[3], steps=8); pg.mouse.up()
            pg.wait_for_timeout(600)
            laid = pg.evaluate("Table.state().laid[7]")
            go(pg, end - 150)
            s4 = pg.evaluate(S)
            ok(laid >= 0 and not s4["on"] and not s4["patch"], "laid by hand: it stays on the flower, no double higher up", (laid, s4))
            pg.reload(); pg.wait_for_function("document.documentElement.classList.contains('gl-ready')", timeout=30000); there(pg); end = pg.evaluate("Along.state.end")
            # another slice left where number 7 lies: nothing cuts it, number 7 stays in the last scene
            go(pg, end + 50)
            g = pg.evaluate("() => { const T = Along.state.T, r = document.getElementById('lay-stage').getBoundingClientRect(), i = Table.state().items[2]; return [r.left + i[0], r.top + i[1], r.left + T.x + 10, r.top + T.y + 45] }")
            pg.mouse.move(g[0], g[1]); pg.mouse.down(); pg.mouse.move(g[2], g[3], steps=8); pg.wait_for_timeout(500); pg.mouse.up(); pg.wait_for_timeout(600)
            it = pg.evaluate("[Table.state().items[2], Table.state().laid[2], Along.state.T]")
            near = abs(it[0][0] - it[2]["x"] - 10) < 30 and abs(it[0][1] - it[2]["y"] - 45) < 30 and it[1] < 0
            seen = []
            for y in (end - 130, end - 300, end + 30, end - 60):
                go(pg, y); q = pg.evaluate(S); seen.append((q["on"], q["patch"], q["given"]))
            ok(near and all(q == (False, False, True) for q in seen), "another slice lies on its place: no patch over it, no second one", (it, seen))
            pg.screenshot(path=f"{shots}/desktop-left.png")
            # a fast way up from the very end: nothing flies while the page stands still
            pg.reload(); pg.wait_for_function("document.documentElement.classList.contains('gl-ready')", timeout=30000); there(pg); end = pg.evaluate("Along.state.end")
            go(pg, 1e6, 2500); pg.mouse.move(700, 450)
            pg.evaluate("window.__f = []; (function g() { const s = Along.state; __f.push([Stage.y, s.on ? s.at.x : null, s.on ? s.at.y : null]); requestAnimationFrame(g) })()")
            y = pg.evaluate("scrollY")
            while y > end - 309:
                d = min(400, y - end + 310); pg.mouse.wheel(0, -d); y -= d; pg.wait_for_timeout(40)
            pg.wait_for_timeout(1600)
            f = pg.evaluate("__f"); fly = [abs(a[1] - b[1]) + abs(a[2] - b[2]) for a, b in zip(f, f[1:]) if a[1] is not None and b[1] is not None and abs(a[0] - b[0]) < .5]
            ok(max(fly, default=0) < 8 and any(x[1] is not None for x in f), "fast up from the end: it does not fly about by itself", (max(fly, default=0), pg.evaluate(S)))
        else:
            # the phone is turned and turned back; the address bar moves
            go(pg, h[1] + 14)
            pg.set_viewport_size(SIDE); pg.wait_for_timeout(1100)
            ok(not pg.evaluate("Along.state.patch"), "phone on its side: no patch on the still page")
            pg.set_viewport_size(PHONE); pg.wait_for_timeout(1300)
            go(pg, h[1] + 14)
            r = pg.evaluate(ON_ROW, k[1])
            ok(r["on"] and abs(r["off"]) < 9, "phone turned and back: it stands on its row", r)
            # its empty place in the last scene does not hold a finger: a swipe that starts there scrolls the page
            go(pg, pg.evaluate("Along.state.hit[2]") + 40)
            g = pg.evaluate("() => { const T = Along.state.T, r = document.getElementById('lay-stage').getBoundingClientRect(); return [r.left + T.x, r.top + T.y, Along.state.patch, scrollY] }")
            c = pg.context.new_cdp_session(pg); touch = lambda t, y: c.send("Input.dispatchTouchEvent", {"type": t, "touchPoints": [] if y is None else [{"x": g[0], "y": y}]})
            touch("touchStart", g[1])
            for i in range(1, 13): touch("touchMove", g[1] - 18 * i); pg.wait_for_timeout(16)
            touch("touchEnd", None); pg.wait_for_timeout(500)
            ok(g[2] and g[1] < 780 and pg.evaluate("scrollY") > g[3] + 120, "phone: a swipe from the empty place scrolls", (g, pg.evaluate("scrollY")))
            go(pg, h[1] + 14)
            pg.goto(U + "tamarind/"); pg.go_back(); pg.wait_for_function("window.Along && Along.state.there"); pg.wait_for_timeout(1200)
            y = pg.evaluate("scrollY"); r = pg.evaluate(S)
            ok(abs(r["q"] - y) < 2 and (r["on"] or r["given"] or r["at"] is None or r["seg"] >= 0), "Back: it is where the page is", r)
        pg.close()

    # goods on the pan: it hangs lower, and the slice lets go of it there, without a jump
    for name, size in (("desktop", DESK), ("phone", PHONE)):
        pg = new(size); there(pg)
        for t in pg.query_selector_all(".w-form .tick"): t.click()
        for t in pg.query_selector_all(".w-form .qty input"): t.fill("900")
        pg.wait_for_timeout(600); go(pg, pg.evaluate("Along.state.go") - 60, 3500)
        r = pg.evaluate(KINK); ok(r[1] > 6 and r[0] < 2, f"{name}: lets go of a loaded pan without a jump", r)
        at = []
        for d in (-6, -2, 2, 6, 12): go(pg, pg.evaluate("Along.state.go") + d, 400); at.append(pg.evaluate("Along.state.at.y"))
        ok(all(b > a - 3 for a, b in zip(at, at[1:])), f"{name}: the same when really scrolled", at); pg.close()

    # other sizes: only the way
    pg = new({"width": 1920, "height": 1080})
    for w, h in ((1920, 1080), (1280, 720), (820, 1180)):
        pg.set_viewport_size({"width": w, "height": h}); pg.wait_for_timeout(700); there(pg)
        r = pg.evaluate(WAY); n = pg.evaluate(SEEN); ok(not r["out"] and r["wide"] <= 0 and not n["gone"] and not n["cut"], f"{w}x{h}: free of words, no overflow, always on the screen", (r, n))
    pg.close()
    for w, h in ((320, 640), (412, 915)):
        pg = new({"width": w, "height": h}); there(pg); r = pg.evaluate(WAY); n = pg.evaluate(SEEN); ok(not r["out"] and r["wide"] <= 0 and not n["gone"] and not n["cut"], f"{w}x{h}: free of words, no overflow, always on the screen", (r, n)); pg.close()

    # taken by hand before the slice has come down
    pg = new(DESK); there(pg); end = pg.evaluate("Along.state.end"); go(pg, end - 50)
    g = pg.evaluate("() => { const s = Table.state(), r = document.getElementById('lay-stage').getBoundingClientRect(), i = s.items[4]; return [r.left + i[0], r.top + i[1]] }")
    pg.mouse.move(*g); pg.mouse.down(); pg.mouse.move(g[0] + 30, g[1] - 20, steps=4); pg.wait_for_timeout(500)
    s = pg.evaluate(S); ok(g[1] < 880 and s["given"] and not s["patch"] and not s["on"], "a hand in the last scene before it lands: it hurries there", (g, s)); pg.mouse.up()
    pg.close()

    # the still page
    pg = new(DESK, "?gl=off"); s = there(pg)
    r = pg.evaluate(WAY); ok(not r["out"], "no 3D: free of words", r)
    go(pg, s["end"] + 160); s = pg.evaluate(S)
    r = pg.evaluate(ON_ROW, 5); ok(s["on"] and not s["patch"] and abs(r["off"]) < 9, "no 3D: it ends lying on the last question, not as a ninth beside the flower", (s, r))
    pg.screenshot(path=f"{shots}/still.png"); pg.close()
    pg = b.new_context(viewport=DESK, reduced_motion="reduce").new_page()
    pg.goto(U); pg.evaluate("scrollTo(0, 1e6)"); pg.wait_for_timeout(600)
    ok(pg.evaluate("!document.querySelector('.along,.along-patch') && !window.Along"), "reduced motion: none of it exists"); pg.close()
    pg = b.new_context(viewport=PHONE).new_page(); pg.route("**/along.js*", lambda r: r.abort()); pg.goto(U + "?gl=force"); pg.wait_for_timeout(2500); pg.evaluate("document.getElementById('contact').scrollIntoView()"); pg.wait_for_timeout(700)
    ok(pg.evaluate("Table.state().items.length") == 8 and pg.evaluate("!document.querySelector('.along-patch')"), "script missing: all eight slices are there"); pg.close()
    ok(not errs, "no errors", errs)
    b.close()
print("along OK" if not bad else f"along {len(bad)} PROBLEMS: {bad}")
sys.exit(bool(bad))

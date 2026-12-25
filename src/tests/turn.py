"""Turns a phone sideways and back on the premium home page. The live table must rest and come back at the same place.
Usage: turn.py <built root> <shots folder>"""
import sys, os, threading, functools, http.server
from playwright.sync_api import sync_playwright

root, shots = sys.argv[1:3]
os.makedirs(shots, exist_ok=True)


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


http.server.ThreadingHTTPServer.request_queue_size = 64  # a busy computer must not refuse a file
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_port}/premium/?gl=force"
UP, SIDE = {"width": 390, "height": 844}, {"width": 844, "height": 390}
ARGS = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"]
SEEN = """() => { const mid = innerHeight * .4, r = document.documentElement.classList.contains('live') ? null : [...document.querySelectorAll('.station,main>section:not(#heap)')].find(e => { const b = e.getBoundingClientRect(); return b.top <= mid && b.bottom > mid });
 const t = window.Table?.state?.() || {}; return { cls: document.documentElement.className, y: scrollY, v: t.v, frames: t.frames, dead: t.dead, front: t.front, at: r && (r.dataset.s || r.id) } }"""
bad = []


def ok(c, what, extra=""):
    print("  ok " if c else "  BAD", what, "" if c else extra, flush=True)
    if not c: bad.append(what)


def turn(pg, size, wait=1100):
    pg.set_viewport_size(size)
    pg.wait_for_timeout(wait)
    return pg.evaluate(SEEN)


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=ARGS)
    errs = []

    def new(size=UP):
        pg = b.new_context(viewport=size, is_mobile=True, has_touch=True).new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" else None)
        return pg

    pg = new()
    pg.goto(U)
    pg.wait_for_function("document.documentElement.classList.contains('gl-ready')")
    # one place in every scene: what must be in front when the phone lies on its side
    jumps = [("heap", "sweep", 0), ("drying", "dry", 200), ("piles", "lots", 420)]
    svh = pg.evaluate("document.getElementById('stage').offsetHeight/100")
    places = [(n, s, v * svh) for n, s, v in jumps] + [(i, i, pg.evaluate("i => document.getElementById(i).getBoundingClientRect().top + scrollY + 60", i)) for i in ("tamarind", "oilcakes", "order", "contact")]
    for name, want, y in places:
        pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", y)
        pg.wait_for_timeout(900)
        a = pg.evaluate(SEEN)
        pg.screenshot(path=f"{shots}/{name}-0.png")
        s = turn(pg, SIDE)
        pg.screenshot(path=f"{shots}/{name}-1.png")
        ok("gl-lost" in s["cls"] and s["at"] == want, f"{name}: sideways shows the same section", s)
        ok(pg.evaluate("""() => { const l = document.querySelector('.top').getBoundingClientRect().bottom; return [...document.querySelectorAll('main h1,main h2')].some(h => { const r = h.getBoundingClientRect(); return r.top >= l && r.bottom <= innerHeight }) }"""), f"{name}: sideways its heading is in full view")
        c = turn(pg, UP)
        pg.screenshot(path=f"{shots}/{name}-2.png")
        ok("live" in c["cls"] and "gl-ready" in c["cls"] and "gl-lost" not in c["cls"], f"{name}: the live table is back", c)
        ok(abs(c["y"] - a["y"]) < 4, f"{name}: same place as before", (a["y"], c["y"]))

    # chosen while sideways: the other pile must be on the table afterwards, and dragging must still draw
    pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", places[2][2])
    pg.wait_for_timeout(900)
    turn(pg, SIDE)
    pg.evaluate("Lots.select(4)")
    pg.wait_for_timeout(500)
    turn(pg, UP, 2200)
    ok(pg.evaluate("Lots.index") == 4, "a pile chosen sideways stays chosen")
    pg.screenshot(path=f"{shots}/chosen.png")
    f0 = pg.evaluate("Table.state().frames")
    pg.click("#glass")
    pg.wait_for_timeout(700)
    ok(pg.evaluate("Table.state().frames") > f0 + 5, "the glass still works after a turn")
    pg.screenshot(path=f"{shots}/glass.png")

    # scrolled on while sideways: come back to the scene that was being read
    turn(pg, SIDE)
    pg.evaluate("document.getElementById('oilcakes').scrollIntoView({behavior: 'instant'})")
    pg.wait_for_timeout(600)
    turn(pg, UP)
    ok(pg.evaluate("Math.abs(document.getElementById('oilcakes').getBoundingClientRect().top) < innerHeight * .4"), "scrolled on while sideways: back at that section")

    # many quick turns, faster than anything can settle
    pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", places[1][2])
    pg.wait_for_timeout(900)
    a = pg.evaluate(SEEN)
    for _ in range(5):
        turn(pg, SIDE, 120)
        turn(pg, UP, 120)
    pg.wait_for_timeout(1200)
    c = pg.evaluate(SEEN)
    ok("gl-ready" in c["cls"] and abs(c["y"] - a["y"]) < 4, "ten quick turns: live, same place", (a, c))
    pg.close()

    # turned before the table is ready
    pg = new()
    pg.route("**/atlas.webp", lambda r: (pg.wait_for_timeout(1500), r.continue_()))
    pg.goto(U, wait_until="commit")
    pg.wait_for_function("!!window.Table")
    turn(pg, SIDE, 2600)
    ok(pg.evaluate("document.documentElement.classList.contains('gl-lost')"), "turned while loading: still page")
    turn(pg, UP, 1500)
    ok(pg.evaluate("document.documentElement.classList.contains('gl-ready')"), "turned while loading: the table starts afterwards", pg.evaluate(SEEN))
    pg.close()

    # a pile or a product that was just chosen has the focus; the turn must still give the low page
    pg = new()
    pg.goto(U)
    pg.wait_for_function("document.documentElement.classList.contains('gl-ready')")
    pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", places[2][2])
    pg.wait_for_timeout(900)
    for what, sel in (("pile", "#samples input[type=radio]:nth-of-type(1)"), ("product", "#quote [name=amchoor]"), ("unit", "#quote select")):
        pg.evaluate("s => document.querySelector(s).focus({preventScroll: true})", sel)
        ok("gl-lost" in turn(pg, SIDE)["cls"], f"{what} in focus: sideways gives the low page")
        ok("gl-ready" in turn(pg, UP)["cls"], f"{what} in focus: back again")
    pg.evaluate("document.activeElement.blur()")

    # typing sideways, then upright: words and field stay
    pg.evaluate("document.getElementById('order').scrollIntoView({behavior: 'instant'})")
    pg.wait_for_timeout(600)
    for field in ("#quote textarea", "#quote input[name=city]"):
        turn(pg, SIDE)
        pg.tap(field)
        pg.keyboard.type("abc")
        turn(pg, UP)
        r = pg.evaluate("s => { const e = document.querySelector(s), b = e.getBoundingClientRect(); return [document.activeElement === e, e.value, b.top, b.bottom] }", field)
        ok(r[0] and "abc" in r[1] and r[2] > 60 and r[3] < 770, f"typing in {field}: still in view after the turn", r)
        pg.evaluate("document.activeElement.blur()")

    # the very end of the page
    pg.evaluate("scrollTo({top: 1e6, behavior: 'instant'})")
    pg.wait_for_timeout(700)
    a = pg.evaluate(SEEN)
    turn(pg, SIDE)
    c = turn(pg, UP)
    ok(abs(c["y"] - a["y"]) < 4, "end of the page: same place as before", (a["y"], c["y"]))
    pg.evaluate("scrollTo({top: 0, behavior: 'instant'})")
    pg.wait_for_timeout(600)
    turn(pg, SIDE)
    pg.evaluate("scrollTo({top: 1e6, behavior: 'instant'})")
    pg.wait_for_timeout(600)
    turn(pg, UP)
    ok(pg.evaluate("document.querySelector('.foot').getBoundingClientRect().top < innerHeight"), "scrolled to the end while sideways: stays at the end")
    pg.close()

    # opened while the phone is already on its side
    for where, front in (("", "sweep"), ("#samples", "lots")):
        pg = new(SIDE)
        pg.goto(U + where)
        pg.wait_for_timeout(1500)
        s = pg.evaluate(SEEN)
        pg.screenshot(path=f"{shots}/born{len(where)}-0.png")
        c = turn(pg, UP, 1800)
        pg.screenshot(path=f"{shots}/born{len(where)}-1.png")
        ok("live" not in s["cls"].split() and s["at"] == front, f"opened sideways{where}: low page at the right place", s)
        ok("gl-ready" in c["cls"] and c["front"] == front, f"opened sideways{where}: turned up, the live table comes", c)
        ok(pg.evaluate("Table.state().plugins.length === 2 && !document.querySelector('.no-gl')"), f"opened sideways{where}: with every scene")
        pg.close()

    # a small phone whose address bar comes and goes: at most one change, no flipping
    pg = new({"width": 360, "height": 566})
    pg.goto(U)
    pg.wait_for_function("document.documentElement.classList.contains('gl-ready')")
    seen = ["live" in turn(pg, {"width": 360, "height": h}, 500)["cls"].split() for h in (510, 566, 510, 566)]
    ok(not any(seen), "address bar in and out: the page does not flip", seen)
    ok("gl-ready" in turn(pg, {"width": 360, "height": 740})["cls"], "with room to spare the table is back")
    pg.close()

    # turned while the page's own scripts are still arriving: every scene must be there afterwards
    # a quick wobble right after a turn must not change the scene
    pg = new()
    pg.goto(U)
    pg.wait_for_function("document.documentElement.classList.contains('gl-ready')")
    pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", places[2][2])
    pg.wait_for_timeout(900)
    a = pg.evaluate(SEEN)
    turn(pg, SIDE, 700)
    turn(pg, UP, 150)
    turn(pg, SIDE, 700)
    c = turn(pg, UP)
    ok(abs(c["y"] - a["y"]) < 4, "a quick wobble: same place", (a["y"], c["y"]))

    # a text field keeps the live page while it is in use, and no longer
    pg.evaluate("document.querySelector('#quote [name=city]').focus()")
    pg.wait_for_timeout(300)
    s = turn(pg, SIDE)
    pg.evaluate("document.activeElement.blur()")
    pg.wait_for_timeout(1000)
    ok("live" in s["cls"].split() and "gl-lost" in pg.evaluate(SEEN)["cls"], "field left while sideways: then the low page comes")
    pg.close()

    # a tablet turned in the middle of the drying scene: the slices must still be there
    pg = new({"width": 820, "height": 1180})
    gl = []
    pg.on("console", lambda m: gl.append(m.text[:90]) if "GL_" in m.text or "drawElements" in m.text else None)
    pg.goto(U)
    pg.wait_for_function("document.documentElement.classList.contains('gl-ready')")
    go = "v => scrollTo({top: v * document.getElementById('stage').offsetHeight / 100, behavior: 'instant'})"
    pg.evaluate(go, 200)
    pg.wait_for_timeout(900)
    turn(pg, {"width": 1180, "height": 820})
    turn(pg, {"width": 820, "height": 1180})
    pg.evaluate(go, 280)
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{shots}/tablet.png")
    ok(not gl, "tablet turned while drying: nothing lost", (len(gl), gl[:1]))
    pg.close()

    # a script the table does not need is late: the table does not wait for it
    pg = new()
    pg.route("**/cake.js*", lambda r: (pg.wait_for_timeout(4000), r.continue_()))
    pg.goto(U, wait_until="commit")
    try:
        pg.wait_for_function("document.documentElement.classList.contains('gl-ready')", timeout=3000)
        ok(True, "a late script further down does not hold up the table")
    except Exception:
        ok(False, "a late script further down does not hold up the table")
    pg.wait_for_timeout(4200)  # let the late answer arrive before the page goes
    pg.close()

    pg = new()
    pg.route("**/dry.js*", lambda r: (pg.wait_for_timeout(2500), r.continue_()))
    pg.goto(U, wait_until="commit")
    pg.wait_for_timeout(5500)
    ok(pg.evaluate("window.Table?.state().plugins.length") == 2, "never turned, one scene's script late: every scene is there")
    pg.close()
    for late in ("dry.js", "carry.js", "table.js"):
        pg = new()
        pg.route(f"**/{late}*", lambda r: (pg.wait_for_timeout(1500), r.continue_()))
        pg.goto(U, wait_until="commit")
        pg.wait_for_timeout(500)
        pg.set_viewport_size(SIDE)
        pg.wait_for_timeout(2600)
        side = pg.evaluate("document.documentElement.classList.contains('gl-lost')")
        turn(pg, UP, 1800)
        got = pg.evaluate("[document.documentElement.classList.contains('gl-ready'), window.Table?.state().plugins.length, !!document.querySelector('.ground'), document.querySelectorAll('.no-gl').length]")
        ok(side and got == [True, 2, True, 0], f"turned before {late} arrived: low page, then every scene", (side, got))
        pg.close()

    # graphics lost while sideways: stays on the finished still page, no dead canvas
    pg = new()
    pg.goto(U)
    pg.wait_for_function("document.documentElement.classList.contains('gl-ready')")
    turn(pg, SIDE)
    pg.evaluate("document.getElementById('table-gl').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
    pg.wait_for_timeout(400)
    c = turn(pg, UP)
    ok("gl-lost" in c["cls"] and "live" not in c["cls"].split(), "graphics lost while sideways: still page stays", c)
    pg.close()
    ok(not errs, "no errors", errs)
    b.close()
print("turn", "OK" if not bad else f"{len(bad)} PROBLEMS: {bad}")
sys.exit(bool(bad))

"""The four headlines of the premium home page that act once while their scene is worked (heads.js): they move, stay readable and in place,
and are plain set type again afterwards. Usage: heads.py <built root> <shots folder>"""
import sys, os, threading, functools, http.server
from playwright.sync_api import sync_playwright

root, shots = sys.argv[1:3]
os.makedirs(shots, exist_ok=True)


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


class Srv(http.server.ThreadingHTTPServer):
    def handle_error(s, *a): pass


srv = Srv(("127.0.0.1", 0), functools.partial(H, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
HOME = f"http://127.0.0.1:{srv.server_port}/premium/"
bad, errs = [], []
HEADS = {"sun": (".s-dry h2", "You be the sun"), "pull": ("#tamarind h2", "Pull it apart"), "break": ("#oilcakes h2", "Break the cake"), "scale": ("#order h2", "Put your order on the scale")}
# watches one headline from inside the page, frame by frame, until told to stop
WATCH = """s => { const h = document.querySelector(s), W = window.__w = { on: 0, n: 0, move: 0, turn: 0, lit: 0, out: 0, text: 0, lines: 0, ends: 0, stop: 0 }, w0 = h.offsetWidth, h0 = h.offsetHeight; let was = 0, at = null;
 const lh = parseFloat(getComputedStyle(h).lineHeight), rows = () => { const r = document.createRange(); r.selectNodeContents(h.firstChild); return new Set([...r.getClientRects()].map(b => Math.round(b.top))).size }, L0 = rows();
 (function f() { if (W.stop) return; const c = h.querySelector('.hd'); W.n++; if (h.offsetWidth !== w0 || h.offsetHeight !== h0) W.text++;
  if (c) { W.on++; if (h.firstChild.data.trim() + '' !== [...h.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join('').trim()) W.text++; if (rows() !== L0) W.lines++;
   if (!c.classList.contains('hd-over') && getComputedStyle(h).color !== 'rgba(0, 0, 0, 0)') W.text++;
   for (const i of c.querySelectorAll('i:not(.hd-sh)')) { const m = new DOMMatrix(getComputedStyle(i).transform); W.move = Math.max(W.move, Math.hypot(m.e, m.f)); W.turn = Math.max(W.turn, Math.abs(Math.atan2(m.b, m.a) * 57.3)); if (c.classList.contains('hd-over')) W.lit = Math.max(W.lit, +i.style.opacity || 0); const b = i.getBoundingClientRect(); if (b.right > innerWidth + .5 || b.left < -.5) W.out++ } }
  if (was && !c) W.ends++; was = !!c; requestAnimationFrame(f) })() }"""
RUN = "([a, z, ms]) => new Promise(ok => { const t0 = performance.now(); (function f() { const t = Math.min(1, (performance.now() - t0) / ms); scrollTo({ top: a + (z - a) * t, behavior: 'instant' }); t < 1 ? requestAnimationFrame(f) : ok() })() })"
# how the stretched line is set: the most any letter leans (degrees), how far the first word space is opened and the letters inside "apart" from each other (em)
SET = """s => { const h = document.querySelector(s), f = parseFloat(getComputedStyle(h).fontSize), m = [...h.querySelectorAll('.hd i')].map(i => new DOMMatrix(getComputedStyle(i).transform)); if (!m.length) return null;
 return { lean: Math.max(...m.map(a => Math.abs(Math.atan2(a.c, a.d) * 57.3))), space: (m[4].e - m[3].e) / f, inside: Math.max(...[7, 8, 9, 10].map(i => Math.abs(m[i].e - m[i - 1].e))) / f } }"""
SHIFT = "window.__s = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) for (const s of e.sources || []) if (s.node?.closest?.('h2') || s.node?.parentNode?.closest?.('h2')) __s += e.value }).observe({ type: 'layout-shift', buffered: true }) } catch {}"


def ok(c, what, extra=""):
    print("  ok " if c else "  BAD", what, "" if c else extra, flush=True)
    if not c: bad.append(what)


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"])

    def new(w, h, url="?gl=force", **kw):
        touch = w <= 844
        pg = b.new_context(viewport={"width": w, "height": h}, is_mobile=touch, has_touch=touch, **kw).new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.add_init_script(SHIFT)
        pg.goto(HOME + url)
        pg.wait_for_timeout(1700 if "force" in url else 900)
        return pg

    def jump(pg, y, wait=700):
        pg.evaluate("y => scrollTo({top: y, behavior: 'instant'})", y)
        pg.wait_for_timeout(wait)

    def spot(pg, name):  # from, to: the scroll that works each scene
        h = pg.viewport_size["height"]
        if name == "sun":
            a, l = (110, 200) if pg.viewport_size["width"] <= 800 else (140, 220)
            return (a + l * .44) * h / 100, (a + l * .93) * h / 100
        mid = pg.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return r.top + scrollY + r.height / 2 }", {"pull": "#pod-box", "break": "#cake-box", "scale": "#order h2"}[name])
        return {"pull": (mid - h * .72, mid - h * .30), "break": (mid - h * .74, mid - h * .42), "scale": (mid - h * .5, mid - h * .5)}[name]

    def rest(pg):  # until the line is plain type again; a busy computer gets more time
        try: pg.wait_for_function("(() => { const n = performance.now(); if (document.querySelector('.hd')) window.__r = n; return n - (window.__r ||= n) > 400 })()", timeout=9000)
        except Exception: pass

    def begun(pg):
        try: pg.wait_for_selector(".hd", state="attached", timeout=6000)
        except Exception: pass

    def act(pg, name, ms=1000, after=300):
        a, z = spot(pg, name)
        jump(pg, a, 1200 if name == "break" else 700)
        pg.evaluate(WATCH, HEADS[name][0])
        if name == "scale": pg.evaluate("document.querySelector('#quote [name=oilcakes]').click()"); pg.wait_for_timeout(900)
        else: pg.evaluate(RUN, [a, z, ms])
        pg.wait_for_timeout(after)
        rest(pg)
        return pg.evaluate("() => { __w.stop = 1; return __w }")

    left = lambda pg: pg.evaluate("document.querySelectorAll('.hd,.hd-on').length")

    for w, h in ((390, 844), (1440, 900)):
        print(w, h)
        pg = new(w, h)
        ok(left(pg) == 0 and pg.locator("h1 .hd").count() == 0, "nothing is split before a scene is worked")
        for name, (sel, text) in HEADS.items():
            r = act(pg, name, after=700)
            em = pg.evaluate("s => parseFloat(getComputedStyle(document.querySelector(s)).fontSize)", sel)
            ok(r["on"] > 6 and r["ends"] == 1 and left(pg) == 0, f"{name}: acts once, then plain type again", r)
            if name == "sun": ok(r["lit"] > .9 and r["move"] == 0, "sun: the letters are lit, none moves", r)
            else: ok(em * .06 < r["move"] < em * (.9 if name == "pull" else .6) and r["turn"] < 7, f"{name}: a small exact movement", (r["move"] / em, r["turn"]))
            ok(not r["out"] and not r["text"] and not r["lines"], f"{name}: size, words and line breaks never change, nothing leaves the window", r)
            ok(pg.evaluate("s => document.querySelector(s).textContent", sel) == text and pg.get_by_role("heading", name=text, exact=True).count() == 1, f"{name}: the sentence is whole")
        ok(pg.evaluate("__s") == 0, "no layout shift in a heading", pg.evaluate("__s"))
        # rest is rest
        n = pg.evaluate("() => new Promise(ok => { let n = 0; const o = new MutationObserver(l => n += l.length); document.querySelectorAll('main h2').forEach(h => o.observe(h, { attributes: true, childList: true, subtree: true })); setTimeout(() => ok(n), 1000) })")
        ok(n == 0, "nothing is written to a headline at rest", n)
        if w > 390: pg.close(); continue
        # stretched: evenly set and upright in any frame, right name, prints as plain type
        a, z = spot(pg, "pull")
        jump(pg, a - h, 500)
        jump(pg, a, 500)
        half = lambda: pg.evaluate(RUN, [a, a + (z - a) * .8, 500])
        half()
        pg.wait_for_timeout(200)
        v = pg.evaluate(SET, "#tamarind h2")
        ok(v and v["lean"] < 1.5 and v["space"] > .1 and v["inside"] < .03, "stretched: the word spaces are open, the letters stand upright and even", v)
        ok(pg.get_by_role("heading", name="Pull it apart", exact=True).count() == 1, "stretched: read as one sentence")
        pg.screenshot(path=f"{shots}/pull-{w}.png")
        pg.evaluate("scrollBy(0, -17)"); pg.wait_for_timeout(150)
        pg.emulate_media(media="print")
        ok(pg.evaluate("getComputedStyle(document.querySelector('#tamarind h2')).color !== 'rgba(0, 0, 0, 0)' && ![...document.querySelectorAll('.hd')].some(e => getComputedStyle(e).display !== 'none')"), "printed as plain type")
        pg.emulate_media(media="screen")
        # whoever stops to read gets plain type; scrolling on takes the pull up again, and it snaps
        pg.wait_for_timeout(1700)
        ok(left(pg) == 0, "stopped half-way: plain type by itself")
        held = []
        for q in range(60, 36, -6):
            jump(pg, a + h * (.72 - q / 100), 900)
            for _ in range(31):  # 1.25 s on a quiet computer; a busy one counts time slower. Stuck is stuck after 4 s
                if not left(pg): break
                pg.wait_for_timeout(100)
            held.append(left(pg))
        ok(not any(held), "stopped anywhere on the way: plain type", held)
        pg.evaluate(WATCH, HEADS["pull"][0])
        pg.evaluate(RUN, [a + h * .30, z + h * .08, 700])
        rest(pg)
        r = pg.evaluate("() => { __w.stop = 1; return __w }")
        ok(r["on"] > 6 and r["move"] > 8 and r["ends"] == 1 and left(pg) == 0, "scrolled on: it stretches again, snaps and rests", r)
        jump(pg, a - h, 500); jump(pg, a, 500); half()
        pg.evaluate(RUN, [a + (z - a) * .8, a - h * .1, 500])
        rest(pg)
        ok(left(pg) == 0, "scrolled back up: plain type")
        for how in ("End", "resize", "reduced"):
            jump(pg, a - h, 400)
            jump(pg, a, 400)
            pg.evaluate(RUN, [a, a + (z - a) * .5, 400])
            on = left(pg)
            if how == "End": pg.keyboard.press("End"); pg.wait_for_timeout(1300)
            elif how == "resize": pg.set_viewport_size({"width": w - 30, "height": h}); pg.wait_for_timeout(60); pg.evaluate("window.__c = document.querySelector('.hd')"); pg.wait_for_timeout(900)
            else: pg.emulate_media(reduced_motion="reduce"); pg.wait_for_timeout(300)
            if how == "resize":  # it may take up the new size, but then letter by letter on the text
                ok(on and pg.evaluate("(() => { const h = document.querySelector('#tamarind h2'), i = h.querySelector('.hd i'); if (!i) return true; const r = document.createRange(); r.setStart(h.firstChild, 0); r.setEnd(h.firstChild, 1); return Math.abs(h.getBoundingClientRect().left + i.offsetLeft - r.getBoundingClientRect().left) < 1.5 })()"), "resize while stretched: the letters lie on the text")
                pg.set_viewport_size({"width": w, "height": h}); pg.wait_for_timeout(600)
            else: ok(on and left(pg) == 0, f"{how} while stretched: plain type", (on, left(pg)))
        pg.emulate_media(reduced_motion="no-preference")
        pg.close()

        print("a finger on the slices, and a sun that stands still")
        pg = new(w, h)
        cdp = pg.context.new_cdp_session(pg)
        touch = lambda kind, *pts: cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y} for x, y in pts]})
        lit = lambda: pg.evaluate("Math.max(0, ...[...document.querySelectorAll('.s-dry h2 .hd i')].map(i => +i.style.opacity))")
        for hold in (300, 1200):
            jump(pg, 1.10 * h + 2 * h * .40, 800)
            jump(pg, 1.10 * h + 2 * h * .46, 1200)
            touch("touchStart", (60, 400))
            for i in range(12): touch("touchMove", (60 + i * 10, 400)); pg.wait_for_timeout(30)
            pg.wait_for_timeout(hold)
            on = lit()
            touch("touchEnd")
            pg.wait_for_timeout(2000)
            ok(on > .8 and lit() == 0 and left(pg) == 0, f"rubbed, held {hold} ms and lifted: lit while the finger is down, ink again after it", (on, lit()))
        x, y = spot(pg, "sun")
        jump(pg, x, 700)
        pg.evaluate(RUN, [x, x + (y - x) * .5, 600])
        on = lit()
        pg.wait_for_timeout(2600)
        off = lit()
        pg.evaluate(RUN, [x + (y - x) * .5, x + (y - x) * .56, 500])
        ok(on > .8 and off == 0 and lit() > .8, "the sun stopped half-way: ink again by itself, and lit again when it goes on", (on, off, lit()))
        pg.close()

    print("by hand")
    pg = new(1440, 900)
    a, z = spot(pg, "pull")
    jump(pg, a, 900)
    pg.evaluate(WATCH, HEADS["pull"][0])
    pg.click("#pull-btn")
    begun(pg)
    rest(pg)
    r = pg.evaluate("() => { __w.stop = 1; return __w }")
    ok(r["on"] > 6 and r["ends"] == 1 and left(pg) == 0, "the Pull button stretches the line too", r)
    a, z = spot(pg, "break")
    jump(pg, a, 1300)
    pg.evaluate(WATCH, HEADS["break"][0])
    pg.evaluate("document.querySelector('#oilcakes [name=form][value=Pieces]').click()")
    pg.wait_for_timeout(120)
    early = left(pg)
    begun(pg)
    rest(pg)
    r = pg.evaluate("() => { __w.stop = 1; return __w }")
    ok(not early and r["on"] > 6 and r["ends"] == 1 and left(pg) == 0, "asked for pieces: the line jumps when the cake parts, not before", (early, r))
    # another page and Back
    pg.evaluate("document.querySelector('#oilcakes [name=form][value=Cake]').click()"); pg.wait_for_timeout(1000)
    pg.evaluate("document.querySelector('#oilcakes [name=form][value=Pieces]').click()"); pg.wait_for_timeout(450)
    pg.goto(HOME + "list/"); pg.wait_for_timeout(200); pg.go_back(); pg.wait_for_timeout(900); rest(pg)
    ok(left(pg) == 0 and pg.evaluate("[...document.querySelectorAll('main h2')].every(h => h.textContent && getComputedStyle(h).color !== 'rgba(0, 0, 0, 0)')"), "Back while it moved: plain type")
    pg.close()

    # typing a quantity next to the line must not make it heave
    for w, h in ((390, 844), (1440, 900)):
        pg = new(w, h)
        jump(pg, pg.evaluate("document.querySelector('#order h2').getBoundingClientRect().top + scrollY") - h * .3, 900)
        em = pg.evaluate("parseFloat(getComputedStyle(document.querySelector('#order h2')).fontSize)")
        top = {}
        for what in ("tick", "type"):
            if what == "type": pg.locator("#quote [type=number]").first.focus()
            pg.evaluate(WATCH, HEADS["scale"][0])
            if what == "tick": pg.evaluate("document.querySelector('#quote [name=amchoor]').click()")
            else: pg.keyboard.type("500", delay=160)
            pg.wait_for_timeout(900)
            rest(pg)
            top[what] = pg.evaluate("() => { __w.stop = 1; return __w.move }") / em
        ok(top["tick"] > .1 and top["type"] < .085 and left(pg) == 0, f"{w}: the first product gives its full weight, typing hardly moves the line", top)
        pg.close()

    print("widths")
    pg = new(320, 640)
    for w, h in ((320, 640), (801, 900), (1920, 1080)):
        pg.set_viewport_size({"width": w, "height": h}); pg.wait_for_timeout(500)
        pg.evaluate("document.querySelectorAll('#quote [type=checkbox]:checked').forEach(c => c.click())")
        jump(pg, 0, 300)
        res = {n: act(pg, n, 700) for n in ("pull", "scale")}
        ok(all(r["on"] and not r["out"] and not r["lines"] and not r["text"] for r in res.values()) and pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{w} wide: inside the window, same line breaks", res)
    pg.close()

    print("still pages")
    pg = new(390, 844, reduced_motion="reduce")
    for n in HEADS:
        if n != "sun": r = act(pg, n, 400); ok(not r["on"], f"reduced motion, {n}: plain type", r)
    pg.close()
    pg = new(390, 844, "?gl=off")
    r = act(pg, "break")
    ok(r["on"] and r["ends"] == 1 and left(pg) == 0, "no WebGL: the cake's headline still acts, and rests", r)
    pg.close()
    pg = new(844, 390)
    r = act(pg, "pull")
    ok(not r["out"] and not r["text"] and left(pg) == 0, "phone on its side: nothing left over", r)
    pg.close()
    c = b.new_context(viewport={"width": 390, "height": 844})
    c.route("**/heads.js*", lambda r: r.abort())
    pg = c.new_page()
    pg.goto(HOME + "?gl=force"); pg.wait_for_timeout(900)
    ok(pg.evaluate("[...document.querySelectorAll('main h2')].every(h => h.textContent && getComputedStyle(h).color === 'rgb(20, 22, 13)')"), "without the script: every headline is there")
    pg.close()

    # heads.js repeats the timing of the pod, the cake and the scale (they keep it to themselves): who retunes them must retune heads.js
    src = {n: open(f"{root}/premium/{n}.js", encoding="utf-8").read() for n in ("tamarind", "cake", "scale")}
    same = {"tamarind": ("map(q, .72, .16), 1.1", "[.1, 0, .45, .95, 0, .3, .02]", "lo = S.phone ? 54 : 90, hi = S.phone ? 92 : 140", "S.phone ? 142 : 238", "S.phone ? 128 : 205", "auto.t += dt", "t: go ? .2 : -.55", "S.phone ? 34 : 62"),
            "cake": ("CRACK = .62, SNAP = .46, CRUMBLE = .07", "* .235"), "scale": ("=== 'amchoor' ? 13 : i.kind === 'tamarind' ? 40 : 105",)}
    gone = [(n, t) for n, l in same.items() for t in l if t not in src[n]]
    ok(not gone, "pod, cake and scale still have the timing that heads.js follows", gone)

    # the warm brown on the table's own colour
    lum = lambda c: sum(k * (v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4) for k, v in zip((.2126, .7152, .0722), [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]))
    css = open(f"{root}/premium/style.css", encoding="utf-8").read()
    brown = css.split(".hd-over{color:#")[1][:6]
    ratio = (lum("F1F2F0") + .05) / (lum(brown) + .05)
    ok(ratio >= 4.5, f"sunlit letters: contrast {ratio:.1f} to 1", ratio)
    ok(not errs, "no errors", errs)
    b.close()
print("heads", "OK" if not bad else f"{len(bad)} PROBLEMS: {bad}")
sys.exit(bool(bad))

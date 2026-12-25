"""Enquiries the owner can keep track of (leads.js): the reference, where the visitor came from, what the page says after Send. Usage: leads.py <built root>
Nothing is ever sent: wa.me is answered here, the email address is only read."""
import sys, os, re, threading, functools, http.server, urllib.parse, datetime
from playwright.sync_api import sync_playwright


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


http.server.ThreadingHTTPServer.request_queue_size = 64  # a busy computer must not refuse a file
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=sys.argv[1]))
threading.Thread(target=srv.serve_forever, daemon=True).start()
R = f"http://127.0.0.1:{srv.server_port}/"
U = R + "premium/"
REF = re.compile(r"^Ref: (\d\d[A-Z]{3}-[2-9A-HJKMNP-Z]{3})$", re.M)
SRC = dict(card="visiting card", shop="your shop", bag="tag on a sack", google="Google", insta="Instagram", market="online marketplace")
SLIP = "document.querySelector('#slip pre')?.textContent || ''"
ARGS = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--host-resolver-rules=MAP wa.me ~NOTFOUND, MAP *.whatsapp.com ~NOTFOUND"]  # nothing can reach WhatsApp, not even past the route
bad = []
SHOT = os.environ.get("SHOT", "")  # a folder for pictures, with its last slash


def ok(c, what, extra=""):
    print("  ok " if c else "  BAD", what, "" if c else extra, flush=True)
    if not c: bad.append(what)


def ref(t):
    m = REF.findall(t or "")
    return m[0] if len(m) == 1 else None


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=ARGS)
    errs, out, sent = [], [], []

    def new(size=(390, 844), **k):
        c = b.new_context(viewport={"width": size[0], "height": size[1]}, is_mobile=size[0] < 800, has_touch=size[0] < 800, **k)
        c.set_default_timeout(8000)
        c.on("request", lambda r: out.append((r.url, r.post_data or "")))
        c.route("https://wa.me/**", lambda r: (sent.append(urllib.parse.unquote(r.request.url).split("text=")[1]), r.fulfill(body="ok")))
        pg = c.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        return pg

    def go(pg, u):
        pg.goto(U + u)
        pg.wait_for_timeout(250)

    def tick(pg, k): pg.evaluate("k => document.querySelector(`#quote [name=${k}]`).click()", k)

    def send(pg, sel="[data-via=wa]"):  # a real press, a real second tab
        sent.clear()
        with pg.context.expect_page() as w: pg.locator(sel).first.click()
        w.value.wait_for_load_state()
        w.value.close()
        pg.bring_to_front()
        return sent[-1] if sent else ""

    def plain(pg, sel):  # these links open in the same tab
        sent.clear()
        pg.locator(sel).first.click()
        pg.wait_for_url("https://wa.me/**")
        return sent[-1]

    # 1. the whole message, in its order
    pg = new()
    go(pg, "contact/?src=card")
    ok(pg.evaluate("sessionStorage.enquiry && !JSON.parse(sessionStorage.enquiry).ref"), "nothing chosen yet: no reference")
    ok("src" not in pg.url, "the tag leaves the address, a copied link does not carry it", pg.url)
    tick(pg, "amchoor")
    r = ref(pg.evaluate(SLIP))
    ok(r and r[:5] == datetime.date.today().strftime("%d%b").upper(), "the first product makes a reference with today's date", pg.evaluate(SLIP))
    pg.fill("[data-p=Amchoor] input[type=number]", "500")
    tick(pg, "tamarind")
    pg.fill("[name=city]", "Nagpur")
    pg.select_option("[name=use]", "Grinding")
    pg.fill("[name=note]", "Pale slices")
    pg.fill("[name=who]", "Ramesh")
    want = f"Hello Saraswati Trading Company, I would like a price for:\n- Amchoor: 500 kg\n- Tamarind (quantity to discuss)\nFor: Grinding\nDelivery city: Nagpur\nNote: Pale slices\nName: Ramesh\nFound you through: visiting card\nRef: {r}"
    ok(pg.evaluate(SLIP) == want, "every line in its place on the slip", pg.evaluate(SLIP))
    for f in ("[name=use]", "[name=who]"): pg.select_option(f, "") if "use" in f else pg.fill(f, "")
    ok("For:" not in pg.evaluate(SLIP) and "Name:" not in pg.evaluate(SLIP), "left empty: no line")
    pg.select_option("[name=use]", "Grinding"); pg.fill("[name=who]", "Ramesh")
    ok(pg.evaluate("document.querySelector('.next-step p').textContent === '' && document.querySelector('.next-step div').hidden"), "nothing is said before Send is pressed")
    ok(send(pg) == want, "WhatsApp gets exactly the slip", sent)

    # 2. afterwards
    box = pg.locator(".next-step")
    ok(box.locator("p").inner_text() == "Your message is ready. Press Send in WhatsApp." and box.locator("p").get_attribute("role") == "status", "says ready, not sent", box.inner_text())
    ok([x.strip() for x in box.locator("a,button").all_inner_texts()] == ["Open again", "Copy message", "Call"], "open again, copy, call")
    ok(box.locator("a").last.get_attribute("href") == "tel:+918959190161", "Call calls")
    ok(all(v[1] >= 44 for v in box.locator("a,button").evaluate_all("l => l.map(e => [e.offsetWidth, e.offsetHeight])")), "easy to hit with a thumb")
    ok(send(pg, ".again-wa") == want, "open again: the same message", sent)
    pg.context.grant_permissions(["clipboard-read", "clipboard-write"])
    box.locator("button").click()
    pg.wait_for_function("document.querySelector('.next-step button').textContent === 'Copied'")
    ok(pg.evaluate("navigator.clipboard.readText()").replace("\r", "") == want, "copied: the same message")
    READY, CHANGED = "Your message is ready. Press Send in WhatsApp.", "Your message has changed. Open it again in WhatsApp."
    said = lambda: box.locator("p").inner_text()
    pg.fill("[data-p=Amchoor] input[type=number]", "750")
    ok(said() == CHANGED and box.locator("a").first.is_visible(), "the amount changed after Send: WhatsApp holds the old one, the page says so", said())
    pg.fill("[data-p=Amchoor] input[type=number]", "500")
    ok(said() == READY, "changed back: ready again", said())
    pg.fill("[data-p=Amchoor] input[type=number]", "750")
    ok(send(pg, ".again-wa") == want.replace("500 kg", "750 kg"), "changed afterwards: open again takes the new amount, same reference", sent)
    ok(said() == READY, "opened again: ready", said())
    pg.fill("[data-p=Amchoor] input[type=number]", "-1")
    ok(box.locator("p").inner_text() == "" and not box.locator("a").first.is_visible(), "a wrong amount: nothing is called ready")
    pg.fill("[data-p=Amchoor] input[type=number]", "750")
    pg.evaluate("() => { const f = Leads.ready; Leads.ready = (m, link) => f(true, link) }")  # app.js's own link for email, without opening a mail program
    send(pg)
    m = urllib.parse.unquote(pg.locator(".again-wa").get_attribute("href"))
    ok(said() == "Your message is ready. Press Send in your email." and m.endswith("&body=" + want.replace("500 kg", "750 kg")), "email: the same message", m)
    ok(f"?subject=Price enquiry: Amchoor, Tamarind ({r})&" in m, "email: the reference can be seen in the inbox list", m)
    pg.fill("[name=city]", "Pune")
    ok(said() == "Your message has changed. Open it again in your email.", "email: a change is said too", said())
    pg.fill("[name=city]", "Nagpur")
    words = " ".join(pg.evaluate("[document.body.innerText, document.querySelector('#quote').textContent]")).lower()
    ok(not re.search(r"\b(sent|received|submitted)\b", words), "the page never claims sent or received")
    ok("does not store it" in words and "you press send" in words and "only to answer you" in words, "the note under the form")

    # 3. the same visit, page after page; another order gets another number
    go(pg, "")
    tick(pg, "amchoor")
    t = pg.evaluate(SLIP)
    ok(ref(t) == r and "visiting card" in t, "another page: same order, same reference, same source", t)
    tick(pg, "amchoor"); tick(pg, "tamarind")
    ok(ref(pg.evaluate(SLIP)) == r, "a product of the order that was asked for: still the same")
    tick(pg, "tamarind"); tick(pg, "oilcakes")
    r2 = ref(pg.evaluate(SLIP))
    ok(r2 and r2 != r, "asked, then something else altogether: a new reference", (r, r2))
    pg.reload(); pg.wait_for_timeout(300)
    if not pg.is_checked("[name=oilcakes]"): tick(pg, "oilcakes")
    ok(ref(pg.evaluate(SLIP)) == r2, "reload: kept")
    pg.context.close()

    # 3b. every way of handing over counts: Send, then another order by Open again, then a third
    pg = new()
    go(pg, "contact/?product=amchoor")
    a = ref(send(pg))
    tick(pg, "amchoor"); tick(pg, "oilcakes")
    ok("changed" in pg.inner_text(".next-step p"), "another order after Send is not called ready", pg.inner_text(".next-step p"))
    c = ref(send(pg, ".again-wa"))
    tick(pg, "oilcakes"); tick(pg, "tamarind")
    d = ref(send(pg))
    ok(None not in (a, c, d) and len({a, c, d}) == 3, "three orders, one of them by Open again: three references", (a, c, d))
    pg.context.grant_permissions(["clipboard-read", "clipboard-write"])
    tick(pg, "tamarind"); tick(pg, "amchoor")
    c = ref(pg.evaluate(SLIP)); pg.click(".next-step button")
    pg.wait_for_function("document.querySelector('.next-step button').textContent === 'Copied'")
    tick(pg, "amchoor"); tick(pg, "oilcakes")
    ok(ref(pg.evaluate(SLIP)) not in (None, a, c, d), "a copied message counts as asked too", (a, c, d, pg.evaluate(SLIP)))
    pg.context.close()

    # 3c. app.js late or missing: name, city and note must not land in the address of this site
    def early(pg):
        pg.goto(U + "contact/", wait_until="commit"); pg.wait_for_selector(".quote .note", state="attached")
        pg.check("[name=amchoor]"); pg.fill("[name=city]", "Nagpur"); pg.fill("[name=note]", "call 9800000000"); pg.fill("[name=who]", "Ramesh")
        pg.locator("[data-via=wa]").click(); pg.wait_for_timeout(400)
    pg = new()
    pg.route("**/app.js*", lambda r: r.abort())
    early(pg)
    ok(pg.url == U + "contact/" and "still loading" in pg.inner_text(".err"), "app.js missing: nothing is sent, the page says what to do", (pg.url, pg.inner_text(".err")))
    pg.press("[name=who]", "Enter"); pg.wait_for_timeout(300)
    ok(pg.url == U + "contact/", "app.js missing, Enter: the same", pg.url)
    pg.screenshot(path=SHOT + "late-390.png") if SHOT else None
    pg.context.close()
    pg = new(); held = []
    pg.route("**/app.js*", lambda r: held.append(r))
    early(pg)
    ok(held and pg.url == U + "contact/" and pg.is_visible(".err"), "app.js late: nothing is sent", pg.url)
    held[0].continue_()
    pg.wait_for_function("window.quoteState")
    ok(not pg.is_visible(".err"), "app.js there: the line goes")
    t = send(pg)
    ok("- Amchoor" in t and "Name: Ramesh" in t and ref(t), "and Send works with everything that was typed", t)
    pg.context.close()
    ok(not [u for u, _ in out if u.startswith(R) and re.search("who=|city=|note=|use=", u)], "no request to this site carries a word of the form")

    # 3d. a second tab of the same visit; an address copied from the right-button menu
    pg = new((1440, 900))
    go(pg, "tamarind/?src=card")
    for how, k in (("Ctrl", dict(modifiers=["Control"])), ("middle button", dict(button="middle"))):
        with pg.context.expect_page() as w: pg.locator(".p-hero .btn").first.click(**k)
        n = w.value; n.wait_for_function("window.quoteState && document.querySelector('#slip pre')")
        ok("Found you through: visiting card" in n.evaluate(SLIP) and "src" not in n.url, f"new tab by {how}: the source goes along", (n.url, n.evaluate(SLIP)))
        n.close()
    ok("src" not in pg.locator(".p-hero .btn").first.get_attribute("href"), "the link itself stays as it was")
    W = ".p-hero a[href^='https://wa.me']"; h = pg.locator(W).get_attribute("href")
    pg.locator(W).click(button="right"); pg.wait_for_timeout(150); pg.keyboard.press("Escape")
    ok(pg.locator(W).get_attribute("href") == h, "right button on a WhatsApp link: the copied address carries no Ref", pg.locator(W).get_attribute("href"))
    pg.evaluate("addEventListener('click', e => { e.preventDefault(); window.used = decodeURIComponent(e.target.closest('a').href.split('text=')[1]) })")  # read, not opened: such a tab is out of reach of the route above
    pg.locator(W).click(modifiers=["Control"]); pg.wait_for_timeout(100)
    ok(ref(pg.evaluate("used")) and pg.locator(W).get_attribute("href") == h, "used: it carries the Ref, afterwards it is plain again", pg.evaluate("used"))
    pg.context.close()

    # 3e. a page left open for three days
    pg = new()
    pg.clock.install()
    go(pg, "contact/?product=amchoor&src=card")
    a = ref(send(pg))
    pg.clock.set_system_time(datetime.datetime.now() + datetime.timedelta(days=3))
    pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(200)
    t = pg.evaluate(SLIP); d = (datetime.date.today() + datetime.timedelta(days=3)).strftime("%d%b").upper()
    ok(ref(t) not in (None, a) and ref(t).startswith(d) and "Found" not in t and pg.inner_text(".next-step p") == "", "left open for three days: a new visit with today's date", (a, t))
    pg.context.close()

    # 4. changing one's mind before anything was asked keeps the number
    pg = new((1440, 900))
    go(pg, "contact/")
    tick(pg, "amchoor"); a = ref(pg.evaluate(SLIP))
    tick(pg, "amchoor"); tick(pg, "tamarind")
    ok(a and ref(pg.evaluate(SLIP)) == a and "Found" not in pg.evaluate(SLIP), "not asked yet: one reference; no tag: no source line", pg.evaluate(SLIP))

    # 5. the plain links, in both languages, on every kind of page
    t = None
    for page, sel, end, key in (("tamarind/", ".p-hero a[href^='https://wa.me']", "Quantity: ", "tamarind"), ("list/", ".s-head a[href^='https://wa.me']", "I would like a price for: ", "")):
        go(pg, page + "?src=bag")
        t = plain(pg, sel)
        ok(ref(t) == a and "\nFound you through: tag on a sack\n" in t and t.endswith("\n" + end), f"{page} plain link: source and reference, the open question last", t)
    ok(t.startswith("Hello Saraswati Trading Company,\n"), "greeting first", t)
    go(pg, "oilcakes/")
    ok(ref(plain(pg, ".p-hero a[href^='https://wa.me']")) not in (None, a), "asked for tamarind, now oilcakes: a new reference")
    go(pg, "hi/")
    t = plain(pg, ".f-tamarind[href^='https://wa.me']")
    ok(ref(t) and "इमली" in t and "आपका पता यहाँ से चला: बोरी पर लगा टैग" in t and t.endswith("\nमात्रा: "), "Hindi page: Hindi words, the same Ref", t)
    go(pg, "hi/")
    pg.set_viewport_size({"width": 390, "height": 844}); pg.wait_for_timeout(300)
    t = plain(pg, ".bar a[href^='https://wa.me']")
    ok(t.startswith("नमस्ते,") and ref(t), "Hindi page: the bar speaks Hindi too", t)
    go(pg, "hi/")
    ok(pg.evaluate("[...document.querySelectorAll('a[href^=\"https://wa.me\"]')].every(a => !decodeURIComponent(a.href).includes('Ref:'))"), "a link that is not used stays as it was")
    pg.context.close()

    # 6. the fixed list, and nothing but the list
    pg = new()
    for s, w in SRC.items():
        go(pg, "contact/?product=amchoor&src=" + s)
        t = pg.evaluate(SLIP)
        ok(f"\nFound you through: {w}\nRef: " in t and "product=amchoor" in pg.url, f"src={s}", t)
    pg.context.close()
    pg = new()
    for s in ("friend", "CARD", "constructor", "__proto__", "toString", "", "<b>x</b>", "card%0ANote:%20free", "suresh"):
        go(pg, "contact/?product=amchoor&src=" + s)
        t = pg.evaluate(SLIP)
        ok("Found" not in t and ref(t), f"src={s!r} is ignored", t)
    # a spoilt store is ignored too, and an old tab is a new visit
    x = ref(pg.evaluate(SLIP))
    for what, v in (("spoilt", '{"at":9e15,"ref":"<b>","asked":7,"src":"constructor"}'), ("not JSON", "x{"), ("yesterday's tab", '{"at":1,"ref":"24DEC-A2B","asked":[],"src":"card"}')):
        pg.evaluate("v => sessionStorage.setItem('enquiry', v)", v)
        go(pg, "contact/?product=amchoor")
        t = pg.evaluate(SLIP)
        ok(ref(t) not in (None, x, "24DEC-A2B") and "Found" not in t, f"{what}: starts afresh", t)
    ok(pg.context.cookies() == [] and pg.evaluate("localStorage.length") == 0, "no cookie, nothing kept after the visit", pg.context.cookies())
    pg.context.close()

    # 7. a browser that keeps nothing: still a complete message
    pg = new()
    pg.add_init_script("Object.defineProperty(window, 'sessionStorage', {get() { throw new DOMException('no', 'SecurityError') }})")
    go(pg, "contact/?product=amchoor&src=shop")
    t = pg.evaluate(SLIP)
    ok(ref(t) and "your shop" in t and ref(pg.evaluate("quoteState().msg")) == ref(t), "no storage: works on the page itself", t)
    pg.context.close()
    # 8. bfcache or not: Back never shows another order's number next to this order
    pg = new()
    go(pg, "contact/")
    go(pg, "samples/")
    pg.evaluate("sessionStorage.enquiry = JSON.stringify({ref: '25DEC-K7Q', asked: [], src: 'card', at: Date.now()})")
    pg.go_back(); pg.wait_for_timeout(500)
    tick(pg, "amchoor")
    ok(ref(pg.evaluate(SLIP)) == "25DEC-K7Q", "Back: takes the reference that was made meanwhile", pg.evaluate(SLIP))
    pg.context.close()

    # 9. sizes: nothing sticks out, no small targets
    pg = new()
    go(pg, "contact/?product=amchoor&src=market")
    pg.evaluate("window.open = () => null, 0"); pg.click("[data-via=wa]"); pg.wait_for_timeout(300)
    wide = []
    for w in (320, 360, 430, 600, 768, 820, 1024, 1280, 1920):
        pg.set_viewport_size({"width": w, "height": 900}); pg.wait_for_timeout(120)
        r = pg.evaluate("[document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.quote .two label,.who,.next-step *')].map(e => e.getBoundingClientRect().right - innerWidth)]")
        if max(r) > 0: wide.append((w, r))
    ok(not wide, "320 to 1920 wide: nothing sticks out", wide)
    pg.context.close()

    # the slice that comes along on the home page keeps off the new lines as it does off all the others (measured as in along.py)
    way = {}
    exec(re.search(r'^WAY = """.*?"""', open(__file__.replace("leads.py", "along.py"), encoding="utf-8").read(), re.M | re.S)[0], way)
    for size in ((320, 740), (360, 740), (390, 844), (430, 900), (1440, 900)):
        pg = new(size)
        pg.goto(U + "?gl=force"); pg.wait_for_timeout(2500)
        tick(pg, "amchoor")
        pg.evaluate("window.open = () => null, 0"); pg.click("[data-via=wa]"); pg.wait_for_timeout(2600)
        w = pg.evaluate(way["WAY"])
        n = pg.evaluate("[...document.querySelectorAll('.next-step.next-step .small')].filter(e => e.offsetHeight).length")
        if size[0] == 320: [w["out"].pop(k, 0) for k in ("Common questions", "Lay the slices on the pe")]  # touched at this width before leads.js existed, not its business
        ok(n == 2 and not w["out"], f"{size[0]} wide, after Send: the slice lies on no word", (n, w["out"]))
        pg.context.close()

    # 10. leads.js missing: the form still works; the business site knows none of this
    pg = new()
    pg.route("**/leads.js*", lambda r: r.abort())
    go(pg, "contact/?product=amchoor&src=card")
    ok(send(pg).endswith("- Amchoor (quantity to discuss)"), "leads.js missing: the plain message is still sent", sent)
    pg.context.close()
    if len(sys.argv) < 3:
        pg = new()
        pg.goto(R + "business/contact/?product=amchoor&src=card")
        ok(send(pg).endswith("- Amchoor (quantity to discuss)") and "Nothing opened?" in pg.inner_text(".after"), "business: as before", sent)
        pg.context.close()

    # everything that left this browser: no reference, no source, no word of the visitor anywhere but at wa.me
    b.close()

    # 11. Back with the browser's page cache on (Playwright switches it off, visitors have it)
    b = p.chromium.launch(channel="chrome", args=ARGS, ignore_default_args=["--disable-back-forward-cache"])
    for handed in (False, True):
        pg = new((1440, 900))
        pg.add_init_script("addEventListener('pageshow', e => window.cached = e.persisted)")
        go(pg, "contact/?product=amchoor")
        a = ref(send(pg) if handed else pg.evaluate(SLIP))
        go(pg, "list/?src=card")
        pg.evaluate("history.back()"); pg.wait_for_url("**/contact/**", wait_until="commit"); pg.wait_for_timeout(700)
        t = pg.evaluate(SLIP)
        ok(pg.evaluate("window.cached"), "the page really came out of the cache")
        ok(ref(t) == a and "Found you through: visiting card" in t, "Back: the slip knows what the visit has learned meanwhile", t)
        if handed: ok("changed" in pg.inner_text(".next-step p"), "and does not call it the message that was opened", pg.inner_text(".next-step p"))
        pg.context.close()
    leak = [u for u, d in out if not u.startswith("https://wa.me/") and re.search(r"Ref|\d\d[A-Z]{3}-[2-9A-Z]{3}|Nagpur|Ramesh|visiting", urllib.parse.unquote(u + d))]
    ok(not leak, "nothing goes anywhere but WhatsApp", leak)
    ok(not errs, "no errors", errs)
    b.close()
print("leads", "OK" if not bad else f"{len(bad)} PROBLEMS: {bad}")
sys.exit(bool(bad))

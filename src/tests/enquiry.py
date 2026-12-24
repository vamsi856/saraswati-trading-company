"""Clicks through the enquiry form, menu, gallery and filter as a visitor would. Usage: enquiry.py <built root> <site>"""
import sys,threading,functools,http.server,urllib.parse
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=sys.argv[1]));threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f"http://127.0.0.1:{srv.server_port}/{sys.argv[2]}/"
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome");c=b.new_context(viewport={"width":390,"height":844});c.set_default_timeout(8000);sent=[]
    c.route("https://wa.me/**",lambda r:(sent.append(urllib.parse.unquote(r.request.url)),r.fulfill(body="ok")))
    pg=c.new_page();pg.goto(U+"contact/?product=tamarind&qty=250")
    assert pg.is_checked("[name=tamarind]") and pg.input_value("[data-p=Tamarind] input[type=number]")=="250","prefill"
    pg.uncheck("[name=tamarind]");pg.click("text=Send on WhatsApp");assert pg.is_visible(".err"),"empty form must explain itself"
    pg.check("[name=amchoor]");pg.fill("[data-p=Amchoor] input[type=number]","2");pg.select_option("[data-p=Amchoor] select","tonne");pg.fill("[name=city]","Nagpur & Pune");pg.click("text=Send on WhatsApp");pg.wait_for_timeout(700)
    assert sent and "Amchoor: 2 tonne" in sent[0] and "Nagpur & Pune" in sent[0],sent
    pg.click(".burger");assert pg.is_visible("#nav");pg.keyboard.press("Escape");assert not pg.is_visible("#nav")
    pg.goto(U+"samples/");pg.click("[data-f=Dark]");assert pg.locator(".lot:visible").count()==3
    pg.locator(".lot button:visible").first.click();assert pg.locator(".zoom[open] img").evaluate("i=>i.decode().then(()=>i.naturalWidth)")>1000;pg.keyboard.press("Escape");assert not pg.locator(".zoom[open]").count()
    b.close();print(sys.argv[2],"visitor flow OK")

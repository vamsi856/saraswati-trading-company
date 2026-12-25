"""Clicks through the enquiry form, menu, gallery and filter as a visitor would. Usage: enquiry.py <built root> <site>"""
import sys,threading,functools,http.server,urllib.parse
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer.request_queue_size = 64  # a busy computer must not refuse a file
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=sys.argv[1]));threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f"http://127.0.0.1:{srv.server_port}/{sys.argv[2]}/"
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",args=["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]);c=b.new_context(viewport={"width":390,"height":844});c.set_default_timeout(8000);sent=[]
    c.route("https://wa.me/**",lambda r:(sent.append(urllib.parse.unquote(r.request.url)),r.fulfill(body="ok")))
    pg=c.new_page();pg.goto(U+"contact/?product=tamarind&qty=250")
    assert pg.is_checked("[name=tamarind]") and pg.input_value("[data-p=Tamarind] input[type=number]")=="250","prefill"
    pg.uncheck("[name=tamarind]");pg.click("text=Send on WhatsApp");assert pg.is_visible(".err"),"empty form must explain itself"
    pg.check("[name=amchoor]");pg.fill("[data-p=Amchoor] input[type=number]","0");pg.click("text=Send on WhatsApp");assert pg.is_visible(".err") and pg.evaluate("document.querySelector('.err').previousElementSibling.dataset.p")=="Amchoor" and not sent,"a bad amount is explained next to its own row"
    pg.fill("[data-p=Amchoor] input[type=number]","2.5");assert not pg.is_visible(".err"),"error goes when it is fixed"
    pg.select_option("[data-p=Amchoor] select","tonne");pg.fill("[name=city]","Nagpur & Pune");pg.click("text=Send on WhatsApp");pg.wait_for_timeout(700)
    assert sent and "Amchoor: 2.5 tonne" in sent[0] and "Nagpur & Pune" in sent[0],sent
    pg.evaluate("document.activeElement.blur();scrollTo({top:0,behavior:'instant'})");pg.wait_for_function("document.querySelector('.top').getBoundingClientRect().top===0")  # the bar steps aside for the scale strip and must come back above the form
    pg.click(".burger");assert pg.is_visible("#nav");pg.keyboard.press("Escape");assert not pg.is_visible("#nav")
    pg.goto(U+"samples/");pg.click("[data-f=Dark]");pg.wait_for_function("[...document.querySelectorAll('.lot')].filter(e=>e.offsetParent).length<8");pg.wait_for_timeout(700);assert pg.locator(".lot:visible").count()==3
    pg.locator(".lot button:visible").first.click();assert pg.locator(".zoom[open] img").evaluate("i=>i.decode().then(()=>i.naturalWidth)")>1000;pg.keyboard.press("Escape");assert not pg.locator(".zoom[open]").count()
    if sys.argv[2]=="premium":  # every form drawn on a product page must arrive in the order note
        for k,names in(("tamarind",["With seed","Without seed"]),("oilcakes",["Whole cake","Broken pieces","Meal"])):
            for i,n in enumerate(names): pg.goto(U+k+"/");pg.locator(".forms a").nth(i).click();pg.wait_for_url("**/contact/**");pg.wait_for_function("n=>document.querySelector('[name=note]').value===n",arg=n);assert pg.is_checked(f"[name={k}]"),k
    if sys.argv[2]=="premium":  # the scale: press the pan, read the slip, send exactly that
        N="[data-p=Amchoor] input[type=number]";sent.clear();[x.close() for x in c.pages if x is not pg];pg.bring_to_front();pg.goto(U);pg.check("[name=amchoor]");pg.wait_for_timeout(900);k=pg.locator(".scale-pan").bounding_box();pg.mouse.move(k["x"]+k["width"]/2,k["y"]+k["height"]/2)
        for want in ("10","20","30"): pg.mouse.down();pg.mouse.up();assert pg.input_value(N)==want,(pg.input_value(N),want)
        for n,(a,z) in {"90":("100","150"),"1000":("1500","2000")}.items():
            pg.fill(N,n);pg.focus(".scale-pan")
            for want in (a,z): pg.keyboard.press("Enter");assert pg.input_value(N)==want,(pg.input_value(N),want)
        pg.wait_for_timeout(1800);n,R=pg.evaluate("(({n,R})=>[n,R])(document.querySelector('#scale-box').scaleState)");assert R==10000 and abs(n-.2)<.002,(n,R)
        pg.evaluate("addToQuote('amchoor','Pale slices')");pg.fill("[name=city]","Nagpur");slip=pg.inner_text("#slip pre");pg.click("text=Send on WhatsApp");pg.wait_for_timeout(700)
        assert sent and sent[0].split("text=")[1]==slip and "Amchoor: 2000 kg" in slip and "Pale slices" in slip,(sent,slip)
        pg.evaluate("addToQuote('tamarind','With seed')");pg.uncheck("[name=tamarind]");assert "With seed" not in pg.input_value("[name=note]") and "Pale slices" in pg.input_value("[name=note]"),"an unticked product takes its line along"
        pg.set_viewport_size({"width":1440,"height":810});pg.goto(U+"?gl=force");pg.wait_for_timeout(1500);pg.evaluate("document.querySelector('#tamarind').scrollIntoView()");pg.wait_for_timeout(4000);hash_="(()=>{const c=document.querySelector('.pull canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let s=0;for(let i=0;i<d.length;i+=97)s=(s*31+d[i])|0;return s})()"
        before=pg.evaluate(hash_);b_=pg.locator(".pull .acts button");
        if b_.count(): b_.click();pg.wait_for_timeout(700);assert pg.evaluate(hash_)!=before,"the Pull button moves the pod"
        else: print("Pull button not shown here (still page), not tested")
        pg.set_viewport_size({"width":390,"height":844})
        pg.goto(U+"samples/");pg.locator(".lot button").first.click();pg.click("text=Ask about this one");pg.wait_for_url("**/contact/**");assert pg.input_value("[name=note]")=="Light brown slices"
        # phone: the empty scale scrolls away; loaded, it becomes the strip on the way down, the full scale on the way up, and the bar comes back
        m=b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True).new_page();m.set_default_timeout(8000)
        for page in ("","contact/"):
            m.goto(U+page);m.wait_for_timeout(900);m.evaluate("scrollTo(0,0)");Y=m.evaluate("document.querySelector('#scale-box').getBoundingClientRect().top+scrollY")
            at=lambda y:(m.evaluate("y=>scrollTo({top:y,behavior:'instant'})",y),m.wait_for_timeout(350),m.evaluate("[document.querySelector('#scale-box').classList.contains('strip'),document.documentElement.classList.contains('weighing'),Math.round(document.querySelector('.scale-total').getBoundingClientRect().bottom),Math.round(document.querySelector('.top').getBoundingClientRect().top)]"))[2]
            assert at(Y+450)[0]==False and at(Y+450)[2]<0,("an empty scale leaves",page,at(Y+450))
            at(Y-60);m.check("[name=amchoor]");m.fill("[data-p=Amchoor] input[type=number]","750");m.evaluate("document.activeElement.blur()")
            r=at(Y+500);assert r[0] and r[1] and 100<r[2]<140,("strip on the way down",page,r)
            r=at(Y-60);assert not r[0] and not r[1],("full scale on the way up",page,r)
            at(Y+500);r=at(0);assert not r[1] and r[3]==0,("the bar is back at the top",page,r)
            m.evaluate("document.querySelector('[name=amchoor]').click()")
    b.close();print(sys.argv[2],"visitor flow OK")

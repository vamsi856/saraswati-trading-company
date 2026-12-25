"""Photographs the live drawings to make the still pictures shown without a script or with reduced motion.
Run after goods_art.py and build.py: python src/goods_stills.py <built root> [cake]   ->  media/gl/ pod-seed, pod-clean, pieces, pieces-full
With "cake" only pieces-full is made: the broken cake with room around it, for the product page."""
import sys,os,io,threading,functools,http.server
from playwright.sync_api import sync_playwright
from PIL import Image
GL=os.path.dirname(os.path.abspath(__file__))+"/media/gl/"
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=sys.argv[1]));srv.daemon_threads=True;threading.Thread(target=srv.serve_forever,daemon=True).start()
CSS="html,body,.stage,.pull,.break,.ground{background:none!important}.pull::before,.words,.top,.heap,.bar{visibility:hidden!important}.carry{display:none!important}.words *{visibility:hidden!important}"
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",args=["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]);pg=b.new_page(viewport={"width":1440,"height":900},device_scale_factor=1.5)
    pg.goto(f"http://127.0.0.1:{srv.server_port}/premium/");pg.wait_for_timeout(500)
    def shot(sel,name,out,grow=0,q=82):
        r=pg.evaluate(f"(()=>{{const r=document.querySelector('{sel}').getBoundingClientRect();return [r.left,r.top,r.width,r.height]}})()");g=r[2]*grow
        im=Image.open(io.BytesIO(pg.screenshot(type="png",omit_background=True,clip={"x":r[0]-g,"y":r[1]-g,"width":r[2]+2*g,"height":r[3]+2*g}))).resize(out,Image.LANCZOS);im.save(GL+name+".webp",quality=q,alpha_quality=90,method=6);print(name,im.size,os.path.getsize(GL+name+".webp")//1024,"KB")
    only=len(sys.argv)>2
    if only: pg.add_style_tag(content=CSS)
    else:
     pg.evaluate("document.querySelector('#tamarind').scrollIntoView({block:'center'})");pg.wait_for_timeout(3200);pg.add_style_tag(content=CSS);pg.wait_for_timeout(200)
     shot("#pod-box","pod-seed",(1300,912),.12);pg.evaluate("document.querySelector('[value=\"Without seed\"]').click()");pg.wait_for_timeout(2600);shot("#pod-box","pod-clean",(1300,912),.12)
    pg.evaluate("document.querySelector('#oilcakes').scrollIntoView({block:'center'})");pg.wait_for_timeout(1800)
    pg.evaluate("(()=>{const b=document.querySelector('#cake-box'),r=b.getBoundingClientRect();b.dispatchEvent(new PointerEvent('pointerdown',{button:0,pointerId:1,clientX:r.left+r.width*.6,clientY:r.top+r.height*.4}))})()");pg.wait_for_timeout(2600)
    if not only: shot("#cake-box","pieces",(900,900))
    shot("#cake-box","pieces-full",(900,900),.075);b.close()

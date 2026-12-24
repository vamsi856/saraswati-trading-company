"""Films the premium home on the real graphics card: contact sheets while scrolling, plus frame timing.
Usage: film.py <built root> <out folder> [desktop|phone|both] [from svh] [to svh] [frames]   Keep runs under a minute."""
import sys,os,io,threading,functools,http.server
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
from PIL import Image
root,out=sys.argv[1:3];who=(sys.argv[3:4] or ["both"])[0];A,Z,N=[float(x) for x in (sys.argv[4:7]+["0","-1","20"][len(sys.argv[4:7]):])]
os.makedirs(out,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
class Srv(http.server.ThreadingHTTPServer):
    def handle_error(s,*a): pass
srv=Srv(("127.0.0.1",0),functools.partial(H,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
def go(n):
    w,h,kw=(1440,810,{}) if n=="desktop" else (390,844,{"is_mobile":True,"has_touch":True,"device_scale_factor":2})
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",args=["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]);pg=b.new_page(viewport={"width":w,"height":h},**kw);er=[]
        pg.on("pageerror",lambda e:er.append(str(e)[:300]));pg.on("console",lambda m:m.type in("error","warning") and er.append(m.text[:300]))
        pg.goto(f"http://127.0.0.1:{srv.server_port}/premium/?gl=force");pg.wait_for_timeout(3500)
        top=pg.evaluate("document.documentElement.scrollHeight/innerHeight*100-100");z=top if Z<0 else Z;fr=[]
        pg.evaluate("()=>{window.__f=[];let l=performance.now();(function g(t){__f.push(t-l);l=t;requestAnimationFrame(g)})(l)}")
        for i in range(int(N)):
            pg.evaluate(f"scrollTo(0,{(A+(z-A)*i/max(1,N-1))/100}*innerHeight)");pg.wait_for_timeout(650)
            fr.append(Image.open(io.BytesIO(pg.screenshot(type="jpeg",quality=70))).convert("RGB"))
        f=sorted(pg.evaluate("__f.slice(5)"));c=4 if n=="desktop" else 8;tw=480 if n=="desktop" else 235;th=int(h*tw/w)
        sh=Image.new("RGB",(c*(tw+6),((len(fr)-1)//c+1)*(th+6)),"red")
        for i,im in enumerate(fr): sh.paste(im.resize((tw,th)),((i%c)*(tw+6),(i//c)*(th+6)))
        sh.save(f"{out}/film-{n}.jpg",quality=80);b.close()
        print(n,"height",round(top),"svh; frame ms median",round(f[len(f)//2],1),"p95",round(f[int(len(f)*.95)],1),"(screenshots included);","errors:",list(dict.fromkeys(er)) or "none")
with ThreadPoolExecutor(2) as ex: list(ex.map(go,["desktop","phone"] if who=="both" else [who]))

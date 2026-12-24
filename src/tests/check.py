"""Checks a built site in Chrome. Usage: check.py <built root> <shots folder> [sites...]. Widths run in parallel threads."""
import faulthandler,sys,os,json,threading,functools,http.server,socketserver,re
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
root,shots=sys.argv[1:3];sites=sys.argv[3:] or ["basic","business","premium"];os.makedirs(shots,exist_ok=True)
PRE="saraswati-trading-company"
MODE=os.environ.get("MODE","still")  # still (software graphics, so the fallback page), live (real graphics card), reduced
ARGS=["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"] if MODE=="live" else ["--use-angle=swiftshader","--enable-unsafe-swiftshader"]
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p): return super().translate_path(re.sub(f"^/{PRE}","",p) or "/")
    def log_message(s,*a): pass
class Srv(socketserver.ThreadingMixIn,http.server.HTTPServer):
    daemon_threads=True;request_queue_size=64
    def handle_error(s,*a): pass
faulthandler.dump_traceback_later(100,exit=True)  # never hang: report where it stopped instead
srv=Srv(("127.0.0.1",0),functools.partial(H,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f"http://127.0.0.1:{srv.server_port}/{PRE}/"
pages=[os.path.relpath(a,root).replace("\\","/")+"/" for s in sites for a,_,f in os.walk(f"{root}/{s}") if "index.html" in f]
JS='''()=>{const W=innerWidth,o=[];
 if(document.documentElement.scrollWidth>W+1)o.push('page wider than screen by '+(document.documentElement.scrollWidth-W));
 if(document.querySelectorAll('h1').length!==1)o.push('h1 count '+document.querySelectorAll('h1').length);
 document.querySelectorAll('h1,h2,h3').forEach(h=>{const r=document.createRange();r.selectNodeContents(h);const t=new Set([...r.getClientRects()].map(x=>Math.round(x.top/8)));if(t.size>2)o.push(t.size+' lines: '+h.textContent.slice(0,50));});
 document.querySelectorAll('h1,h2,h3,p,a,button,label,dd,li').forEach(x=>{const r=x.getBoundingClientRect(),c=getComputedStyle(x);if(r.width>1&&c.visibility!=='hidden'&&(r.right>W+2||r.left<-2)&&!x.closest('.sign,canvas,.skip,.flower-scene,[data-bleed]'))o.push('off screen: '+(x.textContent||x.className).trim().slice(0,40))});
 document.querySelectorAll('img').forEach(i=>{if(!i.hasAttribute('alt'))o.push('no alt '+i.src);if(i.complete&&!i.naturalWidth&&i.getAttribute('src'))o.push('broken '+i.src)});
 document.querySelectorAll('button,a').forEach(x=>{if(!(x.textContent.trim()||x.getAttribute('aria-label')))o.push('unnamed control '+x.outerHTML.slice(0,60));const r=x.getBoundingClientRect();if(x.matches('.btn,button')&&r.width&&r.height<44)o.push('small target '+x.textContent.slice(0,30)+' '+Math.round(r.height))});
 for(const [n,s] of [['title','title'],['description','meta[name=description]'],['canonical','link[rel=canonical]'],['og','meta[property="og:image"]'],['jsonld','script[type="application/ld+json"]']])if(!document.querySelector(s))o.push('missing '+n);
 try{JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)}catch(e){o.push('bad jsonld')}
 const tl=document.title.length,dl=(document.querySelector('meta[name=description]')?.content||'').length;if(tl>70)o.push('title '+tl);if(dl>165)o.push('description '+dl);
 return o}'''
LINKS=set();bad=[]
def run(cfg):
    n,w,h,kw=cfg;out=[]
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",args=ARGS);c=b.new_context(viewport={"width":w,"height":h},reduced_motion="reduce" if MODE=="reduced" else "no-preference",**kw);c.set_default_timeout(20000)
        for u in pages:
            pg=c.new_page();errs=[]
            pg.on("pageerror",lambda e:errs.append("js: "+str(e)[:160]));pg.on("console",lambda m:m.type=="error" and errs.append("console: "+m.text[:160]));pg.on("response",lambda r:r.status>=400 and errs.append(f"{r.status} {r.url}"))
            pg.goto(U+u+("?gl=force" if MODE=="live" else ""),wait_until="load");pg.wait_for_timeout(400)
            H_=pg.evaluate("document.documentElement.scrollHeight");y=0
            while y<H_ and y<30000: pg.evaluate(f"scrollTo(0,{y})");pg.wait_for_timeout(60);y+=int(h*.8)
            pg.wait_for_timeout(500);o=pg.evaluate(JS)+errs
            if o: out.append(f"[{n}] {u}: "+" | ".join(dict.fromkeys(o)))
            for l in pg.eval_on_selector_all("a[href],link[href],script[src],img[src],source[src]","e=>e.map(x=>x.href||x.src)"): LINKS.add(l.split("#")[0].split("?")[0])
            if n!="tablet":
                pg.evaluate("scrollTo(0,0)");pg.wait_for_timeout(500);pg.screenshot(path=f"{shots}/{n}-{u.strip('/').replace('/','-')}.jpg",type="jpeg",quality=62,full_page=True)
            pg.close()
        b.close()
    return out
V=[("desktop",1440,900,{}),("tablet",820,1180,{}),("phone",390,844,{"is_mobile":True,"has_touch":True,"device_scale_factor":1})]
with ThreadPoolExecutor(3) as ex: res=[x for r in ex.map(run,V) for x in r]
def first_paint():
    """home pages on a slow line (4 Mbit/s): words must show early and nothing may jump"""
    out=[]
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",args=ARGS)
        for s in sites:
            c=b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,reduced_motion="reduce" if MODE=="reduced" else "no-preference");pg=c.new_page();d=c.new_cdp_session(pg);d.send("Network.enable")
            d.send("Network.emulateNetworkConditions",{"offline":False,"downloadThroughput":5e5,"uploadThroughput":5e5,"latency":80})
            pg.add_init_script("window.__s=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__s+=e.value}).observe({type:'layout-shift',buffered:true})")
            pg.goto(U+s+"/"+("?gl=force" if MODE=="live" else ""),wait_until="load");pg.wait_for_timeout(2500);v,t=pg.evaluate("[__s,performance.getEntriesByName('first-contentful-paint')[0]?.startTime||99999]");print(f"{s} home at 4 Mbit/s: first words {t:.0f} ms, layout shift {v:.3f}")
            if v>.1 or t>2500: out.append(f"[slow line] {s}: first words {t:.0f} ms, layout shift {v:.3f}")
            c.close()
        b.close()
    return out
res+=first_paint()
import urllib.request
for l in sorted(LINKS):
    if l.startswith(U):
        try: urllib.request.urlopen(l,timeout=10).close()
        except Exception as e: bad.append(f"broken link {l} {e}")
print("\n".join(res+bad) or "ALL CLEAN");print(len(pages),"pages x 3 widths,",len(LINKS),"links")
sys.exit(bool(res or bad))

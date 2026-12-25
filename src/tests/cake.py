"""The oilcake scene of the premium home page, with real wheel and finger scrolling (jumps hide faults). Usage: cake.py <built root> <shots> <width> <height>"""
import sys,os,threading,functools,http.server
from playwright.sync_api import sync_playwright
root,out,w,h=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);os.makedirs(out,exist_ok=True);touch=w<1000
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer.request_queue_size = 64  # a busy computer must not refuse a file
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start();bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",args=["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"])
    pg=b.new_context(viewport={"width":w,"height":h},is_mobile=touch,has_touch=touch).new_page();pg.on("pageerror",lambda e:bad.append(str(e)[:200]));J=pg.evaluate;cdp=pg.context.new_cdp_session(pg)
    pg.add_init_script("window.__g=[];addEventListener('goods',e=>__g.push(e.detail.choice))")
    Q="(()=>{const r=document.querySelector('#cake-box').getBoundingClientRect();return (r.top+r.height/2)/innerHeight})()"
    form=lambda:J("[...document.querySelectorAll('#oilcakes [name=form]')].find(r=>r.checked).value")
    def go(q,x=None):                   # real scrolling to where the cake's middle is at q screen heights
        for _ in range(60):
            d=(J(Q)-q)*h
            if abs(d)<10: break
            d=max(-h*.5,min(h*.5,d))
            if touch:                   # finger down, moves, stops, up: plain touch events (Chrome's own scroll simulation crashed the tab)
                X=x or w-6;d=d+(16 if d>0 else -16);Y=h/2+d/2;send=lambda t,y:cdp.send("Input.dispatchTouchEvent",{"type":t,"touchPoints":[{"x":X,"y":y}] if t!="touchEnd" else []});send("touchStart",Y)
                for i in range(1,9): send("touchMove",Y-d*i/8);pg.wait_for_timeout(12)
                pg.wait_for_timeout(90);send("touchEnd",0)
            else: pg.mouse.move(w-6,h/2);pg.mouse.wheel(0,d);pg.wait_for_timeout(60)
        pg.wait_for_timeout(150)
    def load(): 
        pg.goto(f"http://127.0.0.1:{srv.server_port}/premium/?gl=force");pg.wait_for_timeout(1500);J("(()=>{const r=document.querySelector('#cake-box').getBoundingClientRect();scrollTo({top:r.top+scrollY+r.height/2-innerHeight*1.7,behavior:'instant'})})()");pg.wait_for_timeout(700);go(.8);pg.wait_for_timeout(900)  # let it land first
    def want(name,v,wait=1500):
        pg.wait_for_timeout(wait);f=form();print(f"  {'ok ' if f==v else 'BAD'} {name}: {f}");pg.screenshot(path=f"{out}/{w}-{name.replace(' ','-')}.jpg",type="jpeg")
        if f!=v: bad.append(f"{name}: {f}, wanted {v}")
    mid=lambda:J("(()=>{const r=document.querySelector('#cake-box').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    tap=lambda x,y:pg.touchscreen.tap(x,y) if touch else pg.mouse.click(x,y)
    pick=lambda v:J(f"document.querySelector('#oilcakes [name=form][value={v}]').click()")
    load();go(.8);want("1 whole on arrival","Cake",700);go(.54);want("2 cracks held","Cake",500);go(1.9);go(.54);want("3 cracks again after going back up","Cake",500);go(.38);want("4 breaks","Pieces",700);go(0);want("5 meal","Meal",900)
    go(-.95);want("6 whole again below","Cake",200);go(.3);want("7 breaks coming up","Pieces",900);go(1.9);want("8 whole again above","Cake",200);go(.38);want("9 breaks a second time","Pieces",900)
    load();go(.7);go(.38,w/2);want("10 a scroll on the cake is no tap","Pieces",700);go(0,w/2);want("11 so it still turns to meal","Meal",900);bad+=["a scroll sent a choice"] if J("__g.length") else []
    load();go(.54);tap(*mid());want("12 tap on held cracks","Pieces",1200);go(0);want("13 visitor keeps it","Pieces",900);bad+=[] if J("__g.join()")=="Pieces" else ["tap choice "+J("__g.join()")]
    load();go(.38);want("14 broken by scroll","Pieces",700);pick("Pieces");go(0);want("15 pressing the chosen one keeps it","Pieces",900);go(.5);pick("Cake");want("16 a new cake","Cake");bad+=[] if J("__g.join()")=="Pieces,Cake" else ["choices "+J("__g.join()")]
    load();go(.54);pick("Cake");want("17 whole cake asked while cracked","Cake");go(.3);want("18 stays whole","Cake",900)
    load();go(.54);pg.set_viewport_size({"width":w-40,"height":h});pg.wait_for_timeout(500);want("19 same cracks after resize","Cake",300)
    if touch: go(.4);want("20 rotate","Pieces",900);pg.set_viewport_size({"width":h,"height":w});pg.wait_for_timeout(700);pg.set_viewport_size({"width":w,"height":h});pg.wait_for_timeout(500);go(1.9);go(.38);want("21 breaks after rotating","Pieces",900)
    load();go(.38);pg.wait_for_timeout(900);go(.04);pick("Pieces");want("22 pieces asked while it crumbles","Pieces",3500);bad+=[] if J("__g.join()")=="Pieces" else ["choices while crumbling "+J("__g.join()")]
    load();J("document.querySelector('#oilcakes [name=form]').blur()");go(.38);pg.wait_for_timeout(700);go(0);pg.wait_for_timeout(900);go(-1.3)   # come back in one jump: the first picture must be the whole cake, not old meal
    a=J("""new Promise(ok=>{const c=document.querySelector('#cake'),x=()=>{const g=c.getContext('2d'),n=c.width;let t='';for(let i=1;i<9;i++)t+=[...g.getImageData(n*(.2+i*.066)|0,n*.5|0,1,1).data].join()+' ';return t};const r=document.querySelector('#cake-box').getBoundingClientRect();const first=x();scrollTo({top:r.top+scrollY+r.height/2+innerHeight*.02,behavior:'instant'});requestAnimationFrame(()=>requestAnimationFrame(()=>ok([first,x()])))})""")
    print("  ","ok " if a[0]==a[1] else "BAD","23 no flash of the old picture");bad+=[] if a[0]==a[1] else ["old picture flashes on return"]
    load();go(.3);pick("Meal");pg.wait_for_timeout(1800);pg.goto(f"http://127.0.0.1:{srv.server_port}/premium/oilcakes/");pg.wait_for_timeout(400);pg.go_back();pg.wait_for_timeout(2500);go(1.9);go(.38);want("24 own choice kept after Back","Meal",1200)
    b.close()
print(w,h,"FAILED "+" | ".join(bad) if bad else "cake OK")

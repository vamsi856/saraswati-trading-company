"""Icons, share images and the PDF catalogue, rendered with the installed Chrome into media/made/. Run: python src/made.py, then build.py"""
import os,sys,base64,io
from PIL import Image
from playwright.sync_api import sync_playwright
from content import *
from art import flower,petals,ART
H=os.path.dirname(os.path.abspath(__file__));M=H+"/media/made"
def data(k,bg="#ffffff",w=900):
    # flattened JPEGs: Chrome stores transparent images uncompressed, which made the catalogue 12 MB
    im=Image.open(f"{H}/media/img/{k}.webp").convert("RGBA");im.thumbnail((w,w));o=Image.new("RGB",im.size,bg);o.paste(im,(0,0),im);b=io.BytesIO();o.save(b,"JPEG",quality=84);return "data:image/jpeg;base64,"+base64.b64encode(b.getvalue()).decode()
FONT='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jost:wght@400;500;700&display=block">'
CSS='*{box-sizing:border-box;margin:0}body{font-family:Jost,Futura,"Century Gothic",sans-serif;color:#14160D}'
LOOK={"basic":("#FBC20F","golden"),"business":("#90A954","light"),"premium":("#FBC20F","red")}
def og(bg,k): return f'<html><head>{FONT}<style>{CSS}body{{width:1200px;height:630px;background:{bg};overflow:hidden;position:relative}}h1{{font-size:104px;line-height:.95;letter-spacing:-.045em}}.t{{position:absolute;left:64px;top:60px}}.t p{{font-size:36px;margin-top:26px}}img{{position:absolute;right:-60px;bottom:-50px;width:760px}}.f{{position:absolute;right:56px;top:52px;width:120px}}</style></head><body><img src="{data(k+"-900",bg)}">{flower("f","#fff" if bg!="#90A954" else "#FBC20F")}<div class="t"><h1>Saraswati<br>Trading Company</h1><p>Amchoor, tamarind and oilcakes. Raipur.</p></div></body></html>'
def pdf():
    S="".join(f'<figure><img src="{data(k+"-900",w=560)}"><b>{n}</b><span>{d}</span></figure>' for k,n,d,t in SAMPLES)
    pr="".join(f'<section class="pg pr" style="background:{c}"><h2>{p["name"]}</h2><div class="a">{ART.get(p["key"]) or "<img src="+chr(34)+data("light-900","#FBC20F")+chr(34)+">"}</div><div class="c"><div>{"".join(f"<p>{x}</p>" for x in p["about"])}</div><div><h3>Tell us</h3><ul>{"".join(f"<li>{x}</li>" for x in p["ask"])}</ul></div></div></section>' for p,c in zip(PRODUCTS,("#FBC20F","#E7D3B4","#90A954")))
    return f'''<html lang="en"><head><title>Saraswati Trading Company catalogue</title>{FONT}<style>{CSS}@page{{size:A4;margin:0}}.pg{{width:210mm;height:297mm;padding:18mm;break-after:page;overflow:hidden;position:relative;-webkit-print-color-adjust:exact}}h1{{font-size:62pt;line-height:.95;letter-spacing:-.04em}}h2{{font-size:52pt;line-height:1;letter-spacing:-.04em}}h3{{font-size:17pt;margin-bottom:3mm}}p,li{{font-size:13pt;line-height:1.45;margin-bottom:3mm}}ul{{padding-left:5mm}}.cv img{{position:absolute;width:250mm;left:-10mm;bottom:-8mm}}.cv svg{{width:34mm;margin-bottom:14mm}}.pr .a{{height:125mm;display:flex;align-items:center;justify-content:center;margin:8mm 0}}.pr .a>*{{max-width:100%;max-height:100%}}.c{{display:grid;grid-template-columns:1.2fr 1fr;gap:12mm}}.g{{display:grid;grid-template-columns:1fr 1fr;gap:7mm 10mm;margin-top:8mm}}.g img{{width:100%;height:32mm;object-fit:contain}}.g b,.g span{{display:block;font-size:12pt}}.g b{{font-size:14pt;margin-top:2mm}}.en{{background:#14160D;color:#fff;display:flex;flex-direction:column}}.en svg{{width:70mm;margin-bottom:auto}}.en p{{font-size:20pt}}.en:last-child{{break-after:auto}}</style></head><body>
<section class="pg cv" style="background:#FBC20F">{flower("","#fff")}<h1>Saraswati Trading Company</h1><p style="font-size:20pt;margin-top:8mm">Amchoor, tamarind and oilcakes from Raipur, Chhattisgarh</p><img src="{data("golden-1500","#FBC20F",1300)}"></section>{pr}
<section class="pg"><h2>Amchoor samples</h2><div class="g">{S}</div><p style="margin-top:6mm">Names describe the photo. Ask for a photo of the lot in stock today.</p></section>
<section class="pg en">{flower()}<h2 style="margin-bottom:12mm">Ask for a price</h2><p>{CO["person"]}</p><p>{CO["phone"]}</p><p>{CO["email"]}</p><p>{CO["street"]}, {CO["city"]}, {CO["state"]}</p></section></body></html>'''
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome");pg=b.new_page()
    for s,(bg,k) in LOOK.items():
        os.makedirs(f"{M}/{s}",exist_ok=True)
        pg.set_viewport_size({"width":1200,"height":630});pg.set_content(og(bg,k),wait_until="networkidle");pg.evaluate("document.fonts.ready");pg.screenshot(path=f"{M}/{s}/og.jpg",type="jpeg",quality=82)
        for n in(180,512):
            pg.set_viewport_size({"width":n,"height":n});pg.set_content(f'<style>body{{margin:0;background:#fff}}svg{{display:block}}</style><svg width="{n}" height="{n}" viewBox="-125 -125 250 250" fill="#FBC20F">{petals()}</svg>');pg.screenshot(path=f"{M}/{s}/icon-{n}.png")
    pg.set_content(pdf(),wait_until="networkidle");pg.evaluate("document.fonts.ready")
    for s in("business","premium"): pg.pdf(path=f"{M}/{s}/catalogue.pdf",prefer_css_page_size=True,print_background=True)
    b.close()
for s in LOOK: print(s,{f:os.path.getsize(f"{M}/{s}/{f}")//1024 for f in os.listdir(f"{M}/{s}")})

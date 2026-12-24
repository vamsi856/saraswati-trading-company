import sys
B=sys.modules.get("__main__") if hasattr(sys.modules.get("__main__"),"page") else __import__("build")
from content import *
from art import flower,petals,ART,MAJ
TITLE="Amchoor, tamarind and oilcakes in Raipur | Saraswati Trading Company"
DESC="Saraswati Trading Company, Raipur, trades amchoor, tamarind and oilcakes. See photos of real samples, then call or WhatsApp +91 89591 90161 for a price."
def basic():
    p=B.pic; am,ta,oi=PRODUCTS
    B.page("basic","",TITLE,DESC,f'''<section class="hero"><div><h1>Amchoor, tamarind and oilcakes</h1><p class="lead">Forest produce traded from Raipur, Chhattisgarh. Ask {CO["person"]} for today's price.</p><div class="acts"><a class="btn" href="{B.HELLO}" rel="noopener">WhatsApp for a price</a><a class="btn alt" href="tel:{CO["tel"]}">{CO["phone"]}</a></div></div>{p("","golden","Pile of golden brown dried mango slices","(max-width:800px) 100vw, 58vw","pile",True)}</section>
<section id="products" class="prods"><h2>What we trade</h2>
<article class="wide"><div class="ph">{p("","close-tan","Close view of tan amchoor slices","(max-width:800px) 100vw, 60vw")}</div><div><h3>Amchoor</h3><p>{am["about"][0]}</p><p>{am["about"][1]}</p></div></article>
<article class="half f-tamarind"><h3>Tamarind</h3><p>{ta["about"][0]}</p>{ART["tamarind"]}</article>
<article class="half f-oilcakes"><h3>Oilcakes</h3><p>{oi["about"][0]}</p>{ART["oilcakes"]}</article></section>
<section id="samples" class="sec"><h2>Amchoor samples</h2><p class="lead">Colour and cut change from lot to lot. These are photos of real piles.</p><div class="lots four">{B.lots("")}</div></section>
<section class="buy"><h2>How to buy</h2>{B.steps()}</section>
<section id="contact" class="contact"><div><h2>Talk to {CO["person"]}</h2><p class="lead">Send the product, quantity and delivery city. We reply with a price.</p><div class="acts"><a class="btn" href="{B.HELLO}" rel="noopener">Open WhatsApp</a><a class="btn alt" href="{MAP}" rel="noopener">Find us on the map</a></div></div>{B.contact_lines()}</section>''',"home")
def business(js):
    p=B.pic; opts="".join(f'<option value="{x["key"]}">{x["name"]}</option>' for x in PRODUCTS)
    B.page("business","",TITLE,DESC,f'''<section class="hero"><div class="h-txt"><h1>Buy forest produce from Raipur</h1><p class="lead">Amchoor, tamarind and oilcakes from Saraswati Trading Company, for traders, spice makers and feed buyers.</p>
<form class="quick" action="contact/" method="get"><label>Product<select name="product">{opts}</select></label><label>Quantity in kg<input name="qty" type="number" min="1" max="100000" inputmode="numeric" placeholder="500"></label><button class="btn">Get a price</button></form></div>
<div class="h-pic">{p("","close-tan","Close view of tan amchoor slices","(max-width:900px) 100vw, 52vw","",True)}</div></section>
<section class="range"><h2>Three products, one phone number</h2><div>
<a class="f-amchoor" href="amchoor/"><h3>Amchoor</h3><p>{PRODUCTS[0]["line"]}</p>{p("","light","Pile of light brown amchoor","(max-width:900px) 92vw, 46vw")}</a>
<a class="f-tamarind" href="tamarind/"><h3>Tamarind</h3><p>{PRODUCTS[1]["line"]}</p>{ART["tamarind"]}</a>
<a class="f-oilcakes" href="oilcakes/"><h3>Oilcakes</h3><p>{PRODUCTS[2]["line"]}</p>{ART["oilcakes"]}</a></div></section>
<section class="watch">{B.vid("","v1","Camera moving over golden brown amchoor slices")}<div><h2>Look before you order</h2><p class="lead">Colour and cut decide what amchoor is worth. We photograph and film our samples so you can judge from your desk.</p><div class="acts"><a class="btn" href="samples/">See the samples</a><a class="btn alt" href="catalogue.pdf">Catalogue (PDF)</a></div></div></section>
<section class="sec"><h2>Four of our amchoor samples</h2><div class="lots four">{B.lots("",[SAMPLES[i] for i in (3,1,4,7)])}</div></section>
<section class="buy"><h2>How to buy</h2>{B.steps()}</section>
<section class="sec split"><h2>Common questions</h2>{B.faqs()}</section>
<section class="contact"><div><h2>Talk to {CO["person"]}</h2><p class="lead">Call, or send your list and get a price back.</p><div class="acts"><a class="btn" href="contact/">Write an enquiry</a><a class="btn alt" href="{B.HELLO}" rel="noopener">Open WhatsApp</a></div></div>{B.contact_lines()}</section>''',"home",js=js,faq=True,alt=True)
def premium(js):
    p=B.pic
    thumbs="".join(f'<button type="button" role="tab" id="t-{k}" aria-controls="table" aria-selected="{str(i==0).lower()}" tabindex="{0 if i==0 else -1}" data-k="{k}" data-n="{n}" data-d="{d}"><img src="img/{k}-480.webp" alt="" loading="lazy" width="120" height="84"><span>{n}</span></button>' for i,(k,n,d,t) in enumerate(SAMPLES))
    n=9; MANGO="M96 210C60 120 130 40 250 34C390 26 520 90 566 190C590 250 556 330 470 362C360 402 150 372 96 210Z"
    strips="".join(f'<g class="strip" data-i="{i}"><g clip-path="url(#s{i})"><path class="flesh" d="{MANGO}"/><path class="skin" d="{MANGO}"/><path class="rib" d="M{110+i*52} 70q-14 130 6 270M{128+i*52} 60q-10 150 4 290"/></g></g>' for i in range(n))
    clips="".join(f'<clipPath id="s{i}"><rect x="{76+i*56}" y="0" width="56.5" height="420"/></clipPath>' for i in range(n))
    dry="".join(f"<li>{x}</li>" for x in ["Picked green","Sliced thin","Dried in the sun","Packed for you"])
    B.page("premium","",TITLE,DESC,f'''<section class="flower-scene" id="top"><div class="stick"><canvas id="gl" aria-hidden="true"></canvas><div class="gl-fallback" aria-hidden="true">{p("","golden","","60vw","")}</div>
<div class="hero-txt"><h1>Forest produce from Raipur</h1><p class="lead">Saraswati Trading Company trades amchoor, tamarind and oilcakes.</p><div class="acts"><a class="btn" href="#quote-sec">Get a price</a><a class="btn alt" href="#lots">Inspect the samples</a></div></div>
<p class="petal-txt">Look at the flower on our card. Every petal is the shape of a dried mango slice.</p>
<p class="brand-txt" aria-hidden="true"><b>Saraswati</b><span>Trading Company</span></p></div></section>
<section class="open-scene"><div class="stick"><div class="opener">{B.vid("","v1","Camera moving over golden brown amchoor slices")}</div><h2>See the lot before you buy it</h2></div></section>
<section class="table-sec" id="lots"><div class="t-head"><h2>Put a sample under the glass</h2><p>Pick a pile. Move the glass over it to check colour, cut and edges.</p></div>
<div class="table" id="table" role="tabpanel" aria-labelledby="t-light" tabindex="0"><img id="pile" src="img/light-900.webp" alt="Pile of amchoor: light brown slices" width="900" height="654" loading="lazy" draggable="false"><div class="glass" aria-hidden="true"></div><div class="t-cap" aria-live="polite"><h3>Light brown slices</h3><p>{SAMPLES[0][2]}</p><button type="button" class="btn" id="want">Ask about this one</button></div></div>
<div class="thumbs" role="tablist" aria-label="Amchoor samples">{thumbs}</div></section>
<section class="mango-scene"><div class="stick"><h2>How a green mango becomes amchoor</h2><svg viewBox="0 0 1000 560" role="img" aria-label="A green mango is sliced, dries in the sun and drops into a sack"><defs>{clips}</defs><circle id="sun" cx="500" cy="80" r="46" fill="#FBC20F"/><g id="sack"><path d="M380 400q120 26 240 0l34 128q4 26-24 28H370q-28-2-24-28z" fill="#D8C49A"/><ellipse cx="500" cy="402" rx="120" ry="20" fill="#5B4526"/></g><g id="mango" transform="translate(172 90)"><path id="stalk" d="M250 36q-6-26 10-44" stroke="#5B4526" stroke-width="12" fill="none" stroke-linecap="round"/>{strips}</g><path id="sackfront" d="M380 402q120 40 240 0l34 126q4 26-24 28H370q-28-2-24-28z" fill="#E6D5AE"/><g id="sackmark" transform="translate(500 492) scale(.42)" fill="#90A954">{petals()}</g></svg><ol class="stages">{dry}</ol></div></section>
<section class="h-scene" id="products"><div class="stick"><div class="track">
<article class="f-amchoor"><div><h2>Amchoor</h2><p>{PRODUCTS[0]["about"][1]}</p><a class="btn" href="amchoor/">About amchoor</a></div>{p("","golden","Pile of golden brown amchoor","(max-width:900px) 92vw, 50vw","art")}</article>
<article class="f-tamarind"><div><h2>Tamarind</h2><p>{PRODUCTS[1]["about"][0]}</p><a class="btn" href="tamarind/">About tamarind</a></div>{ART["tamarind"]}</article>
<article class="f-oilcakes"><div><h2>Oilcakes</h2><p>{PRODUCTS[2]["about"][0]}</p><a class="btn" href="oilcakes/">About oilcakes</a></div>{ART["oilcakes"]}</article></div></div></section>
<section class="weigh" id="quote-sec"><div class="w-l"><h2>Weigh out your order</h2><p class="lead">Tick a product and add a quantity. The scale adds it up, and the message writes itself.</p>
<div class="sack3d"><canvas id="sack" aria-hidden="true"></canvas></div>
<svg class="scale" viewBox="0 0 400 400" role="img" aria-label="Weighing scale showing your total"><path d="M60 372h280l-26-44H86z" fill="#14160D"/><circle cx="200" cy="190" r="168" fill="#14160D"/><circle cx="200" cy="190" r="148" fill="#fff"/><g id="ticks"></g><g id="needle"><path d="M193 206L200 66l7 140z" fill="#C4391D"/></g><circle cx="200" cy="190" r="15" fill="#14160D"/><text id="total" x="200" y="276" text-anchor="middle">0 kg</text></svg></div>
<div class="w-r">{B.quote()}</div></section>
<section class="sec split"><h2>Common questions</h2>{B.faqs()}</section>
<section class="contact"><div><h2>Talk to {CO["person"]}</h2><p class="lead">Call, WhatsApp, or visit us in Raipur. Please call before you come.</p><div class="acts"><a class="btn" href="{B.HELLO}" rel="noopener">Open WhatsApp</a><a class="btn alt" href="catalogue.pdf">Catalogue (PDF)</a></div></div>{B.contact_lines()}</section>''',"home",js=js,faq=True,alt=True)
def chooser():
    cards=[("basic","Basic","One fast page: products, sample photos, how to buy, call and WhatsApp.","#FBC20F"),
           ("business","Business","Eight pages: a page per product, sample gallery with videos, price enquiry form, Hindi page and PDF catalogue.","#90A954"),
           ("premium","Premium","Everything in Business, plus a 3D flower made of mango slices, scroll scenes, a magnifying glass and a weighing scale.","#14160D")]
    li="".join(f'<a href="{k}/" style="background:{c};color:{"#fff" if k=="premium" else "#14160D"}"><h2>{n}</h2><p>{t}</p><span>Open the site</span></a>' for k,n,t,c in cards if __import__("os").path.exists(f"{B.ROOT}/{k}/index.html"))
    B.write(B.ROOT+"/index.html",f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Website options | Saraswati Trading Company</title><link rel="icon" href="basic/icon.svg"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jost:wght@400;700&display=swap"><style>*{{box-sizing:border-box;margin:0}}body{{font:18px/1.5 Jost,Futura,"Century Gothic",sans-serif;color:#14160D;min-height:100svh;display:flex;flex-direction:column}}header{{padding:40px 24px;display:flex;gap:20px;align-items:center}}header svg{{width:64px;flex:none}}h1{{font-size:clamp(28px,4vw,52px);line-height:1.05;letter-spacing:-.03em}}main{{flex:1;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}}a{{padding:32px 24px;text-decoration:none;display:flex;flex-direction:column;gap:14px;min-height:46vh}}h2{{font-size:clamp(36px,5vw,76px);line-height:1;letter-spacing:-.04em}}a p{{max-width:34ch}}a span{{margin-top:auto;font-weight:700;text-decoration:underline;text-underline-offset:5px}}a:focus-visible{{outline:4px solid #14160D;outline-offset:-10px}}@media(max-width:800px){{main{{grid-template-columns:1fr}}a{{min-height:0}}}}</style></head><body><header>{flower()}<h1>Website options for Saraswati</h1></header><main>{li}</main></body></html>''')

"""Builds basic/, business/ and premium/ from content.py. Run: python src/build.py"""
import sys,glob,os,json,shutil,html,re
from PIL import Image
from content import *
from art import flower,petals,ART
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.environ.get("OUT") or os.path.dirname(HERE); IMG=HERE+"/media/img/"
e=html.escape
def write(p,s):
    os.makedirs(os.path.dirname(p),exist_ok=True); open(p,"w",encoding="utf-8",newline="\n").write(s)
def wa(msg): 
    from urllib.parse import quote
    return f"https://wa.me/{CO['wa']}?text={quote(msg)}"
HELLO=wa("Hello Saraswati Trading Company, I would like a price for: ")
HELLO_HI=wa("नमस्ते, मुझे भाव जानना है: ")
def key(site,k): return f' data-key="{k}"' if site=="premium" else ""  # leads.js: which product a plain WhatsApp link asks for
def pic(root,key,alt,sizes,cls="",eager=False):
    ws=sorted(int(f.rsplit("-",1)[1][:-5]) for f in os.listdir(IMG) if f.rsplit("-",1)[0]==key)
    dim={w:Image.open(f"{IMG}{key}-{w}.webp").size for w in ws}; m=ws[1] if len(ws)>2 else ws[0]
    ss=", ".join(f"{root}img/{key}-{w}.webp {dim[w][0]}w" for w in ws)
    return f'<img class="{cls}" src="{root}img/{key}-{m}.webp" srcset="{ss}" sizes="{sizes}" width="{dim[m][0]}" height="{dim[m][1]}" alt="{e(alt)}" '+('fetchpriority="high">' if eager else 'loading="lazy" decoding="async">')
def vid(root,v,label,cls=""):
    w,h=Image.open(f"{HERE}/media/video/{v}.webp").size
    return f'<div class="vid {cls}"><video muted loop playsinline preload="none" poster="{root}video/{v}.webp" width="{w}" height="{h}" aria-label="{e(label)}" data-auto><source src="{root}video/{v}.mp4" type="video/mp4"></video><button class="vbtn" type="button">Pause</button></div>'
ORG={"@type":"LocalBusiness","name":CO["name"],"telephone":CO["tel"],"email":CO["email"],
     "address":{"@type":"PostalAddress","streetAddress":CO["street"],"addressLocality":CO["city"],"addressRegion":CO["state"],"addressCountry":"IN"},
     "contactPoint":{"@type":"ContactPoint","name":CO["person"],"telephone":CO["tel"],"contactType":"sales","areaServed":"IN"},
     "makesOffer":[{"@type":"Offer","itemOffered":{"@type":"Product","name":p["name"],"description":p["line"]}} for p in PRODUCTS]}
JS='<script>document.documentElement.classList.add("js")</script>'
# Premium home: decide before anything is painted whether the live table runs. Everyone else gets the finished still page.
# Low windows (a phone on its side, very large zoom) cannot hold the pinned scenes, so they get the still page too (html.low), until the window is tall enough. table.js repeats SHORT.
SHORT="(min-width:801px) and (max-height:579px),(max-width:800px) and (max-height:519px)"
LIVE="""<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<script>(r=>{r.classList.add("js");let v=false;const q=new URLSearchParams(location.search).get("gl");if(q!=="off"&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData)try{const g=document.createElement("canvas").getContext("webgl2"),i=g?.getExtension("WEBGL_debug_renderer_info"),n=i?g.getParameter(i.UNMASKED_RENDERER_WEBGL):"";v=!!g&&(q==="force"||!/swiftshader|llvmpipe|software|basic render/i.test(n));g?.getExtension("WEBGL_lose_context")?.loseContext()}catch{}r.classList.toggle(matchMedia("%s").matches?"low":"live",v)})(document.documentElement)</script>"""%SHORT
def page(site,path,title,desc,body,cls="",lang="en",crumbs=None,js=(),faq=False,alt=False,noindex=False):
    depth=path.count("/"); root="../"*depth; url=f"{BASE}{site}/{path}"
    if path=="404.html": root=f"/{BASE.split('/',3)[3]}{site}/"
    org=dict(ORG,url=f"{BASE}{site}/",image=f"{BASE}{site}/og.jpg",logo=f"{BASE}{site}/icon-512.png"); org["@id"]=f"{BASE}{site}/#business"
    graph=[org]
    if crumbs: graph.append({"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i+1,"name":n,"item":f"{BASE}{site}/{u}"} for i,(n,u) in enumerate(crumbs)]})
    if faq: graph.append({"@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in FAQ]})
    fonts="family=Jost:wght@400;500;700"+("&family=Poppins:wght@400;600" if lang=="hi" else "")
    alts=f'<link rel="alternate" hreflang="en" href="{BASE}{site}/"><link rel="alternate" hreflang="hi" href="{BASE}{site}/hi/"><link rel="alternate" hreflang="x-default" href="{BASE}{site}/">' if alt else ""
    s=f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
{'<meta name="robots" content="noindex">' if noindex else f'<link rel="canonical" href="{url}">'}
{alts}
<meta property="og:type" content="website"><meta property="og:site_name" content="{CO['name']}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{BASE}{site}/og.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="{'hi_IN' if lang=='hi' else 'en_IN'}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="{'#FBC20F' if site!='business' else '#FFFFFF'}">
<link rel="icon" href="{root}icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="{root}icon-180.png"><link rel="manifest" href="{root}site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?{fonts}&display=swap">
<link rel="stylesheet" href="{root}style.css">
{LIVE if site=="premium" and cls=="home" else JS}
<script type="application/ld+json">{json.dumps({"@context":"https://schema.org","@graph":graph},ensure_ascii=False)}</script>
</head>
<body class="{cls}">
<a class="skip" href="#main">{'मुख्य सामग्री पर जाएँ' if lang=='hi' else 'Skip to content'}</a>
{header(site,root,path,lang)}
<main id="main">
{body}
</main>
{footer(site,root,lang)}
{"".join(f'<script src="{root}{j}" defer></script>' for j in js)}
</body>
</html>
'''
    write(f"{ROOT}/{site}/{path if path.endswith('.html') else path+'index.html'}",s)
def header(site,root,path,lang="en"):
    logo=f'<a class="logo" href="{root or "./"}" aria-label="{CO["name"]}, home">{flower()}<span><b>Saraswati</b><i>Trading Company</i></span></a>'
    if site=="basic":
        return f'<header class="top">{logo}<nav aria-label="Main"><a href="{root}#products">Products</a><a href="{root}#samples">Samples</a><a href="{root}#contact">Contact</a></nav><a class="btn" href="tel:{CO["tel"]}">Call now</a></header>'
    hi=lang=="hi"
    items=[("amchoor/","अमचूर" if hi else "Amchoor"),("tamarind/","इमली" if hi else "Tamarind"),("oilcakes/","खली" if hi else "Oilcakes"),("samples/","नमूने" if hi else "Samples"),("contact/","संपर्क" if hi else "Contact")]
    nav="".join(f'<a href="{root}{u}"{" aria-current=page" if path==u else ""}>{n}</a>' for u,n in items)
    sw=f'<a class="lang" href="{root or "./"}" lang="en">English</a>' if hi else f'<a class="lang" href="{root}hi/" lang="hi">हिन्दी</a>'
    return f'<header class="top">{logo}<button class="burger" type="button" aria-expanded="false" aria-controls="nav">Menu</button><nav id="nav" aria-label="Main">{nav}{'<a class="list" href="list/">Just the list</a>' if site=="premium" and not path else ""}{sw}<a class="btn" href="{root}contact/">{"भाव पूछें" if hi else "Get a price"}</a></nav></header>'
def footer(site,root,lang="en"):
    hi=lang=="hi"
    links="" if site=="basic" else f'<p><a href="{root}amchoor/">Amchoor</a><a href="{root}tamarind/">Tamarind</a><a href="{root}oilcakes/">Oilcakes</a><a href="{root}samples/">Samples</a><a href="{root}contact/">Contact</a><a href="{root}catalogue.pdf">Catalogue (PDF)</a></p>'
    bar=f'<div class="bar"><a href="tel:{CO["tel"]}">{"कॉल करें" if hi else "Call"}</a><a href="{HELLO_HI if hi and site=="premium" else HELLO}" rel="noopener">WhatsApp</a></div>'
    return f'''<footer class="foot"><div class="foot-in"><div><p><a href="tel:{CO["tel"]}">{CO["phone"]}</a><a href="mailto:{CO["email"]}">{CO["email"]}</a></p><p>{CO["street"]}, {CO["city"]}, {CO["state"]}</p></div>{links}</div>
<div class="sign" aria-hidden="true">{flower()}<span>Saraswati</span></div><p class="copy">© 2026 {CO["name"]}</p></footer>{bar}'''
def steps(): return '<ol class="steps">'+"".join(f"<li><h3>{a}</h3><p>{b}</p></li>" for a,b in STEPS)+"</ol>"
def faqs(): return '<div class="faq">'+"".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q,a in FAQ)+"</div>"
def lots(root,items=SAMPLES,tag="div"):
    return "".join(f'<figure class="lot" data-tone="{t}">{pic(root,k,f"Pile of amchoor: {n.lower()}","(max-width:700px) 46vw, 23vw")}<figcaption><b>{n}</b><span>{d}</span></figcaption></figure>' for k,n,d,t in items)
def contact_lines(): return f'''<dl class="lines"><div><dt>Call or WhatsApp</dt><dd><a href="tel:{CO["tel"]}">{CO["phone"]}</a></dd></div><div><dt>Email</dt><dd><a href="mailto:{CO["email"]}">{CO["email"]}</a></dd></div><div><dt>Address</dt><dd><a href="{MAP}" rel="noopener">{CO["street"]}, {CO["city"]}, {CO["state"]}</a></dd></div></dl>'''
def quote(site="business"):
    rows="".join(f'''<fieldset class="q-row" data-p="{p["name"]}"><legend class="vh">{p["name"]}</legend><label class="tick"><input type="checkbox" name="{p["key"]}"><span>{p["name"]}</span></label><label class="qty"><span class="vh">{p["name"]} quantity</span><input type="number" min="0.01" max="100000" step="any" inputmode="decimal" placeholder="Quantity" disabled></label><label class="unit"><span class="vh">{p["name"]} unit</span><select disabled><option>kg</option><option>quintal</option><option>tonne</option></select></label></fieldset>''' for p in PRODUCTS)
    more=site=="premium"; name=lambda l,c="": f'<label{c}>{l}<input name="who" autocomplete="name" maxlength="80"></label>'; city='<label>Delivery city<input name="city" autocomplete="address-level2" maxlength="80"></label>'
    note='<label>Anything else?<textarea name="note" rows="3" maxlength="500" placeholder="Colour, cut, packing"></textarea></label>'
    if more: note=note.replace('rows="3"','rows="2"')
    use=f'<label>What is it for?<select name="use"><option value="">Optional</option>{"".join(f"<option>{u}</option>" for u in USES)}</select></label>'
    fields=f'<div class="two">{city}{use}</div>\n{note}\n{name("Your name (optional)",' class="who"')}' if more else f'<div class="two">{name("Your name")}{city}</div>\n{note}'
    # Send pressed before app.js is here (it then takes over): without this the browser would put name, city and note into the address of this site
    late=f""" onsubmit="const m=this.querySelector('.err');m.textContent='The form is still loading. Please try again, or call {CO['phone']}.';this.querySelector('.acts').before(m);m.hidden=false;return false\""""
    return f'''<form class="quote" id="quote" novalidate{late if more else ""}><div class="q-rows">{rows}</div><p class="err" role="alert" hidden></p>
{fields}
<div class="acts"><button class="btn" type="submit" data-via="wa">Send on WhatsApp</button><button class="btn alt" type="submit" data-via="mail">Send by email</button></div>
<p class="note">{FORM_NOTE if more else 'Your message opens in WhatsApp or email, ready to send. This site does not store it.'}</p><noscript><style>.quote .q-rows,.quote .two,.quote>label,.quote .acts,.quote .note{{display:none}}</style><p>Please call {CO["phone"]} or email {CO["email"]}.</p></noscript></form>'''
def art(root,p,sizes="50vw",eager=False):
    return pic(root,"light","Pile of light brown amchoor slices",sizes,"art",eager) if p["key"]=="amchoor" else ART[p["key"]]
# the forms a buyer chooses between, drawn (premium only). The choice goes into the note of the order form
FORMS={"tamarind":("With seed or without?",(1155,496),(("With seed","The pulp with its seeds still in.","pod-open-seed","Drawing of an opened tamarind pod, sticky pulp with seeds"),("Without seed","The pulp with the seeds taken out.","pod-open-clean","Drawing of an opened tamarind pod, pulp with the seeds taken out"))),
 "oilcakes":("Cake, pieces or meal?",(900,900),(("Whole cake","As it leaves the press.","cake","Drawing of a round pressed oilcake"),("Broken pieces","The cake, broken up.","pieces-full","Drawing of an oilcake broken in pieces"),("Meal","The cake, crushed fine.","meal","Drawing of a heap of oilcake meal")))}
def hero(k): return homes.gl("../",*{"tamarind":("pod-seed","Drawing of a cracked tamarind pod: sticky pulp and shiny seeds in the shell"),"oilcakes":("cake","Drawing of a round pressed oilcake")}[k],"art",{"tamarind":(1300,912),"oilcakes":(900,900)}[k],True)
def forms(k):
    h,wh,items=FORMS[k];w,s=(740,"(max-width:800px) 92vw, 46vw") if k=="tamarind" else (500,"(max-width:800px) 42vw, 30vw")
    img=lambda im,alt: homes.gl("../",im,alt,"",wh).replace(' width=',f' srcset="../gl/{im}-s.webp {w}w, ../gl/{im}.webp {wh[0]}w" sizes="{s}" width=')
    return f'''<section class="forms f-{k}"><h2>{h}</h2><ul>{"".join(f'<li><a href="../contact/?product={k}&amp;lot={n.replace(" ","%20")}">{img(im,alt)}<b>{n}</b><span>{d}</span><i>Ask for a price</i></a></li>' for n,d,im,alt in items)}</ul><p class="small">Drawings. Ask us for a photo of today's lot.</p></section>'''
def inner(site,js):
    for p in PRODUCTS:
        k=p["key"];r="../"
        body=f'''<section class="p-hero f-{k}"><div><h1>{p["name"]}</h1><p class="lead">{p["lead"]}</p><div class="acts"><a class="btn" href="../contact/?product={k}">Ask for a price</a><a class="btn alt" href="{wa(f"Hello, I would like a price for {p['name'].lower()}. Quantity: ")}" rel="noopener"{key(site,k)}>WhatsApp</a></div></div><div class="p-art">{hero(k) if site=="premium" and k in FORMS else art(r,p,"(max-width:800px) 92vw, 50vw",True)}</div></section>
<section class="sec split"><h2>{ {"amchoor":"From green mango to dry slice","tamarind":"What is inside the pod","oilcakes":"What oilcake is"}[k]}</h2><div class="prose">{"".join(f"<p>{x}</p>" for x in p["about"])}</div></section>
'''
        if site=="premium" and k in FORMS: body+=forms(k)
        if site=="premium" and k=="amchoor": body+=story_part.story(r)
        if k=="amchoor": body+=f'<section class="sec"><h2>Amchoor we have photographed</h2><div class="lots four">{lots(r,SAMPLES[:4])}</div><p class="more"><a class="btn alt" href="../samples/">See all samples and videos</a></p></section>'
        body+=f'''<section class="tell"><div><h2>What to tell us</h2><ul>{"".join(f"<li>{x}</li>" for x in p["ask"])}</ul></div><div><h2>Used for</h2><ul>{"".join(f"<li>{x}</li>" for x in p["uses"])}</ul></div></section>
<section class="sec others"><h2>We also trade</h2><div>{"".join(f'<a class="f-{o["key"]}" href="../{o["key"]}/"><b>{o["name"]}</b><span>{o["line"]}</span></a>' for o in PRODUCTS if o is not p)}</div></section>'''
        page(site,k+"/",f'{p["title"]} | Saraswati',p["desc"],body,"inner",crumbs=[("Home",""),(p["name"],k+"/")],js=js)
    filt="".join(f'<button type="button" data-f="{t}" aria-pressed="{str(t=="All").lower()}">{t}</button>' for t in("All","Light","Medium","Dark"))
    body=f'''<section class="s-head"><h1>Amchoor samples</h1><p class="lead">Eight piles, photographed close enough to judge colour and cut. Tap one to look closer.</p><div class="filter" role="group" aria-label="Filter by colour, as photographed">{filt}</div></section>
<section class="sec tight"><div class="lots four zoomable">{lots("../")}</div><p class="note">Names describe the photo. Ask us for a photo of the lot in stock today.</p></section>
<section class="vids"><h2>Samples on video</h2><div>{vid("../","v1","Camera moving over golden brown amchoor slices","wide")}{vid("../","v5","Camera moving over dried halves","tall")}{vid("../","v8","Camera moving in on light brown slices","tall")}{vid("../","v2","Close view of pale amchoor slices","wide")}</div></section>
<dialog class="zoom" aria-label="Sample photo"><button type="button" class="btn">Close</button><img alt=""><p></p></dialog>'''
    page(site,"samples/","Amchoor samples: photos and videos | Saraswati","Photos and videos of eight amchoor samples from Saraswati Trading Company, Raipur. Compare colour and cut, then ask for today's price.",body,"inner",crumbs=[("Home",""),("Samples","samples/")],js=js)
    body=f'''<section class="c-head"><h1>Ask for a price</h1><p class="lead">Tick what you need, add a quantity, and send it to {CO["person"]}.</p></section>
<section class="c-grid">{'<div class="scale-box" id="scale-box"></div>' if site=="premium" else ""}<div>{quote(site)}</div><aside><h2>Talk to {CO["person"].split()[0]}</h2>{contact_lines()}<div class="map" data-map="{e(MAP_EMBED)}"><button class="btn" type="button">Show the map</button></div></aside></section>
<section class="sec split"><h2>About the company</h2><div class="prose"><p>{CO["name"]} trades forest and farm produce from Raipur, the capital of Chhattisgarh. We deal in amchoor, tamarind and oilcakes.</p><p>{CO["person"]} is your contact for enquiries.</p></div></section>
<section class="sec split"><h2>Common questions</h2>{faqs()}</section>'''
    page(site,"contact/","Contact and price enquiry | Saraswati Trading Company","Get a price for amchoor, tamarind or oilcakes. Call or WhatsApp +91 89591 90161, or visit Hotel Satkar Gali, Raipur, Chhattisgarh.",body,"inner",crumbs=[("Home",""),("Contact","contact/")],js=js,faq=True)
    if site=="premium":  # the way past every drawing: all of it as words on one page
        body=f'''<section class="s-head"><h1>Just the list</h1><p class="lead">Everything we trade and how to reach {CO["person"]}, on one plain page.</p><div class="acts"><a class="btn" href="tel:{CO["tel"]}">{CO["phone"]}</a><a class="btn alt" href="{HELLO}" rel="noopener">WhatsApp</a></div></section>
<section class="sec split plain"><h2>Products</h2><ul>{"".join(f'<li><a href="../{p["key"]}/"><b>{p["name"]}</b></a><span>{p["line"]}</span></li>' for p in PRODUCTS)}</ul></section>
<section class="sec split plain"><h2>Amchoor samples</h2><ul>{"".join(f"<li><b>{n}</b><span>{d}</span></li>" for _,n,d,_ in SAMPLES)}</ul></section>
<section class="sec split plain"><h2>Contact</h2><div>{contact_lines()}<div class="acts"><a class="btn" href="../contact/">Ask for a price</a><a class="btn alt" href="../catalogue.pdf">Catalogue (PDF)</a></div></div></section>'''
        page(site,"list/","Plain list of products and contact details | Saraswati","Amchoor, tamarind and oilcakes from Saraswati Trading Company, Raipur, as one plain list, with phone, WhatsApp, email and address.",body,"inner",crumbs=[("Home",""),("List","list/")],js=js)
    HL={"amchoor":"कच्चे, हरे आम की सुखाई हुई फाँकें।","tamarind":"सांभर, चटनी और रसम की खटास।","oilcakes":"बीज से तेल निकालने के बाद बची खली।"}
    body=f'''<section class="p-hero f-amchoor"><div><h1>रायपुर से अमचूर, इमली और खली</h1><p class="lead">सरस्वती ट्रेडिंग कंपनी वन उपज का व्यापार करती है। आज का भाव फोन या WhatsApp पर पूछें।</p><div class="acts"><a class="btn" href="{wa("नमस्ते, मुझे भाव जानना है: ")}" rel="noopener">WhatsApp करें</a><a class="btn alt" href="tel:{CO["tel"]}">कॉल करें</a></div></div><div class="p-art">{pic("../","golden","अमचूर की सुनहरी भूरी फाँकों का ढेर","(max-width:800px) 92vw, 50vw","art",True)}</div></section>
<section class="sec others"><h2>हमारे उत्पाद</h2><div>{"".join(f'<a class="f-{p["key"]}" href="{wa("नमस्ते, मुझे "+p["hi"]+" का भाव जानना है। मात्रा: ")}" rel="noopener"{key(site,p["key"])}><b>{p["hi"]}</b><span>{HL[p["key"]]}</span></a>' for p in PRODUCTS)}</div></section>
<section class="tell"><div><h2>भाव कैसे पूछें</h2><ul><li>उत्पाद का नाम बताएँ</li><li>मात्रा बताएँ</li><li>शहर बताएँ जहाँ माल चाहिए</li><li>मौजूदा माल की फोटो या वीडियो माँगें</li></ul>{f'<p class="note">{HI_NOTE}</p>' if site=="premium" else ""}</div><div><h2>संपर्क</h2><ul><li>रौनक अग्रवाल</li><li><a href="tel:{CO["tel"]}">{CO["phone"]}</a></li><li>होटल सत्कार गली, रायपुर, छत्तीसगढ़</li></ul></div></section>'''
    page(site,"hi/","अमचूर, इमली और खली, रायपुर | सरस्वती ट्रेडिंग कंपनी","रायपुर, छत्तीसगढ़ से अमचूर, इमली और खली। आज का भाव जानने के लिए +91 89591 90161 पर कॉल या WhatsApp करें।",body,"inner hindi",lang="hi",js=js,alt=True)
def common(site,js=()):
    d=f"{ROOT}/{site}"
    os.makedirs(d+"/img",exist_ok=True)
    text="".join(open(os.path.join(a,f),encoding="utf-8").read() for a,_,fs in os.walk(d) for f in fs if f.endswith((".html",)))+open(f"{HERE}/css/{site}.css",encoding="utf-8").read()+"".join(open(f"{HERE}/js/{j}",encoding="utf-8").read() for j in js)
    for sub,src in(("img",IMG),("video",HERE+"/media/video/")):
        for f in os.listdir(src):
            if f"{sub}/{f}" in text or (site=="premium" and sub=="img"):
                os.makedirs(f"{d}/{sub}",exist_ok=True); shutil.copyfile(src+f,f"{d}/{sub}/{f}")
    if site=="premium": shutil.copytree(HERE+"/media/gl",d+"/gl",dirs_exist_ok=True)
    write(d+"/style.css",open(f"{HERE}/css/base.css",encoding="utf-8").read()+("" if site=="basic" else open(f"{HERE}/css/inner.css",encoding="utf-8").read())+"".join(open(c,encoding="utf-8").read() for c in sorted(glob.glob(f"{HERE}/css/{site}*.css"))))
    for j in js: write(f"{d}/{j}",open(f"{HERE}/js/{j}",encoding="utf-8").read())
    write(d+"/icon.svg",f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-108 -108 216 216" fill="#FBC20F">{petals()}</svg>')
    write(d+"/site.webmanifest",json.dumps({"name":CO["name"],"short_name":"Saraswati","start_url":"./","display":"browser","background_color":"#ffffff","theme_color":"#FBC20F","icons":[{"src":"icon-180.png","sizes":"180x180","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]}))
    pages=[os.path.relpath(a,d).replace("\\","/") for a,_,fs in os.walk(d) if "index.html" in fs]
    urls=sorted("" if p=="." else p+"/" for p in pages)
    write(d+"/sitemap.xml",'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+"".join(f"<url><loc>{BASE}{site}/{u}</loc></url>" for u in urls)+"</urlset>\n")
    write(d+"/robots.txt",f"User-agent: *\nAllow: /\nSitemap: {BASE}{site}/sitemap.xml\n")
def notfound(site,js=()):
    page(site,"404.html","Page not found | Saraswati Trading Company","This page does not exist.",'<section class="nf"><h1>This page is not here</h1><p class="lead">The address may have changed. Go back to the home page, or call us.</p><a class="btn" href="./" data-home>Go to the home page</a></section>'.replace('href="./"',f'href="/{BASE.split("/",3)[3]}{site}/"'),"inner",js=js,noindex=True)
import homes,story_part
if __name__=="__main__":
    only=sys.argv[1:] or ["basic","business","premium"]
    if "basic" in only: homes.basic(); notfound("basic"); common("basic")
    B=("app.js",)
    if "business" in only: homes.business(B); inner("business",B); notfound("business",B); common("business",B)
    P=("engine.js","leads.js","app.js","table.js","dry.js","lots.js","tamarind.js","cake.js","scale.js","carry.js","story.js","choices.js","arrive.js","along.js","heads.js","slip.js")
    if "premium" in only: homes.premium(P); inner("premium",P); notfound("premium",P); common("premium",P)
    homes.chooser(); write(ROOT+"/.nojekyll","")
    for site in only:
        src=f"{HERE}/media/made/{site}"
        if os.path.isdir(src):
            for f in os.listdir(src): shutil.copyfile(f"{src}/{f}",f"{ROOT}/{site}/{f}")
    print("built")

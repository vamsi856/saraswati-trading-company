"""The logo flower (traced from the business card) and the drawings for products we have no photos of."""
import math
MAJ="M0-13.4C-4-30-19.4-52-19.4-78C-19.4-92-11-100 0-100S19.4-92 19.4-78C19.4-52 4-30 0-13.4Z"
MIN="M0-11.5C-4-25-15.4-42-15.4-62C-15.4-74-8.5-80.5 0-80.5S15.4-74 15.4-62C15.4-42 4-25 0-11.5Z"
def petals(): return "".join(f'<path d="{MAJ if a%90==0 else MIN}" transform="rotate({a})"/>' for a in range(0,360,45))
def flower(cls="flower",fill="#FBC20F"): return f'<svg class="{cls}" viewBox="-100 -100 200 200" aria-hidden="true" fill="{fill}">{petals()}</svg>'
def _pod(cx,cy,R,a0,a1,w,n,fill,edge,rot=0,open_=False):
    pts=[]
    for i in range(121):
        t=i/120;a=math.radians(a0+(a1-a0)*t)
        taper=min(1,math.sin(math.pi*min(max(t,.02),.98))**.35)
        hw=w*taper*(.86+.14*abs(math.sin(math.pi*n*t)))
        pts.append((a,hw))
    f=lambda a,r:(cx+r*math.cos(a),cy+r*math.sin(a))
    P=[f(a,R+h) for a,h in pts]+[f(a,R-h) for a,h in reversed(pts)]
    d="M"+"L".join(f"{x:.1f} {y:.1f}" for x,y in P)+"Z"
    s=f'<g transform="rotate({rot} {cx} {cy})"><path d="{d}" fill="{fill}"/>'
    if open_:
        Q=[f(a,R+h*.72) for a,h in pts[8:113]]+[f(a,R-h*.72) for a,h in reversed(pts[8:113])]
        s+='<path d="M'+"L".join(f"{x:.1f} {y:.1f}" for x,y in Q)+f'Z" fill="{edge}"/>'
        for k in range(n):
            a=math.radians(a0+(a1-a0)*(k+.5)/n);x,y=f(a,R)
            s+=f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{w*.36:.1f}" ry="{w*.44:.1f}" transform="rotate({math.degrees(a):.0f} {x:.1f} {y:.1f})" fill="#2A130B"/><ellipse cx="{x-3:.1f}" cy="{y-5:.1f}" rx="{w*.1:.1f}" ry="{w*.16:.1f}" fill="#6B3A22"/>'
    else:
        H=[f(a,R+h*.45) for a,h in pts[14:106]]
        s+='<path d="M'+"L".join(f"{x:.1f} {y:.1f}" for x,y in H)+f'" fill="none" stroke="{edge}" stroke-width="{w*.16:.1f}" stroke-linecap="round" stroke-dasharray="46 16 22 16"/>'
    a=math.radians(a0);x,y=f(a,R);x2,y2=f(math.radians(a0-9),R+4)
    return s+f'<path d="M{x:.1f} {y:.1f}L{x2:.1f} {y2:.1f}" stroke="#5B3A1C" stroke-width="7" stroke-linecap="round"/></g>'
def _leaf(x,y,rot,s=1):
    g=f'<g transform="translate({x} {y}) rotate({rot}) scale({s})"><path d="M0 0H215" stroke="#4E6324" stroke-width="5" stroke-linecap="round"/>'
    for i in range(8):
        X=22+i*25
        for q in(-1,1): g+=f'<ellipse cx="{X+6}" cy="{q*25}" rx="10" ry="23" transform="rotate({-q*12} {X+6} {q*25})" fill="{"#7E9743" if q<0 else "#6B8335"}"/>'
    return g+"</g>"
def tamarind(): return ('<svg class="art" viewBox="95 55 620 545" role="img" aria-label="Drawing of tamarind pods, one opened to show the pulp and seeds">'
  +_leaf(500,120,-14,1.05)+_leaf(90,470,24,.9)
  +_pod(400,620,390,-140,-52,46,7,"#8A5A2C","#A87542")+_pod(410,760,430,-128,-58,50,6,"#9B6833","#5A2614",0,True)
  +_pod(420,-160,400,128,62,40,6,"#7A4C22","#99683A")+'</svg>')
def oilcakes():
    s='<svg class="art" viewBox="50 225 760 380" role="img" aria-label="Drawing of a stack of round pressed oilcakes">'
    cols=[("#8C6A35","#A98549"),("#7D5C2C","#9A773F"),("#8C6A35","#B08C50")]
    for i,y in enumerate((470,395,320)):
        c,t=cols[i];x=(330,350,318)[i]
        s+=f'<path d="M{x-250} {y}v52a250 78 0 0 0 500 0v-52z" fill="{c}"/><ellipse cx="{x}" cy="{y}" rx="250" ry="78" fill="{t}"/>'
    x,y=318,320
    s+=f'<ellipse cx="{x}" cy="{y}" rx="176" ry="54" fill="none" stroke="#8F6D38" stroke-width="9"/><ellipse cx="{x}" cy="{y}" rx="96" ry="29" fill="none" stroke="#8F6D38" stroke-width="8"/>'
    import random;r=random.Random(4)
    for _ in range(70):
        a=r.random()*6.283;q=r.random()**.5*.94
        s+=f'<ellipse cx="{x+250*q*math.cos(a):.0f}" cy="{y+78*q*math.sin(a):.0f}" rx="{r.uniform(3,7):.1f}" ry="{r.uniform(1.6,3):.1f}" fill="{r.choice(["#D9BC83","#6E5025","#C9A868"])}"/>'
    for X,Y,R,rot in((640,505,74,8),(715,425,44,-20),(560,560,36,30)):
        p=[(math.cos(k*1.047+.2)*R*(1+.16*math.sin(k*5)),math.sin(k*1.047+.2)*R*.72) for k in range(6)]
        s+=f'<g transform="translate({X} {Y}) rotate({rot})"><path d="M'+"L".join(f"{a:.0f} {b:.0f}" for a,b in p)+'Z" fill="#7D5C2C"/><path d="M'+"L".join(f"{a*.93:.0f} {b*.8-R*.16:.0f}" for a,b in p)+'Z" fill="#A98549"/></g>'
    return s+"</svg>"
ART={"tamarind":tamarind(),"oilcakes":oilcakes()}

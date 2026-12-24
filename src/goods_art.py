"""Draws the tamarind pod and the oilcake as stacked cut paper. There are no photographs of these two goods.
Every sheet of paper is lit from the top left and throws its shadow towards (.58,.82), like the rest of the page.
Run: python src/goods_art.py [cake] [meal] [pod] [shade]   draws the sprites into media/gl/ (no argument: all)
The still pictures (pieces, pod-seed, pod-clean) are photographed from the live drawings by goods_stills.py."""
import os,sys,json,math,re
import numpy as np,cv2
HERE=os.path.dirname(os.path.abspath(__file__));GL=os.environ.get("GOODS_OUT") or HERE+"/media/gl/"
SUN=(.58,.82);S=int(os.environ.get("GOODS_S",2))                                  # drawn at twice the size, then reduced
rgb=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)
def blur(a,s):
    if s<=7: return cv2.GaussianBlur(a,(0,0),max(.3,s))
    k=int(s//4);q=cv2.resize(a,(a.shape[1]//k+1,a.shape[0]//k+1),interpolation=cv2.INTER_AREA);return cv2.resize(cv2.GaussianBlur(q,(0,0),s/k),(a.shape[1],a.shape[0]),interpolation=cv2.INTER_LINEAR)
def shift(a,dx,dy): return cv2.warpAffine(a,np.float32([[1,0,dx],[0,1,dy]]),(a.shape[1],a.shape[0]),flags=cv2.INTER_LINEAR)
def noise(h,w,size,seed,octaves=3,stretch=1):
    r=np.random.default_rng(seed);o=np.zeros((h,w),np.float32);amp=1
    for k in range(octaves):
        s=size/2**k;g=r.normal(size=(int(h/s)+4,int(w/(s*stretch))+4)).astype(np.float32)
        o+=amp*cv2.resize(g,(int(g.shape[1]*s*stretch),int(g.shape[0]*s)),interpolation=cv2.INTER_CUBIC)[:h,:w];amp*=.5
    return o/o.std()
def grain(h,w,seed):
    """Paper fibre: fine tooth plus a few long pale and dark fibres."""
    g=.6*noise(h,w,3,seed,2)+.5*noise(h,w,5,seed+1,2,5)+.35*noise(h,w,60,seed+2,2);return g/g.std()
class Sheet:
    """A picture built from the back forwards, one piece of paper at a time."""
    def __init__(s,w,h): s.w,s.h=w*S,h*S;s.c=np.zeros((s.h,s.w,3),np.float32);s.a=np.zeros((s.h,s.w),np.float32)
    def shadow(s,m,d,soft,k,col=(26,14,6),only=None):
        q=blur(shift(m,SUN[0]*d*S,SUN[1]*d*S),soft*S)*k
        s.over(np.array(col,np.float32),q if only is None else q*only)
    def over(s,col,m):
        a=m+s.a*(1-m);n=np.maximum(a,1e-4)[...,None];s.c=(col*m[...,None]+s.c*(s.a*(1-m))[...,None])/n;s.a=a
    def lay(s,m,col,g,tooth=.028,edge=.16,d=3,soft=1.8,k=.34,rim=1.3,only=None):
        """m mask, col colour (3,) or image, g grain, d how far the shadow falls, edge how bright the cut rim is.
        Only the window around the mask is touched, which keeps small sheets quick."""
        ys,xs=np.flatnonzero(m.any(1)),np.flatnonzero(m.any(0))
        if not len(ys): return
        p=int((d+soft*3+4)*S);y0,y1,x0,x1=max(ys[0]-p,0),ys[-1]+p,max(xs[0]-p,0),xs[-1]+p;w=np.s_[y0:y1,x0:x1];C,A_=s.c,s.a;s.c,s.a=C[w],A_[w];m,g=m[w],g[w]
        if d: s.shadow(m,d,soft,k,only=None if only is None else only[w])
        col=np.asarray(col,np.float32);c=(col if col.ndim==1 else col[w])*(1+tooth*g)[...,None]
        hi=np.clip(m-shift(m,SUN[0]*rim*S,SUN[1]*rim*S),0,1);lo=np.clip(m-shift(m,-SUN[0]*rim*S,-SUN[1]*rim*S),0,1)
        c=c+(255-c)*(hi*edge)[...,None]-c*(lo*edge*.75)[...,None];s.over(np.clip(c,0,255),m);C[w],A_[w]=s.c,s.a;s.c,s.a=C,A_
    def out(s):
        a=cv2.resize(s.a,(s.w//S,s.h//S),interpolation=cv2.INTER_AREA);c=cv2.resize(s.c*s.a[...,None],(s.w//S,s.h//S),interpolation=cv2.INTER_AREA)/np.maximum(a,1e-4)[...,None]
        return np.dstack([np.clip(c,0,255),np.clip(a*255,0,255)]).astype(np.uint8)
def lit(h,amount):
    """Brightness of a height field under the sun."""
    gx,gy=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8,cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8;return (gx*SUN[0]+gy*SUN[1])*amount
def step(v,t,w=.02): return np.clip((v-t)/w+.5,0,1).astype(np.float32)
def aa(v,t):
    """Clean cut edge where v crosses t, one pixel wide whatever the slope."""
    gx,gy=np.gradient(v);return np.clip((v-t)/np.maximum(np.hypot(gx,gy),1e-5)+.5,0,1).astype(np.float32)
def save(name,im,q=84):
    from PIL import Image
    os.makedirs(GL,exist_ok=True);p=os.path.join(GL,name+".webp");Image.fromarray(im,"RGBA").save(p,quality=q,alpha_quality=90,method=6);print(name,im.shape[1],"x",im.shape[0],os.path.getsize(p)//1024,"KB",flush=True)
grid=lambda w,h:[a.astype(np.float32)/S for a in np.meshgrid(np.arange(w*S),np.arange(h*S))]
def scrap(sheet,P,col,d=1.6,soft=.7,k=.42,hi=.34,lo=.26,rim=1.1):
    """One small piece of paper, P in page units. Works on its own window, so thousands are quick."""
    P=np.asarray(P,np.float32)*S;pad=(d+soft*3+2)*S;o=np.maximum(np.floor(P.min(0)-4*S).astype(int),0);e=np.minimum(np.ceil(P.max(0)+pad).astype(int),(sheet.w,sheet.h))
    if (e-o).min()<3: return
    def mask(dx=0,dy=0):
        m=np.zeros((e[1]-o[1],e[0]-o[0]),np.uint8);cv2.fillPoly(m,[np.round((P-o+(dx*S,dy*S))*16).astype(np.int32)],255,cv2.LINE_AA,4);return m.astype(np.float32)/255
    sl=np.s_[o[1]:e[1],o[0]:e[0]];c,a=sheet.c,sheet.a;m=mask();q=cv2.GaussianBlur(mask(SUN[0]*d,SUN[1]*d),(0,0),max(.3,soft*S))*k
    hl=np.clip(m-mask(SUN[0]*rim,SUN[1]*rim),0,1);ll=np.clip(m-mask(-SUN[0]*rim,-SUN[1]*rim),0,1);col=np.asarray(col,np.float32);C=np.clip(col+(255-col)*(hl*hi)[...,None]-col*(ll*lo)[...,None],0,255)
    for w,x in((q,np.float32((30,18,8))),(m,C)):
        na=w+a[sl]*(1-w);c[sl]=(x*w[...,None]+c[sl]*(a[sl]*(1-w))[...,None])/np.maximum(na,1e-4)[...,None];a[sl]=na
def chips(sheet,pts,size,cols,seed,sh=.42,flat=1.0,d=1.6,turn=None,long=.45):
    """Many small paper flakes laid one over another. cols(i) gives a colour per flake."""
    r=np.random.default_rng(seed)
    for i,(x,y) in enumerate(pts):
        s=size(i);n=r.integers(4,8);an=np.sort(r.random(n)*.7+np.arange(n))/n*2*math.pi;st=r.uniform(long,1) if turn is None else r.uniform(long*.6,long*1.2);ro=r.random()*math.pi if turn is None else turn(i)
        px=np.cos(an)*s*r.uniform(.75,1.1,n);py=np.sin(an)*s*st*r.uniform(.75,1.1,n)
        scrap(sheet,np.stack([x+px*math.cos(ro)-py*math.sin(ro),y+px*math.sin(ro)+py*math.cos(ro)],1),cols(i),min(d,s*.4),.7,sh,.34*flat,.26*flat)

# ---------- oilcake ----------
R0=392
def rim(t):
    """The cake's outline. cake.js holds the same formula."""
    return R0*(1+.010*np.sin(3*t+.6)+.007*np.sin(7*t+2.1)+.0045*np.sin(17*t+.9)+.003*np.sin(29*t+4))
HUSK=["#E6CE9A","#D9BC83","#C9A868","#8A6630","#6E5025","#4F3718","#A8542A","#B08C50"]
def cake():
    W=900;X,Y=grid(W,W);dx,dy=X-W/2,Y-W/2;t=np.arctan2(dy,dx);r=np.hypot(dx,dy);e=rim(t);g=grain(W*S,W*S,3);sh=Sheet(W,W)
    u=r/e;n1=noise(W*S,W*S,46*S,9);n2=noise(W*S,W*S,9*S,10);body=aa(e-r,0);sun=-(dx*SUN[0]+dy*SUN[1])
    sh.shadow(body,20,13,.34,(16,24,4));sh.shadow(body,7,4,.42,(16,24,4))
    sh.lay(body,rgb("#6B4C20"),g,d=0,edge=.2,rim=1.6);side=sun/np.maximum(r,1)     # +1 on the lit side
    for k,col in((.986,"#7D5C2C"),(.966,"#8C6A35"),(.944,"#9A773F")):
        sh.lay(aa(e*(k+.0025*n1+.002*n2)-r,0),rgb(col)*(1+.12*side)[...,None],g,d=2.6,soft=1.4,k=.42,edge=.22)
    # the pressed face: cloth weave, then rings and wedges left by the plate, cut as sunk channels
    face=aa(e*(.922+.002*n1+.001*n2)-r,0);sh.lay(face,rgb("#B08C50")*(1+.02*n1)[...,None],g,d=2.4,soft=1.4,k=.38,edge=.22)
    ph=dx*.94+dy*.34,dy*.94-dx*.34;wv=np.clip(np.sin(ph[0]*1.15+.5*n1)*np.sin(ph[1]*1.15+.5*n1)*1.4,-1,1)*face;sh.c*=(1+.055*wv)[...,None]
    def groove(m,deep=1.0):
        # a channel shows shade under its lit-side wall and light on the far wall
        inside=np.clip(m-shift(m,SUN[0]*2.8*S,SUN[1]*2.8*S),0,1);far=np.clip(shift(m,SUN[0]*1.7*S,SUN[1]*1.7*S)-m,0,1)
        c=sh.c*(1-.20*deep*m)[...,None];c*=(1-.46*deep*blur(inside,.8*S)*m)[...,None];sh.c=c+(255-c)*(.27*deep*far*face)[...,None]
    wob=1+.0022*n1+.0014*n2
    for q,w in((.850,10),(.480,9),(.235,6)): groove(aa(w/2-np.abs(r*wob-q*e),0))
    def wedges(n,off,a0,a1,w0,w1,deep):
        m=np.zeros_like(r)
        for i in range(n):
            a=i*2*math.pi/n+off;al=dx*math.cos(a)+dy*math.sin(a);ac=-dx*math.sin(a)+dy*math.cos(a);half=w0+(w1-w0)*np.clip((al/e-a0)/(a1-a0),0,1)
            end=half-np.abs(ac+1.0*n1+.4*n2);m=np.maximum(m,aa(np.minimum(end,np.minimum(al-a0*e,a1*e-al+np.sqrt(np.clip(half*half-ac*ac,0,None))*.9-half)),0))
        groove(m,deep)
    wedges(28,.07,.545,.800,1.6,9.5,1.0);wedges(14,.12,.285,.430,1.4,6.5,.9)
    sh.lay(aa(.105*e*(1+.01*n1)-r,0),rgb("#BC9A5E"),g,d=2.6,soft=1.6,k=.42,edge=.26)
    groove(aa(noise(W*S,W*S,7*S,31,2)-2.3,0)*face,1.1)                              # pits
    warm=np.clip(noise(W*S,W*S,120*S,5,3)*.05,-.10,.10);bm=body[...,None]
    sh.c=sh.c*(1-bm)+np.clip(sh.c*(1+warm[...,None]*np.float32((1,.75,.45)))*np.clip(1+.13*sun/R0,.86,1.14)[...,None],0,255)*bm
    q=np.random.default_rng(4);N=2600;P=[]
    while len(P)<N: a,b=q.random()*2*math.pi,math.sqrt(q.random())*.98;P.append((W/2+math.cos(a)*b*float(rim(a)),W/2+math.sin(a)*b*float(rim(a))))
    z=q.random(N);pick=q.integers(0,8,N);chips(sh,P,lambda i:1.3+4.4*z[i]**3.4,lambda i:rgb(HUSK[pick[i]])*.97,8,sh=.36,flat=.8,d=1.2)
    return sh.out()
def meal():
    W=900;sh=Sheet(W,W);q=np.random.default_rng(12);X,Y=grid(W,W);sn=lambda a:math.cos(a)*SUN[0]+math.sin(a)*SUN[1]
    lump=noise(W,W,110,41,3);e=lambda a:356*(1+.022*math.sin(2*a+1)+.02*math.sin(5*a+.4)+.012*math.sin(11*a))
    m=np.zeros((W*S,W*S),np.float32);an=np.linspace(0,2*math.pi,300);cv2.fillPoly(m,[np.round(np.stack([[W/2+math.cos(a)*e(a)*.95,W/2+math.sin(a)*e(a)*.95] for a in an])*S).astype(np.int32)],1.0)
    sh.shadow(blur(m,6*S),15,13,.36,(16,24,4));d=np.hypot(X-W/2,Y-W/2);ra=np.clip(d/356,0,1);tone=1.02-.34*ra**1.6*((X-W/2)*SUN[0]+(Y-W/2)*SUN[1])/np.maximum(d,1)
    sh.over(rgb("#8C6A35")*tone[...,None],step(blur(m,9*S)+.12*noise(W*S,W*S,8*S,3,2),.62,.25))
    # a bed of fine meal, then coarser bits, the last few lying loose around the heap
    F=15000;fa=q.random(F)*2*math.pi;fb=np.sqrt(q.random(F))*.99;fz=q.random(F);fc=q.integers(0,4,F)
    chips(sh,[(W/2+math.cos(a)*b*e(a),W/2+math.sin(a)*b*e(a)) for a,b in zip(fa,fb)],lambda i:1.3+1.6*fz[i],lambda i:rgb(["#A07E44","#947038","#B08C50","#8A6630"][fc[i]])*(1.02-.30*fb[i]**1.6*sn(fa[i])),5,sh=.34,d=1)
    N=13000;P=[];K=[];Z=[]
    for i in range(N):
        a=q.random()*2*math.pi;b=q.random()**.5 if i<N*.955 else 1+abs(q.normal())*.075
        x,y=W/2+math.cos(a)*b*e(a),W/2+math.sin(a)*b*e(a);P.append((x,y));Z.append(b);K.append(1.03+.05*lump[int(np.clip(y,0,W-1)),int(np.clip(x,0,W-1))]-.31*min(b,1)**1.6*sn(a))
    order=sorted(range(N),key=lambda i:(Z[i]>1,-Z[i]+q.normal()*.35));mix=["#B08C50","#A98549","#9A773F","#BC9A5E","#8C6A35","#B08C50","#A07E44"];pk=q.random(N);p2=q.integers(0,7,N);p3=q.integers(0,8,N);z=q.random(N)
    chips(sh,[P[i] for i in order],lambda j:1.8+4.4*z[order[j]]**2.8,lambda j:np.clip(rgb(HUSK[p3[order[j]]] if pk[order[j]]<.16 else mix[p2[order[j]]])*K[order[j]],0,250),21,sh=.40,d=1.7)
    return sh.out()

# ---------- tamarind ----------
PW,PH,LOBES=1600,900,6
A,B,C=(150,300),(600,690),(1455,455)                    # the pod hangs along this curve, stem at A
def curve(t): u=1-t;return tuple(u*u*a+2*u*t*b+t*t*c for a,b,c in zip(A,B,C))
_t=np.linspace(0,1,2401);_p=np.stack(curve(_t),1);_l=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(_p,axis=0).T))]);LEN=float(_l[-1])
def at(k):
    """Point and direction at fraction k of the pod's length."""
    t=float(np.interp(k*LEN,_l,_t));x,y=curve(t);x2,y2=curve(t+1e-3);return x,y,math.atan2(y2-y,x2-x)
def width(k):
    k=np.clip(k,0,1);return 121*np.sin(np.pi*np.clip(k*.985+.008,0,1))**.36*(.85+.15*np.abs(np.sin(LOBES*np.pi*k))**.8)*(1-.10*k)
def pod_space():
    from scipy.spatial import cKDTree
    n=2;w,h=PW//n,PH//n;pts=np.stack([a.ravel() for a in np.meshgrid(np.arange(w)*n,np.arange(h)*n)],1).astype(np.float32)
    ks=np.linspace(0,1,1600);P=np.stack(curve(np.interp(ks*LEN,_l,_t)),1);d,i=cKDTree(P).query(pts,workers=4);T=np.gradient(P,axis=0);T/=np.hypot(*T.T)[:,None];r=pts-P[i];v=-r[:,0]*T[i,1]+r[:,1]*T[i,0]
    up=lambda a:blur(cv2.resize(a.reshape(h,w).astype(np.float32),(PW*S,PH*S),interpolation=cv2.INTER_LINEAR),1.2);return up(ks[i]),up(d),up(v)
def relief(sh,m,h,cols,g,light=1.0,d=3.4,soft=2.2,k=.34,wob=0,edge=.17,lo=.12,hi=.95):
    """Stack sheets of paper: each tone is one sheet, cut where the light falls on the form."""
    q=.40+.34*h+lit(blur(h,6*S),light*30*S)+wob;sh.lay(m,rgb(cols[0]),g,d=0,edge=edge)
    for i,c in enumerate(cols[1:]): sh.lay(aa(q-(lo+(hi-lo)*i/(len(cols)-1)),0)*m,rgb(c),g,d=d,soft=soft,k=k,edge=edge,only=m)
CUTS=(.262,.505,.742)
def pod():
    k,dist,v=pod_space();H_,W_=k.shape;w=width(k);g=grain(H_,W_,17);nb=noise(H_,W_,60*S,2,3);ns=noise(H_,W_,14*S,3,3);out={}
    hump=np.abs(np.sin(LOBES*np.pi*k))**.8;u=dist/np.maximum(w,1);body=aa(w*(1+.018*nb+.008*ns)-dist,0)
    # the closed shell
    sh=Sheet(PW,PH);nr=noise(H_,W_,30*S,19,2,2.6);h=np.sqrt(np.clip(1-u*u,0,1))*(.66+.34*hump)+.045*nb*(1-u*.5)+.016*nr
    relief(sh,body,h,["#4A2D14","#5E3B1B","#724A24","#86572B","#996734","#A87541","#B88750","#C99A63"],g,1.25,wob=.010*ns,lo=.08,hi=1.0)
    r=np.random.default_rng(8);N=2300;P=[];D=[]
    for _ in range(N):
        a=r.uniform(.01,.99);b=r.uniform(-1,1);x,y,th=at(a);q=float(width(a))*b*.95;P.append((x-math.sin(th)*q,y+math.cos(th)*q));D.append((th,b))
    # scurf: the rough brown flecks on a ripe shell, running along the pod
    z=r.random(N);pc=r.integers(0,5,N);cs=["#5E3B1B","#C99A63","#7A4C22","#B8854E","#4A2D14"]
    chips(sh,P,lambda i:1.2+4.2*z[i]**2.6,lambda i:rgb(cs[pc[i]])*(1-.15*D[i][1]),9,sh=.30,flat=.7,d=1.1,turn=lambda i:D[i][0],long=.5)
    for j in range(34):                                    # long shallow wrinkles
        a0=r.uniform(.02,.86);L=r.uniform(.03,.10);b=r.uniform(-.78,.78);pts=[]
        for q in np.linspace(0,1,14): a=a0+L*q;x,y,th=at(a);o=float(width(a))*(b+.022*math.sin(q*5+j));pts.append((x-math.sin(th)*o,y+math.cos(th)*o))
        pts=np.array(pts);nr=np.gradient(pts,axis=0);nr=np.stack([-nr[:,1],nr[:,0]],1)/np.hypot(*nr.T)[:,None];tw=(1.7*np.sin(np.linspace(0,math.pi,14))+.2)[:,None]
        scrap(sh,np.concatenate([pts+nr*tw,(pts-nr*tw)[::-1]]),rgb("#5A3718"),0,.3,0,-.10,-.5,.9)
    shell=sh;out["shell"]=(sh.c,sh.a)
    # four broken pieces of that same shell, with the pale torn edge showing
    vv=np.arange(-160,161);jag=[]
    for i in range(3):                                     # a torn line is a function of the distance across the pod, so no loose islands
        q=np.random.default_rng(60+i);kx=np.arange(-160,176,19)+q.uniform(-6,6,18);z=np.interp(vv,kx,q.uniform(-1,1,18)*.014*np.where(np.arange(18)%2,1,-1)+q.uniform(-.004,.004,18));z+=np.interp(vv,np.arange(-160,166,7),q.uniform(-.0022,.0022,47));jag.append(np.interp(v,vv,z).astype(np.float32))
    past=[np.ones_like(k)]+[aa((k-c+jag[i])*LEN,0) for i,c in enumerate(CUTS)]+[np.zeros_like(k)]
    for i in range(4):
        m=body*past[i]*(1-past[i+1]);p=Sheet(PW,PH);p.lay(m,rgb("#DDBB86"),g,d=0,edge=.25);near=np.ones_like(k)
        for j in(i-1,i):
            if 0<=j<3: near=near*step(np.abs((k-CUTS[j]+jag[j])*LEN),6.4+1.8*ns,1.2)
        q=m*near;p.shadow(q,1.6,1,.4,only=m);p.over(shell.c,q);out[f"s{i}"]=(p.c,p.a)
    # the back half of the shell, seen from inside
    sh=Sheet(PW,PH);sh.lay(body,rgb("#5E3B1B"),g,d=0,edge=.2);sh.lay(aa(w*(.965+.02*nb+.012*ns)-dist,0),rgb("#E3C594"),g,d=0,edge=.25)
    inn=aa(w*(.925+.02*nb+.012*ns)-dist,0);hh=-np.sqrt(np.clip(1-(u/.93)**2,0,1))*(.6+.4*hump)+.05*ns
    q=.92+.44*hh+lit(blur(hh,6*S),62*S*.6);sh.lay(inn,rgb("#6A421E"),g,d=0,edge=0)
    for i,c in enumerate(["#7A4E26","#8C5D30","#9F6E3C","#B2814B","#C4955E"]): sh.lay(aa(q-(.44+.11*i)+.02*ns,0)*inn,rgb(c),g,d=2.2,soft=1.6,k=.28,edge=.14,only=inn)
    wall=np.clip(inn-shift(inn,SUN[0]*15*S,SUN[1]*15*S),0,1);sh.over(np.float32((30,14,6)),blur(wall,5*S)*inn*.5);out["back"]=(sh.c,sh.a)
    # six lobes of pulp, each with the hollow its seed leaves
    base=["#2A110A","#3B190E","#4E2313","#632F19","#773B20","#8B4928","#9D5831"];X,Y=grid(PW,PH)
    for i in range(LOBES):
        x,y,th=at((i+.5)/LOBES);dx,dy=X-x,Y-y;a=dx*math.cos(th)+dy*math.sin(th);b=-dx*math.sin(th)+dy*math.cos(th);ry=float(width((i+.5)/LOBES))*.79;rx=LEN/LOBES*.60*(1 if 0<i<5 else .93)
        nl=noise(H_,W_,44*S,100+i,3);nf=noise(H_,W_,10*S,120+i,2,4);e=(np.abs(a/rx)**2.5+np.abs(b/ry)**2.3)**(1/2.4)*(1+.045*nl);m=aa((1-e)*ry,0)
        s=np.hypot(a/(ry*.62),b/(ry*.70))*(1+.03*nl);h=np.sqrt(np.clip(1-e*e,0,1))*.95+.07*nl+.05*nf-.55*np.sqrt(np.clip(1-s*s,0,1))+.08*np.exp(-((s-1.08)/.16)**2)
        p=Sheet(PW,PH);relief(p,m,h,base,g,.95,d=2.6,soft=1.6,k=.40,wob=.03*nf,edge=.15,lo=.12,hi=.96)
        l=lit(blur(h,3*S),30*S);ed=aa(.92-e,0)            # sticky shine: thin cut highlights
        for t,c in((.50,"#B06C3E"),(.62,"#DDA873")): p.lay(aa(l+.05*nf-t,0)*m*ed,rgb(c),g,d=0,edge=0)
        out[f"p{i}"]=(p.c,p.a)
    for i in range(3):                                      # three polished seeds
        dx,dy=X-200-i*200,Y-200;ro=(.2,-.5,.9)[i];a=dx*math.cos(ro)+dy*math.sin(ro);b=-dx*math.sin(ro)+dy*math.cos(ro);rx,ry=(58,60,55)[i],(49,47,50)[i]
        e=(np.abs(a/rx)**2.6+np.abs(b/ry)**2.6)**(1/2.6)*(1+.012*nb);m=aa((1-e)*ry,0);p=Sheet(PW,PH)
        relief(p,m,np.sqrt(np.clip(1-e*e,0,1)),["#1C0B06","#2A130B","#3A1C10","#4C2817","#603521"],g*.5,1.0,d=1.8,soft=1.2,k=.4,edge=.2,lo=.2,hi=1.0)
        # the paler oval every tamarind seed carries on its face, then the shine
        p.lay(aa(.030-np.abs(np.hypot(a/(rx*.62),b/(ry*.6))-1),0)*m,rgb("#7A4A2E"),g*.5,d=.8,soft=.6,k=.4,edge=.2,only=m)
        gx,gy=dx+20,dy+26;p.lay(aa((1-np.hypot((gx*.8-gy*.6)/20,(gx*.6+gy*.8)/8))*8,0),rgb("#D7A98A"),g*.4,d=0,edge=0);p.lay(aa((1-np.hypot((gx-22)/5,(gy+8)/3.2))*4,0),rgb("#B98566"),g*.4,d=0,edge=0)
        out[f"d{i}"]=(p.c,p.a)
    out["sprig"]=sprig();return out
def frond(sh,x,y,th,n,L,bend,cols,size=1.0,shade=False):
    """One feathery tamarind leaf: a curved stalk and pairs of small blunt leaflets."""
    r=np.random.default_rng(abs(int(x*7+y)));P=[];a=th;st=L/n
    for i in range(n*4+1): P.append((x,y,a));x+=math.cos(a)*st/4;y+=math.sin(a)*st/4;a+=bend/(n*4)
    q=np.array([p[:2] for p in P]);nr=np.array([(-math.sin(p[2]),math.cos(p[2])) for p in P]);tw=np.linspace(3.4,1.0,len(P))[:,None]*size
    for i in range(1,n+1):
        px,py,a=P[i*4-1];f=i/n;l=(50-14*abs(f-.45)*2)*size*r.uniform(.93,1.05);wd=l*.135
        for s in(1,-1):
            an=a+s*(1.20-.30*f)+r.uniform(-.07,.07);ux,uy=math.cos(an),math.sin(an);vx,vy=-uy,ux;t=(1-np.cos(np.linspace(0,math.pi,22)))/2;hw=wd*np.clip(4*t*(1-t),0,1)**.34
            ax=np.stack([px+ux*(t*l+2),py+uy*(t*l+2)],1);up=ax+np.outer(hw,(vx,vy));dn=ax-np.outer(hw,(vx,vy));leaf=np.concatenate([up,dn[::-1]])
            if shade: scrap(sh,leaf,(0,0,0),0,.3,0,0,0);continue
            sun=-(vx*SUN[0]+vy*SUN[1]);c=rgb(cols[(i+(s>0))%2]);scrap(sh,leaf,c*(1-.10*sun),4.2,2.2,.30,.30,.22,1.0);scrap(sh,np.concatenate([up,ax[::-1]]),np.clip(c*(1+.16*sun),0,255),0,.3,0,.12,0,.8)
    scrap(sh,np.concatenate([q+nr*tw,(q-nr*tw)[::-1]]),(0,0,0) if shade else rgb("#4E6324"),0 if shade else 2.4,1.4,.3,.25,.2,.8)
OFF=(160,160)                                          # the branch reaches past the corner of the pod's page
def sprig():
    sh=Sheet(PW,PH);x,y=A[0]+OFF[0],A[1]+OFF[1];C1=("#90A954","#7E9743");C2=("#7E9743","#6B8335")
    frond(sh,x+30,y-128,-.62,17,350,.62,C2,1.08);frond(sh,x-20,y-140,-1.25,11,190,-.45,C2,.92)
    def limb(pts,w0,w1,col):
        p=np.array(pts,np.float32);t=np.linspace(0,1,40);q=np.stack([np.interp(t,np.linspace(0,1,len(p)),p[:,j]) for j in(0,1)],1);q=np.stack([np.convolve(np.pad(q[:,j],6,"edge"),np.ones(13)/13,"valid") for j in(0,1)],1);n=np.gradient(q,axis=0);n=np.stack([-n[:,1],n[:,0]],1)/np.hypot(*n.T)[:,None];w=(np.linspace(w0,w1,40)*np.random.default_rng(3).uniform(.92,1.1,40))[:,None]
        scrap(sh,np.concatenate([q+n*w,(q-n*w)[::-1]]),rgb(col),5,3,.32,.3,.28,1.6);scrap(sh,np.concatenate([q-n*w*.1,(q-n*w*.72)[::-1]]),rgb(col)*1.22,0,.3,0,.15,0,.8)
    # the twig, and the short stalk the pod hangs from
    limb([(x-120,y-128),(x-40,y-142),(x+50,y-126),(x+190,y-168)],10,6.5,"#6B4522");limb([(x-18,y-138),(x-22,y-80),(x-12,y-24),(x+16,y+14)],6.5,9.5,"#7A5129")
    an=np.linspace(0,2*math.pi,24,endpoint=False);scrap(sh,np.stack([x-121+4.5*np.cos(an),y-128+9.6*np.sin(an)],1),rgb("#D8B98A"),0,.3,0,.2,.2);scrap(sh,np.stack([x-121+2.2*np.cos(an),y-128+5*np.sin(an)],1),rgb("#B58C58"),0,.3,0,.2,.2)
    frond(sh,x+88,y-138,.16,15,320,.42,C1,1.12);frond(sh,x-66,y-140,-2.75,10,150,.75,C1,.86);return sh.c,sh.a
def pack(out,name="pod",q=80,Wd=2048):
    """Trim every sprite, set them on one sheet and write the positions into tamarind.js."""
    cut={}
    for n,(c,a) in out.items():
        t=Sheet(PW,PH);t.c,t.a=c,a;im=t.out();ys,xs=np.where(im[...,3]>3);x0,x1,y0,y1=xs.min()//2*2,xs.max()+1,ys.min()//2*2,ys.max()+1;f=OFF if n=="sprig" else (0,0);cut[n]=(im[y0:y1,x0:x1],x0-f[0],y0-f[1])
    x=y=row=0;pos={};sheet=np.zeros((4000,Wd,4),np.uint8)
    for n in sorted(cut,key=lambda n:-cut[n][0].shape[0]):
        im,ox,oy=cut[n];h,w=im.shape[:2]
        if x+w>Wd: x=0;y+=row;row=0
        sheet[y:y+h,x:x+w]=im;pos[n]=[int(a) for a in(x,y,w,h,ox,oy)];x+=(w+9)//2*2;row=max(row,(h+9)//2*2)
    sheet=sheet[:y+row];save(name,sheet,q);save(name+"-s",cv2.resize(sheet,(Wd//2,sheet.shape[0]//2),interpolation=cv2.INTER_AREA),q)
    L=[[round(v,4) for v in at((i+.5)/LOBES)]+[round(float(width((i+.5)/LOBES)),1)] for i in range(LOBES)]
    new="/*ART*/"+json.dumps({"at":pos,"lobes":L},separators=(",",":"))+"/*END*/";print(new)
    J=HERE+"/js/tamarind.js";src=open(J,encoding="utf-8").read()
    if "/*ART*/" in src: open(J,"w",encoding="utf-8",newline="\n").write(re.sub(r"/\*ART\*/.*?/\*END\*/",lambda m:new,src,flags=re.S))
def shade():
    """The soft shadow of a branch that stands between the sun and the table."""
    w,h=1400,900;tot=np.zeros((h*S,w*S),np.float32)
    for soft,F in((13,[(-40,150,.10,17,900,.35),(300,-60,.75,15,760,-.3)]),(6.5,[(1430,120,2.75,16,840,-.45),(1180,-60,1.9,14,640,.4)])):
        s=Sheet(w,h)
        for x,y,th,n,L,b in F: frond(s,x,y,th,n,L,b,("#000000",)*2,2.1,True)
        tot=1-(1-tot)*(1-blur(s.a,soft*S)*(.8 if soft>10 else 1))
    im=np.zeros((h//2,w//2,4),np.uint8);im[...,:3]=(43,28,12);im[...,3]=np.clip(cv2.resize(tot,(w//2,h//2),interpolation=cv2.INTER_AREA)*255,0,255);save("leafshade",im,60)
if __name__=="__main__":
    what=sys.argv[1:] or ["cake","meal","pod","shade"]
    if "cake" in what: save("cake",cake(),86)
    if "meal" in what: save("meal",meal(),80)
    if "pod" in what: pack(pod())
    if "shade" in what: shade()

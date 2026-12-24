"""Real mango slices cut out of the client's own photos, and every still made from them. All output goes to media/gl/.

  python src/slices.py cut <folder with the 21 WhatsApp jpegs>   cuts the slices again (atlas.webp, atlas-shadow.webp, atlas part of layout.json)
  python src/slices.py                                           lays the heaps out again and draws every poster from the finished atlas

OUTPUT
  atlas.webp         1024 x 1024 RGBA. 16 real slices lying along x, wide end to the right, straight (not premultiplied) alpha.
                     Colour runs on past the edge of each slice, so filtering and mipmaps cannot pick up a halo.
  atlas-shadow.webp  512 x 512 greyscale. The same slices as a soft blur: use the RED channel as shadow strength. Same UVs as atlas.webp.
  heap-wide|tall     the heap over the flower with one petal corner showing. wide 1600x1000 (left 40% clear), tall 900x1500 (top 36% clear)
  open-wide|tall     the same slices pushed aside, whole flower showing
  flower-wide|tall   eight real slices on white petals. Transparent around the flower: it lies on the yellow of the page without a seam
  dry-1|2|3          900x700, transparent (made for the table colour): drawing of a green mango, eight fresh slices (drawn), the same eight slices dried (the real photo cutouts)
  layout.json        everything WebGL needs to draw exactly what the posters show:
    atlas   {size:1024, shadowSize:512, slices:[{x,y,w,h,len,wid,rgb}]}   x,y,w,h = whole cell in atlas px, padding included. Draw the whole cell.
            len, wid = length and width in atlas px of the slice itself, always centred in its cell. rgb = its average colour, 0-255.
    shadow  {dx,dy,alpha,rgb}   offset in layout units towards (0.58,0.82); strength; colour 0-255. Normal alpha blending with opacity red * alpha.
            The offset is for a slice lying on the heap; multiply dx,dy as it is lifted.
    wide, tall:
      w,h        size of the layout in its own units (= poster pixels). Origin top left, y down.
      fit        [ox,oy] = CSS object-position of the poster. The poster is object-fit:cover, so to land on it exactly:
                   s = max(W/w, H/h);  cssX = x*s + (W - w*s)*ox;  cssY = y*s + (H - h*s)*oy;  every length times s
      media      tall only: the media query that picks tall over wide, the same one the <picture> in homes.py uses
      flower     {x,y,r}  centre and radius of the logo flower: art.py petal path units times r/100
      gap        {petal,x,y,r}  the petal corner left showing in the heap (petal in degrees, clockwise from the top)
      order      column names of the rows in slices
      slices     [i, x,y,a, l, f, b, ox,oy,oa]  bottom slice first (draw shadow, slice, shadow, slice ...)
                 i = atlas slice, x,y = centre, a = turn in radians (clockwise on screen), l = length of the slice in layout units
                 (quad = cell size * l/len), f = 1 or -1 mirrors it top to bottom, b = brightness factor, ox,oy,oa = the opened heap
      A point of the cell lands at: centre + turn(a) * ((point - cell centre) * (1,f) * l/len)
    lay.wide|tall  {w,h,flower,slices:[i,x,y,a,l,f,b,petal]}   the finished slice flower of the last scene, in poster pixels (object-fit:contain, centred)
    dry     {w,h,slices:[i,x,y,a,l,f,b]}   the eight slices of dry-2 and dry-3; fresh slices are 1/0.72 times as wide
"""
import sys,os,glob,json,math,re
import numpy as np, cv2
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H)
from art import MAJ,MIN
OUT=H+"/media/gl/";N=1024;PAD=16;TABLE=(241,242,240);SUN=(251,194,15);LIGHT=(.58,.82)
SHADOW={"dx":7.0,"dy":9.9,"alpha":.74,"rgb":[34,20,8]}
# ---------- cutting: hand outlines (photo pixels) on sorted photos 13 (tan) and 11 (pale) ----------
P={
"A":(13,"232,1010 243,1008 268,1020 292,1030 312,1050 335,1062 352,1078 372,1102 388,1115 402,1128 430,1140 448,1150 458,1165 460,1180 440,1190 430,1193 422,1190 400,1183 375,1170 350,1160 320,1140 300,1125 285,1105 262,1090 250,1070 243,1040"),
"B":(13,"803,987 822,984 850,990 880,1005 910,1024 942,1050 958,1070 972,1095 985,1120 1005,1145 1018,1165 1014,1178 1003,1180 985,1168 965,1145 940,1130 915,1108 893,1088 875,1062 850,1040 825,1015"),
"C":(13,"1132,832 1145,820 1160,820 1182,832 1186,850 1200,872 1215,892 1240,915 1260,935 1280,958 1292,985 1302,1015 1306,1035 1303,1048 1285,1042 1265,1030 1245,1015 1235,1000 1215,995 1205,975 1185,955 1175,930 1165,910 1148,885 1135,860"),
"D":(13,"452,262 470,255 490,268 512,278 524,300 530,320 548,330 560,360 567,390 566,430 560,462 558,478 540,476 518,470 500,455 505,430 497,400 488,380 487,345 475,320 465,290"),
"E":(13,"1318,1072 1340,1053 1375,1051 1410,1054 1440,1064 1475,1078 1500,1088 1530,1098 1553,1114 1552,1141 1525,1136 1490,1130 1450,1122 1420,1117 1385,1107 1350,1093"),
"G":(13,"334,662 350,658 375,663 400,668 430,672 470,676 505,679 540,688 570,697 595,706 613,713 600,722 588,733 560,735 520,732 490,730 455,722 425,716 405,707 385,702 365,696 355,685 340,672"),
"H":(13,"427,820 440,808 465,800 490,783 515,772 545,765 565,757 590,752 610,757 628,765 630,774 615,778 598,772 588,780 583,795 565,804 550,808 528,820 510,832 485,838 455,836 440,832"),
"J":(13,"79,764 80,745 92,722 104,702 125,686 150,680 180,681 205,682 230,684 255,690 280,700 305,709 308,714 290,718 262,721 235,718 205,710 180,707 155,708 135,712 112,722 100,738 90,752"),
"P":(13,"842,812 870,814 905,815 940,816 970,820 1000,818 1020,812 1045,809 1054,822 1056,838 1050,850 1030,857 1005,862 975,860 945,853 910,843 880,833 855,824"),
"Y":(13,"284,358 298,360 302,375 312,392 335,412 355,432 370,450 380,475 392,502 394,520 385,535 360,540 335,538 318,528 314,505 315,480 312,450 302,425 290,400 286,380"),
"AA":(13,"505,271 520,267 545,270 575,280 610,288 640,296 665,307 690,318 702,330 703,342 695,349 675,344 650,336 625,326 600,321 578,315 550,314 535,312 528,300 518,285"),
"R":(13,"1012,304 1028,304 1048,313 1048,325 1035,350 1030,375 1022,395 1015,420 1008,450 1002,480 985,470 965,455 950,440 945,425 953,400 960,375 975,350 990,325"),
"d":(11,"1015,888 1030,868 1050,848 1068,838 1081,840 1077,862 1085,885 1105,908 1125,935 1150,958 1172,985 1185,1010 1197,1045 1195,1065 1186,1078 1168,1068 1150,1050 1138,1020 1112,1000 1085,982 1068,965 1055,945 1042,915"),
"c":(11,"292,680 300,664 325,652 348,642 370,628 395,615 420,607 448,598 460,602 458,615 440,630 418,636 398,642 378,655 358,665 338,674 315,676"),
"j":(11,"1140,742 1165,738 1190,725 1210,702 1235,680 1262,660 1290,640 1308,625 1332,616 1338,640 1350,655 1358,680 1345,692 1318,698 1295,704 1275,712 1262,735 1240,748 1220,765 1200,780 1182,788 1160,778 1148,762"),
"m":(11,"638,692 645,675 660,674 690,685 720,702 745,716 770,730 798,748 808,765 822,785 850,803 875,818 893,832 890,842 870,846 840,840 800,825 775,818 758,793 742,772 720,752 695,737 670,720 650,706")}
KEYS=list(P);K={k:i for i,k in enumerate(KEYS)}
disc=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
def grab(im,s,Z=3,band=4):
    p=np.array([[float(v) for v in q.split(',')] for q in s.split()]);x0,y0=(p.min(0)-24).astype(int);x1,y1=(p.max(0)+24).astype(int);x0,y0=max(0,x0),max(0,y0)
    c=cv2.resize(im[y0:y1,x0:x1],None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC)
    m=np.zeros(c.shape[:2],np.uint8);cv2.fillPoly(m,[np.round((p-[x0,y0]+.5)*Z).astype(int)],255)
    g=np.zeros(m.shape,np.uint8);g[cv2.dilate(m,disc(band*Z))>0]=2;g[m>0]=3;g[cv2.erode(m,disc(band*Z))>0]=1
    cv2.setRNGSeed(1);cv2.grabCut(c,g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
    a=((g==1)|(g==3)).astype(np.uint8)*255;a=cv2.morphologyEx(cv2.morphologyEx(a,cv2.MORPH_OPEN,disc(7)),cv2.MORPH_CLOSE,disc(6))
    n,lb,st,_=cv2.connectedComponentsWithStats(a);a=(lb==1+st[1:,4].argmax()).astype(np.uint8)*255
    a=np.clip((cv2.GaussianBlur(a,(0,0),3.2).astype(np.float32)-158)/70,0,1)            # about one photo pixel inside the edge
    ys,xs=np.nonzero(a>.5);q=np.stack([xs,ys],1).astype(np.float64);mu=q.mean(0);w,v=np.linalg.eigh(np.cov((q-mu).T));d=v[:,1]
    t=(q-mu)@d
    if -t.min()<t.max(): d=-d                                                            # more slice right of the middle: wide end to the right
    r=np.array([[d[0],d[1]],[-d[1],d[0]]]);u=(q-mu)@r.T;lo,hi=u.min(0),u.max(0)
    return c.astype(np.float32),a,r,mu+((lo+hi)/2)@r,(hi-lo+1)/Z
def fill(c,a):
    """colour from well inside the slice, spread outwards over the transparent part"""
    k=cv2.erode(a,disc(2));k=(k>.98).astype(np.float32);o=c*k[...,None];w=k.copy();res=o.copy();done=k.copy()
    for s in (1.2,2.5,5,10,24):
        b=cv2.GaussianBlur(o,(0,0),s);q=cv2.GaussianBlur(w,(0,0),s);t=np.clip(q*12,0,1)*(1-done);res+=t[...,None]*b/np.maximum(q,1e-5)[...,None];done+=t
    return res+(1-done)[...,None]*c[a>.9].mean(0)
def cut(src):
    fs=sorted(glob.glob(src+"/*.jpeg"));I={i:cv2.imdecode(np.fromfile(fs[i],np.uint8),1) for i in(11,13)}
    pap=lambda q:np.median(q.reshape(-1,3)[q.reshape(-1,3).min(1)>205],0)
    I[11]=np.clip(I[11]*(pap(I[13])/pap(I[11])*.955),0,255).astype(np.uint8)     # same white paper in both photos: match its tint
    with ThreadPoolExecutor(8) as ex: G=list(ex.map(lambda k:grab(I[P[k][0]],P[k][1]),KEYS))
    def pack(s):
        X=Y=row=0;pos={}
        for i in sorted(range(len(G)),key=lambda i:-G[i][4][1]):
            w,h=[int(math.ceil((v*s+2*PAD)/2))*2 for v in G[i][4]]
            if X+w>N: X=0;Y+=row;row=0
            if Y+h>N: return None
            pos[i]=(X,Y,w,h);X+=w;row=max(row,h)
        return pos
    s=max(v for v in np.arange(.8,1.8,.01) if pack(v));pos=pack(s);print("atlas scale",round(float(s),2))
    A=np.zeros((N,N,4),np.float32);sh=np.zeros((N,N),np.float32);rows=[]
    for i,(c,a,r,mid,size) in enumerate(G):
        x,y,w,h=pos[i];k=s/3;M=r*k;M=np.c_[M,[w/2-.5,h/2-.5]-M@mid];sm=.45/k if k<1 else 0
        c2=fill(c,a);pre=cv2.GaussianBlur(c2,(0,0),sm*.6);aa=cv2.GaussianBlur(a,(0,0),sm*.8)
        t=cv2.warpAffine(pre,M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);al=np.clip(cv2.warpAffine(aa,M,(w,h),flags=cv2.INTER_LINEAR),0,1)
        t=t+.35*(t-cv2.GaussianBlur(t,(0,0),1.1));A[y:y+h,x:x+w,:3]=np.clip(t,0,255);A[y:y+h,x:x+w,3]=al*255
        b=cv2.GaussianBlur(cv2.copyMakeBorder(al,40,40,40,40,cv2.BORDER_CONSTANT),(0,0),8.5)[40:-40,40:-40]
        e=np.minimum(np.minimum.outer(np.arange(h),np.arange(w)),np.minimum.outer(np.arange(h)[::-1],np.arange(w)[::-1]));sh[y:y+h,x:x+w]=b*np.clip(e/6,0,1)
        ys,xs=np.nonzero(al>.5);m=t[al>.9].mean(0)[::-1]
        rows.append({"x":x,"y":y,"w":w,"h":h,"len":round(float(size[0]*s),1),"wid":round(float(size[1]*s),1),"rgb":[int(round(float(v))) for v in m]})
    rgba=cv2.cvtColor(np.round(A).astype(np.uint8),cv2.COLOR_BGRA2RGBA)
    Image.fromarray(rgba).save(OUT+"atlas.webp",quality=90,method=6,alpha_quality=90,exact=True)
    Image.fromarray(np.round(cv2.resize(sh,(512,512),interpolation=cv2.INTER_AREA)*255).astype(np.uint8)).convert("RGB").save(OUT+"atlas-shadow.webp",quality=75,method=6)
    print("atlas",os.path.getsize(OUT+"atlas.webp"),"shadow",os.path.getsize(OUT+"atlas-shadow.webp"));return {"size":N,"shadowSize":512,"slices":rows}
# ---------- drawing ----------
class Atlas:
    def __init__(s,meta):
        s.m=meta["slices"];a=np.asarray(Image.open(OUT+"atlas.webp").convert("RGBA")).astype(np.float32);b=np.asarray(Image.open(OUT+"atlas-shadow.webp").convert("L")).astype(np.float32)
        b=cv2.resize(b,(N,N),interpolation=cv2.INTER_LINEAR);c=lambda q,i:q[s.m[i]["y"]:s.m[i]["y"]+s.m[i]["h"],s.m[i]["x"]:s.m[i]["x"]+s.m[i]["w"]]
        s.img=[c(a,i) for i in range(len(s.m))];s.sh=[c(b,i)/255 for i in range(len(s.m))]
def put(cv,tex,cx,cy,a,k,f,fn):
    """warp tex (centre at cx,cy, turn a, scale k, mirror f) and hand the covered window to fn(window, warped)"""
    h,w=tex.shape[:2];C,S=math.cos(a)*k,math.sin(a)*k;hw=(abs(C)*w+abs(S)*h)/2+2;hh=(abs(S)*w+abs(C)*h)/2+2
    x0,y0,x1,y1=max(0,int(cx-hw)),max(0,int(cy-hh)),min(cv.shape[1],int(cx+hw)+1),min(cv.shape[0],int(cy+hh)+1)
    if x1<=x0 or y1<=y0: return
    M=np.array([[C,-S*f,0],[S,C*f,0]],np.float64);M[:,2]=[cx-x0-.5,cy-y0-.5]-M[:,:2]@[w/2-.5,h/2-.5]
    fn(cv[y0:y1,x0:x1],cv2.warpAffine(tex,M,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR))
def mix(win,al,rgb): win+=(np.asarray(rgb,np.float32)-win)*al[...,None]
def slice_(cv,at,i,x,y,a,l,f,b,SS,lift=1.,tex=None):
    k=l/at.m[i]["len"]*SS
    put(cv,at.sh[i],(x+SHADOW["dx"]*lift)*SS,(y+SHADOW["dy"]*lift)*SS,a,k,f,lambda w,t:mix(w,t*SHADOW["alpha"],SHADOW["rgb"]))
    def p(w,t): al=t[...,3:]/255;w+=(np.minimum(t[...,:3]*b,255)-w)*al
    put(cv,at.img[i] if tex is None else tex,x*SS,y*SS,a,k,f,p)
def bez(d):
    """points of an art.py petal path (M, C, S, Z only)"""
    pts=[];cur=last=None
    for c,v in re.findall(r"([MCS])([^MCSZ]*)",d):
        n=[float(q) for q in re.findall(r"-?\d*\.?\d+",v)]
        if c=="M": cur=(n[0],n[1]);continue
        for j in range(0,len(n),6 if c=="C" else 4):
            q=n[j:j+(6 if c=="C" else 4)]
            if c=="S": q=[2*cur[0]-last[0],2*cur[1]-last[1]]+q
            for t in np.linspace(0,1,40): u=1-t;pts.append([u**3*cur[e]+3*u*u*t*q[e]+3*u*t*t*q[2+e]+t**3*q[4+e] for e in(0,1)])
            last=(q[2],q[3]);cur=(q[4],q[5])
    return np.array(pts)
PET=[(a,bez(MAJ if a%90==0 else MIN)) for a in range(0,360,45)]
def petals_mask(w,h,fl,SS=1,grow=0):
    m=np.zeros((h*SS,w*SS),np.uint8);k=fl["r"]/100*SS
    for a,p in PET:
        t=math.radians(a);R=np.array([[math.cos(t),-math.sin(t)],[math.sin(t),math.cos(t)]]);q=p@R.T*k+[fl["x"]*SS,fl["y"]*SS]
        cv2.fillPoly(m,[np.round(q*256).astype(np.int32)],255,cv2.LINE_AA,8)
    return cv2.dilate(m,disc(int(grow*SS))) if grow else m
def canvas(w,h,fl,SS,bg,fg):
    cv=np.empty((h*SS,w*SS,3),np.float32);cv[:]=bg;mix(cv,petals_mask(w,h,fl,SS).astype(np.float32)/255,fg);return cv
def save(cv,name,w,h,q,cap):
    im=Image.fromarray(np.clip(np.round(cv2.resize(cv,(w,h),interpolation=cv2.INTER_AREA)),0,255).astype(np.uint8))
    while 1:
        im.save(OUT+name+".webp",quality=q,method=6);n=os.path.getsize(OUT+name+".webp")
        if n<=cap or q<40: break
        q-=3
    print(name,n//1024,"KB q",q)
# ---------- the heap ----------
WEIGHT={"d":.6,"R":.5,"Y":.7,"j":.6,"m":.7,"E":.8,"c":.35}
def layout(kind,at,seed):
    rng=np.random.default_rng(seed);wide=kind=="wide";w,h=(1600,1000) if wide else (900,1500);n=520 if wide else 260
    fl={"x":1120,"y":500,"r":289} if wide else {"x":450,"y":1005,"r":267};pt=315;t=math.radians(pt)
    g=.70*fl["r"];gap={"petal":pt,"x":round(fl["x"]+math.sin(t)*g),"y":round(fl["y"]-math.cos(t)*g),"r":52 if wide else 56}
    lens=(128,178) if wide else (164,212);wt=np.array([WEIGHT.get(k,1) for k in KEYS]);wt/=wt.sum()
    U,V=np.meshgrid(np.linspace(-.5,.5,11),np.linspace(-.5,.5,5));U,V=U.ravel(),V.ravel()
    Q=[]                                                     # sample points that really lie on each slice
    for i,m in enumerate(at.m):
        a=at.img[i][...,3];x=(m["w"]/2+U*m["len"]*.98).astype(int).clip(0,m["w"]-1);y=(m["h"]/2+V*m["wid"]*.94).astype(int).clip(0,m["h"]-1);ok=a[y,x]>90;Q.append(np.stack([U[ok]*m["len"],V[ok]*m["wid"]],1)/m["len"])
    def pts(i,x,y,a,l,f): p=Q[i]*[l,l*f];c,s=math.cos(a),math.sin(a);return np.stack([x+p[:,0]*c-p[:,1]*s,y+p[:,0]*s+p[:,1]*c],1)
    lim=lambda p:(p[:,0].min()>658) if wide else (p[:,1].min()>572)
    if wide: edge=lambda x,y:x>782+92*(1-math.exp(-((y-520)/190)**2))+30*math.sin(y/61+1)+16*math.sin(y/27)   # a loose, wandering edge
    else: edge=lambda x,y:y>655+26*math.sin(x/104+1)+17*math.sin(x/43)
    c8=np.zeros((h//8+30,w//8+30),np.float32);rows=[]
    for j in range(n):
        i=int(rng.choice(len(KEYS),p=wt));l=float(rng.uniform(*lens))*(at.m[i]["len"]/360)**.7;best=None
        stray=wide and j%24==7 or not wide and j%32==7
        for t_ in range(120):
            if t_>=60:
                if best: break
                stray=False
            x,y=(rng.uniform(700,1620),rng.uniform(-20,1020)) if wide else (rng.uniform(42,858),rng.uniform(600,1518));a=float(rng.uniform(-math.pi,math.pi));f=int(rng.choice([-1,1]))
            if edge(x,y)==stray: continue
            p=pts(i,x,y,a,l,f)
            if not lim(p) or (np.hypot(p[:,0]-gap["x"],p[:,1]-gap["y"])<gap["r"]*rng.uniform(.5,1.25)).any(): continue
            q=((p/8)+15).astype(int);v=float(c8[q[:,1].clip(0,c8.shape[0]-1),q[:,0].clip(0,c8.shape[1]-1)].mean())+rng.uniform(0,.12)
            if best is None or v<best[0]: best=(v,x,y,a,f,p)
        if best is None: continue
        _,x,y,a,f,p=best;q=(p/8+15).astype(int);q=q[(q[:,0]>=0)&(q[:,1]>=0)&(q[:,0]<c8.shape[1])&(q[:,1]<c8.shape[0])]
        t8=np.zeros_like(c8);np.add.at(t8,(q[:,1],q[:,0]),1);c8+=np.minimum(cv2.GaussianBlur(t8,(0,0),1.3)*3,1)
        rows.append([i,x,y,a,l,f,.74+.30*(j/n)**.8+rng.uniform(-.045,.045)])
    # opened: push everything out of the flower, away from its centre, and let it bank up in a ridge
    keep=petals_mask(w,h,fl,1,9)>0;k8=keep.astype(np.uint8);cv2.circle(k8,(fl["x"],fl["y"]),int(fl["r"]*.62),1,-1);keep=k8>0;D=fl["r"]*2.0;D0=fl["r"]*.86
    for r in rows:
        i,x,y,a,l,f,_=r;dx,dy=x-fl["x"],y-fl["y"];d=math.hypot(dx,dy);th=math.atan2(dy,dx);ox,oy,oa=x,y,a
        if d<D:
            d2=D0+(D-D0)*(d/D)**1.25;u=1-d/D;tan=th+math.pi/2;tan+=math.pi*round((a-tan)/math.pi);oa=a+(tan-a)*.55*u+float(rng.normal(0,.35))*u
            away=(1 if dy<0 else -1) if wide else (1 if dx>0 else -1)                         # towards the open side, never into the text
            for _ in range(160):
                ox,oy=fl["x"]+math.cos(th)*d2,fl["y"]+math.sin(th)*d2;p=pts(i,ox,oy,oa,l,f);q=p.astype(int);ins=(q[:,0]>=0)&(q[:,1]>=0)&(q[:,0]<w)&(q[:,1]<h)
                if keep[q[ins,1],q[ins,0]].any(): d2+=6;continue
                if not lim(p):
                    th+=away*.05;continue
                break
            else:                                                                           # no luck on its own line: nearest free spot
                bx,by=ox,oy
                for q_ in range(4000):
                    e=rng.uniform(0,2*math.pi);g_=q_*.12;ox,oy=bx+math.cos(e)*g_,by+math.sin(e)*g_;p=pts(i,ox,oy,oa,l,f);q=p.astype(int);ins=(q[:,0]>=0)&(q[:,1]>=0)&(q[:,0]<w)&(q[:,1]<h)
                    if lim(p) and not keep[q[ins,1],q[ins,0]].any(): break
        r+=[ox,oy,oa]
    rd=lambda r:[r[0],round(r[1],1),round(r[2],1),round(r[3],3),round(r[4],1),r[5],round(r[6],3),round(r[7],1),round(r[8],1),round(r[9],3)]
    return {"w":w,"h":h,"fit":[0,.5] if wide else [.5,.2],"media":"" if wide else "(max-width:800px),(max-aspect-ratio:9/10)","flower":fl,"gap":gap,"order":["i","x","y","a","l","f","b","ox","oy","oa"],"slices":[rd(r) for r in rows]}
def poster(kind,L,at,cap=128*1024):
    SS=2
    for name,o in(("heap",0),("open",6)):
        cv=canvas(L["w"],L["h"],L["flower"],SS,TABLE,SUN)
        for i,x,y,a,l,f,b,ox,oy,oa in L["slices"]: slice_(cv,at,i,*((ox,oy,oa) if o else (x,y,a)),l,f,b,SS)
        save(cv,f"{name}-{kind}",L["w"],L["h"],80,cap)
# ---------- the slice flower of the last scene ----------
LAY=[(0,"C"),(45,"D"),(90,"A"),(135,"Y"),(180,"B"),(225,"H"),(270,"G"),(315,"E")]
def lay(kind,at):
    w,h=(1600,1000) if kind=="wide" else (900,1500);fl={"x":w//2,"y":h//2,"r":450 if kind=="wide" else 420};rows=[]
    for p,k in LAY:
        i=K[k];big=p%90==0;t=math.radians(p);l=(.84 if big else .66)*fl["r"];d=(.565 if big else .475)*fl["r"]
        rows.append([i,round(fl["x"]+math.sin(t)*d,1),round(fl["y"]-math.cos(t)*d,1),round(t-math.pi/2+{"D":.05,"H":-.04}.get(k,0),3),round(l,1),-1 if p in(135,225,270) else 1,1.0,p])
    return {"w":w,"h":h,"flower":fl,"slices":rows}
def clear(draw,w,h,name,q,cap,SS=2):
    """draw(canvas) on black and on white, work out colour and opacity from the two, save with transparency"""
    B,W=[np.full((h*SS,w*SS,3),v,np.float32) for v in(0,255)];draw(B);draw(W);B,W=[cv2.resize(v,(w,h),interpolation=cv2.INTER_AREA) for v in(B,W)]
    al=np.clip(1-(W-B).mean(2)/255,0,1);c=np.clip(B/np.maximum(al,.004)[...,None],0,255);im=Image.fromarray(np.dstack([np.round(c),np.round(al*255)]).astype(np.uint8),"RGBA")
    while 1:
        im.save(OUT+name+".webp",quality=q,method=6,alpha_quality=90);n=os.path.getsize(OUT+name+".webp")
        if n<=cap or q<40: break
        q-=3
    print(name,n//1024,"KB q",q)
def flower_poster(kind,L,at):
    def draw(cv):
        mix(cv,petals_mask(L["w"],L["h"],L["flower"],2).astype(np.float32)/255,(255,255,255))
        for r in L["slices"]: slice_(cv,at,*r[:7],2)
    clear(draw,L["w"],L["h"],"flower-"+kind,86,128*1024)
# ---------- how amchoor is made: green mango, fresh slices, dried slices ----------
def noise(h,w,sx,sy,seed):
    n=np.random.default_rng(seed).standard_normal((h,w)).astype(np.float32);n=cv2.GaussianBlur(n,(0,0),sigmaX=sx,sigmaY=sy);return n/n.std()
def shade(z,k):
    """light from the top left on a height map: diffuse 0..1 and a soft gloss"""
    gy,gx=np.gradient(z);n=np.stack([-gx*k,-gy*k,np.ones_like(z)],2);n/=np.linalg.norm(n,axis=2,keepdims=True)
    L=np.array([-.45,-.64,.62]);L/=np.linalg.norm(L);H2=L+[0,0,1];H2/=np.linalg.norm(H2);return n@L,np.clip(n@H2,0,1)
ramp=lambda t,cs:np.stack([np.interp(t,np.linspace(0,1,len(cs)),[c[e] for c in cs]) for e in range(3)],2).astype(np.float32)
MANGO=[(.875,-.06),(.80,-.32),(.56,-.545),(.14,-.625),(-.33,-.545),(-.72,-.32),(-.94,-.03),(-.985,.14),(-.90,.245),(-.72,.30),(-.42,.44),(-.02,.555),(.42,.525),(.74,.33),(.86,.12)]
def smooth(P_,n=40):
    P_=np.array(P_);out=[]
    for i in range(len(P_)):
        a,b,c,d=P_[i-1],P_[i],P_[(i+1)%len(P_)],P_[(i+2)%len(P_)]
        for t in np.linspace(0,1,n,endpoint=False): out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(out)
def dome(q,w,h,step):
    """a smooth round body over any outline: solve a stretched skin under even pressure, then take the root"""
    hh,ww=h//step,w//step;m=np.zeros((hh,ww),np.uint8);cv2.fillPoly(m,[np.round(q/step*256).astype(np.int32)],1,cv2.LINE_8,8);m=m.astype(np.float32);f=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5)**1.0*8
    K_=np.array([[0,.25,0],[.25,0,.25],[0,.25,0]],np.float32)
    for _ in range(3500): f=(cv2.filter2D(f,-1,K_)+.25)*m
    f=cv2.resize(f,(w,h),interpolation=cv2.INTER_CUBIC);return np.sqrt(np.clip(f/f.max(),0,1))
def mango(cv,SS):
    h,w=cv.shape[:2];Y,X=np.mgrid[0:h,0:w].astype(np.float32);t=math.radians(-13);Rm=np.array([[math.cos(t),-math.sin(t)],[math.sin(t),math.cos(t)]]);U_=318*SS;C=np.array([w*.475,h*.565])
    q=smooth(MANGO)@Rm.T*U_+C;m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[np.round(q*256).astype(np.int32)],255,cv2.LINE_AA,8);al=m.astype(np.float32)/255
    u=((X-C[0])*Rm[0,0]+(Y-C[1])*Rm[1,0])/U_;v=((X-C[0])*Rm[0,1]+(Y-C[1])*Rm[1,1])/U_
    for dx,s_,a in((60,30,.36),(24,12,.42)): mix(cv,cv2.GaussianBlur(cv2.warpAffine(al,np.float32([[1,0,dx*LIGHT[0]*SS],[0,1,dx*LIGHT[1]*SS]]),(w,h)),(0,0),s_*SS)*a,SHADOW["rgb"])
    z=dome(q,w,h,6);zz=cv2.GaussianBlur(z,(0,0),3*SS);body=zz*U_*.52+(noise(h,w,34*SS,26*SS,3)*.9+noise(h,w,3*SS,3*SS,8)*.03)*SS
    st=np.array([.835,-.07])@Rm.T*U_+C;dent=np.exp(-((X-st[0])**2+(Y-st[1])**2)/(2*(26*SS)**2));body-=dent*13*SS;d,g=shade(body,1.)
    tone=np.clip(.40+.27*u-.20*v+.07*noise(h,w,55*SS,40*SS,5)+.05*noise(h,w,15*SS,12*SS,6),0,1);c=ramp(tone,[(92,120,52),(116,144,62),(146,166,74),(184,184,86),(212,188,92)])
    lit=.34+.78*np.clip(d*.84+.16,0,1);c=c*lit[...,None]
    r=np.random.default_rng(2);dots=np.zeros((h,w),np.float32)                                # pale pores in the skin
    for _ in range(900):
        pq=np.array([r.uniform(-1,.9),r.uniform(-.65,.6)])@Rm.T*U_+C;cv2.circle(dots,(int(pq[0]*8),int(pq[1]*8)),int(r.uniform(.7,1.5)*SS*8),float(r.uniform(.2,.75)),-1,cv2.LINE_AA,3)
    c+=(cv2.GaussianBlur(dots,(0,0),.5*SS)*np.clip(z*1.2,0,1)*.38)[...,None]*(np.array([222,218,158])*lit[...,None]-c)
    c+=(g**9*.17+g**42*.15)[...,None]*(np.array([250,250,226])-c);c+=(np.clip(.25-d,0,1)*.30)[...,None]*(np.array([150,150,120])-c);c*=(1-.42*dent)[...,None]
    cv+=(np.clip(c,0,255)-cv)*al[...,None]
    def leaf(p0,ang,L_,bend,W_):
        S=np.linspace(0,1,120);th=ang+bend*(S-.2);ax=np.cumsum(np.stack([np.cos(th),np.sin(th)],1),0)*L_/120+p0;nr=np.stack([-np.sin(th),np.cos(th)],1);hw=W_*np.sin(np.pi*S**.82)**.9*(1-.25*S)
        lm=np.zeros((h,w),np.uint8);side=lm.copy();E=lambda k:ax+nr*(hw*k)[:,None];F=lambda q:[np.round(q*256).astype(np.int32)]
        cv2.fillPoly(lm,F(np.r_[E(1),E(-1)[::-1]]),255,cv2.LINE_AA,8);cv2.fillPoly(side,F(np.r_[E(1),ax[::-1]]),255,cv2.LINE_AA,8)
        A_=lm.astype(np.float32)/255;sd=cv2.GaussianBlur(side.astype(np.float32)/255,(0,0),1.2*SS);sh=cv2.GaussianBlur(cv2.warpAffine(A_,np.float32([[1,0,15*SS],[0,1,21*SS]]),(w,h)),(0,0),8*SS);mix(cv,sh*.42,SHADOW["rgb"])
        dist=cv2.distanceTransform((lm>127).astype(np.uint8),cv2.DIST_L2,5)/(W_);vein=np.zeros((h,w),np.float32)
        for k in range(7,108,6):
            for q_ in(-1,1): a_=ax[k];b_=ax[min(119,k+9)]+nr[min(119,k+9)]*hw[min(119,k+9)]*q_*.9;cv2.line(vein,tuple(np.round(a_*16).astype(int).tolist()),tuple(np.round(b_*16).astype(int).tolist()),1.,int(1.1*SS),cv2.LINE_AA,4)
        vein=cv2.GaussianBlur(vein,(0,0),.9*SS);col=ramp(np.clip(sd+.05*noise(h,w,20*SS,20*SS,12),0,1),[(126,152,70),(74,102,42)])*(.84+.30*np.clip(dist,0,.6))[...,None]
        col+=vein[...,None]*.22*(np.array([176,192,112])-col);rib=np.zeros((h,w),np.float32);cv2.polylines(rib,[np.round(ax*16).astype(np.int32)],False,1.,int(2.6*SS),cv2.LINE_AA,4);col+=(cv2.GaussianBlur(rib,(0,0),.5*SS)*.8)[...,None]*(np.array([188,198,122])-col)
        cv[:]=cv+(np.clip(col,0,255)-cv)*A_[...,None]
    e=math.radians(-52);n1=np.array([math.cos(e),math.sin(e)]);tip=st+n1*70*SS+np.array([-5*SS,0])
    leaf(tip-np.array([4*SS,-14*SS]),math.radians(-170),330*SS,.55,44*SS)
    for k in range(70):                                                                       # stem
        f=k/69;q=st-n1*2*SS+n1*f*72*SS+np.array([-5*f*f*SS,0]);rr=(10.5-3.5*f+2.6*(f>.95)+3*max(0,.12-f)/.12)*SS;x0,x1,y0,y1=int(q[0]-20*SS),int(q[0]+20*SS),max(0,int(q[1]-20*SS)),int(q[1]+20*SS);XX,YY=X[y0:y1,x0:x1]-q[0],Y[y0:y1,x0:x1]-q[1]
        aa=np.clip(rr-np.hypot(XX,YY),0,1);l_=np.clip(.80-.36*(XX*.58+YY*.82)/rr,0,1.3)*(1+.07*math.sin(k*2.3));cv[y0:y1,x0:x1]+=(np.array([134,112,66])*l_[...,None]-cv[y0:y1,x0:x1])*aa[...,None]
def fresh(at,i,seed):
    """the slice as it was before drying: same outline, 1/0.72 as wide, smooth wet flesh. Returns RGBA float at 1.5x atlas size"""
    a=at.img[i][...,3]/255;h,w=a.shape;H_,W_=int(h*1.5/.72),int(w*1.5);a=cv2.resize(cv2.copyMakeBorder(a,0,0,0,0,cv2.BORDER_CONSTANT),(W_,H_),interpolation=cv2.INTER_CUBIC)
    m=(cv2.GaussianBlur(a,(0,0),13)>.45).astype(np.float32);m=np.clip((cv2.GaussianBlur(m,(0,0),8)-.5)*9+.5,0,1);D=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5);mx=D.max()
    e=np.clip(D/(mx*.95),0,1);z=np.minimum(D,16)**.5*2.6+e*(1-e)*5+noise(H_,W_,60,2.2,seed)*.16+noise(H_,W_,60,24,seed+9)*1.7+noise(H_,W_,2.4,2.4,seed+5)*.10;z=cv2.GaussianBlur(z,(0,0),1.6);d,g=shade(z,1.)
    c=ramp(np.clip(e*1.25+noise(H_,W_,46,4,seed+3)*.07,0,1),[(166,184,100),(198,208,132),(216,220,154),(228,228,176),(232,231,184)])
    side=np.linspace(-1,1,H_)[:,None]*(1 if seed%2 else -1);sk=np.clip((.20-e)/.08,0,1)*np.clip((side-.12)/.3,0,1);c+=sk[...,None]*.9*(np.array([82,112,40])-c)   # a strip of skin left along one side
    c=c*(.60+.62*np.clip(d,0,1))[...,None];c+=(g**60*.30)[...,None]*(255-c);return np.dstack([np.clip(c,0,255),m*255]).astype(np.float32)
DRY=["C","A","G","D","B","E","m","H"]
def dry_layout(at):
    r=np.random.default_rng(4);rows=[]
    for n,k in enumerate(DRY):
        i=K[k];x=138+(n%4)*208+(18 if n>3 else -6);y=188+(n//4)*326;rows.append([i,x,y,round(-math.pi/2+.20+float(r.uniform(-.12,.12)),3),round(min(300,at.m[i]["len"]*.80),1),1,1.0])
    return {"w":900,"h":700,"slices":rows}
def dry_posters(D,at):
    SS=2;w,h=D["w"],D["h"];T=[fresh(at,r[0],20+n) for n,r in enumerate(D["slices"])]
    def wet(cv):
      for n,(i,x,y,a,l,f,b) in enumerate(D["slices"]):
        t=T[n];k=l/at.m[i]["len"]*SS/1.5;s_=cv2.GaussianBlur(cv2.copyMakeBorder(t[...,3]/255,30,30,30,30,cv2.BORDER_CONSTANT),(0,0),11)
        put(cv,s_,(x+9)*SS,(y+12.7)*SS,a,k,f,lambda W,q:mix(W,q*.62,SHADOW["rgb"]))
        def p(W,q): al=q[...,3:]/255;W+=(q[...,:3]-W)*al
        put(cv,t,x*SS,y*SS,a,k,f,p)
    def dry(cv):
        for r in D["slices"]: slice_(cv,at,*r,SS,1.1)
    clear(lambda cv:mango(cv,SS),w,h,"dry-1",84,80*1024);clear(wet,w,h,"dry-2",84,80*1024);clear(dry,w,h,"dry-3",84,80*1024)
if __name__=="__main__":
    os.makedirs(OUT,exist_ok=True);J=json.load(open(OUT+"layout.json")) if os.path.exists(OUT+"layout.json") else {}
    if sys.argv[1:2]==["cut"]: J["atlas"]=cut(sys.argv[2])
    at=Atlas(J["atlas"]);J["shadow"]=SHADOW;J["wide"]=layout("wide",at,8);J["tall"]=layout("tall",at,5)
    print("slices",len(J["wide"]["slices"]),len(J["tall"]["slices"]))
    J["lay"]={k:lay(k,at) for k in("wide","tall")};J["dry"]=dry_layout(at)
    json.dump(J,open(OUT+"layout.json","w"),separators=(",",":"))
    with ThreadPoolExecutor(4) as ex: [j.result() for j in [ex.submit(poster,"wide",J["wide"],at),ex.submit(poster,"tall",J["tall"],at),ex.submit(flower_poster,"wide",J["lay"]["wide"],at),ex.submit(flower_poster,"tall",J["lay"]["tall"],at),ex.submit(dry_posters,J["dry"],at)]]

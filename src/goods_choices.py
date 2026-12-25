"""Measures the drawings the choices on the tamarind and oilcakes pages are made of, and writes the numbers into js/choices.js:
the outline of every broken piece in pieces-full.webp and where it sat in the whole cake.webp, and the outline of the six seeds in pod-open-seed.webp.
No new pictures. Run after goods_forms.py: python src/goods_choices.py [folder for a check picture]"""
import sys,os,re,json,math,cv2,numpy as np
from PIL import Image
from scipy import ndimage,optimize
H=os.path.dirname(os.path.abspath(__file__));GL=H+"/media/gl/";K=1.05/1.15      # size of the cake in pieces-full (goods_stills.py: grow .075)
full=np.array(Image.open(GL+"pieces-full.webp").convert("RGBA"));cake=np.array(Image.open(GL+"cake.webp").convert("RGBA"));al=full[...,3]
top=(al>250).astype(np.uint8);cv2.polylines(top,[np.array([(486,670),(505,675),(530,686),(556,697)],np.int32)],False,0,3)   # these two pieces lie against each other
lab,n=ndimage.label(ndimage.binary_erosion(top,iterations=1));seed=np.zeros_like(lab);k=0
for i in range(1,n+1):   # neighbours that still touch at a corner come apart when a little more is taken off
    m=lab==i;s=m.sum()
    if s<200: continue
    best=[m]
    for e in range(1,9) if s>8600 else ():
        l,c=ndimage.label(ndimage.binary_erosion(m,iterations=e));z=ndimage.sum(np.ones_like(l),l,range(1,c+1));z=[l==j+1 for j in range(c) if z[j]>2200]
        if len(z)>len(best): best=z
    for q in best: k+=1;seed[q]=k
ids=range(1,k+1)
near=ndimage.distance_transform_edt(seed==0,return_indices=True);own=np.where((al>140)&(near[0]<7),seed[tuple(near[1])],0)
grey=lambda A: cv2.GaussianBlur(cv2.cvtColor(A[...,:3],cv2.COLOR_RGB2GRAY).astype(np.float32),(0,0),1.2)
F,Cg=grey(full),grey(cake);pieces=[]
def outline(m,eps):
    c=max(cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea);return cv2.approxPolyDP(c,eps,True)[:,0,:]
for i in ids:
    m=own==i;ys,xs=np.where(m);cx,cy=xs.mean(),ys.mean();P=outline(m,1.1);rec=dict(cx=round(cx),cy=round(cy),P=P,big=m.sum()>4000,dx=0,dy=0,r=0)
    if rec["big"]:
        q=ndimage.binary_erosion(m,iterations=9);ys,xs=np.where(q);s=max(1,len(xs)//2500);xs,ys=xs[::s].astype(np.float32),ys[::s].astype(np.float32);t=F[ys.astype(int),xs.astype(int)]
        def cost(v):          # piece at home = rotate(r) about its centre + (dx,dy) of the place in the whole cake
            dx,dy,r=v;c,sn=math.cos(r),math.sin(r);X,Y=xs-dx-cx,ys-dy-cy;u=(X*c+Y*sn+cx-450)/K+450;w=(-X*sn+Y*c+cy-450)/K+450
            g=cv2.remap(Cg,u.astype(np.float32)[None],w.astype(np.float32)[None],cv2.INTER_LINEAR)[0];return float(np.abs(g-g.mean()-t+t.mean()).mean())
        a=math.atan2(cy-450,cx-450);best=min(((cost((x,y,math.radians(r))),x,y,math.radians(r)) for x in range(-66,67,6) for y in range(-66,67,6) for r in range(-7,8,1)),key=lambda z:z[0])
        # the best few starts are polished; the drawing has much repetition, so the one with the least error wins
        cand=sorted((cost((x,y,best[3]+e)),x,y,best[3]+e) for x in range(-66,67,3) for y in range(-66,67,3) for e in(0,))[:6]
        res=min((optimize.minimize(cost,z[1:],method="Nelder-Mead",options=dict(initial_simplex=[z[1:],(z[1]+3,z[2],z[3]),(z[1],z[2]+3,z[3]),(z[1],z[2],z[3]+.02)],xatol=.01,fatol=.001)) for z in [best]+cand),key=lambda o:o.fun)
        rec.update(dx=round(res.x[0],1),dy=round(res.x[1],1),r=round(res.x[2],4),err=res.fun)
        print(rec["cx"],rec["cy"],"moved",rec["dx"],rec["dy"],"turned",round(math.degrees(rec["r"]),1),"error",round(res.fun,2),"points",len(P))
    else: print("lump",rec["cx"],rec["cy"],len(P))
    pieces.append(rec)
# the blow: the point all pieces moved away from
A=[];b=[]
for p in pieces:
    if p["big"]: x,y=p["cx"]-p["dx"],p["cy"]-p["dy"];nx,ny=-p["dy"],p["dx"];l=math.hypot(nx,ny) or 1;A.append((nx/l,ny/l));b.append((nx*x+ny*y)/l)
blow=np.linalg.lstsq(np.array(A),np.array(b),rcond=None)[0];print("blow",blow)
# seeds
s,c=(np.array(Image.open(GL+f"pod-open-{n}.webp").convert("RGBA")).astype(int) for n in("seed","clean"));d=np.abs(s-c).max(2)>11;d=ndimage.binary_opening(d,iterations=3);d[:230]=0;seeds=[]
for x in((165,260),(290,420),(455,575),(665,785),(825,950),(1000,1105)):
    m=np.zeros_like(d);m[:,x[0]:x[1]]=d[:,x[0]:x[1]];l,k=ndimage.label(ndimage.binary_dilation(m,iterations=5));z=ndimage.sum(np.ones_like(l),l,range(1,k+1));m&=l==1+int(np.argmax(z));pts=np.argwhere(m)[:,::-1].astype(np.int32);h=cv2.convexHull(pts);h=cv2.approxPolyDP(h,.7,True)[:,0,:]
    (ex,ey),(w,hh),ang=cv2.fitEllipse(cv2.convexHull(pts));seeds.append((round(ex),round(ey),round(max(w,hh)/2,1),round(min(w,hh)/2,1),round(math.radians(ang+(90 if hh>w else 0)),2),h));print("seed",seeds[-1][:5],len(h))
flat=lambda P: [int(v) for q in P for v in q]
DATA=dict(blow=[round(float(v)) for v in blow],pieces=[[p["cx"],p["cy"],p["dx"],p["dy"],p["r"],flat(p["P"])] for p in pieces],seeds=[[*z[:5],flat(z[5])] for z in seeds])
js=json.dumps(DATA,separators=(",",":"));print(len(js),"characters")
f=H+"/js/choices.js";t=open(f,encoding="utf-8").read();t2=re.sub(r"/\*ART\*/.*?/\*END\*/",lambda _:"/*ART*/"+js+"/*END*/",t,flags=re.S);open(f,"w",encoding="utf-8",newline="\n").write(t2)
if len(sys.argv)>1:
    os.makedirs(sys.argv[1],exist_ok=True);json.dump(DATA,open(sys.argv[1]+"/data.json","w"))
    W=np.full((900,900,3),255,np.float32)
    for p in sorted(pieces,key=lambda p:p["cx"]*.58+p["cy"]*.82):
        if not p["big"]: continue
        c,sn=math.cos(p["r"]),math.sin(p["r"]);cx,cy=p["cx"],p["cy"];M=np.array([[c,-sn,cx+p["dx"]-c*cx+sn*cy],[sn,c,cy+p["dy"]-sn*cx-c*cy]],np.float32)
        m=np.zeros((900,900),np.uint8);cv2.fillPoly(m,[p["P"]],255);r=cv2.warpAffine(np.dstack([full[...,:3],m]),M,(900,900),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP);a=r[...,3:]/255;W=W*(1-a)+r[...,:3]*a
    Image.fromarray(W.astype(np.uint8)).save(sys.argv[1]+"/joined.png")

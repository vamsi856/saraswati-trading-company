"""Bakes the maps the sample lab needs from the pile photos. Run: python src/relief.py
gl/relief-<pile>.webp    grey height map: every slice is a small dome, gaps between slices are low, 0 = leftover table to cut away
gl/relief-<pile>-p.webp  lossless piece map: R,G = centre of the slice this pixel belongs to, B = order (low gaps first, 0 = table)
gl/relief-shadow.webp    eight blurred outlines, 128px each, in the order of SAMPLES: the shadow on the table
gl/relief-petals.webp    eight petal-shaped windows for the picker, same order
Only shading and motion come from these. The colours a buyer sees are always the photo's own."""
import os,sys,cv2,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from scipy import ndimage as nd
from content import SAMPLES
HERE=os.path.dirname(os.path.abspath(__file__));IMG=HERE+"/media/img/";OUT=HERE+"/media/gl/";N=640;PAD=.2
def pieces(rgb,a):
    """Watershed from the bright middle of each slice, so the borders follow the real edges in the photo."""
    sm=cv2.pyrMeanShiftFiltering(cv2.cvtColor(rgb,cv2.COLOR_RGB2BGR),8,18)
    L=cv2.cvtColor(sm,cv2.COLOR_BGR2LAB)[...,0].astype(np.float32);rel=L-cv2.GaussianBlur(L,(0,0),28)
    g=cv2.GaussianBlur(rel,(0,0),4);mx=(g==nd.maximum_filter(g,size=17))&a&(g>-6)
    # dark hollows get seeds of their own, or they would flood into one huge piece
    while True:
        d=cv2.distanceTransform((~mx).astype(np.uint8),cv2.DIST_L2,5);d[~a]=0
        if d.max()<30: break
        mx|=(d>=30)&(d==nd.maximum_filter(d,size=45))
    mk,n=nd.label(mx);s=cv2.GaussianBlur(L,(0,0),1);grad=np.hypot(cv2.Sobel(s,cv2.CV_32F,1,0),cv2.Sobel(s,cv2.CV_32F,0,1))
    cost=np.clip(grad*1.2+np.clip(-rel,0,60)*3,0,255).astype(np.uint8);mk=mk.astype(np.int32);mk[~a]=n+1
    ws=cv2.watershed(cv2.merge([cost]*3),mk);ws[(ws<1)|(ws==n+1)]=0
    i=nd.distance_transform_edt(ws==0,return_distances=False,return_indices=True);full=ws[tuple(i)]
    # crumbs under 70px join whatever surrounds them
    size=np.bincount(full.ravel(),minlength=n+1);small=size[full]<70;i=nd.distance_transform_edt(small,return_distances=False,return_indices=True)
    return np.where(a,full[tuple(i)],0),rel
def leftover(im,a):
    """Bits of the grey table that came along with the cutout: pale, colourless, and touching the outside."""
    hsv=cv2.cvtColor(cv2.GaussianBlur(im[...,:3],(0,0),1),cv2.COLOR_RGB2HSV);g=(hsv[...,1]<56)&(hsv[...,2]>112)&(im[...,3]>8)
    g=cv2.morphologyEx(g.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3)))>0;out=cv2.dilate((~a).astype(np.uint8),np.ones((7,7)))>0
    lab,n=nd.label(g);hit=np.unique(lab[out&g]);size=np.bincount(lab.ravel());core=np.isin(lab,[h for h in hit if h and size[h]>60])
    # then follow it into its darker, slightly warmer edge, a few pixels at most
    soft=(hsv[...,1]<96)&(hsv[...,2]>84)
    return cv2.dilate(nd.binary_dilation(core,mask=soft|core,iterations=9).astype(np.uint8),np.ones((3,3)))>0
def bake(k):
    im=np.array(Image.open(f"{IMG}{k}-900.webp"));h,w=im.shape[:2];a=cv2.erode((im[...,3]>200).astype(np.uint8),np.ones((3,3)))>0;bad=leftover(im,a);a&=~bad;rgb=im[...,:3].copy();rgb[~a]=(40,30,20)
    P,rel=pieces(rgb,a);ids=np.unique(P[P>0]);edge=np.zeros_like(a);edge[1:]|=P[1:]!=P[:-1];edge[:,1:]|=P[:,1:]!=P[:,:-1]
    dt=cv2.distanceTransform((~edge).astype(np.uint8),cv2.DIST_L2,5);dome=np.sqrt(1-(1-np.clip(dt/13,0,1))**2)
    lvl=nd.mean(rel,P,ids);rank=np.empty(len(ids));rank[np.argsort(lvl+np.random.default_rng(3).normal(0,5,len(ids)))]=np.linspace(0,1,len(ids))
    level=np.zeros(P.max()+1);level[ids]=rank;level=level[P]
    fine=np.clip(cv2.GaussianBlur(rel,(0,0),1.6),-40,30)/70
    H=np.clip(.08+.42*dome+.3*level+.34*(fine+.3),0,1);H[~a]=.12;H=cv2.GaussianBlur(H.astype(np.float32),(0,0),1.3);H=np.maximum(H,.1);H[bad]=0 # 0 = cut away, .1 and up = keep the photo's own edge
    f=N/max(w,h);S=(round(w*f),round(h*f));Image.fromarray((cv2.resize(H,S,interpolation=cv2.INTER_AREA)*255).astype(np.uint8)).save(f"{OUT}relief-{k}.webp",quality=82,method=6)
    c=np.array(nd.center_of_mass(a,P,ids));T=np.zeros((P.max()+1,3),np.uint8);T[ids,0]=np.round(c[:,1]/w*255);T[ids,1]=np.round(c[:,0]/h*255);T[ids,2]=1+np.round(rank*254)
    # single-pixel spurs cost bytes and never show
    Q=P.astype(np.uint16);M=cv2.medianBlur(Q,5);Q=np.where((Q>0)&(M>0),M,Q)
    Image.fromarray(T[Q]).save(f"{OUT}relief-{k}-p.webp",lossless=True,quality=80,method=4)
    t=round(128*(1-2*PAD));s=np.zeros((128,128),np.float32);q=cv2.resize(im[...,3].astype(np.float32),(t,t),interpolation=cv2.INTER_AREA);o=(128-t)//2;s[o:o+t,o:o+t]=q
    s=cv2.GaussianBlur(s,(0,0),4.2)
    # petal window: the largest solid 2:5 block of photo near the middle
    ph=int(h*.92)
    while True:
        pw=int(ph*.42);y0=np.arange(0,h-ph+1,6);x0=np.arange(0,w-pw+1,6);I=np.pad(np.cumsum(np.cumsum(a.astype(np.int64),0),1),((1,0),(1,0)))
        if len(y0) and len(x0):
            Y,X=np.meshgrid(y0,x0,indexing="ij");fill=(I[Y+ph,X+pw]-I[Y,X+pw]-I[Y+ph,X]+I[Y,X])/(ph*pw);ok=fill>.996
            if ok.any(): d=np.where(ok,(Y+ph/2-h/2)**2+(X+pw/2-w/2)**2,1e9);j=np.unravel_index(d.argmin(),d.shape);y,x=Y[j],X[j];break
        ph=int(ph*.94)
    petal=Image.fromarray(im[y:y+ph,x:x+pw,:3]).resize((132,314),Image.LANCZOS)
    print(k,(w,h),len(ids),"pieces, leftover table",int(bad.sum()),"px;",*(f"{os.path.getsize(f'{OUT}relief-{k}{e}.webp')//1024}KB" for e in("","-p")),"petal",ph,flush=True);return s,petal
if __name__=="__main__":
    os.makedirs(OUT,exist_ok=True);R=list(ThreadPoolExecutor(6).map(bake,[k for k,*_ in SAMPLES]))
    Image.fromarray(np.hstack([r[0] for r in R]).astype(np.uint8)).save(OUT+"relief-shadow.webp",quality=88,method=6)
    s=Image.new("RGB",(132*8,314));[s.paste(r[1],(132*i,0)) for i,r in enumerate(R)];s.save(OUT+"relief-petals.webp",quality=62,method=6)
    print("shadow",os.path.getsize(OUT+"relief-shadow.webp")//1024,"KB petals",os.path.getsize(OUT+"relief-petals.webp")//1024,"KB")

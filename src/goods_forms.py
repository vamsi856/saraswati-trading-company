"""Pictures for the premium product pages, cut from the drawings in media/gl: the opened pod alone (with and without seed),
and small loose bits (cake lumps, tamarind seeds) in the same style. Run after goods_stills.py: python src/goods_forms.py"""
import os,math,random
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageChops
from scipy import ndimage
GL=os.path.dirname(os.path.abspath(__file__))+"/media/gl/"
def save(im,name,q=84): im.save(GL+name+".webp",quality=q,alpha_quality=90,method=6);print(name,im.size,os.path.getsize(GL+name+".webp")//1024,"KB")
# the opened pod with its leaves is one connected shape; the broken shell bits around it are others
box=None
for n in("seed","clean"):
    im=Image.open(GL+f"pod-{n}.webp").convert("RGBA");A=np.array(im);lab,c=ndimage.label(A[...,3]>205);size=ndimage.sum(np.ones_like(lab),lab,range(1,c+1));keep=lab==1+int(np.argmax(size))
    others=ndimage.distance_transform_edt(~((lab>0)&~keep&np.isin(lab,1+np.where(size>400)[0])));near=ndimage.distance_transform_edt(~keep)
    fade=np.clip((34-near)/16,0,1)*np.clip((others-near)/6,0,1);fade[keep]=1;A[...,3]=(A[...,3]*fade).astype("uint8");im=Image.fromarray(A)
    box=box or im.getchannel("A").point(lambda v:255*(v>10)).getbbox();save(im.crop(box),f"pod-open-{n}")
# loose bits: 5 lumps broken from the cake, 5 seeds; second row holds their shadows
C=160;random.seed(4);cake=Image.open(GL+"cake.webp").convert("RGBA");W=Image.new("RGBA",(C*5,C*4))
def put(top,col,row):
    W.paste(top,(col*C,row*C));a=top.getchannel("A").filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(v*.42));s=Image.new("RGBA",(C,C),(20,22,8,0));s.putalpha(a);W.paste(s,(col*C,(row+1)*C))
Z=4
for i in range(5):
    n=7+i%2;R=[56,44,50,38,47][i]*Z;c=C*Z/2;P=[(c+math.cos(k/n*6.283+i)*R*random.uniform(.78,1.12),c-6*Z+math.sin(k/n*6.283+i)*R*.78*random.uniform(.8,1.1)) for k in range(n)]
    P=[q for a,b in zip(P,P[1:]+P[:1]) for q in(a,((a[0]+b[0])/2+random.uniform(-9,9)*Z/3,(a[1]+b[1])/2+random.uniform(-9,9)*Z/3))]
    im=Image.new("RGBA",(C*Z,C*Z))
    d=ImageDraw.Draw(im)
    for k in range(13*Z,0,-Z): d.polygon([(x+k*.35,y+k) for x,y in P],fill=[(62,40,16,255),(87,59,24,255),(107,76,32,255),(128,96,44,255)][min(3,int((13*Z-k)/(3.4*Z)))])
    m=Image.new("L",im.size);ImageDraw.Draw(m).polygon(P,fill=255);u,v=[(250,300),(420,180),(560,420),(330,560),(470,620)][i];tex=cake.crop((u,v,u+C,v+C)).resize(im.size,Image.LANCZOS);im.paste(tex,(0,0),m)
    e=Image.new("RGBA",im.size);ed=ImageDraw.Draw(e);mid=(c,c-6*Z)
    for a,b in zip(P,P[1:]+P[:1]): f=-((a[0]+b[0])/2-mid[0])*.5-((a[1]+b[1])/2-mid[1]);ed.line([a,b],fill=(240,218,168,190) if f>0 else (58,36,12,150),width=3*Z)
    e.putalpha(ImageChops.multiply(e.getchannel("A"),m));im.alpha_composite(e);put(im.resize((C,C),Image.LANCZOS),i,0)
for i in range(5):
    w=C*Z;yy,xx=np.mgrid[0:w,0:w]/w*2-1;t=[.2,-.5,.9,1.6,-1.1][i];x=xx*math.cos(t)+yy*math.sin(t);y=-xx*math.sin(t)+yy*math.cos(t);rx,ry=[(.60,.47),(.55,.46),(.62,.45),(.52,.45),(.58,.49)][i];y2=y/(ry*(1+.16*x/rx));r=(np.abs(x/rx)**2.35+np.abs(y2)**2.35)**(1/2.35)
    h=np.sqrt(np.clip(1-r**2,0,1));gx,gy=x/rx,y2;nx=gx*math.cos(t)-gy*math.sin(t);ny=gx*math.sin(t)+gy*math.cos(t);L=np.clip(-nx*.45-ny*.62+h*.62,0,1);g=np.array([58,27,16])[None,None]*(.42+1.25*L[...,None])
    ring=np.exp(-((r-.62)/.035)**2)[...,None];g=g*(1-.34*ring);hx,hy=nx+.36,ny+.42;spec=np.exp(-(hx**2/.030+hy**2/.012))[...,None];g=g+spec*np.array([190,160,140]);rim_=np.clip((r-.86)/.14,0,1)[...,None]*np.clip(nx*.5+ny*.7,0,1)[...,None];g=g+rim_*np.array([46,24,14])
    a=np.clip((1-r)*w*.22,0,1)*255;im=Image.fromarray(np.dstack([np.clip(g,0,255),a]).astype("uint8"),"RGBA");put(im.resize((C,C),Image.LANCZOS),i,2)
save(W,"bits")
# phone-sized copies for the list of forms
for n,w in(("cake",500),("pieces-full",500),("meal",500),("pod-open-seed",740),("pod-open-clean",740)):
    im=Image.open(GL+n+".webp").convert("RGBA");save(im.resize((w,round(im.height*w/im.width)),Image.LANCZOS),n+"-s",78)

"""Takes the drawings of the amchoor page apart for its story (js/story.js): the mango without leaf and shadow, the same fruit peeled,
the leaf with its stem, and the eight slices (peeled too, unlike dry-2, because the page says that the fruit is peeled first), fresh and dry, each lying along x with the wide end to the right. Run after slices.py: python src/goods_story.py
  media/gl/story-mango.webp   body, leaf and peeled body, 1.25 px per drawing unit      story-cut.webp   dry-2 without the skin, for the still row
  media/gl/story-fresh.webp, story-dry.webp   the same cells in both,
  the dry ones stretched to the width of the fresh ones (1/0.72), so that one can fade into the other inside the same outline.
Also writes the measures into js/story.js between /*ART*/ and /*END*/."""
import os,re,json,math,inspect
import numpy as np,cv2
from PIL import Image
import slices as Z
SS,Q=2,1.25                                      # drawn at 2 like dry-1 (so it is the same fruit), stored at 1.25 px per unit of the 900 x 700 drawing
src=inspect.getsource(Z.mango);BODY="    cv+=(np.clip(c,0,255)-cv)*al[...,None]\n";assert BODY in src and "    def leaf(" in src
def part(code):
    ns=dict(vars(Z));ns["mix"]=lambda *a:None;ns["facets"]=facets;exec(code,ns);W,H=int(900*SS),int(700*SS);o=[]
    for v in(0,255): cv=np.full((H,W,3),v,np.float32);ns["mango"](cv,SS);o.append(cv2.resize(cv,(int(900*Q),int(700*Q)),interpolation=cv2.INTER_AREA))
    B,W_=o;a=np.clip(1-(W_-B).mean(2)/255,0,1);return np.dstack([np.clip(B/np.maximum(a,.004)[...,None],0,255),a*255])
# peeled: pale flesh, no pores, and the long shallow marks the knife leaves from stem to tip
def facets(u,v,al,SS):
    k=np.array(Z.smooth(Z.MANGO));g=np.linspace(-1.02,.92,260);e=[]
    for x in g: q=k[np.abs(k[:,0]-x)<.03][:,1];e.append((q.min(),q.max()) if len(q)>1 else (np.nan,np.nan))
    e=np.array(e);ok=~np.isnan(e[:,0]);lo,hi=[np.interp(u,g[ok],e[ok,i]) for i in(0,1)];th=np.arcsin(np.clip(2*(v-lo)/np.maximum(hi-lo,.02)-1,-1,1))/math.pi+.5   # 0..1 round the visible half
    th=th*9.4+.10*np.sin(u*2.3+1);f=np.floor(th);return th-f,f
PALE=src.split("    def leaf(")[0]
for a,b in (("[(92,120,52),(116,144,62),(146,166,74),(184,184,86),(212,188,92)]","[(172,188,108),(192,206,126),(208,217,142),(220,225,156),(228,228,166)]"),
            (";d,g=shade(body,1.)",";F_,N_=facets(u,v,al,SS);body-=4*F_*(1-F_)*2.5*(1+.3*np.sin(N_*1.7+u*3))*SS*np.clip(z*1.6-.1,0,1);d,g=shade(cv2.GaussianBlur(body,(0,0),1.6*SS),1.)"),
            ("lit=.34+.78*","lit=.60+.48*"),("range(900)","range(0)"),("c*=(1-.42*dent)","c*=(1-.24*dent)"),
            ("    c+=(g**9*.17","    c=c*(1+.022*np.sin(N_*2.4))[...,None]+(np.exp(-np.minimum(F_,1-F_)*20)*.10+.22*np.clip(.35-d,0,1))[...,None]*(np.array([150,176,80])*lit[...,None]-c)\n    c+=(g**9*.17")):
    assert PALE.count(a)==1,a;PALE=PALE.replace(a,b)
cut_=inspect.getsource(Z.fresh);SKIN=re.search(r";c\+=sk\[.*?-c\)",cut_)[0];ns_=dict(vars(Z));exec(cut_.replace(SKIN,""),ns_);fresh=ns_["fresh"]
ns_["clear"]=lambda f,w,h,name,*a:name=="dry-2" and Z.clear(f,w,h,"story-cut",*a);exec(inspect.getsource(Z.dry_posters),ns_)
def crop(im,pad=3):
    ys,xs=np.nonzero(im[...,3]>2);x0,y0,x1,y1=xs.min()-pad,ys.min()-pad,xs.max()+pad+1,ys.max()+pad+1;return im[y0:y1,x0:x1],x0,y0
def save(im,name,q=84,cap=96*1024):
    while 1:
        Image.fromarray(np.round(im).astype(np.uint8),"RGBA").save(Z.OUT+name,quality=q,method=6,alpha_quality=90);n=os.path.getsize(Z.OUT+name)
        if n<=cap: break
        q-=3
    print(name,im.shape[1],"x",im.shape[0],n//1024,"KB q",q)
body,bx,by=crop(part(src.split("    def leaf(")[0]));leaf,lx,ly=crop(part(src.replace(BODY,"")))
h,w=body.shape[:2];lh,lw=leaf.shape[:2];sheet=np.zeros((h+lh+h,max(w,lw),4),np.float32);sheet[:h,:w]=body;sheet[h:h+lh,:lw]=leaf
sheet[h+lh:,:w]=np.maximum(part(PALE),0)[by:by+h,bx:bx+w];save(sheet,"story-mango.webp")
art={"q":Q,"body":[0,0,w,h,round(bx/Q,1),round(by/Q,1)],"leaf":[0,h,lw,lh,round(lx/Q,1),round(ly/Q,1)],"bare":h+lh}
# eight slabs, cut across: k = 0 at the stem end. In a frame turned by CUT, x runs along the cut (up), y across it (to the right)
CUT=-1.33;c,s=math.cos(CUT),math.sin(CUT);ys,xs=np.nonzero(body[...,3]>128);X=(xs+bx)/Q-450;Y=(ys+by)/Q-350;U=X*c+Y*s;V=-X*s+Y*c
lo,hi=V.min(),V.max();cuts=[hi-(hi-lo)*f for f in(0,.155,.275,.39,.505,.62,.735,.855,1)];slabs=[]
for k in range(8):
    b,a=cuts[k],cuts[k+1];m=(V<=b)&(V>=a);face=a if k<7 else b;e=np.abs(V-face)<1.2;slabs.append([round(float(v),1) for v in(a,b,U[m].min(),U[m].max(),U[e].min(),U[e].max())])
art["cut"]=CUT;art["slabs"]=slabs                # [from, to across the cut, ends of the slab along it, ends of its cut face along it]
# the lines between the five strips of peel, stem to tip, in the same turned frame: like the lines on a globe, so the outer strips look narrower
t_=math.radians(-13);k=np.array(Z.smooth(Z.MANGO));E=np.linspace(.90,-1.0,24);lines=[]
edge=lambda x,top:[q for q in [k[np.abs(k[:,0]-x)<.022][:,1]] for q in [q.min() if top else q.max()]][0]
lo_=np.array([edge(np.clip(x,-.97,.86),1) for x in E]);hi_=np.array([edge(np.clip(x,-.97,.86),0) for x in E])
for f in np.sin(np.radians([-90,-49,-16,17,50,90])):
    y_=(lo_+hi_)/2+(hi_-lo_)/2*f*1.0;p_=np.stack([E,y_],1)*318;X=p_[:,0]*math.cos(t_)-p_[:,1]*math.sin(t_)+900*.475-450;Y=p_[:,0]*math.sin(t_)+p_[:,1]*math.cos(t_)+700*.565-350
    lines.append([[round(float(a)),round(float(b))] for a,b in zip(X*c+Y*s,-X*s+Y*c)])
art["lines"]=lines
p_=k[::25]*.994*318;X=p_[:,0]*math.cos(t_)-p_[:,1]*math.sin(t_)+900*.475-450;Y=p_[:,0]*math.sin(t_)+p_[:,1]*math.cos(t_)+700*.565-350;art["round"]=[[round(float(a)),round(float(b))] for a,b in zip(X*c+Y*s,-X*s+Y*c)]   # its outline
# slices
at=Z.Atlas(json.load(open(Z.OUT+"layout.json"))["atlas"]);L=Z.dry_layout(at)["slices"];PX=400/300;cells=[]
for n,(i,x,y,a,l,f,b) in enumerate(L):
    wet=fresh(at,i,20+n);H_,W_=wet.shape[:2];dry=cv2.resize(at.img[i],(W_,H_),interpolation=cv2.INTER_CUBIC);k=l/at.m[i]["len"]*PX/1.5;sz=(round(W_*k),round(H_*k));o=[]
    for t in(wet,dry):
        t=np.clip(t,0,255);al=t[...,3:]/255;p=cv2.resize(np.dstack([t[...,:3]*al,al]),sz,interpolation=cv2.INTER_AREA);o.append(np.dstack([np.clip(p[...,:3]/np.maximum(p[...,3:],.004),0,255),p[...,3]*255]))
    cells.append((o,a))
CW=max(o[0].shape[1] for o,_ in cells)+4;CH=max(o[0].shape[0] for o,_ in cells)+4;S=[np.zeros((CH*4,CW*2,4),np.float32) for _ in(0,1)];rows=[]
for n,(o,a) in enumerate(cells):
    X0,Y0=n%2*CW,n//2*CH;h_,w_=o[0].shape[:2];dx,dy=(CW-w_)//2,(CH-h_)//2
    for sh,t in zip(S,o): sh[Y0+dy:Y0+dy+h_,X0+dx:X0+dx+w_]=t
    ys,xs=np.nonzero(o[0][...,3]>128);A=o[0][...,3]>128;q=np.linspace(0,CW,24)-dx   # and where its two long edges run, at 24 places from end to end, in drawing units
    e=[[(np.nonzero(A[:,int(np.clip(v,xs.min()+3,xs.max()-3))])[0][[0,-1]]-h_/2)/PX for v in q][k_] for k_ in range(24)];rows.append([round(float(np.ptp(xs))+1),round(float(np.ptp(ys))+1),a,[round(float(v[0])) for v in e],[round(float(v[1])) for v in e]])
ns_["dry_posters"](Z.dry_layout(at),at);save(S[0],"story-fresh.webp");save(S[1],"story-dry.webp")
art.update(cell=[CW,CH],px=round(PX,4),slices=rows)     # [length, width in sheet px, turn on the table, upper edge, lower edge]
P=Z.H+"/js/story.js";t=open(P,encoding="utf-8").read();n=re.sub(r"/\*ART\*/.*?/\*END\*/",lambda _:"/*ART*/"+json.dumps(art,separators=(",",":"))+"/*END*/",t,flags=re.S)
if n!=t: open(P,"w",encoding="utf-8",newline="\n").write(n)
print(json.dumps(art))

"""One-off: turns the client's photos and cutouts into web sizes. Usage: images.py <folder with cutN.png> <folder with jpegs>"""
import sys,glob,os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
cuts,raw=sys.argv[1:3]; out=os.path.join(os.path.dirname(os.path.abspath(__file__)),"media","img")
CUT={"light":17,"broad":18,"dark":7,"golden":12,"red":4,"pale":15,"halves":14,"mixed":19}
FULL={"close-pale":11,"close-tan":13,"close-grey":20}
fs=sorted(glob.glob(raw+"/*.jpeg")); jobs=[]
for k,i in CUT.items():
    im=Image.open(f"{cuts}/cut{i}.png"); im.load()
    for w in (480,900,1500): jobs.append((im,f"{k}-{w}.webp",w))
for k,i in FULL.items():
    im=Image.open(fs[i]).convert("RGB")
    for w in (800,1600): jobs.append((im,f"{k}-{w}.webp",w))
def go(j):
    im,n,w=j; im=im.copy(); im.thumbnail((w,w),Image.LANCZOS); im.save(f"{out}/{n}",quality=78,method=5); return n,im.size
with ThreadPoolExecutor(6) as ex: 
    for r in ex.map(go,jobs): print(*r)

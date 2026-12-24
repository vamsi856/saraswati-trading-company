"""Cuts ten real slices out of the close-up photo for the scale, the loose slices on inner pages and the FAQ markers.
Run once: python src/goods.py  ->  media/gl/slices-10.webp : 5 x 4 cells of 260 x 120 px. Rows 1-2 slices, rows 3-4 their soft shadows."""
import os,math,cv2,numpy as np
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));CW,CH=260,120
im=np.array(Image.open(H+"/media/img/close-tan-1600.webp").convert("RGB"))
P=[[(228,1012),(245,1008),(285,1025),(318,1055),(355,1080),(390,1115),(440,1145),(457,1165),(460,1185),(445,1197),(428,1198),(420,1190),(385,1178),(345,1160),(300,1125),(262,1090),(248,1055),(240,1030)],
[(1130,830),(1148,819),(1178,835),(1185,852),(1215,890),(1250,930),(1278,960),(1295,995),(1307,1040),(1300,1048),(1270,1038),(1248,1015),(1235,1003),(1220,990),(1205,965),(1180,945),(1165,920),(1155,895),(1140,865)],
[(466,264),(482,268),(513,285),(527,318),(545,330),(560,365),(569,400),(562,440),(558,474),(530,470),(505,455),(498,420),(486,360),(472,300)],
[(1349,948),(1385,937),(1420,946),(1450,966),(1500,991),(1550,1017),(1588,1042),(1596,1080),(1590,1138),(1550,1118),(1500,1076),(1450,1062),(1415,1053),(1385,1020),(1360,985)],
[(1316,1068),(1345,1054),(1400,1060),(1450,1064),(1495,1078),(1536,1102),(1551,1120),(1550,1137),(1500,1130),(1440,1113),(1390,1101),(1340,1086)],
[(655,356),(675,357),(698,374),(719,376),(719,400),(750,436),(790,456),(850,471),(884,493),(870,506),(830,510),(780,495),(740,472),(700,440),(665,403),(657,375)],
[(505,267),(560,269),(620,284),(665,301),(695,316),(703,340),(690,347),(650,335),(610,320),(570,318),(545,315),(535,300)],
[(803,981),(830,986),(870,1001),(910,1026),(950,1051),(975,1090),(995,1130),(1015,1160),(1008,1177),(990,1165),(960,1145),(925,1118),(890,1085),(860,1052),(830,1030),(806,1002)],
[(703,330),(760,292),(820,264),(870,257),(918,269),(915,275),(860,285),(790,300),(740,325),(705,337)],
[(1003,425),(1050,411),(1075,382),(1110,371),(1130,391),(1120,430),(1085,460),(1050,484),(1012,490),(1002,462)]]
sheet=Image.new("RGBA",(CW*5,CH*4))
for k,p in enumerate(P):
    p=np.array(p,np.int32);x0,y0=p.min(0)-14;x1,y1=p.max(0)+14;x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,1600),min(y1,1200)
    c=im[y0:y1,x0:x1].copy();m=np.zeros(c.shape[:2],np.uint8);cv2.fillPoly(m,[p-[x0,y0]],255)
    inn=cv2.erode(m,np.ones((11,11),np.uint8));out=cv2.dilate(m,np.ones((7,7),np.uint8))
    g=np.where(inn>0,1,np.where(out==0,0,np.where(m>0,3,2))).astype(np.uint8)
    cv2.grabCut(cv2.cvtColor(c,cv2.COLOR_RGB2BGR),g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
    a=((g==1)|(g==3)).astype(np.uint8)*255;a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    n,lb,st,_=cv2.connectedComponentsWithStats(a);a=(lb==1+st[1:,4].argmax()).astype(np.uint8)*255
    cs,_=cv2.findContours(a,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);a[:]=0;cv2.drawContours(a,[max(cs,key=cv2.contourArea)],-1,255,-1)  # no pinholes
    a=cv2.GaussianBlur(cv2.erode(a,np.ones((3,3),np.uint8)),(0,0),.9)
    # lay it flat along its length, then fit the cell
    ys,xs=np.where(a>128);q=np.stack([xs,ys],1).astype(np.float32);mu,ev=cv2.PCACompute(q,None)[:2];th=math.degrees(math.atan2(ev[0,1],ev[0,0]))
    if th>90: th-=180
    if th<-90: th+=180
    z=q-mu;L=np.ptp(z@ev[0]);W=np.ptp(z@ev[1]);s=min(224/L,96/W,1.35)
    M=cv2.getRotationMatrix2D((float(mu[0,0]),float(mu[0,1])),th,s)
    r=cv2.transform((q)[None],M)[0];M[:,2]+=np.array([CW/2,CH/2])-(r.min(0)+r.max(0))/2
    rgb=cv2.inpaint(c,(a<200).astype(np.uint8),3,cv2.INPAINT_TELEA)  # no dark or white fringe
    C=cv2.warpAffine(rgb,M,(CW,CH),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);A=cv2.warpAffine(a,M,(CW,CH),flags=cv2.INTER_CUBIC)
    C[A==0]=0;sheet.paste(Image.fromarray(np.dstack([C,A])),((k%5)*CW,(k//5)*CH))
    S=cv2.GaussianBlur(A,(0,0),4.5);sheet.paste(Image.fromarray(np.dstack([np.full_like(C,0)+np.array([38,30,16],np.uint8),(S*.62).astype(np.uint8)])),((k%5)*CW,(2+k//5)*CH))
sheet.save(H+"/media/gl/slices-10.webp",quality=84,method=6,alpha_quality=80);print(os.path.getsize(H+"/media/gl/slices-10.webp"))

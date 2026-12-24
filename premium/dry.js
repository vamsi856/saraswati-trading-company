/* Scene 2, "You be the sun", and the rake that opens scene 3. A plug-in for table.js (window.TableScenes 'dry').

   One number, e (0..1), runs the whole film and runs it backwards just as well:
     0-PEEL   a green mango; five strips of skin roll off it          PEEL-CUT  it parts into eight slabs that tip over and fan out
     CUT-BACK the camera pulls back over rows of the same slices      BACK-DONE a sun crosses the table and dries them; then they lie still
   e follows the scroll. Swiping over the mango pushes e ahead of the scroll (see anchor), rubbing dries slices by hand.
   There is only one sun: scrolling carries it across, a finger or mouse takes it over.
   ctx.rake 0..1 then draws a wooden rake over the table: it gathers the dry slices onto the spot where lots.js grows the real pile.

   window.Dry = { state(), clear() }   window event 'dry' {detail:{step:0|1|2, dry:0..1}} whenever the caption changes. */
(() => {
  const S = window.Stage, st = document.querySelector('.s-dry'), cv = document.getElementById('table-gl'); if (!S || !S.live || !st || !cv) return;
  const PEEL = .17, CUT = .34, BACK = .46, DONE = .9, STR = 16, TAU = Math.PI * 2, { clamp, map, lerp } = S;
  const io = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, ss = t => t * t * (3 - 2 * t), out3 = t => 1 - (1 - t) ** 3;
  const mulberry = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const caps = [...st.querySelectorAll('.caps li')], words = st.querySelector('.words'), stage = document.getElementById('stage');

  /* ---------- the mango: one outline (the same as in slices.py), oval across, cut lengthwise in eight ---------- */
  const OUT = [[.875, -.06], [.80, -.32], [.56, -.545], [.14, -.625], [-.33, -.545], [-.72, -.32], [-.94, -.03], [-.985, .14], [-.90, .245], [-.72, .30], [-.42, .44], [-.02, .555], [.42, .525], [.74, .33], [.86, .12]];
  const V = [-.622, -.42, -.285, -.155, -.03, .095, .22, .345, .552], G = 512, U0 = -.984, U1 = .878, cen = new Float32Array(G + 1), wid = new Float32Array(G + 1);
  (() => { const q = []; for (let i = 0; i < 15; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => OUT[(i + k + 15) % 15]); for (let j = 0; j < 30; j++) { const t = j / 30, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); q.push([f(0), f(1)]) } }
    for (let g = 0; g <= G; g++) { const u = lerp(U0, U1, g / G); let lo = 9, hi = -9; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if ((a[0] - u) * (b[0] - u) > 0 || a[0] === b[0]) continue; const y = a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); lo = Math.min(lo, y); hi = Math.max(hi, y) } cen[g] = lo > 8 ? cen[g - 1] : (lo + hi) / 2; wid[g] = lo > 8 ? .004 : Math.max(.004, (hi - lo) / 2) } })();
  const at = (A, u) => { const f = clamp((u - U0) / (U1 - U0)) * G, i = Math.min(G - 1, f | 0); return A[i] + (A[i + 1] - A[i]) * (f - i) }, C = u => at(cen, u), Wd = u => at(wid, u), FLAT = .84, Hh = u => Wd(u) * FLAT;
  const Zat = (u, v) => Hh(u) * Math.sqrt(Math.max(0, 1 - ((v - C(u)) / Wd(u)) ** 2));
  const range = v => { let a = -1, b = -1; for (let g = 0; g <= G; g++) if (Math.abs(v - cen[g]) < wid[g]) { if (a < 0) a = g; b = g } return [lerp(U0, U1, a / G), lerp(U0, U1, b / G)] };
  const normal = (u, v, z) => { const F = (a, b, c) => ((b - C(a)) / Wd(a)) ** 2 + (c / Hh(a)) ** 2, h = .006, n = [(F(u + h, v, z) - F(u - h, v, z)) / 2 / h, (F(u, v + h, z) - F(u, v - h, z)) / 2 / h, (F(u, v, z + h) - F(u, v, z - h)) / 2 / h], l = Math.hypot(...n) || 1; return n.map(x => x / l) };
  // the cut face each slab turns up: the one nearer the middle, so the two halves open like a book
  const face = V.slice(0, 8).map((v, i) => i < 4 ? V[i + 1] : v), sect = face.map(v => { const [a, b] = range(v); let m = 0; for (let k = 0; k <= 96; k++) m = Math.max(m, Zat(lerp(a, b, k / 96), v)); return { v, a, b, m, mid: (a + b) / 2, half: (b - a) / 2 } });
  const mids = V.slice(0, 8).map((v, i) => (v + V[i + 1]) / 2);

  /* ---------- shaders ---------- */
  const NOISE = `float h1(vec2 p){uvec2 q=uvec2(ivec2(p))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;n^=n>>15;return float(n>>8)/16777216.;}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}`;
  // wet mango flesh: greener towards the skin, one dark strip of skin left along one long side, soft fibres along the slice, one wet
  // highlight on the side of the light. q along and across, e 0 at the rim .. 1 in the middle, b light on the rim, sd a random number per slice
  const FLESH = `vec3 flesh(vec2 q,float e,float b,float sd,vec2 l){
 float fib=vn(vec2(q.x*1.7+sd*31.,q.y*9.+sd*17.))-.5,fine=vn(vec2(q.x*3.+sd*7.,q.y*24.+sd*5.))-.5,blot=vn(vec2(q.x*2.6+sd*11.,q.y*2.2+sd*3.))-.5;float t=clamp(e*1.15+blot*.34+fib*.12,0.,1.);
 vec3 c=mix(vec3(.650,.720,.390),vec3(.815,.838,.560),smoothstep(0.,.30,t));c=mix(c,vec3(.905,.900,.705),smoothstep(.25,.95,t));c*=1.+fib*.075+fine*.045+blot*.05;
 float rim=1.-smoothstep(0.,.34,e),sg=sd>.5?1.:-1.;c*=1.+b*.24*rim;c+=vec3(.95,1.,.75)*.13*(1.-smoothstep(0.,.13,abs(e-.13)))*max(b,0.);
 float sk=(1.-smoothstep(.12,.21+.06*blot,e))*smoothstep(.10,.42,q.y*sg+.12*fib);c=mix(c,vec3(.315,.430,.150)*(1.+b*.35+fine*.3),sk*.92);
 l/=length(l)+1e-6;vec2 h=q-l*vec2(.34,.36)-vec2((sd-.5)*.5,0.);float w=exp(-(h.x*h.x*3.4+h.y*h.y*13.))*(1.-.55*smoothstep(-.1,.32,fib+blot*.8));c+=vec3(1.,1.,.96)*w*.2*smoothstep(.12,.4,e);return c;}`;
  const V_SOLID = `precision highp float;in vec3 position,aN;in vec4 aK;in vec2 aE;uniform mat4 projectionMatrix,modelViewMatrix;uniform vec4 uP[9],uR[9];uniform vec3 uM[9];uniform float uU;out vec3 vN,vT,vL,vV;out vec4 vK;out vec2 vE;out float vH;
void main(){int i=int(aK.x+.5);vec4 P=uP[i],R=uR[i];vec3 s=R.yzw,l=(position-uM[i])*uU*s,n=normalize(aN/max(s,vec3(.01))),t=vec3(0.,1.,0.);float c=cos(R.x),d=sin(R.x),a=cos(P.w),b=sin(P.w);
 l=vec3(l.x,l.y*c-l.z*d,l.y*d+l.z*c);n=vec3(n.x,n.y*c-n.z*d,n.y*d+n.z*c);t=vec3(0.,c,d);
 l=vec3(l.x*a-l.y*b,l.x*b+l.y*a,l.z);vN=vec3(n.x*a-n.y*b,n.x*b+n.y*a,n.z);vT=vec3(-t.y*b,t.y*a,t.z);
 vec3 w=l+P.xyz;vL=position;vK=aK;vE=aE;vH=w.z;vec4 mv=modelViewMatrix*vec4(w,1.);vV=vec3(-mv.x,mv.y,-mv.z);gl_Position=s.x<.002?vec4(2.,2.,2.,1.):projectionMatrix*mv;}`;
  const SKIN = `const vec3 LT=vec3(-.4506,-.6408,.6208),HV=vec3(-.2503,-.3560,.9003);
vec3 ramp5(float t){t=clamp(t,0.,1.)*4.;vec3 a=vec3(.361,.471,.204),b=vec3(.455,.565,.243),c=vec3(.573,.651,.290),d=vec3(.722,.722,.337),e=vec3(.831,.737,.361);return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):t<3.?mix(c,d,t-2.):mix(d,e,t-3.);}
vec3 skin(vec3 l,float th,vec3 N){vec2 k=mat2(.8,.6,-.6,.8)*vec2(l.x,th*.55);float n1=vn(k*3.1+4.)-.5,n2=vn(k*9.+9.)-.5,n3=vn(k*26.)-.5;float tone=.42+.27*l.x-.20*l.y+.34*n1+.16*n2+.05*n3;
 float d=dot(N,LT),g=max(dot(N,HV),0.);vec3 c=ramp5(tone);float lit=.34+.78*clamp(d*.84+.16,0.,1.);c*=lit;
 vec2 pc=k*34.,ip=floor(pc);vec2 o=vec2(h1(ip),h1(ip+71.))*.7+.15;float dot_=1.-smoothstep(.05,.05+.10*h1(ip+33.)+fwidth(pc.x)*.7,length(fract(pc)-o));c=mix(c,vec3(.87,.855,.62)*lit,dot_*.42*step(.45,h1(ip+17.)));
 c=mix(c,vec3(.98,.98,.886),pow(g,9.)*.17+pow(g,48.)*.24);c=mix(c,vec3(.588,.588,.47),clamp(.25-d,0.,1.)*.22);return c;}`;
  const F_SOLID = `precision highp float;in vec3 vN,vT,vL,vV;in vec4 vK;in vec2 vE;in float vH;out vec4 O;uniform float uF[5],uAll,uRest,uAO;
${NOISE}${FLESH}${SKIN}
void main(){vec3 N=normalize(vN),c;float a=1.;
 if(vK.y>2.5){float s=vK.z;vec3 w=mix(vec3(.53,.44,.26),vec3(.36,.28,.16),s);c=w*(.55+.6*clamp(dot(N,LT),0.,1.))*(1.+.18*(vn(vec2(vK.w*14.,s*5.))-.5));}
 else if(vK.y>1.5){float x=vK.z,y=vK.w;if(N.z<0.)N=-N;float m=abs(y);float v=abs(fract((x*9.-m*1.5))-.5);float vein=(1.-smoothstep(.0,.07+fwidth(x*9.),v))*smoothstep(1.,.4,m)*.5,rib=1.-smoothstep(.02,.075,m*(.3+sin(3.14*clamp(x,0.,1.))));
  c=mix(vec3(.47,.58,.27),vec3(.30,.415,.17),smoothstep(-.08,.08,y));c*=.62+.52*clamp(dot(N,LT),0.,1.);c=mix(c,vec3(.68,.75,.44),clamp(vein*.5+rib*.75,0.,1.));c+=pow(max(dot(N,HV),0.),30.)*.12;}
 else if(vK.y>.5){float zn=max(vE.x,.03),e=clamp((zn-abs(vK.w))/zn,0.,1.)*smoothstep(0.,.3,zn);vec2 g=vec2(dFdx(e),dFdy(e));float b=dot(-g,vec2(-.58,.82))/(length(g)+1e-5);c=flesh(vK.zw,e,b,vE.y,-(.58*dFdx(vK.zw)-.82*dFdy(vK.zw)));c*=.70+.36*clamp(dot(N,LT)*1.25+.12,0.,1.);}
 else{float th=vK.z,k=(th+1.7453)/.69813;int s=int(clamp(floor(k),0.,4.));float f=abs(th)>1.7453?mix(1.,-1.1,uAll):uF[s],fk=fract(k),wk=fwidth(k);
  float jag=(vn(vec2(k*7.,f*30.))-.5)*.02,off=smoothstep(f-.004,f+.004,vL.x+jag);if(wk<.5){int nb=fk>.5?min(s+1,4):max(s-1,0);float o2=smoothstep(uF[nb]-.004,uF[nb]+.004,vL.x+jag),ed=min(fk,1.-fk);off=mix(off,o2,.5*(1.-smoothstep(0.,wk,ed)));}
  float saw=(fract(k)-.5);vec3 M=normalize(N-vT*saw*.42);float d=dot(M,LT),g=max(dot(M,HV),0.);
  float fib=vn(vec2(vL.x*7.,th*22.))-.5;vec3 w=mix(vec3(.760,.810,.460),vec3(.890,.900,.640),clamp(.6+fib*.8,0.,1.));w*=.62+.47*clamp(d*.9+.14,0.,1.);w=mix(w,vec3(1.,1.,.95),pow(g,22.)*.22);w=mix(w,vec3(.63,.71,.35)*(.7+.4*d),smoothstep(.40,.5,abs(saw))*.35*(1.-uAll*.6));
  vec3 sk=skin(vL,th,N);sk=mix(sk,vec3(.86,.89,.60),smoothstep(f-.028,f-.004,vL.x+jag)*(1.-step(1.,f))*.7);c=mix(sk,w,off);}
 c*=1.-uAO*step(vK.y,.5)*.26*(1.-smoothstep(0.,uRest,vH));float nz=dot(N,normalize(vV));if(vK.y<.5)a=clamp(nz/max(fwidth(nz),1e-4)+.35,0.,1.);
 if(a<.02)discard;O=vec4(c,a);}`;
  const V_PEEL = `precision highp float;in vec3 position,aN;in vec2 aK;uniform mat4 projectionMatrix,modelViewMatrix;out vec3 vN;out vec2 vK;void main(){vN=aN;vK=aK;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const F_PEEL = `precision highp float;in vec3 vN;in vec2 vK;out vec4 O;${NOISE}${SKIN}
void main(){vec3 N=normalize(vN);bool sk=N.z>0.;if(!sk)N=-N;float d=dot(N,LT);vec3 c;if(sk)c=skin(vec3(vK.x,-.1,0.),vK.y,N);else{c=mix(vec3(.79,.84,.50),vec3(.90,.91,.66),vn(vec2(vK.x*22.,vK.y*30.)));c*=.58+.5*clamp(d*.9+.18,0.,1.);}O=vec4(c,1.);}`;
  const V_FLAT = `precision highp float;in vec3 position;uniform mat4 projectionMatrix,modelViewMatrix;uniform vec4 uQ;out vec2 P;void main(){P=uQ.xy+position.xy*uQ.zw;gl_Position=projectionMatrix*modelViewMatrix*vec4(P,0.,1.);}`;
  // soft shadows of everything solid: up to 14 ellipses. A = x,y,half length,half width  B = turn,softness,strength
  const F_SHADE = `precision highp float;in vec2 P;out vec4 O;uniform vec4 uA[14];uniform vec3 uB[14];uniform int uN;uniform float uMelt;
void main(){float t=0.,W=0.,SB=0.,ST=0.;for(int i=0;i<uN;i++){vec4 A=uA[i];vec3 B=uB[i];vec2 d=P-A.xy;float c=cos(B.x),s=sin(B.x);d=vec2(d.x*c+d.y*s,d.y*c-d.x*s);vec2 r=max(A.zw,vec2(1.));float k=length(d/r);float D=(k-1.)*min(r.x,r.y)*(k<1.?1.:length(d)/max(k*min(r.x,r.y),1.));float w=exp(clamp(-D/uMelt,-40.,40.));W+=w;SB+=w*B.y;ST+=w*B.z;}
 W=max(W,1e-12);float D=-uMelt*log(W),B=SB/W;t=ST/W*(1.-smoothstep(-B,B,D));
 if(t<.003)discard;O=vec4(.133,.078,.031,t);}`;
  const F_SUN = `precision highp float;in vec2 P;out vec4 O;uniform vec4 uSunP;void main(){float r=length(P-uSunP.xy)/uSunP.w;float a=pow(clamp(1.-r,0.,1.),1.7);a=mix(a,1.,(1.-smoothstep(.17,.23,r))*.9);if(a<.003)discard;O=vec4(.984,.761,.059,a*uSunP.z*.94);}`;
  // a wooden rake from above. Local px: x along the bar, y the way it travels (teeth in front), the handle behind
  const F_RAKE = `precision highp float;in vec2 P;out vec4 O;uniform vec4 uK;uniform vec3 uG;${NOISE}
float seg(vec2 p,vec2 a,vec2 b,out float k,out float s){vec2 q=p-a,d=b-a;float l=length(d);d/=l;k=dot(q,d);s=q.x*d.y-q.y*d.x;return length(q-d*clamp(k,0.,l));}
vec2 loc(vec2 p){vec2 d=p-uK.xy;float c=cos(uK.z),s=sin(uK.z);return vec2(d.x*c+d.y*s,d.y*c-d.x*s)/uK.w;}
vec3 wood(float k,float s,float r,vec2 ax,float seed,float dk){float t=clamp(s/r,-1.,1.);vec2 n=vec2(ax.y,-ax.x)*t;float z=sqrt(max(0.,1.-t*t));float c=cos(uK.z),i=sin(uK.z);n=vec2(n.x*c-n.y*i,n.x*i+n.y*c);float d=dot(vec3(n,z),vec3(-.4506,-.6408,.6208));
 float g=vn(vec2(k*.018+seed,s*.42+seed*9.)),f=vn(vec2(k*.05+seed*3.,s*1.6)),kn=smoothstep(.80,.95,vn(vec2(k*.03+seed*5.,s*.09+seed)));vec3 w=mix(vec3(.60,.42,.235),vec3(.80,.63,.40),g*.75+f*.3);w=mix(w,vec3(.40,.26,.14),kn*.55);return w*(.50+.66*clamp(d*.9+.1,0.,1.))*dk;}
void main(){float W=uG.x,N=uG.y,hr=11.,br=17.;vec2 p=loc(P),h=loc(P-vec2(.58,.82)*uG.z);vec4 c=vec4(0.);float k,s,d,aa=1.1/uK.w;float gap=(W*2.-44.)/(N-1.);
 // the shadow it throws on the slices
 float x=clamp(floor((h.x+W-22.)/gap+.5),0.,N-1.)*gap-W+22.;float q=seg(h,vec2(-W,0.),vec2(W,0.),k,s)-br;q=min(q,seg(h,vec2(0.),vec2(40.,-1700.),k,s)-hr);q=min(q,seg(h,vec2(x,0.),vec2(x,46.),k,s)-6.);float so=5.+uG.z*.32;c=vec4(.133,.078,.031,(1.-smoothstep(-so,so,q))*mix(.62,.34,clamp(uG.z/60.,0.,1.)));
 float a;
 x=clamp(floor((p.x+W-22.)/gap+.5),0.,N-1.)*gap-W+22.;d=seg(p,vec2(x,0.),vec2(x,46.),k,s);float r=7.4-k*.05;a=1.-smoothstep(r-aa,r,d);if(a>0.){vec3 w=wood(k,s,r,vec2(0.,1.),x*.013,.98-.34*smoothstep(30.,15.,p.y));c=mix(c,vec4(w,1.),a);}
 for(int i=0;i<2;i++){float g=i==0?-1.:1.;vec2 A=vec2(4.5,-190.),B=vec2(g*W*.42,0.);d=seg(p,A,B,k,s);a=1.-smoothstep(7.-aa,7.,d);if(a>0.)c=mix(c,vec4(wood(k,s,7.,normalize(B-A),2.+g,.88),1.),a);}
 d=seg(p,vec2(-W,0.),vec2(W,0.),k,s);a=1.-smoothstep(br-aa,br,d);if(a>0.){vec3 w=wood(k,s,br,vec2(1.,0.),7.,1.);float e=length(vec2(p.x-x,p.y));w*=mix(1.,.62,1.-smoothstep(5.,7.5,e));w=mix(w,vec3(.80,.63,.40)*.92,1.-smoothstep(3.6,5.4,e));c=mix(c,vec4(w,1.),a);}
 d=seg(p,vec2(0.,8.),vec2(40.,-1700.),k,s);a=1.-smoothstep(hr-aa,hr,d);if(a>0.)c=mix(c,vec4(wood(k,s,hr,normalize(vec2(40.,-1708.)),4.,1.05),1.),a);
 if(c.a<.004)discard;O=c;}`;
  /* the slices. E.x dryness, E.y 1 + slab number + how much it still has the slab's outline, E.z a random number, E.w atlas number */
  const HEAD = `uniform sampler2D tSec;uniform vec3 uAvg[16],uView;uniform vec4 uSunP;${NOISE}${FLESH}`;
  const SHAPE = `float D=E.x,w0=sin(3.14159*D),b=w0*(.30+.5*E.z)+.07*D;p.y*=mix(1.3889,1.,smoothstep(.05,.9,D));p.z+=b*L*(.24*q.x*q.x+.06*q.y*q.y)+w0*L*.03;p.x*=1.-.07*b*q.x*q.x;sx+=1.25*b*q.x;sy+=.7*b*q.y;
if(position.z<.5&&uSunP.z>.001){vec2 w=iA.xy-uSunP.xy;float l=length(w);w=w/max(l,1.)*min(18.,2.+l*.04)-uSun.xy*min(1.,L/70.);float c=cos(iA.z),s=sin(iA.z);p.xy+=vec2(w.x*c+w.y*s,w.y*c-w.x*s)*uSunP.z*smoothstep(1100.,300.,l);}`;
  const LOOK = `float D=E.x;if(D<.998){float f=textureLod(tShadow,vUv,0.).r,s=smoothstep(.22,.85,D),n=vn(vec2(q.x*7.+E.z*40.,q.y*2.5+E.z*9.))-.5;float F=mix(f+n*.34*sin(3.14159*min(D*1.2,1.)),c.a,s),e=clamp((f-.46)/.44,0.,1.);
 if(E.y>.5){float m=fract(E.y)*1.0101,row=floor(E.y)-1.,z=textureLod(tSec,vec2(q.x*.5+.5,(row+.5)/8.),0.).r*step(abs(q.x),1.);F=mix(F,.46+(z-abs(q.y))*.6,m);e=mix(e,clamp((z-abs(q.y))/max(z,.03),0.,1.)*smoothstep(0.,.3,z),m);}
 float aw=max(fwidth(F),.004);vec2 g=vec2(dFdx(e),dFdy(e));float b=dot(-g,vec2(-.58,.82))/(length(g)+1e-5);vec2 to=uSunP.z>.001?mix(vec2(-.58,-.82),(uSunP.xy-vec2(gl_FragCoord.x*uView.x,uView.y-gl_FragCoord.y*uView.x-uView.z))/(uSunP.w*.5),uSunP.z):vec2(-.58,-.82);vec3 wet=flesh(q,e,b,E.z,to.x*dFdx(q)-to.y*dFdy(q))*shade;
 vec3 av=uAvg[int(E.w+.5)],ph=c.rgb;const vec3 Y=vec3(.3,.59,.11);float lum=clamp(dot(ph,Y)/dot(av,Y),.45,1.6);vec3 straw=mix(vec3(.90,.81,.50),av*vec3(1.08,1.06,.96),smoothstep(.35,.7,D))*pow(lum,smoothstep(.1,.6,D)*1.1);
 vec3 o=mix(wet,straw,smoothstep(.08,.5,D));o=mix(o,ph,smoothstep(.55,.88,D));c=vec4(o,clamp((F-.46)/aw+.5,0.,1.));}
if(uSunP.z>.001){vec2 P=vec2(gl_FragCoord.x*uView.x,uView.y-gl_FragCoord.y*uView.x-uView.z);float g=smoothstep(1.,.1,length(P-uSunP.xy)/uSunP.w)*uSunP.z*.9;c.rgb=min(c.rgb*(1.+g*vec3(.17,.13,-.02)),1.);}`;

  const Z = { e: 0, p: 0, a0: 0, e0: 0, auto: 0, step: -1, dry: 0, all: false, dirty: true, str: 0 }; let api = null;
  // swiping moves e ahead: (a0,e0) is where the visitor left it. Scroll fills in the rest of the film on both sides of that point
  const film = p => Z.e0 <= 0 ? p : p <= Z.a0 ? (Z.a0 < .004 ? Z.e0 : Z.e0 * p / Z.a0) : Z.e0 + (1 - Z.e0) * (p - Z.a0) / (1 - Z.a0);

  (window.TableScenes ||= []).push({ name: 'dry', init, frame: (...a) => api && api.frame(...a), pointer: (...a) => api && api.pointer(...a) });

  function init(ctx) {
    const T = ctx.T, g = ctx.group, L = ctx.pool.layout, cells = ctx.pool.cells, MAX = 200, MORE = ctx.phone ? 190 : 380;
    const V4 = n => Array.from({ length: n }, () => new T.Vector4()), sun = new T.Vector4(0, 0, 0, 200), view = new T.Vector3(1, 1, 0);
    const secT = (() => { const w = 128, d = new Uint8Array(w * 8); sect.forEach((s, r) => { for (let k = 0; k < w; k++) d[r * w + k] = Math.round(255 * Zat(s.mid + s.half * clamp((k + .5) / w * 2 - 1, -1, 1), s.v) / s.m) }); const t = new T.DataTexture(d, w, 8, T.RedFormat, T.UnsignedByteType); t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t })();
    const slices = ctx.pool.take(MAX, { order: 10, head: HEAD, shape: SHAPE, look: LOOK, uniforms: { tSec: { value: secT }, uAvg: { value: cells.map(c => new T.Vector3(...c.rgb.map(v => v / 255))) }, uSunP: { value: sun }, uView: { value: view } } });
    const extra = ctx.pool.take(MORE, { order: 10 }); extra.mesh.visible = false; // slices that lie under the others: they only show as the rake packs them together
    const mesh = (geo, vs, fs, uniforms, order, solid) => { const m = new T.Mesh(geo, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms, transparent: true, depthTest: !!solid, depthWrite: !!solid, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = order; m.visible = false; g.add(m); return m };
    const quad = new T.BufferGeometry(); quad.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);

    /* solid mango: eight slabs (rind + two cut faces), leaf and stem as part number 8 */
    const solidGeo = (() => { const pos = [], nor = [], K = [], E = [], idx = [], add = (p, n, k, e) => { pos.push(...p); nor.push(...n); K.push(...k); E.push(...e); return pos.length / 3 - 1 }, grid = (rows, cols, base) => { for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const a = base + y * (cols + 1) + x, b = a + cols + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) } };
      for (let i = 0; i < 8; i++) { const M = 72, J = i % 7 ? 9 : 16; let base = pos.length / 3;
        for (let j = 0; j <= J; j++) { const k0 = i === 0 ? 1 - Math.cos(j / J * Math.PI / 2) : i === 7 ? Math.sin(j / J * Math.PI / 2) : j / J, v = lerp(V[i], V[i + 1], k0), [a, b] = range(v); for (let m = 0; m <= M; m++) { const f = m / M * TAU, u = (a + b) / 2 + (b - a) / 2 * Math.cos(f), z = Zat(u, v) * (Math.sin(f) < 0 ? -1 : 1); add([u, v, z], normal(u, v, z || 1e-4), [i, 0, Math.atan2((v - C(u)) / Wd(u), z / Hh(u)), 0], [0, 0]) } } grid(J, M, base);
        for (const side of [0, 1]) { const v = V[i + side], [a, b] = range(v), mid = (a + b) / 2, half = (b - a) / 2, N = 56; let mx = 1e-4; for (let k = 0; k <= N; k++) mx = Math.max(mx, Zat(lerp(a, b, k / N), v)); base = pos.length / 3; for (const w of [-1, 0, 1]) for (let k = 0; k <= N; k++) { const s = -Math.cos(k / N * Math.PI), u = mid + half * s, z = Zat(u, v); add([u, v, z * w], [0, side ? 1 : -1, 0], i + side === 0 || i + side === 8 ? [i, 0, side ? 1.5708 : -1.5708, 0] /* the very side of the fruit is skin */ : [i, 1, s, w * z / mx], [z / mx, i * .137 % 1]) } grid(2, N, base) } }
      // leaf: a bent, slightly folded blade growing from the stem
      const e = -52 * Math.PI / 180, sx = .835, sy = -.07, tip = [sx + Math.cos(e) * .2 - .02, sy + Math.sin(e) * .2]; let base = pos.length / 3, x = tip[0] - .01, y = tip[1] + .04; const NL = 26;
      for (let k = 0; k <= NL; k++) { const s = k / NL, th = -170 * Math.PI / 180 + .55 * (s - .2), hw = .145 * Math.sin(Math.PI * s ** .82) ** .9 * (1 - .25 * s) + .002; if (k) { x += Math.cos(th) * 1.03 / NL; y += Math.sin(th) * 1.03 / NL } const z = .56 + .26 * Math.sin(Math.PI * Math.min(1, s * 1.1)) * .55 - .10 * s * s; for (let j = -2; j <= 2; j++) { const w = j / 2; add([x - Math.sin(th) * hw * w, y + Math.cos(th) * hw * w, z + Math.abs(w) * .035], [-Math.sin(th) * -w * .35 + .12, Math.cos(th) * -w * .35 + .2 * (s - .5), .9], [8, 2, s, w], [0, 0]) } } grid(NL, 4, base);
      base = pos.length / 3; for (let k = 0; k <= 10; k++) { const s = k / 10, r = (.034 - .011 * s + (s > .9 ? .009 : 0) + .012 * Math.max(0, .15 - s) / .15), X = sx - .02 + Math.cos(e) * .235 * s - .016 * s * s, Y = sy + Math.sin(e) * .235 * s, z0 = .06 + .5 * s ** .7; for (let m = 0; m <= 10; m++) { const f = m / 10 * TAU, nx = -Math.sin(e) * Math.cos(f), ny = Math.cos(e) * Math.cos(f), nz = Math.sin(f); add([X + nx * r, Y + ny * r, z0 + nz * r], [nx, ny, nz], [8, 3, s, m / 10], [0, 0]) } } grid(10, 10, base);
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('aN', new T.Float32BufferAttribute(nor, 3)); q.setAttribute('aK', new T.Float32BufferAttribute(K, 4)); q.setAttribute('aE', new T.Float32BufferAttribute(E, 2)); q.setIndex(idx); return q })();
    const sU = { uP: { value: V4(9) }, uR: { value: V4(9) }, uM: { value: [...mids.map((v, i) => new T.Vector3(sect[i].mid, v, 0)), new T.Vector3(0, 0, 0)] }, uU: { value: 1 }, uF: { value: new Float32Array(5).fill(2) }, uAll: { value: 0 }, uRest: { value: 100 }, uAO: { value: 1 } };
    const solid = mesh(solidGeo, V_SOLID, F_SOLID, sU, 3, true);

    /* five strips of skin that roll up in front of the peeler. Worked out here, only while they move */
    const NS = 5, NA = 90, NC = 3, pv = new Float32Array(NS * (NA + 1) * (NC + 1) * 3), pn = new Float32Array(pv.length), pk = new Float32Array(pv.length / 3 * 2), peelGeo = new T.BufferGeometry(); { const idx = []; for (let s = 0; s < NS; s++) for (let y = 0; y < NA; y++) for (let x = 0; x < NC; x++) { const a = (s * (NA + 1) + y) * (NC + 1) + x, b = a + NC + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) } peelGeo.setAttribute('position', new T.BufferAttribute(pv, 3).setUsage(T.DynamicDrawUsage)); peelGeo.setAttribute('aN', new T.BufferAttribute(pn, 3).setUsage(T.DynamicDrawUsage)); peelGeo.setAttribute('aK', new T.BufferAttribute(pk, 2).setUsage(T.DynamicDrawUsage)); peelGeo.setIndex(idx) }
    const peel = mesh(peelGeo, V_PEEL, F_PEEL, {}, 4, true), shU = { uA: { value: V4(14) }, uB: { value: Array.from({ length: 14 }, () => new T.Vector3()) }, uN: { value: 0 }, uMelt: { value: 4 }, uQ: { value: new T.Vector4() } }, shadow = mesh(quad, V_FLAT, F_SHADE, shU, 1), gU = { uSunP: { value: sun }, uQ: { value: new T.Vector4() } }, glow = mesh(quad, V_FLAT, F_SUN, gU, 5);
    const rU = { uK: { value: new T.Vector4(0, 0, 0, 1) }, uG: { value: new T.Vector3(300, 13, 14) }, uQ: { value: new T.Vector4() } }, rake = mesh(quad, V_FLAT, F_RAKE, rU, 43);

    /* ---------- where everything lies ---------- */
    let W = 1, H = 1, phone = false, tall = false, x0 = 0, y0 = 0, cx = 0, cy = 0, U = 100, n = 0, base = 90, home = [], fan = [], heap = null, bar = 0; const it = [], touch = new Float32Array(MAX), dry = new Float32Array(MAX);
    function layout() {
      W = ctx.W; H = ctx.H; phone = ctx.phone; bar = phone ? 58 : 0; const sr = stage.getBoundingClientRect(), pan = parseFloat((words.style.translate || '').split(' ')[1]) || 0; tall = phone || W / H < .9; let r = 0, b = 0; for (const q of words.querySelectorAll('h2,.caps li,.small')) { const k = document.createRange(); k.selectNodeContents(q); const c = k.getBoundingClientRect(); r = Math.max(r, c.right - sr.left); b = Math.max(b, c.bottom - sr.top - pan) }
      x0 = tall ? -30 : Math.max(r + 46, W * .4); y0 = tall ? b + (phone ? 20 : 40) : -40; const fw = W - Math.max(0, x0), fh = H - bar - Math.max(0, y0); cx = tall ? W / 2 : x0 + fw * .5; cy = tall ? y0 + fh * .5 : H * .52; U = Math.min(fw * (tall ? .385 : .285), fh * (tall ? .40 : .33));
      // rows on the table, running off its edges
      base = tall ? clamp(Math.sqrt(fw * fh / 74) * 1.42, 62, 118) : clamp(Math.sqrt(fw * H / 122) * 1.40, 80, 140); const dx = base * .555, dy = base * 1.05, R = mulberry(5), cellsAt = []; let y = tall ? y0 + base * .52 : cy - Math.ceil(cy / dy + .3) * dy + dy * .5;
      for (let j = 0; y < H + base * .45; y += dy, j++) for (let x = (tall ? cx : cx) + ((j & 1) ? .5 : 0) * dx - Math.ceil((cx - x0) / dx + 1) * dx; x < W + base * .3; x += dx) { if (x < x0 + (tall ? 0 : base * .22)) continue; cellsAt.push([x + (R() - .5) * dx * .22, y + (R() - .5) * dy * .10]) }
      while (cellsAt.length > MAX) cellsAt.splice(Math.floor(R() * cellsAt.length), 1); n = cellsAt.length;
      // the eight in the middle are the mango's own, and lie on top
      const order = cellsAt.map((c, k) => k).sort((a, b) => Math.hypot((cellsAt[b][0] - cx) * .8, cellsAt[b][1] - cy) - Math.hypot((cellsAt[a][0] - cx) * .8, cellsAt[a][1] - cy)); const own = order.splice(-8).sort((a, b) => cellsAt[a][0] - cellsAt[b][0]), OWN = [2, 0, 5, 12, 1, 4, 15, 8], R2 = mulberry(9); let last = -1;
      home = [...order, ...own].map((c, k) => { const m = k - (n - 8); let i = m >= 0 ? OWN[m] : Math.floor(R2() * 16); if (m < 0 && (i === last || i === 13)) i = (i + 3) % 16; last = i; const rel = cells[i].len / 400; return { x: cellsAt[c][0], y: cellsAt[c][1], a: -Math.PI / 2 + .16 + (R2() - .5) * .34, l: base * (.8 + .2 * rel) * (.93 + R2() * .14), i, f: R2() < .5 ? -1 : 1, b: .97 + R2() * .08, z: R2(), d: R2(), own: m } });
      const x1 = Math.max(0, x0), sp = Math.max(1, W - x1); home.forEach(q => { q.seen = q.x > x1 - 5 && q.x < W - 5 && q.y > 0 && q.y < H - bar; q.ord = clamp((q.x - x1) / sp * .92 + (q.d - .5) * .12 + .04) });
      const fl = tall ? U * 1.04 : U * 1.14, fr = tall ? U * 1.18 : U * 1.42, arc = tall ? .75 : .80; fan = sect.map((s, i) => { const t = (i / 7 * 2 - 1) * arc, q = home[n - 8 + i]; return { x: cx + Math.sin(t) * fr, y: cy + (tall ? .98 : 1.16) * U - Math.cos(t) * fr + (tall ? .12 : .32) * U, a: -Math.PI / 2 + t, l: fl * (.86 + .14 * cells[q.i].len / 420) } });
      for (let k = 0; k < n; k++) { const q = home[k]; slices.put(k, { i: q.i, f: q.f, b: q.b, e2: q.z, e3: q.i, e1: 0, w: 1, curl: 0, roll: 0 }) } slices.count = n; extra.sun.set(Math.max(3, base * .04), Math.max(4.2, base * .057), L.shadow.alpha * .8, .055); slices.sun.set(Math.max(4, base * .058), Math.max(5.6, base * .082), L.shadow.alpha * .92, .055); heap = null; Z.dirty = true;
    }
    function targets() { // where the rake takes each slice: spots inside the real pile's own outline, matched so that few paths cross
      const N = n + MORE, pts = window.Lots?.points?.(N); if (!pts) return null; const off = ctx.offset('lots'), P = pts.map(q => ({ x: q[0], y: q[1] + off })), ys = P.map(q => q.y), xs = P.map(q => q.x), top = Math.min(...ys), high = top - off, hw = (Math.max(...xs) - Math.min(...xs)) / 2, mx = (Math.min(...xs) + Math.max(...xs)) / 2, R = mulberry(3), len = window.Lots.grain || base * .5;
      const match = (S_, P) => { const m = S_.length, to = [], step = Math.ceil(Math.sqrt(m) * .9); P.sort((a, b) => a.y - b.y); S_.sort((a, b) => a.y - b.y); for (let i = 0; i < m; i += step) { const a = S_.slice(i, i + step).sort((c, d) => c.x - d.x), b = P.slice(i, i + step).sort((c, d) => c.x - d.x); a.forEach((q, j) => { to[q.k] = { ...b[j], rank: clamp(i / m + R() * .3 - .1), spin: (R() - .5) * 5.2, up: R(), l: len * (.8 + R() * .42), go: R() } }) } return to };
      const mine = [], rest = []; P.forEach((q, i) => (Math.floor((i + 1) * n / N) > Math.floor(i * n / N) ? mine : rest).push(q));
      const own = home.map((q, k) => ({ k, x: q.x, y: q.y })), more = rest.map((q, k) => { const h = home[Math.floor(R() * n)]; return { k, x: h.x + (R() - .5) * base * .5, y: h.y + (R() - .5) * base * .4, a: h.a + (R() - .5) * 2.4, i: Math.floor(R() * 16), f: R() < .5 ? -1 : 1, d: R(), z: R() } });
      more.forEach((q, k) => extra.put(k, { i: q.i, f: q.f, b: .80 + R() * .14, w: 1, curl: 0, roll: 0, z: 0 })); return { to: match(own, mine), more, there: match([...more], rest), top, high, mx, hw } }
    layout(); document.fonts?.ready.then(layout); ctx.onresize = () => { layout(); Z.dirty = true };

    /* ---------- the hand ---------- */
    const hand = { on: false, x: 0, y: 0, k: 0, sx: 0, sy: 0, over: false, down: false, lx: 0 };
    cv.addEventListener('pointerleave', () => { if (!hand.down) hand.on = false; ctx.invalidate() });
    const rub = () => Z.e >= CUT - .03 && ctx.rake < .02;
    function pointer(c, type, x, y) {
      if (type === 'down') { hand.down = true; hand.lx = x } if (type === 'up' || type === 'cancel') { hand.down = false; if (type === 'cancel' || S.phone || matchMedia('(pointer:coarse)').matches) hand.on = false }
      if (type === 'down' || type === 'move') { if (rub()) { if (!hand.on && hand.k < .02) { hand.sx = x; hand.sy = y } hand.on = true; hand.x = x; hand.y = y - ctx.pan }
        else { hand.on = false; if (hand.down && type === 'move' && ctx.rake < .02) { const d = Math.abs(x - hand.lx); if (d > 0 && Z.e < CUT + .01) { const e = Math.min(CUT + .012, Z.e + d / (U * 2) * PEEL * .42); Z.a0 = Z.p; Z.e0 = e; if (e > PEEL * .64) Z.auto = 1 } } } hand.lx = x }
      ctx.invalidate() }

    /* ---------- the film ---------- */
    const strip = [2, 1, 3, 0, 4], REST = [[-.98, .86, .5], [-.42, 1.08, -.25], [-1.34, .30, .9], [.22, 1.12, .2], [.86, .92, -.5]];
    const surf = (u, th) => [u, C(u) + Wd(u) * Math.sin(th), Hh(u) * Math.cos(th)];
    function mango(e) {
      const peelT = map(e, 0, PEEL), q = map(e, PEEL, CUT), roll = -clamp(ctx.pan / H, -1, 1) * .55, tilt = -13 * Math.PI / 180, ca = Math.cos(tilt), sa = Math.sin(tilt), up = Hh(-.05) * U, sh = []; const cr = Math.cos(roll), sr = Math.sin(roll);
      sU.uU.value = U; sU.uAll.value = peelT; sU.uRest.value = up * 1.3; sU.uAO.value = 1 - map(q, .1, .4); const whole = q <= 0;
      // body point (units) -> table px
      const put = (u, v, z) => { const y = v * cr - z * sr, w = v * sr + z * cr; return [cx + (u * ca - y * sa) * U, cy + (u * sa + y * ca) * U, up + w * U] };
      const fronts = strip.map((s, j) => { const t = map(peelT, .02 + j * .145, .02 + j * .145 + .36); return t <= 0 ? 2 : lerp(U1 - .01, U0 + .02, t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2) });
      strip.forEach((s, j) => { sU.uF.value[s] = fronts[j] });
      let alive = false;
      for (let i = 0; i < 8; i++) { const s = sect[i], P = sU.uP.value[i], R = sU.uR.value[i], side = i < 4 ? 1 : -1, part = io(map(q, i < 4 ? .02 + (3 - i) * .03 : .02 + (i - 4) * .03, .24 + Math.abs(i - 3.5) * .03)), t = map(q, .17 + (i < 4 ? 3 - i : i - 4) * .05, .62 + (i < 4 ? 3 - i : i - 4) * .05), f = fan[i], m0 = put(s.mid, mids[i], 0), gap = (i - 3.5) * .115 * part * U; m0[0] -= sa * gap; m0[1] += ca * gap;
        if (t >= 1) { R.set(0, 0, 0, 0); continue } alive = true; const k = io(t), k2 = ss(t), kl = f.l / (2 * s.half * U), q8 = home[n - 8 + i], wr = f.l * cells[q8.i].wid / cells[q8.i].len / .72 / (2 * s.m * U), th = V[i + 1] - V[i];
        P.set(lerp(m0[0], f.x, k), lerp(m0[1], f.y, k), lerp(m0[2], 5, k2) + Math.sin(Math.PI * t) * U * .5, lerp(tilt, f.a, k)); R.set(roll + side * Math.PI / 2 * io(clamp(t * 1.15)), lerp(1, kl, k), lerp(1, 8 / (th * U), k), lerp(1, wr, k));
        const lay = Math.sin(Math.abs(R.x)), hw = lerp(th * .5 * U * R.z, s.m * U * R.w, lay), hl = s.half * U * R.y; const so = lerp(up * .56, P.z * .10, Math.min(1, part * .4 + t)) + 5; const px = P.z / 1400; sh.push([P.x + .58 * so + (P.x - W / 2) * px, P.y + .82 * so + (P.y + ctx.pan - H / 2) * px, hl * lerp(.90, .96, part), Math.max(hw, 3) + (1 - part) * U * .076, P.w, lerp(lerp(36, 13, part), 7, k) * U / 246 + (P.z - 5) * .02 * t, lerp(.50, .58, part)]) }
      // leaf and stem go first
      const lf = map(e, .004, PEEL * .5), lk = lf * lf, lp = put(0, 0, 0); if (lf < 1) { sU.uP.value[8].set(lp[0] + lk * W * .62, lp[1] - lk * U * .9, lp[2] + Math.sin(lf * Math.PI * .7) * U * .5, tilt + lk * 1.5); sU.uR.value[8].set(roll + lk * .9, 1, 1, 1); const z = lk * U * .5; sh.push([lp[0] + lk * W * .62 + (.40 * ca + .24 * sa) * U + 30 * .58 + z, lp[1] - lk * U * .9 + (.40 * sa - .28 * ca) * U + 30 * .82 + z, U * .5, U * .10, tilt + .14 + lk * 1.5, 11 + z * .05, .38 * (1 - lk)]) } else sU.uR.value[8].set(0, 0, 0, 0);
      solid.visible = alive || lf < 1;
      // the rolled strips
      const away = map(q, .22, .8), show = peelT > .02 && away < 1; peel.visible = show; if (show) { const fall = away * away * (H - cy + U * 1.4);
        strip.forEach((s, j) => { const uf = fronts[j], th0 = -1.7453 + (s + .5) * .69813, us = U1 - .01, done = map(peelT, .02 + j * .145 + .34, .02 + j * .145 + .58), len = uf > 1.5 ? 0 : (us - uf) * U; let o = s * (NA + 1) * (NC + 1);
          if (len < 1) { pv.fill(-9e3, o * 3, (o + (NA + 1) * (NC + 1)) * 3); return }
          const G2 = 2.1 * U / 210, r0 = .038 * U, turns = (Math.sqrt(r0 * r0 + 2 * G2 / TAU * len) - r0) / (G2 / TAU), ro = r0 + G2 / TAU * turns, a = surf(uf, th0), b = surf(uf + .02, th0), nn = normal(uf, a[1], a[2]), p0 = put(...a), p1 = put(...b), v3 = (x, y, z) => { const c = put(x, y, z), d = put(0, 0, 0); return [(c[0] - d[0]) / U, (c[1] - d[1]) / U, (c[2] - d[2]) / U] }, nrm = w => { const l = Math.hypot(...w) || 1; return w.map(x => x / l) };
          let Tn = nrm([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]), Nn = v3(...nn), Bn = [Nn[1] * Tn[2] - Nn[2] * Tn[1], Nn[2] * Tn[0] - Nn[0] * Tn[2], Nn[0] * Tn[1] - Nn[1] * Tn[0]], c = [p0[0] + Nn[0] * ro, p0[1] + Nn[1] * ro, p0[2] + Nn[2] * ro];
          if (done > 0) { const k = io(done), w = REST[j], cs = Math.cos(w[2]), sn = Math.sin(w[2]), M = (x, y) => nrm(x.map((v, i) => lerp(v, y[i], k))); Tn = M(Tn, [cs, sn, 0]); Nn = M(Nn, [0, .5, .866]); Bn = nrm([Nn[1] * Tn[2] - Nn[2] * Tn[1], Nn[2] * Tn[0] - Nn[0] * Tn[2], Nn[0] * Tn[1] - Nn[1] * Tn[0]]); const wx = cx + w[0] * U, wy = cy + w[1] * U; c = [lerp(c[0], wx, k), lerp(c[1], wy, k) + fall, lerp(c[2], ro, k) + Math.sin(Math.PI * done) * U * .18] }
          sh.push([c[0] + .58 * c[2] * .55, c[1] + .82 * c[2] * .55, ro + U * .04, U * .19, Math.atan2(Bn[1], Bn[0]) + Math.PI / 2, 9 + c[2] * .06, .42 * clamp(len / U)]);
          const wide = u => Math.min(.34, Wd(u) * .36) * U; for (let y = 0; y <= NA; y++) { const d = len * y / NA, u = uf + d / U, f = (Math.sqrt(Math.max(0, ro * ro - 2 * G2 / TAU * d)) - ro) / -(G2 / TAU), r = ro - G2 / TAU * f, cf = Math.cos(f), sf = Math.sin(f), hw = wide(u), sl = f * U * .012; for (let x = 0; x <= NC; x++, o++) { const w = (x / NC * 2 - 1), lat = w * hw + sl, bulge = -(w * w) * U * .012; for (let i = 0; i < 3; i++) { const rad = Tn[i] * sf - Nn[i] * cf; pv[o * 3 + i] = c[i] + rad * (r + bulge) + Bn[i] * lat; pn[o * 3 + i] = -rad + Bn[i] * w * .25 } pk[o * 2] = u; pk[o * 2 + 1] = th0 + w * .3 } } });
        for (const k of ['position', 'aN', 'aK']) peelGeo.attributes[k].needsUpdate = true }
      shU.uMelt.value = lerp(U * .14, 3, map(q, 0, .3)); shU.uN.value = Math.min(14, sh.length); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; sh.slice(0, 14).forEach((s, i) => { shU.uA.value[i].set(s[0], s[1], s[2], s[3]); shU.uB.value[i].set(s[4], s[5], s[6]); const r = Math.max(s[2], s[3]) + s[5] * 2; a = Math.min(a, s[0] - r); b = Math.min(b, s[1] - r); c = Math.max(c, s[0] + r); d = Math.max(d, s[1] + r) }); shadow.visible = sh.length > 0; shU.uQ.value.set(a, b, c - a, d - b);
      return q }

    function frame(c, p, dt, t) {
      const dp = p - Z.p, rk = ctx.rake; Z.p = p; let live = false;
      if (Z.auto) { Z.e0 = Math.min(CUT + .012, Z.e0 + dt * .15); Z.a0 = p; live = true; if (Z.e0 >= CUT + .012) Z.auto = 0 }
      if (ctx.pan > H * .5 && Z.e0) { Z.e0 = Z.a0 = Z.auto = 0 } const e = film(p); if (Math.abs(e - Z.e) > 1e-5) Z.dirty = true; Z.e = e;
      if (dp < 0 && p < 1) { const k = -dp * 4; for (let i = 0; i < n; i++) touch[i] = Math.max(0, touch[i] - k); Z.all = false } if (e < CUT - .04 && Z.dry) { touch.fill(0); Z.all = false }
      // the one sun
      const sc = map(e, BACK - .015, DONE - .02), s = ss(sc) * .35 + sc * .65, x1 = Math.max(0, x0), R0 = phone ? 175 : 290, sx = lerp(x1 - R0 * .5, W + R0 * .55, s), sy = tall ? lerp(y0 + (H - bar - y0) * .72, y0 + (H - bar - y0) * .22, Math.sin(Math.PI * s)) : lerp(H * .70, H * .24, Math.sin(Math.PI * s)), cross = Math.min(map(sc, 0, .1), 1 - map(sc, .9, 1));
      const want = hand.on && rub() ? 1 : 0; hand.k += (want - hand.k) * (1 - Math.exp(-dt * (want ? 16 : 5))); if (Math.abs(want - hand.k) < .004) hand.k = want; else live = true;
      if (hand.k > 0) { const f = 1 - Math.exp(-dt * 26); hand.px = hand.sx; hand.py = hand.sy; hand.sx += (hand.x - hand.sx) * f; hand.sy += (hand.y - hand.sy) * f; if (Math.hypot(hand.x - hand.sx, hand.y - hand.sy) > .2) live = true }
      const hk = hand.k, str = Math.max(hk, cross) * (1 - map(rk, 0, .05)), mix = cross > .001 ? hk : 1; sun.set(lerp(sx, hand.sx, mix), lerp(sy, hand.sy, mix), str, lerp(R0, phone ? 128 : 185, hk)); glow.visible = str > .004; const gr = sun.w; gU.uQ.value.set(sun.x - gr, sun.y - gr, gr * 2, gr * 2);
      if (Z.str !== str) { Z.str = str; Z.dirty = true }
      // dryness: the crossing sun, or the hand, whichever did more
      const RT = phone ? 80 : 104; let sum = 0, seen = 0, got = 0; for (let k = 0; k < n; k++) { const q = home[k]; if (Z.all && touch[k] < 1) { touch[k] = Math.min(1, touch[k] + dt / (.5 + q.d * .6)); live = true } else if (hk > .3 && want && touch[k] < 1 && q.sx !== undefined) { const vx = hand.sx - hand.px, vy = hand.sy - hand.py, g = clamp(((q.sx - hand.px) * vx + (q.sy - hand.py) * vy) / (vx * vx + vy * vy || 1)), d = Math.hypot(q.sx - hand.px - vx * g, q.sy - hand.py - vy * g); if (d < RT + 16) { touch[k] = Math.min(1, touch[k] + dt / .16 * clamp((RT + 16 - d) / RT * 1.7)); live = true } }
        const d = Math.fround(Math.max(touch[k], ss(clamp((s * 1.24 - q.ord) / .24)))); if (d !== dry[k]) { dry[k] = d; Z.dirty = true } sum += d; if (q.seen) { seen++; got += d } } Z.dry = n ? sum / n : 0; if (!Z.all && hk > .5 && e >= BACK && got > seen * .84) Z.all = true;
      const step = e < CUT - .015 ? 0 : e >= DONE - .03 || Z.dry > .97 ? 2 : 1; if (step !== Z.step) { Z.step = step; caps.forEach((l, i) => l.classList.toggle('on', i === step)); stage.dataset.dry = step ? 'rub' : 'mango'; dispatchEvent(new CustomEvent('dry', { detail: { step, dry: Z.dry } })) }
      if (Z.rk !== rk) { Z.rk = rk; Z.dirty = true; if (rk > 0 || Z.rv) { Z.rv = rk > 0; window.Lots?.reveal?.(map(rk, .61, .82)) } }
      if (Z.pan !== ctx.pan) { Z.pan = ctx.pan; if (e < CUT) Z.dirty = true; live = live || str > 0 } view.set(1 / ctx.dpr, H, ctx.pan);
      if (!Z.dirty && !live) return; Z.dirty = false; ctx.invalidate();
      // mango
      let q = 1; if (e < CUT + .001) q = mango(e); else { solid.visible = peel.visible = shadow.visible = false }
      // slices
      const bk = map(e, CUT + .004, BACK), far = Math.hypot(Math.max(cx - x1, W - cx), H * .55), zoom = lerp(1.35, 1, io(bk)); if (rk > 0) { if (!heap || heap.sharp !== !!window.Lots?.outline) { heap = targets(); if (heap) heap.sharp = !!window.Lots?.outline } if (heap) return raking(rk) } rake.visible = extra.mesh.visible = false; slices.mesh.renderOrder = 10;
      for (let k = 0; k < n; k++) { const h = home[k], o = k * STR, D = slices.data; let x, y, a, l, z = 0, op = 1, sec = 0;
        if (h.own >= 0) { const i = h.own, f = fan[i], late = .62 + (i < 4 ? 3 - i : i - 4) * .05; op = q >= late ? 1 : 0; const m = 1 - ss(map(q, late, 1)), b = io(clamp(bk * 1.7 - Math.abs(i - 3.5) * .03)); sec = m > .002 ? 1 + i + Math.min(.985, m * .985) : 0; x = lerp(f.x, h.x, b); y = lerp(f.y, h.y, b); a = lerp(f.a, h.a, b); l = lerp(f.l, h.l, b); z = Math.sin(Math.PI * b) * 40 }
        else { const r = Math.hypot(h.x - cx, h.y - cy) / far, t0 = .10 + r * .46 + h.d * .12, u = map(bk, t0, t0 + .32), v = 1 - u; op = map(u, 0, .05); z = v * v * 120; const pz = v * v * .1; x = h.x < cx ? h.x + Math.max(0, W / 2 - h.x) * pz : cx + (h.x - cx) * zoom; y = tall && h.y < H / 2 ? h.y + (H / 2 - h.y) * pz : cy + (h.y - cy) * zoom; /* nothing crosses the words */ a = h.a + v * v * (h.d - .5) * 1.6; l = h.l * zoom * (1 + v * v * .2) }
        h.sx = x; h.sy = y; D[o] = x; D[o + 1] = y; D[o + 2] = a; D[o + 3] = l; D[o + 7] = op; D[o + 8] = z; D[o + 9] = 0; D[o + 12] = dry[k]; D[o + 13] = sec }
      slices.mesh.visible = e > PEEL; slices.touch();
    }
    /* Wide: the rake comes in from the top. Upright (tall): it comes up from the visitor's side, so its handle never crosses the words above the table.
       Everything along the way is reckoned in travel px (h, ridge, front). Tall: travel px run up the screen from the bottom edge, and the camera
       has already moved on by r = .4 (table.js), so the slices are held still on the screen until the rake takes them. */
    function raking(r) {
      const far = H - bar, loc = t => tall ? far - t - ctx.pan : t, hi = tall ? .50 : .60;
      const { to, more, there, top, high, mx, hw } = heap, D = slices.data, X = extra.data, teeth = phone ? 40 : 56, K = phone ? .72 : 1, hEnd = tall ? far - high - teeth - (phone ? 150 : 215) : top - teeth - 4, h0 = -70, hu = map(r, 0, hi), h = Math.min(lerp(h0, hEnd, ss(hu) * .72 + hu * .28), tall ? 1e4 : H * .46 - ctx.pan), lift = ss(map(r, hi, .88)), spill = ss(map(r, .43, tall ? .74 : .68)), G2 = ss(map(r, .04, .5)), small = ss(map(r, .40, .72)), wag = Math.sin(r * 10) * .035 * (1 - spill), hx = lerp(cx, mx, ss(map(r, .1, .6))), half = tall ? W * .43 : Math.max(hw * 1.12, (W - Math.max(0, x0)) * .43);
      // the photo grows dense under the drawn slices (Lots.reveal), and only then do they go, one here and one there
      const lay = (q, g, o, D, l0, op) => { const qy = tall ? far - q.y : q.y, ridge = teeth + 6 + (18 + (tall ? 1 - g.rank : g.rank) * (phone ? 96 : 150)) * G2, bx = (q.x - cx) * Math.tan(wag) * (tall ? -1 : 1), front = h + ridge + bx, hit = front - qy, c = ss(clamp(hit / (phone ? 170 : 240))), y0 = loc(Math.max(qy, front)), x0_ = q.x + (hx + clamp((q.x - cx) * .86, -half * .93, half * .93) - q.x) * c, jig = c * (1 - spill);
        D[o] = lerp(x0_, g.x, spill) + Math.sin(h * .021 + q.d * 40) * 5 * jig; D[o + 1] = lerp(y0, g.y, spill) + Math.sin(h * .034 + q.z * 40) * 4 * jig;
        D[o + 2] = q.a + g.spin * c * .55 + g.spin * .45 * spill + Math.sin(h * .017 + q.d * 30) * .16 * jig; D[o + 3] = lerp(l0, g.l, small); D[o + 7] = (op < 0 ? map(c, .12, .5) : op) * (1 - map(r, .84 + g.go * .10, .885 + g.go * .10)); D[o + 8] = c * (6 + g.up * 34) * (1 - spill * .85); D[o + 9] = c * (g.up - .3) * .35 * (1 - spill) };
      for (let k = 0; k < n; k++) { const q = home[k], o = k * STR; lay(q, to[k], o, D, q.l, 1); D[o + 12] = dry[k]; D[o + 13] = 0 }
      for (let k = 0; k < MORE; k++) lay(more[k], there[k], k * STR, X, base * .9, -1);
      const on = r < .985; slices.mesh.visible = extra.mesh.visible = on; slices.mesh.renderOrder = 41.4; extra.mesh.renderOrder = 41.2; slices.touch(); extra.touch(); solid.visible = peel.visible = shadow.visible = false;
      const ry = loc(h - lift * lift * (H * (tall ? .9 : .62))), s = K * (1 + lift * .12); rake.visible = r > 0 && lift < 1; rU.uK.value.set(hx, ry, wag + lift * .10 + (tall ? Math.PI : 0), s); rU.uG.value.set(half / K, phone ? 9 : 15, 13 * K + lift * 60); const w = half * 1.25 + 120, tl = H * 1.6; rU.uQ.value.set(hx - w, ry - (tall ? 160 : tl), w * 2, tl + 160);
    }
    // every shader of the dry and pile stations is drawn once in a quiet moment, so the first real use does not stutter.
    // The stray picture never shows: the table redraws before the next paint.
    const warm = () => { const todo = []; ctx.scene.traverse(m => { if (m.isMesh && !(m.visible && m.parent.visible && m.parent.parent?.visible)) todo.push(m) }); const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 900 }) : f => setTimeout(f, 60);
      const next = () => { const m = todo.shift(); if (!m || document.documentElement.classList.contains('gl-lost')) return; const v = m.visible; m.visible = true; try { ctx.renderer.render(m, ctx.camera) } catch {} m.visible = v; ctx.invalidate(); idle(next) }; idle(next) };
    const compiled = ctx.renderer.compileAsync ? ctx.renderer.compileAsync(ctx.scene, ctx.camera).catch(() => {}) : Promise.resolve(); addEventListener('table-ready', () => compiled.then(() => setTimeout(warm, 1900)), { once: true });
    api = { frame, pointer }; window.Dry = { state: () => ({ e: Z.e, p: Z.p, step: Z.step, dry: Z.dry, all: Z.all, n, rake: ctx.rake, sun: [sun.x, sun.y, sun.z, sun.w], at: [cx, cy, U], first: home.slice(0, 3).map(q => [q.sx, q.sy]), slices: home.map((q, k) => [q.sx, q.sy, dry[k]]) }), clear() { touch.fill(0); Z.all = false; Z.dirty = true; ctx.invalidate() } };
  }
})();

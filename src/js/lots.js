/* Sample lab: eight real piles, the logo flower as picker, a lamp and a glass.
   Live: draws in the shared table canvas (TableScenes 'lots'). Otherwise the same controls work on plain DOM.
   window.Lots = { select(i), reveal(0..1), points(n), index, name } ; reveal lets the rake uncover the first pile from its centre.
   The glass and the resting photo always show the photo's own pixels. The lamp changes brightness only, within 25%. */
(() => {
  const ZOOM = 2.5, LIFT = 90, $ = s => document.querySelector(s), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const touchy = matchMedia('(pointer: coarse)'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // zoom stops where one photo pixel would cover more than two screen pixels
  const zoomFor = (fileW, cssW) => Math.max(1.2, Math.min(ZOOM, 2 * fileW / (cssW * (window.devicePixelRatio || 1))));
  const fit = (w, h, W, H) => { const s = Math.min(W / w, H / h); return [(W - w * s) / 2, (H - h * s) / 2, w * s, h * s] };

  /* ---- plain DOM glass: used without WebGL, and in the photo dialog on the samples page ---- */
  function domGlass(box, img, big) {
    const g = document.createElement('div'); g.className = 'dom-glass'; g.hidden = true; g.setAttribute('aria-hidden', 'true'); box.append(g);
    const pos = { x: 0, y: 0 }; let src = '';
    const put = (x, y, touch) => { const B = box.getBoundingClientRect(), I = img.getBoundingClientRect(), cs = getComputedStyle(img), px = parseFloat(cs.paddingLeft), py = parseFloat(cs.paddingTop);
      if (!img.naturalWidth) return; const nw = img.naturalWidth, nh = img.naturalHeight, r = fit(nw, nh, I.width - 2 * px, I.height - 2 * py), low = cs.objectPosition.endsWith('100%') ? r[1] * 2 : r[1];
      const L = I.left - B.left + px + r[0], T = I.top - B.top + py + low; if (touch) y -= LIFT; x = clamp(x, L, L + r[2]); y = clamp(y, T, T + r[3]); pos.x = x; pos.y = y;
      const url = big(); if (url !== src) { src = url; g.style.backgroundImage = `url("${url}")` }
      g.hidden = false; const R = g.clientWidth / 2, z = zoomFor(+g.dataset.w || nw, r[2]);
      g.style.backgroundSize = r[2] * z + 'px ' + r[3] * z + 'px'; g.style.backgroundPosition = `${R - (x - L) * z}px ${R - (y - T) * z}px`; g.style.transform = `translate(${x - g.offsetWidth / 2}px,${y - g.offsetHeight / 2}px)` };
    return { put, pos, el: g, hide() { g.hidden = true }, refresh() { if (!g.hidden) put(pos.x, pos.y) } };
  }
  const zd = $('.zoom'); if (zd) { const im = $('.zoom img'), g = domGlass(zd, im, () => im.currentSrc || im.src), at = e => { const r = zd.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top + zd.scrollTop] };
    im.style.touchAction = 'pan-y'; im.draggable = false; const mv = e => { if (e.pointerType === 'mouse' || e.buttons) g.put(...at(e), e.pointerType !== 'mouse') };
    im.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') im.setPointerCapture(e.pointerId); mv(e) }); im.addEventListener('pointermove', mv);
    for (const n of ['pointerleave', 'pointerup', 'pointercancel']) im.addEventListener(n, e => { if (n === 'pointerleave' || e.pointerType !== 'mouse') g.hide() }); zd.addEventListener('close', () => g.hide()) }

  const st = $('.s-lots'), box = $('#pile-box'), img = $('.pile-img'); if (!st || !box || !img) return;
  const pick = st.querySelector('.picker'), radios = [...pick.querySelectorAll('input')], keys = radios.map(r => r.value), N = keys.length;
  const bLamp = $('#lamp'), bGlass = $('#glass'), bWant = $('#want'), note = st.querySelector('.lamp-note'), live = !!window.Stage?.live;
  // [width, height] of each photo's shape, so the pile can be placed before its file arrives
  const DIM = { light: [900, 654], golden: [900, 701], red: [900, 614], pale: [659, 900], dark: [900, 641], broad: [813, 900], mixed: [900, 786], halves: [848, 900] };
  let cur = Math.max(0, radios.findIndex(r => r.checked)), turn = -cur, tool = 'lamp', gl = null;

  // Live, the scroll goes round the flower: one pile after the other, both ways. Choosing a petal moves the page to the place of its pile, so the two never disagree.
  const FIRST = cur, say = v => $('.lot-cap').setAttribute('aria-live', v); let at_ = 0, up = false;
  function tour(u, first, each, get) { if (!(u >= 0)) u = 0; const edge = k => first + (k - 1) * each, slack = each * .06;
    while (at_ < N - 1 && u > edge(at_ + 1) + slack) at_++; while (at_ > 0 && u < edge(at_) - slack) at_--;
    const i = (FIRST + at_) % N; if (i === cur) return; const o = get(i); if (!o.ok) return void o.wait.then(() => gl?.wake(), () => {}); say('off'); select(i) }   // name and picture change together: a pile that is still loading is not announced

  /* ---- picker: the flower turns until the chosen petal is on top ---- */
  function petals() { pick.style.setProperty('--turn', turn * 45 + 'deg'); radios.forEach((r, i) => r.parentNode.style.setProperty('--k', (((i + turn) % 2) + 2) % 2 ? .8 : 1)) }
  function select(i) { i = ((i % N) + N) % N; if (i === cur) return; let d = ((i - cur) % N + N) % N; if (d > N / 2) d -= N; turn -= d; cur = i; radios[i].checked = true; petals();
    $('#lot-n').textContent = radios[i].dataset.n; $('#lot-d').textContent = radios[i].dataset.d; swapImg(); gl?.swap(i) }
  pick.dataset.bleed = ''; radios.forEach((r, i) => r.addEventListener('change', () => { if (!r.checked) return; say('polite'); select(i); if (live) window.Table?.toPile((i - FIRST + N) % N) })); petals();
  function swapImg() { const k = keys[cur], [w, h] = DIM[k]; if (gl?.ready) img.removeAttribute('srcset'); else img.srcset = img.srcset.replace(/img\/[a-z]+-/g, `img/${k}-`);
    img.src = `img/${k}-900.webp`; img.width = w; img.height = h; img.alt = 'Pile of amchoor: ' + radios[cur].dataset.n.toLowerCase(); still?.redraw(); if (dg) { dg.el.dataset.w = ''; big(k); img.decode?.().catch(() => {}).then(() => dg.refresh()) } }

  /* ---- tools ---- */
  function setTool(t) { tool = t; bLamp.setAttribute('aria-pressed', t === 'lamp'); bGlass.setAttribute('aria-pressed', t === 'glass'); box.dataset.tool = t }
  bWant.addEventListener('click', () => { const o = $('#order'); window.addToQuote?.('amchoor', 'Amchoor sample: ' + radios[cur].dataset.n); if (!o) return;
    o.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); o.querySelector('[name=amchoor]')?.focus({ preventScroll: true }) });
  box.addEventListener('dragstart', e => e.preventDefault()); img.draggable = false;
  const ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const local = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };

  /* ---- without WebGL: instant photo swap, CSS glass, and three fixed lamps for people who asked for less motion ---- */
  let dg = null, still = null, bigs = {};
  function big(k) { if (!bigs[k]) { const i = new Image(); i.src = `img/${k}-1500.webp`; bigs[k] = i; i.decode().then(() => { i.ok = true; if (keys[cur] === k && dg) { dg.el.dataset.w = i.naturalWidth; dg.refresh() } }, () => {}) } return bigs[k].ok ? bigs[k].src : `img/${k}-900.webp` }
  if (!live) {
    dg = domGlass(box, img, () => big(keys[cur])); setTool('none'); let down = false;
    const showGlass = on => { setTool(on ? 'glass' : 'none'); if (on) { big(keys[cur]); dg.put(box.clientWidth * .5, box.clientHeight * .45) } else dg.hide() };
    bGlass.addEventListener('click', () => showGlass(tool !== 'glass'));
    bGlass.addEventListener('keydown', e => { const a = ARROW[e.key]; if (!a || tool !== 'glass') return; e.preventDefault(); dg.put(dg.pos.x + a[0] * 24, dg.pos.y + a[1] * 24) });
    const mv = e => { if (tool === 'glass' && (down || e.pointerType === 'mouse')) dg.put(...local(e), e.pointerType !== 'mouse') };
    box.addEventListener('pointerdown', e => { down = true; if (tool === 'glass') box.setPointerCapture(e.pointerId); mv(e) }); box.addEventListener('pointermove', mv);
    for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, () => down = false); addEventListener('resize', () => { if (tool === 'glass') dg.put(box.clientWidth * .5, box.clientHeight * .45) });
    if (calm) still = stillLamp(); else { bLamp.hidden = true; if (note) note.hidden = true }
  }
  function stillLamp() {
    const cv = document.createElement('canvas'), set = document.createElement('span'); cv.className = 'pile-cv'; cv.hidden = true; cv.setAttribute('aria-hidden', 'true'); box.insertBefore(cv, dg.el);
    set.className = 'lamp3'; set.setAttribute('role', 'group'); set.setAttribute('aria-label', 'Lamp'); set.innerHTML = '<b>Lamp</b>'; let on = null, job = 0; const L = { Left: [-1, -.25], Above: [0, 0], Right: [1, -.25] };
    const bs = Object.keys(L).map(n => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt'; b.textContent = n; b.setAttribute('aria-pressed', false); b.onclick = () => { on = on === n ? null : n; draw() }; set.append(b); return b });
    bLamp.replaceWith(set); if (note) note.textContent = 'The lamp is an effect. Press the same button again to see the original photo.';
    const get = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u });
    async function draw() { bs.forEach(b => b.setAttribute('aria-pressed', b.textContent === on)); const me = ++job; cv.hidden = true; if (!on) return; const k = keys[cur], [a, m] = await Promise.all([get(`img/${k}-900.webp`), get(`gl/relief-${k}.webp`)]).catch(() => []); if (!a || me !== job) return;
      const w = cv.width = a.naturalWidth, h = cv.height = a.naturalHeight, c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(m, 0, 0, w, h); const H = c.getImageData(0, 0, w, h).data; c.clearRect(0, 0, w, h); c.drawImage(a, 0, 0, w, h);
      const D = c.getImageData(0, 0, w, h), d = D.data, [lx, ly] = L[on], hx = i => H[i * 4] || 0;
      for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x, j = i * 4; if (!d[j + 3]) continue; const f = 1 + clamp(on === 'Above' ? (hx(i) - 120) / 420 : ((hx(i - 2) - hx(i + 2)) * lx + (hx(i - 2 * w) - hx(i + 2 * w)) * ly) / 260, -.25, .25), q = Math.min(f, 255 / Math.max(1, d[j], d[j + 1], d[j + 2])); d[j] *= q; d[j + 1] *= q; d[j + 2] *= q }
      c.putImageData(D, 0, 0); cv.hidden = false }
    return { redraw: draw };
  }

  /* ---- live: one plug-in in the shared canvas ---- */
  let rv = null; // reveal, once something outside drives it
  window.Lots = { select, reveal(v) { rv = clamp(v); gl?.wake() }, get index() { return cur }, get name() { return radios[cur].dataset.n },
    // n points inside the current pile in stage pixels (for raking slices towards it), nearest the centre first
    outline: null, get grain() { const b = box.getBoundingClientRect(), [w, h] = DIM[keys[cur]]; return fit(w, h, b.width, b.height)[3] * .098 }, // how long one slice of the photo is, on screen
    points(n) { const b = box.getBoundingClientRect(), s = ($('#stage') || st).getBoundingClientRect(), [w, h] = DIM[keys[cur]], r = fit(w, h, b.width, b.height), o = [], m = window.Lots.outline;
      if (m) { const c = [], g = .61803; let k = Math.sqrt(m.size / n); for (let t = 0; t < 40; t++) { c.length = 0; for (let y = 0, j = 0; y < m.h; y += k, j++) for (let x = (j * g % 1) * k; x < m.w; x += k) if (m.in[(y | 0) * m.w + (x | 0)]) c.push([x, y]); if (c.length >= n && c.length < n * 1.06) break; k *= Math.sqrt(c.length / (n * 1.03)) } while (c.length > n) c.splice(Math.floor(c.length * ((c.length * g) % 1)), 1); while (c.length < n) c.push(c[c.length * 7 % c.length] || [m.w / 2, m.h / 2]);
        return c.map(([x, y]) => [b.left - s.left + r[0] + r[2] * x / m.w, b.top - s.top + r[1] + r[3] * y / m.h]) }
      for (let i = 0; i < n; i++) { const a = i * 2.39996, q = Math.sqrt((i + .5) / n) * .43; o.push([b.left - s.left + r[0] + r[2] * (.5 + Math.cos(a) * q), b.top - s.top + r[1] + r[3] * (.5 + Math.sin(a) * q)]) } return o } };
  if (!live) return; setTool('lamp'); let kept = null; // while the still page shows, plain photos; a table that wakes up again gets its own functions back
  addEventListener('table-still', () => { up = false; const no = () => {}; if (!gl || kept) return; kept = { ...gl }; Object.assign(gl, { ready: false, swap: no, wake: no, first: no, sharp: no, get: no }) });
  addEventListener('table-ready', () => { up = true; window.Table.toPile((cur - FIRST + N) % N, true); if (!kept) return;   // chosen on the still page, or before the table was there: the scroll goes to that pile, not the pile back to the scroll
     Object.assign(gl, kept, { ready: kept.ready || gl.ready }); kept = null; gl.measure(); gl.swap(cur); gl.wake() });

  const VERT = `precision highp float;in vec3 position;uniform mat4 projectionMatrix,modelViewMatrix;uniform vec4 uQ;out vec2 P;void main(){P=uQ.xy+position.xy*uQ.zw;gl_Position=projectionMatrix*modelViewMatrix*vec4(P,0.,1.);}`;
  const COMMON = `precision highp float;in vec2 P;out vec4 O;uniform vec4 uA,uB;uniform float uT,uV,uLamp,uIA,uIB;uniform vec2 uDir,uL;uniform sampler2D tA,tB,tShade,hA,hB;
    const vec3 INK=vec3(.078,.086,.051),TABLE=vec3(.945,.949,.941);
    float fall(float a,float b,float x){return 1.-smoothstep(a,b,x);}
    float inside(vec2 u){vec2 s=step(vec2(0.),u)*step(u,vec2(1.));return s.x*s.y;}
    vec4 photo(sampler2D t,sampler2D h,vec2 u,vec2 dx,vec2 dy){vec4 c=textureGrad(t,clamp(u,0.,1.),dx,dy)*inside(u);return vec4(c.rgb/max(c.a,.003),smoothstep(.45,.97,c.a)*smoothstep(.02,.07,texture(h,clamp(u,0.,1.)).r));}
    float throwS(vec2 p,vec4 r,float i,float len){float s=0.;for(int k=0;k<4;k++){float f=float(k)/3.;vec2 u=(p-uDir*(12.+f*len)-r.xy)/r.zw*.6+.2;float c=texture(tShade,vec2((i+clamp(u.x,.01,.99))/8.,clamp(u.y,.01,.99))).r*inside(u);s=max(s,smoothstep(.42-.2*f,1.,c)*(1.-.5*f));}return s;}
    float shade(vec2 p){float w=smoothstep(.25,.85,uT),len=16.+uLamp*46.,s=0.;if(w<1.)s=throwS(p,uA,uIA,len)*(1.-w);if(w>0.)s+=throwS(p,uB,uIB,len)*w;
      return s*smoothstep(0.,1.,uV)*(.5+uLamp*.1);}`;
  // the table: soft shadow, and the room going dim around a low lamp
  const F_TABLE = COMMON + `float grain(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
    void main(){float s=shade(P),d=smoothstep(60.,760.,length(P-uL))*.2*uLamp;float a=1.-(1.-s)*(1.-d);O=vec4(INK,a+(grain(P)-.5)*.006*step(.002,a));}`;
  // the pile: every slice grows from its own centre; low gaps fill first
  const F_PILE = COMMON + `uniform sampler2D pA,pB;uniform vec2 uPx;
    vec4 bits(sampler2D ph,sampler2D h,sampler2D pc,vec2 u,vec2 dx,vec2 dy,float asp,float prog,bool radial,out float k){vec3 id=texture(pc,clamp(u,0.,1.)).rgb*inside(u);k=0.;if(id.b<.002)return vec4(0.);
      vec2 c=id.rg;float ord=radial?clamp(length((c-.5)*vec2(1.7,1.7))*.86+id.b*.12,0.,1.):id.b;k=clamp((prog*1.34-ord)/.34,0.,1.);if(k<=0.)return vec4(0.);
      float e=1.-pow(1.-k,3.),s=mix(.18,1.,e),a=(1.-e)*(id.b-.5)*2.4;vec2 q=(u-c)*vec2(asp,1.);q=mat2(cos(a),-sin(a),sin(a),cos(a))*q/s;q=c+q/vec2(asp,1.);
      vec3 j=texture(pc,clamp(q,0.,1.)).rgb;if(k<1.&&(abs(j.r-id.r)+abs(j.g-id.g)>.003||j.b<.002))return vec4(0.);vec4 col=photo(ph,h,k<1.?q:u,dx,dy);col.rgb*=mix(.72,1.,e);return col;}
    float ht(vec2 u){return texture(hB,clamp(u,0.,1.)).r;}
    void main(){vec2 ub=(P-uB.xy)/uB.zw,dx=dFdx(ub),dy=dFdy(ub);vec4 c=vec4(0.);float k;
      if(uT<1.){vec2 ua=(P-uA.xy)/uA.zw,ax=dFdx(ua),ay=dFdy(ua);float gone=clamp((uT-.46)/.54,0.,1.);
        // the old pile leaves in the same order: run its own growth backwards
        vec3 id=texture(pA,clamp(ua,0.,1.)).rgb*inside(ua);float ka=1.-clamp((gone*1.34-id.b)/.34,0.,1.);if(gone<=0.)c=photo(tA,hA,ua,ax,ay);else if(id.b>.002&&ka>0.)c=bits(tA,hA,pA,ua,ax,ay,uA.z/uA.w,(ka*.34+id.b)/1.34,false,k);
        vec4 n=bits(tB,hB,pB,ub,dx,dy,uB.z/uB.w,clamp(uT/.74,0.,1.),false,k);c=vec4(mix(c.rgb,n.rgb,n.a),max(c.a,n.a));}
      else if(uV<1.){float o=texture(pB,clamp(ub,0.,1.)).b;if(o<.002)o=1.;c=photo(tB,hB,ub,dx,dy);c.a*=smoothstep(0.,1.,clamp((uV*1.3-o)/.3,0.,1.));}
      else c=photo(tB,hB,ub,dx,dy);
      if(c.a<.004)discard;
      if(uLamp>0.){vec2 e=1.6*uPx;float h=ht(ub),gx=ht(ub-vec2(e.x,0.))-ht(ub+vec2(e.x,0.)),gy=ht(ub-vec2(0.,e.y))-ht(ub+vec2(0.,e.y));
        vec2 to=uL-P;float far=length(to);vec2 l=to/max(far,1.);float low=smoothstep(10.,170.,far);
        float occ=0.;for(int i=1;i<=6;i++){float f=float(i);occ=max(occ,ht(ub+l*f*3.2*uPx)-h-f*.045);}
        float b=dot(vec2(gx,gy),l)*2.1*low+(h-.5)*.35-occ*1.5*low+.22*(1.-smoothstep(0.,420.,far))-.1;
        b=.25*tanh(b*3.2);float m=max(c.r,max(c.g,c.b));c.rgb*=mix(1.,min(1.+b,1./max(m,.01)),uLamp);}
      O=c;}`;
  // the glass: flat in the middle, bent only at the rim, no colour change
  const F_GLASS = COMMON + `uniform vec3 uG;uniform float uZ,uOn,uLen;uniform vec2 uH;uniform sampler2D tBig;
    float cap(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
    void main(){float R=uG.z;vec2 v=P-uG.xy;float d=length(v),r=d/R,aa=.9;vec2 h0=uH*(R+3.),h1=uH*(R+uLen);
      float bend=smoothstep(.8,1.,r);bend*=bend;vec2 p=uG.xy+v/uZ*(1.+bend*.42);vec2 u=(p-uB.xy)/uB.zw,dx=dFdx(P)/uB.zw/uZ,dy=dFdy(P)/uB.zw/uZ;
      vec4 c=photo(tBig,hB,u,vec2(dx.x,0.),vec2(0.,dy.y));vec3 col=mix(mix(TABLE,INK,shade(p)),c.rgb,c.a);
      float lens=fall(R-aa,R+aa,d),ring=fall(R+5.-aa,R+5.+aa,d)-fall(R-aa,R+aa,d),hd=fall(8.-aa,8.+aa,cap(v,h0+uH*10.,h1))+fall(4.-aa,4.+aa,cap(v,h0,h1));
      float body=clamp(ring+hd*(1.-lens),0.,1.);vec2 w=v-uDir*vec2(20.);float sr=abs(length(w)-R-2.),sh=.44*fall(1.,13.,sr)+.1*fall(R-10.,R+4.,length(w))+.4*fall(4.,18.,cap(w,h0,h1));sh=min(sh,.46);
      float a=max(max(lens,body),sh*(1.-max(lens,body)));vec3 o=mix(INK,col,lens*(1.-body));if(a*uOn<.004)discard;O=vec4(o,a*uOn);}`;

  const cache = new Map(), S = { t: 1, a: cur, b: cur, next: null, speed: 1, lamp: 0, want: 0, lx: 0, ly: 0, tx: 0, ty: 0, dir: [.58, .82], gx: 0, gy: 0, gtx: 0, gty: 0, gon: 0, gWant: 0, sweep: -1, pan: 0, full: 0, fill: 0, lastP: -1, seen: 0, touched: false, box: null };
  // the glass stays over the pile it is meant to show
  const keep = (x, y) => { const [w, h] = DIM[keys[cur]], r = fit(w, h, S.box[2], S.box[3]), L = S.box[0] + r[0], T = S.box[1] + r[1]; S.gtx = clamp(x, L + r[2] * .06, L + r[2] * .94); S.gty = clamp(y, T + r[3] * .05, T + r[3] * .95) };
  (window.TableScenes ||= []).push({ name: 'lots',
    init(ctx) {
      const T = ctx.T, U = { uA: { value: new T.Vector4() }, uB: { value: new T.Vector4() }, uT: { value: 1 }, uV: { value: 0 }, uLamp: { value: 0 }, uIA: { value: 0 }, uIB: { value: 0 }, uDir: { value: new T.Vector2(.58, .82) }, uL: { value: new T.Vector2() }, tA: { value: null }, tB: { value: null }, tShade: { value: null },
        pA: { value: null }, pB: { value: null }, hA: { value: null }, hB: { value: null }, uPx: { value: new T.Vector2() }, uG: { value: new T.Vector3(0, 0, 90) }, uZ: { value: 2 }, uLen: { value: 80 }, uOn: { value: 0 }, uH: { value: new T.Vector2(.7, .714) }, tBig: { value: null } };
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
      const mk = (frag, order) => { const q = { value: new T.Vector4() }, m = new T.Mesh(geo, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: frag, uniforms: { ...U, uQ: q }, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = order; m.visible = false; ctx.group.add(m); return { m, q: q.value } };
      const table = mk(F_TABLE, 40), pile = mk(F_PILE, 41), glass = mk(F_GLASS, 42);
      const tune = (t, near) => { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.magFilter = near ? T.NearestFilter : T.LinearFilter; t.minFilter = near === 1 ? T.NearestFilter : near === 0 ? T.LinearFilter : T.LinearMipmapLinearFilter; t.generateMipmaps = near === undefined; t.colorSpace = T.NoColorSpace; t.flipY = false; t.needsUpdate = true; return t };
      // decoded off the main thread, so a new pile never makes the page stutter; photos are premultiplied for clean edges
      let turn = Promise.resolve(); const load = async (u, near) => { let t; try { const bm = await createImageBitmap(await (await fetch(u)).blob(), { premultiplyAlpha: near === undefined ? 'premultiply' : 'none', colorSpaceConversion: 'none' }); t = new T.Texture(bm); t.addEventListener('dispose', () => bm.close()) } catch { t = await ctx.load(u); t.premultiplyAlpha = near === undefined }
        tune(t, near); await (turn = turn.then(() => new Promise(r => requestAnimationFrame(r)))); ctx.renderer.initTexture?.(t); return t }; // one upload per frame
      ctx.renderer.compileAsync?.(ctx.group, new T.OrthographicCamera()).catch(() => {}); // ready before the first pile arrives
      const get = i => { i = (i + N) % N; const k = keys[i]; if (!cache.has(k)) { const o = { k, ok: false }; o.wait = Promise.all([load(`img/${k}-900.webp`), load(`gl/relief-${k}-p.webp`, 1), load(`gl/relief-${k}.webp`, 0)]).then(([p, q, h]) => { Object.assign(o, { p, q, h, ok: true }); return o }); cache.set(k, o) } return cache.get(k) };
      const tidy = () => { const keep = new Set([S.a, S.b, cur, cur + 1, cur + N - 1].map(i => keys[i % N])); for (const [k, o] of cache) if (!keep.has(k) && o.ok) { o.p.dispose(); o.q.dispose(); o.h.dispose(); o.big?.dispose(); cache.delete(k) } else if (k !== keys[S.b] && o.big) { o.big.dispose(); o.big = null; o.bw = 0 } };
      const sharp = () => { const o = cache.get(keys[S.b]); if (o?.ok && !o.bw) { o.bw = 1; load(`img/${o.k}-1500.webp`).then(t => { if (cache.get(o.k) !== o) return t.dispose(); o.big = t; o.bw = t.image.naturalWidth || t.image.width; gl.wake() }, () => { o.bw = 0 }) } };
      const measure = () => { const s = $('#stage').getBoundingClientRect(), b = box.getBoundingClientRect(); S.box = [b.left - s.left, b.top - s.top, b.width, b.height]; keep(S.gtx, S.gty) };
      const place = (i, v) => { const [w, h] = DIM[keys[i]], r = fit(w, h, S.box[2], S.box[3]); v.set(S.box[0] + r[0], S.box[1] + r[1], r[2], r[3]) };
      const start = async i => { const o = await get(i).wait.catch(() => null); if (!o || i !== cur || (i === S.b && S.t >= 1)) return; if (S.t < 1) { S.next = i; S.speed = 3; return } S.a = S.b; S.b = i; S.t = uvIn() < .5 ? 1 : 0; S.speed = 1; S.next = null; if (tool === 'glass') { sharp(); keep(S.gtx, S.gty) } gl.wake(); get(i + 1); get(i - 1); tidy() };
      const uvIn = () => U.uV.value;
      load('gl/relief-shadow.webp', 0).then(t => { U.tShade.value = t; gl.wake() });
      gl = { ready: false, U, S, table, pile, glass, place, measure, sharp, get, tidy, swap: start, wake: () => ctx.invalidate?.(), mid: () => [S.box[0] + S.box[2] / 2, S.box[1] + S.box[3] / 2] };
      measure(); new ResizeObserver(() => { measure(); gl.wake() }).observe(box); addEventListener('resize', () => setTimeout(() => { measure(); gl.wake() }, 60));
      // fetch the first pile when the visitor is on the way to it, and its neighbours once it lies there
      // the outline of the first pile, a little inside its edge, small enough to read
      const trace = () => ctx.load && Promise.resolve(new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `gl/relief-${keys[cur]}.webp` })).then(i => { const w = 120, h = Math.round(120 * i.naturalHeight / i.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(i, 0, 0, w, h); const d = q.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h), f = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4] > 36; let size = 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y) && f(x - 4, y) && f(x + 4, y) && f(x, y - 4) && f(x, y + 4)) { a[y * w + x] = 1; size++ } window.Lots.outline = { w, h, in: a, size }; gl.wake() }, () => {});
      gl.first = () => { if (gl.asked) return; gl.asked = true; trace(); get(cur).wait.then(() => { S.a = S.b = cur; gl.ready = true; st.classList.add('lots-gl'); gl.wake() }, () => { gl.asked = false }) };
      window.Stage.scene($('#heap'), v => { if (v > .2) gl.first() });
      [S.lx, S.ly] = [S.tx, S.ty] = gl.mid(); [S.gx, S.gy] = [S.gtx, S.gty] = gl.mid();
    },
    frame(ctx, p, dt, t) {
      if (!gl) return; gl.first(); const { U, table, pile, glass } = gl, B = cache.get(keys[S.b]), A = cache.get(keys[S.a]), phone = ctx.phone; if (!B?.ok || !S.box) return;
      let busy = false; S.pan = ctx.pan || 0; const base = rv ?? clamp(ctx.rake === undefined ? p / .4 : (ctx.phone || ctx.W / ctx.H < .9 ? (ctx.rake - .62) / .36 : (ctx.rake - .4) / .58));
      // touching anything before the pile is complete finishes it, so no control is ever dead
      if (base < .3) S.full = 0; if (S.full && S.fill < 1) { S.fill = Math.min(1, Math.max(S.fill, base) + dt / .45); busy = true } else if (!S.full) S.fill = 0; const V = U.uV.value = Math.max(base, S.fill); table.m.visible = pile.m.visible = V > 0; if (V <= 0) { glass.m.visible = false; return }
      if (up && (V >= 1 || cur !== FIRST)) tour(ctx.tour, ctx.first, ctx.each, gl.get);   // before the first pile is whole there is only the first pile
      // swap
      if (S.t < 1) { S.t = Math.min(1, S.t + dt / .95 * S.speed); busy = true; if (S.t >= 1) { S.speed = 1; gl.tidy(); if (S.next !== null && S.next !== S.b) { const n = S.next; S.next = null; gl.swap(n) } } }
      // scrolling carries the lamp across once, until the visitor takes it
      const moved = Math.abs(p - S.lastP) > .0004; S.lastP = p; if (moved) S.seen = t; const [mx, my] = gl.mid(), sw = S.box[2];
      if (S.drag !== 'lamp') { S.want = 0;
        if (S.sweep >= 0) { S.sweep += dt / 1.5; const s = S.sweep; if (s >= 1) S.sweep = -1; else { S.want = 1; S.tx = mx + sw * (s * 1.3 - .65); S.ty = my - S.box[3] * .5 * Math.sin(s * Math.PI) } busy = true }
        else if (!S.touched && V >= 1 && t - S.seen < .18 && ctx.tour > ctx.first * .12 && ctx.tour < ctx.first) { const s = (ctx.tour / ctx.first - .12) / .88; S.want = 1; S.tx = mx + sw * (s * 1.3 - .65); S.ty = my - S.box[3] * .5 * Math.sin(s * Math.PI); busy = true } }
      if (V < 1) { S.want = 0; if (S.sweep > 0) S.sweep = 0 } else if (!gl.near) { gl.near = true; gl.get(cur + 1); gl.get(cur - 1) } const L0 = S.lamp; S.lamp = S.want ? Math.min(1, S.lamp + dt / .16) : Math.max(0, S.lamp - dt / .3); if (S.lamp > 0 || L0 !== S.lamp) busy = true; if ((S.lamp > 0) !== (L0 > 0)) st.classList.toggle('lamping', S.lamp > 0);
      if (L0 === 0) { S.lx = S.tx; S.ly = S.ty } const f = 1 - Math.exp(-dt * 18); S.lx += (S.tx - S.lx) * f; S.ly += (S.ty - S.ly) * f;
      // the shadow swings away from the lamp and comes home to the table's own sun
      const vx = mx - S.lx, vy = my - S.ly, vl = Math.hypot(vx, vy), g = S.lamp * clamp(vl / 90); let dx = .58 * (1 - g) + vx / (vl || 1) * g, dy = .82 * (1 - g) + vy / (vl || 1) * g; U.uDir.value.set(dx, dy);
      // glass
      const gw = tool === 'glass' && V >= 1 ? 1 : 0; S.gon += (gw - S.gon) * (1 - Math.exp(-dt * 14)); if (Math.abs(gw - S.gon) < .004) S.gon = gw; else busy = true;
      const h = 1 - Math.exp(-dt * 20); S.gx += (S.gtx - S.gx) * h; S.gy += (S.gty - S.gy) * h; if (Math.hypot(S.gtx - S.gx, S.gty - S.gy) > .15) busy = true;
      // write
      gl.place(S.a, U.uA.value); gl.place(S.b, U.uB.value); U.uIA.value = S.a; U.uIB.value = S.b; U.uT.value = A?.ok ? S.t : 1; U.uLamp.value = S.lamp; U.uL.value.set(S.lx, S.ly);
      U.tB.value = B.p; U.pB.value = B.q; U.hB.value = B.h; if (A?.ok) { U.tA.value = A.p; U.pA.value = A.q; U.hA.value = A.h } U.uPx.value.set(1 / U.uB.value.z, 1 / U.uB.value.w);
      table.q.set(-20, -20, ctx.W + 40, ctx.H + 40); const [bx, by, bw, bh] = S.box; pile.q.set(bx - 2, by - 2, bw + 4, bh + 4);
      glass.m.visible = S.gon > .01; if (glass.m.visible) { const R = Math.min(phone ? 75 : 95, S.box[3] * .36) * (.6 + .4 * S.gon); U.uG.value.set(S.gx, S.gy, R); U.uOn.value = S.gon; U.uLen.value = phone ? clamp(S.box[1] + S.box[3] + 16 - S.gy - R, 24, R * .95) : R * .95; U.tBig.value = B.big || B.p; U.uZ.value = 1 + (zoomFor(B.bw > 1 ? B.bw : 900, U.uB.value.z) - 1) * S.gon; U.uH.value.set(...(phone ? [0, 1] : [.72, .694])); glass.q.set(S.gx - R * 2.4, S.gy - R * 2.4, R * 4.8, R * 4.8) }
      if (busy) ctx.invalidate?.();
    } });

  /* pointer: the pile box is its own drag surface in both tools; vertical swipes still scroll (touch-action: pan-y) */
  const at = e => { const s = $('#stage').getBoundingClientRect(); return [e.clientX - s.left, e.clientY - s.top - S.pan] };
  const lens = (x, y, touch) => keep(x, y - (touch ? LIFT : 0));
  const move = e => { if (!gl?.ready) return; const [x, y] = at(e), touch = e.pointerType !== 'mouse'; if (S.drag === 'lamp') { S.tx = x; S.ty = y; S.want = 1 } else if (tool === 'glass' && (S.drag || !touch)) lens(x, y, touch); else return; gl.wake() };
  box.addEventListener('pointerdown', e => { if (e.button || !gl?.ready || U1() < .3) return; S.full = 1; S.drag = tool; S.touched = true; S.sweep = -1; try { box.setPointerCapture(e.pointerId) } catch {} box.classList.add('held'); if (tool === 'lamp') [S.tx, S.ty] = at(e); move(e) });
  const U1 = () => gl.U.uV.value;
  box.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(n, () => { S.drag = null; box.classList.remove('held'); gl?.wake() });
  bLamp.addEventListener('click', () => { setTool('lamp'); S.touched = true; S.full = 1; if (gl) { S.sweep = 0; gl.wake() } });
  bGlass.addEventListener('click', () => { setTool(tool === 'glass' ? 'lamp' : 'glass'); S.touched = true; S.full = 1; S.sweep = -1; if (gl && tool === 'glass') { const [x, y] = gl.mid(); if (S.gon < .05) { S.gx = x + S.box[2] * .32; S.gy = y + S.box[3] * .3 } S.gtx = x; S.gty = y - S.box[3] * .06; gl.sharp() } gl?.wake() });
  for (const b of [bLamp, bGlass]) b.addEventListener('keydown', e => { const a = ARROW[e.key]; if (!a || !gl) return; e.preventDefault(); S.touched = true; if (b === bGlass && tool === 'glass') lens(S.gtx + a[0] * 26, S.gty + a[1] * 26);
    else if (b === bLamp) { setTool('lamp'); S.sweep = -1; if (S.drag !== 'lamp') { S.drag = 'lamp'; [S.tx, S.ty] = gl.mid(); S.ty -= S.box[3] * .4 } S.tx += a[0] * 40; S.ty += a[1] * 40; clearTimeout(S.kt); S.kt = setTimeout(() => { S.drag = null; gl.wake() }, 900) } gl.wake() });
})();

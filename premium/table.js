/* The table: one WebGL canvas (three.js) for the heap, the dry slices, the real piles and the last flower.

   PLUG-INS (dry.js, lots.js)
     (window.TableScenes ||= []).push({ name:'dry'|'lots', init(ctx){}, frame(ctx,p,dt,t){}, pointer(ctx,type,x,y,ev){} })
     init     once, after three.js and the atlas are in. frame: every tick while any part of the station is on screen, and once more when it has gone.
     p        this scene's own progress, 0..1. dry: its 220svh (phone 200). lots: rake + samples together, 170svh (phone 140).
     The picture is only redrawn when the scroll moved or somebody called ctx.invalidate(). Call it while something moves by itself.
     pointer  type 'down' 'move' 'up' 'cancel' 'tap', x,y in stage px (= group px while the station is home). The canvas is touch-action pan-y.
     ctx.T three   ctx.renderer   ctx.scene   ctx.camera   ctx.W ctx.H ctx.dpr ctx.phone   ctx.group   ctx.station (DOM)
     ctx.light {x,y}   ctx.load(url) -> Promise<Texture> (flipY off, colours untouched)   ctx.invalidate()   ctx.pool
     ctx.rake  0..1 over the 70svh (phone 60) between dry and lots; dry stays visible and dry.frame keeps being called with p = 1 meanwhile
     ctx.pan   how far this station is from home in px (0 = home, + = still below the screen, - = gone above it)
     ctx.offset(name)  distance in px from this group to station 'sweep' | 'dry' | 'lots', so a slice can be raked from one into the next
     ctx.onresize      set a function, it is called after W/H changed
     Units: CSS px, origin top left of the stage, y DOWN, z towards the visitor. The camera is a perspective one whose z = 0 plane is
     exact CSS px, 1400px away. Colours are not managed: a shader writes the final sRGB value. Nothing tests depth unless you ask for it.
     stage.dataset.at = 'sweep' | 'dry' | 'lots' says which station is in front, for CSS.

   THE POOL  ctx.pool.take(n, opts) -> batch: n real slices in ONE draw call. For every slice first its shadow, then the slice, in index
     order, so a shadow falls on the slices below it. Index 0 lies at the bottom.
     batch.put(k, {x,y,a,l, i,f,b,o, z,curl,roll,w, e0,e1,e2,e3})   any subset. Or write batch.data[k*16 + field] yourself:
       0 x  1 y centre   2 a turn in radians (clockwise)   3 l length of the slice in px
       4 i atlas slice 0..15   5 f 1 or -1 (mirrored)   6 b brightness   7 o opacity (0 = not drawn)
       8 z lift above the table in px (80 = 6% larger, shadow moves away)   9 curl -1..1 (ends rise)   10 roll round the long axis (PI = turned over)
       11 w width factor (fresh slices are 1/.72)   12-15 e free numbers for your own hooks
     batch.touch()  after writing: uploads it and asks for a frame.   batch.count  how many are drawn (<= n)   batch.mesh  the three mesh
     batch.sun = Vector4(dx, dy, strength, gain)  shadow offset in px for a slice lying down, 0..1, extra offset per px of lift (slices under 70px throw a shorter shadow).
     opts.group   parent (default: ctx.group)   opts.order  renderOrder (default 10)   opts.uniforms  your own uniforms
     opts.shape   GLSL statements in the vertex shader; change  vec3 p  (px, before the turn; q = -1..1 along and across the slice, E = e, L = length)
     opts.look    GLSL statements in the fragment shader; change  vec4 c  (photo colour, straight alpha; q, E, float shade = light from curl)
     opts.head    GLSL declarations for both hooks (uniforms, functions)
     pool.cells[i] = {len, wid, w, h, rgb} in atlas px   pool.layout = layout.json   pool.scale() = px per layout unit of the hero

   window.Table = { ready, state(), still(), reset() }   event 'table-ready' on window (again after every nap), 'table-still' when the still page takes over. */
(() => {
  const S = window.Stage, $ = (s, r = document) => r.querySelector(s), heap = $('#heap'), stage = $('#stage'), cv = $('#table-gl'), root = document.documentElement;
  if (!S || !S.live || !heap || !stage || !cv) return;
  const { clamp, map, lerp } = S, TAU = Math.PI * 2, STR = 16, X = 0, Y = 1, A = 2, L_ = 3, I = 4, FL = 5, B = 6, O = 7, Z = 8, CU = 9, RO = 10, WD = 11, E = 12;
  const smooth = t => t * t * t * (t * (t * 6 - 15) + 10), out3 = t => 1 - (1 - t) ** 3, inOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  let seed = 7; const rnd = () => ((seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6D2B79F5 | 0), ((seed ^ seed >>> 14) >>> 0) / 4294967296);
  const stations = { sweep: $('.s-sweep'), dry: $('.s-dry'), lots: $('.s-lots') }, NAMES = Object.keys(stations), words = NAMES.map(n => $('.words', stations[n]));
  const lay = $('#contact.lay'), layStage = $('#lay-stage'), slot = $('#lay-slot');
  const D = 1400, ATLAS = 'gl/atlas.webp', URL3 = 'https://cdn.jsdelivr.net/npm/three@0.188.0/+esm';
  // scroll lengths in svh, see the table in the spec
  const LEN = () => S.phone ? { a: 110, b: 200, c: 60, d: 308, first: 56, each: 36, pan: 46, hand: [4, 56] } : { a: 140, b: 220, c: 70, d: 308, first: 70, each: 34, pan: 54, hand: [5, 78] };   // d = the first pile + seven more, one for every `each` of scroll; the sum is the height of .heap in premium.css

  /* ---------- the still page: for good when 3D cannot run, or only while the phone lies on its side ---------- */
  const places = l => [0, l.a, l.a + l.b, l.a + l.b + l.c, l.a + l.b + l.c + l.d]; // where each scene starts, in svh
  let dead = false, ready = false, nap = null, got = null; // dead: the still page is showing.  nap: it will end when the window is tall enough again
  const lying = root.classList.contains('low'); if (lying) { dead = true; nap = { was: false, from: null, wide: innerWidth, y: scrollY }; root.classList.replace('low', 'gl-lost') } // opened on a phone lying on its side: asleep from the start
  const SECS = [...document.querySelectorAll('main > section,.foot')], topOf = e => e.getBoundingClientRect().top, goto_ = y => scrollTo({ top: y, behavior: 'instant' });
  // Where the visitor is. Written down while scrolling, because on a turn the browser moves the page before it tells anyone.
  let spot = null, wide = innerWidth, turning = 0;
  function remember() {
    const mid = innerHeight * .4, list = dead ? [...NAMES.map(n => stations[n]), ...SECS.filter(e => e !== heap)] : SECS, at = list.find(e => { const r = e.getBoundingClientRect(); return r.top <= mid && r.bottom > mid }); if (!at) return spot = null;
    spot = { at, top: topOf(at), y: scrollY }; if (at === heap) { const a = places(LEN()), v = progress(), i = v >= a[3] ? 3 : Math.max(0, a.findIndex((x, k) => v < a[k + 1])); Object.assign(spot, { i, f: (v - a[i]) / (a[i + 1] - a[i]), k: Math.min(2, i) }) }
  }
  addEventListener('scroll', () => { if (!turning && innerWidth === wide) remember() }, { passive: true });
  addEventListener('resize', () => { clearTimeout(turning); turning = setTimeout(() => { turning = 0; wide = innerWidth; remember() }, 300) });
  function leave(w, turned) { // show the still page, at the same place in it
    const early = !ready && location.hash === '#samples'; dead = true; ready = false; root.classList.remove('live', 'gl-ready'); root.classList.add('gl-lost'); S.live = false; words.forEach(e => e && (e.style.translate = '')); grips.forEach(g => g.style.display = 'none'); S.measure(); if (!w) return; const bar = $('.top')?.offsetHeight || 0;
    if (w.at === heap) { const t = early ? stations.lots : w.k ? stations[NAMES[w.k]] : null; t ? goto_(topOf(t) + scrollY - bar + 1) : (turned || scrollY > innerHeight) && goto_(0) } else if (turned) goto_(topOf($('h2', w.at) || w.at) + scrollY - bar - 20); else if (w.top < 0) w.at.scrollIntoView({ behavior: 'instant' });
  }
  function still(why) {
    if (dead && !nap) return; const asleep = nap; nap = null; if (!asleep) { remember(); leave(spot) } grips.forEach(g => g.remove());
    console.info('table: still page (' + why + ')'); if (!asleep) dispatchEvent(new CustomEvent('table-still', { detail: why })); try { renderer?.dispose() } catch {}
  }
  function sleep() { if (dead) return; const n = nap = { was: ready, from: spot, wide: innerWidth }; leave(spot, true); n.y = scrollY; dispatchEvent(new CustomEvent('table-still', { detail: 'too low' })) }
  function wake() {
    if (!nap) return; const { was, from, y } = nap, now = spot; nap = null; dead = false; ready = was; root.classList.remove('gl-lost'); root.classList.add('live'); if (was) root.classList.add('gl-ready'); S.live = true; grips.forEach(g => g.style.display = '');
    if (was) { size(); home === stage ? heapX.resize() : layX.resize(); for (const k in plug) plug[k].ctx.onresize?.() }
    // nobody scrolled in between: back to the very same moment. Otherwise to the scene that was being read
    const l = LEN(), a = places(l), k = now ? NAMES.findIndex(n => stations[n] === now.at) : -1;
    if (from && (!now || now === from || Math.abs(now.y - y) < innerHeight * .15)) goto_(from.at === heap ? heapTop() + lerp(a[from.i], a[from.i + 1], from.f) * svh() : topOf(from.at) + scrollY - from.top);
    else if (k >= 0) goto_(heapTop() + [0, l.a + l.b * .3, a[3] + l.first * .5][k] * svh()); else now?.at.scrollIntoView({ behavior: 'instant' });
    const typing = now?.at.id === 'order' && document.activeElement; if (typing && typing.closest('#quote')) typing.scrollIntoView({ block: 'center', behavior: 'instant' }); // the field in use stays in view
    S.measure(); S.snap(); dirty = true; if (was) dispatchEvent(new CustomEvent('table-ready')); else if (got) try { begin(got) } catch (e) { console.warn('table:', e); still('could not start') } else setTimeout(() => ready || nap || still('took too long'), 9000);
    wide = innerWidth; remember(); // so that a quick second turn starts from here
  }

  /* ---------- links into the pinned part ---------- */
  const heapTop = () => heap.getBoundingClientRect().top + scrollY, svh = () => stage.offsetHeight / 100, progress = () => (scrollY - heapTop()) / svh();
  // the place in the scroll that belongs to pile k (0 = the one that is raked together). here: only if the piles are in front and this is not its place already
  const toPile = (k, here) => { if (dead) return; const l = LEN(), u = progress() - l.a - l.b - l.c; if (here && (u < -l.c * .4 || u > l.d + 50 || (k ? Math.abs(u - l.first - (k - .5) * l.each) < l.each * .55 : u < l.first))) return; scrollTo({ top: heapTop() + (l.a + l.b + l.c + (k ? l.first + (k - .5) * l.each : l.first * .5)) * svh(), behavior: 'instant' }); S.snap() };
  function toSamples(focus) { const l = LEN(); scrollTo({ top: heapTop() + (l.a + l.b + l.c + l.first * .5) * svh(), behavior: 'instant' }); if (focus) { const h = $('h2', stations.lots); h.tabIndex = -1; h.style.outline = 'none'; let n = 0; (function f() { h.focus({ preventScroll: true }); if (document.activeElement !== h && n++ < 90) requestAnimationFrame(f) })() } }
  addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (dead || !a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.pathname !== location.pathname || a.origin !== location.origin) return;
    if (a.hash === '#samples') { e.preventDefault(); if (location.hash !== '#samples') history.pushState(null, '', '#samples'); toSamples(true) }
    else if (a.hash === '#heap') reheap = true });
  addEventListener('popstate', () => { if (!dead && location.hash === '#samples') requestAnimationFrame(() => toSamples()) });
  if (location.hash === '#samples') { const go = () => dead || toSamples(); go(); addEventListener('load', go, { once: true }) }
  let reheap = false;

  /* ---------- start: poster first, then the library and the pictures together ---------- */
  let T, renderer, clear, L, dirty = true, W = 1, H = 1, dpr = 1, home = stage, camY = 0; const grips = [], tex = {}; let pool, mainScene, strip, layScene, cam, view = null;
  const img = u => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => no(new Error('missing ' + u)); i.src = u });
  const early = Promise.all([fetch('gl/layout.json').then(r => { if (!r.ok) throw Error('layout'); return r.json() }), img(ATLAS), img('gl/atlas-shadow.webp')]); early.catch(() => {});
  const scripts = new Promise(ok => { document.addEventListener('DOMContentLoaded', ok, { once: true }); (function both() { (window.TableScenes || []).length > 1 ? ok() : setTimeout(both, 40) })() }); // the other scenes sign up in their own scripts; without them the table would start without those scenes
  const late = setTimeout(() => ready || nap || still('took too long'), Math.max(4000, 12000 - performance.now())); // counted from the moment the page was opened
  // Slow connection: whoever scrolls on before the table is ready still gets every scene, as words with the still pictures
  const early_ = () => { if (ready || dead) return; const l = LEN(), v = progress(), n = v < l.a * .6 ? 'sweep' : v < l.a + l.b + l.c * .4 ? 'dry' : 'lots'; for (const k of NAMES) { stations[k].classList.toggle('on', k === n); if (k === n && n !== 'sweep') { stations[k].classList.add('no-gl'); if (n === 'lots') $('.picker', stations[k])?.classList.add('near') } } };
  addEventListener('scroll', early_, { passive: true });
  // a window too low for the pinned scenes (the phone was turned on its side) gets the still page until it is tall enough again. Same rule as SHORT in build.py; an open keyboard does not count
  const low = matchMedia('(min-width:801px) and (max-height:579px),(max-width:800px) and (max-height:519px)'), typed = 'input:not([type=radio],[type=checkbox]),textarea';
  // awake again after a real turn, or with room to spare: a phone's address bar sliding in and out must not flip the page
  const up = () => { if (nap && !low.matches && (innerWidth !== nap.wide || innerHeight >= (S.phone ? 580 : matchMedia('(pointer:coarse)').matches ? 640 : 580))) wake() }; remember();
  // only once every script of the page has run: scenes that start on the still page would never join the table
  document.addEventListener('DOMContentLoaded', () => { low.addEventListener('change', () => { if (!low.matches) up(); else if (!document.activeElement?.matches(typed)) sleep() }); addEventListener('resize', () => requestAnimationFrame(up)); if (lying) { S.live = false; dispatchEvent(new CustomEvent('table-still', { detail: 'too low' })); up() } else if (low.matches) sleep();
    // a text field kept the table awake: look again once the visitor has left it and any keyboard has gone
    addEventListener('focusout', () => setTimeout(() => low.matches && !document.activeElement?.matches(typed) && sleep(), 700)) });
  requestAnimationFrame(() => setTimeout(() => import(URL3).then(m => { T = m; return scripts }).then(() => early).then(r => { if (dead) got = r; else begin(r) }).catch(e => { console.warn('table:', e); still('could not load') }).finally(() => clearTimeout(late)), 0));

  const VERT = `precision highp float;
in vec3 position;in vec4 iA,iB,iC,iE;uniform mat4 projectionMatrix,modelViewMatrix;uniform vec4 uCell[16],uSize[16],uSun;
out vec2 vUv,vQ;out vec3 vT;out vec4 vE;
/*HEAD*/
void main(){int k=int(iB.x+.5);vec4 cell=uCell[k],size=uSize[k];float L=iA.w,curl=iC.y,roll=iC.z;vec4 E=iE;
 vec2 q0=position.xy*.5;vUv=cell.xy+(q0+.5)*cell.zw;vec2 q=vec2(q0.x*size.x,q0.y*size.y/size.z)*2.;vQ=q;vE=E;
 vec3 p=vec3(q0.x*size.x*L*(1.-abs(curl)*.1*q.x*q.x),q0.y*size.y*L*iB.y*iC.w,curl*L*(.3*q.x*q.x+.05*q.y*q.y));
 float sx=1.2*curl*q.x,sy=sin(roll)+.35*curl*q.y;
 {/*SHAPE*/}
 float cr=cos(roll),sr=sin(roll);p=vec3(p.x,p.y*cr-p.z*sr,p.y*sr+p.z*cr);
 float ca=cos(iA.z),sa=sin(iA.z);vec2 to=vec2(-.58,-.82);
 float shade=1.+clamp(-(sx*dot(to,vec2(ca,sa))+sy*dot(to,vec2(-sa,ca)))*.3,-.13,.13);
 float z=p.z+iC.x,up=max(z,0.);vec2 at;
 if(position.z<.5){at=iA.xy+mat2(ca,sa,-sa,ca)*(p.xy*(1.+up*.0016))+uSun.xy*min(1.,L/70.)*(1.+up*uSun.w);z=0.;vT=vec3(0.,uSun.z*iB.w/(1.+up*.011),1.);}
 else{at=iA.xy+mat2(ca,sa,-sa,ca)*p.xy;vT=vec3(1.,shade*iB.z,iB.w);}
 gl_Position=iB.w<.004?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(at,z,1.);}`;
  const FRAG = `precision highp float;in vec2 vUv,vQ;in vec3 vT;in vec4 vE;out vec4 O;uniform sampler2D tAtlas,tShadow;
/*HEAD*/
void main(){if(vT.x<.5){O=vec4(.133,.078,.031,texture(tShadow,vUv).r*vT.y);return;}
 vec4 c=texture(tAtlas,vUv,-.6),E=vE;vec2 q=vQ;float shade=vT.y;c.rgb*=shade;{/*LOOK*/}
 O=vec4(c.rgb,c.a*vT.z);}`;
  // the logo flower: every petal is its own piece, so it can swell; the flood is one radius
  const F_FLOWER = `precision highp float;in vec2 P;out vec4 O;uniform sampler2D tPetal;uniform vec2 uC;uniform float uR,uLod,uFlood,uFull,uPet[8];
const vec3 TABLE=vec3(${241 / 255},${242 / 255},${240 / 255}),SUN=vec3(${251 / 255},${194 / 255},${15 / 255});
void main(){vec2 d=(P-uC)/uR*100.;float n=floor(atan(d.x,-d.y)/.7853981634+.5),t=n*.7853981634;int k=int(mod(n+8.,8.));
 vec2 u=vec2(d.x*cos(t)+d.y*sin(t),d.x*sin(t)-d.y*cos(t))/max(uPet[k],.01);float minor=mod(n+8.,2.);
 float m=u.y<0.||abs(u.x)>23.5||u.y>103.?0.:textureLod(tPetal,vec2((u.x/48.+.5+minor)*.5,u.y/104.),uLod).r;
 float r=length(P-uC),w=atan(d.y,d.x),e=uFlood*(1.+.035*sin(w*3.+1.)+.022*sin(w*7.+uFlood*.004)+.012*sin(w*13.));
 float f=uFlood>0.?clamp(e-r+.5,0.,1.):0.;vec3 petal=mix(SUN,vec3(1.),f);
 O=uFull>.5?vec4(mix(mix(TABLE,SUN,f),petal,m),1.):vec4(petal,m);}`;
  const V_PLAIN = `precision highp float;in vec3 position;uniform mat4 projectionMatrix,modelViewMatrix;uniform vec4 uQ;out vec2 P;void main(){P=uQ.xy+position.xy*uQ.zw;gl_Position=projectionMatrix*modelViewMatrix*vec4(P,0.,1.);}`;

  function makePool() {
    // one instance = two ribbons, 8 x 2 pieces each: the shadow, then the slice on top of it
    const pos = [], idx = [], nx = 8, ny = 2; for (let k = 0; k < 2; k++) { const o = pos.length / 3; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) pos.push(x / nx * 2 - 1, y / ny * 2 - 1, k);
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = o + y * (nx + 1) + x, b = a + nx + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) } }
    const P = new T.BufferAttribute(new Float32Array(pos), 3), N = L.atlas.size, cells = L.atlas.slices;
    const shared = { tAtlas: { value: tex.atlas }, tShadow: { value: tex.shadow }, uCell: { value: cells.map(c => new T.Vector4(c.x / N, c.y / N, c.w / N, c.h / N)) }, uSize: { value: cells.map(c => new T.Vector4(c.w / c.len, c.h / c.len, c.wid / c.len, 0)) } };
    const NAME = { x: 0, y: 1, a: 2, l: 3, i: 4, f: 5, b: 6, o: 7, z: 8, curl: 9, roll: 10, w: 11, e0: 12, e1: 13, e2: 14, e3: 15 };
    return { cells, layout: L, scale: () => heapS.s, take(n, o = {}) {
      const data = new Float32Array(n * STR), buf = new T.InstancedInterleavedBuffer(data, STR, 1), g = new T.InstancedBufferGeometry(); buf.setUsage(T.DynamicDrawUsage); g.setIndex(idx); g.setAttribute('position', P);
      ['iA', 'iB', 'iC', 'iE'].forEach((m, k) => g.setAttribute(m, new T.InterleavedBufferAttribute(buf, 4, k * 4))); g.instanceCount = n;
      for (let k = 0; k < n; k++) { data[k * STR + FL] = data[k * STR + B] = data[k * STR + O] = data[k * STR + WD] = 1; data[k * STR + L_] = 100 }
      const sun = new T.Vector4(7 * heapS.s, 9.9 * heapS.s, L.shadow.alpha, .055), head = '\n' + (o.head || '') + '\n';
      const mat = new T.RawShaderMaterial({ glslVersion: T.GLSL3, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, uniforms: { ...shared, uSun: { value: sun }, ...o.uniforms },
        vertexShader: VERT.replace('/*HEAD*/', () => head).replace('/*SHAPE*/', () => o.shape || ''), fragmentShader: FRAG.replace('/*HEAD*/', () => head).replace('/*LOOK*/', () => o.look || '') });
      const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = o.order ?? 10; (o.group || view.group).add(mesh);
      return { n, data, mesh, sun, get count() { return g.instanceCount }, set count(v) { g.instanceCount = v; dirty = true }, put(k, v) { for (const f in v) data[k * STR + NAME[f]] = v[f] }, touch() { buf.needsUpdate = true; dirty = true } } } };
  }
  function petalPlate() { // both petal shapes side by side, white on black, read as a mask
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), M = ['M0-13.4C-4-30-19.4-52-19.4-78C-19.4-92-11-100 0-100S19.4-92 19.4-78C19.4-52 4-30 0-13.4Z', 'M0-11.5C-4-25-15.4-42-15.4-62C-15.4-74-8.5-80.5 0-80.5S15.4-74 15.4-62C15.4-42 4-25 0-11.5Z'];
    g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; M.forEach((d, i) => { g.setTransform(256 / 48, 0, 0, -512 / 104, 128 + i * 256, 0); g.fill(new Path2D(d)) }); const t = new T.CanvasTexture(c); t.flipY = false; t.minFilter = T.LinearMipmapLinearFilter; t.colorSpace = T.NoColorSpace; return t;
  }
  let quadGeo; function flowerMesh(scene, full) {
    const u = { tPetal: { value: tex.petal }, uC: { value: new T.Vector2() }, uR: { value: 1 }, uLod: { value: 0 }, uFlood: { value: 0 }, uFull: { value: full ? 1 : 0 }, uPet: { value: new Float32Array(8).fill(1) }, uQ: { value: new T.Vector4() } };
    quadGeo ||= (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g })();
    const m = new T.Mesh(quadGeo, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: V_PLAIN, fragmentShader: F_FLOWER, uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = -10; scene.add(m);
    return { mesh: m, u, at(x, y, r) { u.uC.value.set(x, y); u.uR.value = r; u.uLod.value = Math.max(0, Math.log2(4.92 / (r * dpr / 100)) - .35); full ? u.uQ.value.set(0, 0, W, H) : u.uQ.value.set(x - r * 1.15, y - r * 1.15, r * 2.3, r * 2.3) } };
  }

  /* ---------- scene 1: the heap and the hand ---------- */
  const heapS = { s: 1 };
  function makeHeap(group) {
    const FR = 9, SPIN = 8, CELL = 48; let lay_, n = 0, crumbs = 0, total = 0, b, flower, wall = 0, wallY = -1e4, ox = 0, oy = 0, s = 1, fx = 0, fy = 0, fr = 1, tall = false;
    let vx, vy, va, hz, vz, vr, st, base, grip, jit, home, tw, awake = 0, done = false, cover = 0, beat = -1, checkIn = 0, cols = 1, rows = 1, cnt, avx, avy, calmCnt, half = 0;
    const tallMQ = matchMedia(L.tall.media), pts = [];
    // points that say whether a petal is still covered
    for (let k = 0; k < 8; k++) { const big = k % 2 === 0, t = k * Math.PI / 4; for (let u = big ? 26 : 22; u <= (big ? 97 : 78); u += 8) { const w = (big ? 19 : 15) * Math.sin(Math.PI * clamp((u - 10) / (big ? 104 : 86))) ** .9; for (const v of [-.75, 0, .75]) { const x = v * w; pts.push(x * Math.cos(t) + u * Math.sin(t), x * Math.sin(t) - u * Math.cos(t)) } } }
    const hands = { user: hand(), scroll: hand(), auto: hand() }; function hand() { return { on: false, x: 0, y: 0, vx: 0, vy: 0, path: [], R: 90, k: 1 } }
    function measure() { tall = tallMQ.matches; lay_ = tall ? L.tall : L.wide; s = Math.max(W / lay_.w, H / lay_.h); ox = (W - lay_.w * s) * lay_.fit[0]; oy = (H - lay_.h * s) * lay_.fit[1] + (parseFloat(getComputedStyle(stage).getPropertyValue('--drop')) || 0); // --drop moves poster and heap down on phones, clear of the words
      heapS.s = s; fx = lay_.flower.x * s + ox; fy = lay_.flower.y * s + oy; fr = lay_.flower.r * s;
      // slices never end up behind the words
      const sr = stage.getBoundingClientRect(), box = [...stations.sweep.querySelectorAll('h1,.lead,.acts')].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect() }), off = parseFloat(words[0].style.translate.split(' ')[1]) || 0;
      wall = tall ? -1e4 : Math.max(...box.map(r => r.right - sr.left)) + 26; wallY = tall ? Math.max(...box.map(r => r.bottom - sr.top - off)) + 12 : -1e4; cols = Math.ceil((W + 320) / CELL); rows = Math.ceil((H + 320) / CELL); cnt = new Float32Array(cols * rows); avx = new Float32Array(cols * rows); avy = new Float32Array(cols * rows); calmCnt = new Float32Array(cols * rows); stage.style.setProperty('--hx', fx + 'px'); stage.style.setProperty('--hy', Math.min(H - 64, fy + fr * 1.1) + 'px') }
    const cell = (x, y) => { const i = clamp(Math.floor((x + 160) / CELL), 0, cols - 1), j = clamp(Math.floor((y + 160) / CELL), 0, rows - 1); return j * cols + i };
    function reset() {
      measure(); seed = 11; const R = lay_.slices; n = R.length; crumbs = Math.round(n * .3); total = n + crumbs;
      if (!b || b.n !== total) { if (b) { group.remove(b.mesh); b.mesh.geometry.deleteAttribute('position'); /* shared with every other batch: disposing it here would empty theirs */ b.mesh.geometry.dispose(); b.mesh.material.dispose() } b = pool.take(total, { group, order: 0 }); vx = new Float32Array(total); vy = new Float32Array(total); va = new Float32Array(total); hz = new Float32Array(total); vz = new Float32Array(total); vr = new Float32Array(total); st = new Uint8Array(total); grip = new Float32Array(total); jit = new Float32Array(total); home = new Float32Array(total * 2); tw = new Array(total) }
      for (const a of [vx, vy, va, hz, vz, vr, st]) a.fill(0); tw.fill(null); b.sun.set(L.shadow.dx * s, L.shadow.dy * s, L.shadow.alpha, .055);
      for (let k = 0; k < total; k++) { let r, o = k * STR, d = b.data;
        if (k < crumbs) { // broken bits, each hidden under a slice until that slice is moved
          const q = R[Math.floor(n * (.35 + .65 * rnd()))]; r = [Math.floor(rnd() * 16), q[1] + (rnd() - .5) * 16, q[2] + (rnd() - .5) * 16, rnd() * TAU, 7 + 17 * rnd() ** 2.5, 1, .8 + rnd() * .25]; grip[k] = .18 + rnd() * .3 }
        else { r = R[k - crumbs]; grip[k] = .72 + .28 * (k - crumbs) / n + (rnd() - .5) * .1 }
        d[o + I] = r[0]; d[o + X] = home[k * 2] = r[1] * s + ox; d[o + Y] = home[k * 2 + 1] = r[2] * s + oy; d[o + A] = r[3]; d[o + L_] = r[4] * s; d[o + FL] = r[5]; d[o + B] = r[6]; d[o + O] = half && k >= crumbs && k < crumbs + n * .7 && k % 2 ? 0 : 1; d[o + Z] = d[o + CU] = d[o + RO] = 0; d[o + WD] = 1; jit[k] = rnd() }
      calmCnt.fill(0); for (let k = crumbs; k < total; k++) calmCnt[cell(b.data[k * STR], b.data[k * STR + 1])]++;
      done = offered = false; calm = 0; beat = -1; awake = 0; auto = -1; reach = 0; for (const h of Object.values(hands)) { h.on = false; h.path.length = 0; h.vx = h.vy = 0 } flower.at(fx, fy, fr); flower.u.uPet.value.fill(1); cover = covered(); start = cover; hang(); b.touch();
    }
    function resize() { // keep what the visitor did: carry every slice over in layout units
      const os = s, a = ox, c = oy, was = tall; measure(); if (was !== tall || !b) return reset(); const d = b.data; for (let k = 0; k < total; k++) { const o = k * STR; d[o + X] = (d[o + X] - a) / os * s + ox; d[o + Y] = (d[o + Y] - c) / os * s + oy; d[o + L_] *= s / os; home[k * 2] = (home[k * 2] - a) / os * s + ox; home[k * 2 + 1] = (home[k * 2 + 1] - c) / os * s + oy; if (tw[k]) { tw[k] = null; st[k] = 1 } }
      calmCnt.fill(3); b.sun.set(L.shadow.dx * s, L.shadow.dy * s, L.shadow.alpha, .055); flower.at(fx, fy, fr); hang(); b.touch(); if (done) finish() }
    // share of the petal points under a slice
    let start = 1, over = 0; const near = []; const hang = () => { const d = b.data; let m = 0, y = 0; for (let k = crumbs; k < total; k++) { m = Math.max(m, d[k * STR + L_]); y = Math.max(y, home[k * 2 + 1]) } over = Math.max(y - H, 78) + m * .5 + 24 }; function covered() { const d = b.data; near.length = 0; for (let k = crumbs; k < total; k++) { const o = k * STR; if (d[o + O] > 0 && Math.hypot(d[o] - fx, d[o + 1] - fy) < fr + d[o + L_] * .5) near.push(o) }
      let c = 0; const m = fr / 100; for (let i = 0; i < pts.length; i += 2) { const px = fx + pts[i] * m, py = fy + pts[i + 1] * m; for (const o of near) { const x = px - d[o], y = py - d[o + 1], ca = Math.cos(d[o + A]), sa = Math.sin(d[o + A]), l = d[o + L_]; if (Math.abs(x * ca + y * sa) < l * .45) { const q = pool.cells[d[o + I]]; if (Math.abs(y * ca - x * sa) < l * q.wid / q.len * .4) { c++; break } } } } return c / (pts.length / 2) }
    // nearest distance from the flower's middle to a slice lying at x,y
    const clear = (x, y, a, l) => { const ca = Math.cos(a), sa = Math.sin(a), t = clamp((fx - x) * ca + (fy - y) * sa, -l * .47, l * .47); return Math.hypot(x + ca * t - fx, y + sa * t - fy) };
    function finish() { // the rest slides off the petals by itself
      done = true; const d = b.data; let any = false;
      for (let k = 0; k < total; k++) { const o = k * STR, l = d[o + L_], x = d[o], y = d[o + 1], a = d[o + A], q = pool.cells[d[o + I]], hw = l * q.wid / q.len * .45, need = fr * 1.03 + hw; if (d[o + O] === 0 || clear(x, y, a, l) > need) continue;
        let a0 = Math.atan2(y - fy, x - fx) + (rnd() - .5) * .3, best = null; const da = (rnd() - .5) * 1.1, a1 = a + da;
        for (let t = 0; t < 15 && !best; t++) { const an = a0 + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .22; for (let r = Math.max(fr * .6, Math.hypot(x - fx, y - fy)); r < fr * 3; r += 8) { const nx = fx + Math.cos(an) * r, ny = fy + Math.sin(an) * r; if (clear(nx, ny, a1, l) > need + 4 + jit[k] * 26) { if (nx > limX(k, a1, l) && ny > limY(k, a1, l)) best = [nx, ny]; break } } }
        if (!best) best = [fx + fr * 1.6, y]; tw[k] = { t: -rnd() * .22 - (Math.hypot(x - fx, y - fy) / fr) * .05, x, y, a, x1: best[0], y1: best[1], a1 }; st[k] = 2; any = true }
      beat = any ? -.55 : -.1; dirty = true }
    const limX = (k, a, l) => Math.min(home[k * 2], wall + l * .46 * Math.abs(Math.cos(a)) + jit[k] * 62), limY = (k, a, l) => Math.min(home[k * 2 + 1], wallY + l * .46 * Math.abs(Math.sin(a)) + jit[k] * 26);
    function contact(h, dt) {
      const sp = Math.hypot(h.vx, h.vy); if (sp < 8) return; const d = b.data, R = h.R, ux = h.vx / sp, uy = h.vy / sp;
      for (let k = 0; k < total; k++) { if (st[k] === 2) continue; const o = k * STR, x = d[o], y = d[o + 1], l = d[o + L_], rr = R + l * .4; if (Math.abs(x - h.x) > rr || Math.abs(y - h.y) > rr || !d[o + O]) continue;
        const ca = Math.cos(d[o + A]), sa = Math.sin(d[o + A]), t = clamp((h.x - x) * ca + (h.y - y) * sa, -l * .4, l * .4), rx = ca * t, ry = sa * t; let nx = x + rx - h.x, ny = y + ry - h.y; const q = Math.hypot(nx, ny); if (q > R) continue;
        nx /= q || 1; ny /= q || 1; const w = 1 - q / R, soft = w * (2 - w), ahead = clamp(.62 + .5 * (nx * ux + ny * uy), .06, 1), g = grip[k] * h.k * (.45 + .55 * soft) * ahead;
        const push = Math.min(sp, 1500) * (.42 + .3 * soft), tx = h.vx * g + nx * push * grip[k] * h.k, ty = h.vy * g + ny * push * grip[k] * h.k, e = 1 - Math.exp(-(dt * 30 + sp * dt / R * 2.4) * (.35 + soft)); // time and distance under the hand: a quick swipe grips as well as a slow one
        const dx = (tx - vx[k]) * e, dy = (ty - vy[k]) * e; vx[k] += dx; vy[k] += dy;
        va[k] += clamp((rx * dy - ry * dx) / (l * l * .1 + t * t) * .8, -5, 5); st[k] = 1; if (k >= crumbs) { d[o + Z] += (22 * soft * h.k + 10 * jit[k] - d[o + Z]) * Math.min(1, dt * 14); d[o + CU] += (clamp(sp / 1500) * (.16 + .3 * jit[k]) - d[o + CU]) * Math.min(1, dt * 12) } }
    }
    function step(dt) {
      const d = b.data, fr1 = Math.exp(-FR * dt), sp1 = Math.exp(-SPIN * dt), zr = Math.exp(-7 * dt); awake = 0;
      cnt.fill(0); avx.fill(0); avy.fill(0); for (let k = crumbs; k < total; k++) { const o = k * STR; if (!d[o + O]) continue; const c = cell(d[o], d[o + 1]); cnt[c]++; avx[c] += vx[k]; avy[c] += vy[k] }
      for (let k = 0; k < total; k++) {
        const o = k * STR;
        if (st[k] === 2) { const w = tw[k]; w.t += dt / .62; awake++; if (w.t < 0) continue; const t = Math.min(1, w.t), e = inOut(t); d[o] = lerp(w.x, w.x1, e); d[o + 1] = lerp(w.y, w.y1, e); d[o + A] = lerp(w.a, w.a1, out3(t)); d[o + Z] = lerp(d[o + Z], k < crumbs ? 0 : 26 * Math.sin(Math.PI * t) + 6 * t, .4); d[o + CU] = .16 * Math.sin(Math.PI * t); if (t >= 1) { st[k] = 1; tw[k] = null; vx[k] = vy[k] = va[k] = 0 } continue }
        const c = cell(d[o], d[o + 1]), big = k >= crumbs, over = big ? cnt[c] - Math.max(3, calmCnt[c]) : 0;
        if (!st[k]) { // a moving ridge shoves the slices it runs into
          if (over > 0 && cnt[c]) { const mx = avx[c] / cnt[c], my = avy[c] / cnt[c]; if (mx * mx + my * my > 1600) { st[k] = 1; vx[k] = mx * .5; vy[k] = my * .5; va[k] = (jit[k] - .5) * 3 } } if (!st[k]) continue }
        let up = 0; if (over > 0) { const i = c % cols, l = i ? cnt[c - 1] : 9, r = i < cols - 1 ? cnt[c + 1] : 9, u = c >= cols ? cnt[c - cols] : 9, w = c < cols * (rows - 1) ? cnt[c + cols] : 9, f = Math.min(over, 5) * 210 * dt; if (Math.hypot(vx[k], vy[k]) > 14) { vx[k] += clamp(l - r, -3, 3) * f; vy[k] += clamp(u - w, -3, 3) * f } up = Math.min(58, over * 9 * (.4 + jit[k])) }
        let v = Math.hypot(vx[k], vy[k]); if (v > 0) { const m = Math.max(0, v * fr1 - 70 * dt) / v; vx[k] *= m; vy[k] *= m; v *= m } va[k] *= sp1;
        d[o] += vx[k] * dt; d[o + 1] += vy[k] * dt; d[o + A] += va[k] * dt;
        const a = d[o + A], l = d[o + L_], lx = big ? limX(k, a, l) : wall, ly = big ? limY(k, a, l) : wallY; if (d[o] < lx) { d[o] = lx; vx[k] *= -.12; vy[k] *= .8 } if (d[o + 1] < ly) { d[o + 1] = ly; vy[k] *= -.12; vx[k] *= .8 }
        const m = 34 + jit[k] * 44; if (tall && d[o] < -m) { d[o] = -m; vx[k] = 0 } if (d[o] > W + m) { d[o] = W + m; vx[k] = 0 } if (!tall && d[o + 1] < -m) { d[o + 1] = -m; vy[k] = 0 } if (d[o + 1] > H + m) { d[o + 1] = H + m; vy[k] = 0 }
        if (hz[k] > 0 || vz[k] > 0) { vz[k] -= 2600 * dt; hz[k] += vz[k] * dt; if (vr[k]) d[o + RO] += vr[k] * dt; if (hz[k] <= 0) { hz[k] = 0; if (vz[k] < -260) { vz[k] *= -.2; vx[k] *= .5; vy[k] *= .5 } else vz[k] = 0; if (vr[k]) { if (Math.abs(d[o + RO]) > 1.6) d[o + FL] *= -1; d[o + RO] = 0; vr[k] = 0 } } }
        d[o + Z] = hz[k] > 0 ? Math.max(hz[k], up) : up + (d[o + Z] - up) * zr; d[o + CU] *= zr;
        if (v < 2 && Math.abs(va[k]) < .03 && Math.abs(d[o + Z] - up) < .6 && hz[k] <= 0 && Math.abs(d[o + CU]) < .012) { st[k] = 0; vx[k] = vy[k] = va[k] = 0 } else awake++;
      }
    }
    // move a hand along its waiting points while the slices react
    function run(dt) {
      let len = 0; const act = []; for (const h of Object.values(hands)) { if (!h.on || !h.path.length) { if (h.vx || h.vy) { h.vx *= .6; h.vy *= .6; if (Math.hypot(h.vx, h.vy) < 10) h.vx = h.vy = 0 } continue }
        const p = [[h.x, h.y], ...h.path]; h.path.length = 0; let l = 0; const seg = p.slice(1).map((q, i) => { const m = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); l += m; return m }); act.push({ h, p, seg, l }); len = Math.max(len, l / (h.R * .3)) }
      if (!act.length && !awake && !Object.values(hands).some(h => h.vx || h.vy)) return false;
      const N = Math.min(70, Math.max(Math.ceil(dt / .0085), Math.ceil(len))), q = dt / N;
      for (let i = 1; i <= N; i++) { for (const { h, p, seg, l } of act) { let t = l * i / N, j = 0; while (j < seg.length - 1 && t > seg[j]) t -= seg[j++]; const u = seg[j] ? clamp(t / seg[j]) : 1, nx = lerp(p[j][0], p[j + 1][0], u), ny = lerp(p[j][1], p[j + 1][1], u), cap = Math.min(1, 3000 / (Math.hypot(nx - h.x, ny - h.y) / q || 1)), e = 1 - Math.exp(-q * 70);
            h.vx += ((nx - h.x) / q * cap - h.vx) * e; h.vy += ((ny - h.y) / q * cap - h.vy) * e; h.x = nx; h.y = ny; contact(h, q) } step(q) }
      b.touch(); return true;
    }
    function tap(x, y) { const d = b.data, R = 120; for (let k = 0; k < total; k++) { const o = k * STR, dx = d[o] - x, dy = d[o + 1] - y, q = Math.hypot(dx, dy); if (q > R || st[k] === 2) continue; const w = 1 - q / R; vz[k] = 170 + 430 * w * (.5 + .5 * jit[k]); vx[k] += dx / (q || 1) * (60 + 170 * w); vy[k] += dy / (q || 1) * (60 + 170 * w); va[k] += (jit[k] - .5) * 9; if (k >= crumbs && jit[k] > .62) vr[k] = (jit[k] > .8 ? 1 : -1) * Math.PI / (2 * vz[k] / 2600); hz[k] = .01; st[k] = 1 } awake = 1; checkIn = 0 }
    // the scroll's hand: an S over the flower. Points in flower radii.
    const curve = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t); o.push([f(0), f(1)]) } } o.push(P[P.length - 1]); return o };
    const ESS = curve([[-1.15, -.62], [-.3, -.78], [.62, -.74], [1.12, -.4], [.7, -.02], [-.1, .02], [-.85, .1], [-1.02, .46], [-.45, .72], [.4, .76], [1.3, .7]], 12), HELLO = curve([[-1.25, .3], [-.85, -.35], [-.35, -.72], [.3, -.86], [1.05, -.95]], 14);
    const along = (P, t) => { const f = clamp(t) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)); return [fx + lerp(P[i][0], P[i + 1][0], f - i) * fr, fy + lerp(P[i][1], P[i + 1][1], f - i) * fr] };
    let auto = -1, reach = 0, path = HELLO, took = 1.1, calm = 0, offered = false; const size = () => S.phone ? 64 : 90;
    const put = (h, x, y, first) => { if (h === hands.user) calm = 0; if (first || !h.on) { h.x = x; h.y = y; h.vx = h.vy = 0; h.on = true; h.path.length = 0 } else h.path.push([x, y]) };
    flower = flowerMesh(group, false);
    return { reset, resize, tap, hands, put, size, get done() { return done }, get cover() { return cover }, get awake() { return awake }, get data() { return b.data }, get over() { return over }, show(v) { if (group.visible !== v) { group.visible = v; dirty = true } }, get flower() { return { x: fx, y: fy, r: fr } }, get wall() { return [wall, wallY] },
      hello() { auto = 0; path = HELLO; took = 1.1 }, tidy() { if (done) { const c = covered(); if (c > 0 && c < .22) finish() } }, stopHello() { if (auto >= 0) { auto = -1; hands.auto.on = false } }, thin() { half = 1; const d = b.data; for (let k = crumbs; k < crumbs + n * .7; k++) if (k % 2) d[k * STR + O] = 0; b.touch() },
      frame(dt, sp) {
        if (auto >= 0) { const h = hands.auto, f = auto === 0; auto += dt / took; h.R = size(); h.k = 1; put(h, ...along(path, inOut(clamp(auto)) * .4 + clamp(auto) * .6), f); if (auto >= 1.02) { auto = -1; h.on = false; if (path === ESS && !done) finish() } }
        // the visitor uncovered half of it and stopped: the unseen hand sweeps the rest away, once
        if (!done && !offered && auto < 0 && 1 - cover / start >= .45 && (calm += dt) > 2.5) { offered = true; auto = 0; path = ESS; took = 1.5 }
        if (sp > reach && !done && scrollY > S.y - 3) { // only on the way down, never while a link flies the page back up
          const h = hands.scroll; h.R = size() * 1.05; h.k = 1; if (!h.on) put(h, ...along(ESS, reach), true); const n = Math.ceil((sp - reach) * 40); for (let i = 1; i <= n; i++) put(h, ...along(ESS, lerp(reach, sp, i / n))); reach = sp }
        const moved = run(dt); if (moved && !done && --checkIn < 0) { checkIn = 6; cover = covered(); if (1 - cover / start >= .7) finish() } if (!done && reach >= 1) finish();
        if (beat > -1) { const p = flower.u.uPet.value; beat += dt; let live = false; for (let k = 0; k < 8; k++) { const t = beat - k * .035; if (t < .8) live = true; p[k] = t <= 0 ? 1 : 1 + .055 * Math.exp(-t * 6) * Math.sin(t * 17) } if (!live) { beat = -1; p.fill(1) } dirty = true }
      } };
  }

  /* ---------- scene 7: lay the flower ---------- */
  function makeLay() {
    if (!lay || !layStage || !slot) return null; const scene = layScene, group = new T.Group(); group.scale.y = -1; scene.add(group); const fl = flowerMesh(group, true), b = pool.take(8, { group, order: 1 }), base = L.lay.wide, hint = $('#lay-hint');
    let cx = 0, cy = 0, r = 1, far = 1, p = 0, flood = 0, flooded = false, wave = -1, big = 1, moving = true, touched = false; const order = [0, 1, 2, 3, 4, 5, 6, 7], hot = new Float32Array(8), HOME = [3, 6, 1, 4, 7, 2, 5, 0];
    const it = base.slices.map((q, k) => ({ k, i: q[0], f: q[5], own: q[7] / 45, l0: q[4] / base.flower.r, x: 0, y: 0, a: 0, l: 1, z: 0, curl: 0, roll: 0, petal: -1, by: '', tw: null, drag: null }));
    const seat = n => { const q = base.slices.find(s => s[7] === n * 45), t = n * Math.PI / 4, d = Math.hypot(q[1] - base.flower.x, q[2] - base.flower.y) / base.flower.r * r; return { x: cx + Math.sin(t) * d, y: cy - Math.cos(t) * d, a: t - Math.PI / 2, l: q[4] / base.flower.r * r } };
    const rest = s => { const n = HOME[s.k], t = (n + .5) * Math.PI / 4, j = Math.sin(s.k * 7.3), rx = Math.min(slotBox.w / 2 - r * .16, r * 1.62), ry = Math.min(slotBox.h / 2 - r * .12, r * 1.4), sx = Math.sin(t), sy = -Math.cos(t); return { x: cx + Math.sign(sx) * rx * Math.abs(sx) ** .75, y: cy + Math.sign(sy) * ry * Math.abs(sy) ** .75, a: Math.atan2(sy, sx) + Math.PI / 2 + j * .5, l: s.l0 * r } };
    let slotBox = { w: 1, h: 1 }, grow = .15;
    it.forEach(s => { const g = document.createElement('i'); g.className = 'lay-grip'; g.setAttribute('aria-hidden', 'true'); layStage.insertBefore(g, layStage.firstChild.nextSibling); grips.push(g); s.el = g;
      const at = e => { const q = layStage.getBoundingClientRect(); return [(e.clientX - q.left - cx) / big + cx, (e.clientY - q.top - cy) / big + cy] };
      g.addEventListener('pointerdown', e => { if (e.button || s.drag) return; e.preventDefault(); try { g.setPointerCapture(e.pointerId) } catch {} const [x, y] = at(e); s.drag = { x, y, gx: x - s.x, gy: y - s.y, a: s.a }; s.tw = null; s.petal = -1; s.by = 'hand'; touched = true; if (hint) hint.classList.add('gone'); order.push(order.splice(order.indexOf(s.k), 1)[0]); g.classList.add('held'); moving = dirty = true });
      g.addEventListener('pointermove', e => { if (s.drag) { [s.drag.x, s.drag.y] = at(e); moving = dirty = true } });
      const up = () => { if (!s.drag) return; const end = { x: s.drag.x - s.drag.gx, y: s.drag.y - s.drag.gy }; s.drag = null; g.classList.remove('held'); const n = nearest(end); if (n >= 0) go(s, n, 'hand', .35); else { s.tw = { t: 0, d: .3, x: s.x, y: s.y, a: s.a, l: s.l, z: s.z, x1: clamp(end.x, cx - slotBox.w / 2 + 24, cx + slotBox.w / 2 - 24), y1: clamp(end.y, cy - slotBox.h / 2 + 10, cy + slotBox.h / 2 - s.l * .4), a1: s.a, l1: s.l0 * r, hop: 0 } } hot.fill(0); moving = dirty = true };
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) g.addEventListener(t, up) });
    const taken = n => it.some(s => s.petal === n), nearest = s => { let best = -1, m = Math.hypot(s.x - cx, s.y - cy) < r ? r * 2 : 70; // anywhere on the flower finds the nearest free petal, outside it within 70px
      for (let n = 0; n < 8; n++) if (!taken(n)) { const q = seat(n), d = Math.hypot(q.x - s.x, q.y - s.y); if (d < m) { m = d; best = n } } return best };
    const turnTo = (a, to) => { let d = (to - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d };
    function go(s, n, by, d = .55) { const q = n < 0 ? rest(s) : seat(n); s.petal = n; s.by = by; s.tw = { t: 0, d, x: s.x, y: s.y, a: s.a, l: s.l, z: s.z, x1: q.x, y1: q.y, a1: turnTo(s.a, q.a), l1: q.l, hop: by === 'hand' ? 6 : 46 }; moving = dirty = true }
    function resize() { const g = layStage.getBoundingClientRect(), q = slot.getBoundingClientRect(); slotBox = { w: q.width, h: q.height }; cx = q.left - g.left + q.width / 2; cy = q.top - g.top + q.height / 2; r = Math.min(q.width * (S.phone ? .37 : .345), q.height * (S.phone ? .37 : .345), 232); grow = S.phone ? .08 : .15; far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(c => Math.hypot(c[0] - cx, c[1] - cy))) * 1.09;
      fl.at(cx, cy, r * big); b.sun.set(5, 7, L.shadow.alpha, .055); for (const s of it) { s.tw = null; const t = s.petal < 0 ? rest(s) : seat(s.petal); if (!s.drag) Object.assign(s, t, { z: 0, curl: 0 }) } moving = dirty = true }
    function frame(dt, v) {
      if (v !== p) { p = v; dirty = true }
      // scrolling lays them one by one, and takes back only what scrolling laid
      const want = Math.round(map(p, .1, .74) * 8 - .5 + .499), put = it.filter(s => s.petal >= 0).length;
      if (put < want && !it.some(s => s.drag)) { const s = it.filter(s => s.petal < 0).sort((a, c) => a.k - c.k)[0]; if (s) { const n = !taken(s.own) ? s.own : [0, 1, 2, 3, 4, 5, 6, 7].find(n => !taken(n)); order.push(order.splice(order.indexOf(s.k), 1)[0]); go(s, n, 'scroll') } }
      else if (put > want) { const s = it.filter(s => s.petal >= 0 && s.by === 'scroll').pop(); if (s) go(s, -1, 'scroll', .5) }
      if (hint) hint.classList.toggle('gone', touched || p > .12);
      const full = it.every(s => s.petal >= 0 && !s.tw); if (full && !flooded) { flooded = true; wave = 0 } if (flooded && want < 8 && put < 8 && !it.some(s => s.drag) && !it.some(s => s.by === 'hand')) flooded = false;
      const f0 = flood; flood = clamp(flood + (flooded ? dt / .7 : -dt / .5)); if (f0 !== flood) { fl.u.uFlood.value = flood <= 0 ? 0 : inOut(flood) * far; const u = flood - 1; big = flood <= 0 ? 1 : 1 + grow * (1 + 2.7 * u * u * u + 1.7 * u * u); fl.at(cx, cy, r * big); moving = true }
      if (!moving) return; moving = false; if (flood > 0 && flood < 1) moving = true; const pet = fl.u.uPet.value;
      if (wave >= 0) { wave += dt; if (wave > 1.5) wave = -1; else moving = true }
      for (const s of it) {
        if (s.drag) { const g = s.drag, k = 1 - Math.exp(-dt * 30), ox = s.x, oy = s.y; s.x += (g.x - g.gx - s.x) * k; s.y += (g.y - g.gy - s.y) * k; const n = nearest(s); hot.fill(0); let to = s.a; if (n >= 0) { hot[n] = 1; to = turnTo(s.a, seat(n).a); s.a += (to - s.a) * (1 - Math.exp(-dt * 11)) } else s.a += clamp((g.gx * (s.y - oy) - g.gy * (s.x - ox)) * -.00035, -.05, .05);
          s.z += (62 - s.z) * (1 - Math.exp(-dt * 14)); s.curl += (clamp(Math.hypot(s.x - ox, s.y - oy) / Math.max(dt, .004) / 1800) * .5 - s.curl) * (1 - Math.exp(-dt * 9)); moving = true }
        else if (s.tw) { const w = s.tw; w.t = Math.min(1, w.t + dt / w.d); const e = w.d < .4 ? out3(w.t) : inOut(w.t); s.x = lerp(w.x, w.x1, e); s.y = lerp(w.y, w.y1, e); s.a = lerp(w.a, w.a1, e); s.l = lerp(w.l, w.l1, e); s.z = lerp(w.z, 0, e) + w.hop * Math.sin(Math.PI * w.t); s.curl = .3 * Math.sin(Math.PI * w.t) + s.curl * .5; if (w.t >= 1) { s.tw = null; s.z = 0; s.curl = 0 } moving = true }
        else if (wave >= 0) { const t = clamp((wave - .16 - (s.petal < 0 ? 0 : s.petal) * .03) / .5); s.z = 40 * Math.sin(Math.PI * t); s.curl = .22 * Math.sin(Math.PI * t) }
        const g = s.el.style; g.touchAction = s.petal >= 0 && !s.drag ? 'pan-y' : 'none'; /* a laid slice lets a swipe scroll the page */ g.width = s.l * big + 'px'; g.transform = `translate(${cx + (s.x - cx) * big}px,${cy + (s.y - cy) * big}px) rotate(${s.a}rad) translate(-50%,-50%)` }
      for (let n = 0; n < 8; n++) { const to = hot[n] ? 1.09 : 1; pet[n] += (to - pet[n]) * (1 - Math.exp(-dt * 14)); if (Math.abs(pet[n] - to) > .002) moving = true; else pet[n] = to }
      order.forEach((k, j) => { const s = it[k]; b.put(j, { x: cx + (s.x - cx) * big, y: cy + (s.y - cy) * big, a: s.a, l: s.l * big, i: s.i, f: s.f, z: s.z, curl: s.curl }) }); b.touch();
    }
    return { resize, frame, items: it, seat, get flood() { return flood }, get geo() { return { cx, cy, r } }, reset() { it.forEach(s => { s.petal = -1; s.by = ''; s.tw = null; Object.assign(s, rest(s), { z: 0, curl: 0 }) }); touched = flooded = false; flood = 0; big = 1; fl.at(cx, cy, r); fl.u.uFlood.value = 0; wave = -1; moving = true } };
  }

  /* ---------- putting it together ---------- */
  let heapX, layX, heapP = 0, layP = 0, front = '', plug = {}, touched = false, brushed = 0, hello = null, shared, vNow = 0; const hint = $('#sweep-hint');
  const used = () => { touched = true; hint?.classList.add('gone'); clearTimeout(hello); heapX.stopHello() };
  function size() { const r = home.getBoundingClientRect(), w = Math.round(home.clientWidth), h = Math.round(home.clientHeight); if (!w || !h) return; W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); cam.fov = Math.atan(H / 2 / D) * 360 / Math.PI; cam.aspect = W / H; cam.updateProjectionMatrix(); dirty = true }
  function place(next) { // the same canvas serves both ends of the page
    if (home === next) return; home = next; next === stage ? stage.prepend(cv) : layStage.prepend(cv); size(); if (next === stage) { if (reheap || scrollY < innerHeight) { heapX.reset(); touched = false; brushed = 0; hint?.classList.remove('gone'); greet(700) } reheap = false } else { layX.resize(); layX.frame(0, layP) } dirty = true }
  const greet = ms => { clearTimeout(hello); hello = setTimeout(() => { if (!touched && !document.hidden && home === stage && vNow < 3 && !dead) heapX.hello() }, ms) };
  function begin([layout, atlas, shadow]) {
    L = layout; T.ColorManagement.enabled = false; dpr = Math.min(devicePixelRatio || 1, S.phone ? 1.5 : 1.75);
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: !S.phone, alpha: false, stencil: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.setClearColor(clear = new T.Color(241 / 255, 242 / 255, 240 / 255), 1);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); still('graphics were reset') });
    const mk = (i, mip = true) => { const t = new T.Texture(i); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = mip ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : 1; t.needsUpdate = true; return t };
    tex.atlas = mk(atlas); tex.shadow = mk(shadow, false); tex.petal = petalPlate(); mainScene = new T.Scene(); layScene = new T.Scene(); strip = new T.Group(); strip.scale.y = -1; mainScene.add(strip); cam = new T.PerspectiveCamera(30, 1, 100, 4000);
    pool = makePool(); size(); const sweepG = new T.Group(); strip.add(sweepG); heapX = makeHeap(sweepG); heapX.reset(); layX = makeLay();
    shared = { T, renderer, scene: mainScene, camera: cam, get W() { return W }, get H() { return H }, get dpr() { return dpr }, get phone() { return S.phone }, light: { x: .58, y: .82 }, invalidate() { dirty = true }, rake: 0,
      load: u => img(u).then(i => mk(i)) };
    for (const def of window.TableScenes || []) { if (!stations[def.name] || plug[def.name]) continue; const g = new T.Group(), n = def.name, ctx = Object.create(shared); Object.assign(ctx, { group: g, station: stations[n], pan: 0, offset: o => (NAMES.indexOf(o) - NAMES.indexOf(n)) * gap() }); ctx.pool = { ...pool, scale: pool.scale, take: (k, o = {}) => pool.take(k, { group: g, ...o }) }; Object.defineProperty(ctx, 'rake', { get: () => shared.rake }); g.visible = false; strip.add(g); try { def.init?.(ctx); plug[n] = { def, ctx, g } } catch (e) { console.error('table scene ' + n, e); strip.remove(g) } }
    new ResizeObserver(() => { if (dead || (home.clientWidth === W && home.clientHeight === H)) return; size(); if (home === stage) heapX.resize(); else layX.resize(); for (const k in plug) plug[k].ctx.onresize?.() }).observe(stage);
    if (layStage) new ResizeObserver(() => { if (dead || home !== layStage) return; size(); layX.resize() }).observe(slot); document.fonts?.ready.then(() => { if (!dead) heapX.awake || (home === stage ? !touched && vNow < 3 && heapX.reset() : layX.resize()) });
    for (const n of ['dry', 'lots']) stations[n]?.classList.toggle('no-gl', !plug[n]);
    ready = true; S.scene(heap, p => { heapP = p }); S.scene(lay, p => { layP = p }); S.tick(heap, heapTick); if (layX) S.tick(lay, layTick); pointers();
    // hand over: draw once behind the poster, then take the poster away
    compose(0, 0); renderer.compile(layScene, cam); draw(); requestAnimationFrame(() => { draw(); requestAnimationFrame(() => { if (dead) return; root.classList.add('gl-ready'); dispatchEvent(new CustomEvent('table-ready')); greet(600) }) });
  }
  let pickNear = false; const gap = () => H + Math.max(H * .22, heapX?.over || 0); // far enough that no slice of the heap hangs into the next station
  function compose(dt, t) {
    const tall = S.phone || W / H < .9, l = LEN(), v = vNow = heapP * (l.a + l.b + l.c + l.d), y = smooth(map(v, l.a - l.pan, l.a)) + smooth(map(v, l.a + l.b + 2, l.a + l.b + (tall ? l.c * .4 : l.c - 4))); camY = y * gap(); lenNow = l; shared.rake = map(v, l.a + l.b, l.a + l.b + l.c); shared.tour = progress() - l.a - l.b - l.c; shared.first = l.first; shared.each = l.each;   // tour: how far into the piles, from the page itself and not smoothed, so a jump passes no other pile
    // while the rake works the words stand still and change over in place: the rake never crosses them (it works beside them, or on upright screens comes up from below)
    const rk = shared.rake, mid = rk > 0 && rk < 1, turn = tall ? .30 : .45;
    if (!pickNear && (camY > gap() * .4 || v > l.a * .7)) { pickNear = true; stage.querySelector('.picker')?.classList.add('near') }
    stage.classList.toggle('soon', mid && rk < (tall ? .80 : .70));
    NAMES.forEach((n, k) => { const pan = k * gap() - camY, on = mid ? (n === 'dry' ? rk < turn : n === 'lots' ? rk >= turn : false) : Math.abs(pan) < gap() * .42; if (stations[n].classList.contains('on') !== on) stations[n].classList.toggle('on', on); if (words[k]) { const at = mid && k ? 0 : pan, w = Math.abs(at) < H ? `0 ${at.toFixed(1)}px` : ''; if (words[k].style.translate !== w && (on || Math.abs(at) < H)) words[k].style.translate = w }
      if (on && front !== n) stage.dataset.at = front = n;
      const q = plug[n]; if (q) { const vis = Math.abs(pan) < H * 1.1 || (n === 'dry' && shared.rake > 0 && shared.rake < 1), was = q.g.visible; if (q.g.visible !== vis) { q.g.visible = vis; dirty = true } q.g.position.y = k * gap(); q.ctx.pan = pan; if ((vis || was) && !q.bad) try { q.def.frame?.(q.ctx, n === 'dry' ? map(v, l.a, l.a + l.b) : map(v, l.a + l.b, l.a + l.b + l.c + l.d), dt, t) } catch (e) { q.bad = true; console.error('table scene ' + n, e) } } });
    heapX.show(camY < gap() - 1); if (camY < H * 1.1) heapX.frame(dt, map(v, ...l.hand)); if (v > 6) hint?.classList.add('gone');
  }
  // the window changed shape: stay at the same moment of the same scene, although every scene has a new length
  let lenNow = null;
  addEventListener('resize', () => { if (dead || !lenNow || !(heapP > 0 && heapP < 1)) return; const a = places(lenNow), b = places(LEN()), i = Math.max(0, Math.min(3, a.findIndex((x, k) => vNow < a[k + 1]))); scrollTo({ top: heapTop() + lerp(b[i], b[i + 1], (vNow - a[i]) / (a[i + 1] - a[i])) * svh(), behavior: 'instant' }) });
  // Tab or a screen reader reached a control of a scene that is not in front: bring that scene in
  stage.addEventListener('focusin', e => { const s = e.target.closest('.station'), l = LEN(); if (dead || !s || s.classList.contains('on')) return; scrollTo({ top: heapTop() + ({ sweep: 0, dry: l.a + l.b * .3, lots: l.a + l.b + l.c + l.first * .5 })[s.dataset.s] * svh(), behavior: 'instant' }) });
  let lastY = -1; function draw(scene = mainScene) { const y = scene === mainScene ? camY : 0; cam.position.set(W / 2, -(y + H / 2), D); cam.lookAt(W / 2, -(y + H / 2), 0); renderer.render(scene, cam); lastY = y; dirty = false; frames++ }
  let frames = 0; function heapTick(dt, t) { if (dead) return; if (home !== stage) { const r = heap.getBoundingClientRect(); if (r.bottom < -innerHeight * .1) return; place(stage) } compose(dt, t); if (dirty || Math.abs(lastY - camY) > .01) { draw(); watch() } else streak = 0 }
  function layTick(dt) { if (dead) return; const r = lay.getBoundingClientRect(); if (home !== layStage) { if (r.top > innerHeight * 1.15) return; place(layStage) } layX.frame(dt, layP); if (dirty) { draw(layScene); watch() } else streak = 0 }
  const times = new Float32Array(30);
  // if this device cannot keep up (the middle one of 30 frames in a row): fewer pixels, then fewer slices, then the still page
  let streak = 0, prev = 0, level = 0, born = 0; function watch() { const n = performance.now(), d = n - prev; prev = n; born ||= n; if (n - born < 1500 || d > 250) { streak = 0; return } times[streak++] = d; if (streak < 30) return; const avg = times.slice().sort()[15]; streak = 0; if (avg <= 20) return;
    if (level === 0) { level = 1; if (dpr > 1) { dpr = 1; size(); return } } if (level === 1 && avg > 24) { level = 2; heapX.thin(); return } if (level === 2 && avg > 70) still('too slow here') }

  /* ---------- pointer: sweep, tap, and pass the rest on to the plug-ins ---------- */
  function pointers() {
    let down = null; const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, who = () => home === stage ? front : '', send = (type, e, x, y) => { const q = plug[who()]; if (q && !q.bad) q.def.pointer?.(q.ctx, type, x, y, e) };
    const u = () => heapX.hands.user, brush = (e, k, R) => { const h = u(); h.k = k; h.R = R; const ev = e.getCoalescedEvents?.() || []; for (const c of ev.length ? ev : [e]) { const [x, y] = at(c); heapX.put(h, x, y) } };
    cv.addEventListener('pointerdown', e => { if (e.button || down) return; const [x, y] = at(e); down = { id: e.pointerId, x, y, t: performance.now(), far: 0, who: who() }; if (e.pointerType === 'mouse') { cv.setPointerCapture(e.pointerId); cv.classList.add('held') } if (down.who === 'sweep') { u().on = false; brush(e, 1, heapX.size()) } else send('down', e, x, y) });
    cv.addEventListener('pointermove', e => { const [x, y] = at(e); if (down && e.pointerId === down.id) { down.far = Math.max(down.far, Math.hypot(x - down.x, y - down.y)); if (down.who !== 'sweep') return send('move', e, x, y); if (down.far > 7 && who() === 'sweep') { used(); brush(e, 1, heapX.size()) } return }
      if (e.pointerType !== 'mouse') return; if (who() !== 'sweep') return send('move', e, x, y); const h = u(), l = h.on ? Math.hypot(x - h.x, y - h.y) : 0; brush(e, .82, heapX.size() * .72); if (l) { clearTimeout(hello); heapX.stopHello(); if ((brushed += l) > 900) used() } });
    const end = type => e => { if (!down || e.pointerId !== down.id) return; const d = down, [x, y] = at(e); down = null; cv.classList.remove('held'); const tap = type === 'up' && d.far < 8 && performance.now() - d.t < 450; if (d.who === 'sweep') { u().on = false; if (tap) { used(); heapX.tap(x, y) } else heapX.tidy() } else { send(type, e, x, y); if (tap) send('tap', e, x, y) } };
    cv.addEventListener('pointerup', end('up')); cv.addEventListener('pointercancel', end('cancel')); cv.addEventListener('pointerleave', () => { if (!down) u().on = false });
  }
  window.Table = { get ready() { return ready }, toPile, still: () => still('asked'), reset: () => heapX?.reset(), ground(r, g, b) { if (!ready || !T) return; clear.setRGB(r / 255, g / 255, b / 255); renderer.setClearColor(clear, 1); dirty = true }, state: () => ({ ready, dead, frames, level, dpr, camY, front, v: vNow, home: home.id, cover: heapX?.cover, done: heapX?.done, awake: heapX?.awake, flower: heapX?.flower, wall: heapX?.wall, flood: layX?.flood, laid: layX?.items.map(s => s.petal), items: layX?.items.map(s => [s.x, s.y, s.a]), geo: layX?.geo, W, H, calls: renderer?.info.render.calls, plugins: Object.keys(plug) }), seat: n => layX.seat(n) };
})();

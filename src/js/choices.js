/* The forms on the tamarind and oilcakes pages act out their difference, once, as they come into view, and again on hover, keyboard focus or a held finger.
   Every act plays on a canvas laid over the page's own picture and ends on exactly that picture, which then stands there alone.
   Without this script, with reduced motion, in print, on a slow line or after a jump past the section, the pictures are simply there.
   One exception, on purpose: the six seeds stay lying beside the pod they came out of. The picture of that pod itself is unchanged. */
(() => {
  // measured from the drawings by goods_choices.py. pieces: [x, y, moved x, moved y, turned, outline] in the 900 page of pieces-full.webp. seeds: [x, y, long, short, turn, outline] in the 1155 page of pod-open-seed.webp
  const ART = /*ART*/{"blow":[559,415],"pieces":[[801,61,0,0,0,[795,48,792,54,791,68,802,74,808,72,811,66,811,59,809,55,805,51]],[492,123,-10.6,-39.6,-0.0275,[365,57,367,62,366,63,371,68,380,89,383,109,386,117,386,125,393,145,413,169,425,189,428,192,439,192,478,203,494,205,512,214,515,214,528,204,548,182,569,168,578,165,594,149,609,140,630,122,643,115,634,105,592,83,573,77,541,71,506,58,483,55,459,55,442,53]],[251,190,-39.3,-26.1,-0.0244,[335,65,332,64,314,68,267,92,254,97,234,109,197,136,184,148,163,176,128,210,106,245,110,252,135,262,148,264,163,276,172,279,180,284,217,292,247,306,254,307,269,284,276,278,297,253,325,228,330,219,339,211,359,184,366,170,369,160,361,139,361,131,357,118,355,103,345,80]],[828,115,0,0,0,[847,109,834,99,824,102,813,108,810,114,810,125,815,128,838,129]],[50,128,0,0,0,[58,114,51,113,45,116,40,122,40,139,44,141,53,140,57,138,62,132]],[620,214,6.9,-27.0,-0.0665,[651,121,649,121,649,125,639,130,616,151,602,160,589,175,578,180,556,196,543,213,525,229,541,261,547,268,567,278,578,288,595,295,610,307,624,295,640,278,649,260,680,222,684,215,694,204,721,180,714,172,693,158,666,134,654,126]],[340,281,-28.4,-18.6,0.0471,[380,169,367,192,348,214,325,238,305,252,271,284,255,307,262,324,276,343,288,356,300,365,310,365,318,362,339,350,350,341,355,340,369,332,390,328,392,326,397,302,394,282,397,255,403,239,405,239,404,237,406,237,406,231,408,231,407,227,409,223,409,214,397,191]],[722,313,25.8,-14.9,0.0164,[737,193,728,198,699,221,680,243,666,256,653,272,649,281,615,310,615,332,644,368,664,386,675,402,697,401,709,397,714,397,730,391,765,385,773,385,781,381,794,379,808,373,828,371,827,359,831,357,832,354,830,350,828,350,827,352,825,350,824,342,817,324,753,213]],[455,275,-15.2,-19.1,-0.0347,[414,206,412,222,404,245,403,270,408,288,405,319,410,325,432,335,439,336,467,357,479,337,493,320,505,289,520,268,519,263,512,251,508,238,496,225,480,218,463,216,426,206]],[536,321,-2.6,-18.5,0.0214,[592,315,575,296,558,287,550,278,534,267,527,265,509,289,498,315,480,337,473,349,478,356,498,360,510,360,512,358,518,359,524,357,557,357,574,344,583,342,592,337]],[503,390,-17.1,-8.0,-0.0505,[456,364,458,393,470,405,490,414,502,423,512,428,532,433,535,432,534,417,539,414,539,410,535,408,537,396,539,396,540,391,538,390,538,382,542,370,542,365,539,359,497,361,490,364,481,365,470,363]],[204,362,-44.4,-5.0,-0.0357,[96,267,91,274,91,278,118,308,133,331,150,349,157,359,163,373,179,390,200,423,221,444,225,446,245,468,248,469,252,461,256,446,264,434,265,429,270,421,276,397,290,375,287,370,272,360,255,343,246,328,239,320,232,319,205,306,166,298,156,292,149,290,134,278,121,276]],[120,420,-50.3,2.9,-0.0531,[79,282,74,293,63,330,53,353,48,374,48,450,51,479,51,499,56,505,62,506,103,505,119,498,133,497,145,494,172,495,188,491,211,491,237,488,241,471,215,443,208,439,192,424,171,392,158,379,153,368,143,354,125,335,104,306]],[394,396,-27.8,-3.5,0.0109,[368,338,358,345,348,348,339,357,320,369,312,372,311,374,325,390,343,400,350,407,353,412,377,436,383,446,385,453,395,466,415,482,423,469,425,460,429,452,441,436,446,426,452,404,451,376,440,362,429,355,421,347,408,343,391,333]],[608,411,16.5,-1.9,-0.0479,[606,348,584,357,570,370,569,380,566,386,564,409,563,410,560,406,558,414,562,417,563,440,577,461,597,461,603,458,625,455,625,459,629,459,629,457,627,456,628,454,645,455,663,421,668,415,654,395,637,382]],[327,489,-34.3,7.8,0.0678,[303,386,286,407,276,432,261,453,258,462,246,483,244,494,249,505,259,521,287,554,297,555,325,563,339,563,352,560,369,560,382,563,397,562,404,553,412,535,412,518,410,514,408,499,405,494,388,479,372,448,364,437,349,422,345,415,338,408,322,398,311,386]],[751,520,24.9,14.8,0.0576,[832,396,812,397,796,403,785,404,775,408,738,411,698,421,677,421,650,459,653,486,664,515,667,574,689,609,714,639,760,679,764,677,778,659,807,612,817,588,826,552,839,521,843,499,845,449,837,407]],[479,478,-14.8,12.2,0.0245,[532,453,505,443,486,428,469,419,462,412,456,433,450,445,439,459,432,476,424,489,424,499,427,507,427,527,431,533,440,531,450,526,464,523,470,519,480,517,492,518,506,514,513,514,544,477,541,467]],[602,529,9.7,20.5,-0.0217,[563,477,533,516,535,521,551,536,559,550,579,569,600,582,616,584,631,589,648,588,660,590,657,576,657,559,653,541,653,533,642,513,638,500,635,480,630,472,606,471,587,474,580,477]],[161,607,-51.4,19.0,0.0718,[54,510,54,538,63,573,67,609,74,631,93,671,100,682,130,716,151,745,156,748,170,739,180,728,197,718,205,716,213,710,215,693,219,687,221,678,236,658,240,647,255,626,268,593,278,577,270,564,249,540,239,521,234,515,204,515,191,512,165,514,146,510,114,511,103,515,95,515]],[494,576,-9.2,27.2,-0.0468,[511,521,503,521,493,525,484,525,469,528,459,534,451,536,441,542,432,545,428,551,427,558,419,571,426,585,454,607,465,624,479,638,498,626,520,619,534,611,560,602,570,593,583,585,577,578,564,572,546,559,536,549,531,539]],[321,638,-29.4,28.7,-0.0498,[401,572,394,567,378,569,350,569,332,575,316,575,305,572,286,572,283,575,282,581,279,585,271,616,259,638,254,655,244,671,240,687,240,713,245,713,264,706,282,704,322,706,335,709,345,709,352,696,353,691,363,674,369,667,371,657,375,648,381,641,386,629,395,615,402,595,403,577]],[285,768,-28.4,39.4,-0.0694,[181,762,182,769,192,776,224,791,241,801,276,815,305,829,328,835,357,836,361,833,361,826,357,810,357,787,355,780,357,760,356,750,352,739,352,728,346,720,338,716,319,714,314,712,296,713,289,711,265,711,257,713,255,711,250,711,245,714,240,714,212,731,203,738,195,749]],[418,678,-20.0,35.6,0.0098,[415,588,412,602,403,622,395,632,389,644,382,652,376,668,359,691,352,705,350,716,354,722,366,730,377,729,392,730,398,732,411,732,430,740,444,743,453,743,458,728,458,720,461,707,467,694,478,678,466,644,459,634,454,630,444,612]],[622,661,11.5,31.8,-0.0709,[490,646,501,674,507,675,530,685,537,690,553,697,558,702,572,705,600,705,612,710,637,716,657,718,674,717,679,719,695,720,716,719,723,717,740,717,756,690,751,682,737,674,724,663,704,652,665,615,649,595,645,594,619,595,606,591,592,590,577,600,567,609,562,610,554,615,542,618,528,627,509,633]],[571,762,-1.8,42.7,0.0683,[471,735,474,769,488,805,496,836,501,843,541,833,577,830,634,809,704,771,717,761,728,748,726,742,719,738,680,736,675,734,667,734,658,730,642,729,622,724,584,707,558,703,553,698,537,691,532,687,500,674,492,681,480,702,477,720]],[59,736,0,0,0,[74,715,59,714,45,723,39,735,39,746,41,750,61,758,69,754,76,746,77,728]],[850,732,0,0,0,[836,720,834,729,841,742,860,746,866,740,865,734,858,723,852,720]],[416,802,-16.8,48.1,-0.0348,[361,738,362,756,365,763,365,831,362,825,360,814,360,821,362,826,362,836,363,838,367,838,369,840,370,846,376,855,410,860,433,860,437,858,472,855,489,850,473,810,460,786,457,774,457,766,453,754,448,747,425,745,404,737]],[811,791,0,0,0,[832,783,823,770,816,769,803,773,789,786,785,801,802,810,818,810,828,805,835,793]],[104,796,0,0,0,[97,780,92,791,91,801,98,808,107,812,113,807,118,795,112,786]]],"seeds":[[211,280,40.0,32.8,3.87,[247,294,244,300,231,315,225,318,199,311,195,309,180,293,172,281,173,272,177,261,186,252,197,245,200,244,216,245,242,268,248,281]],[356,352,48.1,38.2,2.97,[403,340,404,347,398,363,389,378,386,381,367,389,353,391,331,386,325,382,317,374,308,360,313,338,316,331,325,322,338,318,354,316,366,316,391,320,396,325]],[515,389,44.0,39.5,3.89,[559,387,555,403,543,420,536,427,527,431,517,432,500,427,492,421,485,414,475,398,473,378,474,373,477,367,484,360,498,350,505,348,519,348,523,349,538,358,555,379]],[724,398,46.1,39.7,3.29,[768,387,769,394,766,415,757,425,745,436,739,438,724,439,694,426,681,414,681,385,686,374,692,368,698,364,711,361,748,365,752,367,764,378]],[888,383,47.7,37.7,2.52,[931,363,932,368,931,386,917,407,907,416,891,422,870,424,864,422,850,411,842,392,842,386,846,374,857,362,868,353,879,346,895,338,911,343,922,353]],[1048,351,37.3,32.5,3.27,[1088,353,1080,366,1074,372,1061,382,1055,383,1037,382,1034,381,1022,373,1013,364,1013,343,1019,330,1034,319,1042,317,1055,319,1072,330,1083,341]]]}/*END*/;
  const sec = document.querySelector('.forms'), S = window.Stage; if (!sec || !S || S.reduced || !ART.pieces || !('IntersectionObserver' in window)) return;
  const pod = sec.classList.contains('f-tamarind'), U = pod ? 1155 : 900, UH = pod ? 496 : 900, TAU = Math.PI * 2, SUN = [.58, .82], { clamp, map } = S, rnd = (a, b) => a + Math.random() * (b - a);
  const links = [...sec.querySelectorAll('a')], imgs = links.map(a => a.querySelector('img')); if (imgs.length !== (pod ? 2 : 3) || imgs.some(i => !i)) return;
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')] };
  const trace = (c, P) => { c.beginPath(); for (let i = 0; i < P.length; i += 2) i ? c.lineTo(P[i], P[i + 1]) : c.moveTo(P[i], P[i + 1]); c.closePath() };
  let bitsImg = null, off = false;

  /* ---------- one card ---------- */
  const cards = links.map((a, i) => ({ a, i, img: imgs[i], state: 'new', t: 0, k: 1, D: 1, q: 1, cv: null, g: null, act: null }));
  function size(c) {                          // the canvas is the picture plus a margin to jump about in. Read once per act, never while it plays
    const w = c.img.offsetWidth, h = c.img.offsetHeight, wide = innerWidth > 800, at = c.a.getBoundingClientRect(), side = Math.max(0, Math.min(w * .1, wide ? 30 : 16, at.left, document.documentElement.clientWidth - at.right)), up = wide ? 46 : 28, low = wide ? 56 : 26;
    if (!c.cv) { [c.cv, c.g] = make(1, 1); c.cv.className = 'act'; c.cv.setAttribute('aria-hidden', 'true'); c.a.append(c.cv) }
    c.k = w / U; c.D = Math.min(devicePixelRatio || 1, wide ? 1.75 : 2); c.q = c.k * c.D; c.ox = side / c.k; c.oy = up / c.k; c.W = w;
    c.cv.width = Math.round((w + side * 2) * c.D); c.cv.height = Math.round((h + up + low) * c.D);
    Object.assign(c.cv.style, { left: c.img.offsetLeft - side + 'px', top: c.img.offsetTop - up + 'px', width: w + side * 2 + 'px', height: h + up + low + 'px' });
  }
  const wipe = c => { c.g.setTransform(1, 0, 0, 1, 0, 0); c.g.globalAlpha = 1; c.g.clearRect(0, 0, c.cv.width, c.cv.height) };
  // everything is drawn in the units of the picture: put the origin at (x, y), turned and scaled
  const at = (c, x, y, r = 0, s = 1) => { const q = c.q * s, n = Math.sin(r) * q, o = Math.cos(r) * q; c.g.setTransform(o, n, -n, o, (x + c.ox) * c.q, (y + c.oy) * c.q) };
  const picture = (c, im, x = U / 2, y = UH / 2, r = 0, s = 1) => { at(c, x, y, r, s); c.g.drawImage(im, -U / 2, -UH / 2, U, UH) };
  function shade(src, w, h) {                 // soft shadow of a sprite of w x h units, drawn a quarter size with 40 units of room
    const f = .25, far = 4000, [o, m] = make((w + 80) * f, (h + 80) * f); m.shadowColor = pod ? '#22100A' : '#101A04'; m.shadowBlur = 5; m.shadowOffsetX = far; m.drawImage(src, 40 * f - far, 40 * f, w * f, h * f); return o }
  const show = (c, on) => { c.a.classList.toggle('acting', on); if (!c.cv) return; c.cv.hidden = !on && !c.keep; if (c.cv.hidden) c.cv.width = c.cv.height = 1 };   // keep: loose things stay lying on the canvas beside the picture
  function begin(c, again) { size(c); c.t = 0; c.act = (pod ? c.i ? seedsOut : seedsStay : [whole, broken, meal][c.i])(c, again); c.act.draw() }
  function finish(c) { if (c.state === 'done') return; c.state = 'done'; c.act?.end?.(); c.act = null; show(c, false) }
  const play = c => { c.state = 'play'; c.t = 0; c.act.start?.() };
  function replay(c) { if (off || c.state !== 'done' || !ready) return; c.keep = false; begin(c, true); show(c, true); play(c) }

  /* ---------- crumbs and dust share one small physics: thrown up, one bounce, still, gone ---------- */
  const HUSK = ['#E6CE9A', '#D9BC83', '#C9A868', '#8A6630', '#6E5025', '#4F3718', '#A8542A', '#B08C50', '#B08C50', '#C9A868'];
  let chipArt = null;
  const chips = () => chipArt ||= HUSK.map((col, i) => { const [c, m] = make(36, 36), n = 4 + i % 4; m.scale(2, 2); m.translate(9, 9); m.beginPath(); for (let j = 0; j < n; j++) { const a = (j + rnd(-.25, .25)) / n * TAU, r = rnd(4, 6.6); m.lineTo(Math.cos(a) * r, Math.sin(a) * r * .8) } m.closePath(); m.fillStyle = col; m.fill(); m.globalCompositeOperation = 'source-atop'; m.lineWidth = 2; m.strokeStyle = 'rgba(255,240,205,.55)'; m.translate(.9, 1.2); m.stroke(); m.translate(-1.8, -2.4); m.strokeStyle = 'rgba(40,24,8,.45)'; m.stroke(); return c });
  function dust() { const L = []; return { L,
    add(x, y, a, v, o = {}) { L.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: o.z || 0, vz: o.up || rnd(160, 420), s: o.s || rnd(.7, 1.7), r: o.im === undefined ? rnd(0, TAU) : rnd(-.6, .6), vr: rnd(-1, 1) * (o.im === undefined ? 14 : 5), im: o.im === undefined ? -1 : o.im, c: Math.random() * HUSK.length | 0, live: 1 }) },
    step(dt) { let n = 0; for (const b of L) { if (b.live <= 0) continue; n++; if (b.z > 0 || b.vz) { b.vz -= 2300 * dt; b.z += b.vz * dt; if (b.z <= 0) { b.z = 0; b.vz = b.vz < -110 ? -b.vz * .28 : 0; b.vx *= .5; b.vy *= .5; b.vr *= .4 } } else { const f = Math.exp(-11 * dt); b.vx *= f; b.vy *= f; b.vr *= f; if (Math.hypot(b.vx, b.vy) < 25) b.live -= dt * 3.2 } b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt } return n },
    draw(c) { const g = c.g; for (const b of L) { if (b.live <= 0) continue; const al = clamp(b.live), z = b.z; if (b.im >= 0) { const q = 160 * b.s; g.globalAlpha = al * .8; at(c, b.x + SUN[0] * (3 + z * .5), b.y + SUN[1] * (3 + z * .5), b.r); g.drawImage(bitsImg, b.im * 160, 160, 160, 160, -q / 2, -q / 2, q, q); g.globalAlpha = al; at(c, b.x, b.y - z * .4, b.r, 1 + z * .0012); g.drawImage(bitsImg, b.im * 160, 0, 160, 160, -q / 2, -q / 2, q, q); continue }
      const q = 18 * b.s; g.globalAlpha = al * .32; at(c, b.x + SUN[0] * (2 + z * .5), b.y + SUN[1] * (2 + z * .5)); g.fillStyle = '#1C1A08'; g.beginPath(); g.ellipse(0, 0, 4.6 * b.s, 3.4 * b.s, b.r, 0, TAU); g.fill(); g.globalAlpha = al; at(c, b.x, b.y - z * .4, b.r, 1 + z * .0014); g.drawImage(chips()[b.c], -q / 2, -q / 2, q, q) } g.globalAlpha = 1 } } }
  const spring = (o, K, C, dt) => { o.v += (-o.x * K - o.v * C) * dt; o.x += o.v * dt }, still = () => ({ x: 0, v: 0 });

  // what falls is already moving when it is first seen, its shadow is there before it, and it is solid within two frames
  const fall = u => u * (.55 + .45 * u), solid = (t, lead) => t < lead ? 0 : clamp((t - lead) / .034 + .4);

  /* ---------- whole cake: it drops, lands flat and heavy, and a few crumbs jump off the rim ---------- */
  const rim = t => 392 * (1 + .010 * Math.sin(3 * t + .6) + .007 * Math.sin(7 * t + 2.1) + .0045 * Math.sin(17 * t + .9) + .003 * Math.sin(29 * t + 4));   // same outline as goods_art.py
  function disc(c, s) {                       // the cake without its painted shadow, and that shadow on its own
    const w = 900 * s, [top, t] = make(w * c.q, w * c.q); t.scale(c.q * s, c.q * s); t.beginPath(); for (let i = 0; i < 200; i++) { const a = i / 200 * TAU, r = rim(a) + 1; t.lineTo(450 + r * Math.cos(a) + Math.max(0, Math.cos(a - .96)) * 7, 450 + r * Math.sin(a) + Math.max(0, Math.cos(a - .96)) * 10) } t.clip(); t.drawImage(imgs[0], 0, 0, 900, 900);
    return { w, top, dark: shade(top, w, w) } }
  const lay = (c, o, x, y, r, s) => { at(c, x, y, r, s); c.g.drawImage(o.top, -o.w / 2, -o.w / 2, o.w, o.w) };
  const cast = (c, o, x, y, r, d, al, s = 1) => { c.g.globalAlpha = al; at(c, x + SUN[0] * d, y + SUN[1] * d, r, s); c.g.drawImage(o.dark, -o.w / 2 - 40, -o.w / 2 - 40, o.w + 80, o.w + 80); c.g.globalAlpha = 1 };
  function whole(c, again) {
    const o = disc(c, 1), d = dust(), press = still(), turn = still(), LEAD = again ? 0 : .08, land = again ? .37 : LEAD + .35; let down = false;
    return { len: land + 1.1, step(dt, t) {
      if (!down && t >= land) { down = true; press.v = again ? 150 : 240; turn.v = again ? .10 : -.34; const n = S.phone ? 18 : 30; for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.12, .12), r = rim(a) - 6; d.add(450 + Math.cos(a) * r, 450 + Math.sin(a) * r, a, rnd(60, 330) * (again ? .6 : 1), { up: rnd(120, 460) * (again ? .6 : 1), s: rnd(.8, 2.3) * (S.phone ? 1.5 : 1) }) } thud(c) }
      if (down) { spring(press, 560, 20, dt); spring(turn, 700, 34, dt); d.step(dt) } },
    draw() { wipe(c); const t = c.t, z = down ? 0 : again ? .40 * (1 - (2 * t / land - 1) ** 2) : 1 - fall(map(t, LEAD, land)), y = press.x;
      if (!again && t <= 0) return;           // waiting: the place is still empty
      const fade = again ? 1 : clamp(t / LEAD), r = z * (again ? .035 : .20) + turn.x, seat = down ? map(t, land + .45, land + .75) : 0;
      cast(c, o, 450, 450, r, 20 + z * 100 - y, fade * (.34 - .18 * z) * (1 - seat), 1 + z * .05); if (z < .5) cast(c, o, 450, 450, r, 8 + z * 30 - y * .4, fade * .34 * (1 - z * 2) * (1 - seat));
      c.g.globalAlpha = again ? 1 : solid(t, LEAD); lay(c, o, 450, 450 - z * 22 + y * .7, r, 1 + z * .22 - Math.abs(y) * .0021); if (seat) { c.g.globalAlpha = seat; picture(c, c.img) } c.g.globalAlpha = 1; d.draw(c) },
    over: t => t > land + .8 && !d.L.some(b => b.live > 0) } }
  // the landing is felt next door
  const thud = from => { for (const c of cards) if (c !== from && c.state === 'armed' && Math.abs(c.img.offsetTop - from.img.offsetTop) < 9 && Math.abs(c.a.offsetTop - from.a.offsetTop) < 9) c.act.bump?.(1 - (Math.abs(c.i - from.i) - 1) * .4) };

  /* ---------- broken pieces: the whole cake takes a blow, cracks run from it, and it comes apart into the drawn pieces ---------- */
  const K0 = 1.05 / 1.15;                     // size of the cake in the drawing of the pieces
  const order = [...ART.pieces].sort((a, b) => a[0] * SUN[0] + a[1] * SUN[1] - b[0] * SUN[0] - b[1] * SUN[1]);   // the lower right lies in front
  function cut(c, [x, y, dx, dy, r, P]) { const im = imgs[1]; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]) } x0 -= 3; y0 -= 3; const w = x1 - x0 + 3, h = y1 - y0 + 3, [top, t] = make(w * c.q, h * c.q);
      t.scale(c.q, c.q); t.translate(-x0, -y0); trace(t, P); t.clip(); t.drawImage(im, 0, 0, 900, 900); return { x, y, ox: x0 - x, oy: y0 - y, w, h, top, dark: shade(top, w, h), dx, dy, r, lump: P.length < 34 && !dx && !dy, d: Math.hypot(x - dx - ART.blow[0], y - dy - ART.blow[1]) } }
  function broken(c, again) {
    const P = [], near = [], todo = [...order], o = again ? null : disc(c, K0), d = dust(), press = still(), [bx, by] = ART.blow, JOIN = again ? .34 : 0, HIT = again ? .46 : .02, PART = HIT + (again ? .05 : .30); let hit = false, apart = false, joined = false;
    // the pieces are cut a few at a time while the cake waits, so that nobody's scrolling stumbles over it
    const more = n => { while (n-- > 0 && todo.length) { const p = cut(c, todo.shift()); P.push(p); if (!p.lump) near.push(p); p.wait = p.d / 3000; p.up = p.lump ? rnd(420, 560) : 60 + 190 * Math.exp(-p.d / 190); p.spin = p.lump ? rnd(2, 5) * (Math.random() < .5 ? -1 : 1) : 0; if (p.lump) { const a = Math.atan2(p.y - 450, p.x - 450), q = 300; p.dx = p.x - 450 - Math.cos(a) * q; p.dy = p.y - 450 - Math.sin(a) * q; p.wait = .03 + rnd(0, .05); p.up *= .8 } } return todo.length }; if (again) more(99); else chore(() => more(4));
    // where a piece is, s seconds after it was let go: 0 in the cake, 1 at home
    const where = (p, s) => { if (s <= 0) return [0, 0, 0]; const G = 2300, T1 = 2 * p.up / G, z = s < T1 ? p.up * s - G * s * s / 2 : p.lump && s < T1 * 1.3 ? (s - T1) * (T1 * 1.3 - s) * G / 2 : 0; if (p.lump) { const T = T1 * 1.3, u = Math.min(s, T) / T, q = s > T ? 1 - Math.exp(-9 * (s - T)) : 0; return [u * .84 + q * .16, z, u * .84 + q * .16] } return [1 - Math.exp(-7.5 * s), z, 1 - Math.exp(-7 * s) * Math.cos(8 * s)] };
    const cakeUp = (p, e, z, er) => { const x = p.x - p.dx * (1 - e), y = p.y - p.dy * (1 - e); return [x, y - z * .4, (p.spin - p.r) * (1 - er), 1 + z * .0012, x, y] };
    function pieces(e0, seat = 0) { const g = c.g, s = c.t - PART, L = P.map(p => { const [e, z, er] = e0 === undefined ? where(p, s - p.wait) : [e0, 0, e0]; return [p, ...cakeUp(p, e, z, er), z] });
      const y = press.x, dark = (dist, al) => { for (const [p, , , r, , X, Y, z] of L) { if (p.lump && z <= 0 && s < .05 && e0 === undefined) continue; g.globalAlpha = al - Math.min(al * .5, z * .002); at(c, X + SUN[0] * (dist + z * .5), Y + SUN[1] * (dist + z * .5), r); g.drawImage(p.dark, p.ox - 40, p.oy - 40, p.w + 80, p.h + 80) } }; if (seat < 1) { dark(18, .3 * (1 - seat)); dark(8, .3 * (1 - seat)) } g.globalAlpha = 1;
      for (const lump of [true, false]) for (const [p, X, Y, r, sc] of L) { if (p.lump !== lump) continue; at(c, X, Y + (apart ? 0 : y * .7), r, sc); g.drawImage(p.top, p.ox, p.oy, p.w, p.h) } }
    return { start() { more(99) }, step(dt, t) {
      if (again && !joined && t >= JOIN) { joined = true; press.v = 70 }
      if (!hit && t >= HIT) { hit = true; press.v = 260; for (let i = 0; i < 12; i++) d.add(bx + rnd(-10, 10), by + rnd(-10, 10), rnd(0, TAU), rnd(70, 300), { up: rnd(260, 560) }) }
      if (!apart && t >= PART) { apart = true; const n = S.phone ? 14 : 24; for (let i = 0; i < n; i++) { const p = near[Math.random() * near.length | 0], a = Math.atan2(p.y - by, p.x - bx); d.add(p.x - p.dx, p.y - p.dy, a + rnd(-.6, .6), rnd(80, 420), { up: rnd(120, 420) }) } }
      spring(press, 520, 19, dt); d.step(dt) },
    draw() { wipe(c); const g = c.g, t = c.t, y = press.x, seat = map(t, PART + .85, PART + 1.05);
      if (again && t < PART) { const j = map(t, 0, JOIN); pieces(1 - j * j * (3 - 2 * j)) }
      else if (apart) pieces(undefined, seat);
      else { cast(c, o, 450, 450, 0, 20 - y, .34); cast(c, o, 450, 450, 0, 8 - y * .4, .34); const s = 1 - Math.abs(y) * .002; lay(c, o, 450, 450 + y * .7, 0, s);
        if (hit) { const f = 760 * clamp((t - HIT) / .22) ** .85; g.save(); at(c, 0, 0); g.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, r = f * (.72 + .28 * Math.sin(i * 12.9898 + 4) ** 2); g.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r) } g.clip(); for (const p of near) { at(c, p.x - p.dx, p.y - p.dy + y * .7, -p.r); g.drawImage(p.top, p.ox, p.oy, p.w, p.h) } g.restore() } }
      if (seat) { g.globalAlpha = seat; picture(c, c.img); g.globalAlpha = 1 } d.draw(c) },
    bump(f) { press.v = 130 * f; this.shake = .5; wake(c) }, over: t => t > PART + 1.1 && !d.L.some(b => b.live > 0) } }

  /* ---------- meal: lumps of cake drop on the spot, burst, and what they leave grows into the heap ---------- */
  function meal(c, again) {
    const N = again ? 5 : 15, d = dust(), beat = still(), Q = c.q, side = 900 * Q, [mask, m] = make(side, side), [heap, h] = make(side, side), [low, l] = make(150, 150);
    const X0 = 448, Y0 = 440, veil = c.g.createLinearGradient(0, -c.oy, 0, 0), L = [...Array(N)].map((_, i) => { const a = i * 2.39996 + .8, r = again ? 60 + i * 46 : 26 + 250 * Math.sqrt(i / N) * rnd(.7, 1); return { x: X0 + Math.cos(a) * r, y: Y0 + Math.sin(a) * r * .94, t: again ? .02 + i * .085 : .10 * i * (1 - i * .018), T: again ? .27 : .31, im: i % 5, s: rnd(.7, 1), r: rnd(-.6, .6), vr: rnd(-1.6, 1.6), hit: false } });
    const lying = again ? [] : [[300, 330, 1, .8, .2], [560, 400, 0, .95, -.3], [390, 545, 4, .86, .35], [625, 610, 3, .8, -.1], [470, 690, 2, .62, .3], [690, 300, 3, .55, .4]].map(([x, y, im, s, r]) => ({ x, y, im, s, r, z: 0, v: 0 })), last = Math.max(...L.map(o => o.t + o.T)); let R = 0, goal = 0, dirty = false, full = again ? 1 : 0;
    // the heap so far is the outline of the drawn heap, loose grains and all, pressed small where a lump burst and larger from the middle. The grain itself never stretches
    const stamp = (x, y, s, r = 0) => { const u = Math.cos(r) * s * Q, v = Math.sin(r) * s * Q; m.setTransform(u, v, -v, u, x * Q, y * Q); m.drawImage(imgs[2], -X0, -Y0, 900, 900) };
    veil.addColorStop(0, '#000'); veil.addColorStop(1, 'rgba(0,0,0,0)');
    // z: 1 above the upper edge, 0 on the ground
    const lump = (o, z) => { const g = c.g, q = 160 * o.s; g.globalAlpha = (.9 - z * .6) * clamp((1 - z) * 7); at(c, o.x + SUN[0] * z * 150, o.y + SUN[1] * z * 150, o.r, 1 + z * .3); g.drawImage(bitsImg, o.im * 160, 160, 160, 160, -q / 2 + 3, -q / 2 + 5, q, q); g.globalAlpha = 1; at(c, o.x, o.y - z * (o.y + c.oy + 150 * o.s), o.r, 1 + z * .75); g.drawImage(bitsImg, o.im * 160, 0, 160, 160, -q / 2, -q / 2, q, q) };
    function paint() { m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, mask.width, mask.height); for (const o of L) if (o.pile) stamp(o.x, o.y, o.pile, o.im); stamp(X0, Y0, Math.min(1, R / 405)); h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'copy'; h.drawImage(mask, 0, 0); h.globalCompositeOperation = 'source-in'; h.drawImage(imgs[2], 0, 0, side, side); h.globalCompositeOperation = 'source-atop';   // the heap so far, rounded by light and shade at its present edge
      const k = 1 - map(R, 330, 410); if (k) { h.setTransform(Q, 0, 0, Q, (X0 - R * .16) * Q, (Y0 - R * .2) * Q); const w = h.createRadialGradient(0, 0, R * .55, 0, 0, R * 1.28); w.addColorStop(0, 'rgba(58,36,10,0)'); w.addColorStop(1, `rgba(58,36,10,${.55 * k})`); h.fillStyle = w; h.fillRect(-900, -900, 1800, 1800) }
      l.globalCompositeOperation = 'copy'; l.drawImage(mask, 0, 0, 150, 150); l.globalCompositeOperation = 'source-in'; l.fillStyle = '#101A04'; l.fillRect(0, 0, 150, 150); dirty = false }
    if (!again) chore(() => { chips(); paint() });    // the first stroke makes the browser unpack the picture: not in the middle of the act
    return { step(dt, t) {
      for (const o of L) { o.r += o.vr * dt; if (o.hit || t < o.t + o.T) continue; o.hit = true; beat.v += again ? 1.5 : .9; for (let i = 0; i < 3; i++) d.add(o.x, o.y, rnd(0, TAU), rnd(120, 330), { im: (o.im + i) % 5, s: o.s * rnd(.22, .4), up: rnd(180, 420) }); const n = S.phone ? 7 : 11; for (let i = 0; i < n; i++) d.add(o.x + rnd(-14, 14), o.y + rnd(-14, 14), rnd(0, TAU), rnd(80, 460), { up: rnd(140, 480), s: rnd(.4, 1.1) });
        if (!again) { goal = 410 * Math.sqrt((L.filter(q => q.hit).length + .6) / (N + .6)); o.pile = .04 } }
      if (!again) { for (const o of L) if (o.pile && o.pile < .2) { o.pile += dt * 1.3; dirty = true } if (R < goal - .3) { R += (goal - R) * (1 - Math.exp(-11 * dt)); dirty = true } }
      for (const o of lying) if (o.z > 0 || o.v) { o.v -= 1900 * dt; o.z += o.v * dt; if (o.z <= 0) o.z = o.v = 0 }
      spring(beat, 620, 24, dt); d.step(dt); full = again ? 1 : map(t, last + .3, last + .5) },
    draw() { wipe(c); const g = c.g, t = c.t, s = 1 - beat.x * .16;
      for (const o of lying) { const z = o.z; g.globalAlpha = .9; const q = 160 * o.s; at(c, o.x + SUN[0] * z * .5 + 3, o.y + SUN[1] * z * .5 + 5, o.r); g.drawImage(bitsImg, o.im * 160, 160, 160, 160, -q / 2, -q / 2, q, q); g.globalAlpha = 1; at(c, o.x, o.y - z * .4, o.r); g.drawImage(bitsImg, o.im * 160, 0, 160, 160, -q / 2, -q / 2, q, q) }
      if (R > 6 && full < 1) { if (dirty) paint(); g.globalAlpha = .5 * (1 - map(R, 340, 405)); at(c, X0 + 9, Y0 + 13, 0, s); g.drawImage(low, -X0, -Y0, 900, 900); g.globalAlpha = 1; at(c, X0, Y0, 0, s); g.drawImage(heap, -X0, -Y0, 900, 900) }
      if (full) { g.globalAlpha = full; at(c, X0, Y0, 0, s); g.drawImage(imgs[2], -X0, -Y0, 900, 900); g.globalAlpha = 1 }
      d.draw(c); for (const o of L) if (!o.hit && t > o.t) { const u = (t - o.t) / o.T; lump(o, 1 - fall(u)) }
      g.globalCompositeOperation = 'destination-out'; at(c, 0, 0); g.fillStyle = veil; g.fillRect(-c.ox, -c.oy, U + 2 * c.ox, c.oy); g.globalCompositeOperation = 'source-over' },   // no hard edge up there
    bump(f) { lying.forEach(o => { o.v = rnd(330, 520) * f; o.z = .1 }); this.shake = .4; wake(c) }, over: t => t > last + .55 && !d.L.some(b => b.live > 0) } }

  /* ---------- the pod: it lands stalk first, the leaves whip after it ---------- */
  const LEAF = [-40, -40, 480, -40, 480, 246, 440, 270, 300, 230, 172, 208, 146, 219, 126, 219, 100, 214, -40, 214], HINGE = [136, 222];   // where the sprig ends and the pod begins
  function podArt(c) { const [body, b] = make(U * c.q, UH * c.q), [sprig, s] = make(U * .45 * c.q, UH * .6 * c.q), im = imgs[1]; for (const [x, fill] of [[b, 'evenodd'], [s, 'nonzero']]) { x.scale(c.q, c.q); trace(x, LEAF); if (fill === 'evenodd') x.rect(-50, -50, U + 100, UH + 100); x.clip(fill); x.drawImage(im, 0, 0, U, UH) }
    const [seen, v] = make(U * c.q, UH * c.q); v.drawImage(body, 0, 0); v.drawImage(sprig, 0, 0); const seeds = ART.seeds.map(([x, y, a, b, r, P]) => { const w = 116, [top, t] = make(w * c.q, w * c.q); t.scale(c.q, c.q); t.translate(w / 2 - x, w / 2 - y); trace(t, P); t.clip(); t.drawImage(imgs[0], 0, 0, U, UH); return { x, y, a, b, r, top, w } }); return { body, sprig, dark: shade(seen, U, UH), seeds } }
  function podBody(c) { const A = podArt(c), y = still(), r = still(), leaf = still(), g = c.g; let z = 0;
    // drawn from the middle of the pod: height z, spring y, turn r, and the sprig turning a little on its hinge
    const M = [600, 330], put = im => g.drawImage(im, -M[0], -M[1], im.width / c.q, im.height / c.q);
    return { A, y, r, leaf, get z() { return z }, set z(v) { z = v },
      step(dt) { spring(y, 640, 21, dt); spring(r, 520, 17, dt); spring(leaf, 240, 7.5, dt) },
      draw(al, seeds, dark = 1) { const X = M[0], Y = M[1] - z * .62 + y.x, R = r.x, s = 1 + z * .0011; if (z > .5) { g.globalAlpha = dark * .34 * clamp(z / 12); at(c, M[0] + SUN[0] * z * .9, M[1] + SUN[1] * z * .9, R); g.drawImage(A.dark, -M[0] - 40, -M[1] - 40, U + 80, UH + 80) }
        g.globalAlpha = al; at(c, X, Y, R, s); g.translate(HINGE[0] - M[0], HINGE[1] - M[1]); g.rotate(leaf.x); g.drawImage(A.sprig, -HINGE[0], -HINGE[1], A.sprig.width / c.q, A.sprig.height / c.q); at(c, X, Y, R, s); put(A.body);
        A.seeds.forEach((o, i) => { const q = seeds(i); if (!q) return; at(c, X, Y, R, s); g.translate(o.x - M[0] + q[0], o.y - M[1] + q[1]); g.scale(q[2], q[2]); g.drawImage(o.top, -o.w / 2, -o.w / 2, o.w, o.w) }); g.globalAlpha = 1 } } }
  const LEAD = .07, DROP = .39, HIGH = 74;    // seconds of shadow alone, second of the landing, units of the fall
  function dropping(p, t) { const u = map(t, LEAD, DROP); p.z = HIGH * (1 - fall(u)); p.r.x = -.040 * (1 - u * u * .55); p.r.v = 0; p.leaf.x = -.05 - .11 * u; p.leaf.v = 0 }
  function landed(p) { p.z = 0; p.y.v = 210; p.r.v = 1.25; p.leaf.v = 4.4 }

  function seedsStay(c, again) {              // it lands, takes a knock from below, and the seeds lift in their beds and drop back
    const p = podBody(c), T = again ? 0 : DROP, JOLT = again ? .02 : DROP + .36, wob = p.A.seeds.map((_, i) => ({ x: still(), y: still(), up: 0, v: 0, w: i * .028 })); let down = again, jolt = false, vz = 0;
    const rattle = f => wob.forEach(w => { w.x.v = rnd(-1, 1) * 70 * f; w.y.v = rnd(.5, 1) * 120 * f });
    return { step(dt, t) { if (!down) { dropping(p, t); if (t < T) return; down = true; landed(p); rattle(1) }
      if (!jolt && t >= JOLT) { jolt = true; vz = 410; p.r.v += -.55; p.leaf.v -= 2.2 }
      if (jolt && (vz || p.z > 0)) { vz -= 3600 * dt; p.z += vz * dt; if (p.z <= 0) { p.z = 0; p.y.v += Math.min(150, -vz * .5); p.r.v += .5; p.leaf.v += 2.6; vz = 0; rattle(.7) } }
      for (const w of wob) { spring(w.x, 900, 24, dt); spring(w.y, 900, 24, dt); if (jolt && w.w >= 0) { w.w -= dt; if (w.w < 0) w.v = 340 } if (w.v || w.up > 0) { w.v -= 3000 * dt; w.up += w.v * dt; if (w.up <= 0) { w.up = w.v = 0; w.y.v += 60 } } }
      p.step(dt) },
    draw() { wipe(c); const t = c.t; if (!again && t <= 0) return; p.draw(again ? 1 : solid(t, LEAD), i => [wob[i].x.x, wob[i].y.x - wob[i].up * .9, 1 + wob[i].up * .008], again ? 1 : clamp(t / LEAD)); const seat = map(t, JOLT + .75, JOLT + .95); if (seat) { c.g.globalAlpha = seat; picture(c, c.img); c.g.globalAlpha = 1 } },
    over: t => t > JOLT + 1 } }

  /* ---------- a tamarind seed in the round: a flat bean that tumbles while the light stays where it is ---------- */
  const mul = (A, B) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return o };
  const spin = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c; return [c + x * x * k, x * y * k, y * s, x * y * k, c + y * y * k, -x * s, -y * s, x * s, c] };   // about an axis lying on the table
  const yaw = a => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
  const TONE = [24, 9, 4, 38, 16, 9, 58, 28, 16, 76, 40, 24, 97, 54, 35], FLAT = .66;
  function bean(o, q) { const n = Math.ceil(o.a * q * 2) + 4, [cv, g] = make(n, n), im = g.createImageData(n, n), px = im.data, [a, b, d] = [o.a, o.b, o.b * FLAT];
    let was = ''; return { cv, n, paint(R) { const key = R.map(v => v.toFixed(3)).join(); if (key === was) return; was = key; const I = [1 / a / a, 1 / b / b, 1 / d / d], M = (i, j) => R[i * 3] * R[j * 3] * I[0] + R[i * 3 + 1] * R[j * 3 + 1] * I[1] + R[i * 3 + 2] * R[j * 3 + 2] * I[2], A = M(2, 2), B0 = M(0, 2), B1 = M(1, 2), C0 = M(0, 0), C1 = M(0, 1), C2 = M(1, 1), soft = a * q * .5, thin = a * .62 * q / Math.max(.8, q * 1.1); let w = 0;
      const xx = R[0] / (a * .62), xy = R[3] / (a * .62), xz = R[6] / (a * .62), yx = R[1] / (b * .62), yy = R[4] / (b * .62), yz = R[7] / (b * .62);
      for (let j = 0; j < n; j++) { const y = (j + .5 - n / 2) / q; for (let i = 0; i < n; i++, w += 4) { const x = (i + .5 - n / 2) / q, B = B0 * x + B1 * y, D = B * B - A * (C0 * x * x + 2 * C1 * x * y + C2 * y * y - 1), cov = D / A * soft + .5; if (cov <= 0) { px[w + 3] = 0; continue }
        const z = (Math.sqrt(D > 0 ? D : 0) - B) / A; let nx = C0 * x + C1 * y + B0 * z, ny = C1 * x + C2 * y + B1 * z, nz = B0 * x + B1 * y + A * z; const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); nx *= l; ny *= l; nz *= l;
        // five flat tones as in the drawing, a thin pale oval on each face, one shine
        let L = (-nx * .34 - ny * .62 + nz * .30 + .22) * 4.4; L = L < 0 ? 0 : L > 4.4 ? 4.4 : L; const s = L > 3 ? 3 : L | 0; let e = (L - s - .5) * 5 + .5; e = e < 0 ? 0 : e > 1 ? 1 : e; const t = s * 3; let r = TONE[t] + (TONE[t + 3] - TONE[t]) * e, gr = TONE[t + 1] + (TONE[t + 4] - TONE[t + 1]) * e, bl = TONE[t + 2] + (TONE[t + 5] - TONE[t + 2]) * e;
        const X = xx * x + xy * y + xz * z, Y = yx * x + yy * y + yz * z; let k = 1.4 - Math.abs(Math.sqrt(X * X + Y * Y) - 1) * thin; if (k > 0 && nz > 0) { k = (k > 1 ? 1 : k) * .75 * (nz > .5 ? 1 : nz * 2); r += (134 - r) * k; gr += (88 - gr) * k; bl += (62 - bl) * k }
        const gx = nx + .24, gy = ny + .60, g1 = (gx * .92 - gy * .4) / .30, g2 = (gx * .4 + gy * .92) / .13; k = g1 * g1 + g2 * g2; if (k < 1) { k = (1 - Math.sqrt(k)) * 5; if (k > 1) k = 1; r += (217 - r) * k; gr += (172 - gr) * k; bl += (146 - bl) * k }
        px[w] = r; px[w + 1] = gr; px[w + 2] = bl; px[w + 3] = cov > 1 ? 255 : cov * 255 } } g.putImageData(im, 0, 0) } } }
  let blot = null; const soft = () => { if (blot) return blot; const [c, g] = make(64, 64), r = g.createRadialGradient(32, 32, 8, 32, 32, 31); r.addColorStop(0, 'rgba(34,16,10,.85)'); r.addColorStop(.5, 'rgba(34,16,10,.5)'); r.addColorStop(1, 'rgba(34,16,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return blot = c };

  // where each seed comes to rest beside the pod, the height of its hop, half turns on the way, and how it lies at the end
  const REST = [[52, 392, 150, 2, .5], [182, 462, 170, 3, -.7], [588, 196, 200, 3, .9], [776, 92, 195, 3, -.4], [858, 226, 165, 2, .8], [1068, 176, 150, 2, -.6]];
  function route(o, [tx, ty, H, n, dy]) {    // three flights, each lower and slower, then it rolls out and rocks to rest. The first speed is chosen so that it stops exactly there
    const G = 3700, T = [H, H * .15, H * .022].map(h => 2 * Math.sqrt(2 * h / G)), V = [1, .56, .46], ROLL = .46, S0 = T[0] + V[1] * T[1] + V[2] * T[2] + V[2] * .9 * ROLL / 2, dx = tx - o.x, ddy = ty - o.y, dist = Math.hypot(dx, ddy), v = dist / S0, ux = dx / dist, uy = ddy / dist, end = T[0] + T[1] + T[2] + ROLL, rr = o.b * .8, roll = (V[1] * T[1] + V[2] * T[2] + V[2] * .9 * ROLL / 2) * v / rr, first = n * Math.PI - roll;
    return { end: end + .4, at(t) { let D, z = 0, a; const arc = (s, T, h) => 4 * h * (s / T) * (1 - s / T), s1 = t - T[0], s2 = s1 - T[1], s3 = s2 - T[2];
      if (s1 < 0) { D = t; z = arc(t, T[0], H); a = first * t / T[0] } else { let e = T[0]; if (s2 < 0) { e += V[1] * s1; z = arc(s1, T[1], H * .15) } else { e += V[1] * T[1]; if (s3 < 0) { e += V[2] * s2; z = arc(s2, T[2], H * .022) } else { const u = Math.min(1, s3 / ROLL); e += V[2] * T[2] + V[2] * .9 * ROLL * (u - u * u / 2) } } D = e; a = first + (e - T[0]) * v / rr; if (s3 > ROLL * .72) { const w = s3 - ROLL * .72; a += .26 * Math.sin(w * 21) * Math.exp(-9 * w) } }
      return { x: o.x + ux * v * D, y: o.y + uy * v * D, z, R: mul(spin(-uy, ux, a), yaw(o.r + dy * clamp(t / end))) } } } }
  function seedsOut(c, again) {
    const p = podBody(c), BACK = again ? .55 : 0, T0 = again ? BACK + .22 : DROP + .30, seeds = p.A.seeds.map((o, i) => ({ o, b: bean(o, c.q), r: route(o, REST[i]), t0: T0 + [0, .15, .28, .39, .49, .58][i], out: false, sink: 0 })), end = Math.max(...seeds.map(s => s.t0 + s.r.end)); let down = again;
    if (again) seeds.forEach((s, i) => s.back = .02 + (5 - i) * .035);
    const drawBean = (s, w, mix) => { const g = c.g, q = s.b.n / c.q, k = 1 + w.z * .0011, a = s.o.a * 2.5; s.b.paint(w.R); g.globalAlpha = (.62 - Math.min(.34, w.z * .0022)) * mix; at(c, w.x + SUN[0] * (9 + w.z * .62), w.y + SUN[1] * (9 + w.z * .62), s.o.r, 1 + w.z * .0012); g.drawImage(soft(), -a / 2, -a / 2 * .88, a, a * .88); g.globalAlpha = mix; at(c, w.x, w.y - w.z * .55, 0, k); g.drawImage(s.b.cv, -q / 2, -q / 2, q, q); g.globalAlpha = 1 };
    const inBed = s => again ? c.t >= s.back + .45 && c.t < s.t0 : c.t < s.t0;
    return { step(dt, t) { if (!down) { dropping(p, t); if (t >= DROP) { down = true; landed(p) } else return }
      for (const s of seeds) { if (again && !s.home && t >= s.back + .45) { s.home = true; p.y.v += 40; p.leaf.v += .5 } if (!s.out && t >= s.t0) { s.out = true; p.y.v += 85; p.r.v += (s.o.x - 600) / 600 * .22; p.leaf.v += s.o.x < 400 ? 1.5 : .8 } }
      p.step(dt) },
    draw() { wipe(c); const t = c.t; if (!again && t <= 0) return;
      p.draw(again ? 1 : solid(t, LEAD), i => { const s = seeds[i]; if (!inBed(s)) return null; const w = map(t, s.t0 - .09, s.t0); return [0, 2.5 * w, 1 - .05 * w] }, again ? 1 : clamp(t / LEAD));
      if (c.t > end) return this.end();
      for (const s of seeds) { if (again && t < s.back + .45) { const u = map(t, s.back, s.back + .45), w = s.r.at((1 - u ** .7) * (s.r.end - .4)); drawBean(s, w, 1) } else if (t >= s.t0) drawBean(s, s.r.at(t - s.t0), clamp((t - s.t0) / .05)) } },
    over: t => t > end,
    end() { wipe(c); for (const s of seeds) drawBean(s, s.r.at(s.r.end), 1); c.keep = true } } }

  /* ---------- who plays when ---------- */
  let ready = false, loading = false, moved = 0, y0 = scrollY; const GAP = pod ? [0, .55] : [0, .50, .72], bumped = new Set(), wake = c => bumped.add(c);
  const guard = fn => { try { fn() } catch (e) { off = true; cards.forEach(c => { c.keep = false; c.state = 'done'; c.act = null; show(c, false) }); console.error(e) } };
  // small jobs, one a frame. A job that returns something is not done yet
  const jobs = [], chore = f => { if (jobs.push(f) === 1) requestAnimationFrame(work) }, work = () => guard(() => { if (!jobs[0]()) jobs.shift(); if (jobs.length) requestAnimationFrame(work) });
  function arm() { ready = true; sec.classList.add('can-act'); for (const c of cards) chore(() => { if (off || c.state !== 'new') return; if (c.img.getBoundingClientRect().top < innerHeight - 4) { c.state = 'done'; return } c.state = 'armed'; begin(c); show(c, true) }) }
  function load() { if (loading) return; loading = true; const more = pod ? [] : [bitsImg = Object.assign(new Image, { src: new URL('bits.webp', imgs[0].src).href })]; imgs.forEach(i => i.loading = 'eager'); Promise.all([...imgs, ...more].map(i => i.decode())).then(() => { if (!off) guard(arm) }, () => { off = true }) }
  const waiting = () => cards.some(c => c.state === 'armed' || c.state === 'play');
  // a jump may carry the page over the whole section between two frames: what lies above the window is finished
  function passed() { moved = performance.now(); if (!waiting()) { if (cards.every(c => c.state === 'done')) removeEventListener('scroll', passed); return } for (const c of cards) if (c.state !== 'done' && c.img.getBoundingClientRect().bottom < 0) guard(() => finish(c)) }
  addEventListener('scroll', passed, { passive: true });
  const watch = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { watch.disconnect(); load() } }, { rootMargin: '110% 0px' }); watch.observe(sec);
  let clock = 0;
  S.tick(sec, dt => { if (off || !waiting()) return; clock += dt; guard(() => {
    const vh = innerHeight - (innerWidth <= 800 ? 62 : 0), calmFor = performance.now() - moved;
    for (const c of cards) {
      if (c.state === 'armed') { const r = c.img.getBoundingClientRect(), seen = (Math.min(r.bottom, vh) - Math.max(r.top, 0)) / Math.min(r.height, vh), before = cards[c.i - 1];
        c.past = r.top < 0 && seen <= .28;    // a jump left only its lower end in the window: no act for that, it is finished as soon as the page rests, and nobody waits for it
        if ((seen > .5 || seen > .28 && calmFor > 320) && (!before || before.state === 'done' || before.past || before.state === 'play' && clock - before.since >= GAP[c.i])) { bumped.delete(c); c.since = clock; c.past = false; play(c) }
        else if (c.past && calmFor > 320) { bumped.delete(c); finish(c) }
        else if (bumped.has(c)) { c.act.shake -= dt; c.act.step(dt, -1); c.act.draw(); if (c.act.shake <= 0) bumped.delete(c) } }
      if (c.state === 'play') { const r = c.img.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) { finish(c); continue }
        c.t += dt; for (let left = dt; left > 1e-4; left -= 1 / 120) c.act.step(Math.min(left, 1 / 120), c.t - left + Math.min(left, 1 / 120)); c.act.draw(); if (c.act.over(c.t)) finish(c) } } }) });

  /* ---------- again: a mouse that comes in by itself, the keyboard, a finger that stays. The link always works, and leaves with the finished picture ---------- */
  const fresh = c => { if (ready) guard(() => replay(c)) }, HOLD = 250;   // longer than a tap, shorter than the phone's own long press
  // when the page scrolls under a resting mouse the browser reports an entry too: it counts only if the mouse moved and the page did not
  let mouse = null; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY, scrollY] }, { passive: true });
  const came = e => e.pointerType === 'mouse' && mouse && mouse[2] === scrollY && (mouse[0] !== e.clientX || mouse[1] !== e.clientY);
  for (const c of cards) { let hold = 0, x = 0, y = 0; const drop = () => { clearTimeout(hold); hold = 0 };
    c.a.addEventListener('pointerenter', e => { if (came(e)) fresh(c) });
    c.a.addEventListener('focus', () => { if (c.a.matches(':focus-visible')) fresh(c) });
    c.a.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { drop(); x = e.clientX; y = e.clientY; hold = setTimeout(fresh, HOLD, c) } }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) c.a.addEventListener(n, drop);
    c.a.addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - x, e.clientY - y) > 6) drop() }, { passive: true });
    c.a.addEventListener('click', () => { drop(); guard(() => finish(c)) }) }
  const all = () => guard(() => cards.forEach(c => { if (c.state !== 'new') finish(c) }));
  addEventListener('pagehide', all); addEventListener('beforeprint', all);
  // another window size: what plays is finished, what waits or lies there is laid out again for the new size of the picture
  const fit = new ResizeObserver(es => { if (ready) guard(() => { for (const e of es) { const c = cards.find(c => c.img === e.target), w = c.img.offsetWidth; if (!c.cv || !w || Math.abs(w - c.W) < .5) continue; if (c.state === 'play' || c.state === 'armed' && c.img.getBoundingClientRect().top < innerHeight) finish(c); else if (c.state === 'armed') { begin(c); show(c, true) } if (c.keep) { begin(c); c.act.end(); c.act = null } } }) }); imgs.forEach(i => fit.observe(i));
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => { off = e.matches; if (off) cards.forEach(c => { c.keep = false; if (c.state === 'done') show(c, false); else if (c.state !== 'new') { c.act = null; c.state = 'done'; show(c, false) } }) });
})();

/* The woven tray the slices are tipped from: a shallow round tray of split cane. Its pose depends on the pour (p 0..1) and on
   rise (0 it lies on the ground, 1 it is held over the sack) alone.
   const tray = createTray(T, { sun });  tray.at(p, rise);  tray.matrix(p, M, rise)  the pose at any moment, for the slices that lie on it */
import { patch } from './sack.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) };
export const RADIUS = .46;
export const LIE = .72;                                           // lying open in the sun the dried slices would be blown out: this much darker than while they fall

export function createTray(T, { lip = new T.Vector3(-4.70, 1.60, 1.47), to = new T.Vector3(.94, 0, -.34), ground = new T.Vector3(-1.9, .0165, 1.45), shade = 1 } = {}) {
  const R = RADIUS, N = 56, prof = [[0, .0], [.12, .001], [.24, .004], [.33, .011], [.385, .026], [.425, .052], [.448, .078], [.455, .092], [.468, .094], [.474, .084], [.468, .072], [.452, .050], [.40, .012], [.34, -.004], [.24, -.011], [.12, -.014], [0, -.015]];
  const pos = [], idx = [], edge = []; prof.forEach(([r, y], i) => { for (let s = 0; s <= N; s++) { const a = s / N * Math.PI * 2, w = 1 + .012 * Math.sin(3 * a + 1) * (r / R); pos.push(Math.cos(a) * r * w, y + .010 * Math.sin(2 * a + .6) * (r / R) ** 2, Math.sin(a) * r * w); edge.push(i >= 6 && i <= 10 ? 1 : 0) } });
  for (let i = 0; i < prof.length - 1; i++) for (let s = 0; s < N; s++) { const a = i * (N + 1) + s, b = a + N + 1; if (i) idx.push(a, a + 1, b); if (i < prof.length - 2) idx.push(a + 1, b + 1, b); else idx.push(); if (i === 0) idx.push(a + 1, b + 1, b) }
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(edge, 1)); g.setIndex(idx); g.computeVertexNormals();
  /* split cane: flat strips over and under each other, a wound rim */
  const m = patch(new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }), 'tray', {}, { top: 'attribute float edge; varying vec3 vL; varying float vE;', begin_vertex: '#same\nvL = position; vE = edge;' }, {
    top: 'varying vec3 vL; varying float vE; float h1(float n){ return fract(sin(n * 91.7) * 4375.5); }',
    map_fragment: `vec2 q = vL.xz * 27.; vec2 c = floor(q), f = abs(fract(q) - .5) * 2.; float over = mod(c.x + c.y, 2.); float fw = clamp(max(fwidth(q.x), fwidth(q.y)) * 1.4, 0., 1.);
      float gap = over > .5 ? smoothstep(1., .80, f.y) : smoothstep(1., .80, f.x), bend = over > .5 ? 1. - .38 * f.x * f.x : 1. - .38 * f.y * f.y, tone = over > .5 ? h1(c.y) : h1(c.x + 40.);
      float fib = sin((over > .5 ? q.y : q.x) * 38. + tone * 9.) * .5 + .5; float k = mix(mix(.30, 1., gap) * bend * (.80 + .34 * tone) * mix(.93, 1.05, fib), .74, fw * .8);
      float a = atan(vL.z, vL.x) * 34. + length(vL.xz) * 90.; float wound = mix(.55, 1.06, sqrt(abs(sin(a)))); vec3 cane = vec3(.60, .40, .175) * k * ${shade.toFixed(2)}, rim = vec3(.52, .325, .135) * wound; diffuseColor.rgb = mix(cane, rim, smoothstep(.3, .7, vE));`,
    aomap_fragment: 'reflectedLight.indirectDiffuse *= .95; '
  });
  const mesh = new T.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.name = 'tray';
  const yaw = Math.atan2(-to.z, to.x), Q = new T.Quaternion, Q2 = new T.Quaternion, V = new T.Vector3, Z = new T.Vector3(0, 0, 1), Y = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1);
  /* lifted from the ground, first up and then over to the sack; tips with two shakes, leaves again */
  const tilt = p => .10 + .50 * smooth((p - .08) / .16) + .34 * smooth((p - .30) / .45) + .030 * Math.sin((p - .3) * 70) * smooth((p - .26) / .08) * smooth((.78 - p) / .1) - .25 * smooth((p - .84) / .16);
  const away = p => smooth((p - .83) / .15);
  /* off: once the last slice lies the empty tray, long out of the picture, goes on until its shadow has left the wall, too */
  const matrix = (p, M, rise = 1, off = 0) => { const over = smooth((rise - .10) / .90), up = smooth(rise / .72), t = tilt(p) * smooth((rise - .55) / .45), a = away(p) + off, c = Math.cos(t), s = Math.sin(t); V.copy(lip).addScaledVector(to, -R * c - 1.0 * a); V.y += R * s + 1.0 * a; if (rise < 1) { const y = ground.y + (V.y - ground.y) * up; V.lerp(ground, 1 - over); V.y = y; V.z -= .10 * Math.sin(over * Math.PI) } Q.setFromAxisAngle(Y, yaw).multiply(Q2.setFromAxisAngle(Z, -t)); return M.compose(V, Q, one) };
  return { mesh, matrix, tilt, lip, to, yaw, ground, at(p, rise = 1, on = true, left = 0) { mesh.visible = on && (p < 1 || left < 1); if (mesh.visible) { matrix(p, mesh.matrix, rise, 1.9 * smooth(left)); mesh.matrixWorldNeedsUpdate = true } } };
}

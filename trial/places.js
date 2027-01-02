/* Where everything happens in the story of the yellow thread. Without imports, so that the page knows its places before the 3D has arrived. */
/* the story in screens. The first part (the sack at the door) and the last (the pour) keep the pace and the numbers they had when they were alone and OLD screens long:
   A(x) and Z(x) turn their old numbers 0..1 into k, so their tables can stay as they are. Between them lie the mango, the sun and the sorting, counted in screens.
   The sun and the sorting were put into a finished story that was WAS screens long: MORE screens between AT.spread and AT.rise. What comes after them keeps its old numbers: E(old screens)
   k is a place in screens divided by LONG, the length up to the full sack: there k is 1. What comes behind it goes on with the same measure, from k = 1 to LAST, so that nothing before it had to change its number:
   the eight piles, the way of the camera along the thread to the tamarind pod, the pod, the way to the oilcake, the oilcake. The next stop is added in the same way: its place in AT, one more line in PARTS, the height of .story in index.html */
export const OLD = 5.4, WAS = 8.4, MORE = 2.2, LONG = WAS + MORE, A = x => x * OLD / LONG, Z = x => 1 - (1 - x) * OLD / LONG, S = s => s / LONG, E = s => (s + MORE) / LONG;
export const EIGHT = 4.44, LEAD = 1, IMLI = 3, REST = .06, KHALI = 3, END = LONG + EIGHT + LEAD + IMLI + REST + LEAD + KHALI; export let LAST = END / LONG;    // the way through the eight piles: SCREENS of pick.js; the way to the pod; the pod: SCREENS of imli.js; the open pod has a little rest; the same way again; the cake: SCREENS of khali.js. Those files come later than this one (test.py compares them)
export const AT = {
  out: .36 * OLD,               // the flower is out
  lift: 2.03,                   // the needle leaves the ground
  loop: 2.44, wound: 2.61,      // it is at the stalk, it has been round it
  words: 2.72, ready: 2.82,     // 'It starts green.'; the needle is at hand, the thread hangs loosely
  give: 3.32,                   // the stalk gives
  land: 3.58, still: 3.68,      // the mango is on the empty tray, it has come to rest
  open: 3.72, peeled: 3.96,     // its peel comes off in strips
  cut: 4.30, spread: 4.54,      // it has fallen open; the slices of the other mangoes have come down on the tray too
  sun: 4.66, dried: 5.50,       // 'Then the sun.'; the visitor moves it across, the slices dry
  up: 5.54, near: 5.84,         // one dried slice leaves the tray, it is held close to the eye
  crack: 5.97, down: 6.14,      // it breaks; its halves strike the pile
  broken: 6.30,                 // both lie still
  sort: 6.46, sorted: 7.14,     // 'Sort it by hand.'; the third odd piece is over the rim
  rise: 7.34,                   // the tray leaves the ground
  pour: 7.765,                  // = Z(.475) in screens
  stream: 8.36,                 // the slices pour, their line stands beside them
  last: 9.80,                   // the words of the eight piles
  full: 9.898,                  // = Z(.870) in screens: the last slice lies, the sack is full. From here the camera goes over to the piles
  piles: LONG,                  // it is there; the way through the piles begins, see xAt in pick.js
  leave: LONG + EIGHT,          // the last pile has had its rest; the camera leaves the sack and follows the thread, see podway.js
  pod: LONG + EIGHT + LEAD,     // it is at the whole pod: u = 0 of pod.js and imli.js
  apart: LONG + EIGHT + LEAD + IMLI,                      // it is pulled apart: u = 1
  on: LONG + EIGHT + LEAD + IMLI + REST,                  // the camera leaves it and follows the thread again, see cakeway.js
  cake: LONG + EIGHT + LEAD + IMLI + REST + LEAD,         // it is at the whole oilcake: u = 0 of cake.js and khali.js; u = 1 is END
};
export const OFF = [[6.50, 6.70], [6.72, 6.92], [6.94, 7.14]];    // the odd pieces go one by one
export const PLACE = Object.fromEntries(Object.entries(AT).map(([n, s]) => [n, s / LONG])), OUT = PLACE.out;
/* the way on the page for each part of the story: [from, to, how much of it on wide windows, how much on upright ones]. Where little changes the page runs faster; where hands have to
   take things one by one an upright window gives them more room. The pictures belong to the places, so they stay the same */
const PARTS = [[0, 2, 1, 1], [2, AT.spread, 1, .86], [AT.spread, AT.broken, 1, .827], [AT.broken, AT.sort, .75, .55], [AT.sort, AT.sorted, 1, 1.10], [AT.sorted, AT.rise, .6, .5], [AT.rise, AT.pour, 1, .86], [AT.pour, 9.2, 1, 1], [9.2, AT.last, .72, .72], [AT.last, AT.full, .5, .5], [AT.full, LONG, 1, 1], [LONG, AT.leave, 1, 1], [AT.leave, AT.pod, 1, 1], [AT.pod, AT.on, 1, 1], [AT.on, AT.cake, 1, 1], [AT.cake, END, 1, 1]];
const way = t => PARTS.reduce((a, p) => a + (p[1] - p[0]) * p[t], 0); let WAY = [way(2), way(3)];
/* without the piles the story ends at the full sack, without the pod at the last pile, without the oilcake at the open pod: at = AT.piles, AT.leave or AT.on */
export const shorten = (at = LONG) => { if (LAST <= at / LONG + 1e-9) return; while (PARTS[PARTS.length - 1][0] > at - 1e-9) PARTS.pop(); LAST = at / LONG; WAY = [way(2), way(3)] };
export const screens = tall => WAY[tall ? 1 : 0];
export const toScreens = (k, tall) => { const s = k * LONG, n = tall ? 3 : 2; let y = 0; for (const p of PARTS) { if (s <= p[1]) return y + (s - p[0]) * p[n]; y += (p[1] - p[0]) * p[n] } return y };
export const toK = (y, tall) => { const n = tall ? 3 : 2; let s = y; for (const p of PARTS) { s = p[0] + y / p[n]; if (s <= p[1]) break; y -= (p[1] - p[0]) * p[n]; s = p[1] } return Math.min(LAST, Math.max(0, s / LONG)) };

/* Where everything happens in the story of the yellow thread. Without imports, so that the page knows its places before the 3D has arrived. */
/* the story in screens. The first part (the sack at the door) and the last (the pour) keep the pace and the numbers they had when they were alone and OLD screens long:
   A(x) and Z(x) turn their old numbers 0..1 into k, so their tables below can stay as they are. Between them lies stop 1, the mango, counted in screens */
const SHORT = .5;
export const OLD = 5.4, LONG = 8.4, A = x => x * OLD / LONG, Z = x => 1 - (1 - x) * OLD / LONG, S = s => s / LONG;
export const AT = {
  out: .36 * OLD,               // the flower is out
  lift: 2.03,                   // the needle leaves the ground
  loop: 2.44, wound: 2.61,      // it is at the stalk, it has been round it
  words: 2.72, ready: 2.82,     // 'It starts green.'; the needle is at hand, the thread hangs loosely
  give: 3.32,                   // the stalk gives
  land: 3.58, still: 3.68,      // the mango is on the empty tray, it has come to rest
  open: 3.72, peeled: 3.96,     // its peel comes off in strips
  cut: 4.30, spread: 4.54,      // it has fallen open; the slices of the other mangoes have come down on the tray too
  dry: 4.58, dried: 5.14,       // the sun crosses
  rise: 5.14,                   // the tray leaves the ground
  pour: 5.565,                  // = Z(.475) in screens
};
export const PLACE = Object.fromEntries(Object.entries(AT).map(([n, s]) => [n, s / LONG])), OUT = PLACE.out;
const SQ = [2, AT.pour], squeeze = (SQ[1] - SQ[0] - SHORT) / (SQ[1] - SQ[0]);   // the stretch that is shorter on upright phones
export const screens = tall => LONG - (tall ? SHORT : 0);
export const toK = (s, tall) => { if (tall) s = s < SQ[0] ? s : s < SQ[0] + (SQ[1] - SQ[0]) * squeeze ? SQ[0] + (s - SQ[0]) / squeeze : s + SHORT; return Math.min(1, Math.max(0, s / LONG)) };
export const toScreens = (k, tall) => { const s = k * LONG; return !tall || s < SQ[0] ? s : s < SQ[1] ? SQ[0] + (s - SQ[0]) * squeeze : s - SHORT };

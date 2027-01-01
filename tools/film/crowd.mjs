// The people on the two stairs beside the crooked block of Lombard Street, as on any fair morning in summer: they take pictures of each other, point, wait for the others, climb and come down. For the cast of a film: crowd({ from, to }) -> { name: entry }, always the same.
// The stairs as they lie in the city's plan (sf.info.walks): their middle, x and z, from Hyde Street down to Leavenworth Street. The road runs between them.
const STAIRS = {
  north: [[1.4, -67.2], [7.3, -68.2], [13.2, -69.3], [19.2, -70.4], [25.1, -71.5], [31, -72.7], [36.9, -73.7], [42.4, -74.5], [52.8, -72], [54.7, -73.6], [56.7, -75.1], [59.2, -75.6], [61.6, -76], [64.1, -76.7], [66.4, -77.6], [68.8, -78.4], [71.2, -79.1], [77.8, -79.5], [80.7, -79.8], [83.6, -79.7], [86.1, -79.5], [89.6, -80.3], [93.3, -81.8], [97.1, -83], [101.1, -83.9], [105.1, -84], [111.1, -84], [117, -84.9], [122.9, -86.1], [126.4, -86.7]],
  south: [[3.6, -49.5], [7.4, -50.6], [11.3, -51.2], [15.3, -51.7], [19.7, -52.2], [22.2, -52.6], [25, -52.2], [30, -52.3], [34.9, -53.6], [39.5, -55.5], [42.4, -56.4], [48.4, -57.1], [51.7, -56.8], [56.3, -56.7], [60.8, -57.3], [64.6, -58.6], [69.8, -60.4], [75.2, -61.8], [80.7, -62.2], [86.2, -61.7], [91.7, -62.1], [96.7, -64.6], [101.3, -66.3], [108.1, -67.1], [115.1, -66.4], [121.9, -67.9], [128.3, -68.8]],
};
export const WOMEN = ['Female_Adult_01', 'Female_Adult_02', 'Female_Adult_03', 'Female_Adult_04', 'Female_Adult_05', 'Female_Adult_06', 'Female_Adult_07', 'Female_Adult_08', 'Female_Adult_09', 'Female_Adult_11', 'Female_Adult_12', 'Female_Adult_13', 'Female_Adult_15', 'Female_Adult_17', 'Sports_Female_02'], MEN = ['Male_Adult_01', 'Male_Adult_02', 'Male_Adult_04', 'Male_Adult_05', 'Male_Adult_06', 'Male_Adult_07', 'Male_Adult_08', 'Male_Adult_09', 'Male_Adult_10', 'Male_Adult_11', 'Male_Adult_12', 'Male_Adult_13', 'Male_Adult_14', 'Male_Adult_16', 'Male_Adult_17', 'Male_Adult_18', 'Male_Adult_20', 'Sports_Male_04'], CHILDREN = ['Female_Child_01', 'Male_Child_01', 'Female_Child_02', 'Male_Child_02'];
const D = Math.PI / 180, turn = (dx, dz) => (Math.atan2(dx, -dz) / D + 360) % 360, r1 = v => +v.toFixed(1), r2 = v => +v.toFixed(2);
// A way with its length: at(s) -> { at: [x, z], ahead: heading down the hill }
export function along(L) { const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return { long: S.at(-1), at(s) { let i = 0; while (i < L.length - 2 && s > S[i + 1]) i++; const k = Math.min(1, Math.max(0, (s - S[i]) / (S[i + 1] - S[i]))), a = L[i], b = L[i + 1]; return { at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], ahead: turn(b[0] - a[0], b[1] - a[1]) }; } }; }
// free: [x, z, metres], places that stay empty because the lens passes there. gap: metres from one group to the next
export function crowd({ from, to, free = [], gap = [1.7, 3.1] }) {
  let n = 0; const dice = () => { n = n * 1664525 + 1013904223 >>> 0; return n / 4294967296; }, pick = L => L.splice(Math.floor(dice() * L.length), 1)[0], bags = {}, lately = [], body = (name, all) => { if (!bags[name]?.length) bags[name] = [...all]; let who = pick(bags[name]); for (let i = 0; i < 9 && lately.includes(who); i++) { bags[name].push(who); who = pick(bags[name]); } lately.push(who); if (lately.length > 14) lately.shift(); return who; } /* nobody near their double */, cast = {}, woman = () => body('w', WOMEN), man = () => body('m', MEN), child = () => body('c', CHILDREN), either = () => dice() < .5 ? woman() : man(), clear = p => free.every(([x, z, r]) => Math.hypot(p[0] - x, p[1] - z) > r);
  for (const [side, L] of Object.entries(STAIRS)) {
    const way = along(L), road = side === 'north' ? 1 : -1; n = side === 'north' ? 77 : 1234; // where the road lies: to the right of whoever goes down on the northern stairs
    // s metres down the stairs, off metres towards the road. faces: degrees from the way down, to the right
    const put = (who, s, off, does, faces, seed) => { const { at, ahead } = way.at(s), b = (ahead + 90 * road) * D, p = [at[0] + Math.sin(b) * off, at[1] - Math.cos(b) * off]; if (clear(p)) cast[`${side}${Object.keys(cast).length + 1}`] = { kind: 'person', who, at: [r2(p[0]), '~0', r2(p[1])], does, faces: r1((ahead + faces * road + 720) % 360), from, to, seed }; };
    for (let s = 1.2, k = 0; s < way.long - 2.5; k++) {
      const what = dice(), seed = 200 + k * 7 + (side === 'north' ? 0 : 500), w = (dice() - .5) * 14;
      if (what < .24) { put(either(), s, -.12, 'pose', 180 + w, seed); put(either(), s + 1.75, .1, 'photo', 180 + w, seed + 1); s += 1.75; } // one stands there, the other takes the picture from below, the bends behind them
      else if (what < .40) { put(woman(), s, .2, 'selfie', 185 + w, seed); put(either(), s + .1, -.36, 'pose', 172 + w, seed + 1); }
      else if (what < .56) { put(either(), s, .24, 'point', 62 + w, seed); put(either(), s + .55, -.2, 'look', 50 + w, seed + 1); if (dice() < .6) { put(child(), s + .95, .26, 'look', 70 + w, seed + 2); s += .4; } s += .55; }
      else if (what < .70) { put(either(), s, .22, 'photo1', 88 + w, seed); }
      else if (what < .82) { put(woman(), s, .2, 'talk', 95 + w, seed); put(either(), s + .15, .2 - .72, 'listen', -85 + w, seed + 1); }
      else if (what < .92) { put(either(), s, .15, 'camera', 30 + w * 2, seed); }
      else put(either(), s, .1, 'phone', 80 + w, seed);
      s += gap[0] + dice() * (gap[1] - gap[0]);
    }
  }
  return cast;
}
// On foot down (or up) one of the stairs: started metres along the way at second t of the film
export const climbs = (who, side, s, down, o = {}) => { const L = down ? STAIRS[side] : [...STAIRS[side]].reverse(), way = along(L); return { kind: 'person', who, walk: L, started: r2(down ? s : way.long - s), ...o }; };

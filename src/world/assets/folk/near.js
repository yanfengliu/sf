// For a film: whoever its lens comes near to has everything that shows only from near by before the first picture it would show in: the large pictures of their clothes, face and hair (cast.js), skin, eyes and single hairs of their own (face/), nails or worn gloves (fine.js).
// In the page each of these is asked for as one walks up to somebody, and comes while one walks on. A film takes its pictures by another clock: there it came in the middle of one, in another one in every take, and a head changed before one's eyes.
//   missing(draw, cam, ways)     → how many of these things are still on their way. It asks for them, sends them on to the graphics card and keeps them, so whoever waits calls it again and again (../../life/athome.js, missing)
//     ways: [[x, y, z, k], …] where the lens will be in the next seconds, and how many times nearer its length brings things there than an ordinary one (../../life/athome/lens.js)
// Nobody waits for what has failed: it is asked for again some seconds later, and until then one sees the body as the city shows it.
import { PLACES, WITHIN, closeUp, torn, lines } from './cast.js';
export const GLOVES = 15, HEADS = 6, HANDS = 4; // metres of an ordinary lens: so near somebody has to come now or soon to have worn gloves, a head (seen from 4) and bare hands (seen from 2.1)
const { hypot, min } = Math, KNOWN = -1e6; // KNOWN: as if it had been there for a long time, so that nothing is still coming in when the picture is taken

// Who matters: [[metres, person], …], first those who are near now, the nearest first, then those the lens comes near to later. So nobody who is seen from near loses their pictures to somebody who is only expected.
export function whom(list, here, ways, most = GLOVES) {
  const far = (p, q) => hypot(p.x - q[0], p.y + p.H * .55 - q[1], p.z - q[2]) / q[3], L = []; for (const p of list) { const now = far(p, here); let d = now; for (const q of ways) d = min(d, far(p, q)); if (d < most) L.push([d, p, now < WITHIN ? now : WITHIN + d]); } return L.sort((a, b) => a[2] - b[2]);
}
export function missing(draw, cam, ways = []) {
  const now = performance.now(), { L, fine } = draw, e = cam.position, near = whom(draw.list, [e.x, e.y, e.z, cam.projectionMatrix.elements[5] / 2.1445], ways); draw.filmed = now; if (!near.length) return 0; let n = 0;
  const bodies = new Map(); for (const [d, p] of near) if (d < WITHIN && !bodies.has(p.v.k)) bodies.set(p.v.k, p);
  // Pictures: one body after the other. Nobody draws meanwhile, so what has arrived is sent on from here.
  for (const k of [...bodies.keys()].slice(0, PLACES)) if (!closeUp(L, k, now / 1000, true) && !torn(L, k, now / 1000)) n++; L.pic.flush(true);
  if (bodies.size) draw.face(); const H = draw.heads; if (H && !H.who) { if (!H.lost) n++; } else if (H?.on) { for (const [k, [d, p]] of near.entries()) { if (d < WITHIN) H.line(p); if (!(d < HEADS * (k < 12 ? lines(draw, p) : 1))) continue; /* so many can have a head of their own at once (SEATS) */ const h = H.head(p.v); h.used = now; if (!h.geo && !h.failed) n++; } if (H.state === 1) n++; if (H.pass && !H.lit && !H.dark) n++; }
  const used = new Set(); for (const [d, p] of near) { if (!p.v.hands || !p.gloves && d >= HANDS * lines(draw, p)) continue; const K = p.gloves ? fine.glove : fine.skin, s = K.set(p.v); s.used = now; used.add(K); if (!s.geo && !s.failed) n++; } for (const K of used) if (K.state === 1) n++;
  if (!n) { for (const s of L.slots) if (s.t0 !== undefined) s.t0 = KNOWN; if (H?.heads) for (const h of H.heads.values()) h.t0 = KNOWN; for (const K of used) for (const s of K.sets.values()) s.t0 = KNOWN; } return n;
}

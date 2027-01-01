// What a region says about yards, parks and squares that keep their shape (regions/<region>/ground.js: yards). Its looks go into the sheet's map of looks (yard.bin). So a lawn, a bed or a path laid by hand gets the edges of all the others, grass grows on it, the courts with their lines stay on top of it, and it works on the detailed sheet as well.
import { FINE, H, SOFT, STONE, W } from './yards.js';
import { within } from './outlines.js';
const ROOM = { hard: SOFT - 1, soft: 254 - SOFT }, FIRST = { hard: 1, soft: SOFT }; // looks a sheet has room for; the number of the first one
const LAWN = STONE.names.indexOf('lawn'), GREEN = [86, 102, 66]; // a lawn that gets water all summer, in even light

// Y: the numbers of yard.bin. list: { box, ring, holes, bare, water, grown, look: [stone, r, g, b, shape, turn] or null } in the order in which they are laid (made.js).
// water: the lawns in there keep their greener and drier places, but all of them go this share of the way to a lawn that is watered. grown: the look only goes where something grows already, paths and floors in the ring stay.
export function repaint(Y, list, [x0, z0, x1, z1]) {
  if (!Y?.id || !list?.length) return Y;
  const sx = (x1 - x0) / W, sz = (z1 - z0) / H, rows = { hard: [...Y.hard], soft: [...Y.soft] }, mine = new Uint8Array(W / 4 * H / 4);
  const row = look => { // the number of a look on this sheet, a new one if it has none like it and there is room
    const kind = STONE.soft.includes(STONE.names[look[0]]) ? 'soft' : 'hard', R = rows[kind], n = R.length / 6; let best = -1, far = 1e9;
    for (let i = 0; i < n; i++) if (R[i * 6] === look[0] && R[i * 6 + 4] === look[4]) { const d = [1, 2, 3, 5].reduce((s, e) => s + Math.abs(R[i * 6 + e] - look[e]), 0); if (d < far) { far = d; best = i; } }
    if (far > 0 && n < ROOM[kind]) { best = n; R.push(...look); } return best < 0 ? 0 : FIRST[kind] + best; }; // a full sheet gives the nearest it has
  for (const { box, ring, holes, bare, look, water, grown } of list) {
    const c = { rings: [ring, ...(holes ?? [])], x0: box[0], z0: box[1], x1: box[2], z1: box[3] }; if (bare) uncover(Y, c, x0, z0); if (!look && !water) continue;
    const no = look ? row(look) : 0, green = new Map(), wet = id => { let to = green.get(id); if (to === undefined) { const o = (id - SOFT) * 6, l = rows.soft.slice(o, o + 6); if (l[0] !== LAWN) to = 0; else { for (let k = 0; k < 3; k++) l[k + 1] = Math.round(l[k + 1] + (GREEN[k] - l[k + 1]) * water); to = row(l); } green.set(id, to); } return to; }; if (look && !no) continue;
    const a = Math.max(0, Math.floor((c.x0 - x0) / sx)), b = Math.min(W - 1, Math.floor((c.x1 - x0) / sx)), d = Math.max(0, Math.floor((c.z0 - z0) / sz)), e = Math.min(H - 1, Math.floor((c.z1 - z0) / sz));
    for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) { const o = j * W + i; if (!Y.id[o] || (grown || !look) && Y.id[o] < SOFT || !within(c, x0 + (i + 0.5) * sx, z0 + (j + 0.5) * sz)) continue; const to = no || wet(Y.id[o]); if (!to) continue; Y.id[o] = to; mine[(j >> 2) * W / 4 + (i >> 2)]++; }
  }
  if (Y.tone) for (let o = 0; o < mine.length; o++) if (mine[o] > 7) Y.tone[o] = 128; // how light the photograph is there says nothing about the new look
  Y.hard = Uint8Array.from(rows.hard); Y.soft = Uint8Array.from(rows.soft); return Y;
}
// Takes away the outlined surfaces whose middle lies in there (playgrounds, pools, the paint around courts), but never the court itself.
function uncover(Y, c, x0, z0) {
  if (!Y.on) return; const on = [], ok = [], op = []; let o = 0, keep = true;
  for (let i = 0; i < Y.on.length; i++) {
    const P = Y.op.subarray(o, o += Y.on[i] * 2);
    if (Y.ok[i]) { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (let k = 0; k < P.length; k += 2) { a = Math.min(a, P[k]); b = Math.max(b, P[k]); d = Math.min(d, P[k + 1]); e = Math.max(e, P[k + 1]); } const u = (a + b) / 2, v = (d + e) / 2; keep = !within(c, x0 + u / FINE, z0 + v / FINE); for (let k = 0; k < Y.ck.length && !keep; k++) keep = Math.hypot(Y.ca[k * 5] - u, Y.ca[k * 5 + 1] - v) < 0.7 * FINE; }
    if (keep) { on.push(Y.on[i]); ok.push(Y.ok[i]); for (const v of P) op.push(v); }
  }
  Y.on = Y.on.constructor.from(on); Y.ok = Y.ok.constructor.from(ok); Y.op = Y.op.constructor.from(op);
}

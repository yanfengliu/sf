// A ramp can change the elevation under a house. Planning from this new
// elevation can move the garage across the yard, or put the front door on a
// different street. Make the plan on the survey first. Fit it to the built
// street only as far as the same entrances still fit on the same walls.
import { recordOf, unfold } from '../../../src/world/town/record.js';
import { sortRoofs, writeRoof } from '../../../src/world/town/roof.js';
import { openings } from '../../../src/world/buildings/openings.js';
import { local } from './south.mjs';

// As in seat.mjs, measure just outside the wall, a little way along it.
// Take the street side at either end of a front. P is the printed ring.
export function surveyCorner(b, i, coarse) {
  const { P, W, X, Z } = b, n = P.length, j = (i + n - 1) % n;
  const next = W[i].kind === 0 || W[j].kind !== 0;
  const a = P[i], q = P[next ? (i + 1) % n : j];
  const dx = q[0] - a[0], dz = q[1] - a[1], l = Math.hypot(dx, dz) || 1;
  const t = Math.min(0.25 / l, 0.5), d = (next ? 0.15 : -0.15) / l;
  return local(X + a[0] + t * dx + d * dz, Z + a[1] + t * dz - d * dx, coarse);
}

export function surveyHouse(b, offsets, coarse, low, base, drawn, lent) {
  const { P, X, Z } = b, rise = offsets.subarray(b.o, b.o + P.length);
  const from = low;
  if (drawn?.length === P.length) b.fit = { lo: b.lo, rise: rise.slice(), lent };
  for (let i = 0; i < P.length; i++) {
    const y = coarse(X + P[i][0], Z + P[i][1]);
    rise[i] = Math.max(-127, Math.min(127, Math.round((surveyCorner(b, i, coarse) - y) * 20)));
    if (b.fit && drawn[i] === -32768) b.fit.rise[i] = rise[i];
    low = Math.min(low, y + rise[i] / 20);
  }
  b.lo = Math.max(from - 5, low);
  b.base = Math.min(base, b.lo - 1);
}

function entrances(r) {
  return openings(r).filter(o => o.kind === 'garage' || o.kind === 'door' && !o.over)
    .map(o => ({ kind: o.kind, ends: [...o.a, ...o.b], y: r.y + (o.floor ?? o.y0) }));
}

function fits(plan, now) {
  return plan.length === now.length && plan.every((p, j) => {
    const q = now[j];
    // A single high corner on a retaining wall can lift an entire garage.
    if (p.kind !== q.kind || p.kind === 'garage' && Math.abs(p.y - q.y) > 0.28) return false;
    return p.ends.every((v, i) => Math.abs(q.ends[i] - v) < 0.001);
  });
}

// A pitched plane, the lower parts of a stepped roof and the bottoms of
// wells are all measured from the foot in writeRoof. Moving the foot alone
// would change their absolute height, even with the top still in place.
function surveyedRoof(b, drop, h) {
  const kinds = b.roof.kinds.map(k => k.p
    ? { p: k.p.map(([u, v, y]) => [u, v, y - drop]) }
    : { h: k.h - drop });
  const wells = b.roof.wells.map(([u, v, w, d, y]) => [u, v, w, d, y - drop]);
  return writeRoof({ ...b.roof, kinds, wells }, h - drop, b.box);
}

export function fitStreet(item, houses, coarse, roofs) {
  const { from, n } = item;
  if (!houses.slice(from, from + n).some(b => b.fit)) return;
  // Read the same compact plans, roofs, types and seeds as the page. Unfold
  // rewrites y in 2 cm units. Keep the original 4 cm values for printing.
  const data = Object.fromEntries(Object.entries(item.data).map(([k, v]) => [k, v.array ? v : { array: v }]));
  const Y = data.y.array;
  data.y = { array: Y.slice() };
  const T = unfold({ ...item, data });
  let checked = 0, limited = 0, held = 0, repacked = 0;
  for (let i = 0; i < n; i++) {
    const id = from + i, b = houses[id], fit = b.fit;
    if (!fit) continue;
    const s = T.start[i], rise = T.rise.subarray(s, T.start[i + 1]), h = i * 3;
    const change = b.towers?.length ? 0 : Math.round(fit.lo * 25) - Y[h];
    if (!change && rise.every((v, j) => v === fit.rise[j])) continue;
    const before = rise.slice(), read = () => {
      const r = recordOf(T, id, coarse);
      if (fit.shops) r.shops = fit.shops;
      return entrances(r);
    };
    const plan = read();
    checked++;
    for (let step = 8; step >= 0; step--) {
      const f = step / 8, d = Math.round(change * f);
      if (d && Y[h + 1] + d < 1) continue;
      let roof = roofs[id];
      if (roof && !fit.lent) {
        if (d) roof = surveyedRoof(b, d / 25, Y[h + 2] / 25);
        if (roof.length !== T.rs[i + 1] - T.rs[i]) continue;
        T.rb.set(roof, T.rs[i]);
      }
      for (let j = 0; j < rise.length; j++) rise[j] = Math.round(before[j] + f * (fit.rise[j] - before[j]));
      T.y[h + 2] = (Y[h] + d) * 2;
      // Real roofs stay at their absolute elevation. A borrowed roof
      // moves with the foot, preserving its pitch and wall height.
      T.y[h + 1] = (Y[h] + Y[h + 2] + (fit.lent ? d : 0)) * 2;
      if (step && !fits(plan, read())) continue;
      if (roof !== roofs[id]) { roofs[id] = roof; repacked++; }
      Y[h] += d;
      Y[h + 1] += d;
      if (!fit.lent) Y[h + 2] -= d;
      if (step < 8) {
        // One sensitive corner need not hold the other walls back. Fit
        // the largest residuals first, keeping the same entrance tests.
        const order = Array.from(rise, (v, j) => ({ j, gap: Math.abs(fit.rise[j] - v) }));
        for (const { j, gap } of order.sort((a, b) => b.gap - a.gap)) {
          if (!gap) break;
          const was = rise[j];
          for (const t of [1, 0.75, 0.5, 0.25, 0]) {
            rise[j] = Math.round(was + t * (fit.rise[j] - was));
            if (rise[j] === was || fits(plan, read())) break;
          }
        }
        limited++;
      }
      if (!step) held++;
      break;
    }
  }
  if (repacked) sortRoofs(roofs.slice(from, from + n)).forEach((v, i) => { item.data['r' + i] = v; });
  console.log('fronts fitted to street', checked, 'limited', limited, 'held on survey', held);
}

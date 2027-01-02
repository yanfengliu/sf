// The golf courses of the city from the open map: fairways, rough, greens, tees, bunkers, and what stands on them: flags, tee markers, rakes, hole boards, posts at 150 yards.
//   node regions/grounds/golf/lay.mjs      (data/raw/osm, public/world/{trees,bushes,things}.bin)  → plan.js
import fs from 'node:fs';
import { hash } from '../hash.js';
import { packRing, enc, U } from './pack.js';
const HERE = new URL('./', import.meta.url), ROOT = new URL('../../../', HERE);
const { world } = await import('../play/lay.mjs'), { rings } = await import(new URL('tools/data/pbf.mjs', ROOT));
const { inPoly, segD } = await import('../../presidio/cemetery/lay.mjs');
const W = await world(), o = W.osm, city = p => p[0] > -9600 && p[0] < 5760 && p[1] > -3600 && p[1] < 11760;
const cen = r => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
const area = r => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
// fewer corners: none farther than eps from the outline it replaces
const thin = (r, eps) => { const go = (a, b) => { let far = -1, at = 0; for (let i = a + 1; i < b; i++) { const d = segD(r[i % r.length][0], r[i % r.length][1], r[a], r[b % r.length]); if (d > far) { far = d; at = i; } } return far > eps ? [...go(a, at), ...go(at, b)] : [r[a]]; }; const half = Math.floor(r.length / 2); const out = [...go(0, half), ...go(half, r.length)]; return out.length >= 3 ? out : r; };
const kinds = { fairway: [], rough: [], green: [], tee: [], bunker: [] }, holes = [], pins = [];
const add = (kind, ring) => { if (kind in kinds && ring.length > 2 && city(cen(ring)) && area(ring) > 4) kinds[kind].push(ring); };
const open = refs => { const p = refs.map(W.xy).filter(Boolean); if (p.length > 3 && refs[0] === refs.at(-1)) p.pop(); return p; };
for (const r of o.rels.values()) if (r.tags.golf in kinds) for (const poly of rings(r, o.ways, () => true)) add(r.tags.golf, open(poly[0]));
for (const w of o.ways.values()) { const k = w.tags.golf; if (!k) continue; if (k === 'hole') { const p = w.refs.map(W.xy).filter(Boolean); if (p.length > 1 && city(p.at(-1))) holes.push(p); } else if (w.refs[0] === w.refs.at(-1)) add(k, open(w.refs)); }
for (const [id, t] of o.tagged) if (t.golf === 'pin') { const p = W.xy(id); if (p && city(p)) pins.push(p); }
const EPS = { fairway: 1.2, rough: 1.5, green: 0.3, tee: 0.2, bunker: 0.25 }; for (const k in kinds) { kinds[k] = kinds[k].map(r => thin(r, EPS[k])); kinds[k].sort((a, b) => cen(a)[0] - cen(b)[0]); }
const edge = (p, r) => Math.min(...r.map((a, i) => segD(p[0], p[1], a, r[(i + 1) % r.length])));
const off = (p, ...lists) => !lists.some(l => l.some(r => Math.abs(r[0][0] - p[0]) < 120 && Math.abs(r[0][1] - p[1]) < 120 && (inPoly(p[0], p[1], r) || edge(p, r) < 0.4)));
const free = (p, m = 0) => W.clear(p[0], p[1], m), near = (p, list, of) => list.reduce((b, q) => { const d = Math.hypot(of(q)[0] - p[0], of(q)[1] - p[1]); return d < b[0] ? [d, q] : b; }, [Infinity, null]);
const points = (ring, step) => { const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), out = []; for (let x = Math.min(...xs) + step / 2; x < Math.max(...xs); x += step) for (let z = Math.min(...zs) + step / 2; z < Math.max(...zs); z += step) if (inPoly(x, z, ring)) out.push([x, z]); return out; };
const turnOf = (a, b) => Math.atan2(-(b[1] - a[1]), b[0] - a[0]); // turn about y that lays +x from a to b
const objects = { flag: [], mark: [], rake: [], sign: [], post: [] }, greenTurn = [], teeTurn = [], signed = new Map();
kinds.green.forEach((g, i) => {
  const c = cen(g), pin = pins.find(p => inPoly(p[0], p[1], g)) ?? (inPoly(c[0], c[1], g) ? c : points(g, 1)[0]), h = near(c, holes, h => h.at(-1));
  greenTurn.push(h[0] < 40 ? Math.round(((Math.atan2(h[1].at(-1)[1] - h[1].at(-2)[1], h[1].at(-1)[0] - h[1].at(-2)[0]) * 180 / Math.PI) % 180 + 180) % 180) : Math.floor(hash(i, 3) * 180));
  const at = pin && (free(pin, 0.1) ? pin : points(g, 1.5).find(p => free(p, 0.1))); if (at && area(g) > 60) objects.flag.push([at[0], at[1], (hash(i, 9) - 0.5) * 0.7, Math.floor(hash(Math.round(c[0] / 1400), Math.round(c[1] / 1400)) * 4), i]);
});
kinds.tee.forEach((t, i) => {
  const c = cen(t), h = near(c, holes, h => h[0]), to = h[1]?.at(-1), d = h[1] ? Math.hypot(to[0] - c[0], to[1] - c[1]) : 0;
  const a = h[0] < 70 ? h[1][1] : [c[0] + Math.cos(i), c[1] + Math.sin(i)], dir = Math.atan2(a[1] - c[1], a[0] - c[0]); teeTurn.push(Math.round((dir * 180 / Math.PI % 180 + 180) % 180));
  if (h[0] >= 70 || area(t) < 12) return; const across = [-Math.sin(dir), Math.cos(dir)], rank = d >= 360 ? 0 : d >= 320 ? 1 : d >= 270 ? 2 : 3;
  for (const e of [-1, 1]) for (let w = 2.4; w > 0.4; w -= 0.4) { const p = [c[0] + across[0] * w * e, c[1] + across[1] * w * e]; if (inPoly(p[0], p[1], t) && edge(p, t) > 0.3 && free(p, 0.1)) { objects.mark.push([p[0], p[1], 0, rank, i]); break; } }
  if (!signed.has(h[1]) || d > signed.get(h[1])[0]) signed.set(h[1], [d, t, c, dir, i]);
});
for (const [hole, [, t, c, dir]] of signed) {
  const across = [-Math.sin(dir), Math.cos(dir)];
  for (const [e, w] of [[1, 3.5], [1, 5], [-1, 3.5], [-1, 5], [1, 7], [-1, 7]]) { const p = [c[0] + across[0] * w * e, c[1] + across[1] * w * e]; if (free(p, 0.5) && off(p, kinds.tee, kinds.bunker, kinds.green) && edge(p, t) > 1) { objects.sign.push([p[0], p[1], turnOf(c, [c[0] + across[0], c[1] + across[1]]), 0, 0]); break; } }
  // the post at 150 yards from the middle of the green, beside the line of play
  let left = 137; for (let k = hole.length - 1; k > 0; k--) { const a = hole[k], b = hole[k - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (left > l) { left -= l; continue; } const total = hole.reduce((s, q, j) => j ? s + Math.hypot(q[0] - hole[j - 1][0], q[1] - hole[j - 1][1]) : 0, 0); if (total < 210) break; const p = [a[0] + (b[0] - a[0]) * left / l, a[1] + (b[1] - a[1]) * left / l], side = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    for (const w of [14, -14, 18, -18, 10, -10]) { const q = [p[0] + side[0] * w, p[1] + side[1] * w]; if (free(q, 0.6) && off(q, kinds.green, kinds.bunker, kinds.tee)) { objects.post.push([q[0], q[1], 0, 0, 0]); break; } } break; }
}
kinds.bunker.forEach((b, i) => {
  if (area(b) < 14) return; const P = points(b, 0.6).filter(p => edge(p, b) > 0.35 && free(p, 0.1)); if (!P.length) return;
  for (let k = 0; k < 40; k++) { const p = P[Math.floor(hash(i, k) * P.length)], yaw = hash(i, k + 500) * Math.PI * 2, c = Math.cos(yaw), s = -Math.sin(yaw), ends = [[p[0] - 0.9 * c, p[1] - 0.9 * s], [p[0] + 0.9 * c, p[1] + 0.9 * s]];
    if (ends.every(q => inPoly(q[0], q[1], b) && edge(q, b) > 0.15 && free(q, 0.05)) && (edge(p, b) < 1.4 || k > 24)) { objects.rake.push([p[0], p[1], yaw, Math.floor(hash(i, 7) * 4), i]); break; } }
});
// written small: corners by pack.js; things as steps from one to the next, x z in fifths of a metre, turn in 128ths, colour, the ring they stand in
const things = list => { list.sort((a, b) => a[0] - b[0]); let X = 0, Z = 0; return enc(list.flatMap(([x, z, yaw, col, ring]) => { const q = [Math.round(x / U), Math.round(z / U)], d = [q[0] - X, q[1] - Z, ((Math.round(yaw / Math.PI * 64) % 128) + 128) % 128, col, ring]; [X, Z] = q; return d; })); };
const out = { ...Object.fromEntries(Object.entries(kinds).map(([k, l]) => [k, l.map(packRing).join(',')])), greenTurn: enc(greenTurn), teeTurn: enc(teeTurn), ...Object.fromEntries(Object.entries(objects).map(([k, l]) => [k + 's', things(l)])) };
fs.writeFileSync(new URL('plan.js', HERE), `// Made by lay.mjs: do not edit. Outlines and things in the letters of pack.js.\nexport const plan = ${JSON.stringify(out)};\n`);
console.log('golf', JSON.stringify(Object.fromEntries(Object.entries(kinds).map(([k, l]) => [k, l.length]))), 'holes', holes.length, 'pins', pins.length, JSON.stringify(Object.fromEntries(Object.entries(objects).map(([k, l]) => [k, l.length]))), 'bytes', fs.statSync(new URL('plan.js', HERE)).size);

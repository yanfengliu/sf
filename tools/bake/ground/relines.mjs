// After amend.mjs has changed what some square metres of a sheet are, the lines have to follow: curbs along a roadway that is none, lot lines behind a sidewalk that is none, new edges along banks and cut-off ground.
//   relines(lines, { v, what, hand, W, H, x0, z0 }, bare)   -> { lines, kept, turned, gone, drawn, bridged }      Where a side street's mouth was closed, the curb runs on straight past it; v gets sidewalk behind that curb.
// lines: { k: LINE, p: [[x, z], …], back? } with the block on the right of the way. v: PLACE of every square metre now, what: before. bare(x, z): has the road there no curbs?
import { LINE, PLACE } from '../../../src/world/ground/facts.js';
import { dist, resample } from '../lib.mjs';

const { ROAD, WALK, LOT, ISLE, GREEN } = PLACE, STEP = 0.5, SHORT = 1.6; // metres: how often a line is asked, and the shortest piece worth a kind of its own

// What a line is between the classes on its right and on its left. [kind, does it run the other way?], or null: it divides nothing.
function kindOf(right, left, was) {
  const curb = was === LINE.CURB || was === LINE.ISLAND || was === LINE.GREEN || was === LINE.PARK;
  if (right === left) return null;
  if (left === ROAD) return right === WALK ? [LINE.CURB, 0] : right === ISLE ? [LINE.ISLAND, 0] : right === GREEN ? [LINE.GREEN, 0] : right === LOT ? [curb ? LINE.PARK : LINE.VERGE, 0] : null;
  if (right === ROAD) return left === WALK ? was === LINE.MOUTH ? [LINE.MOUTH, 0] : [LINE.CURB, 1] : left === LOT ? [curb ? LINE.PARK : LINE.VERGE, 1] : left === ISLE ? [LINE.ISLAND, 1] : left === GREEN ? [LINE.GREEN, 1] : null;
  if (right === LOT && left === WALK) return [LINE.LOT, 0];
  if (right === WALK && left === LOT) return [LINE.LOT, 1];
  return null;
}

export function relines(lines, { v, what, hand, W, H, x0, z0 }, bare = () => false) {
  const at = (m, x, z) => { const i = Math.floor(x - x0), k = Math.floor(z - z0); return i < 0 || k < 0 || i >= W || k >= H ? 255 : m[k * W + i]; }, near = new Uint8Array(W * H), out = [], say = { kept: 0, turned: 0, gone: 0, drawn: 0 };
  for (let o = 0; o < W * H; o++) if (v[o] !== what[o]) { const i = o % W, k = (o - i) / W; for (let b = Math.max(0, k - 2); b <= Math.min(H - 1, k + 2); b++) for (let a = Math.max(0, i - 2); a <= Math.min(W - 1, i + 2); a++) near[b * W + a] = 1; }
  // ---- the old lines, step by step
  for (const l of lines) {
    if (!l.p.some((q, i) => at(near, ...q) === 1 || i && touches(l.p[i - 1], q, near, at))) { out.push(l); say.kept++; continue; }
    const st = steps(l.p), lab = st.map(([x, z, dx, dz]) => {
      if (at(near, x, z) !== 1) return '='; let same = true; const side = s => { const n = new Map(); for (const r of [0.6, 1.1, 1.7]) { const X = x - dz * r * s, Z = z + dx * r * s, c = at(v, X, Z); if (c === 255) continue; if (c !== at(what, X, Z)) same = false; n.set(c, (n.get(c) ?? 0) + (r < 1 ? 1 : 1.01)); } return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 255; }, R = side(1), L = side(-1); // right of the direction (dx, dz) is (-dz, dx)
      if (same) return '='; const q = kindOf(R, L, l.k); return !q ? '-' : q[0] === l.k && !q[1] ? '=' : q[0] === LINE.CURB && bare(x, z) ? '-' : q[0] + (q[1] ? 'r' : 'f');
    });
    // Short pieces between two others go with them.
    for (let pass = 0; pass < 2; pass++) for (let a = 0; a < lab.length;) { let b = a; while (b < lab.length && lab[b] === lab[a]) b++; if ((b - a) * STEP < SHORT && (a || b < lab.length)) { const to = a ? lab[a - 1] : lab[b]; for (let i = a; i < b; i++) lab[i] = to; } a = b; }
    for (let a = 0; a < lab.length;) { let b = a; while (b < lab.length && lab[b] === lab[a]) b++; const len = (b - a) * STEP, p = piece(l.p, st[a][4], b < lab.length ? st[b][4] : Infinity); if (lab[a] === '-') say.gone += len; else if (p.length > 1) { if (lab[a] === '=') out.push({ ...l, p }); else { const r = lab[a].endsWith('r'); out.push({ k: parseInt(lab[a], 10), p: r ? p.reverse() : p }); say.turned += len; } } a = b; }
  }
  // ---- new edges: where roadway now meets ground that was roadway, or was no roadway, and no line runs yet
  const has = new Map(), key = (x, z) => Math.floor(x / 4) * 100003 + Math.floor(z / 4); for (const l of out) for (let i = 1; i < l.p.length; i++) { const n = Math.ceil(dist(l.p[i - 1], l.p[i]) / 0.5) || 1; for (let j = 0; j <= n; j++) { const x = l.p[i - 1][0] + (l.p[i][0] - l.p[i - 1][0]) * j / n, z = l.p[i - 1][1] + (l.p[i][1] - l.p[i - 1][1]) * j / n; (has.get(key(x, z)) ?? has.set(key(x, z), []).get(key(x, z))).push([x, z]); } }
  const lined = (x, z, r) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (const q of has.get((Math.floor(x / 4) + a) * 100003 + Math.floor(z / 4) + b) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < r) return true; return false; };
  const draw = (want, kind) => { for (const p of borders(v, W, H, want, o => v[o] === ROAD, x0, z0)) { const q = soft(p); let run = []; const flush = () => { let l = 0; for (let i = 1; i < run.length; i++) l += dist(run[i - 1], run[i]); if (l > 2.5) { out.push({ k: kind, p: run, fresh: true }); say.drawn += l; } run = []; }; for (const c of q) { if (at(near, ...c) !== 1 || lined(...c, 1.7)) flush(); else run.push(c); } flush(); } };
  draw(o => v[o] === LOT && !bare(x0 + o % W + 0.5, z0 + Math.floor(o / W) + 0.5), LINE.PARK); draw(o => v[o] === LOT && bare(x0 + o % W + 0.5, z0 + Math.floor(o / W) + 0.5), LINE.VERGE); draw(o => v[o] === WALK, LINE.CURB); draw(o => v[o] === ISLE, LINE.ISLAND);
  say.bridged = bridge(out, { v, at, hand, W, H, x0, z0 });
  return { lines: out, ...say };
}
// How much of a line belongs to a street corner at its beginning, and which way the line runs behind it. S: places every half metre, from the end inwards. -> [length to cut off, place there, direction towards the end], or null
export function corner(S) {
  const dir = i => { const a = S[Math.max(0, i - 2)], b = S[Math.min(S.length - 1, i + 2)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }, turn = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
  for (let i = 0; i + 8 < S.length && i <= 20; i++) { let calm = true; for (let j = i + 1; j <= i + 6 && calm; j++) if (turn(dir(j), dir(j + 2)) > 1 / 14) calm = false; if (!calm) continue; const a = S[i], b = S[Math.min(S.length - 1, i + 6)], l = dist(a, b) || 1; return [i * 0.5, a, [(a[0] - b[0]) / l, (a[1] - b[1]) / l]]; } return null;
}
// One even curve from the first such place to the second, or null where the two do not run towards each other.
export function curve(a, b) {
  const g = dist(a[1], b[1]), d = [(b[1][0] - a[1][0]) / g, (b[1][1] - a[1][1]) / g]; if (g < 3 || g > 48 || a[2][0] * d[0] + a[2][1] * d[1] < 0.85 || -(b[2][0] * d[0] + b[2][1] * d[1]) < 0.85) return null;
  const p = [], m = Math.max(2, Math.round(g / 1.5)); for (let i = 0; i <= m; i++) { const t = i / m, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2], k = g * 0.9; p.push([0, 1].map(c => h[0] * a[1][c] + h[1] * a[2][c] * k + h[2] * b[1][c] - h[3] * b[2][c] * k)); } return p;
}
// A mouth that was closed leaves the two corners of the side street and, between them, a border as ragged as the raster. The curb of the main street comes in at one end and goes on at the other: both corners go, and one even curve joins them.
function bridge(lines, { v, at, hand, W, H, x0, z0 }) {
  const length = p => { let l = 0; for (let i = 1; i < p.length; i++) l += dist(p[i - 1], p[i]); return l; }, curbs = lines.filter(l => l.k === LINE.CURB && !l.fresh && l.p.length > 1); let n = 0; const gone = new Set();
  const cut = (p, end) => { const q = end ? p.slice().reverse() : p, L = length(q), m = Math.min(16, L - 0.5); return m < 6 ? null : corner(resample(piece(q, 0, m + 0.01), 0.5)); };
  for (const f of lines.filter(l => l.fresh && (l.k === LINE.CURB || l.k === LINE.PARK || l.k === LINE.VERGE))) {
    if (length(f.p) > 45 || hand && f.p.filter(q => at(hand, ...q) === 1).length > 3) continue; const [s, e] = [f.p[0], f.p.at(-1)], pick = (q, end) => { let b = null, bd = 4; for (const l of curbs) if (!gone.has(l)) { const d = dist(end ? l.p.at(-1) : l.p[0], q); if (d < bd) { bd = d; b = l; } } return b; }, A = pick(s, true), B = pick(e, false); if (!A || !B || A === B && length(A.p) < 30) continue;
    const a = cut(A.p, true), b = cut(B.p, false), p = a && b && curve(a, b); if (!p) continue;
    if (f.p.some(q => { let best = 1e9; for (const c of p) best = Math.min(best, dist(c, q)); return best > 5; })) continue;
    // no roadway behind it, and none of the closed ground in front of it
    const put = (x, z, c, only) => { const i = Math.floor(x - x0), k = Math.floor(z - z0); if (i < 0 || k < 0 || i >= W || k >= H) return; const o = k * W + i; if (only(v[o])) v[o] = c; }; for (let i = 1; i < p.length; i++) { const [ux, uz] = [(p[i][0] - p[i - 1][0]), (p[i][1] - p[i - 1][1])], l = Math.hypot(ux, uz) || 1; for (let s = 0; s < l; s += 0.4) { const x = p[i - 1][0] + ux * s / l, z = p[i - 1][1] + uz * s / l; for (let r = 0.3; r < 4.4; r += 0.45) put(x - uz / l * r, z + ux / l * r, WALK, c => c === ROAD || r < 1.9 && c === LOT); for (let r = 0.3; r < 2.6; r += 0.45) put(x + uz / l * r, z - ux / l * r, ROAD, c => c === WALK || c === LOT); } }
    const La = length(A.p), Lb = length(B.p); if (A === B) A.p = piece(A.p, b[0], La - a[0]); else { A.p = piece(A.p, 0, La - a[0]); B.p = piece(B.p, b[0], Lb); } f.p = p; f.k = LINE.CURB; f.joins = true; gone.add(f); n++;
  }
  return n;
}
const touches = (a, b, near, at) => { const n = Math.ceil(dist(a, b)); for (let i = 1; i < n; i++) if (at(near, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) === 1) return true; return false; };
// Places along a line, STEP apart: [x, z, dx, dz, where the step begins].
export function steps(p) { const out = []; let at = 0, s = 0; for (let i = 1; i < p.length; i++) { const l = dist(p[i - 1], p[i]); if (l < 1e-6) continue; const dx = (p[i][0] - p[i - 1][0]) / l, dz = (p[i][1] - p[i - 1][1]) / l; for (; s < at + l; s += STEP) { const m = Math.min(l, s - at + STEP / 2); out.push([p[i - 1][0] + dx * m, p[i - 1][1] + dz * m, dx, dz, s]); } at += l; } return out; }
// The part of a line between two lengths.
export function piece(p, a, b) { const out = []; let at = 0; const put = q => { if (!out.length || dist(out.at(-1), q) > 0.02) out.push(q); }; for (let i = 1; i < p.length; i++) { const l = dist(p[i - 1], p[i]), u = q => [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * q, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * q]; if (l && at + l > a && at < b) { put(u(Math.max(0, (a - at) / l))); put(u(Math.min(1, (b - at) / l))); } at += l; } return out; }
// Borders between cells of one kind and cells of another, walked with the wanted kind on the right.
export function borders(v, W, H, want, other, x0, z0) {
  const next = new Map(), key = (a, b) => b * (W + 1) + a, add = (a, b) => { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); };
  for (let k = 1; k < H - 1; k++) for (let i = 1; i < W - 1; i++) { const o = k * W + i; if (!want(o)) continue; if (other(o - 1)) add(key(i, k + 1), key(i, k)); if (other(o + 1)) add(key(i + 1, k), key(i + 1, k + 1)); if (other(o - W)) add(key(i, k), key(i + 1, k)); if (other(o + W)) add(key(i + 1, k + 1), key(i, k + 1)); }
  const ends = new Set(); for (const l of next.values()) for (const e of l) ends.add(e); const out = [];
  for (const s of [...[...next.keys()].filter(q => !ends.has(q)), ...next.keys()]) while (next.get(s)?.length) { const p = [s]; let q = s; for (;;) { const l = next.get(q); if (!l?.length) break; q = l.pop(); p.push(q); if (q === s) break; } if (p.length > 3) out.push(p.map(n => [x0 + n % (W + 1), z0 + Math.floor(n / (W + 1))])); }
  return out;
}
// A border that goes in steps of a metre becomes a line one would lay a curb along: points every 1.5 metres, each the mean of what lies three metres to either side.
export function soft(p) {
  const loop = p.length > 8 && dist(p[0], p.at(-1)) < 0.05, mids = p.slice(1).map((q, i) => [(q[0] + p[i][0]) / 2, (q[1] + p[i][1]) / 2]), q = loop ? resample(mids, 0.75, true) : resample([p[0], ...mids, p.at(-1)], 0.75), n = q.length, out = []; if (n < 4) return p;
  for (let i = 0; i < n; i += 2) { let x = 0, z = 0, w = 0; const most = loop ? 5 : Math.min(5, i, n - 1 - i); for (let j = -most; j <= most; j++) { const g = Math.exp(-(j * j) / 9), c = q[loop ? (i + j + n) % n : i + j]; x += c[0] * g; z += c[1] * g; w += g; } out.push([x / w, z / w]); }
  if (loop) out.push(out[0]); else if (dist(out.at(-1), q[n - 1]) > 0.05) out.push(q[n - 1]); return out;
}

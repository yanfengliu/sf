// Shared dimensions, finishes and shape helpers for the cable car.
// Sizes come from a camera solve over ten photographs, tied to the published 27 ft 6 in length, 8 ft width and 1067 mm gauge.
import * as THREE from 'three';
export const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => (t = clamp(t), t * t * (3 - 2 * t));

export const D = {
  zF: -4.2, zR: 4.2, // bumper faces
  cabF: -0.80, cabR: 3.003, side: 1.14, // enclosed cabin
  winC: [2.462, 1.534, 0.606, -0.322], winPost: [1.998, 1.070, 0.142], // window centres and the posts between them
  sill: 1.574, panelTop: 2.502, belt: 0.98, ledge: 0.712, skirtT: 0.588, skirtB: 0.378,
  floor: 0.735, posts: [-1.693, -2.539, -3.394], postX: 1.05, poleX: 1.137, boardY: 0.383, boardX: 1.219,
  dashB: 0.737, dashT: 1.532, dashX: 1.026, seam: 0.309, bumperB: 0.555, bumperX: 1.207,
  plat: 0.63, poleZ: 3.96, rearPoleX: 0.983,
  truckF: -2.585, truckR: 1.16, axle: 0.73, wheelR: 0.29, rail: 0.5635,
};

// Finishes. Colours are measured from the photos relative to the white paint in the same light. The bodywork is brushed enamel,
// so it uses a satin finish; the kit's clear-coated car paint mirrors too much sky for it.
const enamel = (color, rough = 0.38) => ({ color, kind: 'PLAIN', rough });
// Dark enamel. Reflections come from an open sky with no houses or trees in it, which lays a grey veil over deep colours. Moving a share m of the colour
// into the tinted reflection weakens that veil and leaves the diffuse colour as measured.
const deep = (color, rough, m) => { const n = parseInt(color.slice(1), 16), up = v => { const s = v / 255, l = Math.min(1, (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) / (1 - m)); return Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055)); }; return { color: '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => up(v).toString(16).padStart(2, '0')).join(''), kind: 'PLAIN', rough, metal: m }; };
export const F = {
  maroon: deep('#450910', 0.44, 0.45), maroonDark: deep('#36070c', 0.5, 0.45), board: { color: '#45070c', kind: 'PLAIN', rough: 0.46, metal: 0.35 }, white: enamel('#dcd9cf', 0.42), blue: enamel('#83acbd', 0.4), blueLight: enamel('#93bccb', 0.42), strap: enamel('#7b939b', 0.5),
  tan: enamel('#b27018', 0.42), tanDark: enamel('#8c5714', 0.5), wood: { color: '#b06c1e', kind: 'WOOD', rough: 0.42 }, bench: { color: '#b87c2f', kind: 'WOOD', rough: 0.42 }, ceil: { color: '#b48046', kind: 'WOOD', rough: 0.5 }, ceilDark: { color: '#5a3a20', kind: 'PLAIN', rough: 0.8 }, rib: { color: '#a16c34', kind: 'WOOD', rough: 0.5 },
  canvas: { color: '#be8a43', kind: 'PLAIN', rough: 0.78 }, black: { color: '#161617', kind: 'PLAIN', rough: 0.5, metal: 0.6 }, iron: { color: '#171718', kind: 'PLAIN', rough: 0.46, metal: 0.6 }, dark: { color: '#181818', kind: 'PLAIN', rough: 0.9, metal: 0.5 }, grime: { color: '#29241f', kind: 'PLAIN', rough: 0.88, metal: 0.4 }, skirt: { color: '#2b2c2f', kind: 'PLAIN', rough: 0.56, metal: 0.3 }, beam: { color: '#1e1e1f', kind: 'PLAIN', rough: 0.6, metal: 0.55 },
  steel: { color: '#a9aaa8', kind: 'METAL', metal: 1, rough: 0.34 }, worn: { color: '#8f8a82', kind: 'METAL', metal: 1, rough: 0.42 }, brass: { color: '#b08d4a', kind: 'METAL', metal: 1, rough: 0.3 }, bronze: { color: '#77716a', kind: 'METAL', metal: 0.7, rough: 0.5 }, plate: { color: '#6b685e', kind: 'PLAIN', rough: 0.72 }, alu: { color: '#b9bcbc', kind: 'METAL', metal: 1, rough: 0.4 },
  rubber: { color: '#232324', kind: 'RUBBER' }, pine: { color: '#6f5337', kind: 'WOOD', rough: 0.85 }, nosing: { color: '#bda985', kind: 'WOOD', rough: 0.75 }, glass: { color: '#a9b2ac', kind: 'GLASS' }, frost: { color: '#564c3d', kind: 'PLAIN', rough: 0.5 }, darkGlass: { color: '#3a141a', kind: 'PLAIN', rough: 0.3, metal: 0.6 },
  leather: { color: '#4a2d1a', kind: 'PLAIN', rough: 0.6 }, inside: { color: '#966234', kind: 'INTERIOR', rough: 0.5, metal: 0.4 }, insideFloor: { color: '#4b4640', kind: 'INTERIOR', rough: 0.85, metal: 0.4 },
};

// The four faces of the car as flat drawings: u runs to the viewer's right, v is up, w is towards the viewer.
const ROT = { R: PI / 2, L: -PI / 2, F: PI, B: 0 }, TOU = { R: p => -p, L: p => p, F: p => -p, B: p => p };
export const face = (m, k, fn) => m.at({ r: [0, ROT[k], 0] }, () => fn(TOU[k])); // fn gets U(), which turns a world z (sides) or x (ends) into u

// Tumblehome: half width of the body side at a given height, traced from the window battens in the photo of car 23.
export const prof = y => { const d = Math.max(0, 1.57 - y / 0.98); return D.side - 0.0863 * d - 0.0755 * d * d; };

// Outline with a segmental arched head, counter-clockwise.
export function arch(u0, u1, y0, y1, rise, n = 12) { const c = (u0 + u1) / 2, w = Math.abs(u1 - u0) / 2, R = (w * w + rise * rise) / (2 * rise), cy = y1 + rise - R, a = Math.asin(w / R), p = [[c - w, y0], [c + w, y0]]; for (let i = 0; i <= n; i++) { const t = a - 2 * a * i / n; p.push([c + R * Math.sin(t), cy + R * Math.cos(t)]); } return p; }
export const rect = (u0, y0, u1, y1) => [[Math.min(u0, u1), y0], [Math.max(u0, u1), y0], [Math.max(u0, u1), y1], [Math.min(u0, u1), y1]];
// Rounded rectangle, r may be one radius or [bottom-left, bottom-right, top-right, top-left].
export function rrect(u0, y0, u1, y1, r, n = 4) { const q = typeof r === 'number' ? [r, r, r, r] : r, c = [[u0 + q[0], y0 + q[0], PI], [u1 - q[1], y0 + q[1], PI * 1.5], [u1 - q[2], y1 - q[2], 0], [u0 + q[3], y1 - q[3], PI / 2]], p = []; c.forEach(([x, y, a], k) => { if (q[k] <= 0) p.push([x, y]); else for (let i = 0; i <= n; i++) { const t = a + PI / 2 * i / n; p.push([x + Math.cos(t) * q[k], y + Math.sin(t) * q[k]]); } }); return p; }
export const ring = (r, n, cx = 0, cy = 0, a0 = 0) => Array.from({ length: n }, (_, i) => [cx + Math.cos(a0 + i / n * PI * 2) * r, cy + Math.sin(a0 + i / n * PI * 2) * r]);
// Doorway head: a basket arch, flat in the middle with rounded shoulders.
export function basket(w, y0, ys, yt, n = 10, k = 2.5) { const p = [[-w, y0], [w, y0]]; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2) * PI, c = Math.cos(t), s = Math.sin(t); p.push([w * Math.sign(c) * Math.abs(c) ** (2 / k), ys + (yt - ys) * s ** (2 / k)]); } return p; }

// Window glass goes to a mesher of its own, which saves sorting it out of the finished car.
export const glass = { m: null };
export const pane = (m, u0, u1, y0, y1, w) => { const g = glass.m; g.m = m.m; g.nm = m.nm; g.flip = m.flip; g.use(F.glass).quad([u0, y0, w], [u1, y0, w], [u1, y1, w], [u0, y1, w], [0, 0, 1]); };

// A flat panel between w0 and w1 with openings cut through it.
export const plate = (m, outline, w0, w1, holes = [], bevel = 0.004, opt = {}) => m.at({ p: [0, 0, w0] }, () => m.extrude(outline, w1 - w0, { bevel, holes, ...opt }));
// A moulding: profile of [w, y] points run along u.
export const mould = (m, u0, u1, profile, bevel = 0) => m.at({ p: [Math.min(u0, u1), 0, 0], r: [0, PI / 2, 0] }, () => m.extrude(profile.map(([w, y]) => [-w, y]), Math.abs(u1 - u0), { bevel, smooth: 0.9 }));
// A box given by its two corners.
export const slab = (m, [x0, y0, z0], [x1, y1, z1], bevel = 0.004) => m.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), { at: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], bevel });
// Painted line of constant width on a flat face at depth w.
export function ribbon(m, pts, wd, w, closed = false) {
  const n = pts.length, dir = i => { const a = pts[(i + n) % n], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, L = [], R = [];
  for (let i = 0; i < n; i++) { const p = closed || i > 0 ? dir(i - 1) : dir(0), q = closed || i < n - 1 ? dir(i) : p, nx = -(p[1] + q[1]), ny = p[0] + q[0], k = Math.min(2.5, 2 / Math.max(0.3, nx * nx + ny * ny)) * wd / 2; L.push([pts[i][0] + nx * k, pts[i][1] + ny * k, w]); R.push([pts[i][0] - nx * k, pts[i][1] - ny * k, w]); }
  for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; m.quad(R[i], R[j], L[j], L[i], [0, 0, 1]); } return m;
}
// Rectangle with indented round corners, as painted on the panels, counter-clockwise. a, b: size of the indent; c: the small step.
export function stepped(u0, y0, u1, y1, a, b, c, n = 4) {
  const p = [], corner = (x, y, sx, sy, flip) => { const q = [[x + sx * a, y], [x + sx * a, y + sy * c]]; for (let i = 1; i < n; i++) { const t = i / n * PI / 2; q.push([x + sx * (a - (a - c) * Math.sin(t)), y + sy * (b - (b - c) * Math.cos(t))]); } q.push([x + sx * c, y + sy * b], [x, y + sy * b]); p.push(...(flip ? q.reverse() : q)); };
  corner(u0, y0, 1, 1, true); corner(u1, y0, -1, 1, false); corner(u1, y1, -1, -1, true); corner(u0, y1, 1, -1, false); return p;
}
// Domed rivet or bolt head on a face, cheap enough to use by the hundred.
export function rivet(m, u, v, w, r = 0.007, h = 0.004, n = 6) { const c = m.vert([u, v, w + h], [0, 0, 1]), k = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, x = Math.cos(a), y = Math.sin(a); k.push(m.vert([u + x * r, v + y * r, w - 0.0005], [x, y, 0.7])); } for (let i = 0; i < n; i++) m.face(c, k[i], k[(i + 1) % n]); }
// Hexagonal nut with a flat top.
export const nut = (m, u, v, w, r = 0.014, h = 0.012) => m.at({ p: [u, v, w - 0.001] }, () => m.extrude(ring(r, 6), h, { bevel: 0.002, smooth: 0.1 }));

// Large flat panels cut around windows have long thin triangles, which would show in the baked light. Everything added by fn gets one smooth gradient from bottom to top instead.
export const even = (m, fn) => { const a = m.count; fn(); (m.even ??= []).push([a, m.count]); };
// Polyline with its corners rounded off, for bent rod.
export function bend(pts, r, n = 5) { const P = pts.map(p => new THREE.Vector3(...p)), o = [pts[0]]; for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1].clone().sub(P[i]), b = P[i + 1].clone().sub(P[i]), k = Math.min(r, a.length() * 0.48, b.length() * 0.48); a.setLength(k); b.setLength(k); for (let j = 0; j <= n; j++) { const t = j / n; o.push(P[i].clone().addScaledVector(a, (1 - t) ** 2).addScaledVector(b, t * t).toArray()); } } o.push(pts[pts.length - 1]); return o; }

// Flat convex polygon with decal coordinates taken from a bounding box [u0, v0, u1, v1]. w may be a depth or a function of u.
export function poly(m, pts, w, [x0, y0, x1, y1]) { const id = pts.map(p => m.vert([p[0], p[1], typeof w === 'function' ? w(p[0]) : w], [0, 0, 1], (p[0] - x0) / (x1 - x0), (p[1] - y0) / (y1 - y0))); for (let i = 1; i < id.length - 1; i++) m.face(id[0], id[i], id[i + 1]); return m; }
// Decal helper: the part of a decal between two fractions, so one drawing can cover several panels.
export const sub = (d, a, b, c = 0, e = 1) => ({ u0: lerp(d.u0, d.u1, a), u1: lerp(d.u0, d.u1, b), v0: lerp(d.v0, d.v1, c), v1: lerp(d.v0, d.v1, e), layer: d.layer });

// Main roof. Barrel vault with drooping ends; the skin, ceiling, eaves and everything standing on the roof read their height from here.
const RX = 1.19, R0 = 3.1, YC = 2.8525; export const barrel = x => YC - (R0 - Math.sqrt(R0 * R0 - x * x)), EAVE = barrel(RX), ROOF_X = RX;
export const eaveDrop = z => 0.03 * clamp((-z - 3) / 1.235) ** 2;
export function roofY(x, z) { const f = clamp((-z - 3) / 1.235), r = clamp((z - 3) / 1.18); return EAVE + (barrel(clamp(Math.abs(x), 0, RX)) - EAVE) * (1 - f ** 2.3) * (1 - 0.72 * r ** 2.3) - eaveDrop(z); }
export function roofX(z) { const s = z < -4 ? (-z - 4) / 0.235 : z > 3.5 ? (z - 3.5) / 0.68 : 0, k = z < 0 ? 3 : 3.2; return RX * Math.max(0, 1 - clamp(s) ** k) ** (1 / k); }
// Roof edge as seen from above, clockwise from the rear right corner so that a swept section has +x pointing outwards.
export function roofEdge(off = 0, dy = 0) {
  const p = [], add = (x, z) => { p.push([x, z]); }; const nf = 12, nr = 14;
  for (let i = 0; i <= nr; i++) { const t = i / nr * PI / 2; add(RX * Math.sin(t) ** (2 / 3.2), 3.5 + 0.68 * Math.cos(t) ** (2 / 3.2)); }
  for (const z of [2.2, 0.4, -1.4, -2.9, -3.2, -3.5, -3.8]) add(RX, z);
  for (let i = 0; i < nf; i++) { const t = i / nf * PI / 2; add(RX * Math.cos(t) ** (2 / 3), -4 - 0.235 * Math.sin(t) ** (2 / 3)); }
  const all = [...p, [0, -4.235], ...p.slice(1).reverse().map(([x, z]) => [-x, z])], n = all.length;
  return all.map(([x, z], i) => { const a = all[(i + n - 1) % n], b = all[(i + 1) % n], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; return [x - tz / l * off, roofY(x, z) + dy, z + tx / l * off]; });
}

// Grid over (x, z) with a height function, for the roof skin and other gently curved sheets. `colour(x, z)` may tint each vertex.
export function sheet(m, zs, nu, X, Y, { down = false, x0 = null, colour = null, uv = null } = {}) {
  const e = 0.004, id = []; for (const z of zs) { const row = [], a = x0 === null ? -X(z) : x0, b = X(z); for (let i = 0; i <= nu; i++) { const x = lerp(a, b, i / nu), gx = (Y(x + e, z) - Y(x - e, z)) / (2 * e), gz = (Y(x, z + e) - Y(x, z - e)) / (2 * e), s = down ? -1 : 1; if (colour) m.s.c = colour(x, z, m.s.c); const t = uv ? uv(x, z) : [i / nu, z]; row.push(m.vert([x, Y(x, z), z], [-gx * s, s, -gz * s], t[0], t[1])); } id.push(row); }
  const fwd = zs[1] > zs[0]; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nu; i++) { const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i], d = id[j + 1][i + 1]; if (fwd !== down) { m.face(a, c, d); m.face(a, d, b); } else { m.face(a, d, c); m.face(a, b, d); } } return m;
}
const HX = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const tone = (hex, k, to = '#6a5c48', t = 0) => { const a = HX(hex), b = HX(to); return [0, 1, 2].map(i => clamp(Math.round(lerp(a[i] * k, b[i], t)), 0, 255)).concat(0); };
const hash2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v); };
// Small repeatable noise for wear and board-to-board colour.
export const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const vary = (f, i, k = 0.12) => ({ ...f, color: [0, 1, 2].map(j => clamp(HX(f.color)[j] / 255 * (1 + (rnd(i) - 0.5) * 2 * k))) });

// Hand-painted lettering on glass: strokes cut as thin ribbons, so the pane stays clear between them. Letters sit on a 4 x 6 grid.
const O = '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0', P = '0,0 0,6 3,6 4,5 4,4 3,3 0,3', S = '4,5 3,6 1,6 0,5 0,4 1,3 3,3 4,2 4,1 3,0 1,0 0,1';
const GLYPH = { A: '0,0 2,6 4,0;.7,2 3.3,2', B: '0,0 0,6 3,6 4,5 4,4 3,3 0,3;3,3 4,2 4,1 3,0 0,0', C: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1', D: '0,0 0,6 3,6 4,5 4,1 3,0 0,0', E: '4,6 0,6 0,0 4,0;0,3 3,3', F: '4,6 0,6 0,0;0,3 3,3', G: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,3 2,3', H: '0,0 0,6;4,0 4,6;0,3 4,3', I: '2,0 2,6', K: '0,0 0,6;4,6 0,2;1.4,3.3 4,0', L: '0,6 0,0 4,0', M: '0,0 0,6 2,2 4,6 4,0', N: '0,0 0,6 4,0 4,6', O, P, R: P + ';2,3 4,0', S, T: '0,6 4,6;2,6 2,0', U: '0,6 0,1 1,0 3,0 4,1 4,6', V: '0,6 2,0 4,6', W: '0,6 1,0 2,4 3,0 4,6', Y: '0,6 2,3 4,6;2,3 2,0', 0: O, 8: '1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3 1,3 0,2 0,1 1,0 3,0 4,1 4,2 3,3', $: S + ';2,7 2,-1', '.': '1.6,.4 2.4,.4' };
export function lettering(m, text, x, y, w, h, z, bold = 0.15) { // fills the box w x h whose lower left corner is (x, y)
  const n = text.length, cw = w / (n * 5.6 - 1.6), ch = h / 6, t = h * bold / 2; [...text].forEach((c, i) => { if (GLYPH[c]) for (const line of GLYPH[c].split(';')) { const p = line.split(' ').map(q => { const [a, b] = q.split(',').map(Number); return [x + (i * 5.6 + a) * cw, y + b * ch]; }); for (let k = 0; k < p.length - 1; k++) { const [a, b] = [p[k], p[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l * t, dy = (b[1] - a[1]) / l * t, e = 0.45; m.quad([a[0] - dx * e + dy, a[1] - dy * e - dx, z], [b[0] + dx * e + dy, b[1] + dy * e - dx, z], [b[0] + dx * e - dy, b[1] + dy * e + dx, z], [a[0] - dx * e - dy, a[1] - dy * e + dx, z], [0, 0, 1]); } } }); return m;
}

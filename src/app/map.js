// North stays up. The map shares the game's X,Z coordinates and uses the
// walking mesh for doors and stairs, even when a room isn't drawn in 3D yet.
import { unpack } from '../world/pack.js';

export async function streetMap(bytes) {
  const [{ labels, data }] = await unpack(bytes);
  const { p, first, kind, road, area } = Object.fromEntries(Object.entries(data).map(([k, d]) => [k, d.array]));
  const bounds = new Int16Array(kind.length * 4);
  for (let i = 0; i < kind.length; i++) {
    const b = i * 4;
    bounds[b] = bounds[b + 2] = p[first[i] * 2];
    bounds[b + 1] = bounds[b + 3] = p[first[i] * 2 + 1];
    for (let j = first[i] + 1; j < first[i + 1]; j++) {
      const x = p[j * 2], z = p[j * 2 + 1];
      if (x < bounds[b]) bounds[b] = x;
      if (x > bounds[b + 2]) bounds[b + 2] = x;
      if (z < bounds[b + 1]) bounds[b + 1] = z;
      if (z > bounds[b + 3]) bounds[b + 3] = z;
    }
  }
  return { labels, p, first, kind, road, area, bounds };
}

export function district(city, x, z, detail = false) {
  if (!city) return '';
  const { bounds: b, labels, area, road, kind, first, p } = city;
  let d2 = 400 * 400, id = -1;
  for (let i = 0; i < kind.length; i++) {
    const k = i * 4;
    if (!area[i] || b[k] > x + 400 || b[k + 2] < x - 400 || b[k + 1] > z + 400 || b[k + 3] < z - 400) continue;
    for (let j = first[i] * 2; j + 2 < first[i + 1] * 2; j += 2) {
      const dx = p[j + 2] - p[j], dz = p[j + 3] - p[j + 1], u = Math.min(1, Math.max(0,
        ((x - p[j]) * dx + (z - p[j + 1]) * dz) / (dx * dx + dz * dz || 1)));
      const q = (x - p[j] - dx * u) ** 2 + (z - p[j + 1] - dz * u) ** 2;
      if (q < d2) { id = i; d2 = q; }
    }
  }
  if (id < 0) return '';
  return detail && d2 < 60 * 60 && road[id] ? labels[road[id]] : labels[area[id]];
}

const INK = '#142435', WATER = '#194866', LAND = '#324457', PARK = '#2a6859', STAIR = '#87cceb', EXIT = '#82f2bd';
const paint = [LAND, PARK, WATER, '#7b999f', '#7e96ab', '#9eb5c5', '#d9d9c7', '#e9c388'];
const width = [0, 0, 0, 2.4, 7, 9, 12, 11];
function path(c, p, start, end) {
  c.moveTo(p[start * 2], p[start * 2 + 1]);
  for (let i = start + 1; i < end; i++) c.lineTo(p[i * 2], p[i * 2 + 1]);
}

// Limit the density of place and street names at each scale. Labels are a
// separate pass so a nearby minor street cannot hide a main road.
function lettering(c, w, h, big, pad = 0, repeat = false, occupied = []) {
  const used = new Set();
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  return (name, x, y, a = 0, color = '#f2f5f6', strong = false) => {
    if (!name || !repeat && used.has(name) || x < 6 || x > w - 6 || y < 8 || y > h - 8) return;
    const size = big ? strong ? 13 : 12 : 10;
    c.font = (strong ? '700 ' : '600 ') + size + 'px "Segoe UI", sans-serif';
    const d = c.measureText(name).width / 2 + 3, l = size * .66 + 3;
    const tx = Math.abs(Math.cos(a)), ty = Math.abs(Math.sin(a)), r = d * tx + l * ty, b = l * tx + d * ty;
    if (x - r < pad || y - b < pad || x + r > w - pad || y + b > h - pad ||
        !repeat && pad && Math.abs(x - w / 2) < r + 11 && Math.abs(y - h / 2) < b + 11 ||
        occupied.some(o => Math.abs(x - o[0]) < r + o[2] && Math.abs(y - o[1]) < b + o[3])) return;
    occupied.push([x, y, r, b]);
    used.add(name);
    c.save(); c.translate(x, y); c.rotate(a);
    c.lineWidth = 3; c.strokeStyle = INK; c.strokeText(name, 0, 0);
    c.fillStyle = color; c.fillText(name, 0, 0); c.restore();
  };
}

export function drawCity(c, city, view, big) {
  const { w, h, x, z, scale: s } = view;
  c.fillStyle = WATER; c.fillRect(0, 0, w, h);
  const { p, first, kind, road, labels, bounds: b } = city;
  const u = w / 2 - x * s, v = h / 2 - z * s;
  const west = (-u - 6) / s, east = (w - u + 6) / s, north = (-v - 6) / s, south = (h - v + 6) / s;
  const lines = [], mark = lettering(c, w, h, big, view.pad);
  c.save(); c.translate(u, v); c.scale(s, s);
  c.lineCap = c.lineJoin = 'round';
  let layer = -1, n = 0;
  for (let i = 0; i < kind.length; i++) {
    const a = kind[i], k = 4 * i;
    if (b[k] > east || b[k + 2] < west || b[k + 1] > south || b[k + 3] < north) continue;
    if (a < 3) {
      c.fillStyle = paint[a]; c.beginPath(); path(c, p, first[i], first[i + 1]); c.closePath(); c.fill();
      if (a === 0) { c.lineWidth = 1 / s; c.strokeStyle = '#7999a8'; c.stroke(); }
      continue;
    }
    if (a === 3 && s < .35 || a === 4 && s < .023) continue;
    if (a !== layer || n >= 280) {
      if (layer >= 0) c.stroke();
      layer = a; n = 0; c.beginPath(); c.strokeStyle = paint[a];
      c.globalAlpha = a === 4 && s < .07 ? .52 : 1;
      c.lineWidth = Math.max(a < 5 ? .72 : a === 5 ? 1.12 : 1.85, width[a] * s) / s;
    }
    path(c, p, first[i], first[i + 1]); n++;
    if (s >= .23 && road[i]) {
      const a = first[i] * 2, b = first[i + 1] * 2 - 2;
      const d = Math.hypot(x - (p[a] + p[b]) / 2, z - (p[a + 1] + p[b + 1]) / 2);
      lines.push([i, d * s - 15 * kind[i]]);
    }
  }
  if (layer >= 0) c.stroke();
  c.restore();
  lines.sort((a, b) => a[1] - b[1]);
  for (const [k] of lines) {
    const a = 2 * first[k], b = 2 * first[k + 1] - 2;
    const dx = p[b] - p[a], dz = p[b + 1] - p[a + 1];
    if (dx * dx + dz * dz < 400) continue;
    const angle = Math.atan2(dx < 0 ? -dz : dz, Math.abs(dx));
    mark(labels[road[k]], u + (p[a] + dx / 2) * s, v + (p[a + 1] + dz / 2) * s, angle);
  }
  for (const [name, a, b] of AREAS) if (s < .23) mark(name, u + a * s, v + b * s, 0, '#f4f3e8', true);
}

// Label anchors are in the city's local metre grid.
const AREAS = [
  ['Golden Gate Park', -4890, 3580], ['Presidio', -3730, 220], ['Mission', 352, 4650],
  ['Russian Hill', 44, 160], ['SoMa', 1390, 2630], ['Sunset', -6340, 5900],
  ['Treasure Island', 4360, -2430], ['Alcatraz', -320, -2780], ['Twin Peaks', -2380, 5390],
  ['Richmond', -5100, 2460], ['Bayview', 2640, 7800], ['Excelsior', -1090, 9130],
  ['Lake Merced', -6100, 8860], ['Marina', -1360, 60], ['North Beach', 960, -85],
  ['Nob Hill', 460, 1062], ['Chinatown', 1130, 700], ['Downtown', 1400, 1570],
  ['Castro', -1410, 4430], ['Haight', -2510, 3740], ['Mission Bay', 2280, 3300],
  ['Potrero Hill', 2110, 4550], ['Noe Valley', -1100, 5790], ['Glen Park', -1190, 7010],
  ['Bernal Heights', 470, 6650], ['Pacific Heights', -1300, 1100], ['Civic Center', -30, 2470],
  ['Portola', 1070, 8250], ['McLaren Park', 490, 9122], ['Ingleside', -3470, 9370],
  ['West Portal', -3930, 7190], ['Japantown', -1300, 1850], ['Visitacion Valley', 990, 9740],
];

export function floorName(k) {
  return k < 0 ? 'Basement ' + Math.abs(k) : 'Floor ' + (k + 1);
}
const TYPES = { bath: 'Bathroom', wc: 'WC', bed: 'Bedroom', guest: 'Guest room', eat: 'Dining room',
  living: 'Living room', live: 'Living room', work: 'Study', stair: 'Stairs', entry: 'Entry', hall: 'Hall',
  kitchen: 'Kitchen', family: 'Family room', nook: 'Window nook', closet: 'Closet', laundry: 'Laundry', store: 'Storage', garage: 'Garage', shop: 'Shop' };
export function useOf(r) {
  const type = r.name ?? r.use;
  return TYPES[type] ?? type?.replace(/^./, c => c.toUpperCase()) ?? 'Room';
}

// Show the homes in the simulated building. Letters belong to the whole
// building, so a home served by a private stair keeps its letter upstairs.
function letter(i) {
  let s = '';
  for (let n = i + 1; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
  return s;
}

function contains(loops, x, z) {
  let inside = false;
  for (const ring of loops) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [u, v] = ring[j];
    if ((b > z) !== (v > z) && x < a + (z - b) * (u - a) / (v - b)) inside = !inside;
  }
  return inside;
}

export function unitAt(plan, x, z) {
  for (const r of plan.rooms) if (r.residential && contains(r.loops, x, z)) return r.home;
  return null;
}

function unitsOf(h, rooms) {
  const ids = new Set();
  for (const r of h.rooms.values()) if (r.residential) ids.add(r.home);
  if (ids.size <= 1) return null;
  const labels = new Map([...ids].sort((a, b) => a - b).map((id, i) => [id, 'Apt ' + letter(i)]));
  const units = new Map();
  for (const r of rooms) if (r.residential) {
    let u = units.get(r.home);
    if (!u) {
      u = { label: labels.get(r.home), rooms: [], area: 0, beds: 0, baths: 0, wcs: 0, studio: false };
      units.set(r.home, u);
    }
    u.rooms.push(r);
    const [x, z] = center(r.loops), [l, t, a, b] = box(r.loops);
    const area = (a - l) * (b - t);
    if (area > u.area && contains(r.loops, x, z)) { u.area = area; u.at = [x, z]; }
  }
  // Count all floors of a home, even when the map shows only the landing.
  for (const r of h.rooms.values()) if (r.residential) {
    const u = units.get(r.home);
    if (!u) continue;
    if (r.name === 'bed') u.beds++;
    if (r.name === 'bath') u.baths++;
    if (r.name === 'wc') u.wcs++;
    if (r.name === 'studio') u.studio = true;
  }
  for (const u of units.values()) {
    const at = center(u.rooms.flatMap(r => r.loops));
    if (u.rooms.some(r => contains(r.loops, ...at))) u.at = at;
  }
  return units.size ? units : null;
}

export function floorPlan(h, k) {
  const rooms = [], gates = [], doors = [], stairs = [];
  for (const r of h.rooms.values()) if (r.k === k && r.loops?.length) {
    rooms.push(r);
    if (r.use === 'stair') stairs.push(center(r.loops));
  }
  const w = h.ways, units = unitsOf(h, rooms);
  if (w) {
    for (const g of w.gates) if (h.rooms.get(g.room)?.k === k) gates.push(w.toWorld(...g.at));
    for (const d of w.doors) if (h.rooms.get(d.a)?.k === k || h.rooms.get(d.b)?.k === k) {
      const a = d.n[1] * d.w / 2, b = -d.n[0] * d.w / 2;
      const span = [w.toWorld(d.at[0] - a, d.at[1] - b), w.toWorld(d.at[0] + a, d.at[1] + b)];
      if (units) {
        const from = h.rooms.get(d.a), to = h.rooms.get(d.b);
        if (from?.residential && from.home === to?.home) span.home = from.home;
        // A storage annex can also have a front door into a home.
        // Only the door from the home onto a shared landing is an entry.
        if (d.kind === 'front' && from?.residential && to?.shared) span.entry = true;
      }
      doors.push(span);
    }
  }
  // A sloping site can put the entire home one level below the building
  // datum. Its only floor has a street door and no storey above it.
  const only = k < 0 && gates.length && rooms.length === h.rooms.size && rooms.some(r => r.residential);
  const plan = planOf({ floor: floorName(only ? 0 : k), rooms, gates, stairs, doors });
  if (plan) plan.units = units;
  return plan;
}
function box(loops) {
  let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
  for (const ring of loops) for (const [x, z] of ring) {
    l = Math.min(x, l); r = Math.max(x, r); t = Math.min(z, t); b = Math.max(z, b);
  }
  return [l, t, r, b];
}
function center(loops) {
  const [l, t, r, b] = box(loops);
  return [(l + r) / 2, (t + b) / 2];
}
export function planOf({ floor, loops, rooms, gates = [], stairs = [], doors = [] }) {
  rooms ??= [{ loops, use: 'hall' }];
  const [l, t, r, b] = box(rooms.flatMap(o => o.loops));
  if (!Number.isFinite(l + t + r + b)) return null;
  return { x: (l + r) / 2, z: (t + b) / 2, w: r - l, h: b - t, floor, rooms, doors, gates, stairs };
}

// Fit an upright label in the actual room, including concave walls and
// courtyards. Try the middle first, then the widest parts of each wing.
// This only runs when repainting an expanded plan, never on a walk tick.
function labelPoint(loops, scale, width) {
  const [l, t, r, b] = box(loops);
  const dx = (width / 2 + 1.5) / scale, dz = 7.5 / scale;
  if (r - l <= dx * 2 || b - t <= dz * 2) return;
  const mid = (l + r) / 2;
  const fits = (x, z) => {
    // Reject every edge touching the text rectangle. Horizontal, vertical
    // and edge-normal projections also catch thin notches between corners.
    for (const ring of loops) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, c] = ring[i], [u, v] = ring[j];
      if (Math.max(a, u) < x - dx || Math.min(a, u) > x + dx ||
          Math.max(c, v) < z - dz || Math.min(c, v) > z + dz) continue;
      if (Math.abs((v - c) * (x - a) - (u - a) * (z - c)) <=
          dx * Math.abs(v - c) + dz * Math.abs(u - a)) return false;
    }
    return true;
  };
  if (contains(loops, mid, (t + b) / 2) && fits(mid, (t + b) / 2)) return [mid, (t + b) / 2];
  const cuts = [];
  for (const f of [.5, .35, .65, .2, .8, .1, .9]) {
    const z = t + dz + (b - t - 2 * dz) * f;
    cuts.length = 0;
    for (const ring of loops) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, c] = ring[i], [u, v] = ring[j];
      if ((c > z) !== (v > z)) cuts.push(a + (z - c) * (u - a) / (v - c));
    }
    cuts.sort((a, b) => a - b);
    let best, widest = 2 * dx;
    for (let i = 1; i < cuts.length; i += 2) {
      const x = (cuts[i - 1] + cuts[i]) / 2, span = cuts[i] - cuts[i - 1];
      if (span > widest && fits(x, z)) { best = x; widest = span; }
    }
    if (best != null) return [best, z];
  }
}

// Small rooms seldom fit a whole label. Keep a recognizable fixture
// visible until the plan is zoomed enough to print the name.
const symbols = {
  bath: 'M-7 -1H7L6 3Q5 4 4 4H-4Q-5 4 -6 3ZM-6 -1V-5Q-5 -7 -3 -5V-4M-4 4V6M4 4V6',
  closet: 'M-2 -4A2 2 0 1 1 1 -2L0 -1V0M-7 4L0 0L7 4Z',
  store: 'M-6 -2V6H6V-2M-7 -5H7V-2H-7ZM-1 1H1',
  pantry: 'M-6 -6H6V6H-6ZM-6 0H6M-3 0V-3M1 6V3M3 0V-4',
  nook: 'M-6 -5V2H6V-5M-5 2V5M5 2V5M-6 -1H6',
  laundry: 'M-5 -6H5V6H-5ZM-5 -3H5M-3 -4.5H-2M3 1.4A3 3 0 1 1 -3 1.4A3 3 0 1 1 3 1.4Z',
  kitchen: 'M-5 -6H5V6H-5ZM-5 1H5M-2 -3H-1M1 -3H2M-2 3H2',
  bed: 'M-7 -5V6M7 0V6M-7 3H7V-1H-2V3M-6 -2H-4',
  dining: 'M-5 -6V-1H-1V-6M-3 -6V6M4 6V-6Q1 -4 2 1H4',
  study: 'M0 -3Q-4 -6 -7 -4V5Q-4 3 0 6Q4 3 7 5V-4Q4 -6 0 -3V6',
  guest: 'M-7 -5V6M7 0V6M-7 3H7V-1H-2V3M-6 -2H-4',
  living: 'M-6 -2V-5H6V-2M-7 4V-2H-4V1H4V-2H7V4ZM-5 4V6M5 4V6',
};
const shapes = new Map();
function symbol(c, name, x, y) {
  if (!shapes.has(name)) shapes.set(name, new Path2D(symbols[name]));
  c.save(); c.translate(x, y);
  c.lineWidth = 1.5; c.lineCap = 'round'; c.strokeStyle = '#d1f4eb';
  c.stroke(shapes.get(name)); c.restore();
}

export function drawFloor(c, plan, view, big, current, inspect = null) {
  const { w, h, x, z, scale: s } = view, u = w / 2 - x * s, v = h / 2 - z * s;
  c.fillStyle = INK; c.fillRect(0, 0, w, h);
  const X = a => a * s + u, Y = b => b * s + v;
  const line = ([x, z], [a, b]) => { c.moveTo(X(x), Y(z)); c.lineTo(X(a), Y(b)); };
  const walls = r => {
    c.beginPath();
    for (const ring of r.loops) {
      c.moveTo(X(ring[0][0]), Y(ring[0][1]));
      for (let i = 1; i < ring.length; i++) c.lineTo(X(ring[i][0]), Y(ring[i][1]));
      c.closePath();
    }
  };
  const { units } = plan, active = inspect ?? current?.home;
  const other = r => units && r.residential && r.home !== active;
  const stroke = big ? 2 : 1.15;
  c.lineJoin = 'round';
  const occupied = view.avoid?.slice() ?? [];
  const labels = [], icons = [], mark = lettering(c, w, h, big, 0, true, occupied);
  // Join neighboring rooms into an apartment silhouette. Only the
  // apartment being inspected needs its interior walls and doors.
  if (units) for (const [id, home] of units) if (id !== active) {
    c.lineWidth = stroke * 3; c.strokeStyle = '#9eb1c2';
    for (const r of home.rooms) { walls(r); c.stroke(); }
    c.lineWidth = stroke * 1.6;
    c.fillStyle = c.strokeStyle = id === current?.home ? '#595443' : id % 2 ? '#3d455f' : '#314b63';
    for (const r of home.rooms) { walls(r); c.fill('evenodd'); c.stroke(); }
  }
  c.lineWidth = stroke;
  c.strokeStyle = '#dce5eb';
  for (const r of plan.rooms) {
    if (other(r)) continue;
    walls(r);
    c.fillStyle = r === current ? '#866036' : r.use === 'stair' ? '#265473' :
      units && r.residential ? '#285859' : units && r.shared ? '#516479' : '#35485a';
    c.fill('evenodd'); c.stroke();
    if (!big || r.use === 'stair' || r === current) continue;
    c.font = '600 12px "Segoe UI", sans-serif';
    let name = useOf(r), at = labelPoint(r.loops, s, c.measureText(name).width);
    if (!at) {
      name = ({ bath: 'Bath', bed: 'Bed', living: 'Living', family: 'Den', nook: 'Nook', guest: 'Guest' })[r.name];
      if (name) at = labelPoint(r.loops, s, c.measureText(name).width);
    }
    if (at) labels.push([name, X(at[0]), Y(at[1])]);
    else if (symbols[r.name]) {
      const icon = labelPoint(r.loops, s, 14);
      if (icon) icons.push([r.name, X(icon[0]), Y(icon[1])]);
    }
  }
  c.beginPath();
  for (const d of plan.doors) if (d.home == null || d.home === active) line(...d);
  c.strokeStyle = '#435e71'; c.lineWidth = big ? 5 : 2; c.stroke();
  c.strokeStyle = '#f3cf92'; c.lineWidth = big ? 1.25 : .8; c.stroke();
  if (units) {
    for (const d of plan.doors) if (d.entry) {
      const x = X((d[0][0] + d[1][0]) / 2), y = Y((d[0][1] + d[1][1]) / 2);
      c.beginPath(); c.arc(x, y, big ? 3.5 : 2, 0, 2 * Math.PI);
      c.fillStyle = '#ffbf5f'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
    }
    if (big) for (const [id, home] of units) if (id !== active && home.at) {
      mark(home.label, X(home.at[0]), Y(home.at[1]), 0, '#dbe6f2', true);
    }
  }
  for (const [a, b] of plan.stairs) {
    const x = X(a), y = Y(b);
    c.strokeStyle = STAIR; c.lineWidth = 2; c.beginPath();
    c.moveTo(x - 6, y + 4);
    for (let i = 0; i < 3; i++) { c.lineTo(x + (i - 1) * 4, y + 4 - i * 3); c.lineTo(x + (i - 1) * 4, y + 1 - i * 3); }
    c.lineTo(x + 7, y - 5); c.stroke();
    if (big) mark('Stairs', x, y + 16, 0, STAIR, true);
  }
  for (const [a, b] of plan.gates) {
    const x = X(a), y = Y(b);
    c.beginPath(); c.arc(x, y, big ? 5 : 3, 0, Math.PI * 2);
    c.fillStyle = EXIT; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke();
    if (big) mark('Exit', x, y > h / 2 ? y - 15 : y + 15, 0, EXIT, true);
  }
  for (const [name, x, y] of icons) {
    if (x < 8 || y < 8 || x > w - 8 || y > h - 8 ||
        occupied.some(o => Math.abs(x - o[0]) < 8 + o[2] && Math.abs(y - o[1]) < 8 + o[3])) continue;
    symbol(c, name, x, y);
    occupied.push([x, y, 8, 8]);
  }
  for (const q of labels) mark(...q);
}

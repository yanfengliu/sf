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
function lettering(c, w, h, big, pad = 0, repeat = false) {
  const occupied = [], used = new Set();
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
  kitchen: 'Kitchen', closet: 'Closet', laundry: 'Laundry', store: 'Storage', garage: 'Garage', shop: 'Shop' };
export function useOf(r) {
  const type = r.name ?? r.use;
  return TYPES[type] ?? type?.replace(/^./, c => c.toUpperCase()) ?? 'Room';
}

export function floorPlan(h, k) {
  const rooms = [], gates = [], doors = [], stairs = [];
  for (const r of h.rooms.values()) if (r.k === k && r.loops?.length) {
    rooms.push(r);
    if (r.use === 'stair') stairs.push(center(r.loops));
  }
  const w = h.ways;
  if (w) {
    for (const g of w.gates) if (h.rooms.get(g.room)?.k === k) gates.push(w.toWorld(...g.at));
    for (const d of w.doors) if (h.rooms.get(d.a)?.k === k || h.rooms.get(d.b)?.k === k) {
      const a = d.n[1] * d.w / 2, b = -d.n[0] * d.w / 2;
      doors.push([w.toWorld(d.at[0] - a, d.at[1] - b), w.toWorld(d.at[0] + a, d.at[1] + b)]);
    }
  }
  return planOf({ floor: floorName(k), rooms, gates, stairs, doors });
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

export function drawFloor(c, plan, view, big, current) {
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
  c.lineJoin = 'round'; c.lineWidth = big ? 2.2 : 1.4;
  c.strokeStyle = '#d1dce1';
  const labels = [];
  for (const r of plan.rooms) {
    walls(r);
    c.fillStyle = r === current ? '#7a5c33' : r.use === 'stair' ? '#265473' : '#35485a';
    c.fill('evenodd'); c.stroke();
    if (!big || r.use === 'stair' || r === current) continue;
    const [a, b] = center(r.loops), name = useOf(r);
    const x = X(a), y = Y(b), d = name.length * 3.1;
    if (c.isPointInPath(x * view.dpr, y * view.dpr, 'evenodd') &&
        c.isPointInPath((x - d) * view.dpr, y * view.dpr, 'evenodd') &&
        c.isPointInPath((x + d) * view.dpr, y * view.dpr, 'evenodd')) labels.push([name, x, y]);
  }
  c.beginPath();
  for (const d of plan.doors) line(...d);
  c.strokeStyle = '#435e71'; c.lineWidth = big ? 6 : 4; c.stroke();
  c.strokeStyle = '#e5b366'; c.lineWidth = 1.3; c.stroke();
  const mark = lettering(c, w, h, big, 0, true);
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
  for (const q of labels) mark(...q);
}

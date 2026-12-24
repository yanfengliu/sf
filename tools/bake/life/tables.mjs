// Seats of the places where people eat and drink.
//   tables(places, kitchens, log)      sets seats and size of every restaurant, café, bar … whose number of seats nobody wrote down
// The health department puts restaurants into three classes by floor area (under 93 m², 93 to 186 m², over 186 m²); a permit is found by its name within 110 m of the place.
// Seats from floor area: about half to six tenths of it is for guests, 1.5 to 1.9 m² for each. A restaurant drawn as a building of its own gets its seats from its area.
import { roll } from '../../../src/life/rand.js'; import { KINDS } from '../../../src/life/kinds.js'; import { plain } from './customs.mjs';
const SEATS = { restaurant: [24, 48, 112], breakfast: [26, 48, 92], grill: [14, 32, 64], cafe: [14, 30, 54], bar: [30, 52, 105], bakery: [6, 14, 26], icecream: [6, 14, 28], deli: [4, 10, 16] }, CLASS = { 'under 93 m²': 0, '93 to 186 m²': 1, 'over 186 m²': 2 };
const EMPTY = new Set('the and of a san francisco sf restaurant cafe bar grill kitchen inc llc co corp company at pier 39 wharf fishermans'.split(' ')), words = s => { const l = plain(s.replace(/&/g, ' ')).split(' ').filter(Boolean), o = l.filter(w => !EMPTY.has(w)); return o.length ? o : l; };
// How much two names say the same, 0 to 1.
export function like(a, b) { const x = words(a), y = words(b), s = new Set(y); let n = 0; for (const w of x) if (s.has(w)) n++; else if (w.length > 4 && y.some(v => v.length > 4 && (v.startsWith(w) || w.startsWith(v)))) n += 0.8; return n / Math.max(1, Math.min(x.length, y.length)) * (n / Math.max(x.length, y.length) > 0.3 ? 1 : 0.6); }
export function tables(places, kitchens, log = () => {}) {
  const C = 110, grid = new Map(), count = [0, 0, 0], sum = {}; let own = 0, open = 0; for (const q of kitchens) { if (!q.name || !Number.isFinite(q.x)) continue; const k = Math.floor(q.x / C) * 4096 + Math.floor(q.z / C), l = grid.get(k); if (l) l.push(q); else grid.set(k, [q]); }
  for (const p of places) {
    const T = SEATS[p.kind]; if (!T || p.seats || p.fixed) continue; const u = roll(1, 'tables', p.id); let best = null, top = 0.55;
    if (p.name) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get((Math.floor(p.x / C) + i) * 4096 + Math.floor(p.z / C) + j) ?? []) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > C) continue; const v = like(p.name, q.name) - d / 600; if (v > top || v === top && q.seen > best?.seen) { top = v; best = q; } }
    const c = CLASS[best?.size]; let n; if (p.area > 140 && /restaurant|breakfast|grill/.test(p.kind)) { n = Math.min(420, p.area * 0.55 / 1.75); own++; } else if (c === undefined) { n = T[u < 0.25 ? 0 : u < 0.72 ? 1 : 2] * (0.8 + 0.4 * roll(1, 'tables too', p.id)); open++; } else { n = T[c] * (c === 2 ? Math.exp((u - 0.5) * 1.15) : 0.72 + 0.56 * u); count[c]++; }
    p.seats = Math.max(3, Math.round(n)); p.size = Math.round(Math.max(0.3, (p.seats / KINDS[p.kind].seats) ** 0.85) * 100) / 100; (sum[p.kind] ??= [0, 0])[0]++; sum[p.kind][1] += p.seats;
  }
  log(`seats: by permit ${count[0]} small, ${count[1]} middling, ${count[2]} large; by own building ${own}, by dice ${open}; ` + Object.entries(sum).map(([k, [n, s]]) => `${k} ${n} with ${Math.round(s / n)} each`).join(', '));
}

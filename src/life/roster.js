// Who has to be where when: the week's shifts of a place, spread over so many people that nobody works more than five days.
//   roster(place, seed) → [{ role, days: [[start, end] or null, ... Monday to Sunday], part }]      minutes after midnight, past 1440 for the night
// place: { id, kind, hours, size }. Pure: the bake that hires people and the simulation that waits for them get the same week.
import { KINDS } from './kinds.js'; import { week, always } from './hours.js'; import { roll } from './rand.js';
const LONG = 8.5 * 60;
// Around the clock there are three shifts; some trades keep hours of their own.
const ROUND = { day: [420, 930], late: [900, 1410], night: [1380, 1890] }, OWN = { housekeeper: { day: [510, 1020], late: [960, 1410] }, laundry: { day: [450, 960], late: [840, 1320] }, cook: { day: [330, 840], late: [840, 1350] }, server: { day: [360, 870], late: [870, 1380] }, innkeeper: { day: [510, 1050], late: [780, 1290] }, porter: { day: [420, 930], late: [840, 1350] }, valet: { day: [420, 930], late: [900, 1410] }, secretary: { day: [480, 1010] }, janitor: { day: [360, 870], late: [840, 1350] }, nurse: { day: [420, 1170], night: [1140, 1890] }, doctor: { day: [420, 1140], night: [1140, 1890] } };
const NIGHT = { desk: 0.4, guard: 1, nurse: 0.8, aide: 0.5, doctor: 0.35, valet: 0.3, porter: 0.25, janitor: 0.3, attendant: 1 };
// Shifts of one weekday: [role, start, end, people, name of the shift]
function shifts(p, k, wd, whole) {
  const spans = week(p.hours)[wd]; if (!spans.length) return []; const out = [], round = always(p.hours) && spans[0][0] === 0 && spans[0][1] >= 1440, S = k.serve;
  for (const [role, first, second, lead = 0, tail = 0] of k.staff) {
    let a = whole(role, 0, first), b = whole(role, 1, second);
    if (round) { const t = OWN[role] ?? ROUND; if (role === S.who || role === 'attendant') { a = Math.max(a, 1); b = Math.max(b, t.late ? 1 : 0); } if (a && t.day) out.push([role, ...t.day, a, 0]); if (b && t.late) out.push([role, ...t.late, b, 1]); let n = NIGHT[role] ? whole(role, 2, Math.max(first, second) * NIGHT[role]) : 0; if (role === S.who) n = Math.max(n, 1); if (n) out.push([role, ...(t.night ?? ROUND.night), n, 2]); continue; }
    if (role === S.who || k.staff.length === 1) { if (first > 0) a = Math.max(a, 1); if (second > 0) b = Math.max(b, 1); }
    const one = Math.max(a, b), open = spans[0][0], close = spans[spans.length - 1][1]; if (!one) continue;
    let from = open - lead, to = close + tail; if (close - open > 20 * 60) { from = open; to = close; }
    // A break of hours in the middle (lunch and dinner): two teams when the day is long.
    if (to - from <= 9.75 * 60) { const base = Math.min(a, b), mid = (open + close) / 2; if (base) out.push([role, from, to, base, 0]); if (b > a) out.push([role, Math.max(from, Math.round((mid - 60) / 15) * 15), to, b - a, 1]); if (a > b) out.push([role, from, Math.min(to, Math.round((mid + 60) / 15) * 15), a - b, 1]); }
    else { if (a) out.push([role, from, from + LONG, a, 0]); if (b) out.push([role, to - LONG, to, b, 1]); if (to - from > 2 * LONG - 15) { const m = Math.round((from + to) / 2 / 15) * 15; out.push([role, m - LONG / 2, m + LONG / 2, Math.max(1, Math.round((a + b) * 0.35)), 2]); } if (!a) out.push([role, from, to - LONG + 30, 1, 0]); else if (!b) out.push([role, from + LONG - 30, to, 1, 1]); }
  }
  return out;
}
// Roles without which the door stays shut: who serves, and what the kind says besides.
export const must = kind => { const k = KINDS[kind]; return new Set([k.serve.who ?? k.staff[0]?.[0], ...(k.must ?? [])]); };
export function roster(p, seed = 1) {
  const k = KINDS[p.kind]; if (!k.staff.length) return []; const size = Math.round((p.size ?? 1) * 100) / 100, need = must(p.kind), whole = (role, half, n) => { const v = n * size; return Math.floor(v + roll(seed, 'staff ' + role, p.id, half)); };
  const q15 = m => Math.round(m / 15) * 15, core = new Map(), rest = new Map(), put = (map, role, name, wd, from, to, n) => { let l = map.get(role); if (!l) map.set(role, l = []); let s = l.find(s => s.name === name); if (!s) l.push(s = { name, left: new Array(7).fill(0), at: new Array(7).fill(null) }); s.left[wd] += n; s.at[wd] = [q15(from), q15(to)]; };
  for (let wd = 0; wd < 7; wd++) for (const [role, from, to, n, name] of shifts(p, k, wd, whole)) { const c = need.has(role) ? 1 : 0; if (c) put(core, role, name, wd, from, to, 1); if (n > c) put(rest, role, name, wd, from, to, n - c); }
  // First the few who keep the place open every hour, then the others.
  const out = []; for (const [map, first] of [[core, true], [rest, false]]) for (const [role, slots] of map) {
    let from = Math.floor(roll(seed, 'days off', p.id, out.length) * 7); const sum = s => s.left.reduce((x, y) => x + y, 0);
    // Each person takes the five days with the most left to do in one shift, two days off in a row where that works; what remains at the end goes together into part-time weeks. Where the days are short one person works six of them.
    for (;;) {
      const s = slots.reduce((x, y) => sum(y) > sum(x) ? y : x); if (!sum(s)) break; const days = new Array(7).fill(null); let n = 0; const take = (s, d) => { days[d] = s.at[d]; s.left[d]--; n++; }, open = s.left.filter(v => v > 0).length;
      if (open <= 5 || open === 6 && sum(s) === 6 && s.at.reduce((x, y) => x + (y ? y[1] - y[0] - 30 : 0), 0) <= 41 * 60) { for (let d = 0; d < 7; d++) if (s.left[d] > 0) take(s, d); } else { let best = 0, low = Infinity; for (let i = 0; i < 7; i++) { const d = (from + i) % 7, v = s.left[d] + s.left[(d + 1) % 7]; if (v < low) { low = v; best = d; } } for (let d = 0; d < 7; d++) if (d !== best && d !== (best + 1) % 7 && s.left[d] > 0) take(s, d); from = (best + 2) % 7; }
      for (const o of slots) if (o !== s && n < 4 && sum(o) < 5) for (let d = 0; d < 7 && n < 5; d++) { if (days[d] || o.left[d] < 1) continue; const before = days[(d + 6) % 7], after = days[(d + 1) % 7]; if (before && o.at[d][0] + 1440 - before[1] < 600 || after && after[0] + 1440 - o.at[d][1] < 600) continue; take(o, d); } // ten hours of rest between two shifts
      out.push({ role, days, part: n < 4, core: first });
    }
  }
  return out;
}
export const hoursAWeek = r => r.days.reduce((s, d) => s + (d ? (d[1] - d[0]) / 60 - 0.5 : 0), 0);

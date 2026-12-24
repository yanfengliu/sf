// What lies on the shelves, in the kitchens and in the cellars, good by good, counted in cents of what the place paid for it. A day begins with what the last deliveries left; sales take from it, drivers and bakers add to it, and what does not keep is thrown away at night.
//   const s = new Stock(life, day)      of(q) → the shelves of a place (q as in sim.js pl()), or null where nothing can run out
//   order(q, p, k, cents, t) → { good, gone } or null when nothing is left; gone: the good that was wanted first and had run out, else -1
//   bring(q, good) → cents the place owes for a delivery      close() → end of the day      check() → goods that do not add up: [place, good, cents]
//   For every good of every place: at the start + came = sold + used + thrown away + still there.
import { GOODS, SUPPLY, perWeek } from './rounds.js'; import { dateOf, ofMin } from './calendar.js'; import { roll, pick } from './rand.js';
const H = 3600;
export const WARES = [...GOODS, 'baked goods'], BAKED = GOODS.length;
// What a place of a kind sells on a usual day at size 1, in dollars (an assumption; W.usual, written by tools/life/usual.mjs from simulated days, knows better), and which part of a price the goods cost it.
export const USUAL = { restaurant: 3100, breakfast: 2300, grill: 1900, cafe: 1500, bar: 2100, club: 5000, icecream: 1200, bakery: 1900, deli: 1700, grocery: 46000, corner: 1700, greens: 4200, butchery: 3000, liquor: 1900, pharmacy: 9000, hotel: 30000, motel: 6000, hostel: 4000, flowers: 1000, gifts: 1700, clothes: 2600, things: 1700, sweets: 1300, jewels: 2000, hospital: 90000, carehome: 9000, museum: 9000 }, COST = { meal: 0.31, coffee: 0.28, drink: 0.24, bread: 0.3, food: 0.69, fresh: 0.62, clothes: 0.5, things: 0.55, souvenir: 0.47, sweets: 0.45, ice: 0.28, care: 0.7, drinks: 0.72, show: 0.12, bed: 0.03, health: 0.12 };
const OWN = { corner: 0.63, liquor: 0.68 }; export const costShare = q => OWN[q.kind] ?? COST[q.k.sells] ?? 0;
// Which goods make up what a kind of place sells, in percent of their cost.
const MIX = Object.fromEntries(Object.entries({
  restaurant: 'fish and meat 38, produce 22, dry goods 18, wine and spirits 15, drinks 7', breakfast: 'milk and eggs 36, dry goods 30, produce 22, bread 12', grill: 'fish and meat 38, produce 20, bread 16, dry goods 14, drinks 12', cafe: 'pastries 36, coffee 30, milk and eggs 22, dry goods 12', bar: 'wine and spirits 55, beer 45', club: 'wine and spirits 60, beer 40', icecream: 'milk and eggs 70, dry goods 30', bakery: 'baked goods 100', deli: 'fish and meat 55, drinks 27, bread 18',
  grocery: 'groceries 36, produce 18, fish and meat 15, milk and eggs 12, drinks 7, bread 6, beer 6', corner: 'drinks 28, snacks 26, beer 22, groceries 14, milk and eggs 10', greens: 'produce 100', butchery: 'fish and meat 100', liquor: 'wine and spirits 58, beer 34, snacks 8', pharmacy: 'medicines 52, groceries 36, drinks 12', flowers: 'flowers 100', gifts: 'new stock 100', clothes: 'new stock 100', things: 'new stock 100', sweets: 'new stock 100', jewels: 'new stock 100',
}).map(([k, s]) => [k, s.split(', ').map(q => { const [, n, v] = /^(.+) (\d+)$/.exec(q); return [WARES.indexOf(n), v / 100]; })]));
// For how many days a good still lasts when the next delivery is due. 0: fresh every morning, gone at night.
const KEEP = WARES.map(n => ({ bread: 0, pastries: 0, 'baked goods': 0, produce: 1, 'fish and meat': 1, flowers: 1, 'milk and eggs': 1.5, medicines: 9, 'new stock': 28 })[n] ?? 4);
// A baker bakes three times: before the doors open, then for the late morning, then for the afternoon. The flour and the eggs for it.
const BATCH = [[-0.1, 0.5], [1.5, 0.27], [3.6, 0.23]], DOUGH = [[WARES.indexOf('flour'), 0.45], [WARES.indexOf('milk and eggs'), 0.55]];
export class Stock {
  constructor(life, day) { this.life = life; this.W = life.W; this.day = day; this.at = new Map(); this.gone = 0; this.empty = 0; this.paid = 0; this.fees = 0; }
  u(what, ...k) { return roll(this.W.seed, what, ...k, this.day); }
  // Cents of goods a place uses up on a day.
  uses(q, day) { const off = dateOf(day).off, told = this.W.usual?.get(q.i), sells = told ? told[off ? 1 : 0] || told[off ? 0 : 1] : (USUAL[q.kind] ?? 1500) * 100 * this.W.place.psize[q.i]; return Math.max(2000, sells) * (costShare(q) || 0.3); }
  week(q) { return (5 * this.uses(q, 179) + 2 * this.uses(q, 183)) / 7; }
  comes(i, day) { return new Set(this.life.rounds.due(i, day).map(g => g.goods)); }
  // So much of it lies there after a delivery.
  full(q, g, part, day) { const f = SUPPLY[q.kind]?.find(s => s[0] === WARES[g])?.[1] ?? 1; if (!KEEP[g]) return this.uses(q, day) * part * (1.04 + 0.2 * this.u('more than yesterday', q.i, g)) * (f < 7 && dateOf(day).wd === 5 ? 1.9 : 1); return this.week(q) * part * (7 / f + KEEP[g]); }
  of(q) {
    let s = this.at.get(q.i); if (s !== undefined) return s; const mix = MIX[q.kind]; if (!mix) { this.at.set(q.i, null); return null; }
    const n = WARES.length, zero = () => new Float64Array(n); s = { q, mix, start: zero(), came: zero(), sold: zero(), used: zero(), lost: zero(), have: zero(), baked: 0 }; const past = []; for (let d = 1; d < 13; d++) past.push(this.comes(q.i, this.day - d)); const today = this.comes(q.i, this.day);
    for (const [g, part] of [...mix, ...(q.kind === 'bakery' ? DOUGH : [])]) {
      if (g === BAKED) continue; let left; if (!KEEP[g]) left = today.has(g) ? 0 : this.uses(q, this.day) * part * (0.85 + 0.25 * this.u('from yesterday', q.i, g));
      else { const d = past.findIndex(l => l.has(g)) + 1; if (!d) left = this.week(q) * part * KEEP[g]; else { left = this.full(q, g, part, this.day - d); for (let j = 1; j <= d; j++) left -= this.uses(q, this.day - j) * part * (0.75 + 0.5 * roll(this.W.seed, 'used up', q.i, g, this.day - j)); } }
      s.have[g] = s.start[g] = Math.round(Math.max(this.uses(q, this.day) * part * 0.2, left));
    } this.at.set(q.i, s); return s;
  }
  // The baker puts out what is due by now, if one is there and the flour lasts.
  bake(s, t) {
    const q = s.q, open = this.life.K.shifts(q.i, this.day).open?.[0]; if (!open) return; const from = ofMin(open[0]), all = this.uses(q, this.day) * (0.93 + 0.27 * this.u('bakes', q.i)); while (s.baked < BATCH.length && t >= from + BATCH[s.baked][0] * H) {
      if (q.real && !(q.on.get('baker') > 0) && !(s.baked === 0 && q.opened >= 0)) { if (t > from + (BATCH[s.baked][0] + 2) * H) { s.baked++; continue; } break; }
      let c = Math.round(all * BATCH[s.baked][1]); for (const [g, part] of DOUGH) c = Math.min(c, Math.floor(s.have[g] / part)); let sum = 0; DOUGH.forEach(([g, part], i) => { const x = i === DOUGH.length - 1 ? Math.min(s.have[g], c - sum) : Math.floor(c * part); s.have[g] -= x; s.used[g] += x; sum += x; }); s.have[BAKED] += sum; s.came[BAKED] += sum; s.baked++;
    }
  }
  // Somebody asks for something worth so many cents to the place. One good is what they came for, the rest is as people usually buy.
  order(q, p, k, cents, t) {
    const s = this.of(q); cents = Math.round(cents); if (!s || cents <= 0) return { good: -1, gone: -1 }; if (s.mix[0][0] === BAKED) this.bake(s, t);
    const mix = s.mix, w = mix[pick(this.u('wants', p, k), mix.map(m => m[1]))][0], want = mix.map(([g, part]) => Math.floor(cents * (part * 0.6 + (g === w ? 0.4 : 0)))); want[0] += cents - want.reduce((a, b) => a + b, 0); let all = 0; for (const [g] of mix) all += s.have[g]; if (all < cents) { this.empty++; return null; }
    let gone = -1, short = 0; mix.forEach(([g], i) => { const x = Math.min(s.have[g], want[i]); if (x < want[i]) { short += want[i] - x; if (g === w) gone = g; } s.have[g] -= x; s.sold[g] += x; }); for (const [g] of mix) { if (!short) break; const x = Math.min(s.have[g], short); s.have[g] -= x; s.sold[g] += x; short -= x; } if (gone >= 0) this.gone++; return { good: w, gone };
  }
  // A delivery fills up what is missing. Linen, paper and what kitchens of hospitals and schools get is counted by the week.
  bring(q, g) {
    const s = this.of(q), part = s && [...s.mix, ...(q.kind === 'bakery' ? DOUGH : [])].find(m => m[0] === g)?.[1]; if (part === undefined || part === null) return this.#fee(WARES[g] === 'linen' || WARES[g] === 'water and paper' ? 6000 + 100 * (USUAL[q.kind] ?? 1500) * this.W.place.psize[q.i] * 0.02 : (USUAL[q.kind] ?? 1500) * 100 * this.W.place.psize[q.i] * (costShare(q) || 0.3) * 7 / perWeek(q.kind));
        const c = Math.max(0, Math.round(this.full(q, g, part, this.day) - (KEEP[g] ? s.have[g] : 0))); s.have[g] += c; s.came[g] += c; this.paid += c; return c;
  }
  #fee(c) { c = Math.round(c); this.fees += c; return c; }
  // At night the bread of the day goes, partly to a food bank.
  close() { for (const s of this.at.values()) if (s) WARES.forEach((_, g) => { if (KEEP[g] || !s.have[g]) return; s.lost[g] += s.have[g]; s.have[g] = 0; }); }
  check() { const out = []; for (const [i, s] of this.at) if (s) WARES.forEach((_, g) => { const v = s.start[g] + s.came[g] - s.sold[g] - s.used[g] - s.lost[g] - s.have[g]; if (v || s.have[g] < 0) out.push([i, g, v]); }); return out; }
}


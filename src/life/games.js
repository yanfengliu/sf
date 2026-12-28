// Who plays tennis, pickleball, basketball, soccer, softball, volleyball and bowls with whom, on which court and at what hour. Players from the same part of town find each other; everybody's plan asks here and gets the same answer, so a match has its players or is not played.
//   const G = new Games(W, H, K)       W.courts: [{ sport: number in GAMES, place, n: courts side by side }], as the page draws them (tools/life/courts.mjs)
//   G.of(p, day) → null or { id, what: name of the act, loc, t, dur, who: [everybody who plays], other: one of them }
//   G.near(home, sport, reach) → the nearest place where that is played, or -1
import { roll, pick } from './rand.js'; import { homeLoc } from './world.js'; import { ORIGIN } from './origins.js';
const M = 60, H = 3600;
export const GAMES = ['tennis', 'pickle', 'basket', 'soccer', 'softball', 'volley', 'bowls', /* from here on nobody needs anybody else */ 'skate', 'fit'], MATCHES = 7;
// Minutes a match takes, how few and how many play it, how far people go for it (m). Assumptions; the length of a tennis match is the city's rule for its reserved courts (90 minutes with the change of players).
const LONG = [80, 75, 75, 80, 100, 75, 90], LEAST = [2, 2, 3, 6, 10, 4, 4], MANY = [[[2, 0.6], [4, 0.4]], [[4, 1]], [[4, 0.35], [6, 0.4], [8, 0.25]], [[8, 0.3], [10, 0.4], [12, 0.3]], [[18, 1]], [[4, 0.5], [8, 0.3], [12, 0.2]], [[4, 0.3], [8, 0.5], [12, 0.2]]], REACH = [3400, 4200, 2800, 6500, 8000, 8000, 7000];
const FIRST = 3 * H /* seven in the morning */, STEP = 90 * M, SLOTS = 9;
export class Games {
  constructor(W, hab, K) { this.W = W; this.H = hab; this.K = K; this.day = -1; }
  get list() { return this.lists ??= GAMES.map((_, s) => (this.W.courts ?? []).filter(c => c.sport === s)); }
  // What somebody plays, the same all their life (9: something else, in a hall or a studio).
  plays(p) { const a = this.W.age(p), ball = /mexican|central|latin|italian|african|mideast|spanish|french|german|british|irish/.test(ORIGIN[this.W.origin(p)]) ? 2.2 : 1; return pick(roll(this.W.seed, 'plays which game', p), a < 18 ? [1, 0.1, 5, 2.4 * ball, 0.6, 0.3, 0, 1.6, 0, 0.6] : a < 35 ? [2.2, 0.5, 3.6, 2.2 * ball, 0.8, 0.6, 0, 0.7, 0.5, 0.9] : a < 50 ? [3.2, 1.2, 1.8, 1.5 * ball, 0.8, 0.4, 0.05, 0.15, 0.5, 0.8] : a < 65 ? [4, 3, 0.3, 0.25 * ball, 0.3, 0.1, 0.4, 0, 0.8, 0.8] : [3.2, 4, 0, 0, 0, 0, 1.4, 0, 0.9, 0.8]); }
  near(home, sport, reach = 1500) { let best = -1, low = reach; for (const c of this.list[sport]) { const d = this.W.crow(home, c.place); if (d < low) { low = d; best = c.place; } } return best; }
  // The hours of the day at which somebody could begin, and the one they like best. Seconds after four in the morning.
  #when(p, day, s) {
    const { W, K } = this, h = W.homeOf[p]; if (h < 0 || K.trip(h, day) || K.ill(p, day)) return null; let small = false, others = 0; for (let q = W.first[h]; q < W.first[h + 1]; q++) { const a = W.age(q); if (a < 11) small = true; else if (q !== p && a > 17) others++; } if (small && !others) return null;
    const d = K.duty(p, day), y = K.duty(p, day - 1), a = W.age(p), u = roll(W.seed, 'plays at', p, day), v = roll(W.seed, 'plays at 2', p, day), off = K.date(day).off || K.date(day).wd > 4, bell = (m, w) => (m + w * (u + v - 1)) * H; if (y && y.to > 86400 - 2 * H) return null;
    // A player due before dawn needs the trip home, supper and sleep
    // before getting ready for work. Reserve nine hours after the match.
    const next = K.duty(p, day + 1), last = next && next.how !== 'home' && next.how !== 'care' ? Math.min(15.25 * H, 86400 + next.from - 9 * H - LONG[s] * M) : 15.25 * H;
    if (d) { const lo = d.to + (d.how === 'home' ? 25 : 50) * M; if (lo <= last && lo > 8 * H) return [lo, last, Math.min(last, Math.max(lo, 13.4 * H) + 40 * M * u)]; if (s < 3 && d.from > 5.4 * H && u < 0.4) return [FIRST, d.from - (LONG[s] + 50) * M, FIRST + 20 * M]; return lo <= last && lo > 0 ? [Math.max(lo, 5 * H), last, Math.max(lo + H, bell(12, 3))] : null; }
    const like = s === 6 ? bell(7.6, 2.6) : a > 59 ? bell(5.4, 2.2) : off ? bell([6.6, 6.4, 9.6, 7.8, 8, 8.6][s], [3.4, 3, 3.6, 3.6, 3.4, 3][s]) : bell([7.6, 6.2, 11.8, 13.2, 13.8, 12][s], [5, 3.4, 2.8, 2, 1.2, 3][s]); return [Math.max(FIRST, like - 2.2 * H), Math.min(last, like + 2.2 * H), like];
  }
  #open(day) {
    this.day = day; this.at = new Map(); this.all = []; const { W } = this, date = this.K.date(day); if (!(W.courts?.length)) return; const men = Array.from({ length: MATCHES }, () => []);
    for (let p = 0; p < W.inHomes; p++) { const s = this.H.sport(p); if (s?.kind !== 'court' || !(s.days >> date.wd & 1) || roll(W.seed, 'no match today', p, day) < 0.12) continue; const g = this.plays(p), w = g < MATCHES && this.#when(p, day, g); if (w && w[1] >= w[0]) men[g].push([roll(W.seed, 'comes to the court', p, day), p, w]); }
    men.forEach((l, s) => {
      l.sort((a, b) => a[0] - b[0]); const used = new Map(), open = [], T = c => i => FIRST + i * STEP + (Math.floor(4 * roll(W.seed, 'courts begin', c.place)) - 2) * 15 * M; // not all courts of the city begin at the same minute
      const cost = (d, t, like) => d / 1000 + Math.abs(t - like) / H * 0.8, lone = []; const join = (p, w, far = 1) => { const home = homeLoc(W.homeOf[p]); let best = null, low = 9; for (const g of open) { if (g.who.length >= g.many || g.t < w[0] || g.t > w[1]) continue; const d = W.crow(home, g.loc); if (d > REACH[s] * far) continue; const v = cost(d, g.t, w[2]) - 0.25 * g.who.length; if (v < low) { low = v; best = g; } } return [best, low, home]; };
      for (const [, p, w] of l) {
        let [best, low, home] = join(p, w), fresh = null; for (const c of this.list[s]) { const d = W.crow(home, c.place); if (d > REACH[s] || d / 1000 + 1.3 >= low) continue; const at = T(c); for (let i = 0; i < SLOTS; i++) { const t = at(i); if (t < w[0] || t > w[1]) continue; const v = cost(d, t, w[2]) + 1.3 + 0.5 * roll(W.seed, 'likes the court', p, c.place); if (v < low && (used.get(c.place * 16 + i) ?? 0) < c.n) { low = v; best = null; fresh = [c, i, t]; } } }
        if (best) best.who.push(p); else if (fresh) { const [c, i, t] = fresh, k = c.place * 16 + i, m = MANY[s]; used.set(k, (used.get(k) ?? 0) + 1); open.push({ id: day * 1e5 + s * 2e4 + open.length, what: GAMES[s], loc: c.place, t, dur: LONG[s], many: m[pick(roll(W.seed, 'how many play', c.place, i, day), m.map(q => q[1]))][0], who: [p] }); } else lone.push([p, w]);
      }
      // Too few for a match: they look for another one that wants players, a little farther away.
      const win = new Map(l.map(([, p, w]) => [p, w])); for (const g of open.slice().sort((a, b) => a.who.length - b.who.length)) { const few = g.who.length < LEAST[s] ? g.who.length : s < 2 && g.who.length % 2 ? 1 : 0; for (let k = 0; k < few; k++) { const p = g.who[g.who.length - 1], w = win.get(p), many = g.many; g.many = 0; const [b] = join(p, w, 1.5); g.many = many; if (b) { b.who.push(p); g.who.pop(); } else if (g.who.length < LEAST[s] || s < 2 && g.who.length % 2) { lone.push([p, w]); g.who.pop(); } } }
      for (const g of open) if (g.who.length >= LEAST[s]) { this.all.push(g); for (const p of g.who) this.at.set(p, g); }
    });
  }
  of(p, day) { if (day !== this.day) this.#open(day); const g = this.at.get(p); if (!g) return null; const i = g.who.indexOf(p); return { ...g, other: g.who[(i + 1) % g.who.length] }; }
  matches(day) { if (day !== this.day) this.#open(day); return this.all; }
}

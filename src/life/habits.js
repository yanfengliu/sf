// What a person is like, the same every day: legs, early or late, coffee, sport, faith, dog, licence, pastimes. Pure functions of the record and the seed.
// The shares come from surveys where there are any (time use, health, religion, dogs per household); how they hang on age and family is an assumption.
import { roll, bell, pick } from './rand.js'; import { ORIGIN } from './origins.js'; import { pace, slowOf } from './pace.js';
export const HARD = { mind: 1, walk: 2, dress: 4, out: 8 }; // difficulties in the census record: remembering, walking, dressing, going out alone
export class Habits {
  constructor(W) { this.W = W; }
  u(what, p, k = 0) { return roll(this.W.seed, what, p, k); }
  frail(p) { return (this.W.get(p, 'hard') & (HARD.walk | HARD.dress | HARD.out)) > 0; }
  // How much longer than an easy grown-up's pace a walk takes.
  legs(p) { return p >= this.W.nPeople ? 1.06 : pace(this.W.seed, p, this.slow(p)); }
  slow(p) { return slowOf(this.W.age(p), !!(this.W.get(p, 'hard') & HARD.walk)); }
  // Minutes earlier (minus) or later than others get up and go to bed.
  lark(p) { const a = this.W.age(p); return bell(this.u('lark', p), a < 14 ? -20 : a < 20 ? 55 : a < 30 ? 38 : a < 45 ? 8 : a < 65 ? -8 : -28, a < 14 ? 30 : 64, -140, 190); }
  // How long until somebody is out of the door in the morning, in minutes.
  morning(p) { const a = this.W.age(p); return bell(this.u('morning', p), a < 13 ? 55 : a < 65 ? 58 : 80, 14, 28, 120); }
  coffee(p) { const a = this.W.age(p), u = this.u('coffee', p); return a < 16 ? 0 : a < 20 ? (u < 0.35 ? 1 : 0) : u < 0.7 ? 1 : 0; } // 1: drinks it
  licence(p) { const a = this.W.age(p); if (a < 17 || a > 92) return false; if (this.W.way(p) === 1) return true; const h = this.W.homeOf[p], cars = h < 0 ? 0 : this.W.f.cars[this.W.homeRec[h]]; return this.u('licence', p) < (a < 22 ? 0.45 : a < 75 ? cars ? 0.93 : 0.72 : cars ? 0.6 : 0.2) && !(this.W.get(p, 'hard') & HARD.out); }
  // A dog in every fifth household: more in houses and in families, few where people rent one room.
  // Only homes where somebody can take it out have a dog.
  dog(h) { const W = this.W, f = W.homeRec[h], one = W.f.bld[f] === 2 || W.f.bld[f] === 3, n = W.first[h + 1] - W.first[h]; return roll(W.seed, 'dog', h) < (one ? 0.27 : 0.16) * (n > 1 ? 1.15 : 0.8) * (W.f.beds[f] < 1 ? 0.4 : 1) && this.walker(h); }
  walker(h) { const W = this.W; for (let p = W.first[h]; p < W.first[h + 1]; p++) if (W.age(p) >= 12 && !this.frail(p)) return true; return false; }
  dogName(h) { return DOGS[Math.floor(roll(this.W.seed, 'dog name', h) * DOGS.length)]; }
  // Who moves regularly, how, and on which days of the week (bits, Monday first).
  sport(p) {
    const a = this.W.age(p), u = this.u('sport', p), v = this.u('sport kind', p), inc = this.W.f.income[this.W.r.family[this.W.rec[p]]] ?? 0; if (a < 14 || this.frail(p)) return null; const share = a < 30 ? 0.5 : a < 50 ? 0.46 : a < 70 ? 0.42 : 0.34; if (u > share * (inc > 12e4 ? 1.15 : 0.85)) return null;
    const list = a < 60 ? ['gym', 'run', 'yoga', 'bike', 'court', 'swim'] : ['taichi', 'gym', 'court', 'swim', 'yoga', 'bike'], w = a < 60 ? [40, 27, 13, 9, 8, 3] : [this.eastern(p) ? 60 : 4, 28, 14, 12, 10, 8], kind = list[pick(v, w)], n = 2 + Math.floor(this.u('sport days', p) * 3); let days = 0, d = Math.floor(this.u('sport first', p) * 7); for (let i = 0; i < n; i++) { days |= 1 << d % 7; d += n > 3 ? 2 : i % 2 ? 3 : 2; } return { kind, days: kind === 'taichi' ? 127 : days, early: this.u('sport early', p) < (a > 60 ? 0.85 : 0.38) };
  }
  eastern(p) { return /chinese|mandarin|vietnamese|korean|japanese/.test(ORIGIN[this.W.origin(p)]); }
  // Goes to a service nearly every week.
  faith(p) { const o = ORIGIN[this.W.origin(p)], a = this.W.age(p); return this.u('faith', p) < ({ filipino: 0.34, mexican: 0.24, central: 0.3, latin: 0.2, black: 0.32, korean: 0.3, irish: 0.12, italian: 0.13, indian: 0.14, russian: 0.12, mideast: 0.2, african: 0.35, pacific: 0.4, chinese: 0.09 }[o] ?? 0.09) * (a < 30 ? 0.6 : a > 64 ? 1.6 : 1); }
  // How often dinner is cooked at home rather than bought (0 to 1), by household.
  cooks(h) { const W = this.W, n = W.first[h + 1] - W.first[h], f = W.homeRec[h]; return bell(roll(W.seed, 'cooks', h), (n > 2 ? 0.86 : n > 1 ? 0.76 : 0.62) - (W.f.income[f] > 25e4 ? 0.08 : 0), 0.12, 0.2, 1); }
  // Three or four things a person likes to do at home, best first.
  pastimes(p) {
    const a = this.W.age(p), edu = this.W.get(p, 'edu'), out = []; const w = PASTIMES.map(([, lo, hi, x, e]) => a >= lo && a <= hi ? x * (e && edu < 20 ? 0.6 : 1) : 0); for (let k = 0; k < 4; k++) { const i = pick(this.u('pastime', p, k), w); if (!w[i]) break; out.push(PASTIMES[i][0]); w[i] = 0; } return out;
  }
}
const DOGS = 'Biscuit Luna Mochi Pepper Otis Juno Bean Rosie Taco Bruno Olive Ziggy Miso Frankie Scout Pickle Hank Daisy Boba Cooper Noodle Winnie Gus Kiki Bella Charlie Lucy Max Milo Bailey Sadie Molly Buddy Maggie Rocky Bear Duke Tucker Jack Oliver Toby Penny Ruby Zoey Lola Stella Chloe Ellie Nala Willow Hazel Ginger Honey Maple Cookie Peanut Oreo Mocha Latte Tofu Sushi Udon Dumpling Kimchi Nori Yuzu Sesame Pancake Waffle Bagel Pretzel Nacho Churro Tamale Paco Chico Lupita Benito Coco Mango Kiwi Plum Fig Clover Poppy Daffodil Fern Basil Sage Juniper Moss River Ocean Sunny Rainy Foggy Karl Bowie Ziggo Hendrix Jerry Janis Elvis Dolly Prince Marley Ringo Yoko Moose Goose Fox Wolfie Badger Otter Panda Koala Tiger Leo Simba Rex Bandit Rascal Ranger Hunter Murphy Finn Fergus Angus Dexter Baxter Oscar Felix Louie Henry Winston Walter George Harold Ernie Bert Archie Teddy Ollie Lenny Benny Izzy Lily Rosa Violet Pearl Opal Jade Ruby Mimi Gigi Lulu Dash Turbo Pixel Chip Gizmo Widget Astro Cosmo Comet Nova Orion Apollo Zeus Athena Echo Shadow Smokey Ash Snowy Ghost Panko Matcha Chai Espresso Bourbon Whiskey Guinness Stout'.split(' ').filter((n, i, l) => l.indexOf(n) === i);
// What people do for pleasure at home: name, from age, to age, how common, more with education.
const PASTIMES = [['read', 9, 100, 26, true], ['series', 12, 100, 30], ['news', 35, 100, 16], ['music', 8, 100, 9], ['instrument', 7, 95, 7, true], ['games', 8, 45, 15], ['toys', 0, 9, 40], ['draw', 3, 90, 7], ['knit', 16, 95, 4], ['plants', 24, 100, 10], ['bake', 12, 90, 7], ['puzzle', 6, 100, 6], ['podcast', 20, 75, 9], ['language', 14, 80, 4, true], ['write', 14, 90, 4, true], ['build', 10, 80, 4], ['cards', 60, 100, 5], ['photos', 18, 90, 4], ['stretch', 18, 90, 6], ['chat', 13, 80, 12]];

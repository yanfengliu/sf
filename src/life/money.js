// Every cent moves from one account to another, so the sum over all accounts never changes.
//   of(p) → account of whoever pays for p      place(i) → account of a shop      pay(from, to, cents, what)      spend(p, t, to, cents, what, at) → the same out of the purse of p, with a line in their book
//   price(S, p, q, k, n) → what a visit costs before tax      sale(S, p, q, k, s, n)      settle(S) → once the day is over: wages, pensions, rents, booked for the day they belong to although they are paid once or twice a month
import { tradeOf } from './trades.js'; import { act, ACTS, ACT, F } from './acts.js'; import { AT } from './world.js'; import { ROLES } from './roles.js'; import { roll } from './rand.js'; import { USUAL } from './stock.js'; import { KINDS } from './kinds.js';
const TAXED = new Set(['meal', 'coffee', 'drink', 'drinks', 'ice', 'souvenir', 'clothes', 'things', 'sweets', 'show', 'fuel', 'hire', 'sport']), TAX = 0.08625, SPECIAL = ['CITY', 'CAB', 'OUTSIDE', 'BANK', 'LANDLORDS', 'SUPPLIERS', 'TAXES', 'FUNDS', 'muni', 'bart', 'caltrain', 'goldengate', 'samtrans', 'actransit', 'ferry', 'othertransit'];
// What insurers and public programs add to what somebody pays at the counter themselves, in dollars a visit (an assumption; a third of the customers of a pharmacy pick up a prescription).
const INSURED = { clinic: 190, dental: 170, physio: 130, hospital: 900, pharmacy: 95 };
const HEADS = new Set(['meal', 'coffee', 'drink', 'ice', 'show']), CIVIC = new Set(['school', 'library', 'park', 'playground', 'dogpark', 'court', 'pool', 'watch', 'beach', 'sight', 'spot']);
// Shares of the usual sales of a shop that go to its landlord and into power, water, insurance and card fees: assumptions.
const RENT = 0.08, RUN = 0.09, PART = { grocery: [0.03, 0.06], pharmacy: [0.04, 0.05], corner: [0.07, 0.06], liquor: [0.06, 0.05] };
// A night in dollars before tax, for a middling house: the average paid in the city in June 2026 was 264.
const NIGHT = { hotel: 225, motel: 160, hostel: 75 };
// Dollars an hour that are usual around the bay, by the groups of trades.js: near the medians of the federal wage survey for the San Francisco area, as remembered; what people told the census is kept within 0.6 and 2.4 times of it (the survey's highest wages stand for whole groups of people).
const PAID = { boss: 82, money: 55, desk: 52, code: 78, engineer: 60, lab: 48, help: 34, faith: 34, law: 85, teach: 42, books: 36, art: 42, medic: 62, rescue: 52, guard: 34, kitchen: 23, serve: 21, clean: 24, garden: 26, salon: 24, fun: 22, care: 20, shop: 22, sales: 40, office: 29, post: 30, build: 42, fix: 38, make: 26, drive: 30, sea: 36, haul: 23, army: 38 };
export class Money {
  constructor(W, n) { this.W = W; this.H0 = 0; this.P0 = W.nHomes; this.N0 = this.P0 + W.nPlaces; const S = this.S0 = this.N0 + n; this.bal = new Float64Array(S + SPECIAL.length); SPECIAL.forEach((s, i) => { this[s] = S + i; }); this.totals = {}; this.count = {}; this.payer = null; this.books = new Map(); this.shops = new Map(); this.settled = false; }
  of(p) { const h = p < this.W.nPeople ? this.W.homeOf[p] : -1; return h >= 0 ? this.H0 + h : this.N0 + (this.payer?.(p) ?? p); }
  place(i) { return this.P0 + i; }
  agency(a) { return this[a] ?? (/ferry|treasure|wta/.test(a) ? this.ferry : this.othertransit); }
  pay(from, to, cents, what) { cents = Math.round(cents); if (!cents) return; this.bal[from] -= cents; this.bal[to] += cents; this.totals[what] = (this.totals[what] ?? 0) + cents; this.count[what] = (this.count[what] ?? 0) + 1; }
  spend(p, t, to, cents, what, at = -1) { cents = Math.round(cents); if (!cents) return; this.pay(this.of(p), to, cents, what); this.note(p, t, what, cents, at); }
  note(p, t, what, cents, at) { const l = this.books.get(p); if (l) l.push([t, what, cents, at]); else this.books.set(p, [[t, what, cents, at]]); }
  shop(i, what, cents) { let s = this.shops.get(i); if (!s) this.shops.set(i, s = {}); s[what] = (s[what] ?? 0) + cents; }
  sum() { let s = 0; for (const v of this.bal) s += v; return s; }
  // What somebody spends in a shop, a kitchen or at a counter for n people, before tax and tip.
  price(S, p, q, k, n) {
    const W = this.W, spend = q.k.spend, what = S.w(k); if (!spend || what === act.giveback || what === act.bags || what === act.buffet) return 0; const u = roll(W.seed, 'spends', p, S.day, k & 255), level = W.place.plevel[q.i], rich = p < W.nPeople ? Math.min(1.5, Math.max(0.6, Math.sqrt(Math.max(0, W.f.income[W.r.family[W.rec[p]]]) / 13e4))) : 1.15; let c = spend * 100 * (0.55 + u * 0.95) * (level > 2 ? 2.4 : level > 1 ? 1.4 : 1) * rich * (what === act.take && q.k.sells === 'coffee' ? 0.75 : 1); if (S.f(k) & F.FIX && q.k.sells === 'health') c = spend * 100; if (q.kind === 'grocery') c *= Math.min(2, Math.max(0.4, S.dur(k) / 1680)) * 1.3; c *= HEADS.has(q.k.sells) ? n : 1; if (q.k.sells === 'bed') { const nights = S.arg(k); if (nights < 1) return 0; c = (NIGHT[q.kind] ?? 200) * 100 * (0.8 + 0.4 * u) * (level > 2 ? 2.2 : level > 1 ? 1.35 : 1) * nights; } return Math.round(c / 5) * 5;
  }
  // With tax, and a tip for whoever served.
  sale(S, p, q, k, s, n) {
    const W = this.W, sells = q.k.sells, c = this.price(S, p, q, k, n); if (!c) return; const from = this.of(p), tax = sells === 'bed' ? Math.round(c * 0.14) : TAXED.has(sells) ? Math.round(c * TAX) : 0; let all = c + tax; this.pay(from, this.place(q.i), c, sells); if (tax) this.pay(from, this.CITY, tax, sells === 'bed' ? 'hotel tax' : 'sales tax'); q.sold += c; q.sales = (q.sales ?? 0) + 1; const role = q.k.serve.who, tip = ROLES[role]?.tips;
    if (tip && q.crew) { let server = -1, top = -1; for (const w of q.crew) { const d = roll(W.seed, 'serves', w, p); if (S.K.duty(w, S.day)?.role === role && d > top) { top = d; server = w; } } if (server >= 0) { const g = Math.round(c * tip * (0.6 + roll(W.seed, 'tips', p) * 0.7)); this.pay(from, this.of(server), g, 'tips'); this.note(server, s, 'tips', -g, q.i); all += g; } } this.note(p, s, sells, all, q.i); const more = INSURED[q.kind]; if (more && (q.kind !== 'pharmacy' || roll(W.seed, 'prescription', p, S.day) < 0.35)) { const g = Math.round(more * 100 * (0.6 + 0.8 * roll(W.seed, 'the bill', p, S.day))); this.pay(this.FUNDS, this.place(q.i), g, 'insurers'); q.sold += g; }
  }
  // Dollars an hour: what the census says about this person's year, for a post within what such posts pay in the city.
  wage(p, role, day) { const W = this.W, y = W.get(p, 'wage'), h = W.get(p, 'hours') || 38, least = day < 182 ? 19.18 : 19.61, usual = ROLES[role]?.pay, trade = PAID[tradeOf(W.get(p, 'occ')).group] ?? 30, told = y > 0 ? y / (50 * h) : 0, young = W.age(p) < 28, own = told ? Math.min(trade * (young ? 1.35 : 2.4), Math.max(trade * (young ? 0.5 : 0.6), told)) : 0; return Math.max(least, usual ? Math.min(usual * 1.7, Math.max(usual * 0.85, own || usual)) : Math.min(own || 28, 450)); }
  settle(S) {
    if (this.settled) return; this.settled = true; S.stock?.close(); const W = this.W, K = S.K, day = S.day, homes = new Set(), sum = W.homeRec;
    for (const p of S.people) {
      if (p >= W.nPeople) continue; const h = W.homeOf[p], y = Math.max(0, W.get(p, 'wage')), cut = 0.1 + 0.2 * Math.min(1, y / 25e4); if (h >= 0) homes.add(h); const more = Math.round(Math.max(0, W.get(p, 'income') - y) / 3.65); if (more > 0 && more < 1e8) { this.pay(this.FUNDS, this.of(p), more, 'pensions and other income'); this.note(p, D, 'other', -more, -1); }
      const d = K.duty(p, day); if (!d || d.extra || d.how === 'round' && d.own !== undefined || d.how === 'busk' || !S.log.of(p).some(e => ACTS[ACT[e.what]].cat === 'work')) continue; let hours = (d.to - d.from) / 3600; if (hours > 6 && hours < 16) hours -= 0.5; if (!(hours > 0)) continue; const rate = this.wage(p, d.role, day), all = Math.round(rate * hours * 100);
      if (d.how === 'visit') { const paid = d.stops.reduce((s, v) => s + v.to - v.from, 0) || 1; let left = all; d.stops.forEach((v, i) => { const c = i === d.stops.length - 1 ? left : Math.round(all * (v.to - v.from) / paid); left -= c; this.pay(v.kind === 0 || v.loc < AT.HOME ? this.CITY : v.loc < AT.HALL ? this.H0 + v.loc - AT.HOME : this.OUTSIDE, this.of(p), c, 'wages'); }); this.pay(this.of(p), this.TAXES, all * cut, 'income tax'); this.note(p, D, 'wages', -Math.round(all * (1 - cut)), hours); continue; }
      const kind = d.loc < AT.HOME ? W.kind(d.loc) : null, from = d.how === 'crew' ? this.muni : kind && CIVIC.has(kind) ? this.CITY : kind && KINDS[kind].spend > 0 ? this.place(d.loc) : this.OUTSIDE; this.pay(from, this.of(p), all, 'wages'); this.pay(this.of(p), this.TAXES, all * cut, 'income tax'); this.pay(from, this.TAXES, all * 0.09, 'payroll tax'); if (from === this.P0 + d.loc) this.shop(d.loc, 'wages', all * 1.09); this.note(p, D, 'wages', -Math.round(all * (1 - cut)), hours);
    }
    for (const h of homes) { const f = sum[h], rent = W.f.rent[f], cost = W.f.cost[f]; if (rent > 0) this.pay(this.H0 + h, this.LANDLORDS, rent * 1200 / 365, 'rent'); else if (cost > 0) this.pay(this.H0 + h, this.BANK, cost * 1200 / 365, 'costs of the own home'); }
    for (const [i, q] of S.place) { if (!q.real || !(q.k.spend > 0)) continue; const usual = Math.max(q.sold, W.usual?.get(i)?.[K.date(day).off ? 1 : 0] ?? 0) || (USUAL[q.kind] ?? 0) * 100 * W.place.psize[i]; const [rent, run] = PART[q.kind] ?? [RENT, RUN]; this.pay(this.place(i), this.LANDLORDS, usual * rent, 'rent of shops'); this.pay(this.place(i), this.OUTSIDE, usual * run, 'running costs of shops'); this.shop(i, 'rent', usual * rent); this.shop(i, 'run', usual * run); }
  }
}
const D = 86400;

// Every cent moves from one account to another, so the sum over all accounts never changes.
//   of(p) → account of whoever pays for p      place(i) → account of a shop      pay(from, to, cents, what)
import { act, F } from './acts.js'; import { AT } from './world.js'; import { ROLES } from './roles.js'; import { roll } from './rand.js';
const TAXED = new Set(['meal', 'coffee', 'drink', 'drinks', 'ice', 'souvenir', 'clothes', 'things', 'sweets', 'show', 'fuel', 'hire', 'sport']), TAX = 0.08625, SPECIAL = ['CITY', 'CAB', 'OUTSIDE', 'BANK', 'LANDLORDS', 'muni', 'bart', 'caltrain', 'goldengate', 'samtrans', 'actransit', 'ferry', 'othertransit'];
export class Money {
  constructor(W, n) { this.W = W; this.H0 = 0; this.P0 = W.nHomes; this.N0 = this.P0 + W.nPlaces; const S = this.S0 = this.N0 + n; this.bal = new Float64Array(S + SPECIAL.length); SPECIAL.forEach((s, i) => { this[s] = S + i; }); this.totals = {}; this.count = {}; this.payer = null; }
  of(p) { const h = p < this.W.nPeople ? this.W.homeOf[p] : -1; return h >= 0 ? this.H0 + h : this.N0 + (this.payer?.(p) ?? p); }
  place(i) { return this.P0 + i; }
  agency(a) { return this[a] ?? (/ferry|treasure|wta/.test(a) ? this.ferry : this.othertransit); }
  pay(from, to, cents, what) { cents = Math.round(cents); if (!cents) return; this.bal[from] -= cents; this.bal[to] += cents; this.totals[what] = (this.totals[what] ?? 0) + cents; this.count[what] = (this.count[what] ?? 0) + 1; }
  sum() { let s = 0; for (const v of this.bal) s += v; return s; }
  // What somebody spends in a shop, a kitchen or at a counter for n people, with tax, and a tip for whoever served.
  sale(S, p, q, k, s, n) {
    const W = this.W, spend = q.k.spend; if (!spend) return; const what = S.w(k), u = roll(W.seed, 'spends', p, S.day, k & 255), level = W.place.plevel[q.i], rich = p < W.nPeople ? Math.min(1.5, Math.max(0.6, Math.sqrt(W.f.income[W.r.family[W.rec[p]]] / 13e4))) : 1.15; let c = spend * 100 * (0.55 + u * 0.95) * (level > 2 ? 2.4 : level > 1 ? 1.4 : 1) * rich * (what === act.take && q.k.sells === 'coffee' ? 0.75 : 1); if (S.f(k) & F.FIX && q.k.sells === 'health') c = spend * 100; c *= q.k.sells === 'meal' || q.k.sells === 'coffee' || q.k.sells === 'drink' || q.k.sells === 'ice' || q.k.sells === 'show' ? n : 1; c = Math.round(c / 5) * 5; const from = this.of(p), to = this.place(q.i), tax = TAXED.has(q.k.sells) ? Math.round(c * TAX) : 0;
    this.pay(from, to, c, q.k.sells); if (tax) this.pay(from, this.CITY, tax, 'sales tax'); q.sold += c; q.sales = (q.sales ?? 0) + 1; const role = q.k.serve.who, tip = ROLES[role]?.tips; if (tip && q.crew) { let server = -1, top = -1; for (const w of q.crew) { const d = roll(W.seed, 'serves', w, p); if (S.K.duty(w, S.day)?.role === role && d > top) { top = d; server = w; } } if (server >= 0) this.pay(from, this.of(server), c * tip * (0.6 + roll(W.seed, 'tips', p) * 0.7), 'tips'); }
  }
}

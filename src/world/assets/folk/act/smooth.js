// Something worked out beforehand for a few values of what changes (how far a lever is over, how a wheel is turned, how far round a spoon has gone), and wanted for every value between them. Straight lines from one to the next would show as small jolts
// when time runs slowly; here it is one curve through all of them that has no corners at all.
//   weights(xs, x, o)        shares of the values at xs that make up the one at x: a single polynomial through all of them (up to six)
//   new Ring(rows)           rows evenly spaced round a circle (an odd number of them). at(u, o): u from 0 to 1 is once round
export function weights(xs, x, o = new Float64Array(xs.length)) { for (let i = 0; i < xs.length; i++) { let w = 1; for (let j = 0; j < xs.length; j++) if (j !== i) w *= (x - xs[j]) / (xs[i] - xs[j]); o[i] = w; } return o; }
export class Ring {
  constructor(rows) { const n = this.n = rows.length, m = this.m = (n - 1) >> 1, k = this.k = rows[0].length; if (!(n & 1)) throw new Error('a ring needs an odd number of rows'); this.c = new Float64Array((2 * m + 1) * k); for (let j = 0; j < k; j++) for (let h = 0; h <= m; h++) { let a = 0, b = 0; for (let i = 0; i < n; i++) { const w = 2 * Math.PI * h * i / n; a += rows[i][j] * Math.cos(w); b += rows[i][j] * Math.sin(w); } const s = (h ? 2 : 1) / n; if (h) { this.c[(2 * h - 1) * k + j] = a * s; this.c[2 * h * k + j] = b * s; } else this.c[j] = a * s; } }
  at(u, o = this.o ??= new Float64Array(this.k)) { const { m, k, c } = this, x = Math.cos(2 * Math.PI * u), y = Math.sin(2 * Math.PI * u); let p = 1, q = 0; for (let j = 0; j < k; j++) o[j] = c[j]; for (let h = 1; h <= m; h++) { const p1 = p * x - q * y; q = p * y + q * x; p = p1; const a = (2 * h - 1) * k, b = a + k; for (let j = 0; j < k; j++) o[j] += c[a + j] * p + c[b + j] * q; } return o; }
}
// Turns of an arm, one after the other: each the way round that is nearer to the one before.
export const unwound = L => { const o = [...L]; for (let i = 1; i < o.length; i++) o[i] -= 2 * Math.PI * Math.round((o[i] - o[i - 1]) / (2 * Math.PI)); return o; };

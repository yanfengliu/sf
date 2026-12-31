// A table that is handed out in stretches of whole rows: a piece of washing takes one when it is hung up and gives it back when it is taken in.
// Free stretches that touch are one again. Whoever finds no stretch wide enough, though there are rows enough in all, moves everybody together first (Pose.pack).
export class Rows {
  constructor(n) { this.n = n; this.free = [[0, n]]; } // first row and how many, from the top down, never two that touch
  get left() { let n = 0; for (const f of this.free) n += f[1]; return n; }
  // The narrowest free stretch that is wide enough, so that the wide ones stay whole. -> its first row, or -1
  take(k) {
    let best = -1; for (let i = 0; i < this.free.length; i++) if (this.free[i][1] >= k && (best < 0 || this.free[i][1] < this.free[best][1])) best = i; if (best < 0) return -1;
    const f = this.free[best], row = f[0]; if (f[1] === k) this.free.splice(best, 1); else { f[0] += k; f[1] -= k; } return row;
  }
  give(row, k) {
    const F = this.free; let i = 0; while (i < F.length && F[i][0] < row) i++; const up = F[i - 1], low = F[i], a = up && up[0] + up[1] === row, b = low && row + k === low[0];
    if (a && b) { up[1] += k + low[1]; F.splice(i, 1); } else if (a) up[1] += k; else if (b) { low[0] = row; low[1] += k; } else F.splice(i, 0, [row, k]);
  }
}

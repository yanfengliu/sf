import { hex } from './mesh.js';

// Cables, rods and truss members as plain numbers; lines.js draws them.
export class Lines {
  constructor() { this.n = 0; this.cap = 0; this.grow(2048); this.C = hex(0xffffff, 1); this.box = 1; }
  grow(cap) { const A = new Float32Array(cap * 4), B = new Float32Array(cap * 4), C = new Uint32Array(cap); if (this.n) { A.set(this.A); B.set(this.B); C.set(this.K); } this.A = A; this.B = B; this.K = C; this.cap = cap; }
  // lit: share of direct sun that reaches the member (1 open, less inside a truss or below a deck).
  use(col, lit = 1) { this.C = hex(col, lit); return this; }
  // round members use r as the radius; square ones as half the side.
  seg(ax, ay, az, bx, by, bz, r) { if (this.n >= this.cap) this.grow(this.cap * 2); const i = this.n++, j = i * 4; this.A[j] = ax; this.A[j + 1] = ay; this.A[j + 2] = az; this.A[j + 3] = r; this.B[j] = bx; this.B[j + 1] = by; this.B[j + 2] = bz; this.B[j + 3] = 1; this.K[i] = this.C; return this; }
  path(P, r) { for (let i = 0; i + 1 < P.length; i++) this.seg(P[i][0], P[i][1], P[i][2], P[i + 1][0], P[i + 1][1], P[i + 1][2], r); return this; }
}

// Floors for which the page has no ground: the boards of Pier 39 out in the bay (about.json; tools/bake/life/pier.mjs takes them from the region's plan).
//   const f = new Floors(about.floors)      f.at(x, z) → height, NaN where the page's own ground counts
const NORTH = -900; // up to here the page has sheets of its own
export class Floors {
  constructor(list) { this.l = (list ?? []).map(([h, u, v, ...p]) => { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } return { h, u, v, p, b }; }); this.b = this.l.at(-1)?.b ?? null; /* the last one is the whole deck */ }
  at(x, z) {
    const B = this.b; if (!B || z >= NORTH || x < B[0] || x > B[2] || z < B[1]) return NaN;
    for (const { h, u, v, p, b } of this.l) { if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue; let k = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) k = !k; if (k) return h + u * x + v * z; }
    return NaN;
  }
}

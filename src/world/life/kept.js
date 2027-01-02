// Places that a film keeps free of the people of the city (app/film/free.js). Runs in the helper of the page and in Node; no three.js.
// Whoever would stand there stands somewhere else near by, because such a place counts as taken (busy and gap in stream.js). Whoever would walk through it while it lasts, or sit on a bench in it, is not shown at all.
//   new Kept([{ line: [[x, z], …], r, until }])      line: a single place is a line of one point; r: metres on both sides of it; until: by the clock of the page, left out: as long as it is set
//   K.holds(x, z)                                     somebody who stands at x, z would be in one of them
//   K.bars(segs, T, off)                              a party with these ways and stays comes into one of them after T. off: the clock of the page minus the time of the day
const hyp = Math.hypot, LATE = 5 /* seconds by which the last of a party walks behind the first */, ABREAST = 0.7 /* metres to the side of their way at which people walk next to each other */;

// How far the line from a to b stays from the line c to d, in metres; zero where they cross.
const side = (ax, az, bx, bz, x, z) => (bx - ax) * (z - az) - (bz - az) * (x - ax);
const off = (ax, az, bx, bz, x, z) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, u = l ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return hyp(ax + dx * u - x, az + dz * u - z); };
export function apart(a, b, c, d) {
  if (side(...a, ...b, ...c) * side(...a, ...b, ...d) < 0 && side(...c, ...d, ...a) * side(...c, ...d, ...b) < 0) return 0;
  return Math.min(off(...a, ...b, ...c), off(...a, ...b, ...d), off(...c, ...d, ...a), off(...c, ...d, ...b));
}

export class Kept {
  constructor(list) {
    this.list = list.map(({ line, r, until }) => { const X = line.map(p => p[0]), Z = line.map(p => p[1]); return { line: line.length > 1 ? line : [line[0], line[0]], r, until: until ?? Infinity, box: [Math.min(...X) - r, Math.min(...Z) - r, Math.max(...X) + r, Math.max(...Z) + r] }; });
  }
  // Whether the way from a to b comes nearer than `more` metres to the place.
  crosses(f, a, b, more = 0) {
    const [x0, z0, x1, z1] = f.box; if (Math.min(a[0], b[0]) > x1 + more || Math.max(a[0], b[0]) < x0 - more || Math.min(a[1], b[1]) > z1 + more || Math.max(a[1], b[1]) < z0 - more) return false;
    for (let i = 1; i < f.line.length; i++) if (apart(f.line[i - 1], f.line[i], a, b) < f.r + more) return true; return false;
  }
  holds(x, z) { const p = [x, z]; return this.list.some(f => this.crosses(f, p, p)); }
  bars(segs, T, clock = 0) {
    for (const f of this.list) {
      const end = f.until - clock + 1; if (T > end) continue;
      for (const s of segs) {
        if (s.stand) {
          if (s.inside || s.t1 < T || s.t0 > end) continue;
          for (const [k, A] of s.at.entries()) { if (!A) continue; const p = [A.seat?.x ?? A.x, A.seat?.z ?? A.z], F = s.from?.[k]; if (this.crosses(f, F?.x === undefined ? p : [F.x, F.z], p)) return true; }
        } else for (let i = 0; i < s.n - 1; i++) if (s.T[i + 1] > T - LATE && s.T[i] < end && this.crosses(f, [s.X[i], s.Z[i]], [s.X[i + 1], s.Z[i + 1]], ABREAST)) return true;
      }
    }
    return false;
  }
}

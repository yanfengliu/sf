// Inside the single horseshoe arch are two roads. The west portal
// stands at zero. Upper traffic travels back towards that entrance.
import { STY } from '../../src/world/assets/landmarks/styles.js';
import * as tube from './tunnel.js';

function row(u) {
  const top = tube.height(u, true), low = tube.height(u, false);
  const g = tube.spread(u), near = Math.min(u, tube.span - u);
  // At the portals the flared faces have their own taller ellipse.
  const mouth = Math.max(0, 1 - Math.max(0, near - 1.5) / 10);
  const wide = Math.max(0, 1 - Math.max(0, tube.span - u - 1.5) / 36);
  return {
    u, top, low, mid: .54 * g,
    w: 12.04 - .39 * mouth + 1.60 * wide,
    hinge: top + 2.85 - 1.69 * mouth,
    rise: 6.4 + 2.26 * mouth + .9 * wide,
  };
}

// The rubbed lower panels sit behind a raised curb. Keep glazing and
// light housings outside the clear carriageway even in the outer lanes.
function section(e) {
  const { w, mid, rise, hinge } = e;
  const arch = [];
  for (let j = 0; j <= 26; j++) {
    const a = Math.PI * j / 26;
    arch.push([mid + w * Math.cos(a), hinge + rise * Math.sin(a)]);
  }
  return arch;
}

export function bore(G) {
  const [x, z] = tube.locate(0);
  G.at(x, 0, z, Math.atan2(tube.s, tube.c));
  const span = tube.span;
  const cuts = [0, 1.5, 3.5, 7.5, 11.5];
  for (let u = 16; u < span - 12; u += 5) cuts.push(u);
  cuts.push(span - 11.5, span - 7.5, span - 3.5, span - 1.5, span);
  const path = cuts.map(row);

  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const band = (colour, sty, p, q, r, s, ex = 0, road = false) => {
      const scale = sty === STY.tile ? 2 : 1;
      const uv = v => road ? v[0] - v[2] : v[1] * scale;
      G.use(colour, { sty, ex });
      G.quad8(b.u, r[1], r[0], a.u, p[1], p[0], a.u, q[1], q[0], b.u, s[1], s[0],
        b.u * scale, uv(r), a.u * scale, uv(p), a.u * scale, uv(q), b.u * scale, uv(s));
    };
    const strip = (col, sty, build, ex = 0, road = false) => band(col, sty, ...build(a), ...build(b), ex, road);
    const A = section(a), B = section(b);
    for (let j = 1; j < A.length; j++) {
      const colour = j < 4 || j > 23 ? 0x938675 : j === 4 || j === 23 ? 0x625c52 : 0x403d36;
      band(colour, STY.tile, A[j - 1], A[j], B[j - 1], B[j], 18);
    }
    // The upper slab and the lower carriageway, each with five lanes.
    for (const upper of [true, false]) {
      strip(upper ? 0x7b7972 : 0x676864, STY.lanes5, e => {
        const m = tube.offset(e.u, upper), y = upper ? e.top : e.low;
        return [[e.mid - e.w, y, m], [e.mid + e.w, y, m]];
      }, 23, true);
      for (const d of [-1, 1]) {
        const wall = (material, style, y0, y1, ex) => strip(material, style, e => {
          const t = e.mid + d * e.w, v = [[t, y0(e)], [t, y1(e)]];
          return d > 0 ? v : v.reverse();
        }, ex);
        const y = e => upper ? e.top : e.low;
        wall(0x78766c, STY.concrete, y, e => y(e) + .86, 21);
        wall(0x455953, STY.metal, e => y(e) + .86, e => y(e) + 1.03, 19);
        wall(0xe2cfa8, STY.tile, e => y(e) + 1.03, e => upper ? e.hinge : e.top - 1.03, 36);
        const lip = (e, back, up) => [e.mid + d * (e.w - back), y(e) + up];
        for (const [x, z, X, Z] of [[.74, 0, .72, .24], [.72, .24, 0, .24]]) {
          strip(0xbeb9a5, STY.concrete, e => {
            const v = [lip(e, x, z), lip(e, X, Z)];
            return d > 0 ? v : v.reverse();
          }, 28);
        }
      }
    }
    strip(0x6c6b65, STY.formwork, e => [[e.mid + e.w, e.top - 1.03], [e.mid - e.w, e.top - 1.03]], 24);
    // Longitudinal light channels on both levels. Leave the recess visible
    // from the far end, with each narrow strip set below the dark housing.
    if (a.u < 3.5 || b.u > span - 3.5) continue;
    for (const d of [-1, 1]) for (const upper of [false, true]) {
      for (const t of upper ? [6.6, 8.35, 9.77] : [6.9, 9.2]) {
        const pos = (e, side, up) => {
          const y = upper ? e.hinge + e.rise * Math.sqrt(1 - (t / e.w) ** 2) : e.top - 1.03;
          return [e.mid + d * t + side, y - .52 + up];
        };
        strip(0x47463d, STY.metal, e => [pos(e, .26, .03), pos(e, -.26, .03)]);
        // Lamp housing and suspension lugs under the tiled arch.
        for (const e of [a, ...(b.u === span - 3.5 ? [b] : [])]) {
          const [l, h] = pos(e, 0, 0);
          G.use(0x544c3d, { sty: STY.metal });
          G.box(e.u - .05, h + .035, l - .065, e.u + .05, h + .66, l + .065);
        }
        strip(0xffdf97, STY.smooth, e => [pos(e, .143, 0), pos(e, -.143, 0)], 132);
      }
    }
  }
  // Beyond the east face the westbound slab is deeper than the
  // tunnel floor. Close the diaphragm visible from the lower road.
  const e = path.at(-1);
  G.use(0x6b685f, { sty: STY.formwork, ex: 19 });
  G.box(span - .23, e.top - 2.15, e.mid - e.w, span + .04, e.top - .91, e.mid + e.w, '');
  G.at();
}

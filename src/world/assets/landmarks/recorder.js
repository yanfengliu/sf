import { Geo } from './mesh.js';
import { collect } from './hoists.js';
import { Lines } from './members.js';
import { Shines } from './shines.js';
import { numbers } from './clock.numbers.js';
import { table } from './styles.js';
import { flat } from '../../flat.js';

// What a landmark's code talks to when a helper builds it (sets.js): the same calls as on the page (context.js), but everything is only written down. Context.play() makes it real.
export class Recorder extends Shines {
  // near: for a landmark that comes and go (stream.js), which of its two versions is wanted.
  constructor(near = true) { super(); this.near = near; }
  tiles = []; meshes = []; lines = []; flags = []; specials = []; clocks = []; page = false;
  get e() { this.page = true; throw new Error('this landmark needs the page itself (ctx.e)'); } // then the page builds the whole set, as slowly as before
  tile(x, y, z, r, span = 1) { return this.tiles.push({ at: [x, y, z], r, span }); }
  same(ref, dx, dy, dz) { return this.tiles.push({ ref, d: [dx, dy, dz] }); }
  geo(tile = 0, cap = 1 << 13) { return new Geo(cap).setTile(tile); }
  thin() { return new Lines(); }
  put(name, geo, { mat, ...opt } = {}) { if (mat) return this.e; if (geo instanceof Geo) { if (geo.hoists) collect(geo, this.flags); if (!geo.m) return null; geo = geo.build(); } this.meshes.push({ name, geo: flat(geo), opt }); return null; }
  wires(name, { A, B, K, n }, opt) { if (n) this.lines.push({ name, lines: { A: A.slice(0, n * 4), B: B.slice(0, n * 4), K: K.slice(0, n), n }, opt }); }
  hands(name, faces, col) { this.clocks.push({ name, faces: numbers(faces), col }); return null; }
  special(kind, name, data, opt = {}) { this.specials.push({ kind, name, data, opt }); return null; }
  // One landmark of a region's list: all it has put up in one set of buffers, a piece for each put().
  single() {
    const M = this.meshes, n = M.length, start = new Uint32Array(n), count = new Uint32Array(n), ball = new Float32Array(n * 4), feature = new Float32Array(n), until = new Float32Array(n); let nv = 0, ni = 0; for (const m of M) { nv += m.geo.parts[0][1].length / 3; ni += m.geo.index.length; }
    const out = { position: new Float32Array(nv * 3), normal: new Int8Array(nv * 4), uv: new Float32Array(nv * 2), aCol: new Uint8Array(nv * 4), aTag: new Uint8Array(nv * 4), index: new Uint32Array(ni) }; let v = 0, f = 0;
    M.forEach(({ geo, opt }, i) => { for (const [k, a, size] of geo.parts) out[k].set(a, v * size); const I = geo.index; for (let j = 0; j < I.length; j++) out.index[f + j] = I[j] + v; start[i] = f; count[i] = I.length; ball.set(geo.ball, i * 4); feature[i] = opt.feature ?? 0; until[i] = opt.until ?? 0; f += I.length; v += geo.parts[0][1].length / 3; });
    const lines = this.lines.length ? { A: new Float32Array(this.lines.reduce((k, l) => k + l.lines.n, 0) * 4), B: null, K: null, n: 0 } : null; if (lines) { lines.B = new Float32Array(lines.A.length); lines.K = new Uint32Array(lines.A.length / 4); for (const { lines: { A, B, K, n }, opt } of this.lines) { lines.A.set(A, lines.n * 4); lines.B.set(B, lines.n * 4); for (let i = 0; i < n; i++) lines.B[(lines.n + i) * 4 + 3] = opt?.feature ?? 0; lines.K.set(K, lines.n); lines.n += n; } lines.square = this.lines.every(l => l.opt?.round === false); }
    return { ...out, start, count, ball, feature, until, names: M.map(m => m.name), styles: table.map(r => Array.from(r)), lines, flags: this.flags, ...(this.specials.length && { specials: this.specials }), hands: this.clocks, lights: this.lights };
  }
  out() { return this.page ? { page: true } : { tiles: this.tiles, styles: table.map(r => Array.from(r)), meshes: this.meshes, wires: this.lines, flags: this.flags, specials: this.specials, hands: this.clocks, lights: this.lights }; }
}

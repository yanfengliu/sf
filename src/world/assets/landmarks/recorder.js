import { Geo } from './mesh.js';
import { Lines } from './members.js';
import { Shines } from './shines.js';
import { numbers } from './clock.numbers.js';
import { table } from './styles.js';
import { flat } from '../../flat.js';

// What a landmark's code talks to when a helper builds it (sets.js): the same calls as on the page (context.js), but everything is only written down. Context.play() makes it real.
export class Recorder extends Shines {
  tiles = []; meshes = []; lines = []; specials = []; clocks = []; page = false;
  get e() { this.page = true; throw new Error('this landmark needs the page itself (ctx.e)'); } // then the page builds the whole set, as slowly as before
  tile(x, y, z, r, span = 1) { return this.tiles.push({ at: [x, y, z], r, span }); }
  same(ref, dx, dy, dz) { return this.tiles.push({ ref, d: [dx, dy, dz] }); }
  geo(tile = 0, cap = 1 << 13) { return new Geo(cap).setTile(tile); }
  thin() { return new Lines(); }
  put(name, geo, { mat, ...opt } = {}) { if (mat) return this.e; if (geo instanceof Geo) { if (!geo.n) return null; geo = geo.build(); } this.meshes.push({ name, geo: flat(geo), opt }); return null; }
  wires(name, { A, B, K, n }, opt) { if (n) this.lines.push({ name, lines: { A: A.slice(0, n * 4), B: B.slice(0, n * 4), K: K.slice(0, n), n }, opt }); }
  hands(name, faces, col) { this.clocks.push({ name, faces: numbers(faces), col }); return null; }
  special(kind, name, data, opt = {}) { this.specials.push({ kind, name, data, opt }); return null; }
  out() { return this.page ? { page: true } : { tiles: this.tiles, styles: table.map(r => Array.from(r)), meshes: this.meshes, wires: this.lines, specials: this.specials, hands: this.clocks, lights: this.lights }; }
}

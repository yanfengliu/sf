// What the grown streets put on every square metre, out of the very files the page reads: 0 roadway, 1 sidewalk, 2 lot, 3 and 4 islands, 255 nothing known.
import fs from 'node:fs'; import { unpack } from '../pack.mjs'; import { MARGIN } from '../../../src/world/ground/facts.js';
const X0 = -9780, Z0 = -3540, W = 1040, H = 1320, DIR = 'public/world/sheets';
export class Grown {
  async open() { this.of = new Map(); await Promise.all(fs.readdirSync(DIR).filter(d => /^[A-O]\d+$/.test(d) && fs.existsSync(`${DIR}/${d}/ground.bin`)).map(async d => { const [o] = await unpack(fs.readFileSync(`${DIR}/${d}/ground.bin`)), a = o.data.what?.array, n = W + 2 * MARGIN; if (!a) return; if (a.length !== n * (H + 2 * MARGIN)) throw new Error(`the kinds of sheet ${d} have a size nobody expects: ${a.length}`); this.of.set(d, { a, n, x: X0 + (d.charCodeAt(0) - 65) * W - MARGIN, z: Z0 + (d.slice(1) - 1) * H - MARGIN }); })); return this; }
  at(x, z) { const s = this.of.get('ABCDEFGHIJKLMNO'[Math.floor((x - X0) / W)] + (Math.floor((z - Z0) / H) + 1)); return s ? s.a[Math.floor(z - s.z) * s.n + Math.floor(x - s.x)] ?? 255 : 255; }
}

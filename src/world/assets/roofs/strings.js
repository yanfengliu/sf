// The strings of small lamps over some terraces, once it is dark. Each hangs in a bow along a cable of its own (lines.js) and is drawn as the lamps on the Bay Bridge are (../../../engine/ropes.js): as bright as it is however far away, single lamps from close by.
// Which of them burn follows from the hour and from the terrace, by the same rule by which things on the terrace are lit (under() in far.js).
import { Ropes } from '../../../engine/ropes.js';
import { homesLit, nightHour } from '../../buildings/lights.js';

const ROOM = 3072, FINE = 10, REACH = 1400, CD = 7, EVERY = 0.46, SIZE = 0.05, STEP = 25; // pieces there is room for; pieces of a string nearby; metres to which strings are drawn; candelas a metre; metres from lamp to lamp; size of a lamp; metres the eye may go before they are gathered anew

export const decksLit = sun => Math.min(1, homesLit(nightHour(sun)) * 2);

export class Strings {
  constructor(engine) {
    this.engine = engine; this.at = null; this.share = -1; this.ropes = new Ropes(engine, Array.from({ length: ROOM }, () => ({ a: [0, -1e4, 0], b: [0, -1e4, 0], at: 0, cd: CD, every: EVERY, size: SIZE, still: true })), [1.55, 0.88, 0.36]);
    const g = this.geo = this.ropes.mesh.geometry; this.A = g.getAttribute('aA'); this.B = g.getAttribute('aB'); this.lux = this.A.array[3]; g.instanceCount = 0; this.ropes.mesh.name = 'asset-roofs-strings';
  }
  async build() { await this.ropes.build(); this.engine.glows.push(this); }
  // Gathers the strings around the eye, nearest first, when the blocks, the hour or the eye have changed.
  gather(blocks, eye, zoom, stale) {
    const s = this.engine.skyU?.uSunDir?.value; if (!s) return; const share = Math.round(decksLit(s) * 50) / 50, a = this.at; if (!stale && a && share === this.share && zoom === this.zoom && Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z) < STEP) return;
    this.at = { x: eye.x, y: eye.y, z: eye.z }; this.share = share; this.zoom = zoom; const list = []; for (const b of blocks) { if (!b.strings?.length || Math.hypot(b.ball[0] - eye.x, b.ball[1] - eye.y, b.ball[2] - eye.z) - b.ball[3] > REACH / zoom) continue; for (const q of b.strings) if (q.glow <= share) list.push([Math.hypot(q.a[0] - eye.x, q.a[1] - eye.y, q.a[2] - eye.z) * zoom, q]); }
    list.sort((p, q) => p[0] - q[0]); let n = 0; const A = this.A.array, B = this.B.array, on = (q, t) => [q.a[0] + (q.b[0] - q.a[0]) * t, q.a[1] + (q.b[1] - q.a[1]) * t - q.dip * 4 * t * (1 - t) - 0.05, q.a[2] + (q.b[2] - q.a[2]) * t];
    for (const [d, q] of list) { if (d >= REACH) break; const m = d < 60 ? FINE : d < 200 ? 4 : 2; if (n + m > ROOM) break; let p = on(q, 0); for (let i = 0; i < m; i++, n++) { const e = on(q, (i + 1) / m); A.set(p, n * 4); B.set(e, n * 4); A[n * 4 + 3] = this.lux * Math.min(1, (REACH - d) / 500); p = e; } }
    this.geo.instanceCount = n; this.A.needsUpdate = this.B.needsUpdate = true;
  }
  prepare(dt) { this.ropes.prepare(dt); if (!this.geo.instanceCount) this.ropes.mesh.visible = false; }
}

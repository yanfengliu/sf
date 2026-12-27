// Who has the dog along, read from what the residents near the camera are doing. Runs in the helper of the page (../life/near.worker.js); the dogs themselves are in dogs.js.
//   const W = new Walkies();  W.set(spots)      spots: the list of play.json, for the grounds where dogs may run free
//   W.list(stream)                              → { dogs: Float64Array [slot, whose, how …], runs: [[slot, [x, z, …]] …] }      how: 0 on the leash, 1 let off it; runs: points a free dog can run to, sent once. Only every fourth time, about once a second; {} in between
// In the files somebody goes out "because of the dog" and stays somewhere "with the dog"; the way back only says "home". Whoever goes home right after one of these still has the dog.
import { roll } from '../../life/rand.js'; import { WHY, act } from '../../life/acts.js'; import { END } from '../life/net.js';
const DOG = act.dog, FOR = WHY.indexOf('dog'), HOME = WHY.indexOf('home'), SOON = 40 * 60, FAR = 26, hyp = Math.hypot;
export class Walkies {
  constructor() { this.grounds = []; this.sent = new Map(); this.of = null; this.turn = 0; }
  set(spots) { this.grounds = (spots ?? []).filter(s => s[0] === 'dogs').map(([, x, z, t, L, W]) => ({ x, z, c: Math.cos(t), s: Math.sin(t), L: L / 2 - 0.8, W: W / 2 - 0.8 })); }
  ground(x, z) { return this.grounds.find(g => { const u = x - g.x, v = z - g.z; return Math.abs(u * g.c + v * g.s) < g.L && Math.abs(v * g.c - u * g.s) < g.W; }); }
  // Is a dog along on this way or stay? The item before the way home may lie in the file of another hour or of the next sheet.
  with({ f, i, walk }) { return walk ? f.W.wy[i] === FOR || f.W.wx[i] === DOG : f.S.sx[i] === DOG; }
  along(S, it, id) {
    if (this.with(it)) return true; const t = it.walk && it.f.W.wy[it.i] === HOME ? it.f.W.wt[it.i] : null; if (t === null) return false; let best = null, at = t - SOON;
    for (const f of S.files.values()) { const l = f.by.get(id); if (l === undefined) continue; for (const k of typeof l === 'number' ? [l] : l) { const q = k < 0 ? { f, i: -1 - k, walk: false } : { f, i: k, walk: true }, T = k < 0 ? f.S.st[q.i] : f.W.wt[k]; if (T < t && T >= at) { at = T; best = q; } } } return !!best && this.with(best);
  }
  room(g, q, id) { const { S } = g.it.f, n = g.sheet.net, A = S.sp[g.it.i], G = this.ground(q.x, q.z), all = [], out = []; if (!G || S.sk[g.it.i] !== END.area || A >= n.tarea) return out; for (let c = n.afirst[A]; c < n.afirst[A + 1]; c++) { if (n.cside[c] < 80) continue; const x = n.cxz[c * 2] + g.sheet.x, z = n.cxz[c * 2 + 1] + g.sheet.z; if (hyp(x - q.x, z - q.z) < FAR && this.ground(x, z) === G) all.push(x, z); } for (let j = 0; j < 20 && all.length > 8; j++) { const k = Math.floor(roll(31, 'runs to', id, j) * all.length / 2) * 2; out.push(all[k], all[k + 1]); } return out; }
  list(S) {
    if (this.of !== S.parties) { this.of = S.parties; this.sent.clear(); this.turn = 0; } if (this.turn++ % 4) return {}; const dogs = [], runs = [], here = new Set();
    for (const g of S.parties) { const p = g.who[0]; if (!p || p.slot < 0 || p.party !== g) continue; g.dog ??= this.along(S, g.it, p.id); if (!g.dog) continue; let how = 0; if (!g.it.walk && this.grounds.length) { const was = this.sent.get(p.slot); if (was?.g === g) how = was.how; else { const q = S.shown(p, S.T); if (q) { const l = this.room(g, q, p.id); how = l.length > 8 ? 1 : 0; this.sent.set(p.slot, { g, how }); if (how) runs.push([p.slot, l]); } } here.add(p.slot); } dogs.push(p.slot, p.id, how); }
    for (const s of [...this.sent.keys()]) if (!here.has(s)) this.sent.delete(s); return { dogs: Float64Array.from(dogs), runs };
  }
}

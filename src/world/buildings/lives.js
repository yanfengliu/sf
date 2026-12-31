// Which painted windows burn at which hour follows from a number of their own that chance has drawn (lights.js). Where it is known who lives in a house, its windows get numbers with which they burn when somebody there needs light (tools/life/athome.mjs --panes writes them): then nothing goes on or off when one comes near and real rooms take the place of the painted ones.
//   await open(sf, soft) → what is to be called before every picture      once the first picture stands. soft: somebody is looking around already
// The far version of the houses gets its new numbers while the lens looks the other way, by day also where it is too far to see the difference. The near ones are built again and dissolve into those that stand there. For a film and for a still picture all of it is done at once.
// Without the file, and for a house that it does not know, everything stays with chance. Should a house have changed since the file was written, its windows burn by numbers that were meant for others, which is chance as well.
import { unpack } from '../pack.js';
const SOME = 24, FAR = 400; // houses in one picture; metres from which nobody can tell by day

export async function open(sf, soft = false, file = '/world/life/windows.bin') {
  const H = sf.homes, card = H?.column, engine = sf.engine; if (!card?.sd.buffer) return null; const r = await fetch(file); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) return null;
  const of = new Map(), L = numbers((await unpack(await r.arrayBuffer()))[0].data, H.recs, of); if (!of.size) return null; for (const [i, l] of of) H.recs[i].lives = l; // the rooms behind the windows get theirs with the record
  const wait = [], known = new Promise(ok => { let left = H.workers.length; H.numbers = m => { if (m.done) { if (!--left) ok(); return; } let o = 0; m.of.forEach((i, k) => { if (m.n[k] === (card.at[i + 1] - card.at[i]) * 4) wait.push([i, m.sd.subarray(o, o + m.n[k])]); o += m.n[k]; }); }; }); let all = false; known.then(() => { all = true; });
  for (const w of H.workers) w.postMessage({ lives: L });
  const near = () => { let old = 0; for (const [i, h] of H.near) if (!h.lives && H.recs[i].lives) { old++; if (!H.busy(i) && !H.asked.has(i)) H.anew(i); } return old; };
  if (!soft || sf.film) { await Promise.race([known, new Promise(ok => setTimeout(ok, 20000))]); write(engine, card, wait.splice(0)); near(); if (!soft) await H.settle(engine.camera.position, H.zoom); }
  let tick = 0, done = false; return () => {
    if (wait.length) { const m = engine.camera.matrixWorld.elements, day = engine.sky.sun.y > .02, now = [], b = H.ball; for (let k = wait.length - 1; k >= 0 && now.length < SOME; k--) { const q = wait[k][0] * 4, x = b[q] - m[12], y = b[q + 1] - m[13], z = b[q + 2] - m[14]; if (-(x * m[8] + y * m[9] + z * m[10]) > -b[q + 3] && !(day && x * x + y * y + z * z > FAR * FAR)) continue; now.push(wait[k]); wait[k] = wait[wait.length - 1]; wait.pop(); } write(engine, card, now); }
    if (!done && ++tick % 10 === 0) done = !near() && all;
  };
}
// The file as what the helpers take: { from, seeds }, house i has the numbers from[i] to from[i + 1]. of: is filled with house → its numbers.
export function numbers(data, recs, of = new Map()) {
  const [at, n, seed] = ['at', 'n', 'seed'].map(k => data[k].array ?? data[k]), by = new Map(), from = new Uint32Array(recs.length + 1), seeds = new Uint8Array(seed.length); let o = 0, m = 0; for (let k = 0; k < n.length; k++) { by.set(at[k * 2] + ',' + at[k * 2 + 1], seed.slice(o, o + n[k])); o += n[k]; }
  recs.forEach((r, i) => { const key = Math.round(r.o[0] * 4) + ',' + Math.round(r.o[1] * 4), l = by.get(key); if (l) { by.delete(key); of.set(i, l); seeds.set(l, m); m += l.length; } from[i + 1] = m; }); return { from, seeds };
}
// Through a buffer of its own: one that is written directly is copied again for every draw on Windows.
function write(engine, { at, sd }, list) {
  if (!list.length) return; const gl = engine.r.getContext(), all = new Uint8Array(list.reduce((s, [, a]) => s + a.length, 0)), b = gl.createBuffer(); let o = 0; for (const [, a] of list) { all.set(a, o); o += a.length; }
  gl.bindBuffer(gl.COPY_READ_BUFFER, b); gl.bufferData(gl.COPY_READ_BUFFER, all, gl.STATIC_DRAW); gl.bindBuffer(gl.COPY_WRITE_BUFFER, sd.buffer); o = 0; for (const [i, a] of list) { gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, o, at[i] * 4, a.length); o += a.length; } gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); gl.deleteBuffer(b);
}

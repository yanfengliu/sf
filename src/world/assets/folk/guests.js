// People who are not among those of the city and come only when a film asks for them: the family of the flat over Lombard Street (tools/bake/folk/family.mjs).
//   await crowd.invite(['Family_Grandmother'])      afterwards crowd.variant('Family_Grandmother') knows them like anybody else
// Nothing of theirs is loaded before that. The tables on the graphics card cannot grow, so everybody's are made once more in a helper, a little longer, and change places with the old ones between two pictures. All numbers of the others stay as they are (assemble.js), so nobody else changes.
import * as THREE from 'three';
import { WHO } from './assemble.js';
import { release, spend } from '../../../engine/batch.js';

const made = () => new Promise((ok, no) => { const w = new Worker(new URL('./guests.worker.js', import.meta.url), { type: 'module' }), end = (f, v) => { w.terminate(); f(v); }; w.onmessage = ({ data }) => data.error ? end(no, new Error(data.error)) : end(ok, data); w.onerror = e => end(no, new Error('guests.worker.js: ' + (e.message || 'it did not load'))); w.postMessage(0); });
export async function invite(L) {
  const t0 = performance.now(), { D, wear, more } = await made(); await L.sharpen(true); /* with a pump of its own: nobody may be drawing yet */ const pic = L.pic, N = L.items.length, n = N + more.length, F = n * 2, pics = [...wear, ...more], C = pic.array(512, F + n, 'rgba'), R = pic.array(512, F * 2, 'xy'), of = (...k) => pics.flatMap(d => k.map(q => d[q]));
  // Their pictures: everybody's in new arrays
  const jobs = [], was = pic.rush; pic.rush = true; const pump = setInterval(() => pic.flush(true), 6); try { jobs.push(pic.fill(C, 0, of('bodyC', 'headC')), pic.fill(R, 0, of('bodyN', 'headN')), pic.fill(R, F, of('bodyG', 'headG'))); for (let k = 0; k < n;) { if (!pics[k].hair) { k++; continue; } let e = k; while (e < n && pics[e].hair) e++; jobs.push(pic.fill(C, F + k, pics.slice(k, e).map(d => d.hair))); k = e; } await Promise.all(jobs); } finally { clearInterval(pump); pic.rush = was; }
  swap(L, D, C, R, F); console.log(`[sf] folk: ${more.length} guests after ${(performance.now() - t0).toFixed(0)} ms`); return L.guests;
}
// The old tables and pictures go, the new ones take their places in the same objects, so whoever draws with them need not know.
function swap(L, D, C, R, few) {
  const put = (t, data, w, keep) => { t.dispose(); t.image = { data, width: w, height: data.length / 4 / w }; if (!keep) spend(t); t.needsUpdate = true; }; put(L.tPt, D.pt, L.wide); put(L.tBw, D.bw, L.wide); put(L.tRg, D.rg, L.wide); put(L.tMu, D.mu, L.wide); put(L.tSh, D.sh, L.wide); put(L.tWho, D.who, WHO, true);
  const g = L.geo, I = new THREE.BufferAttribute(D.I, 4); I.gpuType = THREE.IntType; g.dispose(); g.setAttribute('aI', I); g.setAttribute('aUv', new THREE.BufferAttribute(D.UV, 2, true)); g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(D.vertices), 1)); g.setIndex(new THREE.BufferAttribute(D.idx, 1)); release(g);
  const gl = L.pic.gl, { C: c, N: r } = L.small, large = [...L.big.groups.flatMap(q => [q.C, q.N]), L.big.H]; for (const [old, now] of [[c, C], [r, R]]) { const t = old.sourceTexture; for (const q of large) if (q.sourceTexture === t) q.sourceTexture = now.sourceTexture; /* large ones nobody has needed yet show the small ones */ old.sourceTexture = now.sourceTexture; old.info = now.info; gl.deleteTexture(t); } L.few.value = few;
  L.points = D.points; L.guests = D.came.map((p, j) => ({ ...p, it: D.guests[j], file: 'family.bin', at: j })); for (const p of L.guests) L.by[p.id] = p;
}

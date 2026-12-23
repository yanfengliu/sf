// Turns motion-captured clips into plain tracks on our skeleton: rotation of every bone relative to its parent, starting from the common bind pose.
//   node tools/bake/folk/clips.mjs [name regex]       results: .cache/folk/clips/<name>.json
import fs from 'node:fs'; import path from 'node:path'; import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
import { readFbx, THREE } from './fbx.mjs'; import { BONES, BIPED, PARENT, MOVED } from '../../../src/world/assets/folk/rig.js'; import { RAW, common } from './bind.mjs'; import { ROOT } from '../../data/lib.mjs';
const OUT = path.join(ROOT, '.cache/folk/clips');
function convert(file) {
  const o = readFbx(file), clip = o.animations.reduce((a, b) => !a || b.tracks.length > a.tracks.length ? b : a, null), mix = new THREE.AnimationMixer(o); mix.clipAction(clip).play(); const by = {}; o.traverse(b => { by[b.name] = b; }); const B = common(), names = BONES.slice(0, MOVED).map(b => b[0]), fps = 30, n = Math.max(2, Math.round(clip.duration * fps) + 1), rot = [], pel = [], pts = [], q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(); const W = names.map(() => new THREE.Quaternion());
  for (let f = 0; f < n; f++) {
    mix.setTime(Math.min(clip.duration - 1e-4, f / fps)); o.updateMatrixWorld(true); names.forEach((k, i) => { const b = by[BIPED[k]]; if (!b) { W[i].identity(); if (PARENT[i] >= 0) W[i].copy(W[PARENT[i]]); return; } b.matrixWorld.decompose(p, q, s); W[i].copy(q).multiply(B[k].clone().invert()); });
    names.forEach((k, i) => { const l = PARENT[i] < 0 ? W[i].clone() : W[PARENT[i]].clone().invert().multiply(W[i]); if (k.startsWith('eye')) l.identity(); rot.push(...l.normalize().toArray().map(v => +v.toFixed(5))); });
    by[BIPED.pelvis].getWorldPosition(p); pel.push(...p.multiplyScalar(0.01).toArray().map(v => +v.toFixed(5))); for (const k of ['footL', 'toeL', 'footR', 'toeR', 'handL', 'handR', 'head']) { by[BIPED[k]].getWorldPosition(p); pts.push(...p.multiplyScalar(0.01).toArray().map(v => +v.toFixed(4))); }
  }
  return { name: path.basename(file).replace('.max.fbx', ''), fps, n, dur: clip.duration, rot, pel, pts };
}
if (isMainThread) {
  const re = new RegExp(process.argv[2] || '.'), D = path.join(RAW, 'Animations'), L = fs.readdirSync(D).flatMap(d => fs.readdirSync(path.join(D, d)).map(f => path.join(D, d, f))).filter(f => re.test(path.basename(f))); fs.mkdirSync(OUT, { recursive: true }); common(); const Q = L.slice(), t0 = Date.now(); let done = 0;
  await Promise.all(Array.from({ length: Math.min(16, Q.length) }, () => new Promise(ok => { const w = new Worker(fileURLToPath(import.meta.url)); const next = () => { const f = Q.shift(); if (!f) { w.postMessage(null); ok(); } else w.postMessage(f); }; w.on('message', m => { if (m.err) console.log('FAILED', m.err); done++; next(); }); w.on('error', e => { console.log('worker', e.message); ok(); }); next(); })));
  console.log(done, 'clips', ((Date.now() - t0) / 1000).toFixed(1), 's');
} else parentPort.on('message', f => { if (!f) process.exit(0); try { const c = convert(f); fs.writeFileSync(path.join(OUT, c.name + '.json'), JSON.stringify(c)); parentPort.postMessage({}); } catch (e) { parentPort.postMessage({ err: f + ' ' + e.message }); } });

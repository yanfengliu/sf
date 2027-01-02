// node tools/sunmaptest.mjs     the numbers of the landmarks' sunlight maps (src/world/assets/landmarks/sunmap.js, tags.js): enough for all famous buildings of the city with a dozen to spare, and each one comes back whole from the bytes of a corner
import fs from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { retag } from '../src/world/assets/landmarks/tags.js';
let wrong = 0, n = 0; const ok = (what, right, saw) => { n++; if (!right) { wrong++; console.log('WRONG ', what, saw === undefined ? '' : JSON.stringify(saw)); } };
const ROOT = fileURLToPath(new URL('..', import.meta.url)), text = f => fs.readFileSync(ROOT + 'src/world/assets/landmarks/' + f, 'utf8'), MAPS = +/export const MAPS = (\d+)/.exec(text('material.js'))[1], LATE = +/export const LATE = (\d+)/.exec(text('sunmap.js'))[1], SMALL = +/export const SMALL = (\d+)/.exec(text('stream.js'))[1];
// The same rule as in stream.js: what is flat or small has no map of its own.
let many = 0; for (const r of fs.readdirSync(ROOT + 'regions')) { const f = `${ROOT}regions/${r}/famous.js`; if (fs.existsSync(f)) many += (await import(pathToFileURL(f))).default.filter(q => !(q.flat || Math.hypot(q.r, q.top / 2) < SMALL)).length; }
ok('the catalogue and a dozen more fit', many + 12 <= MAPS - LATE, { many, room: MAPS - LATE });
ok('Geo keeps five bits for the map, so the sets end where the others begin', LATE === 32, LATE);
// what TAGS reads in the shader
const read = ([s, b, c]) => ({ style: s + (b & 3) * 256, tile: (b >> 2) + (c >> 6) * 64, seed: c & 63 }), S = [0, 1000, 513, 7]; let bad = 0;
for (let id = 1; id < MAPS; id++) for (const [s, seed] of [[1, 0], [2, 63], [3, 41]]) { const T = new Uint8Array(32).fill(id), A = new Uint8Array([s, 9, seed, 200]), q = read(retag(A, S, T)); if (q.style !== S[s] || q.tile !== id || q.seed !== seed || A[3] !== 200) bad++; }
ok('every number, style and seed comes back whole', !bad, bad);
{ const A = new Uint8Array([5, 17, 12, 0]), q = read(retag(A)); ok('a set without a table keeps its own number', q.style === 5 && q.tile === 17 && q.seed === 12, q); }
console.log(wrong ? `${wrong} of ${n} wrong` : `all ${n} right: ${many} landmarks with a map of their own, room for ${MAPS - LATE}`); process.exitCode = wrong ? 1 : 0;

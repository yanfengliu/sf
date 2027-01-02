// A helper that makes one stem of the song
import { parentPort } from 'node:worker_threads'; import { make } from './stems.mjs';
parentPort.on('message', ({ stem, early }) => { const t0 = performance.now(); try { const q = make(stem, early), move = [q.S.L.buffer, q.S.R.buffer]; for (const v of Object.values(q.voices)) move.push(v.L.buffer, v.R.buffer); parentPort.postMessage({ stem, ...q, took: performance.now() - t0 }, move); } catch (e) { parentPort.postMessage({ stem, error: e.stack }); } });

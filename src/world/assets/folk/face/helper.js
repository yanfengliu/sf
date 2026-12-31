// The one helper that works out near heads for the page (build.worker.js), and how long anybody waits for it.
// If it breaks down, or says nothing for half a minute while somebody waits, it is ended and forgotten, and the next wish starts another. A second one that says nothing either is the last for five minutes. After a minute without work it ends, because it keeps a copy of all bodies.
export const LIMIT = 30000, REST = 60000, PAUSE = 300000, AGAIN = 10000; // AGAIN: what failed is asked for again after so long
const helper = { last: 0, open: new Map(), w: null, end: 0, mute: 0, back: 0 };
const gone = e => { clearTimeout(helper.end); helper.w?.terminate(); helper.w = null; const L = [...helper.open.values()]; helper.open.clear(); for (const q of L) q.no(e); };
// Counted from the first wish or the last answer: more wishes do not put it off
const watch = () => { clearTimeout(helper.end); helper.end = helper.open.size ? setTimeout(() => { helper.back = ++helper.mute > 1 ? performance.now() + PAUSE : 0; gone(new Error('face/build.worker.js says nothing')); }, LIMIT) : setTimeout(gone, REST); };
export const ask = (job, args) => new Promise((ok, no) => {
  if (performance.now() < helper.back) { no(new Error('face/build.worker.js said nothing twice')); return; }
  if (!helper.w) { const w = helper.w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: { id, out, error } }) => { if (helper.w !== w) return; const q = helper.open.get(id); helper.open.delete(id); helper.mute = helper.back = 0; watch(); if (error) q?.no(new Error(error)); else q?.ok(out); }; w.onerror = e => { if (helper.w === w) gone(new Error('face/build.worker.js: ' + (e.message || 'it did not load'))); }; }
  helper.open.set(++helper.last, { ok, no }); if (helper.open.size === 1) watch(); helper.w.postMessage({ id: helper.last, job, args }); });
// Waits for something, but not longer than ms
export const soon = (p, ms = LIMIT) => { let t; return Promise.race([p, new Promise(r => { t = setTimeout(r, Math.max(0, ms)); })]).finally(() => clearTimeout(t)); };

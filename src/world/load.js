// The crew: a few helpers off the main thread, so that the page stays free to draw while the city arrives.
//   load(name, job)   fetches and unpacks a file of public/world     -> what the job of that name in load.worker.js makes of it; without a job the unpacked items
//   work(job, args)   builds models: cars, cable cars, street things -> see models.js
// Earlier requests come first, except those marked as urgent. early() asks for a file or a picture long before the part that wants it runs; that part's own load() or picture() then gets what is already on its way.
const crew = [], wait = [], asked = new Map(); let next = 0; export const diary = []; // [what, asked, begun, done] in ms since the page was opened
const most = Math.max(2, Math.min(10, (navigator.hardwareConcurrency || 4) - 2));
// The first yard on Hyde Street needs the same street tiles. Pass the packed
// file on once, or release it with the loading crew if the visitor goes elsewhere.
let streets = null;
function retire(w) {
  clearTimeout(w.rest);
  const i = crew.indexOf(w);
  if (i < 0) return;
  crew.splice(i, 1); w.terminate();
  if (!crew.length) streets = null;
}
// Start the ground files and the lettering that model builders wait on
// while their helpers are still arriving.
// A helper still owns its slot, unpacks the bytes and can retry its usual
// download if the early request fails.
const initial = { streets: 'streets.bin', land: 'land.bin', roads: 'roads.bin', plain: 'decals.bin' };
async function firstFile(w, m) {
  let bytes;
  try {
    const r = await fetch('/world/' + m.name, { priority: 'high' });
    if (r.ok && !/html/.test(r.headers.get('content-type') || '')) bytes = await r.arrayBuffer();
  } catch {}
  if (w.busy !== m.id) return; // the helper failed to start
  if (bytes) w.postMessage({ ...m, packed: bytes }, [bytes]);
  else w.postMessage(m);
}
function feed() {
  while (wait.length) {
    let w = crew.find(q => !q.busy);
    if (!w) {
      if (crew.length >= most) return;
      w = new Worker(new URL('./load.worker.js', import.meta.url), { type: 'module' });
      crew.push(w);
      w.onmessage = ({ data }) => {
        if (data.id !== w.busy) return;
        w.busy = 0; clearTimeout(w.rest);
        w.rest = setTimeout(() => retire(w), 8000);
        if (data.streets) streets = data.streets;
        const q = asked.get(data.id); asked.delete(data.id); feed();
        diary.push([q.what, q.t, q.t1, performance.now()].map(v => typeof v === 'number' ? Math.round(v) : v));
        if (data.error) q.no(new Error(data.error)); else q.ok(data.out);
      };
      w.onerror = e => {
        const q = asked.get(w.busy);
        asked.delete(w.busy); w.busy = 0; retire(w);
        q?.no(new Error('loading helper: ' + e.message));
        feed();
      };
    }
    const m = wait.shift(); clearTimeout(w.rest); w.busy = m.id; asked.get(m.id).t1 = performance.now();
    if (m.job === 'lots' && streets) {
      w.postMessage({ ...m, args: { ...m.args, streets } }, [streets]);
      streets = null;
    } else if (m.name && m.name === initial[m.job]) firstFile(w, m);
    else w.postMessage(m);
  }
}
const ask = (m, urgent) => new Promise((ok, no) => { m.id = ++next; asked.set(m.id, { ok, no, what: m.name ?? `${m.job} ${m.args.name ?? m.args.number ?? ''}`, t: performance.now() }); if (urgent) wait.unshift(m); else wait.push(m); feed(); });
const kept = new Map(), take = name => { const p = kept.get(name); kept.delete(name); return p; }, keep = (name, p) => { p.catch(() => {}); kept.set(name, p); };
export const early = (name, job = 'plain') => keep(name, /\.bin$/.test(name) ? ask({ name, job }) : ask({ name, job: 'picture' }));
export const load = (name, job = 'plain', { urgent = false, args } = {}) => take(name) ?? ask({ name, job, args }, urgent);
export const work = (job, args, { urgent = false } = {}) => ask({ job, args }, urgent);
// Decoded and turned upside down (the way the graphics card counts rows) by a helper: on the main thread the turning alone costs a fifth of a second. -> ImageBitmap, or null when there is no such file
export const picture = name => take(name) ?? ask({ name, job: 'picture' });

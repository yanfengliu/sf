// The animals of the San Francisco Zoo: bones, skin and coat grown from rules (zoo/grow.js, in a helper), moved by the clock alone (zoo/moves.js). Notes: docs/work/zoo.md.
// open(sf): puts the herd of the African Savanna into the meadow, by the plain numbers of regions/lake-merced/zoo/places.js.
const MAX = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2)) /* a small computer keeps two hands free for the page */, FINE = 2; let helpers = [], queue = [], ids = 0; const wait = new Map();
function helper() { const w = new Worker(new URL('./zoo/grow.worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { const p = wait.get(data.id); wait.delete(data.id); w.busy = false; next(); if (data.error) p.no(new Error(data.error)); else p.ok(data.animal); }; w.onerror = e => { for (const p of wait.values()) p.no(new Error(e.message)); wait.clear(); }; return w; }
function next() { if (!queue.length) { if (!wait.size) { for (const w of helpers) w.terminate(); helpers = []; } return; } let w = helpers.find(w => !w.busy); if (!w) { if (helpers.length >= MAX) return; helpers.push(w = helper()); } const q = queue.shift(); w.busy = true; w.postMessage(q); next(); }
// What grow() makes of a wish, away from the page. The helpers go when nothing is left to do
export const grown = o => new Promise((ok, no) => { const id = ++ids; wait.set(id, { ok, no }); queue.push({ id, ...o }); next(); });

// places: { at: [{ kind, who, x, z, heading, does }], browse: [[x, z, high, from, r]], hay: [[x, z, r, high]], water } as in regions/lake-merced/zoo/places.js. ground: height of the city at a place. Resolves when everybody stands there; they come one after the other, whoever is nearest first
export async function savanna(sf, places, { ground = (x, z) => sf.groundAt(x, z), only = null } = {}) {
  const e = sf.engine, [{ Beast }, { life }, { plan, FAR }] = await Promise.all([import('./zoo/beast.js'), import('./zoo/moves.js'), import('./zoo/herd.js')]), list = [], all = { list, update() {}, remove() { this.gone = true; for (const b of list) b.remove(); } };
  const eye = e.camera.position, far = q => Math.hypot(eye.x - q.x, eye.z - q.z), wish = plan(places, ground, only).sort((a, b) => far(a.q) - far(b.q));
  const herd = new Map(), one = B => { const grades = (B.grades ?? [2.5, 5, 10]).filter(g => g >= FINE), key = JSON.stringify([B.kind, B.seed, B.shape, grades]); let p = herd.get(key); if (!p) herd.set(key, p = grown({ kind: B.kind, seed: B.seed, shape: B.shape, grades })); return p.then(d => [d, B.kind === 'zebra' ? [12, 40, 1e9] : grades.map(g => FAR[g] ?? 1e9)]); };
  // The skin for a lens close by takes longer to grow than all else together: it comes when somebody is that near, and for a film in any case
  const fine = [], close = async q => { q.coming = true; const { b, B, g } = q, d = await grown({ kind: B.kind, seed: B.seed, shape: B.shape, grades: [g], hairs: 0, seeds: b.d.seeds.slice() }); if (!all.gone) b.more(d.levels[0], FAR[g]); q.there = true; }, wanted = q => !!sf.film || q.b.state && q.b.far(eye) < 2.2 * FAR[q.g] * Math.max(1, e.finer ?? 1);
  all.ready = Promise.all(wish.map(async ({ q, B, o }) => { const [d, far] = await one(B); if (all.gone) return; const b = new Beast(e, { ...d }, far, (r, d) => life(r, d, o, ground), B.look); b.who = q.who ?? q.kind; list.push(b); await b.open(); const g = B.grades?.find(g => g < FINE); if (g) { const q = { b, B, g }; fine.push(q); if (wanted(q)) await close(q); } })).then(() => all);
  all.update = () => { for (const q of fine) if (!q.coming && wanted(q)) close(q).catch(err => { q.there = true; console.warn('[sf] the zoo', err); }); };
  all.missing = () => { if (sf.film) for (const b of list) b.here = 1; /* nobody comes into view softly in a film */ return fine.filter(q => !q.there && (q.coming || wanted(q))).length; }; /* what a film still waits for */ await all.ready; return all;
}

export async function stage(sf, engine) { return (await import('./zoo/stage.js')).stage(sf, engine, grown); }

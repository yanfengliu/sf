// The helper that knows what everybody near the camera does (stream.js). The page says where it looks and what time it is; this fetches the files of the sheets around and sends back motion.
//   in   { open: { reach, most, lights } }                             once
//        { jump: { day, T, x, z, off, epoch } }                        another day or hour. T: seconds after 04:00; off: clock of the page minus T
//        { at: { T, x, z } }                                          about five times a second
//        { ask, near: [x, z, r] }                                     answered with { ask, near: [...] }
//        { ask, tell: id }                                            answered with { ask, tell: { who, what, why, others } }: all in words, fetched when somebody is clicked
//   out  { epoch, zero, n, pieces, come, go, seen, waiting }           pieces: PIECE numbers each, times after `zero`; come: [slot, id, body, tall, t] …; go: [slot, t] …
import { unpack } from '../pack.js'; import { boxOf, sheetsNear } from '../sheets.js'; import { Stream, PIECE } from './stream.js';
const ROOT = '/world/life/', AHEAD = 420, files = new Map(); let S = null, about = null, now = null, reach = 1100, loading = 0, busy = false;
const get = async f => { const r = await fetch(ROOT + f); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error('missing ' + f); return unpack(await r.arrayBuffer()); }, gap = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));

// Which files should be here now, the most urgent first: the footways and this hour of the sheets around, and the next hour some minutes before it begins.
function wanted() {
  const day = about?.days?.[now.day], out = []; if (!day) return out; const have = new Set(day.sheets), h = Math.min(23, Math.floor(now.T / 3600)), next = Math.min(23, Math.floor((now.T + AHEAD) / 3600)); for (const n of sheetsNear(now.x, now.z, reach).filter(n => have.has(n)).map(n => [gap(boxOf(n), now.x, now.z), n]).sort((a, b) => a[0] - b[0]).map(q => q[1])) { out.push([n, null], [n, h]); if (next !== h) out.push([n, next]); } return out;
}
const key = (n, h) => h === null ? n : `${n}/${now.day}/${h}`;
async function fill() { // two at a time, so that the pictures and houses of the page are not held up
  if (!now || !about) return; const W = wanted(); for (const k of [...files.keys()]) { // what is no longer needed
    const [n, d, h] = k.split('/'); if (files.get(k) !== 'here') continue; const far = gap(boxOf(n), now.x, now.z) > reach + 300; if (far && !W.some(q => q[0] === n)) { files.delete(k); if (d === undefined) S.drop(n); } else if (d !== undefined && (+d !== now.day || +h < Math.floor(now.T / 3600))) { files.delete(k); S.drop(n, +h); } }
  for (const [n, h] of W) {
    if (loading >= 2) return; const k = key(n, h), e = now.epoch, day = now.day; if (files.has(k)) continue; files.set(k, 'coming'); loading++; get(h === null ? `${n}/net.bin` : `${n}/${day}/${h}.bin`).then(async items => { if (h === null) { S.addNet(n, items); files.set(k, 'here'); } else { if (day !== now.day) { files.delete(k); return; } while (files.get(n) === 'coming') await new Promise(r => setTimeout(r, 20)); if (files.get(n) !== 'here') { files.delete(k); return; } S.addHour(n, h, items); files.set(k, 'here'); } void e; }, err => { files.set(k, 'gone'); console.warn('[sf] life:', err.message); }).finally(() => { loading--; fill(); });
  }
}
// Files of words: what everybody does in an hour, and who they are.
const words = new Map(), read = f => { let p = words.get(f); if (!p) { p = fetch(ROOT + f).then(r => r.ok && !/html/.test(r.headers.get('content-type') || '') ? new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json() : null).catch(() => null); words.set(f, p); if (words.size > 32) words.delete(words.keys().next().value); } return p; };
async function tell(id) {
  const g = S?.people.get(id)?.party; if (!g) return null; const { f, i, walk } = g.it, day = now.day, ids = S.ids(g.it).map(row => f.P.id[row]), file = q => q < (about.people ?? 0) ? `who/${q >> 9}.bin` : `who/${day}/${q >> 9}.bin`;
  const [say, ...who] = await Promise.all([read(`${f.name}/${day}/${f.hour}.say.bin`), ...ids.map(q => read(file(q)))]), text = ids.map((q, k) => who[k]?.[q] ?? ''), [what = '', why = ''] = (say?.s[(walk ? say.w : say.y)[i]] ?? '').split('|'); return { id, who: text[ids.indexOf(id)] ?? '', what, why, lead: ids[0] === id, others: text.filter((t, k) => t && ids[k] !== id) };
}
// People who left when the clock was turned are told to the page with the next step.
function step() {
  if (!S || !now || busy) return; busy = true; try { const o = S.step(now.T, now.x, now.z), pieces = o.pieces.slice(0, o.n * PIECE), come = Float64Array.from(o.come.flat()), go = Float64Array.from(o.go.flat()); postMessage({ epoch: now.epoch, zero: S.zero, n: o.n, pieces, come, go, seen: S.seen, waiting: [...files.values()].filter(v => v === 'coming').length }, [pieces.buffer, come.buffer, go.buffer]); } finally { busy = false; }
}
onmessage = async ({ data: m }) => {
  try {
    if (m.open) { reach = m.open.reach ?? reach; S = new Stream({ reach, most: m.open.most }); if (m.open.lights) S.setLights(m.open.lights, 0); about = await fetch(ROOT + 'about.json').then(r => r.ok && !/html/.test(r.headers.get('content-type') || '') ? r.json() : { days: {} }, () => ({ days: {} })); postMessage({ about }); fill(); return; }
    if (m.jump) { const j = m.jump, was = now; now = { ...j }; if (!S) return; S.off = j.off; S.zero = j.T; if (was && was.day !== j.day) for (const k of [...files.keys()]) if (k.includes('/')) { const [n, , h] = k.split('/'); if (files.get(k) === 'here') { files.delete(k); S.drop(n, +h); } else files.delete(k); } S.jump(j.T); fill(); step(); return; }
    if (m.at) { if (!now) return; Object.assign(now, m.at); fill(); step(); return; }
    if (m.tell !== undefined) { postMessage({ ask: m.ask, tell: await tell(m.tell) }); return; }
    if (m.ask !== undefined) postMessage({ ask: m.ask, near: S && now ? S.near(...m.near).slice(0, m.most ?? 50) : [] });
  } catch (e) { console.error('[sf] life', e); }
};

// The sentences of the page files: what somebody does at a moment and why, and who they are. Used for people on foot (page.mjs) and at the wheel (drives.mjs).
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { act } from '../../../src/life/acts.js';
const W7 = 7, DAY = 86400; export const deflate = o => zlib.deflateRawSync(Buffer.from(JSON.stringify(o)), { level: 9 });
export const WAYS = new Set([act.walk, act.run, act.bike, act.car, act.cab, act.lift, act.hail, act.stop, act.aboard, act.park, act.van]);
// told(i) → 'what they do|why' for entry i of the record. end: when each entry ends.
export function teller(view, end, note = () => {}) {
  const { S } = view, L = S.log.a, N = S.log.n, V = view.words, then = new Int32Array(N) /* what comes after a way */; { const aim = new Int32Array(S.log.tail.length).fill(-1); for (let i = N - 1; i >= 0; i--) { const o = i * W7, p = L[o + 6]; if (WAYS.has(L[o + 1] & 255)) then[i] = aim[p]; else aim[p] = i; } }
  const entry = i => { const o = i * W7; return { t: L[o], end: Math.min(DAY, end[i]), what: L[o + 1] & 255, why: L[o + 1] >> 8 & 255, more: L[o + 1] >> 16, a: L[o + 2], b: L[o + 3], arg: L[o + 4] }; };
  return i => { const p = L[i * W7 + 6], e = entry(i); if (WAYS.has(e.what) && then[i] >= 0) { const q = entry(then[i]); if (q.a >= 0) e.goal = q.a; e.then = q; } let a = '', b = ''; try { a = V.now(p, e); b = V.why(p, e.then ?? e) ?? ''; } catch { note('no words'); } return b ? a + '|' + b : a; };
}
// Texts by number: list.no(text) → its place in list.s.
export class Texts { constructor() { this.s = []; this.at = new Map(); } no(t) { let k = this.at.get(t); if (k === undefined) { this.at.set(t, k = this.s.length); this.s.push(t); } return k; } }
// Who they are, 512 to a file: <dir>/who/<id >> 9>.bin, visitors (another set every day) in <dir>/who/<day>/. Those of other days, or of an earlier call with keep, stay in the files.
export function writeWho(view, seen, dir, { keep = false, note = () => {} } = {}) {
  const { W } = view, V = view.words, day = String(view.day.day), D = path.join(dir, 'who'); let bytes = 0; fs.mkdirSync(path.join(D, day), { recursive: true });
  for (let k = 0; k * 512 < seen.length; k++) { const to = Math.min(seen.length, k * 512 + 512); let any = false; for (let p = k * 512; p < to && !any; p++) any = !!seen[p]; if (!any) continue; const guests = k * 512 >= W.nPeople, f = guests ? path.join(D, day, k + '.bin') : path.join(D, k + '.bin'), o = (!guests || keep) && fs.existsSync(f) ? JSON.parse(zlib.inflateRawSync(fs.readFileSync(f)).toString()) : {}; for (let p = k * 512; p < to; p++) if (seen[p]) { try { o[p] = V.who(p, false).text; } catch { note('no words for a person'); } } const z = deflate(o); fs.writeFileSync(f, z); bytes += z.length; } return bytes;
}
// about.json: what there is, for the page to ask before anything else. change(o) works on what is there already.
export function about(dir, change) { const f = path.join(dir, 'about.json'), o = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { days: {} }; change(o); fs.writeFileSync(f, JSON.stringify(o)); }

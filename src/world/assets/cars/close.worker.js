// Helper that builds the inside of a car for a lens at a hand's breadth (cabin.js) and draws the sheet with everything written in it (labels.js). closeup.js asks it, once for every kind of car.
import { preset } from '../../decals.js';
import { flat } from '../../flat.js';
import { SPECS } from './specs.js';
import { build, forget } from './model.js';
import { cabin } from './cabin.js';
import { SHEET, paint } from './labels.js';
import { unpack } from '../../pack.js';
import { skinOf } from './belts.js';
import { Fine } from './fine.js';
import { shopping } from './tote.js';
import { cab } from '../cablecar/cab.js';
import { SHEET as WIDE, print } from '../cablecar/prints.js';

const JOBS = {
  // number: the sheet of that cable car, without one the sheet of the cars
  async sheet({ number } = {}) { const n = number ? WIDE : SHEET, c = new OffscreenCanvas(n, n), x = c.getContext('2d'); if (number) print(x, number); else paint(x); return createImageBitmap(c, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); },
  car({ name, rects, down, small }) { const t = performance.now(), o = SPECS.find(s => s.name === name); preset(rects); const out = cabin(o, build, down, small); forget([o]); out.body = flat(out.body.geometry()); out.glass = flat(out.glass.geometry()); out.tyre = flat(out.tyre); out.ms = Math.round(performance.now() - t); return out; },
  // The open part of a cable car.
  cab({ number, rects }) { const t = performance.now(); preset(rects); const out = cab(number); out.body = flat(out.body); out.ms = Math.round(performance.now() - t); return out; },
  // What somebody has bought, for a bench of it.
  bag() { const f = new Fine(); shopping(f); return f.out(); },
  // Trunk and thighs of those who sit in a car, for their belts: the page itself hands all it knows about bodies to the graphics card and forgets it.
  async skins({ ids }) { const r = await fetch('/world/folk/cast.bin'), want = ['P', 'bone', 'wgt', 'wp', 'idx'], items = await unpack(await r.arrayBuffer(), undefined, (it, k) => ids.includes(it.id) && want.includes(k)); return Object.fromEntries(items.filter(it => ids.includes(it.id)).map(it => [it.id, skinOf(it)])); },
};
const goods = (v, L = new Set()) => { if (ArrayBuffer.isView(v)) L.add(v.buffer); else if (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap) L.add(v); else if (v && typeof v === 'object') for (const q of Object.values(v)) goods(q, L); return L; };
self.onmessage = async ({ data: { id, job, args } }) => { try { const r = await JOBS[job](args); self.postMessage({ id, r }, [...goods(r)]); } catch (e) { self.postMessage({ id, error: e?.stack ?? String(e) }); } };

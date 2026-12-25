// Builds the work vehicles; each has its own parts in work/.
import { Buf } from './bus/mesh.js';
import { decal } from '../../decals.js';
import { KEY, W, H, cell } from './work/letters.js';
import { boxtruck } from './work/boxtruck.js';
import { stepvan } from './work/stepvan/index.js';
import { garbage } from './work/garbage/index.js';
import { taxi } from './work/taxi.js';

const MAKE = { boxtruck, stepvan, garbage, taxi };
export function build(name, lod) { const sheet = lod > 1 ? null : decal(KEY, W, H); return { wheel: null, leaves: [], fold: null, pole: null, ...MAKE[name](lod, new Buf(lod > 1 ? 4096 : lod ? 16384 : 65536, lod > 1 ? 12288 : lod ? 65536 : 262144), k => sheet && cell(sheet, k)) }; }

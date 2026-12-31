// A helper that makes the shapes of what people hold while the page goes on (shelf.js). In: the number of a part, out: [part, its arrays], or [part, null, what went wrong].
import { GOODS } from './goods.js'; import { pack } from './pack.js'; const make = Object.values(GOODS);
onmessage = ({ data: part }) => { try { const o = pack(make[part >> 1](!(part & 1))); postMessage([part, o], [o.P.buffer, o.N.buffer, o.C.buffer, o.A.buffer, o.T.buffer]); } catch (e) { postMessage([part, null, String(e?.stack || e)]); } };

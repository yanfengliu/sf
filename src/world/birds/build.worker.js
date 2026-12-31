// Builds birds away from the page: { kinds: [numbers] } → one message for each kind (shape.js, `build`).
import { build } from './shape.js';
if (typeof WorkerGlobalScope !== 'undefined') self.onmessage = ({ data }) => { for (const k of data.kinds) { const d = build(k), list = [d.plumes.buffer]; if (d.over) list.push(d.over.buffer); for (const l of d.levels) list.push(l.v.buffer, l.i.buffer); for (const m of d.bare) for (const a of Object.values(m)) list.push(a.buffer); self.postMessage(d, list); } };

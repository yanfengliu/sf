// Grows trees off the main thread: one message in, one tree out.
import { grow } from './species.js';
onmessage = e => { const { slot, id, k } = e.data, g = grow(id, k); postMessage({ slot, g }, [g.data.buffer, ...g.bark.flatMap(b => [b.pos.buffer, b.nor.buffer, b.uv.buffer, b.dat.buffer, b.idx.buffer])]); };

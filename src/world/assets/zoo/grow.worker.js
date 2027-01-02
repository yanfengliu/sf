// Grows animals of the zoo away from the page: { id, ...what grow() is asked for } -> { id, animal } or { id, error }
import { buffers, grow } from './grow.js';
self.onmessage = ({ data: { id, ...o } }) => { try { const animal = grow(o); self.postMessage({ id, animal }, [...new Set(buffers(animal))]); } catch (e) { self.postMessage({ id, error: String(e.stack ?? e) }); } };

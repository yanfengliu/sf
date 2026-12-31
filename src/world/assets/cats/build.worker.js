// Grows cats away from the page: { id, ...what grow() is asked for } -> { id, cat } or { id, error }
import { grow } from './grow.js';
import { buffers, pack } from './pack.js';
self.onmessage = ({ data: { id, ...o } }) => { try { const cat = pack(grow(o)); self.postMessage({ id, cat }, [...new Set(buffers(cat))]); } catch (e) { self.postMessage({ id, error: String(e.stack ?? e) }); } };

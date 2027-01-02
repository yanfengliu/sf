// Builds the wood of an old pollard as it is seen from close by, away from the page: the tree of grow.js, its surface (form.js), and the mesh over it (net.js).
import { bare } from './grow.js';
import { Form } from './form.js';
import { net } from './net.js';

self.onmessage = ({ data: { id, seed, o, size } }) => { const t = performance.now(), W = bare(seed, o), M = net(new Form(W, seed), size, W); self.postMessage({ id, ...M, ms: performance.now() - t }, [M.pos, M.nor, M.dat, M.uv, M.idx].map(a => a.buffer)); };

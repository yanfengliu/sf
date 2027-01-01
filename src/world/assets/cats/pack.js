// A grown cat (grow.js) in the numbers the graphics card takes: corners, a picture that holds the hairs, eyes. Runs where the cat is grown. No three.js.
export const BUNDLE = 64, ACROSS = 512; // hairs drawn as one copy, hairs in one row of their picture
export const CORNERS = { position: ['p', 3, false], aN: ['nrm', 4, true], aC: ['comb', 4, true], aU: ['under', 4, true], aM: ['mid', 4, true], aV: ['vis', 4, true], aW: ['more', 2, true], aK: ['bare', 4, true], aB: ['bone', 4, false], aG: ['wt', 4, true] }; // name in the shader: name here, numbers a corner, 0..1 in the shader
export function pack(g) {
  const n = g.n, wide = (a, more) => { const T = a.constructor, o = new T(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = a[i * 3]; o[i * 4 + 1] = a[i * 3 + 1]; o[i * 4 + 2] = a[i * 3 + 2]; if (more) o[i * 4 + 3] = more[i]; } return o; }, vis = new Uint8Array(n * 4), more = new Uint8Array(n * 2), bare = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) vis[i * 4 + k] = g.vis[i * 6 + k]; more[i * 2] = g.vis[i * 6 + 4]; more[i * 2 + 1] = g.vis[i * 6 + 5]; if (g.kind[i]) bare[i * 4 + g.kind[i] - 1] = 255; }
  const rows = h => { const H = Math.max(1, Math.ceil(h.n / ACROSS)), a = new Uint32Array(ACROSS * 12 * H); a.set(h.a); return { n: h.n, h: H, a }; };
  return { n, box: g.box, corners: { p: g.p, nrm: wide(g.nrm), comb: wide(g.comb), under: wide(g.under, g.fur), mid: wide(g.mid), vis, more, bare, bone: g.bone, wt: g.wt }, i: g.i, hair: rows(g.hair), whisk: rows(g.whisk), eyes: g.eyes, thick: g.thick, P: Float64Array.from(g.P), Q: Float64Array.from(g.Q), iris: g.iris, round: g.round, cloud: g.cloud, log: g.log };
}
export const buffers = d => [...Object.values(d.corners).map(a => a.buffer), d.i.buffer, d.hair.a.buffer, d.whisk.a.buffer, ...d.eyes.flatMap(e => [e.p.buffer, e.i.buffer]), ...(d.cloud ? [d.cloud.d.buffer] : [])];

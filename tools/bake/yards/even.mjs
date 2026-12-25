// The borders between the kinds of ground of a big lot, as people lay them out. The aerial photo gives them in teeth of one to four metres (pixels, shadows, a crown that hangs over); a gardener leaves an even edge.
//   even(kind, big, W, H, size)     kind: 1, 2 paved, 3 to 7 earth, gravel, lawn, floor of a wood, bushes; 0 nothing known. big: the spots it may change. size: metres of a spot. Changes kind, returns how many spots changed.
// Each spot near a border goes to the kind that has most of the ground around it. Where both sides are wide that is asked over two metres; a strip or a path narrower than about four metres would vanish that way, so there it is one metre.
const GROUP = [0, 1, 1, 2, 3, 4, 5, 6]; // both kinds of paving count as one here: the border between them follows the axes of the lot already

// Is there a spot with v = 1 within r spots, across or along?
function within(v, W, H, r) { const a = new Uint8Array(W * H), b = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0, last = -1e9; x < W + r; x++) { if (x < W && v[y * W + x]) last = x; if (x >= r && x - r < W && last >= x - 2 * r) a[y * W + x - r] = 1; } for (let x = 0; x < W; x++) for (let y = 0, last = -1e9; y < H + r; y++) { if (y < H && a[y * W + x]) last = y; if (y >= r && y - r < H && last >= y - 2 * r) b[(y - r) * W + x] = 1; } return b; }
const bell = s => { const r = Math.ceil(s * 2.3), k = []; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = (x * x + y * y) / (2 * s * s); if (d < 2.7) k.push([x, y, Math.exp(-d)]); } return k; };

export function even(kind, big, W, H, size, rounds = 3) {
  const N = W * H, wide = bell(2.0 / size), fine = bell(0.95 / size), before = kind.slice();
  for (let turn = 0; turn < rounds; turn++) {
    const g = new Uint8Array(N); for (let o = 0; o < N; o++) if (big[o] && kind[o]) g[o] = GROUP[kind[o]];
    const border = new Uint8Array(N); for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const o = y * W + x, a = g[o]; if (!a) continue; const b = g[o + 1], c = g[o + W]; if (b && b !== a) border[o] = border[o + 1] = 1; if (c && c !== a) border[o] = border[o + W] = 1; }
    const near = within(border, W, H, 3), used = new Set(); for (let o = 0; o < N; o++) if (border[o]) used.add(g[o]);
    const room = []; for (const k of used) { const core = new Uint8Array(N); for (let o = 0; o < N; o++) if (g[o] === k && !near[o]) core[o] = 1; room[k] = within(core, W, H, Math.round(3.2 / size)); } // where this kind lies more than two metres deep
    const vote = (x, y, K, sum) => { sum.fill(0); for (const [a, b, w] of K) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= W || v >= H) continue; sum[g[v * W + u]] += w; } let best = 0; for (let k = 1; k < 7; k++) if (sum[k] > (best ? sum[best] : 0)) best = k; return best; };
    const sum = new Float32Array(7), set = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x, a = g[o]; if (!a || !near[o]) continue; let b = vote(x, y, wide, sum); if (b === a) continue; if (!room[a]?.[o] || !room[b]?.[o]) { b = vote(x, y, fine, sum); if (b === a || !b) continue; } set.push(o, b); }
    // A spot that changes becomes what lies next to it on the other side.
    let left = set; for (let n = 0; left.length && n < 8; n++) { const later = [], now = []; for (let i = 0; i < left.length; i += 2) { const o = left[i], b = left[i + 1], x = o % W; let k = 0; for (const q of [x ? o - 1 : -1, x < W - 1 ? o + 1 : -1, o - W, o + W]) if (q >= 0 && q < N && g[q] && GROUP[kind[q]] === b) { k = kind[q]; break; } if (k) now.push(o, k); else later.push(o, b); } if (!now.length) break; for (let i = 0; i < now.length; i += 2) kind[now[i]] = now[i + 1]; left = later; }
  }
  let n = 0; for (let o = 0; o < N; o++) if (kind[o] !== before[o]) n++; return n;
}

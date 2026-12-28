// The net that foam makes on water: threads round holes, small holes between the threads of large ones, as old foam opens up. One square tile, made in a helper when the page starts.
// Two numbers a spot: how much foam there has to be before it shows here (every value from 0 to 255 equally often, so that foam of the amount f covers the share f), and the bubbles close up.
export const LACE = 3.2; // metres one tile covers
const NETS = [[6, 0, 1], [13, 0.10, 0.92], [27, 0.22, 0.86], [58, 0.38, 0.8]]; // holes along one side of the tile, the amount at which this net begins to show, how thick it can get

export function lace(px = 512) {
  const { sqrt, floor, min, max, PI, sin } = Math, n = px * px, v = new Float32Array(n).fill(9), fine = new Float32Array(n); let s = 0x51F15EED; const rnd = () => { s = Math.imul(s ^ s >>> 15, 0x2C1B3C6D) + 0x9E3779B9 | 0; let t = s ^ s >>> 13; t = Math.imul(t, 0x297A2D39); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  // Slow waves that fit the tile: they bend the nets and make some places denser than others
  const wave = (most, amp) => { const l = Array.from({ length: 9 }, () => { let a, b; do { a = floor(rnd() * (2 * most + 1)) - most; b = floor(rnd() * (2 * most + 1)) - most; } while (!a && !b); return [a * 2 * PI, b * 2 * PI, rnd() * 2 * PI, amp / 3]; }); return (x, y) => { let q = 0; for (let k = 0; k < l.length; k++) { const t = l[k]; q += t[3] * sin(t[0] * x + t[1] * y + t[2]); } return q; }; };
  const bx = wave(4, 0.013), by = wave(4, 0.013), dense = wave(3, 0.12), bend = new Float32Array(n * 2), thick = new Float32Array(n); for (let y = 0, i = 0; y < px; y++) for (let x = 0; x < px; x++, i++) { const u = (x + 0.5) / px, w = (y + 0.5) / px; bend[i * 2] = u + bx(u, w); bend[i * 2 + 1] = w + by(u, w); thick[i] = dense(u, w); }
  const net = (N, put, jitter = 0.86) => { const C = new Float32Array(N * N * 3); for (let i = 0; i < N * N; i++) { C[i * 3] = 0.5 + (rnd() - 0.5) * jitter; C[i * 3 + 1] = 0.5 + (rnd() - 0.5) * jitter; C[i * 3 + 2] = 0.72 + 0.56 * rnd(); }
    // The waves displace a point by at most 3.9% of a tile. Even with one cell on either side a neighbour is at most one tile away.
    const wrap = i => i < 0 ? i + N : i >= N ? i - N : i;
    for (let i = 0; i < n; i++) { const X = bend[i * 2] * N, Y = bend[i * 2 + 1] * N, cx = floor(X), cy = floor(Y); let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const o = (wrap(cy + j) * N + wrap(cx + k)) * 3, dx = cx + k + C[o] - X, dy = cy + j + C[o + 1] - Y, d = (dx * dx + dy * dy) * C[o + 2]; if (d < a) { b = a; a = d; } else if (d < b) b = d; } a = sqrt(a); b = sqrt(b); put(i, 2 * a / (a + b), a); } }; // 0 in the middle of a hole, 1 on the thread between two
  for (const [N, from, most] of NETS) net(N, (i, e) => { const t = from + (1 - e) * most + thick[i] * (N < 20 ? 1 : 1.5); if (t < v[i]) v[i] = t; });
  net(118, (i, e, a) => { fine[i] = max(0, 1 - a * 1.9) * 0.75 + e * 0.25; }, 0.95);
  // Every value equally often
  const K = 8192, at = new Uint32Array(n), many = new Uint32Array(K + 1); for (let i = 0; i < n; i++) many[(at[i] = min(K - 1, max(0, floor((v[i] + 0.5) / 2.5 * K)))) + 1]++; for (let k = 0; k < K; k++) many[k + 1] += many[k];
  const out = new Uint8Array(n * 2); for (let i = 0; i < n; i++) { out[i * 2] = min(255, floor((many[at[i]] + many[at[i] + 1]) * 128 / n)); out[i * 2 + 1] = min(255, max(0, fine[i] * 255)); } return out;
}

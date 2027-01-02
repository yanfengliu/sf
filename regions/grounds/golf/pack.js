// Many outlines in little room: whole numbers as text, small ones in one letter. A ring is its first corner and the steps from corner to corner, in fifths of a metre.
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', V = Object.fromEntries([...A].map((c, i) => [c, i]));
export function enc(nums) { let s = ''; for (const d of nums) { let z = d >= 0 ? d * 2 : -d * 2 - 1; while (z >= 32) { s += A[32 + z % 32]; z = Math.floor(z / 32); } s += A[z]; } return s; }
export function dec(s) { const out = []; let z = 0, m = 1; for (const c of s) { const v = V[c]; if (v >= 32) { z += (v - 32) * m; m *= 32; } else { z += v * m; out.push(z % 2 ? -(z + 1) / 2 : z / 2); z = 0; m = 1; } } return out; }
export const U = 0.2;
export const packRing = ring => { const q = ring.map(p => [Math.round(p[0] / U), Math.round(p[1] / U)]); return enc(q.flatMap((p, i) => i ? [p[0] - q[i - 1][0], p[1] - q[i - 1][1]] : p)); };
export const unpackRing = s => { const d = dec(s), ring = []; let x = 0, z = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; z += d[i + 1]; ring.push([Math.round(x * 2) / 10, Math.round(z * 2) / 10]); } return ring; };

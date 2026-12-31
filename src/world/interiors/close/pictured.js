import { Matrix4 } from 'three';
const P = new Matrix4();
// Can the camera see anything of a box (x0 y0 z0 x1 y1 z1 in the frame O)? Not if all its corners lie beyond the same edge of the picture, or behind the lens.
export function pictured(cam, O, b) { const e = P.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(O).elements, n = [0, 0, 0, 0, 0]; for (let i = 0; i < 8; i++) { const x = b[i & 1 ? 3 : 0], y = b[i & 2 ? 4 : 1], z = b[i & 4 ? 5 : 2], [X, Y, W] = [0, 1, 3].map(k => e[k] * x + e[k + 4] * y + e[k + 8] * z + e[k + 12]); n[0] += X > W; n[1] += X < -W; n[2] += Y > W; n[3] += Y < -W; n[4] += W <= 0; } return !n.includes(8); }

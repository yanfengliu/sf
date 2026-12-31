// The border of the bare skin round an eye: how far it is from the middle of the iris in each direction (millimetres; the directions in degrees, 0 ahead, 90 up, growing). → (h, v) => 1 on the border, below 1 inside; ragged below and before the eye, where it ends in little lobes.
export function ring(far, at) {
  const n = far.length, R = Array.from({ length: 360 }, (_, d) => { let i = n - 1; for (let k = 0; k < n; k++) if (at[k] <= d) i = k; const j = (i + 1) % n, w = (at[j] - at[i] + 360) % 360 || 360, t = ((d - at[i] + 360) % 360) / w, s = t * t * (3 - 2 * t), low = Math.max(0, Math.cos((d - 305) * Math.PI / 180)) ** 2; return far[i] + (far[j] - far[i]) * s + low * 0.16 * Math.sin(d * 0.733) * Math.sin(d * 0.31 + 1); });
  return (h, v) => Math.hypot(h, v) / R[Math.floor((Math.atan2(v, h) * 180 / Math.PI + 720) % 360)];
}

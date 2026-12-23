// Road-sign lettering as strokes, after the proportions of the FHWA highway alphabets that US and San Francisco signs use.
// No font files, so a STOP sign looks the same on every machine, and the same outlines make raised metal house numbers.
const PI = Math.PI, D = PI / 180;

// A glyph is drawn in a box 1 high (cap height) and `w` wide with stroke `s`; y runs up from the baseline.
class Pen {
  constructor() { this.lines = []; this.p = null; }
  M(x, y) { this.p = [[x, y]]; this.p.closed = false; this.lines.push(this.p); return this; }
  L(x, y) { this.p.push([x, y]); return this; }
  // Arc of an ellipse from a0 to a1 degrees, joined on to the current line.
  E(cx, cy, rx, ry, a0, a1) { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 11)); if (!this.p) this.M(cx + rx * Math.cos(a0 * D), cy + ry * Math.sin(a0 * D)); for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * D; this.put(cx + rx * Math.cos(a), cy + ry * Math.sin(a)); } return this; }
  put(x, y) { const q = this.p[this.p.length - 1]; if (Math.hypot(q[0] - x, q[1] - y) > 1e-4) this.p.push([x, y]); }
  C(x1, y1, x2, y2, x, y) { const [a, b] = this.p[this.p.length - 1]; for (let i = 1; i <= 9; i++) { const t = i / 9, u = 1 - t; this.put(u * u * u * a + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x, u * u * u * b + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y); } return this; }
  Z() { this.p.closed = true; return this; }
  new() { this.p = null; return this; }
  // Straight stroke that runs past the top and bottom so the clip gives it level ends.
  diag(x0, y0, x1, y1, a = 0.12, b = 0.12) { const dx = x1 - x0, dy = y1 - y0; return this.M(x0 - dx * a, y0 - dy * a).L(x1 + dx * b, y1 + dy * b); }
}

// name: [width factor, draw(pen, w, s), left bearing, right bearing]; bearings: 1 beside a stem, less beside a curve or slope
const ring = (p, l, r, b, t, k = 1.12) => { const x = (l + r) / 2, rx = (r - l) / 2, ry = Math.min(rx * k, (t - b) / 2 - 0.004); return p.M(l, b + ry).L(l, t - ry).E(x, t - ry, rx, ry, 180, 0).L(r, b + ry).E(x, b + ry, rx, ry, 0, -180).Z(); };
const S = (p, w, s, t, b, k) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, h = t - b, T = t - s / 2, B = b + s / 2, ry = Math.min(rx, h * k); return p.new().E(X, T - ry, rx, ry, 14, 180).C(L, T - ry - h * 0.20, R, B + ry + h * 0.20, R, B + ry).E(X, B + ry, rx, ry, 0, -166); };
const G = {
  A: [1.2, (p, w, s) => { const o = s * 0.54, X = w / 2; p.diag(o, 0, X, 1).diag(w - o, 0, X, 1).M(o + (X - o) * 0.27, 0.27).L(w - o - (X - o) * 0.27, 0.27); }, 0.3, 0.3],
  B: [1, (p, w, s) => { const L = s / 2, R = w - s / 2, T = 1 - s / 2, B = s / 2, m = 0.525, a = (T - m) / 2, b = (m - B) / 2; p.M(L, 0).L(L, 1).M(0, T).L(R - 0.03 - a * 1.1, T).E(R - 0.03 - a * 1.1, T - a, a * 1.1, a, 90, -90).L(0, m).M(R - b * 1.1 - 0.02, m).E(R - b * 1.1, m - b, b * 1.1, b, 90, -90).L(0, B); }, 1, 0.75],
  C: [1, (p, w, s) => { const L = s / 2, X = w / 2, rx = X - L, ry = Math.min(rx * 1.12, 0.4), T = 1 - s / 2, B = s / 2; p.new().E(X, T - ry, rx, ry, 6, 180).L(L, B + ry).E(X, B + ry, rx, ry, 180, 354); }, 0.8, 0.6],
  D: [1, (p, w, s) => { const L = s / 2, R = w - s / 2, T = 1 - s / 2, B = s / 2, rx = (R - L) * 0.72, ry = Math.min(0.34, rx * 1.15); p.M(L, 0).L(L, 1).M(0, T).L(R - rx, T).E(R - rx, T - ry, rx, ry, 90, 0).L(R, B + ry).E(R - rx, B + ry, rx, ry, 0, -90).L(0, B); }, 1, 0.8],
  E: [0.9, (p, w, s) => p.M(s / 2, 0).L(s / 2, 1).M(0, 1 - s / 2).L(w, 1 - s / 2).M(0, 0.52).L(w * 0.9, 0.52).M(0, s / 2).L(w, s / 2), 1, 0.6],
  F: [0.88, (p, w, s) => p.M(s / 2, 0).L(s / 2, 1).M(0, 1 - s / 2).L(w, 1 - s / 2).M(0, 0.5).L(w * 0.9, 0.5), 1, 0.45],
  G: [1.02, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, ry = Math.min(rx * 1.12, 0.4), T = 1 - s / 2, B = s / 2; p.new().E(X, T - ry, rx, ry, 8, 180).L(L, B + ry).E(X, B + ry, rx, ry, 180, 360).L(R, 0.45).L(X, 0.45); }, 0.8, 0.9],
  H: [1, (p, w, s) => p.M(s / 2, 0).L(s / 2, 1).M(w - s / 2, 0).L(w - s / 2, 1).M(0, 0.52).L(w, 0.52), 1, 1],
  I: [0, (p, w, s) => p.M(s / 2, 0).L(s / 2, 1), 1, 1],
  J: [0.92, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, ry = Math.min(rx * 1.1, 0.4); p.M(R, 1).L(R, s / 2 + ry).E(X, s / 2 + ry, rx, ry, 0, -172); }, 0.5, 1],
  K: [1.06, (p, w, s) => { const L = s / 2; p.M(L, 0).L(L, 1).diag(L, 0.30, w - s * 0.62, 1, 0, 0.12).diag(w - s * 0.56, 0, w * 0.44, 0.60, 0.12, 0); }, 1, 0.2],
  L: [0.88, (p, w, s) => p.M(s / 2, 0).L(s / 2, 1).M(0, s / 2).L(w, s / 2), 1, 0.4],
  M: [1.2, (p, w, s) => p.M(s / 2, 0).L(s / 2, 1).M(w - s / 2, 0).L(w - s / 2, 1).diag(w / 2, 0.02, s * 0.6, 1).diag(w / 2, 0.02, w - s * 0.6, 1), 1, 1],
  N: [1.03, (p, w, s) => p.M(s / 2, 0).L(s / 2, 1).M(w - s / 2, 0).L(w - s / 2, 1).diag(w - s * 0.6, 0, s * 0.6, 1), 1, 1],
  O: [1.04, (p, w, s) => ring(p, s / 2, w - s / 2, s / 2, 1 - s / 2), 0.8, 0.8],
  P: [0.98, (p, w, s) => { const L = s / 2, R = w - s / 2, T = 1 - s / 2, m = 0.43, a = (T - m) / 2, rx = Math.min(a * 1.1, R - L); p.M(L, 0).L(L, 1).M(0, T).L(R - rx, T).E(R - rx, T - a, rx, a, 90, -90).L(0, m); }, 1, 0.5],
  Q: [1.04, (p, w, s) => { ring(p, s / 2, w - s / 2, s / 2, 1 - s / 2); p.M(w * 0.50, 0.30).L(w * 0.98, 0.0); }, 0.8, 0.8],
  R: [1, (p, w, s) => { const L = s / 2, R = w - s / 2, T = 1 - s / 2, m = 0.45, a = (T - m) / 2, rx = Math.min(a * 1.1, R - L); p.M(L, 0).L(L, 1).M(0, T).L(R - rx, T).E(R - rx, T - a, rx, a, 90, -90).L(0, m).diag(w - s * 0.56, 0, w * 0.50, m, 0.12, 0); }, 1, 0.5],
  S: [1, (p, w, s) => S(p, w, s, 1, 0, 0.225), 0.7, 0.7],
  T: [0.92, (p, w, s) => p.M(0, 1 - s / 2).L(w, 1 - s / 2).M(w / 2, 0).L(w / 2, 1), 0.35, 0.35],
  U: [1, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, ry = Math.min(rx * 1.12, 0.4); p.M(L, 1).L(L, s / 2 + ry).E(X, s / 2 + ry, rx, ry, 180, 360).L(R, 1); }, 1, 1],
  V: [1.14, (p, w, s) => p.diag(w / 2, 0, s * 0.54, 1).diag(w / 2, 0, w - s * 0.54, 1), 0.3, 0.3],
  W: [1.42, (p, w, s) => { const o = s * 0.52, a = w * 0.275; p.diag(a, 0, o, 1).diag(a, 0, w / 2, 1).diag(w - a, 0, w / 2, 1).diag(w - a, 0, w - o, 1); }, 0.3, 0.3],
  X: [1.1, (p, w, s) => p.diag(s * 0.56, 0, w - s * 0.56, 1).diag(w - s * 0.56, 0, s * 0.56, 1), 0.3, 0.3],
  Y: [1.14, (p, w, s) => p.M(w / 2, 0).L(w / 2, 0.46).diag(w / 2, 0.42, s * 0.56, 1, 0, 0.12).diag(w / 2, 0.42, w - s * 0.56, 1, 0, 0.12), 0.25, 0.25],
  Z: [0.96, (p, w, s) => p.M(0, 1 - s / 2).L(w, 1 - s / 2).M(0, s / 2).L(w, s / 2).diag(s * 0.7, s * 0.4, w - s * 0.7, 1 - s * 0.4, 0, 0), 0.6, 0.6],
  0: [1, (p, w, s) => ring(p, s / 2, w - s / 2, s / 2, 1 - s / 2), 0.8, 0.8],
  1: [0.5, (p, w, s) => p.M(w - s / 2, 0).L(w - s / 2, 1).M(w - s * 0.5, 1 - s * 0.46).L(0, 0.76), 0.5, 1],
  2: [0.98, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, ry = Math.min(rx * 1.05, 0.3), T = 1 - s / 2; p.new().E(X, T - ry, rx, ry, 172, -8).C(R - 0.03, 0.46, L + 0.02, 0.36, L + 0.02, s * 0.4).M(0, s / 2).L(w, s / 2); }, 0.7, 0.7],
  3: [0.98, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, T = 1 - s / 2, m = 0.525, a = (T - m) / 2, b = (m - s / 2) / 2; p.new().E(X, T - a, rx * 0.96, a, 168, -90).L(X - rx * 0.35, m).M(X, m).E(X, m - b, rx, b, 90, -168); }, 0.7, 0.75],
  4: [1.08, (p, w, s) => p.M(w * 0.72, 0).L(w * 0.72, 1).M(0, 0.25).L(w, 0.25).diag(s * 0.42, 0.22, w * 0.72, 1.02, 0, 0.05), 0.5, 0.5],
  5: [1, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, b = 0.625, ry = (b - s / 2) / 2; p.M(w * 0.94, 1 - s / 2).L(L + 0.02, 1 - s / 2).L(L, 0.44).new().E(X, b - ry, rx, ry, 152, -166); }, 0.8, 0.7],
  6: [1, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, t = 0.6, ry = (t - s / 2) / 2, T = 1 - s / 2, r2 = Math.min(rx * 1.05, 0.3); ring(p, L, R, s / 2, t, 1.2); p.new().E(X, T - r2, rx, r2, 16, 180).L(L, 0.3); }, 0.8, 0.8],
  7: [0.94, (p, w, s) => p.M(0, 1 - s / 2).L(w, 1 - s / 2).diag(w * 0.30, 0, w - s * 0.6, 1 - s * 0.5, 0.1, 0), 0.5, 0.35],
  8: [1, (p, w, s) => { const L = s / 2, R = w - s / 2, T = 1 - s / 2, m = 0.53; ring(p, L + 0.025, R - 0.025, m, T, 1.3); ring(p, L, R, s / 2, m, 1.3); }, 0.8, 0.8],
  9: [1, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, b = 0.4, r2 = Math.min(rx * 1.05, 0.3); ring(p, L, R, b, 1 - s / 2, 1.2); p.new().E(X, s / 2 + r2, rx, r2, -164, 0).L(R, 0.7); }, 0.8, 0.8],
  '&': [1.15, (p, w, s) => { p.M(w - s * 0.3, s * 0.25).L(w * 0.27, 0.70).C(w * 0.14, 0.99, w * 0.72, 1.02, w * 0.62, 0.74).C(w * 0.56, 0.58, s / 2, 0.50, s / 2, 0.27).C(s / 2, -0.02, w * 0.74, -0.03, w * 0.93, 0.44); }, 0.7, 0.5],
  '-': [0.6, (p, w, s) => p.M(0, 0.45).L(w, 0.45), 0.6, 0.6], '.': [0, (p, w, s) => p.M(s / 2, 0).L(s / 2, s), 0.7, 0.7], ',': [0, (p, w, s) => p.M(s / 2, s).L(s / 2, -s * 0.9), 0.7, 0.7], "'": [0, (p, w, s) => p.M(s / 2, 1).L(s / 2, 0.72), 0.7, 0.7],
  ':': [0, (p, w, s) => p.M(s / 2, 0.12).L(s / 2, 0.12 + s).M(s / 2, 0.58).L(s / 2, 0.58 + s), 0.8, 0.8], '/': [0.7, (p, w, s) => p.diag(s * 0.5, 0, w - s * 0.5, 1), 0.3, 0.3], '(': [0.4, (p, w, s) => p.new().E(w + 0.12, 0.5, w * 0.62 + 0.12, 0.62, 125, 235), 0.6, 0.6], ')': [0.4, (p, w, s) => p.new().E(-0.12, 0.5, w * 0.62 + 0.12, 0.62, 55, -55), 0.6, 0.6],
  $: [1, (p, w, s) => { S(p, w, s, 0.95, 0.05, 0.2); p.M(w / 2, -0.03).L(w / 2, 1.03); }, 0.7, 0.7], '!': [0, (p, w, s) => p.M(s / 2, 0).L(s / 2, s).M(s / 2, 0.26).L(s / 2, 1), 0.8, 0.8],
};
// Small letters: x-height 0.74, tails to -0.26.
const x = 0.74, bowl = (p, l, r, s) => ring(p, l, r, s / 2, x - s / 2, 1.1), arch = (p, l, r, s) => { const X = (l + r) / 2, rx = (r - l) / 2, ry = Math.min(rx * 1.05, 0.3); return p.new().E(X, x - s / 2 - ry, rx, ry, 180, 0).L(r, 0); };
Object.assign(G, {
  a: [0.88, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, ry = Math.min(rx, 0.24), m = 0.44, b = (m - s / 2) / 2; p.M(R, 0).L(R, x - s / 2 - ry).E(X, x - s / 2 - ry, rx, ry, 0, 160).M(R, m).L(L + b, m).E(L + b, m - b, b, b, 90, 270).C(X + rx * 0.4, s / 2, R, s / 2 + 0.03, R, 0.24); }, 0.65, 1],
  b: [0.94, (p, w, s) => { p.M(s / 2, 0).L(s / 2, 1); bowl(p, s / 2, w - s / 2, s); }, 1, 0.8], c: [0.88, (p, w, s) => { const L = s / 2, X = w / 2, rx = X - L, ry = Math.min(rx * 1.1, 0.29); p.new().E(X, x - s / 2 - ry, rx, ry, 14, 180).L(L, s / 2 + ry).E(X, s / 2 + ry, rx, ry, 180, 346); }, 0.8, 0.5],
  d: [0.94, (p, w, s) => { p.M(w - s / 2, 0).L(w - s / 2, 1); bowl(p, s / 2, w - s / 2, s); }, 0.8, 1], e: [0.94, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, ry = Math.min(rx * 1.1, 0.29), m = x * 0.5; p.M(L, m).L(R, m).L(R, x - s / 2 - ry).E(X, x - s / 2 - ry, rx, ry, 0, 180).L(L, s / 2 + ry).E(X, s / 2 + ry, rx, ry, 180, 338); }, 0.8, 0.65],
  f: [0.66, (p, w, s) => { const l = w * 0.40; p.M(l, 0).L(l, 0.78).C(l, 1 - s / 2, l + 0.08, 1 - s / 2, w, 1 - s / 2).M(0, x - s / 2).L(w * 0.95, x - s / 2); }, 0.4, 0.2], g: [0.94, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2; bowl(p, L, R, s); p.M(R, x).L(R, -0.02).E(X, -0.02, X - L, 0.26 - s / 2 - 0.02, 0, -160); }, 0.8, 1],
  h: [0.92, (p, w, s) => { p.M(s / 2, 0).L(s / 2, 1); arch(p, s / 2, w - s / 2, s); }, 1, 1], i: [0, (p, w, s) => p.M(s / 2, 0).L(s / 2, x).M(s / 2, 1 - s).L(s / 2, 1), 1, 1], j: [0.5, (p, w, s) => { const r = w - s / 2; p.M(r, x).L(r, -0.06).C(r, -0.26 + s / 2, r - 0.05, -0.26 + s / 2, 0, -0.26 + s / 2).M(r, 1 - s).L(r, 1); }, 0.1, 1],
  k: [0.98, (p, w, s) => p.M(s / 2, 0).L(s / 2, 1).diag(s / 2, 0.22, w - s * 0.62, x, 0, 0).diag(w - s * 0.56, 0, w * 0.42, 0.44, 0.12, 0), 1, 0.2], l: [0, (p, w, s) => p.M(s / 2, 0).L(s / 2, 1), 1, 1],
  m: [1.52, (p, w, s) => { p.M(s / 2, 0).L(s / 2, x); arch(p, s / 2, w / 2, s); arch(p, w / 2, w - s / 2, s); }, 1, 1], n: [0.92, (p, w, s) => { p.M(s / 2, 0).L(s / 2, x); arch(p, s / 2, w - s / 2, s); }, 1, 1], o: [0.97, (p, w, s) => bowl(p, s / 2, w - s / 2, s), 0.8, 0.8],
  p: [0.94, (p, w, s) => { p.M(s / 2, -0.26).L(s / 2, x); bowl(p, s / 2, w - s / 2, s); }, 1, 0.8], q: [0.94, (p, w, s) => { p.M(w - s / 2, -0.26).L(w - s / 2, x); bowl(p, s / 2, w - s / 2, s); }, 0.8, 1], r: [0.66, (p, w, s) => { p.M(s / 2, 0).L(s / 2, x); const rx = w * 0.62, ry = 0.24; p.new().E(s / 2 + rx, x - s / 2 - ry, rx, ry, 180, 74); }, 1, 0.1],
  s: [0.88, (p, w, s) => S(p, w, s, x, 0, 0.225), 0.7, 0.7], t: [0.66, (p, w, s) => { const l = w * 0.38; p.M(l, 0.97).L(l, 0.2).C(l, s / 2, l + 0.06, s / 2, w, s / 2).M(0, x - s / 2).L(w, x - s / 2); }, 0.4, 0.4], u: [0.92, (p, w, s) => { const L = s / 2, R = w - s / 2, X = w / 2, rx = X - L, ry = Math.min(rx * 1.05, 0.3); p.M(L, x).L(L, s / 2 + ry).E(X, s / 2 + ry, rx, ry, 180, 360).M(R, 0).L(R, x); }, 1, 1],
  v: [1.02, (p, w, s) => p.diag(w / 2, 0, s * 0.54, x).diag(w / 2, 0, w - s * 0.54, x), 0.25, 0.25], w: [1.4, (p, w, s) => { const o = s * 0.52, a = w * 0.28; p.diag(a, 0, o, x).diag(a, 0, w / 2, x).diag(w - a, 0, w / 2, x).diag(w - a, 0, w - o, x); }, 0.25, 0.25], x: [1.02, (p, w, s) => p.diag(s * 0.56, 0, w - s * 0.56, x).diag(w - s * 0.56, 0, s * 0.56, x), 0.25, 0.25],
  y: [1.04, (p, w, s) => { const o = s * 0.54, X = w / 2, k = 0.26 / x; p.diag(X, 0, o, x).diag(X, 0, w - o, x, k * 1.2, 0.12); }, 0.25, 0.25], z: [0.86, (p, w, s) => p.M(0, x - s / 2).L(w, x - s / 2).M(0, s / 2).L(w, s / 2).diag(s * 0.7, s * 0.4, w - s * 0.7, x - s * 0.4, 0, 0), 0.6, 0.6],
});
const TAILS = 'gjpqy,', TOPS = { a: x, c: x, e: x, g: x, m: x, n: x, o: x, p: x, q: x, r: x, s: x, u: x, v: x, w: x, x, y: x, z: x };

// Alphabets from narrow to wide: letter width, stroke and spacing as fractions of the cap height.
export const SERIES = { B: { w: 0.42, s: 0.122, gap: 0.15 }, C: { w: 0.52, s: 0.142, gap: 0.18 }, D: { w: 0.62, s: 0.160, gap: 0.205 }, E: { w: 0.70, s: 0.188, gap: 0.235 }, L: { w: 0.60, s: 0.105, gap: 0.2 } };
const cache = new Map();
export function glyph(ch, series = 'D') { const k = series + ch; let g = cache.get(k); if (g) return g; const f = SERIES[series], d = G[ch]; if (!d) return null; const w = Math.max(f.s, d[0] * f.w), p = new Pen(); d[1](p, w, f.s); g = { w, s: f.s, lines: p.lines, l: d[2], r: d[3], top: TOPS[ch] ?? 1, bottom: TAILS.includes(ch) ? -0.27 : 0 }; cache.set(k, g); return g; }
export function layout(str, series = 'D', track = 1) { const f = SERIES[series], out = []; let x = 0, prev = 0; for (const ch of str) { if (ch === ' ') { x += f.w * 0.62; prev = 0; continue; } const g = glyph(ch, series); if (!g) continue; if (out.length) x += f.gap * track * (prev + g.l) / 2; out.push([g, x]); x += g.w; prev = g.r; } return { glyphs: out, width: x }; }

// Draw a line of lettering: `y` is the baseline in canvas pixels, `h` the cap height. align -1 left, 0 centre, 1 right. `max` squeezes it to fit.
export function text(c, str, px, y, h, { series = 'D', align = 0, max = 0, color, track = 1, rot = 0 } = {}) {
  const l = layout(str, series, track), k = max && l.width * h > max ? max / (l.width * h) : 1, W = l.width * h * k; c.save(); if (color) c.strokeStyle = color; c.translate(px, y); if (rot) c.rotate(rot); c.translate(-W * (align + 1) / 2, 0); c.scale(h * k, -h); c.lineCap = 'butt'; c.lineJoin = 'miter'; c.miterLimit = 3;
  for (const [g, x] of l.glyphs) { c.save(); c.translate(x, 0); c.beginPath(); c.rect(-0.3, g.bottom, g.w + 0.6, g.top - g.bottom); c.clip(); c.lineWidth = g.s; c.beginPath(); for (const q of g.lines) { c.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) c.lineTo(q[i][0], q[i][1]); if (q.closed) c.closePath(); } c.stroke(); c.restore(); }
  c.restore(); return W;
}
export const measure = (str, h, series = 'D', track = 1) => layout(str, series, track).width * h;

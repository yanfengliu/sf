// Plates, cutlery and mugs of those who eat and drink at the tables outside cafés: before them on the table and in their hands. Shapes and program are the crowd's own (assets/folk/act/kit.js); where everything is was noted when the movements of the far bodies were worked out (distant.js).
//   const l = noted(p, S)            the things of a finished pose, in the frame of the person: [{ id, tint, hand, m }]
//   const D = new Dishes(engine, crowd.acts.kit)
//   D.begin()                        once a frame, before
//   D.put(key, A, B, f, x, y, z, yaw, tall, low, far, fade)        A, B: the things of two neighbouring pictures, f: how far from the one to the other; low: how much higher the body sits than its pose says
export function noted(p, S) {
  const out = []; for (let j = 0; j < (p.items ? p.count : 0); j++) {
    const t = p.items[j], m = t.m, a = new Float32Array(12), hand = t.bone >= 0; if (hand) { const q = t.bone * 12; for (let r = 0; r < 12; r += 4) for (let c = 0; c < 4; c++) a[r + c] = S[q + r] * m[c] + S[q + r + 1] * m[4 + c] + S[q + r + 2] * m[8 + c] + (c === 3 ? S[q + r + 3] : 0); }
    else { const F = p.place, cy = F[3], sy = F[4]; for (let c = 0; c < 4; c++) { const x = m[c], y = m[4 + c], z = m[8 + c], w = c === 3 ? 1 : 0; a[c] = cy * x + sy * z + w * F[0]; a[4 + c] = y + w * F[1]; a[8 + c] = cy * z - sy * x + w * F[2]; } } out.push({ id: t.id, tint: t.tint, hand, m: a });
  } return out;
}

export class Dishes {
  constructor(engine, kit) {
    const own = this.kit = Object.create(Object.getPrototypeOf(kit)), { num, reach, geo, mat, start, count } = kit; Object.assign(own, { engine, num, reach, geo, mat, start, count, room: 0, n: 0, crowd: { draw: { list: this.list = [], out: null } } }); own.need(128); this.who = new Map(); this.alpha = new Float32Array(128); this.frame = 0; (engine.sets ??= []).push(this); this.moves = true;
  }
  begin() { this.list.length = 0; this.frame++; if (this.who.size > 200) for (const [k, p] of this.who) if (p.at < this.frame - 300) this.who.delete(k); }
  put(key, A, B, f, x, y, z, yaw, tall, low, far, fade) {
    let p = this.who.get(key); if (!p) this.who.set(key, p = { items: [], count: 0, place: new Float64Array(6), seed: key * 7 + 3, far: 0, fade: 0, at: 0 }); p.at = this.frame; p.far = far; p.fade = fade; p.count = A.length; const F = p.place; F[0] = x; F[1] = y; F[2] = z; F[3] = Math.cos(yaw); F[4] = Math.sin(yaw);
    for (let j = 0; j < A.length; j++) { const a = A[j]; let b = B[j]; if (b?.id !== a.id) { b = a; for (const q of B) if (q.id === a.id) { b = q; break; } } const t = p.items[j] ??= { id: null, bone: -1, m: new Float32Array(12), tint: 0, was: new Float32Array(12), seen: -9 }; if (t.id !== a.id) t.seen = -9; t.id = a.id; t.tint = a.tint; for (let i = 0; i < 12; i++) t.m[i] = a.m[i] + (b.m[i] - a.m[i]) * f; if (a.hand) { t.m[3] *= tall; t.m[7] *= tall; t.m[11] *= tall; } else t.m[7] -= low; } this.list.push(p);
  }
  flush() { const K = this.kit; K.flush(); if (this.alpha.length < K.n) this.alpha = new Float32Array(K.room); let n = 0; for (const p of this.list) for (let j = 0; j < p.count; j++) if (K.num[p.items[j].id] !== undefined) this.alpha[n++] = p.fade; }
  main() { const K = this.kit, G = K.view; G.begin(); for (let i = 0; i < K.n; i++) { if (!K.see[i]) continue; const d = K.far[i], a = this.alpha[i] * Math.min(1, (60 - d) / 8); if (a <= 0.01) continue; const t = (7 - d) / 0.9; /* the fine shape goes over into the plain one between 6.1 and 7 */ if (a < 0.999 || t <= 0 || t >= 1) G.put(K.part[i] * 2 + (t > 0.5 ? 0 : 1), i, a); else { G.put(K.part[i] * 2, i, Math.max(0.001, t)); G.put(K.part[i] * 2 + 1, i, -Math.max(0.001, t)); } } G.end(); }
  shadow(cam, eye) { this.kit.shadow(cam, eye); }
}

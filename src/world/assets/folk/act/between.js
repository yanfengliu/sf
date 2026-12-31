// What people hold, between two stored poses (crowd.js: keyed for those who stand some way off, steps for those who walk there; life/athome.js for whoever is posed ahead of time): spoon, roller and hand truck glide from one pose to the next like the hands that hold them, instead of hopping along behind.
//   keep(L, p)                         the things of a person as they are now, copied into L. What hangs on no bone is told in metres of the city (or of the vehicle), no longer from where the person stands: whoever walks is somewhere else a moment later. Its place is HERE then
//   carry(to, A, B, f) → how many      to: the things that are drawn, the same from picture to picture (the kit remembers in them where they were); A, B: the things of the two poses, f: how far it is from A to B
//   pass(to, L, p, f)                  for whoever goes over from pictures stored beforehand to the pose of the moment, or back (life/athome.js): p holds the things of the stored pictures as they are now, L those that keep() took of the other pose, f: the share of the stored one, the same as for the body.
//                                      Afterwards p holds what lies in between, in `to`
// Things that are in both lie in between. Whatever is only in one of them is there for the half that belongs to it.
const { sqrt } = Math, none = () => ({ id: null, bone: -1, tint: 0, m: new Float64Array(12), was: new Float64Array(12), seen: -9, narrow: undefined }), taken = [], hue = (a, b) => a === b || Array.isArray(a) && Array.isArray(b) && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] /* a colour is told anew each time */, same = (a, b) => a.id === b.id && a.bone === b.bone && hue(a.tint, b.tint);
export const HERE = Float64Array.of(0, 0, 0, 1, 0);

export function keep(L, p) {
  const n = p.items ? p.count : 0, q = p.place; for (let j = 0; j < n; j++) {
    const t = p.items[j], o = L[j] ??= none(), m = t.m, M = o.m; o.id = t.id; o.bone = t.bone; o.tint = t.tint; o.narrow = t.narrow; if (t.bone >= 0) { M.set(m); continue; }
    for (let c = 0; c < 4; c++) { const w = c === 3 ? 1 : 0, x = m[c], z = m[8 + c]; M[c] = q[3] * x + q[4] * z + w * q[0]; M[4 + c] = m[4 + c] + w * q[1]; M[8 + c] = -q[4] * x + q[3] * z + w * q[2]; }
  } L.length = n; return L;
}

export function pass(to, L, p, f) { p.count = carry(to, L, keep(p.passed ??= [], p), f); p.items = p.count ? to : null; if (p.count) p.place = HERE; }

export function carry(to, A, B, f) {
  let n = 0; taken.length = 0; const g = 1 - f, put = (a, b) => {
    const t = to[n] ??= none(); n++; if (!same(t, a)) t.seen = -9; t.id = a.id; t.bone = a.bone; t.tint = a.tint; t.narrow = a.narrow === undefined ? undefined : b ? a.narrow * g + (b.narrow ?? a.narrow) * f : a.narrow; if (!b) { t.m.set(a.m); return; }
    // An axis is as long as the thing is wide there, and that length may say something (a cloth keeps its bend in it): so length and direction go over each by itself.
    const M = t.m, P = a.m, Q = b.m; for (let c = 0; c < 3; c++) { const p = sqrt(P[c] ** 2 + P[4 + c] ** 2 + P[8 + c] ** 2) || 1, q = sqrt(Q[c] ** 2 + Q[4 + c] ** 2 + Q[8 + c] ** 2) || 1, x = P[c] / p * g + Q[c] / q * f, y = P[4 + c] / p * g + Q[4 + c] / q * f, z = P[8 + c] / p * g + Q[8 + c] / q * f, l = sqrt(x * x + y * y + z * z); if (l < .2) { const N = f < .5 ? P : Q; M[c] = N[c]; M[4 + c] = N[4 + c]; M[8 + c] = N[8 + c]; continue; } const s = (p * g + q * f) / l; M[c] = x * s; M[4 + c] = y * s; M[8 + c] = z * s; }
    for (let r = 3; r < 12; r += 4) M[r] = P[r] * g + Q[r] * f;
  };
  for (const a of A) { let k = -1; for (let j = 0; j < B.length; j++) if (!taken[j] && same(a, B[j])) { k = j; break; } if (k >= 0) { taken[k] = true; put(a, B[k]); } else if (f < .5) put(a, null); } if (f >= .5) for (let j = 0; j < B.length; j++) if (!taken[j]) put(B[j], null); return n;
}

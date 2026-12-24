// Clock faces for clock.js.
// faces: [{ f (frame), x, y, z, r (turn), hour, minute (lengths), w }] -> the same with the frame as numbers, so that a helper can hand it over.
export const numbers = faces => faces.map(({ f, ...q }) => { const o = f.w(0, 0, 0), a = f.w(1, 0, 0), b = f.w(0, 0, 1); return { ...q, o, x1: a.map((v, i) => v - o[i]), z1: b.map((v, i) => v - o[i]) }; });

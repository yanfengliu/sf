// The number of a railcar figure by figure, so that every car shows its own. On the lettering sheet lies a row with 0 to 9; the third part of a figure's place tells the material which figure of the car's number belongs there (../bus/letters.js).
// -> [{ decal, a, b }]   a, b: where the figure begins and ends, as shares of the whole width in the direction of reading. R: the rectangle of the row, last: that of a letter behind the number
export function cells(text, R, last = null) {
  if (!R) return []; const n = text.length + (last ? 1 : 0), du = (R.u1 - R.u0) / 10, o = [...text].map((c, i) => ({ decal: { ...R, u0: R.u0 + du * +c, u1: R.u0 + du * (+c + 1), layer: -(10 * (text.length - 1 - i) + +c + 1) / 100 }, a: i / n, b: (i + 1) / n })); if (last) o.push({ decal: last, a: (n - 1) / n, b: 1 }); return o;
}

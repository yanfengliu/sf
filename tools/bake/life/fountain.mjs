// Lotta's Fountain stands on a narrower island than the metre-wide street grid can describe.
// Apply absolute offsets in centimetres after measuring both kinds of traffic. This also
// covers a remeasurement that kept the previous order of turns for existing trips.
export function passFountain(roads, items) {
  const a = 32894, b = 14406, c = 27946;
  if (roads.lanes(a) !== 1 || roads.lanes(b) !== 4 || !roads.lanes(c) ||
      roads.to(a) !== roads.from(b) || roads.to(b) !== roads.from(c) ||
      !roads.corners(a).some(([x, z]) => Math.hypot(x - 1440, z - 1500) < 5)) {
    throw new Error("The junction at Lotta's Fountain has changed. Remeasure the island.");
  }
  const data = (name, key) => { const d = items.find(it => it.name === name).data[key]; return d.array ?? d; };
  const eo = data('edges', 'eo'), bo = data('bikes', 'bo');
  // On the four-lane approach keep the first lane and bring the farthest in to 4.1 m.
  const k = (b >> 1) * 3;
  eo[(a >> 1) * 3 + (a & 1)] = -130;
  eo[k + 2] = Math.round((410 - eo[k + (b & 1)]) / 3);
  bo[a] = -10;
  bo[b] = 450;
  bo[c] = 480;
}

// The visitor plaza, two viewing areas, airfield, lawns, piers and beaches
// already have separate entries. Identify them by map position so guests,
// the standing areas and the count checks use the same doors and paths.
const locate = (W, sites) => {
  const ids = sites.map(() => -1), xy = W.place.pxz;
  for (let i = 0; i < W.nPlaces; i++) {
    const x = xy[2 * i], z = xy[2 * i + 1];
    if (x > -2760 || x < -5000 || z > -240 || z < -870) continue;
    for (let j = 0; j < sites.length; j++) {
      const [kind, u, v] = sites[j];
      if (Math.abs(x - u) < 1 && Math.abs(z - v) < 1 && W.kind(i) === kind) ids[j] = i;
    }
  }
  return ids;
};

export function shorePlaces(W) {
  const [plaza, upper, lower, ...field] = locate(W, [
    ['sight', -4909, -676], ['sight', -4964.3, -741.8], ['sight', -4922.3, -766.7],
    ['park', -3933.3, -265.3], ['park', -4175.6, -395.5], ['park', -4375.3, -554.5],
    ['park', -4505.5, -722], ['sight', -4451, -848.7], ['sight', -4399.1, -819.4],
    ['beach', -3642, -412.1], ['beach', -2848.2, -500.6], ['park', -2924.9, -411.4],
  ]);
  return { plaza, views: [upper, lower], field };
}

// Room counts in the source are estimates for a larger floor or a whole
// building. A flat may have fewer bedrooms after dividing the landing.
// Count the finished bedrooms and guest rooms before fitting the plumbing.
// Keep the hall bath and individual en suites. Use the extra plumbed room
// for laundry first, then a place to work or keep food near the kitchen.
export function serviceRooms(P) {
  for (const h of P.homes) {
    if (h.kind !== 'home' || h.floors.length !== 1 || h.baths < 2 || h.baths <= Math.ceil((h.beds + 1) / 2)) continue;
    const rooms = P.zones.filter(z => z.home === h.id && !z.public);
    const sleepers = rooms.filter(z => z.name === 'bed' || z.name === 'guest').length;
    const baths = rooms.filter(z => z.name === 'bath');
    let extra = baths.length - Math.ceil((sleepers + 1) / 2);
    if (extra < 1) continue;
    const shared = baths.filter(z => {
      const doors = P.doors.filter(d => d.a === z.id || d.b === z.id);
      const d = doors[0], next = d && P.zones[d.a === z.id ? d.b : d.a];
      return !z.step && !z.cellar && doors.length === 1 && d.kind === 'door' &&
        next?.home === h.id && /^(hall|living|studio)$/.test(next.name);
    });
    // Leave the most usable common bath. Keep its approach and avoid
    // taking a second bathroom if it is reached only from a bedroom.
    const width = z => Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]);
    const score = z => Math.min(width(z), 2000) + Math.min(z.area, 5) * 100 - (z.wins.length ? 60 : 0);
    shared.sort((a, b) => score(b) - score(a));
    const main = shared.shift();
    if (!main || width(main) < 1250 || main.area < 3.3) continue;
    const food = rooms.find(q => q.name === 'kitchen' || q.cook);
    const close = z => food && Math.hypot(
      Math.max(0, food.b[0] - z.b[2], z.b[0] - food.b[2]),
      Math.max(0, food.b[1] - z.b[3], z.b[1] - food.b[3])) < 3600;
    const has = name => rooms.some(q => q.name === name);
    for (const z of shared) {
      if (extra < 1) break;
      if (width(z) < 1250 || z.area < 2.6) continue;
      if (!has('laundry') && !z.wins.length) z.name = 'laundry';
      else if (z.wins.length && z.area >= 3 && !has('study')) z.name = 'study';
      else if (z.wins.length && !has('nook')) z.name = 'nook';
      else if (!has('pantry') && close(z)) z.name = 'pantry';
      else if (!has('study') && z.area >= 4 && width(z) >= (has('store') ? 1500 : 1600)) z.name = 'study';
      else z.name = has('store') && !has('closet') ? 'closet' : 'store';
      if (z.name !== 'laundry') P.wets.set(z.k, (P.wets.get(z.k) ?? []).filter(q => q !== z));
      h.baths--;
      extra--;
    }
  }
}

// Street things put right by hand round City Hall and on the square in front of it. Format: regions/README.md.
const C = Math.cos(0.16511), S = Math.sin(0.16511), V = (u, v) => [+(43.389 + u * C + v * S).toFixed(2), +(2465.57 - u * S + v * C).toFixed(2)]; // the axes of City Hall: u to Polk Street, v to Grove Street
const north = -9.46; // the streets run 9.46 degrees west of north
const row = (u0, v0, u1, v1, r = 9) => { const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.ceil(l / 12)); return Array.from({ length: n + 1 }, (_, i) => ({ at: V(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n), r, what: ['pay_station'] })); };

export default {
  drop: [
    { at: V(5.9, 44.7), r: 1.5, what: ['fountain'] }, // it stood inside City Hall
    { at: V(168.9, -43.9), r: 1.5, what: ['fountain'] }, // and this one in a bed of the playground
    // one pay station serves a whole row of cars; the list of the city names each of its parking spaces
    ...row(83.5, -77, 83.5, -60, 5), ...row(83.5, -15, 83.5, -8, 5), ...row(96, 88, 177, 88, 7), ...row(141, -89, 167, -89, 6), ...row(188, -89, 193, -89, 5), ...row(205.3, 30, 205.3, 79, 7),
  ],
  add: [
    ...[[83.5, -70, 270], [83.5, -11.8, 270], [111.4, 88, 180], [144.1, 88, 180], [171.9, 88, 180], [152.5, -89, 0], [190.4, -89, 0], [205.3, 41.3, 90], [205.3, 70.6, 90]].map(([u, v, t]) => ({ what: 'pay_station', at: V(u, v), turn: north + t })),
    { what: 'fountain', at: V(164.7, -36.4), turn: north + 270 }, { what: 'fountain', at: V(164.7, 41.4), turn: north + 270 },
    ...[[164.6, -42.6], [164.6, 47.3], [183.4, 79], [104.4, -24.6], [186.2, 24.8]].map(([u, v]) => ({ what: 'litter_bin', at: V(u, v), turn: north })),
    ...[0, 1, 2, 3].map(i => ({ what: 'bike_rack', at: V(168.4 + 1.1 * i, 79.8), turn: north })),
  ],
};

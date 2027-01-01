// Where the lens of a film will be in the next seconds: [[x, y, z, k], …], one place for every quarter of a second. k: how many times nearer its length brings things than an ordinary one, as in ../../buildings/near.js. Known beforehand, because a film is a function of its seconds: so whatever shows only from near by can be fetched for everybody the lens is about to come to (../../assets/folk/near.js).
//   film: sf.film (../../../app/film/index.js). Nothing where no film is on, after a cut, and from where on the lens goes along with somebody who is not there yet
export const SOON = 3, EVERY = .25;
const { min, tan, PI } = Math, ORDINARY = tan(25 * PI / 180);
export function ahead(film, soon = SOON) {
  const F = film?.on ? film.F : null, L = []; if (!F) return L; const t0 = film.sec; for (let i = 1; i * EVERY <= soon + 1e-9; i++) { const t = t0 + i * EVERY; if (t > F.length) break; const q = F.at(t), u = t - q.start; if (q.own || !F.take && q !== film.q) break; try { const [x, y, z] = q.at(u, film.cast?.frames(q.since + q.world(u)) ?? null); if (!(x + y + z < Infinity)) break; L.push([x, y, z, ORDINARY * F.aspect * q.dial.lens(u) / 18]); } catch { break; } } return L;
}

// Where the lens of a film will be in the next seconds: [[x, y, z, k], …], one place for every quarter of a second. k: how many times nearer its length brings things than an ordinary one, as in ../../buildings/near.js. Known beforehand, because a film is a function of its seconds: so whatever shows only from near by can be fetched for everybody the lens is about to come to (../../assets/folk/near.js).
//   film: sf.film (../../../app/film/index.js). Nothing where no film is on, after a cut, and from where on the lens goes along with somebody who is not there yet
export const SOON = 3, EVERY = .25;
const { min, tan, PI } = Math, ORDINARY = tan(25 * PI / 180);
export function ahead(film, soon = SOON) {
  const F = film?.on ? film.F : null, L = []; if (!F) return L; const t0 = film.sec; for (let i = 1; i * EVERY <= soon + 1e-9; i++) { const t = t0 + i * EVERY; if (t > F.length) break; const q = F.at(t), u = t - q.start; if (q.own || !F.take && q !== film.q) break; try { const [x, y, z] = q.at(u, film.cast?.frames(q.since + q.world(u)) ?? null); if (!(x + y + z < Infinity)) break; L.push([x, y, z, ORDINARY * F.aspect * q.dial.lens(u) / 18]); } catch { break; } } return L;
}

// The whole way of the lens by the city's clock, for whoever must not notice it (../../assets/folk/face.js, shun): { n, t: [seconds], at: [x, y, z, x, …] }, ten places for every second. A film of one take is one way from its first second to its last; where films cut, each shot is one, and nobody knows of the next. The same object as long as it is the same way; null: no film is on.
//   clock: what the city's clock shows now
const STEP = .1; let last = null;
export function course(film, clock) {
  const F = film?.on ? film.F : null, q = F?.shots ? film.q ?? F.at(film.sec) : null; if (!q) return last = null; const take = F.take, begun = clock - (film.gone ?? 0) - (take ? q.since : 0), of = take ?? q; if (last && last.of === of && last.cast === film.cast && Math.abs(last.begun - begun) < .05) return last;
  const t = [], at = []; for (const s of take ? F.shots : [q]) { if (s.own) continue; const n = Math.max(1, Math.ceil(s.length / STEP)), from = begun + (take ? s.since : 0); for (let i = 0; i <= n; i++) { const u = s.length * i / n, w = s.world(u); try { const [x, y, z] = s.at(u, film.cast?.frames(s.since + w) ?? null); if (x + y + z < Infinity) { t.push(from + w); at.push(x, y, z); } } catch { /* whoever carries the lens is not there yet */ } } } return last = { of, cast: film.cast, begun, n: t.length, t, at };
}

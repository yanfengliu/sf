import { ARMS, AXIS, BOWS, COURT, DISCS, FORECOURT, FRAMES, LONG, RECTS, STAIR, W as V, WAYS, WHEELS, circle, crescent, oblong, ribbonOf, three } from './valley.plan.js';
import { deYoung } from './de-young.ground.js';
import { teaGarden } from './tea-garden.ground.js';
import { tulips } from './tulips.ground.js';
import { murphy } from './murphy.ground.js';
import { academy } from './academy.ground.js';
import { sport } from './sport.ground.js';
import { concourse } from './concourse.ground.js';
import { temple } from './temple.ground.js';

// Where the paths of Blue Heron Lake and McBean's pond run onto their bridges. Heights: the laser ground, meeting the decks of src/world/ponds/decks.js; outlines and colours: the aerial picture of 2022.
// A bridge's own frame: s along it from the outer shore to the island, t to the right.
const frame = (X, Z, a) => { const c = Math.cos(a), n = Math.sin(a); return (s, t, y) => y === undefined ? [X + s * c + t * n, Z - s * n + t * c] : [X + s * c + t * n, Z - s * n + t * c, y]; };
const R = frame(-4987.5, 3753.1, 1.0856), W = frame(-4825.3, 3570.3, Math.atan2(-18.9, -7.5)), M = frame(-4429.76, 3727.61, Math.atan2(14.49, -9.99));
const worn = { stone: 'asphalt', colour: '#8f877b' }, sandy = { stone: 'asphalt', colour: '#a09382' }, bank = { stone: 'soil', colour: '#5d4c38' };

// ---- the valley in front of the Conservatory of Flowers (plan: valley.plan.js) ----
const lay = P => P.map(p => V(...p)), tar = { stone: 'asphalt', colour: '#74675d' }, earth = { stone: 'gravel', colour: '#4c3a2b' }, stone = { stone: 'concrete', colour: '#8f887b', size: 0 }, turf = { stone: 'soil', colour: '#5d4c38' };
const t = STAIR, half = t.wide / 2, plane = (f, a, b, u0, u1) => [[u0, a], [u1, a], [u1, b], [u0, b]].map(([u, v]) => V(u, v, f(v)));
// The two beds of agapanthus behind the piers at the head of the stair: half an oval each, let into the terrace (the west one runs towards the stair, the east one away from it, as the terrace's outline does).
const PIERBEDS = [[-1, 36.4, 1.62, 1.8], [1, 36.5, 1.15, 1.6]].map(([s, v, a, b]) => Array.from({ length: 15 }, (_, i) => { const w = (i / 14 - 0.5) * Math.PI; return [s * (half + 0.35 - a * Math.cos(w)), v - s * b * Math.sin(w)]; }));
// Corner of the turf where two paths meet: su, sv = the side of the turf, r = how far it is rounded off.
const corner = (u, v, su, sv, r) => [[u - su * 0.12, v - sv * 0.12], [u + su * r, v - sv * 0.12], ...[0, 18, 36, 54, 72, 90].map(a => [u + su * r * (1 - Math.sin(a * Math.PI / 180)), v + sv * r * (1 - Math.cos(a * Math.PI / 180))]), [u - su * 0.12, v + sv * r]];
const valley = {
  areas: [
    { name: 'Conservatory Valley, lawn', pave: 'lawn', ring: lay([[-44, 23.4], [42, 23.4], [42, 30], [45.5, 48.5], [60, 50], [66, 60], [71, 76], [72, 100], [62, 111], [32, 117.4], [14, 115], [0, 112], [-15, 110.4], [-32, 104], [-60, 94], [-66, 62], [-62, 53], [-44, 49]]) },
    { name: 'Conservatory, terrace', pave: tar, edge: stone, ring: lay([[-half - 0.35, 22.4], ...PIERBEDS[0], [-half - 0.35, t.head], [half + 0.35, t.head], ...PIERBEDS[1], [half + 0.35, 22.4]]), y: [V(-7.5, 22.4, 75.22), V(7.5, 22.4, 75.22), V(-7.5, 30, 75.05), V(7.5, 30, 75.05), V(-7.5, 36, 74.84), V(7.5, 36, 74.84), V(-7.5, t.head, t.top), V(7.5, t.head, t.top)] },
    ...PIERBEDS.map((bow, i) => ({ name: 'Conservatory, bed behind a pier', pave: { stone: 'soil', colour: '#43341f' }, ring: lay([[i ? 8.3 : -8.3, bow[0][1]], ...bow, [i ? 8.3 : -8.3, bow.at(-1)[1]]]) })),
    { name: 'Conservatory, under the stair', pave: stone, edge: stone, ring: lay([[-half + 0.03, t.head], [-half + 0.03, t.foot], [half - 0.03, t.foot], [half - 0.03, t.head]]), y: plane(v => t.top - 0.32 - (v - t.head) * (t.top - t.bottom) / (t.foot - t.head), t.head, t.foot, -7, 7) },
    { name: 'Conservatory, foot of the stair', pave: tar, edge: turf, ring: lay([[-half - 0.35, t.foot], [-half - 0.35, 49.2], [-9.2, 51.1], [-9.2, 53.6], [9.4, 53.6], [9.4, 51.1], [half + 0.35, 49.2], [half + 0.35, t.foot]]), y: [V(-8, t.foot, t.bottom), V(8, t.foot, t.bottom), V(-9, 51, 71.88), V(9, 51, 71.87), ...[[-9.2, 71.785], [-6.5, 71.775], [-5, 71.801], [-3.5, 71.833], [-2, 71.861], [-0.5, 71.875], [1, 71.874], [2.5, 71.861], [4, 71.836], [5.5, 71.802], [7, 71.762], [8, 71.752], [9.2, 71.757]].map(([u, y]) => V(u, 53.6, y))] },
    ...WAYS.map(w => ({ name: `Conservatory Valley, ${w.name}`, pave: tar, ring: lay(ribbonOf(w.line, w.wide)) })),
    ...[[-6, 53.77, -1, 1, 2], [-3.5, 53.77, 1, 1, 1.5], [4.45, 53.77, -1, 1, 1.5], [7.05, 53.77, 1, 1, 2], [-3.5, 95.85, 1, -1, 2.4], [4.45, 95.75, -1, -1, 2.4], [7.05, 87.35, 1, -1, 1.8], [7.05, 89.45, 1, 1, 2.6], [-3.3, 98.45, 1, 1, 1.5], [4.5, 98.35, -1, 1, 1.5]].map(c => ({ name: 'Conservatory Valley, corner', pave: tar, ring: lay(corner(...c)) })),
    ...[[[-6.1, 90.5], [-6.35, 93.4], [-7.4, 95.8], [-9.8, 97.9], [-8.6, 99.2], [-5.6, 97.4]], [[7.15, 91], [7.45, 93.4], [8.5, 95.5], [10.6, 97.4], [9.6, 98.8], [6.6, 97]]].map(ring => ({ name: 'Conservatory Valley, corner', pave: tar, ring: lay(ring) })),
    // beds: bare soil, on which valley.js sets the flowers
    ...[...RECTS, ...LONG].map(r => ({ name: 'bed', pave: earth, edge: turf, ring: lay(oblong(r)), y: three(r) })), ...[...DISCS, ...WHEELS].map(q => ({ name: 'round bed', pave: earth, edge: turf, ring: lay(circle(q[0], q[1], q[2], q[2] > 3 ? 36 : 20)), y: three(q) })), ...BOWS.map(b => ({ name: 'crescent', pave: earth, edge: turf, ring: lay(crescent(b)), y: three(b) })),
    { name: 'long bed, edging', pave: stone, ring: lay(oblong(AXIS, 0.16)) }, { name: 'long bed', pave: earth, edge: stone, ring: lay(oblong(AXIS)), y: three(AXIS) },
    ...FRAMES.map(f => ({ name: 'sloping bed', pave: earth, edge: turf, ring: lay([[f.u - 3, 32.9], [f.u - 3, 44], [f.u + 3, 44], [f.u + 3, 32.9]]), y: plane(f.y, 32.9, 44, f.u - 3, f.u + 3) })),
    // the court in front of the underpass, the banks behind its curved walls, the drive above it
    ...[['court', 'lawn', COURT.apron], ['west bank', earth, COURT.west], ['east bank', earth, COURT.east], ['drive above', tar, COURT.drive]].map(([n, pave, a]) => ({ name: `underpass, ${n}`, pave, edge: turf, ring: lay(a.ring), y: a.y.map(p => V(...p)) })),
    ...ARMS.map(w => ({ name: `underpass, ${w.name}`, pave: tar, ring: lay(ribbonOf(w.line, w.wide)) })), { name: 'underpass, in front of the arch', pave: tar, ring: lay(FORECOURT) },
  ],
  steps: [{ line: [V(0, t.foot), V(0, t.head)], wide: t.wide, foot: t.bottom, head: t.top, n: t.n, stone: 'concrete', colour: '#7d5847' }],
  drop: [{ ring: lay([[-58, 16.5], [-58, 48], [-80, 46], [-80, 94], [-20, 111], [14, 118], [74, 124], [74, 38], [56.5, 44], [44, 38], [44, 26], [39, 19.2], [39, 18.6], [-40, 18.6]]), what: ['paths'] }, { ring: lay([[-9, 38], [-9, 49], [9, 49], [9, 38]]), what: ['steps', 'paths'] }],
};

export default {
  areas: [
    ...valley.areas, ...deYoung.areas, ...teaGarden.areas, ...tulips.areas, ...murphy.areas, ...academy.areas, ...sport.areas, ...concourse.areas, ...temple.areas,
    { name: 'Rustic Bridge, outer shore', pave: worn, edge: bank, ring: [R(-11.6, -2.9), R(-11.6, 0.95), R(-12.7, 1.5), R(-12.5, 3.2), R(-12.2, 6.2), R(-14.8, 6.4), R(-15.1, 2.6), R(-15.9, 0), R(-16.6, -3), R(-17.6, -6.2), R(-15.6, -7.4), R(-14.4, -5.2), R(-13.2, -3.5)],
      y: [R(-11.6, -2.9, 88.82), R(-11.6, 0.95, 88.82), R(-13, -1, 88.70), R(-13, 1.8, 88.62), R(-12.3, 6.3, 88.44), R(-14.8, 6.4, 88.36), R(-15.1, 2.6, 88.46), R(-15.9, 0, 88.40), R(-16.6, -3, 88.36), R(-17.6, -6.2, 88.30), R(-15.6, -7.4, 88.44), R(-13.6, -4, 88.62)] },
    { name: 'Rustic Bridge, island', pave: sandy, edge: bank, ring: [R(10.4, -2.9), R(10.4, 0.95), R(11.3, 2.2), R(11.8, 4.6), R(12.0, 8.8), R(14.6, 9.0), R(14.4, 4.4), R(14.3, 0.5), R(14.6, -3.6), R(15.4, -7.6), R(16.2, -11.2), R(13.4, -12.0), R(12.7, -8.2), R(11.9, -5.0), R(11.2, -3.6)],
      y: [R(10.4, -2.9, 89.30), R(10.4, 0.95, 89.29), R(11.8, 4.6, 89.14), R(12.0, 8.8, 89.06), R(14.6, 9.0, 89.42), R(14.4, 4.4, 89.44), R(14.3, 0.5, 89.52), R(14.6, -3.6, 89.62), R(15.4, -7.6, 89.72), R(16.2, -11.2, 89.80), R(13.4, -12.0, 89.36), R(12.7, -8.2, 89.24), R(11.9, -5.0, 89.20)] },
    { name: 'Eastern bridge, outer shore', pave: worn, edge: bank, ring: [W(3.9, -6.9), W(3.9, 9.4), W(2.4, 10.4), W(0.4, 11.2), W(-3.4, 10.6), W(-3.4, -8.4), W(0.4, -8.6), W(2.4, -7.7)],
      y: [W(3.9, -6.9, 90.20), W(3.9, 0, 90.34), W(3.9, 9.4, 90.20), W(2, -5, 89.94), W(2, 1, 90.12), W(2, 8, 89.88), W(0, -7, 89.70), W(0, 1, 89.96), W(0, 9, 89.70), W(-3.4, -8.4, 89.50), W(-3.4, 1, 89.62), W(-3.4, 10.6, 89.46)] },
    { name: 'Eastern bridge, island', pave: sandy, edge: bank, ring: [W(17.1, -6.0), W(17.1, 9.0), W(18.8, 10.2), W(21.4, 10.4), W(24.2, 8.6), W(24.2, 3), W(24.0, -2.6), W(23.6, -6.6), W(20.6, -7.4)],
      y: [W(17.1, -6.0, 90.32), W(17.1, 1, 90.94), W(17.1, 9.0, 90.80), W(19, -6.6, 90.36), W(19, 1, 91.02), W(19, 9, 90.84), W(21.4, -6, 90.62), W(21.4, 1, 91.12), W(21.4, 9, 91.08), W(24.2, 8, 91.26), W(24.2, 1, 91.28), W(23.6, -6.4, 90.76)] },
    { name: 'Plank bridge, east', pave: { stone: 'asphalt', colour: '#6b6a68' }, edge: bank, ring: [M(0.8, -1.7), M(0.8, 1.7), M(-1.0, 2.0), M(-3.6, 1.9), M(-3.6, -1.9), M(-1.0, -2.0)], y: [M(0.8, -1.7, 72.22), M(0.8, 1.7, 72.22), M(-0.6, 0, 72.23), M(-3.6, 1.9, 72.12), M(-3.6, -1.9, 72.14)] },
    { name: 'Plank bridge, west', pave: { stone: 'soil', colour: '#6f5f49' }, edge: bank, ring: [M(16.8, -1.7), M(16.8, 1.7), M(18.6, 2.0), M(21.2, 1.9), M(21.2, -1.9), M(18.6, -2.0)], y: [M(16.8, -1.7, 72.25), M(16.8, 1.7, 72.25), M(18.4, 0, 72.27), M(21.2, 1.9, 72.32), M(21.2, -1.9, 72.36)] },
  ],
  steps: [...valley.steps, ...teaGarden.steps, ...concourse.steps, ...temple.steps], drop: [...temple.drop, ...concourse.drop, ...valley.drop, ...deYoung.drop, ...teaGarden.drop, ...murphy.drop, ...academy.drop, ...sport.drop], walls: [...academy.walls, ...concourse.walls, ...temple.walls],
};

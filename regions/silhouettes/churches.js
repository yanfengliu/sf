// Each church: its masses, roofs, towers and front from a few numbers (plan.js has where it stands). u, v in metres in the axes of its house, heights above its foot.
import { Church, ROOF, rectP, oct, square, clip, GLASS } from './kit.js';
import { CHURCHES, ringOf } from './plan.js';
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { ccw } from '../../src/world/assets/landmarks/mesh.js';
import { pinnacle } from '../../src/world/assets/landmarks/parts.js';

const { slate, tile, lead, flat } = ROOF;
const doors = (xs, w, sill, spring, more = {}) => xs.map(x => ({ x, w, sill, spring, steps: 0, ...more }));
const lights = (xs, w, sill, spring, more = {}) => xs.map(x => ({ x, w, sill, spring, ...more }));
const gothic = { point: 1 };

const BUILD = {
  'st-dominic'(C) {
    const col = 0xaaa596, A = 'ashlar';
    C.nave(-34.9, 19, -9.4, 4, 22, 29.8, 'u', slate, col, A, 'Pair', col, { lo: 15.5 });
    for (const [u1, a, b, to] of [[-10.2, -13.4, -9.4, '+v'], [3, 4, 10, '-v']]) { C.body(rectP(-32, u1, a, b), 12, col, A, 'Tall'); C.lean(-32, u1, a, b, 12, 15.8, to, slate, col, A); }
    C.nave(3, 13, -15.9, 13.4, 21, 28, 'v', slate, col, A, 'Tall');
    for (const [side, v] of [['-v', -16.7], ['+v', 14.2]]) C.front({ side, u: 8, v, w: 10.2, eave: 21, ridge: 28.2, col, mat: A, rose: { y: 17, r: 2.6 }, windows: lights([-2.6, 0, 2.6], 1.5, 4, 10.5, gothic) });
    C.apse(19, -2.7, 6.6, '+u', 20, 27, col, A, slate);
    C.body(rectP(13, 32, -17.4, -9.4), 12.5, col, A, 'Small', col, { cap: flat[0] }); C.body(rectP(13, 29.6, 4, 13.6), 11, col, A, 'Small', col, { cap: flat[0] }); C.body(rectP(24, 33.2, -9.2, 1.2), 13, col, A, 'Small', col, { cap: slate[0] });
    // the flying buttresses of the seismic work after 1989
    for (const [v0, v1, us, side] of [[-13.4, -9.4, [-30, -24, -18, -12], '-v'], [10, 4, [-30, -23.8, -17.6, -11.4, -5.2, 1], '+v']]) {
      C.buttresses([us[0], v0], [us.at(-1), v0], side, us.length, 12.6, col, 0.9);
      for (const u of us) { const v = v0 + Math.sign(v0) * 0.45; C.G.use(col, { sty: STY.silAshlar }); C.G.beam(u, 13.1, v, u, 19.8, v1, 0.5, 0.75); pinnacle(C.G, u, v, 11.6, 14.2, 16.4, 0.34, col, { open: C.near, fin: 0.3 }); }
    }
    C.front({ u: -35.8, v: -2.7, w: 13.4, eave: 22, ridge: 30.4, col, mat: 'ashlar', doors: [...doors([0], 3.4, 1.2, 5.2, { point: 1, rise: 2.6 }), ...doors([-4.6, 4.6], 2, 1.2, 4.2, { point: 1, rise: 1.6 })], windows: lights([0], 6, 10.4, 17, { point: 1, rise: 4.4 }), rose: { y: 25, r: 1.4 } });
    for (const v of [-8.9, 3.5]) pinnacle(C.G, -35.2, v, 19.5, 27, 33, 0.75, col, { open: C.near, fin: 0.5 });
    C.tower({ u: -5.5, v: -10.4, w: 8.4, col, mat: A, b0: 28.6, b1: 37.5, apex: 43, top: 'pinnacles', corner: true, open: { point: 1, n: 2 } });
  },
  'st-patrick'(C) {
    const col = 0x97543f, trim = 0xbcb29c, B = 'brick';
    C.nave(-20.2, 16, -9.6, 2.8, 22, 30.4, 'u', slate, col, B, 'Tall', trim);
    C.body(rectP(-19.7, 16, 2.8, 10), 14, col, B, 'Pair', trim); C.lean(-19.7, 16, 2.8, 10, 14, 18.5, '-v', slate, col, B);
    C.apse(16, -3.5, 5.8, '+u', 19, 27.6, col, B, slate); C.body(rectP(16, 21.6, 2.4, 9.6), 12, col, B, 'Small', trim, { cap: flat[0] });
    C.front({ u: -21.05, v: -3.45, w: 12.4, eave: 22, ridge: 30.6, col, mat: B, trim, doors: doors([-4.3, 5.15], 1.8, 0.9, 3.4, { point: 1, rise: 1.5 }), windows: lights([-4.3, 5.15], 1.4, 9, 15.5, { point: 1, rise: 1.4 }) });
    C.front({ u: -20.5, v: 6.45, w: 7.1, eave: 14, ridge: 17.6, col, mat: B, trim, doors: doors([0], 1.9, 0.9, 3.5, { point: 1, rise: 1.6 }), windows: lights([0], 2.6, 7.5, 11, { point: 1, rise: 2.2 }), cross: false });
    C.tower({ u: -23, v: -2.3, w: 6.1, col, mat: B, trim, b0: 28, b1: 36.6, apex: 40.2, top: 'crenel', corner: true, door: '-u', open: { point: 1, n: 2 } });
  },
  'st-boniface'(C) {
    const col = 0xcdbb98, trim = 0xdccfae, P = 'stucco';
    C.nave(-24.5, 24, -11.6, 12.2, 23.5, 29.6, 'u', tile, col, P, 'Tall', trim);
    C.nave(-13.6, 1.8, -14.7, -11.4, 20, 26.4, 'v', tile, col, P, 'Pair', trim);
    C.front({ u: -5.9, v: -15.55, w: 15.4, eave: 20, ridge: 27, col, mat: P, trim, doors: doors([-5.3, 5.3], 2, 1.1, 3.8), windows: lights([-5.3, 5.3], 1.7, 9, 15), cross: false });
    for (const [u, r] of [[-12.4, 1.25], [0.7, 1.35]]) { const Q = oct(u, -15.6, r); C.walls(Q, -1.2, 29, col, P); C.cornice(Q, 28.6, 0.22, 0.4, trim); C.G.use(tile[0], { sty: STY.tile }); C.G.pyramid(oct(u, -15.6, r * 1.1), 29, u, 33.6, -15.6); C.cross(u, 33.4, -15.6, 1.4); }
    C.tower({ u: -5.9, v: -15.2, w: 6.4, col, mat: P, trim, b0: 34, b1: 42.5, apex: 53, top: 'lantern', roof: tile, door: '-v', clock: true, open: { n: 2, lr: 0.74 } });
  },
  'sherith-israel'(C) {
    const col = 0xc0a47c, trim = 0xd0b894, A = 'ashlar', M = rectP(-18.6, 19.6, -14.3, 14.8);
    C.body(M, 23.5, col, A, 'Pair', trim, { lo: 9.5, cap: flat[0] }); C.body(rectP(-19, -18.5, -9.4, 10.4), 23.5, col, A, null, trim); C.body(rectP(-5.5, 11.5, -14.9, -14.2), 23.5, col, A, null, trim);
    for (const [u, v] of [[-15.6, -11.3], [16.6, -11.3], [-15.6, 11.8], [16.6, 11.8]]) { const Q = square(u, v, 3.1); C.body(Q, 26.4, col, A, 'Small', trim); C.G.use(lead[0], { sty: STY.seamed }); C.G.pyramid(square(u, v, 3.3), 26.4, u, 29.6, v); }
    C.dome({ u: 4.2, v: 0.2, r: 10.3, y0: 23.6, drum: 7.4, rise: 7, col, trim, mat: A, roof: lead, lantern: 1.3 });
    C.body(rectP(15, 19.6, -6, 6), 28, col, A, null, trim, { base: false, cap: flat[0] });
    C.front({ u: -19.85, v: 0.5, w: 19.6, eave: 23.5, ridge: 27.6, col, mat: A, trim, doors: doors([-4.7, 0, 4.7], 3.3, 1.8, 5.2), windows: lights([0], 10.4, 10.2, 16.4, { rise: 5.2 }), rose: { y: 16.4, r: 3.7, z: -0.44 } });
    C.front({ side: '-v', u: 3, v: -15.5, w: 17, eave: 23.5, ridge: 27.6, col, mat: A, trim, windows: lights([0], 9.4, 9.6, 16.2, { rise: 4.7 }), rose: { y: 16.2, r: 3.4, z: -0.44 }, cross: false });
  },
  'trinity-st-peters'(C) {
    const col = 0x9a9282, trim = 0xb6ad9a, R = 'rubble';
    C.nave(-19, 19, -2, 12.9, 14, 19.5, 'u', slate, col, R, 'Pair', trim);
    C.nave(-7, 10, -5, 13, 14, 19, 'v', slate, col, R, 'Tall', trim);
    C.nave(-0.5, 16.5, 12.6, 17.4, 11, 16.4, 'v', slate, col, R, 'Small', trim);
    C.nave(-20, 11.5, -16.5, -6, 9.5, 13.6, 'u', slate, col, R, 'Small', trim);
    C.apse(12, 5.5, 8, '+u', 14, 18.5, col, R, slate);
    C.front({ side: '+v', u: 8, v: 18.3, w: 17, eave: 11, ridge: 16.8, col, mat: R, trim, doors: doors([-4.8, 0, 4.8], 2.5, 0.9, 3.5), rose: { y: 11.6, r: 1.8 } });
    C.tower({ u: 1.7, v: 5.7, w: 14, col, mat: R, trim, b0: 21, b1: 28, apex: 32, top: 'crenel', corner: true, open: { point: 1, n: 3 } });
  },
  'st-anne'(C) {
    const col = 0xcfa68f, trim = 0xe2d3bd, P = 'stucco';
    C.nave(-31, 32.8, -12, 7, 23, 30.6, 'u', tile, col, P, 'Pair', trim, { lo: 14.5 });
    for (const [u0, a, b, to] of [[-19, -15.2, -12, '+v'], [-1, 7, 9.9, '-v']]) { C.body(rectP(u0, 24, a, b), 13.5, col, P, 'Tall', trim); C.lean(u0, 24, a, b, 13.5, 17, to, tile, col, P); }
    C.nave(-19.5, -5.5, -18.6, 18.6, 22, 29, 'v', tile, col, P, 'Pair', trim);
    for (const [side, v] of [['-v', -19.4], ['+v', 19.4]]) C.front({ side, u: -12.5, v, w: 14, eave: 22, ridge: 29.3, col, mat: P, trim, rose: { y: 17.5, r: 2.7 }, windows: lights([-3.6, 0, 3.6], 1.6, 5, 10) });
    C.apse(-31, -2.5, 6, '-u', 17, 22.5, col, P, tile);
    for (const [a, b] of [[-19, -12], [7, 14.8]]) C.body(rectP(-36, -19.5, a, b), 9, col, P, 'Small', trim, { cap: tile[0] });
    C.dome({ u: -12.4, v: -2.8, r: 7.5, y0: 29.4, drum: 4.4, rise: 5.3, col, trim, mat: P, roof: tile, lantern: 1.6 });
    C.front({ u: 33.7, v: -2.75, w: 12.9, eave: 24, ridge: 31.2, col, mat: P, trim, doors: [...doors([0], 2.8, 1.5, 5), ...doors([-3.9, 3.9], 2.2, 1.5, 4.4)], windows: lights([-4.4, -2.2, 0, 2.2, 4.4], 1.3, 20.4, 22.8, { depth: 0.3 }), rose: { y: 13.8, r: 3.2 } });
    for (const v of [7.9, -13.4]) C.tower({ u: 28.4, v, w: 8.4, col, mat: P, trim, b0: 37, b1: 45.6, apex: 55, top: 'tile', roof: tile, door: '+u', open: { n: 2 } });
  },
  'st-cecilia'(C) {
    const col = 0xd6c8a6, trim = 0xe8ddc2, P = 'stucco';
    C.nave(-27, 34.1, -8.5, 8.5, 19, 25.2, 'u', tile, col, P, 'Tall', trim);
    for (const [u0, u1, a, b, to] of [[-5, 34, 8.5, 10.2, '-v'], [-32.4, -5.4, 8.5, 11.8, '-v'], [-34, -8.4, -14.8, -8.5, '+v']]) { C.body(rectP(u0, u1, a, b), 9.5, col, P, 'Pair', trim); C.lean(u0, u1, a, b, 9.5, 12.6, to, tile, col, P); }
    C.body(rectP(-35.9, -27, -8.5, 4.4), 10, col, P, 'Small', trim, { cap: tile[0] });
    C.front({ u: 34.95, v: 0.4, w: 17.4, eave: 19, ridge: 25.6, col, mat: P, trim, doors: [...doors([0], 2.8, 1.2, 4.8), ...doors([-4.8, 4.8], 2.3, 1.2, 4.3)], windows: lights([-5.6, 5.6], 1.2, 9, 12.4), rose: { y: 13.4, r: 2.8 } });
    C.tower({ u: 28, v: -10, w: 6, col, mat: P, trim, b0: 27.6, b1: 35.4, apex: 41.6, top: 'cupola', roof: tile, door: '+u', open: { n: 1 } });
  },
  'st-paul'(C) {
    const col = 0xb9b4a8, trim = 0xd2ccbe, A = 'ashlar';
    C.nave(-24, 23.7, -8, 6, 15.5, 21, 'u', slate, col, A, 'Tall', trim, { lo: 12 });
    for (const [a, b, to] of [[-11.5, -8, '+v'], [6, 8.9, '-v']]) { C.body(rectP(-21, 17, a, b), 10.5, col, A, 'Pair', trim); C.lean(-21, 17, a, b, 10.5, 14, to, slate, col, A); }
    C.nave(-17, -8, -16.6, 14.6, 13, 18, 'v', slate, col, A, 'Tall', trim);
    for (const [side, v] of [['-v', -17.4], ['+v', 15.4]]) C.front({ side, u: -12.5, v, w: 9, eave: 13, ridge: 18.4, col, mat: A, trim, windows: lights([-2.2, 2.2], 1.3, 4, 9.5, gothic), rose: { y: 12.4, r: 1.5 } });
    C.apse(-23.5, -1, 6.4, '-u', 12.5, 19, col, A, slate);
    { const Q = oct(-12.2, -1.2, 1.25); C.walls(Q, 19, 23.4, col, A); C.cornice(Q, 23, 0.25, 0.35, trim); C.G.use(slate[0], { sty: STY.silSlate }); C.G.pyramid(oct(-12.2, -1.2, 1.4), 23.3, -12.2, 29.4, -1.2); C.cross(-12.2, 29.2, -1.2, 1.4); }
    C.front({ u: 24.3, v: -1, w: 9.6, eave: 16, ridge: 23, col, mat: A, trim, windows: lights([0], 4.6, 10, 13, { point: 1, rise: 3 }), rose: { y: 19, r: 1.4 } });
    C.body(rectP(24.2, 29.9, -5.4, 2.5), 6.4, col, A, null, trim); C.gable([24.3, 30.3], [-5.4, 2.5], 6.4, 9.2, 'u', slate, col, A);
    C.front({ u: 30.5, v: -1.45, w: 7.9, eave: 6.4, ridge: 9.4, col, mat: A, trim, doors: doors([0], 2.8, 1.4, 4, { point: 1, rise: 2.1, depth: 0.45 }), cross: false });
    C.tower({ u: 20.7, v: -9.2, w: 6.8, col, mat: A, trim, b0: 27, b1: 35, apex: 59.9, top: 'spire', roof: slate, door: '+u', corner: true, open: { point: 1, n: 2 } });
    C.tower({ u: 21.4, v: 6.8, w: 6, col, mat: A, trim, b0: 23.6, b1: 30.6, apex: 52.5, top: 'spire', roof: slate, door: '+u', corner: true, open: { point: 1, n: 2 } });
  },
  'st-brigid'(C) {
    const col = 0x928e85, trim = 0xb4afa4, R = 'rubble';
    C.nave(-15, 23.5, -9.5, 10.5, 20, 26, 'u', slate, col, R, 'Tall', trim);
    C.body(rectP(-24.4, -0.8, 10.5, 14.6), 11, col, R, 'Pair', trim); C.lean(-24.4, -0.8, 10.5, 14.6, 11, 15, '-v', slate, col, R); C.body(rectP(17, 23.5, 10.5, 14.6), 11, col, R, 'Pair', trim, { cap: slate[0] });
    C.nave(-14.5, -5, -13.6, 14.6, 19, 25, 'v', slate, col, R, 'Tall', trim);
    C.apse(-15, 0.5, 9, '-u', 16.5, 23, col, R, slate, 'Pair');
    C.front({ u: 24.4, v: 0.5, w: 13, eave: 20, ridge: 26.5, col, mat: R, trim, doors: doors([-3.9, 0, 3.9], 2.5, 1.1, 3.9), windows: lights([-4.9, 4.9], 1.3, 8.6, 12), rose: { y: 14.6, r: 3 } });
    C.tower({ u: 20.3, v: -10.3, w: 8.6, col, mat: R, trim, b0: 22.4, b1: 30.5, apex: 43.1, top: 'pyramid', roof: slate, door: '+u', open: { n: 2 } });
  },
  'st-vincent'(C) {
    const col = 0xb38a70, trim = 0xd0c2a8, B = 'brick';
    C.nave(-8, 8, -16.9, 20.8, 19, 26, 'v', slate, col, B, 'Tall', trim);
    for (const [a, b] of [[-11, -8], [8, 10]]) C.body(rectP(a, b, -9, 20.4), 11, col, B, 'Pair', trim, { cap: lead[0] });
    C.nave(-11, 10, 4, 13, 19, 25, 'u', slate, col, B, 'Tall', trim);
    C.front({ u: 0.5, v: -17.8, w: 15.6, eave: 19, ridge: 26.6, col, mat: B, trim, doors: [...doors([0], 3, 0.9, 4.2, { point: 1, rise: 2.3 }), ...doors([-4.9], 2, 0.9, 3.6, { point: 1, rise: 1.6 })], windows: lights([0], 4, 9, 14, { point: 1, rise: 3.2 }), rose: { y: 21.4, r: 1.5 } });
    C.tower({ u: -7.3, v: -13.8, w: 8.4, col, mat: B, trim, b0: 24, b1: 31.6, apex: 41.4, top: 'pyramid', roof: slate, door: '-v', corner: true, open: { point: 1, n: 2 } });
  },
  'st-francis'(C) {
    const col = 0xd9d6cc, trim = 0xeae8e0, P = 'stucco';
    C.nave(-20.5, 15, -7.2, 9, 15, 24, 'u', ROOF.green, col, P, 'Tall', trim);
    C.body(rectP(14.8, 17.7, -3.8, 5.9), 16, col, P, null, trim);
    for (const [v, side] of [[-7.2, '-v'], [9, '+v']]) { C.buttresses([-19.4, v], [12.8, v], side, 7, 13.6, col, 0.8); for (let i = 0; i < 7; i++) pinnacle(C.G, -19.4 + i * 32.2 / 6, v + Math.sign(v) * 0.22, 13, 16, 18.6, 0.28, trim, { open: C.near, fin: 0.25 }); }
    C.front({ u: 18.6, v: 1.05, w: 9.5, eave: 18, ridge: 26.5, col, mat: P, trim, doors: doors([0], 3, 1.2, 4.6, { point: 1, rise: 2.4 }), windows: lights([-3.5, 3.5], 1, 8, 11.2, { point: 1, rise: 1.2 }), rose: { y: 13.4, r: 2.3 } });
    for (const [u, v] of [[17.4, -6.7], [17.2, 8.8]]) C.tower({ u, v, w: 5.8, col, mat: P, trim, b0: 22.6, b1: 29.4, apex: 33.5, top: 'pinnacles', door: '+u', corner: true, open: { point: 1, n: 2 } });
  },
  'notre-dame-des-victoires'(C) {
    const col = 0xb89a74, trim = 0xcdbfa4, B = 'brick';
    C.nave(-20.4, 16, -6.5, 6.4, 12, 18, 'u', slate, col, B, 'Pair', trim);
    C.body(rectP(-13.5, -6, 6.4, 9), 9, col, B, 'Small', trim, { cap: lead[0] });
    C.front({ u: 16.9, v: -0.33, w: 5.5, eave: 14, ridge: 18.6, col, mat: B, trim, doors: doors([0], 2.6, 2.6, 5.4), rose: { y: 11.4, r: 1.35 } });
    for (const [v, w] of [[-5.5, 4.9], [4.4, 4]]) C.tower({ u: 14.7, v, w, col, mat: B, trim, b0: 14.8, b1: 19.4, apex: 24, top: 'cupola', roof: lead, open: { n: 1, ys: 0.34 } });
  },
  'first-unitarian'(C) {
    const col = 0xa28e74, trim = 0xbca888, R = 'rubble', O = ccw(ringOf(CHURCHES['first-unitarian']));
    for (const Q of [clip(O, -13.5, 45, -45, 45), clip(O, -36, -13.5, -0.8, 45)]) C.body(Q, 6.8, 0xc4b393, 'stucco', 'Small', trim, { base: false, cap: flat[0] }); // the center's halls round the court
    C.nave(-30.7, -13.5, -33.7, -1.5, 14, 21, 'v', tile, col, R, 'Pair', trim);
    C.front({ u: -22.25, v: -34.6, w: 17.4, eave: 14, ridge: 21.4, col, mat: R, trim, doors: doors([-4.6, -1.6, 1.4], 2.2, 0.6, 3.2), rose: { x: -1.1, y: 10.4, r: 2.8 } });
    C.cross(-22.4, 21.2, -12.3, 1.8);
    C.tower({ u: -28.7, v: -33.3, w: 6.2, col, mat: R, trim, b0: 12.4, b1: 17.3, apex: 20.5, top: 'pyramid', roof: tile, door: '-v', open: { n: 2 } });
  },
  swedenborgian(C) { // the little bell gable of brick beside the garden
    const G = C.G, col = 0x8d5f48;
    G.use(col, { sty: STY.brick }); G.box(10.7, -1.2, 11.1, 12.3, 11.6, 12.1); G.box(10.7, 11.6, 11.1, 11.05, 13.2, 12.1); G.box(11.95, 11.6, 11.1, 12.3, 13.2, 12.1); G.box(10.6, 13.2, 11.05, 12.4, 13.55, 12.15, '');
    G.use(tile[0], { sty: STY.tile }); G.pyramid(rectP(10.45, 12.55, 10.95, 12.25), 13.55, 11.5, 14.4, 11.6);
    G.use(0x5c4a2c, { sty: STY.metal, rough: 0.35 }); G.lathe(11.5, 11.6, [[0.3, 12.1], [0.26, 12.2], [0.17, 12.5], [0.12, 12.75], [0, 12.8]], 10);
    C.cross(11.5, 14.2, 11.6, 1.0);
  },
  'vedanta-temple'(C) {
    const col = 0xd4d9dc, trim = 0xeeeeea, red = 0x8e4a3a, G = C.G;
    const win = (u, v, r, y, n = 8) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, d = r * Math.cos(Math.PI / n) + 0.03, x = u + d * Math.cos(a), z = v + d * Math.sin(a), tx = -Math.sin(a) * 0.3, tz = Math.cos(a) * 0.3; G.use(GLASS, { sty: STY.glass, ex: 4 }); G.quad(x + tx, y, z + tz, x - tx, y, z - tz, x - tx, y + 1.3, z - tz, x + tx, y + 1.3, z + tz); } };
    const dome = (u, v, r, y0, y1, h, c, onion) => { const Q = oct(u, v, r); C.walls(Q, y0, y1, col, 'stucco'); C.cornice(Q, y1 - 0.2, 0.2, 0.28, trim); if (C.near) win(u, v, r, y1 - 1.9); C.bulb(u, v, y1 + 0.05, r * 0.95, h, c, 'seamed', onion); G.use(0xc2a24a, { sty: STY.metal, rough: 0.3 }); G.lathe(u, v, [[0.06, y1 + h], [0.16, y1 + h + 0.3], [0.04, y1 + h + 0.55], [0, y1 + h + 1.1]], 6); };
    // the round corner tower: shaft, open loggia on eight thin columns, red onion dome
    const Q = oct(-13.7, 2.1, 2); C.walls(Q, -1.2, 11.9, col, 'stucco'); C.cornice(Q, 11.6, 0.3, 0.4, trim); if (C.near) for (const y of [2.6, 5.8, 9]) win(-13.7, 2.1, 2, y);
    G.use(trim, { sty: STY.smooth }); for (const [x, z] of oct(-13.7, 2.1, 1.82)) G.lathe(x, z, [[0.13, 11.9], [0.09, 12.2], [0.09, 13.5], [0.15, 13.7]], 6);
    C.walls(oct(-13.7, 2.1, 1.95), 13.7, 14.2, col, 'stucco'); C.cornice(oct(-13.7, 2.1, 1.95), 13.95, 0.24, 0.3, trim); G.use(trim, { sty: STY.smooth }); G.cap2(oct(-13.7, 2.1, 1.9), 13.7, false);
    C.bulb(-13.7, 2.1, 14.25, 1.8, 3.1, red, 'seamed', 0.36); G.use(0xc2a24a, { sty: STY.metal, rough: 0.3 }); G.lathe(-13.7, 2.1, [[0.07, 17.3], [0.18, 17.6], [0.05, 17.85], [0, 18.5]], 6);
    dome(-7, 2, 1.35, 11.2, 13.6, 2.4, red, 0.32); dome(-1.6, 1.9, 1.7, 11.2, 13.2, 1.6, 0x77807a, 0); dome(13.9, -2, 1.4, 11.2, 13.4, 2.1, 0x6f9080, 0.2);
    const T = square(2.2, 1.9, 1.25); C.walls(T, 11.2, 15, col, 'stucco'); C.cornice(T, 14.6, 0.2, 0.3, trim); G.use(trim, { sty: STY.concrete }); G.teeth(T, 15, 0.42, 0.55, 0.25, 0.32, { inset: 0.05 }); G.use(flat[0], { sty: STY.roof }); G.cap2(T, 14.95);
  },
  glide(C) {
    const col = 0xd2c3a0, trim = 0xe6dcc0, P = 'stucco', M = rectP(-13.4, 13.4, -8.7, 9.5);
    C.body(M, 19.4, col, P, 'Pair', trim, { lo: 5, cap: flat[0] }); C.G.use(tile[0], { sty: STY.tile }); C.G.sweep(M, 19.4, [[0.03, 0], [0.55, 0.06], [0.03, 0.62]]);
    C.front({ u: 2.9, v: -9.5, w: 21, eave: 19.4, ridge: 19.4, col, mat: P, trim, coping: false, cross: false, doors: doors([-6, 0, 6], 2.4, 0.4, 3.2), windows: lights([-9, -6, -3, 0, 3, 6, 9], 1.5, 8, 15) });
    C.tower({ u: -10.6, v: -6.6, w: 5.9, col, mat: P, trim, b0: 23.4, b1: 30.3, apex: 37.3, top: 'tile', roof: tile, door: '-v', open: { n: 1 } });
  },
  'tin-how'(C) { // the temple's balcony on the top floor, over Waverly Place
    const red = 0x9d2a20, green = 0x2f6d55, gold = 0xc9a23c;
    for (const [y, deep, roofed] of [[13.1, 1.05, true], [9.4, 0.8, false]]) {
      const g = C.face(-0.25, -9.35, '-v'); g.use(red, { sty: STY.timber }); g.box(-3.4, y - 0.24, 0, 3.4, y, deep); g.box(-3.4, y + 0.98, deep - 0.09, 3.4, y + 1.08, deep);
      for (const x of [-3.35, 3.27]) g.box(x, y + 0.9, 0, x + 0.08, y + 1.06, deep);
      g.use(green, { sty: STY.smooth }); for (let x = -3.25; x < 3.3; x += 0.26) g.box(x, y, deep - 0.07, x + 0.06, y + 0.98, deep - 0.02, 'b');
      if (roofed) {
        g.use(red, { sty: STY.timber }); for (const x of [-3.35, -1.15, 1.07, 3.25]) g.box(x, y, deep - 0.12, x + 0.11, y + 2.7, deep - 0.01);
        g.box(-3.45, y + 2.55, 0, 3.45, y + 2.75, deep); g.use(green, { sty: STY.tile }); g.quad(-3.7, y + 2.72, deep + 0.35, 3.7, y + 2.72, deep + 0.35, 3.5, y + 3.5, 0.02, -3.5, y + 3.5, 0.02); g.quad(3.7, y + 2.71, deep + 0.35, -3.7, y + 2.71, deep + 0.35, -3.5, y + 3.49, 0.02, 3.5, y + 3.49, 0.02); g.box(-3.75, y + 2.66, deep + 0.28, 3.75, y + 2.76, deep + 0.4);
        g.use(gold, { sty: STY.metal, rough: 0.35 }); g.box(-1, y + 2.0, 0, 1, y + 2.5, 0.07); g.box(-3.6, y + 3.5, 0, 3.6, y + 3.62, 0.1);
        for (const x of [-2.25, -0.05, 2.15]) { g.use(0x2a2420, { sty: STY.dark }); g.box(x - 0.01, y + 2.2, deep - 0.18, x + 0.01, y + 2.55, deep - 0.16); g.use(0xc4261c, { sty: STY.smooth, ex: 26 }); g.lathe(x, deep - 0.17, [[0.05, y + 1.72], [0.19, y + 1.82], [0.23, y + 1.98], [0.19, y + 2.14], [0.05, y + 2.22]], 8); }
      }
    }
    C.home();
  },
};

export const church = id => (ctx, near) => { const p = CHURCHES[id], C = new Church(ctx, near, p); BUILD[id](C); C.done(); };

// A modest tower for a church by rule: its shaft out of the roof, a stage with openings, a cap and a cross.
const WALLS = [0xd3c6a8, 0xdad6cb, 0xc5b49a, 0xb9b3a6, 0xa9735c], CAPS = [tile, slate, ROOF.green, slate, tile];
export const steeple = ([x, z, y, a, s, top, body, id]) => (ctx, near) => {
  const C = new Church(ctx, near, { o: [x, z], a, y, front: '+u' }), k = id % 5, col = WALLS[k], roof = CAPS[(id >> 3) % 5], mat = k === 4 ? 'brick' : 'stucco', trim = 0xe4ddcc, w = s * 2;
  const over = top - body, cap = Math.max(1.6, Math.min(over * 0.42, w * 1.7)), cross = Math.min(1.8, Math.max(1, over * 0.14)), b1 = top - cap - cross * 0.8, b0 = Math.max(body + 0.4, b1 - Math.min(3.6, w * 1.15)), from = Math.max(-1.2, body - 3);
  const P = square(0, 0, s); C.walls(P, from, b0, col, mat); C.cornice(P, b0 - 0.25, 0.16, 0.28, trim);
  if (b1 - b0 > 1.6) C.eachFace(0, 0, s, g => C.belfry(g, w, b0, b1, col, STY[mat === 'brick' ? 'brick' : 'concrete'], { n: w > 4.5 ? 2 : 1, point: k % 2, depth: 0.4, trim })); else C.walls(P, b0, b1, col, mat);
  C.cornice(P, b1 - 0.2, 0.28, 0.4, trim); C.G.use(roof[0], { sty: STY[roof[1]] }); C.G.pyramid(square(0, 0, s + 0.26), b1 + 0.18, 0, top - cross * 0.8, 0); C.flat(square(0, 0, s + 0.26), b1 + 0.17);
  C.cross(0, top - cross, 0, cross); C.done('tower');
};

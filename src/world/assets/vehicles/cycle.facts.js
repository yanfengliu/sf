// What people ride or push. As everywhere the front is at -z, x to the right, y up from the road; z = 0 lies midway between the wheels, which are the guides.
//
//   rider    what the poses read (../folk/poses.js: mount, pedals, tread, halting). Only here z counts FORWARDS, from the same middle:
//            axle [height, z] of the crank axle, crank its length, pedal [its middle from the middle plane, half its thickness], post [lowest, highest top of the saddle],
//            bar [height, z, distance of the grips' middles, how far their outer ends point back in radians, radius]
//   loose    the pieces that move; leaf: number in `leaves`, at: where the origin of the piece stands, all in the frame of the section:
//            cranks   both arms in one piece. Turn it about x by drawn - a, a = pedals(seed, time): the angle of the right arm from upright, forwards
//            pedal    one piece for both sides, origin in its middle: at ±x on the end of its arm; the left one turned by pi about y. Tip its front down by tread(a)
//            saddle   with its post, origin in the middle of its top: for a top at the height h it stands at z + (h - y) * lean
//            bar      fork, mudguard, lamp and bar in one piece. Steering turns it about `axis` through `at`, and the front wheel with it
//   the scooter has other numbers: rider  deck [height of the deck where one stands], mid: where the middle of the free deck lies, forwards from the middle between the wheels, free: how far it is from there to the neck in front and to the hood behind;
//            bar as above, but its z counts from that middle. loose: bar as above; stand: turned about x through `at` by `up` it lies folded under the deck, drawn as it is it carries the parked scooter.
//            Only the front wheel is a piece of its own: the rear one is smaller, sits under its hood and is part of the frame (it is as round as a wheel, so nobody sees that it stands still)
//   turn     (rider) how far ahead of the grips the axis passes about which the bar turns, and the sine of its lean backwards
//   lamps    lie in the middle plane: one in front and one behind, nothing to mirror
//   doors    it has none: the list only holds the same pieces at rest, so that the stage and whoever draws a parked one gets the whole thing
const pieces = (r, bar, h) => { const [y, z] = r.axle, lean = 0.3055, x = r.pedal[0]; return { loose: { cranks: { leaf: 0, at: [0, y, -z], drawn: Math.PI / 2 }, pedal: { leaf: 1, x, reach: r.crank }, saddle: { leaf: 2, y, z: -z, lean }, bar: { leaf: 3, at: bar, axis: [0, 0.9397, 0.3420] } },
  doors: [{ section: 0, side: 1, z: 0, width: 0, leaves: [[0, 0, y, -z, 0], [1, x, y, -z - r.crank, 0], [1, -x, y, -z + r.crank, Math.PI], [2, 0, h, -z + (h - y) * lean, 0], [3, ...bar, 0]].map(([leaf, ...at]) => ({ leaf, shut: at, open: at })) }] }; };
const wheels = (y, z) => [{ x: 0, y, z: -z, side: 1, front: true }, { x: 0, y, z, side: 1, front: false }];

const CITY = { axle: [0.28, -0.08], crank: 0.17, pedal: [0.135, 0.013], post: [0.78, 0.95], bar: [1.02, 0.23, 0.52, 0.30, 0.0165], turn: [-0.004, 0.342] }, RENT = { axle: [0.28, -0.093], crank: 0.17, pedal: [0.135, 0.013], post: [0.78, 0.95], bar: [1.02, 0.227, 0.52, 0.30, 0.0165], turn: [0.036, 0.342] };
export const CYCLES = {
  bicycle: { family: 'cycle', kind: 'cycle', label: 'Bicycle', length: 1.74, width: 0.66, height: 1.06, radius: 0.343, sections: [{ guides: [-0.52, 0.52], ends: [-0.863, 0.878], wheels: wheels(0.343, 0.52), gap: 0, behind: 0 }], rider: CITY, ...pieces(CITY, [0, 0.3276, -0.4777], 0.90), lamps: { front: [[0, 1.0, -0.36, 0.018]], rear: [[0, 0.724, 0.712, 0.018]] },
    paint: [[0.13, 0.14, 0.15], [0.20, 0.27, 0.36], [0.62, 0.64, 0.65], [0.35, 0.21, 0.11], [0.16, 0.33, 0.30], [0.62, 0.12, 0.10], [0.86, 0.86, 0.83], [0.30, 0.48, 0.60], [0.78, 0.38, 0.10]] },
  ebike: { family: 'cycle', kind: 'cycle', label: 'Rented e-bike', length: 1.79, width: 0.66, height: 1.05, radius: 0.335, sections: [{ guides: [-0.56, 0.56], ends: [-0.895, 0.895], wheels: wheels(0.335, 0.56), gap: 0, behind: 0 }], rider: RENT, ...pieces(RENT, [0, 0.3196, -0.5177], 0.88), lamps: { front: [[0, 0.83, -0.69, 0.03]], rear: [[0, 0.664, 0.794, 0.03]] },
    paint: [[0.075, 0.08, 0.085], [0.05, 0.16, 0.62], [0.075, 0.08, 0.085], [0.80, 0.82, 0.83]] },
  scooter: { family: 'cycle', kind: 'cycle', label: 'Shared e-scooter', length: 1.32, width: 0.62, height: 1.185, radius: 0.159, sections: [{ guides: [-0.509, 0.509], ends: [-0.668, 0.649], wheels: wheels(0.159, 0.509).slice(0, 1), gap: 0, behind: 0 }], rider: { deck: 0.147, mid: -0.132, free: [0.209, -0.209], bar: [1.129, 0.376, 0.51, 0.40, 0.0179], turn: [0.004, 0.244] },
    loose: { bar: { leaf: 0, at: [0, 0.159, -0.49205], axis: [0, 0.96970, 0.24429] }, stand: { leaf: 1, at: [0, 0.113, -0.179], up: -1.745 } }, doors: [{ section: 0, side: 1, z: 0, width: 0, leaves: [[0, 0, 0.159, -0.49205, 0], [1, 0, 0.113, -0.179, 0]].map(([leaf, ...at]) => ({ leaf, shut: at, open: at })) }], lamps: { front: [[0, 1.143, -0.354, 0.02]], rear: [[0, 0.238, 0.645, 0.02]] },
    paint: [[0.04, 0.50, 0.52], [0.05, 0.44, 0.47], [0.04, 0.50, 0.52], [0.10, 0.55, 0.55]] },
};

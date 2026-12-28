// A full street at a turning. The car stays on its route and still obeys
// the signal, other traffic, vehicles on rails and those already crossing.
//   node tools/life/turn.mjs
import assert from 'node:assert/strict';
import { Driving } from '../../src/world/life/driving.js';
import { SIGN, TURN } from '../../src/world/life/roads.js';

const scenarios = ['clear', 'signal', 'yellow', 'through', 'back', 'one lane', 'first lane open', 'queued', 'short', 'early', 'reserved', 'committed', 'train', 'crossing', 'bicycle'];
for (const turn of [TURN.left, TURN.right]) for (const reason of scenarios) {
  const D = new Driving(), i = turn === TURN.left ? 0 : 1, j = 1 - i;
  const from = { link: 1, lane: i, len: 50, q: [] };
  const street = [0, 1].map(lane => ({ link: 2, lane, len: 55, q: [] }));
  const paths = street.map(({ lane }) => ({ curve: true, node: 1, from, lane, link: 2, turn, len: 15, q: [] }));
  const c = { s: 49, piece: from, links: [1, 2], k: 0, n: 2, locks: [], L: 5, W: 2, plan: [paths[i], street[i]], ahead: 70 };
  const old = c.plan;
  street[i].q.push({ s: 6, L: 5, v: 0 });
  D.R = {
    lanes: () => 2, lane: (l, k) => street[k], onto: () => i, curve: (l, k, next, p) => paths[p],
    sign: () => SIGN.light, light: () => ({}), shows: () => 2, clash: () => [0, 3, 0, 3],
    at(p, s, o) { o.x = o.z = 0; }
  };
  D.onTrack = [];
  if (reason === 'signal') D.R.shows = () => 0;
  if (reason === 'yellow') D.R.shows = () => 1;
  if (reason === 'through') paths[i].turn = TURN.ahead;
  if (reason === 'back') paths[i].turn = TURN.back;
  if (reason === 'one lane') D.R.lanes = () => 1;
  if (reason === 'first lane open') street[i].q.length = 0;
  if (reason === 'queued') street[j].q.push({ s: 9, L: 5, v: 0 });
  if (reason === 'short') street[j].len = 18;
  if (reason === 'early') c.s = 30;
  if (reason === 'reserved') {
    // There's ten metres to the next bumper, but a car in the crossing
    // has already taken most of that space.
    street[j].q.push({ s: 15, L: 5, v: 0 });
    D.lock({ locks: [], L: 5 }, paths[j]);
  }
  if (reason === 'committed') D.lock(c, paths[i]);
  if (reason === 'train') { D.onTrack = [0, 0, 1, 0, 0]; D.t = D.railsAt = 0; }
  if (reason === 'crossing') D.lock({ locks: [], L: 5 }, { node: 1, from: {} });
  if (reason === 'bicycle') {
    D.other = new Driving({ wheels: true }); D.other.R = {};
    D.other.lock({ locks: [], L: 2 }, { node: 1, from: { link: 3 } });
  }
  D.turnLane(c, 20);
  if (reason === 'clear') {
    assert.equal(c.plan[0], paths[j]); assert.equal(c.plan[1], street[j]);
    const chosen = c.plan; D.turnLane(c, 21); assert.equal(c.plan, chosen);
  } else {
    assert.equal(c.plan, old, reason); assert.equal(c.ahead, 70);
  }
  assert.equal(c.piece, from); assert.deepEqual(c.links, [1, 2]);
  assert.equal(c.locks.length, Number(reason === 'committed'));
}
console.log(2 * scenarios.length, 'turns checked in both directions.');

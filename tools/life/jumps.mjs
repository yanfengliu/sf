// Turn the clock several times in a busy hour. On the page each start
// installs the new occupant of a rendering slot. A departure for the same
// slot in that response then removes the occupant, even during a pause.
//   node tools/life/jumps.mjs [--dir public/world/life] [--after <hours>]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { args } from './open.mjs';
import { unpack } from '../bake/pack.mjs';
import { Stream } from '../../src/world/life/stream.js';

const dir = path.resolve(args.dir ?? 'public/world/life'), after = args.after && path.resolve(args.after);
const load = file => unpack(fs.readFileSync(after && fs.existsSync(path.join(after, file)) ?
  path.join(after, file) : path.join(dir, file)));
const views = [
  ['K4', 821, 632],
  ['J3', -30, -118],
  ['E3', -4922, -701],
];
const slots = s => new Set([...s.people.values()].flatMap(p => p.slot >= 0 ? [p.slot] : []));
const times = day => day === 190 ?
  [36599.375, 36595.5, 36630.375, 36599.375, 36600, 36600] :
  [39962.875, 39959, 39960, 39960, 39991, 39962.875];
let lost = 0, stale = 0, short = 0;
for (const day of [179, 190]) {
  const folk = await load('folk/' + day + '.bin');
  for (const [name, x, z] of views) {
    const s = new Stream({ reach: 265, most: 7500 });
    s.addNet(name, await load(name + '/net.bin'));
    s.addFolk(folk);
    const clock = times(day), hour = Math.floor(clock[0] / 3600);
    s.addHour(name, hour, await load(name + '/' + day + '/' + hour + '.bin'));
    let live = 0, reused = 0, hidden = 0, left = 0;
    for (const [i, time] of clock.entries()) {
      // The still test advances the scene by 1.32 seconds after a jump.
      const T = time - 1.32, old = slots(s), u = x + (i % 3) * 10;
      s.off = 120 - T;
      s.zero = T;
      s.jump(T, u, z);
      const frame = s.step(T, u, z), active = slots(s);
      const starts = new Set(frame.come.map(q => q[0])), stops = new Set(frame.go.map(q => q[0]));
      for (const slot of old) {
        if (starts.has(slot)) reused++;
        else if (!stops.has(slot)) left++;
      }
      for (const slot of starts) if (stops.has(slot) && !active.has(slot)) short++;
      for (const slot of active) if (!starts.has(slot) || stops.has(slot)) hidden++;
      live += active.size;
    }
    assert.ok(live > 0, 'No people on ' + name);
    console.log(day, name, clock.length, 'jumps,', live, 'live slots,', reused, 'reassigned,', hidden, 'hidden,', left, 'stale');
    lost += hidden;
    stale += left;
  }
}
console.log('Short stays ending on arrival', short);
assert.equal(lost, 0, 'A fresh person disappears on the jump');
assert.equal(stale, 0, 'A former occupant remains after a jump');

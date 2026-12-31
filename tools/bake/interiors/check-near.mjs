// What only a lens close by can see is there only for a lens: the brass of an ordinary sash window, which every home of the city has many of, stays as light as it was. node tools/bake/interiors/check-near.mjs
import assert from 'node:assert/strict';
import { sashKeep, sashLift, sashLock } from '../../../src/world/interiors/brass.js';
import { Pen } from '../../../src/world/interiors/pen.js';

const brass = (fine, lod = 0) => { const pen = new Pen(lod); pen.fine = fine; sashLock(pen, 0, 1, 0, 0.1); sashKeep(pen, 0, 1, 0); for (const x of [-0.2, 0.2]) sashLift(pen, x, 0, 0); return pen.n; };
const plain = brass(0), near = brass(2e-5); assert.ok(plain <= 80, `latch and lifts of an ordinary window: ${plain} corners, 72 at first`); assert.ok(near > 1500, `where a lens comes near only ${near} corners`);
console.log(`Brass of a sash window: ${plain} corners, ${near} where a lens comes near: passed.`);

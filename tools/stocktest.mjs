// node tools/stocktest.mjs — a late southern section may share a sheet
// with a surveyed house. Records for the two must stay separate.
import assert from 'node:assert/strict';
import { Stock, place } from '../src/world/interiors/stock.js';

const T = { n: 1, o: new Int32Array(2), x0: -2744, z0: 10540 };
const known = { rooms: 2 };
let calls = 0;
const store = new Stock([], { town: { T }, sheet: async () => {
  calls++;
  return new Map([[place(T.x0, T.z0), known]]);
} });
assert.equal(store.has(-1), false);
assert.equal(store.has(0), true);
assert.equal(store.has(1), false);
T.o = new Int32Array(6);
assert.equal(store.has(1), true);
assert.equal(store.has(2), true);
assert.equal(store.has(3), false);
assert.equal(await store.told(2), null);
assert.equal(calls, 0);
assert.equal(await store.told(0), known);
assert.equal(await store.told(1), null);
assert.equal(calls, 1);
assert.equal(store.loading, 0);
console.log('Late sections can open and only city records use survey data.');

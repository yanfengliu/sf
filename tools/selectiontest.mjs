// Building cards must work before and after the address table arrives.
import assert from 'node:assert/strict';
import { buildingFinder } from '../src/app/select.js';

const house = { id: 0, no: 241, st: 'EXAMPLE', use: 'SRES', y: 3, h: 5, a: 0, o: [0, 0], ring: [[0, 0], [1, 0], [1, 1]], e: [] };
const labels = ['', '325 Example Av', '45A–46 Example St', '21 7th St', '7th Av', 'City Hall', '151-153 22nd St', '9 1/2 North St'];
const sf = {
  houses: [house], info: { streets: [{ name: 'Example Avenue' }] }, select: {},
  town: { record: i => ({ ...house, no: undefined, st: undefined, name: labels[i] }) },
};
buildingFinder(sf);
const detailed = sf.select.house({ id: 0 });
assert.equal(detailed.title, 'Example Avenue');
assert.equal(detailed.record.no, house.no);
const cards = labels.map((_, town) => sf.select.house({ town }));
assert.deepEqual(cards.map(c => c.title), ['House', 'Example Avenue', 'Example Street', '7th Street', '7th Avenue', 'City Hall', '22nd Street', 'North Street']);
for (const card of [detailed, ...cards]) assert.doesNotMatch(card.text, /\d+[a-z]?\s+Example/i);
console.log('Street names, numbered streets, named places and missing addresses passed');

// node tools/owntest.mjs — read the board without marking anyone's news as seen.
import assert from 'node:assert/strict';
import { from } from './lib/steady.mjs';
import { forCommit, plans, roles } from './own.mjs';

// Pages of others: a file somebody begins to edit after the page was asked for still comes as last committed; one's own as it lies there.
assert.deepEqual([from(undefined, false, 5, 9), from(undefined, false, 12, 9), from(undefined, false, undefined, 9), from('M', false, 5, 9), from('D', false, undefined, 9), from('??', false, 5, 9), from(undefined, true, 12, 9)], ['disk', 'commit', 'commit', 'commit', 'commit', 'nowhere', 'disk']);

const draft = ['??', 'src/world/assets/vehicles/bus/coach/stage.js'], checked = ['M', 'src/world/assets/landmarks.js'];
const changes = [draft, checked, ['M', 'tools/own.mjs']], notes = ['title', 'checks'];
const select = (...paths) => forCommit('things', changes, [...notes, '--files', ...paths]);
assert.deepEqual(forCommit('things', changes, notes), { mine: [draft, checked], notes, complete: true });
assert.deepEqual(select(checked[1]), { mine: [checked], notes, complete: false });
assert.equal(select(checked[1], draft[1]).complete, true);
for (const request of [[], ['tools/own.mjs'], ['src/world/assets/*'], [checked[1], checked[1]], [checked[1], 'missing.js']])
  assert.throws(() => select(...request), /distinct changed paths/);

const sample = [
  '| Session (roles) | First, from Tuesday | Then | Done means | Waits for |',
  '| --- | --- | --- | --- | --- |',
  '| **life** | counts | riders | both days | the ground |',
  '| **soma, civic-center** | hall | plaza | photos | nothing |',
  '| **north-beach** | steps | stations | as above | nothing |',
  '| **marina, presidio, richmond** | shops | fort | as above | nothing |',
  '| **lead** (streets, squares) | curbs | cars | zoom | nothing |',
  '',
  '| life | unrelated | table | ignored | here |',
].join('\r\n');
const orders = plans(sample);
assert.equal(orders.get('life'), 'First, from Tuesday — counts\nThen — riders\nDone means — both days\nWaits for — the ground');
assert.equal(orders.get('region:soma'), orders.get('region:civic-center'));
assert.match(orders.get('region:richmond'), /Done means — photos/);
assert.match(orders.get('region:squares'), /Tuesday — curbs/);
assert.equal(orders.get('lead'), orders.get('streets'));
assert.ok(!orders.has('region:mission'));
const withNotice = plans('**All sessions.** Report to the lead.\r\n\r\n' + sample);
for (const [role, order] of orders) assert.equal(withNotice.get(role), 'Report to the lead.\n' + order);

const board = plans();
for (const role of roles().filter(r => !r.startsWith('region:'))) assert.ok(board.has(role), 'Missing order for ' + role);
for (const [role, order] of board) {
  assert.match(order, /\nDone means — .+\nWaits for — .+$/, role);
  assert.doesNotMatch(order, /— (as above|undefined|open)$/m, role);
}
console.log('Read orders for', board.size, 'roles in', new Set(board.values()).size, 'sessions.');

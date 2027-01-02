// Does the look through outgoing commits find what must not leave this computer, and only that?   node tools/pushtest.mjs
// The examples are put together here, so that this file itself gives no alarm.
import assert from 'node:assert/strict'; import { finder, STAY } from './push.mjs';
const find = finder({ user: 'u12', name: 'Jane Exampleton', email: 'je@example.org', owner: 'exampletonj' }), at = '@', bad = ['C:' + '/Users/u12/x', 'C:' + '\\\\Users\\\\other\\\\x', '/home/' + 'u12/x', 'App' + 'Data/Local', 'je' + at + 'example.org', 'someone' + at + 'gmail.com', 'by Jane ' + 'Exampleton', 'AK' + 'IA' + 'ABCDEFGHIJKLMNOP', 'gh' + 'p_' + 'a'.repeat(36), '-----BEGIN ' + 'RSA PRIVATE ' + 'KEY', 'pass' + "word = 'correct-horse-battery'"];
for (const l of bad) assert(find('+ text ' + l + ' text'), 'not found: ' + l);
const fine = ['https://github.com/' + 'exampletonj/city', 'the users of the appliance data', '3AnoCfAJ+AoAChAKIAosCjwKEAnoCeQJ3AnkCegJ4AnYqqqq', 'noreply' + at + 'anthropic.com', 'const token = next(), secret = 1;', 'u12 metres', 'a path like /u123/x'];
for (const l of fine) assert.equal(find('+ ' + l), null, 'false alarm: ' + l);
for (const f of ['data/raw/x.laz', 'public/world/town.bin', 'renders/a.mp4', '.cache/x', 'docs/devlog/1.md', 'tools/build/x.mjs']) assert(STAY.test(f), f); for (const f of ['tools/bake/x.mjs', 'docs/work/now.md', 'src/data.js', 'tools/data/x.mjs']) assert(!STAY.test(f), f);
console.log(`${bad.length} things that must stay are found, ${fine.length} harmless lines are left alone`);

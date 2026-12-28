// node tools/changes.mjs [--check]    Build a local index without copying any images.
// Link trial frames with the change they illustrate, keeping capture evidence separate.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { chapters } from './changes/chapters.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), base = path.resolve(here, '../renders');
const dir = path.join(base, 'changes'), page = path.join(dir, 'index.html');
const folders = fs.readdirSync(base).filter(s => /^\d{4}-\d\d-\d\d-[a-z0-9-]+$/.test(s));
const settings = file => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
const poses = settings(path.join(dir, 'homes.json')) ?? {};
const data = [], absent = [], seen = new Set();
let total = 0, mismatched = 0;
const dim = async file => {
  const { width, height } = await sharp(file).metadata();
  assert(width > 0 && height > 0);
  return [width, height];
};
for (const [key, change, choice, name, text] of chapters) {
  const matches = folders.filter(s => s.slice(11) === key);
  if (!matches.length) { absent.push(key); continue; }
  assert.equal(matches.length, 1, 'Ambiguous local gallery ' + key);
  assert(!seen.has(key), 'Duplicate chapter ' + key);
  seen.add(key);
  const folder = matches[0], root = path.join(base, folder);
  assert(fs.statSync(path.join(root, 'index.html')).isFile(), 'No gallery for ' + key);
  const commit = execFileSync('git', ['show', '-s', '--format=%h %ci', change], { cwd: here, encoding: 'utf8' }).trim();
  const camera = settings(path.join(root, 'cameras.json')), pairs = [];
  const files = new Set(fs.readdirSync(root, { recursive: true }).map(s => s.replaceAll('\\', '/')));
  for (const before of files) {
    if (!/before/i.test(before) || !/\.(?:png|webp|jpe?g)$/i.test(before) || /thumb|small|crop/.test(before)) continue;
    const after = before.replace('before', 'after');
    if (!files.has(after) || before === after) continue;
    const [w, h] = await dim(path.join(root, before)), [x, y] = await dim(path.join(root, after));
    if (w !== x || h !== y) { mismatched++; continue; }
    const id = before.replace(/\.[^.]+$/, '').replace(/before[-/]|-before|before/, '');
    assert(/^[a-z0-9_-]+$/i.test(id) && !pairs.some(p => p.id === id), 'Check the view label ' + key + '/' + id);
    const v = Array.isArray(camera) ? camera.find(s => s.id === id) : null;
    const view = v?.pos ? [v.pos, v.look, v.fov, v.time] : null;
    const pose = frame => view ?? poses[folder + '/' + frame]?.slice(0, 4) ?? null;
    const a = pose(before), b = pose(after);
    const shared = a && b && a.flat().every(p => Number.isFinite(p) || Number.isFinite(p?.up)) && JSON.stringify(a) === JSON.stringify(b) ? a : null;
    pairs.push({ id, before, after, w, h, view: shared, label: v?.name ?? id });
  }
  assert(pairs.some(p => p.id === choice), 'Missing lead frame ' + key + '/' + choice);
  pairs.sort((a, b) => Number(b.id === choice) - Number(a.id === choice) || a.id.localeCompare(b.id, 'en'));
  data.push({ key, name, text, folder, commit, pairs, camera: !!camera });
  total += pairs.length;
}
if (absent.length) console.warn('Unavailable local galleries', absent.join(', '));
assert(data.length, 'No matching local galleries. These photographs are not stored in Git.');
data.sort((a, b) => a.commit.slice(a.commit.indexOf(' ')).localeCompare(b.commit.slice(b.commit.indexOf(' '))));
const view = fs.readFileSync(path.join(here, 'changes/view.html'), 'utf8');
const html = view.replace('/*CHAPTERS*/', () => JSON.stringify(data).replaceAll('<', '\\u003c'));
if (process.argv.includes('--check')) {
  assert(!absent.length, 'A local gallery is missing');
  assert(fs.readFileSync(page, 'utf8') === html, 'Run node tools/changes.mjs to refresh the timeline');
} else {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(page, html);
}
console.log({ galleries: data.length, pairs: total, mismatched, sharedCameras: data.flatMap(d => d.pairs).filter(p => p.view).length, indexBytes: Buffer.byteLength(html) });

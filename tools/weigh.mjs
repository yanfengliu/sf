// Does the last commit build, and what does a visitor load before the city stands? The page of the work and every test read the files one by one, so neither notices when the site can no longer be made of them.
//   node tools/weigh.mjs [ref …]     without refs: origin/main and HEAD, one beside the other. Takes about ten seconds and writes nothing but .cache/weigh/, which is gone again afterwards
// Ends with 1 when one of them does not build.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process'; import { build } from 'vite'; import { checkNames } from './names.mjs'; import { ROOT } from './own.mjs';
const refs = process.argv.slice(2).length ? process.argv.slice(2) : ['origin/main', 'HEAD'], W = path.join(ROOT, '.cache', 'weigh', String(process.pid)), kb = n => (n / 1024).toFixed(0) + ' KB', done = [];

// Every file a page has to have before it runs: the entry and what it imports outright. What is only asked for later (import()) does not count.
export function start(list) { const by = new Map(list.map(c => [c.fileName, c])), seen = new Set(), go = c => { if (!c || seen.has(c)) return; seen.add(c); for (const i of c.imports ?? []) go(by.get(i)); }; list.filter(c => c.type === 'chunk' && c.isEntry).forEach(go); return [...seen]; }

try {
  for (const ref of refs) {
    const D = path.join(W, ref.replace(/\W/g, '_')), t0 = Date.now(); fs.mkdirSync(D, { recursive: true }); execFileSync('git', ['archive', '--format=tar', '-o', D + '.tar', ref], { cwd: ROOT }); execFileSync('tar', ['-xf', path.basename(D) + '.tar', '-C', path.basename(D)], { cwd: W });
    let r; try { r = await build({ root: D, logLevel: 'silent', publicDir: false, plugins: [checkNames()], worker: { plugins: () => [checkNames()] }, build: { write: false } }); } catch (e) { console.log(`${ref} DOES NOT BUILD: ${String(e.message).replace(/\x1b\[\d+m/g, '').replaceAll(D.replaceAll('\\', '/'), '').split('\n').filter(l => l.trim() && !/^\s*[│╭╰]/.test(l)).slice(0, 4).join(' ').slice(0, 600)}`); process.exitCode = 1; continue; }
    const list = [r].flat().flatMap(o => o.output), S = start(list), size = c => Buffer.byteLength(c.code ?? c.source), sum = (L, f = size) => L.reduce((a, c) => a + f(c), 0), parts = new Map(S.flatMap(c => Object.entries(c.modules ?? {}).map(([k, m]) => [path.relative(D, k.split('?')[0]).replaceAll('\\', '/'), m.renderedLength])));
    console.log(`${ref} builds in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${list.length} files, ${kb(sum(list))}; before the city stands ${S.length} of them, ${kb(sum(S))}, packed ${kb(sum(S, c => zlib.brotliCompressSync(c.code ?? c.source, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }).length))}`); done.push(parts);
  }
  if (done.length === 2) { const [a, b] = done, L = [...b].map(([k, n]) => [k, n - (a.get(k) ?? 0), !a.has(k)]).filter(q => q[1] > 900).sort((x, y) => y[1] - x[1]); if (L.length) console.log('heavier at the start:\n' + L.slice(0, 16).map(([k, n, fresh]) => `  ${(n / 1024).toFixed(1).padStart(6)} KB  ${k}${fresh ? ' (new)' : ''}`).join('\n')); }
} finally { fs.rmSync(W, { recursive: true, force: true }); }

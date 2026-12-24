// A test page of your own: your edits as they are on disk, and everybody else's files as last committed. A half-finished edit of another session never breaks your page.
//   node tools/desk.mjs <role>            keeps running (start it in the background): the page, and a capture browser for tools/shot.mjs
//   node tools/desk.mjs <role> --page     the page only
// Whoever acts for two roles names both, joined by a comma: things,lead. The first one gives the ports.
// The page is on port 5300 + n, captures on 5400 + n (SF_PORT for tools/shot.mjs and the tests); n is the role's number in owners.json, regions count from 20.
// A commit of somebody else shows after the next reload. The capture page closes after ten quiet minutes, since every open page holds gigabytes on the graphics card, and opens again when asked.
import path from 'node:path'; import { spawn } from 'node:child_process'; import { createServer } from 'vite'; import { ROOT, roles, numberOf } from './own.mjs'; import { steady } from './lib/steady.mjs';
const all = (process.argv[2] ?? '').split(','), role = all[0]; if (!all.every(r => roles().includes(r))) { console.error(`node tools/desk.mjs <role>. Roles: ${roles().join(', ')}`); process.exit(2); }
const n = numberOf(role), page = 5300 + n, shots = 5400 + n;

const server = await createServer({ root: ROOT, cacheDir: path.join(ROOT, '.cache/vite', role.replace(':', '-')), server: { host: '127.0.0.1', port: page, strictPort: true, hmr: { overlay: false } /* a broken file of somebody else must not cover the picture */ }, plugins: [steady(all)], logLevel: 'warn' }); await server.listen();
console.log(`${all.join(' and ')}: http://localhost:${page}/`);
if (!process.argv.includes('--page')) { const c = spawn(process.execPath, [path.join(ROOT, 'tools/shotd.mjs')], { cwd: ROOT, stdio: 'inherit', windowsHide: true, env: { ...process.env, SF_PORT: String(shots), SF_URL: `http://localhost:${page}/?still=1`, SF_IDLE: process.env.SF_IDLE ?? '10', SF_PARENT: String(process.pid) } }); console.log(`captures: SF_PORT=${shots} node tools/shot.mjs <view>`); const stop = () => { c.kill(); process.exit(); }; process.on('SIGINT', stop); process.on('SIGTERM', stop); }

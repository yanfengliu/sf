// Does anything pop or stutter in a long zoom? node tools/zoomtest.mjs [route ...] [--w 1920 --h 1080] [--skip traffic,people] [--rate 12] [--notches 26] [--name n] [--port 5211] [--dpr 1] [--far m: list only what is further away] [--worst 10] [--pace 1: let the page choose its resolution as it does for visitors] [--plain 1: time only, nothing measured in the picture] [--eval js: run first] [--profile 1: what the script was doing in frames that took it longer than 20 ms]
// Opens the page as a visitor sees it, turns the mouse wheel from the doorstep up to the skyline and back, and carries every frame over into the next (tools/lib/meter.js). Prints how much of the picture changed without having moved,
// the worst places with strips of the frames around them, and how even the frames came.
import { build } from 'vite';
import path from 'node:path'; import fs from 'node:fs'; import { chromium } from 'playwright'; import sharp from 'sharp'; import { ROOT } from './data/lib.mjs';
const a = process.argv.slice(2), o = {}, names = []; for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i]; else names.push(a[i]);
// pos and look: y as '~1.7' means above the ground. cursor: share of the picture from the left and the top.
const ROUTES = {
  hyde: { pos: [-7.15, '~4.3', -49], look: [-42, 73, -262], fov: 40, cursor: [0.5, 0.62] }, street: { pos: [30, '~1.8', -76], look: [-30, 82, -58], fov: 55, cursor: [0.5, 0.6] }, corner: { pos: [-15.5, '~1.8', -46.5], look: [40, 80, -80], fov: 50, cursor: [0.52, 0.66] },
  beds: { pos: [40, '~6', -66], look: [62, 76, -72], fov: 50, cursor: [0.5, 0.55] }, crooked: { view: 'crooked', cursor: [0.5, 0.6] },
  beach: { pos: [905, '~1.8', 118], look: [830, 22, 0], fov: 50, cursor: [0.5, 0.6] }, mission: { pos: [-327, '~1.8', 4700], look: [-327, 20, 4600], fov: 55, cursor: [0.5, 0.6] }, over: { pos: [60, '~30', 40], look: [20, 80, -80], fov: 50, cursor: [0.5, 0.5] },
  sunset: { pos: [-5437, '~1.8', 5600], look: [-5428, 60, 5735], fov: 60, cursor: [0.5, 0.6] }, soma: { pos: [2208, '~1.8', 2256], look: [2150, 8, 2200], fov: 60, cursor: [0.5, 0.6] },
  pier: { pos: [2797, '~1.8', 1470], look: [2831, 9, 1487], fov: 60, cursor: [0.5, 0.55] }, transit: { pos: [1838, '~1.8', 1500], look: [1880, 16, 1470], fov: 60, cursor: [0.5, 0.55] },
  hill: { pos: [-1700, '~1.8', 4080], look: [-1668, 155, 4046], fov: 60, cursor: [0.5, 0.6] }, baths: { pos: [-8232, '~3', 2440], look: [-8300, 6, 2380], fov: 60, cursor: [0.5, 0.55] }, dunes: { pos: [-3190, '~1.8', -446], look: [-3260, 3, -424], fov: 60, cursor: [0.5, 0.6] }, yard: { pos: [2100, '~1.8', 2868], look: [2150, 5, 2815], fov: 60, cursor: [0.5, 0.55] }, falls: { pos: [-5112, '~2', 3354], look: [-5142, 86, 3348], fov: 60, cursor: [0.5, 0.5] }, garden: { pos: [1519, '~1.7', 1857], look: [1534, 14, 1873], fov: 60, cursor: [0.5, 0.55] },
  pagoda: { pos: [-880, '~1.8', 1790], look: [-896.6, 58, 1828], fov: 55, cursor: [0.5, 0.55] }, // a famous building that changes from its near to its far version and back
};
const W = +(o.w || 1920), H = +(o.h || 1080), out = path.join(ROOT, '.cache/shots/zoom'); fs.mkdirSync(out, { recursive: true });
// A static publication does not serve source files or bare imports.
// Bundle the measuring instrument in memory for this test page only.
const instrument = await build({
  root: ROOT, configFile: false, publicDir: false, logLevel: 'error',
  build: {
    write: false, target: 'esnext',
    lib: { entry: path.join(ROOT, 'tools/lib/meter.js'), formats: ['iife'], name: 'SfZoomTest' },
  },
});
const script = [instrument].flat().flatMap(r => r.output).find(c => c.isEntry).code;
const b = await chromium.launch({ headless: true, channel: 'chromium', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--sf-zoom-test=' + process.pid] });
try {
const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(o.dpr || 1) });
let where = 'startup';
page.on('pageerror', e => {
  console.log('ERR', where, e.stack || e.message);
  process.exitCode = 1;
});
page.on('console', m => {
  if (m.type() !== 'error') return;
  const { url, lineNumber } = m.location();
  console.log('ERR', where, m.text().slice(0, 300), url?.split('?')[0], lineNumber);
  process.exitCode = 1;
});
await page.goto(`http://localhost:${o.port || 5211}/?skip=${o.skip ?? 'traffic,people'}`); await page.waitForFunction(() => window.sf?.soft || window.sf?.failed, null, { timeout: 120000 }); await page.waitForTimeout(4000);
if (await page.evaluate(() => !!sf.failed)) throw Error('City failed to load');
await page.addScriptTag({ content: script });
const cdp = o.profile === '1' ? await page.context().newCDPSession(page) : null; if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); }
for (const name of names.length ? names : ['street', 'beach']) {
  where = name;
  if (cdp) await cdp.send('Profiler.start');
  const R = ROUTES[name], res = await page.evaluate(async ({ R, rate, notches, hold, fixed, plain, code }) => {
    if (fixed) { sf.pacer.plan = () => [1, 1]; if (sf.engine.scale !== 1) sf.pacer.rescale(1, performance.now()); sf.pacer.every = 1; } const { Meter } = window.SfZoomTest, M = window.M ??= new Meter(sf, plain ? { frames: 3000, shots: 1 } : {}), el = document.getElementById('c'), y = v => typeof v === 'string' ? sf.groundAt(R.pos[0], R.pos[2]) + +v.slice(1) : v, wait = ms => new Promise(r => setTimeout(r, ms));
    if (!M.wrapped) { M.wrapped = true; const s = sf.stream, gl = sf.engine.r.getContext(), up = gl.bufferSubData, tx = gl.texSubImage2D; const whole = gl.bufferData; gl.bufferSubData = function (t, o, d, ...a) { M.sent += d.byteLength; return up.call(gl, t, o, d, ...a); }; gl.bufferData = function (t, d, ...a) { M.sent += d.byteLength || 0; return whole.call(gl, t, d, ...a); }; gl.texSubImage2D = function (...a) { M.tex++; return tx.apply(gl, a); }; sf.stream = () => { M.sent = M.tex = 0; M.t0 = performance.now(); s(); M.t1 = performance.now(); }; M.note = () => ({ script: performance.now() - M.t0, stream: M.t1 - M.t0, gpu: sf.pacer.gpu, every: sf.pacer.every, asked: sf.town.asked.size, ready: sf.town.ready.length, homes: sf.homes.asked.size + '/' + sf.homes.ready.length, sent: M.sent, calls: sf.engine.r.info.render.calls, tris: sf.engine.r.info.render.triangles }); }
    sf.setView(R.view ?? { at: [R.pos[0], R.pos[2]], y: y(R.pos[1]), look: R.look, fov: R.fov }); await wait(300); await sf.settle(); await wait(1500);
    const [x, z] = [R.cursor[0] * innerWidth, R.cursor[1] * innerHeight]; el.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: z, pointerId: 1, pointerType: 'mouse', bubbles: true })); await wait(400);
    const turn = async (dir, n) => { for (let i = 0; i < n; i++) { el.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 * dir, clientX: x, clientY: z, bubbles: true, cancelable: true })); await wait(1000 / rate); } };
    M.plain = plain; if (code) await (0, eval)(`(async () => { ${code} })()`); const mark = function profileMark() { const t = performance.now(); while (performance.now() - t < 6); return t; }; M.mark = mark(); if (!plain) { M.start(); await wait(1500); } /* the meter's own shaders and textures are made in the first frames */ M.start(); await wait(250); await turn(1, notches); await wait(hold); const top = sf.engine.camera.position.toArray(), turnAt = M.n; await turn(-1, notches); await wait(700); M.on = false; const f = plain ? { log: M.log, sum: M.log.map(() => 0), events: [], raw: [], err: 0 } : M.find(); return { ...f, top, turnAt, pw: M.pw, ph: M.ph, mark: M.mark };
  }, { R, rate: +(o.rate || 12), notches: +(o.notches || 26), hold: +(o.hold || 600), fixed: o.pace !== '1', plain: o.plain === '1', code: o.eval });
  const L = res.log, gaps = L.slice(1).map((q, i) => q.t - L[i].t), S = [...gaps].sort((x, y) => x - y), sc = L.map(q => q.script).sort((x, y) => x - y), tag = `${o.name ? o.name + '-' : ''}${name}`, total = res.sum.reduce((x, y) => x + y, 0), away = res.events.filter(e => e.dist >= 3).reduce((x, e) => x + e.area, 0), KIND = ['surface', 'leaves', 'glass', 'car', 'skin', 'water', 'shaded', 'hair', 'eye', 'cloth'];
  console.log(`\n${tag}: ${L.length} frames, up to ${Math.round(res.top[1])} m high; popped ${total.toFixed(1)} % of a picture in all (${away.toFixed(1)} % further than 3 m away), ${res.sum.filter(v => v > 0.3).length} frames with more than 0.3 %; ${res.events.length} places; on average ${res.raw.join(' / ')} % new, gone, colour, strong colour${res.err ? ' GL ERROR ' + res.err : ''}`);
  console.log(`frames ${S[S.length >> 1].toFixed(1)} ms apart, 95 % under ${S[Math.floor(S.length * 0.95)].toFixed(1)}, longest ${S.at(-1).toFixed(0)}; ${gaps.filter(v => v > 34).length} longer than 34 ms at frames ${gaps.map((v, i) => [v, i + 1]).filter(q => q[0] > 34).slice(0, 12).map(q => `${q[1]} (${q[0].toFixed(0)})`).join(' ')}`);
  console.log(`script middle ${sc[sc.length >> 1].toFixed(1)} ms, 95 % ${sc[Math.floor(sc.length * 0.95)].toFixed(1)}, longest ${sc.at(-1).toFixed(1)}; graphics ${L.at(-1).gpu?.toFixed(1)} ms; most calls ${Math.max(...L.map(q => q.calls))}, triangles ${(Math.max(...L.map(q => q.tris)) / 1e6).toFixed(1)} M; resolution ${[...new Set(L.map(q => q.scale))].join(', ')}, changed ${L.filter((q, i) => i && q.scale !== L[i - 1].scale).length} times, picture started afresh ${L.filter(q => q.first).length} times`);
  if (cdp) { const { profile: p } = await cdp.send('Profiler.stop'), by = new Map(p.nodes.map(n => [n.id, n])), up = new Map(); for (const n of p.nodes) for (const c of n.children || []) up.set(c, n.id); const nameOf = id => { const f = by.get(id).callFrame; return `${f.functionName || '(anon)'} ${f.url.split('/').pop().split('?')[0]}:${f.lineNumber + 1}`; }; let t = p.startTime, off = null; const at = p.samples.map((id, i) => { t += p.timeDeltas[i]; if (off === null && by.get(id).callFrame.functionName === 'profileMark') off = t / 1000 - res.mark; return [t / 1000, id]; });
    for (let i = 1; i < L.length; i++) if (L[i].script > 20) { const t1 = L[i].t + off, t0 = t1 - L[i].script, own = new Map(), all = new Map(); let n = 0; for (const [q, id] of at) { if (q < t0 || q > t1) continue; n++; own.set(nameOf(id), (own.get(nameOf(id)) || 0) + 1); const seen = new Set(); for (let k = id; k !== undefined; k = up.get(k)) { const m = nameOf(k); if (!seen.has(m)) { seen.add(m); all.set(m, (all.get(m) || 0) + 1); } } } const top = (m, k) => [...m].sort((x, y) => y[1] - x[1]).slice(0, k).map(([s, c]) => `${s} ${(c / n * L[i].script).toFixed(0)}`).join(', '); console.log(`  slow script, frame ${i}: ${L[i].script.toFixed(0)} ms, ${n} samples | own: ${top(own, 4)} | in all: ${top(all, 9)}`); } }
  const step = Math.ceil(L.length / 24); console.log('frame:height:popped%', L.map((q, i) => i % step ? null : `${i}:${Math.round(q.p[1])}:${res.sum.slice(i, i + step).reduce((x, y) => x + y, 0).toFixed(1)}`).filter(Boolean).join(' '));
  const worst = []; for (const e of res.events) { if (e.dist >= +(o.far || 0) && worst.every(w => Math.abs(w.frame - e.frame) > 2 || Math.hypot(w.at[0] - e.at[0], w.at[1] - e.at[1]) > 0.12)) worst.push(e); if (worst.length === +(o.worst || 10)) break; }
  for (const e of worst) console.log(`  frame ${e.frame}, ${Math.round(L[e.frame].p[1])} m up: ${e.what} ${e.area} % at ${e.at.map(v => v.toFixed(2)).join(',')}, ${e.dist} m away, ${KIND[e.flag] ?? e.flag}`);
  const cw = 300, ch = 170, comp = []; for (let r = 0; r < worst.length; r++) { const e = worst[r], sx = Math.round(Math.min(res.pw - cw, Math.max(0, e.at[0] * res.pw - cw / 2))), sy = Math.round(Math.min(res.ph - ch, Math.max(0, e.at[1] * res.ph - ch / 2))); for (let t = -2; t <= 1; t++) { const px = await page.evaluate(i => { const p = M.picture(i); if (!p) return null; let s = ''; for (let k = 0; k < p.length; k += 32768) s += String.fromCharCode(...p.subarray(k, k + 32768)); return btoa(s); }, e.frame + t); if (!px) continue; comp.push({ input: await sharp(Buffer.from(px, 'base64'), { raw: { width: res.pw, height: res.ph, channels: 4 } }).extract({ left: sx, top: res.ph - ch - sy, width: cw, height: ch }).flip().removeAlpha().png().toBuffer(), left: (t + 2) * (cw + 3), top: r * (ch + 3) }); } }
  if (o.plain !== '1') { const every = Math.max(1, Math.ceil(Math.min(L.length, 800) / 24)), film = []; for (let i = 0, k = 0; i < Math.min(L.length, 800); i += every, k++) { const px = await page.evaluate(i => { const p = M.picture(i); if (!p) return null; let s = ''; for (let k = 0; k < p.length; k += 32768) s += String.fromCharCode(...p.subarray(k, k + 32768)); return btoa(s); }, i); if (px) film.push({ input: await sharp(Buffer.from(px, 'base64'), { raw: { width: res.pw, height: res.ph, channels: 4 } }).flip().removeAlpha().resize(480, 270).png().toBuffer(), left: k % 4 * 484, top: Math.floor(k / 4) * 274 }); }
    await sharp({ create: { width: 1936, height: 274 * Math.ceil(film.length / 4), channels: 3, background: '#400' } }).composite(film).jpeg({ quality: 84 }).toFile(path.join(out, `${tag}-film.jpg`)); }
  if (comp.length) await sharp({ create: { width: 4 * (cw + 3), height: worst.length * (ch + 3), channels: 3, background: '#400' } }).composite(comp).jpeg({ quality: 88 }).toFile(path.join(out, `${tag}.jpg`)); fs.writeFileSync(path.join(out, `${tag}.json`), JSON.stringify({ log: L, sum: res.sum, events: res.events.slice(0, 400) }));
}
} finally {
  try { await Promise.all(b.contexts().map(c => c.close())); } finally { await b.close(); }
}

// Where people wait before they cross a street. The lines of the crossings often end somewhere on the asphalt; for every end this finds the sidewalk behind it, how far one can stand to the left and right there, and how deep it is.
//   node tools/bake/life/curbs.mjs [--sheets J3,K4] [--jobs 6] [--dir folder]      adds the item 'curbs' to <sheet>/net.bin (public/world/life unless --dir names another folder); everything else in the file stays as it is
//   node tools/bake/life/curbs.mjs --survey K4 --out <fresh net.bin> [--dir <life>]  applies only surveyed corners to an existing net.
// curbs: re edges that cross a street; for each of them both ends (a, then b): rq cm from the end of the line to the curb (x, z), rw in steps of 5 cm: room to the left and right in the first row, the same 1.5 m farther back, depth.
//   Left and right as one looks across the street. No room at all: nobody found a sidewalk within 15 m, people wait at the end of the line.
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { WAY } from '../../../src/life/way.js';
import { again, pack, unpack } from '../pack.mjs'; import { ground } from './footways.mjs'; import { Net, WAIT } from '../../../src/world/life/net.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), OUT = path.join(ROOT, 'public/world/life'), hyp = Math.hypot, STEP = 0.25, FREE = 0.3 /* metres from the edge of the sidewalk or a pole */;

// Rounded corners where a metre-wide terrain cell straddles the road.
// Each survey gives the start and far end of the crossing, the centre
// of the front row, then left/right room there and 1.5 m behind, depth.
// Positions are city metres, independent of the order of the net.
const corners = {
  K4: [
    [[994.62, 1448.24], [998.14, 1461.50], [996.84, 1449.95], [1.30, 0.70, 1.80, 0.65, 2.50]],
    [[994.62, 1448.24], [977.90, 1451.56], [994.37, 1448.28], [0.95, 1.25, 1.05, 1.75, 2.25]],
  ],
};

export function fitCornerQueues(n, { re, rq, rw } = n) {
  const survey = corners[n.name];
  if (!survey) return;
  const [x, z] = n.mid;
  function matches(p, q) { return Math.hypot(x + p[0] - q[0], z + p[1] - q[1]) < .04; }
  for (const [from, to, lip, room] of survey) {
    let count = 0;
    for (let j = 0; j < re.length; j++) {
      const e = re[j];
      if (n.kind[e] !== WAY.SIGNAL) continue;
      for (const end of [0, 1]) {
        const a = n.at(e, end);
        if (!matches(a, from) || !matches(n.at(e, 1 - end), to)) continue;
        const slot = j * 2 + end;
        rq[slot * 2] = Math.round((lip[0] - x - a[0]) * 100);
        rq[slot * 2 + 1] = Math.round((lip[1] - z - a[1]) * 100);
        for (let k = 0; k < 5; k++) rw[slot * 5 + k] = Math.round(room[k] * 20);
        count++;
      }
    }
    if (count !== 1) throw new Error('Review the crossing from ' + from + ' to ' + to);
  }
}

export function curbs(n, g) {
  const [mx, mz] = n.mid, re = [], rq = [], rw = [], stat = { ends: 0, moved: 0, far: 0, none: 0 }, ok = (x, z) => g.room(x, z, 'stand') >= FREE;
  for (let e = 0; e < n.m; e++) {
    if (WAIT[n.kind[e]] === undefined) continue; re.push(e); for (const end of [0, 1]) {
      const c = n.at(e, end), ax = c[0] + mx, az = c[1] + mz, [fx, fz] = n.into(e, end), nx = -fz, nz = fx, at = (b, s) => [ax - fx * b + nx * s, az - fz * b + nz * s]; stat.ends++; let best = null;
      if (ok(ax, az)) { let b = 0; while (b > -3 && ok(...at(b - STEP, 0))) b -= STEP; best = b <= -3 ? [0, 0] : [b, 0]; } // up to the curb
      else for (const far of [9, 15]) { if (best) break; let low = far; for (let b = -2; b <= far; b += STEP) for (let s = -far; s <= far; s += STEP) { const d = hyp(b, s) + (b < 0 ? -3 * b : 0); if (d < low && ok(...at(b, s))) { low = d; best = [b, s]; } } }
      if (!best) { stat.none++; rq.push(0, 0); rw.push(0, 0, 0, 0, 0); continue; } const [b, s] = best, wide = (back, way) => { let d = 0; while (d < 3.5 && ok(...at(b + back, s + way * (d + STEP)))) d += STEP; return d; }; let deep = 0; while (deep < 6 && ok(...at(b + deep + STEP, s))) deep += STEP;
      const second = Math.min(1.5, deep), d = hyp(b, s); if (d > 0.5) stat.moved++; if (d > 3) stat.far++; const q = at(b, s); rq.push(Math.round((q[0] - ax) * 100), Math.round((q[1] - az) * 100)); rw.push(...[wide(0, -1), wide(0, 1), wide(second, -1), wide(second, 1), deep].map(v => Math.max(1, Math.round(v * 20))));
    }
  }
  fitCornerQueues(n, { re, rq, rw });
  return { item: { name: 'curbs', data: { re: Uint16Array.from(re), rq: Int16Array.from(rq), rw: Uint8Array.from(rw) } }, stat };
}
// The file again, with the curbs. The other items must come out as they went in, because the ways of the people are written as turns on this very net.
const STEPS = { xz: 0.02, dxz: 0.02, aat: 0.05, cxz: 0.05 };
export async function add(file, g) {
  const items = (await unpack(fs.readFileSync(file))).filter(i => i.name !== 'curbs'), { item, stat } = curbs(new Net(items), g), again = items.map(i => ({ ...i, data: Object.fromEntries(Object.entries(i.data).map(([k, v]) => { const a = v.array ?? v; return [k, STEPS[k] ? { array: Float32Array.from(a), size: 2, step: STEPS[k] } : a]; })) })), buf = pack([...again, item]), check = await unpack(buf);
  for (const i of items) { const j = check.find(q => q.name === i.name); for (const k in i.data) { const a = i.data[k].array ?? i.data[k], b = j.data[k].array ?? j.data[k]; if (a.length !== b.length || a.some((v, o) => v !== b[o])) throw new Error(`${file}: ${i.name}.${k} would change`); } } fs.writeFileSync(file, buf); return stat;
}

// The curbs of an earlier bake, when the footways are still the same: files are looked at in turn.
export async function kept(files, net) {
  for (const f of files) { if (!fs.existsSync(f)) continue; const old = await unpack(fs.readFileSync(f)), c = old.find(i => i.name === 'curbs'), n = old.find(i => i.name === 'net'); if (!c) continue; const a = n.data.xz.array, b = net.data.xz.array, F = n.data.first.array ?? n.data.first, K = n.data.kind.array ?? n.data.kind; if (a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 0.011) && F.every((v, i) => v === net.data.first[i]) && K.every((v, i) => v === net.data.kind[i])) {
    if (corners[n.sheet]) fitCornerQueues(new Net(old));
    return { name: 'curbs', data: Object.fromEntries(Object.entries(c.data).map(([k, v]) => [k, v.array ?? v])) };
  } } return null;
}
// Several helpers side by side, each with its own sheets.
export async function curbsFor(names, dir = OUT, jobs = 4) { const k = Math.min(names.length, jobs), codes = await Promise.all(Array.from({ length: k }, (_, i) => new Promise(done => { const c = spawn(process.execPath, ['--max-old-space-size=4000', fileURLToPath(import.meta.url), '--sheets', names.filter((_, j) => j % k === i).join(','), '--dir', dir], { stdio: ['ignore', 'ignore', 'inherit'] }); c.on('exit', done); }))); return !codes.some(Boolean); }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { args } = await import('../../life/open.mjs'), dir = args.dir ? path.resolve(String(args.dir)) : OUT, list = args.sheets && args.sheets !== true ? String(args.sheets).split(',') : fs.readdirSync(dir).filter(n => /^[A-O]\d+$/.test(n) && fs.existsSync(path.join(dir, n, 'net.bin'))), jobs = Math.min(list.length, +(args.jobs ?? 1)), t0 = performance.now();
  if (args.survey) {
    if (!Object.hasOwn(corners, args.survey) || typeof args.out !== 'string') throw Error('Use --survey <sheet> --out <fresh file>');
    const parts = await again(fs.readFileSync(path.join(dir, args.survey, 'net.bin'))), n = new Net(parts);
    if (n.name !== args.survey || !n.re) throw Error('Expected an existing curb table for ' + args.survey);
    fitCornerQueues(n);
    fs.writeFileSync(args.out, pack(parts), { flag: 'wx' });
    process.exit(0);
  }
  if (jobs > 1) { const well = await curbsFor(list, dir, jobs); console.log(`${list.length} sheets in ${((performance.now() - t0) / 1000).toFixed(0)} s${well ? '' : ', some FAILED'}`); process.exit(well ? 0 : 1); }
  for (const n of list) { const s = await add(path.join(dir, n, 'net.bin'), await ground(n)); console.log(`${n}: ${s.ends} ends of crossings, ${s.moved} of them more than half a metre from the curb, ${s.far} more than 3 m, ${s.none} without a sidewalk near by`); }
}

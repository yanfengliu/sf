// The sound of a film, worked out from the film's own plan: nothing is recorded, nothing is downloaded, and the same film always sounds the same.
//   node tools/film/sound.mjs <film.json> <out.wav>                                      48 kHz, 24 bit, both sides, as long as the film
//     --only wind,bee   only these layers      --mute calls,horns   all but these      --levels wind=-3,bee=2   louder or quieter for this once (for good: tools/film/sound/levels.mjs)
//     --stems <folder>  every layer as a file of its own as well      --dry   as the layers are, without the mix
//     --picture <file.png> [--from 12 --to 20]   what one would hear, drawn: which frequency when, how loud, on which side      --rows <file.png>   how loud each layer is, one row each
//   node tools/film/sound.mjs <film.json> [<sound.wav>] --into <film.mp4> --out <new.mp4>   puts the sound into a finished silent film; the pictures are taken over as they are
//     --begin 12.5   the film's file is only a part and begins at this second of the film. Without a WAV the sound is made first; a WAV that is there already is used as it is.
// How it is built and what each layer is: docs/work/sound.md. The handles: tools/film/sound/levels.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { Worker } from 'node:worker_threads';
import { LEVELS } from './sound/levels.mjs'; import { sceneOf } from './sound/scene.mjs'; import { mixer } from './sound/mix.mjs'; import { writeWav, loudness, truePeak, range, course } from './sound/loud.mjs';
const args = process.argv.slice(2), o = {}, pos = []; for (let i = 0; i < args.length; i++) if (!args[i].startsWith('--')) pos.push(args[i]); else if (['--dry', '--quiet'].includes(args[i])) o[args[i].slice(2)] = true; else o[args[i].slice(2)] = args[++i];

// Makes the layers in helpers, half of the processor at most, those that take longest first. each(name, { L, R }, powers): what to do with one that is ready
const LONG = ['street', 'car', 'wind', 'calls', 'wings', 'flock', 'crowd'];
export async function layers(film, names, each, S, most = 14) {
  const jobs = [...names.filter(k => LONG.includes(k)), ...names.filter(k => !LONG.includes(k))], many = Math.max(1, Math.min(jobs.length, Math.floor(os.cpus().length / 2), most)), took = {}; let bad = null; const help = () => new Promise((ok, no) => { const w = new Worker(new URL('./sound/worker.mjs', import.meta.url), { workerData: { film, table: S.table.buffer }, resourceLimits: { maxOldGenerationSizeMb: 4096 } }), next = () => { const name = jobs.shift(); if (!name || bad) { w.terminate(); ok(); } else w.postMessage({ name }); }; w.on('error', no); w.on('message', async q => { if (q.error) { bad = new Error(`${q.name}: ${q.error}`); w.terminate(); return no(bad); } if (q.name) { took[q.name] = q.took; await each(q.name, { L: q.L, R: q.R }, q.P); } next(); }); }); await Promise.all(Array.from({ length: many }, help)); return took;
}
export async function sound(film, { only = null, mute = [], levels = {}, dry = false, stem = null } = {}) {
  const S = await sceneOf(film), names = Object.keys(LEVELS).filter(k => (only ? only.includes(k) : LEVELS[k] !== null) && !mute.includes(k)), M = mixer(S, { dry }), rows = {}; const took = await layers(film, names, async (name, X, P) => { rows[name] = M.add(name, X, (LEVELS[name] ?? 0) + (levels[name] ?? 0), P); await stem?.(name, X); }, S), made = M.done(); return { ...made, S, rows, took };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const [file, wav] = pos; if (!file || (!wav && !o.into && !o.picture && !o.rows)) { console.log(fs.readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 10).join('\n')); process.exit(1); }
  const film = JSON.parse(fs.readFileSync(file, 'utf8')), t0 = Date.now(), list = s => s?.split(',').filter(Boolean); let made = null; if (!o.into || !wav || !fs.existsSync(wav)) {
    if (o.stems) fs.mkdirSync(o.stems, { recursive: true }); made = await sound(film, { only: list(o.only), mute: list(o.mute) ?? [], levels: Object.fromEntries((list(o.levels) ?? []).map(s => { const [k, v] = s.split('='); return [k, +v]; })), dry: o.dry, stem: o.stems && ((name, X) => writeWav(path.join(o.stems, `${name}.wav`), X)) }); const { L, R, S, rows, took } = made;
    if (wav) { fs.mkdirSync(path.dirname(path.resolve(wav)), { recursive: true }); writeWav(wav, { L, R }); }
    if (!o.quiet) { for (const [k, P] of Object.entries(rows)) { const top = Math.max(...P), at = P.indexOf(top) / 10; console.log(`${k.padEnd(10)} loudest ${top.toFixed(1).padStart(6)} LUFS at ${at.toFixed(1).padStart(4)} s   made in ${(took[k] / 1000).toFixed(1)} s`); } console.log(`${wav ?? 'the sound'}: ${(L.length / 48000).toFixed(3)} s, ${loudness({ L, R }).toFixed(1)} LUFS, true peak ${truePeak({ L, R }).toFixed(1)} dB, loud and quiet ${range({ L, R }).toFixed(1)} LU apart${made.gain ? `, brought up by ${made.gain.toFixed(1)} dB` : ''}${made.braked ? `, brake at most ${made.braked.toFixed(1)} dB` : ''}, ${((Date.now() - t0) / 1000).toFixed(1)} s`); }
    const marks = Object.entries({ leap: 'it lets go', bell: 'church', takeoff: 'bee off', landing: 'landing', pour: 'coffee', day: 'the day', roost: 'roost', lid: 'lid' }).filter(([k]) => S.M[k]).map(([k, w]) => [S.M[k], w]); for (const [k, w] of [['car', 'car'], ['cab', 'cable car'], ['flat', 'flat']]) if (S.M[k]) marks.push([S.M[k].from, w + ' in'], [S.M[k].to, w + ' out']);
    if (o.picture) { const { picture } = await import('./sound/draw.mjs'); await picture(o.picture, { L, R }, { from: +(o.from ?? 0), to: Math.min(S.T, +(o.to ?? S.T)), title: `${film.name}${o.only ? ': ' + o.only : ''}`, marks, win: +(o.win ?? 4096), high: +(o.high ?? 20000), low: +(o.low ?? 30) }); console.log(o.picture); } if (o.rows) { const draw = await import('./sound/draw.mjs'); await draw.rows(o.rows, { ...rows, 'all': course({ L, R }) }, { title: film.name, T: S.T, marks }); console.log(o.rows); }
  }
  if (o.into) { const { into } = await import('./sound/into.mjs'); await into(o.into, wav && fs.existsSync(wav) ? wav : made, o.out ?? o.into.replace(/\.mp4$/, '-sound.mp4'), { begin: +(o.begin ?? 0) }); }
}

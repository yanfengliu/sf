// The song of the film of one minute, worked out note by note: nothing is recorded, nothing is downloaded, and it always comes out the same, sample for sample.
//   node tools/film/sound/music.mjs <out.wav>     48 kHz, 24 bit, both sides, exactly 60 seconds
//     --stems <folder>   drums, bass, keys, plucks, strings and effects as files of their own; added up they are the song
//     --score            prints what is played, bar by bar       --measure   prints what it sounds like in figures       --picture <file.png> [--from 15 --to 20]
//     --beats <file>     where the accents and the gaps are (without a name: tools/film/sound/music/beats.json)        --only drums,bass   only these stems       --voices <folder>   every voice by itself, before the last desk
// The notes: music/score.mjs. Who plays how: music/feel.mjs. The faders: music/levels.mjs. What it is and why: docs/work/sound.md
import fs from 'node:fs'; import path from 'node:path'; import { Worker } from 'node:worker_threads';
import { master } from './music/master.mjs'; import { writeWav } from './loud.mjs'; import { LEN, RATE, stereo } from './music/core.mjs';
const STEMS = ['drums', 'bass', 'keys', 'plucks', 'strings', 'effects'];
export async function song({ only = null, loud, top } = {}) {
  const made = {}, took = {}, voices = {}, names = STEMS.filter(k => !only || only.includes(k)), job = (stem, early) => new Promise((ok, no) => { const w = new Worker(new URL('./music/worker.mjs', import.meta.url)); w.on('error', no); w.on('message', q => { w.terminate(); took[stem] = q.took; if (q.error) no(new Error(`${stem}: ${q.error}`)); else ok(q); }); w.postMessage({ stem, early }); });
  await Promise.all(names.map(async stem => { let early = null; if (stem === 'drums') { const [h, c] = await Promise.all([job('hats'), job('cymbals')]); early = { hats: h.S, cymbals: c.S }; } const q = await job(stem, early); made[stem] = q.S; voices[stem] = q.voices; }));
  const stems = Object.fromEntries(names.map(k => [k, made[k]])), m = master(stems, { loud, top }); return { ...m, stems, voices, took };
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const args = process.argv.slice(2), o = {}, pos = []; for (let i = 0; i < args.length; i++) if (!args[i].startsWith('--')) pos.push(args[i]); else { const k = args[i].slice(2), v = args[i + 1]; if (v === undefined || v.startsWith('--') || ['score', 'measure'].includes(k)) o[k] = true; else { o[k] = v; i++; } }
  if (!pos.length && !o.score && !o.beats) { const L = fs.readFileSync(import.meta.filename, 'utf8').split('\n'); console.log(L.slice(0, L.findIndex(s => !s.startsWith('//'))).join('\n')); process.exit(1); }
  if (o.score) { const { score } = await import('./music/print.mjs'); console.log(score()); }
  if (o.beats) { const { beats } = await import('./music/print.mjs'); const f = o.beats === true ? path.join(import.meta.dirname, 'music/beats.json') : o.beats; fs.writeFileSync(f, beats()); console.log(f); }
  if (pos.length) {
    const t0 = Date.now(), q = await song({ only: typeof o.only === 'string' ? o.only.split(',') : null }); fs.mkdirSync(path.dirname(path.resolve(pos[0])), { recursive: true }); writeWav(pos[0], q.S); if (o.voices) { fs.mkdirSync(o.voices, { recursive: true }); for (const L of Object.values(q.voices)) for (const [k, S] of Object.entries(L)) writeWav(path.join(o.voices, `${k.replace(/ /g, '-')}.wav`), S); } if (o.stems) { fs.mkdirSync(o.stems, { recursive: true }); for (const [k, S] of Object.entries(q.stems)) writeWav(path.join(o.stems, `${k}.wav`), S); }
    console.log(`${pos[0]}: ${(LEN / RATE).toFixed(3)} s, ${q.loud.toFixed(2)} LUFS, true peak ${q.top.toFixed(2)} dB, brake at most ${q.brake.toFixed(1)} dB, ${((Date.now() - t0) / 1000).toFixed(1)} s (${Object.entries(q.took).map(([k, t]) => `${k} ${(t / 1000).toFixed(1)}`).join(', ')})`);
    if (o.measure) { const { measure } = await import('./music/measure.mjs'); measure(q); }
    if (o.picture) { const { picture } = await import('./draw.mjs'); await picture(o.picture, q.S, { from: +(o.from ?? 0), to: +(o.to ?? 60), marks: (await import('./music/score.mjs')).PLACES.map(([b, w]) => [(b - 1) * 1.875, w]), title: 'the song' }); console.log(o.picture); }
  }
}
void stereo;

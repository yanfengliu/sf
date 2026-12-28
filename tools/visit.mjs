// One visit with a browser that has never seen the page: does everything arrive, does anything complain, how long until the picture stands, and what took so long?
//   node tools/heavy.mjs gpu --as lead -- node tools/visit.mjs [url] [again] [profile] [jobs] [around]      default http://127.0.0.1:5210/, the published city. Prints when each part was ready.
//   again: and how long does the second visit take, when the browser has kept files and shaders?   profile: what is the page's main thread busy with? (.cache/visit.cpuprofile, and the longest pieces of work in words)   jobs: what did the helpers do, and when?   around: are there people and cars, also after flying away and coming back?
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { pathToFileURL } from 'node:url';
const ARGS = { channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }, SIZE = { viewport: { width: 1600, height: 900 } };
// Life in the streets, also for somebody who flies away and comes back: [place, people within 150 m, moving cars within 250 m] at each stop. A stop waits until nothing is on its way any more, at most 15 seconds.
const TRIP = [['Hyde Street', -8, -40, 100], ['Market Street', 1010, 1968, 100], ['the Mission', 478, 5030, 8], ['Hyde Street again', -8, -40, 100]];
const trip = (p, stops) => p.evaluate(async stops => { const R = sf.dress?.people?.residents, out = [], wait = ms => new Promise(r => setTimeout(r, ms)); if (!R) return out; let left = 1; const hear = ({ data: m }) => { if (m.pieces) left = m.waiting; }; R.W.addEventListener('message', hear); for (const [name, x, z] of stops) { sf.setView({ at: [x, z], h: 1.7, look: [x + 20, sf.groundAt(x, z) + 1.5, z + 5], fov: 60 }); sf.controls?.sync?.(); await wait(1500); for (let i = 0; i < 27 && left; i++) await wait(500); await wait(500); out.push([name, (await R.near(x, z, 150, 999)).length, (await R.cars(x, z, 250, 999)).filter(c => c.v > 1).length]); } R.W.removeEventListener('message', hear); return out; }, stops);
// The 3D canvas can be bright underneath an opaque exit transition.
// With the poster gone, check the image the browser actually displays.
async function visiblePicture(p, bad) {
  const { default: sharp } = await import('sharp');
  const ready = await p.waitForFunction(() => !!window.sf?.exit && !document.getElementById('poster'), null, { timeout: 15000 }).catch(() => null);
  if (!ready) { bad.push('the opening picture did not give way to the live view'); return; }
  const covered = await p.evaluate(() => [...document.querySelectorAll('canvas[hidden]')].some(c => c.getClientRects().length));
  if (covered) bad.push('a hidden canvas still occupies the page');
  const pixels = await sharp(await p.screenshot()).resize(64, 36, { fit: 'fill' }).greyscale().raw().toBuffer();
  const mean = pixels.reduce((n, v) => n + v, 0) / pixels.length;
  const spread = Math.sqrt(pixels.reduce((n, v) => n + (v - mean) ** 2, 0) / pixels.length);
  if (!(mean > 40 && mean < 225 && spread > 15)) bad.push(`the visible page looks empty (${mean.toFixed(0)}, ${spread.toFixed(0)})`);
}

export async function visit(url, { profile, context, around, arrived } = {}) {
  const { chromium } = await import('playwright'), b = context ?? await chromium.launch(ARGS);
  let page;
  try {
    page = await b.newPage(context ? undefined : SIZE);
    return await inspect(page, url, { profile, context, around, arrived });
  } finally {
    if (context) await page?.close();
    else await b.close();
  }
}

async function inspect(p, url, { profile, context, around, arrived }) {
  const bad = [], notes = new Set(), cdp = profile && await p.context().newCDPSession(p); p.setDefaultTimeout(120000);
  p.on('pageerror', e => bad.push(e.message.slice(0, 300)));
  const http = (status, url) => {
    const file = new URL(url).pathname;
    if (file !== '/stamp.txt') bad.push(`${status} ${file}`);
  };
  p.on('console', m => {
    if (/GL_INVALID|INVALID_OPERATION/.test(m.text())) {
      bad.push('the graphics card refuses a drawing: ' + m.text().replace(/\[\.WebGL-\w+\]\s*/, '').slice(0, 200));
      return;
    }
    if (m.type() !== 'error') return;
    const status = m.text().match(/^Failed to load resource: the server responded with a status of ([45]\d\d)\b/);
    if (status && /^https?:/.test(m.location().url)) {
      http(status[1], m.location().url);
      return;
    }
    // A landmark built on the page after a worker failure is slower but still present.
    if (/needs the page itself/.test(m.text())) notes.add(m.text().split('\n')[0].slice(0, 160));
    else bad.push(m.text().slice(0, 300));
  });
  // Chrome's console can omit the name of a missing file. Record its
  // path from the response, without the origin or query string. The
  // development server does not need a publication stamp.
  p.on('response', r => {
    if (r.status() >= 400) http(r.status(), r.url());
  });
  if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  await p.goto(url); await p.waitForFunction(() => window.sf?.ready || window.sf?.failed, null, { timeout: 110000 }); const r = await p.evaluate(() => ({ failed: sf.failed, problems: sf.dress?.problems ?? [], onPage: sf.dress?.landmarks?.page ?? [], laps: { ...sf.laps }, jobs: [...(sf.diary ?? [])], ms: Math.round(sf.laps.picture), people: sf.dress?.people?.stands?.length ?? 0 })); if (cdp) fs.writeFileSync(profile, JSON.stringify((await cdp.send('Profiler.stop')).profile)); await p.waitForTimeout(3000);
  const seen = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 64; c.height = 36; sf.step(1); const x = c.getContext('2d'); x.drawImage(document.getElementById('c'), 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data; let m = 0, q = 0; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; m += v; q += v * v; } m /= 2304; return { mean: m, spread: Math.sqrt(q / 2304 - m * m) }; }); if (context) await p.waitForFunction(() => window.sf?.soft, null, { timeout: 110000 }).catch(() => {}); arrived?.();
  if (!r.failed && !new URL(url).searchParams.has('still')) await visiblePicture(p, bad);
  const life = around ? await trip(p, TRIP) : null; if (life) for (const [i, [name, , , least]] of TRIP.entries()) if (!(life[i]?.[1] >= least)) bad.push(`only ${life[i]?.[1] ?? 'no'} people at ${name}, there should be more than ${least}`);
  if (r.failed) bad.push(r.failed); bad.push(...r.problems); if (!(seen.mean > 40 && seen.mean < 225 && seen.spread > 15)) bad.push(`the picture looks empty (${seen.mean.toFixed(0)}, ${seen.spread.toFixed(0)})`); return { ms: r.ms, laps: r.laps, jobs: r.jobs, life, bad: [...new Set(bad)], notes: [...(life ? ['people and moving cars: ' + life.map(q => `${q[0]} ${q[1]} and ${q[2]}`).join(', ')] : []), ...notes, ...(r.onPage.length ? [`built by the page itself: ${r.onPage.join(', ')}`] : [])] };
}
export const timeline = laps => Object.entries(laps).sort((a, b) => a[1] - b[1]).map(([k, v]) => `${k} ${(v / 1000).toFixed(1)}`).join('  ');
// Where the main thread's time goes: the functions with the most time of their own.
export function busy(file, n = 25) {
  const P = JSON.parse(fs.readFileSync(file, 'utf8')), at = new Map(P.nodes.map(q => [q.id, q])), own = new Map(); P.samples.forEach((id, i) => { const q = at.get(id), f = q.callFrame, k = `${f.functionName || '(nameless)'} ${path.posix.basename(f.url || '')}:${f.lineNumber + 1}:${f.columnNumber}`; own.set(k, (own.get(k) ?? 0) + P.timeDeltas[i] / 1000); });
  return [...own].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, ms]) => `${ms.toFixed(0).padStart(6)} ms  ${k}`).join('\n');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), url = a.find(x => /^http/.test(x)) ?? 'http://127.0.0.1:5210/', again = a.includes('again'), profile = a.includes('profile') ? '.cache/visit.cpuprofile' : null, say = (t, v) => { console.log(`${t} after ${(v.ms / 1000).toFixed(1)} s:  ${timeline(v.laps)}`); if (v.notes.length) console.log('notes:\n  ' + v.notes.join('\n  ')); if (v.bad.length) { console.log('faults:\n  ' + v.bad.join('\n  ')); process.exitCode = 1; } };
  const jobs = v => { if (a.includes('jobs')) for (const [n, t0, t1, t2] of v.jobs.filter(j => j[3] - j[2] > 60).sort((x, y) => x[2] - y[2])) console.log(`  ${String(n).slice(0, 34).padEnd(34)} asked ${String(t0).padStart(5)}  from ${String(t1).padStart(5)} to ${String(t2).padStart(5)}  ${String(t2 - t1).padStart(5)} ms`); };
  if (again) {
    const { chromium } = await import('playwright');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sf-visit-'));
    try {
      const context = await chromium.launchPersistentContext(dir, { ...ARGS, ...SIZE });
      try {
        say('first visit: the picture stands', await visit(url, { context }));
        const v = await visit(url, { context, profile });
        say('second visit: the picture stands', v);
        jobs(v);
      } finally {
        await context.close();
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    }
  }
  else { const v = await visit(url, { profile, around: a.includes('around') }); say('the picture stands', v); jobs(v); } if (profile) console.log(busy(profile));
}

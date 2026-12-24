// Shared helpers for the data scripts: projection, cached downloads, bounded parallelism.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const RAW = path.join(ROOT, 'data/raw');
export const WORK = path.join(ROOT, 'data/work');

// WGS84/NAD83 -> UTM zone 10N (EPSG:26910), Krueger series to n^3: sub-millimetre inside the zone.
const a = 6378137, f = 1 / 298.257222101, n = f / (2 - f), k0 = 0.9996, E0 = 500000;
const A = (a / (1 + n)) * (1 + n * n / 4 + n ** 4 / 64);
const al = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240];
const be = [n / 2 - 2 * n * n / 3 + 37 * n ** 3 / 96, n * n / 48 + n ** 3 / 15, 17 * n ** 3 / 480];
const de = [2 * n - 2 * n * n / 3 - 2 * n ** 3, 7 * n * n / 3 - 8 * n ** 3 / 5, 56 * n ** 3 / 15];
const LON0 = -123 * Math.PI / 180;
export function toUTM(lon, lat) {
  const p = lat * Math.PI / 180, l = lon * Math.PI / 180 - LON0, c = 2 * Math.sqrt(n) / (1 + n);
  const t = Math.sinh(Math.atanh(Math.sin(p)) - c * Math.atanh(c * Math.sin(p)));
  const xi = Math.atan2(t, Math.cos(l)), eta = Math.atanh(Math.sin(l) / Math.sqrt(1 + t * t));
  let e = eta, nn = xi;
  for (let j = 1; j <= 3; j++) { e += al[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); nn += al[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); }
  return [E0 + k0 * A * e, k0 * A * nn];
}
export function fromUTM(E, N) {
  const xi = N / (k0 * A), eta = (E - E0) / (k0 * A);
  let x = xi, e = eta;
  for (let j = 1; j <= 3; j++) { x -= be[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); e -= be[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); }
  const chi = Math.asin(Math.sin(x) / Math.cosh(e));
  let p = chi; for (let j = 1; j <= 3; j++) p += de[j - 1] * Math.sin(2 * j * chi);
  return [(LON0 + Math.atan2(Math.sinh(e), Math.cos(x))) * 180 / Math.PI, p * 180 / Math.PI];
}

// Local frame used everywhere: metres, x east, y up, z south. The origin is on Hyde Street about 50 m south of Lombard.
export const ORIGIN = [551100, 4183950];
export const toLocal = (lon, lat) => { const [E, N] = toUTM(lon, lat); return [E - ORIGIN[0], ORIGIN[1] - N]; };
export const localToLonLat = (x, z) => fromUTM(x + ORIGIN[0], ORIGIN[1] - z);

export async function pool(items, size, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}
export async function get(url, { tries = 4, timeout = 45000, type = 'buffer', ...init } = {}) {
  for (let t = 1; ; t++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: { 'user-agent': 'node-fetch', accept: '*/*' }, ...init });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return type === 'json' ? await r.json() : Buffer.from(await r.arrayBuffer());
    } catch (e) { if (t >= tries) throw new Error(`${e.message} for ${url.slice(0, 140)}`); await new Promise(r => setTimeout(r, 700 * t * t)); }
  }
}
export async function cached(rel, make) {
  const p = path.join(RAW, rel);
  if (fs.existsSync(p) && fs.statSync(p).size > 0) return fs.readFileSync(p);
  const b = await make(); fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p + '.part', b); fs.renameSync(p + '.part', p); return Buffer.isBuffer(b) ? b : Buffer.from(b);
}

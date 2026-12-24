// Writes src/engine/stars.table.js from the Yale Bright Star Catalogue, 5th edition (public domain; data/raw/stars/bsc5.dat.gz from tdc-www.harvard.edu/catalogs): every star down to magnitude 4.6.
// Six bytes each, brightest first: right ascension and declination of 2000 in 16 bits, magnitude and colour index B-V in 8. node tools/bake/stars.mjs
import fs from 'node:fs'; import zlib from 'node:zlib';
const num = (l, a, b) => parseFloat(l.slice(a - 1, b)), list = [];
for (const l of zlib.gunzipSync(fs.readFileSync('data/raw/stars/bsc5.dat.gz')).toString('latin1').split('\n')) {
  const v = num(l, 103, 107), ra = num(l, 76, 77) + num(l, 78, 79) / 60 + num(l, 80, 83) / 3600, de = (l[83] === '-' ? -1 : 1) * (num(l, 85, 86) + num(l, 87, 88) / 60 + num(l, 89, 90) / 3600); if (!(v <= 4.6) || !(ra >= 0) || !(de >= -90)) continue;
  list.push([ra / 24, de / 180 + 0.5, v, Number.isFinite(num(l, 110, 114)) ? num(l, 110, 114) : 0.5]);
}
list.sort((a, b) => a[2] - b[2]); const b = Buffer.alloc(list.length * 6), clamp = (x, m) => Math.max(0, Math.min(m, Math.round(x))); list.forEach(([ra, de, v, bv], i) => { b.writeUInt16LE(clamp(ra * 65536, 65535), i * 6); b.writeUInt16LE(clamp(de * 65535, 65535), i * 6 + 2); b[i * 6 + 4] = clamp((v + 1.5) * 40, 255); b[i * 6 + 5] = clamp((bv + 0.4) * 100, 255); });
fs.writeFileSync('src/engine/stars.table.js', `// The ${list.length} stars brighter than magnitude 4.6, written by tools/bake/stars.mjs from the Yale Bright Star Catalogue (public domain).\nexport const STARS = '${b.toString('base64')}';\n`); console.log(list.length, 'stars', b.length, 'bytes');

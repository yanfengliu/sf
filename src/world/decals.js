import * as THREE from 'three';
// One shared sheet for lettering and small graphics: street signs, licence plates, cable car numbers.
// decal('stop', 256, 256, (ctx, w, h) => {...}) returns the rectangle to pass to Mesher.use({ decal }).
// The finished sheet comes from public/world/decals.bin, drawn beforehand by tools/prepare.mjs (run it again after changing any lettering; publishing does). Only what is missing from it is drawn on the spot.
const S = 4096, PAD = 8; let cv, cx, tex, x = PAD, y = PAD, row = 0, sheet = null; const seen = new Map();
// Helpers off the main thread cannot draw: the page has the rectangles and sends them along (rects() there, preset() here).
export const rects = re => [...seen].filter(([k]) => re.test(k)), preset = list => { for (const [k, d] of list) seen.set(k, d); }, drawn = () => ({ list: [...seen], pen: [x, y, row], picture: cv });
const texture = () => { if (!tex) { tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; } return tex; }, show = (image, flip) => { const t = texture(); t.image = image; t.flipY = flip; t.needsUpdate = true; };
// Takes the finished sheet. The rectangles are known at once, the picture follows a moment later.
export function openSheet({ list, pen, data }) {
  preset(list); [x, y, row] = pen; sheet = new Blob([data.picture.array], { type: 'image/avif' }); const how = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; return createImageBitmap(sheet, { ...how, imageOrientation: 'flipY' }).then(b => { if (!cv) show(b, false); });
}
export function decal(key, w, h, draw) {
  const old = seen.get(key); if (old) return old; if (typeof document === 'undefined') throw new Error('the page has to draw this first: ' + key);
  if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = S; cx = cv.getContext('2d'); if (sheet) { console.warn(`[sf] lettering "${key}" is not on the finished sheet: run tools/prepare.mjs`); createImageBitmap(sheet).then(b => { cx.globalCompositeOperation = 'destination-over'; cx.drawImage(b, 0, 0); cx.globalCompositeOperation = 'source-over'; tex.needsUpdate = true; }); } show(cv, true); }
  if (x + w + PAD > S) { x = PAD; y += row + PAD * 2; row = 0; } if (y + h + PAD > S) { const g = beside(w, h); if (!g) throw new Error(`no room on the lettering sheet for ${key}: run tools/prepare.mjs`); return put(key, w, h, draw, ...g); }
  const d = put(key, w, h, draw, x, y); x += w + PAD * 2; row = Math.max(row, h); return d;
}
function put(key, w, h, draw, x, y) { cx.save(); cx.translate(x, y); cx.beginPath(); cx.rect(0, 0, w, h); cx.clip(); draw(cx, w, h); cx.restore(); const d = { u0: x / S, u1: (x + w) / S, v0: 1 - (y + h) / S, v1: 1 - y / S, layer: 0 }; seen.set(key, d); tex.needsUpdate = true; return d; }
// When the rows are full: rows are as high as their highest piece, so beside the lower ones there is room left. The first place from the top where the new piece touches nobody.
function beside(w, h) {
  const R = [...seen.values()].map(d => [d.u0 * S, (1 - d.v1) * S, d.u1 * S, (1 - d.v0) * S]), m = PAD * 2, up = (a, b) => a - b, X = [...new Set([PAD, ...R.map(r => Math.ceil(r[2]) + m)])].sort(up), Y = [...new Set([PAD, ...R.map(r => Math.ceil(r[3]) + m)])].sort(up);
  for (const b of Y) { if (b + h + PAD > S) break; const L = R.filter(r => b < r[3] + m && b + h + m > r[1]); for (const a of X) { if (a + w + PAD > S) break; if (!L.some(r => a < r[2] + m && a + w + m > r[0])) return [a, b]; } } return null;
}
export const decalTexture = texture;
// A small picture that is a texture of its own, such as the figures for house numbers. Finished ones come with the sheet too.
const own = new Map(), done = new Map(); export const openPictures = list => { for (const { name, data } of list) done.set(name, new Blob([data.picture.array], { type: 'image/webp' })); }, ownPictures = () => [...own];
export function drawing(name, w, h, draw, set = {}) {
  const t = Object.assign(new THREE.Texture(), { colorSpace: THREE.NoColorSpace, ...set }), b = done.get(name); if (b) { t.flipY = false; createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'flipY' }).then(i => { t.image = i; t.needsUpdate = true; }); return t; }
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); own.set(name, c); t.image = c; t.needsUpdate = true; return t;
}

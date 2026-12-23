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
  if (x + w + PAD > S) { x = PAD; y += row + PAD * 2; row = 0; } if (y + h + PAD > S) throw new Error(`no room on the lettering sheet for ${key}: run tools/prepare.mjs`);
  cx.save(); cx.translate(x, y); cx.beginPath(); cx.rect(0, 0, w, h); cx.clip(); draw(cx, w, h); cx.restore();
  const d = { u0: x / S, u1: (x + w) / S, v0: 1 - (y + h) / S, v1: 1 - y / S, layer: 0 }; seen.set(key, d); x += w + PAD * 2; row = Math.max(row, h); tex.needsUpdate = true; return d;
}
export const decalTexture = texture;
// A small picture that is a texture of its own, such as the figures for house numbers. Finished ones come with the sheet too.
const own = new Map(), done = new Map(); export const openPictures = list => { for (const { name, data } of list) done.set(name, new Blob([data.picture.array], { type: 'image/webp' })); }, ownPictures = () => [...own];
export function drawing(name, w, h, draw, set = {}) {
  const t = Object.assign(new THREE.Texture(), { colorSpace: THREE.NoColorSpace, ...set }), b = done.get(name); if (b) { t.flipY = false; createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'flipY' }).then(i => { t.image = i; t.needsUpdate = true; }); return t; }
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); own.set(name, c); t.image = c; t.needsUpdate = true; return t;
}

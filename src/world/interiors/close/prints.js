// The four sheets of pictures of the flat in the film (../lombard/prints.js): fetched when its living room comes near, so that nobody else has to load them. A film waits for them as for the other things in L.close.
import * as THREE from 'three';
import { prints } from '../material.js';

let coming = null; const got = {};
const sheet = (r, key, url) => fetch(url).then(q => { if (!q.ok) throw new Error(url + ' ' + q.status); return q.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none' })).then(img => { const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; r.initTexture(t); got[key] = t; prints[key].value = t; });
export class Prints {
  constructor(engine) { this.engine = engine; }
  open() { return coming ??= Promise.all([sheet(this.engine.r, 'tPrints', new URL('../lombard/prints.webp', import.meta.url)), sheet(this.engine.r, 'tWalls', new URL('../lombard/walls.webp', import.meta.url)), sheet(this.engine.r, 'tKitchen', new URL('../lombard/kitchen.webp', import.meta.url)), sheet(this.engine.r, 'tPhotos', new URL('../lombard/photos.webp', import.meta.url))]); }
  place() {} gone() {}
}

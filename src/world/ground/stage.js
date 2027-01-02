// The ground alone under the real sky, to work on roadways, sidewalks and everything else one walks on without the city: /stage.html?asset=../ground/stage&bare&still=1
// Development only, not part of the built site. It takes the real sheets of streets, so every kind of ground lies where it lies in the city; houses, trees and people are missing, and with them their shade.
import { early, load, picture } from '../load.js';
import { roads, openFar } from '../city.js';
import { Photos } from '../photos.js';
import { Terrain } from '../terrain.js';
import { buildStreets } from '../streets.js';
import { gridOf, heightIn } from '../heights.js';
import { turns } from '../../engine/batch.js';
import { Sheets } from './sheets.js';

export async function stage(sf, e) {
  const { THREE } = sf, texture = (b, { srgb = true, aniso = 16, wrap = THREE.ClampToEdgeWrapping } = {}) => { if (!b) return null; const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.wrapS = t.wrapT = wrap; t.needsUpdate = true; return t; };
  early('photos.bin', 'photos'); turns(e); // sheets dissolve into view, a still picture ends that at once
  sf.photos = new Photos(e, texture);
  const [streets, land, [{ lines }], [all], [tone], around, soft, ...maps] = await Promise.all([load('streets.bin', 'streets'), load('land.bin', 'land'), load('lines.bin'), load('sheets/all.bin'), load('tone.bin'), load('roads.bin', 'roads'), picture('soft.avif'), picture('ground-road.webp'), picture('ground-walk.webp'), picture('ground-kind.webp')]);
  { const t = roads.tSoft.value = texture(soft, { srgb: false, aniso: 1 }); t.format = THREE.RedFormat; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  { const t = roads.tRoads.value = new THREE.DataTexture(around.edge, around.W, around.H, THREE.RGFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; }
  const hero = gridOf(streets.hero), outer = gridOf(streets.outer);
  buildStreets(e, streets, lines, tone, maps.map((b, i) => texture(b, { srgb: false, aniso: i < 2 ? 8 : 4 })));
  openFar(all); sf.terrain = new Terrain(e, land); sf.sheets = new Sheets(e, sf.terrain, all.names, null);
  sf.groundAt = (x, z) => hero.at(x, z) ?? outer.at(x, z) ?? sf.sheets.at(x, z) ?? heightIn(land.city, x, z);
  await sf.photos.opened;
  const from = (x, z, lx, lz, fov = 47.4) => ({ at: [x, z], h: 1.6, y: sf.groundAt(x, z) + 1.6, look: [lx, sf.groundAt(lx, lz), lz], fov });
  sf.views = { hyde: from(-4, -30, -6, -36) };
}

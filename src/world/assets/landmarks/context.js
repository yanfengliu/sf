import * as THREE from 'three';
import { Geo } from './mesh.js';
import { collect } from './hoists.js';
import { Flags } from './wind.js';
import { structure } from './material.js';
import { Lines, addLines, updateLines } from './lines.js';
import { SunMap } from './sunmap.js';
import { Shines } from './shines.js';
import { styleId } from './styles.js';
import { SPECIAL } from './island.mat.js';
import { clock, numbers } from './clock.js';
import { whole } from '../../flat.js';
import { retag } from './tags.js';

// Shared by every landmark: sun tiles, meshes with levels of detail, and thin members. The engine calls main() and shadow() each frame.
export class Context extends Shines {
  constructor(engine) { super(); this.e = engine; this.sun = new SunMap(engine); this.lods = []; this.lines = []; this.stats = {}; this.tris = 0; engine.sets.push(this); }
  fixedFlags = [];
  tile(x, y, z, r, span = 1) { return this.sun.reserve(new THREE.Sphere(new THREE.Vector3(x, y, z), r), span); }
  same(tile, dx, dy, dz) { return this.sun.alias(tile, dx, dy, dz); }
  geo(tile = 0, cap = 1 << 13) { return new Geo(cap).setTile(tile); }
  thin() { return new Lines(); }
  // Add geometry. `feature`: size in metres of what this mesh adds; it is only drawn while that covers about a pixel. `sun`: cast into the landmark's own sun map. `until`: hidden closer than this many pixels per metre.
  put(name, geo, { tile = 0, feature = 0, shadow = true, sun = !feature, mat = structure(), until = 0 } = {}) {
    if (geo instanceof Geo) { if (geo.hoists) collect(geo, this.fixedFlags); if (!geo.m) return null; geo = geo.build(); retag(geo.attributes.aTag.array); } const m = new THREE.Mesh(geo, mat.main); m.matrixAutoUpdate = false; m.name = name; this.e.opaque.add(m); let s = null; if (shadow) { s = new THREE.Mesh(geo, mat.shadow); s.matrixAutoUpdate = false; s.name = name; this.e.casters.add(s); if (tile && sun) this.sun.cast(tile, geo, mat.shadow); }
    const t = geo.index.count / 3 * (geo.instanceCount && isFinite(geo.instanceCount) ? geo.instanceCount : 1); this.tris += t; this.stats[name] = (this.stats[name] || 0) + t; if (feature || until) this.lods.push({ m, s, feature, until, c: geo.boundingSphere.center, r: geo.boundingSphere.radius }); return m;
  }
  // Clock hands that show the city's time. faces: [{ f (frame), x, y, z, r (turn), hour, minute (their lengths), w (width) }].
  hands(name, faces, col = 0x23231f) { return clock(this, name, numbers(faces), col); }
  // Things with a surface of their own (island.mat.js).
  special(kind, name, data, opt = {}) { return SPECIAL[kind](this, name, data, opt); }
  // Everything a helper has written down (recorder.js) becomes real: its own numbers for sun tiles and styles are turned into those of the page.
  play({ tiles, styles, meshes, wires, flags, specials, hands, lights }) {
    if (flags?.length) this.fixedFlags.push(...flags);
    const T = [0], S = styles.map(styleId); for (const t of tiles) T.push(t.ref ? this.sun.alias(T[t.ref], ...t.d) : this.sun.reserve(new THREE.Sphere(new THREE.Vector3(...t.at), t.r), t.span)); const opt = o => ({ ...o, tile: T[o.tile ?? 0] });
    for (const m of meshes) { retag(m.geo.parts.find(p => p[0] === 'aTag')[1], S, T); this.put(m.name, whole(m.geo), opt(m.opt)); }
    for (const w of wires) this.wires(w.name, w.lines, w.opt); for (const s of specials) this.special(s.kind, s.name, s.data, opt(s.opt)); for (const h of hands) clock(this, h.name, h.faces, h.col); for (const k in lights) this.lights[k].push(...lights[k]);
  }
  wires(name, lines, opt) { if (!lines.n) return; this.lines.push(...addLines(this.e, lines, opt)); this.stats[name + ' members'] = (this.stats[name + ' members'] || 0) + lines.n; }
  main(cam) {
    // A flat look at the city, for rays or for the light that comes up from the ground, takes what stands there for the visitor. It has no near and far: by its scale everything is tiny, so near versions would give way to far ones, and rays would find both in the same place.
    if (cam.isOrthographicCamera && this.stands) return; this.stands = true;
    const H = this.e.h, k = cam.projectionMatrix.elements[5] * 0.5 * H, p = cam.position; updateLines(this.lines, cam, H, this.e);
    for (const l of this.lods) { const d = Math.max(1, l.c.distanceTo(p) - l.r), v = l.feature * k / d > 0.8 && !(l.until && l.until < k / d); l.m.visible = v; if (l.s) l.s.visible = v && d < 700; }
    this.works?.update(cam, H);
    if (!this.flags && (this.fixedFlags.length || this.works?.hasFlags)) this.flags = new Flags(this.e);
    this.flags?.update(cam, k, this.fixedFlags, this.works?.list);
    this.sun.update(cam, H, this.e.dt || 1 / 60);
  }
  shadow() {}
}

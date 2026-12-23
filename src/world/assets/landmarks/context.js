import * as THREE from 'three';
import { Geo } from './mesh.js';
import { structure } from './material.js';
import { Lines, addLines, updateLines } from './lines.js';
import { SunMap } from './sunmap.js';

// Shared by every landmark: sun tiles, meshes with levels of detail, and thin members. The engine calls main() and shadow() each frame.
export class Context {
  constructor(engine) { this.e = engine; this.sun = new SunMap(engine); this.lods = []; this.lines = []; this.stats = {}; this.tris = 0; engine.sets.push(this); }
  tile(x, y, z, r, span = 1) { return this.sun.reserve(new THREE.Sphere(new THREE.Vector3(x, y, z), r), span); }
  same(tile, dx, dy, dz) { return this.sun.alias(tile, dx, dy, dz); }
  geo(tile = 0, cap = 1 << 13) { return new Geo(cap).setTile(tile); }
  thin() { return new Lines(); }
  // Add geometry. `feature`: size in metres of what this mesh adds; it is only drawn while that covers about a pixel. `sun`: cast into the landmark's own sun map. `until`: hidden closer than this many pixels per metre.
  put(name, geo, { tile = 0, feature = 0, shadow = true, sun = !feature, mat = structure(), until = 0 } = {}) {
    if (geo instanceof Geo) { if (!geo.n) return null; geo = geo.build(); } const m = new THREE.Mesh(geo, mat.main); m.matrixAutoUpdate = false; m.name = name; this.e.opaque.add(m); let s = null; if (shadow) { s = new THREE.Mesh(geo, mat.shadow); s.matrixAutoUpdate = false; s.name = name; this.e.casters.add(s); if (tile && sun) this.sun.cast(tile, geo, mat.shadow); }
    const t = geo.index.count / 3 * (geo.instanceCount && isFinite(geo.instanceCount) ? geo.instanceCount : 1); this.tris += t; this.stats[name] = (this.stats[name] || 0) + t; if (feature || until) this.lods.push({ m, s, feature, until, c: geo.boundingSphere.center, r: geo.boundingSphere.radius }); return m;
  }
  wires(name, lines, opt) { if (!lines.n) return; this.lines.push(...addLines(this.e, lines, opt)); this.stats[name + ' members'] = (this.stats[name + ' members'] || 0) + lines.n; }
  main(cam) {
    const H = this.e.h, k = cam.projectionMatrix.elements[5] * 0.5 * H, p = cam.position; updateLines(this.lines, cam, H, this.e);
    for (const l of this.lods) { const d = Math.max(1, l.c.distanceTo(p) - l.r), v = l.feature * k / d > 0.8 && !(l.until && l.until < k / d); l.m.visible = v; if (l.s) l.s.visible = v && d < 700; }
    this.sun.update();
  }
  shadow() {}
}

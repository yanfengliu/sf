import * as THREE from 'three';
import { Geo } from './mesh.js';
import { structure } from './material.js';
import { Lines, addLines, updateLines } from './lines.js';
import { SunMap } from './sunmap.js';

const RED = [4.35, 0.10, 0.015]; // aviation red for a brightness of one

// Shared by every landmark: sun tiles, meshes with levels of detail, and thin members. The engine calls main() and shadow() each frame.
export class Context {
  constructor(engine) { this.e = engine; this.sun = new SunMap(engine); this.lods = []; this.lines = []; this.stats = {}; this.tris = 0; this.lights = { beams: [], discs: [], posts: [], ropes: [] }; engine.sets.push(this); }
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
  // ---- What shines after dark, declared beside the geometry it belongs to; ../../things/floods.js hands it to the engine. Places are world coordinates (frame().w in parts.js gives them), strengths candelas, colours the numbers of KELVIN in engine/lamps.table.js or [r, g, b].
  // A floodlight at `from` that points at `to`. wide: tangent of half its opening. It throws no shadows, so put it where nothing stands in its way.
  flood(from, to, { cd = 40000, tone = 0, wide = 0.2, reach = 0 } = {}) { const d = to.map((v, i) => v - from[i]), l = Math.hypot(...d); this.lights.beams.push({ at: from, dir: d.map(v => v / l), cone: true, cd, tone, wide, reach: reach || l * 1.7 }); }
  // A lamp inside a lantern, a belfry or a loggia: shines in all directions. seen: radius of the lamp itself, if one can look into it.
  glow(at, { cd = 200, tone = 3, reach = 12, seen = 0 } = {}) { this.lights.beams.push({ at, dir: [0, -1, 0], cone: false, cd, tone, wide: 0, reach }); if (seen) this.beacon(at, { cd, tone, size: seen, late: true }); }
  // A lamp that is only seen itself: beacons on towers and lighthouses. every: seconds between two flashes, 0 burns steadily. late: comes on with the street lamps instead of at sunset.
  beacon(at, { cd = 32, tone = RED, every = 0, size = 0.12, late = false } = {}) { this.lights.discs.push({ at, cd, tone, every, size, late }); }
  // A street lamp of one of the kinds in ../../things/lamps.job.js: x, y, z of its foot, turned like all things (its arm points along -z at 0).
  lamp(kind, x, y, z, yaw = 0) { this.lights.posts.push([kind, x, y, z, yaw]); }
  // A string of small lamps (engine/ropes.js). at: metres along the work it belongs to, cd: candelas per metre, every: metres from lamp to lamp, size: how long each is, still: takes no part in the moving picture.
  rope(a, b, at, cd, { every = 0.305, size = 0.06, still = false } = {}) { this.lights.ropes.push({ a, b, at, cd, every, size, still }); }
  main(cam) {
    const H = this.e.h, k = cam.projectionMatrix.elements[5] * 0.5 * H, p = cam.position; updateLines(this.lines, cam, H, this.e);
    for (const l of this.lods) { const d = Math.max(1, l.c.distanceTo(p) - l.r), v = l.feature * k / d > 0.8 && !(l.until && l.until < k / d); l.m.visible = v; if (l.s) l.s.visible = v && d < 700; }
    this.sun.update();
  }
  shadow() {}
}

import * as THREE from 'three';
import { Geo } from './mesh.js';
import { structure } from './material.js';
import { Lines, addLines, updateLines } from './lines.js';
import { SunMap } from './sunmap.js';
import { Shines } from './shines.js';
import { styleId } from './styles.js';
import { SPECIAL } from './island.mat.js';
import { clock, numbers } from './clock.js';
import { whole } from '../../flat.js';

// Shared by every landmark: sun tiles, meshes with levels of detail, and thin members. The engine calls main() and shadow() each frame.
export class Context extends Shines {
  constructor(engine) { super(); this.e = engine; this.sun = new SunMap(engine); this.lods = []; this.lines = []; this.stats = {}; this.tris = 0; engine.sets.push(this); }
  tile(x, y, z, r, span = 1) { return this.sun.reserve(new THREE.Sphere(new THREE.Vector3(x, y, z), r), span); }
  same(tile, dx, dy, dz) { return this.sun.alias(tile, dx, dy, dz); }
  geo(tile = 0, cap = 1 << 13) { return new Geo(cap).setTile(tile); }
  thin() { return new Lines(); }
  // Add geometry. `feature`: size in metres of what this mesh adds; it is only drawn while that covers about a pixel. `sun`: cast into the landmark's own sun map. `until`: hidden closer than this many pixels per metre.
  put(name, geo, { tile = 0, feature = 0, shadow = true, sun = !feature, mat = structure(), until = 0 } = {}) {
    if (geo instanceof Geo) { if (!geo.n) return null; geo = geo.build(); } const m = new THREE.Mesh(geo, mat.main); m.matrixAutoUpdate = false; m.name = name; this.e.opaque.add(m); let s = null; if (shadow) { s = new THREE.Mesh(geo, mat.shadow); s.matrixAutoUpdate = false; s.name = name; this.e.casters.add(s); if (tile && sun) this.sun.cast(tile, geo, mat.shadow); }
    const t = geo.index.count / 3 * (geo.instanceCount && isFinite(geo.instanceCount) ? geo.instanceCount : 1); this.tris += t; this.stats[name] = (this.stats[name] || 0) + t; if (feature || until) this.lods.push({ m, s, feature, until, c: geo.boundingSphere.center, r: geo.boundingSphere.radius }); return m;
  }
  // Clock hands that show the city's time. faces: [{ f (frame), x, y, z, r (turn), hour, minute (their lengths), w (width) }].
  hands(name, faces, col = 0x23231f) { return clock(this, name, numbers(faces), col); }
  // Things with a surface of their own (island.mat.js).
  special(kind, name, data, opt = {}) { return SPECIAL[kind](this, name, data, opt); }
  // Everything a helper has written down (recorder.js) becomes real: its own numbers for sun tiles and styles are turned into those of the page.
  play({ tiles, styles, meshes, wires, specials, hands, lights }) {
    const T = [0], S = styles.map(styleId); for (const t of tiles) T.push(t.ref ? this.sun.alias(T[t.ref], ...t.d) : this.sun.reserve(new THREE.Sphere(new THREE.Vector3(...t.at), t.r), t.span)); const opt = o => ({ ...o, tile: T[o.tile ?? 0] });
    for (const m of meshes) { const A = m.geo.parts.find(p => p[0] === 'aTag')[1]; let from = -1, a = 0, b = 0; for (let i = 0; i < A.length; i += 4) { const k = A[i] | A[i + 1] << 8; if (k !== from) { from = k; const s = S[A[i] | A[i + 1] >> 5 << 8]; a = s & 255; b = T[A[i + 1] & 31] | s >> 8 << 5; } A[i] = a; A[i + 1] = b; } this.put(m.name, whole(m.geo), opt(m.opt)); }
    for (const w of wires) this.wires(w.name, w.lines, w.opt); for (const s of specials) this.special(s.kind, s.name, s.data, opt(s.opt)); for (const h of hands) clock(this, h.name, h.faces, h.col); for (const k in lights) this.lights[k].push(...lights[k]);
  }
  wires(name, lines, opt) { if (!lines.n) return; this.lines.push(...addLines(this.e, lines, opt)); this.stats[name + ' members'] = (this.stats[name + ' members'] || 0) + lines.n; }
  main(cam) {
    const H = this.e.h, k = cam.projectionMatrix.elements[5] * 0.5 * H, p = cam.position; updateLines(this.lines, cam, H, this.e);
    for (const l of this.lods) { const d = Math.max(1, l.c.distanceTo(p) - l.r), v = l.feature * k / d > 0.8 && !(l.until && l.until < k / d); l.m.visible = v; if (l.s) l.s.visible = v && d < 700; }
    this.sun.update();
  }
  shadow() {}
}

// Washing lines in the back yards. What hangs where: yards/hang.js and the list of places in public/world/yards.bin (yards/place.mjs). How the cloth moves was worked out beforehand (yards/bake.mjs) and is played back from the city's clock.
// Seen alone: /stage.html?asset=yards. In the city, once the first picture stands: `const y = new Yards(engine); await y.open(); … y.update(hour, day, eye)` before every picture.
import * as THREE from 'three';
import { compiled } from '../../engine/common.js';
import { frame, gMaterial } from '../../engine/materials.js';
import { gust } from './garden/small/air.js';
import { LAP, edges, sewn } from './yards/cuts.js';
import { PIECE, clothMaterial, surface } from './yards/draw.js';
import { RAIL, VERTS, disc, gearMaterial, loop, peg, pulley, spreader, stick } from './yards/gear.js';
import { FIRST, WEAVE, basket, cutOf, make, out } from './yards/hang.js';
import { MOST, Pose } from './yards/pose.js';
import { SAMPLES, hangs } from './yards/rope.js';

export const RANGE = 230; // metres: further off nobody can tell what hangs there
const LINES = 40, PIECES = 512, PARTS = [3, 1, 0.5, 0.25], STEPS = [0.0026, 0.010, 0.030], STAY = 60; // parts: see surface() in draw.js; steps: from so many metres to a pixel on the next one does; STAY: so near, a line is drawn even outside the picture, for its shadow
const table = (w, h, format) => { const t = new THREE.DataTexture(new Float32Array(w * h * (format === THREE.RGFormat ? 2 : 4)), w, h, format, THREE.FloatType); t.needsUpdate = true; return t; }, grade = (q, was, steps) => { let k = steps.findIndex(s => q < s); if (k < 0) k = steps.length; if (was !== undefined && k !== was && Math.abs(k - was) === 1 && Math.abs(q / steps[Math.min(k, was)] - 1) < 0.1) return was; return k; };
const BALL = new THREE.Sphere(), VIEW = new THREE.Frustum(), M4 = new THREE.Matrix4();
export class Yards {
  constructor(engine) { this.e = engine; this.places = [...FIRST]; this.lines = []; this.free = Array.from({ length: PIECES }, (_, i) => PIECES - 1 - i); this.rows = Array.from({ length: LINES }, (_, i) => LINES - 1 - i); this.on = false; this.at = new THREE.Vector3(1e9, 0, 0); }
  // url: the baked movements and the list of places. False when the file is made for another version of the page: then no washing hangs
  async open(url) {
    const e = this.e, pose = this.pose = new Pose(e); if (!await pose.open(url)) return false; if (pose.places) this.places.push(...pose.places);
    this.pieces = table(PIECE, PIECES, THREE.RGBAFormat); this.ropes = table(SAMPLES, LINES * 4, THREE.RGFormat); this.px = { value: 0.001 };
    // The nets of all kinds of pieces in one small table
    let n = 0; this.first = {}; const names = [...pose.items.keys()]; for (const k of names) { this.first[k] = n; n += cutOf(k).nets.length; } this.nets = table(n, 3, THREE.RGBAFormat);
    for (const k of names) { const cut = cutOf(k), from = pose.items.get(k).from, twin = new Map(cut.layers?.flatMap(([a, b]) => [[a, 2], [b, 1]]) ?? []), held = new Set(cut.pegs.map(p => p.g)); for (const [a, b] of cut.layers ?? []) if (held.has(a)) held.add(b); cut.held = held; cut.nets.forEach((g, i) => { const o = (this.first[k] + i) * 4, d = this.nets.image.data, w = n * 4; d.set([from[i], g.nu, g.nv, held.has(i) ? twin.get(i) ?? 1 : 0], o); d.set(edges(k, g), o + w); d.set([g.front ? (g.front > 0 ? 1 : 2) : 0, 1, g.front ? 0.10 : 0.03, sewn(k, g)], o + w * 2); }); }
    const u = { tPose: { value: pose.texture }, tPiece: { value: this.pieces }, tRope: { value: this.ropes }, tNet: { value: this.nets }, uPx: this.px, uFar: { value: RANGE }, uTry: { value: 1 } }, mat = this.mat = { cloth: clothMaterial(e, u), pegs: gearMaterial('washing-pegs', VERTS.PEG, u), rope: gearMaterial('washing-rope', VERTS.ROPE, u), wheel: gearMaterial('washing-wheel', VERTS.WHEEL, u), spread: gearMaterial('washing-spread', VERTS.SPREAD, u) };
    await compiled(e.r, ...Object.values(mat).flatMap(m => [m.main, m.shadow])); this.cloth = new Map();
    const ends = [['iEnd', 3]], lines = [['iLine', 1]], pegs = [['iPeg', 4], ['iKind', 4]]; this.sets = { peg: [this.add(peg(), mat.pegs, pegs, 512), this.add(stick(), mat.pegs, pegs, 1024)], rope: [this.add(loop(), mat.rope, lines, LINES), this.add(loop(56, 4, 4), mat.rope, lines, LINES)], wheel: [this.add(pulley(), mat.wheel, ends, LINES * 2), this.add(disc(), mat.wheel, ends, LINES * 2)], spread: [this.add(spreader(), mat.spread, [['iSpread', 2]], LINES * 2)] };
    (e.sets ??= []).push(this); return this.on = true;
  }
  // A mesh for many things alike, in the picture and in the shadows. attrs: what each of them brings
  add(geo, mat, attrs, most) {
    for (const [k, size] of attrs) { const a = new THREE.InstancedBufferAttribute(new Float32Array(size * most), size); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); } geo.instanceCount = 0; const s = { geo, attrs, most, n: 0, l: [[this.e.opaque, mat.main], [this.e.casters, mat.shadow]].map(([scene, m]) => { const o = new THREE.Mesh(geo, m); o.name = m.name; o.frustumCulled = false; o.matrixAutoUpdate = false; o.moves = true; o.visible = false; scene.add(o); return o; }) };
    s.put = (...v) => { if (s.n >= most) return; let q = 0; for (const [k, size] of attrs) { const a = geo.attributes[k].array; for (let i = 0; i < size; i++) a[s.n * size + i] = v[q++]; } s.n++; }; s.done = () => { if (s.n) for (const [k] of attrs) { const a = geo.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, s.n * a.itemSize); a.needsUpdate = true; } geo.instanceCount = s.n; for (const o of s.l) o.visible = s.n > 0; s.n = 0; }; return s;
  }
  // The mesh of one kind of piece in one of the four grades. One is built with a picture, unless there is time; until then the next coarser one does
  mesh(name, grade, now) { const key = name + grade; let m = this.cloth.get(key); if (m) return m; if (!now && this.built) return grade < 3 ? this.mesh(name, grade + 1, grade === 2) : null; this.built = true; const cut = cutOf(name), held = i => cut.held.has(i) ? LAP[name] : 0; this.cloth.set(key, m = this.add(surface(cut, this.first[name], PARTS[grade], held), this.mat.cloth, [['iPiece', 1]], grade ? 256 : 48)); return m; }
  // Puts up one line with everything that hangs on it on that day
  hang(place, day = 179) {
    if (!this.rows.length || this.free.length < 24) return null; const W = frame.uWind.value, bare = place.bare, spec = bare ? { ...place, load: [] } : place.load ? place : { ...place, load: basket(place.seed * 17 + day, Math.hypot(place.b[0] - place.a[0], place.b[2] - place.a[2]) - 0.7) }, l = make(spec, [W.x, W.y], place.seed), d = this.pieces.image.data, row = l.row = this.rows.pop(), line = o => { d.set([0, row, 0, 1, ...l.a, l.L, ...l.e, ...l.side, l.dy / l.L, l.n * 0.37 + 0.11, 0, 0], o); };
    l.id = this.free.pop(); line(l.id * PIECE * 4); d.fill(0, l.id * PIECE * 4 + 16, (l.id + 1) * PIECE * 4); l.start ??= (place.seed * 7.31) % 24; l.gain ??= 0.75 + 0.3 * ((place.seed * 0.618) % 1);
    for (const p of l.pieces) { p.slot = this.pose.take(p.name, l.start - p.late, l.gain); if (!p.slot) continue; p.id = this.free.pop(); const o = p.id * PIECE * 4, k = p.look, c = p.cut; line(o); d.set([p.slot.row, row, p.s, p.turn], o); d.set([l.dy / l.L, p.seed, k.sheer, k.weave ?? WEAVE[c.fabric] ?? 0, ...k.tone, k.print, ...k.more, k.pitch, c.w / 2, 1 - (c.slack ?? 0), LAP[p.name], c.over ?? 0], o + 12); }
    l.pieces = l.pieces.filter(p => p.slot || (l.pegs.forEach(q => { if (q.piece === p.i) q.piece = -1; }), false)); l.by = new Map(l.pieces.map(p => [p.i, p])); l.pegs = l.pegs.filter(q => q.piece >= 0); l.mid = new THREE.Vector3((l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2 - 0.8, (l.a[2] + l.b[2]) / 2); l.r = l.L / 2 + 2; l.bare = !!bare; l.place = place; this.pieces.needsUpdate = true; this.lines.push(l); this.fresh = true; return l;
  }
  drop(l) { for (const p of l.pieces) { this.pose.give(p.slot); this.free.push(p.id); } this.free.push(l.id); this.rows.push(l.row); this.lines.splice(this.lines.indexOf(l), 1); this.fresh = true; }
  // Before every picture. hour, day: of the city; eye: where the camera is or will be in a moment; all: build everything at once (a still picture, the start of a film)
  update(hour = 12, day = 179, eye = this.e.camera.position, all = false) {
    if (!this.on) return; const e = this.e, c = e.camera, px = this.px.value = 2 * Math.tan(c.fov * Math.PI / 360) / (e.h ?? 1080), leap = all || Math.abs(hour - (this.hour ?? -9)) > 0.05 || day !== this.day; this.hour = hour; this.day = day; this.built = false;
    c.updateMatrixWorld(); VIEW.setFromProjectionMatrix(M4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const seen = (m, r) => { BALL.center.copy(m); BALL.radius = r; return VIEW.intersectsSphere(BALL); };
    // Which lines hang. Washing is put up and taken in only where nobody looks, unless the clock leaps
    if (leap || this.at.distanceToSquared(eye) > 9 || this.waits) {
      this.at.copy(eye); this.waits = false; const far = p => Math.hypot((p.a[0] + p.b[0]) / 2 - eye.x, (p.a[1] + p.b[1]) / 2 - eye.y, (p.a[2] + p.b[2]) / 2 - eye.z), want = []; for (const p of this.places) { const d = far(p); if (d < RANGE) want.push([d, p]); } want.sort((a, b) => a[0] - b[0]); want.length = Math.min(want.length, LINES - 2); const keep = new Set(want.map(w => w[1]));
      for (const l of [...this.lines]) if (!keep.has(l.place) && (leap || far(l.place) > RANGE + 6 || want.length > LINES - 3)) this.drop(l); const there = new Map(this.lines.map(l => [l.place, l])); let n = 0;
      for (const [d, p] of want) { const has = there.get(p), bare = !out(p, day, hour), stale = has && (has.bare !== bare || !bare && has.day !== day && !p.load); if (has && !stale) continue; if (!leap && has && d < 140 && seen(has.mid, has.r)) { this.waits = true; continue; } if (!leap && n++ > 1) { this.waits = true; break; } if (has) this.drop(has); const l = this.hang(bare ? { ...p, bare: true } : p, day); if (l) { l.place = p; l.day = day; } }
    }
    // How finely each of them is drawn
    const eyeAt = c.position, S = this.sets, touched = new Set(); for (const s of Object.values(S)) for (const m of s) touched.add(m);
    for (const l of this.lines) {
      const near = Math.max(0.3, l.mid.distanceTo(eyeAt) - l.L / 2), q = near * px, show = l.show = near < STAY || seen(l.mid, l.r); if (!show) { for (const p of l.pieces) p.slot.seen = false; continue; }
      l.fine = grade(q, l.fine, [0.005]); S.rope[l.fine].put(l.id); const g = l.wheels = grade(q, l.wheels, [0.007, 0.03]); if (g < 2) { S.wheel[g].put(l.id, 0, l.held[0]); S.wheel[g].put(l.id, 1, l.held[1]); if (!g) for (const s of l.spacers) S.spread[0].put(l.id, s); }
      const h = l.pins = grade(q, l.pins, [0.004, 0.014]); if (h < 2) { for (const w of l.pegs) { const p = l.by.get(w.piece); S.peg[h].put(p.id, this.first[p.name] + w.peg.g, w.peg.u, w.s, w.kind < 0.62 ? 0 : 1, w.tone, (w.kind * 37 % 1 - 0.5) * 0.16, (w.tone * 53 % 1 - 0.5) * 0.14); } for (const w of l.loose) S.peg[h].put(l.id, -1, 0, w.s, w.kind < 0.62 ? 0 : 1, w.tone, (w.kind * 37 % 1 - 0.5) * 0.3, (w.tone * 53 % 1 - 0.5) * 0.9); }
      for (const p of l.pieces) { const x = l.a[0] + l.e[0] * p.s, z = l.a[2] + l.e[1] * p.s, d = Math.max(0.3, Math.hypot(x - eyeAt.x, l.a[1] - 0.7 - eyeAt.y, z - eyeAt.z) - 0.7), k = p.grade = grade(d * px, p.grade, STEPS), m = this.mesh(p.name, k, all); p.slot.seen = !!m; p.slot.use = this.pose.enough(p.slot.it, d * px * 0.12); if (m) { m.put(p.id); touched.add(m); } }
    }
    for (const m of this.cloth.values()) touched.add(m); for (const m of touched) m.done();
  }
  // All that hangs near a place, at once: before a still picture or a film
  async settle(hour, day, eye) { this.update(hour, day, eye, true); }
  // With every picture before anything is drawn: the ropes, then the cloth, for the second of this picture and that of the one before
  flush() {
    if (!this.on || !this.lines.length) return; const now = frame.uTime.value, was = frame.uPrevTime.value; if (now === this.now && was === this.was && !this.fresh) return; this.now = now; this.was = was; this.fresh = false; const d = this.ropes.image.data, w = SAMPLES * 2, W = frame.uWind.value;
    for (const l of this.lines) { if (!l.show) { this.fresh = true; continue; } for (const k of [0, 1]) { const t = k ? was : now, g = Math.min(1.12, 0.5 + 0.47 * gust(l.mid.x, l.mid.z, t, W) * W.z); for (const p of l.pieces) p.slot.gust[k] = g; hangs(l, i => l.by.has(i) ? this.pose.lean(l.by.get(i).slot, t, k) : 0, d, (l.row * 4 + k * 2) * w); } } this.ropes.needsUpdate = true; this.pose.flush();
  }
  main() {} shadow() {}
}

// The yard of the film alone: its two lines between plain walls where the houses stand, so that sun and shade fall as they do there. Metres of the city, seen from YARD.
const YARD = [-273, 41.4, -77], HOUSES = [[54.9, [[-256.4, -74.6], [-266.8, -72.86], [-269.32, -88.09], [-257, -90]]], [53.5, [[-279.1, -72.97], [-296.9, -70.03], [-298.8, -81.5], [-281.01, -84.49]]], [51.1, [[-269.83, -82.74], [-277.35, -81.5], [-281, -103.5], [-273.5, -104.7]]], [49.4, [[-280.85, -67.69], [-281.6, -72.24], [-294.43, -70.12], [-293.1, -62.1]]]];
export async function stage(sf, engine) {
  const y = sf.yards = new Yards(engine), file = new URLSearchParams(location.search).get('washing') || '/world/yards.bin'; if (!await y.open(file)) throw Error('no washing in ' + file);
  const local = p => [p[0] - YARD[0], p[1] - YARD[1], p[2] - YARD[2]]; y.places = FIRST.map(l => ({ ...l, a: local(l.a), b: local(l.b) })); sf.tick = () => y.update(sf.time, sf.day, engine.camera.position, true); y.update(8.65, 179, engine.camera.position, true);
  const P = [], N = [], I = []; for (const [top, ring] of HOUSES) { const h = top - YARD[1], q = ring.map(([x, z]) => [x - YARD[0], z - YARD[2]]), n = q.length; q.forEach((a, k) => { const b = q[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], o = P.length / 3; P.push(a[0], 0, a[1], b[0], 0, b[1], b[0], h, b[1], a[0], h, a[1]); for (let v = 0; v < 4; v++) N.push(m[0], 0, m[1]); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }); const o = P.length / 3; for (const a of q) { P.push(a[0], h, a[1]); N.push(0, 1, 0); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I); const m = gMaterial({ name: 'yard-walls', side: THREE.DoubleSide, vert: 'in vec3 position, normal; void main() { emit(position, position, normal); }', frag: 'void main() { vec3 N = normalize(vN); if (dot(N, vWorld - uCam) > 0.0) N = -N; writeG(vec3(0.44, 0.42, 0.37) * (0.9 + 0.2 * fbm(vWorld.xz * 0.8 + vWorld.y * 0.6)), N, 0.9, 0.0, 0.0, 0.0, 1.0); }' });
  for (const [scene, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o); }
  { /* the top rails of the fire escape, so that the wheels hang from something */ const rail = (y) => { const a = local([-278.64, y, -76.03]), b = local([-279.13, y, -78.98]), d = new THREE.Vector3(b[0] - a[0], 0, b[2] - a[2]), g = new THREE.CylinderGeometry(RAIL, RAIL, d.length(), 8).rotateX(Math.PI / 2).rotateY(Math.atan2(d.x, d.z)).translate((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2); for (const [scene, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o); } }; rail(51.20); rail(48.18); }
  const at = (p, look, fov = 45.7) => { const a = local(p), b = local(look); return { at: [a[0], a[2]], y: a[1], look: b, fov }; }; sf.views = { over: at([-262.5, 56.5, -81.4], [-281.41, 47.2, -70.45]), film: at([-266.5, 55, -79.7], [-281.41, 47.2, -70.45]), past: at([-269.4, 54, -78.5], [-281.41, 47.2, -70.45]), near: at([-272.4, 51.9, -76.2], [-279.5, 48.6, -77.9]), side: at([-273, 49.6, -71.5], [-273, 49.2, -78], 60), back: at([-274, 52, -84], [-272.8, 49.6, -78], 55), pegs: at([-270.6, 51.35, -77.6], [-271.7, 50.6, -78.35], 40) };
}

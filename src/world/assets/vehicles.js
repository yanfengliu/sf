// Everything on the streets that is larger or smaller than a car: Muni's buses and railcars, coaches of the neighbours, trucks, cycles.
//
//   FACTS[name]                         plain numbers, known without building anything: vehicles/facts.js
//   await prepareVehicles(['bus40'])    once for each name; the helpers build them (../models.js, job `vehicle`)
//   (await headsigns()).of('muni 30 1')  → what goes into tint[0] of a vehicle with `sign`: its line and direction (../headsigns.js)
//   vehicleParts('bus60', { lod })      → { ...facts, lod, sections: [{ body, glass, tris }], wheel, leaves, pole }     geometry for `mover` and `LodSet` with assetMaterial
//
// lod 0 up to 25 m with everything inside, 1 up to 90 m, 2 up to 300 m, 3 beyond. LEVELS has the distances.
// Every section is a body of its own with its front towards -z, +x on its right and y = 0 on the road or on top of the rails. z = 0 is the middle between its two guides: the places that stay on the line of the lane or track
// (axles, bogies, the joint of a bus). So a section stands right when both guides lie on that line: place() does it.
import * as THREE from 'three';
import { mover, assetMaterial } from '../assets.js';
import { rects } from '../decals.js';
import { work } from '../load.js';
import { whole } from '../flat.js';
import { headsigns } from '../headsigns.js';
import { FACTS } from './vehicles/facts.js';
export { FACTS };
export const LEVELS = [25, 90, 300, 2600];

const made = new Map(), asked = new Map(), one = m => m ? { body: whole(m.solid), glass: m.glass ? whole(m.glass) : undefined, tris: m.tris } : null;
// lettering: a family draws its lettering in the page beforehand (vehicles/<family>.decals.js); the helpers only get the rectangles.
const LETTERING = import.meta.glob('./vehicles/*.decals.js');
export function prepareVehicles(names) {
  return Promise.all(names.map(name => { if (!FACTS[name]) throw new Error(`no vehicle called ${name}: ${Object.keys(FACTS).join(', ')}`); if (!asked.has(name)) asked.set(name, (async () => { if (FACTS[name].sign) await headsigns(); const d = LETTERING[`./vehicles/${FACTS[name].family}.decals.js`]; if (d) (await d()).draw(name); const r = await work('vehicle', { name, rects: rects(/^veh-/) }); made.set(name, r.map(l => ({ sections: l.sections.map(one), wheel: one(l.wheel), leaves: l.leaves.map(one), pole: one(l.pole), fold: one(l.fold) }))); })()); return asked.get(name); }));
}
export function vehicleParts(name, { lod = 0 } = {}) { const m = made.get(name); if (!m) throw new Error(`await prepareVehicles(['${name}']) first`); return { ...FACTS[name], name, lod, ...m[Math.min(lod, m.length - 1)] }; }

const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
// Matrix of a section whose guides stand at a (the front one) and b, both [x, y, z] on the ground.
export function place(a, b, out = new THREE.Matrix4()) { _z.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); _x.crossVectors(UP, _z).normalize(); _y.crossVectors(_z, _x); return out.makeBasis(_x, _y, _z).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); }
// Matrices of all sections with the first guide at `s` metres along a line; at(s) → [x, y, z]. Sections follow one another: the front guide of each one hangs on the joint behind the one ahead, or shares its bogie.
export function string(name, at, s) {
  const out = []; let joint = null; for (const q of FACTS[name].sections) {
    const l = q.guides[1] - q.guides[0], f = s - (q.gap ?? 0), b = at(f - l); let a = at(f), e = b; if (joint && !q.gap) { const k = l / Math.hypot(b[0] - joint[0], b[1] - joint[1], b[2] - joint[2]); a = joint; e = a.map((v, i) => v + (b[i] - v) * k); } // a joint behind the last axle swings out with the section ahead: the front guide hangs there and not on the line
    out.push(place(a, e)); s = f - l - (q.behind ?? 0); joint = q.behind ? _x.set(0, 0, q.guides[1] + q.behind).applyMatrix4(out.at(-1)).toArray() : null;
  } return out;
}

// Matrix of one pleat of the bellows (`fold`, z = 0 in its middle) at t = 0 … 1 between two sections that stand at M and N; f: facts.fold. The pleats lie on the smooth curve that leaves the wall of the first section (`from`) and meets that of the second (`to`) square.
export function pleatAt(M, N, f, t, out = new THREE.Matrix4()) {
  const a = M.elements, b = N.elements, A = i => a[12 + i] + a[8 + i] * f.from, B = i => b[12 + i] + b[8 + i] * f.to, L = Math.hypot(B(0) - A(0), B(1) - A(1), B(2) - A(2)), s = t * t, c = s * t;
  const at = i => (2 * c - 3 * s + 1) * A(i) + (c - 2 * s + t) * L * a[8 + i] + (3 * s - 2 * c) * B(i) + (c - s) * L * b[8 + i], to = i => 6 * (s - t) * (A(i) - B(i)) + (3 * s - 4 * t + 1) * L * a[8 + i] + (3 * s - 2 * t) * L * b[8 + i];
  _z.set(to(0), to(1), to(2)).normalize(); _x.crossVectors(UP, _z).normalize(); _y.crossVectors(_z, _x); return out.makeBasis(_x, _y, _z).setPosition(at(0), at(1), at(2));
}

// ---------------------------------------------------------------- review stage: /stage.html?asset=vehicles&only=bus40,bus60&still=1
// Each sign shows another line. Views: <name> from the front, <name>Rear, Side, Left, Top, In (from the front door to the back), Out (from the last seat forward), Close, Low, 40 and 150 (metres away). sf.bench(1) shows everything at level 1. sf.open(1) opens the doors. sf.sign(n) sets the destination.
export async function stage(sf, engine) {
  const Q = new URLSearchParams(location.search), names = (Q.get('only') ?? Object.keys(FACTS).join(',')).split(','), t0 = performance.now(); await prepareVehicles(names); console.log(`[sf] ${names.length} vehicles in ${Math.round(performance.now() - t0)} ms`);
  const V = sf.views = {}, lots = names.map((name, i) => ({ name, x: i * 14, F: FACTS[name] })); let level = 0, open = 0, sign = 41, shown = [];
  // Each stands in a lane of its own, front towards -z. The last section of a jointed one stands in a bend, so that the joint shows.
  const draw = () => {
    shown.forEach(o => { o.visible = false; }); shown = []; for (const { name, x, F } of lots) {
      const P = vehicleParts(name, { lod: level }), bend = F.sections.length > 1 ? 26 : 1e9, at = s => s > -1 || bend > 1e8 ? [x, 0, -s] : [x + bend - bend * Math.cos((-s - 1) / bend), 0, 1 + bend * Math.sin((-s - 1) / bend)], M = string(name, at, -F.sections[0].guides[0]);
      P.sections.forEach((g, k) => { const o = mover(engine, g.body, { glass: g.glass, tint: F.sign ? [sign + lots.findIndex(q => q.name === name) * 9, 0, 0] : F.paint?.[0] ?? [1, 1, 1] }); o.setMatrix(M[k], 0); shown.push(o); }); if (P.wheel) for (const [k, q] of F.sections.entries()) for (const w of q.wheels ?? []) { const o = mover(engine, P.wheel.body, { tint: [1, 1, 1] }), m = new THREE.Matrix4().makeRotationY(w.side < 0 ? Math.PI : 0).setPosition(w.x, w.y, w.z); o.setMatrix(new THREE.Matrix4().multiplyMatrices(M[k], m), 0); shown.push(o); }
      for (const d of F.doors ?? []) for (const l of d.leaves ?? []) { const g = P.leaves[l.leaf]; if (!g) continue; const v = l.shut.map((a, i) => a + (l.open[i] - a) * open), o = mover(engine, g.body, { glass: g.glass, tint: F.sign ? [1, 1, 1] : F.paint?.[0] ?? [1, 1, 1] }); o.setMatrix(new THREE.Matrix4().multiplyMatrices(M[d.section], new THREE.Matrix4().makeRotationY(v[3]).setPosition(v[0], v[1], v[2])), 0); shown.push(o); }
      if (P.pole) for (const p of F.poles ?? []) { const o = mover(engine, P.pole.body, { tint: [1, 1, 1] }); o.setMatrix(new THREE.Matrix4().multiplyMatrices(M[p.section], new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p.pitch, p.yaw ?? 0, 0, 'YXZ')).setPosition(...p.at)), 0); shown.push(o); }
      if (P.fold && F.fold) for (let i = 0; i < F.fold.n; i++) { const o = mover(engine, P.fold.body, { glass: P.fold.glass, tint: [1, 1, 1] }); o.setMatrix(pleatAt(M[0], M[1], F.fold, (i + 0.5) / F.fold.n), 0); shown.push(o); }
    }
  };
  for (const { name, x, F } of lots) {
    const [a, b] = [F.sections[0].ends[0], F.sections[0].ends[1]], h = F.height, L = b - a, m = (a + b) / 2, k = Math.max(0.35, L / 12);
    V[name] = { at: [x + 5.6 * k, a - 5.5 * k], h: 1.65, look: [x, h * 0.45, a + L * 0.28], fov: 50 }; V[name + 'Rear'] = { at: [x - 5.8 * k, b + 6 * k], h: 1.65, look: [x, h * 0.45, b - L * 0.28], fov: 50 }; V[name + 'Side'] = { at: [x + 40, m], h: 1.5, look: [x, h / 2, m], fov: 1.25 * Math.atan(Math.max(L * 0.32, h * 0.62) / 40) * 114.6 }; V[name + 'Left'] = { at: [x - 40, m], h: 1.5, look: [x, h / 2, m], fov: 1.25 * Math.atan(Math.max(L * 0.32, h * 0.62) / 40) * 114.6 };
    V[name + 'Top'] = { at: [x + 5, a - 6 * k], h: 9 * k, look: [x, h * 0.6, m], fov: 55 }; V[name + 'In'] = { at: [x + 0.1, a + 2.2], h: 1.95, look: [x, 1.35, b], fov: 72 }; V[name + 'Out'] = { at: [x, b - 1.2], h: 2.0, look: [x, 1.35, a], fov: 72 }; V[name + 'Close'] = { at: [x + 2.9, a + 0.4], h: 1.65, look: [x + 0.9, 1.5, a + 1.6], fov: 60 }; V[name + 'Low'] = { at: [x + 3.4, a - 2.4], h: 0.5, look: [x, 0.9, a + 1.2], fov: 50 };
    V[name + '40'] = { at: [x + 14, a - 38], h: 1.65, look: [x, h / 2, m], fov: 22 }; V[name + '150'] = { at: [x + 40, a - 145], h: 6, look: [x, h / 2, m], fov: 7 };
  }
  draw(); sf.bench = l => { level = l; draw(); return lots.map(q => { const P = vehicleParts(q.name, { lod: l }); return `${q.name} ${P.sections.map(s => s.tris).join('+')} wheel ${P.wheel?.tris ?? 0} leaves ${P.leaves.map(l => l.tris).join('/')}`; }).join('  '); }; sf.open = v => { open = v; draw(); }; sf.sign = n => { sign = n; draw(); }; console.log('[sf] triangles', [0, 1, 2, 3].map(l => lots.map(q => vehicleParts(q.name, { lod: l }).sections.reduce((n, s) => n + s.tris, 0)).join(' ')).join(' | '));
}
void assetMaterial;

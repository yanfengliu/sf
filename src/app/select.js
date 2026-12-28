import * as THREE from 'three';
import { Pass, rt } from '../engine/common.js';
import { frame } from '../engine/materials.js';
import { VIEW, GBUF } from '../engine/renderer.js';
// The city's lists shorten the kind of street to two letters.
const KINDS = { St: 'Street', Av: 'Avenue', Wy: 'Way', Dr: 'Drive', Ct: 'Court', Pl: 'Place', Te: 'Terrace', Bl: 'Boulevard', Ln: 'Lane', Al: 'Alley', Cr: 'Circle', Rd: 'Road', Pz: 'Plaza', Pk: 'Park', Rw: 'Row', Hw: 'Highway', Wk: 'Walk', Hl: 'Hill' };
export const spoken = n => n && n.replace(/ ([A-Z][a-z])$/, (a, k) => KINDS[k] ? ' ' + KINDS[k] : a);

// Left click picks whatever stands under the cursor: it gets an outline and a small label.
// Each kind of thing registers find(point, ray) and returns { title, text, top: [x, y, z], ring?: { p: [[x, z]], grow: [metres per edge] }, round?: [x, z, r], tree?: [crown height, half crown height, trunk radius], leafy?, y0, y1, slope?: [rise per metre along x, along z, x, z] }. With a slope, y0 holds at that x, z and the floor of the volume tilts with the ground; `tilt` tilts its top as well.
// The outline comes from the depth buffer: every visible pixel lying inside the thing's volume belongs to it, so leaves, bays and railings are traced exactly.
const EDGES = 256, _v = new THREE.Vector3();
// Small things and whoever moves. A leaf before or behind one of them is not part of it, except on these two, which carry plants of their own.
const GREEN = /^(Planter|Parklet)$/, bare = it => (it.near ?? 1) <= 0.3 && !GREEN.test(it.title) && !it.through; // through: a doorway, whatever one sees in it
export class Selection {
  constructor(sf, engine, card) {
    Object.assign(this, { sf, e: engine, card, kinds: [], item: null }); this.ringTex = new THREE.DataTexture(new Float32Array(EDGES * 4), EDGES, 1, THREE.RGBAFormat, THREE.FloatType);
    this.u = { ...engine.view, ...engine.g, uTree: { value: new THREE.Vector4() }, uSlope: { value: new THREE.Vector4() }, uTilt: { value: 0 }, uHard: { value: 0 }, tRing: { value: this.ringTex }, uN: { value: 0 }, uY: { value: new THREE.Vector2() }, uRound: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector4() }, uOther: { value: [0, 1, 2].map(() => new THREE.Vector3()) } };
    this.mask = new Pass(VIEW + GBUF + /* glsl */`
      in vec2 vUv; out vec4 o; uniform sampler2D tRing; uniform int uN; uniform vec2 uY; uniform vec3 uRound; uniform vec4 uBox, uTree, uSlope; uniform float uTilt, uHard; uniform vec3 uOther[3]; // uOther: people close beside the chosen one, whose arms are their own; uTree: middle and half height of the crown, trunk radius; w: 1 leaves only
      void main() {
        o = vec4(0.0); float d = textureLod(tDepth, vUv, 0.0).r; if (d <= 0.0) return; vec3 p = uCam + rayAt(vUv) * linZ(d);
        float up = dot(uSlope.xy, p.xz - uSlope.zw); if (p.y < uY.x + up || p.y > uY.y + up * uTilt || p.x < uBox.x || p.z < uBox.y || p.x > uBox.z || p.z > uBox.w) return;
        float kind = gA(gAt(vUv)).a; bool green = kind > 0.5 && kind < 1.5, leaf = uTree.w > 0.5 && green; if (uHard > 0.5 && green) return; // a tree in front of a house is not part of it
        if (uN == 0) { float r = length(p.xz - uRound.xy); if (uTree.y > 0.0) { vec2 e = vec2(r / uRound.z, (p.y - uTree.x) / uTree.y); o = vec4((dot(e, e) < 1.15 && (leaf || r < 0.45 * uRound.z)) || (r < uTree.z && p.y < uTree.x) ? 1.0 : 0.0); } else { bool own = r < uRound.z; for (int i = 0; i < 3; i++) if (uOther[i].z > 0.5 && distance(p.xz, uOther[i].xy) < r) own = false; o = vec4(own ? 1.0 : 0.0); } return; }
        if (uTree.w > 0.5 && !leaf) return;
        bool ins = false, rim = false, cut = false;
        for (int i = 0; i < uN; i++) {
          vec4 a = texelFetch(tRing, ivec2(i, 0), 0), b = texelFetch(tRing, ivec2(i + 1 == uN ? 0 : i + 1, 0), 0); vec2 e = b.xy - a.xy, q = p.xz - a.xy;
          if ((a.y > p.z) != (b.y > p.z) && p.x < e.x * q.y / e.y + a.x) ins = !ins;
          float L = max(length(e), 1e-4), s = dot(q, e) / L, h = (q.x * e.y - q.y * e.x) / L, m = min(0.35, max(a.z, 0.0));
          if (s > -m && s < L + m) { if (a.z > 0.0 && h > -0.05 && h < a.z) rim = true; if (a.z < 0.0 && h > a.z) cut = true; }
        }
        o = vec4((ins && !cut) || rim ? 1.0 : 0.0);
      }`, this.u, { name: 'pick mask' });
    this.edge = new Pass(VIEW + GBUF + /* glsl */`
      in vec2 vUv; out vec4 o; uniform sampler2D tMask, tExp; uniform vec2 uPx; uniform float uEV, uFade, uHard;
      void main() {
        // A light line hugging the thing, with a thin dark one outside it, so it reads against sunlit walls as well as in shade.
        float c = textureLod(tMask, vUv, 0.0).r, m = 0.0, f = 0.0, z = linZ(textureLod(tDepth, vUv, 0.0).r); // what stands in front of the chosen thing keeps its own edge clean
        float kind = gA(gAt(vUv)).a; bool leaf = uHard > 0.5 && kind > 0.5 && kind < 1.5; // and so do leaves that touch a house
        if (c < 0.5) for (int i = 0; i < 24; i++) { bool far = i > 11; float a = float(i) * 0.5236 + (far ? 0.26 : 0.0); vec2 q = vUv + vec2(cos(a), sin(a)) * uPx * (far ? 1.75 : i % 2 == 0 ? 1.0 : 0.55); float k = textureLod(tMask, q, 0.0).r; if (k < 0.01) continue; float zq = linZ(textureLod(tDepth, q, 0.0).r); if (leaf ? z < zq + 1.5 : z < zq * 0.985 - 0.12) continue; if (far) f = max(f, k); else m = max(m, k); }
        float ev = uEV + clamp(-1.75 - texelFetch(tExp, ivec2(0), 0).r, -5.0, 9.0), L = exp2(-ev);
        o = c > 0.5 ? vec4(vec3(1.0, 0.72, 0.26) * 1.5 * L, 0.055 * uFade) : m > 0.01 ? vec4(vec3(1.0, 0.70, 0.20) * 2.6 * L, m * uFade) : vec4(vec3(0.05, 0.035, 0.02) * L, f * 0.55 * uFade);
      }`, { ...engine.view, ...engine.g, uHard: this.u.uHard, tMask: { value: null }, tExp: { value: null }, uPx: { value: new THREE.Vector2() }, uEV: engine.exposure.uEV, uFade: { value: 0 } }, { name: 'pick outline', blending: THREE.NormalBlending });
    engine.overlays.push(target => this.draw(target)); addEventListener('keydown', ev => { if (ev.code === 'Escape' && !ev.repeat) this.clear(); }); card.querySelector('button')?.addEventListener('click', () => { const go = this.item && this.way(this.item); this.clear(); go?.(); });
  }
  add(find) { this.kinds.push(find); return this; }
  async click(x, y) {
    const quick = this.movingAt(x, y); let D; for (let i = 0; i < 150 /* the city may still be arriving, and a click is never lost */ && !(D = await this.e.pickAround(x / innerWidth, 1 - y / innerHeight, 3.5 * devicePixelRatio)); i++) await new Promise(r => setTimeout(r, 4)); if (!D) return;
    const cam = this.e.camera, find = ([d, dx, dy, leaf]) => { if (!d) return null; const ray = _v.set((x + dx) / innerWidth * 2 - 1, 1 - (y + dy) / innerHeight * 2, 0.5).unproject(cam).sub(cam.position).normalize().clone(), p = cam.position.clone().addScaledVector(ray, d); let best = null; for (const f of this.kinds) { const it = f(p, ray, d); if (it && !(leaf && bare(it)) && (!best || (it.near ?? 1) < (best.near ?? 1))) best = it; } return best; };
    let best = find(D[0]); if ((best?.near ?? 1) > 0.3) for (const s of D.slice(1)) { const it = find(s); if (it && (!best || (it.near ?? 1) <= 0.3)) { best = it; if ((it.near ?? 1) <= 0.3) break; } } // a person, sign or lamp a few pixels off beats the wall behind it, and anything at all beats nothing: edges are thin and leaves move
    if (quick && (!D[0][0] || D[0][0] > quick.d - 0.9)) best = quick.item() ?? best; // the depth comes a few frames after the click, and they do not wait for it
    this.set(best);
  }
  // Whoever walks or drives under this spot of the picture right now: { d: metres away, item() }.
  movingAt(x, y) {
    const cam = this.e.camera, o = cam.position, r = new THREE.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(cam).sub(o).normalize(), px = 2 * Math.tan(cam.fov * Math.PI / 360) / innerHeight /* width of a pixel one metre away */, R = this.sf.dress?.people?.residents, F = R?.F, C = this.sf.dress?.traffic?.roll; let best = null, low = 400;
    if (F) for (let s = 0; s < F.top; s++) { if (!F.on[s] || F.a1[s] < F.clock || !F.many[s]) continue; const X = F.x[s] - o.x, Z = F.z[s] - o.z, l = r.x * r.x + r.z * r.z, t = (X * r.x + Z * r.z) / (l || 1e-9); if (!(t > 0.4) || t > low) continue; const wide = Math.max(0.27, 5 * px * t), side = Math.hypot(X - r.x * t, Z - r.z * t), up = o.y + r.y * t - F.y[s]; if (side < wide && up > -0.1 - 3 * px * t && up < 1.8 + 3 * px * t) { low = t; best = { d: t, item: () => R.find({ x: F.x[s], y: F.y[s] + 1, z: F.z[s] }) }; } }
    if (C?.live) for (const s of C.live) { if (!C.item[s] || C.item[s].x === undefined) continue; const q = s * 12, M = C.M, m = C.models[C.kind[s]], dx = o.x - M[q + 3], dy = o.y - M[q + 7], dz = o.z - M[q + 11], a = k => dx * M[q + k] + dy * M[q + 4 + k] + dz * M[q + 8 + k], b = k => r.x * M[q + k] + r.y * M[q + 4 + k] + r.z * M[q + 8 + k]; let t0 = 0.4, t1 = low; const far = Math.hypot(dx, dy, dz) * px * 3; for (const [k, lo, hi] of [[0, -m.W / 2 - far, m.W / 2 + far], [1, -0.1, m.H + far], [2, -m.L / 2 - far, m.L / 2 + far]]) { const p = a(k), v = b(k) || 1e-9, u = (lo - p) / v, w = (hi - p) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } if (t0 < t1) { low = t0; best = { d: t0, item: () => C.find({ x: M[q + 3], y: M[q + 7] + 0.7, z: M[q + 11] }) }; } }
    return best;
  }
  clear() { this.mark(null); this.sf.panel?.close(); }
  // What the user clicked on. People and whatever drives also open the panel at the side (panel.js); while the camera goes along with one of them, a click on a house or a tree only names it.
  set(it) {
    if (it && this.item && it.title === this.item.title && it.top[0] === this.item.top[0]) it = null; /* a second click lets go */ const P = this.sf.panel, about = P?.about(it); if (P?.open && !about && this.sf.controls?.follow.on) { if (it) this.mark(it); else P.mark(); return; } this.mark(it); P?.show(about ? it : null);
  }
  // Outline and label, nothing else.
  mark(it) {
    this.item = it; this.card.classList.toggle('on', !!it); if (!it) return; this.fade = 0; this.card.classList.toggle('slim', !!this.sf.panel?.about(it)); this.card.children[0].textContent = it.title; this.card.children[1].textContent = it.text || ''; const go = this.way(it); this.card.classList.toggle('open', !!go); this.card.children[2].textContent = go && go === this.leave ? 'Go outside' : 'Go inside'; this.size = [this.card.offsetWidth, this.card.offsetHeight]; this.shape(it);
  }
  // Is there a way in: through the door somebody clicked on, or into a house that has rooms (world/interiors)? -> what the button does, or null
  way(it) {
    if (it.visit) {
      const exit = this.sf.exit, { visit } = it;
      if (!exit) return null;
      return exit.visit() === visit ? this.leave : () => exit.enter(visit);
    }
    if (it.enter || it.shut) return it.enter ?? null; const w = this.sf.inside?.walker, r = it.record; if (!w || !r) return null; const i = this.numberOf(r), [x, , z] = it.top; if (i < 0) return null; if (this.sf.exit?.h?.i === i) return this.leave; /* the house one is in */ const ways = [{ home: 0 }, { work: [x, z] }]; if (!r.un && !/RES/.test(r.use ?? '')) ways.reverse();
    return async () => { const n = w.calls ?? 0; for (const [k, u] of ways.entries()) { if (await w.home(i, u)) return; if (w.calls !== n + k + 1) return; /* somebody clicked elsewhere meanwhile */ } if (!this.item) this.mark({ ...it, text: 'No way in from the street', shut: true }); };
  }
  leave = () => this.sf.exit.leave();
  // The number a house has among those with rooms (world/interiors/stock.js).
  numberOf(r) { return r.town === undefined ? this.sf.homes.recs.indexOf(r) : this.sf.inside.stock.first + r.town /* the rest of the city */; }
  shape(it) {
    const u = this.u; u.uY.value.set(it.y0, it.y1); u.uSlope.value.set(...(it.slope ?? [0, 0, 0, 0])); u.uTilt.value = it.tilt ? 1 : 0; u.uHard.value = it.record || it.car || it.bus || it.parked || bare(it) ? 1 : 0; this.apart(it); if (it.tree) u.uTree.value.set(...it.tree, 1); else u.uTree.value.set(0, 0, 0, it.leafy ? 1 : 0); const B = [1e9, 1e9, -1e9, -1e9]; if (it.ring) { const { p, grow } = it.ring, a = this.ringTex.image.data; p.slice(0, EDGES).forEach((q, i) => { a.set([q[0], q[1], grow[i], 0], i * 4); B[0] = Math.min(B[0], q[0] - 1.5); B[1] = Math.min(B[1], q[1] - 1.5); B[2] = Math.max(B[2], q[0] + 1.5); B[3] = Math.max(B[3], q[1] + 1.5); }); u.uN.value = Math.min(EDGES, p.length); this.ringTex.needsUpdate = true; }
    else { const [x, z, r] = it.round; u.uN.value = 0; u.uRound.value.set(x, z, r); B[0] = x - r; B[1] = z - r; B[2] = x + r; B[3] = z + r; } u.uBox.value.set(...B);
  }
  // Who stands so close to the chosen person that the outline has to tell them apart.
  apart(it) { const O = this.u.uOther.value; for (const o of O) o.z = 0; const F = it.slot === undefined ? null : this.sf.dress?.people?.residents?.F; if (!F) return; let n = 0; for (let s = 0; s < F.top && n < 3; s++) if (s !== it.slot && F.on[s] && F.many[s] && Math.abs(F.x[s] - it.round[0]) < 1 && Math.abs(F.z[s] - it.round[1]) < 1 && Math.abs(F.y[s] - it.y0) < 1.2) O[n++].set(F.x[s], F.z[s], 1); }
  // Called every frame, before the picture.
  update(dt) {
    const it = this.item; if (!it) return; this.fade = Math.min(1, this.fade + dt / 0.16); this.edge.uniforms.uFade.value = this.fade; if (it.follow && it.follow(it) === false) this.mark(null);
  }
  // Once cars and people stand where this picture shows them: the outline and the label go exactly there.
  place(it) {
    if (it.follow) { if (it.follow(it) === false) { this.mark(null); return; } this.shape(it); }
    // The overlay sees a camera shifted by a fraction of a pixel for
    // antialiasing. Anchor the clickable label to the unshifted view.
    const v = _v.set(...(it.pin ?? it.top)).applyMatrix4(frame.uCurVP.value), [w, h] = this.size, ahead = v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.6 && Math.abs(v.y) < 2.5; this.card.classList.toggle('on', ahead); if (!ahead) return;
    const x = THREE.MathUtils.clamp((v.x + 1) / 2 * innerWidth - w / 2, 12, innerWidth - w - 12), y = THREE.MathUtils.clamp((1 - v.y) / 2 * innerHeight - h - 14, 12, innerHeight - h - 12); this.card.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
  }
  draw(target) {
    if (this.item) this.place(this.item); if (!this.item) return; const { r, w, h } = this.e; if (!this.tex || this.tex.width !== w || this.tex.height !== h) { this.tex?.dispose(); this.tex = rt(w, h, { type: THREE.UnsignedByteType, format: THREE.RedFormat }); }
    this.mask.render(r, this.tex); const u = this.edge.uniforms, k = 2.4 * h / innerHeight; u.tMask.value = this.tex.texture; u.tExp.value = this.e.exp[this.e.eye ?? 0].texture; u.uPx.value.set(k / w, k / h); this.edge.render(r, target);
  }
}

// ---- buildings
const TITLE = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\b(\d+)(St|Nd|Rd|Th)\b/g, (_, n, e) => n + e.toLowerCase());
const plural = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`;
export function buildingFinder(sf) {
  const names = new Map(); for (const s of sf.info.streets) if (s.name) { const k = s.name.toUpperCase().replace(/ (STREET|AVENUE|TERRACE|PLACE|COURT|LANE|ALLEY|WAY|DRIVE|ROAD|PATH|STEPS|BOULEVARD)$/, ''); if (!names.has(k) || /Street$/.test(s.name)) names.set(k, s.name); }
  const byId = new Map(sf.houses.map(r => [r.id, r])), recOf = o => o.town === undefined ? byId.get(o.id) : o.gone ? null : o.rec ??= Object.assign(sf.town.record(o.town), { town: o.town }), street = s => names.get(s) || TITLE(s) + ' Street';
  const kind = r => { const n = r.un || 0; if (n > 1) return `${n > 5 ? 'Apartments' : 'Flats'}, ${n} homes`; return { SRES: 'House', MRES: 'Flats', COMH: 'Hotel', COMO: 'Offices', COMR: 'Shops', COMM: 'Commercial building', IND: 'Workshop', MISC: 'Building' }[r.use] || 'Building'; };
  // The outline and label of one house.
  const item = r => {
    const c = Math.cos(r.a), s = Math.sin(r.a), W = ([u, v]) => [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c], ring = r.ring.map(W), n = ring.length, top = r.y + r.h; let cx = 0, cz = 0; for (const q of ring) { cx += q[0] / n; cz += q[1] / n; }
    // The detailed blocks have a separate house number. In the town
    // table it can be the first word of a label. Keep numbered streets.
    const name = r.name?.replace(/^\s*\d+[a-z]?(?:[-–]\d+[a-z]?)?(?:\s+1\/2)?(?:\s+|$)/i, '');
    const what = kind(r), title = spoken(name) || (r.st ? street(r.st) : what), text = [title === what ? '' : what, [r.year ? `Built ${r.year}` : '', r.fl > 1 ? plural(r.fl, 'floor') : '', !r.year && r.fl < 2 ? `${Math.round(r.h)} m tall` : ''].filter(Boolean).join(' · ')].filter(Boolean).join('\n');
    return { title, text, what, top: [cx, top + 1.5, cz], y0: r.y - 1, y1: top + 6, near: 0.5, record: r, ring: { p: ring, grow: r.e.map(e => e.k === 'p' ? (e.nb > r.h ? -0.05 : 0.05) : e.k === 'a' ? 0.15 : 0.95) } };
  };
  sf.select.house = o => { const r = o && recOf(o); return r ? item(r) : null; }; // o: an outline of sf.solids
  return (p, ray) => {
    let r = null, near = 1; for (const [k, dy] of [[0.12, 0], [0, 0], [-0.4, 0]]) { const x = p.x + ray.x * k, z = p.z + ray.z * k, o = sf.solids.inside(x, z); if (o && p.y < o.top + 6 && recOf(o) && p.y > recOf(o).y + dy - 2) { r = recOf(o); break; } }
    if (!r) for (const o of sf.solids.near(p.x, p.z)) { const rec = recOf(o); if (!rec) continue; const c = Math.cos(rec.a), s = Math.sin(rec.a), X = p.x - rec.o[0], Z = p.z - rec.o[1], u = X * c - Z * s, v = X * s + Z * c, g = groundIn(rec, u, v); if (p.y < rec.y + g + 0.4 || p.y > o.top + 6) continue; for (let i = 0; i < rec.ring.length; i++) { const a = rec.ring[i], b = rec.ring[(i + 1) % rec.ring.length], ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez) || 1, t = ((u - a[0]) * ex + (v - a[1]) * ez) / L, d = ((u - a[0]) * ez - (v - a[1]) * ex) / L, m = rec.e[i].k === 'p' ? 0 : rec.e[i].k === 'a' ? 0.2 : 1.2; if (t > -0.3 && t < L + 0.3 && d >= 0 && d < Math.min(m, near)) { near = d; r = rec; } } }
    return r && !(sf.exit?.h && sf.select.numberOf(r) === sf.exit.h.i) /* whoever is inside has no use for the outline of the whole house */ ? item(r) : null;
  };
}
const groundIn = (r, u, v) => { let w = 0, h = 0; r.ring.forEach((q, i) => { const k = 1 / (0.05 + (q[0] - u) ** 2 + (q[1] - v) ** 2); w += k; h += r.g[i] * k; }); return h / w; };

// Draws what a lens sees of hands from very near: worn leather gloves (p.gloves), and bare skin with nails for whoever is within arm's length. The shape is made in a helper the first time it is wanted (hands.js, glove.js, bare.js); here it follows the body corner by corner, as deform.js has put it.
// While it is not there yet, and further away, one sees the hand of the body itself, in the colour of the gloves if there are any (draw.js).
import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';
import { compiled } from '../../../engine/common.js';
import { FILMED, lines } from './cast.js';
import { ROW } from './pose.js';
import { SIZE } from './leather.js';
import * as glove from './fine.glove.js';
import * as bare from './fine.bare.js';
export const NEAR = [1.7, 2.1]; // metres to the camera, the length of its lens counted in: up to here bare hands are the fine ones, from there on those of the body, in between one passes over into the other
const SOON = 6, KEPT = 14; // from how far away bare hands are made in good time; for how many bodies they are kept once nobody needs them any more
const AGAIN = 10000, LIMIT = 30000, REST = 60000; // what failed is asked for again after ten seconds; a still or a film waits for half a minute at most; after a minute without work the helper ends
// One helper for all. If it breaks down, or its script does not load, or it has not said a word for a minute though it has work, it is forgotten, and the next wish starts another. If that one is silent for two minutes there is no third: hands stay those of the body.
const helper = { last: 0, open: new Map(), w: null, end: 0, due: 0, mute: 0 }, gone = e => { clearTimeout(helper.end); clearTimeout(helper.due); helper.w?.terminate(); helper.w = null; const L = [...helper.open.values()]; helper.open.clear(); for (const q of L) q.no(e); }, listen = () => { clearTimeout(helper.due); if (helper.open.size) helper.due = setTimeout(() => { helper.mute++; gone(new Error('hands.worker.js: no answer')); }, REST * (1 + helper.mute)); }, dumb = () => helper.mute > 1;
const ask = (job, args) => new Promise((ok, no) => {
  if (dumb()) { no(new Error('hands.worker.js: two helpers never answered')); return; }
  if (!helper.w) { const w = helper.w = new Worker(new URL('./hands.worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: { id, out, error } }) => { const q = helper.open.get(id); helper.open.delete(id); helper.mute = 0; listen(); if (!helper.open.size) { clearTimeout(helper.end); helper.end = setTimeout(gone, REST); } if (error) q?.no(new Error(error)); else q?.ok(out); }; w.onerror = e => { if (helper.w === w) gone(new Error('hands.worker.js: ' + (e.message || 'it did not load'))); }; }
  clearTimeout(helper.end); helper.open.set(++helper.last, { ok, no }); helper.w.postMessage({ id: helper.last, job, args }); if (helper.open.size === 1) listen();
}), soon = (p, ms = LIMIT) => { let t; return Promise.race([p, new Promise(r => { t = setTimeout(r, ms); })]).finally(() => clearTimeout(t)); };
const u = v => ({ value: v }), NOTHING = new THREE.BufferGeometry();

// One way of drawing hands. sets: what has been made for each body; pool: for each close slot a mesh for the picture and one for the shadows.
class Hands {
  constructor(draw, o) { Object.assign(this, { draw, engine: draw.engine, sets: new Map(), pool: [], tiles: null, state: 0, lost: 0 }, o); } // state: 0 not asked for yet, 1 on the way, 2 there, 3 failed (lost: when)
  get busy() { for (const s of this.sets.values()) if (!s.geo && !s.failed) return true; return false; }
  // Is there anything to ask for? What failed counts again after a while.
  wants(k) { const s = this.sets.get(k), now = performance.now(); return !dumb() && (!this.state || this.state === 3 && now - this.lost > AGAIN || !s || !!s.failed && now - s.failed > AGAIN); }
  forget() { if (this.state === 3 && this.lost < Infinity) this.state = 0; for (const s of this.sets.values()) if (s.failed) this.sets.delete(s.k); }
  set(v) {
    if (dumb() && this.sets.get(v.k)?.failed) return this.sets.get(v.k); const now = performance.now(); if (!this.state || this.state === 3 && now - this.lost > AGAIN) this.start(); let s = this.sets.get(v.k); if (!s || s.failed && now - s.failed > AGAIN) { s = { k: v.k, geo: null, leaves: this.leaves, used: performance.now() }; this.sets.set(v.k, s); s.made = ask(this.job, { part: v.hands, ...this.order(v) }).then(o => { const g = s.geo = new THREE.BufferGeometry(); this.dress((n, a, size = 4, norm = false, whole = false) => { const b = new THREE.BufferAttribute(a, size, norm); if (whole) b.gpuType = THREE.IntType; g.setAttribute(n, b); }, o); g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(o.n), 1)); g.setIndex(new THREE.BufferAttribute(o.T, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const t = s.sums = new THREE.DataTexture(o.sums, 1024, o.sums.length / 4096, THREE.RGBAIntegerFormat, THREE.UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; Object.assign(s, { turn: o.turn, hands: o.hands, joint: o.joint, nail: o.nail, pads: o.pads, t0: performance.now() }); }, e => { console.error('[sf] ' + this.job, e); s.failed = performance.now(); }); } return s;
  }
  start() { this.state = 1; this.begun = ask(this.picture).then(a => { const t = this.tiles = new THREE.DataArrayTexture(a, SIZE, SIZE, 3); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; const m = this.pool[0] ??= this.make(); return compiled(this.engine.r, m.main.material, m.shadow.material); }).then(() => { this.state = 2; }, e => { console.error('[sf] ' + this.picture, e); this.state = 3; this.lost = this.tiles ? Infinity /* the shader: that will not get better */ : performance.now(); }); }
  // One pair of hands: a body for the picture and one for the shadows, with numbers of their own and the shader of all.
  make() { const S = this.draw.shared, own = { uMan: u(new THREE.Vector4()), uLit: u(new THREE.Vector4()), uBend: u(new Float32Array(30)), uOwn: u(0), uHand: u([new THREE.Matrix3(), new THREE.Matrix3()]), tSum: u(null), ...this.numbers() }, mat = gMaterial({ name: this.name, vert: this.vert, frag: this.frag, side: THREE.DoubleSide, uniforms: { tPos: S.tPos, tOld: S.tOld, tNrm: S.tNrm, tPose: S.tPose, uAnchor: S.uAnchor, uFrom: S.uFrom, ...this.shared(S, u(this.tiles)), ...own } }), it = { own, main: new THREE.Mesh(undefined, mat.main), shadow: new THREE.Mesh(undefined, mat.shadow) }; for (const [m, scene] of [[it.main, this.engine.opaque], [it.shadow, this.engine.casters]]) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; scene.add(m); } it.shadow.moves = true; return it; }
  begin(kind) { for (const q of this.pool) if (q) q[kind].visible = false; }
  put(kind, p, s, f, light) {
    const it = this.pool[p.slot] ??= this.make(), m = it[kind], o = it.own; m.geometry = s.geo; m.visible = true; o.tSum.value = s.sums; const M = this.draw.out, r = p.row * ROW; o.uMan.value.set(p.row, p.slot, f, Math.hypot(M[r], M[r + 1], M[r + 2])); if (kind === 'shadow') { /* knows no light */ } else if (light) { const l = light.isVector4 ? [light.x, light.y, light.z] : light; o.uLit.value.set(l[0], l[1], l[2], 1); } else o.uLit.value.set(0, 0, 0, 0); o.uHand.value[0].fromArray(s.hands, 0); o.uHand.value[1].fromArray(s.hands, 9); bends(s.turn, M, r, o.uBend.value); this.fill(o, p, s); const tone = p.fair && p.v.it.tone; /* what was packed before there were tones has none: their hands keep the colour of the picture */ o.uTone?.value.set(...(tone || [0, 0, 0]), tone ? p.fair : 0); m.material.uniformsNeedUpdate = true;
  }
  drop(s) { this.sets.delete(s.k); for (const q of this.pool) if (q) for (const m of [q.main, q.shadow]) if (m.geometry === s.geo) { m.geometry = NOTHING; q.own.tSum.value = null; } s.geo.dispose(); s.sums.dispose(); }
  // Once a second, also when nobody comes: as long as there are too many, those go that nobody near has needed for the longest time, and whatever was not needed for a minute. While the pictures of a film are taken (draw.filmed, near.js) FILMED may stay, for as long as it lasts.
  tidy(now) { if (now < (this.next ?? 0)) return; this.next = now + 1000; const film = now - (this.draw.filmed ?? -1e9) < REST, rest = film ? Infinity : REST; let over = this.sets.size - (film ? FILMED : KEPT); for (const s of [...this.sets.values()].filter(s => s.geo && now - s.used > 2000).sort((a, b) => a.used - b.used)) if (over-- > 0 || now - s.used > rest) this.drop(s); }
  near(p) { const s = this.sets.get(p.v.k); if (s) s.used = performance.now(); }
}
// How far each joint is bent beyond what it is in the hand at rest, right angles.
const A1 = [0, 0, 0], A2 = [0, 0, 0];
function bends(T, M, r, out) { const at = (b, x, y, z, o) => { const m = r + b * 12; for (let c = 0; c < 3; c++) o[c] = M[m + c * 4] * x + M[m + c * 4 + 1] * y + M[m + c * 4 + 2] * z; }, angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1)))); for (let j = 0; j < 30; j++) { const o = j * 8, a = T.subarray(o + 2, o + 5), b = T.subarray(o + 5, o + 8); at(T[o], a[0], a[1], a[2], A1); at(T[o + 1], b[0], b[1], b[2], A2); out[j] = Math.max(0, angle(A1, A2) - angle(a, b)) / (Math.PI / 2); } }

const GLOVE = { job: 'glove', picture: 'leather', name: 'folk-hands', leaves: 'glove', vert: glove.VERT, frag: glove.FRAG, order: v => ({ seed: v.k % 97 }), numbers: () => ({}), shared: (S, tiles) => ({ tHide: tiles }), dress: (put, o) => { put('aO', o.aO); put('aP', o.aP); put('aM', o.aM.map((x, q) => q % 4 === 3 ? x * 42 : x), 4, true); put('aQ', o.aQ); put('aS', o.aS); put('aW', o.aW, 4, true); }, fill: (o, p, s) => { o.uOwn.value = s.k % 7; } };
// Who has what hands: women wear their nails longer, and some paint them; the lines of a child are hardly there.
const PAINTS = [[.36, .010, .016], [.58, .20, .20], [.50, .29, .22], [.055, .006, .016]];
const kindOf = v => { const child = !!v.it?.child || /Child/.test(v.id), her = (v.it?.sex === 'f' || /Female/.test(v.id)) && !child, n = v.k * .618 % 1; return { her, lines: v.it?.hands ?? (child ? .30 : her ? .65 : 1) /* hands: guests of a film may be old or young whatever the rule says */, red: child ? 1.1 : her ? .8 : 1, paint: her && n < .5 && !v.it?.hands ? [...PAINTS[n * 8 | 0], .97] : [0, 0, 0, 0] }; };
const SKIN = draw => ({ job: 'bare', picture: 'skin', name: 'folk-skin', leaves: 'hand', vert: bare.VERT, frag: bare.frag(draw.reads.pairs, draw.reads.read), order: v => kindOf(v).her && !v.it?.hands ? { long: .0021 + .0014 * (v.k * .382 % 1), style: 1 } : {}, numbers: () => ({ uTone: u(new THREE.Vector4()), uPic: u(new THREE.Vector4()), uLook: u(new THREE.Vector4()), uPaint: u(new THREE.Vector4()), uJoint: u(new Float32Array(40)), uNail: u(new Float32Array(40)), uPads: u(new Float32Array(40)) }), shared: (S, tiles) => ({ tSkin: tiles, ...Object.fromEntries(Object.entries(S).filter(([k]) => /^(tSC|tSN|uFew|tB[CN]\d)$/.test(k))) }), dress: (put, o) => { put('aI', o.aI, 2, false, true); put('aU', o.aU, 2, true); put('aO', o.aO); put('aP', o.aP); put('aM', o.aM, 4, true); put('aE', o.aE, 4, true); put('aQ', o.aQ); },
  fill: (o, p, s) => { const q = p.pic, k = s.look ??= kindOf(p.v); o.uOwn.value = s.k * .618 % 1 * 3; o.uPic.value.set(0, q ? q.z : 0, draw.sharp(p), 0); o.uLook.value.set(s.k, k.lines, k.red, 0); o.uPaint.value.fromArray(k.paint); o.uJoint.value = s.joint; o.uNail.value = s.nail; o.uPads.value = s.pads; } });

export class Fine {
  constructor(draw) { this.draw = draw; this.glove = new Hands(draw, GLOVE); this.skin = new Hands(draw, SKIN(draw)); this.kinds = [this.glove, this.skin]; }
  // Whoever wears gloves and comes near gets them made in good time, and whoever comes nearer still gets hands: one body after the other, the nearest first.
  ahead(list) {
    const { glove, skin } = this; let next = null; for (const p of list) { if (!p.v.hands) continue; if (p.gloves) { if (p.far < 40) { glove.near(p); if (glove.wants(p.v.k)) glove.set(p.v); } } else if (p.slot >= 0 && p.far < SOON * lines(this.draw, p)) { skin.near(p); if ((!next || p.far < next.far) && skin.wants(p.v.k)) next = p; } }
    if (next && !skin.busy) skin.set(next.v);
  }
  tidy(now = performance.now()) { for (const k of this.kinds) k.tidy(now); }
  // For stills: waits until they are there, all of them at once and nothing half faded in.
  async settle(list) { for (const k of this.kinds) k.forget(); this.ahead(list); for (const p of list.filter(p => p.v.hands && !p.gloves && p.slot >= 0 && p.far < SOON * lines(this.draw, p)).sort((a, b) => a.far - b.far).slice(0, 8)) this.skin.set(p.v); const end = performance.now() + LIMIT; await soon(Promise.all(this.kinds.flatMap(k => [k.begun, ...[...k.sets.values()].map(s => s.made)])), end - performance.now()); for (const k of this.kinds) for (const s of k.sets.values()) s.t0 = -1e6; }
  // The finer hands of somebody, or null as long as there are none and wherever they would not show: then the body draws its own.
  of(p) { if (!(p.slot >= 0) || !p.v.hands || !p.gloves && !(p.far < NEAR[1] * lines(this.draw, p))) return null; const k = p.gloves ? this.glove : this.skin, s = p.gloves ? k.set(p.v) : k.sets.get(p.v.k); if (!s?.geo || k.state !== 2) return null; s.used = performance.now(); return s; }
  // How much of the pixels they have; the body's own hands have the rest.
  share(p, s) { return p.gloves ? 1 : Math.max(.001, Math.min(1, (NEAR[1] - p.far / lines(this.draw, p)) / (NEAR[1] - NEAR[0]), (performance.now() - s.t0) / 400)); }
  begin(kind) { for (const k of this.kinds) k.begin(kind); }
  put(kind, p, s, f, light = null) { (p.gloves ? this.glove : this.skin).put(kind, p, s, f, light); }
}

import * as THREE from 'three';
import { Pages, softened, stretch } from '../../../engine/batch.js';
import { compiled } from '../../../engine/common.js';
import { structure, finest } from './material.js';
import { Strand } from './lines.js';
import { styleId } from './styles.js';
import { retag } from './tags.js';
import { clock } from './clock.js';

// Landmarks that come and go: the famous buildings of every region (regions/<region>/famous.js; docs/work/landmarks.md says how they are made).
// Each exists in two versions built by helpers. The far one is made soon after the page has opened, what the first picture shows before all others, and stays. The near one is made when a visitor comes close or zooms in, and is dropped again. They dissolve into each other.
const LAYOUT = { position: [Float32Array, 3, false], normal: [Int8Array, 4, true], uv: [Float32Array, 2, false], aCol: [Uint8Array, 4, true], aTag: [Uint8Array, 4, false] };
const NEAR = 2, STAY = 0.75, MOST = 14, ASKED = 2, PORTION = 1 << 20, SEEN = 0.8; // pixels per metre from which the near version is wanted, share of that at which it goes, how many are kept, how many helpers work at a time, bytes a frame, pixels a detail must cover

// What fits into a ball of this many metres has no sunlight map of its own: the numbers for those maps are few (material.js, MAPS), and beyond 520 m, where the shade of everything ends, it is at most sixty pixels across.
export const SMALL = 10;

export class Works {
  // list: entries of famous.js with the name of their region. get: asks a helper for a version.
  constructor(ctx, list, get) {
    Object.assign(this, { ctx, e: ctx.e, get, busy: 0, open: false, late: [], only: null, bad: new Map() }); this.list = list.map(q => ({ ...q, c: [q.at[0], q.ground + q.top / 2, q.at[1]], R: Math.hypot(q.r, q.top / 2), close: q.near ?? NEAR, q: 0, px: 0, far: null, near: null, tile: 0, flat: q.flat || Math.hypot(q.r, q.top / 2) < SMALL })); // flat: without a sunlight map of its own, for what is flat or small (there are 192 of them for the whole city)
    this.decks = this.list.filter(w => w.deck);
    this.visits = this.list.filter(w => w.visit);
    const pages = (name, verts, slots) => new Pages(this.e, structure(), LAYOUT, { verts, slots, name }); this.pages = { far: pages('landmarks', 1 << 18, 512), near: pages('landmarks', 1 << 18, 128) };
  }

  // A public hall can be visited directly without a generated interior.
  visitAt({ x, y, z }) {
    for (const w of this.visits) {
      if (Math.abs(x - w.at[0]) > w.r || Math.abs(z - w.at[1]) > w.r) continue;
      if (w.visit.contains(x, y, z)) return w.visit;
    }
    return null;
  }
  // Only here should the walking camera consider its own height.
  nearDeck(x, z) {
    for (const w of this.decks) if (Math.abs(x - w.at[0]) <= w.r + 2 && Math.abs(z - w.at[1]) <= w.r + 2) return true;
    return false;
  }
  deck(x, z, from) {
    let y = null;
    for (const w of this.decks) {
      if (Math.abs(x - w.at[0]) > w.r || Math.abs(z - w.at[1]) > w.r) continue;
      const h = w.deck(x, z, from);
      if (h != null && from > h - 0.4 && (y == null || y < h)) y = h;
    }
    return y;
  }
  // How large everything is for an eye at p. k: pixels a metre covers at one metre.
  size(p, k) { for (const w of this.list) { const flat = Math.hypot(p.x - w.at[0], p.z - w.at[1]); let side = flat - w.r; if (w.along) { side = 1e9; for (const q of w.along) side = Math.min(side, Math.hypot(p.x - q[0], p.z - q[1]) - w.wide); } const d = Math.max(1, Math.hypot(Math.max(0, side), Math.max(0, p.y - w.ground - w.top, w.ground - p.y))); w.q = k / d; w.px = 2 * w.R * k / Math.max(w.R, Math.hypot(flat, p.y - w.c[1])); } }
  // What the first picture shows is asked for at once. wide, when supplied, is the tangent of half the horizontal field.
  begin({ at, look, fov = 50, wide }) {
    this.size({ x: at[0], y: 60, z: at[1] }, 540 / Math.tan(fov * Math.PI / 360));
    // On Hyde Street, allow six degrees beyond each side for the tilt downhill. Pier 39 is outside a usual screen, inside a very wide one.
    const a = Math.atan2(look[0] - at[0], look[2] - at[1]), half = wide == null ? fov * Math.PI / 180 + 0.25 : Math.atan(wide) + 0.10;
    this.first = this.list.filter(w => {
      const dx = w.at[0] - at[0], dz = w.at[1] - at[1], d = Math.hypot(dx, dz), angle = Math.atan2(dx, dz) - a;
      const edge = wide == null ? Math.atan2(w.r, d) : d <= w.r ? Math.PI : Math.asin(w.r / d);
      return w.px > 5 && Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) < half + edge;
    }).sort((a, b) => b.px - a.px);
    for (const w of this.first) this.ask(w, 'far');
  }
  // Near versions whose styles ask for it are drawn by a program of their own. The driver builds it when the first of them is on its way; what other near versions have brought by then takes it on as well.
  // Dissolves keep the common one: they happen hundreds of metres away, where nothing of the finer material is seen, and need no second program of this size.
  program() { return this.fine ??= import('./fine.js').then(f => { const m = finest(f), P = this.pages.near; m.soft = softened(structure()); return compiled(this.e.r, m.main).then(() => { P.mat = m; for (const p of P.list) p.tiles.meshes[0].material = m.main; }); }).catch(e => { console.error('[landmarks] the near versions stay plain:', e); }); }
  ask(w, k) { w[k] = { state: 'asked' }; this.busy++; return this.get({ region: w.region, id: w.id, near: k === 'near' }).then(d => { const fine = k === 'near' && d.styles.some(s => s[36] > 0) ? this.program() : null; return fine && (!this.open || this.e.finer > 1) ? fine.then(() => d) : d; }).then(d => { this.busy--; this.land(w, k, d); }, err => { this.busy--; w[k] = { state: 'bad' }; this.bad.set(`${w.region}/${w.id} ${k}`, err); console.error(`[landmarks] ${w.region}/${w.id}, ${k} version:`, err.message); }); }
  land(w, k, d) {
    if (!w.tile && !w.flat) { w.tile = this.ctx.sun.reserve(new THREE.Sphere(new THREE.Vector3(...w.c), w.R), 1, true); } const S = d.styles.map(styleId), T = new Uint8Array(32).fill(w.tile); structure(); // the new styles go to the graphics card
    w[k] = { state: 'coming', S, T, h: this.pages[k].hold(d.position.length / 3, d.index.length, d.ball, d), ball: d.ball, feature: d.feature, until: d.until, on: new Uint8Array(d.start.length), names: d.names, tris: d.index.length / 3, lines: d.lines ? new Strand(this.e, d.lines, 'landmark-lines') : null, flags: d.flags, specials: d.specials, hands: d.hands, lights: d.lights, todo: Object.keys(LAYOUT).concat('index').map(n => [n, d[n], 0]) };
  }
  // A portion of what has arrived goes to the graphics card.
  send(room) {
    for (const w of this.list) for (const k of ['far', 'near']) { const v = w[k]; if (v?.state !== 'coming') continue;
      while (v.todo.length) { const t = v.todo[0], [n, a, from] = t; let m = Math.min(a.length - from, Math.floor(room / a.BYTES_PER_ELEMENT / 4) * 4); if (m < 1) return; const part = a.subarray(from, from + m); if (n === 'aTag') retag(part, v.S, v.T); this.pages[k].fill(v.h, n, from, part); room -= m * a.BYTES_PER_ELEMENT; if ((t[2] += m) >= a.length) v.todo.shift(); }
      v.state = 'here'; v.S = v.T = null;
      if (v.flags?.length) this.hasFlags = true;
      // A moving surface belongs to the place. Either version can arrive first.
      if (!w.specials && v.specials?.length) w.specials = v.specials.map(q => this.ctx.special(q.kind, q.name, q.data, q.opt));
      v.specials = null; if (k === 'far') this.stand(w, v); }
  }
  // The far version has arrived: it throws the shade for the landmark's own sunlight map, and brings the lights and the hands of the clocks.
  stand(w, v) { const g = v.h.p.g, s = v.h.s.map(q => v.h.p.tiles.start[q]), n = [...v.h.count]; if (w.tile) this.ctx.sun.cast(w.tile, stretch(g, structure().shadow, s, n)); this.late.push([g, s, n]); for (const k in v.lights) this.ctx.lights[k].push(...v.lights[k]); for (const h of v.hands) clock(this.ctx, h.name, h.faces, h.col, 0.12); v.lights = v.hands = null; }
  set(v, k, j, on) { if (!!v.on[j] === on) return; v.on[j] = on ? 1 : 0; this.pages[k].show(v.h, j, on); }
  // Shows of a version whatever is large enough to be seen, or nothing of it.
  show(w, k, on, p, m) { const v = w[k], n = v.on.length; for (let j = 0; j < n; j++) { let want = on; if (on && (v.feature[j] || v.until[j])) { const q = j * 4, s = m / Math.max(1, Math.hypot(v.ball[q] - p.x, v.ball[q + 1] - p.y, v.ball[q + 2] - p.z) - v.ball[q + 3]); if (v.feature[j]) want = v.feature[j] * s > SEEN * (v.on[j] ? 0.85 : 1); if (v.until[j]) want &&= s < v.until[j] * (v.on[j] ? 1.1 : 1); } this.set(v, k, j, want); } }
  update(cam, H) {
    const m = cam.projectionMatrix.elements[5] * 0.5 * H, p = cam.position, dt = this.e.first ? 1e9 : this.e.dt || 1 / 60; this.size(p, m); if (!this.open && globalThis.sf?.ready) this.open = true; const here = v => v?.state === 'here';
    const want = this.only === 'far' ? [] : this.list.filter(w => this.only === 'near' || w.q > w.close * (w.near ? STAY : 1)).sort((a, b) => b.q - a.q).slice(0, MOST);
    if (this.open && this.busy < ASKED) { const next = want.find(w => !w.near) ?? this.list.reduce((a, w) => !w.far && (!a || w.px > a.px) ? w : a, null); if (next) this.ask(next, next.near || !want.includes(next) ? 'far' : 'near'); }
    this.send(this.e.first ? 1e12 : PORTION);
    for (const w of this.list) { const near = want.includes(w) && here(w.near); if (w.specials) for (const m of w.specials) if (m) m.visible = near || here(w.far); if (here(w.near)) this.show(w, 'near', near, p, m); if (here(w.far)) this.show(w, 'far', !near, p, m);
      w.flags = near ? w.near.flags : here(w.far) ? w.far.flags : null;
      for (const [k, on] of [['near', near], ['far', !near]]) { const l = w[k]?.lines; if (!l) continue; l.show = here(w[k]) ? Math.max(0, Math.min(1, l.show + (on ? dt : -dt) / 0.4)) : 0; l.update(p, m); }
      if (here(w.near) && !want.includes(w) && !w.near.lines?.show) { this.pages.near.drop(w.near.h); w.near.lines?.drop(); w.near = null; } }
    if (this.open && this.late.length && this.list.every(w => w.far && w.far.state !== 'asked' && w.far.state !== 'coming')) { this.e.afar?.more?.(this.late); this.late = []; }
  }
  // All that belongs into the present view, right now. first: before the first picture nobody waits for what stands out of sight.
  async settle(first) {
    const was = this.open; this.open = false; for (let n = 0; n < 4000; n++) {
      const cam = this.e.camera, m = cam.projectionMatrix.elements[5] * 0.5 * this.e.h; this.size(cam.position, m); const bad = v => v?.state === 'bad', done = v => bad(v) || v?.state === 'here'; const near = this.only === 'far' ? [] : this.list.filter(w => this.only === 'near' || w.q > w.close).sort((a, b) => b.q - a.q).slice(0, MOST), far = first ? this.first ?? [] : this.list;
      for (const w of near) if (!w.near) this.ask(w, 'near'); for (const w of far) if (!w.far) this.ask(w, 'far'); this.send(1e12); if (near.every(w => done(w.near)) && far.every(w => done(w.far))) break; if (this.fine) await this.fine; await new Promise(r => setTimeout(r, 4)); }
    this.open = was; if (this.e.afar?.ready && this.late.length) { this.e.afar.more(this.late); this.late = []; } this.update(this.e.camera, this.e.h); this.e.finish?.();
  }
  // What nobody walks through: the walls an entry names, or else its ground plan. plan(w): that of the houses it stands for.
  // wallTops gives each outline its own height above sea level, for example
  // a low planting bed in front of a high wall. Keep the indices of empty rings.
  walls(plan, townAt, list = this.list) {
    return list.flatMap(w => (w.walls ?? [w.ring ?? plan(w)]).map((p, i) => {
      if (!p) return null;
      const wall = { p, top: w.wallTops?.[i] ?? w.ground + w.top };
      if (w.wallBases?.[i] != null) wall.base = w.wallBases[i];
      const at = w.wallHouses?.[i];
      if (at && townAt) wall.town = townAt(at);
      return wall;
    }).filter(Boolean));
  }
  // Sometimes a single model draws entrances many blocks apart. Each
  // has its own limits, so a click between them still finds the street.
  find(plan, ring) {
    const inside = (r, x, z) => {
      let c = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
      }
      return c;
    };
    return p => {
      for (const w of this.list) {
        if (Math.hypot(p.x - w.at[0], p.z - w.at[1]) > w.r + 1.5) continue;
        const high = w.ground + w.top;
        let R, y0 = w.ground - 1, y1 = high + 2;
        if (w.picks) {
          const part = w.picks.find(q => p.y >= (q.base ?? w.ground - 3) && p.y <= (q.top ?? high + 3) && inside(q.ring, p.x, p.z));
          if (!part) continue;
          R = part.ring;
          y0 = part.base ?? y0;
          y1 = part.top ?? y1;
        } else {
          if (p.y < w.ground - 3 || p.y > high + 3) continue;
          R = w.ring ?? plan(w);
          // Leave the walls of a retained building to its own card.
          if (R && !inside(R, p.x, p.z) && (w.openGround || !inside(R, p.x + (w.at[0] - p.x) * 0.06, p.z + (w.at[1] - p.z) * 0.06))) continue;
        }
        return {
          title: w.name, text: w.text ?? '', top: [w.at[0], high + 3, w.at[1]], y0, y1, near: 0.45,
          ...(w.visit ? { visit: w.visit } : {}),
          ...(w.visit || w.picks ? { pin: [p.x, p.y, p.z] } : {}),
          ...(R ? { ring: ring(R) } : { round: [w.at[0], w.at[1], w.r] }),
        };
      }
      return null;
    };
  }
}

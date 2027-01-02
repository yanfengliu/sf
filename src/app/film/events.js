// What happens in a shot besides the camera: people put on the stage, fog, words on the picture, and whom the camera goes along with. Also finds the moment at which something passes a place by itself.
import { rolled } from '../panel.js';
const { hypot, sin, cos, atan2, exp, PI, max, min, abs } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = t => t * t * (3 - 2 * t), nap = ms => new Promise(ok => setTimeout(ok, ms));

// ---- somebody or something that is really out there
// What people call things → what the models are called.
const KIND = { cablecar: /powell|cable/i, streetcar: /pcc|streetcar|milan|witt/i, tram: /lrv|light rail|metro|breda|siemens/i, bus: /^(bus|trolley)/i, truck: /truck|van/i, cab: /taxi/i, car: /./ };
// Every vehicle of a kind on the page: { words, now(o) → where it is at this moment }. line: 'F', '30', 'Powell-Hyde'
function vehicles(sf, kind, line) {
  const T = sf.dress.traffic, out = [], own = KIND[kind], says = w => !line || new RegExp(`(^|[^\\w])${line}([^\\w]|$)`, 'i').test(w); if (!own) throw new Error(`nobody knows a "${kind}"; there are ${Object.keys(KIND).join(', ')} and person`);
  if (kind !== 'car') for (const b of T.fleet.by.values()) if (own.test(b.q.model) && says(`${b.q.title} ${b.q.sign ?? ''}`)) out.push({ key: b, words: b.q.title, now: o => T.fleet.place(b, sf.clock, o) }); if (kind === 'car' || kind === 'cab') for (const n of T.roll.live) { const c = T.roll.item[n]; if (c && (kind === 'car' || own.test(c.title)) && says(c.title)) out.push({ key: c, words: c.title, now: rolled(T.roll, c) }); } return out;
}
const _o = {}, away = (v, at) => v.now(_o) ? hypot(_o.x - at[0], _o.z - at[1]) : Infinity;
export class Found {
  // kind: 'person' or one of KIND. at: [x, z]. doing: words of what a person is busy with, 'walk' for instance
  static async near(sf, { kind = 'person', at, within = 60, line = null, doing = null }) {
    if (kind !== 'person') { let best = null, d = within; for (const v of vehicles(sf, kind, line)) { const q = away(v, at); if (q < d) { d = q; best = v; } } return best && new Found(sf, best, best); }
    const R = sf.dress.people.residents, F = R.F; for (const p of (await R.near(at[0], at[1], within, 80)) ?? []) if (p.slot >= 0 && F.a1[p.slot] > F.clock && (!doing || new RegExp(doing, 'i').test(p.act))) return new Found(sf, p, walker(R, p.id)); return null;
  }
  constructor(sf, about, who) { Object.assign(this, { sf, about, who, o: { x: 0, y: 0, z: 0, dx: 0, dz: -1 }, turn: null, was: null }); }
  // The ground under them and the direction they face, smoothed over a third of a second of film so that no kerb shakes the camera. dt: seconds of film since the last question
  frame(dt) {
    const o = this.o, w = this.was; if (!this.who.now(o)) return w; const a = atan2(-o.dx, -o.dz); if (!w) return this.was = { x: o.x, y: o.y, z: o.z, a }; const k = 1 - exp(-max(0, dt) / 0.35); w.x = o.x; w.z = o.z; w.y += (o.y - w.y) * (abs(o.y - w.y) > 2 ? 1 : k); w.a += (a - w.a - 2 * PI * Math.round((a - w.a) / (2 * PI))) * k; return w;
  }
}
const walker = (R, id) => ({ sort: 'person', now: o => { const F = R.F; let s = -1; for (let i = 0; i < F.top; i++) if (R.who.get(i) === id && F.a1[i] > F.clock) { s = i; break; } if (s < 0) return false; o.x = F.x[s]; o.y = F.y[s]; o.z = F.z[s]; o.dx = sin(F.yaw[s]); o.dz = cos(F.yaw[s]); return true; } });

// Lets the city's time run without a picture, a second at a time. each(seconds so far) may end it by returning true
export async function run(sf, seconds, each = null) {
  const R = sf.dress.people.residents, T = sf.dress.traffic; for (let now = 0; now < seconds - 1e-6;) {
    const d = min(1, seconds - now); now += d; sf.clock += d; R.update(d, sf.clock); T.update(d, sf.clock); await R.near(0, 0, 1, 1); /* the answer means that the helper has caught up */ for (const P of [T.roll, T.fleet, T.cycles]) P.digest?.(Infinity); for (let k = 0; k < 40 && R.cost.pieces; k++) R.update(0, sf.clock); /* a picture takes in only so much at a time */ if (await each?.(now)) return now; if (Math.round(now) % 16 === 0) await nap(0);
  } return seconds;
}
// Lets the city run until something of a kind is about to pass a place: going on as in the last second it is there in `due` seconds. Traffic never happens twice in the same way, so this looks ahead instead of going back.
// cue: { kind, at: [x, z], within, line }. most: seconds to wait for it. -> how many seconds that took, null: nothing came
export async function until(sf, cue, due, { most = 1500, say = () => {} } = {}) {
  const F = sf.dress.people.residents.F, on = cue.kind === 'person', near = cue.within ?? (on ? 2 : 4), slow = on ? 0.5 : 2, [X, Z] = cue.at; let was = new Map(), here = false;
  const took = await run(sf, most, now => {
    const is = new Map(), look = (key, x, z) => { is.set(key, [x, z]); const p = was.get(key); if (!p || here) return; const vx = x - p[0], vz = z - p[1], v = vx * vx + vz * vz; if (v < slow * slow) return; const t = ((X - x) * vx + (Z - z) * vz) / v; here = abs(t - due) <= 0.6 && hypot(x + vx * t - X, z + vz * t - Z) < near; };
    if (on) { for (let i = 0; i < F.top; i++) if (F.a1[i] > F.clock && hypot(F.x[i] - X, F.z[i] - Z) < 8 + due * 3) look(i, F.x[i], F.z[i]); } else for (const v of vehicles(sf, cue.kind, cue.line)) if (v.now(_o)) look(v.key, _o.x, _o.z);
    was = is; if (now % 20 === 0) say(now); return here;
  }); return here ? took : null;
}

// ---- what a shot puts on the stage itself
export class Stage {
  constructor(sf, q, ground) {
    Object.assign(this, { sf, q, words: [], people: [], fog: [], lamps: [], ground });
    for (const e of q.events) {
      if (e.say !== undefined) this.words.push({ until: e.t + (e.for ?? 4), size: 1, place: 'bottom', ...e }); else if (e.fog !== undefined) this.fog.push(e); else if (e.lamps !== undefined) this.lamps.push(e); else if (e.person) this.enter(e); else if (e.people) for (const p of e.people) this.enter({ t: e.t, person: p }); else if (typeof e.run !== 'function') throw new Error(`shot "${q.shot.name ?? ''}": nobody knows what to do at second ${e.t}`);
    } this.done = new Set();
  }
  // Somebody of ours: stands there and does something (`does`: idle, talk, photo, wave ..., as in assets/folk/reel.js), or walks along `walk`, [[x, z], ...], from second t on.
  enter({ t, person: p }) {
    const C = this.sf.dress.people, y = (x, z) => this.ground(x, z), who = p.who ?? undefined; if (p.walk) { const path = p.walk.map(([x, z]) => [x, y(x, z), z]), q = { t, make: () => C.addWalker({ variant: who, path, speedScale: p.pace ?? 1, pause: 1e6, gait: p.gait, carry: p.carry, seed: p.seed, startAt: p.from ?? 0, exact: true }) }; this.people.push(q); if (!(t > 0)) q.it = q.make(); return; }
    const [x, z] = p.at; this.people.push({ t, it: C.addStanding({ variant: who, clip: p.does ?? 'idle', x, y: y(x, z), z, heading: (p.faces ?? 0) * -PI / 180, seed: p.seed, look: p.look }) });
  }
  // s: seconds into the shot, dt: seconds of film since the last time
  update(s, dt) {
    for (const p of this.people) if (!p.it && s >= p.t) p.it = p.make(); for (const e of this.q.events) if (typeof e.run === 'function' && s >= e.t && !this.done.has(e)) { this.done.add(e); e.run(this.sf, s); }
    if (this.fog.length) { let k = this.first ??= this.now(); for (const f of this.fog) { if (f.t > s) break; k += (f.fog - k) * soft(clamp((s - f.t) / max(0.01, f.over ?? 5), 0, 1)); } this.cover(k); } void dt;
    if (this.lamps.length) { let k = 0; for (const l of this.lamps) { if (l.t > s) break; k += (l.lamps - k) * clamp((s - l.t) / max(0.01, l.over ?? 2), 0, 1); } this.sf.engine.early = k; } // the lamps of the city are so many degrees of sun ahead: each has its own moment, so they come on one after the other while the sky stays as it is
  }
  // How far the fog has come: 0 it stays out over the ocean, 0.1 to 0.3 as on most days of June, 0.5 it lies on the Golden Gate, the Richmond and the Marina, 1 only hills and towers look out.
  now() { return ((this.sf.fog?.u.uFog.value.x ?? 1500) - 300) / 9200; }
  cover(k) { const f = this.sf.fog, m = 300 + 9200 * k; if (!f) return; f.let(m); f.u.uFog.value.x = m; /* let() moves in steps, the front itself glides */ this.foggy = true; }
  leave() { const C = this.sf.dress?.people; for (const p of this.people) if (p.it) C.remove(p.it); this.people = []; if (this.lamps.length) this.sf.engine.early = 0; if (this.foggy) this.sf.fog?.clock(this.sf.time); }
}

// Words and fades, painted over the finished picture. w, h: size of the picture. Returns whether there is anything to paint.
export function paint(g, w, h, F, q, s, words) {
  const cut = q.shot.fade ?? {}, a = cut.in ? 1 - clamp(s / cut.in, 0, 1) : 0, b = cut.out ? 1 - clamp((q.length - s) / cut.out, 0, 1) : 0, dark = soft(max(a, b)), list = words.filter(e => s >= e.t && s < e.until); if (!dark && !list.length) return false; const u = h / 1080;
  if (dark) { g.globalAlpha = dark; g.fillStyle = cut.colour ?? '#000'; g.fillRect(0, 0, w, h); }
  for (const e of list) { const k = soft(clamp((s - e.t) / 0.7, 0, 1)) * soft(clamp((e.until - s) / 0.7, 0, 1)), size = (e.place === 'middle' ? 92 : 40) * e.size * u; g.globalAlpha = k * (e.ink ?? 1); g.fillStyle = '#fff'; g.font = `${e.place === 'middle' ? 500 : 400} ${size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`; g.textAlign = e.place === 'corner' ? 'left' : 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgb(0 0 0 / 0.55)'; g.shadowBlur = size * 0.35; if ('letterSpacing' in g) g.letterSpacing = e.place === 'middle' ? `${size * 0.04}px` : '0px'; const L = String(e.say).split('\n'), y = e.place === 'middle' ? h / 2 + size * 0.35 - (L.length - 1) * size * 0.62 : h - 74 * u - (L.length - 1) * size * 1.3; L.forEach((l, i) => g.fillText(l, e.place === 'corner' ? 64 * u : w / 2, y + i * size * 1.28)); g.shadowBlur = 0; }
  g.globalAlpha = 1; return true;
}

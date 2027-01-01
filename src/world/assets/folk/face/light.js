// The light at places of rooms: what each window and lamp gives somebody who is there, and what is thrown about in the room. The graphics card finds it in the table of the rooms (../../../interiors/light.js), for up to ROWS places at once, and the page reads it back.
//   const g = new Gauge(engine, light); await g.ready      light: interiors/light.js
//   g.now([[x, y, z, line], …])        → [{ line, l, from, k } or null, …]      at once, the page waits for the card: for stills and films
//   await g.ask([[x, y, z, line], …])  → the same a few pictures later, without waiting
// x, y, z: a head in the city, line: that of its room in the table. l: light from all sides together as crowd.lit() has it, from: which way it comes from (from.js). Both follow from the room, the place and the hour alone, wherever the lens is: whoever shows people in rooms asks before anybody sees them (../../../life/athome.js), so that no guess has to give way to the truth while one looks.
import * as THREE from 'three';
import { Pass, compiled, rt } from '../../../../engine/common.js';
import { INDOORS } from '../../../interiors/light.js';
import { TABLE as T } from '../../../interiors/cell.table.js';
import { measured } from './from.js';
export const ROWS = 96, HALF = { AIR: 0, WAY: 6, WIN: 6 + T.LIGHTS, TO: 6 + T.LIGHTS * 2, LAMP: 6 + T.LIGHTS * 2 + T.LAMPS, W: 6 + (T.LIGHTS + T.LAMPS) * 2 }; // places at once, each a line; what lies where in a line: 0.. what comes from six sides, then the way to each window and its light, then the way to each lamp and its light. Arriving light divided by pi, as in the rooms
export const LIGHT = INDOORS + /* glsl */`
uniform vec4 uAt[${ROWS}]; out vec4 o; // uAt: a head in the city, and the line of its room, -1 for none
vec3 sideOf(int i) { float s = (i & 1) == 0 ? 1.0 : -1.0; return i < 2 ? vec3(s, 0.0, 0.0) : i < 4 ? vec3(0.0, s, 0.0) : vec3(0.0, 0.0, s); }
void main() {
  int x = int(gl_FragCoord.x), s = int(uAt[int(gl_FragCoord.y)].w); o = vec4(0.0); if (s < 0) return; vec4 a = rT(s, 1); vec3 w = uAt[int(gl_FragCoord.y)].xyz - rT(s, 0).xyz, P = vec3(dot(w.xz, a.xy), w.y, dot(w.xz, a.zw));
  #define planOf(v) vec3(dot((v).xz, a.xy), (v).y, dot((v).xz, a.zw))
  #define cityOf(v) vec3(a.x * (v).x + a.z * (v).z, (v).y, a.y * (v).x + a.w * (v).z)
  if (x < 6) { o.rgb = air(s, P, planOf(sideOf(x)), rT(s, 2), rT(s, 0).w); return; }
  if (x < ${HALF.TO}) { int i = (x - 6) % ${T.LIGHTS}, n = int(rT(s, 3).a + 0.5); if (i >= n) return; vec3 V = vec3(0.0); float all = 0.0; const vec3 Y = vec3(0.2126, 0.7152, 0.0722);
    for (int k = 0; k < 6; k++) { vec3 m = planOf(sideOf(k)), e = windows(s, i + 1, P, m, vec4(1.0)); if (i > 0) e -= windows(s, i, P, m, vec4(1.0)); float l = dot(e, Y); V += sideOf(k) * l; all += l; }
    if (dot(V, V) < 1e-12) return; vec3 D = normalize(V); if (x < ${HALF.WIN}) { vec4 c = rT(s, ${T.LIGHT} + i * 5), b = rT(s, ${T.LIGHT + 1} + i * 5); o = vec4(D, min(0.9, sqrt(4.0 * length(b.xy) * b.z / PI) / max(distance(c.xyz, P), 0.2))); return; }
    vec3 m = planOf(D); o.rgb = windows(s, i + 1, P, m, vec4(1.0)); if (i > 0) o.rgb -= windows(s, i, P, m, vec4(1.0)); o.rgb = max(o.rgb, 0.0); return; }
  int i = (x - ${HALF.TO}) % ${T.LAMPS}, n = int(rT(s, 4).a + 0.5); if (i >= n) return; vec4 c = rT(s, ${T.LAMP} + i * 2), b = rT(s, ${T.LAMP + 1} + i * 2); if (b.w <= 0.0) return; vec3 d = c.xyz - P; float d2 = dot(d, d);
  if (x < ${HALF.LAMP}) o = vec4(normalize(cityOf(d)), min(0.9, c.w / sqrt(d2 + 1e-4))); else o.rgb = b.rgb * (b.w * uLampOn * shadeOf(c.w, d.y / sqrt(d2 + 1e-4)) * c.w * c.w / (d2 + c.w * c.w * 0.5)); }`; // shadeOf: a cap or a shade of cloth over the lamp (interiors/light.js)

export class Gauge {
  constructor(engine, light) {
    this.r = engine.r; this.rows = ROWS; this.at = Array.from({ length: ROWS }, () => new THREE.Vector4(0, 0, 0, -1)); this.pass = new Pass(LIGHT, { ...light.u, uAt: { value: this.at } }, { name: 'face-light' }); this.target = rt(HALF.W, ROWS, { filter: THREE.NearestFilter }); this.back = new Uint16Array(HALF.W * ROWS * 4); this.ready = compiled(engine.r, this.pass);
  }
  draw(L) { this.at.forEach((v, i) => { const q = L[i]; if (q) v.set(q[0], q[1], q[2], q[3]); else v.w = -1; }); this.pass.render(this.r, this.target); this.r.setRenderTarget(null); }
  read(L, b) { const H = THREE.DataUtils.fromHalfFloat; return L.map((q, i) => { const { l, from } = measured((x, c) => H(b[(i * HALF.W + x) * 4 + c]), HALF); return l.every(v => v >= 0 && v < 1e4) ? { line: q[3], l, from, k: 1 } : null; }); }
  now(L) { this.draw(L); this.r.readRenderTargetPixels(this.target, 0, 0, HALF.W, L.length, this.back); return this.read(L, this.back); }
  ask(L) { this.draw(L); const b = new Uint16Array(HALF.W * L.length * 4); return this.r.readRenderTargetPixelsAsync(this.target, 0, 0, HALF.W, L.length, b).then(() => this.read(L, b)); }
}

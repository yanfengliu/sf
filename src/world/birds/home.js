// The light a bird gets from a house: in a room instead of the sky's, and beside a lit window after dark on top of it. The light pass knows neither of them.
// A row of a small picture for each such bird near the lens, worked out on the graphics card from the tables that light the walls of the rooms (../interiors/light.js): the light that comes from six sides, divided by pi. Texel 0 to 5: in the room, from +x, -x, +y, -y, +z, -z; 6 to 11: from lit panes outside. The shaders of the birds mix them by the way a feather looks (look.js, HOMELY).
//   const H = new Homes(sf); await H.open();      has its shader built; without rooms on the page it does nothing
//   H.begin(); H.ask(at, out, o); H.end();        once a picture, for each bird near the lens. Writes into out from o on: its row from 1 on (0: nothing of the kind), how far it is in a room (0 … 1), 1: a lit pane is beside it, 2: no room at all, but the light of the place where it sits, measured once (sight.js)
import { Pass, compiled, rt } from '../../engine/common.js';
const { abs, hypot, max, min } = Math, N = 8 /* birds at a time */, PANES = 4, REACH = 5 /* metres that the light of a pane goes, as far as anybody sees it */, SILL = 0.3 /* the depth of a window: on this way the light of the room takes the place of the sky's */, smooth = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const LIGHT = T => /* glsl */`
in vec2 vUv; out vec4 o; uniform sampler2D tSix; uniform int uSpot[${N}], uRoom[${N}], uPane[${N * PANES}]; uniform float uMuch[${N * PANES}]; uniform vec3 uAt[${N}]; // uPane: room * 8 + number of the window, -1: none
vec3 planOf(vec4 a, vec3 v) { return vec3(dot(v.xz, a.xy), v.y, dot(v.xz, a.zw)); }
// Light that leaves room s by its window i and falls at p (in the city) on a side that looks to w: the window as a sheet as bright as the room is for whoever looks in there.
vec3 pane(int s, int i, vec3 p, vec3 w) {
  int q = ${T.LIGHT} + i * 5; vec4 ax = rT(s, 1), a = rT(s, q), b = rT(s, q + 1), c = rT(s, q + 2); vec3 P = planOf(ax, p - rT(s, 0).xyz), m = planOf(ax, w), n = vec3(c.x, 0.0, c.y), C = a.xyz - P, A = vec3(b.x, 0.0, b.y), h = a.xyz + n * 0.3; float off = dot(C, n); if (off < 0.05) C += n * (0.05 - off);
  vec3 L = air(s, h, n, rT(s, 2), rT(s, 0).w) + lamps(s, int(rT(s, 4).a + 0.5), h, n, vec2(1.0)), l = C - A, r = C + A; float y0 = C.y - b.z, y3 = C.y + b.z; vec3 L0 = normalize(vec3(l.x, y0, l.z)), R0 = normalize(vec3(r.x, y0, r.z)), L3 = normalize(vec3(l.x, y3, l.z)), R3 = normalize(vec3(r.x, y3, r.z)), F = edge(L0, R0) + edge(R0, R3) + edge(R3, L3) + edge(L3, L0);
  return L * (c.z + c.w * rT(s, q + 3).rgb) * share(dot(F, C) < 0.0 ? -F : F, m); }
void main() {
  int x = int(gl_FragCoord.x), k = int(gl_FragCoord.y), i = x % 6; float g = (i & 1) == 0 ? 1.0 : -1.0; vec3 w = i < 2 ? vec3(g, 0.0, 0.0) : i < 4 ? vec3(0.0, g, 0.0) : vec3(0.0, 0.0, g), p = uAt[k]; o = vec4(0.0, 0.0, 0.0, 1.0);
  if (uSpot[k] > 0) { if (x < 6) o = texelFetch(tSix, ivec2(x, 0), 0); return; } // under the open sky, but in the light of this very place (sight.js)
  if (x < 6) { int s = uRoom[k]; if (s < 0) return; vec4 a = rT(s, 1); vec3 P = planOf(a, p - rT(s, 0).xyz), m = planOf(a, w); o.rgb = windows(s, int(rT(s, 3).a + 0.5), P, m, vec4(1.0)) + air(s, P, m, rT(s, 2), rT(s, 0).w) + lamps(s, int(rT(s, 4).a + 0.5), P, m, vec2(1.0)); return; }
  for (int j = 0; j < ${PANES}; j++) { int q = uPane[k * ${PANES} + j]; if (q >= 0) o.rgb += uMuch[k * ${PANES} + j] * pane(q >> 3, q & 7, p, w); } }`;

export class Homes {
  constructor(sf) { this.sf = sf; this.n = 0; this.target = rt(12, N, { filter: 1003 /* the nearest texel */ }); this.texture = this.target.texture; this.pass = null; this.opening = null; }
  open() { if (!this.opening) { this.opening = this.build(); this.opening.catch(() => { this.opening = null; this.failed = (this.failed ?? 0) + 1; }); } return this.opening; }
  async build() { const e = this.sf.engine, [{ INDOORS }, { TABLE }] = await Promise.all([import('../interiors/light.js'), import('../interiors/cell.js')]), P = new Pass(INDOORS + LIGHT(TABLE), { tRoom: { value: null }, tWin: { value: null }, tAir: { value: null }, uLampOn: { value: 1 }, tSix: { value: null }, uSpot: { value: new Int32Array(N) }, uRoom: { value: new Int32Array(N) }, uPane: { value: new Int32Array(N * PANES) }, uMuch: { value: new Float32Array(N * PANES) }, uAt: { value: new Float32Array(N * 3) } }, { name: 'birds at home' }); await compiled(e.r, P); this.T = TABLE; this.pass = P; }
  // Are there rooms on this page at all?
  get light() { const L = this.sf.inside?.light; return L?.live.length ? L : null; }
  begin() { this.n = 0; const s = this.sf.engine.plain?.uSun.value.y ?? 1; this.dark = 1 - smooth(-0.02, 0.10, s); /* by day nobody sees the light of a lamp out there */ }
  // spot: how much the light of the place counts that sight.js has measured there (six: its six colours), for a bird under the open sky
  ask(at, out, o, spot = 0) {
    out[o] = out[o + 1] = out[o + 2] = 0; const L = this.light; if (!L && !(spot > 0) || this.n >= N) return; if (!this.pass) { if (!this.opening && !(this.failed > 3)) this.open().catch(() => {}); return; }
    if (spot > 0 && !(L && this.sf.inside.at({ x: at[0], y: at[1], z: at[2] })?.slot >= 0)) { const u = this.pass.uniforms; u.uSpot.value[this.n] = 1; out[o] = ++this.n; out[o + 1] = spot; out[o + 2] = 2; return; } if (!L) return;
    const { T, n } = this, U = this.pass.uniforms, D = L.data, [px, py, pz] = at, here = this.sf.inside.at({ x: px, y: py, z: pz }), found = this.found ??= []; let room = here && here.slot >= 0 ? here.slot : -1, deep = room >= 0 ? 1 : 0; found.length = 0;
    for (const s of L.live) { const r = s * T.W * 4, x = px - D[r], y = py - D[r + 1], z = pz - D[r + 2], u = x * D[r + 4] + z * D[r + 5], v = x * D[r + 6] + z * D[r + 7]; if (y < -REACH || y > D[r + 3] + REACH || u < D[r + 8] - REACH || v < D[r + 9] - REACH || u > D[r + 8] + D[r + 10] + REACH || v > D[r + 9] + D[r + 11] + REACH) continue;
      for (let i = 0; i < D[r + 15]; i++) { const q = r + (T.LIGHT + i * 5) * 4, door = abs(D[q + 3] - 1) < 0.5; if (D[q + 3] > 2.5) continue; const dx = u - D[q], dy = y - D[q + 1], dz = v - D[q + 2], w = hypot(D[q + 4], D[q + 5]) || 1e-6, h = D[q + 6], off = -(dx * D[q + 8] + dz * D[q + 9]) /* how far outside its plane */, along = (dx * D[q + 4] + dz * D[q + 5]) / w;
        if (deep < 1 && off > -0.05 && off < SILL + 0.05 && abs(along) < w + 0.15 && abs(dy) < h + 0.15) { const k = door && D[q + 7] >= 0 ? 1 /* from one room into the next */ : 1 - smooth(0, SILL, off); if (k > deep) { deep = k; room = s; } }
        if (door || this.dark < 0.01 || off < 0.02) continue; const far = hypot(max(abs(along) - w, 0), max(abs(dy) - h, 0), off), a = 4 * w * h, much = this.dark * smooth(REACH, REACH * 0.6, far) * min(1, off / 0.15), size = much * a * (D[q + 10] + D[q + 11]) * off / (hypot(along, dy, off) ** 3 + a * off); if (size > 1e-4) found.push([size, s * 8 + i, much]); } }
    if (!(deep > 0) && !found.length) return; found.sort((a, b) => b[0] - a[0]); const edge = found[PANES]?.[0] ?? 0; for (let j = 0; j < PANES; j++) { const f = found[j]; U.uPane.value[n * PANES + j] = f ? f[1] : -1; U.uMuch.value[n * PANES + j] = f ? f[2] * (1 - (edge / f[0]) ** 2) /* whoever drops out of the list has faded out before */ : 0; }
    U.uSpot.value[n] = 0; U.uRoom.value[n] = room; U.uAt.value.set(at, n * 3); out[o] = this.n = n + 1; out[o + 1] = deep; out[o + 2] = found.length ? 1 : 0;
  }
  end() { if (!this.n) return; const U = this.pass.uniforms, u = this.light?.u, r = this.sf.engine.r; U.tSix.value = this.six ?? null; if (u) for (const k of ['tRoom', 'tWin', 'tAir', 'uLampOn']) U[k].value = u[k].value; this.pass.render(r, this.target); r.setRenderTarget(null); }
}

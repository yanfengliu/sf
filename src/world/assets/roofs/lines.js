// Cables, conduits and guy wires on the roofs. A pipe one centimetre thick is thinner than a pixel from ten metres on: then it is a ribbon that covers its share of each pixel, laid over the finished light. Nearer than that it is drawn with everything else, round and with the shadows of its surroundings; the two dissolve into each other.
import { gMaterial } from '../../../engine/materials.js';
import { DRAW_ID, EXT, Group } from '../../../engine/batch.js';
import { LINE, WIDE } from './block.js'; import { SHARE_FRAG, overlay, quads } from './far.js'; import { DITHER, Rows } from './table.js';

const HUNG = 12, REACH = 260, ROWS = 192; // pieces of a line that hangs; metres to which lines are drawn; rows of the table
// Colours by number: black cable, white cable, yellow gas pipe, grey conduit, galvanized wire, rope, black iron. The last number is metal in tenths and roughness.
const COL = ['vec4(0.020, 0.020, 0.021, 0.6)', 'vec4(0.55, 0.54, 0.51, 0.55)', 'vec4(0.36, 0.23, 0.045, 0.6)', 'vec4(0.24, 0.245, 0.24, 3.45)', 'vec4(0.30, 0.31, 0.31, 5.4)', 'vec4(0.40, 0.34, 0.24, 0.9)', 'vec4(0.05, 0.045, 0.042, 1.7)', 'vec4(0.30, 0.285, 0.255, 0.75)'];
const GET = /* glsl */`${DRAW_ID} uniform highp sampler2D tLine; uniform float uZoom, uPxW, uFar; const vec4 COL[${COL.length}] = vec4[${COL.length}](${COL.join(', ')});
// One end (0, 1) of one piece of line k. -> place, the way it runs, radius, colour, how far it is there
void line(int end, out vec3 p, out vec3 dir, out float r, out vec4 col, out float on) {
  int k = int(drawn() & 0xFFFFFu) + gl_InstanceID, seg = gl_VertexID >> 2; ivec2 q = ivec2((k & ${WIDE - 1}) * 2, k >> ${Math.log2(WIDE)}); vec4 A = texelFetch(tLine, q, 0), B = texelFetch(tLine, q + ivec2(1, 0), 0); float dip = fract(B.w) * 16.0, n = dip > 0.004 ? ${HUNG}.0 : 1.0, t = min(float(seg + end) / n, 1.0); vec3 d = B.xyz - A.xyz; r = A.w; col = COL[int(B.w)];
  p = A.xyz + d * t; p.y -= dip * 4.0 * t * (1.0 - t); dir = normalize(d - vec3(0.0, dip * 4.0 * (1.0 - 2.0 * t), 0.0)); on = smoothstep(uFar, uFar * 0.75, distance(p, uCam) * uZoom);
}
// How many pixels a line of radius r is thick at p, and which share of it is a round pipe there; the rest is a ribbon.
float thick(vec3 p, float r) { return 2.0 * r / (max(0.01, -(viewMatrix * vec4(p, 1.0)).z) * uPxW); }
float round_(float t) { return clamp((t - 1.3) / 1.2, 0.0, 1.0); }
`; // A piece is left out only when nothing of it is there at either end: one end alone moved out of the picture would draw a long triangle across it.
const VERT = /* glsl */`${GET}
#ifndef SHADOW
flat out vec4 vC; out float vA, vShow; out vec3 vSide, vEyeW;
void main() {
  vec3 p, dir, p2, dir2; float r, on, on2; int c = gl_VertexID & 3, end = c < 2 ? 0 : 1; line(1 - end, p2, dir2, r, vC, on2); line(end, p, dir, r, vC, on); vShow = round_(thick(p, r)) * on; if (max(vShow, round_(thick(p2, r)) * on2) <= 0.0) { gl_Position = vec4(2, 2, 2, 1); return; }
  vec3 e = normalize(uCam - p), s = normalize(cross(dir, e)); vA = c == 0 || c == 3 ? -1.0 : 1.0; vSide = s; vEyeW = normalize(cross(s, dir)); if (dot(vEyeW, e) < 0.0) vEyeW = -vEyeW; p += s * vA * r; emit(p, p, vEyeW);
}
#endif`;
const FRAG = /* glsl */`flat in vec4 vC; in float vA, vShow; in vec3 vSide, vEyeW;
void main() { if (vShow < 1.0) { float n = ${DITHER}; if (n >= vShow) discard; } float a = clamp(vA, -0.98, 0.98); vec3 c = vC.rgb * (0.88 + 0.24 * vnoise3(vWorld * 23.0)), N = normalize(normalize(vSide) * a + normalize(vEyeW) * sqrt(1.0 - a * a)); writeG(c, N, fract(vC.a), floor(vC.a) * 0.1, 0.0, 0.0, 1.0); }`;
const THIN = /* glsl */`precision highp float; precision highp int; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; ${GET}
out float vA, vPx, vR, vOn; out vec3 vSide, vEye, vW; flat out vec4 vC;
void main() {
  vec3 p, dir, p2, dir2; float on, on2; int c = gl_VertexID & 3, end = c < 2 ? 0 : 1; line(1 - end, p2, dir2, vR, vC, on2); line(end, p, dir, vR, vC, on); float t = thick(p, vR), t2 = thick(p2, vR); vPx = 2.0 * vR / t; vOn = on * (1.0 - round_(t)) * smoothstep(0.03, 0.07, t); if (max(vOn, on2 * (1.0 - round_(t2)) * smoothstep(0.03, 0.07, t2)) <= 0.0) { gl_Position = vec4(2, 2, 2, 1); return; }
  vec3 e = normalize(uCam - p), s = normalize(cross(dir, e)); vA = (c == 0 || c == 3 ? -1.0 : 1.0) * (vR + 0.75 * vPx); vSide = s; vEye = normalize(cross(s, dir)); if (dot(vEye, e) < 0.0) vEye = -vEye; vW = p + s * vA; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const CAST = /* glsl */`${GET} uniform float uTexel; flat out float vShare;
void main() { vec3 p, dir; float r, on, on2; vec4 col; int c = gl_VertexID & 3, end = c < 2 ? 0 : 1; line(1 - end, p, dir, r, col, on2); line(end, p, dir, r, col, on); vShare = min(1.0, 2.0 * r / uTexel); if (max(on, on2) < 0.5 || vShare < 0.12) { gl_Position = vec4(2, 2, 2, 1); return; } vec3 s = normalize(cross(dir, toLight(p)) + vec3(1e-6)); p += s * (c == 0 || c == 3 ? -1.0 : 1.0) * max(r, uTexel * 0.51); emit(p, p, vec3(0, 1, 0)); }`;

export class Lines {
  constructor(engine, table) {
    this.table = table; this.rows = new Rows(engine, LINE, WIDE, ROWS); const { uZoom, uPxW, uTexel } = table.own, own = { tLine: { value: this.rows.tex }, uZoom, uPxW, uTexel, uFar: { value: REACH } }, list = { tList: { value: null } }, g = quads(HUNG), parts = { start: [0, 0], count: [6, HUNG * 6] };
    const near = gMaterial({ name: 'asset-roofs-pipe', side: 2, vert: VERT, frag: FRAG, uniforms: { ...list, ...own } }).main, cast = gMaterial({ name: 'asset-roofs-line', side: 2, vert: CAST, frag: 'void main() {}', shadowFrag: SHARE_FRAG, uniforms: { ...list, ...own } }).shadow; near.vertexShader = EXT + near.vertexShader; cast.vertexShader = EXT + cast.vertexShader;
    this.solid = new Group(engine, engine.opaque, g, near, parts, { name: 'asset-roofs-pipes', room: 256 }); this.thin = new Group(engine, engine.forward, g, overlay(engine, 'asset-roofs-wire', THIN, own), parts, { name: 'asset-roofs-wire', room: 256 }); this.thin.renderOrder = 5; this.casts = [0, 1].map(i => new Group(engine, engine.casters, g, cast, parts, { name: 'asset-roofs-line-shadow' + i, room: 256 }));
  }
  get shaders() { return [this.solid.material, this.thin.material, this.casts[0].material]; }
  put(L, n) { const row = this.rows.take(n); if (row >= 0) this.rows.send(row, L); return row; }
  give(row, n) { this.rows.give(row, n); }
  // hung: with the cables that hang through, not only pipes and what lies flat
  draw(G, list, reach, hung = true) { G.spans(true); for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; if (!(b.line >= 0) || b.gap > reach) continue; const a = b.line * WIDE; if (b.straight) G.span(0, a, b.straight); if (hung && b.nl > b.straight) G.span(1, a + b.straight, b.nl - b.straight); } G.spans(false); }
  main(list, zoom) { this.draw(this.solid, list, 40 / zoom * this.table.own.uReach.value); this.draw(this.thin, list, REACH / zoom); }
  // Hanging cables are thinner than a dot of the second shadow.
  shadow(c, list) { this.draw(this.casts[c], list, 60, !c); }
  show(c) { const G = this.casts[c]; if (G) G.visible = G._multiDrawCount > 0; }
  hide() { for (const g of this.casts) g.visible = false; }
}

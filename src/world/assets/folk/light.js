// The light of the place where somebody is. Outdoors the light pass finds it by itself; in a room, a cabin or a car it has to be told, and falls on skin, hair and clothes and on what they hold.
//   crowd.lit(p, [r, g, b])          from now on p stands in this light; null: outdoors again
//   crowd.lit(p, [r, g, b], pane)    and the eyes of p mirror a bright window, or in the evening a lamp: pane = { to: [x, y, z], half: [w, h], shine: [r, g, b], across: [x, z] }
//     to: from the head to its middle, half: half its width and height, metres; across: level, of length one, along its width (left out: it faces the head); shine: how bright it is, in the same unit as the light. Axes of the world, or of the vehicle for whoever rides.
//     It is read in every picture, so the same object may be changed in place; only for people within six metres who have a close slot (p.far < 6 && p.slot >= 0).
//   crowd.lit(p, [r, g, b], pane, { room, of })   and a face near the lens lights itself from the table of the rooms (of: interiors/light.js, room.slot: its line), each window and lamp for itself
// The three numbers are those of the rooms (world/interiors/light.js): light arriving divided by pi, before the gain of the night, so that a white sheet of paper shines with just that and a wall of colour c with c times it.
import { FLAG } from '../../../engine/materials.js';
export const INROOM = /* glsl */`
// Hands on what is given off as it is, like the surfaces of a room. c: colour, E: light falling on it, glow: light of its own.
// The light pass takes what is stored for the colour in direct sun too. So the brightness goes into the scale, or even dark hair would shine almost white wherever the sun reaches it.
void inRoom(vec3 c, vec3 N, float rough, vec3 E, vec3 glow) {
  vec3 L = c * E + glow, top = max(L, E); float high = max(max(top.r, top.g), top.b), scale = min(1.0, max(1.0, ceil(sqrt(high / 64.0) * 4095.0)) / 4095.0), aux = scale * scale * 64.0;
  writeG(L / aux, N, rough, 1.0, ${FLAG.ROOM}.0, aux, 0.0); // metal, which rooms have no use for, says that this is somebody who moves
}
float fall(vec3 N) { return clamp(0.64 + dot(N, vec3(-0.16, 0.43, 0.24)), 0.2, 1.2); } // how much of it reaches a side turned towards N: most from above
`;
// The same three numbers for one place in the room, where a face near the lens has had them measured (room.here, face/index.js): they take the place of the average as they come in, and give it back when they get old.
export function placed(l, room, now = performance.now()) { const a = asLight(l), h = room?.here; if (!a || !h || h.line !== room.room?.slot) return a; const k = Math.min(1, Math.max(0, (now - h.from) / 600)) * Math.min(1, Math.max(0, 3 - (now - h.at) / 1000)); return k > 0 ? a.map((v, c) => v + (h.l[c] - v) * k) : a; }
// Whatever somebody calls a light, as three numbers, or null for none.
export function asLight(l) { if (l == null) return null; const a = Array.isArray(l) || ArrayBuffer.isView(l) ? [l[0], l[1], l[2]] : l.isColor ? [l.r, l.g, l.b] : [l.x, l.y, l.z]; if (!a.every(v => v >= 0 && v < Infinity)) throw new Error('not a light: ' + a); return a; }

// Inside a house a surface hands the light pass all of its light, already put together (give() in src/world/interiors). With rays it has to hand over what it is instead: its colour, what shines or mirrors on top of that, and how much of its light comes from lamps, which stay as they are.
// The shaders of the rooms are changed for as long as a film with rays runs and get their own text back afterwards. Whoever changes give() over there hears about it here at once.
// In the G-buffer, flag ROOM and metal up to a half: albedo = colour. aux = light on top, metal = its tint (5 bits red, 5 bits blue of 1023). occlusion = square root of the light of lamps. Metal above a half is somebody who moves and keeps the old way.
import { linked } from '../common.js';

const PACK = /* glsl */`vec3 gLamp = vec3(0.0);
void hands(vec3 L, vec3 D, vec3 E, vec3 N, float rough, float nz) {
  vec3 a = clamp(D / max(E, vec3(2e-5)), 0.0, 0.92), x = max(L - D, vec3(0.0)); float s = x.r + x.g + x.b, n1 = fract(nz * 7.31 + 0.31), n2 = fract(nz * 13.7 + 0.73); uint k = s > 1e-6 ? uint(x.r / s * 31.0 + n1) | uint(x.b / s * 31.0 + n2) << 5 : 330u;
  a = max(sqrt(a) + (vec3(nz, n1, n2) - 0.5) / 255.0, 0.0); writeG(a * a, N, rough, float(k) / 4095.0, 10.0, s, sqrt(min(dot(gLamp, vec3(0.2126, 0.7152, 0.0722)), 1.0)) + (n1 - 0.5) / 255.0); }
`;
const FAR = 'void give(vec3 L, vec3 D, vec3 E, vec3 N, float rough, float nz) {', NEAR = 'void give(vec3 L, vec3 D, vec3 E, vec3 N, float nz) {', SUM = 'lamps(r, b ? int(rT(r, 4).a + 0.5) : nl, q, n, b ? vec2(1.0) : near)';
// The body of a function that begins with head is put in place of its own.
const body = (s, head, text) => { const a = s.indexOf(head); if (a < 0) return s; let i = a + head.length, deep = 1; while (deep && i < s.length) { const c = s[i++]; if (c === '{') deep++; else if (c === '}') deep--; } return s.slice(0, a) + PACK + head + text + '}' + s.slice(i); };
export function altered(s) {
  if (s.includes(FAR)) { s = body(s, FAR, ' hands(L, D, E, N, rough, nz); '); if (!s.includes(SUM)) throw new Error('the light of the rooms is put together in another way now: rays/rooms.js has to follow'); return s.replace(SUM, () => `(gLamp = (b ? both : times > 1 ? 1.0 - both : 1.0) * ${SUM} + gLamp, ${SUM})`); }
  return body(s, NEAR, ' hands(L, D, E, normalize(uTurn * N), 0.9, nz); ');
}
const own = new WeakMap();
// on: every material of a room that is in the scene now. Resolves with how many, when they are ready to be drawn.
export async function opened(engine, on) {
  const list = new Set(); engine.opaque.traverse(o => { const m = o.material; if (m?.fragmentShader && (own.has(m) || m.fragmentShader.includes('void give('))) list.add(m); });
  for (const m of list) { if (on && !own.has(m)) { const s = altered(m.fragmentShader); if (s === m.fragmentShader) continue; own.set(m, m.fragmentShader); m.fragmentShader = s; m.needsUpdate = true; } else if (!on && own.has(m)) { m.fragmentShader = own.get(m); own.delete(m); m.needsUpdate = true; } }
  void linked; return [...list].map(m => m.name);
}
// What the light pass does with it (rays.js puts this into its copy).
export const ROOMS = /* glsl */`bool mine = room && !visitor; vec3 extra = vec3(0.0), lampE = vec3(0.0); if (mine) { uint k = (Q.w >> 8) & 1023u; float a = float(k & 31u) / 31.0, b = float(k >> 5) / 31.0; extra = vec3(a, max(1.0 - a - b, 0.0), b) * aux; lampE = vec3(1.32, 0.95, 0.55) * cav * cav * uGain; aux = 0.0; cav = 0.0; }`;

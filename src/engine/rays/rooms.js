// Inside a house a surface hands the light pass all of its light, already put together (give() in src/world/interiors). With rays it has to hand over what it is instead: its colour, what shines or mirrors on top of that, and how much of its light comes from lamps, which stay as they are.
// The shaders of the rooms are changed for as long as a film with rays runs and get their own text back afterwards. Whoever changes give() over there hears about it here at once.
// In the G-buffer, flag ROOM and metal up to a half: albedo = colour. aux = light on top, metal = its tint (5 bits red, 5 bits blue of 1023). occlusion = square root of the light of lamps. Metal above a half is somebody who moves: people and cats hand over their light as they always did, with highlights and all, and occlusion = square root of the share of aux that is the light of the room falling on them. The light pass exchanges that share for what the rays find at their place.
import { LUCK } from './trace.js';
import { NAMES, STRUCK } from './glass.js';
import { TABLE } from '../../world/interiors/cell.table.js';

const PACK = /* glsl */`vec3 gLamp = vec3(0.0);
void hands(vec3 L, vec3 D, vec3 E, vec3 N, float rough, float nz) {
  vec3 a = clamp(D / max(E, vec3(2e-5)), 0.0, 0.92), x = max(L - D, vec3(0.0)); float s = x.r + x.g + x.b, n1 = fract(nz * 7.31 + 0.31), n2 = fract(nz * 13.7 + 0.73); uint k = s > 1e-6 ? uint(x.r / s * 31.0 + n1) | uint(x.b / s * 31.0 + n2) << 5 : 330u;
  a = max(sqrt(a) + (vec3(nz, n1, n2) - 0.5) / 255.0, 0.0); writeG(a * a, N, rough, float(k) / 4095.0, 10.0, s, sqrt(min(dot(gLamp, vec3(0.2126, 0.7152, 0.0722)), 1.0)) + (n1 - 0.5) / 255.0); }
`;
const FAR = 'void give(vec3 L, vec3 D, vec3 E, vec3 N, float rough, float nz) {', NEAR = 'void give(vec3 L, vec3 D, vec3 E, vec3 N, float nz) {', SUM = 'lamps(r, b ? int(rT(r, 4).a + 0.5) : nl, q, n, b ? vec2(1.0) : near)';
// The body of a function that begins with head is put in place of its own.
const body = (s, head, text) => { const a = s.indexOf(head); if (a < 0) return s; let i = a + head.length, deep = 1; while (deep && i < s.length) { const c = s[i++]; if (c === '{') deep++; else if (c === '}') deep--; } return s.slice(0, a) + PACK + head + text + '}' + s.slice(i); };
// People and animals indoors put their light together themselves (folk/light.js, folk/face/look.js, cats/look.js). Each of their functions ends by handing over aux, the scale, and a zero that nobody reads; the zero becomes the share of it that is the light falling on them.
const SELF = [['void inRoom(vec3 c, vec3 N, float rough, vec3 E, vec3 glow) {', 'max(E.r, max(E.g, E.b))'], ['void given(vec3 o, vec3 c, vec3 E, vec3 N, float rough, float r) {', 'max(E.r, max(E.g, E.b))'], ['void hand(vec3 c, vec3 L, vec3 N, float E, float r) {', 'E'], ['void both(vec3 c, vec3 L, vec3 N, float r) {', 'dot(L, W) / max(dot(c, W), 0.004)']];
const HAIR = 'given(o, c, max(o, vec3(1e-4)),', LUM = 'vec3(0.2126, 0.7152, 0.0722)'; // strands of hair say what they give off, not what falls on them; taken for that, dark hair became as bright as straw
export function told(s) { s = s.replace(HAIR, () => `given(o, c, max(o, vec3(max(dot(o, ${LUM}) / max(dot(c, ${LUM}), 0.02), 1e-4))),`); for (const [head, E] of SELF) { const a = s.indexOf(head); if (a < 0) continue; const b = s.indexOf(', aux, 0.0);', a), c = s.indexOf('\n', s.indexOf('writeG(', a)); if (b < 0 || b > c) throw new Error('people hand over their light in another way now: rays/rooms.js has to follow'); s = s.slice(0, b) + `, aux, sqrt(clamp((${E}) / aux, 0.0, 1.0)));` + s.slice(b + 12); } return s; }
export function altered(s) {
  if (s.includes(FAR)) { s = body(s, FAR, ' hands(L, D, E, N, rough, nz); '); if (!s.includes(SUM)) throw new Error('the light of the rooms is put together in another way now: rays/rooms.js has to follow'); return s.replace(SUM, () => `(gLamp = (b ? both : times > 1 ? 1.0 - both : 1.0) * ${SUM} + gLamp, ${SUM})`); }
  return body(s, NEAR, ' hands(L, D, E, normalize(uTurn * N), 0.9, nz); ');
}
// Whatever is polished in a room looks at the room through one function, seen1() in src/world/interiors/light.js: kettle, tap and teapot, tiles and varnish, the glass before pictures and the inner side of window panes. It sends a ray instead. What is duller than that, and what no ray finds, is asked of the tables of the room as before.
// Names in there could mean something else in the shader they come into, so all of them get another one.
const LOOK = 'vec3 seen1(int s, vec3 p, vec3 r, float blur, float ao, vec4 vis) {', OURS = [...NAMES, 'uDraw'], apart = s => s.replace(new RegExp('\\b(' + [...OURS, 'few', 'top', 'bytes', 'four', 'Hit', 'run', 'dull', 'leaf3', 'seenAt', 'beyond', 'gStruck', 'gBlur', 'gKnown', 'struck', 'turned', 'mixed', 'second', 'spread', 'salt', 'dice', 'upon', 'disc', 'dome'].join('|') + ')\\b', 'g'), 'ray_$1');
const SIGHT = apart(LUCK + STRUCK) + /* glsl */`uniform float ray_uGain; vec3 seen0(int s, vec3 p, vec3 r, float blur, float ao, vec4 vis);
${LOOK} float w0 = 1.0 - smoothstep(0.1, 0.2, blur); /* fading over: with an edge at one dullness, worn metal had blots like a cow */ if (w0 > 0.0 && ray_uPhotos > 0) { ivec2 c = ivec2(gl_FragCoord.xy); vec4 a = rT(s, 0), b = rT(s, 1); vec3 w = normalize(ray_upon(r) * vec3(ray_disc(ray_dice(c, 0, 1, 40)) * blur * 0.5, 1.0)); ray_gBlur = blur * 0.8; /* half of the spread by throwing the ray, the rest by looking less sharply: the whole of it thrown, worn varnish before a bright window is full of grain */ w = vec3(b.x * w.x + b.z * w.z, w.y, b.y * w.x + b.w * w.z); vec4 q = ray_struck(a.xyz + vec3(b.x * p.x + b.z * p.z, p.y, b.y * p.x + b.w * p.z), w, w, ray_dice(c, 0, 1, 41).x); if (q.a > 0.5) return mix(seen0(s, p, r, blur, ao, vis), q.rgb / ray_uGain, w0 * mix(0.5, 1.0, ray_gKnown)); } return seen0(s, p, r, blur, ao, vis); }
`;
export const sighted = s => s.includes(LOOK) && s.split('seen1(').length > 2 ? s.replace(LOOK, () => SIGHT + LOOK.replace('seen1', 'seen0')) : s;
const own = new WeakMap(), other = new WeakSet(), knows = s => s.includes('void give(') || s.includes(LOOK) || SELF.some(([h]) => s.includes(h));
// Gives a shader its own text back. for good: it is left alone from then on, for it does not work with what comes in (a shader may look at 16 pictures and no more)
export function restored(m, good = false) { if (!own.has(m)) return false; m.fragmentShader = own.get(m); own.delete(m); for (const k of [...OURS, 'uGain']) delete m.uniforms['ray_' + k]; if (good) other.add(m); return m.needsUpdate = true; }
// on: every material of a room that is in the scene now; without rays only what they hand over changes, not what they mirror. -> their names
export function opened(engine, on, rays = null) {
  const list = new Set(); for (const scene of [engine.opaque, engine.forward]) scene.traverse(o => { const m = o.material; if (!m?.fragmentShader || other.has(m)) return; if (own.has(m) || knows(m.fragmentShader)) list.add(m); else other.add(m); });
  for (const m of list) { if (on && !own.has(m)) { const plain = told(altered(m.fragmentShader)), s = rays && !/^rooms (plain|laid|things|goods)$/.test(m.name) ? sighted(plain) : plain; /* other homes than that of the film are seen from too far away for it */ if (s === m.fragmentShader) continue; own.set(m, m.fragmentShader); m.fragmentShader = s; if (rays) { rays.fresh.add(m); for (const k of OURS) m.uniforms['ray_' + k] = rays.u[k]; m.uniforms.ray_uGain = rays.u.uGain; } m.needsUpdate = true; } else if (!on) restored(m); }
  return [...list].map(m => m.name);
}
// What the light pass does with it (rays.js puts this into its copy).
export const ROOMS = /* glsl */`bool mine = room && !visitor; vec3 extra = vec3(0.0), lampE = vec3(0.0); if (mine) { uint k = (Q.w >> 8) & 1023u; float a = float(k & 31u) / 31.0, b = float(k >> 5) / 31.0; extra = vec3(a, max(1.0 - a - b, 0.0), b) * aux; lampE = vec3(1.32, 0.95, 0.55) * cav * cav * uGain; aux = 0.0; cav = 0.0; } float fell = 0.0; if (visitor) { fell = aux * cav * cav; cav = 0.0; }`; // fell: the light somebody in a room says falls on them
// The windows of the rooms that are open now, the nearest first, out of the table the rooms are lit from (src/world/interiors/cell.table.js).
export function windows(light, eye) {
  const out = []; for (const s of light?.live ?? []) { const D = light.data, o = s * TABLE.W * 4, [x0, y0, z0] = D.subarray(o), [a, b, c, d] = D.subarray(o + 4), way = (x, z) => [a * x + c * z, 0, b * x + d * z]; for (let i = 0; i < Math.min(TABLE.LIGHTS, Math.round(D[o + 15])); i++) { const q = o + (TABLE.LIGHT + i * 5) * 4; if (D[q + 3] > 0.5 && D[q + 3] < 1.5 || D[q + 3] > 2.5) continue; /* an open door, a light shaft */ const m = way(D[q], D[q + 2]); out.push({ at: [x0 + m[0], y0 + D[q + 1], z0 + m[2]], wide: way(D[q + 4], D[q + 5]), high: D[q + 6], into: way(D[q + 8], D[q + 9]) }); } }
  return out.map(w => [Math.hypot(w.at[0] - eye.x, w.at[1] - eye.y, w.at[2] - eye.z), w]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
}

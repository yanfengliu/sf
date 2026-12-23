// The face shapes the page can mix. Each is one or more of the character's own shapes; stored sparsely, only for points that move. Eyeballs turn with their bones instead.
import { B } from '../../../src/world/assets/folk/rig.js';
export const SHAPES = [ // name, [shape name parts with weight]
  ['blinkL', 'AK_09'], ['blinkR', 'AK_10'], ['lookDown', 'AK_11', 'AK_12'], ['lookUp', 'AK_17', 'AK_18'], ['lookLeft', 'AK_15', 'AK_14'], ['lookRight', 'AK_13', 'AK_16'], ['squint', 'AK_19', 'AK_20'], ['wide', 'AK_21', 'AK_22'], ['browDown', 'AK_01', 'AK_02'], ['browIn', 'AK_03'], ['browUpL', 'AK_04'], ['browUpR', 'AK_05'], ['cheeks', 'AK_07', 'AK_08'],
  ['jaw', 'AK_25'], ['close', 'AK_27'], ['smileL', 'AK_44'], ['smileR', 'AK_45'], ['dimple', 'AK_28', 'AK_29'], ['frown', 'AK_30', 'AK_31'], ['press', 'AK_36', 'AK_37'], ['pucker', 'AK_38'], ['funnel', 'AK_32'], ['lowerDown', 'AK_34', 'AK_35'], ['upperUp', 'AK_48', 'AK_49'], ['stretch', 'AK_46', 'AK_47'], ['sneer', 'AK_50', 'AK_51'], ['shrug', 'AK_42'], ['rollLow', 'AK_40'], ['rollUp', 'AK_41'],
  ...['01_PP', '02_FF', '03_TH', '04_DD', '05_KK', '06_CH', '07_SS', '08_nn', '09_RR', '10_aa', '11_E', '12_I', '13_O', '14_U'].map(v => ['v' + v.slice(3), 'AA_VI_' + v]),
];
// Returns { head: [{ name, n, k }], index: Uint16Array, delta: Int8Array } with k = metres per unit.
export function face(p) {
  const { mesh, src, n, wt } = p, D = mesh.morphTargetDictionary, A = mesh.geometry.morphAttributes.position, keys = Object.keys(D), find = k => keys.find(x => x.includes(k)), head = [], index = [], delta = []; if (!mesh.geometry.morphTargetsRelative) throw new Error('shapes are not relative');
  for (const [name, ...parts] of SHAPES) { const X = new Float32Array(n * 3), miss = parts.filter(k => !find(k)); if (miss.length) { console.log(p.id, 'has no shape', miss.join()); continue; } for (const k of parts) { const a = A[D[find(k)]].array; for (let v = 0; v < n; v++) { if (wt[v][B.eyeL] + wt[v][B.eyeR] > .5) continue; const i = src[v] * 3; X[v * 3] += a[i] / 100; X[v * 3 + 1] += a[i + 2] / 100; X[v * 3 + 2] -= a[i + 1] / 100; } } let m = 0; for (const x of X) m = Math.max(m, Math.abs(x)); if (!m) { console.log(p.id, 'empty shape', name); continue; } const k = m / 127; let c = 0; for (let v = 0; v < n; v++) { const q = [0, 1, 2].map(i => Math.round(X[v * 3 + i] / k)); if (!q[0] && !q[1] && !q[2]) continue; index.push(v); delta.push(...q); c++; } head.push({ name, n: c, k }); }
  return { head, index: Uint16Array.from(index), delta: Int8Array.from(delta) };
}

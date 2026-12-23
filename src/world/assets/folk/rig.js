// The skeleton shared by the bake (tools/bake/folk) and the page. Model space: metres, y up, +z is the way the person faces, +x is their left.
// Everyone is baked in the same bind pose and every bone's bind rotation counts as identity, so a skinning matrix is just [R | t - R * bind].
const S = ['L', 'R'], F = ['thumb', 'index', 'mid', 'ring', 'pinky'];
export const BONES = [
  ['pelvis', null], ['spine', 'pelvis'], ['spine1', 'spine'], ['spine2', 'spine1'], ['neck', 'spine2'], ['head', 'neck'], ['eyeL', 'head'], ['eyeR', 'head'],
  ...S.flatMap(s => [['clav' + s, 'spine2'], ['arm' + s, 'clav' + s], ['fore' + s, 'arm' + s], ['hand' + s, 'fore' + s]]),
  ...S.flatMap(s => [['thigh' + s, 'pelvis'], ['shin' + s, 'thigh' + s], ['foot' + s, 'shin' + s], ['toe' + s, 'foot' + s]]),
  ...S.flatMap(s => F.flatMap(f => [1, 2, 3].map(k => [f + k + s, k === 1 ? 'hand' + s : f + (k - 1) + s]))),
];
export const MOVED = BONES.length; // bones that clips drive; the rest follow from them
// Helpers keep volume where plain skinning collapses: half-way joints and spread-out twist.
export const HELP = S.flatMap(s => ['shoulder' + s, 'armTwist' + s, 'elbow' + s, 'foreTwist' + s, 'hip' + s, 'knee' + s]);
for (const n of HELP) BONES.push([n, null]);
export const PROPS = ['propR', 'propL', 'bag', 'hair']; for (const n of PROPS) BONES.push([n, null]);
export const B = Object.fromEntries(BONES.map(([n], i) => [n, i]));
export const PARENT = BONES.map(([, p]) => p ? B[p] : -1);
export const COUNT = BONES.length;
export const SIDE = S, FINGERS = F;
// Rocketbox (3ds Max Biped) names.
const FN = { thumb: 'Finger0', index: 'Finger1', mid: 'Finger2', ring: 'Finger3', pinky: 'Finger4' };
export const BIPED = Object.fromEntries([['pelvis', 'Bip01_Pelvis'], ['spine', 'Bip01_Spine'], ['spine1', 'Bip01_Spine1'], ['spine2', 'Bip01_Spine2'], ['neck', 'Bip01_Neck'], ['head', 'Bip01_Head'], ['eyeL', 'Bip01_LEye'], ['eyeR', 'Bip01_REye'],
  ...S.flatMap(s => [['clav' + s, `Bip01_${s}_Clavicle`], ['arm' + s, `Bip01_${s}_UpperArm`], ['fore' + s, `Bip01_${s}_Forearm`], ['hand' + s, `Bip01_${s}_Hand`], ['thigh' + s, `Bip01_${s}_Thigh`], ['shin' + s, `Bip01_${s}_Calf`], ['foot' + s, `Bip01_${s}_Foot`], ['toe' + s, `Bip01_${s}_Toe0`], ...F.flatMap(f => [1, 2, 3].map(k => [f + k + s, `Bip01_${s}_${FN[f]}${k > 1 ? k - 1 : ''}`]))])]);

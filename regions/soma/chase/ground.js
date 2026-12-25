// The ground around Chase Center: the western plaza three metres above Third Street, the walk that climbs round the north side of the hall to the terrace over South Street and Terry Francois Boulevard, the walk that falls to 16th Street, the eastern plaza at street level. All of it lies on garages, so the laser ground of the city does not know it; heights come from the other laser points (plan.js).
import { PLAZA, RING } from './plan.js';

const slab = { stone: 'concrete', colour: '#99938a', other: '#8b867e', share: 0.35, vary: 0.14, size: [1.2, 0.6], bond: 'running', joint: 0.008, turn: 85 }, plain = { stone: 'concrete', colour: '#8f8a82', size: [1.5, 0.75], joint: 0.012, vary: 0.12 }, tread = { stone: 'concrete', colour: '#a09a90', size: 0 };
const wood = { stone: 'wood', colour: '#6b3a2c', size: [2.4, 0.15] }, oval = (x, z, a, b, turn, n = 24) => Array.from({ length: n }, (_, i) => { const w = i / n * 2 * Math.PI, c = Math.cos(turn), s = Math.sin(turn), p = a * Math.cos(w), q = b * Math.sin(w); return [+(x + p * c - q * s).toFixed(2), +(z + p * s + q * c).toFixed(2)]; });
const dark = { stone: 'granite', colour: '#514c48', size: [1.2, 0.6], joint: 0.01, vary: 0.2 }, area = (name, ring, y, pave, more = {}) => ({ name: 'Chase Center, ' + name, ring, ...(y === null ? {} : { y }), pave, edge: plain, ...more });

export default {
  areas: [
    // everything up to the sidewalks: the same slabs, on the ground as it is
    area('around the houses', [[2704, 3617], [2752, 3612.8], [2832, 3606], [2938.3, 3597.3], [2944.4, 3682], [2951.6, 3778], [2952.4, 3794], [2938, 3795], [2902, 3797.8], [2866, 3800.8], [2830, 3803.6], [2812, 3804.6], [2776, 3803.4], [2758, 3802.6], [2740, 3804], [2719.2, 3804.6], [2716.4, 3770], [2710.2, 3695]], null, slab),
    area('eastern plaza', [[2932.4, 3739.4], [2943.6, 3738.4], [2946.4, 3746], [2946.6, 3785], [2943, 3790.4], [2838, 3790.4], [2838, 3774], [2852, 3752], [2880, 3735], [2924, 3740.4]], [[2946.4, 3746, 3.62], [2946.6, 3785, 3.68], [2943, 3790.4, 3.68], [2936, 3742, 3.75], [2932, 3757, 3.8], [2920, 3772, 3.82], [2905, 3785, 3.8], [2890, 3790.4, 3.74], [2862, 3790.4, 3.78], [2838, 3790.4, 3.84], [2880, 3745, 3.8], [2850, 3770, 3.85]], slab),
    // towards Third Street: a planted slope north of the pavilion, a level strip with steps south of it
    area('slope to Third Street', [[2712.4, 3673.6], [2731.6, 3671], [2731.6, 3692], [2722, 3696], [2712.4, 3696]], [[2712.4, 3675, 4.25], [2712.4, 3696, 4.15], [2719, 3675, 5.2], [2719, 3687, 4.9], [2725, 3675, 5.9], [2725, 3687, 5.7], [2731.6, 3675, 6.45], [2731.6, 3691, 6.5], [2720, 3696, 4.6]], slab),
    area('foot of the steps', [[2712.4, 3720], [2722, 3720], [2725.2, 3726], [2725.2, 3737.6], [2712.4, 3738.6]], [[2712.4, 3722, 4.18], [2712.4, 3738, 4.22], [2719.4, 3728, 4.3], [2719.4, 3737, 4.4], [2725, 3732, 4.45]], slab),
    ...[[2714.6, 2717.4], [2719.8, 2722.6], [2725, 2727.8]].map(([a, b], i) => area(['first', 'second', 'third'][i] + ' bed', [[a, 3676.4], [b, 3676], [b, 3690.4 - i], [a, 3690.6 - i]], null, i ? { stone: 'mulch', colour: '#4c3d2b' } : 'lawn', { up: 0.45, edge: wood })),
    area('raised plaza and terrace', RING, PLAZA, slab, { edge: dark }),
    area('landing at the north-eastern corner', [[2925.3, 3620], [2933.8, 3620.6], [2933.8, 3629.3], [2936.9, 3629.3], [2938.2, 3633], [2938.3, 3636.8], [2928.9, 3636.6], [2924.9, 3636.3], [2924.06, 3635.46], [2918.17, 3631.36], [2920.19, 3628.5]], 7.2, slab, { edge: dark }),
    area('half landing up to the terrace', [[2928.9, 3633.1], [2928.9, 3636.5], [2924.95, 3636.2], [2924.06, 3635.46], [2926.02, 3632.68]], 8.5, slab, { edge: dark }), area('half landing at the corner', [[2933.8, 3619.6], [2936.9, 3619.6], [2936.9, 3622.7], [2933.8, 3622.7]], 4.7, slab, { edge: dark }),
    area('landing of the great stairs', [[2932.3, 3725.9], [2938.8, 3725.9], [2938.8, 3730.1], [2932.3, 3730.1]], 7.25, slab, { edge: dark }),
    area('small lawn', oval(2753.8, 3692.9, 7.2, 4.7, 0.35), null, { stone: 'lawn' }, { up: 0.04 }), area('large lawn', oval(2754.3, 3713.6, 7.6, 9.9, 0.45), null, { stone: 'lawn' }, { up: 0.04 }),
  ],
  steps: [
    { line: [[2719.6, 3731.8], [2724.9, 3731.8]], wide: 11, stone: 'granite' },
    { line: [[2821.6, 3607.6], [2821.6, 3617.8]], wide: 8.6, stone: 'concrete' },
    // from the corner of South Street and Terry Francois Boulevard: two flights south, one west, one north-west to the terrace
    { line: [[2935.35, 3616.4], [2935.35, 3619.6]], wide: 3.1, stone: 'concrete' }, { line: [[2935.35, 3622.7], [2935.35, 3629.3]], wide: 3.1, stone: 'concrete' }, { line: [[2932.5, 3634.8], [2928.9, 3634.8]], wide: 3.4, stone: 'concrete' }, { line: [[2925.04, 3634.07], [2919.18, 3629.93]], wide: 3.5, stone: 'concrete' },
    { line: [[2935.55, 3740.9], [2935.55, 3730]], wide: 6.2, stone: 'granite' }, { line: [[2935.55, 3726], [2935.55, 3711.7]], wide: 6.2, stone: 'granite' },
  ],
  // the open map knows the ramps into the garages, the rules took them for roads across the plaza
  drop: [{ ring: [[2713, 3603], [2944, 3595], [2948, 3640], [2947, 3790], [2716, 3798]], what: ['steps', 'paths', 'lots', 'pits', 'drives', 'paint'] }],
};

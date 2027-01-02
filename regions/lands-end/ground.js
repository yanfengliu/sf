import { REST, SHORE, WALLS } from './plan.js'; import { broken, under } from './broken.js';

// The ruins of the Sutro Baths: floors, banks and every wall that still stands. Measures: plan.js.
const line = name => WALLS.find(w => w[0] === name)[1], back = name => line(name).slice().reverse();
const CONCRETE = { stone: 'concrete', colour: '#9a8f7e', size: 0, vary: 0.35 }, PALE = { stone: 'concrete', colour: '#aca294', size: 0, vary: 0.2 }, RUST = { stone: 'concrete', colour: '#93816d', size: 0, vary: 0.4 };
// The bank a little outside the water's edge, so that the ground goes under water and does not end at it.
const away = (P, d) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / l * d, p[1] - (b[0] - a[0]) / l * d]; });
const BANK = away(SHORE.slice(3), 1.1), wall = ([name, l, top, thick]) => ({ line: l, top: !broken(name) ? top : Array.isArray(top) ? top.map(v => v - under(name)) : top - under(name) /* ruins.js stands round it */, thick, pave: /boiler/.test(name) ? RUST : /lookout|pool|jetty/.test(name) ? PALE : CONCRETE });

export const BED = [...SHORE.slice(0, 3), ...BANK, ...REST]; // the water of the great pool goes as far (tools/bake/ponds.mjs)

export default {
  areas: [
    { name: 'Rock before the baths', y: -1.2, pave: { stone: 'soil', colour: '#3a342b' }, ring: [[-8397, 2438], [-8349, 2438], [-8345, 2470], [-8350, 2503], [-8373, 2505], [-8397, 2482]] }, // its faces: cliff.js
    { name: 'Scrub on the slope', clip: true, only: 'lot', ring: [[-8150, 2330], [-8150, 2512], [-8181, 2512], [-8200, 2505], [-8222, 2512], [-8240, 2516], [-8262, 2515], [-8282, 2500], [-8282, 2487], [-8276, 2480], [-8262, 2466], [-8252, 2446], [-8250, 2420], [-8252, 2402], [-8262, 2392], [-8262, 2380], [-8248, 2369], [-8236, 2357], [-8232, 2340], [-8236, 2326], [-8232, 2318], [-8210, 2318], [-8180, 2318]], pave: { stone: 'wild', colour: '#665e3d', other: '#50512f', share: 0.45 }, brush: 0.6 },
    { name: 'Bare rock and trodden earth', clip: true, only: 'lot', ring: [[-8352, 2342], [-8345, 2300], [-8318, 2294], [-8262, 2290], [-8238, 2298], [-8236, 2318], [-8236, 2340], [-8240, 2357], [-8250, 2368], [-8262, 2380], [-8262, 2392], [-8270, 2391], [-8276, 2393], [-8283, 2391.5], [-8287, 2378], [-8290, 2366], [-8300, 2358], [-8312, 2362], [-8322, 2372], [-8330, 2360]], pave: { stone: 'soil', colour: '#776a55' } },
    { name: 'Bed of the great pool', ring: BED, clip: true, y: 4.0, pave: { stone: 'soil', colour: '#4a4538' }, edge: CONCRETE, melt: { line: BANK, wide: 3.2 } },
    { name: 'Green around the pool', clip: true, only: 'lot', ring: [[-8275.3, 2391.4], [-8268.5, 2391.6], [-8262, 2394.5], [-8255.5, 2401], [-8252.5, 2411], [-8252, 2424], [-8254.5, 2434], [-8259, 2442], [-8262.5, 2452], [-8266, 2461.5], [-8275, 2468], [-8289, 2472], [-8305, 2470.6], [-8305.6, 2461.6], ...SHORE.slice(3).reverse(), [-8275.6, 2393.5]], pave: { stone: 'wild', colour: '#565c30', other: '#6b6a3f', share: 0.45 }, brush: 0.3 },
    { name: 'Sand behind the sea wall', clip: true, only: 'lot', ring: [[-8305, 2474.5], [-8292, 2473.5], [-8279, 2471.5], [-8274, 2477], [-8279, 2482.5], [-8290, 2487], [-8297, 2491], [-8304.5, 2494]], pave: { stone: 'sand', colour: '#a8957a' } },
    { name: 'Floor of the round basin', clip: true, ring: [...line('edge of the terrace'), [-8286.15, 2378.5], [-8282.9, 2391.4], [-8287.1, 2392.0], [-8289.9, 2391.0], [-8292.7, 2390.85], [-8298.3, 2390.9], [-8302.9, 2389.4], [-8302.9, 2386.0], [-8307.2, 2386.0], ...back('basin wall').slice(1), [-8309.4, 2360]],
      y: [[-8306, 2362, 3.53], [-8300, 2359.5, 4.29], [-8295, 2363, 4.48], [-8290.5, 2367, 4.61], [-8306, 2367, 3.96], [-8298, 2368, 4.23], [-8290, 2372, 4.27], [-8310.5, 2370, 3.21], [-8300, 2374, 3.72], [-8292, 2377, 3.6], [-8306, 2378, 3.14], [-8299, 2383, 3.13], [-8292, 2388, 3.16], [-8300, 2388, 3.14]], pave: { stone: 'soil', colour: '#7b6c57' }, edge: CONCRETE },
    { name: 'Weeds in the round basin', clip: true, ring: [[-8309.5, 2366.2], [-8303, 2367.4], [-8296, 2370], [-8288.6, 2371.6], [-8287.8, 2378], [-8287.5, 2384], [-8293, 2384.5], [-8301, 2383.5], [-8302.5, 2377.5], [-8296, 2376.8], [-8303, 2372.8], [-8309.8, 2370]], pave: { stone: 'lawn', colour: '#59623a' } },
    { name: 'Trench beside the boiler house', clip: true, ring: [[-8286.1, 2378.5], [-8282.4, 2378.4], [-8278.4, 2388.5], [-8278.2, 2389.2], [-8282.9, 2391.4]], y: 4.4, pave: { stone: 'soil', colour: '#45483a' }, edge: CONCRETE },
    { name: 'Floor of the boiler house', clip: true, ring: line('boiler house').slice(0, -1), y: 6.97, pave: { stone: 'concrete', colour: '#867b6a', size: 0, vary: 0.5 }, edge: RUST },
    { name: 'Lookout', clip: true, ring: [...line('parapet of the lookout'), [-8292, 2334.2], [-8300, 2333.4], [-8309, 2333.8], [-8314.3, 2331.2]], y: [[-8335, 2310, 17.64], [-8325, 2305, 17.68], [-8320, 2315, 17.71], [-8325, 2325, 17.73], [-8320, 2338, 17.75], [-8310, 2337, 17.86], [-8300, 2337, 17.96], [-8293, 2338, 17.99]], pave: { stone: 'asphalt', colour: '#a2978a' }, edge: PALE },
    { name: 'Head of the old incline', clip: true, ring: [[-8336.8, 2324.9], [-8340.4, 2322.3], [-8346.6, 2330.7], [-8343.1, 2333.3]], y: 16.0, pave: { stone: 'concrete', colour: '#978c7b', size: 0, vary: 0.5 }, edge: CONCRETE },
    { name: 'The old incline', clip: true, ring: [[-8343.1, 2333.3], [-8346.6, 2330.7], [-8351.1, 2336.7], [-8347.6, 2339.4]], y: [[-8343.1, 2333.3, 15.9], [-8346.6, 2330.7, 15.9], [-8351.1, 2336.7, 10.7], [-8347.6, 2339.4, 10.7]], pave: { stone: 'concrete', colour: '#8e8372', size: 0, vary: 0.5 }, edge: CONCRETE },
    { name: 'Roof of the tank', clip: true, ring: [[-8229.3, 2445], [-8229.4, 2442.9], [-8226.6, 2442.2], [-8224.2, 2442.7], [-8223.9, 2452.6], [-8229, 2452.3], [-8228.95, 2451.1], [-8226.1, 2451.1], [-8226.3, 2445.5], [-8228.9, 2445.4]], y: 18.3, pave: CONCRETE, edge: CONCRETE },
    { name: 'Floor of the tank', clip: true, ring: [[-8228.9, 2445.4], [-8226.3, 2445.5], [-8226.1, 2451.1], [-8228.95, 2451.1]], y: 16.6, pave: { stone: 'soil', colour: '#5b5140' }, edge: CONCRETE },
  ],
  walls: WALLS.map(wall),
};

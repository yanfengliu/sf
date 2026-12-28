// St. Mary's Square lies on its garage, level with Quincy Street and up to nine metres above Pine and California Street. Outline: the survey's outline of the garage; heights: the laser scan of 2023; beds, paths and playground after the aerial picture of 2022.
import * as YERBA from './yerba.plan.js'; import * as NATIONS from './nations.ground.js';
const GARAGE = [[1249.6, 1084.5], [1235.3, 1003.0], [1276.6, 996.2], [1281.9, 1030.2], [1300.1, 1027.2], [1307.7, 1076.6]];
const SURFACE = [[1240, 1005, 30.1], [1241, 1080, 30.1], [1262, 1040, 30.05], [1274, 1040, 30.2], [1270, 1003, 30.1], [1284, 1034, 30.8], [1286, 1056, 30.85], [1300, 1050, 30.95], [1301, 1075, 31.0], [1272, 1078, 30.15]];
const round = (x, z, r, n = 28) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, z + Math.sin(i / n * 6.2832) * r]);
const bed = (name, ring, brush = 0.5, stone = 'soil') => ({ name, ring, clip: true, up: 0.14, pave: { stone, ...(stone === 'lawn' ? { colour: '#5b6238' } : {}) }, edge: { stone: 'concrete', colour: '#9b968d' }, brush });
export default {
  areas: [
    { name: "St. Mary's Square", ring: GARAGE, y: SURFACE, pave: { stone: 'slate', colour: '#7a6f69', other: '#6c625d', share: 0.4, vary: 0.3, size: [0.62, 0.92], joint: 0.012 }, edge: { stone: 'concrete', colour: '#b3ada2' } },
    // The stone circle on the lawn of Yerba Buena Gardens, thirteen metres across in the aerial picture of 2022, mottled light and dark; two paths end at it
    { name: 'Yerba Buena Gardens, stone circle', ring: round(1524.3, 1822.5, 6.6, 44), clip: true, pave: { stone: 'granite', colour: '#a09f98', other: '#83827d', share: 0.42, vary: 0.35, size: [0.45, 0.75], joint: 0.014 }, edge: { stone: 'concrete', colour: '#b9b5ab' } },
    // the public terrace before 650 California Street, five metres higher
    { name: 'Terrace of 650 California Street', ring: [[1276.6, 996.2], [1289.6, 994.1], [1295.2, 1028.0], [1281.9, 1030.2]], clip: true, y: 35.0, pave: { stone: 'granite', colour: '#8f9298', size: [0.6, 1.2], bond: 'running' }, edge: { stone: 'concrete', colour: '#c2bdb2' } },
    { name: 'Old playground', ring: [[1259, 1000.4], [1267.5, 1000], [1266, 1008], [1271, 1015], [1276.4, 1019], [1278.6, 1029], [1270, 1029], [1266, 1016], [1262, 1009]], clip: true, pave: { stone: 'rubber', colour: '#5a6b67' } },
    { name: 'Playground', ring: [[1283.6, 1046], [1299.4, 1043.8], [1304, 1071], [1291, 1073], [1284.6, 1062]], clip: true, pave: { stone: 'rubber', colour: '#46596d' } },
    { name: 'Middle of the playground', ring: round(1296, 1065, 7.6), clip: true, pave: { stone: 'rubber', colour: '#7d6350' } },
    bed('Bed at the corner of California Street', [[1238, 1003.6], [1257.5, 1000.4], [1257, 1009.5], [1250, 1012], [1240, 1009]], 0.7),
    bed('Long bed', [[1244, 1012.5], [1250, 1018], [1250.5, 1029], [1243.5, 1026]]),
    bed('Round bed', [[1255.4, 1015], [1258.4, 1014.6], [1261.8, 1019.4], [1262.4, 1024], [1259.4, 1023.4], [1256, 1019]]),
    bed('Bed by the poplars', [[1240.6, 1028.6], [1246.6, 1030], [1249.4, 1058], [1246.4, 1060]], 0.35),
    bed('Bed in the middle', [[1250.6, 1031.4], [1259.6, 1031], [1259, 1037], [1251, 1037.4]]),
    bed('Bed with the maple', [[1251, 1045.6], [1259.6, 1045], [1257, 1057.6], [1252, 1058]]),
    bed('Lawn by Quincy Street', [[1251.4, 1059.4], [1255.8, 1060], [1254.6, 1067.6], [1250.4, 1067]], 0, 'lawn'),
    bed('Bed with the camellias', [[1262.4, 1058], [1274, 1060], [1275, 1065], [1270, 1066.4], [1262.6, 1063.4]], 0.9),
    bed('Bed above Pine Street', [[1264, 1071], [1271, 1078.6], [1256.4, 1080.8], [1259, 1076]]),
    bed('Slope by the terrace', [[1268.6, 1000], [1273.8, 1000.4], [1276.4, 1017.6], [1271.6, 1014.4], [1267, 1008]], 0.1, 'lawn'),
    ...YERBA.areas, ...NATIONS.areas,
  ],
  steps: YERBA.steps,
  drop: [{ ring: [[1249, 1088], [1231.6, 1000.4], [1291, 990.4], [1298, 1025], [1303, 1024], [1311, 1079.4]], what: ['lots', 'steps', 'paths'] }, { ring: YERBA.TERRACE, what: ['lots', 'steps', 'paths'] }, { ring: NATIONS.RING, what: ['paths'] }],
  walls: [{ line: [[1249.6, 1084.2], [1307.4, 1076.3]], top: { over: 1.05 }, thick: 0.25, pave: { stone: 'concrete', colour: '#b3ada2' } }, { line: [[1235.6, 1003.2], [1276.4, 996.5]], top: { over: 1.05 }, thick: 0.25, pave: { stone: 'concrete', colour: '#b3ada2' } }, ...YERBA.walls],
};

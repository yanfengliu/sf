// Places of the city's streets that no rule gets right, traced by hand from the laser scan, the aerial photo and the lines of the open map. Local metres. sheet-ground.mjs lays them over the map of classes before everything else; amend() leaves them as they are.
//   as     road, walk, lot
//   ring   outline, or
//   line   middle line with its width in metres (wide)
//   hold   true: no rule may take this roadway away again
import { KERBS } from '../../../regions/soma/entrances/kerbs.js'; // the sidewalk of Market Street beside the ways down into its stations
const band = (line, wide) => { const n = line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * wide / 2, (b[0] - a[0]) / l * wide / 2]; }); return [...line.map((q, i) => [q[0] + n[i][0], q[1] + n[i][1]]), ...line.map((q, i) => [q[0] - n[i][0], q[1] - n[i][1]]).reverse()]; };
const cesar = [[-1400, 6027.4], [-1390, 6025.2], [-1350, 6021.9], [-1290.5, 6017.1]], north = (l, d) => l.map(([x, z]) => [x, z - d]);
const francois = [[2961.5, 3824], [2947.1, 3857.5], [2938.2, 3882.8], [2917.6, 3936], [2909.8, 3951.4], [2868.7, 4013.5], [2829.5, 4073]]; // western curb since the boulevard was moved for the park; the city's curb lines still show the old one, 8 m further east
const essex = [[2160, 1692], [2168, 1700], [2174.8, 1706.5], [2184.8, 1716], [2190.3, 1722], [2194, 1726], [2197.5, 1730], [2201.2, 1734], [2204.7, 1738], [2209, 1742], [2212.5, 1745.5], [2215.5, 1748], [2219, 1750.5], [2223, 1752.5]]; // foot of the bank
// Stairs of the open map that a region builds itself, by hand: the bake leaves out those whose middle lies in one of these boxes [x0, z0, x1, z1].
export const OWNSTAIRS = [[1394, -86, 1429, -68]]; // lower Filbert Steps
export const BYHAND = [
  { why: 'Filbert Street ends at the foot of the cliff west of Sansome Street; behind the line a court and the cliff', as: 'lot', ring: [[1417, -84.7], [1422.6, -84.2], [1422.8, -81.6], [1423.6, -79.7], [1425, -78.1], [1426.2, -77.4], [1427, -76], [1427.6, -72.4], [1424.8, -70], [1398, -70], [1398, -92], [1417, -92]] },
  { why: 'Terry A. Francois Boulevard, western half with its parking', as: 'road', hold: true, ring: [...francois, [2833, 4086], [2855, 4053], [2911, 3969], [2924, 3944], [2945, 3891], [2968, 3830]] },
  { why: 'its western sidewalk', as: 'walk', ring: [...francois, ...francois.map(([x, z]) => [x - 2.9, z - 1.7]).reverse()] },
  { why: 'Cesar Chavez west of Church, lower street: the map draws it 9 m too far south, on the bank', as: 'road', hold: true, ring: band(cesar, 7.6) },
  { why: 'its sidewalk before the houses', as: 'walk', ring: band(north(cesar, 4.9), 2.2) },
  { why: 'Marine Drive before Fort Point with its parking on both sides', as: 'road', hold: true, ring: [[-4991.5, -857], [-4993, -843.5], [-4985, -837], [-4974, -832.5], [-4965, -830], [-4956, -829.5], [-4946, -827], [-4936, -822.5], [-4924, -819], [-4912, -815.5], [-4888, -809], [-4888, -824.8], [-4912, -831], [-4928, -835], [-4940, -838], [-4951, -844], [-4962, -850], [-4974, -856.5], [-4984, -861.5], [-4986, -864]] },
  { why: 'its path along the sea wall', as: 'walk', ring: band([[-4999.6, -898], [-4984.6, -862.8], [-4974, -857.6], [-4951, -845.1], [-4940, -839.1], [-4928, -836.1], [-4888, -825.9]], 2.2) },
  { why: 'Essex Street below Rincon Hill, the ramp to the bridge: the curb lines lie 3 m too far north-east, on the planted bank. Behind the foot of the bank (laser scan) is the bank', as: 'lot', ring: [...essex, [2234, 1758], [2232, 1742], [2216, 1722], [2204, 1712], [2190, 1706], [2166, 1688]] },
  { why: 'its roadway beside that sidewalk; the map draws a footway in the middle of it', as: 'road', hold: true, ring: [...essex.map(([x, z]) => [x - 1.65, z + 1.65]), ...essex.map(([x, z]) => [x - 8, z + 8]).reverse()] },
  { why: 'its narrow sidewalk at the foot of the bank', as: 'walk', ring: [...essex, ...essex.map(([x, z]) => [x - 1.65, z + 1.65]).reverse()] },
  { why: 'bank between the end of Ord Street and Market Street', as: 'lot', ring: [[-1789, 4508], [-1773.5, 4502], [-1769.5, 4500.6], [-1769.5, 4511], [-1784, 4511.5]] },
  { why: 'sidewalk of Market Street above it', as: 'walk', ring: band([[-1791, 4506.1], [-1774, 4500.1], [-1767, 4497.6]], 3) },
  // The island of Lotta's Fountain where Kearny, Geary and Market Street meet: the city's curb lines still have an older, smaller one. Outline from the laser scan of 2023.
  { why: 'roadway around the island of Lotta\'s Fountain', as: 'road', hold: true, ring: [[1429.2, 1493.2], [1447.6, 1490.4], [1449.4, 1492.6], [1448.6, 1494.6], [1437.4, 1505.6], [1433.6, 1508.6], [1431, 1507], [1429.4, 1497]] },
  { why: 'island of Lotta\'s Fountain', as: 'walk', ring: [[1430.95, 1496], [1431.15, 1495.25], [1431.75, 1494.65], [1433.25, 1494.25], [1437.5, 1493.6], [1442, 1492.9], [1446.5, 1492.12], [1447.1, 1492.3], [1447.42, 1492.8], [1447.35, 1493.4], [1446.75, 1494.12], [1444, 1496.75], [1441.5, 1499.25], [1438.9, 1501.9], [1436.7, 1504], [1436.1, 1504.9], [1435.5, 1505.45], [1434.25, 1506.5], [1433.7, 1506.8], [1433.15, 1506.75], [1432.6, 1506], [1432.1, 1503], [1431.5, 1499.25]] },
  ...KERBS,
];

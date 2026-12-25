// Places of the city's streets that no rule gets right, traced by hand from the laser scan, the aerial photo and the lines of the open map. Local metres. sheet-ground.mjs lays them over the map of classes before everything else; amend() leaves them as they are.
//   as     road, walk, lot
//   ring   outline, or
//   line   middle line with its width in metres (wide)
//   hold   true: no rule may take this roadway away again
const band = (line, wide) => { const n = line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * wide / 2, (b[0] - a[0]) / l * wide / 2]; }); return [...line.map((q, i) => [q[0] + n[i][0], q[1] + n[i][1]]), ...line.map((q, i) => [q[0] - n[i][0], q[1] - n[i][1]]).reverse()]; };
const cesar = [[-1400, 6027.4], [-1390, 6025.2], [-1350, 6021.9], [-1290.5, 6017.1]], north = (l, d) => l.map(([x, z]) => [x, z - d]);
const francois = [[2961.5, 3824], [2947.1, 3857.5], [2938.2, 3882.8], [2917.6, 3936], [2909.8, 3951.4], [2868.7, 4013.5], [2829.5, 4073]]; // western curb since the boulevard was moved for the park; the city's curb lines still show the old one, 8 m further east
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
  { why: 'planted bank east of Essex Street below Rincon Hill: its sidewalk ends at the foot of the wall', as: 'lot', ring: [[2193.5, 1722], [2198.6, 1729.5], [2201.6, 1734], [2206, 1738.4], [2211.4, 1742.6], [2215.6, 1746.6], [2219.2, 1750.6], [2223.2, 1755.2], [2227.4, 1760], [2234, 1760], [2230, 1744], [2220, 1728], [2208, 1720]] },
  { why: 'bank between the end of Ord Street and Market Street', as: 'lot', ring: [[-1789, 4508], [-1773.5, 4502], [-1769.5, 4500.6], [-1769.5, 4511], [-1784, 4511.5]] },
  { why: 'sidewalk of Market Street above it', as: 'walk', ring: band([[-1791, 4506.1], [-1774, 4500.1], [-1767, 4497.6]], 3) },
];

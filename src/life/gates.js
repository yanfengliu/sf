// Where people from outside enter and leave the city. x, z: metres in the local frame. way: what they come with. from: counties (state code of the county, as in the census), out: minutes of the way before the gate that everybody has at least.
const G = (name, way, x, z, from, more = {}) => ({ name, way, x, z, from, ...more });
export const GATES = [
  G('Embarcadero station', 'bart', 1991, 942, [1, 13, 81, 95]), G('Montgomery Street station', 'bart', 1614, 1332, [1, 13, 81, 95]), G('Powell Street station', 'bart', 1028, 1891, [1, 13, 81, 95]), G('Civic Center station', 'bart', 494, 2416, [1, 13, 81, 95]),
  G('16th Street Mission station', 'bart', 11, 4050, [1, 13, 81, 95]), G('24th Street Mission station', 'bart', 125, 5436, [1, 13, 81, 95]), G('Glen Park station', 'bart', -1209, 7597, [1, 13, 81, 95]), G('Balboa Park station', 'bart', -2400, 8869, [1, 13, 81, 95]), G('Daly City station', 'bart', -4303, 10599, [81]),
  G('the Caltrain station at 4th and King', 'train', 2196, 2749, [81, 85, 69, 53]), G('22nd Street station', 'train', 2412, 4867, [81, 85, 69, 53]), G('Bayshore station', 'train', 1636, 10175, [81, 85]),
  G('the Ferry Building', 'ferry', 2323, 651, [1, 13, 41, 95, 97, 55]), G('Pier 41', 'ferry', 658, -914, [41, 95]),
  G('the Salesforce Transit Center', 'bus', 2028, 1307, [1, 13, 81, 95]), G('Van Ness Avenue at Lombard Street', 'bus', -300, -60, [41, 97, 55]), G('Mission Street at the county line', 'bus', -2622, 10190, [81]),
  G('the Golden Gate Bridge', 'car', -4886, -570, [41, 97, 55, 45]), G('the Bay Bridge', 'car', 2567, 1615, [1, 13, 95, 113, 67, 77, 61, 99]), G('the Bay Bridge at 5th Street', 'car', 1736, 2430, [1, 13, 95, 113, 67, 77, 61, 99]),
  G('Highway 101', 'car', 2138, 10139, [81, 85, 69, 53, 87, 1]), G('Interstate 280', 'car', -4208, 10233, [81, 85, 87]), G('Skyline Boulevard', 'car', -6588, 10301, [81]), G('Mission Street at the county line', 'car', -2622, 10190, [81]), G('Bayshore Boulevard', 'car', 1389, 10143, [81]),
];
export const COUNTY = { 1: 'the East Bay', 13: 'Contra Costa', 41: 'Marin', 45: 'Mendocino', 47: 'Merced', 53: 'Monterey', 55: 'Napa', 61: 'Placer', 67: 'Sacramento', 69: 'Hollister', 75: 'San Francisco', 77: 'Stockton', 81: 'the Peninsula', 85: 'the South Bay', 87: 'Santa Cruz', 95: 'Solano', 97: 'Sonoma', 99: 'Modesto', 113: 'Davis' };
// Towns by county: name, how many in a hundred of the county's commuters live there (roughly), minutes to the city's edge by car on a quiet road, latitude, longitude.
export const TOWNS = {
  1: [['Oakland', 42, 14, 37.805, -122.262], ['Berkeley', 16, 17, 37.869, -122.272], ['Alameda', 11, 17, 37.766, -122.244], ['San Leandro', 8, 22, 37.724, -122.157], ['Castro Valley', 5, 27, 37.692, -122.08], ['Hayward', 6, 30, 37.67, -122.086], ['Emeryville', 5, 11, 37.838, -122.293], ['Fremont', 4, 40, 37.55, -121.982], ['Dublin', 3, 40, 37.704, -121.91]],
  13: [['Richmond', 17, 21, 37.937, -122.35], ['El Cerrito', 13, 19, 37.917, -122.31], ['Walnut Creek', 21, 28, 37.906, -122.064], ['Concord', 18, 33, 37.976, -122.031], ['Lafayette', 9, 24, 37.892, -122.12], ['Orinda', 7, 21, 37.879, -122.183], ['Antioch', 8, 48, 37.997, -121.8], ['Pittsburg', 7, 43, 38.02, -121.94]],
  41: [['San Rafael', 27, 18, 37.973, -122.522], ['Mill Valley', 21, 11, 37.902, -122.528], ['Sausalito', 12, 5, 37.858, -122.483], ['Novato', 19, 28, 38.105, -122.566], ['Tiburon', 10, 14, 37.884, -122.468], ['Larkspur', 11, 14, 37.936, -122.532]],
  55: [['Napa', 100, 52, 38.3, -122.287]],
  81: [['Daly City', 40, 3, 37.69, -122.472], ['South San Francisco', 17, 9, 37.655, -122.414], ['Pacifica', 11, 11, 37.614, -122.489], ['San Bruno', 9, 12, 37.629, -122.418], ['San Mateo', 12, 19, 37.563, -122.325], ['Burlingame', 6, 16, 37.58, -122.348], ['Redwood City', 5, 26, 37.486, -122.232], ['the airport', 0, 14, 37.616, -122.392]],
  85: [['Palo Alto', 26, 33, 37.443, -122.161], ['Mountain View', 25, 38, 37.393, -122.079], ['Sunnyvale', 16, 42, 37.377, -122.031], ['San Jose', 33, 50, 37.335, -121.892]],
  95: [['Vallejo', 58, 32, 38.103, -122.257], ['Benicia', 17, 36, 38.052, -122.156], ['Fairfield', 25, 46, 38.25, -122.04]],
  97: [['Petaluma', 45, 40, 38.235, -122.641], ['Santa Rosa', 35, 55, 38.44, -122.714], ['Rohnert Park', 20, 48, 38.344, -122.702]],
};
// Towns where somebody without a car can work: a train, a ferry or buses all day go there.
export const RAIL = new Set(['Oakland', 'Berkeley', 'Alameda', 'San Leandro', 'Castro Valley', 'Hayward', 'Emeryville', 'Fremont', 'Dublin', 'Richmond', 'El Cerrito', 'Walnut Creek', 'Concord', 'Lafayette', 'Orinda', 'Antioch', 'Pittsburg', 'San Rafael', 'Sausalito', 'Tiburon', 'Larkspur', 'Daly City', 'South San Francisco', 'San Bruno', 'San Mateo', 'Burlingame', 'Redwood City', 'Palo Alto', 'Mountain View', 'Sunnyvale', 'San Jose', 'Vallejo', 'Petaluma']);
export const TOWN = Object.entries(TOWNS).flatMap(([county, l]) => l.map(([name, , minutes]) => ({ name, county: +county, minutes }))); // one list, in the order of the towns in transit.bin
export const townOf = (county, u) => { const l = TOWNS[county]; if (!l) return -1; let s = u * l.reduce((q, t) => q + t[1], 0), k = 0; while (k < l.length - 1 && (s -= l[k][1]) >= 0) k++; return TOWN.findIndex(t => t.county === county && t.name === l[k][0]); }; // number in TOWN, -1: farther away than the towns listed

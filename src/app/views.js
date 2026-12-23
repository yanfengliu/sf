// Named viewpoints. `h` is eye height above the ground under the point unless `y` gives an absolute height.
// Hyde Street runs 9 degrees west of north; the crooked block of Lombard drops east from the origin.
// Hyde and Lombard cross at (-8, -55), Lombard and Leavenworth at (135, -81), Hyde and Chestnut at (-25, -159).
export const VIEWS = {
  hyde: { name: 'Hyde Street to Alcatraz', at: [-7.15, -49], h: 4.3, look: [-42, 73, -262], fov: 40 }, // between the tracks and just higher than a cable car; also the picture shown while the page loads (tools/prepare.mjs)
  alcatraz: { name: 'Over the crest', at: [-23.6, -152.5], h: 4.6, look: [-190, -62, -2400], fov: 28 },
  crooked: { name: 'Foot of the crooked block', at: [146, -79], h: 1.7, look: [60, 79, -66], fov: 52 },
  top: { name: 'Top of Lombard', at: [6, -57], h: 1.9, look: [150, 66, -84], fov: 50 },
  bend: { name: 'Between the beds', at: [61.7, -67.8], y: 73.86, look: [31.81, 76.38, -67.69], fov: 40 },
  garden: { name: 'Among the hydrangeas', at: [97, -72], h: 1.65, look: [60, 78, -66], fov: 50 },
  drone: { name: 'Above the switchbacks', at: [196, -92], y: 112, look: [58, 74, -66], fov: 42 },
  aerial: { name: 'Russian Hill', at: [230, 150], y: 200, look: [-20, 60, -140], fov: 48 },
  corner: { name: 'Hyde and Lombard', at: [-15.5, -46.5], h: 1.75, look: [8, 92, -70], fov: 60 },
  bay: { name: 'North to the bay', at: [-30, -190], y: 118, look: [-300, 10, -2200], fov: 40 },
  skyline: { name: 'Toward downtown', at: [-60, 20], y: 152, look: [1100, 78, 1500], fov: 36 },
  marina: { name: 'Toward the Golden Gate', at: [-120, -30], y: 130, look: [-5200, 60, -1400], fov: 34 },
};

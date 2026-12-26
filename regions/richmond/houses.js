import { MAT } from '../../src/world/buildings/geo.js';

// What the rules cannot know about single houses of the Richmond (regions/README.md, houses.js).
export default [
  // Parish building and bookstore beside the Holy Virgin Cathedral: sand-coloured plaster, dark red cornice, dark grey roof, after the photograph of 21 April 2017 in data/raw/photos/landmarks/holy-virgin.
  { at: [-5839.9, 2381.1], set: { kind: 'mid', wall: 'CBB583', side: 'CBB583', trim: '7B3A30', sash: '3A3530', roof: '3C3D41', wallMat: MAT.STUCCO, sideMat: MAT.STUCCO } },
];

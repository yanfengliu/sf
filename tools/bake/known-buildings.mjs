// Houses whose real look is known from photographs. Colours are what the paint looks like in even light.
// near: [x, z] picks one of several buildings on the same lot. ring: the walls as the laser scan shows them, where the survey's outline takes in a terrace.
export const OVERRIDES = [
  // north-west corner of Hyde and Lombard
  { lot: '0069005', set: { traced: 'yellow' } }, // 2319 Hyde
  { lot: '0069081', set: { traced: 'lavender' } }, // 1100 Lombard
  // south side of the crooked block, from Hyde down to Leavenworth
  { lot: '0071015', set: { kind: 'edwardian', wallMat: 0, wall: 'F1EDE2', trim: 'F5F2EA', sash: '3A4246', side: 'E9E5DA', cornice: 'bracket' } },
  { lot: '0071016', set: { traced: 'orange' } }, // 1083
  { lot: '0071031', set: { traced: 'bays' } }, // 1067 to 1071
  { lot: '0071069', set: { kind: 'mid', wall: 'F0EDE4', trim: 'F4F2EA', side: 'EDEAE0' } },
  { lot: '0071086', near: [61.67, -47.44], set: { traced: 'taupe' } }, // 1055
  { lot: '0071086', near: [52.05, -47.67], set: { traced: 'clapboard' } }, // 1059 to 1063
  { lot: '0071021', set: { traced: 'boards' } }, // 1047
  { lot: '0071021A', set: { traced: 'pink' } }, // 1033
  { lot: '0071033', set: { traced: 'grey' } }, // 1025
  { lot: '0071095', near: [124, -59.46], set: { traced: 'corner' } }, // 1005
  { lot: '0071095', near: [109.78, -58.27], set: { traced: 'cornerWest' } },
  { lot: '0071014B', set: { kind: 'slab', wall: 'E4D19E', trim: 'EDE4C8', side: 'DECB9A', balcony: 'bars', wallMat: 0 } },
  { lot: '0071017', set: { kind: 'slab', wall: 'B7A48D', trim: 'D3C7B4', side: 'B3A18B', balcony: 'bars', wallMat: 0 } },
  { lot: '0071012', set: { kind: 'apartment', wall: 'F0EBDD', trim: 'F4F1E7', side: 'ECE7D9', brick: false, escape: false, cornice: 'mold' } },
  // north side
  { lot: '0068025', ring: [[10.14, -3.45], [10.14, 7.45], [-6.5, 7.45], [-6.5, 9.15], [-10.65, 9.15], [-10.65, 5.78], [-11.54, 5.78], [-11.54, 3.55], [-10.65, 2.85], [-10.65, -3.23], [-9.14, -3.23], [-9.14, -6.53], [-7.7, -6.53], [-7.7, -7.2], [-10.01, -7.2], [-10.01, -9.66], [-7.92, -9.66], [-7.92, -10.71], [5.94, -10.71], [5.94, -7.2], [9.64, -7.2], [9.64, -3.45]], set: { kind: 'mid', wallMat: 4, wall: '8C7B68', trim: '6E5F50', sash: '2E2B28', side: '8A7966', balcony: 'solid', bays: 1, cornice: 'coping', winW: 1.7, winH: 1.5 } },
  { lot: '0068016', set: { traced: 'court' } }, // 1070
  { lot: '0068011', near: [62.97, -88.96], set: { traced: 'mansard' } }, // 1050
  { lot: '0068010', set: { traced: 'blue' } }, // 1040
  { lot: '0068044', set: { traced: 'cream' } }, // 1028
  { lot: '0068008', near: [92.87, -95.65], set: { traced: 'white' } }, // 1016
  { lot: '0068008', near: [91.56, -105.46], set: { traced: 'whiteBack' } },
  { lot: '0068007', set: { traced: 'tiled' } }, // 1010
  { lot: '0068006', set: { kind: 'marina', wall: 'CDA58F', trim: 'E2D0BD', sash: 'EFE9DC', side: 'CBA794', cornice: 'tile', tileCol: 'B4704F', op: 'cas', winH: 1.75, entryArch: true, bays: 0, win: { nx: 2, ny: 4, trim: 0 } } },
  { lot: '0068034', set: { kind: 'modern', wallMat: 4, wall: 'CABDA5', trim: 'BDB09A', sash: '26292B', side: 'C6B9A2', winW: 2.7, winH: 2.05, sillH: 0.5, gap: 0.4, fh: 2.9, balcony: null, cornice: 'coping', parapet: 0.45 } }, // 2380 Hyde: board-formed concrete, faceted window bays
  { lot: '0068040', set: { kind: 'slab', wallMat: 4, wall: 'C6C0B3', trim: 'D3CEC3', side: 'C2BCAF', balcony: 'bars' } },
  { lot: '0068001', set: { kind: 'apartment', wall: 'D9CDB6', trim: 'E9E1CF', brick: false, cornice: 'dentil' } },
];

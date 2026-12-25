// Surfaces of everything that is ridden or pushed. C.coat takes the colour of the frame (tint).
import { mat } from '../bus/mesh.js';
import { L } from '../bus/look.js';
export const C = {
  coat: L.coat, black: mat({ color: '#17181a', rough: 0.34 }), matt: mat({ color: '#1f2022', rough: 0.58 }), dark: mat({ color: '#0c0d0e', rough: 0.80 }), cable: mat({ color: '#141415', rough: 0.45 }),
  tyre: mat({ color: '#2b2a29', rough: 0.85, kind: 'RUBBER' }), wall: mat({ color: '#222223', rough: 0.70, kind: 'RUBBER' }), band: mat({ color: '#c9cbc8', rough: 0.45 }), grip: mat({ color: '#1c1c1d', rough: 0.72 }),
  rim: mat({ color: '#1b1c1e', rough: 0.36 }), pink: mat({ color: '#a21685', rough: 0.40 }), pinkD: mat({ color: '#7c1266', rough: 0.45 }), wire: mat({ color: '#b3b7b9', rough: 0.30, metal: 0.30 }), wireB: mat({ color: '#1f2021', rough: 0.40 }), brass: mat({ color: '#9a7d3c', rough: 0.40, metal: 0.30 }),
  alu: mat({ color: '#94989a', rough: 0.30, metal: 0.40 }), aluD: mat({ color: '#6d7173', rough: 0.40, metal: 0.30 }), wing: mat({ color: '#1f2022', rough: 0.40 }), steel: mat({ color: '#8b8e8f', rough: 0.34, metal: 0.35 }), chain: mat({ color: '#625f58', rough: 0.42, metal: 0.30 }), chainD: mat({ color: '#47443e', rough: 0.50, metal: 0.25 }), disc: mat({ color: '#83878a', rough: 0.30, metal: 0.40 }), cog: mat({ color: '#636668', rough: 0.36, metal: 0.30 }),
  hide: mat({ color: '#1c1c1e', rough: 0.50 }), hideD: mat({ color: '#121213', rough: 0.70 }),
  clear: mat({ color: '#d5d9d8', rough: 0.14 }), clearD: mat({ color: '#a4aaaa', rough: 0.18 }), amber: mat({ color: '#d8820f', rough: 0.18 }), ruby: mat({ color: '#a3121b', rough: 0.16 }),
  beam: mat({ color: '#eef1f0', rough: 0.10, kind: 'LAMP', cd: 9000 }), tail: mat({ color: '#b3141d', rough: 0.18, kind: 'LAMP', cd: 900 }), beamF: mat({ color: '#dfe3e2', rough: 0.2, kind: 'LAMP', cd: 5000 }), tailF: mat({ color: '#a5131b', rough: 0.25, kind: 'LAMP', cd: 500 }),
  // the rented ones: black plastic with a fine grain, the lid of the battery, the grey of its labels, the display
  shell: mat({ color: '#212225', rough: 0.48 }), body: mat({ color: '#cbccc8', rough: 0.40, kind: 'PAINT' }), pad: mat({ color: '#c4c2b8', rough: 0.50 }), cell: mat({ color: '#85867f', rough: 0.50, metal: 0.15 }), mat: mat({ color: '#1d1e1f', rough: 0.85 }), matTop: mat({ color: '#3d3e3e', rough: 0.80 }), tube: mat({ color: '#9da1a3', rough: 0.16, metal: 0.55 }), shellL: mat({ color: '#2e3033', rough: 0.54 }), pack: mat({ color: '#141517', rough: 0.36 }), note: mat({ color: '#b8bbbd', rough: 0.50 }), screen: mat({ color: '#0d1114', rough: 0.10 }),
};

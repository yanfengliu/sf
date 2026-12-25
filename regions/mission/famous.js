// The famous buildings of this region: what the page has to know of each from the start. How each looks is in its own file, which only the helpers read (docs/work/landmarks.md).
const frame = (X, Z, A) => { const c = Math.cos(A), s = Math.sin(A), r = v => Math.round(v * 100) / 100; return P => P.map(([u, v]) => [r(X + u * c + v * s), r(Z - u * s + v * c)]); }; // a building's own axes: u to the right along its front, v towards the street

const B = frame(-600.069, 4121.153, 1.651954), door = (f, u, v, y, h) => { const [[x, z]] = f([[u, v]]); return [x, y, z, h]; }; // Mission Dolores: the basilica

// The old church: outline of its roof with the low houses at both sides (axes of old.plan.js).
const M = frame(-592.51, 4140.87, 1.715659), OLD = [[6.35, 1.9], [6.35, -10.8], [10, -10.8], [10, -15.2], [6.35, -15.2], [6.35, -44.35], [-6.35, -44.35], [-6.35, -11.4], [-12.25, -11.4], [-12.25, -2.2], [-9.1, -2.2], [-9.1, -0.3], [-6.35, -0.3], [-6.35, 1.9]];

export default [
  { id: 'dolores-basilica', name: 'Mission Dolores Basilica', text: 'Built 1913 to 1918, front and towers of 1926\nBasilica since 1952', at: B([[-2.5, -23]])[0], ground: 23.5, r: 34.9, top: 44.9, face: [0.9967, -0.0811], over: [[-623.25, 4127]],
    ring: B([[12.2, 2.6], [12.2, -3.5], [10.5, -3.5], [10.5, -17.5], [14.2, -17.5], [14.2, -51.2], [13.7, -53.4], [6, -53.4], [2.6, -55.9], [-2.6, -55.9], [-6, -53.4], [-19.75, -53.2], [-19.75, -42.8], [-14.2, -42.8], [-14.2, -17.5], [-10.5, -17.5], [-10.5, -3.5], [-12.2, -3.5], [-12.2, 2.6], [-6, 2.6], [-5, 4.2], [5, 4.2], [6, 2.6]]),
    walls: [B([[12.2, 2.6], [12.2, -3.5], [10.5, -3.5], [10.5, -17.5], [14.2, -17.5], [14.2, -51.2], [13.7, -53.4], [6, -53.4], [2.6, -55.9], [-2.6, -55.9], [-6, -53.4], [-19.75, -53.2], [-19.75, -42.8], [-14.2, -42.8], [-14.2, -17.5], [-10.5, -17.5], [-10.5, -3.5], [-12.2, -3.5], [-12.2, 2.6], [-6, 2.6], [-5, 4.2], [-1.2, 4.2], [-1.2, 3.1], [1.2, 3.1], [1.2, 4.2], [5, 4.2], [6, 2.6]]), ...[-1, 1].map(s => B([[s * 11.45, 8.1], [s * 12.45, 8.1], [s * 12.45, 2.5], [s * 11.45, 2.5]]))],
    doors: [door(B, 0, 3.6, 25.2, 85.35), door(B, -9.05, 3.1, 25.2, 85.35), door(B, 9.05, 3.1, 25.2, 85.35), door(B, 14.7, -45.9, 25.3, 355.35)], open: () => import('./basilica.js') },
  { id: 'dolores-old', name: 'Mission Dolores', text: 'Mission San Francisco de Asís, built of adobe 1788 to 1791\nThe oldest building in San Francisco', at: M([[-1.1, -21]])[0], ground: 23.45, r: 26, top: 13.2, face: [0.9895, -0.1443], over: [[-613.75, 4144]],
    ring: M(OLD), walls: [M([[4.8, 0], [4.8, -10.9], [10, -10.9], [10, -15.1], [4.8, -15.1], [4.8, -44.1], [-4.9, -44.1], [-4.9, -10.9], [-11.75, -10.9], [-11.75, -2.7], [-8.7, -2.7], [-8.7, -0.9], [-5, -0.9], [-5, 1.8], [-1.35, 1.8], [-1.35, 0], [1.4, 0], [1.4, 1.8], [5.05, 1.8], [5.05, 0]])],
    doors: [door(M, 0, -0.3, 24.43, 81.7), door(M, -7.1, -0.6, 24.44, 81.7)], open: () => import('./old-mission.js') },
  { id: 'dolores-garden', name: 'Mission Dolores Cemetery', text: 'Graves from the first years of the city beside the mission\nMore than 5,000 Ohlone and Miwok people lie here without a stone', at: M([[-14.4, -31]])[0], ground: 23.45, r: 36.4, top: 6.9, face: [0.9895, -0.1443], free: true, near: 5,
    ring: M([[-8.4, -0.6], [-30.4, -2.05], [-33.5, -61.4], [4.9, -58.7], [4.9, -44.6], [-6.4, -44.6], [-6.4, -11.5], [-12.4, -11.5], [-12.4, -2.4], [-8.4, -2.4]]), walls: [], open: () => import('./cemetery.js') },
];

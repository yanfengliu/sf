// Famous places on the Marin side (docs/work/landmarks.md). Places are metres in the city's system: x east, z south.
export default [{
  id: 'battery-spencer', name: 'Battery Spencer', text: 'Built 1893 to 1897 for three guns of 12 inches\nLook-out over the Golden Gate',
  at: [-5503, -2893], ground: 139.6, r: 44, top: 6.5, face: [0.55, 0.83], free: true,
  ring: [[-5538, -2883.3], [-5520.5, -2864.8], [-5509.3, -2858], [-5490.8, -2858], [-5472.6, -2866.3], [-5465.8, -2883.6], [-5476.3, -2904.6], [-5511.3, -2931], [-5529, -2926]],
  walls: [[[-5528.4, -2925.2], [-5525.8, -2925.4], [-5521.5, -2900.8], [-5525.6, -2900.2]], [[-5517.4, -2930.4], [-5513.7, -2930.6], [-5513.2, -2922.7], [-5516.8, -2922.4]], [[-5516.4, -2922], [-5513, -2922.4], [-5511.1, -2910.9], [-5514.4, -2910.4]]],
  open: () => import('./battery.js'),
}];

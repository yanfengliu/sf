// Famous buildings of the Richmond, modelled by hand (docs/work/landmarks.md). Plain numbers only: this list is read when the page starts.
export default [
  {
    id: 'cliff-house', name: 'Cliff House', text: '1090 Point Lobos Avenue, over the Seal Rocks\nThe third house of this name: the first of 1863 and the château of 1896 burnt down, this one opened in 1909\nArchitects: Reid Brothers; wing towards the Sutro Baths and restoration 2004\nPart of the Golden Gate National Recreation Area',
    at: [-8304.41, 2593.76], ground: 17.6, r: 39.5, top: 19.2, face: [0.903, -0.429], free: true,
    ring: [[-8302.45, 2622.71], [-8283.35, 2613.64], [-8294.5, 2590.15], [-8301.56, 2585.2], [-8300.07, 2577.85], [-8300.37, 2570.8], [-8302.12, 2566.65], [-8311.73, 2557.37], [-8311.84, 2571.82], [-8323.4, 2577.31], [-8317.7, 2589.33], [-8317.37, 2595.04], [-8314.08, 2616.06], [-8311.38, 2621.75], [-8304.47, 2618.47]],
    doors: [[-8299.95, 25.85, 2588.59, 64.6], [-8310.02, 21.35, 2606.78, 244.6]],
    open: () => import('./cliff-house.js'),
  },
  {
    id: 'cliff-house-plaza', name: 'Plaza of the Cliff House', text: 'Terrace over the ocean with the Giant Camera; below it the Seal Rocks',
    at: [-8276.16, 2622.96], ground: 17.6, r: 79.5, top: 6.5, face: [-0.903, 0.429], free: true, walls: [],
    open: () => import('./cliff-plaza.js'),
  },
  {
    id: 'cliff-house-rocks', name: 'Cliffs at the Cliff House', text: 'Sandstone of Point Lobos, on top of it ice plants',
    at: [-8280.8, 2625.4], ground: 0, r: 126, top: 50, face: [-0.903, 0.429], free: true, walls: [],
    open: () => import('./cliff-rocks.js'),
  },
  {
    id: 'beach-road', name: 'Road over the beach', text: 'Viaduct and sea wall where Point Lobos Avenue comes down from the Cliff House to the Great Highway\nBelow them Kelly’s Cove, the north end of Ocean Beach',
    at: [-8183.6, 2750.7], ground: 3, r: 95, top: 44, face: [-0.903, 0.429], free: true, walls: [],
    open: () => import('./cliff-road.js'),
  },
  {
    id: 'camera-obscura', name: 'Camera Obscura', text: 'The Giant Camera, a room that shows the ocean on a table\nBuilt in 1946 beside the amusement park Playland at the Beach, dressed up as a camera in 1957\nNational Register of Historic Places since 2001',
    at: [-8320.9, 2625.5], ground: 17.6, r: 4.95, top: 5.5, face: [0.942, 0.335], near: 7, free: true,
    ring: [[-8318.62, 2629.55], [-8316.59, 2623.85], [-8323.18, 2621.5], [-8325.22, 2627.2]], doors: [[-8317.02, 17.6, 2624.99, 109.6]],
    open: () => import('./camera-obscura.js'),
  },
];

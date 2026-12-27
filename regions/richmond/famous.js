// Famous buildings of the Richmond, modelled by hand (docs/work/landmarks.md). Plain numbers only: this list is read when the page starts.
export default [
  {
    id: 'balboa-theatre', name: 'Balboa Theatre', text: '3630 Balboa Street, opened on 27 February 1926\nArchitects: James and Merritt Reid\nA neighborhood cinema that still plays every night under its old neon',
    at: [-6897.05, 2871.12], ground: 55.2, r: 27.4, top: 13.7, face: [0.0628, 0.998],
    over: [[-6890, 2878.1], [-6894.6, 2859.6]],
    ring: [[-6898.42, 2891.93], [-6892.53, 2891.56], [-6892.52, 2891.73], [-6891.29, 2891.65], [-6891.52, 2887.96], [-6886.04, 2887.62], [-6885.81, 2891.31], [-6884.58, 2891.23], [-6884.59, 2891.06], [-6879.80, 2890.76], [-6881.27, 2867.38], [-6881.18, 2867.37], [-6882.23, 2850.55], [-6916.79, 2852.73], [-6915.73, 2869.54], [-6898.94, 2868.49], [-6898.69, 2872.43], [-6899.64, 2872.49]], walls: [[[-6898.42, 2891.93], [-6892.53, 2891.56], [-6892.52, 2891.73], [-6891.29, 2891.65], [-6891.52, 2887.96], [-6886.04, 2887.62], [-6885.81, 2891.31], [-6884.58, 2891.23], [-6884.59, 2891.06], [-6879.80, 2890.76], [-6881.27, 2867.38], [-6881.18, 2867.37], [-6882.23, 2850.55], [-6916.79, 2852.73], [-6915.73, 2869.54], [-6898.94, 2868.49], [-6898.69, 2872.43], [-6899.64, 2872.49]]],
    doors: [[-6888.54, 55.27, 2891.63, 176.4]],
    open: () => import('./balboa-theatre.js'),
  },
  {
    id: 'st-ignatius', name: 'St. Ignatius Church', text: 'Church of the Jesuits and of the University of San Francisco, dedicated on 2 August 1914\nArchitect: Charles J. I. Devlin\nWith their crosses the towers rise 66 metres above Fulton Street',
    at: [-2882.2, 2900.7], ground: 103.5, r: 49, top: 66.8, face: [0.165, 0.9863],
    over: [[-2883, 2900]],
    doors: [[-2875.2, 103.6, 2942.4, 170.5], [-2906.1, 104.9, 2909.5, 260.5]],
    open: () => import('./st-ignatius.js'),
  },
  {
    id: 'temple-emanu-el', name: 'Temple Emanu-El', text: '2 Lake Street, synagogue of Congregation Emanu-El, founded in 1850\nBuilt in 1926 in the Byzantine manner, after the model of the Hagia Sophia\nArchitects: Bakewell and Brown with Sylvain Schnaittacher',
    at: [-3542.66, 1585.02], ground: 66.6, r: 60.2, top: 47, face: [0.0628, 0.998],
    over: [[-3527.4, 1572.9], [-3562.9, 1616.3]],
    ring: [[-3578.74, 1631.31], [-3529.39, 1628.2], [-3518.49, 1627.52], [-3506.28, 1626.75], [-3507.85, 1601.77], [-3508.59, 1585.18], [-3510.86, 1549.06], [-3519.4, 1539.17], [-3539.56, 1540.44], [-3546.79, 1551.32], [-3544.52, 1587.44], [-3543.28, 1602.2], [-3580.42, 1604.66]], walls: [[[-3544.52, 1587.44], [-3533.84, 1586.77], [-3533.08, 1598.85], [-3531.13, 1598.73], [-3531.6, 1591.34], [-3520.92, 1590.67], [-3520.45, 1598.05], [-3518.51, 1597.93], [-3518.22, 1602.42], [-3507.85, 1601.77], [-3508.59, 1585.18], [-3510.86, 1549.06], [-3519.4, 1539.17], [-3539.56, 1540.44], [-3546.79, 1551.32]], [[-3578.74, 1631.31], [-3529.39, 1628.2], [-3527.65, 1628.1], [-3526.12, 1626.67], [-3526.38, 1622.52], [-3541.67, 1623.49], [-3543, 1602.31], [-3580.42, 1604.66]], [[-3521.92, 1626.4], [-3520.22, 1627.63], [-3506.28, 1626.75], [-3506.63, 1621.28], [-3522.19, 1622.26]], [[-3533.07, 1598.95], [-3530.87, 1598.81], [-3530.61, 1603.02], [-3534.1, 1603.24], [-3534.09, 1603.42], [-3543.16, 1603.99], [-3543.45, 1599.5]], [[-3520.69, 1598.17], [-3518.5, 1598.03], [-3518.23, 1602.24], [-3520.43, 1602.38]], [[-3526.85, 1611.78], [-3523.06, 1611.54], [-3523.3, 1607.75], [-3527.09, 1607.99]]],
    doors: [[-3523.87, 66.6, 1628.93, 176.4], [-3506.5, 68.4, 1608.55, 86.4], [-3507.98, 69.2, 1588.45, 86.4], [-3571.31, 62.7, 1631.31, 176.4]],
    open: () => import('./temple-emanu-el.js'),
  },
  {
    id: 'holy-virgin', name: 'Holy Virgin Cathedral', text: '6210 Geary Boulevard, cathedral of the Russian Orthodox Church outside Russia\nBegun in 1961, consecrated in 1977, architect: Oleg N. Ivanitsky\nFive domes of gold mosaic, the cross of the largest rises 38 metres above the street',
    at: [-5868.98, 2382.61], ground: 49.8, r: 27.5, top: 39.4, face: [0.0628, 0.998],
    over: [[-5858.9, 2386.8]],
    ring: [[-5867.58, 2397], [-5849.01, 2395.84], [-5850.68, 2369.34], [-5851.66, 2366.5], [-5856.9, 2366.02], [-5863.49, 2366.44], [-5868.73, 2367.57], [-5869.24, 2370.51]], walls: [[[-5867.58, 2397], [-5849.01, 2395.84], [-5850.68, 2369.34], [-5851.66, 2366.5], [-5856.9, 2366.02], [-5863.49, 2366.44], [-5868.73, 2367.57], [-5869.24, 2370.51]], [[-5869.42, 2396.32], [-5868.77, 2396.28], [-5869.87, 2378.91], [-5870.51, 2378.95]], [[-5887.28, 2397.49], [-5887.25, 2398.09], [-5869.23, 2396.96], [-5869.27, 2396.36]]],
    doors: [[-5858.26, 51.2, 2396.97, 176.4]],
    open: () => import('./holy-virgin.js'),
  },
  {
    id: 'the-thinker', name: 'The Thinker', text: 'Auguste Rodin, bronze\nModelled about 1880 as the poet above the Gates of Hell, cast about 1904\nGiven to the city by Alma de Bretteville Spreckels; in the court of the Legion of Honor since 1924',
    at: [-7116.37, 1902.77], ground: 116.3, r: 2.1, top: 4.2, face: [0.7515, -0.6598], near: 7,
    free: true, walls: [[[-7115.87, 1900.94], [-7114.54, 1902.45], [-7116.87, 1904.6], [-7118.2, 1903.09]]],
    open: () => import('./legion-thinker.js'),
  },
  {
    id: 'legion-of-honor', name: 'Legion of Honor', text: 'California Palace of the Legion of Honor\nOpened on Armistice Day 1924 in memory of the Californians who fell in the First World War\nArchitects: George Applegarth and Henri Guillaume\nAfter the Palais de la Légion d’Honneur in Paris',
    at: [-7136.85, 1920.75], ground: 116.3, r: 54, top: 18.7, face: [0.7515, -0.6598],
    over: [[-7138, 1921.75]],
    open: () => import('./legion-of-honor.js'),
  },
  {
    id: 'legion-forecourt', name: 'Forecourt of the Legion of Honor', text: 'El Cid and Joan of Arc by Anna Hyatt Huntington, bronze\nTwo lions, balustrades of 1924 round the lawns, basin in the middle of the drive',
    at: [-7068.27, 1860.54], ground: 113, r: 62, top: 9.3, face: [0.7515, -0.6598], free: true, walls: [[[-7070.51, 1917.2], [-7065.84, 1916.79], [-7058.43, 1920.03], [-7050.59, 1918.52], [-7044.98, 1912.85], [-7043.55, 1905], [-7046.86, 1897.59], [-7044.93, 1895.14], [-7052.84, 1886.13], [-7055.16, 1888.18], [-7061.45, 1881.04], [-7061.09, 1880.72], [-7054.91, 1887.77], [-7052.57, 1885.73], [-7044.51, 1894.91], [-7046.38, 1897.53], [-7043.07, 1904.94], [-7044.55, 1913.07], [-7050.36, 1918.94], [-7058.48, 1920.5], [-7065.95, 1917.26], [-7070.46, 1917.68]], [[-7063.81, 1879.58], [-7062.08, 1881.54], [-7060.81, 1880.42], [-7062.53, 1878.46]], [[-7098.21, 1893.14], [-7098.13, 1893.23], [-7073.33, 1871.45], [-7073.41, 1871.36]], [[-7071.91, 1870.04], [-7071.83, 1870.13], [-7062.06, 1861.56], [-7062.14, 1861.47]], [[-7124.74, 1855.42], [-7123.73, 1850.85], [-7125.98, 1843.08], [-7123.47, 1835.5], [-7117.12, 1830.67], [-7109.15, 1830.27], [-7102.24, 1834.52], [-7099.55, 1832.92], [-7091.64, 1841.93], [-7093.98, 1843.96], [-7087.71, 1851.13], [-7087.35, 1850.81], [-7093.54, 1843.77], [-7091.22, 1841.71], [-7099.28, 1832.53], [-7102.11, 1834.05], [-7109.03, 1829.81], [-7117.29, 1830.22], [-7123.86, 1835.23], [-7126.46, 1843.07], [-7124.21, 1850.9], [-7125.21, 1855.32]], [[-7086.57, 1853.65], [-7088.29, 1851.69], [-7087.01, 1850.57], [-7085.29, 1852.53]], [[-7104.47, 1886.01], [-7104.54, 1885.92], [-7079.75, 1864.15], [-7079.67, 1864.24]], [[-7078.16, 1862.92], [-7078.24, 1862.83], [-7068.47, 1854.25], [-7068.39, 1854.34]], [[-7109.26, 1850.84], [-7111.13, 1848.71], [-7107.52, 1845.54], [-7105.65, 1847.68]], [[-7057.12, 1908.41], [-7059.87, 1905.29], [-7057.91, 1903.57], [-7055.17, 1906.7]], [[-7030.92, 1827.76], [-7034.76, 1824.81], [-7039.44, 1823.56], [-7044.23, 1824.2], [-7048.42, 1826.62], [-7051.37, 1830.46], [-7052.62, 1835.13], [-7051.98, 1839.93], [-7049.56, 1844.12], [-7045.72, 1847.06], [-7041.05, 1848.31], [-7036.25, 1847.68], [-7032.06, 1845.26], [-7029.12, 1841.42], [-7027.87, 1836.74], [-7028.5, 1831.94]]],
    open: () => import('./legion-forecourt.js'),
  },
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

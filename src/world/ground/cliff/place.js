// Where the cliffs of the Marin side lie: a box in metres (x east, z south) that tools/bake/yards/cliff.mjs measures, and in it the ground that is theirs, from Lime Point below the bridge to Kirby Cove.
export const BOX = { x0: -6496, z0: -2976, w: 1408, h: 384 };
export const SEA = 0.95;
// The ground inside these outlines is drawn by index.js and by nobody else. The side towards the water is open: it runs out to the edge of the box.
// Towards the land the outline keeps to ground that is smooth, so that two surfaces can meet there: behind the path along the rim, below the terrace of Battery Spencer, across the brush of the hillside, and it leaves out the roads, the trees above Kirby Cove and the abutments of the bridge.
export const LAND = [
  // the whole coast, from the spit of Lime Point westwards
  [[-5150, -2560], [-5150, -2668], [-5192, -2684], [-5207, -2694], [-5219, -2695], [-5226.5, -2690], [-5233, -2682], [-5240, -2688], [-5247, -2699], [-5258, -2707], [-5272, -2711], [-5291, -2712], [-5299, -2719], [-5303, -2737], [-5309, -2757], [-5322, -2780], [-5344, -2795], [-5372, -2806], [-5392, -2820], [-5414, -2835], [-5429, -2851], [-5439, -2866], [-5449, -2871], [-5460, -2867], [-5470, -2857], [-5503, -2854], [-5524, -2856], [-5534, -2862], [-5544, -2882], [-5549, -2910], [-5552, -2962],
    [-5788, -2962], [-5806, -2932], [-5824, -2902], [-5838, -2884], [-5843, -2852], [-5849, -2828], [-5862, -2806], [-5884, -2788], [-5903, -2772], [-5930, -2763], [-5960, -2760], [-5986, -2769], [-6012, -2778], [-6040, -2784], [-6070, -2789], [-6100, -2796], [-6132, -2802], [-6200, -2797], [-6262, -2791], [-6300, -2786], [-6309, -2770], [-6340, -2756], [-6371, -2736], [-6384, -2712], [-6381, -2693], [-6374, -2680], [-6386, -2664], [-6402, -2650], [-6416, -2631], [-6426, -2612], [-6432, -2560]],
  // the face of the cut between the road to the bridge and the track along the water
  [[-5266, -2716], [-5250, -2712], [-5240, -2722], [-5240, -2750], [-5249, -2778], [-5252, -2830], [-5252, -2900], [-5251, -2962], [-5276, -2962], [-5276, -2760]],
];
// Where people have built on it (the walk, the terrace and the house of the fog signal station, regions/headlands/lime-point.js): there the ground keeps the surveyed height, without the relief of rock.js.
export const BUILT = [[[-5221.4, -2684.6], [-5219.6, -2685.4], [-5206.3, -2668.8], [-5202.9, -2664.2], [-5194.4, -2662], [-5191.6, -2656], [-5190, -2642], [-5187.5, -2628.5], [-5192, -2627.3], [-5196, -2634], [-5199.6, -2640], [-5204.4, -2661.6], [-5209.2, -2669]]];
// Where sea birds sit and the rock is white with it: x, z, metres around, height from which on.
export const PERCH = [[-5189.5, -2624.5, 6, 3.2], [-6021, -2721, 13, 3.5], [-5200, -2668, 7, 3.5]];
// Rocks in the water that the survey has drowned in its level sheet: x, z, length, width, direction of the length in degrees from east to south, height over the sea. Measured in the aerial pictures.
export const STACKS = [[-6021, -2721, 24, 15, 35, 6.5], [-6003, -2717, 9, 5, 10, 2.2], [-5999, -2724, 4, 3, 0, 1.2], [-5276, -2617, 11, 4.5, -8, 1.6], [-5265, -2617.5, 8, 4, 12, 1.3]];

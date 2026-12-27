// What stands on the sidewalks of the city, by name. public/world/things.bin keeps the names it was made with, so kinds may be added anywhere in this list.
// size: how many strokes and faces the distant version has, see shapes.js (0: up to 6, 1: up to 12, 2: up to 24). model: the detailed one of assets/furniture. label: what the selection calls it. r, h: how wide and high it is. arm: how far it reaches over the road. flat: a plate, which needs no detailed model. room: copies of the detailed model, 72 if not given; near: how far it is used. tints: colours of its cloth, paint or weave, one of which every piece gets by its number in the file (`more`).
export const KINDS = [
  // lamps
  { name: 'light_hyde', size: 1, label: 'Street light', r: 0.16, h: 9.9, arm: 3.0 },
  { name: 'light_painted', size: 1, label: 'Street light', r: 0.16, h: 9.0, arm: 2.5 },
  { name: 'light_straight', size: 1, label: 'Street light', r: 0.16, h: 8.0, arm: 2.2 },
  { name: 'light_lombard', size: 1, label: 'Street light', r: 0.16, h: 9.0, arm: 2.4 },
  { name: 'lamp_concrete', size: 1, label: 'Street light', r: 0.2, h: 8.9, arm: 2.7 },
  { name: 'lamp_twin', size: 1, label: 'Street light', r: 0.18, h: 10.2, arm: 2.8 },
  { name: 'lamp_lantern', size: 0, label: 'Street light', r: 0.2, h: 4.9 },
  { name: 'lamp_acorn', size: 0, label: 'Street light', r: 0.2, h: 4.8 }, { name: 'lamp_acorn_bay', size: 0, label: 'Street light', r: 0.2, h: 4.8 },
  { name: 'lamp_tear', size: 1, label: 'Street light', r: 0.2, h: 8.3, arm: 1.7 },
  { name: 'lamp_tear2', size: 1, label: 'Street light', r: 0.2, h: 8.3, arm: 1.7 },
  { name: 'lamp_bay', size: 1, label: 'Street light', r: 0.2, h: 8.3, arm: 1.7 }, // the Embarcadero's
  { name: 'lamp_globes', size: 1, label: 'Path of Gold lamp', r: 0.3, h: 10.0 },
  { name: 'lamp_dragon', size: 1, label: 'Dragon lamp', r: 0.25, h: 6.4 },
  { name: 'lamp_lot', size: 0, label: 'Parking lot light', r: 0.25, h: 7.3, arm: 0.8 }, { name: 'lamp_lot2', size: 0, label: 'Parking lot light', r: 0.25, h: 7.3, arm: 0.8 }, // tools/bake/lots.mjs
  // wooden poles
  { name: 'pole_light', size: 2, label: 'Utility pole', r: 0.2, h: 10.8, arm: 2.6 },
  { name: 'pole_plain', size: 2, label: 'Utility pole', r: 0.2, h: 11.4 },
  { name: 'pole_transformer', size: 2, label: 'Utility pole', r: 0.2, h: 12.0 },
  { name: 'pole_trolley', size: 0, label: 'Pole for the trolley wires', r: 0.14, h: 8.4 },
  // signals and signs
  { name: 'signal_post', size: 0, label: 'Traffic signal', r: 0.12, h: 4.4 },
  { name: 'signal_head', size: 0, label: 'Traffic signal', r: 0.2, h: 1.1 },
  { name: 'signal_hung', size: 0, label: 'Traffic signal', r: 0.2, h: 1.1 },
  { name: 'walk_head', size: 0, label: 'Walk signal', r: 0.2, h: 0.5 },
  { name: 'signal_arm5', size: 1, label: 'Traffic signal', r: 0.16, h: 7.2, arm: 5.1 },
  { name: 'signal_arm7', size: 1, label: 'Traffic signal', r: 0.16, h: 7.2, arm: 7.1 },
  { name: 'signal_arm9', size: 1, label: 'Traffic signal', r: 0.16, h: 7.2, arm: 9.1 },
  { name: 'stop_sign', size: 0, label: 'Stop sign', r: 0.35, h: 3.1 },
  { name: 'name_post', size: 0, label: 'Street name sign', r: 0.45, h: 3.2 },
  { name: 'anchor', size: 0, label: '', r: 0, h: 8.0, flat: true }, // nothing to see: a lamp of the home sheet, which is built elsewhere, that carries ropes
  { name: 'stop_pole', size: 0, label: 'Bus stop', r: 0.2, h: 3.2 },
  { name: 'shelter', size: 2, label: 'Bus shelter', r: 2.1, h: 2.9 },
  // small things
  { name: 'hydrant_low', size: 0, label: 'Fire hydrant', r: 0.25, h: 0.8 },
  { name: 'hydrant_high', size: 0, label: 'Fire hydrant', r: 0.3, h: 0.9 },
  { name: 'hydrant_high_red', size: 0, label: 'Fire hydrant', r: 0.3, h: 0.9 },
  { name: 'hydrant_high_black', size: 0, label: 'Fire hydrant', r: 0.3, h: 0.9 },
  { name: 'fire_alarm_box', size: 0, label: 'Fire alarm box', r: 0.2, h: 1.6 }, { name: 'fire_alarm_flap', size: 0, label: 'Fire alarm box', r: 0.2, h: 1.6 },
  { name: 'parking_meter', size: 0, label: 'Parking meter', r: 0.12, h: 1.4, room: 128 },
  { name: 'pay_station', size: 0, label: 'Parking pay station', r: 0.2, h: 1.7 },
  { name: 'bike_rack', size: 0, label: 'Bike rack', r: 0.4, h: 0.9 },
  { name: 'news_rack', size: 0, label: 'News rack', r: 0.7, h: 1.3 },
  { name: 'litter_bin', size: 0, label: 'Trash can', r: 0.35, h: 1.1 },
  { name: 'bin_concrete', size: 0, label: 'Trash can', r: 0.35, h: 1.1 },
  { name: 'letterbox', size: 0, label: 'Mailbox', r: 0.35, h: 1.3 },
  { name: 'traffic_cabinet', size: 0, label: 'Signal cabinet', r: 0.45, h: 1.6 },
  { name: 'utility_cabinet', size: 0, label: 'Utility cabinet', r: 0.45, h: 1.3 },
  { name: 'bench_wood', size: 0, label: 'Bench', r: 0.9, h: 0.9 },
  { name: 'fountain', size: 0, label: 'Drinking fountain', r: 0.25, h: 1.0 },
  // what cafés put out, set out by cafe.js
  { name: 'chair_bistro', size: 0, label: 'Café chair', r: 0.25, h: 0.88, room: 168, tints: ['#8a6844', '#6e4a30', '#2f4a3c', '#8c2f28', '#33475c', '#c9c2b0'] },
  { name: 'chair_steel', size: 1, label: 'Café chair', r: 0.25, h: 0.86, room: 168, tints: ['#8f9698', '#a13a2c', '#2d5f6a', '#c79a34', '#d8d5ca', '#2a2c2d'] },
  { name: 'chair_wicker', size: 1, label: 'Café chair', r: 0.25, h: 0.92, room: 168, tints: ['#24433a', '#7a2a26', '#26384f', '#2b2b29'] },
  { name: 'cafe_round', size: 0, label: 'Café table', r: 0.32, h: 0.75, room: 120 },
  { name: 'cafe_square', size: 0, label: 'Café table', r: 0.36, h: 0.75, room: 120 },
  { name: 'cafe_parasol', size: 1, label: 'Parasol', r: 1.05, h: 2.6, near: 88, room: 96, tints: ['#d3c9b0', '#9c2b24', '#2f5747', '#26405c', '#bd7f33', '#3a3a38'] },
  { name: 'cafe_planter', size: 0, label: 'Planter', r: 0.55, h: 0.9, tints: ['#2f3330', '#6b4a35', '#7c7f7a', '#33473d'] },
  { name: 'menu_board', size: 0, label: 'Menu board', r: 0.32, h: 0.98, room: 40 },
  { name: 'parklet', size: 2, label: 'Parklet', r: 2.9, h: 1.1, near: 72, room: 20 },
  { name: 'parklet_roof', size: 2, label: 'Parklet', r: 2.9, h: 2.75, near: 96, room: 20 },
  // in the retaining walls of hillside lots, see tools/bake/ground/lotwalls.mjs
  { name: 'wall_garage', size: 0, label: 'Garage door', r: 1.5, h: 2.35, room: 24, tints: ['#cfc8b8', '#8c918f', '#6b4b36', '#445a50', '#7b8c9b', '#b4ada0', '#e0ddd3'] },
  { name: 'wall_garage_boards', size: 0, label: 'Garage door', r: 1.5, h: 2.35, room: 24, tints: ['#8a6a4c', '#5f4532', '#3f4f47', '#6d726f', '#c3b9a4'] },
  // locked to the racks (assets/furniture/bikes.js); which rack has one is decided by tools/bake/things.mjs
  { name: 'bicycle', size: 2, label: 'Bicycle', r: 0.35, h: 1.06, near: 64, steps: [0.11, 0.55, 1], room: 96, tints: ['#212426', '#33455c', '#9ea3a6', '#59361c', '#29544d', '#9e1f1a', '#dbdbd4', '#4d7a99', '#c7611a'] },
  { name: 'bicycle_rent', size: 2, label: 'Rented e-bike', r: 0.35, h: 1.05, near: 64, steps: [0.11, 0.55, 1], room: 48, tints: ['#131415', '#0d299e', '#ccd1d4'] },
  { name: 'scooter_rent', size: 0, label: 'Shared e-scooter', r: 0.3, h: 1.18, near: 64, steps: [0.11, 0.55, 1], room: 48, tints: ['#0a8085', '#0d7078', '#1a8c8c'] },
];
export const BESIDE = 0.14; // metres from the plane of a bike rack to the wheels of what leans on it
const at = new Map(KINDS.map((k, i) => [k.name, i])); export const id = name => { const i = at.get(name); if (i === undefined) throw new Error('no such thing: ' + name); return i; };

// What stands on the sidewalks of the city, by name. public/world/things.bin keeps the names it was made with, so kinds may be added anywhere in this list.
// size: how many strokes and faces the distant version has, see shapes.js (0: up to 6, 1: up to 12, 2: up to 24). model: the detailed one of assets/furniture. label: what the selection calls it. r, h: how wide and high it is. arm: how far it reaches over the road. flat: a plate, which needs no detailed model. room: copies of the detailed model, 72 if not given; near: how far it is used.
export const KINDS = [
  // lamps
  { name: 'light_hyde', size: 1, label: 'Street light', r: 0.16, h: 9.9, arm: 3.0 },
  { name: 'light_painted', size: 1, label: 'Street light', r: 0.16, h: 9.0, arm: 2.5 },
  { name: 'light_straight', size: 1, label: 'Street light', r: 0.16, h: 8.0, arm: 2.2 },
  { name: 'light_lombard', size: 1, label: 'Street light', r: 0.16, h: 9.0, arm: 2.4 },
  { name: 'lamp_concrete', size: 1, label: 'Street light', r: 0.2, h: 8.9, arm: 2.7 },
  { name: 'lamp_twin', size: 1, label: 'Street light', r: 0.18, h: 10.2, arm: 2.8 },
  { name: 'lamp_lantern', size: 0, label: 'Street light', r: 0.2, h: 4.9 },
  { name: 'lamp_acorn', size: 0, label: 'Street light', r: 0.2, h: 4.8 },
  { name: 'lamp_tear', size: 1, label: 'Street light', r: 0.2, h: 8.3, arm: 1.7 },
  { name: 'lamp_tear2', size: 1, label: 'Street light', r: 0.2, h: 8.3, arm: 1.7 },
  { name: 'lamp_globes', size: 1, label: 'Path of Gold lamp', r: 0.3, h: 10.0 },
  { name: 'lamp_dragon', size: 1, label: 'Dragon lamp', r: 0.25, h: 6.4 },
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
  { name: 'fire_alarm_box', size: 0, label: 'Fire alarm box', r: 0.2, h: 1.6 },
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
];
const at = new Map(KINDS.map((k, i) => [k.name, i])); export const id = name => { const i = at.get(name); if (i === undefined) throw new Error('no such thing: ' + name); return i; };

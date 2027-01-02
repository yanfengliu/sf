// Where the harbours are, and the watch for somebody coming near one: nothing else of them is loaded before that.
export const REACH = 2600;
export const HARBOURS = {
  west: { at: [-2140, -590], r: 360, wood: false, seed: 11 }, // the West Yacht Harbor of the Marina, with the light on its jetty
  east: { at: [-1250, -590], r: 190, wood: true, seed: 23 }, // Gashouse Cove
  south: { at: [2880, 2390], r: 210, wood: false, seed: 37 }, // South Beach Harbor at Pier 40
  creek: { at: [2100, 3250], r: 180, wood: true, seed: 53, homes: true }, // the floating homes of Mission Creek
  clipper: { at: [4340, -1599], r: 200, wood: true, seed: 71 }, // Treasure Island Yacht Harbor in Clipper Cove
};
export async function open(sf, soft = true) {
  const near = () => { const e = sf.eye ?? sf.engine.camera.position; return Object.values(HARBOURS).some(o => Math.hypot(e.x - o.at[0], e.z - o.at[1]) - o.r < REACH); };
  let move = null, coming = null;
  const load = () => coming ??= import('./index.js').then(async m => { move = await m.open(sf, soft); }).catch(e => console.error('[sf] harbours', e));
  if (!soft && near()) await load();
  return () => { if (move) move(); else if (near()) load(); };
}

// What only the page itself can put up (regions/README.md, landmarks.js): the 30,000 graves of the National Cemetery as copies of one stone.
// In the helper `ctx.e` throws, which hands the set to the page (landmarks/sets.js); nothing of the cemetery is loaded before somebody comes within 1.6 km.
export default ctx => {
  const engine = ctx.e; let asked = false;
  engine.sets.push({ main() { const p = engine.camera.position; if (asked || Math.hypot(p.x + 3900, p.z - 220) > 1600) return; asked = true; import('./cemetery/open.js').then(m => m.open(engine, ctx)).catch(e => console.error('[cemetery]', e)); }, shadow() {} });
};

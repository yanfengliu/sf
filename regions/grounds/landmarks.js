// What only the page can put up (regions/README.md): the pieces of the empty playgrounds and the things on the golf courses, as copies (field.js).
// In the helper `ctx.e` throws, which hands the set to the page (landmarks/sets.js); the code comes when the city has started.
export default ctx => {
  const engine = ctx.e; let frames = 0;
  engine.sets.push({ main() { if (++frames === 90) import('./play/open.js').then(m => m.open(engine)).catch(e => console.error('[playgrounds]', e)); if (frames === 120) import('./golf/open.js').then(m => m.open(engine)).catch(e => console.error('[golf]', e)); }, shadow() {} });
};

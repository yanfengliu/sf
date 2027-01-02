// The cliff of Point Lobos, the rock before the Sutro Baths and the Seal Rocks are ground now, not things that stand on it: shape from the laser survey, rock by rule (src/world/ground/cliff/lands-end.js). Here they only keep their names and their places for whoever clicks on them or looks for them.
const nothing = (ctx, x, y, z) => { const G = ctx.geo(); G.use(0x3a332a); G.tri(x, y, z, x + 0.02, y, z, x, y, z + 0.02); ctx.put('place', G); }; // one grain, deep in the rock
export const cliff = ctx => nothing(ctx, -8303, 2, 2324);
export const island = ctx => nothing(ctx, -8372, 0, 2466);
export const seals = ctx => nothing(ctx, -8612, 0, 2380);

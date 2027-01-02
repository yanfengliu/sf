// The flat three floors up over Lombard Street, west of Hyde: what its files share. The numbers of its rooms in the plan, and the tools to move its furniture with.
// Places are millimetres of the plan, as furnish.js writes them: [x, z], heights above the floor.
export const KITCHEN = 12, HALL = 8, LIVING = 9, DINING = 10;
export const near = (list, kind, x, z) => list.filter(p => p.kind === kind).reduce((a, p) => { const d = Math.hypot(p.at[0] - x, p.at[1] - z); return !a || d < a[0] ? [d, p] : a; }, null)?.[1];
export function tools(L) {
  const { P, W, F } = L;
  const all = F.pieces, rm = p => { const i = all.indexOf(p); if (i >= 0) all.splice(i, 1); return p; }, in_ = id => all.filter(p => p.room === id), add = (room, kind, at, n, w, d, h, more = {}) => { const p = { kind, room, k: P.zones[room].k, at, n, w, d, h, y: 0, v: 0.37, ...more }; all.push(p); return p; };
  const seat = (p, at, n = p.n, more = {}) => { const u = F.uses.find(u => u.on && u.room === p.room && Math.hypot(u.at[0] - p.at[0], u.at[1] - p.at[1]) < 5); p.at = at; p.n = n; if (u) Object.assign(u, { at: at.slice(), n }, more); return p; }, use = (room, kind, at, n, more) => F.uses.push({ id: F.uses.length, kind, room, unit: P.zones[room].home, at, n, places: 1, piece: null, ...more });
  return { L, P, W, F, all, rm, in_, add, seat, use, near };
}

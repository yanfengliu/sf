import { sampler } from './record.js';

// The late workers need the same city grid. A Blob carries one immutable copy
// even without cross-origin isolation. Only the city field of land.bin travels.
export function shareGrid({ x0, z0, res, W, H, k, b, a }) {
  if (a instanceof Uint16Array) return { x0, z0, res, W, H, k, b, a: new Blob([a]) };
  return null;
}

// The first worker and still views start before the grid is available.
// They read it themselves, as does a worker unable to open the shared copy.
export async function heightsFrom(grid, file) {
  if (grid) {
    try {
      const a = new Uint16Array(await grid.a.arrayBuffer());
      if (a.length === grid.W * grid.H) return sampler({ ...grid, a });
    } catch {}
  }
  const [l] = await file('land.bin', (it, k) => k === 'city');
  return sampler({ ...l, a: l.data.city.array });
}

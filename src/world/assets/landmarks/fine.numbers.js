// What a style of a landmark says to the near version of its building (fine.js, which explains every number) as the twelve numbers that its shader reads.
export const KIND = { stone: 1, granite: 2, bronze: 3, copper: 4, pane: 5 };
// The twelve numbers of a style, as the shader reads them.
export function numbers({ of, bed = 0, pit = 0, sand = 0, size = 6, show = 0.6, rub = 0, lump = 0.6, green = null, wax = 0.6, hands = null, own: free = null, soot = 0, grow = 0, lichen = 0, long = 0, groove = 0, mortar = 0, chip = 0, foot = null } = {}) {
  const k = KIND[of]; if (!k) throw new Error(`fine: nobody knows "${of}", only ${Object.keys(KIND).join(', ')}`); if (free) { if (free.length > 11) throw new Error('fine: at most eleven numbers of its own'); return [k, ...free, ...Array(11 - free.length).fill(0)]; } // a surface with a program of its own (fine.copper.js, fine.pane.js) packs its numbers as it likes
  const run = 2 * Math.round((green ?? 0) * 15), own = k === 1 ? [bed, pit, sand + run] : k === 2 ? [size / 1000, show, rub + run] : [lump, green ?? 0.4, wax], [y, far] = (k === 3 ? hands : foot) ?? [0, 0];
  return [k, ...own, soot, grow, lichen, long, k === 3 ? 0 : groove, k === 3 ? 0 : mortar + Math.round(chip * 15) * 2, y, far]; // mortar and chip share a number: the whole twos are fifteenths of chip; so do sand or rub and green
}

// Where each letter lies on the sheet follows from the sizes alone: tallest first, in rows. The tool that draws the sheet and the helpers that write with it both ask here.
export function place(sizes, W) {
  const order = sizes.map((_, i) => i).sort((a, b) => sizes[b][1] - sizes[a][1] || sizes[b][0] - sizes[a][0] || a - b), out = new Array(sizes.length); let x = 0, y = 0, row = 0;
  for (const i of order) { const [w, h] = sizes[i]; if (x + w > W) { x = 0; y += row; row = 0; } out[i] = [x, y]; x += w; row = Math.max(row, h); } return { at: out, height: y + row };
}

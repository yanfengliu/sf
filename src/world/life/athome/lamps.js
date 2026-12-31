// What burns in the homes of a house after dark besides what their people need: the kitchen somebody has just left, a lamp in the hall, the one lamp of a home whose people are out for the evening. With nothing but what is needed a street would be half as light as it is in life.
//   leftOn(rooms, lived, need, state, share, seed, glow, made)      adds to need and answers it
//   rooms: [{ id, home, name }]; lived: Set of the homes somebody lives in; need: Map room → 0 … 4 as lamps() in link.js gives it, 0: somebody sleeps there; state: Map home → 1 whoever is there sleeps, 2 somebody is up; missing: nobody is at home
//   share: how many windows of the city burn at this hour (homesLit in ../../buildings/lights.js); seed: number of the house
//   glow: room → from which share on the panes that stand for it from afar are lit (glowOf in ../../buildings/lights.js), undefined for a room without windows. So a lamp is left on only where one has seen light from afar, and does not go on or off when one comes near
//   made: the panes have their numbers from tools/life/athome.mjs --panes, which has gone by the rule below when it chose them. Then the pane itself says whether a lamp is left on
// Pure. Every room has a chance of its own, and the share falls through the night: so the lamps go out one after the other, each at its own moment, and none comes back.
const LEFT = [[/hall|stair|kitchen|entry/, 1], [/living|family|studio|dining|nook|sun/, .8], [/study/, .5], [/bed|guest|bath|wc|laundry/, .3]], UP = .75, OUT = .8, NIGHT = .06; // times share: a room while somebody is up, a home while everybody is out; and a room of a home that sleeps
const chance = (...a) => { let h = 2166136261; for (const v of a) { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; } return (h >>> 0) / 4294967296; };
const weight = name => LEFT.find(([re]) => re.test(name))?.[1] ?? 0;

export function leftOn(rooms, lived, need, state, share, seed, glow = () => undefined, made = false) {
  const out = new Map(); for (const r of rooms) {
    if (!lived.has(r.home) || need.has(r.id)) continue; const g = glow(r); if (made && g !== undefined) { if (g <= share) need.set(r.id, 1); continue; } const w = weight(r.name), s = state.get(r.home), c = g ?? chance(seed, r.id, 5); if (s) { if (c < w * (s === 2 ? UP * share : NIGHT)) need.set(r.id, 1); continue; }
    if (w >= .8) { const o = out.get(r.home); if (!o) out.set(r.home, [c, r.id, 1]); else { o[2]++; if (c < o[0]) { o[0] = c; o[1] = r.id; } } }
  }
  for (const [c, id, k] of out.values()) if (c < 1 - (1 - OUT * share) ** (1 / k)) need.set(id, 1); return need; // of k rooms the first to light up: as many homes as if one lot had been drawn for each
}

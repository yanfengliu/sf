// What every landmark may declare, on the page (context.js) as well as in a helper (recorder.js).
const RED = [4.35, 0.10, 0.015]; // aviation red for a brightness of one
export class Shines {
  lights = { beams: [], discs: [], posts: [], ropes: [] };
  // ---- What shines after dark, declared beside the geometry it belongs to; ../../things/floods.js hands it to the engine. Places are world coordinates (frame().w in parts.js gives them), strengths candelas, colours the numbers of KELVIN in engine/lamps.table.js or [r, g, b].
  // A floodlight at `from` that points at `to`. wide: tangent of half its opening. It throws no shadows, so put it where nothing stands in its way.
  flood(from, to, { cd = 40000, tone = 0, wide = 0.2, reach = 0 } = {}) { const d = to.map((v, i) => v - from[i]), l = Math.hypot(...d); this.lights.beams.push({ at: from, dir: d.map(v => v / l), cone: true, cd, tone, wide, reach: reach || l * 1.7 }); }
  // A lamp inside a lantern, a belfry or a loggia: shines in all directions. seen: radius of the lamp itself, if one can look into it.
  glow(at, { cd = 200, tone = 3, reach = 12, seen = 0 } = {}) { this.lights.beams.push({ at, dir: [0, -1, 0], cone: false, cd, tone, wide: 0, reach }); if (seen) this.beacon(at, { cd, tone, size: seen, late: true }); }
  // A lamp that is only seen itself: beacons on towers and lighthouses. every: seconds between two flashes, 0 burns steadily. late: comes on with the street lamps instead of at sunset.
  beacon(at, { cd = 32, tone = RED, every = 0, size = 0.12, late = false } = {}) { this.lights.discs.push({ at, cd, tone, every, size, late }); }
  // A street lamp of one of the kinds in ../../things/lamps.job.js: x, y, z of its foot, turned like all things (its arm points along -z at 0).
  lamp(kind, x, y, z, yaw = 0) { this.lights.posts.push([kind, x, y, z, yaw]); }
  // A string of small lamps (engine/ropes.js). at: metres along the work it belongs to, cd: candelas per metre, every: metres from lamp to lamp, size: how long each is, still: takes no part in the moving picture.
  rope(a, b, at, cd, { every = 0.305, size = 0.06, still = false } = {}) { this.lights.ropes.push({ a, b, at, cd, every, size, still }); }
}

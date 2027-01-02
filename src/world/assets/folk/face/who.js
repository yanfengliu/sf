// What the skin of somebody is like near the lens, by rule: from what the body says of itself (sex, age, the tone of its skin) and from chance that is always the same for the same body.
const { min, max } = Math, clamp = x => min(1, max(0, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// Whether lashes grow as hairs (lashes.js). If not, the painted ones stay
export const GROWN = true;
// The same for the hairs of brows, of the edge of the hair and those that stand off it (hair.js)
export const HAIRS = true;
export const chance = (k, n) => { let t = Math.imul(k + 1, 0x9E3779B1) ^ Math.imul(n + 7, 0x85EBCA6B); t = Math.imul(t ^ t >>> 15, 0x2C1B3C6D); t = Math.imul(t ^ t >>> 13, 0x297A2D39); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
// tone, bright: how the skin is in their pictures, and how bright. skin: how rough it is, how old (0 to 1), how oily, how easily it reddens. more: freckles, spots of age, how dark it is, a number of its own. beard: how much stubble a shaved man has today (the older, the paler)
const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
export function traits(it, k) {
  const child = !!it.child || /Child/.test(it.id), her = it.sex === 'f' || /Female/.test(it.id), age = it.age ?? 30, old = child ? 0 : ease(26, 66, age), tone = it.tone ?? [.5, .3, .2] /* as the bodies do, assemble.js */, l = lum(tone), dark = 1 - ease(.07, .27, l), rosy = Math.min(1, Math.max(.3, (tone[0] / tone[1] - 1.2) / .55)) /* skin that is golden and not rosy reddens less */, r = n => chance(k, n);
  return { k, child, her, age, old, dark, tone, bright: l, beard: child || her ? 0 : (r(8) < .55 ? .35 + .6 * r(9) : .12) * (1 - .4 * old), skin: [child ? .30 : (her ? .82 : 1.0) + .30 * old + .20 * (r(1) - .5), old, child ? .30 : clamp(.42 + .40 * r(2) + (her ? 0 : .12) - .18 * old), (child ? .75 : .35 + .55 * r(3)) * rosy], more: [dark < .55 && r(4) < (child ? .5 : .32) ? .35 + .65 * r(5) : 0, dark < .8 ? ease(48, 68, age) * (.5 + .5 * r(6)) : 0, dark, r(7)] }; }

// The typefaces of the signs. All of them carry the SIL Open Font License 1.1 (github.com/google/fonts, folder ofl/). Only drawn letters reach the page, never the font files: tools/bake/houses/type.mjs.
import { TRADES } from '../trades.js'; import { EXTRA, HAN } from './han.js';
const ALL = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') + 'ÀÁÇÈÉÊÍÑÓÖÚÜàáâäçèéêíïñóôöúü’‘“”·–•°½®', CAPS = ALL.replace(/[a-zà-ü]/g, '');
// id: [family, weight, letters, bolder]    bolder: how far the edge moves outward, in 1/48 em
export const FACES = {
  sans: ['Arimo', 700, ALL], cond: ['Oswald', 600, ALL], heavy: ['Anton', 400, ALL], round: ['Fredoka', 600, ALL], geo: ['Josefin Sans', 600, ALL], serif: ['Playfair Display', 700, ALL], roman: ['Cinzel', 700, CAPS], fat: ['Abril Fatface', 400, ALL], west: ['Rye', 400, CAPS],
  slab: ['Alfa Slab One', 400, ALL], script: ['Lobster', 400, ALL], brush: ['Pacifico', 400, ALL], formal: ['Parisienne', 400, ALL], deco: ['Limelight', 400, CAPS], hand: ['Caveat Brush', 400, ALL],
};
// Chinese characters: every one that a trade, a known name or a name on the open map needs. extra: the names of the map (shops.bin).
export const hanOf = extra => [...new Set([...Object.values(TRADES).flatMap(t => t.zh), ...Object.values(HAN), EXTRA, ...extra].join(''))].filter(c => /[\u4e00-\u9fff]/.test(c)).sort();
export const HAN_FACES = { kai: ['LXGW WenKai TC', 700], ming: ['Noto Serif TC', 900] }, OTHER = { hangul: ['Noto Sans KR', 700, /[\uac00-\ud7a3]/], kana: ['Noto Sans JP', 700, /[\u3040-\u30ff]/], cyr: ['Arimo', 700, /[\u0400-\u04ff]/] };

// Lettering of the work vehicles, drawn once in the page: plates whose letter group the state never issues, plain weights and numbers, no names and no logos.
import { decal } from '../../decals.js';
import { AT, KEY, W, H } from './work/letters.js';

const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
// One line that fills a width at a given height of its capitals.
function line(c, text, x, base, w, cap, color, font = 'bold', face = SANS) { c.font = `${font} 100px ${face}`; const m = c.measureText('H'), size = cap / ((m.actualBoundingBoxAscent || 71.6) / 100); c.font = `${font} ${size}px ${face}`; const k = w / c.measureText(text).width; c.save(); c.translate(x, base); c.scale(k, 1); c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(text, 0, 0); c.restore(); }
const faint = (c, w, h, rgb) => { c.fillStyle = `rgba(${rgb},0.012)`; c.fillRect(0, 0, w, h); }; // ink on paint: the ground is the ink's own colour, nearly transparent, so that the edges stay clean from afar
// Plate of a lorry: one figure, a letter, five figures.
const plate = text => (c, w, h) => { c.fillStyle = '#d9dcdb'; c.beginPath(); c.roundRect(0, 0, w, h, 5); c.fill(); c.strokeStyle = '#b4b9b8'; c.lineWidth = 1.2; c.strokeRect(2, 2, w - 4, h - 4); line(c, 'California', w * 0.27, h * 0.215, w * 0.46, h * 0.125, '#a02c33', 'italic 700', 'Georgia, "Times New Roman", serif'); line(c, text, w * 0.075, h * 0.83, w * 0.85, h * 0.50, '#26315e', '700', '"Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif'); c.fillStyle = '#c9a53a'; c.fillRect(w * 0.84, h * 0.07, w * 0.09, h * 0.10); c.fillStyle = '#8d8f8e'; for (const x of [0.15, 0.80]) for (const y of [0.10, 0.92]) { c.beginPath(); c.arc(w * x, h * y, 1.9, 0, 7); c.fill(); } };
const weights = (number, load) => (c, w, h) => { faint(c, w, h, '34,36,40'); line(c, number, 4, 14, 92, 9.5, '#222428'); line(c, load, 4, 29, 118, 9.5, '#222428'); };
const DRAW = {
  plateA: plate('8O41736'), plateB: plate('7Q20954'), plateC: plate('9I63081'), plateD: plate('6Q28045'),
  dot: weights('CA 0418296', 'GVWR 14,500 LB'), dotB: weights('CA 0385172', 'GVWR 19,500 LB'), dotC: weights('CA 0402683', 'GVWR 58,000 LB'),
  // garbage truck: warnings and its number; taxi: the lamp on its roof and its number
  keep(c, w, h) { faint(c, w, h, '20,20,22'); line(c, 'KEEP BACK 50 FEET', 5, 19, w - 10, 14.5, '#16171a', '900'); },
  clear(c, w, h) { faint(c, w, h, '20,20,22'); line(c, 'STAY CLEAR WHILE LOADING', 5, 13, w - 10, 9.5, '#16171a', '700'); },
  unit(c, w, h) { faint(c, w, h, '20,20,22'); line(c, '2417', 6, 28, w - 12, 22, '#16171a', '900'); },
  holes(c, w, h) { faint(c, w, h, '26,24,22'); c.fillStyle = '#1d1b19'; for (let j = -1; j < 6; j++) for (let i = -1; i < 6; i++) { c.beginPath(); c.arc(0.5 + (i + (j & 1) / 2 + 0.25) * 9, 0.5 + (j + 0.5) * 8, 3.05, 0, 7); c.fill(); } }, // punched sheet, one tile of 36 x 32 dots that repeats
  taxi(c, w, h) { faint(c, w, h, '20,20,22'); line(c, 'TAXI', 8, 34, w - 16, 26, '#16171a', '900'); },
  name(c, w, h) { faint(c, w, h, '20,20,22'); line(c, 'FOGHORN CAB', 5, 35, w - 10, 30, '#16171a', '900'); }, // a company that does not exist; its number is one of those kept free for films
  call(c, w, h) { faint(c, w, h, '20,20,22'); line(c, '415 555-0147', 4, 22, w - 8, 18, '#16171a', '700'); },
  city(c, w, h) { faint(c, w, h, '20,20,22'); line(c, 'SAN FRANCISCO TAXICAB', 3, 11.5, w - 6, 9.2, '#16171a', '700'); },
  cab(c, w, h) { faint(c, w, h, '20,20,22'); line(c, '1047', 5, 26, w - 10, 20, '#16171a', '900'); },
};
export const draw = () => decal(KEY, W, H, c => { for (const k in DRAW) { const [x, y, w, h] = AT[k]; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); DRAW[k](c, w, h); c.restore(); } });

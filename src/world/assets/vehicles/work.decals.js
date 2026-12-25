// Lettering of the work vehicles, drawn once in the page: plates whose letter group the state never issues, plain weights and numbers, no names and no logos.
import { decal } from '../../decals.js';
import { AT, KEY, W, H } from './work/letters.js';

const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
// One line that fills a width at a given height of its capitals.
function line(c, text, x, base, w, cap, color, font = 'bold', face = SANS) { c.font = `${font} 100px ${face}`; const m = c.measureText('H'), size = cap / ((m.actualBoundingBoxAscent || 71.6) / 100); c.font = `${font} ${size}px ${face}`; const k = w / c.measureText(text).width; c.save(); c.translate(x, base); c.scale(k, 1); c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(text, 0, 0); c.restore(); }
const faint = (c, w, h, rgb) => { c.fillStyle = `rgba(${rgb},0.012)`; c.fillRect(0, 0, w, h); }; // ink on paint: the ground is the ink's own colour, nearly transparent, so that the edges stay clean from afar
// Plate of a lorry: one figure, a letter, five figures.
const plate = text => (c, w, h) => { c.fillStyle = '#d9dcdb'; c.beginPath(); c.roundRect(0, 0, w, h, 5); c.fill(); c.strokeStyle = '#b4b9b8'; c.lineWidth = 1.2; c.strokeRect(2, 2, w - 4, h - 4); line(c, 'California', w * 0.27, h * 0.215, w * 0.46, h * 0.125, '#a02c33', 'italic 700', 'Georgia, "Times New Roman", serif'); line(c, text, w * 0.075, h * 0.83, w * 0.85, h * 0.50, '#26315e', '700', '"Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif'); c.fillStyle = '#c9a53a'; c.fillRect(w * 0.84, h * 0.07, w * 0.09, h * 0.10); c.fillStyle = '#8d8f8e'; for (const x of [0.15, 0.80]) for (const y of [0.10, 0.92]) { c.beginPath(); c.arc(w * x, h * y, 1.9, 0, 7); c.fill(); } };
const DRAW = {
  plateA: plate('8O41736'), plateB: plate('7Q20954'), plateC: plate('9I63081'),
  dot(c, w, h) { faint(c, w, h, '34,36,40'); line(c, 'CA 0418296', 4, 14, 92, 9.5, '#222428'); line(c, 'GVWR 14,500 LB', 4, 29, 118, 9.5, '#222428'); },
};
export const draw = () => decal(KEY, W, H, c => { for (const k in DRAW) { const [x, y, w, h] = AT[k]; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); DRAW[k](c, w, h); c.restore(); } });

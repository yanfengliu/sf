// Prints the newspaper (news.js) away from the page, hands the finished sheet over dot by dot and ends. Dots and not a picture of the canvas: what a canvas holds on the graphics card goes with the helper that drew it, and where the page took it up a moment later the paper was black.
import { print, WIDE, HIGH } from './news.js';
const wide = WIDE * 3, g = new OffscreenCanvas(wide, HIGH).getContext('2d', { willReadFrequently: true }); print(g); const dots = g.getImageData(0, 0, wide, HIGH).data.buffer; postMessage([dots, wide, HIGH], [dots]); close();

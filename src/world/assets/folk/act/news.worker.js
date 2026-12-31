// Prints the newspaper (news.js) away from the page, hands the finished sheet over as a picture and ends.
import { print, WIDE, HIGH } from './news.js';
const c = new OffscreenCanvas(WIDE * 3, HIGH); print(c.getContext('2d')); const sheet = c.transferToImageBitmap(); postMessage(sheet, [sheet]); close();

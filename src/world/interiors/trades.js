// What a shop of each trade is like inside. The names are those of the fronts (../buildings/trades.js), so the room fits the sign over the door.
//   as    which furniture stands there (SHOP in sales.js)
//   back  share of the depth that lies behind the sales room: kitchen, store, treatment rooms
//   deep  how deep such a shop wants to be, against the width of its front
//   most  m² of the sales room at most, what is left becomes more rooms behind it
import { rng } from '../buildings/geo.js';
const T = (as, back = 0.18, deep = 2.4, most = 160) => ({ as, back, deep, most });
export const FIT = {
  shop: T('gift'), market: T('grocery', 0.18, 3.2, 1400), produce: T('grocery', 0.16, 2.6, 400), butcher: T('deli', 0.26), liquor: T('liquor', 0.18), bakery: T('bakery', 0.34), cafe: T('cafe', 0.2), icecream: T('bakery', 0.26),
  restaurant: T('restaurant', 0.3, 2.8, 260), asian: T('restaurant', 0.32, 2.8, 260), pizza: T('restaurant', 0.3), taqueria: T('cafe', 0.32), fastfood: T('cafe', 0.34), bar: T('bar', 0.16, 2.8, 220),
  clothes: T('clothes', 0.15, 2.4, 320), shoes: T('shoes', 0.24), jewelry: T('jewelry', 0.22, 2, 90), books: T('books', 0.12, 2.6, 260), gifts: T('gift', 0.15, 2.4, 200), tea: T('tea', 0.2, 2.2, 90), gallery: T('gallery', 0.14, 2.6, 260), florist: T('florist', 0.22, 2.2, 90),
  salon: T('salon', 0.15, 2.6, 130), barber: T('salon', 0.12, 2.4, 70), nails: T('salon', 0.15, 2.4, 100), spa: T('health', 0.55), laundry: T('laundry', 0.1, 2.6, 150), cleaner: T('cleaner', 0.42, 2.2, 70),
  pharmacy: T('grocery', 0.16, 3, 900), health: T('health', 0.5), dentist: T('health', 0.52), optician: T('jewelry', 0.3, 2.2, 90), bank: T('bank', 0.32, 2.2, 260), office: T('office', 0.24, 2.4, 120), travel: T('office', 0.2, 2.2, 90), realty: T('office', 0.2, 2.2, 110),
  hardware: T('hardware', 0.14, 3, 500), furniture: T('furniture', 0.14, 3, 500), antiques: T('antiques', 0.1), electronics: T('electronics', 0.22, 2.2, 120), phone: T('electronics', 0.22, 2.2, 90), bikes: T('bikes', 0.26), auto: T('auto', 0.1, 3, 600),
  gym: T('gym', 0.16, 3, 600), yoga: T('yoga', 0.16), school: T('class', 0.24, 2.4, 90), pets: T('grocery', 0.24), smoke: T('liquor', 0.15, 2.2, 70), cannabis: T('jewelry', 0.34, 2.4, 110), tattoo: T('salon', 0.15, 2.4, 80), music: T('books', 0.12, 2.4, 180), toys: T('gift', 0.14, 2.4, 200),
  theater: T('assembly', 0.12, 3, 700), hotel: T('hotel', 0, 2), church: T('assembly', 0.15, 3, 400), club: T('club', 0.14, 3, 500), post: T('post', 0.34, 2.2, 120), copies: T('post', 0.24, 2.2, 90), store: T('clothes', 0.12, 3.5, 1500), vacant: T('vacant', 0.14, 2.6, 400),
};
export const fitOf = trade => FIT[trade] ?? FIT.shop;
// What hangs over a shop, a practice or an office: 'grid' tiles in a metal frame with the lamps let in, 'tin' pressed metal, 'joists' or 'slab' left open with a duct below, else null, a plain ceiling.
// Drawn by lot from the house and its unit, so that finish, lamps and vents agree without asking each other.
export function ceilingOf(P, z) {
  const n = z.name; if (!/^(shop|office|class|treatment)$/.test(n) || P.homes[z.home]?.kind === 'home') return null; const as = n === 'shop' ? z.as ?? '' : n, x = rng(P.r.seed * 13 + (z.home + 2) * 71 + 5)(), H = z.h, era = P.F.era, old = P.r.year > 0 ? P.r.year < 1932 : era === 'edwardian';
  if (/office|class|treatment|health|bank|post|grocery|deli|liquor|laundry|cleaner|hardware|electronics|salon/.test(as)) return H > 2.4 && H < 3.9 && x < 0.7 ? 'grid' : old && H > 2.9 && x > 0.84 ? 'tin' : null;
  if (old && H > 2.9 && x < 0.55 && /restaurant|cafe|bar|bakery|tea|gift|books|antiques|clothes|shoes|jewelry|florist/.test(as)) return 'tin';
  if (H > 3.3 && x > 0.62 && /restaurant|cafe|bar|bakery|gym|yoga|clothes|gallery|furniture|bikes|auto/.test(as)) return old || era === 'marina' ? 'joists' : 'slab';
  return H > 2.4 && H < 3.6 && x > 0.8 && !/gallery|vacant/.test(as) ? 'grid' : null;
}

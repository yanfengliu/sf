// What people look for near home or work, which kinds of places serve it, how far they go for it (tau: minutes on foot after which a place draws a third as many) and how many places of the kind a household knows.
const N = (kinds, keep, tau, more = {}) => ({ kinds, keep, tau, ...more });
export const NEEDS = {
  grocery: N(['grocery'], 6, 9), corner: N(['corner'], 4, 4), greens: N(['greens'], 4, 7), butcher: N(['butchery'], 2, 10), bakery: N(['bakery'], 4, 6), liquor: N(['liquor'], 2, 7), sweets: N(['sweets'], 2, 9),
  cafe: N(['cafe'], 8, 5), restaurant: N(['restaurant'], 24, 9), grill: N(['grill', 'deli'], 8, 6), breakfast: N(['breakfast', 'cafe'], 5, 8, { named: true }), bar: N(['bar'], 8, 8), icecream: N(['icecream'], 4, 9),
  pharmacy: N(['pharmacy'], 3, 8), bank: N(['bank'], 3, 9), post: N(['post', 'parcels'], 3, 9, { named: true }), library: N(['library'], 2, 12, { named: true }), hair: N(['hair'], 5, 9), beauty: N(['beauty'], 4, 9), massage: N(['massage'], 3, 12), washhouse: N(['washhouse'], 3, 5), cleaners: N(['cleaners'], 3, 7), flowers: N(['flowers'], 2, 9),
  gym: N(['gym', 'studio'], 5, 9), court: N(['court'], 4, 8), park: N(['park'], 8, 9), playground: N(['playground'], 4, 7), dogpark: N(['dogpark'], 2, 10), beach: N(['beach'], 4, 26), pool: N(['pool'], 3, 20, { named: true }), sight: N(['sight'], 6, 14, { named: true }),
  clinic: N(['clinic'], 5, 14), dental: N(['dental'], 4, 13), physio: N(['physio'], 3, 13), hospital: N(['hospital'], 3, 25, { named: true }), vets: N(['vets'], 2, 15), grooming: N(['grooming'], 2, 13),
  church: N(['church'], 6, 13, { named: true }), center: N(['center'], 4, 10, { named: true }), nursery: N(['nursery'], 8, 10, { named: true }), camp: N(['camp'], 8, 14, { named: true }), school: N(['school'], 6, 11, { named: true }), college: N(['college'], 3, 25, { named: true }),
  clothes: N(['clothes', 'jewels'], 10, 16), things: N(['things'], 14, 13), museum: N(['museum', 'gallery'], 8, 22, { named: true }), cinema: N(['cinema'], 3, 25, { named: true }), stage: N(['stage', 'club'], 6, 22, { named: true }), arcade: N(['arcade'], 2, 25, { named: true }), fuel: N(['fuel'], 2, 12), garage: N(['garage'], 3, 14),
};
export const NEED = Object.keys(NEEDS), needId = Object.fromEntries(NEED.map((n, i) => [n, i]));

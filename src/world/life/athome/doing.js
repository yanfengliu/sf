// What people do at home, as few kinds as a room has places for. The simulation (src/life/acts.js) knows a hundred activities and says in words what exactly somebody does; a room only has to know where they do it and how it looks.
//   doingOf('rest', 'dozing in the armchair', 71) → DO.nap        what a stay at home of the simulation comes to, by its activity, its words and the age of the person
//   WANTS[DOING[n]]                                              where that is done: [kind of place (places.js), how little it suits, poses that show it there (../../assets/folk/poses.js)], the best first
//   lightOf(n)                                                   what light it needs after dark: 0 none, 1 one lamp, 2 all of them, 3 the television and one lamp
// Pure data, for the page, for Node and for the tests. The numbers are written to files (days.js): add new ones at the end only.
export const DOING = ['sleep', 'nap', 'wash', 'bath', 'eat', 'snack', 'coffee', 'cook', 'dishes', 'clean', 'laundry', 'watch', 'read', 'phone', 'call', 'talk', 'desk', 'write', 'cards', 'toys', 'mind', 'story', 'inbed', 'play', 'stretch', 'yoga', 'plants', 'look', 'rest', 'lie', 'fold', 'fix', 'stand', 'out', 'feed', 'help', 'brew', 'homework', 'tutor', 'dine', 'serve', 'queue', 'browse'];
export const DO = Object.fromEntries(DOING.map((n, i) => [n, i]));

// Poses that are not there yet have a stand-in (`as` in the catalogue of poses); what is named here is what it should be one day.
// A place that suits less costs more: 0 is right, 10 means one would walk to another room for a better one, 40 and more is what a crowded home has to do.
export const WANTS = {
  sleep: [['bed', 0, ['sleep']]], // where somebody sleeps is settled for the whole day before anything else (link.js)
  nap: [['arm', 0, ['nod']], ['sofa', 2, ['nod']], ['edge', 30, ['sit']], ['chair', 40, ['nod']], ['floor', 60, ['legs']], ['spot', 90, ['idle']]],
  wash: [['basin', 0, ['teeth']], ['tub', 6, [null]], ['closet', 24, ['fold', 'look']], ['spot', 60, ['idle']]],
  bath: [['tub', 0, [null]], ['basin', 5, ['teeth']], ['spot', 60, ['idle']]],
  eat: [['chair', 0, ['eat', 'eat', 'eat', 'chopsticks']], ['desk', 34, ['eat']], ['sofa', 42, ['sit', 'sittalk']], ['arm', 44, ['sit', 'sittalk']], ['counter', 46, ['snack', 'drink']], ['windowseat', 50, ['sit']], ['edge', 54, ['sit']], ['floor', 56, ['legs']], ['spot', 70, ['drink']]],
  snack: [['chair', 0, ['eat']], ['counter', 4, ['snack', 'drink']], ['sofa', 10, ['sit']], ['arm', 12, ['sit']], ['windowseat', 12, ['sit']], ['desk', 20, ['eat']], ['edge', 30, ['sit']], ['floor', 40, ['legs']], ['spot', 50, ['drink']]],
  coffee: [['chair', 0, ['coffee']], ['view', 3, ['drink']], ['counter', 5, ['drink']], ['arm', 8, ['sit']], ['sofa', 8, ['sit']], ['desk', 20, ['coffee']], ['edge', 34, ['sit']], ['spot', 30, ['drink']], ['floor', 60, ['legs']]],
  cook: [['stove', 0, ['cook']], ['counter', 6, ['chop']], ['sink', 12, ['dishes']], ['chair', 30, ['write']], ['spot', 60, ['idle']]],
  dishes: [['sink', 0, ['dishes']], ['counter', 8, ['wipe', 'chop']], ['stove', 16, ['wipe', 'cook']], ['spot', 60, ['idle']]],
  clean: [['open', 0, ['sweep', 'vacuum', 'mop']], ['spot', 4, ['sweep', 'vacuum', 'mop']], ['counter', 14, ['wipe']], ['closet', 16, ['fold', 'look']], ['view', 18, ['look']]],
  laundry: [['washer', 0, ['fold']], ['closet', 14, ['fold']], ['counter', 30, ['fold']], ['spot', 40, ['idle']]],
  watch: [['sofabed', -4, ['sofa']], ['tvsofa', 0, ['watch']], ['tvarm', 2, ['watch']], ['tvchair', 14, ['watch']], ['tvfloor', 20, ['legs', 'grass']], ['sofa', 26, ['sitphone', 'watch']], ['arm', 27, ['sitphone', 'watch']], ['windowseat', 32, ['sitphone']], ['edge', 30, ['sitphone']], ['desk', 28, ['watch']], ['chair', 32, ['watch', 'sitphone']], ['floor', 40, ['legs']], ['spot', 60, ['phone']]],
  read: [['arm', 0, ['read', 'read', 'paper']], ['windowseat', 1, ['read']], ['sofa', 3, ['read']], ['edge', 14, ['read']], ['desk', 12, ['read']], ['chair', 14, ['read', 'paper']], ['floor', 36, ['legs']], ['spot', 60, ['phone']]],
  phone: [['sofa', 0, ['sitphone']], ['arm', 1, ['sitphone']], ['windowseat', 2, ['sitphone']], ['edge', 6, ['sitphone']], ['chair', 8, ['sitphone']], ['desk', 10, ['sitphone']], ['view', 14, ['phone']], ['floor', 24, ['legs']], ['spot', 24, ['phone']]],
  call: [['view', 0, ['call']], ['open', 3, ['call']], ['spot', 5, ['call']], ['counter', 10, ['call']], ['arm', 14, ['sit']], ['sofa', 14, ['sit']], ['edge', 16, ['sit']], ['chair', 18, ['sit']]],
  talk: [['sofa', 0, ['sittalk', 'sitlisten']], ['arm', 0, ['sitlisten', 'sittalk']], ['chair', 5, ['sittalk', 'sitlisten', 'coffee']], ['windowseat', 6, ['sittalk']], ['counter', 14, ['drink', 'talk']], ['edge', 20, ['sittalk']], ['desk', 20, ['sittalk']], ['floor', 26, ['legs', 'grass']], ['spot', 26, ['talk', 'listen', 'crossed']]],
  desk: [['desk', 0, ['laptop', 'type']], ['chair', 10, ['laptop']], ['sofa', 30, ['sitphone', 'read']], ['arm', 30, ['read', 'sitphone']], ['edge', 34, ['read', 'sitphone']], ['windowseat', 32, ['read']], ['floor', 50, ['legs']], ['spot', 70, ['phone']]],
  write: [['desk', 0, ['write']], ['chair', 3, ['write']], ['sofa', 34, ['read']], ['arm', 34, ['read']], ['edge', 36, ['read']], ['windowseat', 34, ['read']], ['floor', 40, ['legs']], ['spot', 70, ['phone']]],
  cards: [['chair', 0, ['cards']], ['desk', 14, ['cards']], ['floor', 24, ['legs', 'grass']], ['sofa', 26, ['sitphone', 'sittalk']], ['arm', 28, ['sittalk', 'sitphone']], ['windowseat', 34, ['sitphone']], ['edge', 34, ['sitphone']], ['spot', 50, ['idle']]],
  toys: [['play', 0, ['toys']], ['open', 6, ['toys']], ['floor', 8, ['toys']], ['chair', 34, ['write']], ['sofa', 40, ['sit']], ['edge', 40, ['sit']], ['arm', 42, ['sit']], ['spot', 60, ['idle']]],
  mind: [['play', 0, ['kneel', 'squat']], ['floor', 6, ['kneel', 'grass']], ['open', 8, ['kneel', 'grass']], ['sofa', 14, ['sittalk', 'sit']], ['arm', 14, ['sittalk', 'sit']], ['chair', 18, ['sittalk']], ['edge', 24, ['sittalk']], ['spot', 26, ['look', 'idle']]],
  story: [['edge', 0, ['read']], ['arm', 16, ['read']], ['sofa', 18, ['read']], ['chair', 26, ['read']], ['floor', 30, ['kneel']], ['spot', 50, ['idle']]],
  inbed: [['bed', 0, ['sleep']], ['edge', 20, ['sit']], ['sofa', 24, ['sit']], ['floor', 40, ['legs']], ['spot', 60, ['idle']]], // a child who is told a story, somebody with a cold
  play: [['piano', 0, ['piano']], ['chair', 24, ['sitguitar']], ['sofa', 24, ['sitguitar']], ['arm', 24, ['sitguitar']], ['edge', 24, ['sitguitar']], ['open', 26, ['guitar']], ['spot', 28, ['guitar']], ['desk', 36, ['sitguitar']], ['floor', 40, ['legs']]],
  stretch: [['open', 0, ['stretch', 'weights']], ['spot', 10, ['stretch', 'weights']], ['floor', 24, ['legs']]],
  yoga: [['open', 0, ['yoga']], ['floor', 14, ['legs']], ['spot', 24, ['stretch']]],
  plants: [['plant', 0, ['water']], ['view', 4, ['water']], ['spot', 30, ['water']]],
  look: [['view', 0, ['look', 'crossed', 'look', 'drink']], ['windowseat', 1, ['sit']], ['arm', 16, ['rest']], ['spot', 24, ['idle']], ['sofa', 20, ['rest']], ['chair', 26, ['rest']], ['edge', 26, ['sit']]],
  rest: [['arm', 0, ['rest']], ['sofa', 1, ['rest']], ['windowseat', 4, ['rest']], ['edge', 10, ['rest']], ['chair', 10, ['rest']], ['desk', 18, ['rest']], ['floor', 30, ['legs']], ['spot', 40, ['idle']]],
  lie: [['sofabed', 0, ['sofa']], ['sofa', 6, ['rest', 'sitphone']], ['edge', 8, ['rest']], ['arm', 8, ['rest']], ['chair', 24, ['rest']], ['floor', 30, ['legs']], ['spot', 60, ['idle']]],
  fold: [['closet', 0, ['fold', 'look']], ['washer', 8, ['fold']], ['bedside', 12, ['idle']], ['counter', 14, ['fold']], ['spot', 20, ['idle']]], // fold: only where there is a top for it (spread in places.js)
  fix: [['bench', 0, ['bench']], ['desk', 10, ['write']], ['chair', 14, ['write']], ['open', 14, ['kneel']], ['floor', 16, ['kneel', 'squat']], ['counter', 24, ['chop']], ['spot', 26, ['idle']]],
  stand: [['spot', 0, ['idle', 'crossed', 'phone']], ['view', 4, ['look']], ['counter', 4, ['idle', 'drink']], ['open', 4, ['idle']], ['sofa', 12, ['sit']], ['arm', 12, ['sit']], ['chair', 12, ['sit']], ['edge', 14, ['sit']]],
  out: [], // on the front steps, at the bins, in the garden: not in a room
  feed: [['chair', 0, ['sittalk']], ['sofa', 6, ['sittalk']], ['arm', 8, ['sittalk']], ['edge', 14, ['sittalk']], ['spot', 24, ['idle']], ['floor', 30, ['kneel']]],
  brew: [['brew', -20, ['pour']], ['counter', 0, ['pour']], ['stove', 5, ['pour']], ['sink', 9, ['pour']], ['chair', 20, ['coffee']], ['spot', 40, ['drink']]],
  homework: [['chair', 0, ['homework']], ['desk', 3, ['homework']], ['sofa', 34, ['read']], ['arm', 34, ['read']], ['edge', 36, ['read']], ['floor', 38, ['legs']], ['spot', 70, ['idle']]],
  tutor: [['beside', 0, ['over']], ['chair', 5, ['sittalk']], ['edge', 24, ['sittalk']], ['spot', 26, ['look']]], // helps with it: leans over whoever sits there
  dine: [['chair', 0, ['eat', 'chopsticks', 'coffee', 'sittalk']], ['stool', 2, ['bar']]], // guests of a restaurant, a café or a bar (shops.js)
  serve: [['wait', 0, ['over']], ['till', 3, ['idle']]], queue: [['queue', 0, ['idle', 'phone', 'crossed']]], browse: [['browse', 0, ['browse', 'look']], ['queue', 9, ['idle']]], // customers of a shop
  help: [['sofa', 0, ['sittalk']], ['chair', 2, ['sittalk']], ['arm', 2, ['sittalk']], ['edge', 10, ['sittalk']], ['spot', 12, ['talk']], ['floor', 40, ['kneel']]],
};

const LIGHT = { sleep: 0, nap: 1, inbed: 1, story: 1, watch: 3, rest: 1, lie: 1, look: 1, phone: 1, out: 0 }; // everything else needs all the light there is
export const lightOf = n => LIGHT[DOING[n]] ?? 2;

// The activities as they are, where the words say nothing better.
const PLAIN = {
  none: 'stand', sleep: 'sleep', nap: 'nap', wash: 'wash', shower: 'bath', ready: 'wash', breakfast: 'eat', lunch: 'eat', dinner: 'eat', snack: 'snack', brew: 'brew', cook: 'cook', dishes: 'dishes', clean: 'clean', laundry: 'laundry', tidy: 'clean', garden: 'plants', pack: 'fold', unpack: 'fold', rise: 'wash', bag: 'fold', bills: 'write', fix: 'fix', bins: 'out',
  desk: 'desk', study: 'desk', carer: 'help', minding: 'mind', play: 'mind', bedtime: 'story', bath: 'mind', bathe: 'bath', dresskid: 'mind', toys: 'toys', fed: 'eat', lie: 'toys', carried: 'toys', story: 'inbed', books: 'toys', read: 'read', paper: 'read', series: 'watch', film: 'watch', game: 'watch', news: 'watch', music: 'rest', instrument: 'play', games: 'cards', draw: 'write', knit: 'rest', plants: 'plants', bake: 'cook', puzzle: 'cards', podcast: 'rest', language: 'desk', write: 'write', build: 'fix', cards: 'cards', photos: 'desk', stretch: 'stretch', chat: 'phone', call: 'call', talk: 'talk', rest: 'rest', scroll: 'phone', radio: 'rest',
  work: 'desk', pause: 'coffee', care: 'help', nanny: 'mind', cleanfor: 'clean', sit: 'mind', order: 'phone', door: 'out', visit: 'talk', quiz: 'watch', docu: 'watch', clips: 'phone', seek: 'desk', dress: 'wash', with: 'stand', room: 'rest', wait: 'out', hail: 'out', bringmeal: 'out', handover: 'out', waitfor: 'stand', host: 'talk', calls: 'phone',
};
// What the words add: the first line whose activity and words fit.
const WORDS = [
  ['brew', /cup/, 'coffee'], ['rest', /front steps/, 'out'], ['rest', /doz|nap|fever/, 'nap'], ['rest', /lying in bed|cold/, 'inbed'], ['rest', /lying on the sofa/, 'lie'], ['rest', /window/, 'look'], ['rest', /coffee|tea/, 'coffee'], ['rest', /^playing/, 'cards'], ['rest', /^watching/, 'watch'], ['rest', /on the bed/, 'phone'],
  ['stretch', /yoga/, 'yoga'], ['stretch', /on a chair/, 'rest'], ['games', /crossword|sudoku/, 'write'], ['puzzle', /crossword|sudoku/, 'write'],
  ['tidy', /groceries|kitchen|dishwasher|recycling/, 'dishes'], ['tidy', /bathroom/, 'wash'], ['tidy', /beds|clothes|places|ironing/, 'fold'], ['clean', /closet|clothes|sorting/, 'fold'], ['clean', /windows/, 'look'], ['clean', /refrigerator/, 'dishes'],
  ['fix', /mending/, 'write'], ['build', /computer|video/, 'desk'], ['build', /ship|radio/, 'write'], ['laundry', /folding/, 'fold'], ['toys', /draw|paint|comic|bracelet|paper|kit/, 'write'], ['play', /draw|paint|comic|bracelet|paper|kit/, 'talk'], ['bills', /online|calendar|planning|phone/, 'desk'], ['minding', /feeding/, 'feed'],
];
// A child who studies writes at the table or the desk, whoever is older sits before a computer. Whoever is a guest over the dinner hour eats: the caller says so with `supper`.
export const knows = act => act in PLAIN;
export function doingOf(act, task = '', age = 40, supper = false) {
  if (act === 'visit' && supper) return DO.eat; const w = task ? WORDS.find(([a, x]) => a === act && x.test(task)) : null; let d = w ? w[2] : PLAIN[act] ?? 'stand';
  if (act === 'study' && age < 15) d = 'homework'; if (d === 'desk' && age < 9) d = 'write'; if (d === 'phone' && age < 10) d = 'toys'; if (d === 'inbed' && act === 'story' && age > 12) d = 'read'; return DO[d];
}

// Facts for the residents of North Beach, Telegraph Hill, Chinatown and the Financial District: hours, places the open map lacks, and who meets where. Plain data for the life session (tools/bake/life/customs.mjs says what the words mean).
// Only what somebody wrote down has a line here, with its source (all read on 24 December 2026). Where sources disagree the newest or the most careful one counts; numbers of people are estimates, since nobody counts them.
// The city shows the state of the laser scan of 2023, so Portsmouth Square is open and has its bridge over Kearny Street, although it was closed for rebuilding in June 2026.
// The great feasts (New Year Parade, flower market, Autumn Moon, night market, North Beach Festival, Columbus Day), the farmers markets, the card players of Portsmouth Square and the tai chi of Washington Square already stand in tools/life/customs.json.
const NB = 'https://www.inyourpocket.com/united-states/san-francisco/venues/', TIME = 'https://www.timeout.com/san-francisco/';

const places = [
  // Columbus Avenue and Broadway
  { name: 'City Lights Booksellers', at: [1143, 424], hours: 'Mo-Su 10:00-22:00', src: 'https://www.artbook.com/citylights.html' },
  { name: 'Vesuvio', at: [1155, 437], kind: 'bar', hours: 'Mo-Th 11:00-01:00; Fr-Sa 11:00-02:00; Su 11:00-01:00', src: 'https://frankiapp.com/business/vesuvio-cafe-539893.md' },
  { name: 'Specs Bar', at: [1196, 420], called: 'Specs\' Twelve Adler Museum Cafe', kind: 'bar', hours: 'Su-We 16:00-01:00; Th-Sa 16:00-02:00', src: TIME + 'bars/specs' },
  { name: 'Cafe Tosca', at: [1198, 431], called: 'Tosca Cafe', kind: 'bar', hours: 'Tu-We 17:00-22:00; Th-Sa 17:00-24:00; Su 16:00-20:30', src: 'https://www.aaa.com/tripcanvas/restaurant/tosca-caf%C3%A9-AA32215' },
  { name: 'Comstock Saloon', at: [1227, 496], kind: 'bar', hours: 'Tu-Th 16:00-24:00; Fr 12:00-24:00; Sa 16:00-24:00', src: NB + 'comstock-saloon' },
  { name: 'Caffè Greco', at: [974, 275], kind: 'cafe', hours: 'Su-Th 07:00-23:00; Fr-Sa 07:00-24:00', src: 'https://atmosfy.io/location/san-francisco/caffe-greco-176932' },
  { name: 'China Live', at: [1029, 391], kind: 'restaurant', hours: 'Mo-Fr 11:30-22:00; Sa 10:30-23:00; Su 10:30-22:00', food: 'chinese', src: 'https://www.cvent.com/venues/de-DE/san-francisco/restaurant/china-live/venue-4fa58e04-931c-466e-8bee-f2d6282fb685' },
  // Grant, Green and Vallejo
  { name: 'The Saloon', at: [1098, 320], kind: 'bar', hours: 'Mo-Su 12:00-02:00', src: NB + 'the-saloon' },
  { name: 'Gino and Carlo', at: [1005, 191], kind: 'bar', hours: 'Mo-Su 06:00-02:00', src: 'https://ma.to/venue/ginoandcarlosf' },
  { name: 'Café Jacqueline', at: [1064, 108], kind: 'restaurant', hours: 'We-Su 17:30-23:00', src: TIME + 'restaurants/cafe-jacqueline' },
  { name: 'Club Fugazi', at: [817, 201], kind: 'stage', hours: 'We-Fr 18:45-21:15; Sa 13:15-15:45,18:45-21:15; Su 12:15-14:45,17:15-19:45', src: 'https://dearsf.clubfugazisf.com/' },
  // Washington Square
  { name: 'Mama\'s on Washington Square', at: [879, -4], kind: 'breakfast', hours: 'Tu-Su 08:00-15:00', src: TIME + 'restaurants/mamas-on-washington-square' },
  { name: 'Liguria Bakery', at: [903, -5], kind: 'bakery', hours: 'Tu-Sa 07:00-12:00', src: 'https://www.petitfute.com/v39420-san-francisco/c1165-restaurants/c126-restauration-rapide-a-domicile/c135-sur-place-a-emporter/310585-liguria-bakery.html' },
  // Chinatown
  { name: 'Golden Gate Fortune Cookie Factory', at: [1077, 637], kind: 'bakery', hours: 'Mo-Su 09:00-18:00', seats: 0, src: TIME + 'restaurants/golden-gate-fortune-cookie-factory' },
  { name: 'Golden Gate Bakery', at: [1120, 557], kind: 'bakery', hours: 'Mo-Su 08:00-20:00', seats: 0, src: 'https://atmosfy.io/location/san-francisco/golden-gate-bakery-1764458' },
  { name: 'Tin How Temple', at: [1108, 763], kind: 'church', hours: 'Mo-Su 10:00-16:00', src: TIME + 'things-to-do/tin-how-temple' },
  { name: 'Norras Temple', at: [1103, 782], kind: 'church', src: 'https://maps.roadtrippers.com/us/san-francisco-ca/services/norras-temple' },
  { name: 'Li Po Cocktail Lounge', at: [1156, 667], kind: 'bar', hours: 'Mo-Su 14:00-02:00', src: 'https://punchdrink.com/venues/li-po-lounge/' },
  { name: 'Cable Car Powerhouse and Barn', at: [677, 736], called: 'Cable Car Museum', kind: 'museum', hours: 'Tu-Th 10:00-16:00; Fr-Su 10:00-17:00', src: 'https://whichmuseum.com/museum/cable-car-museum-san-francisco-9023/opening-hours' },
];

const events = [
  // Music
  { name: 'Saturday concert at Caffe Trieste', at: [1080, 307], place: 'Caffe Trieste', on: { wd: 'Sa', nth: 1 }, from: 13, to: 16, people: 60, stay: 75, kind: 'night', doing: 'listening to opera singers in Caffe Trieste', did: 'heard the Saturday concert in Caffe Trieste', visitors: 0.4, src: 'https://caffetrieste.com/?p=860' },
  { name: 'Blues at The Saloon', at: [1098, 320], place: 'The Saloon', on: { wd: 'Mo-Su' }, from: 21, to: 1, people: 55, stay: 90, kind: 'night', doing: 'listening to the blues band in The Saloon', did: 'heard a blues band in The Saloon', visitors: 0.5, who: { age: [21, 80] }, src: TIME + 'things-to-do/the-saloon' },
  { name: 'Jazz at the Comstock', at: [1227, 496], place: 'Comstock Saloon', on: { wd: 'Tu-Sa' }, from: 20, to: 23, people: 60, stay: 90, kind: 'night', doing: 'listening to the jazz band in the Comstock Saloon', did: 'heard a jazz band in the Comstock Saloon', visitors: 0.4, who: { age: [21, 80] }, src: 'https://comstocksaloon.com/' },
  // Words and chess
  { name: 'Reading at City Lights', at: [1143, 424], place: 'City Lights Booksellers', on: { wd: 'Tu,We,Th' }, from: 19, to: 20.5, people: 45, stay: 80, kind: 'night', doing: 'at a reading in the poetry room of City Lights', did: 'heard a reading at City Lights', visitors: 0.25, src: 'https://www.afar.com/places/city-lights-bookstore-san-francisco' },
  { name: 'Tuesday Night Marathon', at: [1463, 1395], place: 'Mechanics\' Institute Library and Chess Room', on: { wd: 'Tu' }, from: 18.5, to: 22.5, people: 80, stay: 170, kind: 'night', doing: 'playing a tournament game at the Mechanics\' Institute', did: 'played a tournament game at the Mechanics\' Institute', visitors: 0.35, src: 'https://www.milibrary.org/chess/tournaments/2026-fall-tuesday-night-marathon' },
  // Church
  { name: 'Saints Peter and Paul morning Mass', at: [819, -16], on: { wd: 'Su' }, from: 8.75, to: 9.75, people: 180, kind: 'service', doing: 'at Mass in Saints Peter and Paul', did: 'went to Mass at Saints Peter and Paul', visitors: 0.1, src: 'https://www.salesiansspp.org/' },
  { name: 'Saints Peter and Paul evening Mass', at: [819, -16], on: { wd: 'Sa,Su' }, from: 17, to: 18, people: 160, kind: 'service', doing: 'at Mass in Saints Peter and Paul', did: 'went to Mass at Saints Peter and Paul', visitors: 0.1, src: 'https://www.salesiansspp.org/' },
  // Feasts that were still missing
  { name: 'Chinatown Community Street Fair', at: [1190, 742], on: { month: 2, wd: 'Sa', nth: 3 }, from: 10, to: 16.5, people: 12000, stay: 80, kind: 'fair', doing: 'at the New Year street fair in Chinatown', did: 'went to the New Year street fair in Chinatown', closes: ['Grant Avenue, California Street, Broadway'], visitors: 0.5, src: 'https://downtownsf.org/do/community-street-fair' },
  { name: 'Chinatown Community Street Fair on Sunday', at: [1190, 742], on: { month: 2, wd: 'Su', nth: 3 }, from: 9, to: 17, people: 9000, stay: 80, kind: 'fair', doing: 'at the New Year street fair in Chinatown', did: 'went to the New Year street fair in Chinatown', closes: ['Grant Avenue, California Street, Broadway'], visitors: 0.4, src: 'https://downtownsf.org/do/community-street-fair' },
  { name: 'Let\'s Glow SF at the Ferry Building', at: [2262, 690], on: { month: 12, wd: 'Mo-Su', nth: 2 }, from: 17.5, to: 22, people: 2500, stay: 35, kind: 'fair', doing: 'watching the light show on the Ferry Building', did: 'watched the light show on the Ferry Building', visitors: 0.45, src: 'https://www.goldengate.org/events/lets-glow-sf-2026/' },
  // Lines on the sidewalk
  { name: 'Line for a table at Mama\'s', at: [885, -19], on: { wd: 'Sa,Su' }, from: 8, to: 13.5, people: 40, stay: 70, kind: 'line', doing: 'waiting in line outside Mama\'s', did: 'stood in line for breakfast at Mama\'s', visitors: 0.7, src: 'https://da.airbnb.com/things-to-do/places/0d3ffce6-e33f-4f01-bb60-c1d8fa30e802' },
  { name: 'Line for egg tarts at Golden Gate Bakery', at: [1108, 566], on: { wd: 'Mo-Su' }, from: 10, to: 17, people: 18, stay: 25, kind: 'line', doing: 'waiting in line for egg tarts on Grant Avenue', did: 'stood in line for egg tarts on Grant Avenue', visitors: 0.4, src: 'https://www.enprimeurclub.com/restaurants/golden-gate-bakery-san-francisco-restaurant' },
];

const habits = [
  { name: 'Shopping on Stockton Street', at: [1000, 560], days: 'Mo-Su', from: 8, to: 18, people: 260, stay: 45, doing: 'buying vegetables and fish on Stockton Street', did: 'bought vegetables and fish on Stockton Street', who: { age: [30, 90], origin: 'chinese' }, src: 'https://www.inside-guide-to-san-francisco-tourism.com/chinatown-shopping.html' },
];

export default { places, events, habits };

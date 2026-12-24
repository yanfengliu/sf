// The trades of the city's shops: what stands in the window, how wide such a shop is, which words its sign carries when nobody knows its name. The bake (tools/bake/shops.mjs), the generator and the painted windows all go by the order of this list, so only add at the end.
//   w     usual width of the front in metres          rank  who keeps the street front when a house has more tenants than room: 3 sells to people walking by, 1 works behind a door
//   room  what the painted window shows (material.js): 0 shelves, 1 tables, 2 counter, 3 racks of clothes, 4 chairs before mirrors, 5 hall, 6 machines, 7 pictures on white walls, 8 dark bar, 9 desks, 10 empty
//   words signs for a shop without a name             zh    the same in Chinese
const T = (w, rank, room, words, zh = '') => ({ w, rank, room, words: words.split('|'), zh: zh ? zh.split('|') : [] });
export const TRADES = {
  shop: T(6, 2, 0, 'General Store|Variety|Merchandise', '百貨|雜貨'),
  market: T(9, 3, 0, 'Market|Food Market|Grocery|Deli Market', '超級市場|雜貨|食品公司'),
  produce: T(8, 3, 0, 'Produce Market|Fruits & Vegetables|Produce', '蔬果市場|鮮果蔬菜|菜市場'),
  butcher: T(6, 3, 2, 'Meat Market|Meats & Poultry|Fish Market', '肉食公司|魚肉市場|海鮮魚市'),
  liquor: T(6, 3, 0, 'Liquors|Liquor & Deli|Wine & Spirits', '洋酒|酒莊'),
  bakery: T(6, 3, 2, 'Bakery|Bakery & Cafe|Pastries', '餅家|西餅麵包'),
  cafe: T(6, 3, 2, 'Cafe|Coffee|Coffee House|Espresso', '咖啡室|茶餐廳'),
  icecream: T(5, 3, 2, 'Ice Cream|Gelato|Frozen Yogurt|Donuts', '雪糕|糖水'),
  restaurant: T(8, 3, 1, 'Restaurant|Grill|Kitchen|Diner', '餐廳|酒家'),
  asian: T(8, 3, 1, 'Chinese Restaurant|Noodle House|Dim Sum|Rice & Noodles', '海鮮酒家|粥粉麵飯|點心|燒臘飯店'),
  pizza: T(7, 3, 1, 'Pizza|Pizzeria|Trattoria', '薄餅'),
  taqueria: T(7, 3, 2, 'Taqueria|Tacos & Burritos|Panaderia', ''),
  fastfood: T(8, 3, 2, 'Burgers|Sandwiches|Hot Food', '快餐'),
  bar: T(7, 3, 8, 'Bar|Cocktails|Saloon|Tavern', '酒吧'),
  clothes: T(7, 3, 3, 'Clothing|Fashion|Boutique|Vintage', '時裝|服裝'),
  shoes: T(6, 3, 0, 'Shoes|Footwear', '鞋店'),
  jewelry: T(5, 3, 0, 'Jewelry|Jewelers|Gold & Jade', '珠寶金行|玉器珠寶|金行'),
  books: T(7, 3, 0, 'Books|Bookstore', '書局|書店'),
  gifts: T(6, 3, 0, 'Gifts|Souvenirs|Arts & Gifts|Imports', '禮品|工藝品|旅遊紀念品'),
  tea: T(6, 3, 0, 'Tea Company|Herbs|Ginseng & Herbs', '茶莊|參茸藥材|中藥'),
  gallery: T(7, 3, 7, 'Gallery|Fine Art|Framing', '畫廊'),
  florist: T(5, 3, 0, 'Flowers|Florist', '花店'),
  salon: T(5, 3, 4, 'Hair Salon|Salon|Beauty Salon', '髮型屋|美髮'),
  barber: T(4.5, 3, 4, 'Barber Shop|Barbers', '理髮'),
  nails: T(5, 3, 4, 'Nails|Nail Spa|Nails & Waxing', '美甲'),
  spa: T(5, 2, 10, 'Spa|Massage|Foot Massage|Skin Care', '足療按摩|美容'),
  laundry: T(7, 3, 6, 'Launderette|Coin Laundry|Wash & Dry|Laundromat', '洗衣'),
  cleaner: T(5, 3, 2, 'Cleaners|Dry Cleaning|French Laundry|Alterations', '乾洗'),
  pharmacy: T(12, 3, 0, 'Pharmacy|Drug Store', '藥房'),
  health: T(6, 1, 9, 'Acupuncture|Clinic|Physical Therapy|Chiropractic', '針灸中醫|診所'),
  dentist: T(6, 1, 9, 'Dentist|Dental Office|Family Dentistry', '牙科|牙醫'),
  optician: T(6, 2, 0, 'Optometry|Eyewear|Optical', '眼鏡'),
  bank: T(14, 3, 5, 'Bank', '銀行'),
  office: T(6, 1, 9, 'Insurance|Tax Service|Notary Public|Law Offices', '保險|會計報稅|律師樓'),
  travel: T(5, 2, 9, 'Travel|Travel Agency', '旅行社'),
  realty: T(6, 2, 9, 'Real Estate|Realty|Property Management', '地產'),
  hardware: T(9, 3, 0, 'Hardware|Paint & Hardware|Plumbing Supply|Lock & Key', '五金'),
  furniture: T(9, 3, 7, 'Furniture|Home|Lighting|Interiors', '傢俬'),
  antiques: T(6, 3, 0, 'Antiques|Collectibles|Second Hand', '古玩'),
  electronics: T(6, 3, 0, 'Electronics|Camera|Computer Repair|TV & Appliance', '電器|影相'),
  phone: T(6, 3, 0, 'Wireless|Phones & Repair', '手機'),
  bikes: T(7, 3, 0, 'Bicycles|Cyclery|Skate & Surf', '單車'),
  auto: T(12, 3, 6, 'Auto Repair|Auto Body|Tires & Brakes|Smog Check', '修車'),
  gym: T(10, 2, 5, 'Fitness|Gym|Pilates', '健身'),
  yoga: T(7, 2, 5, 'Yoga|Dance Studio|Martial Arts', '武館'),
  school: T(8, 1, 9, 'Preschool|Learning Center|Music School', '學校|補習'),
  pets: T(6, 3, 0, 'Pet Supplies|Dog Grooming|Pet Food', '寵物'),
  smoke: T(5, 3, 0, 'Smoke Shop|Cigars|Vape & Tobacco', '煙草'),
  cannabis: T(7, 3, 5, 'Dispensary', ''),
  tattoo: T(5, 3, 4, 'Tattoo', ''),
  music: T(6, 3, 0, 'Records|Music|Guitars', '唱片'),
  toys: T(6, 3, 0, 'Toys|Comics|Games & Hobbies', '玩具'),
  theater: T(16, 3, 5, 'Theatre|Cinema', '戲院'),
  hotel: T(4.6, 3, 5, 'Hotel|Rooms|Inn', '旅館|酒店'),
  church: T(8, 1, 5, 'Church|Temple|Community Center', '教會|會館|同鄉會'),
  club: T(8, 2, 5, 'Club|Social Club|Museum', '俱樂部'),
  post: T(8, 3, 9, 'Post & Parcel|Mailboxes|Copies & Printing', '郵政|影印'),
  copies: T(6, 2, 9, 'Copies|Printing|Signs', '影印'),
  store: T(16, 3, 0, 'Department Store|Discount Store', '百貨公司'),
  vacant: T(7, 2, 10, 'For Lease|Retail Space for Lease|Available', '招租'),
};
export const TRADE = Object.keys(TRADES), tradeNo = t => Math.max(0, TRADE.indexOf(t)), tradeOf = n => TRADE[n] ?? 'shop';

// Kinds of the open map -> trade. What is missing here has no front of its own.
export const FROM_MAP = {
  convenience: 'market', supermarket: 'market', grocery: 'market', greengrocer: 'produce', farm: 'produce', butcher: 'butcher', seafood: 'butcher', alcohol: 'liquor', wine: 'liquor', beverages: 'liquor', deli: 'market', health_food: 'market', spices: 'market', cheese: 'butcher', frozen_food: 'market', food: 'market', nuts: 'market', bakery: 'bakery', pastry: 'bakery', confectionery: 'bakery', chocolate: 'bakery', cafe: 'cafe', coffee: 'cafe', ice_cream: 'icecream', tea: 'tea', herbalist: 'tea',
  restaurant: 'restaurant', fast_food: 'fastfood', food_court: 'fastfood', bar: 'bar', pub: 'bar', biergarten: 'bar', nightclub: 'bar', stripclub: 'bar', hookah_lounge: 'bar', clothes: 'clothes', boutique: 'clothes', fashion: 'clothes', fashion_accessories: 'clothes', leather: 'clothes', bag: 'clothes', fabric: 'clothes', sewing: 'clothes', tailor: 'cleaner', wedding: 'clothes', baby_goods: 'clothes', shoes: 'shoes', shoe_repair: 'cleaner', jewelry: 'jewelry', watches: 'jewelry', jeweller: 'jewelry', books: 'books', newsagent: 'books', comics: 'toys', anime: 'toys', stationery: 'gifts', gift: 'gifts', variety_store: 'shop', general: 'shop', yes: 'shop', party: 'gifts', candles: 'gifts', pottery: 'gifts', craft: 'gifts', religion: 'gifts', esoteric: 'gifts', trophy: 'gifts',
  art: 'gallery', gallery: 'gallery', frame: 'gallery', artwork: 'gallery', florist: 'florist', garden_centre: 'florist', plants: 'florist', hairdresser: 'salon', hairdresser_supply: 'salon', beauty: 'nails', cosmetics: 'nails', perfumery: 'nails', massage: 'spa', spa: 'spa', sauna: 'spa', tanning: 'spa', tattoo: 'tattoo', piercing: 'tattoo', laundry: 'laundry', dry_cleaning: 'cleaner', dressmaker: 'cleaner', pharmacy: 'pharmacy', chemist: 'pharmacy', drugstore: 'pharmacy', medical_supply: 'health', nutrition_supplements: 'health', alternative: 'health', clinic: 'health', doctors: 'health', physiotherapist: 'health', psychotherapist: 'health', podiatrist: 'health', midwife: 'health', dentist: 'dentist', optician: 'optician', optometrist: 'optician', hearing_aids: 'optician', veterinary: 'pets', pet: 'pets', pet_grooming: 'pets', animal_boarding: 'pets', animal_training: 'pets',
  bank: 'bank', bureau_de_change: 'office', money_lender: 'office', money_transfer: 'office', payment_terminal: 'office', pawnbroker: 'jewelry', insurance: 'office', tax_advisor: 'office', accountant: 'office', lawyer: 'office', notary: 'office', financial: 'office', employment_agency: 'office', travel_agent: 'travel', travel_agency: 'travel', ticket: 'travel', estate_agent: 'realty', property_management: 'realty', architect: 'office', hardware: 'hardware', doityourself: 'hardware', paint: 'hardware', trade: 'hardware', plumber: 'hardware', electrician: 'hardware', locksmith: 'hardware', key_cutter: 'hardware', tiles: 'hardware', glaziery: 'hardware', building_materials: 'hardware', flooring: 'furniture', furniture: 'furniture', interior_decoration: 'furniture', houseware: 'furniture', kitchen: 'furniture', bathroom_furnishing: 'furniture', bed: 'furniture', carpet: 'furniture', curtain: 'furniture', lighting: 'furniture', window_blind: 'furniture', upholsterer: 'furniture', antiques: 'antiques', second_hand: 'antiques', charity: 'antiques', collector: 'antiques', coins: 'antiques', stamps: 'antiques',
  electronics: 'electronics', camera: 'electronics', photo: 'electronics', photo_studio: 'electronics', photographer: 'electronics', computer: 'electronics', hifi: 'electronics', radiotechnics: 'electronics', appliance: 'electronics', vacuum_cleaner: 'electronics', electronics_repair: 'phone', mobile_phone: 'phone', bicycle: 'bikes', bicycle_rental: 'bikes', sports: 'bikes', outdoor: 'bikes', surf: 'bikes', scuba_diving: 'bikes', skate: 'bikes', motorcycle: 'auto', motorcycle_repair: 'auto', car_repair: 'auto', car_parts: 'auto', tyres: 'auto', car: 'auto', car_rental: 'auto', fitness_centre: 'gym', sports_centre: 'gym', gym: 'gym', dojo: 'yoga', dance: 'yoga', dancing_school: 'yoga', yoga: 'yoga', studio: 'yoga', music_school: 'school', kindergarten: 'school', childcare: 'school', language_school: 'school', prep_school: 'school', driving_school: 'school', educational_institution: 'school', tutoring: 'school', tobacco: 'smoke', 'e-cigarette': 'smoke', cannabis: 'cannabis', music: 'music', musical_instrument: 'music', video: 'music', video_games: 'toys', games: 'toys', model: 'toys', toys: 'toys', hobby: 'toys', amusement_arcade: 'toys', adult_gaming_centre: 'toys', erotic: 'clothes', lottery: 'smoke',
  theatre: 'theater', cinema: 'theater', music_venue: 'theater', events_venue: 'club', hotel: 'hotel', motel: 'hotel', hostel: 'hotel', guest_house: 'hotel', place_of_worship: 'church', community_centre: 'church', social_centre: 'club', arts_centre: 'gallery', museum: 'club', bowling_alley: 'club', escape_game: 'club', karaoke_box: 'bar', internet_cafe: 'electronics', post_office: 'post', copyshop: 'copies', printer: 'copies', signs: 'copies', storage_rental: 'post', mail: 'post', courier: 'post', department_store: 'store', mall: 'store', wholesale: 'shop', vacant: 'vacant', funeral_directors: 'church', caterer: 'restaurant', brewery: 'bar', winery: 'liquor', distillery: 'bar', shoemaker: 'cleaner', watchmaker: 'jewelry', bookbinder: 'copies', handicraft: 'gifts', carpenter: 'furniture', rental: 'shop', bookmaker: 'smoke', coworking: 'office', association: 'church', ngo: 'church', union: 'church', political_party: 'office', telecommunication: 'phone', it: 'office', company: 'office', graphic_design: 'copies', newspaper: 'office', therapist: 'health',
};
// The same for the city's own words for a trade (businesses, kitchens).
export const FROM_CITY = [[/pizza/i, 'pizza'], [/Baked Goods|bakery/i, 'bakery'], [/Snack and Non/i, 'cafe'], [/Drinking Places|^bar/i, 'bar'], [/Limited-Service|take-away/i, 'fastfood'], [/Full-Service|^restaurant|Restaurants and Other/i, 'restaurant'], [/Supermarkets|Grocery|Convenience R|food shop|Specialty Food|Food and Bev/i, 'market'], [/Beer, Wine/i, 'liquor'], [/Nail Salons/i, 'nails'], [/Barber/i, 'barber'], [/Beauty Salons|Hair, Nail/i, 'salon'], [/Cosmetics/i, 'nails'], [/Coin-Operated/i, 'laundry'], [/Drycleaning/i, 'cleaner'], [/Clothing|Family Cloth/i, 'clothes'], [/Shoe/i, 'shoes'], [/Jewelry/i, 'jewelry'], [/Book/i, 'books'], [/Gift, Novelty/i, 'gifts'], [/Florists/i, 'florist'], [/Art Dealers/i, 'gallery'], [/Used Merch/i, 'antiques'], [/Commercial Bank/i, 'bank'], [/Hardware|Building Material/i, 'hardware'], [/Furniture|Furnishings/i, 'furniture'], [/Electronics|Appliance/i, 'electronics'], [/Pharmac/i, 'pharmacy'], [/Tobacco/i, 'smoke'], [/Sporting Goods/i, 'bikes'], [/Hobby, Toy/i, 'toys'], [/Pet/i, 'pets'], [/Optical/i, 'optician'], [/Fitness/i, 'gym'], [/Automotive|Car Dealers|Motorcycle/i, 'auto'], [/^Hotels/i, 'hotel'], [/Department Stores/i, 'store'], [/Confectionery/i, 'bakery'], [/General Merch|Miscellaneous Ret|Retail Trade/i, 'shop'], [/Food \(Health\)|Health and Personal/i, 'health'], [/Personal and Household Goods Rep/i, 'cleaner'], [/Personal Care/i, 'spa']];
// Words in the name or the cuisine that tell more than the kind does.
export const BY_WORD = [[/taqueria|tacos?\b|burrito|mexican|salvador|pupus|panaderia/i, ['restaurant', 'fastfood', 'cafe'], 'taqueria'], [/pizz|italian|trattoria|ristorante|osteria/i, ['restaurant', 'fastfood'], 'pizza'], [/chinese|cantonese|dim ?sum|dumpling|noodle|ramen|sushi|japanese|vietnam|\bpho\b|thai|korean|hot ?pot|asian|burmese|taiwan|szechuan|hunan|wok/i, ['restaurant', 'fastfood'], 'asian'], [/bubble|boba|donut|gelato|yogurt|ice.?cream/i, ['cafe', 'fastfood'], 'icecream'], [/barber/i, ['salon'], 'barber'], [/produce|vegetable|fruit/i, ['market', 'shop'], 'produce'], [/fish|poultry|meat/i, ['market', 'shop'], 'butcher'], [/liquor|wine/i, ['market', 'shop'], 'liquor'], [/ginseng|herb|\btea\b/i, ['market', 'shop', 'health'], 'tea'], [/yoga|pilates|karate|jiu|ballet|dance/i, ['gym'], 'yoga'], [/bakery|bakeshop/i, ['cafe', 'market', 'shop'], 'bakery'], [/coffee|espresso/i, ['restaurant', 'fastfood', 'shop'], 'cafe'], [/spa\b|massage/i, ['nails', 'salon', 'health'], 'spa']];

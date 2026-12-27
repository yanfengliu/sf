// How often visitors go to each part of town and look at each sight there, as dice. Written by tools/life/sights.mjs from the numbers of visits in tools/life/sights.json; what is not named here keeps the value in guests.js.
export const WEIGHT = {"wharf":252.07,"lombard":18.91,"beach":4.37,"chinatown":5.74,"nob":1.04,"japan":1.94,"union":6.9,"ferry":6.43,"alcatraz":12.08,"bridge":70.16,"park":12.53,"west":19.99,"haight":17.96,"mission":5.7,"peaks":15.39,"soma":1.91,"bike":5,"out":8};
export const SHARE = {
  wharf: {"Pier 39":0.247,"Pier 39 Sea Lions":0.167,"Fisherman's Wharf":0.174,"Musée Mécanique":0.002,"Skystar Wheel - Fisherman’s Wharf":0.003,"Aquarium of the Bay":0.002,"USS Pampanito":0.009,"Red & White Fleet":0.028,"Pier 41 Gate 1":0.018,"Ghirardelli Square":0.129,"Aquatic Cove":0.097,"the cable car turntable at Hyde and Beach":0.077,"Hyde Street Harbor":0.016,"Umbrella Alley":0.018,"San Francisco Maritime Visitor Center":0.018,"National Maritime Museum":0.05,"Subpar Miniature Golf":0.002},
  lombard: {"the top of the crooked block of Lombard Street":0.137,"the foot of the crooked block of Lombard Street":0.323,"George Sterling Park":0.003},
  beach: {"Coit Tower":0.062,"Washington Square Park":0.085,"City Lights Booksellers":0.041,"Filbert Steps":0.023,"The Beat Museum":0.04},
  chinatown: {"Dragon Gate":0.311,"Golden Gate Fortune Cookie Factory":0.026,"Portsmouth Square":0.057,"Old Saint Mary's Cathedral":0.036,"Tin How Temple":0.002,"Transamerica Redwood Park":0.029,"Chinese Historical Society of America":0.03},
  nob: {"Grace Cathedral":0.121,"Huntington Park":0.122,"Cable Car Museum":0.196},
  japan: {"Japan Town Peace Plaza":0.264},
  union: {"Union Square":0.141,"Macy's":0.118,"Cable Car Turntable":0.115},
  ferry: {"San Francisco Ferry Building":0.288,"Pier 14":0.063,"Rincon Park":0.054,"Pier 7":0.021,"Exploratorium":0.012,"Salesforce Park":0.03},
  alcatraz: {"Ferry Alcatraz":0.264},
  bridge: {"Golden Gate Bridge":0.185,"Golden Gate Overlook":0.104,"Fort Point":0.07,"Presidio Tunnel Tops":0.031,"Palace of Fine Arts":0.168,"Crissy Field":0.083,"Walt Disney Family Museum":0.014,"Baker Beach":0.043},
  park: {"California Academy of Sciences":0.1,"de Young Museum":0.1,"Japanese Tea Garden":0.103,"Conservatory of Flowers":0.032,"San Francisco Botanical Garden":0.037,"Blue Heron Lake Boathouse & Bike Rental":0.061},
  west: {"Sutro Baths":0.013,"Lands End Point":0.169,"Legion of Honor":0.056,"Ocean Beach":0.141},
  haight: {"the corner of Haight and Ashbury":0.2,"Painted Ladies":0.218,"Alamo Square":0.103,"Buena Vista Park":0.007},
  mission: {"Mission Dolores Park":0.177,"Mission Dolores Basilica":0.041,"Old Mission Dolores":0.023,"Clarion Alley":0.062,"Gilbert Baker Memorial Rainbow Flag":0.136},
  peaks: {"Christmas Tree Point":0.264},
  soma: {"San Francisco Museum of Modern Art":0.073,"Yerba Buena Gardens":0.157}
};
export const FREE = { WEIGHT, SHARE };

// How often visitors go to each part of town and look at each sight there, as dice: on working days, and (FREE) on Saturdays, Sundays and holidays. Written by tools/life/sights.mjs from the numbers of visits in tools/life/sights.json; what is not named here keeps the value in guests.js.
export const WEIGHT = { wharf: 385.59, lombard: 6.36, beach: 4.09, chinatown: 4.99, nob: 0.71, japan: 1.77, union: 6.01, ferry: 5.79, alcatraz: 3.53, bridge: 43.28, park: 11.45, west: 15.04, haight: 8.86, mission: 3.53, peaks: 2.18, soma: 1.3, bike: 5, out: 8 };
export const SHARE = {
  wharf: {"Pier 39":0.197,"Pier 39 Sea Lions":0.13,"Fisherman's Wharf":0.123,"Musée Mécanique":0.002,"Skystar Wheel - Fisherman’s Wharf":0.002,"Aquarium of the Bay":0.002,"USS Pampanito":0.006,"Red & White Fleet":0.023,"Pier 41 Gate 1":0.014,"Ghirardelli Square":0.095,"Aquatic Cove":0.075,"the cable car turntable at Hyde and Beach":0.052,"Hyde Street Harbor":0.007,"Umbrella Alley":0.01,"San Francisco Maritime Visitor Center":0.012,"National Maritime Museum":0.05,"Subpar Miniature Golf":0.002},
  lombard: {"the top of the crooked block of Lombard Street":0.083,"the foot of the crooked block of Lombard Street":0.231,"George Sterling Park":0.015},
  beach: {"Coit Tower":0.044,"Washington Square Park":0.063,"City Lights Booksellers":0.026,"Filbert Steps":0.015,"The Beat Museum":0.04},
  chinatown: {"Dragon Gate":0.227,"Golden Gate Fortune Cookie Factory":0.019,"Portsmouth Square":0.052,"Old Saint Mary's Cathedral":0.024,"Tin How Temple":0.002,"Transamerica Redwood Park":0.017,"Chinese Historical Society of America":0.03},
  nob: {"Grace Cathedral":0.072,"Huntington Park":0.06,"Cable Car Museum":0.204},
  japan: {"Japan Town Peace Plaza":0.184},
  union: {"Union Square":0.102,"Macy's":0.078,"Cable Car Turntable":0.08},
  ferry: {"San Francisco Ferry Building":0.209,"Pier 14":0.044,"Rincon Park":0.038,"Pier 7":0.015,"Exploratorium":0.006,"Salesforce Park":0.02},
  alcatraz: {"Ferry Alcatraz":0.184},
  bridge: {"Golden Gate Bridge":0.096,"Golden Gate Overlook":0.034,"Fort Point":0.07,"Presidio Tunnel Tops":0.028,"Palace of Fine Arts":0.146,"Crissy Field":0.041,"Walt Disney Family Museum":0.013,"Baker Beach":0.035},
  park: {"California Academy of Sciences":0.073,"de Young Museum":0.073,"Japanese Tea Garden":0.072,"Conservatory of Flowers":0.021,"San Francisco Botanical Garden":0.026,"Blue Heron Lake Boathouse & Bike Rental":0.04},
  west: {"Sutro Baths":0.015,"Lands End Point":0.055,"Legion of Honor":0.069,"Ocean Beach":0.108},
  haight: {"the corner of Haight and Ashbury":0.197,"Painted Ladies":0.029,"Alamo Square":0.014,"Buena Vista Park":0.008},
  mission: {"Mission Dolores Park":0.019,"Mission Dolores Basilica":0.045,"Old Mission Dolores":0.021,"Clarion Alley":0.047,"Gilbert Baker Memorial Rainbow Flag":0.109},
  peaks: {"Christmas Tree Point":0.184},
  soma: {"San Francisco Museum of Modern Art":0.061,"Yerba Buena Gardens":0.104}
};
export const FREE = {
  WEIGHT: { wharf: 283.56, lombard: 8.1, beach: 4.49, chinatown: 7.29, nob: 1.26, japan: 1.96, union: 8.4, ferry: 7.84, alcatraz: 4.36, bridge: 70.1, park: 12.3, west: 20.81, haight: 15.56, mission: 5.7, peaks: 3.18, soma: 1.39, bike: 5, out: 8 },
  SHARE: {
    wharf: {"Pier 39":0.116,"Pier 39 Sea Lions":0.068,"Fisherman's Wharf":0.075,"Musée Mécanique":0.002,"Skystar Wheel - Fisherman’s Wharf":0.002,"Aquarium of the Bay":0.002,"USS Pampanito":0.003,"Red & White Fleet":0.01,"Pier 41 Gate 1":0.006,"Ghirardelli Square":0.05,"Aquatic Cove":0.036,"the cable car turntable at Hyde and Beach":0.027,"Hyde Street Harbor":0.005,"Umbrella Alley":0.005,"San Francisco Maritime Visitor Center":0.007,"National Maritime Museum":0.01,"Subpar Miniature Golf":0.002},
    lombard: {"the top of the crooked block of Lombard Street":0.036,"the foot of the crooked block of Lombard Street":0.145,"George Sterling Park":0.015},
    beach: {"Coit Tower":0.026,"Washington Square Park":0.03,"City Lights Booksellers":0.012,"Filbert Steps":0.008,"The Beat Museum":0.002},
    chinatown: {"Dragon Gate":0.111,"Golden Gate Fortune Cookie Factory":0.01,"Portsmouth Square":0.026,"Old Saint Mary's Cathedral":0.01,"Tin How Temple":0.002,"Transamerica Redwood Park":0.01,"Chinese Historical Society of America":0.002},
    nob: {"Grace Cathedral":0.046,"Huntington Park":0.03,"Cable Car Museum":0.083},
    japan: {"Japan Town Peace Plaza":0.091},
    union: {"Union Square":0.05,"Macy's":0.036,"Cable Car Turntable":0.044},
    ferry: {"San Francisco Ferry Building":0.104,"Pier 14":0.023,"Rincon Park":0.021,"Pier 7":0.009,"Exploratorium":0.002,"Salesforce Park":0.013},
    alcatraz: {"Ferry Alcatraz":0.091},
    bridge: {"Golden Gate Bridge":0.047,"Golden Gate Overlook":0.017,"Fort Point":0.016,"Presidio Tunnel Tops":0.011,"Palace of Fine Arts":0.072,"Crissy Field":0.022,"Walt Disney Family Museum":0.007,"Baker Beach":0.015},
    park: {"California Academy of Sciences":0.028,"de Young Museum":0.033,"Japanese Tea Garden":0.043,"Conservatory of Flowers":0.011,"San Francisco Botanical Garden":0.014,"Blue Heron Lake Boathouse & Bike Rental":0.021},
    west: {"Sutro Baths":0.01,"Lands End Point":0.025,"Legion of Honor":0.03,"Ocean Beach":0.054},
    haight: {"the corner of Haight and Ashbury":0.095,"Painted Ladies":0.021,"Alamo Square":0.007,"Buena Vista Park":0.004},
    mission: {"Mission Dolores Park":0.012,"Mission Dolores Basilica":0.019,"Old Mission Dolores":0.014,"Clarion Alley":0.025,"Gilbert Baker Memorial Rainbow Flag":0.055},
    peaks: {"Christmas Tree Point":0.091},
    soma: {"San Francisco Museum of Modern Art":0.037,"Yerba Buena Gardens":0.044}
  },
};

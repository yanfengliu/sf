// How often visitors go to each part of town and look at each sight there, as dice: on working days, and (FREE) on Saturdays, Sundays and holidays. Written by tools/life/sights.mjs from the numbers of visits in tools/life/sights.json; what is not named here keeps the value in guests.js.
export const WEIGHT = { wharf: 423.56, lombard: 6.47, beach: 4.17, chinatown: 5.16, nob: 0.88, japan: 1.65, union: 6.02, ferry: 5.74, alcatraz: 9.22, bridge: 45.81, park: 12.13, west: 14.41, haight: 8.12, mission: 3.45, peaks: 1.38, soma: 0.96, bike: 5, out: 8 };
export const SHARE = {
  wharf: {"Pier 39":0.186,"Pier 39 Sea Lions":0.122,"Fisherman's Wharf":0.117,"Musée Mécanique":0.002,"Skystar Wheel - Fisherman’s Wharf":0.002,"Aquarium of the Bay":0.002,"USS Pampanito":0.006,"Red & White Fleet":0.021,"Pier 41 Gate 1":0.014,"Ghirardelli Square":0.088,"Aquatic Cove":0.071,"the cable car turntable at Hyde and Beach":0.048,"Hyde Street Harbor":0.007,"Umbrella Alley":0.011,"San Francisco Maritime Visitor Center":0.011,"National Maritime Museum":0.05,"Subpar Miniature Golf":0.002},
  lombard: {"the top of the crooked block of Lombard Street":0.076,"the foot of the crooked block of Lombard Street":0.208,"George Sterling Park":0.014},
  beach: {"Coit Tower":0.041,"Washington Square Park":0.058,"City Lights Booksellers":0.026,"Filbert Steps":0.012,"The Beat Museum":0.04},
  chinatown: {"Dragon Gate":0.212,"Golden Gate Fortune Cookie Factory":0.02,"Portsmouth Square":0.046,"Old Saint Mary's Cathedral":0.02,"Tin How Temple":0.002,"Transamerica Redwood Park":0.017,"Chinese Historical Society of America":0.03},
  nob: {"Grace Cathedral":0.07,"Huntington Park":0.06,"Cable Car Museum":0.165},
  japan: {"Japan Town Peace Plaza":0.168},
  union: {"Union Square":0.096,"Macy's":0.068,"Cable Car Turntable":0.074},
  ferry: {"San Francisco Ferry Building":0.188,"Pier 14":0.041,"Rincon Park":0.034,"Pier 7":0.013,"Exploratorium":0.006,"Salesforce Park":0.021},
  alcatraz: {"Ferry Alcatraz":0.168},
  bridge: {"Golden Gate Bridge":0.098,"Golden Gate Overlook":0.035,"Fort Point":0.024,"Presidio Tunnel Tops":0.027,"Palace of Fine Arts":0.132,"Crissy Field":0.022,"Walt Disney Family Museum":0.012,"Baker Beach":0.032},
  park: {"California Academy of Sciences":0.065,"de Young Museum":0.068,"Japanese Tea Garden":0.065,"Conservatory of Flowers":0.02,"San Francisco Botanical Garden":0.023,"Blue Heron Lake Boathouse & Bike Rental":0.039},
  west: {"Sutro Baths":0.012,"Lands End Point":0.032,"Legion of Honor":0.066,"Ocean Beach":0.102},
  haight: {"the corner of Haight and Ashbury":0.166,"Painted Ladies":0.007,"Alamo Square":0.002,"Buena Vista Park":0.006},
  mission: {"Mission Dolores Park":0.018,"Mission Dolores Basilica":0.037,"Old Mission Dolores":0.022,"Clarion Alley":0.047,"Gilbert Baker Memorial Rainbow Flag":0.099},
  peaks: {"Christmas Tree Point":0.168},
  soma: {"San Francisco Museum of Modern Art":0.066,"Yerba Buena Gardens":0.081}
};
export const FREE = {
  WEIGHT: { wharf: 306.37, lombard: 9.06, beach: 4.84, chinatown: 8.1, nob: 1.51, japan: 2.05, union: 9.36, ferry: 8.61, alcatraz: 12.91, bridge: 87.28, park: 13.03, west: 21.88, haight: 14.67, mission: 6.34, peaks: 2.53, soma: 1.1, bike: 5, out: 8 },
  SHARE: {
    wharf: {"Pier 39":0.103,"Pier 39 Sea Lions":0.059,"Fisherman's Wharf":0.068,"Musée Mécanique":0.002,"Skystar Wheel - Fisherman’s Wharf":0.002,"Aquarium of the Bay":0.002,"USS Pampanito":0.003,"Red & White Fleet":0.009,"Pier 41 Gate 1":0.006,"Ghirardelli Square":0.044,"Aquatic Cove":0.032,"the cable car turntable at Hyde and Beach":0.023,"Hyde Street Harbor":0.004,"Umbrella Alley":0.004,"San Francisco Maritime Visitor Center":0.006,"National Maritime Museum":0.009,"Subpar Miniature Golf":0.002},
    lombard: {"the top of the crooked block of Lombard Street":0.029,"the foot of the crooked block of Lombard Street":0.121,"George Sterling Park":0.012},
    beach: {"Coit Tower":0.021,"Washington Square Park":0.026,"City Lights Booksellers":0.01,"Filbert Steps":0.006,"The Beat Museum":0.002},
    chinatown: {"Dragon Gate":0.094,"Golden Gate Fortune Cookie Factory":0.008,"Portsmouth Square":0.02,"Old Saint Mary's Cathedral":0.01,"Tin How Temple":0.002,"Transamerica Redwood Park":0.008,"Chinese Historical Society of America":0.002},
    nob: {"Grace Cathedral":0.041,"Huntington Park":0.024,"Cable Car Museum":0.066},
    japan: {"Japan Town Peace Plaza":0.075},
    union: {"Union Square":0.04,"Macy's":0.03,"Cable Car Turntable":0.036},
    ferry: {"San Francisco Ferry Building":0.087,"Pier 14":0.018,"Rincon Park":0.018,"Pier 7":0.007,"Exploratorium":0.002,"Salesforce Park":0.011},
    alcatraz: {"Ferry Alcatraz":0.075},
    bridge: {"Golden Gate Bridge":0.044,"Golden Gate Overlook":0.014,"Fort Point":0.012,"Presidio Tunnel Tops":0.01,"Palace of Fine Arts":0.05,"Crissy Field":0.012,"Walt Disney Family Museum":0.005,"Baker Beach":0.013},
    park: {"California Academy of Sciences":0.024,"de Young Museum":0.029,"Japanese Tea Garden":0.032,"Conservatory of Flowers":0.009,"San Francisco Botanical Garden":0.013,"Blue Heron Lake Boathouse & Bike Rental":0.016},
    west: {"Sutro Baths":0.007,"Lands End Point":0.013,"Legion of Honor":0.027,"Ocean Beach":0.046},
    haight: {"the corner of Haight and Ashbury":0.078,"Painted Ladies":0.008,"Alamo Square":0.003,"Buena Vista Park":0.003},
    mission: {"Mission Dolores Park":0.01,"Mission Dolores Basilica":0.017,"Old Mission Dolores":0.011,"Clarion Alley":0.019,"Gilbert Baker Memorial Rainbow Flag":0.045},
    peaks: {"Christmas Tree Point":0.075},
    soma: {"San Francisco Museum of Modern Art":0.034,"Yerba Buena Gardens":0.027}
  },
};

# Silhouettes (role region:silhouettes)

Towers, spires and domes that the city's rules do not know, as landmarks of famous.js all over town. `node regions/silhouettes/check.mjs` checks every tower; `node tools/landmark.mjs silhouettes` checks the limits.

## Churches (row 18 of docs/work/not-built.md)

The seventeen named churches are whole buildings from kit.js (tower with belfry and louvres, spire, cap, lantern and cupola, dome on a drum, front gable with rose window and deep doors, buttresses, steps, cross) and take the place of the house of the map (`over`). Swedenborg, Tin How and the old Vedanta temple keep their house and only get what stands out (bell gable, balcony, domes). The old temple is at Webster and Filbert Street (-1297, 388); the place named in row 18 is the society's newer house of 1959.

Measured: where each house stands, its turn and outline (public/world/homes, from OpenStreetMap and the city's footprints); tower places, widths and top heights and the roof ridges (laser scan, data/work/houses/scan.top.u16, half a metre). From photographs on Wikimedia Commons (looked at only): materials, colours, kind of tower top, rose windows, doors. Guessed: Boniface's roof tiles, St. Cecilia, St. Paul's and Vincent de Paul's stone and brick colours, the roofs of the Unitarian center, Glide's walls, the small windows and buttress counts everywhere.

Churches by rule without a name get a modest tower where the laser shows one: 26 of them in steeples.js (254 church records looked at; taken out were points with many laser echoes, which are trees, and points outside their own outline). Their kind and colour are made up from the record's number.

What is weak: long side walls carry one row of windows drawn by the window style, not real openings; the halls of the Unitarian center are plain; the tops of Notre Dame des Victoires' two small domes are flatter than in life; no floodlights.

## The wheel, the cross, the flag and the two bronzes

wheel.js: the Skystar Wheel at (534.5, -805.6). Measured: place, height 45.7 m, diameter 41.8 m (the map's node), ground 3.45 m (laser scan). From photographs: two frames of three legs, double rim, spokes as cables, white cabins with dark glass, coloured light at night. Guessed: which way it faces, the time of one turn (180 s), the spread of the legs, deck and booth.

The legs, deck and booth are an entry of famous.js; rim, spokes and cabins need materials of their own and stand in landmarks.js. The turn is a function of the city's clock, so a film that jumps to a second shows the same picture.

cross.js: 31.4 m on Mount Davidson; place, turn and width come from the outline the map had as a house, which over: removes. From photographs: pale concrete with board marks and dark rain streaks. Guessed: the sections of shaft and arms, the steps and the plaque.

flag.js: pole 21.3 m and flag 9.1 x 6.1 m, both from general knowledge; ground from the terrain data; moved by the city's wind through hoists.js. An entry without wires must not pass lines: true to hoist(), or the flag is never drawn.

statues.js: Franklin (839, 70) and the memorial to the volunteer firemen (781, 69). Places from the map, ground from the laser scan, proportions from photographs; simple figures, not portraits, heights guessed.

Checked: node tools/landmark.mjs silhouettes; a small stage on the card for the wheel, flag, cross, St. Dominic and St. Anne; the statues only in a software picture. Not measured: the cost in the whole city.

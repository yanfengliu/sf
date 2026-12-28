# Civic Center, Tenderloin, Hayes Valley, Japantown: sources and measurements

What is measured, what is guessed and what is weak, building by building. Heights are metres above the sea, places are in the local system (x east, z south). Photographs were only looked at; they lie in `data/raw/photos/landmarks/<name>/` with their credits and are not in git.

## City Hall (`city-hall/`)

**Files.** `plan.js` numbers, colours, window styles; `walls.js` a quarter of the four wings, mirrored three times; `portico.js` the two great porticoes; `roofs.js` glass, light courts, crossing; `dome.js` drum, shell, lantern in sixteen stamped bays; `figures.js` the carved people; `index.js` puts it together. Shared by the whole region: `../kit.js` (channelled stone, columns, balusters, flat carving), `../sculpt.js` (statues from soft solids).

**Axes.** The building's own: x to Polk Street, z to Grove Street, 0 under the lantern at (43.389, 2465.57), turned 0.16511 rad.

**Measured** in the raw points of the 2023 laser scan (USGS, public domain; 2.8 million points round the building): outline of every storey, all storey heights, both light courts, the crossing with its terrace, drum and shell as a profile, height of the lantern (93.2 m above the entrance level, 110.8 above the sea), roofs, steps and the moats round the basement. Bays counted before sizes: 11 windows on each half of the long fronts, 8 + 1 on the wings of the short ones, six Doric columns before each portico (pairs at the ends), sixteen bays in the drum.

**Ornament** after
- the working drawing of the dome by the architects, 1913 (Wikimedia Commons, public domain);
- photographs of the Library of Congress, Carol M. Highsmith Archive (no known restrictions): 2013630374 to 81, 2013630463 to 66, 2011633070, 2011630954; Historic American Buildings Survey CA-0633 (public domain): west front, west portico, giants, gate of the court, night;
- Wikimedia Commons: east front from the square (CC0), dusk from 100 Van Ness by Dllu (CC BY-SA 4.0), panorama of 2013 by King of Hearts (CC BY-SA 3.0), aerial view (CC BY 2.0); aerial pictures of the USDA, May 2022 (public domain) for the roofs.

**Chosen freely.** The groups in the pediments and the giants of the western portico are figures of our own in the places and postures of the real ones, not copies. The metopes repeat six motifs in turn. Which blinds are drawn and which rooms are lit is chance.

**Night.** Light behind the columns, brightest at the foot of the walls, gilding and lantern strongest, shell softly, attic and crossing nearly dark, as in the photograph at dusk. The real building changes its colours for holidays; ours stays white.

**Weak.** Heads on the keystones and the carving in the metopes are simple shapes from near by. The ironwork of the doors has the right parts in the right places but coarser leaves. The ceiling of the porch and the rotunda inside are not there: the drum is closed. Basement doors on the north and south side are drawn as windows.

## The square in front of City Hall (`plaza.js`, `playgrounds.js`, `flags.js`, `ground.js`, `trees.js`, `things.js`)

**Axes** of City Hall, u to the east (Larkin Street), v to the south (Grove Street).

**Measured.** Outlines of lawns, gravel court, paved axis and ramps from the aerial pictures of the USDA, May 2022 (public domain) and the city's survey of its parks; levels, places and heights of trees, masts, lamps, kiosk, pavilion and play equipment from the laser points of 2023. 190 planes in rows, each from OpenStreetMap, moved 0.6 m onto its laser points.

**Flags.** Which flag hangs from which of the eighteen poles: OpenStreetMap. Drawn from scratch after the public patterns; the texts on them are left out where they are smaller than a pixel. The tall mast at the south-west corner carries the flag of the country, the short masts beside the lawns rainbow flags as on photographs of June.

**Playgrounds** of 2018, by the office of Andrea Cochran with The Trust for Public Land ([TCLF](https://www.tclf.org/landscapes/civic-center-plaza-san-francisco); an article in [Landscape Architecture Aotearoa](https://landscapemagazine.squarespace.com/landscape-architecture-aotearoa/2019/6/26/san-franciscos-fog-provides-inspiration), June 2019, names the pieces: a funnel of nets, a lens-shaped carousel, domes to climb, a forest of slender poles, lights that twinkle at night). Places and heights from the laser points; shapes simplified, materials, colours and the fence guessed.

**Weak.** The nets are single threads, too coarse from a metre away. The low shrubs along the fences are one kind of plant, guessed.

## Hedges and moats round City Hall (`garden.js`, `hedge.js`)

Lines and heights from the laser points. The kind of plant (box) and the rails on the edge of the moats are guessed after photographs. `hedge.js` is a copy of the tool written for the Conservatory's beds in `regions/golden-gate-park/garden.js`.

## War Memorial Opera House and Veterans Building (`war-memorial.js`, `opera-house.js`, `veterans-building.js`)

Twins of 1932 by Arthur Brown Jr.; one builder draws both, the two small files hold what differs: tail, steps, the stage tower and the canopy of the Opera House, the skylight of the Veterans Building.

**Axes.** x to the right as one stands before the front, z out to Van Ness Avenue, turned like City Hall; all levels and outlines are written at the top of `war-memorial.js`.

**Measured** in the laser points of 2023: outlines of the lower and the upper storey and of the attic, every level (terrace 20.75, belt 27.72, cornice 39.5, attic 43.43, roof 48.78), the stage tower (z -80.6 to -58.1, to 60.55, its roof to 65.4), the canopy towards Grove Street, the steps (eleven before the Opera House, two before its twin), the masts on the attics, the five awnings towards the court. Counted on photographs before measuring: seven bays of 6.40 m between eight pairs of fluted Doric columns and single ones at the corners, ten bays of 5.48 m on the long sides, seven at the rear, eleven courses in the lower storey.

**After** Historic American Buildings Survey CA-2222-B-1 (public domain); Wikimedia Commons: `War Memorial Opera House side.jpg`, `War Memoria Opera House at night.jpg`, `War Memorial Veterans Building side.jpg` and `... entrance.jpg` (CC BY 3.0, 2008), `War Memorial Opera House, San Francisco - facade detail ...` and `... main entrances and stairs ...` (CC BY-SA 4.0, 2022), `San Francisco War Memorial and Performing Arts Center ...` (CC BY-SA 2.0, 2013), `Opera house.jpg` (CC BY-SA 4.0, 2014), `San Francisco (2018) - 151.jpg` (CC BY-SA 4.0, court and awnings), aerial view of City Hall (CC BY 2.0, roofs).

**Tones.** In full sun the stone is as light as City Hall's and a little creamier. Roofs: under clouds four fifths as bright as the wall, in the March sun a little over half; with the higher sun of June they come out nearly as bright as the attic.

**Guessed.** The doors under the canopy; the name on the northern twin; the north side of the Opera House as a mirror of its south side; the show cases before the piers carry plain fields of colour instead of posters; both masts carry the flags of country and state.

**Night.** The loggia is lit from within its floor, the cornice above it softly, wall lanterns and foyers warm, attic, roof and stage tower dark, as in the photograph of 2008.

**Weak.** Lions' heads and garlands are simple shapes; no ceiling lights in the foyers.

## The court between them (`court.js`)

Laid out by Thomas Church in 1936; the memorial in its middle is of 2014 ([Wikipedia](https://en.wikipedia.org/wiki/San_Francisco_Veterans_Memorial), [HLB Lighting](https://hlblighting.com/project/san-francisco-veterans-memorial-passage-of-remembrance/): polished basalt, strip lights along the passage).

**Measured** in the laser points of 2023: curbs, spear heads 3.4 m and gate posts 5.8 m above them, lanterns 1.15 m out, twelve lamps, 52 small trees 3.7 m apart, clipped yews, outline and sloping tops of both stones, the low walls beside them, the rim of the pools (20.09 towards the lawn), the two steps towards Van Ness Avenue.

**After** `San Francisco Veterans Memorial - Dec. 2025 - 1` to `- 4` (Wikimedia Commons, CC BY-SA 4.0), which show both gates, the memorial and the pollarded planes, and the two photographs of 2008 and 2018 named above. The place of the black ledge where the water runs over comes from the solved camera of number 4.

**Simplified.** Strapwork and buds of the gate posts, the scrolls on the fence, the wreaths. The dedication on the east side is there, the verses in the passage are left out. The chain with yellow posts on Franklin Street is missing. The water is a still dark mirror.

## Bill Graham Civic Auditorium (`auditorium.js`, `palace.js`)

Built as the Exposition Auditorium for the fair of 1915. `palace.js` holds what the palaces round the square share: windows with sashes, hoods, balconies, brackets, balustrades, a Doric frieze, channelled courses, cornice, urns.

**Axes.** x to the right as one stands before the front, z out to Grove Street, turned like City Hall; heights are metres above the sea.

**Measured** in the laser points of 2023: pavement 18.75 in front, 17.6 to 18.4 along Polk Street; plinth 20.42, eleven channelled courses to 27.75, bases of the columns 29.1, tops of the capitals 37.4, cornice 39.42, attic 43.85, attic of the pavilions 44.4, their cartouches 45.1, tops of the poles 55.0; three arches 16.45 m apart with a glass radius of 4.05 m, pairs of columns 8.22 and 24.7 m from the middle, pavilions to 35.2 m; the octagon of the roof (inner radius 30 m, eave 42.5, lantern 55.25), the long canopy on the pavement.

**After** Wikimedia Commons: `Bill Graham Civic Auditorium from NE.JPG`, `... from Larkin and Grove St, SF.jpg`, `... (San Francisco).JPG`, `... 1 2018-09-19.jpg` (all CC BY-SA 4.0), `... lit for France honoring the Paris Climate Accord (50713011296).jpg`, `... California (10754276295).jpg`, `Exposition Auditorium (9615942845).jpg` (all CC BY-SA 2.0), `San Francisco Civic Auditorium side view.jpg` (CC BY 3.0), `Zan 266 - Civic Auditorium, San Francisco, California.jpg` (public domain). Aerial picture of May 2022 (USDA, public domain) for the roofs.

**Night.** The coloured light follows one evening of September 2018: violet and blue behind the columns, pink in the arches.

**Guessed.** Posters (plain shapes, no real shows), blind windows and pilasters at the rear in Hayes Street, colours of the machine rooms, colours of the pennants (as on a photograph of 2013).

**Weak.** Railings of the fire stairs look a little darker than the pale real ones. The roof's tone is a guess between the aerial picture and a grey sky.

## Asian Art Museum (`museum.js`, `museum-parts.js`, `museum-garden.js`, `ground.js`)

The city's main library of 1917 (George Kelham), a museum since 2003 (Gae Aulenti), with a pavilion of dark ceramic behind it since 2020 (wHY).

**Axes.** x to the right as one stands before the front on Larkin Street, z out to that street, origin (276.632, 2360.4445), turned by 0.16511 − π/2; the grounds in `ground.js` use the axes of City Hall (u east, v south).

**Measured** in the laser points of 2023: front 56.34 m long, end blocks 11.97 m, wing on Fulton Street 92.65 m, plinth 20.95, belt 25.55 to 26.87, architrave 35.7, attic 36.82, cornice 39.66, parapet 41.35, ridge of the roof 46.35; ten smooth columns at 2.25, 3.92, 8.45, 10.12 and 14.65 m from the middle; bays 6.2 m in front, thirteen arches 5.25 m apart on Fulton Street, eighteen slits 2.68 m apart on McAllister Street; ramps, steps, lawns, terrace and the slope of the three streets. Counted and scaled in the photographs: palmettes every 1.255 m (front) and 1.32 m, with a knob between them, dentils and eggs every 0.20 m, meshes of the lattices 0.44 m, joints of the lower storey, lamps 3.6 m high.

**After** Wikimedia Commons: `2026 05 29 Asian Art Museum Building San Francisco at night.jpg` (CC BY 4.0), `2017 Asian Art Museum.jpg`, `Asian Art Museum San Francisco Joy of Museums.jpg`, `... 2.jpg`, `Asian Art Museum Building San Francisco 2024 09 01 1.jpg` (all CC BY-SA 4.0), `Asian Art Museum SF windows.jpg`, `Asianartmuseumnight.jpg`, `SFAsianArtMuseum.jpg`, `Asian Culture Museum panoramio.jpg` (all CC BY-SA 3.0), `Aerial view of Asian Art Museum Memorial Day 2020 cropped.jpg` (CC BY 2.0). Aerial picture of May 2022 (USDA, public domain) for roofs and gardens. Four of the cameras were solved with the laser points.

**Night.** As in May 2026: golden light from the floor of the loggia, a bright band on the parapet, lanterns at the doors, softer light on the end blocks, dark long sides.

**Own inventions.** The five banners (a sun over waves) stand for the museum's changing ones. The donor's name in the inscription is left out. The two guardian lions are shaped freely: a mane of curls, one with a paw on a ball.

**Guessed.** Walls of the two courts, machines on the roofs as plain boxes, the rear of the pavilion, glass and handles of the doors, café tables.

**Weak.** The pavilion has no doors or signs and its art terrace on the roof is empty. The three poles stand in the points of 2023, but not on the photograph of 2026. The walls behind the glazed passage are bare. The garden bed on the corner of Hyde Street has no trees yet.

## San Francisco Public Library, Main Library (`library/`: `plan.js`, `fronts.js`, `modern.js`, `roofs.js`, `index.js`)

Opened in 1996 (Pei Cobb Freed; Simon Martin-Vegue Winkelstein Moris). Two fronts answer the old palaces round City Hall (Larkin and Fulton Street), two answer Market Street (Grove and Hyde Street).

**Axes.** Those of City Hall: u east along Fulton Street, v south, origin (43.389, 2465.57), turned by 0.16511. Everything follows one panel of granite, 0.92 m wide and high; the steel block is turned by 33.2 degrees.

**Measured** in the raw laser points of 2023: every wall plane, roof 42.05, parapet 42.28, cornice 1.03 m out, stair tower 45.95 with an open plant deck, low building on Hyde Street 28.5, terrace behind the open frames on Grove Street 33.2, triangular court 37.6, the well over the hall (radius 10.4, middle (293.8, 65.7)) with its cone of 24 ribs, the folded roof beside it (corners 44.95 and 46.3 to 47.2), both vaulted galleries with their ridge of glass, the vault of the steel block, ramp walls on Fulton Street.

**Counted and measured in photographs** (three cameras solved, mean error 2 to 3 pixels of 1,920): seven bays on Larkin Street with four steel columns, fifteen on Fulton Street, tall windows three panes wide and four and three high under one white row, crosses in them outside the middle, one bronze or tan panel with a small window under each; on Grove Street five by four square windows, two narrower rows, seven slits, two open frames, entrance; small windows of the steel block every second panel in five rows; four lamps before the doors.

**After** Wikimedia Commons: `San Francisco Public Library - Main Branch, exterior, from Grove Street / Larkin Street / Market Street / McAllister and Larkin Street.jpg` (SparkFun Electronics, CC BY 2.0), `SFPL Main Branch Exterior from Grove & Hyde St.jpg` (ECTran71, CC BY-SA 4.0), `SF Public Library Main Branch Larkin St. entrance.JPG`, `... south entrance.JPG`, `... south side.JPG` (BrokenSphere, CC BY-SA 4.0), `SFPL Main Library Full Exterior.jpg` (J. Ash Bowie, CC BY-SA 3.0), `San Francisco Public Library Main Branch Facade.jpg` (aomarks, public domain).

**Guessed.** The night: no free photograph shows it, so the halls behind the doors, some of the windows, the ridges of the galleries and the cone are lit and the columns are lit softly from below. Back walls of the court and the terrace, plant on the roofs, the bed in the forecourt, what the two banners say (only the word LIBRARY; the real ones change and carry the library's sign).

**Weak.** The ramp on Fulton Street does not go down: the ground of the city is level there. Stains on the steel sheets are single browner sheets, not runs. The hall of the library cannot be entered.

**For the film.** From the plaza at (190, 2440), 6 in the evening in June: the low sun on the columns and the panels under the windows. From the air at (250, 2580) and 110 m: the glass cone in its well, the folded roof, the two ridges of light after dark.

## Louise M. Davies Symphony Hall (`davies/`: `plan.js`, `front.js`, `sides.js`, `index.js`)

Opened in 1980 (Skidmore, Owings & Merrill with Pietro Belluschi). A round front of concrete towards the crossing of Van Ness Avenue and Grove Street, a stage house that ends in two blunt points, low wings and a rehearsal hall behind.

**Axes.** Those of City Hall (u east, v south). The house mirrors itself in the diagonal through (-135.8, 158.8): a quarter circle of radius 35.38 with a straight wall of 27.18 on either side, sides cut off square. `at(t, r)` gives a place t metres along the front from its middle and r metres before the wall.

**Measured** in the raw laser points of 2023, the front unrolled along its curve: plinth with ten half-round pots, ledge at 28.62 to 31.0, round moulding 1.16 thick at 37.4, slabs to 41.85, groove, edge of the roof 43.15, roof to 49.1, rim 49.65, the two disc balconies (radius 4.4, ring of 5.5, floor 38.3), side walls, stage house, sunk round roof at 46.35 with ten hoods, wings 31.5, rehearsal hall 36.9, both terraces at 22.9 with their stairs.

**Counted and measured in photographs** (three cameras solved, mean error 2.3 to 5.7 pixels of 1,920): 43 bays, 1.985 m each on the curve and 2.15 m on the straight parts; 42 fins of 0.28 by 0.38 m whose feet are cut at a slant, glass directly behind them; 22 small windows in 10 bays and a half; joints of the slabs at every second fin; six banners, one more on each pier; the name, 26 m long, on the edge of the roof; half-round window and tall window in the sides; pierced screen, sun ledge.

**The foyer** is open behind the thin bars of the glass: two storeys, an inner wall of light posts, round columns, stairs that climb to both sides, clusters of globe lamps. It is dark by day and glows golden after dark. There is no real glass before it.

**After** Wikimedia Commons: `Louise M. Davies Symphony Hall-San Francisco.jpg` (Yair Haklai, CC BY-SA 3.0), `SF Symphony Hall (11146749383).jpg` (GPS from San Francisco, CC BY-SA 2.0), `Louise M. Davies Symphony Hall, San Francisco, California.jpg` (Ken Lund, CC BY-SA 2.0), `San Francisco Davies Symphony Hall 1.jpg` and `2.jpg` (Andreas Praefcke, CC BY 3.0), `Louise M. Davies Symphony Hall at night.jpg` (Prayitno, CC BY 2.0), `Daviessymphonyhall.jpg` (J. Ash Bowie, CC BY-SA 3.0), `Louise M. Davies Symphony Hall, San Francisco (2013) - 2.JPG` (Another Believer, CC BY-SA 3.0).

**Guessed.** The walls towards Franklin Street (no free photograph: plain slabs with joints, one door), the doors in the terrace walls, plan of the foyer behind the glass, the colours of the banners (own ones with the words SYMPHONY and MUSIC; the real ones show portraits and change).

**Left out.** The bronze by Henry Moore on its pedestal before the front: a protected work.

**Weak.** The glass of the foyer mirrors nothing. The hall itself cannot be entered. The city's trees stand where the city has them, not in the row of the photographs.

**For the film.** From the crossing of Van Ness Avenue and Grove Street, (14, 2556), 21:30: the whole front glows, traffic passes before it. From the air over the plaza at (105, 2475) and 120 m after dark: two rings of golden light, City Hall beside them.

## United Nations Plaza

The promenade in `nations/plan.js` uses the axes of the brick paving in `regions/squares/nations.ground.js`. It adds no fill to the ground and changes no buildings. The small closed outlines in `nations/entries.js` leave room to walk between the standards and outside the plinth. The marker beside the fountain has its own orientation.

**Measured.** The [2023 USGS point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SanFrancisco_1_B23/ept.json) is public domain. The window x 396 to 623, z 2288 to 2454 contains 3,549,129 returns. Sections through the two rows locate sixteen square shafts, their globes and the gap in the middle. The shaft centres lie 5.85 to 5.93 m either side of the axis. The usual interval is about 11.8 m, with 15.9 m between the two groups. Both staffs rise about 25 m from the paving. The cut face of the dark stone rises toward the back. The monument base spans 7.16 by 4.52 m. Its upper ledge is at 19.69 m and the highest points cluster near 23.5 m. Bases meet the J5 ground individually.

**History and materials.** [San Francisco Planning, Civic Center landscape features, p. 7](https://default.sfplanning.org/Preservation/cultural_landscape/CivicCenter_CL_Features.pdf#page=7) and [Better Market Street, cultural resources, Appendix 6](https://sfmea.sfplanning.org/Appendix%206%20-%20Cultural%20Resources%20Supporting%20Material.pdf#page=255) describe the light standards, their later globes and the monuments. The [San Francisco Arts Commission collection](https://kiosk.sfartscommission.org/objects-1/list?page=2&query=Portfolios+%3D+%22451%22&records=25&sort=52) identifies the bronze mounted figure and concrete base, accession 1984.70.

**Photographs studied.** Commons titles link to the original pages and credits. The local records are in `data/raw/photos/landmarks/federal/credits.json`. No photographs or textures from them ship with the model.

- [2017 50 United Nations Plaza Federal Office Building](https://commons.wikimedia.org/wiki/File:2017_50_United_Nations_Plaza_Federal_Office_Building.jpg) and [view from Hyde Street](https://commons.wikimedia.org/wiki/File:2017_50_United_Nations_Plaza_Federal_Office_Building_from_Hyde_Street.jpg), 22 April 2017, CC BY-SA 4.0.
- [50 UN Plaza San Francisco outside](https://commons.wikimedia.org/wiki/File:50_UN_Plaza_San_Francisco_outside.JPG), 1 October 2015, CC BY-SA 4.0.
- [UN Plaza, San Francisco](https://commons.wikimedia.org/wiki/File:UN_Plaza,_San_Francisco_-_panoramio.jpg), 7 May 2011, CC BY 3.0.

**Interpretation.** The equestrian silhouette, reliefs and folds are original modelling. The face has no portrait detail. Broad lines suggest inscriptions. No heraldry or emblems are reproduced. The floodlight fittings, thickness of the globe straps, bronze colours and illumination are estimates. The masts are shown bare as in the survey. Flags vary. No changes were made to the neighbouring fountain.

**Check.** Run `node tools/landmark.mjs civic-center bolivar-monument nations-pillars nations-stone` for both distances. Inspect the bases on the real slope, the view west from the Market Street end at dusk, both sides of the horse and the upper face of the marker from the air.

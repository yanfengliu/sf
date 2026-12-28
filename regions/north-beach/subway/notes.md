# Chinatown Station

The public entrances and roof occupy K4 above the same block of Stockton Street. The station replaces the generated exterior at `[994.75, 752]`. The retained service door on Washington Street keeps its original approach. Both public doors face Stockton Street.

## Measurements

In `china-plan.js`, `u` goes east along Washington and `v` goes south along Stockton. The axes turn 9.42° from the city grid. Heights are metres above sea level. The 2023 [USGS San Francisco lidar](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SanFrancisco_1_B23/ept.json) is public domain. A local crop of 2.11 million returns gives the outside walls, skylight, open terraces and shade structure. Street directions and the two public entrances also use data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

| Feature | Local measurements in metres |
| --- | --- |
| Main door | Wall at u 12.36, clear between v −18.21 and −11.34. Floor 35.08 |
| Secondary door | Angled return near u 4.89, v 8.44. Floor 35.85 |
| Service door | u 2.28, v −19.85. Sill 36.09 |
| Street stairs | From 37.09 by nine risers to 38.69, then six more to 39.75 |
| Upper terraces | Two more flights of four. Landings at 40.41 and 41.09 |
| Circular canopy | Centre u 5.55, v −9.46. Radius 4.57. Top slats near 44.7 |
| Lift enclosure | Top 46.56 |

### What visitors can reach

The station hall sits below the public terrace. The single ground surface carries the street stair, its landings and the passage through the station. At v 11.28, the higher landing meets the roof. `station.deck(x, z, from)` lets a walker continue on the roof at 40.41 m or pass underneath on the lower floor. The shorter sloping floor in the same function carries a walker along the moving steps. Wall bases keep the upper benches, rails and posts out of the way below. The railing stops a walker on the terrace.

The station card takes visitors through the main entrance. Clicking **Go outside** or pressing Escape leaves the open hall via Stockton. Both gates also work on foot. The deck uses the normal nearby shadow cascades without taking another numbered far-shadow map. A single misplaced wooden bench is suppressed at the station, where the numbered ground furniture would otherwise float inside the hall.

The visible lower stair, lift doors, ceiling, panels and lighting are inferred from public photographs. The moving stairs run in opposite directions. Only the visible part of the descent is represented. It terminates at a lower landing with screens at 31.84 m. Lifts, trains and travel below that landing are outside this model. Wall graphics, letter strokes, the route diagram and the folded seats are original approximations. The glazed frieze uses an abstract colour pattern in place of the public artwork.

The released simulated days retain their current door and route numbers. The generated block still has synthetic household and work assignments to its north door. They need a future population rebuild to move elsewhere. No station traffic has been redirected or retimed for this model.

## Reference study

The [transit agency's station page](https://www.sfmta.com/places/chinatown-rose-pak-station), [southbound stops](https://www.sfmta.com/routes/t-third-street), [2015 planning proposal](https://commissions.sfplanning.org/cpcpackets/2012.0641C.pdf#page=50) and [May 2021 construction report](https://www.sfmta.com/sites/default/files/reports-and-documents/2021/08/cs_transmittal_no_2612_may_2021_monthly_progress_report.pdf) clarify the placement of the stairs and the purpose of the upper walk. The earlier drawings were used only for orientation.

The following Wikimedia Commons photographs were viewed for study only. No photographic pixels, artwork or logos are embedded in the model.

- [Exterior of Chinatown station headhouse](https://commons.wikimedia.org/wiki/File:Exterior_of_Chinatown_station_headhouse,_November_2022.jpg), 19 November 2022, CC BY-SA 4.0
- [Main entrance to Chinatown station](https://commons.wikimedia.org/wiki/File:Main_entrance_to_Chinatown_station,_November_2022.jpg), 19 November 2022, CC BY-SA 4.0
- [Secondary entrance to Chinatown station](https://commons.wikimedia.org/wiki/File:Secondary_entrance_to_Chinatown_station,_November_2022.jpg), 19 November 2022, CC BY-SA 4.0
- [Park atop Chinatown station](https://commons.wikimedia.org/wiki/File:Park_atop_Chinatown_station,_November_2022.jpg), 19 November 2022, CC BY-SA 4.0
- [Elevators in Chinatown station headhouse](https://commons.wikimedia.org/wiki/File:Elevators_in_Chinatown_station_headhouse,_November_2022.jpg), 19 November 2022, CC BY-SA 4.0
- [Interior of Chinatown station headhouse (1)](https://commons.wikimedia.org/wiki/File:Interior_of_Chinatown_station_headhouse_%281%29,_November_2022.jpg), 19 November 2022, CC BY-SA 4.0
- [Interior of Chinatown station headhouse (2)](https://commons.wikimedia.org/wiki/File:Interior_of_Chinatown_station_headhouse_%282%29,_November_2022.jpg), 19 November 2022, CC BY-SA 4.0
- [Escalators in Chinatown station headhouse](https://commons.wikimedia.org/wiki/File:Escalators_in_Chinatown_station_headhouse,_November_2022.jpg), 19 November 2022, CC BY-SA 4.0
- [Chinatown Rose Pak Muni Station Headhouse](https://commons.wikimedia.org/wiki/File:Chinatown_Rose_Pak_Muni_Station_Headhouse.jpg), 2026-04-25, CC BY-SA 4.0
- [Chinatown Rose Pak station roof](https://commons.wikimedia.org/wiki/File:Chinatown_Rose_Pak_station_roof.jpg), 2022-11-19, CC0
- [Rooftop plaza at San Francisco Muni's Chinatown-Rose Pak station](https://commons.wikimedia.org/wiki/File:Rooftop_plaza_at_San_Francisco_Muni%27s_Chinatown-Rose_Pak_station.jpg), 2022-12-25, CC0

## Checks

Run `node tools/landmark.mjs north-beach chinatown-station` and `node regions/soma/entrances/check-steps.mjs`. Inspect both public gates by day and at night. From the main gate walk to the opposite lifts, then down each side of the glass hall. From the second door follow the ramp north. Climb the street steps and cross the roof seam in both directions without dropping to the hall. Walk east to the glass edge. Check the Washington Street door, the streets on either side and ordinary room entry in the adjacent block.

# Union Square, Geary Street

[SFMTA](https://www.sfmta.com/places/union-squaremarket-street-station) identifies the public entrance on the south side of the square. The eastbound stair and lift follow the OpenStreetMap entrance and footway survey. The 2023 USGS scan resolves the two brown stone enclosures, the upper rail, ramp and west steps, the crossfall and pavement. The laser cannot see the lower hall. I used the mapped 50 steps and length of the adjacent moving stair to estimate a 7 m drop. The intermediate landing, panel spacing, rail posts, lights and ceiling beams are fitted by eye. The coloured glass uses original geometric marks.

The park path crosses the roof of the station. Its north edge joins the ordinary square paving. At the same point below it the fixed stair, the moving stair and the street vestibule have different floors. The visible stair ends at a modelled screen on the lower landing. The lift doors are closed. There is no connecting tunnel, platform or ride in this piece. Preserve the existing station trips until both days can be routed and timed to the new entrances.

For a close comparison, look east across the stair from the public arrival point, back west from the lower landing, and at the roof from the low ramp by the palm bed. Test the west steps and the ramp in both directions, click the street gate and the roof, use the exit button or Escape, and check that a click beside the ramp still selects the square.

- [North lobby of Union Square Market Street station](https://commons.wikimedia.org/wiki/File:North_lobby_of_Union_Square_Market_Street_station,_November_2022.jpg), 15 November 2022, CC BY-SA 4.0
- [North stairs at Union Square Market Street station](https://commons.wikimedia.org/wiki/File:North_stairs_at_Union_Square_Market_Street_station,_November_2022.jpg), 15 November 2022, CC BY-SA 4.0
- [North headhouse of Union Square Market Street station](https://commons.wikimedia.org/wiki/File:North_headhouse_of_Union_Square_Market_Street_station,_November_2022.jpg), 19 November 2022, CC BY-SA 4.0
- [North exit from Union Square Market Street station](https://commons.wikimedia.org/wiki/File:North_exit_from_Union_Square_Market_Street_station,_November_2022.jpg), 15 November 2022, CC BY-SA 4.0

Run `node tools/landmark.mjs north-beach union-square union-square-station` and `node regions/soma/entrances/check-steps.mjs` for both viewing distances and the moving stair.

## Powell and Union Square, Ellis Street

[BART’s public station map](https://www.bart.gov/sites/default/files/documents/station/HSP_POWL-station.pdf) marks this corner entrance A3. The [Historic Preservation Commission staff report of 15 June 2016](https://commissions.sfplanning.org/hpcpackets/2015-014090PTA.pdf) describes a building of two tall storeys with a station vestibule beneath their south-east corner, recessed glazing and the proposed changes to the exterior. The proposed finishes are supporting evidence only. The 2023 USGS returns locate the rooflight and the outer roof. The walls inside, the bottom landing and the first turn below street level are estimates. The model ends at the lower landing. There is no connecting tunnel, platform or ride. Street trips retain the existing destinations and times.

The axes in `ellis-plan.js` start at the mapped upper landing, turned 9.42° as at Union Square. The model puts the stair axis about 3.5 m north of that point to keep the existing corner doorway and the three entrances along Ellis open. The fifth doorway faces Stockton. The street slopes south to Ellis. Inside the entry two metres of paving meet a landing at 12.99 m. Twenty-two rises of 0.17 m reach the lower landing at 9.25 m.

The rooflight at local (−8.197, −9.772) has a radius of 5.055 m. Its plane at 25.21 m slopes by 0.155 m per metre. The office retains its original location and entrances. The setting `keepLevels` holds the two tall floors at the measured spacing while the room plan leaves a recess for the station on the lower floor. The room layout is an estimate. Selecting the public entrance should offer a visit to the stair. Selecting the window above it or one of the commercial doors should offer a visit to the building.

- [Ellis Street entrance to Powell and Union Square Market Street station](https://commons.wikimedia.org/wiki/File:Ellis_Street_entrance_to_Powell_and_Union_Square_Market_Street_station,_November_2022.jpg), 19 November 2022, CC BY-SA 4.0
- [South fare lobby at Union Square Market Street station](https://commons.wikimedia.org/wiki/File:South_fare_lobby_at_Union_Square_Market_Street_station,_November_2022.jpg), 19 November 2022, CC BY-SA 4.0
- [Powell St station exit at Stockton-Ellis intersection (December 2025)](https://commons.wikimedia.org/wiki/File:Powell_St_station_exit_at_Stockton-Ellis_intersection_%28December_2025%29.jpg), 2025-12-26, CC BY-SA 4.0

Run `node tools/landmark.mjs north-beach ellis-station`, `node regions/soma/entrances/check-picks.mjs` and `node regions/soma/entrances/check-steps.mjs`. Walk out of the landing, down either side of the centre rail and back up the moving stair. Verify the corner door separately from the A3 entry and check that the upper window opens the office, even from across Stockton.

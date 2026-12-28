# Streets beyond the city survey

The city curb survey thins out around the county line. The southern strip
already had houses and a street map. New street edges there are estimates.
Keep the surveyed lines, the hand-drawn school block and the openings in
retaining walls when fitting the neighbouring blocks.

## Local inputs

On 27 December 2026 (Pacific), the lead requested the following grids for
sheets C12 through J12 with `tools/data/fetch-raster.mjs`. The service,
bands and boundaries for each tile are in that script. Raw files and
working rasters stay on this machine.

| Grid | Provider and layer | Sampling in our frame | Terms |
| --- | --- | --- | --- |
| `dem_<sheet>` | [USGS National Map 3DEP elevation](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) | 1 m with a 10 m margin | [Public domain](https://www.usgs.gov/faqs/what-are-terms-uselicensing-map-services-and-data-national-map) |
| `naip_<sheet>`, `nir_<sheet>` | [USGS National Map, USDA National Agriculture Imagery Program](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer) | 0.4 m, natural colour and near infrared | [Public domain](https://www.usgs.gov/faqs/what-are-terms-uselicensing-map-services-and-data-national-map) |

The aerials are for study and measurements only. Street axes, sidewalk
paths and access tags come from the project's existing open map extract,
[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
under the Open Database License. The building and curb sources are the
same ones used for the rest of the city.

## Yards south of the county line

The [County of San Mateo GIS download page](https://www.smcgov.org/tsd/gis-data-download)
offers an [active parcels archive](https://gis-data-downloads.s3-us-west-1.amazonaws.com/SAN_MATEO_COUNTY_ACTIVE_PARCELS_GEOJSON.zip).
The page gives no separate reuse licence for that file. Keep both the
archive and the derived outlines local. Check permission before public use.
The snapshot dated 27 December 2026 UTC arrived on 28 December UTC.
The receipt in the local download log records the source and size.

Run `node tools/heavy.mjs bake --gb 3 --as data -- node tools/data/south-lots.mjs`
before the southern yards. Repeat with `--check` to compare the saved shapes
against the same archive. The conversion uses [California State Plane zone 3](https://geodesy.noaa.gov/PUBS_LIB/ManualNOSNGS5.pdf#page=74)
in US survey feet. The first export has 235,544 features and 236,390
polygons including the pieces of multipart shapes. The cropped file has
11,281 distinct outlines. Only arrays of coordinates go into it. No
parcel attributes or owner information are needed to draw the yards.

## Where the street survey ends

The detailed street mesh ends at z = 11,760 m. The next 540 m still have
the same elevation grid, yard survey and mapped road axes. The bay bake
uses those heights and estimates the colour of each 1.3 m patch from its
material, brightness, aerial survey and distance to a road. Paving has
priority at crossings. Tunnel roads stay hidden. Traffic, trees, individual
kerbs and fences do not all continue across that boundary.

Use the lead’s bake queue for the following passes in order.

1. Run `tools/data/osm.mjs peninsula` against the local map extract. The
   extra box covers roads beyond the detailed street network.
2. Finish the yards on C12 through L12. On a first build, F12 defers
   painting the school field until the regional ground exists.
3. Run `tools/bake/bay.mjs` for both `bay.bin` and `peninsula.bin`.
   Whenever the regional heights change, refresh the clipped field using
   the [field checks](play.md#school-fields). The two sets of triangles
   must match at the join.

On 28 December the local build and the separate test build of both bay
files were byte-identical. The regional file carries 22,838 buildings and
the separate southern file carries 15,758. The strip is still easier to
spot at a road or a wood than on the new school track.

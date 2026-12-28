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

# Building Stories

A curated map of places with compelling historical stories in Tuscaloosa County, Alabama. A place may be mapped without being open to visitors.

## Prototype

Serve the repository over HTTP (GitHub Pages or a local static server); `index.html` fetches `data/stories.json`. The JSON is the canonical collection, with stable IDs, source URLs, location role and nullable coordinates. Leaflet and OpenStreetMap require an internet connection. Saved coordinates load at startup; no live geocoding is used. Street-block pins use several county address points to represent the block, not individual residences. Shared locations use one marker with a story count. Locality pins remain optional and are not incident pins. Each newly mapped location links to its incident and coordinate sources.

## Browse the county

The Community picker uses the [USGS GNIS Alabama extract](https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/DomesticNames/DomesticNames_AL_Text.zip), class Populated Place, county FIPS 01125. The index includes neighborhoods and historical names, not just incorporated towns or legally defined townships. Named points were checked against the [U.S. Census TIGERweb county boundary](https://tigerweb.geo.census.gov/tigerweb/) and stored in `data/communities.json`. The boundary is simplified for display, not for legal or surveying use. A blue ring is the named point, not a story pin. The picker matches explicit community tags and named location labels, not proximity; an empty result does not imply nothing happened there.

## Research priorities

- [Alabama Memory Project](https://adhc.lib.ua.edu/Alabama_Memory/s/alabamamemoryproject/page/our-methods)
- [Tuscaloosa News issue index, 1960–1964](https://books.google.com/books?atm_aiy=1960&id=8Us_AAAAIBAJ)

- [Google Tuscaloosa News archive](https://books.google.com/books?id=XjwdAAAAIBAJ)
- [Tuscaloosa News / NewsBank](https://tuscaloosanews.newsbank.com/)
- [Chronicling America](https://chroniclingamerica.loc.gov/)
- [Justia](https://law.justia.com/) and [CourtListener](https://www.courtlistener.com/)
- [Tuscaloosa County Sheriff's Office cold cases](https://www.tcsoal.org/solve-crime/cold-cases)
- [Library of Congress Sanborn maps](https://www.loc.gov/collections/sanborn-maps/)

Prefer the documented place where the event or a directly related action occurred. Do not substitute a memorial, a renamed street, or a commemorative marker at another location. Use the documented incident address when a public primary record (or reliable reporting citing that record) and an independent map source agree. If only the street block or community is known, visibly label that limit. Record incident dates, source URLs, location roles, confidence, and historical address evidence. Distinguish incident scenes from recovery sites. Do not identify current private residents or infer anything about them from a historical event. Use block-level locations by default for residences. An exact historical incident address may be included under that sourcing standard; list no present-day resident information. Do not assume current buildings are the original structures. Preserve source discrepancies and check copyright before reproducing archival images.

## Recent source coverage

- [University of Alabama Police Daily Crime Log](https://police.ua.edu/daily-crime-log/): rolling public log, not the city's historical blotter. A log entry establishes a report, not guilt or a court disposition. Routine entries and sensitive private addresses are not imported.
- [City of Tuscaloosa public records](https://www.tuscaloosa.com/government/city-clerk/public-records-request): route for underlying city reports; no request was submitted in this release.
- [Sheriff’s Office missing persons](https://www.tcsoal.org/solve-crime/missing-persons), Alabama appeals, city police publications, MSHA investigations, USGS reports, NPS nominations, and Tuscaloosa Area Virtual Museum photographs supplied record-level evidence for v0.17.
- Floods, tornadoes, and widespread events may use a single labeled landmark rather than a point of origin or a full event footprint. A commemorative marker is not an incident scene. The two Northport riverfront stories deliberately share one reference point.

## Highway 69 South pass

The [Highway 69 South view](https://trentpierce.github.io/building-stories/?q=Highway+69+South) is a corridor search, including nearby named roads rather than every address with the same postal label. Federal releases establish documented commercial addresses and allegations, not universal case outcomes. The [ALDOT mile marker inventory](https://services.arcgis.com/LZzQi3xDiclG6XvQ/ArcGIS/rest/services/ALDOT_Mile_Marker/FeatureServer) establishes the mapped point for reported milepost references, not the point of impact. In particular, don't merge the [Maxwell Swamp recovery in Holliday v. State](https://law.justia.com/cases/alabama/court-of-appeals-criminal/1994/cr-92-853-0.html) with Maxwell Loop Road without independent evidence. The [1958 Beasley collision decision](https://www.casemine.com/judgement/us/59149d2badd7b0493464c724) places it by a filling station and a café south of Tuscaloosa but doesn't identify a block; the parcel is not verified.

## Finding exact historical addresses

The **Incident source** on each list card and detail panel links directly to an event record or report. The expanded panel separates the event source from evidence for the location, coordinates, and case outcome.

- Search a **venue name** plus `pleaded guilty`, `Hobbs Act`, `sentenced`, or `identified`. Compare archived [FBI releases](https://archives.fbi.gov/archives/birmingham/press-releases) with [DOJ district releases](https://www.justice.gov/usao-ndal/pr) to distinguish charges from outcomes.
- For moved or renamed bank branches, look up branch address and reporting year in the [FDIC Summary of Deposits](https://www.fdic.gov/bank-financial-reports/summary-deposits). A current branch locator alone is not historical evidence.
- Search `site address`, `inspection number`, `NRC`, `probable cause`, or `runway` in [OSHA records](https://www.osha.gov/ords/imis/establishment.html), [EPA response records](https://response.epa.gov/), and [NTSB investigations](https://www.ntsb.gov/Pages/AviationQueryv2.aspx). Separate the facility address from the mailing office and distinguish runway coordinates from a precise impact point.
- Search state appellate decisions by a place word like `culvert`, `ballfield`, or a former storefront name. Check historical permits, city directories, archival advertisements and aerial photos before assigning an exact address. A place searched for evidence is not automatically an incident scene.

## Hosting

GitHub Pages serves the root of main at https://trentpierce.github.io/building-stories/.

The published HTML includes a `noindex, nofollow` directive. Crawlers must be able to read it, so do not block the project in `robots.txt`. This is not access control: the Pages URL and public source repository remain accessible without sign-in.

## Aviation and the PIN screen (v0.22)

- The Aviation filter groups civil aircraft crashes and other aviation accidents with a direct incident source on every card. Primary sources include NTSB final and factual reports, the Embry-Riddle archive of original NTSB briefs, FAA airfield records, and Army Corps navigation records. Report coordinates are estimates unless the report establishes an actual wreckage site. A gray reference marker is not an impact location. Where the report's map point conflicts with its narrative, the map does not use that point as an incident location.
- The browser asks for a four-digit PIN before it displays the map or requests the story data. This is a casual screen, not authentication: GitHub Pages and the Git repository still serve public static files, and the PIN can be bypassed. The noindex directive remains in place.

## Editorial and coordinate audit (v0.23)

The [story-by-story audit](AUDIT-2026-12-18.md) records the removed reopening entry and unsupported pins, editorial flags, evidence-backed GPS changes and unresolved locations. Generic city/county placeholders are not scene pins. Named community, airfield and other reference points are off by default and can be shown explicitly. The map distinguishes historical incident sites from separate public visiting locations or interpretive markers. Read the source and check public access before visiting.

## Explorer and review workflow (v0.26)

- Desktop map and independently scrolling cards; mobile map, expandable/drag-resizable story sheet; category, era, exact year range, community, viewport, and chronological controls.
- Category markers distinguish documented features, estimates, and opt-in reference locations. Count clusters are navigational only. The map offers street, satellite and a USGS 1971 Tuscaloosa quadrangle overlay with limited coverage. Map imagery is supplied by the named providers.
- Nearby public history shows only locations with verified access notes. Distance is straight-line. The browser requests location only on click; coordinates are held in page memory and not included in requests or written to storage. Clearing Nearby, reset, or locking clears the position.
- Archival comparisons distinguish historic and later images. Reuse requires item-level rights evidence; otherwise only an archive link appears. Google Street View opens in its own tab at eligible public sites. Its capture date and availability can vary.
- Edit `data/stories.json` and `data/properties.json`; record any open issues in the [research bench](research/README.md). Run `node scripts/build-indexes.cjs` to regenerate categories, location, media and source indexes plus the structured queue. Validate with `node scripts/validate-data.cjs --self-test`. Run `node scripts/validate-data.cjs --links` to check external URLs without treating transient HTTP failures as bad evidence.

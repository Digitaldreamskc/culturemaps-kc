# CultureMap KC

CultureMap KC is the cultural access project within KC Atlas. Residents and visitors can browse museums, galleries, music venues, theaters, murals, and historic sites, open a place, and suggest one that is missing. A reviewer can approve or reject suggestions.

This repository runs as a demo without any API keys. When Supabase or Mapbox environment variables are present, those live integrations are used instead of the fallbacks below.

## Run the demo

Node 22 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Useful checks:

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

## Click through

1. On the home page, filter the map or search by name.
2. Select a pin or a list item and open the address in Google Maps.
3. Use Suggest a place. In the demo, the suggestion is stored in this browser.
4. Open Review, approve the suggestion, then return to the map. The new pin is on this device only.

The review queue starts with two sample suggestions so that step works before you add your own.

## Sample data

Without Supabase, the map reads `src/data/sample-locations.json` and the committed public-record snapshot in `src/data/public-records.json`. Refresh that snapshot with `npm run sync:records`. The snapshot comes from Open Data KC: the National Register of Historic Places extract and the Cultural Asset Inventory. The sync also queries the National Park Service NPGallery for matching listing numbers. The NPS map service query is included, and the snapshot records it when that service does not answer. Short descriptions were written for this demo. They are not a live directory, quotes, or statistics. Neighborhood labels are general browsing labels, not official boundaries.

Public funding badges cite USAspending awards. Places at risk cite a documented closure. Neighborhood stories summarize Speaking of Kansas City oral history collections and link to those pages. Each place card includes a how-to-support link.

`src/data/sample-submissions.json` seeds the review queue with two pending suggestions. Each description starts with "Sample queue item." Approving one adds it to the map in `localStorage` under `culturemap-kc-demo-v1`. Rejecting one leaves the map unchanged. Clearing site data for this origin removes demo suggestions and approved pins. The original sample places come back on the next visit.

The sample set does not include a mural. That category explains how to suggest one.

If Supabase is configured but the request fails, the map falls back to this sample set and says so on the page.

## Optional environment variables

No variable is required for the demo. Put them in `.env.local` if you have a project to connect. Do not commit that file.

| Variable | What it does |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | With the anon key, the map reads the `locations` table and suggestions are stored in `location_submissions`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase anon key. Both Supabase variables must be set together. |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Draws the street map with a Mapbox style. Without it, the map uses [OpenFreeMap](https://openfreemap.org/) tiles. Addresses on the suggest form are looked up with OpenStreetMap Nominatim. |

When Supabase is configured, `/admin` asks for a signed-in user whose `profiles.role` is `admin`. The checked-in `profiles` table does not yet include a `role` column, so a live review gate needs that column and a reviewer account before sign-in can succeed. `/login` is only a password form for that case. The public demo does not use it.

This demo does not change a live database unless those Supabase keys are present in the environment.

## What is still needed for a published directory

- A Supabase project with `locations` and `location_submissions`, plus admin profiles.
- A review of the sample descriptions before they are treated as a published guide.
- A Mapbox token if the host content security policy only allows Mapbox tiles. The repo's Netlify config is unchanged and only allows Mapbox in `connect-src` and `img-src`, so the tokenless basemap is for local use and for hosts that allow OpenFreeMap.

## KC Atlas cultural access project

CultureMap accompanies [KC Atlas](https://kc-capital-atlas.vercel.app/).
Open `/access/` to compare documented places in two neighborhoods. The
comparison uses the active directory, including approved local suggestions
in demo mode. The street map and compare view open the same place details.

### Public data snapshot, December 15, 2026

- [KCMO census neighborhoods](https://data.kcmo.org/d/vq6h-tqrf), WGS84 shapefile. The comparison includes 240 named features, omitting six unnamed features. Polygon rings were simplified by 0.00016 degrees and rounded to five decimal places. Place pins are assigned by point-in-polygon. Small positional differences can affect boundary-adjacent pins.
- [KCMO council districts](https://maps2.kcmo.org/kcgis/rest/services/Data_Layers/Council_Districts/FeatureServer/0), all six districts. A district at a neighborhood label identifies the location of that label. The map shows intersections with other districts.
- [RideKC GTFS](https://ridekc.org/static-gtfs), October 4, 2026 through January 2, 2027. For each curated pin, the nearest stop by great-circle distance was chosen from stops with scheduled pickups. Routes join stop times to trips and routes; opposite-direction stops may differ. OSRM pedestrian routes on [OpenStreetMap](https://routing.openstreetmap.de/) estimate distance from that stop to the pin. Use directions to check the route to an actual entrance.
- Each of the 19 curated records in `src/data/place-access.json` carries an admission source, support destination and review date. Update the date when the linked evidence is checked. Community submissions stay pending for these fields until researched.

Run `npm run storybook` for directory, empty, loading, error, verified-place and community-record examples.

## The $20 Saturday

The homepage compares two fixed, stop-to-stop outings for December 19, 2026.
The rider can change their budget and optional round-trip walking limit.
Fares cover one adult, two rides, and free general admission. Walking distance
comes from pedestrian routes, including the walk back to the original platform.
The map lives at `/map/`; older links containing a map search or place ID redirect there.

The dated schedule, stop IDs, feed version, and walking estimates are in
`src/data/saturday-trips.json`. Download the [RideKC static feed](https://ridekc.org/static-gtfs)
and run `python3 scripts/check-saturday-feed.py path/to/feed.zip` to confirm the
service calendar, exceptions, direction, stop order, pickup, drop-off and times.
A newer feed can omit archived trips. Check fares, museum hours, pedestrian routes,
and dated alerts again before publishing a comparison for another Saturday.

### Saturday neighborhood planner

The homepage checks a one-hour visit from noon to 1 pm on December 19, 2026. It compares walking and direct scheduled KCATA bus or streetcar rides independently in each direction, including the walks between venues, stops and the starting point. It allows departure from 9 am and requires arrival home by 5 pm, Kansas City time. Among trips within both limits it shows the shortest elapsed round trip for each venue.

The timetable comes from [RideKC static GTFS](https://ridekc.org/static-gtfs). The feed used for this Saturday has SHA-256 `4e6ccfba96c5c9aaa166f5e80ce18474a58823fd9dbf2f8b3b287db5937b839a`. Run `python3 scripts/planner/build.py feed.zip` and then `python3 scripts/planner/walks.py` to rebuild the schedule and walking snapshots. The latter requests pedestrian routes from the FOSSGIS OpenStreetMap routing service. Addresses use the City of Kansas City geocoder. For a new service date, recheck calendar exceptions, hours, admission and fares and update the displayed date.

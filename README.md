# CultureMap KC

CultureMap KC is a community map of cultural places in Kansas City. Residents and visitors can browse museums, galleries, music venues, theaters, murals, and historic sites, open a place, and suggest one that is missing. A reviewer can approve or reject suggestions.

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

Without Supabase, the map reads `src/data/sample-locations.json`. Those are real public places in Kansas City. The short descriptions were written for this demo. They are not a live directory, quotes, or statistics. Neighborhood labels are general browsing labels, not official boundaries.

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

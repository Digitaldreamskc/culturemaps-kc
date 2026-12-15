import { gunzipSync } from 'node:zlib';
import { NextResponse } from 'next/server';
import areas from '@/data/kc-boundaries.json';
import stopsData from '@/data/planner/stops.json';
import packed from '@/data/planner/runs.json';
import venueData from '@/data/planner/venues.json';
import seedsData from '@/data/planner/seed-walks.json';
import {
  planVisits,
  type Links,
  type Run,
  type Venue,
  type Walk,
} from '@/lib/planner/search';

const venues = venueData as unknown as Record<string, Venue>;
const seeds = seedsData as unknown as Record<string, Links>;
const stops: Record<string, { name: string; xy: number[] }> = stopsData;
const runs: Run[] = JSON.parse(
  gunzipSync(Buffer.from(packed, 'base64')).toString(),
);
const response = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
async function requestJson(url: string) {
  const result = await fetch(url, {
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  });
  if (!result.ok) throw Error('Provider unavailable');
  return result.json();
}

async function walks(xy: number[]): Promise<Links> {
  const dist = (p: number[]) =>
    Math.hypot((xy[0] - p[0]) * 86400, (xy[1] - p[1]) * 111100);
  const ids = Object.keys(stops)
    .sort((a, b) => dist(stops[a].xy) - dist(stops[b].xy))
    .slice(0, 24)
    .concat(Object.keys(venues));
  const coords = [xy, ...ids.map((id) => stops[id]?.xy ?? venues[id].xy)]
    .map((p) => p.join(','))
    .join(';');
  const url =
    'https://routing.openstreetmap.de/routed-foot/table/v1/driving/' +
    coords +
    '?annotations=distance,duration';
  const m = await requestJson(url);
  if (m.code !== 'Ok') throw Error('Walking routes unavailable');
  const links: Links = {};
  ids.forEach((id, n) => {
    const i = n + 1;
    const leg = (a: number, b: number): Walk | null => {
      const snap = m.sources[a].distance + m.destinations[b].distance;
      const meters = m.distances[a][b],
        seconds = m.durations[a][b];
      return snap <= 100 && Number.isFinite(meters) && Number.isFinite(seconds)
        ? [Math.round(meters + snap), Math.round(seconds + snap / 1.2)]
        : null;
    };
    links[id] = [leg(0, i), leg(i, 0)];
  });
  return links;
}
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (
      !body ||
      typeof body.origin !== 'string' ||
      !body.origin.trim() ||
      body.origin.length > 180 ||
      !Number.isSafeInteger(body.cents) ||
      body.cents < 0 ||
      !Number.isFinite(body.miles) ||
      body.miles < 0
    )
      return response(
        {
          error: 'Enter a starting point, a budget and a total walking limit.',
        },
        400,
      );
    const origin = body.origin.trim();
    const area = areas.neighborhoods.find(
      (a) => a.name.toLowerCase() === origin.toLowerCase(),
    );
    let xy = area?.center,
      label = area?.name;
    if (!xy) {
      if (!/^\d+\s+\S/.test(origin))
        return response(
          {
            error:
              'Choose a listed neighborhood or enter a numbered Kansas City, Missouri street address.',
          },
          422,
        );
      const params = new URLSearchParams({
        SingleLine: /kansas city/i.test(origin)
          ? origin
          : origin + ', Kansas City, MO',
        f: 'json',
        outSR: '4326',
        outFields: 'Addr_type',
        maxLocations: '3',
      });
      const data = await requestJson(
        'https://maps2.kcmo.org/kcgis/rest/services/Geocode_Locators/Address_Streets_POI_33/GeocodeServer/findAddressCandidates?' +
          params,
      );
      if (data.error) throw Error('Address service unavailable');
      const c = data.candidates?.[0];
      if (
        !c ||
        c.score < 90 ||
        !['PointAddress', 'StreetAddress'].includes(c.attributes.Addr_type) ||
        (data.candidates[1]?.score === c.score &&
          data.candidates[1].address !== c.address)
      )
        return response(
          {
            error:
              'We could not identify that address. Check the street number and ZIP code or choose a neighborhood.',
          },
          422,
        );
      xy = [c.location.x, c.location.y];
      label = c.address;
    }
    const links = (area && seeds[area.name]) || (await walks(xy));
    const { matches, alternatives } = planVisits(
      links,
      venues,
      runs,
      body.cents,
      body.miles * 1609.344,
    );
    const walkingStops = (leg: (typeof matches)[number]['out']) => ({
      ...leg,
      rides: leg.rides.map((ride) => ({
        ...ride,
        from: stops[ride.from].name,
        to: stops[ride.to].name,
        fromXY: stops[ride.from].xy,
        toXY: stops[ride.to].xy,
      })),
    });
    return response({
      label,
      xy,
      center: !!area,
      alternatives,
      matches: matches.map((match) => ({
        ...match,
        xy: venues[match.id].xy,
        out: walkingStops(match.out),
        back: walkingStops(match.back),
      })),
    });
  } catch {
    return response(
      {
        error:
          'The address or walking service is unavailable. Try again, or search from Crossroads.',
      },
      503,
    );
  }
}

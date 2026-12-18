import facts from '@/data/place-access.json';
import stops from '@/data/ridekc-stops.json';
import { MapLocation } from '@/types/database';

type Visit = {
  cost: string; costSource: string; action: string; supportUrl: string;
  access?: string; accessSource?: string; checked: string;
};

export default function PlaceAccess({ location }: { location: MapLocation }) {
  const visit = (facts as Record<string, Visit | undefined>)[location.id];
  const stop = stops[location.id as keyof typeof stops];
  const destination = encodeURIComponent(location.latitude + ',' + location.longitude);
  const directions = 'https://www.google.com/maps/dir/?api=1&destination=' + destination;
  return (
    <section aria-label="Visit and support" className="divide-y divide-mist border-y border-mist text-sm leading-5">
      <div className="space-y-1 py-3">
        <h3 className="atlas-kicker">Getting there</h3>
        {stop && <>
          <p className="font-semibold">{stop.routes.join(' · ')}</p>
          <p>{stop.stop}. {stop.walkMiles < 0.01 ? 'Stop beside the mapped place.' : 'About '+stop.walkMiles+' mi on foot to the mapped place.'}</p>
          <a className="atlas-link mr-3" href={directions+'&travelmode=walking&origin='+stop.lat+','+stop.lon}>Walking directions</a>
        </>}
        <a className="atlas-link" href={directions+'&travelmode=transit'}>Plan a transit trip</a>
        {stop && <p className="text-xs text-ink/65"><a className="underline" href="https://ridekc.org/static-gtfs">RideKC schedule</a> through Jan 2, 2027. Check service for your travel time.</p>}
      </div>
      <div className="space-y-1 py-3"><h3 className="atlas-kicker">Admission and access</h3>
        {visit ? <><p>{visit.cost} <a className="atlas-link" href={visit.costSource}>Admission details</a></p>
        <p>{visit.access || 'Wheelchair entrance details await confirmation.'} {visit.accessSource && <a className="atlas-link" href={visit.accessSource}>Access details</a>}</p></> : <p>Admission and entrance details await verification.</p>}
      </div>
      <div className="space-y-1 py-3"><h3 className="atlas-kicker">How to support</h3>
        {visit ? <><a className="atlas-link" href={visit.supportUrl}>{visit.action} ↗</a>
          <p className="text-xs text-ink/65">Venue sources checked <time dateTime={visit.checked}>December 15, 2026</time>.</p></> : location.support ? <a className="atlas-link" href={location.support.url}>{location.support.label}</a> : <p>A verified support link is pending for this community record.</p>}
      </div>
    </section>
  );
}

export type Walk = [number, number];
export type Links = Record<string, [Walk | null, Walk | null]>;
type Call = [string, number, number, number, number];
export type Run = [string, string, string, Call[]];
export type Venue = {
  title: string;
  xy: number[];
  price: number;
  hoursUrl: string;
  links: Links;
};
export type Ride = {
  route: string;
  towards: string;
  from: string;
  to: string;
  board: number;
  exit: number;
};
export type Leg = {
  start: number;
  end: number;
  meters: number;
  bus: number;
  rides: Ride[];
  first: Walk;
  last: Walk;
};
export type Match = {
  id: string;
  title: string;
  admission: number;
  fare: number;
  meters: number;
  out: Leg;
  back: Leg;
  hoursUrl: string;
};
const noon = 12 * 3600;
const one = 13 * 3600;

function options(
  origin: Links,
  id: string,
  venue: Venue,
  runs: Run[],
  home: boolean,
  limit: number,
) {
  const legs: Leg[] = [];
  const start = home ? venue.links : origin;
  const end = home ? origin : venue.links;
  const direct = origin[id]?.[home ? 1 : 0];
  if (direct && direct[0] <= limit) {
    const t = home ? one : noon - direct[1];
    legs.push({
      start: t,
      end: t + direct[1],
      meters: direct[0],
      bus: 0,
      rides: [],
      first: direct,
      last: [0, 0],
    });
  }
  for (const [, route, towards, calls] of runs) {
    const boards: { call: Call; walk: Walk }[] = [];
    for (const call of calls) {
      const [stop, arr, dep, pick, drop] = call;
      const last = end[stop]?.[1];
      if (last && drop === 0 && (home || arr + last[1] <= noon)) {
        for (const { call: b, walk: first } of boards) {
          const meters = first[0] + last[0];
          if (meters > limit || b[0] === stop) continue;
          legs.push({
            start: b[2] - first[1],
            end: arr + last[1],
            meters,
            bus: route === 'STCR' ? 0 : 1,
            first,
            last,
            rides: [
              { route, towards, from: b[0], to: stop, board: b[2], exit: arr },
            ],
          });
        }
      }
      const first = start[stop]?.[0];
      if (first && pick === 0 && dep - first[1] >= (home ? one : 9 * 3600))
        boards.push({ call, walk: first });
    }
  }
  const sorted = legs
    .filter((l) => l.start >= 9 * 3600 && l.end <= 17 * 3600)
    .sort((a, b) => (home ? a.end - b.end : b.start - a.start));
  // Keep alternatives that improve walking or fare over earlier choices.
  const best = [Infinity, Infinity];
  return sorted.filter((l) => {
    if (Math.min(...best.slice(0, l.bus + 1)) <= l.meters) return false;
    best[l.bus] = l.meters;
    return true;
  });
}

export function findVisits(
  origin: Links,
  venues: Record<string, Venue>,
  runs: Run[],
  budget: number,
  limit: number,
) {
  const matches: Match[] = [];
  for (const [id, v] of Object.entries(venues)) {
    if (v.price > budget) continue;
    const outs = options(origin, id, v, runs, false, limit);
    const backs = options(origin, id, v, runs, true, limit);
    let best: Match | undefined;
    for (const out of outs)
      for (const back of backs) {
        const fare = 200 * (out.bus + back.bus);
        const meters = out.meters + back.meters;
        if (fare + v.price > budget || meters > limit) continue;
        const duration = back.end - out.start;
        if (
          !best ||
          duration < best.back.end - best.out.start ||
          (duration === best.back.end - best.out.start && meters < best.meters)
        )
          best = {
            id,
            title: v.title,
            admission: v.price,
            fare,
            meters,
            out,
            back,
            hoursUrl: v.hoursUrl,
          };
      }
    if (best) matches.push(best);
  }
  return matches.sort(
    (a, b) => a.back.end - a.out.start - (b.back.end - b.out.start),
  );
}

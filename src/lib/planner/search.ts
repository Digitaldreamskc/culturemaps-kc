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

// Schedule in the same whole minutes the itinerary shows. Allow the full walk
// before a departure and start the final walk after the scheduled arrival.
const roundUp = (seconds: number) => Math.ceil(seconds / 60) * 60;
const roundDown = (seconds: number) => Math.floor(seconds / 60) * 60;

function options(
  origin: Links,
  id: string,
  venue: Venue,
  runs: Run[],
  home: boolean,
) {
  const legs: Leg[] = [];
  const start = home ? venue.links : origin;
  const end = home ? origin : venue.links;
  const direct = origin[id]?.[home ? 1 : 0];
  if (direct) {
    const duration = roundUp(direct[1]);
    const t = home ? one : noon - duration;
    legs.push({
      start: t,
      end: t + duration,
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
      const arrival = roundUp(arr);
      const board = roundDown(dep);
      if (last && drop === 0 && (home || arrival + roundUp(last[1]) <= noon)) {
        for (const { call: b, walk: first } of boards) {
          const meters = first[0] + last[0];
          if (b[0] === stop) continue;
          legs.push({
            start: roundDown(b[2]) - roundUp(first[1]),
            end: arrival + roundUp(last[1]),
            meters,
            bus: route === 'STCR' ? 0 : 1,
            first,
            last,
            rides: [
              {
                route,
                towards,
                from: b[0],
                to: stop,
                board: roundDown(b[2]),
                exit: arrival,
              },
            ],
          });
        }
      }
      const first = start[stop]?.[0];
      if (
        first &&
        pick === 0 &&
        board - roundUp(first[1]) >= (home ? one : 9 * 3600)
      )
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

export type Alternative = { title: string; cents: number; meters: number };

export function planVisits(
  origin: Links,
  venues: Record<string, Venue>,
  runs: Run[],
  budget: number,
  limit: number,
) {
  const matches: Match[] = [];
  let walkOnly: Alternative | undefined;
  let budgetOnly: Alternative | undefined;
  let both: Alternative | undefined;
  for (const [id, v] of Object.entries(venues)) {
    const outs = options(origin, id, v, runs, false);
    const backs = options(origin, id, v, runs, true);
    let best: Match | undefined;
    for (const out of outs)
      for (const back of backs) {
        const fare = 200 * (out.bus + back.bus);
        const meters = out.meters + back.meters;
        const cents = fare + v.price;
        if (cents > budget || meters > limit) {
          const candidate = { title: v.title, cents, meters };
          if (cents <= budget) {
            if (!walkOnly || meters < walkOnly.meters) walkOnly = candidate;
          } else if (meters <= limit) {
            if (!budgetOnly || cents < budgetOnly.cents) budgetOnly = candidate;
          } else if (
            !both ||
            meters < both.meters ||
            (meters === both.meters && cents < both.cents)
          ) {
            both = candidate;
          }
          continue;
        }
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
  matches.sort((a, b) => a.back.end - a.out.start - (b.back.end - b.out.start));
  return {
    matches,
    alternatives: matches.length
      ? {}
      : {
          walkOnly,
          budgetOnly,
          both: walkOnly || budgetOnly ? undefined : both,
        },
  };
}

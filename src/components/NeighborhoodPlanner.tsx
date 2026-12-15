'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { Alternative, Leg, Match, Ride } from '@/lib/planner/search';
import facts from '@/data/place-access.json';

type RouteLeg = Omit<Leg, 'rides'> & {
  rides: (Ride & { fromXY: number[]; toXY: number[] })[];
};
type Trip = Omit<Match, 'out' | 'back'> & {
  xy: number[];
  out: RouteLeg;
  back: RouteLeg;
};
type Alternatives = {
  walkOnly?: Alternative;
  budgetOnly?: Alternative;
  both?: Alternative;
};
type Result = {
  label: string;
  xy: number[];
  center: boolean;
  matches: Trip[];
  alternatives: Alternatives;
  cents: number;
};
const money = (n: number) =>
  (n / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const minutes = (seconds: number) => Math.ceil(seconds / 60);
const clock = (s: number) =>
  new Date(Date.UTC(2000, 0, 1, 0, 0, s)).toLocaleTimeString('en-US', {
    timeZone: 'UTC',
    hour: 'numeric',
    minute: '2-digit',
  });
function Directions({
  from,
  to,
  label,
}: {
  from: number[];
  to: number[];
  label: string;
}) {
  const params = new URLSearchParams({
    api: '1',
    travelmode: 'walking',
    origin: [from[1], from[0]].join(','),
    destination: [to[1], to[0]].join(','),
  });
  return (
    <a
      className="atlas-link"
      href={'https://www.google.com/maps/dir/?' + params}
      aria-label={'Walking directions to ' + label}
    >
      Walking directions
    </a>
  );
}
function mode(leg: Leg) {
  const ride = leg.rides[0];
  if (!ride) return 'Walk';
  return ride.route === 'STCR' ? 'Streetcar' : 'Bus ' + ride.route;
}
function NoTrips({ alternatives }: { alternatives: Alternatives }) {
  const { walkOnly, budgetOnly, both } = alternatives;
  // Round upward so entering the suggestion includes the trip.
  const miles = (meters: number) =>
    (Math.ceil((meters / 1609.344) * 100) / 100).toFixed(2);
  return (
    <div>
      {walkOnly && (
        <p>
          With your current budget, increase your round-trip walking limit to{' '}
          {miles(walkOnly.meters)} mi to visit {walkOnly.title}.
        </p>
      )}
      {budgetOnly && (
        <p>
          With your current walking limit, set your budget to{' '}
          {money(budgetOnly.cents)} to visit {budgetOnly.title}.
        </p>
      )}
      {both && (
        <p>
          For a trip to {both.title}, set your budget to {money(both.cents)} and
          your round-trip walking limit to {miles(both.meters)} mi.
        </p>
      )}
      {!walkOnly && !budgetOnly && !both && (
        <p>
          We found no walking or direct-transit round trip from this starting
          point for the noon visit. Try another address or neighborhood.
        </p>
      )}
    </div>
  );
}
function Journey({
  leg,
  home,
  start,
  end,
  venue,
}: {
  leg: RouteLeg;
  home: boolean;
  start: number[];
  end: number[];
  venue: string;
}) {
  const destination = home ? 'your starting point' : venue;
  const ride = leg.rides[0];
  return (
    <section>
      <h4>{home ? 'Getting home' : 'Getting there'}</h4>
      <p>
        {clock(leg.start)} ·{' '}
        {ride
          ? 'Walk ' + minutes(leg.first[1]) + ' min to ' + ride.from + '.'
          : 'Walk ' +
            minutes(leg.first[1]) +
            ' min directly to ' +
            destination +
            '.'}{' '}
        <Directions
          from={start}
          to={ride?.fromXY ?? end}
          label={ride?.from ?? destination}
        />
      </p>
      {ride && (
        <>
          <p>
            {clock(ride.board)} · Board{' '}
            {ride.route === 'STCR' ? 'the streetcar' : 'bus ' + ride.route}{' '}
            toward {ride.towards}.
          </p>
          <p>
            {clock(ride.exit)} · Get off at {ride.to}. Walk{' '}
            {minutes(leg.last[1])} min to {destination}.{' '}
            <Directions from={ride.toXY} to={end} label={destination} />
          </p>
        </>
      )}
      <p>
        <strong>
          {clock(leg.end)} ·{' '}
          {home ? 'Back at your starting point' : 'Arrive at the venue'}
        </strong>
      </p>
    </section>
  );
}
export default function NeighborhoodPlanner({ names }: { names: string[] }) {
  const [origin, setOrigin] = useState('');
  const [budget, setBudget] = useState('20');
  const [walking, setWalking] = useState('2');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error) errorRef.current?.focus();
    else if (result) headingRef.current?.focus();
  }, [result, error]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    const cents = Math.round(Number(budget) * 100);
    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ origin, cents, miles: Number(walking) }),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error);
      setResult({ ...data, cents });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'The planner could not finish your search.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page-grid sat-page">
      <section className="sat-hero">
        <div className="sat-hero-copy">
          <p className="atlas-kicker">KC Atlas / CultureMap</p>
          <h1>The $20 Saturday</h1>
          <p>
            Where can you go from your neighborhood and still get home? Pick
            your budget and how far you can walk.
          </p>
          <span>Saturday, December 19, 2026 · Kansas City, Missouri</span>
        </div>
        <figure>
          <img
            src="/images/bloch-building.webp"
            width="960"
            height="669"
            alt="The Bloch Building at the Nelson-Atkins Museum of Art"
          />
          <figcaption>Nelson-Atkins Museum of Art</figcaption>
        </figure>
      </section>
      <section className="planner-box">
        <h2>Plan your Saturday</h2>
        <p id="planner-scope">
          Search seven cultural places on foot or by one direct bus or streetcar
          each way. We check the 24 nearest stops at each end. Visit from noon
          to 1 pm. Leave at or after 9 am and return by 5 pm.
        </p>
        <form
          aria-describedby="planner-scope"
          onSubmit={submit}
          onChange={() => {
            setResult(null);
            setError('');
          }}
        >
          <fieldset disabled={busy} className="planner-fields">
            <div className="sat-field">
              <label htmlFor="origin">Starting neighborhood or address</label>
              <input
                id="origin"
                list="kc-areas"
                placeholder="e.g. Crossroads or 414 E 12th St"
                required
                maxLength={180}
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
              />
              <datalist id="kc-areas">
                {names.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </div>
            <div className="sat-field">
              <label htmlFor="budget">Budget per person ($)</label>
              <input
                id="budget"
                type="number"
                min="0"
                step=".01"
                required
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>
            <div className="sat-field">
              <label htmlFor="walking">Round-trip walking limit (mi)</label>
              <input
                id="walking"
                type="number"
                min="0"
                step="any"
                required
                value={walking}
                onChange={(e) => setWalking(e.target.value)}
              />
            </div>
            <button className="btn-primary" type="submit">
              {busy ? 'Checking trips…' : 'Find places'}
            </button>
          </fieldset>
        </form>
        <small>
          Neighborhoods use a central point. Street addresses are looked up by
          KCMO. Walking routes use OpenStreetMap.
        </small>
      </section>
      <div aria-busy={busy}>
        {error && (
          <p
            className="planner-box planner-outcome"
            ref={errorRef}
            tabIndex={-1}
          >
            {error}
          </p>
        )}
        {result && (
          <section className="planner-box">
            <p className="atlas-kicker">Your Saturday</p>
            <h2 className="planner-outcome" ref={headingRef} tabIndex={-1}>
              {result.matches.length}{' '}
              {result.matches.length === 1 ? 'place fits' : 'places fit'} your
              round trip
            </h2>
            <p>
              From {result.label}
              {result.center ? ' neighborhood center' : ''} ·{' '}
              <a
                className="atlas-link"
                href={
                  'https://www.openstreetmap.org/?mlat=' +
                  result.xy[1] +
                  '&mlon=' +
                  result.xy[0] +
                  '#map=17/' +
                  result.xy[1] +
                  '/' +
                  result.xy[0]
                }
              >
                See starting point
              </a>
            </p>
            {!result.matches.length && (
              <NoTrips alternatives={result.alternatives} />
            )}
            <div className="planner-results">
              {result.matches.map((m) => {
                const info = facts[('sample-' + m.id) as keyof typeof facts];
                return (
                  <article key={m.id}>
                    <p className="atlas-kicker">
                      {money(result.cents - m.admission - m.fare)} left
                    </p>
                    <h3>{m.title}</h3>
                    <p>
                      {money(m.admission)} admission + {money(m.fare)}{' '}
                      round-trip transit
                    </p>
                    <p>
                      {(m.meters / 1609.344).toFixed(2)} mi walking total · Home
                      by {clock(m.back.end)}
                    </p>
                    <p>
                      Leave {clock(m.out.start)} · {mode(m.out)} there
                    </p>
                    <p>
                      Return {clock(m.back.start)} · {mode(m.back)} back
                    </p>
                    <details className="sat-itinerary">
                      <summary>See the round trip</summary>
                      <Journey
                        leg={m.out}
                        home={false}
                        start={result.xy}
                        end={m.xy}
                        venue={m.title}
                      />
                      <Journey
                        leg={m.back}
                        home
                        start={m.xy}
                        end={result.xy}
                        venue={m.title}
                      />
                      <p>{info.cost}</p>
                      <a className="atlas-link" href={m.hoursUrl}>
                        Visitor information
                      </a>{' '}
                      ·{' '}
                      <a className="atlas-link" href={info.supportUrl}>
                        {info.action}
                      </a>
                    </details>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
      <section className="planner-notes">
        <h2>What the planner checks</h2>
        <p>
          Walking includes both directions outdoors. Adult general admission and
          fares count toward your budget.
        </p>
        <p>
          December 19{' '}
          <a className="atlas-link" href="https://ridekc.org/static-gtfs">
            RideKC schedule
          </a>{' '}
          ·{' '}
          <a
            className="atlas-link"
            href="https://ridekc.org/fares-passes/all-about-fares/"
          >
            Bus fares
          </a>{' '}
          ·{' '}
          <a
            className="atlas-link"
            href="https://kcstreetcar.org/route/hours-of-operation/"
          >
            Streetcar service
          </a>{' '}
          ·{' '}
          <a
            className="atlas-link"
            href="https://www.openstreetmap.org/copyright"
          >
            OpenStreetMap contributors
          </a>
        </p>
        <Link className="atlas-link" href="/saturday">
          Compare two neighborhoods on a trip to the Nelson-Atkins
        </Link>
      </section>
    </div>
  );
}

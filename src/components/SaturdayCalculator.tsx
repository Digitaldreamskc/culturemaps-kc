'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BusFront, Footprints, TramFront } from 'lucide-react';
import data from '@/data/saturday-trips.json';

type Trip = typeof data.trips[number];
type Point = { latitude: number; longitude: number };
const stops: Record<string, Point & { name: string }> = data.stops;
const dollars = (cents: number) => (cents / 100).toLocaleString('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 ? 2 : 0,
});

function hundredths(value: string) {
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value.trim())) return null;
  const result = Math.round(Number(value) * 100);
  return Number.isSafeInteger(result) ? result : null;
}

function clock(time: string, extraMinutes = 0) {
  const [hour, minute] = time.split(':').map(Number);
  const total = hour * 60 + minute + extraMinutes;
  const h = Math.floor(total / 60);
  return (h % 12 || 12) + ':' + String(total % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm');
}

function walkLink(from: Point, to: Point) {
  return 'https://www.google.com/maps/dir/?api=1&travelmode=walking&origin=' +
    from.latitude + ',' + from.longitude + '&destination=' + to.latitude + ',' + to.longitude;
}

function Walk({ from, to, seconds }: { from: Point; to: Point; seconds: number }) {
  return <a className="atlas-link" href={walkLink(from, to)}>{Math.ceil(seconds / 60)} min walk</a>;
}

function Itinerary({ trip }: { trip: Trip }) {
  const { outbound, return: back, walks } = trip;
  const start = stops[outbound.board], off = stops[outbound.off];
  const board = stops[back.board], end = stops[back.off];
  return (
    <details className="sat-itinerary">
      <summary>See outbound and return trip</summary>
      <h4>Getting there</h4>
      <ol>
        <li><b>{clock(outbound.depart)}</b> Board {trip.route} at {start.name}, toward {trip.mode === 'Bus' ? '39th & Rainbow' : 'UMKC'}.</li>
        <li><b>{clock(outbound.arrive)}</b> Get off at {off.name}. <Walk from={off} to={data.destination} seconds={walks.toMuseum.seconds}/> to the museum’s north plaza steps.</li>
      </ol>
      <h4>Getting home</h4>
      <ol>
        <li><b>2:00 pm</b> Leave the north plaza. <Walk from={data.destination} to={board} seconds={walks.toReturnStop.seconds}/> to {board.name}.</li>
        <li><b>{clock(back.depart)}</b> Board {trip.route} toward {trip.mode === 'Bus' ? 'Blue Ridge Crossing' : 'Riverfront'}.</li>
        <li><b>{clock(back.arrive)}</b> Get off at {end.name}. {walks.toStart.seconds > 0
          ? <><Walk from={end} to={start} seconds={walks.toStart.seconds}/> back to the starting platform.</>
          : 'You’re back at the starting stop.'}</li>
      </ol>
    </details>
  );
}

function TripCard({ trip, budget, limit }: { trip: Trip; budget: number | null; limit: number | null }) {
  const walks = Object.values(trip.walks);
  const minutes = walks.reduce((sum, walk) => sum + Math.ceil(walk.seconds / 60), 0);
  const miles = Math.round(walks.reduce((sum, walk) => sum + walk.meters, 0) / 1609.344 * 100);
  const price = trip.fareEachWayCents * 2 + trip.admissionCents;
  const balance = budget === null ? null : budget - price;
  const Icon = trip.mode === 'Bus' ? BusFront : TramFront;
  return (
    <article className={'sat-trip ' + (trip.mode === 'Bus' ? 'sat-bus' : 'sat-rail')}>
      <div className="sat-route"><Icon size={17} aria-hidden />{trip.route} · Direct</div>
      <h3>{trip.neighborhood}</h3>
      <p className="sat-origin">From {stops[trip.outbound.board].name}</p>
      <dl className="sat-ledger">
        <div><dt>Transit, round trip</dt><dd>{dollars(trip.fareEachWayCents)} each way · {dollars(price - trip.admissionCents)} total</dd></div>
        <div><dt>General admission</dt><dd>Free</dd></div>
        <div className="sat-balance" aria-live="polite"><dt>{balance !== null && balance < 0 ? 'Extra needed' : 'Left to spend'}</dt><dd>{balance === null ? 'Enter a budget' : dollars(Math.abs(balance))}</dd></div>
      </dl>
      <p className="sat-walking"><Footprints aria-hidden size={17}/> About {(miles / 100).toFixed(2)} mi · {minutes} min walking total</p>
      {limit !== null && <p className="sat-limit" aria-live="polite">{limit >= miles ? 'Within' : 'Over'} your walking limit</p>}
      <p className="sat-times">Board at <b>{clock(trip.outbound.depart)}</b> · Back around <b>{clock(trip.return.arrive, Math.ceil(trip.walks.toStart.seconds / 60))}</b></p>
      <Itinerary trip={trip}/>
    </article>
  );
}

export default function SaturdayCalculator({ initialBudget = '20', initialLimit = '' }: { initialBudget?: string; initialLimit?: string }) {
  const [budgetText, setBudget] = useState(initialBudget);
  const [limitText, setLimit] = useState(initialLimit);
  const budget = hundredths(budgetText), limit = hundredths(limitText);
  const invalidLimit = limitText.trim() !== '' && limit === null;
  return (
    <div className="page-grid sat-page">
      <section className="sat-hero">
        <div className="sat-hero-copy">
          <p className="atlas-kicker"><a href="https://kc-capital-atlas.vercel.app/">KC Atlas ↗</a> / CultureMap</p>
          <h1>The $20 Saturday</h1>
          <p>One afternoon at the Nelson-Atkins. Two ways there and home. See what the trip takes from your neighborhood and what you’ll have left.</p>
          <span>Saturday, December 19, 2026 · Kansas City</span>
        </div>
        <figure><img src="/images/bloch-building.webp" alt="The Bloch Building at the Nelson-Atkins Museum of Art" width="960" height="669"/><figcaption>Nelson-Atkins Museum of Art</figcaption></figure>
      </section>
      <section className="sat-compare" aria-labelledby="compare-title">
        <div className="sat-controls">
          <div><h2 id="compare-title">Compare your Saturday</h2><p>One adult, general admission, two direct rides. Start and finish at the named neighborhood stop.</p></div>
          <div className="sat-field"><label htmlFor="trip-budget">Your budget ($)</label><input id="trip-budget" inputMode="decimal" value={budgetText} onChange={e => setBudget(e.target.value)} aria-invalid={budget === null} aria-describedby={budget === null ? 'budget-error' : undefined}/>{budget === null && <small id="budget-error">Enter $0 or more, with up to two decimals.</small>}</div>
          <div className="sat-field"><label htmlFor="trip-limit">Walking limit (mi)</label><input id="trip-limit" inputMode="decimal" placeholder="No limit" value={limitText} onChange={e => setLimit(e.target.value)} aria-invalid={invalidLimit} aria-describedby="limit-hint"/><small id="limit-hint">{invalidLimit ? 'Enter 0 or more, with up to two decimals.' : 'Optional · round trip'}</small></div>
        </div>
        <div className="sat-cards">{data.trips.map(trip => <TripCard key={trip.neighborhood} trip={trip} budget={budget} limit={limit}/>)}</div>
      </section>
      <section className="sat-notes">
        <h2>Before you go</h2>
        <p>Saturday gallery hours are 10 am to 5 pm. Check in for free general admission. Special exhibitions, food and purchases are outside the calculator. <a className="atlas-link" href="https://nelson-atkins.org/visit/">Museum hours and check-in</a></p>
        <p>Bring a contactless payment method or a RideKC pass for the bus. Scheduled times are local and shown to the minute. Arrive a few minutes before boarding. <a className="atlas-link" href="https://ridekc.org/getting-around/service-alerts/">Check service alerts</a></p>
        <details><summary>Sources and walking assumptions</summary>
          <p>Checked December 15, 2026 using the <a className="atlas-link" href="https://ridekc.org/static-gtfs">RideKC schedule</a>, including Saturday calendar exceptions. The <a className="atlas-link" href="https://kcstreetcar.org/route/hours-of-operation/">streetcar runs fare-free</a>. The standard <a className="atlas-link" href="https://ridekc.org/fares-passes/all-about-fares/">bus fare</a> is $2 per ride.</p>
          <p>Walking estimates use <a className="atlas-link" href="https://routing.openstreetmap.de/">OpenStreetMap pedestrian routing</a> to and from the north plaza steps. Each walk is rounded up to a whole minute. Allow extra time for crossings, museum entry and the trip from your door to the starting stop. For step-free entrance choices, see the <a className="atlas-link" href="https://nelson-atkins.org/visit/accessibility/">museum access guide</a>.</p>
          <p>Bloch Building photograph by Carol M. Highsmith, public domain. <a className="atlas-link" href="https://commons.wikimedia.org/wiki/File:Bloch_Building_Nelson-Atkins_Museum_Kansas_City.jpg">Photo record</a></p>
        </details>
        <nav aria-label="Explore CultureMap"><Link href="/map/?place=sample-nelson-atkins">Museum details and membership ›</Link><Link href="/access/">Compare neighborhood access ›</Link><Link href="/map/">Explore the map ›</Link></nav>
      </section>
    </div>
  );
}

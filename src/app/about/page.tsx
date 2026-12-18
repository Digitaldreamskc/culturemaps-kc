import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About',
  description: 'What CultureMap KC is, how the sample demo works, and which keys are optional.',
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-pine">About</p>
      <h1 className="mt-2 font-serif text-4xl text-ink sm:text-5xl">CultureMap and KC Atlas</h1>
      <p className="mt-4 text-lg leading-8 text-ink/75">
        CultureMap is a supporting project of <a className="atlas-link" href="https://kc-capital-atlas.vercel.app/">KC Atlas</a>. The Atlas documents Kansas City’s institutions and capital. CultureMap asks where people can reach culture, what a visit costs, and how residents can help sustain it.
      </p>

      <section className="panel mt-10 space-y-3 p-6 sm:p-8">
        <h2 className="font-serif text-3xl">What you can do in the demo</h2>
        <ol className="list-decimal space-y-2 pl-5 text-ink/80">
          <li>Open the map and filter by category, or search by name.</li>
          <li>Select a place and read the address, then open it in Google Maps.</li>
          <li>Suggest a place. Without Supabase, the suggestion stays in this browser.</li>
          <li>Open the review queue and approve it. The new pin shows up when you return to the map.</li>
        </ol>
      </section>

      <section className="panel mt-6 space-y-3 p-6 sm:p-8">
        <h2 className="font-serif text-3xl">Sources and coverage</h2>
        <p className="leading-7 text-ink/80">
          The neighborhood comparison counts mapped directory records inside the city’s named <a className="atlas-link" href="https://data.kcmo.org/d/vq6h-tqrf">census neighborhood boundaries</a>. The optional <a className="atlas-link" href="https://maps2.kcmo.org/kcgis/rest/services/Data_Layers/Council_Districts/FeatureServer/0">council district outlines</a> show political geography. Boundaries are simplified for display. District and neighborhood boundaries were retrieved December 15, 2026. The directory begins with 19 places. A zero is a gap in this collection, and the map welcomes resident suggestions.
        </p>
        <p className="leading-7 text-ink/80">
          We used the <a className="atlas-link" href="https://ridekc.org/static-gtfs">RideKC October 2026 schedule</a> (October 4 to January 2) to find the closest stop by straight-line distance among stops with scheduled pickups. Routes reflect the feed period. Walking estimates use <a className="atlas-link" href="https://routing.openstreetmap.de/">OpenStreetMap pedestrian routing</a> between the stop and the place pin. Confirm the entrance, crossings and service for your visit.
        </p>
        <p className="leading-7 text-ink/80">
          Place cards link to admission information and a specific way to help. Published entrance or seating details appear where verified. New community records can appear before their visit details are researched.
        </p>
        <p className="leading-7 text-ink/80">
          The map also uses a committed Open Data KC snapshot of the National Register extract and the cultural asset inventory. National Park Service listing numbers appear where the NPGallery search matched a city record. Public funding badges appear only where a USAspending award names the organization. Places at risk are limited to documented closures. Neighborhood stories summarize Speaking of Kansas City oral history collections.
        </p>
        <p className="leading-7 text-ink/80">
          The review queue starts with two sample suggestions, labeled Sample, so you can try approving one. Places you add, and approvals you make, stay in this browser. Clearing site data removes them. The sample set does not include a mural. Suggest one if you want that category in the queue.
        </p>
      </section>

      <section className="panel mt-6 space-y-3 p-6 sm:p-8">
        <h2 className="font-serif text-3xl">Optional keys</h2>
        <p className="leading-7 text-ink/80">None of these are required to run the demo.</p>
        <ul className="space-y-3 text-ink/80">
          <li>
            <span className="font-semibold text-ink">NEXT_PUBLIC_SUPABASE_URL</span> and{' '}
            <span className="font-semibold text-ink">NEXT_PUBLIC_SUPABASE_ANON_KEY</span>. When both are set, the map reads the locations table, suggestions go to location_submissions, and the review page asks for a signed-in admin.
          </li>
          <li>
            <span className="font-semibold text-ink">NEXT_PUBLIC_MAPBOX_TOKEN</span>. When it is set, the street map uses a Mapbox style. Otherwise the map uses OpenFreeMap tiles.
          </li>
        </ul>
      </section>

      <section className="panel mt-6 space-y-3 p-6 sm:p-8">
        <h2 className="font-serif text-3xl">What a live directory still needs</h2>
        <p className="leading-7 text-ink/80">
          A Supabase project with the locations and location_submissions tables, plus reviewer accounts whose profiles have the admin role. The checked-in schema does not add that role column, so a live review gate needs it before sign-in can succeed. A Mapbox token is needed only if the host blocks other map tiles. Sample descriptions should be reviewed before anyone treats them as a published guide.
        </p>
        <p className="leading-7 text-ink/80">This demo does not write to a live database unless those Supabase keys are present.</p>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/map/" className="btn-primary">
          Back to the map
        </Link>
        <Link href="/submit" className="btn-secondary">
          Suggest a place
        </Link>
      </div>
    </article>
  );
}

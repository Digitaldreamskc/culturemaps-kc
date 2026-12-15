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
      <h1 className="mt-2 font-serif text-4xl text-ink sm:text-5xl">A community map for Kansas City culture</h1>
      <p className="mt-4 text-lg leading-8 text-ink/75">
        CultureMap KC helps residents and visitors find museums, galleries, music venues, theaters, murals, and historic places, and gives neighbors a way to suggest a site that is missing.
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
        <h2 className="font-serif text-3xl">Sample data</h2>
        <p className="leading-7 text-ink/80">
          Until a Supabase project is connected, the map uses a sample set of real public places in Kansas City. The short descriptions were written for this demo. They are not a live directory, and they are not quotes or statistics. Neighborhood names are general labels for browsing, not official boundaries.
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
        <Link href="/" className="btn-primary">
          Back to the map
        </Link>
        <Link href="/submit" className="btn-secondary">
          Suggest a place
        </Link>
      </div>
    </article>
  );
}

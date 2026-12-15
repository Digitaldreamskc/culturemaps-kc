import { Suspense } from 'react';
import Link from 'next/link';
import Explorer from '@/components/Explorer';

function ExplorerFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      <div className="h-16 animate-pulse rounded-2xl bg-foam/80" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <div className="h-80 animate-pulse rounded-3xl bg-foam/80" />
        <div className="h-[420px] animate-pulse rounded-3xl bg-foam/80" />
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 sm:pt-14 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-pine">Kansas City</p>
        <h1 className="mt-3 max-w-3xl font-serif text-4xl leading-tight text-ink sm:text-6xl">
          A map of the city&apos;s cultural places
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-ink/75">
          CultureMap KC is for residents and visitors who want to browse museums, galleries, music venues, theaters, murals, and historic sites. This demo needs no account: explore the sample map, open a place, and send a suggestion to the review queue.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#map" className="btn-primary">
            Explore the map
          </a>
          <Link href="/submit" className="btn-secondary">
            Suggest a place
          </Link>
        </div>
        <p className="mt-5 max-w-3xl text-sm leading-6 text-ink/70">
          <span className="font-semibold text-ink">1. Browse</span> by category or search.{' '}
          <span className="font-semibold text-ink">2. Open a place</span> for the address.{' '}
          <span className="font-semibold text-ink">3. Suggest and review</span> to add a pin in this browser.
        </p>
      </section>
      <Suspense fallback={<ExplorerFallback />}>
        <Explorer />
      </Suspense>
    </>
  );
}

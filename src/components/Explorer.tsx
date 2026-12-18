'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import CategoryFilter from '@/components/CategoryFilter';
import CultureMap from '@/components/CultureMap';
import LocationDetail from '@/components/LocationDetail';
import LocationList from '@/components/LocationList';
import { CATEGORIES, categoryLabel, isLocationCategory } from '@/lib/categories';
import { fetchMapLocations } from '@/lib/locations';
import { getNeighborhoodStories, getRegisterLocations } from '@/lib/sample-data';
import { LocationCategory, MapLocation } from '@/types/database';

type CivicFilter = 'funding' | 'risk' | 'register' | null;

function motionBehavior(): ScrollBehavior {
  if (typeof window === 'undefined') return 'auto';
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

export default function Explorer() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || '/';
  const asideRef = useRef<HTMLElement>(null);
  const [locations, setLocations] = useState<MapLocation[]>([]);
  const [source, setSource] = useState<'live' | 'sample' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState(searchParams.get('q') ?? '');

  const categoryParam = searchParams.get('category');
  const category = categoryParam && isLocationCategory(categoryParam) ? categoryParam : null;
  const civicParam = searchParams.get('civic');
  const civic: CivicFilter =
    civicParam === 'funding' || civicParam === 'risk' || civicParam === 'register' ? civicParam : null;
  const storiesOpen = searchParams.get('stories') === '1';
  const selectedId = searchParams.get('place');
  const stories = getNeighborhoodStories();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchMapLocations()
      .then((result) => {
        if (cancelled) return;
        setLocations(result.locations);
        setSource(result.source);
        setNotice(result.notice ?? null);
      })
      .catch(() => {
        if (!cancelled) setError('The places could not be loaded. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function replaceParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const current = searchParams.get('q') ?? '';
      const trimmed = query.trim();
      if (current === trimmed) return;
      replaceParams({ q: trimmed || null });
    }, 250);
    return () => window.clearTimeout(handle);
    // replaceParams closes over the latest search params via this effect's deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, searchParams, pathname]);

  const searched = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return locations;
    return locations.filter((location) => {
      const haystack = [
        location.title,
        location.description,
        location.address,
        location.neighborhood,
        categoryLabel(location.category),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [locations, query]);

  const registerPlaces = useMemo(() => getRegisterLocations(), []);
  const civicBase = civic === 'register' ? registerPlaces : searched;
  const civicFiltered =
    civic === 'funding'
      ? civicBase.filter((location) => (location.funding?.length ?? 0) > 0)
      : civic === 'risk'
        ? civicBase.filter((location) => Boolean(location.atRisk))
        : civicBase;
  const counts = useMemo(() => {
    return CATEGORIES.reduce(
      (accumulator, item) => {
        accumulator[item.value] = civicFiltered.filter((location) => location.category === item.value).length;
        return accumulator;
      },
      {} as Record<LocationCategory, number>
    );
  }, [civicFiltered]);

  const filtered = category && civic !== 'register' ? civicFiltered.filter((location) => location.category === category) : civicFiltered;
  const selected = filtered.find((location) => location.id === selectedId) ?? null;

  useEffect(() => {
    if (loading || !selectedId || selected) return;
    replaceParams({ place: null });
    // Drop a place id that is not in the current filter once places have loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, selectedId, selected]);

  useEffect(() => {
    if (!selectedId || !selected) return;
    const behavior = motionBehavior();
    if (window.innerWidth >= 1024) {
      const card = document.getElementById('place-detail');
      const panel = asideRef.current;
      if (card && panel) panel.scrollBy({ top: card.getBoundingClientRect().top - panel.getBoundingClientRect().top, behavior });
      return;
    }
    document.getElementById('map')?.scrollIntoView({ behavior, block: 'start' });
  }, [selectedId, selected]);

  function selectLocation(location: MapLocation) {
    replaceParams({ place: location.id });
  }

  const emptyMessage =
    category === 'mural'
      ? 'The sample set does not include a mural yet. Suggest one and it will show up in the review queue.'
      : source === 'live'
        ? 'No places in the live database match this filter.'
        : 'No sample places match this filter. Try another category or clear the search.';

  return (
    <section
      id="map"
      className="page-grid lg:grid lg:h-[calc(100dvh-65px)] lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-7 lg:py-5"
    >
      {error ? (
        <div className="panel mx-auto my-10 max-w-xl px-6 py-12 text-center lg:col-span-2">
          <h2 className="font-serif text-3xl">The places could not be loaded</h2>
          <p className="mx-auto mt-3 max-w-md text-ink/70">{error}</p>
          <button type="button" className="btn-primary mt-6" onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className={`order-1 my-3 lg:order-2 lg:my-0 lg:h-full lg:min-h-0 ${selected ? 'h-[clamp(190px,27svh,320px)]' : 'h-[clamp(260px,40svh,440px)]'}`}>
            <div className="panel h-full overflow-hidden">
              {loading ? (
                <div className="flex h-full items-center justify-center bg-[#e7f0ea]">
                  <p className="text-sm font-medium text-ink/70">Loading places</p>
                </div>
              ) : (
                <CultureMap locations={filtered} selectedId={selected?.id ?? null} onSelect={selectLocation} />
              )}
            </div>
          </div>

          <aside
            ref={asideRef}
            className="order-2 flex min-h-0 flex-col gap-4 pb-6 lg:order-1 lg:-mx-2 lg:gap-3 lg:overflow-y-auto lg:px-2 lg:pb-0 [&>*]:shrink-0"
          >
            {!selected && (
              <>
                <div className="space-y-3 lg:order-first lg:space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-pine"><a href="https://kc-capital-atlas.vercel.app/">KC Atlas ↗</a> / CultureMap</p>
                  <h1 className="font-serif text-3xl leading-tight text-ink sm:text-4xl">Access to culture in Kansas City</h1>
                  <p className="text-sm leading-6 text-ink/75">
                    Explore cultural places by neighborhood, plan the trip, and find a way to support each one.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link href="/access" className="btn-primary">
                      Compare neighborhoods
                    </Link>
                    <Link href="/submit" className="btn-secondary">
                      Suggest a place
                    </Link>
                  </div>
                </div>

                {notice ? (
                  <p className="rounded-2xl border border-clay/30 bg-[#fff6ee] px-4 py-3 text-sm leading-6 text-ink">{notice}</p>
                ) : source === 'live' ? (
                  <p className="text-sm text-ink/70">Showing places from the connected database.</p>
                ) : (
                  <p className="rounded-2xl border border-clay/20 bg-foam px-4 py-3 text-sm leading-6 text-ink/80 shadow-sm">
                    <span className="font-semibold text-clay">Directory coverage.</span> A starting set of documented places, plus suggestions approved in this browser.{' '}
                    <Link href="/about" className="font-semibold text-pine underline-offset-2 hover:underline">
                      Sources
                    </Link>
                  </p>
                )}

              </>
            )}

            {selected && (
              <div id="place-detail" className="order-first lg:order-none">
                <LocationDetail
                  location={selected}
                  compact
                  onClose={() => replaceParams({ place: null })}
                />
              </div>
            )}

            {!selected && (
              <div className="panel p-4">
                <label htmlFor="place-search" className="text-sm font-semibold text-ink">
                  Search
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    id="place-search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Name, neighborhood, or address"
                    className="field"
                  />
                  {query && (
                    <button type="button" className="btn-secondary shrink-0" onClick={() => setQuery('')}>
                      Clear
                    </button>
                  )}
                </div>
                <div className="mt-3">
                  <CategoryFilter
                    selectedCategory={category}
                    counts={counts}
                    total={civicFiltered.length}
                    onCategoryChange={(next) => replaceParams({ category: next, place: null })}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by civic record">
                  {[
                    { id: 'funding', label: 'Public funding' },
                    { id: 'risk', label: 'Places at risk' },
                    { id: 'register', label: 'National Register' },
                  ].map((item) => {
                    const selectedFilter = civic === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={selectedFilter}
                        onClick={() =>
                          replaceParams({
                            civic: selectedFilter ? null : item.id,
                            category: item.id === 'register' ? null : category,
                            place: null,
                            stories: null,
                          })
                        }
                        className={`rounded-full px-3 py-1.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine ${
                          selectedFilter ? 'bg-pine text-foam' : 'bg-white text-ink ring-1 ring-mist hover:bg-paper'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-pressed={storiesOpen}
                    onClick={() => replaceParams({ stories: storiesOpen ? null : '1', place: null })}
                    className={`rounded-full px-3 py-1.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine ${
                      storiesOpen ? 'bg-pine text-foam' : 'bg-white text-ink ring-1 ring-mist hover:bg-paper'
                    }`}
                  >
                    Neighborhood stories
                  </button>
                </div>
              </div>
            )}

            {storiesOpen && !selected && (
              <div id="neighborhood-stories" className="panel max-h-[min(58vh,520px)] overflow-y-auto p-4">
                <h2 className="font-serif text-2xl">Neighborhood stories</h2>
                <p className="mt-2 text-sm leading-6 text-ink/70">
                  Short notes drawn from public oral history collections. These are collection summaries, not new interviews.
                </p>
                <div className="mt-4 space-y-4">
                  {stories.map((story) => (
                    <article key={story.id} className="rounded-2xl bg-paper px-3 py-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-pine">{story.neighborhood}</p>
                      <h3 className="mt-1 font-serif text-lg text-ink">{story.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-ink/80">{story.summary}</p>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                        {story.links.map((link) => (
                          <a
                            key={link.url}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-semibold text-pine underline-offset-2 hover:underline"
                          >
                            {link.label}
                          </a>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            <div className="panel flex flex-col p-4 lg:min-h-[140px] lg:flex-1">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="font-serif text-2xl">Places</h2>
                <p aria-live="polite" className="text-sm text-ink/60">
                  {loading ? 'Loading' : `${filtered.length} shown`}
                </p>
              </div>
              <div className="lg:min-h-0 lg:overflow-y-auto lg:p-1">
                <LocationList
                  locations={filtered}
                  selectedId={selected?.id ?? null}
                  onLocationSelect={selectLocation}
                  loading={loading}
                  emptyMessage={emptyMessage}
                />
              </div>
            </div>
          </aside>
        </>
      )}
    </section>
  );
}

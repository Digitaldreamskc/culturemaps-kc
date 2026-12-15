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
import { LocationCategory, MapLocation } from '@/types/database';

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
  const selectedId = searchParams.get('place');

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

  const counts = useMemo(() => {
    return CATEGORIES.reduce(
      (accumulator, item) => {
        accumulator[item.value] = searched.filter((location) => location.category === item.value).length;
        return accumulator;
      },
      {} as Record<LocationCategory, number>
    );
  }, [searched]);

  const filtered = category ? searched.filter((location) => location.category === category) : searched;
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
      asideRef.current?.scrollTo({ top: 0, behavior });
      return;
    }
    document.getElementById('place-detail')?.scrollIntoView({ behavior, block: 'start' });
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
      className="lg:grid lg:h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)] lg:overflow-hidden"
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
          <div className="order-1 h-[min(52vh,480px)] min-h-[280px] p-3 sm:p-4 lg:order-2 lg:h-full lg:min-h-0 lg:p-4">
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
            className="order-2 min-h-0 space-y-4 px-4 pb-10 pt-1 sm:px-6 lg:order-1 lg:overflow-y-auto lg:px-5 lg:py-4 lg:pb-6"
          >
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-pine">Kansas City</p>
              <h1 className="font-serif text-3xl leading-tight text-ink sm:text-4xl">A map of the city&apos;s cultural places</h1>
              <p className="text-sm leading-6 text-ink/75">
                Browse museums, music, theater, and historic sites. Open a place, or suggest one for the review queue.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link href="/submit" className="btn-primary">
                  Suggest a place
                </Link>
                <Link href="/about" className="btn-secondary">
                  How it works
                </Link>
              </div>
            </div>

            {notice ? (
              <p className="rounded-2xl border border-clay/30 bg-[#fff6ee] px-4 py-3 text-sm leading-6 text-ink">{notice}</p>
            ) : source === 'live' ? (
              <p className="text-sm text-ink/70">Showing places from the connected database.</p>
            ) : (
              <p className="rounded-2xl border border-clay/20 bg-foam px-4 py-3 text-sm leading-6 text-ink/80 shadow-sm">
                <span className="font-semibold text-clay">Sample data.</span> Real Kansas City places, with short
                descriptions written for this demo.{' '}
                <Link href="/about" className="font-semibold text-pine underline-offset-2 hover:underline">
                  About the sample
                </Link>
              </p>
            )}

            {selected && (
              <div id="place-detail" className="lg:sticky lg:top-0 lg:z-20 lg:-mx-1 lg:bg-paper lg:px-1 lg:pb-1 lg:pt-0">
                <LocationDetail
                  location={selected}
                  compact
                  onClose={() => replaceParams({ place: null })}
                />
              </div>
            )}

            <div className="panel p-4 sm:p-5">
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
              <div className="mt-5">
                <CategoryFilter
                  selectedCategory={category}
                  counts={counts}
                  total={searched.length}
                  onCategoryChange={(next) => replaceParams({ category: next, place: null })}
                />
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="font-serif text-2xl">Places</h2>
                <p aria-live="polite" className="text-sm text-ink/60">
                  {loading ? 'Loading' : `${filtered.length} shown`}
                </p>
              </div>
              <p className="mb-3 text-xs leading-5 text-ink/55">
                {source === 'live'
                  ? 'Street map uses Mapbox when a token is set, and OpenFreeMap otherwise. Nearby pins group into a count until you zoom in.'
                  : 'Street tiles are from OpenFreeMap. Nearby pins group into a count until you zoom in.'}
              </p>
              <LocationList
                locations={filtered}
                selectedId={selected?.id ?? null}
                onLocationSelect={selectLocation}
                loading={loading}
                emptyMessage={emptyMessage}
              />
            </div>
          </aside>
        </>
      )}
    </section>
  );
}

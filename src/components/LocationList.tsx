'use client';

import { categoryColor, categoryLabel } from '@/lib/categories';
import { MapLocation } from '@/types/database';

interface LocationListProps {
  locations: MapLocation[];
  selectedId: string | null;
  onLocationSelect: (location: MapLocation) => void;
  loading: boolean;
  emptyMessage: string;
}

export default function LocationList({
  locations,
  selectedId,
  onLocationSelect,
  loading,
  emptyMessage,
}: LocationListProps) {
  if (loading) {
    return (
      <div className="space-y-3" aria-hidden="true">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-24 animate-pulse rounded-2xl bg-white" />
        ))}
      </div>
    );
  }

  if (locations.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-mist bg-white/70 px-4 py-8 text-center">
        <p className="font-semibold text-ink">Nothing matches</p>
        <p className="mt-2 text-sm leading-6 text-ink/70">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {locations.map((location) => {
        const selected = location.id === selectedId;
        return (
          <li key={location.id}>
            <button
              type="button"
              onClick={() => onLocationSelect(location)}
              aria-pressed={selected}
              className={`w-full rounded-2xl border px-4 py-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine ${
                selected ? 'border-pine bg-white shadow-card' : 'border-transparent bg-white/80 hover:border-mist hover:bg-white'
              }`}
            >
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink/55">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: categoryColor(location.category) }}
                  aria-hidden="true"
                />
                {categoryLabel(location.category)}
                {location.neighborhood ? ` · ${location.neighborhood}` : ''}
              </span>
              <span className="mt-1 block font-semibold text-ink">{location.title}</span>
              <span className="mt-1 block line-clamp-2 text-sm leading-5 text-ink/70">{location.description}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

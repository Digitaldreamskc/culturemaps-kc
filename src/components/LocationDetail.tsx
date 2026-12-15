'use client';

import { categoryColor, categoryLabel } from '@/lib/categories';
import { mapsLink, safeHttpUrl } from '@/lib/urls';
import { MapLocation } from '@/types/database';

interface LocationDetailProps {
  location: MapLocation;
  onClose: () => void;
}

export default function LocationDetail({ location, onClose }: LocationDetailProps) {
  const website = safeHttpUrl(location.website);
  const photo = safeHttpUrl(location.photo_url);

  return (
    <article className="panel overflow-hidden">
      {photo && (
        <img src={photo} alt="" className="h-40 w-full object-cover" />
      )}
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink/60">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ background: categoryColor(location.category) }}
                aria-hidden="true"
              />
              {categoryLabel(location.category)}
              {location.neighborhood ? ` · ${location.neighborhood}` : ''}
            </p>
            <h2 className="mt-2 font-serif text-2xl leading-tight text-ink">{location.title}</h2>
          </div>
          <button type="button" onClick={onClose} className="btn-secondary px-3 py-1.5 text-xs">
            Close
          </button>
        </div>
        <p className="text-sm leading-6 text-ink/80">{location.description}</p>
        {location.sourceNote && (
          <p className="rounded-xl bg-paper px-3 py-2 text-sm text-ink/70">{location.sourceNote}</p>
        )}
        {location.address && <p className="text-sm text-ink/80">{location.address}</p>}
        <div className="flex flex-wrap gap-2">
          {website && (
            <a href={website} target="_blank" rel="noopener noreferrer" className="btn-secondary">
              Visit website
            </a>
          )}
          {Number.isFinite(location.latitude) && Number.isFinite(location.longitude) && (
            <a
              href={mapsLink(location.latitude, location.longitude)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              Open in Google Maps
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

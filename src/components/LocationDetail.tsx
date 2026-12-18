'use client';

import PlaceAccess from '@/components/PlaceAccess';
import { categoryColor, categoryLabel } from '@/lib/categories';
import { mapsLink, safeHttpUrl } from '@/lib/urls';
import { MapLocation } from '@/types/database';

interface LocationDetailProps {
  location: MapLocation;
  onClose: () => void;
  compact?: boolean;
}

export default function LocationDetail({ location, onClose, compact = false }: LocationDetailProps) {
  const website = safeHttpUrl(location.website);
  const photo = safeHttpUrl(location.photo_url);

  return (
    <article className="panel overflow-hidden">
      {photo && (
        <img src={photo} alt="" className="h-40 w-full object-cover" />
      )}
      <div className={compact ? 'space-y-3 p-4' : 'space-y-4 p-5'}>
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink/60">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: categoryColor(location.category) }}
              aria-hidden="true"
            />
            {categoryLabel(location.category)}
            {location.neighborhood ? ` · ${location.neighborhood}` : ''}
          </p>
          <button type="button" onClick={onClose} className="btn-secondary px-3 py-1.5 text-xs">
            Close
          </button>
        </div>
        <h2 className={`font-serif leading-tight text-ink ${compact ? 'text-xl' : 'text-2xl'}`}>{location.title}</h2>
        <div className="flex flex-wrap gap-2">
          {location.funding && location.funding.length > 0 && (
            <span className="rounded-full bg-pine/10 px-2.5 py-1 text-xs font-semibold text-pine">Public funding</span>
          )}
          {location.atRisk && (
            <span className="rounded-full bg-clay/15 px-2.5 py-1 text-xs font-semibold text-clay">{location.atRisk.status}</span>
          )}
        </div>
        <p className="text-sm leading-6 text-ink/80">{location.description}</p>
        {location.atRisk && (
          <p className="text-sm leading-6 text-ink/80">
            {location.atRisk.summary}{' '}
            <a href={location.atRisk.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-pine underline-offset-2 hover:underline">
              {location.atRisk.sourceLabel}
            </a>
          </p>
        )}
        {location.sources && location.sources.length > 0 && (
          <div className="rounded-xl bg-paper px-3 py-2 text-sm text-ink/75">
            <p className="font-semibold text-ink">Record source</p>
            <ul className="mt-1 space-y-1">
              {location.sources.map((source) => (
                <li key={`${source.label}-${source.recordId}`}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-pine underline-offset-2 hover:underline">
                    {source.label}
                  </a>
                  {source.recordId !== 'website' && <span> · record {source.recordId}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {location.funding && location.funding.length > 0 && (
          <div className="text-sm leading-6 text-ink/80">
            <p className="font-semibold text-ink">Public funding</p>
            {location.funding.map((award) => (
              <p key={award.awardId} className="mt-1">
                {award.agency} award {award.awardId} to {award.recipient}, {award.amount}. {award.purpose}.{' '}
                <a href={award.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-pine underline-offset-2 hover:underline">
                  USAspending record
                </a>
              </p>
            ))}
          </div>
        )}
        {location.sourceNote && !location.sources?.length && (
          <p className="rounded-xl bg-paper px-3 py-2 text-sm text-ink/70">{location.sourceNote}</p>
        )}
        {location.address && <p className="text-sm text-ink/80">{location.address}</p>}
        <PlaceAccess location={location} />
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

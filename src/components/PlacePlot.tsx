'use client';

import { categoryColor } from '@/lib/categories';
import { MapLocation } from '@/types/database';

const BOUNDS = {
  north: 39.16,
  south: 38.98,
  west: -94.64,
  east: -94.5,
};

function project(latitude: number, longitude: number) {
  const x = ((longitude - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * 100;
  const y = ((BOUNDS.north - latitude) / (BOUNDS.north - BOUNDS.south)) * 100;
  return {
    x: Math.min(96, Math.max(4, x)),
    y: Math.min(94, Math.max(6, y)),
  };
}

interface PlacePlotProps {
  locations: MapLocation[];
  selectedId: string | null;
  onSelect: (location: MapLocation) => void;
}

export default function PlacePlot({ locations, selectedId, onSelect }: PlacePlotProps) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#e7f0ea]">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="plot-grid" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(15,92,86,0.08)" strokeWidth="0.3" />
          </pattern>
        </defs>
        <rect width="100" height="100" fill="url(#plot-grid)" />
        <path
          d="M -2 18 C 20 22, 35 10, 52 16 S 80 28, 102 12"
          fill="none"
          stroke="rgba(29,78,137,0.28)"
          strokeWidth="3"
        />
      </svg>
      <p className="absolute left-3 top-3 rounded-full bg-foam/95 px-3 py-1 text-xs font-semibold text-ink shadow-sm">
        Schematic of Kansas City
      </p>
      {locations.map((location) => {
        if (!Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)) return null;
        const point = project(location.latitude, location.longitude);
        const selected = location.id === selectedId;
        return (
          <button
            key={location.id}
            type="button"
            onClick={() => onSelect(location)}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foam shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine"
            style={{
              left: `${point.x}%`,
              top: `${point.y}%`,
              width: selected ? 22 : 14,
              height: selected ? 22 : 14,
              background: categoryColor(location.category),
              zIndex: selected ? 2 : 1,
            }}
            aria-label={location.title}
            aria-pressed={selected}
          />
        );
      })}
      {selectedId && (
        <p className="absolute bottom-3 left-3 right-3 truncate rounded-xl bg-foam/95 px-3 py-2 text-sm font-semibold text-ink shadow-sm">
          {locations.find((location) => location.id === selectedId)?.title}
        </p>
      )}
    </div>
  );
}

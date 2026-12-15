'use client';

import { useEffect, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import PlacePlot from '@/components/PlacePlot';
import { categoryColor } from '@/lib/categories';
import { MapLocation } from '@/types/database';

const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/bright';
const KC_CENTER: [number, number] = [-94.585, 39.07];
const INITIAL_ZOOM = 11;

interface CultureMapProps {
  locations: MapLocation[];
  selectedId: string | null;
  onSelect: (location: MapLocation) => void;
}

function markerOffsets(locations: MapLocation[]) {
  const groups = new globalThis.Map<string, string[]>();
  locations.forEach((location) => {
    const key = `${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`;
    const group = groups.get(key) ?? [];
    group.push(location.id);
    groups.set(key, group);
  });

  const ring: [number, number][] = [
    [0, 0],
    [18, 0],
    [-18, 0],
    [0, 16],
    [14, 14],
    [-14, 14],
  ];
  const offsets = new globalThis.Map<string, [number, number]>();
  groups.forEach((ids) => {
    ids.forEach((id, index) => {
      offsets.set(id, ring[index] ?? [0, index * 8]);
    });
  });
  return offsets;
}

function hasPin(location: MapLocation) {
  return Number.isFinite(location.latitude) && Number.isFinite(location.longitude) && !(location.latitude === 0 && location.longitude === 0);
}

export default function CultureMap({ locations, selectedId, onSelect }: CultureMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('maplibre-gl').Map | null>(null);
  const markersRef = useRef<globalThis.Map<string, import('maplibre-gl').Marker>>(new globalThis.Map());
  const locationsRef = useRef(locations);
  const onSelectRef = useRef(onSelect);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');

  locationsRef.current = locations;
  onSelectRef.current = onSelect;

  useEffect(() => {
    let disposed = false;
    let map: import('maplibre-gl').Map | null = null;
    const markers = markersRef.current;
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    let usingMapbox = Boolean(token);
    let switched = false;

    const timer = window.setTimeout(() => {
      if (!disposed) setStatus((current) => (current === 'loading' ? 'fallback' : current));
    }, 12000);

    (async () => {
      const maplibregl = await import('maplibre-gl');
      if (disposed || !containerRef.current) return;
      maplibregl.setWorkerUrl('/maplibre-gl-worker.js');
      const container = containerRef.current;
      container.style.position = 'relative';
      container.style.width = '100%';
      container.style.height = '100%';

      map = new maplibregl.Map({
        container,
        style: token
          ? `https://api.mapbox.com/styles/v1/mapbox/streets-v12?access_token=${encodeURIComponent(token)}`
          : OPENFREEMAP_STYLE,
        center: KC_CENTER,
        zoom: INITIAL_ZOOM,
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      mapRef.current = map;

      map.on('load', () => {
        if (disposed) return;
        window.clearTimeout(timer);
        map?.resize();
        setStatus('ready');
      });

      map.on('error', (event) => {
        const mapError = event.error as { message?: string; status?: number } | undefined;
        const message = String(mapError?.message || '');
        const code = mapError?.status;
        const authFailure = code === 401 || code === 403 || /token|unauthorized|forbidden/i.test(message);
        if (usingMapbox && authFailure && !switched && map) {
          switched = true;
          usingMapbox = false;
          map.setStyle(OPENFREEMAP_STYLE);
          return;
        }
        if (/worker failed|webgl|failed to initialize/i.test(message)) {
          window.clearTimeout(timer);
          setStatus('fallback');
        }
      });
    })().catch(() => {
      if (!disposed) setStatus('fallback');
    });

    const observer = new ResizeObserver(() => {
      mapRef.current?.resize();
    });
    if (containerRef.current) observer.observe(containerRef.current);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      observer.disconnect();
      markers.forEach((marker) => marker.remove());
      markers.clear();
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== 'ready') return;
    let cancelled = false;

    (async () => {
      const maplibregl = await import('maplibre-gl');
      if (cancelled) return;

      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current.clear();

      const pinned = locations.filter(hasPin);
      const offsets = markerOffsets(pinned);

      pinned.forEach((location) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'culture-marker';
        button.dataset.id = location.id;
        button.style.background = categoryColor(location.category);
        button.setAttribute('aria-label', location.title);
        button.title = location.title;
        button.addEventListener('click', () => {
          const match = locationsRef.current.find((item) => item.id === button.dataset.id);
          if (match) onSelectRef.current(match);
        });

        const marker = new maplibregl.Marker({
          element: button,
          anchor: 'center',
          offset: offsets.get(location.id) ?? [0, 0],
        })
          .setLngLat([location.longitude, location.latitude])
          .addTo(map);

        markersRef.current.set(location.id, marker);
      });

      markersRef.current.forEach((marker, id) => {
        const element = marker.getElement();
        const selected = id === selectedId;
        element.classList.toggle('is-selected', selected);
        element.style.zIndex = selected ? '2' : '1';
        element.setAttribute('aria-pressed', selected ? 'true' : 'false');
      });
    })().catch(() => {
      setStatus('fallback');
    });

    return () => {
      cancelled = true;
    };
  }, [locations, selectedId, status]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== 'ready' || !selectedId) return;
    const location = locationsRef.current.find((item) => item.id === selectedId);
    if (!location || !hasPin(location)) return;
    map.flyTo({
      center: [location.longitude, location.latitude],
      zoom: Math.max(map.getZoom(), 13.5),
      essential: true,
    });
  }, [selectedId, status]);

  return (
    <div className="relative h-full w-full" role="region" aria-label="Map of cultural places in Kansas City">
      <div ref={containerRef} className={`h-full w-full ${status === 'fallback' ? 'hidden' : ''}`} />
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#e7f0ea]">
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-pine/20 border-t-pine" />
            <p className="mt-3 text-sm font-medium text-ink/70">Loading the map</p>
          </div>
        </div>
      )}
      {status === 'fallback' && (
        <div className="absolute inset-0">
          <PlacePlot locations={locations.filter(hasPin)} selectedId={selectedId} onSelect={onSelect} />
        </div>
      )}
    </div>
  );
}

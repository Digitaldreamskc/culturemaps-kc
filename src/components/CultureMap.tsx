'use client';

import { useEffect, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import PlacePlot from '@/components/PlacePlot';
import { categoryColor } from '@/lib/categories';
import { MapLocation } from '@/types/database';

const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/bright';
const KC_CENTER: [number, number] = [-94.585, 39.07];
const INITIAL_ZOOM = 11.15;
const REVEAL_ZOOM = 15.4;

interface CultureMapProps {
  locations: MapLocation[];
  selectedId: string | null;
  onSelect: (location: MapLocation) => void;
}

type PlaceFeature = {
  geometry: { type: string; coordinates: [number, number] };
  properties: {
    id?: string;
    title?: string;
    category?: string;
    cluster?: boolean;
    cluster_id?: number;
    point_count?: number;
  } | null;
};

function hasPin(location: MapLocation) {
  return (
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude) &&
    !(location.latitude === 0 && location.longitude === 0)
  );
}

function toCollection(locations: MapLocation[]) {
  return {
    type: 'FeatureCollection' as const,
    features: locations.filter(hasPin).map((location) => ({
      type: 'Feature' as const,
      geometry: {
        type: 'Point' as const,
        coordinates: [location.longitude, location.latitude] as [number, number],
      },
      properties: {
        id: location.id,
        title: location.title,
        category: location.category,
      },
    })),
  };
}

function spiderOffsets(
  map: import('maplibre-gl').Map,
  points: PlaceFeature[],
  selectedId: string | null
) {
  const projected = points.flatMap((feature) => {
    const id = feature.properties?.id;
    if (!id || feature.geometry?.type !== 'Point') return [];
    const point = map.project(feature.geometry.coordinates);
    return [{ id, x: point.x, y: point.y }];
  });

  const offsets = new Map<string, [number, number]>();
  const used = new Set<string>();

  projected.forEach((item) => {
    if (used.has(item.id)) return;
    const group = projected.filter((other) => {
      const dx = other.x - item.x;
      const dy = other.y - item.y;
      return dx * dx + dy * dy < 32 * 32;
    });
    group.forEach((member) => used.add(member.id));
    if (group.length < 2) {
      offsets.set(item.id, [0, 0]);
      return;
    }
    const radius = 20 + group.length * 7;
    const ordered = [...group].sort((a, b) => {
      if (a.id === selectedId) return -1;
      if (b.id === selectedId) return 1;
      return a.id.localeCompare(b.id);
    });
    ordered.forEach((member, index) => {
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / ordered.length;
      const extra = member.id === selectedId ? 10 : 0;
      offsets.set(member.id, [
        Math.round(Math.cos(angle) * (radius + extra)),
        Math.round(Math.sin(angle) * (radius + extra)),
      ]);
    });
  });

  return offsets;
}

export default function CultureMap({ locations, selectedId, onSelect }: CultureMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('maplibre-gl').Map | null>(null);
  const markersRef = useRef<import('maplibre-gl').Marker[]>([]);
  const locationsRef = useRef(locations);
  const onSelectRef = useRef(onSelect);
  const selectedIdRef = useRef(selectedId);
  const syncRef = useRef<(() => void) | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');

  locationsRef.current = locations;
  onSelectRef.current = onSelect;
  selectedIdRef.current = selectedId;

  useEffect(() => {
    let disposed = false;
    let map: import('maplibre-gl').Map | null = null;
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

      const compactAttribution = window.matchMedia('(max-width: 1023px)').matches;
      map = new maplibregl.Map({
        container,
        style: token
          ? `https://api.mapbox.com/styles/v1/mapbox/streets-v12?access_token=${encodeURIComponent(token)}`
          : OPENFREEMAP_STYLE,
        center: KC_CENTER,
        zoom: INITIAL_ZOOM,
        attributionControl: { compact: compactAttribution },
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      mapRef.current = map;
      // The native control initially expands when the tile credits arrive.
      // Collapse once per compact layout, preserving subsequent user toggles.
      let lastSmallScreen: boolean | undefined;
      const syncAttribution = () => {
        const control = container.querySelector<HTMLDetailsElement>('details.maplibregl-ctrl-attrib');
        if (!control?.classList.contains('maplibregl-compact')) return;
        const smallScreen = window.matchMedia('(max-width: 639px)').matches;
        if (smallScreen === lastSmallScreen) return;
        control.classList.toggle('maplibregl-compact-show', !smallScreen);
        control.open = !smallScreen;
        lastSmallScreen = smallScreen;
      };
      map.on('sourcedata', syncAttribution);
      map.on('idle', syncAttribution);
      map.on('resize', syncAttribution);

      const syncMarkers = () => {
        const currentMap = mapRef.current;
        if (!currentMap || !currentMap.getSource('places') || !currentMap.isSourceLoaded('places')) return;

        markersRef.current.forEach((marker) => marker.remove());
        markersRef.current = [];

        const features = currentMap.querySourceFeatures('places') as unknown as PlaceFeature[];
        const seen = new Set<string>();
        const clusters: PlaceFeature[] = [];
        const points: PlaceFeature[] = [];

        features.forEach((feature) => {
          const props = feature.properties;
          if (!props || feature.geometry?.type !== 'Point') return;
          if (props.cluster && props.cluster_id != null) {
            const key = `cluster-${props.cluster_id}`;
            if (seen.has(key)) return;
            seen.add(key);
            clusters.push(feature);
            return;
          }
          if (!props.id || seen.has(props.id)) return;
          seen.add(props.id);
          points.push(feature);
        });

        const offsets = spiderOffsets(currentMap, points, selectedIdRef.current);

        clusters.forEach((feature) => {
          const count = Number(feature.properties?.point_count || 0);
          const clusterId = Number(feature.properties?.cluster_id);
          const button = document.createElement('button');
          button.type = 'button';
          button.className = count > 12 ? 'culture-cluster is-large' : 'culture-cluster';
          button.textContent = String(count);
          button.setAttribute('aria-label', `${count} places in this area. Zoom in.`);
          button.addEventListener('click', (event) => {
            event.stopPropagation();
            const source = currentMap.getSource('places') as import('maplibre-gl').GeoJSONSource | undefined;
            if (!source || !Number.isFinite(clusterId)) return;
            source.getClusterExpansionZoom(clusterId).then((zoom) => {
              currentMap.easeTo({
                center: feature.geometry.coordinates,
                zoom,
                essential: true,
              });
            }).catch(() => {
              currentMap.easeTo({
                center: feature.geometry.coordinates,
                zoom: currentMap.getZoom() + 1.5,
                essential: true,
              });
            });
          });
          const marker = new maplibregl.Marker({ element: button, anchor: 'center' })
            .setLngLat(feature.geometry.coordinates)
            .addTo(currentMap);
          markersRef.current.push(marker);
        });

        points.forEach((feature) => {
          const id = feature.properties?.id;
          const title = feature.properties?.title || 'Place';
          if (!id) return;
          const selected = id === selectedIdRef.current;
          const button = document.createElement('button');
          button.type = 'button';
          button.className = selected ? 'culture-marker is-selected' : 'culture-marker';
          button.dataset.id = id;
          button.style.background = categoryColor(feature.properties?.category || 'other');
          button.setAttribute('aria-label', selected ? `${title}, selected` : title);
          button.setAttribute('aria-pressed', selected ? 'true' : 'false');
          button.title = title;
          if (selected) {
            const label = document.createElement('span');
            label.className = 'culture-marker-label';
            label.textContent = title;
            button.appendChild(label);
          }
          button.addEventListener('click', (event) => {
            event.stopPropagation();
            const match = locationsRef.current.find((item) => item.id === id);
            if (match) onSelectRef.current(match);
          });
          const marker = new maplibregl.Marker({
            element: button,
            anchor: 'center',
            offset: offsets.get(id) ?? [0, 0],
          })
            .setLngLat(feature.geometry.coordinates)
            .addTo(currentMap);
          markersRef.current.push(marker);
        });
      };

      syncRef.current = syncMarkers;

      map.on('load', () => {
        if (disposed || !map) return;
        window.clearTimeout(timer);
        map.addSource('places', {
          type: 'geojson',
          data: toCollection(locationsRef.current),
          cluster: true,
          clusterRadius: 58,
          clusterMaxZoom: 14,
        });
        map.addLayer({
          id: 'places-clusters',
          type: 'circle',
          source: 'places',
          filter: ['has', 'point_count'],
          paint: { 'circle-opacity': 0, 'circle-radius': 1 },
        });
        map.addLayer({
          id: 'places-points',
          type: 'circle',
          source: 'places',
          filter: ['!', ['has', 'point_count']],
          paint: { 'circle-opacity': 0, 'circle-radius': 1 },
        });
        map.resize();
        setStatus('ready');
        syncMarkers();
        const collapseAttribution = () => {
          if (!window.matchMedia('(max-width: 1023px)').matches) return;
          const attrib = container.querySelector('.maplibregl-ctrl-attrib');
          if (!attrib) return;
          attrib.classList.add('maplibregl-compact');
          attrib.classList.remove('maplibregl-compact-show');
          attrib.removeAttribute('open');
        };
        collapseAttribution();
        map.on('idle', collapseAttribution);
      });

      map.on('idle', () => syncMarkers());
      map.on('moveend', () => syncMarkers());
      map.on('sourcedata', (event) => {
        if (event.sourceId === 'places' && event.isSourceLoaded) syncMarkers();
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
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      syncRef.current = null;
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== 'ready') return;
    const source = map.getSource('places') as import('maplibre-gl').GeoJSONSource | undefined;
    if (!source) return;
    source.setData(toCollection(locations));
  }, [locations, status]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== 'ready') return;
    syncRef.current?.();
    if (!selectedId) return;
    const location = locationsRef.current.find((item) => item.id === selectedId);
    if (!location || !hasPin(location)) return;
    map.flyTo({
      center: [location.longitude, location.latitude],
      zoom: Math.max(map.getZoom(), REVEAL_ZOOM),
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

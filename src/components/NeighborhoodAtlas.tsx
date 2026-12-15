'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { contains, districts, extent, neighborhoods, outline, project } from '@/lib/neighborhoods';
import { fetchMapLocations } from '@/lib/locations';
import type { MapLocation } from '@/types/database';

const shapes = neighborhoods.map(area => ({ ...area, path: outline(area) }));
const districtLines = districts.map(area => ({ ...area, path: outline(area) }));
const palette = ['#e0dfce', '#bedacc', '#70ac99', '#22685d'];
const color = (n: number) => palette[n === 0 ? 0 : n === 1 ? 1 : n < 4 ? 2 : 3];

export default function NeighborhoodAtlas() {
  const [places, setPlaces] = useState<MapLocation[]>([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setStatus('loading');
    fetchMapLocations().then(result => {
      if (active) { setPlaces(result.locations); setStatus(result.notice || 'ready'); }
    }).catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [attempt]);

  return <NeighborhoodComparison places={places} status={status} retry={() => setAttempt(attempt + 1)} />;
}

type ComparisonProps = { places: MapLocation[]; status: string; retry: () => void };

export function NeighborhoodComparison({ places, status, retry }: ComparisonProps) {
  const [first, setFirst] = useState('CBD Downtown');
  const [second, setSecond] = useState('Southmoreland');
  const [citywide, setCitywide] = useState(false);
  const [showDistricts, setShowDistricts] = useState(false);
  const groups = useMemo(() => {
    const byArea = new Map<string, MapLocation[]>();
    for (const place of places) {
      const area = neighborhoods.find(n => contains(n, place.longitude, place.latitude));
      const key = area?.name ?? '';
      const members = byArea.get(key) || [];
      members.push(place);
      byArea.set(key, members);
    }
    return byArea;
  }, [places]);
  const unassigned = groups.get('') || [];
  const focus = shapes.filter(area => area.name === first || area.name === second);
  const viewBox = extent(citywide ? shapes : focus);
  const labelSize = Number(viewBox.split(' ')[3]) * 0.032;
  function selectFirst(name: string) {
    if (name === second) setSecond(first);
    setFirst(name);
  }

  return (
    <article className="page-grid py-7 sm:py-10">
      <p className="atlas-kicker"><a href="https://kc-capital-atlas.vercel.app/">KC Atlas ↗</a> / CultureMap</p>
      <h1 className="mt-2 font-serif text-4xl sm:text-5xl">Neighborhood access</h1>
      <p className="mt-3 max-w-2xl text-ink/75">Compare the cultural places documented in two Kansas City neighborhoods. Open a place to plan a visit or support its work.</p>
      {status === 'loading' ? <p role="status" className="py-10">Loading documented places…</p> : status === 'error' ? (
        <button className="btn-secondary mt-6" onClick={retry}>Retry loading places</button>
      ) : (
        <>
          {status !== 'ready' && <p role="status" className="mt-4">{status}</p>}
          <div className="mt-6 grid gap-5 lg:grid-cols-[1.45fr_1fr]">
            <section className="panel overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-mist p-4">
                <button className="btn-secondary" aria-pressed={citywide} onClick={() => setCitywide(!citywide)}>{citywide ? 'Zoom to comparison' : 'Show whole city'}</button>
                <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={showDistricts} onChange={e => setShowDistricts(e.target.checked)} />Council districts</label>
              </div>
              <svg className="atlas-map" viewBox={viewBox} aria-label="Map shaded by documented place count. Use the neighborhood selectors for keyboard navigation.">
                {shapes.map(area => {
                  const n = groups.get(area.name)?.length || 0;
                  return <path key={area.name} d={area.path} fill={color(n)} fillRule="evenodd" stroke="#fffcf2" strokeWidth="1" vectorEffect="non-scaling-stroke" onClick={() => selectFirst(area.name)}><title>{area.name}: {n} documented</title></path>;
                })}
                {showDistricts && districtLines.map(area => <path key={area.name} d={area.path} pointerEvents="none" fill="none" stroke="#69458a" strokeWidth="2" strokeDasharray="6 3" vectorEffect="non-scaling-stroke"><title>Council district {area.name}</title></path>)}
                {focus.map(a => <path key={a.name} d={a.path} pointerEvents="none" fill="none" stroke={a.name === first ? '#133f39' : '#a34525'} strokeWidth="3" vectorEffect="non-scaling-stroke"/>)}
                {focus.map(area => {
                  const [x,y] = project(area.center);
                  return <text className="atlas-map-label" key={area.name} x={x} y={y} textAnchor="middle" fontSize={labelSize}>{area.name}</text>;
                })}
              </svg>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-sm"><strong>Places documented</strong>{['0','1','2 to 3','4+'].map((label,i) => <span key={label} className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm" style={{ background:palette[i] }}/>{label}</span>)}</div>
            </section>
            <div className="space-y-4">
              {[first, second].map((name, i) => {
                const records = groups.get(name) || [];
                const [lon, lat] = focus.find(area => area.name === name)!.center;
                const district = districts.find(area => contains(area, lon, lat));
                return <section key={i} className="panel p-5">
                  <label className="atlas-kicker" htmlFor={'area-'+i} style={{color:i ? '#984120' : '#14554d'}}>{i ? 'Compare with' : 'Selected neighborhood'}</label>
                  <select className="field mt-2" id={'area-'+i} value={name} onChange={e => i ? setSecond(e.target.value) : selectFirst(e.target.value)}>{shapes.map(a => <option key={a.name} disabled={a.name === (i ? first : second)}>{a.name}</option>)}</select>
                  {showDistricts && <p className="mt-2 text-xs text-ink/70">Council district at map label: {district?.name || 'Outside layer'}</p>}
                  <p className="mt-3 font-serif text-2xl">{records.length} {records.length === 1 ? 'place' : 'places'} documented</p>
                  {records.length ? <ul className="mt-2 divide-y divide-mist">{records.map(p => <li key={p.id}><Link className="block py-1.5 text-sm font-semibold text-pine hover:underline" href={'/map/?place='+encodeURIComponent(p.id)}>{p.title} ›</Link></li>)}</ul> : <Link className="atlas-link" href="/submit">Suggest a place here</Link>}
                </section>;
              })}
            </div>
          </div>
          {unassigned.length > 0 && (
            <details className="mt-5 rounded-2xl border border-mist bg-foam px-4 py-3 text-sm">
              <summary className="cursor-pointer font-semibold">{places.length - unassigned.length} of {places.length} places matched a named neighborhood</summary>
              <p className="mt-2 text-ink/75">These records fall outside the named polygons or lack a map pin. They remain in the directory.</p>
              <ul className="mt-2">{unassigned.map(p => <li key={p.id}><Link className="atlas-link" href={'/map/?place='+encodeURIComponent(p.id)}>{p.title}</Link></li>)}</ul>
            </details>
          )}
          <p className="mt-5 max-w-3xl text-sm leading-6 text-ink/75">Counts include places in this directory whose pins fall inside a named city neighborhood. A zero means the directory has no mapped records there. Residents can suggest missing places. <Link href="/about" className="atlas-link">Sources and coverage</Link></p>
        </>
      )}
    </article>
  );
}

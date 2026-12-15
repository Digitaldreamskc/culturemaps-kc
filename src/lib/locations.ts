import { readDemoStore } from '@/lib/demo-store';
import { getSampleLocations } from '@/lib/sample-data';
import { supabase } from '@/lib/supabase';
import { MapLocation } from '@/types/database';

export interface LocationResult {
  locations: MapLocation[];
  source: 'live' | 'sample';
  notice?: string;
}

function mergeLocations(primary: MapLocation[], secondary: MapLocation[]): MapLocation[] {
  const seen = new Set<string>();
  const merged: MapLocation[] = [];
  for (const location of [...primary, ...secondary]) {
    if (seen.has(location.id)) continue;
    seen.add(location.id);
    merged.push(location);
  }
  return merged;
}

function sampleWithLocalAdditions(): MapLocation[] {
  const additions = typeof window === 'undefined' ? [] : readDemoStore().addedLocations;
  return mergeLocations(additions, getSampleLocations());
}

export async function fetchMapLocations(): Promise<LocationResult> {
  if (!supabase) {
    return { locations: sampleWithLocalAdditions(), source: 'sample' };
  }

  try {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return { locations: data ?? [], source: 'live' };
  } catch (error) {
    console.error('Unable to load live places, using the sample set.');
    return {
      locations: sampleWithLocalAdditions(),
      source: 'sample',
      notice:
        'The live database could not be reached, so this map is showing the sample places instead.',
    };
  }
}

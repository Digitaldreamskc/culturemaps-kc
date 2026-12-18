import civic from '@/data/civic-records.json';
import publicRecords from '@/data/public-records.json';
import sampleLocations from '@/data/sample-locations.json';
import { isLocationCategory } from '@/lib/categories';
import {
  AtRiskRecord,
  FundingRecord,
  LocationCategory,
  MapLocation,
  RecordSource,
  SupportLink,
} from '@/types/database';

type SampleRecord = {
  id: string;
  title: string;
  description: string;
  category: string;
  latitude: number;
  longitude: number;
  address: string;
  website?: string;
  neighborhood?: string;
  created_at: string;
  updated_at: string;
};

type PublicSnapshot = {
  nationalRegister: Array<{
    id: string;
    name: string;
    address: string;
    listed: string;
    latitude: number;
    longitude: number;
    source: string;
    sourceUrl: string;
    recordUrl: string;
  }>;
  culturalAssets: Array<{
    id: string;
    name: string;
    type: string;
    address: string;
    website: string;
    latitude: number;
    longitude: number;
    source: string;
    sourceUrl: string;
    recordUrl: string;
  }>;
  npsMatches: Array<{
    kcmoId: string;
    nrisId: string;
    title: string;
    url: string;
  }>;
};

const snapshot = publicRecords as PublicSnapshot;
const civicRecords = civic as {
  funding: Record<string, FundingRecord[]>;
  atRisk: Record<string, AtRiskRecord>;
  support: Record<string, SupportLink>;
};

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function near(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  return Math.abs(a.latitude - b.latitude) < 0.004 && Math.abs(a.longitude - b.longitude) < 0.004;
}

const REGISTER_ALIASES: Record<string, string> = {
  'union station': 'kansas city union station',
  'folly theater': 'standard theatre folly theatre',
  'national wwi museum and memorial': 'liberty memorial',
  'mutual musicians foundation': 'mutual musician s foundation building',
};

function namesAlign(placeTitle: string, recordName: string) {
  const title = normalize(placeTitle);
  const name = normalize(recordName);
  const alias = REGISTER_ALIASES[title];
  return title === name || name.includes(title) || title.includes(name) || alias === name;
}

function sourcesFor(place: { title: string; latitude: number; longitude: number; website?: string }): RecordSource[] {
  const sources: RecordSource[] = [];
  const asset = snapshot.culturalAssets.find((record) => namesAlign(place.title, record.name) || (near(place, record) && namesAlign(place.title, record.name)));
  if (asset) {
    sources.push({
      label: asset.source,
      recordId: asset.id,
      url: asset.sourceUrl,
    });
  }
  const register = snapshot.nationalRegister.find((record) => namesAlign(place.title, record.name));
  if (register) {
    sources.push({
      label: register.source,
      recordId: register.id,
      url: register.recordUrl,
    });
    const nps = snapshot.npsMatches.find((match) => match.kcmoId === register.id);
    if (nps) {
      sources.push({
        label: 'National Park Service, National Register of Historic Places',
        recordId: nps.nrisId,
        url: nps.url,
      });
    }
  }
  if (sources.length === 0 && place.website) {
    sources.push({
      label: 'Organization website. No matching city or National Register record in the committed extract',
      recordId: 'website',
      url: place.website,
    });
  }
  return sources;
}

function enrich(place: MapLocation): MapLocation {
  return {
    ...place,
    sources: sourcesFor(place),
    funding: civicRecords.funding[place.id],
    atRisk: civicRecords.atRisk[place.id],
    support: civicRecords.support[place.id] ?? (place.website
      ? { label: 'Organization website', url: place.website }
      : { label: 'Historic Kansas City donation page', url: 'https://www.historickansascity.org/donate/' }),
  };
}

function categoryForAsset(type: string): LocationCategory {
  if (type === 'Museums') return 'museum';
  if (type === 'Theater') return 'theater';
  if (type === 'Public Art') return 'mural';
  return 'historic_place';
}

export function getSampleLocations(): MapLocation[] {
  const curated = (sampleLocations as SampleRecord[]).map((item) => {
    if (!isLocationCategory(item.category)) {
      throw new Error(`Unknown sample category for ${item.title}`);
    }
    return enrich({
      ...item,
      category: item.category,
    });
  });

  const seen = new Set(curated.map((place) => normalize(place.title)));
  const extras = snapshot.culturalAssets
    .filter((asset) => asset.type === 'Museums' || asset.type === 'Theater')
    .filter((asset) => !seen.has(normalize(asset.name)) && !curated.some((place) => near(place, asset)))
    .map((asset) =>
      enrich({
        id: `inventory-${asset.id}`,
        title: asset.name,
        description: `${asset.type === 'Theater' ? 'Theater' : 'Museum'} listed in the City of Kansas City cultural asset inventory.`,
        category: categoryForAsset(asset.type),
        latitude: asset.latitude,
        longitude: asset.longitude,
        address: asset.address,
        website: asset.website || undefined,
        created_at: '2026-01-15T18:00:00.000Z',
        updated_at: '2026-01-15T18:00:00.000Z',
        sourceNote: 'Record from Open Data KC. The short description names the inventory type only.',
      })
    );

  return [...curated, ...extras];
}

export function getRegisterLocations(): MapLocation[] {
  return snapshot.nationalRegister.map((record) => {
    const nps = snapshot.npsMatches.find((match) => match.kcmoId === record.id);
    const sources: RecordSource[] = [
      { label: record.source, recordId: record.id, url: record.recordUrl },
    ];
    if (nps) {
      sources.push({
        label: 'National Park Service, National Register of Historic Places',
        recordId: nps.nrisId,
        url: nps.url,
      });
    }
    return {
      id: `nrhp-${record.id}`,
      title: record.name,
      description: record.listed
        ? `Listed on the National Register of Historic Places. City record date ${record.listed}.`
        : 'Listed on the National Register of Historic Places in the City of Kansas City open data extract.',
      category: 'historic_place',
      latitude: record.latitude,
      longitude: record.longitude,
      address: record.address,
      created_at: '2026-01-15T18:00:00.000Z',
      updated_at: '2026-01-15T18:00:00.000Z',
      sources,
      support: {
        label: 'Historic Kansas City donation page',
        url: 'https://www.historickansascity.org/donate/',
      },
    };
  });
}

export function getNeighborhoodStories() {
  return civic.stories;
}

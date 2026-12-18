import sampleSubmissions from '@/data/sample-submissions.json';
import { isLocationCategory } from '@/lib/categories';
import { isInKansasCity } from '@/lib/geocode';
import { LocationSubmission, MapLocation } from '@/types/database';

const STORAGE_KEY = 'culturemap-kc-demo-v1';

export interface DemoSubmission extends Omit<LocationSubmission, 'submitted_by' | 'contact_email'> {
  submitted_by?: string | null;
  contact_email?: string | null;
  neighborhood?: string;
  sample?: boolean;
}

export interface DemoStore {
  version: 1;
  submissions: DemoSubmission[];
  addedLocations: MapLocation[];
}

function seedStore(): DemoStore {
  return {
    version: 1,
    submissions: (sampleSubmissions as DemoSubmission[]).filter(isDemoSubmission),
    addedLocations: [],
  };
}

function isDemoSubmission(value: unknown): value is DemoSubmission {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<DemoSubmission>;
  return Boolean(
    typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      typeof item.description === 'string' &&
      typeof item.category === 'string' &&
      isLocationCategory(item.category) &&
      (item.status === 'pending' || item.status === 'approved' || item.status === 'rejected')
  );
}

function isMapLocation(value: unknown): value is MapLocation {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<MapLocation>;
  return Boolean(
    typeof item.id === 'string' &&
      typeof item.title === 'string' &&
      typeof item.category === 'string' &&
      isLocationCategory(item.category) &&
      typeof item.latitude === 'number' &&
      typeof item.longitude === 'number'
  );
}

function isDemoStore(value: unknown): value is DemoStore {
  if (!value || typeof value !== 'object') return false;
  const store = value as Partial<DemoStore>;
  return Boolean(
    store.version === 1 &&
      Array.isArray(store.submissions) &&
      store.submissions.every(isDemoSubmission) &&
      Array.isArray(store.addedLocations) &&
      store.addedLocations.every(isMapLocation)
  );
}

function writeStore(store: DemoStore) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function readDemoStore(): DemoStore {
  if (typeof window === 'undefined') return seedStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = seedStore();
      writeStore(seeded);
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isDemoStore(parsed)) {
      const seeded = seedStore();
      writeStore(seeded);
      return seeded;
    }
    return parsed;
  } catch {
    return seedStore();
  }
}

export function addDemoSubmission(submission: DemoSubmission): DemoStore {
  const store = readDemoStore();
  const next: DemoStore = {
    ...store,
    submissions: [submission, ...store.submissions.filter((item) => item.id !== submission.id)],
  };
  writeStore(next);
  return next;
}

function toMapLocation(submission: DemoSubmission): MapLocation | null {
  const latitude = submission.latitude;
  const longitude = submission.longitude;
  if (latitude == null || longitude == null) return null;
  if (!isInKansasCity(latitude, longitude)) return null;
  return {
    id: submission.id,
    title: submission.name,
    description: submission.description,
    category: submission.category,
    latitude,
    longitude,
    address: submission.address,
    website: submission.website,
    photo_url: submission.photo_url,
    neighborhood: submission.neighborhood,
    created_at: submission.created_at,
    updated_at: new Date().toISOString(),
    sourceNote: submission.sample
      ? 'Sample suggestion approved in this browser'
      : 'Added from the demo review queue on this browser',
  };
}

export function reviewDemoSubmission(
  id: string,
  status: 'approved' | 'rejected'
): { store: DemoStore; mapped: boolean } {
  const store = readDemoStore();
  const current = store.submissions.find((item) => item.id === id);
  if (!current || current.status !== 'pending') {
    return { store, mapped: false };
  }

  const submissions = store.submissions.map((item) =>
    item.id === id ? { ...item, status, updated_at: new Date().toISOString() } : item
  );

  let addedLocations = store.addedLocations;
  let mapped = false;
  if (status === 'approved') {
    const location = toMapLocation(submissions.find((item) => item.id === id) as DemoSubmission);
    if (location && !addedLocations.some((item) => item.id === location.id)) {
      addedLocations = [location, ...addedLocations];
      mapped = true;
    }
  }

  const next = { ...store, submissions, addedLocations };
  writeStore(next);
  return { store: next, mapped };
}

import sampleLocations from '@/data/sample-locations.json';
import { isLocationCategory } from '@/lib/categories';
import { MapLocation } from '@/types/database';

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

export function getSampleLocations(): MapLocation[] {
  return (sampleLocations as SampleRecord[]).map((item) => {
    if (!isLocationCategory(item.category)) {
      throw new Error(`Unknown sample category for ${item.title}`);
    }
    return {
      ...item,
      category: item.category,
    };
  });
}

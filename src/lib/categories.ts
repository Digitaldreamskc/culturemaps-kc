import { LocationCategory } from '@/types/database';

export const CATEGORIES: { value: LocationCategory; label: string; color: string }[] = [
  { value: 'museum', label: 'Museums', color: '#0f5c56' },
  { value: 'gallery', label: 'Galleries', color: '#b5522a' },
  { value: 'music_venue', label: 'Music', color: '#1d4e89' },
  { value: 'theater', label: 'Theaters', color: '#8c3a4b' },
  { value: 'historic_place', label: 'Historic', color: '#5c4d7a' },
  { value: 'mural', label: 'Murals', color: '#c4841d' },
  { value: 'other', label: 'Other', color: '#6b635c' },
];

const CATEGORY_VALUES = new Set<string>(CATEGORIES.map((item) => item.value));

export function isLocationCategory(value: string): value is LocationCategory {
  return CATEGORY_VALUES.has(value);
}

export function categoryLabel(category: string): string {
  return CATEGORIES.find((item) => item.value === category)?.label ?? category.replaceAll('_', ' ');
}

export function categoryColor(category: string): string {
  return CATEGORIES.find((item) => item.value === category)?.color ?? '#6b635c';
}

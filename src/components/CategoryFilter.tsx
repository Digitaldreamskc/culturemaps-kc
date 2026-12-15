'use client';

import { CATEGORIES } from '@/lib/categories';
import { LocationCategory } from '@/types/database';

interface CategoryFilterProps {
  selectedCategory: LocationCategory | null;
  counts: Record<LocationCategory, number>;
  total: number;
  onCategoryChange: (category: LocationCategory | null) => void;
}

export default function CategoryFilter({
  selectedCategory,
  counts,
  total,
  onCategoryChange,
}: CategoryFilterProps) {
  const visible = CATEGORIES.filter(
    (category) => (counts[category.value] ?? 0) > 0 || selectedCategory === category.value
  );

  return (
    <div>
      <h2 className="text-sm font-semibold text-ink">Category</h2>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        <button
          type="button"
          aria-pressed={selectedCategory === null}
          onClick={() => onCategoryChange(null)}
          className={`rounded-full px-3 py-1.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine ${
            selectedCategory === null ? 'bg-pine text-foam' : 'bg-white text-ink ring-1 ring-mist hover:bg-paper'
          }`}
        >
          All {total}
        </button>
        {visible.map((category) => {
          const count = counts[category.value] ?? 0;
          const selected = selectedCategory === category.value;
          return (
            <button
              key={category.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onCategoryChange(category.value)}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine ${
                selected ? 'bg-pine text-foam' : 'bg-white text-ink ring-1 ring-mist hover:bg-paper'
              }`}
            >
              {count > 0 ? `${category.label} ${count}` : category.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

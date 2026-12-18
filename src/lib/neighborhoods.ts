import boundaries from '@/data/kc-boundaries.json';

export type Area = { name: string; center: number[]; polygons: number[][][][] };
export const neighborhoods: Area[] = boundaries.neighborhoods;
export const districts: Area[] = boundaries.districts;

function inRing(x: number, y: number, ring: number[][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i];
    const [c, d] = ring[j];
    if ((b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
  }
  return inside;
}

export function contains(area: Area, x: number, y: number) {
  return area.polygons.some(([outer, ...holes]) =>
    inRing(x, y, outer) && !holes.some((ring) => inRing(x, y, ring))
  );
}

// Local equirectangular projection centered on Kansas City, with east-west
// distances scaled by the cosine of the city's latitude.
export function project([lon, lat]: number[]) {
  return [(lon + 94.8) * 777, (39.37 - lat) * 1000];
}

export function outline(area: Area) {
  return area.polygons.flatMap(poly => poly.map(ring => ring.map((point, i) =>
    (i ? 'L' : 'M') + project(point).map(value => value.toFixed(2)).join(' ')
  ).join('') + 'Z')).join('');
}

export function extent(areas: Area[]) {
  const points = areas.flatMap(area => area.polygons.flatMap(poly => poly[0].map(project)));
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  const padding = Math.max(5, Math.max(width, height) * 0.12);
  return [left - padding, top - padding, width + padding * 2, height + padding * 2].join(' ');
}

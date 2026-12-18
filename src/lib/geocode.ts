export type Placement = 'mapped' | 'no-address' | 'lookup-failed' | 'outside-area';

export function isInKansasCity(latitude: number, longitude: number): boolean {
  return latitude >= 38.85 && latitude <= 39.4 && longitude >= -94.9 && longitude <= -94.3;
}

export async function lookupKansasCityAddress(address: string): Promise<{
  placement: Placement;
  latitude?: number;
  longitude?: number;
}> {
  const trimmed = address.trim();
  if (!trimmed) return { placement: 'no-address' };

  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', trimmed);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '1');

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'CultureMapKC-Demo/1.0 (Kansas City culture map demo)',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) return { placement: 'lookup-failed' };

    const data = (await response.json()) as Array<{ lat?: string; lon?: string }>;
    const first = data[0];
    const latitude = Number(first?.lat);
    const longitude = Number(first?.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return { placement: 'lookup-failed' };
    }
    if (!isInKansasCity(latitude, longitude)) return { placement: 'outside-area' };
    return { placement: 'mapped', latitude, longitude };
  } catch {
    return { placement: 'lookup-failed' };
  }
}

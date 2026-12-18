import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outPath = join(root, 'src/data/public-records.json');

const KCMO_NRHP = 'https://data.kcmo.org/resource/giy9-wqjq.json';
const KCMO_ASSETS = 'https://data.kcmo.org/resource/6x5f-7sf4.json';
const NPS_POINTS =
  'https://mapservices.nps.gov/arcgis/rest/services/Cultural_Resources/nrhp_locations/MapServer/0/query';

async function getJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'CultureMapKC/1.0' },
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${url}`);
  }
  return response.json();
}

function centroid(geometry) {
  const ring = geometry?.coordinates?.[0]?.[0];
  if (!Array.isArray(ring) || ring.length === 0) return null;
  let lng = 0;
  let lat = 0;
  for (const point of ring) {
    lng += point[0];
    lat += point[1];
  }
  return { latitude: lat / ring.length, longitude: lng / ring.length };
}

function parseCoordinates(value) {
  if (!value || typeof value !== 'string') return null;
  const parts = value.split(/[,\s]+/).map(Number).filter((part) => Number.isFinite(part));
  if (parts.length < 2) return null;
  return { latitude: parts[0], longitude: parts[1] };
}

async function fetchNpsMap() {
  const params = new URLSearchParams({
    where: "State='MO' AND City='Kansas City'",
    outFields: 'RESNAME,NRIS_Refnum,Address,City,State,CertDate',
    returnGeometry: 'true',
    outSR: '4326',
    resultRecordCount: '5',
    f: 'json',
  });
  try {
    const data = await getJson(`${NPS_POINTS}?${params}`);
    if (data.error) {
      return { status: 'unavailable', detail: data.error.message || 'NPS map query failed' };
    }
    return { status: 'ok', detail: `${(data.features || []).length} map records returned` };
  } catch (error) {
    return { status: 'unavailable', detail: error instanceof Error ? error.message : 'NPS map query failed' };
  }
}

function searchName(name) {
  return name
    .replace(/[()]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !/^(the|and|for|kansas|city|missouri)$/i.test(word))
    .slice(0, 4)
    .join(' ');
}

async function searchNps(name) {
  const query = searchName(name);
  if (!query) return [];
  const body = new URLSearchParams({
    search: JSON.stringify({
      SearchType: 'NRHP',
      Branding: 'NRHP',
      PageSize: 10,
      Page: 1,
      ActionFilter: 'Search',
      StatusFilter: 'Active',
      SortTerms: [{ Term: 'Name', Ascending: true }],
      Operand: { Term: 'Name', Attribute: query, ContainsType: 'AllWords' },
    }),
  });
  const response = await fetch('https://npgallery.nps.gov/NRHP/SearchResults?view=list', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'CultureMapKC/1.0',
    },
    body,
  });
  if (!response.ok) return [];
  const html = await response.text();
  const start = html.indexOf('var search = ');
  if (start < 0) return [];
  const jsonStart = html.indexOf('{', start);
  let depth = 0;
  let jsonEnd = jsonStart;
  for (let index = jsonStart; index < html.length; index += 1) {
    const char = html[index];
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        jsonEnd = index + 1;
        break;
      }
    }
  }
  const parsed = JSON.parse(html.slice(jsonStart, jsonEnd));
  return (parsed.Results || [])
    .map((item) => item.Asset)
    .filter((asset) => {
      const location = asset.Locations?.[0];
      const place = `${location?.StateName || ''} ${location?.SpecificLocation || ''}`.toUpperCase();
      return place.includes('MISSOURI') || place.includes('KANSAS CITY');
    })
    .map((asset) => ({
      nrisId: asset.NRHP_ID,
      title: asset.Title,
      location: asset.Locations?.[0]?.SpecificLocation || '',
      url: `https://npgallery.nps.gov/AssetDetail/NRIS/${asset.NRHP_ID}`,
    }));
}

async function matchNps(records) {
  const matches = [];
  const queue = [...records];
  async function worker() {
    while (queue.length) {
      const record = queue.shift();
      try {
        const hits = await searchNps(record.name);
        const normalized = record.name.toLowerCase();
        const hit =
          hits.find((item) => item.title.toLowerCase() === normalized) ||
          hits.find((item) => item.title.toLowerCase().includes(normalized) || normalized.includes(item.title.toLowerCase()));
        if (hit) {
          matches.push({ kcmoId: record.id, ...hit });
        }
      } catch {
        // Keep the city record even if one NPS lookup fails.
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  return matches;
}

const [nrhpRows, assetRows, npsMap] = await Promise.all([
  getJson(`${KCMO_NRHP}?$limit=500`),
  getJson(`${KCMO_ASSETS}?$limit=500`),
  fetchNpsMap(),
]);

const nationalRegister = nrhpRows
  .map((row) => {
    const point = centroid(row.the_geom);
    if (!point || !row.name) return null;
    return {
      id: String(row.objectid),
      name: row.name,
      address: row.address || '',
      listed: row.date_list ? String(row.date_list).slice(0, 10) : '',
      latitude: point.latitude,
      longitude: point.longitude,
      source: 'Open Data KC, National Register of Historic Places',
      sourceUrl: 'https://data.kcmo.org/dataset/National-Register-of-Historic-Places/dk25-bfs9',
      recordUrl: `https://data.kcmo.org/resource/giy9-wqjq.json?objectid=${encodeURIComponent(row.objectid)}`,
    };
  })
  .filter(Boolean);

const culturalAssets = assetRows
  .map((row, index) => {
    const point = parseCoordinates(row.coordinates);
    if (!point || !row.name) return null;
    return {
      id: `asset-${index + 1}`,
      name: row.name,
      type: row.type || '',
      address: row.address || '',
      website: row.contact_information?.url || '',
      latitude: point.latitude,
      longitude: point.longitude,
      source: 'Open Data KC, City of KCMO Cultural Asset Inventory Phase 1',
      sourceUrl: 'https://data.kcmo.org/Government/City-of-KCMO-Cultural-Asset-Inventory-Phase-1-Phys/6x5f-7sf4',
      recordUrl: 'https://data.kcmo.org/resource/6x5f-7sf4.json',
    };
  })
  .filter(Boolean);

const npsMatches = await matchNps(nationalRegister);

const snapshot = {
  syncedAt: new Date().toISOString(),
  sources: {
    kcmoNationalRegister: {
      name: 'Open Data KC, National Register of Historic Places',
      url: 'https://data.kcmo.org/dataset/National-Register-of-Historic-Places/dk25-bfs9',
      api: KCMO_NRHP,
      count: nationalRegister.length,
    },
    kcmoCulturalAssets: {
      name: 'Open Data KC, City of KCMO Cultural Asset Inventory Phase 1',
      url: 'https://data.kcmo.org/Government/City-of-KCMO-Cultural-Asset-Inventory-Phase-1-Phys/6x5f-7sf4',
      api: KCMO_ASSETS,
      count: culturalAssets.length,
    },
    npsNationalRegister: {
      name: 'National Park Service National Register of Historic Places points',
      url: 'https://mapservices.nps.gov/arcgis/rest/services/Cultural_Resources/nrhp_locations/MapServer/0',
      status: npsMap.status,
      detail: npsMap.detail,
    },
    npsGallery: {
      name: 'National Park Service NPGallery National Register search',
      url: 'https://npgallery.nps.gov/NRHP',
      matched: npsMatches.length,
    },
  },
  nationalRegister,
  culturalAssets,
  npsMatches,
};

writeFileSync(outPath, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(
  `Wrote ${nationalRegister.length} National Register records, ${culturalAssets.length} cultural assets, and ${npsMatches.length} NPS matches. Map service: ${npsMap.status}.`
);

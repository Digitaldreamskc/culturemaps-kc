import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const locations = JSON.parse(readFileSync(new URL('../src/data/sample-locations.json', import.meta.url), 'utf8'));
const submissions = JSON.parse(readFileSync(new URL('../src/data/sample-submissions.json', import.meta.url), 'utf8'));

const categories = new Set(['museum', 'gallery', 'music_venue', 'mural', 'historic_place', 'theater', 'other']);

function inKansasCity(latitude, longitude) {
  return latitude >= 38.85 && latitude <= 39.4 && longitude >= -94.9 && longitude <= -94.3;
}

test('sample places are real-shaped Kansas City records', () => {
  assert.ok(locations.length >= 12);
  const ids = new Set();
  for (const place of locations) {
    assert.equal(ids.has(place.id), false, `duplicate id ${place.id}`);
    ids.add(place.id);
    assert.ok(place.title && place.description && place.address);
    assert.ok(categories.has(place.category));
    assert.ok(place.description.length <= 300);
    assert.ok(inKansasCity(place.latitude, place.longitude), place.title);
    assert.equal(place.description.includes('—'), false);
    if (place.website) assert.match(place.website, /^https?:\/\//);
  }
});

test('sample queue items are labeled and mappable', () => {
  assert.ok(submissions.length >= 1);
  for (const item of submissions) {
    assert.equal(item.sample, true);
    assert.equal(item.status, 'pending');
    assert.match(item.description, /^Sample queue item\./);
    assert.equal(item.submitted_by, null);
    assert.ok(inKansasCity(item.latitude, item.longitude), item.name);
  }
});

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.next' || entry === '.git') continue;
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path, files);
    else if (['.ts', '.tsx', '.js', '.mjs', '.json', '.md', '.css'].includes(extname(path))) files.push(path);
  }
  return files;
}

test('public record snapshot and civic citations are sourced', () => {
  const records = JSON.parse(readFileSync(new URL('../src/data/public-records.json', import.meta.url), 'utf8'));
  const civic = JSON.parse(readFileSync(new URL('../src/data/civic-records.json', import.meta.url), 'utf8'));
  assert.ok(records.nationalRegister.length >= 300);
  assert.ok(records.culturalAssets.length >= 200);
  assert.ok(records.npsMatches.length >= 100);
  for (const record of records.nationalRegister) {
    assert.ok(record.id && record.name && record.recordUrl.startsWith('https://data.kcmo.org/'));
    assert.ok(inKansasCity(record.latitude, record.longitude), record.name);
  }
  for (const awards of Object.values(civic.funding)) {
    for (const award of awards) {
      assert.match(award.url, /^https:\/\/www\.usaspending\.gov\/award\//);
    }
  }
  for (const place of locations) {
    assert.ok(civic.support[place.id], `missing support link for ${place.id}`);
    assert.match(civic.support[place.id].url, /^https:\/\//);
  }
  assert.equal(civic.stories.length, 3);
  for (const story of civic.stories) {
    assert.equal(story.summary.includes('—'), false);
    for (const link of story.links) assert.match(link.url, /^https:\/\//);
  }
});

test('user-facing source has no em dashes', () => {
  const files = [...walk(join(root, 'src')), join(root, 'README.md')];
  const offenders = [];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    if (text.includes('—')) offenders.push(file);
  }
  assert.deepEqual(offenders, []);
});

test('every curated place has a sourced visit, a support action and a served stop', () => {
  const load = name => JSON.parse(readFileSync(join(root, 'src/data', name), 'utf8'));
  const access = load('place-access.json');
  const stops = load('ridekc-stops.json');
  const ids = Object.keys(access).sort();
  for (const id of ids) assert.ok(locations.some(place => place.id === id), id);
  assert.deepEqual(Object.keys(stops).sort(), ids);
  for (const id of ids) {
    const visit = access[id];
    assert.ok(visit.action && visit.cost && visit.checked);
    for (const source of [visit.supportUrl, visit.costSource]) assert.equal(new URL(source).protocol, 'https:');
    if (visit.access) assert.equal(new URL(visit.accessSource).protocol, 'https:');
    const stop = stops[id];
    assert.ok(stop.routes.length && stop.stopId && stop.stop);
    assert.ok(stop.walkMiles >= 0 && inKansasCity(stop.lat, stop.lon));
  }
  const { neighborhoods, districts } = load('kc-boundaries.json');
  assert.equal(new Set(neighborhoods.map(a => a.name)).size, neighborhoods.length);
  assert.deepEqual(districts.map(d => d.name).sort(), ['1', '2', '3', '4', '5', '6']);
  for (const area of [...neighborhoods, ...districts]) {
    assert.ok(area.name && area.polygons.length && area.center.length === 2);
    for (const polygon of area.polygons) for (const ring of polygon) {
      assert.deepEqual(ring[0], ring.at(-1));
    }
  }
});

test('Saturday comparisons include feasible return service and stop-to-stop walking', () => {
  const snapshot = JSON.parse(readFileSync(join(root, 'src/data/saturday-trips.json'), 'utf8'));
  const seconds = time => time.split(':').map(Number).reduce((total, value) => total * 60 + value, 0);
  assert.equal(new Date(snapshot.serviceDate + 'T12:00:00Z').getUTCDay(), 6);
  assert.equal(snapshot.trips.length, 2);
  for (const trip of snapshot.trips) {
    for (const leg of [trip.outbound, trip.return]) {
      assert.ok(snapshot.stops[leg.board] && snapshot.stops[leg.off]);
      assert.ok(seconds(leg.depart) < seconds(leg.arrive));
    }
    assert.ok(seconds(trip.outbound.arrive) + trip.walks.toMuseum.seconds < 14 * 3600);
    assert.ok(14 * 3600 + trip.walks.toReturnStop.seconds < seconds(trip.return.depart));
    assert.equal(trip.walks.toStart.meters > 0, trip.outbound.board !== trip.return.off);
    assert.equal(trip.admissionCents, 0);
  }
  assert.deepEqual(snapshot.trips.map(trip => 2000 - 2 * trip.fareEachWayCents - trip.admissionCents), [2000, 1600]);
});

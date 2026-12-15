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

test('user-facing source has no em dashes', () => {
  const files = [...walk(join(root, 'src')), join(root, 'README.md')];
  const offenders = [];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    if (text.includes('—')) offenders.push(file);
  }
  assert.deepEqual(offenders, []);
});

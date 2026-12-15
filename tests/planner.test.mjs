import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const { outputText } = ts.transpileModule(
  readFileSync(
    new URL('../src/lib/planner/search.ts', import.meta.url),
    'utf8',
  ),
  {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  },
);
const { findVisits } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputText).toString('base64')
);
const pair = [
  [100, 120],
  [100, 120],
];
const origin = { A: pair },
  venues = { museum: { title: 'Museum', price: 500, links: { B: pair } } };
const ride = (route, a, b, depart) => [
  'trip',
  route,
  'Terminal',
  [
    [a, depart, depart, 0, 0],
    [b, depart + 600, depart + 600, 0, 0],
  ],
];
const out = ride('47', 'A', 'B', 41400),
  back = ride('47', 'B', 'A', 48600);
test('budget and walking include both rides and admission at exact thresholds', () => {
  assert.equal(findVisits(origin, venues, [out, back], 900, 400)[0].fare, 400);
  assert.deepEqual(findVisits(origin, venues, [out, back], 899, 400), []);
  assert.deepEqual(findVisits(origin, venues, [out, back], 900, 399), []);
});
test('requires a return ride after the full visit and home by five', () => {
  for (const runs of [
    [out],
    [out, ride('47', 'B', 'A', 46799)],
    [out, ride('47', 'B', 'A', 61199)],
  ])
    assert.deepEqual(findVisits(origin, venues, runs, 900, 400), []);
});
test('walking-only and fare-free streetcar trips fit a zero transit budget', () => {
  assert.equal(
    findVisits({ museum: pair }, venues, [], 500, 200)[0].back.rides.length,
    0,
  );
  assert.equal(
    findVisits(
      origin,
      venues,
      [ride('STCR', 'A', 'B', 41400), ride('STCR', 'B', 'A', 48600)],
      500,
      400,
    )[0].fare,
    0,
  );
});

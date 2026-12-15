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
const { planVisits } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputText).toString('base64')
);
const findVisits = (...args) => planVisits(...args).matches;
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

test('all displayed walks fit between the displayed stop and venue times', () => {
  const links = [
    [100, 311],
    [100, 85],
  ];
  const museum = { museum: { ...venues.museum, links: { B: links } } };
  const runs = [ride('47', 'A', 'B', 41440), ride('47', 'B', 'A', 47200)];
  const [match] = findVisits({ A: links }, museum, runs, 900, 400);
  for (const leg of [match.out, match.back]) {
    const [ride] = leg.rides;
    assert.equal(ride.board - leg.start, 6 * 60);
    assert.equal(leg.end - ride.exit, 2 * 60);
    assert.ok(
      [leg.start, ride.board, ride.exit, leg.end].every((t) => t % 60 === 0),
    );
  }
  assert.equal(match.back.start, 13 * 3600);
  // Leaving before the visit ends would be necessary for this earlier bus.
  assert.deepEqual(
    findVisits(
      { A: links },
      museum,
      [runs[0], ride('47', 'B', 'A', 47130)],
      900,
      400,
    ),
    [],
  );
  const [walk] = findVisits({ museum: links }, museum, [], 500, 200);
  assert.equal(walk.out.end - walk.out.start, 360);
  assert.equal(walk.back.end - walk.back.start, 120);
});

test('no-match advice uses an achievable round trip and isolates the limiting inputs', () => {
  const check = (budget, meters) =>
    planVisits(origin, venues, [out, back], budget, meters).alternatives;
  const target = { title: 'Museum', cents: 900, meters: 400 };
  assert.deepEqual(check(899, 400).budgetOnly, target);
  assert.deepEqual(check(900, 399).walkOnly, target);
  assert.deepEqual(check(899, 399).both, target);
  assert.deepEqual(check(900, 400), {});
  assert.ok(
    Object.values(
      planVisits(origin, venues, [out], 900, 400).alternatives,
    ).every((v) => v === undefined),
  );
});

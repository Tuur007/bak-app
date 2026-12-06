import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanFlour, flourChoices, MAX_FLOUR_LENGTH } from '../src/domain/flour.ts';
import { feedSummary } from '../src/domain/location.ts';
import type { Feed } from '../src/domain/types.ts';

const feed = (id: string, fedAt: string, flour?: string, deletedAt?: string): Feed => ({ id, fedAt, ratio: '1:5:5', updatedAt: fedAt, ...(flour ? { flour } : {}), ...(deletedAt ? { deletedAt } : {}) });

test('cleanFlour: spaties weg, inkorten, leeg wordt niets', () => {
  assert.equal(cleanFlour('  rogge   T130 '), 'rogge T130');
  assert.equal(cleanFlour('   '), undefined);
  assert.equal(cleanFlour(undefined), undefined);
  assert.equal(cleanFlour('x'.repeat(200))?.length, MAX_FLOUR_LENGTH);
});

test('flourChoices: eigen recente soorten eerst, zonder dubbels, gewiste voedingen tellen niet', () => {
  const feeds = [
    feed('a', '2026-12-01T08:00:00Z', 'Roggemeel'),
    feed('b', '2026-12-03T08:00:00Z', 'Mijn molenaar T80'),
    feed('c', '2026-12-04T08:00:00Z', 'roggemeel'),
    feed('d', '2026-12-05T08:00:00Z', 'Gewist meel', '2026-12-05T09:00:00Z'),
  ];
  const c = flourChoices(feeds);
  assert.deepEqual(c.slice(0, 2), ['roggemeel', 'Mijn molenaar T80']);
  assert.ok(!c.includes('Gewist meel'));
  assert.equal(c.filter((x) => x.toLowerCase() === 'roggemeel').length, 1);
  assert.ok(c.includes('Tarwebloem'));
  assert.deepEqual(flourChoices([]).length, 4);
});

test('feedSummary noemt het meel enkel als het er is', () => {
  assert.match(feedSummary({ ...feed('x', '2026-12-01T08:00:00Z', 'Speltmeel') }), /1:5:5 · Speltmeel/);
  assert.doesNotMatch(feedSummary(feed('y', '2026-12-01T08:00:00Z')), /meel/);
});

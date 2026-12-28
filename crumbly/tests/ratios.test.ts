import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeRatios, factorForDoughWeight, feedAmounts, formatPct, normalizeFeedRatio, recipeSanityWarnings, parseFeedRatio, roundGrams, scaleFormula } from '../src/domain/ratios.ts';

const close = (a: number, b: number, eps = 0.05) => assert.ok(Math.abs(a - b) < eps, `${a} ~ ${b}`);

test('hydratatie telt het water uit de starter mee, alles op totaal meel', () => {
  const r = computeRatios({ flourG: 500, waterG: 350, starterG: 100, starterHydration: 100, saltG: 10 });
  close(r.totalFlour, 550);
  close(r.totalWater, 400);
  close(r.hydration, 72.73);
  close(r.starterPct, 18.18);
  close(r.saltPct, 1.82);
  assert.equal(r.doughWeight, 960);
});

test('starter met 50% hydratatie', () => {
  const r = computeRatios({ flourG: 400, waterG: 300, starterG: 90, starterHydration: 50, saltG: 9 });
  close(r.totalFlour, 460);
  close(r.totalWater, 330);
});

test('lege of foute invoer geeft nullen, geen NaN', () => {
  const r = computeRatios({ flourG: 0, waterG: NaN, starterG: -5, starterHydration: 100, saltG: 0 });
  assert.equal(r.hydration, 0);
  assert.equal(r.doughWeight, 0);
});

test('schalen en afronden', () => {
  assert.equal(roundGrams(10.3), 10.5);
  assert.equal(roundGrams(123.4), 123);
  const f = scaleFormula({ flourG: 500, waterG: 350, starterG: 100, starterHydration: 100, saltG: 10 }, 2);
  assert.deepEqual([f.flourG, f.waterG, f.starterG, f.saltG], [1000, 700, 200, 20]);
  close(factorForDoughWeight({ flourG: 500, waterG: 350, starterG: 100, starterHydration: 100, saltG: 10 }, 1920), 2);
});

test('procent tonen met komma', () => {
  assert.equal(formatPct(72.727), '72,7%');
  assert.equal(formatPct(NaN), '-');
});

test('voedingsverhouding', () => {
  assert.deepEqual(parseFeedRatio('1:5:5'), [1, 5, 5]);
  assert.equal(parseFeedRatio('1:5'), null);
  assert.deepEqual(feedAmounts('1:5:5', 20), { flour: 100, water: 100 });
});

test('een getypte verhouding wordt netjes of geweigerd', () => {
  assert.equal(normalizeFeedRatio('1 : 2 : 2'), '1:2:2');
  assert.equal(normalizeFeedRatio('1.5:3:3'), '1,5:3:3');
  assert.equal(normalizeFeedRatio('1:100:100'), '1:100:100');
  assert.equal(normalizeFeedRatio('1:55'), null);
  assert.equal(normalizeFeedRatio('1:'), null);
  assert.equal(normalizeFeedRatio('0:5:5'), null);
  assert.equal(normalizeFeedRatio('1:500:500'), null);
  assert.equal(normalizeFeedRatio('99999:1:1'), null);
});

test('het bakboek: 10 g starter met 1:10:10 is 100 g meel en 100 g water, en 1:2:2 met 40 g is 80 en 80', () => {
  assert.deepEqual(feedAmounts('1:10:10', 10), { flour: 100, water: 100 });
  assert.deepEqual(feedAmounts('1:2:2', 40), { flour: 80, water: 80 });
});

test('onwaarschijnlijke recepten krijgen een vraag, gewone niet', () => {
  assert.deepEqual(recipeSanityWarnings(computeRatios({ flourG: 500, waterG: 350, starterG: 100, starterHydration: 100, saltG: 10 })), []);
  assert.equal(recipeSanityWarnings(computeRatios({ flourG: 0, waterG: 800, starterG: 0, starterHydration: 100, saltG: 1000 })).length, 1, 'zonder meel enkel die ene melding');
  assert.ok(recipeSanityWarnings(computeRatios({ flourG: 100, waterG: 800, starterG: 0, starterHydration: 100, saltG: 2 })).some((w) => /hydratatie/.test(w)));
  assert.ok(recipeSanityWarnings(computeRatios({ flourG: 500, waterG: 350, starterG: 100, starterHydration: 100, saltG: 100 })).some((w) => /zout/.test(w)));
});

test('eigen verhouding: zoals je ze op een telefoon typt', () => {
  for (const [typed, want] of [['1 3 3', '1:3:3'], ['1/3/3', '1:3:3'], ['1-3-3', '1:3:3'], ['1.3.3', '1:3:3'], ['1,3,3', '1:3:3'], [' 1 : 3 : 3 ', '1:3:3'], ['1;3;3', '1:3:3'], ['1x3x3', '1:3:3'], ['1,5 3 3', '1,5:3:3'], ['1,5:3:3', '1,5:3:3'], ['2 10 10', '2:10:10']]) {
    assert.equal(normalizeFeedRatio(typed), want, typed);
  }
  for (const typed of ['', '1', '133', '1 3', '1:3:', '1 3 3 3', '-1 3 3', '1:-3:3', '0 3 3', '1 3 999', 'een twee drie']) assert.equal(normalizeFeedRatio(typed), null, typed);
});

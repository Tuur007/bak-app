import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillAmounts, needsPanBread, PAN_BREAD_ID, panBreadProcess, panBreadRecipe } from '../src/domain/catalog.ts';
import { batardProcess, defaultSettings } from '../src/domain/defaults.ts';
import { bakeProcess } from '../src/domain/location.ts';
import { choiceSentence, handsOnCount, lastBakedRecipeId } from '../src/domain/recipeChoice.ts';
import { recipeRatios, recipeSanityWarnings } from '../src/domain/ratios.ts';
import { homeConflicts, nightMisses, planBackward, suggestEnd } from '../src/domain/schedule.ts';
import { adjustForTemperature } from '../src/domain/temperature.ts';
import type { Bake, Starter } from '../src/domain/types.ts';

const windows = defaultSettings().homeWindows;
const saturday = new Date(2026, 11, 26, 9, 0);

test('pannenbrood: hoeveelheden en verhoudingen', () => {
  const r = panBreadRecipe();
  assert.deepEqual([r.flours[0].grams, r.waterG, r.starterG, r.saltG], [500, 375, 60, 11]);
  const q = recipeRatios(r);
  assert.equal(Math.round(q.hydration), 76);
  assert.deepEqual(recipeSanityWarnings(q), []);
});

test('het nachtje valt nachts, elke dag van de week en elk uur waarop je plant', () => {
  const p = panBreadProcess();
  for (const w of [windows, []]) {
    for (let h = 0; h < 7 * 24; h += 5) {
      const now = new Date(saturday.getTime() + h * 3600_000);
      const steps = planBackward(p, suggestEnd(p, w, now));
      assert.equal(nightMisses(steps).length, 0, now.toString());
      assert.equal(homeConflicts(steps, w).length, 0, now.toString());
      assert.ok(new Date(steps[0].startAt).getTime() >= now.getTime());
    }
  }
});

test('met een korte weekdagochtend stelt de planner een weekendochtend voor', () => {
  const p = panBreadProcess();
  const day = suggestEnd(p, windows, new Date(2026, 11, 28, 5, 0)).getDay();
  assert.ok(day === 0 || day === 6);
});

test('ook als niets bij de thuis-momenten past, blijft het nachtje een nacht', () => {
  const p = panBreadProcess();
  const steps = planBackward(p, suggestEnd(p, [{ day: 1, from: '12:00', to: '13:00' }], saturday));
  assert.equal(nightMisses(steps).length, 0);
});

test('koude en warme keuken: enkel het nachtje verandert en blijft een nacht', () => {
  for (const [t, longer] of [[17, true], [26, false]] as const) {
    const a = adjustForTemperature(panBreadProcess(), 21, t);
    assert.deepEqual(a.changes.map((c) => c.name), ['Een nachtje rijzen']);
    assert.equal(a.changes[0].to > 600, longer);
    assert.equal(nightMisses(planBackward(a.process, suggestEnd(a.process, windows, saturday))).length, 0);
  }
});

test('een nacht die overdag valt wordt gemeld; een recept zonder nachtje nooit', () => {
  assert.equal(nightMisses(planBackward(panBreadProcess(), new Date(2026, 11, 28, 20, 30))).length, 1);
  assert.equal(nightMisses(planBackward(batardProcess(), new Date(2026, 11, 28, 20, 30))).length, 0);
});

test('starter in de koelkast: meteen voeden, geen 2 uur opwarmen; de bâtard blijft zoals hij was', () => {
  const jean = { name: 'Jean', location: 'koelkast' } as Starter;
  const p = bakeProcess(panBreadProcess(), jean);
  assert.deepEqual(p.slice(0, 2).map((s) => [s.starterAction, s.minutes]), [['uit-koelkast', 5], ['voeden', 660]]);
  assert.equal(bakeProcess(batardProcess(), jean)[0].minutes, 120);
  const fresh = bakeProcess(panBreadProcess(), jean, 2);
  assert.equal(fresh.length, 6 + 1 + panBreadProcess().length);
  assert.ok(!fresh.some((s) => s.id === 'bewaar-volgende-week'));
});

test('kiezen: zin per recept, aantal keer werk en het laatst gebakken recept', () => {
  assert.match(choiceSentence(panBreadProcess()), /nachtje/);
  assert.match(choiceSentence(batardProcess()), /koelkast/);
  assert.equal(handsOnCount(panBreadProcess()), 8);
  const bake = (recipeId: string, endAt: string, status: Bake['status']) => ({ recipeId, endAt, status }) as Bake;
  const bakes = [bake('a', '2026-12-01T10:00:00Z', 'klaar'), bake('b', '2026-12-08T10:00:00Z', 'klaar'), bake('a', '2026-12-20T10:00:00Z', 'gepland'), bake('weg', '2026-12-22T10:00:00Z', 'klaar')];
  assert.equal(lastBakedRecipeId(bakes, [{ id: 'a' }, { id: 'b' }]), 'b');
  assert.equal(lastBakedRecipeId([], [{ id: 'a' }]), undefined);
});

test('grammen in de staptekst volgen het recept, ook na verdubbelen', () => {
  const r = panBreadRecipe();
  const text = (x: typeof r): string => fillAmounts(x.process, x).flatMap((s) => s.parts ?? []).join(' ');
  assert.match(text(r), /375 g water.*60 g starter.*11 g zout.*500 g bloem/);
  const twice = { ...r, flours: [{ ...r.flours[0], grams: 1000 }], waterG: 750, starterG: 120, saltG: 22 };
  assert.match(text(twice), /750 g water.*120 g starter.*22 g zout.*1000 g bloem/);
  assert.doesNotMatch(text(twice), /[{}]/);
});

test('het aanbod verdwijnt zodra het recept er staat', () => {
  assert.equal(needsPanBread([{ id: 'x' }]), true);
  assert.equal(needsPanBread([{ id: PAN_BREAD_ID }]), false);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillAmounts, needsPanBread, PAN_BREAD_ID, panBreadProcess, panBreadRecipe } from '../src/domain/catalog.ts';
import { batardProcess, defaultSettings } from '../src/domain/defaults.ts';
import { bakeProcess } from '../src/domain/location.ts';
import { choiceSentence, handsOnCount, lastBakedRecipeId } from '../src/domain/recipeChoice.ts';
import { recipeRatios, recipeSanityWarnings } from '../src/domain/ratios.ts';
import { isRefreshStep, homeConflicts, nightMisses, planBackward, suggestEnd } from '../src/domain/schedule.ts';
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

const minuteOfDay = (iso: string): number => new Date(iso).getHours() * 60 + new Date(iso).getMinutes();

test("voorstel in elke keuken van 10 tot 32 graden: 's morgens voeden, 's avonds mengen, nooit na middernacht aan de slag", () => {
  for (const w of [windows, [], [{ day: 1, from: '12:00', to: '13:00' }]]) {
    for (let temp = 10; temp <= 32; temp++) {
      const p = adjustForTemperature(panBreadProcess(), 23, temp).process;
      for (let h = 0; h < 7 * 24; h += 23) {
        const now = new Date(saturday.getTime() + h * 3600_000);
        const steps = planBackward(p, suggestEnd(p, w, now));
        const at = (name: RegExp): number => minuteOfDay(steps.find((s) => name.test(s.name))!.startAt);
        const label = `${temp} graden, ${now.toString()}: mengen ${at(/mengen/)}`;
        assert.ok(at(/voeden/) >= 5 * 60 && at(/voeden/) <= 13 * 60, label);
        assert.ok(at(/mengen/) >= 16 * 60, label);
        for (const s of steps) if (s.kind === 'hand') assert.ok(minuteOfDay(s.startAt) >= 5 * 60, `${label} ${s.name}`);
      }
    }
  }
});

test('gewone keuken: het deeg meng je ten laatste om 21 uur', () => {
  const steps = planBackward(panBreadProcess(), suggestEnd(panBreadProcess(), windows, new Date(2026, 11, 30, 9, 0)));
  assert.ok(minuteOfDay(steps[1].startAt) <= 21 * 60);
});

test('opfrissen: de eerste dag waarop je thuis bent voor het bakken zelf, ook al valt het opfrissen op werkdagen', () => {
  const friday = new Date(2026, 11, 25, 16, 0);
  for (const days of [2, 3]) {
    const p = bakeProcess(panBreadProcess(), { name: 'Jean', location: 'koelkast' } as Starter, days);
    const end = suggestEnd(p, windows, friday);
    assert.equal(end.toDateString(), new Date(2027, 0, 3).toDateString(), `${days} dagen`);
    assert.ok(homeConflicts(planBackward(p, end), windows).every(isRefreshStep));
  }
});

test('koude keuken: het nachtje blijft een nacht en de app zegt dat het te kort kan zijn', () => {
  const a = adjustForTemperature(panBreadProcess(), 23, 14);
  assert.equal(a.changes[0].to, 14 * 60);
  assert.equal(a.nightTooShort, true);
  assert.equal(adjustForTemperature(panBreadProcess(), 23, 20).nightTooShort, undefined);
});

test('wisselen van recept houdt de dag die je koos zo goed mogelijk', () => {
  const chosen = new Date(2027, 0, 10, 15, 0); // een zondag: past bij de standaard thuis-momenten
  const end = suggestEnd(panBreadProcess(), windows, saturday, chosen);
  assert.equal(end.toDateString(), chosen.toDateString());
});

test('koude en warme keuken: enkel het nachtje verandert en blijft een nacht', () => {
  for (const [t, longer] of [[17, true], [26, false]] as const) {
    const a = adjustForTemperature(panBreadProcess(), 23, t);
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
  assert.equal(fresh.length, 6 + 1 + panBreadProcess().length + 1);
  assert.ok(!fresh.some((s) => s.id === 'bewaar-volgende-week'));
  // Jean gaat na het mengen altijd terug de koelkast in.
  for (const x of [p, fresh]) {
    const back = x.findIndex((s) => s.id === 'koelkast-terug');
    assert.equal(x[back].starterAction, 'in-koelkast');
    assert.equal(x[back - 1].name, 'Deeg mengen');
  }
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
  for (const g of [20, 60, 120, 300]) {
    const made = Number(/geeft (\d+) g/.exec(text({ ...r, starterG: g }))![1]);
    assert.ok(made >= g + 10, `${made} g is genoeg voor ${g} g`);
  }
  // In het bewaarde recept staat gewone tekst: ook een oudere versie van de app toont nooit accolades.
  assert.doesNotMatch(r.process.flatMap((s) => s.parts ?? []).join(' '), /[{}]/);
});

test('het aanbod verdwijnt zodra het recept er staat', () => {
  assert.equal(needsPanBread([{ id: 'x' }]), true);
  assert.equal(needsPanBread([{ id: PAN_BREAD_ID }]), false);
});

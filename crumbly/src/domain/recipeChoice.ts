// Kiezen welk recept je volgt: wat een recept in één zin anders maakt, hoe vaak je aan de slag moet, en welk recept
// klaarstaat. Afgeleid uit de stappen, zodat het ook voor eigen recepten klopt. Getest in tests/catalog.test.ts.

import { fmtDuration } from './dates';
import type { Bake, ProcessStep, Recipe } from './types';

const LONG_REST = 6 * 60;

export function choiceSentence(process: ProcessStep[]): string {
  if (process.some((s) => s.overnight)) return `${process[0]?.starterAction === 'voeden' ? "'s Morgens voeden, 's avonds" : "'s Avonds"} deeg maken, een nachtje rijzen, 's ochtends bakken.`;
  const dough = process.filter((s) => !s.starterAction);
  const cold = dough.find((s) => /koelkast/i.test(s.name) && s.minutes >= LONG_REST);
  if (cold) return `Het deeg gaat ${fmtDuration(cold.minutes)} in de koelkast.`;
  const total = dough.reduce((a, s) => a + s.minutes, 0);
  return total <= 14 * 60 ? 'Van deeg tot brood op één dag.' : 'Van deeg tot brood duurt langer dan een dag.';
}

/** Hoeveel keer je iets moet doen. */
export function handsOnCount(process: ProcessStep[]): number {
  return process.filter((s) => s.kind === 'hand').length;
}

/** Het recept van je laatste brood, als dat recept er nog is. */
export function lastBakedRecipeId(bakes: Bake[], recipes: Pick<Recipe, 'id'>[]): string | undefined {
  const known = new Set(recipes.map((r) => r.id));
  return bakes
    .filter((b) => !b.deletedAt && b.status === 'klaar' && known.has(b.recipeId))
    .sort((a, b) => Date.parse(b.endAt) - Date.parse(a.endAt))[0]?.recipeId;
}

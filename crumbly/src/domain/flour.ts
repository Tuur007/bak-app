// Welk meel bij een voeding: een korte, vrije tekst. Een lijstje met gangbare soorten, aangevuld met wat je zelf eerder gebruikte.
import type { Feed } from './types';

export const FLOUR_CHOICES = ['Tarwebloem', 'Volkorenmeel', 'Roggemeel', 'Speltmeel'] as const;
export const MAX_FLOUR_LENGTH = 60;

/** Spaties opruimen en inkorten; leeg wordt `undefined`. */
export function cleanFlour(text: string | undefined): string | undefined {
  const t = (text ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_FLOUR_LENGTH);
  return t === '' ? undefined : t;
}

/** Keuzes voor een voeding: eerst het meel dat de starter gewoonlijk krijgt, dan wat je het laatst gebruikte (hoogstens 4), dan de gangbare soorten die er nog niet bij staan. */
export function flourChoices(feeds: Feed[], preferred?: string): string[] {
  const used: string[] = [];
  const pref = cleanFlour(preferred);
  if (pref) used.push(pref);
  for (const f of [...feeds].filter((x) => !x.deletedAt && x.flour).sort((a, b) => b.fedAt.localeCompare(a.fedAt))) {
    const name = cleanFlour(f.flour);
    if (name && !used.some((u) => u.toLowerCase() === name.toLowerCase())) used.push(name);
    if (used.length >= 4 + (pref ? 1 : 0)) break;
  }
  const rest = FLOUR_CHOICES.filter((c) => !used.some((u) => u.toLowerCase() === c.toLowerCase()));
  return [...used, ...rest];
}

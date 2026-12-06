// Gegevens uit de cloud samenvoegen met wat op het toestel staat. Per item wint de
// laatste wijziging (updatedAt). Puur, zodat het getest kan worden (tests/merge.test.ts).

import type { AwayPeriod, Bake, Feed, Recipe, Settings, Starter } from '../domain/types';

export type Kind = 'starter' | 'feed' | 'recipe' | 'bake' | 'away' | 'settings' | 'starter_extra' | 'feed_extra';

export interface RemoteItem {
  id: string;
  kind: Kind;
  data: unknown;
  updated_at: string;
}

export interface MergeTarget {
  seeded: boolean;
  starter: Starter | null;
  feeds: Feed[];
  /** Extra starters en hun voedingen (zie domain/extras.ts). */
  extras?: Starter[];
  extraFeeds?: Feed[];
  recipes: Recipe[];
  bakes: Bake[];
  away: AwayPeriod[];
  settings: Settings;
}

type Stamped = { id: string; updatedAt: string };

const hasTime = (d: unknown): d is { updatedAt: string } =>
  !!d && typeof d === 'object' && typeof (d as { updatedAt?: unknown }).updatedAt === 'string';

const isStamped = (d: unknown): d is Stamped => hasTime(d) && typeof (d as { id?: unknown }).id === 'string';

/** Is `remote` nieuwer dan `local`? Gelijk = lokaal houden. */
export const remoteWins = (local: { updatedAt: string } | null | undefined, remote: { updatedAt: string }): boolean =>
  !local || remote.updatedAt > local.updatedAt;

/** Past de items toe op `s` (mag een immer-draft zijn). Geeft terug hoeveel er veranderden. */
export function mergeRemote(s: MergeTarget, items: RemoteItem[]): number {
  let changed = 0;
  const upsert = <T extends Stamped>(list: T[], d: Stamped): void => {
    const i = list.findIndex((x) => x.id === d.id);
    if (i < 0) { list.push(d as T); changed++; }
    else if (remoteWins(list[i], d)) { list[i] = d as T; changed++; }
  };
  for (const it of items) {
    const d = it.data;
    // De instellingen hebben geen eigen id in hun gegevens (de rij heeft er wel een): enkel de tijd telt.
    if (it.kind === 'settings') {
      if (hasTime(d) && remoteWins(s.settings, d)) { s.settings = d as unknown as Settings; changed++; }
      continue;
    }
    if (!isStamped(d)) continue;
    switch (it.kind) {
      case 'starter':
        if (remoteWins(s.starter, d)) { s.starter = d as unknown as Starter; changed++; }
        s.seeded = true;
        break;
      case 'feed': upsert(s.feeds, d); break;
      case 'starter_extra': upsert((s.extras ??= []), d); break;
      case 'feed_extra': upsert((s.extraFeeds ??= []), d); break;
      case 'recipe': upsert(s.recipes, d); break;
      case 'bake': upsert(s.bakes, d); break;
      case 'away': upsert(s.away, d); break;
    }
  }
  return changed;
}


/**
 * Gegevens uit een back-up krijgen een nieuwe wijzigingstijd. Anders winnen de nieuwere gegevens in de cloud ("laatste
 * wijziging wint") en wordt het terugzetten bij de volgende synchronisatie stilletjes teruggedraaid. Wat verwijderd was
 * in de back-up blijft verwijderd (deletedAt blijft staan). Items die na de back-up zijn bijgekomen en er niet in
 * staan, blijven bestaan: terugzetten overschrijft wat in de back-up staat, het wist niets extra.
 */
export function stampForRestore<T extends { starter: { updatedAt: string } | null; feeds: { updatedAt: string }[]; extras?: { updatedAt: string }[]; extraFeeds?: { updatedAt: string }[]; recipes: { updatedAt: string }[]; bakes: { updatedAt: string }[]; away: { updatedAt: string }[]; settings: { updatedAt: string } }>(data: T, nowIso: string): T {
  const stamp = <U extends { updatedAt: string }>(x: U): U => ({ ...x, updatedAt: nowIso });
  return {
    ...data,
    starter: data.starter ? stamp(data.starter) : null,
    feeds: data.feeds.map(stamp),
    ...(data.extras ? { extras: data.extras.map(stamp) } : {}),
    ...(data.extraFeeds ? { extraFeeds: data.extraFeeds.map(stamp) } : {}),
    recipes: data.recipes.map(stamp),
    bakes: data.bakes.map(stamp),
    away: data.away.map(stamp),
    settings: stamp(data.settings),
  };
}

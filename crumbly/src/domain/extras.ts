// Meerdere starters in één account. De eerste starter (`store.starter`) blijft zoals hij was; elke extra starter is een eigen
// item (kind 'starter_extra') met eigen voedingen (kind 'feed_extra', met `starterId`). Zo negeert een oudere versie van
// de app ze gewoon en haalt hij ze nooit door elkaar met de eerste starter. Getest in tests/extras.test.ts.

import { addDays, toDayString } from './dates';
import { cleanFlour } from './flour';
import { newId } from './ids';
import type { Feed, Starter } from './types';

/** Maximum aantal extra starters: een rem op een per ongeluk herhaald tikken, geen technische grens. */
export const MAX_EXTRA_STARTERS = 8;

/** Een nieuwe starter, gemaakt van een beetje van `parent` (bakboek blz. 44: 10 g, meel en water). */
export function newExtraStarter(parent: Starter, name: string, now: Date = new Date(), fresh = false): Starter {
  const clean = name.trim() === '' ? `${parent.name} 2` : name.trim();
  const day = toDayString(now);
  return {
    id: newId(),
    name: clean,
    startedOn: day,
    defaultRatio: parent.defaultRatio,
    feedIntervalHours: parent.feedIntervalHours,
    thresholdHours: parent.thresholdHours,
    streakNeeded: parent.streakNeeded,
    // Komt hij van een starter die al sterk was, dan is hij het ook (de gebruiker kan het uitzetten).
    ...(parent.alreadyStrong && !fresh ? { alreadyStrong: true } : {}),
    location: 'kamer',
    // Een echt nieuwe starter (enkel bloem en water) is van niemand gesplitst.
    ...(fresh ? {} : { parentId: parent.id, splitFrom: parent.name, splitOn: day }),
    updatedAt: now.toISOString(),
  };
}

/** Hoe oud een gesplitste starter ongeveer is: de keuzes bij "Ik hou een gesplitste starter bij" (dagen). */
export const SPLIT_AGES: { label: string; days: number }[] = [
  { label: 'Een paar dagen', days: 3 },
  { label: 'Ongeveer een week', days: 7 },
  { label: 'Ongeveer een maand', days: 30 },
  { label: 'Ongeveer 3 maanden', days: 90 },
  { label: 'Ongeveer een jaar', days: 365 },
  { label: 'Meer dan 2 jaar', days: 730 },
];

export interface SplitInput {
  name: string;
  /** Waarvan en van wie: vrije tekst ("Jean", "de starter van Sofie"). */
  from: string;
  /** Hoe oud de starter ongeveer is, in dagen (de leeftijd blijft tellen vanaf de oorspronkelijke start). */
  ageDays: number;
  /** Hoe hij gevoed wordt: verhouding en meel. */
  ratio: string;
  flour?: string;
  /** Het id van een eigen starter waarvan hij gesplitst is, als dat zo is. */
  parentId?: string;
}

/**
 * Een gesplitste starter: een aparte starter met een eigen logboek die niet op dag 0 begint. De leeftijd volgt uit wat je
 * vertelde, de herkomst staat erbij (`splitFrom`, vandaag `splitOn`) en hoe hij gevoed wordt wordt zijn standaard.
 * Hij telt niet meteen als "al sterk": zijn eigen metingen bepalen wanneer hij klaar is.
 */
export function newSplitStarter(base: Starter, input: SplitInput, now: Date = new Date()): Starter {
  const name = input.name.trim() === '' ? `${input.from.trim() || base.name} 2` : input.name.trim();
  const flour = cleanFlour(input.flour);
  return {
    id: newId(),
    name,
    startedOn: toDayString(addDays(now, -Math.max(0, Math.round(input.ageDays)))),
    defaultRatio: input.ratio,
    feedIntervalHours: base.feedIntervalHours,
    thresholdHours: base.thresholdHours,
    streakNeeded: base.streakNeeded,
    location: 'kamer',
    ...(flour ? { defaultFlour: flour } : {}),
    ...(input.from.trim() ? { splitFrom: input.from.trim().slice(0, 60), splitOn: toDayString(now) } : {}),
    ...(input.parentId ? { parentId: input.parentId } : {}),
    updatedAt: now.toISOString(),
  };
}

/** De levende extra starters, oudste eerst. */
export function liveExtras(extras: Starter[]): Starter[] {
  return extras.filter((x) => !x.deletedAt).sort((a, b) => a.startedOn.localeCompare(b.startedOn) || a.id.localeCompare(b.id));
}

/** De voedingen van één extra starter. */
export function feedsOfExtra(extraFeeds: Feed[], starterId: string): Feed[] {
  return extraFeeds.filter((f) => f.starterId === starterId);
}

// Meerdere starters in één account. De eerste starter (`store.starter`) blijft zoals hij was; elke extra starter is een eigen
// item (kind 'starter_extra') met eigen voedingen (kind 'feed_extra', met `starterId`). Zo negeert een oudere versie van
// de app ze gewoon en haalt hij ze nooit door elkaar met de eerste starter. Getest in tests/extras.test.ts.

import { toDayString } from './dates';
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

/** De levende extra starters, oudste eerst. */
export function liveExtras(extras: Starter[]): Starter[] {
  return extras.filter((x) => !x.deletedAt).sort((a, b) => a.startedOn.localeCompare(b.startedOn) || a.id.localeCompare(b.id));
}

/** De voedingen van één extra starter. */
export function feedsOfExtra(extraFeeds: Feed[], starterId: string): Feed[] {
  return extraFeeds.filter((f) => f.starterId === starterId);
}

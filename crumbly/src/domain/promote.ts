// De eerste starter verwijderen en verder gaan met een extra starter. De eerste starter heeft een vaste rij (kind 'starter')
// en eigen voedingen (kind 'feed'); een extra starter staat onder andere soorten. "Verder met Rosa" zet Rosa dus op de plaats
// van de eerste. Puur, getest in tests/promote.test.ts.
//
// Twee toestellen van één gezin mogen dit elk apart doen, of net nog een voeding noteren: daarom zijn alle nieuwe id's
// afgeleid van de oude (`siblingId`), en neemt `adoptLateFeeds` een voeding die te laat binnenkomt alsnog mee.
// Er wordt niets gewist: de oude starter blijft als verwijderde extra starter staan, met zijn voedingen eraan gekoppeld.

import type { Bake, Feed, Starter } from './types';

export interface StarterData {
  starter: Starter | null;
  feeds: Feed[];
  extras: Starter[];
  extraFeeds: Feed[];
  bakes: Bake[];
}

/** Sleutel zoals in `dirty`: soort en id. */
type Touched = string;

/** Een tweede id dat altijd hetzelfde is voor hetzelfde id (het eerste teken verschilt). */
export function siblingId(id: string): string {
  return (((parseInt(id[0], 16) || 0) ^ 8).toString(16)) + id.slice(1);
}

/** Zet de voedingen van extra starters die de eerste geworden zijn bij de eerste starter. Geeft terug wat er veranderde. */
export function adoptLateFeeds(s: StarterData, nowIso: string): Touched[] {
  const moved = new Set(s.extras.filter((x) => x.becameFirst).map((x) => x.id));
  const touched: Touched[] = [];
  if (moved.size === 0) return touched;
  for (const f of s.extraFeeds) {
    if (f.deletedAt || !f.starterId || !moved.has(f.starterId)) continue;
    const { starterId: _from, ...rest } = f;
    const copy: Feed = { ...rest, id: siblingId(f.id) };
    const i = s.feeds.findIndex((x) => x.id === copy.id);
    if (i < 0) s.feeds.push(copy);
    else if (copy.updatedAt > s.feeds[i].updatedAt) s.feeds[i] = copy;
    f.deletedAt = nowIso;
    f.updatedAt = nowIso;
    touched.push(`feed:${copy.id}`, `feed_extra:${f.id}`);
  }
  return touched;
}

/**
 * Verwijdert de eerste starter en laat de extra starter `extraId` zijn plaats innemen, met zijn eigen voedingen, leeftijd en
 * instellingen. Past `s` aan (mag een immer-draft zijn) en geeft de sleutels die gesynchroniseerd moeten worden; leeg = niets gedaan.
 */
export function replaceFirstStarter(s: StarterData, extraId: string, nowIso: string): Touched[] {
  const old = s.starter;
  const next = s.extras.find((x) => x.id === extraId && !x.deletedAt);
  if (!old || !next) return [];
  const touched: Touched[] = [];
  const archiveId = siblingId(extraId);

  for (const f of s.feeds) {
    if (f.deletedAt) continue;
    f.starterId = archiveId;
    f.deletedAt = nowIso;
    f.updatedAt = nowIso;
    touched.push(`feed:${f.id}`);
  }
  // Wie van wie komt blijft kloppen: de oude starter verhuist naar `archiveId`, de nieuwe eerste krijgt het vaste id.
  for (const x of s.extras) {
    if (x.id === extraId || !x.parentId) continue;
    const parentId = x.parentId === old.id ? archiveId : x.parentId === extraId ? old.id : x.parentId;
    if (parentId === x.parentId) continue;
    x.parentId = parentId;
    x.updatedAt = nowIso;
    touched.push(`starter_extra:${x.id}`);
  }
  for (const b of s.bakes) {
    if (b.starterId !== extraId) continue;
    delete b.starterId;
    b.updatedAt = nowIso;
    touched.push(`bake:${b.id}`);
  }
  const { parentId: _parent, ...own } = next;
  const archive: Starter = { ...old, id: archiveId, deletedAt: nowIso, updatedAt: nowIso };
  s.starter = { ...own, id: old.id, updatedAt: nowIso };
  next.becameFirst = true;
  next.deletedAt = nowIso;
  next.updatedAt = nowIso;
  const i = s.extras.findIndex((x) => x.id === archiveId);
  if (i < 0) s.extras.push(archive); else s.extras[i] = archive;
  touched.push(`starter:${old.id}`, `starter_extra:${extraId}`, `starter_extra:${archiveId}`);
  touched.push(...adoptLateFeeds(s, nowIso));
  return touched;
}

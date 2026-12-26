// Eén store voor alle gegevens. Lokaal (op het toestel) is de bron: alles werkt ook
// zonder netwerk. Elke wijziging komt in `dirty`; de sync (src/services/sync.ts) stuurt
// die naar Supabase zodra je aangemeld en online bent.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { defaultSettings, defaultStarter, exampleRecipe } from '../domain/defaults';
import { cleanFlour } from '../domain/flour';
import { autoFeedId, newId } from '../domain/ids';
import type { PeerData } from '../domain/peers';
import { feederName, type HouseholdState } from '../domain/household';
import { computeRatios } from '../domain/ratios';
import { completeStep, delayOpen, endOf, finishWaitNow, planBackward, reopenStep, shiftForReturn, startNow } from '../domain/schedule';
import { adjustForTemperature } from '../domain/temperature';
import { dueAutoFeeds, liveFeeds } from '../domain/starter';
import { MAX_EXTRA_STARTERS, feedsOfExtra, liveExtras, newExtraStarter, newSplitStarter, type SplitInput } from '../domain/extras';
import { adoptLateFeeds, replaceFirstStarter } from '../domain/promote';
import { fillAmounts } from '../domain/catalog';
import { awayFridgeMove, bakeProcess, moveStarter } from '../domain/location';
import { mergeRemote, stampForRestore, type Kind, type RemoteItem } from './merge';
import type { AwayPeriod, Bake, BakeResult, Feed, PlannedStep, Recipe, Settings, Starter, StarterLocation } from '../domain/types';

export type { Kind, RemoteItem } from './merge';
export const SETTINGS_ID = '00000000-0000-4000-8000-00000000c0de';

export interface CrumblyState {
  seeded: boolean;
  starter: Starter | null;
  feeds: Feed[];
  /** Extra starters (naast de eerste) en hun voedingen. Zie domain/extras.ts. */
  extras: Starter[];
  extraFeeds: Feed[];
  recipes: Recipe[];
  bakes: Bake[];
  away: AwayPeriod[];
  settings: Settings;
  dirty: string[];
  lastPulledAt: string | null;
  /** Id van het laatst opgehaalde item (samen met `lastPulledAt` de cursor van het ophalen). */
  lastPulledId: string | null;
  /** Starters van gekoppelde accounts: enkel lezen, nooit in `dirty`, nooit naar de server. */
  peers: PeerData[];
  /** Van wie de gegevens op dit toestel zijn (null = nog nooit aangemeld): mijn account, of de eigenaar van mijn gezin. */
  ownerId: string | null;
  /** Mijn plaats in het gezin (null = nog niet opgehaald). */
  household: HouseholdState | null;
  /** Mijn naam als eigenaar van een gezin (komt uit mijn account), voor 'door ...' bij een voeding. */
  ownerName: string | null;

  seedIfEmpty: () => void;
  /** `starterId`: een extra starter; zonder = de eerste starter. */
  updateStarter: (patch: Partial<Starter>, starterId?: string) => void;
  /** Maakt een nieuwe starter van een beetje van `parentId` (standaard de eerste). Geeft zijn id, of null bij te veel starters. */
  addExtraStarter: (name: string, parentId?: string, fresh?: boolean) => string | null;
  /** Een gesplitste starter met een eigen leeftijd en herkomst (niet op dag 0). Geeft zijn id, of null bij te veel starters. */
  addSplitStarter: (input: SplitInput) => string | null;
  /** Verwijdert een extra starter (hij blijft in de cloud als verwijderd, zodat een ander toestel hem ook weghaalt). */
  deleteExtraStarter: (id: string) => void;
  /** Verwijdert de eerste starter; de extra starter `id` neemt zijn plaats in, met zijn eigen voedingen. */
  replaceFirstStarter: (id: string) => void;
  /** Noteert een voeding en geeft haar id (om ongedaan te maken). */
  feedNow: (at?: Date, ratio?: string, starterId?: string, flour?: string) => string;
  /** Zet de starter in de koelkast of op kamertemperatuur, met het moment in het logboek. */
  moveStarterTo: (to: StarterLocation, at?: Date, starterId?: string) => void;
  /** "Ik ben weg" met de starter in de koelkast: noteer dat hij bij vertrek in de koelkast ging. */
  ensureAwayFridge: (now?: Date) => void;
  markPeak: (at?: Date, starterId?: string) => void;
  answerPeak: (feedId: string, answer: number | 'niet-gevoed' | 'niet-gekeken') => void;
  ensureAutoFeeds: (now?: Date) => number;
  updateFeed: (id: string, patch: Partial<Feed>) => void;
  deleteFeed: (id: string) => void;
  saveRecipe: (r: Recipe) => void;
  deleteRecipe: (id: string) => void;
  /** `refreshDays`: zoveel dagen opfrissen ervoor (enkel als de starter in de koelkast staat). */
  planBake: (recipeId: string, end: Date, kitchenTempC?: number, refreshDays?: number, starterId?: string) => string | null;
  /** De eerste open stap begint nu (vroeger dan gepland) en alles erna schuift mee. */
  startBakeNow: (bakeId: string) => void;
  finishWait: (bakeId: string, stepId: string) => void;
  setStepDone: (bakeId: string, stepId: string, done: boolean) => void;
  setStepAlarm: (bakeId: string, stepId: string, alarm: boolean) => void;
  /** Vinkt één handeling binnen een stap af (of weer uit). */
  setPartDone: (bakeId: string, stepId: string, index: number, done: boolean) => void;
  delayBake: (bakeId: string, minutes: number) => void;
  shiftBakeForReturn: (bakeId: string, returnAt: Date) => number;
  cancelBake: (bakeId: string) => void;
  finishBake: (bakeId: string, result: Omit<BakeResult, 'at'>) => void;
  /** Een brood noteren dat je zonder bakplan bakte (of waarvan je het plan niet bijhield). Geeft de id van de bak. */
  addLooseBread: (name: string, bakedAt: Date, result: Omit<BakeResult, 'at'>, recipeId?: string) => string;
  addAway: (p: Omit<AwayPeriod, 'id' | 'updatedAt'>) => void;
  deleteAway: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  applyRemote: (items: RemoteItem[], pulledAt: string | null, lastId?: string | null) => void;
  clearDirty: (keys: string[]) => void;
  /** Gooit de nog niet verstuurde wijzigingen weg, zodat het toestel kan wisselen van gegevens (de volgende sync haalt alles op uit de cloud). */
  discardUnsent: () => void;
  setPeers: (peers: PeerData[]) => void;
  setHousehold: (h: HouseholdState | null, ownerName?: string | null) => void;
  /**
   * Koppelt de gegevens op dit toestel aan een account. Eerste aanmelding: de gegevens horen bij dat account
   * (ook wat je offline al deed). Een ander account: begin opnieuw met de startgegevens en haal alles op,
   * zodat de gegevens van het ene account nooit bij het andere terechtkomen. Geeft true als er opnieuw begonnen werd.
   */
  claimForAccount: (userId: string) => boolean;
  replaceAll: (data: BackupData) => void;
}

export interface BackupData {
  starter: Starter | null;
  feeds: Feed[];
  /** Ontbreekt in oudere reservekopieën. */
  extras?: Starter[];
  extraFeeds?: Feed[];
  recipes: Recipe[];
  bakes: Bake[];
  away: AwayPeriod[];
  settings: Settings;
}

const nowIso = (): string => new Date().toISOString();

const key = (kind: Kind, id: string): string => `${kind}:${id}`;

/** Een voeding zoeken in beide lijsten (de id's zijn uniek) en zeggen onder welke soort ze synchroniseert. */
function findFeed(s: CrumblyState, id: string): { f: Feed; kind: Kind } | null {
  const f = s.feeds.find((x) => x.id === id);
  if (f) return { f, kind: 'feed' };
  const e = s.extraFeeds.find((x) => x.id === id);
  return e ? { f: e, kind: 'feed_extra' } : null;
}

/** De starter waar een actie over gaat: een extra starter als `id` er een is, anders de eerste. */
function findStarter(s: CrumblyState, id?: string): { st: Starter; kind: Kind } | null {
  if (id && s.starter?.id !== id) {
    const e = s.extras.find((x) => x.id === id && !x.deletedAt);
    return e ? { st: e, kind: 'starter_extra' } : null;
  }
  return s.starter ? { st: s.starter, kind: 'starter' } : null;
}

export const useCrumbly = create<CrumblyState>()(
  persist(
    immer((set, get) => {
      const touch = (s: CrumblyState, kind: Kind, id: string): void => {
        const k = key(kind, id);
        if (!s.dirty.includes(k)) s.dirty.push(k);
      };
      const markDirty = (s: CrumblyState, keys: string[]): void => {
        for (const k of keys) if (!s.dirty.includes(k)) s.dirty.push(k);
      };
      const withBake = (bakeId: string, fn: (b: Bake) => void): void => {
        set((s) => {
          const b = s.bakes.find((x) => x.id === bakeId);
          if (!b) return;
          fn(b);
          b.endAt = endOf(b.steps).toISOString();
          b.updatedAt = nowIso();
          touch(s, 'bake', b.id);
        });
      };

      return {
        seeded: false,
        starter: null,
        feeds: [],
        extras: [],
        extraFeeds: [],
        recipes: [],
        bakes: [],
        away: [],
        settings: defaultSettings(new Date(0).toISOString()),
        dirty: [],
        lastPulledAt: null,
        lastPulledId: null,
        peers: [],
        ownerId: null,
        household: null,
        ownerName: null,

        seedIfEmpty: () =>
          set((s) => {
            if (s.seeded) return;
            // Vaste id's en een tijd in 1970: echte gegevens uit de cloud winnen altijd.
            s.starter = defaultStarter();
            const r = exampleRecipe();
            if (!s.recipes.some((x) => x.id === r.id)) s.recipes.push(r);
            s.settings = defaultSettings();
            s.seeded = true;
            touch(s, 'starter', s.starter.id);
            touch(s, 'recipe', r.id);
            touch(s, 'settings', SETTINGS_ID);
          }),

        updateStarter: (patch, starterId) =>
          set((s) => {
            const t = findStarter(s, starterId);
            if (!t) return;
            Object.assign(t.st, patch, { updatedAt: nowIso() });
            touch(s, t.kind, t.st.id);
          }),

        addExtraStarter: (name, parentId, fresh = false) => {
          const parent = (parentId ? findStarter(get(), parentId)?.st : null) ?? get().starter;
          if (!parent || liveExtras(get().extras).length >= MAX_EXTRA_STARTERS) return null;
          const x = newExtraStarter(parent, name, new Date(), fresh);
          set((s) => {
            s.extras.push(x);
            touch(s, 'starter_extra', x.id);
          });
          return x.id;
        },

        addSplitStarter: (input) => {
          const base = get().starter;
          if (!base || liveExtras(get().extras).length >= MAX_EXTRA_STARTERS) return null;
          const x = newSplitStarter(base, input, new Date());
          set((s) => {
            s.extras.push(x);
            touch(s, 'starter_extra', x.id);
          });
          return x.id;
        },

        deleteExtraStarter: (id) =>
          set((s) => {
            const x = s.extras.find((e) => e.id === id);
            if (!x) return;
            x.deletedAt = nowIso();
            x.updatedAt = x.deletedAt;
            touch(s, 'starter_extra', id);
          }),

        replaceFirstStarter: (id) => set((s) => { markDirty(s, replaceFirstStarter(s, id, nowIso())); }),

        feedNow: (at = new Date(), ratio, starterId, flour) => {
          const id = newId();
          set((s) => {
            const t = findStarter(s, starterId);
            const by = feederName(s.household, s.ownerName);
            const f: Feed = {
              id, fedAt: at.toISOString(), ratio: ratio ?? t?.st.defaultRatio ?? '1:5:5',
              ...(t && t.kind === 'starter_extra' ? { starterId: t.st.id } : {}),
              ...(cleanFlour(flour) ? { flour: cleanFlour(flour) } : {}),
              ...(by ? { by } : {}), updatedAt: nowIso(),
            };
            if (t?.kind === 'starter_extra') { s.extraFeeds.push(f); touch(s, 'feed_extra', f.id); }
            else { s.feeds.push(f); touch(s, 'feed', f.id); }
          });
          return id;
        },

        moveStarterTo: (to, at = new Date(), starterId) =>
          set((s) => {
            const t = findStarter(s, starterId);
            if (!t) return;
            const patch = moveStarter(t.st, to, at);
            if (!patch) return;
            Object.assign(t.st, patch, { updatedAt: nowIso() });
            touch(s, t.kind, t.st.id);
          }),

        // "Ik ben weg" met de koelkast: bij vertrek gaat elke starter (de eerste en de extra's) in de koelkast, tenzij je dat zelf al deed.
        ensureAwayFridge: (now = new Date()) => {
          const st = get().starter;
          const away = get().away;
          const targets = [...(st ? [st] : []), ...liveExtras(get().extras)];
          for (const x of targets) {
            const patch = awayFridgeMove(x, away, now);
            if (!patch) continue;
            set((s) => {
              const t = findStarter(s, x.id);
              if (!t) return;
              Object.assign(t.st, patch, { updatedAt: nowIso() });
              touch(s, t.kind, t.st.id);
            });
          }
        },

        markPeak: (at = new Date(), starterId) =>
          set((s) => {
            const t = findStarter(s, starterId);
            const list = t?.kind === 'starter_extra' ? feedsOfExtra(s.extraFeeds, t.st.id) : s.feeds;
            const open = liveFeeds(list).filter((f) => !f.peakAt).pop();
            if (!open) return;
            const found = findFeed(s, open.id);
            if (!found) return;
            found.f.peakAt = at.toISOString();
            found.f.updatedAt = nowIso();
            touch(s, found.kind, found.f.id);
          }),

        answerPeak: (feedId, answer) =>
          set((s) => {
            const found = findFeed(s, feedId);
            if (!found) return;
            const f = found.f;
            if (answer === 'niet-gevoed') f.deletedAt = nowIso();
            else if (answer === 'niet-gekeken') f.peakSkipped = true;
            else { f.peakAt = new Date(new Date(f.fedAt).getTime() + answer * 3_600_000).toISOString(); f.peakApprox = true; }
            f.updatedAt = nowIso();
            touch(s, found.kind, f.id);
          }),

        ensureAutoFeeds: (now = new Date()) => {
          const st = get().starter;
          if (!st) return 0;
          const due = dueAutoFeeds(st, get().feeds, get().away, now);
          if (due.length === 0) return 0;
          set((s) => {
            for (const at of due) {
              // Vast id en de voedingstijd als wijzigingstijd: een tweede toestel van het gezin maakt exact dezelfde rij,
              // en wat iemand er later aan toevoegt (verdubbeld, notitie) is altijd nieuwer en blijft dus staan.
              const id = autoFeedId(at);
              if (s.feeds.some((x) => x.id === id)) continue;
              const f: Feed = { id, fedAt: at, ratio: s.starter?.defaultRatio ?? '1:5:5', auto: true, updatedAt: at };
              s.feeds.push(f);
              touch(s, 'feed', f.id);
            }
          });
          return due.length;
        },

        updateFeed: (id, patch) =>
          set((s) => {
            const found = findFeed(s, id);
            if (!found) return;
            Object.assign(found.f, patch, { updatedAt: nowIso() });
            touch(s, found.kind, id);
          }),

        deleteFeed: (id) =>
          set((s) => {
            const found = findFeed(s, id);
            if (!found) return;
            found.f.deletedAt = nowIso();
            found.f.updatedAt = found.f.deletedAt;
            touch(s, found.kind, id);
          }),

        saveRecipe: (r) =>
          set((s) => {
            const copy: Recipe = { ...r, isExample: false, updatedAt: nowIso() };
            const i = s.recipes.findIndex((x) => x.id === r.id);
            if (i >= 0) s.recipes[i] = copy;
            else s.recipes.push(copy);
            touch(s, 'recipe', r.id);
          }),

        deleteRecipe: (id) =>
          set((s) => {
            const r = s.recipes.find((x) => x.id === id);
            if (!r) return;
            r.deletedAt = nowIso();
            r.updatedAt = r.deletedAt;
            touch(s, 'recipe', id);
          }),

        planBake: (recipeId, end, kitchenTempC, refreshDays = 0, starterId) => {
          const r = get().recipes.find((x) => x.id === recipeId && !x.deletedAt);
          if (!r) return null;
          const flourG = r.flours.reduce((a, f) => a + f.grams, 0);
          const ratios = computeRatios({ flourG, waterG: r.waterG, starterG: r.starterG, starterHydration: r.starterHydration, saltG: r.saltG });
          const adjusted = adjustForTemperature(r.process, r.refTempC, kitchenTempC, get().settings.tempDoubling);
          const baking = findStarter(get(), starterId);
          const process = bakeProcess(adjusted.process, baking?.st ?? get().starter, refreshDays);
          const steps: PlannedStep[] = planBackward(fillAmounts(process, r), end).map((p) => ({ ...p, id: newId() }));
          const t = nowIso();
          const b: Bake = {
            id: newId(), recipeId: r.id, recipeName: r.name, hydration: ratios.hydration,
            ...(baking?.kind === 'starter_extra' ? { starterId: baking.st.id } : {}),
            kitchenTempC: r.refTempC !== undefined ? kitchenTempC : undefined, steps,
            endAt: endOf(steps).toISOString(), status: 'gepland', createdAt: t, updatedAt: t,
          };
          set((s) => {
            s.bakes.push(b);
            touch(s, 'bake', b.id);
          });
          return b.id;
        },

        setStepDone: (bakeId, stepId, done) => {
          const bake = get().bakes.find((b) => b.id === bakeId);
          const step = bake?.steps.find((x) => x.id === stepId);
          const wasDone = !!step?.doneAt;
          withBake(bakeId, (b) => {
            b.steps = done ? completeStep(b.steps, stepId, new Date()) : reopenStep(b.steps, stepId);
          });
          // Een stap met de starter (uit of in de koelkast, voeden) noteert dat meteen: niet nog eens apart tikken.
          // Ongedaan maken draait het niet terug: dat doe je bij de starter zelf (de voeding verwijderen of verplaatsen).
          // Bak je met een extra starter, dan gaat het over die starter.
          if (done && !wasDone && step?.starterAction) {
            const now = new Date();
            const sid = bake?.starterId;
            if (step.starterAction === 'uit-koelkast') get().moveStarterTo('kamer', now, sid);
            else if (step.starterAction === 'in-koelkast') get().moveStarterTo('koelkast', now, sid);
            else if (step.starterAction === 'voeden') {
              // Heb je net zelf "Gevoed" getikt, dan niet nog eens noteren.
              const pool = sid ? get().extraFeeds.filter((f) => f.starterId === sid) : get().feeds;
              const recent = pool.some((f) => !f.deletedAt && Math.abs(now.getTime() - new Date(f.fedAt).getTime()) < 30 * 60_000);
              if (!recent) get().feedNow(now, step.feedRatio, sid);
            }
          }
        },

        startBakeNow: (bakeId) => withBake(bakeId, (b) => { b.steps = startNow(b.steps, new Date()); }),

        finishWait: (bakeId, stepId) => withBake(bakeId, (b) => { b.steps = finishWaitNow(b.steps, stepId, new Date()); }),

        setPartDone: (bakeId, stepId, index, done) =>
          withBake(bakeId, (b) => {
            const st = b.steps.find((x) => x.id === stepId);
            if (!st) return;
            const set = new Set(st.partsDone ?? []);
            if (done) set.add(index); else set.delete(index);
            st.partsDone = [...set].sort((a, c) => a - c);
          }),

        setStepAlarm: (bakeId, stepId, alarm) =>
          withBake(bakeId, (b) => {
            const st = b.steps.find((x) => x.id === stepId);
            if (st) st.alarm = alarm;
          }),

        delayBake: (bakeId, minutes) => withBake(bakeId, (b) => { b.steps = delayOpen(b.steps, minutes); }),

        shiftBakeForReturn: (bakeId, returnAt) => {
          let delta = 0;
          withBake(bakeId, (b) => {
            const r = shiftForReturn(b.steps, returnAt);
            if (r) { b.steps = r.steps; delta = r.deltaMin; }
          });
          return delta;
        },

        cancelBake: (bakeId) => withBake(bakeId, (b) => { b.status = 'geannuleerd'; }),

        finishBake: (bakeId, result) =>
          withBake(bakeId, (b) => {
            b.status = 'klaar';
            b.result = { ...result, at: nowIso() };
          }),

        addLooseBread: (name, bakedAt, result, recipeId) => {
          const id = newId();
          set((s) => {
            const r = recipeId ? s.recipes.find((x) => x.id === recipeId && !x.deletedAt) : undefined;
            const hydration = r ? computeRatios({ flourG: r.flours.reduce((a, f) => a + f.grams, 0), waterG: r.waterG, starterG: r.starterG, starterHydration: r.starterHydration, saltG: r.saltG }).hydration : 0;
            const t = nowIso();
            const b: Bake = {
              id, recipeId: r?.id ?? '', recipeName: name.trim() || r?.name || 'Brood', hydration, steps: [],
              endAt: bakedAt.toISOString(), status: 'klaar', result: { ...result, at: t }, createdAt: t, updatedAt: t,
            };
            s.bakes.push(b);
            touch(s, 'bake', id);
          });
          return id;
        },

        addAway: (p) =>
          set((s) => {
            const a: AwayPeriod = { ...p, id: newId(), updatedAt: nowIso() };
            s.away.push(a);
            touch(s, 'away', a.id);
          }),

        deleteAway: (id) =>
          set((s) => {
            const a = s.away.find((x) => x.id === id);
            if (!a) return;
            a.deletedAt = nowIso();
            a.updatedAt = a.deletedAt;
            touch(s, 'away', id);
          }),

        updateSettings: (patch) =>
          set((s) => {
            Object.assign(s.settings, patch, { updatedAt: nowIso() });
            touch(s, 'settings', SETTINGS_ID);
          }),

        // Laatste wijziging wint (per item). Lokale wijzigingen die nog niet verstuurd
        // zijn en nieuwer zijn, blijven staan.
        applyRemote: (items, pulledAt, lastId) =>
          set((s) => {
            mergeRemote(s, items);
            // Een voeding die een ander toestel nog bij de oude plaats van de starter noteerde, gaat mee naar de nieuwe.
            markDirty(s, adoptLateFeeds(s, nowIso()));
            // De cursor gaat nooit achteruit (de ophaalronde begint met opzet iets vóór de cursor) en blijft staan als er
            // enkel samengevoegd werd (pulledAt null).
            if (pulledAt !== null && (s.lastPulledAt === null || new Date(pulledAt).getTime() >= new Date(s.lastPulledAt).getTime() || Number.isNaN(new Date(pulledAt).getTime()))) {
              s.lastPulledAt = pulledAt;
              s.lastPulledId = lastId ?? null;
            }
          }),

        setPeers: (peers) => set((s) => { s.peers = peers; }),

        setHousehold: (h, ownerName) =>
          set((s) => {
            s.household = h;
            if (ownerName !== undefined) s.ownerName = ownerName;
          }),

        claimForAccount: (userId) => {
          const owner = get().ownerId;
          if (owner === userId) return false;
          if (owner === null) {
            set((s) => { s.ownerId = userId; });
            return false;
          }
          set((s) => {
            s.ownerId = userId;
            s.starter = defaultStarter();
            s.feeds = [];
            s.extras = [];
            s.extraFeeds = [];
            const r = exampleRecipe();
            s.recipes = [r];
            s.bakes = [];
            s.away = [];
            s.settings = defaultSettings();
            s.peers = [];
            s.household = null;
            s.lastPulledAt = null;
            s.lastPulledId = null;
            s.seeded = true;
            s.dirty = [];
            touch(s, 'starter', s.starter.id);
            touch(s, 'recipe', r.id);
            touch(s, 'settings', SETTINGS_ID);
          });
          return true;
        },

        clearDirty: (keys) => set((s) => { s.dirty = s.dirty.filter((k) => !keys.includes(k)); }),

        discardUnsent: () => set((s) => { s.dirty = []; }),

        replaceAll: (data) =>
          set((s) => {
            // Nieuwe wijzigingstijd, anders wint de cloud en wordt het terugzetten bij de volgende sync teruggedraaid.
            const d = stampForRestore(data, nowIso());
            s.starter = d.starter;
            s.feeds = d.feeds;
            // Een oudere reservekopie kent geen extra starters: dan blijven die van nu staan.
            if (d.extras) s.extras = d.extras;
            if (d.extraFeeds) s.extraFeeds = d.extraFeeds;
            s.recipes = d.recipes;
            s.bakes = d.bakes;
            s.away = d.away;
            s.settings = d.settings;
            s.seeded = true;
            s.dirty = [];
            if (d.starter) touch(s, 'starter', d.starter.id);
            d.feeds.forEach((x) => touch(s, 'feed', x.id));
            // Ook extra starters die niet in de reservekopie staan opnieuw versturen: `dirty` werd gewist.
            s.extras.forEach((x) => touch(s, 'starter_extra', x.id));
            s.extraFeeds.forEach((x) => touch(s, 'feed_extra', x.id));
            d.recipes.forEach((x) => touch(s, 'recipe', x.id));
            d.bakes.forEach((x) => touch(s, 'bake', x.id));
            d.away.forEach((x) => touch(s, 'away', x.id));
            touch(s, 'settings', SETTINGS_ID);
          }),
      };
    }),
    {
      name: 'crumbly.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        seeded: s.seeded, starter: s.starter, feeds: s.feeds, extras: s.extras, extraFeeds: s.extraFeeds, recipes: s.recipes, bakes: s.bakes,
        away: s.away, settings: s.settings, dirty: s.dirty, lastPulledAt: s.lastPulledAt, lastPulledId: s.lastPulledId, peers: s.peers, ownerId: s.ownerId, household: s.household, ownerName: s.ownerName,
      }),
    },
  ),
);

/** Item voor de sync, op basis van een dirty-sleutel. */
export function itemForKey(s: CrumblyState, k: string): RemoteItem | null {
  const [kind, id] = k.split(':') as [Kind, string];
  let data: { updatedAt: string } | null | undefined = null;
  switch (kind) {
    case 'starter': data = s.starter?.id === id ? s.starter : null; break;
    case 'settings': data = s.settings; break;
    case 'feed': data = s.feeds.find((x) => x.id === id); break;
    case 'starter_extra': data = s.extras.find((x) => x.id === id); break;
    case 'feed_extra': data = s.extraFeeds.find((x) => x.id === id); break;
    case 'recipe': data = s.recipes.find((x) => x.id === id); break;
    case 'bake': data = s.bakes.find((x) => x.id === id); break;
    case 'away': data = s.away.find((x) => x.id === id); break;
  }
  if (!data) return null;
  return { id, kind, data, updated_at: data.updatedAt };
}

export function backupOf(s: CrumblyState): BackupData {
  return { starter: s.starter, feeds: s.feeds, extras: s.extras, extraFeeds: s.extraFeeds, recipes: s.recipes, bakes: s.bakes, away: s.away, settings: s.settings };
}

// Let op: selecteer in componenten de ruwe lijst (s.bakes) en filter daarna met deze
// functies. Een selector die telkens een nieuwe lijst teruggeeft, laat zustand eindeloos
// opnieuw tekenen.
export function liveRecipes(recipes: Recipe[]): Recipe[] {
  return recipes.filter((r) => !r.deletedAt);
}

export function plannedBakes(bakes: Bake[]): Bake[] {
  return bakes.filter((b) => !b.deletedAt && b.status === 'gepland').sort((a, b) => a.endAt.localeCompare(b.endAt));
}

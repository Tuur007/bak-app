import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_ID, defaultStarter } from '../src/domain/defaults.ts';
import { adoptLateFeeds, replaceFirstStarter, siblingId, type StarterData } from '../src/domain/promote.ts';
import { feedsOfExtra, liveExtras } from '../src/domain/extras.ts';
import { liveFeeds } from '../src/domain/starter.ts';
import { mergeRemote, type MergeTarget, type RemoteItem } from '../src/store/merge.ts';
import { defaultSettings } from '../src/domain/defaults.ts';
import type { Bake, Feed, Starter } from '../src/domain/types.ts';

const ROSA = '1a2a1456-d78e-4d14-81ee-c65050cacbd6';
const T1 = '2026-12-26T10:00:00.000Z';
const T2 = '2026-12-26T12:00:00.000Z';
const T3 = '2026-12-26T13:00:00.000Z';
const id = (n: number): string => `${n}0000000-0000-4000-8000-000000000000`;
const feed = (n: number, fedAt: string, more: Partial<Feed> = {}): Feed => ({ id: id(n), fedAt, ratio: '1:5:5', updatedAt: fedAt, ...more });

function world(): StarterData & MergeTarget {
  const first: Starter = { ...defaultStarter(T1, '2026-10-16'), name: 'Jeanine', location: 'koelkast', autoFeedAt: '11:00', autoFeedSince: '2026-11-12' };
  const rosa: Starter = { ...defaultStarter(T1, '2026-10-16'), id: ROSA, name: 'Rosa', defaultRatio: '1:2:2', parentId: STARTER_ID, splitFrom: 'Jeanine', splitOn: '2026-12-06' };
  const kind: Starter = { ...defaultStarter(T1, '2026-12-10'), id: id(9), name: 'Kleine', parentId: ROSA };
  const zus: Starter = { ...defaultStarter(T1, '2026-12-10'), id: id(8), name: 'Zus', parentId: STARTER_ID };
  return {
    seeded: true, starter: first,
    feeds: [feed(1, '2026-11-20T10:00:00.000Z'), feed(2, '2026-11-26T10:00:00.000Z')],
    extras: [rosa, kind, zus],
    extraFeeds: [feed(3, '2026-12-24T10:00:00.000Z', { starterId: ROSA, flour: 'Rogge', by: 'Louise' }), feed(4, '2026-12-26T09:00:00.000Z', { starterId: ROSA }), feed(5, '2026-12-25T09:00:00.000Z', { starterId: id(9) })],
    recipes: [], away: [], settings: defaultSettings(),
    bakes: [{ id: id(6), starterId: ROSA, updatedAt: T1 } as Bake, { id: id(7), updatedAt: T1 } as Bake],
  };
}
/** Alles wat veranderde, zoals de sync het verstuurt. */
const itemsOf = (s: StarterData, keys: string[]): RemoteItem[] => [...new Set(keys)].map((k) => {
  const [kind, i] = k.split(':');
  const list = { starter: [s.starter!], feed: s.feeds, starter_extra: s.extras, feed_extra: s.extraFeeds, bake: s.bakes }[kind]!;
  const data = list.find((x) => x.id === i);
  assert.ok(data, `${k} bestaat`);
  return structuredClone({ id: i, kind, data, updated_at: data.updatedAt }) as RemoteItem;
});
const seen = (s: StarterData): unknown => ({ naam: s.starter?.name, voedingen: liveFeeds(s.feeds).map((f) => [f.id, f.fedAt, f.flour, f.by]), extras: liveExtras(s.extras).map((x) => x.name), bak: s.bakes.map((b) => b.starterId) });

test('Rosa neemt de plaats van Jeanine in, met haar eigen voedingen en instellingen', () => {
  const s = world();
  replaceFirstStarter(s, ROSA, T2);
  assert.equal(s.starter?.id, STARTER_ID);
  assert.equal(s.starter?.name, 'Rosa');
  assert.equal(s.starter?.location, 'kamer');
  assert.equal(s.starter?.defaultRatio, '1:2:2');
  assert.equal(s.starter?.startedOn, '2026-10-16');
  assert.equal(s.starter?.autoFeedAt, undefined);
  assert.equal(s.starter?.parentId, undefined);
  assert.equal(s.starter?.deletedAt, undefined);
  assert.deepEqual(liveFeeds(s.feeds).map((f) => f.fedAt), ['2026-12-24T10:00:00.000Z', '2026-12-26T09:00:00.000Z']);
  assert.equal(liveFeeds(s.feeds)[0].flour, 'Rogge');
  assert.ok(liveFeeds(s.feeds).every((f) => f.starterId === undefined));
  assert.deepEqual(liveExtras(s.extras).map((x) => x.name).sort(), ['Kleine', 'Zus']);
  assert.equal(liveFeeds(feedsOfExtra(s.extraFeeds, id(9))).length, 1);
  assert.equal(s.bakes[0].starterId, undefined);
});

test('niets wordt gewist: Jeanine en haar voedingen zijn terug te vinden', () => {
  const s = world();
  replaceFirstStarter(s, ROSA, T2);
  const old = s.extras.find((x) => x.name === 'Jeanine')!;
  assert.ok(old.deletedAt);
  assert.equal(old.autoFeedAt, '11:00');
  assert.deepEqual(s.feeds.filter((f) => f.starterId === old.id).map((f) => f.id), [id(1), id(2)]);
  // en wie van wie komt blijft kloppen
  assert.equal(s.extras.find((x) => x.name === 'Zus')!.parentId, old.id);
  assert.equal(s.extras.find((x) => x.name === 'Kleine')!.parentId, STARTER_ID);
});

test('het tweede toestel van het gezin krijgt hetzelfde te zien', () => {
  const a = world(); const b = world();
  mergeRemote(b, itemsOf(a, replaceFirstStarter(a, ROSA, T2)));
  assert.deepEqual(adoptLateFeeds(b, T3), []);
  assert.deepEqual(seen(b), seen(a));
});

test('allebei tegelijk getikt: geen dubbele voedingen', () => {
  const a = world(); const b = world();
  const fromA = itemsOf(a, replaceFirstStarter(a, ROSA, T2));
  const fromB = itemsOf(b, replaceFirstStarter(b, ROSA, T3));
  mergeRemote(a, fromB); mergeRemote(b, fromA);
  assert.deepEqual(seen(a), seen(b));
  assert.equal(liveFeeds(a.feeds).length, 2);
});

test('een voeding van Rosa die het andere toestel nog niet verstuurd had, gaat niet verloren', () => {
  const a = world(); const b = world();
  const late = feed(0, '2026-12-26T11:30:00.000Z', { starterId: ROSA, by: 'Louise' });
  b.extraFeeds.push(late);
  const fromB = itemsOf(b, [`feed_extra:${late.id}`]);
  mergeRemote(b, itemsOf(a, replaceFirstStarter(a, ROSA, T2)));
  adoptLateFeeds(b, T3);
  mergeRemote(a, fromB);
  const again = adoptLateFeeds(a, T3);
  assert.equal(again.length, 2);
  assert.deepEqual(adoptLateFeeds(a, T3), [], 'een tweede keer doet niets');
  assert.deepEqual(seen(a), seen(b));
  assert.equal(liveFeeds(a.feeds).length, 3);
});

test('onbekende of al verwijderde starter: er verandert niets', () => {
  const s = world();
  const before = structuredClone(s);
  assert.deepEqual(replaceFirstStarter(s, 'bestaat-niet', T2), []);
  assert.deepEqual(s, before);
  replaceFirstStarter(s, ROSA, T2);
  assert.deepEqual(replaceFirstStarter(s, ROSA, T3), []);
});

test('siblingId: altijd hetzelfde, geldig en verschillend', () => {
  assert.equal(siblingId(ROSA), siblingId(ROSA));
  assert.notEqual(siblingId(ROSA), ROSA);
  assert.match(siblingId(ROSA), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

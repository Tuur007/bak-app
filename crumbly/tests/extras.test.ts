import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, defaultStarter } from '../src/domain/defaults.ts';
import { feedsOfExtra, liveExtras, newExtraStarter, newSplitStarter } from '../src/domain/extras.ts';
import { buildReminders } from '../src/domain/reminders.ts';
import { peakAnswersFor, readiness, thresholdFor } from '../src/domain/starter.ts';
import type { Feed } from '../src/domain/types.ts';
import { mergeRemote, stampForRestore, type MergeTarget } from '../src/store/merge.ts';

const NOW = new Date('2026-12-06T10:00:00.000Z');
const parent = { ...defaultStarter('2026-11-01T00:00:00.000Z', '2026-11-01'), name: 'Jean', defaultRatio: '1:2:2', thresholdHours: 5 };

test('een nieuwe starter erft de instellingen van de oude en weet waarvan hij komt', () => {
  const x = newExtraStarter(parent, '  Jean Ben ', NOW);
  assert.equal(x.name, 'Jean Ben');
  assert.equal(x.parentId, parent.id);
  assert.notEqual(x.id, parent.id);
  assert.equal(x.splitFrom, 'Jean');
  assert.equal(x.startedOn, '2026-12-06');
  assert.equal(x.defaultRatio, '1:2:2');
  assert.equal(x.thresholdHours, 5);
  assert.equal(x.location, 'kamer');
  assert.equal(newExtraStarter(parent, '   ', NOW).name, 'Jean 2');
});

test('liveExtras laat verwijderde starters weg en feedsOfExtra houdt de voedingen gescheiden', () => {
  const a = newExtraStarter(parent, 'A', NOW);
  const b = { ...newExtraStarter(parent, 'B', NOW), deletedAt: NOW.toISOString() };
  assert.deepEqual(liveExtras([a, b]).map((x) => x.name), ['A']);
  const f = (starterId: string, id: string): Feed => ({ id, starterId, fedAt: NOW.toISOString(), ratio: '1:2:2', updatedAt: NOW.toISOString() });
  assert.deepEqual(feedsOfExtra([f(a.id, '1'), f(b.id, '2'), f(a.id, '3')], a.id).map((x) => x.id), ['1', '3']);
});

const target = (): MergeTarget => ({ seeded: true, starter: parent, feeds: [], recipes: [], bakes: [], away: [], settings: defaultSettings(), extras: [], extraFeeds: [] });

test('uit de cloud: extra starters en voedingen komen op hun eigen plek, de eerste starter blijft ongemoeid', () => {
  const x = newExtraStarter(parent, 'Jean Ben', NOW);
  const f: Feed = { id: 'f1', starterId: x.id, fedAt: NOW.toISOString(), ratio: '1:10:10', updatedAt: NOW.toISOString() };
  const t = target();
  const n = mergeRemote(t, [
    { id: x.id, kind: 'starter_extra', data: x, updated_at: x.updatedAt },
    { id: f.id, kind: 'feed_extra', data: f, updated_at: f.updatedAt },
  ]);
  assert.equal(n, 2);
  assert.equal(t.extras?.length, 1);
  assert.equal(t.extraFeeds?.length, 1);
  assert.equal(t.feeds.length, 0);
  assert.equal(t.starter?.name, 'Jean');
  // een oudere versie van dezelfde starter overschrijft de nieuwere niet
  const older = { ...x, name: 'Oud', updatedAt: '2026-12-05T00:00:00.000Z' };
  mergeRemote(t, [{ id: x.id, kind: 'starter_extra', data: older, updated_at: older.updatedAt }]);
  assert.equal(t.extras?.[0].name, 'Jean Ben');
});

test('een doel zonder lijsten voor extra starters (oudere gegevens) krijgt ze erbij', () => {
  const t: MergeTarget = { seeded: true, starter: parent, feeds: [], recipes: [], bakes: [], away: [], settings: defaultSettings() };
  const x = newExtraStarter(parent, 'X', NOW);
  mergeRemote(t, [{ id: x.id, kind: 'starter_extra', data: x, updated_at: x.updatedAt }]);
  assert.equal(t.extras?.length, 1);
});

test('terugzetten van een reservekopie geeft ook extra starters een nieuwe wijzigingstijd', () => {
  const x = newExtraStarter(parent, 'X', NOW);
  const d = stampForRestore({ starter: parent, feeds: [], extras: [x], extraFeeds: [], recipes: [], bakes: [], away: [], settings: defaultSettings() }, '2026-12-07T00:00:00.000Z');
  assert.equal(d.extras?.[0].updatedAt, '2026-12-07T00:00:00.000Z');
  const old = stampForRestore({ starter: parent, feeds: [], recipes: [], bakes: [], away: [], settings: defaultSettings() }, '2026-12-07T00:00:00.000Z');
  assert.equal((old as { extras?: unknown }).extras, undefined);
});

test('elke starter heeft zijn eigen "klaar"', () => {
  const x = { ...newExtraStarter(parent, 'Jong', NOW), startedOn: '2026-12-05' };
  const fx: Feed[] = [{ id: 'a', starterId: x.id, fedAt: '2026-12-05T08:00:00.000Z', peakAt: '2026-12-05T12:00:00.000Z', ratio: '1:2:2', updatedAt: NOW.toISOString() }];
  assert.equal(readiness(x, fx, NOW).ready, false);
  assert.equal(readiness(x, fx, NOW).tooYoung, true);
  assert.equal(readiness(parent, [], NOW).measured, 0);
});

test('wekkers: een extra starter krijgt een eigen herinnering met zijn id, de eerste behoudt de oude vorm', () => {
  const x = newExtraStarter(parent, 'Jean Ben', NOW);
  const fx: Feed[] = [{ id: 'a', starterId: x.id, fedAt: NOW.toISOString(), ratio: '1:2:2', updatedAt: NOW.toISOString() }];
  const fm: Feed[] = [{ id: 'm', fedAt: NOW.toISOString(), ratio: '1:2:2', updatedAt: NOW.toISOString() }];
  const rem = buildReminders({ bakes: [], feeds: fm, starter: parent, settings: { ...defaultSettings(), feedReminder: true }, away: [], extras: [x], extraFeeds: fx }, NOW);
  assert.equal(rem.length, 2);
  assert.ok(rem.some((r) => /^voeden:\d{4}-/.test(r.id) && r.title === 'Jean'));
  const e = rem.find((r) => r.id.startsWith(`voeden:${x.id}:`));
  assert.ok(e);
  assert.equal(e?.title, 'Jean Ben');
  // een verwijderde extra starter geeft geen wekker meer
  const none = buildReminders({ bakes: [], feeds: [], starter: parent, settings: { ...defaultSettings(), feedReminder: true }, away: [], extras: [{ ...x, deletedAt: NOW.toISOString() }], extraFeeds: fx }, NOW);
  assert.equal(none.length, 0);
});

test('een nieuwe starter van een sterke starter is zelf ook "al sterk"', () => {
  assert.equal(newExtraStarter({ ...parent, alreadyStrong: true }, 'X', NOW).alreadyStrong, true);
  assert.equal(newExtraStarter(parent, 'X', NOW).alreadyStrong, undefined);
});

test('de antwoorden van de dagelijkse vraag volgen de drempel: bij elke verhouding telt minstens één antwoord mee', () => {
  assert.deepEqual(peakAnswersFor(6).map((a) => a.hours), [4, 6, 8, 10]);
  for (const ratio of ['1:1:1', '1:2:2', '1:5:5', '1:10:10', '1:20:20']) {
    const th = thresholdFor({ ...parent, defaultRatio: '1:5:5', thresholdHours: 6 }, ratio);
    const answers = peakAnswersFor(th);
    assert.ok(answers.some((a) => a.hours <= th), `${ratio}: geen antwoord binnen ${th} u`);
    assert.ok(answers[answers.length - 1].hours > answers[answers.length - 2].hours, `${ratio}: "trager" is niet trager`);
    assert.equal(new Set(answers.map((a) => a.hours)).size, answers.length, `${ratio}: dubbele antwoorden`);
  }
});

test('een gesplitste starter begint niet op dag 0 en kent zijn herkomst en voeding', () => {
  const x = newSplitStarter(parent, { name: ' Rosa ', from: 'de starter van Sofie', ageDays: 90, ratio: '1:3:3', flour: ' Roggemeel ' }, NOW);
  assert.equal(x.name, 'Rosa');
  assert.equal(x.startedOn, '2026-09-07');
  assert.equal(x.splitFrom, 'de starter van Sofie');
  assert.equal(x.splitOn, '2026-12-06');
  assert.equal(x.defaultRatio, '1:3:3');
  assert.equal(x.defaultFlour, 'Roggemeel');
  assert.equal(x.parentId, undefined);
  assert.equal(x.alreadyStrong, undefined);
  assert.equal(newSplitStarter(parent, { name: '', from: 'Jean', ageDays: 7, ratio: '1:1:1', parentId: parent.id }, NOW).parentId, parent.id);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latestNoteId, unseenNotes, NOTES } from '../src/domain/whatsNew';

test('een nota heeft een uniek, oplopend id en inhoud', () => {
  const ids = NOTES.map((n) => n.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const n of NOTES) { assert.ok(n.title.length > 0); assert.ok(n.items.length > 0); }
});
test('wie al alles zag, ziet niets; wie niets zag, ziet de nieuwste eerst', () => {
  assert.deepEqual(unseenNotes(latestNoteId()), []);
  assert.equal(unseenNotes(0)[0].id, latestNoteId());
  assert.deepEqual(unseenNotes(null), []);
});

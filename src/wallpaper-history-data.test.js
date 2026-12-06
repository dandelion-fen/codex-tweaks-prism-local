import test from "node:test";
import assert from "node:assert/strict";
import { HISTORY_LIMITS, normalizeHistoryIndex, mergeHistoryIndex } from "./wallpaper-history-data.js";

const entry = (n, bytes = 100) => ({id: n.toString(16).padStart(64, "0"), name: `image-${n}`, width: 640, height: 360,
  bytes, category: "fj", thumbnail: new Blob(["thumbnail"], {type: "image/webp"}), savedAt: "2026-12-06T10:00:00.000Z"});

test("random history keeps newest distinct records and deduplicates by image hash", () => {
  const previous = [entry(3), entry(2), entry(1)];
  const updated = {...entry(2), savedAt: "2026-12-06T11:00:00.000Z"};
  const merged = mergeHistoryIndex(previous, updated);
  assert.deepEqual(merged.entries.map(item => item.id), [entry(2).id, entry(3).id, entry(1).id]);
  assert.equal(merged.entries[0].savedAt, updated.savedAt);
  assert.deepEqual(merged.removed, []);
});

test("random history evicts oldest on item and combined image/thumbnail byte limits", () => {
  const previous = Array.from({length: HISTORY_LIMITS.items}, (_, i) => entry(30 - i));
  const limited = mergeHistoryIndex(previous, entry(31));
  assert.equal(limited.entries.length, 30);
  assert.deepEqual(limited.removed, [entry(1).id]);
  const large = [entry(3, 20 * 1024 * 1024), entry(2, 20 * 1024 * 1024), entry(1, 20 * 1024 * 1024)];
  const bySize = mergeHistoryIndex(large, entry(4, 20 * 1024 * 1024));
  assert.equal(bySize.entries.length, 3);
  assert.deepEqual(bySize.removed, [entry(1).id]);
  assert(bySize.entries.reduce((sum, item) => sum + item.bytes + item.thumbnail.size, 0) <= HISTORY_LIMITS.bytes);
});

test("invalid history metadata and duplicate IDs cannot be used for restoration", () => {
  assert.deepEqual(normalizeHistoryIndex(null), []);
  assert.deepEqual(normalizeHistoryIndex([entry(1)]), [entry(1)]);
  for (const patch of [{id: "../wallpaper"}, {bytes: -1}, {bytes: 21 * 1024 * 1024}, {width: 0},
    {height: 1000000}, {savedAt: "invalid"}, {thumbnail: new Blob(["svg"], {type: "image/svg+xml"})}]) {
    assert.throws(() => normalizeHistoryIndex([{...entry(1), ...patch}]));
  }
  assert.throws(() => normalizeHistoryIndex([entry(1), entry(1)]));
  assert.throws(() => normalizeHistoryIndex(Array.from({length: 31}, (_, i) => entry(i))));
});

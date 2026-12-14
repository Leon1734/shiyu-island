const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../public/logic.js');
const Store = require('../public/progress-store.js');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/poems.js'), 'utf8'), context);
const poems = Array.from(context.window.POEMS);
const KEY = 'shiyu.progress.v1';
function storage() {
  const data = new Map();
  return { data, writes: 0, getItem: key => data.get(key) ?? null, setItem(key, value) { this.writes++; data.set(key, String(value)); } };
}

const disk = storage(), a = Store.create(disk, poems), b = Store.create(disk, poems);
let first = a.read(), second = b.read();
first.records.p01 = { read: true };
first = a.save(first).state;
second.records.p02 = { understood: true };
second = b.save(second).state;
assert(second.records.p01.read && second.records.p02.understood, 'stale tab must retain the other poem');
first = a.sync(first, disk.getItem(KEY)).state;
assert(first.records.p02.understood, 'storage event merges without losing active work');
const writes = disk.writes;
a.sync(first, disk.getItem(KEY));
assert.equal(disk.writes, writes, 'same storage event must not trigger write ping-pong');
first.favoriteChanges.p01 = { selected: true, at: a.stamp(first) };
first = a.save(first).state;
const staleFavorite = structuredClone(first);
first.favoriteChanges.p01 = { selected: false, at: a.stamp(first) };
first = a.save(first).state;
const combined = b.save(staleFavorite).state;
assert(!combined.favorites.includes('p01'), 'stale tab must not resurrect a removed favorite');

const reset = a.reset(first);
assert(reset.saved && !reset.state.records.p01, 'reset starts a new notebook');
assert(a.backup().records.p01.read, 'reset keeps a recoverable backup');
const staleAfterReset = b.save(second).state;
assert.deepEqual(staleAfterReset.records, {}, 'old tab must not repopulate a reset notebook');
const restored = L.importProgress(reset.state, a.backup(), poems, a.stamp(reset.state));
assert(restored.records.p01.read && restored.records.p02.understood, 'explicit restore works across generations');
assert.equal(restored.resetAt, reset.state.resetAt);

const corruptDisk = storage();
corruptDisk.setItem(KEY, '{broken-json');
const recovery = Store.create(corruptDisk, poems);
const empty = recovery.read();
assert.equal(recovery.issue, 'recovered', 'corrupt progress read must report recovered issue');
assert(recovery.recoveryKey && recovery.recoveryKey.startsWith(`${KEY}.recovery.`));
assert.equal(corruptDisk.getItem(KEY), '{broken-json', 'reading corruption must not overwrite original');
const writesAfterRecovery = corruptDisk.writes;
assert.equal(corruptDisk.getItem(recovery.recoveryKey), '{broken-json', 'recoveryKey must yield exact unmodified corrupt text');
assert.equal(corruptDisk.writes, writesAfterRecovery, 'reading recoveryKey must be read-only without extra writes');
empty.records.p01 = { read: true };
assert(recovery.save(empty).saved, 'can continue only after preserving corrupt original');
assert.equal(recovery.issue, 'recovered', 'saving new progress keeps recovered diagnostic state');
const writesAfterSave = corruptDisk.writes;
assert.equal(corruptDisk.getItem(recovery.recoveryKey), '{broken-json', 'saving new progress must not overwrite preserved original');
assert.equal(corruptDisk.writes, writesAfterSave, 're-reading recoveryKey after save must not write');

const fullDisk = storage();
fullDisk.setItem(KEY, '{broken-json');
fullDisk.setItem = () => { throw new Error('QuotaExceededError'); };
const blocked = Store.create(fullDisk, poems);
const inMemory = blocked.read();
inMemory.records.p02 = { read: true };
assert.equal(blocked.save(inMemory).saved, false);
assert.equal(fullDisk.getItem(KEY), '{broken-json', 'failed recovery must never replace the original');
const noDisk = Store.create(null, poems);
const memoryState = noDisk.read(); memoryState.records.p01 = { read: true };
assert(noDisk.save(memoryState).state.records.p01.read, 'memory mode remains usable');
assert.equal(noDisk.save(memoryState).saved, false);

const failedResetDisk = storage(), resetStore = Store.create(failedResetDisk, poems);
let prior = L.initial(); prior.records.p03 = { read: true }; prior = resetStore.save(prior).state;
const before = failedResetDisk.getItem(KEY), normalWrite = failedResetDisk.setItem;
failedResetDisk.setItem = function(key, value) { if (key === KEY) throw new Error('QuotaExceededError'); normalWrite.call(this, key, value); };
assert.equal(resetStore.reset(prior).saved, false);
assert.equal(failedResetDisk.getItem(KEY), before, 'failed reset keeps the saved notebook');

const days = Array.from({ length: 500 }, (_, index) => new Date(Date.UTC(2024, 0, 1) + index * 86400000).toISOString().slice(0, 10));
assert.equal(L.sanitize({ visits: days }, poems).visits.length, 500, 'long-term history must not truncate at 365 days');
const old = { version: 1, records: { p01: { mastered: true, reviewed: 1, due: '2026-10-24', lastReviewed: '2026-10-21' } }, favorites: ['p01'] };
const newer = { version: 1, records: { p01: { mastered: true, reviewed: 2, due: '2026-10-30', lastReviewed: '2026-10-23' } } };
assert.equal(L.mergeProgress(newer, old, poems).records.p01.due, '2026-10-30', 'stale backup must not rewind review date');
assert.equal(L.mergeProgress(old, newer, poems).records.p01.due, '2026-10-30', 'review merge must be symmetric');

for (const length of [4, 6, 7, 8]) {
  for (const random of [() => 0, () => 0.999, Math.random]) {
    const order = L.puzzleOrder(length, random);
    assert.equal(new Set(order).size, length);
    assert(!order.every((value, index) => value === index), 'initial puzzle must actually be shuffled');
    assert.equal(L.checkPuzzle(order, length).correct, false);
    assert.equal(L.checkPuzzle([...order].sort((a,b) => a-b), length).correct, true);
  }
}
assert.equal(L.checkPuzzle([0, 1, 1, 3], 4).complete, false);
const withPuzzle = L.initial();
withPuzzle.session = { poemId:'p01', view:'puzzle', step:2, at:123, puzzle:{order:[2,0,3,1],selected:[0,1],hint:true,checked:false} };
assert.deepEqual(L.sanitize(withPuzzle, poems).session.puzzle.selected, [0,1]);
assert.equal(L.sanitize(withPuzzle, poems).session.puzzle.hint, true);
withPuzzle.session.puzzle.order = [0,0,1,2];
assert.equal(L.sanitize(withPuzzle, poems).session.puzzle, undefined);
const extreme = L.sanitize({favoriteChanges:{p01:{selected:true,at:Number.MAX_SAFE_INTEGER}},resetAt:Number.MAX_SAFE_INTEGER,settingsUpdatedAt:Infinity}, poems);
assert.equal(extreme.favoriteChanges.p01.at,0);
assert.equal(extreme.resetAt,0,'corrupt future timestamps must not freeze future writes');
console.log('PASS: multi-tab merges, favorite removals, reset generation, corruption recovery, quota protection, legacy backup migration, 500-day history, review ordering, resumable puzzles.');

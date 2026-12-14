(function (root) {
  'use strict';
  const Logic = typeof module === 'object' ? require('./logic.js') : root.PoetryLogic;
  const ordered = value => Array.isArray(value) ? value.map(ordered) : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, ordered(value[key])])) : value;
  const encode = value => JSON.stringify(ordered(value));

  function create(storage, poems, { key = 'shiyu.progress.v1', clock = Date.now } = {}) {
    const observationKey = key + '.observations';
    const checkpointKey = key + '.checkpoint';
    let issue = '', recoveryKey = '', lastStamp = 0;
    const safeGet = name => {
      if (!storage) { issue = 'unavailable'; return null; }
      try { return storage.getItem(name); } catch { issue = 'unavailable'; return null; }
    };
    function stamp(state = {}) {
      const changes = [...Object.values(state.favoriteChanges || {}), ...Object.values(state.puzzleDrafts || {}), ...Object.values(state.records || {}).map(record => record.observation || {})].map(change => change.at || 0);
      lastStamp = Math.max(lastStamp + 1, clock(), state.resetAt || 0, state.settingsUpdatedAt || 0, state.session?.at || 0, ...changes) + 1;
      return lastStamp;
    }
    function decode(raw) {
      if (raw === null) return Logic.initial();
      const value = JSON.parse(raw);
      if (!value || value.version !== 1 || !value.records || typeof value.records !== 'object' || Array.isArray(value.records)) throw new Error('invalid-progress');
      return Logic.sanitize(value, poems);
    }
    function preserve(raw, name = key) {
      if (!storage) return false;
      try {
        if (recoveryKey && storage.getItem(recoveryKey) === raw) return true;
        recoveryKey = name + '.recovery.' + stamp();
        storage.setItem(recoveryKey, raw);
        issue = 'recovered';
        return true;
      } catch { issue = 'blocked'; return false; }
    }
    function withObservations(state) {
      const raw = safeGet(observationKey);
      if (raw === null) return state;
      try {
        const saved = decode(raw);
        if (saved.resetAt !== state.resetAt) return state;
        const extra = { ...Logic.initial(), resetAt:saved.resetAt, records:Object.fromEntries(Object.entries(saved.records).filter(([, record]) => record.observation).map(([id, record]) => [id, { observation:record.observation }])) };
        return Logic.mergeProgress(state, extra, poems);
      } catch { preserve(raw, observationKey); return state; }
    }
    function withCheckpoint(state) {
      const raw = safeGet(checkpointKey);
      if (raw === null) return state;
      try {
        const checkpoint = decode(raw);
        if (checkpoint.resetAt !== state.resetAt) return state;
        if (checkpoint.settingsUpdatedAt === state.settingsUpdatedAt && checkpoint.age === '2–3') state = { ...state, age:'2–3' };
        return Logic.mergeProgress(state, checkpoint, poems);
      } catch { preserve(raw, checkpointKey); return state; }
    }
    function read() {
      const raw = safeGet(key);
      let state;
      try { state = decode(raw); } catch { preserve(raw); state = Logic.initial(); }
      return withCheckpoint(withObservations(state));
    }
    function save(next) {
      const raw = safeGet(key);
      let latest;
      try { latest = decode(raw); } catch {
        if (!preserve(raw)) return { state: Logic.sanitize(next, poems), saved: false };
        latest = Logic.initial();
      }
      const state = Logic.mergeProgress(next, withCheckpoint(withObservations(latest)), poems);
      try {
        if (!storage || issue === 'blocked') throw new Error('unavailable');
        // Older open tabs strip unknown fields from the main notebook; keep observations recoverable.
        const records = Object.fromEntries(Object.entries(state.records).filter(([, record]) => record.observation).map(([id, record]) => [id, { observation:record.observation }]));
        const previous = safeGet(observationKey);
        if (Object.keys(records).length || previous !== null) {
          const observations = encode({ version:1, resetAt:state.resetAt, records });
          if (observations !== previous) storage.setItem(observationKey, observations);
        }
        const data = encode(state);
        // A previous app version may not know newly added poem IDs; keep a current-format checkpoint.
        if (safeGet(checkpointKey) !== data) storage.setItem(checkpointKey, data);
        if (data !== raw) storage.setItem(key, data);
        if (issue === 'unavailable') issue = '';
        return { state, saved: true };
      } catch { if (issue !== 'blocked') issue = 'unavailable'; return { state, saved: false }; }
    }
    function reset(current) {
      const merged = Logic.mergeProgress(current, read(), poems);
      const next = { ...Logic.initial(), age: merged.age, preferences: merged.preferences, settingsUpdatedAt: merged.settingsUpdatedAt, resetAt: stamp(merged) };
      try {
        if (!storage || issue === 'blocked') throw new Error('unavailable');
        storage.setItem(key + '.backup', encode(merged));
        storage.setItem(key, encode(next));
        return { state: next, saved: true };
      } catch { issue = 'unavailable'; return { state: merged, saved: false }; }
    }
    function sync(current, raw) {
      if (raw === null) return { state: current, saved: false };
      try { return save(Logic.mergeProgress(current, decode(raw), poems)); }
      catch { issue = 'blocked'; return { state: current, saved: false }; }
    }
    function backup() {
      const raw = safeGet(key + '.backup');
      if (!raw) return null;
      try { return decode(raw); } catch { return null; }
    }
    return { key, read, save, reset, sync, backup, stamp, get issue() { return issue; }, get recoveryKey() { return recoveryKey; } };
  }
  if (typeof module === 'object') module.exports = { create }; else root.ProgressStore = { create };
})(typeof window === 'object' ? window : globalThis);

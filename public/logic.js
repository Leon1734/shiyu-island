(function (root) {
  'use strict';
  const DAY = 86400000;
  const ages = ['2–3', '4–6', '7–9', '10–12'];
  const localDay = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const dayNumber = value => {
    const [year, month, day] = value.split('-').map(Number);
    return Math.floor(Date.UTC(year, month - 1, day) / DAY);
  };
  const validDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(dayNumber(value) * DAY).toISOString().slice(0, 10) === value;
  const timestamp = value => Number.isSafeInteger(value) && value >= 0 && value <= Date.now() + DAY ? value : 0;
  const initial = () => ({
    version: 1, age: '7–9', favorites: [], favoriteChanges: {}, records: {}, visits: [],
    lastPoem: 'p01', session: null, puzzleDrafts: {}, settingsUpdatedAt: 0, resetAt: 0,
    preferences: { pinyin: 'auto', fontSize: 28, slowSpeech: true },
  });

  function sanitizePuzzle(puzzle, size) {
    if (!puzzle || !Array.isArray(puzzle.order) || puzzle.order.length !== size || new Set(puzzle.order).size !== size || !puzzle.order.every(n => Number.isInteger(n) && n >= 0 && n < size)) return null;
    const selected = Array.isArray(puzzle.selected) ? [...new Set(puzzle.selected.filter(n => Number.isInteger(n) && n >= 0 && n < size))] : [];
    return { order: [...puzzle.order], selected, hint: puzzle.hint === true, checked: puzzle.checked === true && selected.length === size };
  }

  function sanitizeObservation(value) {
    if (!value || typeof value.done !== 'boolean' || (value.done && !validDay(value.on))) return null;
    return { done:value.done, on:value.done ? value.on : null, at:timestamp(value.at) };
  }

  function sanitize(value, poems) {
    const base = initial(), ids = new Set(poems.map(poem => poem.id));
    if (!value || typeof value !== 'object') return base;
    base.age = ages.includes(value.age) ? value.age : base.age;
    base.settingsUpdatedAt = timestamp(value.settingsUpdatedAt);
    base.resetAt = timestamp(value.resetAt);
    base.lastPoem = ids.has(value.lastPoem) ? value.lastPoem : base.lastPoem;
    base.visits = Array.isArray(value.visits) ? [...new Set(value.visits.filter(validDay))].sort() : [];
    for (const id of Array.isArray(value.favorites) ? value.favorites : []) {
      if (ids.has(id)) base.favoriteChanges[id] = { selected: true, at: 0 };
    }
    if (value.favoriteChanges && typeof value.favoriteChanges === 'object') {
      for (const [id, change] of Object.entries(value.favoriteChanges)) {
        if (ids.has(id) && change && typeof change.selected === 'boolean') {
          base.favoriteChanges[id] = { selected: change.selected, at: timestamp(change.at) };
        }
      }
    }
    base.favorites = Object.keys(base.favoriteChanges).filter(id => base.favoriteChanges[id].selected).sort();
    if (value.records && typeof value.records === 'object') {
      for (const [id, record] of Object.entries(value.records)) {
        if (!ids.has(id) || !record || typeof record !== 'object') continue;
        base.records[id] = {
          read: record.read === true, understood: record.understood === true,
          mastered: record.mastered === true, puzzleSolved: record.puzzleSolved === true,
          reviewed: Math.max(0, Math.min(100, Math.floor(Number(record.reviewed) || 0))),
          due: validDay(record.due) ? record.due : null,
          lastReviewed: validDay(record.lastReviewed) ? record.lastReviewed : null,
          observation: sanitizeObservation(record.observation),
        };
      }
    }
    if (value.puzzleDrafts && typeof value.puzzleDrafts === 'object') {
      for (const [id, draft] of Object.entries(value.puzzleDrafts)) {
        if (!ids.has(id)) continue;
        const clean = sanitizePuzzle(draft, poems.find(poem => poem.id === id).lines.length);
        if (clean) base.puzzleDrafts[id] = { ...clean, at: timestamp(draft.at) };
      }
    }
    const session = value.session;
    if (session && ids.has(session.poemId) && Number.isInteger(session.step) && session.step >= 0 && session.step <= 2) {
      base.session = { poemId: session.poemId, step: session.step, view: session.view === 'puzzle' ? 'puzzle' : 'learn', at: timestamp(session.at) };
      const clean = sanitizePuzzle(session.puzzle, poems.find(poem => poem.id === session.poemId).lines.length);
      if (clean) base.session.puzzle = clean;
      if (clean && base.session.view === 'puzzle' && (!base.puzzleDrafts[session.poemId] || base.puzzleDrafts[session.poemId].at < base.session.at)) base.puzzleDrafts[session.poemId] = { ...clean, at: base.session.at };
      base.lastPoem = session.poemId;
    }
    const preferences = value.preferences || {};
    if (['auto', 'on', 'off'].includes(preferences.pinyin)) base.preferences.pinyin = preferences.pinyin;
    if (Number.isFinite(preferences.fontSize)) base.preferences.fontSize = Math.max(22, Math.min(38, preferences.fontSize));
    if (typeof preferences.slowSpeech === 'boolean') base.preferences.slowSpeech = preferences.slowSpeech;
    return base;
  }

  function filterPoems(poems, { query = '', theme = '全部', level = 0, favorites = null } = {}) {
    const text = query.trim().toLowerCase();
    return poems.filter(poem =>
      (theme === '全部' || poem.themes.includes(theme)) &&
      (!level || poem.level === Number(level)) &&
      (!favorites || favorites.includes(poem.id)) &&
      (!text || [poem.title, poem.author, ...poem.lines, ...poem.themes].join(' ').toLowerCase().includes(text)));
  }

  function nextReview(today, count) {
    const date = new Date(dayNumber(today) * DAY);
    date.setUTCDate(date.getUTCDate() + [1, 3, 7, 14, 30][Math.min(Math.max(count, 0), 4)]);
    return date.toISOString().slice(0, 10);
  }

  function completeReview(previous, today) {
    if (previous.mastered && previous.lastReviewed === today) return previous;
    const reviewed = previous.mastered ? Math.min((previous.reviewed || 0) + 1, 100) : 0;
    return { ...previous, mastered: true, reviewed, lastReviewed: today, due: nextReview(today, reviewed) };
  }

  function mergeRecord(a = {}, b = {}) {
    // The newer review owns its interval; an older backup cannot undo it.
    const order = String(a.lastReviewed || '').localeCompare(String(b.lastReviewed || '')) || (a.reviewed || 0) - (b.reviewed || 0);
    const newer = order >= 0 ? a : b;
    const observation = [a.observation, b.observation].filter(Boolean).sort((x, y) => y.at - x.at || Number(x.done) - Number(y.done))[0] || null;
    return {
      read: a.read || b.read || false, understood: a.understood || b.understood || false,
      mastered: a.mastered || b.mastered || false, puzzleSolved: a.puzzleSolved || b.puzzleSolved || false,
      reviewed: newer.reviewed || 0, lastReviewed: newer.lastReviewed || null,
      observation,
      due: order === 0 ? [a.due, b.due].filter(Boolean).sort()[0] || null : newer.due || (newer.lastReviewed ? nextReview(newer.lastReviewed, newer.reviewed || 0) : null),
    };
  }

  function mergeProgress(current, incoming, poems) {
    const a = sanitize(current, poems), b = sanitize(incoming, poems);
    if (a.resetAt !== b.resetAt) return a.resetAt > b.resetAt ? a : b;
    for (const [id, change] of Object.entries(b.favoriteChanges)) {
      const old = a.favoriteChanges[id];
      if (!old || change.at > old.at || (change.at === old.at && !change.selected)) a.favoriteChanges[id] = change;
    }
    a.favorites = Object.keys(a.favoriteChanges).filter(id => a.favoriteChanges[id].selected).sort();
    a.visits = [...new Set([...a.visits, ...b.visits])].sort();
    for (const [id, record] of Object.entries(b.records)) a.records[id] = mergeRecord(a.records[id], record);
    for (const [id, draft] of Object.entries(b.puzzleDrafts)) {
      if (!a.puzzleDrafts[id] || draft.at > a.puzzleDrafts[id].at) a.puzzleDrafts[id] = draft;
    }
    if (b.settingsUpdatedAt > a.settingsUpdatedAt) {
      a.age = b.age; a.preferences = b.preferences; a.settingsUpdatedAt = b.settingsUpdatedAt;
    }
    if (b.session && (!a.session || b.session.at > a.session.at)) a.session = b.session;
    if (a.session) a.lastPoem = a.session.poemId;
    return a;
  }

  function importProgress(current, incoming, poems, at) {
    const a = sanitize(current, poems), b = sanitize(incoming, poems);
    // An explicit import adds to the current notebook, including after a reset.
    b.resetAt = a.resetAt;
    b.favoriteChanges = Object.fromEntries(b.favorites.map(id => [id, { selected: true, at }]));
    b.settingsUpdatedAt = 0;
    return mergeProgress(a, b, poems);
  }

  function maskLine(line, mode, revealed = []) {
    return Array.from(line).map((char, index) => ({
      char, hidden: /[\u3400-\u9fff]/.test(char) && !revealed.includes(index) && (mode === 2 || (mode === 1 && index % 2 === 1)),
    }));
  }

  function puzzleOrder(length, random = Math.random) {
    const order = Array.from({ length }, (_, index) => index);
    for (let i = length - 1; i > 0; i--) {
      const j = Math.min(i, Math.max(0, Math.floor(random() * (i + 1))));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (length > 1 && order.every((value, index) => value === index)) order.push(order.shift());
    return order;
  }

  function checkPuzzle(order, length) {
    const complete = order.length === length && new Set(order).size === length;
    return { complete, correct: complete && order.every((value, index) => value === index), matches: order.map((value, index) => value === index) };
  }

  const api = { ages, localDay, dayNumber, validDay, initial, sanitize, filterPoems, nextReview, completeReview, mergeProgress, importProgress, maskLine, puzzleOrder, checkPuzzle };
  if (typeof module === 'object') module.exports = api; else root.PoetryLogic = api;
})(typeof window === 'object' ? window : globalThis);

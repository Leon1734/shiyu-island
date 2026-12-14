const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const P = require('../public/pronunciation.js');
const poemsSource = fs.readFileSync(path.join(__dirname, '../public/poems.js'), 'utf8');
const anthologyDataSource = fs.readFileSync(path.join(__dirname, '../public/anthology-data.js'), 'utf8');
const classicsDataSource = fs.readFileSync(path.join(__dirname, '../public/classics-data.js'), 'utf8');
const pronSource = fs.readFileSync(path.join(__dirname, '../public/pronunciation.js'), 'utf8');
const anthologySource = fs.readFileSync(path.join(__dirname, '../public/anthology.js'), 'utf8');
const appSource = fs.readFileSync(path.join(__dirname, '../public/app.js'), 'utf8');

const context = { window: {} };
vm.runInNewContext(poemsSource, context);
vm.runInNewContext(anthologyDataSource, context);
vm.runInNewContext(classicsDataSource, context);
const poems = JSON.parse(JSON.stringify(context.window.POEMS));
const anthology = JSON.parse(JSON.stringify(context.window.POETRY_ANTHOLOGY));
const classics = JSON.parse(JSON.stringify(context.window.POETRY_CLASSICS));
const readingItems = [...anthology, ...classics];
const beforePoems = JSON.stringify(poems);
const beforeAnthology = JSON.stringify(anthology);
const beforeClassics = JSON.stringify(classics);

// 0. Exports & constants
assert.deepEqual(P.kinds, {
  polyphone: '多音字',
  norm: '现代规范音',
  misread: '易读错',
  caution: '注音提醒',
});
assert.equal(typeof P.entries, 'object');
assert.equal(Object.keys(P.entries).length, 18);
assert.equal(typeof P.anthologyEntries, 'object');
assert.equal(Object.keys(P.anthologyEntries).length, 32);
for (const fn of ['sourcePinyin', 'list', 'all', 'summary', 'view', 'listAnthology', 'summaryAnthology', 'viewAnthology']) {
  assert.equal(typeof P[fn], 'function', `PoetryPronunciation.${fn} must be a function`);
}

// (a) summary & caution count
assert.equal(poems.length, 30, 'public/poems.js must keep 30 poems');
assert.deepEqual(P.summary(poems), {
  poemsWithNotes: 18,
  totalNotes: 28,
  cautionNotes: 2,
});
const allItems = P.all(poems);
assert.equal(allItems.length, 28, 'P.all(poems) must return 28 entries');
const cautionItems = allItems.filter(item => item.kind === 'caution');
assert.equal(cautionItems.length, 2, 'must have exactly 2 caution entries');
assert.deepEqual(
  cautionItems.map(item => `${item.poemId}:${item.char}`).sort(),
  ['p13:为', 'p30:尽']
);

// (b) Exact char/index/word/sourcePinyin verification across all 28 entries
let checkedCount = 0;
let poemsWithCount = 0;
const poemsWithoutNotes = [];

for (const poem of poems) {
  const items = P.list(poem);
  if (items.length === 0) {
    poemsWithoutNotes.push(poem);
    continue;
  }
  poemsWithCount++;
  const panelHtml = P.view({ poem, age: '7–9' });
  assert(panelHtml.includes('id="pron-panel"'), `${poem.id} view() must render #pron-panel`);
  assert(panelHtml.includes(`data-poem="${poem.id}"`), `${poem.id} view() must include data-poem`);

  let poemHasCaution = false;
  for (const item of items) {
    checkedCount++;
    assert.equal(item.poemId, poem.id, `${poem.id} item.poemId mismatch`);
    assert(item.kind in P.kinds, `${poem.id} invalid kind ${item.kind}`);
    assert(typeof item.reading === 'string' && item.reading.trim().length > 0, `${poem.id} reading must be non-empty`);
    assert(typeof item.reason === 'string' && item.reason.trim().length > 0, `${poem.id} reason must be non-empty`);

    const expectedContext = item.scope === 'title' ? poem.title : poem.lines[item.line];
    assert.equal(typeof expectedContext, 'string', `${poem.id} context must exist`);
    assert.equal(item.context, expectedContext, `${poem.id} context mismatch`);

    const chars = Array.from(expectedContext);
    assert(
      Number.isInteger(item.index) && item.index >= 0 && item.index < chars.length,
      `${poem.id} index ${item.index} out of range`
    );
    assert.equal(item.char, chars[item.index], `${poem.id} char at index ${item.index} mismatch`);
    assert(
      typeof item.word === 'string' && item.word.includes(item.char) && expectedContext.includes(item.word),
      `${poem.id} word "${item.word}" must contain "${item.char}" and exist in "${expectedContext}"`
    );

    const expectedPinyin = item.scope === 'title'
      ? poem.titlePinyin.trim().split(/\s+/)[item.index]
      : poem.pinyin[item.line]?.[item.index];
    assert(typeof expectedPinyin === 'string' && expectedPinyin.length > 0, `${poem.id} sourcePinyin must be non-empty`);
    assert.equal(item.sourcePinyin, expectedPinyin, `${poem.id} sourcePinyin must match poems.js`);
    assert.equal(P.sourcePinyin(poem, item), expectedPinyin, `${poem.id} P.sourcePinyin helper mismatch`);

    if (item.kind === 'caution') {
      poemHasCaution = true;
      assert.equal(item.matchesSource, false, `${poem.id} caution item must report matchesSource === false`);
      assert.notEqual(item.sourcePinyin, item.reading, `${poem.id} caution item sourcePinyin differs from reading`);
      assert(panelHtml.includes('class="pron-caution"'), `${poem.id} caution view() must render .pron-caution`);
      assert(panelHtml.includes('pron-kind-caution'), `${poem.id} caution view() must render .pron-kind-caution`);
      assert(panelHtml.includes(item.sourcePinyin), `${poem.id} caution view() must display sourcePinyin`);
      assert(panelHtml.includes(item.reading), `${poem.id} caution view() must display recommended reading`);
    } else {
      assert.equal(item.matchesSource, true, `${poem.id}:${item.char} non-caution item must match sourcePinyin`);
      assert.equal(item.sourcePinyin, item.reading, `${poem.id}:${item.char} sourcePinyin must equal reading`);
    }
  }
  if (!poemHasCaution) {
    assert(!panelHtml.includes('class="pron-caution"'), `${poem.id} matching entries must not show .pron-caution`);
  }
}

assert.equal(poemsWithCount, 18);
assert.equal(checkedCount, 28);

// Verify sourcePinyin defensive guards and mismatch trigger on cloned poem
assert.equal(P.sourcePinyin(null, { scope: 'line', line: 0, index: 0 }), '');
assert.equal(P.sourcePinyin(poems[0], null), '');
assert.equal(P.sourcePinyin(poems[0], { scope: 'line', line: 99, index: 0 }), '');
assert.equal(P.sourcePinyin(poems[0], { scope: 'title', index: 99 }), '');
assert.equal(P.sourcePinyin(poems[0], { scope: 'unknown', index: 0 }), '');

const p02Clone = structuredClone(poems.find(p => p.id === 'p02'));
p02Clone.pinyin[1][0] = 'qǔ';
assert.equal(P.list(p02Clone)[0].matchesSource, false);
assert(P.view({ poem: p02Clone, age: '7–9' }).includes('class="pron-caution"'));

// (c) 12 poems without notes return [] and ''
assert.equal(poemsWithoutNotes.length, 12, 'must have exactly 12 poems without pronunciation notes');
const p03 = poems.find(p => p.id === 'p03');
assert(poemsWithoutNotes.some(p => p.id === 'p03'), 'p03《静夜思》must be in the 12 poems without notes');
assert.deepEqual(P.list(p03), []);
assert.equal(P.view({ poem: p03, age: '7–9' }), '');
for (const poem of poemsWithoutNotes) {
  assert.deepEqual(P.list(poem), [], `${poem.id} list(poem) must be []`);
  assert.equal(P.view({ poem, age: '7–9' }), '', `${poem.id} view() must be ''`);
}
assert.deepEqual(P.list(null), []);
assert.equal(P.view({ poem: null, age: '7–9' }), '');

// (d) All 4 age groups include pressure-free & non-textbook boundary guidance and no progress buttons
const p13 = poems.find(p => p.id === 'p13');
for (const age of ['2–3', '4–6', '7–9', '10–12']) {
  const html = P.view({ poem: p13, age });
  assert(html.includes('id="pron-panel"'));
  assert(html.includes('pron-list'));
  assert(!/data-action="(?:mastered|understood|read|observe)"/.test(html), `${age} view() must not contain progress buttons`);
  assert(!/data-observe=|data-fav=/.test(html), `${age} view() must not contain observe or fav controls`);
  if (age === '2–3' || age === '4–6') {
    assert(/不要求/.test(html) && /家长参考|陪读参考/.test(html), `${age} view() must include parent-reference and no-memorization notice`);
  } else {
    assert(/通用规范/.test(html) && /非教材|审校/.test(html), `${age} view() must include modern standard & non-textbook notice`);
    assert(/不计分/.test(html) && /不写入足迹/.test(html), `${age} view() must include no-score & no-footprint notice`);
  }
}
assert(P.view({ poem: p13, age: 'unknown' }).includes('id="pron-panel"'));

// (e) XSS escaping
const hostileP13 = structuredClone(p13);
hostileP13.pinyin[0][4] = '<script>alert("py")</script>" onmouseover="alert(1)';
const hostileHtml = P.view({ poem: hostileP13, age: '<script>alert("age")</script>' });
assert(!hostileHtml.includes('<script>'), 'view() must escape <script> in sourcePinyin/age');
assert(hostileHtml.includes('&lt;script&gt;'), 'view() must output escaped &lt;script&gt;');
assert(!/\sonmouseover="alert\(1\)"/.test(hostileHtml), 'view() must escape attribute breakout payloads');

const hostileP02 = structuredClone(poems.find(p => p.id === 'p02'));
hostileP02.pinyin[1][0] = '<script>alert("p02")</script>&\'onclick="alert(2)"';
const hostileHtml2 = P.view({ poem: hostileP02, age: '4–6' });
assert(!hostileHtml2.includes('<script>'));
assert(hostileHtml2.includes('&lt;script&gt;'));

// (f) Static & isolation verification
assert.equal(JSON.stringify(poems), beforePoems, 'PoetryPronunciation must never mutate poems data');
assert(!/localStorage|ProgressStore|data-action="(?:mastered|understood|read)"/.test(pronSource), 'pronunciation.js must not access storage or learning actions');
assert(/\bPoetryPronunciation\b/.test(appSource), 'app.js must wire PoetryPronunciation');

function extractFunctionBody(source, fnName) {
  const idx = source.search(new RegExp(`function\\s+${fnName}\\s*\\(`));
  if (idx < 0) return '';
  const open = source.indexOf('{', idx);
  if (open < 0) return '';
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(idx, i + 1);
    }
  }
  return '';
}

const enrichBody = extractFunctionBody(appSource, 'enrichView');
assert(enrichBody, 'app.js must define enrichView');
const pronViewCalls = appSource.match(/[^\n;]*\b(?:PoetryPronunciation|Pronunciation)\s*\.\s*view\s*\(/g) || [];
assert(pronViewCalls.length > 0, 'app.js must call Pronunciation.view()');
for (const callLine of pronViewCalls) {
  const guardedInline = /step\s*(?:!==\s*2|<\s*2|===\s*0|===\s*1)/.test(callLine);
  const guardedInEnrich = enrichBody.includes(callLine.trim()) &&
    /if\s*\(\s*step\s*(?:!==\s*2|<\s*2)\s*\)\s*(?:\{[\s\S]*?)?(?:PoetryPronunciation|Pronunciation)\s*\.\s*view\s*\(/.test(enrichBody);
  assert(
    guardedInline || guardedInEnrich,
    `Pronunciation.view() in app.js must be guarded against step===2: ${callLine.trim()}`
  );
}

const renderBody = extractFunctionBody(appSource, 'render');
assert(renderBody.includes('#pron-panel'), 'render() must preserve #pron-panel open state across re-renders');
assert(!/\b(?:save|mark|remember|preferences)\s*\([^)]*pron/i.test(appSource), 'pronunciation must never call save/mark/remember/preferences');
assert(!/state\.[a-zA-Z0-9_]*\s*=\s*[^;\n]*\bpron/i.test(appSource), 'pronunciation must never write into persisted state');

// (g) v0.21.0 + v0.24.0 + v0.25.0: Anthology + Classics direct entries (32 works: 14 Tang/Song + 18 Classics, 72 entries, 22 cautions) exact verification
assert.equal(anthology.length, 628, 'public/anthology-data.js must have 628 works');
assert.equal(classics.length, 30, 'public/classics-data.js must have 30 classics');
assert.equal(readingItems.length, 658, 'combined anthology+classics pool must have 658 works');
const directIds = Object.keys(P.anthologyEntries);
assert.equal(directIds.length, 32, 'anthologyEntries must cover 32 direct works (14 Tang/Song + 18 Classics)');
assert.equal(directIds.filter(id => !id.startsWith('c')).length, 14, 'anthologyEntries must include 14 Tang/Song works');
assert.equal(directIds.filter(id => id.startsWith('c')).length, 18, 'anthologyEntries must include 18 Classics works');

let directChecked = 0;
let directCautions = 0;
for (const id of directIds) {
  const item = readingItems.find(x => x.id === id);
  assert(item, `anthologyEntries id ${id} must exist in anthology-data.js or classics-data.js`);
  const notes = P.listAnthology(item, poems);
  assert.equal(notes.length, P.anthologyEntries[id].length, `${id} listAnthology length mismatch`);

  for (const note of notes) {
    directChecked++;
    assert.equal(note.poemId, id, `${id} note.poemId mismatch`);
    assert.equal(note.source, 'anthology', `${id} direct entry must have source: 'anthology'`);
    assert.equal(Object.hasOwn(note, 'curatedId'), false, `${id} direct entry must not carry curatedId reuse field`);
    assert(note.kind in P.kinds, `${id} invalid kind ${note.kind}`);
    assert(typeof note.reading === 'string' && note.reading.trim().length > 0, `${id} reading must be non-empty`);
    assert(typeof note.reason === 'string' && note.reason.trim().length > 0, `${id} reason must be non-empty`);

    const expectedContext = note.scope === 'title' ? item.title : item.lines[note.line];
    assert.equal(typeof expectedContext, 'string', `${id} context must exist`);
    assert.equal(note.context, expectedContext, `${id} context mismatch`);

    const chars = Array.from(expectedContext);
    assert(
      Number.isInteger(note.index) && note.index >= 0 && note.index < chars.length,
      `${id} index ${note.index} out of range`
    );
    assert.equal(note.char, chars[note.index], `${id} char at index ${note.index} mismatch`);
    assert(
      typeof note.word === 'string' && note.word.includes(note.char) && expectedContext.includes(note.word),
      `${id} word "${note.word}" must contain "${note.char}" and exist in "${expectedContext}"`
    );

    const expectedPinyin = note.scope === 'title'
      ? item.titlePinyin.trim().split(/\s+/)[note.index]
      : (Array.isArray(item.pinyin[note.line])
        ? item.pinyin[note.line][note.index]
        : String(item.pinyin[note.line] || '').trim().split(/\s+/)[note.index]);
    assert(typeof expectedPinyin === 'string' && expectedPinyin.length > 0, `${id} sourcePinyin must be non-empty`);
    assert.equal(note.sourcePinyin, expectedPinyin, `${id} sourcePinyin must match data source`);
    assert.equal(P.sourcePinyin(item, note), expectedPinyin, `${id} sourcePinyin helper mismatch`);

    assert.equal(
      note.matchesSource,
      note.sourcePinyin === note.reading,
      `${id}:${note.char} matchesSource must equal (sourcePinyin === reading)`
    );
    if (note.kind === 'caution') {
      directCautions++;
      if (id === 'c028' && note.char === '卷') {
        assert.equal(note.matchesSource, true, 'c028:卷 sourcePinyin is already normalized to quán');
        assert.equal(note.sourcePinyin, 'quán');
      } else {
        assert.equal(note.matchesSource, false, `${id}:${note.char} caution must report matchesSource === false`);
        assert.notEqual(note.sourcePinyin, note.reading, `${id}:${note.char} caution sourcePinyin must differ from reading`);
      }
    } else {
      assert.equal(note.matchesSource, true, `${id}:${note.char} non-caution must match sourcePinyin`);
      assert.equal(note.sourcePinyin, note.reading, `${id}:${note.char} sourcePinyin must equal reading`);
    }
  }
}
assert.equal(directChecked, 72, '32 direct works (14 Tang/Song + 18 Classics) must contain 72 entries');
assert.equal(directCautions, 22, '32 direct works must contain 22 caution entries');

// (h) v0.21.0: listAnthology curatedId reuse (t016/t038/t040/t102/t174) & summaryAnthology exact totals
const expectedReused = [
  { id: 't016', curatedId: 'p13', expectedCount: 2, expectedCautions: 1 },
  { id: 't038', curatedId: 'p19', expectedCount: 2, expectedCautions: 0 },
  { id: 't040', curatedId: 'p04', expectedCount: 2, expectedCautions: 0 },
  { id: 't102', curatedId: 'p21', expectedCount: 1, expectedCautions: 0 },
  { id: 't174', curatedId: 'p11', expectedCount: 3, expectedCautions: 0 },
];
for (const spec of expectedReused) {
  const anthItem = anthology.find(x => x.id === spec.id);
  assert(anthItem && anthItem.curatedId === spec.curatedId, `${spec.id} must link curatedId ${spec.curatedId}`);
  assert(!Object.hasOwn(P.anthologyEntries, spec.id), `${spec.id} must reuse curated entries rather than direct anthologyEntries`);
  const curatedPoem = poems.find(p => p.id === spec.curatedId);
  const curatedNotes = P.list(curatedPoem);
  const reusedNotes = P.listAnthology(anthItem, poems);
  assert.equal(reusedNotes.length, spec.expectedCount, `${spec.id} reused count mismatch`);
  assert.equal(reusedNotes.length, curatedNotes.length, `${spec.id} reused count must equal ${spec.curatedId}`);
  let cautions = 0;
  reusedNotes.forEach((note, idx) => {
    assert.equal(note.source, 'curated', `${spec.id} reused note must have source: 'curated'`);
    assert.equal(note.poemId, spec.id, `${spec.id} reused note.poemId must be anthology id`);
    assert.equal(note.curatedId, spec.curatedId, `${spec.id} reused note.curatedId must match`);
    assert.equal(note.char, curatedNotes[idx].char);
    assert.equal(note.reading, curatedNotes[idx].reading);
    assert.equal(note.sourcePinyin, curatedNotes[idx].sourcePinyin);
    assert.equal(note.matchesSource, curatedNotes[idx].matchesSource);
    assert.equal(note.kind, curatedNotes[idx].kind);
    assert.equal(note.word, curatedNotes[idx].word);
    assert.equal(note.reason, curatedNotes[idx].reason);
    if (!note.matchesSource || note.kind === 'caution') cautions++;
  });
  assert.equal(cautions, spec.expectedCautions, `${spec.id} caution count mismatch`);
  // Without curatedPoems passed, curated fallback returns []
  assert.deepEqual(P.listAnthology(anthItem, []), []);
}

// Curated item whose poem has no entries (t012 -> p01) and ordinary unannotated item (t003)
const t012 = anthology.find(x => x.id === 't012');
const t003 = anthology.find(x => x.id === 't003');
assert(t012 && t012.curatedId === 'p01');
assert(t003 && !t003.curatedId && !Object.hasOwn(P.anthologyEntries, 't003'));
assert.deepEqual(P.listAnthology(t012, poems), []);
assert.deepEqual(P.listAnthology(t003, poems), []);
assert.deepEqual(P.listAnthology(null, poems), []);

assert.deepEqual(P.summaryAnthology(anthology, poems), {
  poemsWithNotes: 19,
  totalNotes: 40,
  cautionNotes: 11,
});
assert.deepEqual(P.summaryAnthology(readingItems, poems), {
  poemsWithNotes: 37,
  totalNotes: 82,
  cautionNotes: 23,
});
assert.deepEqual(P.summaryAnthology(null, poems), {
  poemsWithNotes: 0,
  totalNotes: 0,
  cautionNotes: 0,
});

// (i) v0.21.0: viewAnthology rendering (direct, curated reuse, empty -> '', ages, XSS escaping)
const t001 = anthology.find(x => x.id === 't001');
const s002 = anthology.find(x => x.id === 's002');
const t016 = anthology.find(x => x.id === 't016');
const t174 = anthology.find(x => x.id === 't174');

const viewT001 = P.viewAnthology({ item: t001, age: '7–9', curatedPoems: poems });
assert(viewT001.includes('id="pron-panel"') && viewT001.includes('data-poem="t001"'));
assert(viewT001.includes('3 处提醒'));
assert(viewT001.includes('class="pron-caution"'), 't001 has caution entry and must render .pron-caution');

const viewS002 = P.viewAnthology({ item: s002, age: '4–6', curatedPoems: poems });
assert(viewS002.includes('id="pron-panel"') && viewS002.includes('data-poem="s002"'));
assert(viewS002.includes('3 处提醒'));
assert(!viewS002.includes('class="pron-caution"'), 's002 has all matching readings and must not render .pron-caution');

const viewT016 = P.viewAnthology({ item: t016, age: '7–9', curatedPoems: poems });
assert(viewT016.includes('id="pron-panel"') && viewT016.includes('data-poem="t016"'));
assert(viewT016.includes('2 处提醒'));
assert(viewT016.includes('class="pron-caution"'), 't016 reuses p13 caution and must render .pron-caution');

const viewT174 = P.viewAnthology({ item: t174, age: '10–12', curatedPoems: poems });
assert(viewT174.includes('id="pron-panel"') && viewT174.includes('data-poem="t174"'));
assert(viewT174.includes('3 处提醒'));
assert(!viewT174.includes('class="pron-caution"'), 't174 reuses p11 with no caution');

assert.equal(P.viewAnthology({ item: t012, age: '7–9', curatedPoems: poems }), '');
assert.equal(P.viewAnthology({ item: t003, age: '7–9', curatedPoems: poems }), '');
assert.equal(P.viewAnthology({ item: null, age: '7–9', curatedPoems: poems }), '');

for (const age of ['2–3', '4–6', '7–9', '10–12']) {
  const html = P.viewAnthology({ item: t001, age, curatedPoems: poems });
  assert(!/data-action="(?:mastered|understood|read|observe)"/.test(html));
  if (age === '2–3' || age === '4–6') {
    assert(/不要求/.test(html) && /家长参考|陪读参考/.test(html));
  } else {
    assert(/通用规范/.test(html) && /非教材|审校/.test(html));
  }
}

const hostileT001 = structuredClone(t001);
if (Array.isArray(hostileT001.pinyin[3])) {
  hostileT001.pinyin[3][0] = '<script>alert("py")</script>"onmouseover="alert(2)';
} else {
  hostileT001.pinyin[3] = '<script>alert("py")</script>"onmouseover="alert(2) rú qīng sī';
}
const hostileAnthHtml = P.viewAnthology({ item: hostileT001, age: '<script>alert("age")</script>', curatedPoems: poems });
assert(!hostileAnthHtml.includes('<script>'), 'viewAnthology must escape <script>');
assert(hostileAnthHtml.includes('&lt;script&gt;'), 'viewAnthology must output escaped &lt;script&gt;');
assert(!/\sonmouseover="alert\(2\)"/.test(hostileAnthHtml), 'viewAnthology must escape attribute breakout');
assert(hostileAnthHtml.includes('&quot;onmouseover=&quot;alert(2)'), 'escaped attribute breakout must be present');

const hostileT016 = structuredClone(t016);
hostileT016.id = 't016"><img src=x onerror=alert(3)>';
const hostileCuratedRef = structuredClone(poems.find(p => p.id === 'p13'));
hostileCuratedRef.pinyin[0][4] = '<script>alert("curated")</script>';
const hostileAnthReuseHtml = P.viewAnthology({
  item: hostileT016,
  age: '7–9',
  curatedPoems: [hostileCuratedRef],
});
assert(!hostileAnthReuseHtml.includes('<script>') && !hostileAnthReuseHtml.includes('<img src=x'));
assert(hostileAnthReuseHtml.includes('&lt;script&gt;') && hostileAnthReuseHtml.includes('&lt;img src=x onerror=alert(3)&gt;'));

// (i-2) v0.24.0: Classics viewAnthology (c001/c018/c023, 传统文言诵读习惯, 2–3 岁提示, XSS 转义)
const c001 = classics.find(x => x.id === 'c001');
const c018 = classics.find(x => x.id === 'c018');
const c023 = classics.find(x => x.id === 'c023');
const c003 = classics.find(x => x.id === 'c003');

const viewC001 = P.viewAnthology({ item: c001, age: '7–9', curatedPoems: poems });
assert(viewC001.includes('id="pron-panel"') && viewC001.includes('data-poem="c001"'));
assert(viewC001.includes('2 处提醒'));
assert(viewC001.includes('class="pron-caution"'), 'c001 has caution entry and must render .pron-caution');
assert(viewC001.includes('传统文言诵读习惯'), 'c001 age=7–9 must mention 传统文言诵读习惯');

const viewC018 = P.viewAnthology({ item: c018, age: '10–12', curatedPoems: poems });
assert(viewC018.includes('id="pron-panel"') && viewC018.includes('data-poem="c018"'));
assert(viewC018.includes('2 处提醒'));
assert(!viewC018.includes('class="pron-caution"'), 'c018 has matching entries and must not render .pron-caution');
assert(viewC018.includes('传统文言诵读习惯'), 'c018 age=10–12 must mention 传统文言诵读习惯');

const viewC023 = P.viewAnthology({ item: c023, age: '7–9', curatedPoems: poems });
assert(viewC023.includes('id="pron-panel"') && viewC023.includes('data-poem="c023"'));
assert(viewC023.includes('2 处提醒'));
assert(viewC023.includes('class="pron-caution"'), 'c023 has caution entry and must render .pron-caution');
assert(viewC023.includes('传统文言诵读习惯'), 'c023 age=7–9 must mention 传统文言诵读习惯');

const c026 = classics.find(x => x.id === 'c026');
const c028 = classics.find(x => x.id === 'c028');
const viewC026 = P.viewAnthology({ item: c026, age: '7–9', curatedPoems: poems });
assert(viewC026.includes('id="pron-panel"') && viewC026.includes('data-poem="c026"'));
assert(viewC026.includes('2 处提醒') && viewC026.includes('尊君在不'));
assert(!viewC026.includes('class="pron-caution"'), 'c026 matches sourcePinyin without caution');
const viewC028 = P.viewAnthology({ item: c028, age: '10–12', curatedPoems: poems });
assert(viewC028.includes('id="pron-panel"') && viewC028.includes('data-poem="c028"'));
assert(viewC028.includes('2 处提醒') && viewC028.includes('class="pron-caution"'), 'c028 卷石底以出 must render .pron-caution');
assert(viewC028.includes('传统文言诵读习惯'));

for (const classicItem of [c001, c018, c023]) {
  const htmlYoung23 = P.viewAnthology({ item: classicItem, age: '2–3', curatedPoems: poems });
  const htmlYoung46 = P.viewAnthology({ item: classicItem, age: '4–6', curatedPoems: poems });
  assert(/不要求/.test(htmlYoung23) && /家长参考|陪读参考/.test(htmlYoung23), `${classicItem.id} age=2–3 must keep parent-reference notice`);
  assert(/不要求/.test(htmlYoung46) && /家长参考|陪读参考/.test(htmlYoung46), `${classicItem.id} age=4–6 must keep parent-reference notice`);
  assert(!htmlYoung23.includes('传统文言诵读习惯'), `${classicItem.id} age=2–3 must omit adult norm phrasing`);
  assert(!/data-action="(?:mastered|understood|read|observe)"/.test(htmlYoung23));
}
assert.equal(P.viewAnthology({ item: c003, age: '7–9', curatedPoems: poems }), '', 'c003 has no pronunciation notes');

const hostileC023 = structuredClone(c023);
const hostileClassicPayload = '<script>alert("classic")</script><img src=x onerror=alert(4)>"onmouseover="alert(5)';
if (Array.isArray(hostileC023.pinyin[4])) {
  hostileC023.pinyin[4][13] = hostileClassicPayload;
} else {
  const toks = String(hostileC023.pinyin[4] || '').trim().split(/\s+/);
  toks[13] = hostileClassicPayload;
  hostileC023.pinyin[4] = toks;
}
const hostileClassicHtml = P.viewAnthology({ item: hostileC023, age: '<script>alert("age")</script>', curatedPoems: poems });
assert(!hostileClassicHtml.includes('<script>') && !hostileClassicHtml.includes('<img src=x'));
assert(hostileClassicHtml.includes('&lt;script&gt;') && hostileClassicHtml.includes('&lt;img src=x onerror=alert(4)&gt;'));
assert(!/\sonmouseover="alert\(5\)"/.test(hostileClassicHtml));
assert(hostileClassicHtml.includes('&quot;onmouseover=&quot;alert(5)'));

// (j) v0.21.0 + v0.24.0: Anthology/Classics wiring, zero storage/footprint access & immutability
assert(/\bviewAnthology\s*\(/.test(appSource), 'app.js must call Pronunciation.viewAnthology()');
assert(/pronunciationHtml/.test(anthologySource), 'anthology.js must render pronunciationHtml');
const appAnthologyPoemLine = appSource.match(/'anthology-poem':\(\)=>[^\n]*/)?.[0] || '';
assert(appAnthologyPoemLine.includes('viewAnthology'), 'app.js anthology-poem view must wire viewAnthology');
assert(
  !/\b(?:save|mark|remember|preferences)\s*\(|localStorage|state\.(?:records|visits|favorites)/.test(appAnthologyPoemLine),
  'app.js anthology-poem view must never write learning footprint'
);

const isolatedCtx = { window: {}, globalThis: {} };
Object.defineProperty(isolatedCtx, 'localStorage', {
  get() { throw new Error('pronunciation.js must never access localStorage'); },
});
Object.defineProperty(isolatedCtx.window, 'localStorage', {
  get() { throw new Error('pronunciation.js must never access window.localStorage'); },
});
vm.runInNewContext(pronSource, isolatedCtx);
const IsoP = isolatedCtx.window.PoetryPronunciation;
const isoSummary = IsoP.summaryAnthology(readingItems, poems);
assert.equal(isoSummary.poemsWithNotes, 37);
assert.equal(isoSummary.totalNotes, 82);
assert.equal(isoSummary.cautionNotes, 23);
assert(IsoP.viewAnthology({ item: t001, age: '7–9', curatedPoems: poems }).includes('id="pron-panel"'));
assert(IsoP.viewAnthology({ item: t016, age: '7–9', curatedPoems: poems }).includes('id="pron-panel"'));
assert(IsoP.viewAnthology({ item: c023, age: '7–9', curatedPoems: poems }).includes('传统文言诵读习惯'));

assert.equal(JSON.stringify(poems), beforePoems, 'PoetryPronunciation must never mutate POEMS data');
assert.equal(JSON.stringify(anthology), beforeAnthology, 'PoetryPronunciation must never mutate POETRY_ANTHOLOGY data');
assert.equal(JSON.stringify(classics), beforeClassics, 'PoetryPronunciation must never mutate POETRY_CLASSICS data');

console.log('PASS: 30 poems pronunciation coverage (18 poems, 28 entries, 2 cautions) + 658 anthology+classics pronunciation coverage (37 works: 14 Tang/Song + 18 Classics direct/72 entries + 5 curated reuse/10 entries, 82 total, 23 cautions), exact sourcePinyin/char alignment, empty works, 4 age boundaries + 传统文言诵读习惯, XSS escaping, immutable POEMS/ANTHOLOGY/CLASSICS and step===2 / progress isolation.');

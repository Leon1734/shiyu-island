const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const publicDir = path.join(root, 'public');

const Book = require('../public/book.js');
const WorldViews = require('../public/world.js');
const Anthology = require('../public/anthology.js');
const Router = require('../public/router.js');
const Rhythm = require('../public/rhythm.js');

const bookSource = fs.readFileSync(path.join(publicDir, 'book.js'), 'utf8');
const bookCssSource = fs.readFileSync(path.join(publicDir, 'book.css'), 'utf8');
const stylesCssSource = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const worldSource = fs.readFileSync(path.join(publicDir, 'world.js'), 'utf8');
const anthologySource = fs.readFileSync(path.join(publicDir, 'anthology.js'), 'utf8');
const poemsBuffer = fs.readFileSync(path.join(publicDir, 'poems.js'));
const poemsSource = poemsBuffer.toString('utf8');
const worldDataSource = fs.readFileSync(path.join(publicDir, 'world-data.js'), 'utf8');
const anthologyDataSource = fs.readFileSync(path.join(publicDir, 'anthology-data.js'), 'utf8');
const classicsDataSource = fs.readFileSync(path.join(publicDir, 'classics-data.js'), 'utf8');
const appSource = fs.readFileSync(path.join(publicDir, 'app.js'), 'utf8');
const routerSource = fs.readFileSync(path.join(publicDir, 'router.js'), 'utf8');

// 1. 语法与不可变基线校验
new vm.Script(bookSource, { filename: 'book.js' });
assert.equal(poemsBuffer.length, 60772, 'public/poems.js byte length must remain 60772');
assert.equal(
  crypto.createHash('sha256').update(poemsBuffer).digest('hex'),
  'd6121058cc2128c2e735a8f43178e1c949abc6b79b899fc5d30003b748ca5c1c',
  'public/poems.js SHA-256 must remain unchanged'
);

const dataCtx = { window: {} };
vm.runInNewContext(poemsSource, dataCtx);
vm.runInNewContext(worldDataSource, dataCtx);
vm.runInNewContext(anthologyDataSource, dataCtx);
vm.runInNewContext(classicsDataSource, dataCtx);
const poems = JSON.parse(JSON.stringify(dataCtx.window.POEMS));
const world = JSON.parse(JSON.stringify(dataCtx.window.POETRY_WORLD));
const anthologyItems = JSON.parse(JSON.stringify(dataCtx.window.POETRY_ANTHOLOGY));
const classicsItems = JSON.parse(JSON.stringify(dataCtx.window.POETRY_CLASSICS));
const items = [...anthologyItems, ...classicsItems];
const beforeSnapshot = JSON.stringify({ poems, world, items });

// 2. Book.groups (4) × Book.collections (4) 共 16 种组合分卷校验（v0.27.0 接入启蒙古文 40 篇，总计 668 篇）
assert.deepEqual(Book.groups.map(g => g.id), ['recommend', 'season', 'dynasty', 'poet']);
assert.deepEqual(Book.collections.map(c => c.id), ['all', 'tang', 'song', 'classic']);
assert.equal(Book.PAGE_SIZE, 30);

const expectedSizes = { all: 668, tang: 348, song: 280, classic: 40 };
for (const col of Book.collections) {
  const pool = Book.poolByCollection(items, col.id);
  assert.equal(pool.length, expectedSizes[col.id], `poolByCollection(${col.id}) must have ${expectedSizes[col.id]} items`);
  const expectedIds = new Set(pool.map(x => x.id));
  assert.equal(expectedIds.size, expectedSizes[col.id]);

  for (const grp of Book.groups) {
    const chList = Book.chapters(items, { group: grp.id, collection: col.id });
    assert(chList.length > 0, `chapters(${grp.id}, ${col.id}) must be non-empty`);
    const unionIds = new Set();
    chList.forEach((ch, idx) => {
      assert.equal(ch.index, idx, `chapter index mismatch for ${grp.id}/${col.id}/${ch.id}`);
      assert(typeof ch.id === 'string' && ch.id.length > 0, 'chapter id must be non-empty');
      assert(typeof ch.title === 'string' && ch.title.length > 0, 'chapter title must be non-empty');
      assert(Array.isArray(ch.items) && ch.items.length > 0, `chapter ${grp.id}/${col.id}/${ch.id} must be non-empty`);
      for (const entry of ch.items) {
        assert(!unionIds.has(entry.id), `duplicate poem id ${entry.id} in ${grp.id}/${col.id}`);
        unionIds.add(entry.id);
        assert(expectedIds.has(entry.id), `unexpected poem id ${entry.id} in ${grp.id}/${col.id}`);
      }
    });
    assert.equal(
      unionIds.size,
      expectedIds.size,
      `union of chapter ids for ${grp.id}/${col.id} (${unionIds.size}) must equal pool (${expectedIds.size})`
    );
  }
}
assert.deepEqual(Book.chapters([], { group: 'recommend', collection: 'all' }), []);
assert.equal(
  Book.chapters(items, { group: 'invalid', collection: 'invalid' }).length,
  Book.chapters(items, { group: 'recommend', collection: 'all' }).length
);

// 2b. 岁时节令分卷实测篇数（含启蒙古文）、当季识别、seasonSummary，以及 recommend/dynasty/poet 启蒙古文卷校验
const seasonIds = ['sea-spring', 'sea-summer', 'sea-autumn', 'sea-winter', 'sea-evergreen'];
const expectedSeason = {
  all: [127, 21, 132, 65, 323],
  tang: [43, 9, 67, 37, 192],
  song: [81, 8, 62, 23, 106],
  classic: [3, 4, 3, 5, 25],
};
for (const col of Book.collections) {
  const seaCh = Book.chapters(items, { group: 'season', collection: col.id });
  assert.deepEqual(seaCh.map(c => c.id), seasonIds, `season/${col.id} must have 5 chapters in 春夏秋冬四时 order`);
  assert.deepEqual(seaCh.map(c => c.items.length), expectedSeason[col.id], `season/${col.id} measured per-chapter counts`);
  assert.equal(expectedSeason[col.id].reduce((a, b) => a + b, 0), expectedSizes[col.id]);
  seaCh.forEach((c, i) => {
    assert.equal(c.index, i);
    assert(c.volumeLabel && c.title && c.intro, `season chapter ${c.id} must have label/title/intro`);
  });
}
const seasonLabels = Book.chapters(items, { group: 'season', collection: 'all' }).map(c => c.volumeLabel);
assert(seasonLabels[0].startsWith('春') && seasonLabels[1].startsWith('夏') && seasonLabels[2].startsWith('秋') && seasonLabels[3].startsWith('冬') && seasonLabels[4].startsWith('四时'));

const seasonCalendar = [
  [1, 'sea-winter'], [2, 'sea-winter'], [3, 'sea-spring'], [4, 'sea-spring'], [5, 'sea-spring'], [6, 'sea-summer'],
  [7, 'sea-summer'], [8, 'sea-summer'], [9, 'sea-autumn'], [10, 'sea-autumn'], [11, 'sea-autumn'], [12, 'sea-winter'],
];
for (const [month, expectedId] of seasonCalendar) {
  assert.equal(Book.currentSeasonId(new Date(2026, month - 1, 15, 12)), expectedId, `month ${month}`);
  assert.equal(Book.currentSeasonId(new Date(2026, month - 1, 1, 0, 0, 0)), expectedId, `month ${month} first day`);
  assert.equal(Book.seasonSummary(items, new Date(2026, month - 1, 15, 12)).id, expectedId);
}
assert.equal(Book.currentSeasonId(new Date(2026, 4, 31, 23, 59)), 'sea-spring');
assert.equal(Book.currentSeasonId(new Date(2026, 11, 31, 23, 59)), 'sea-winter');
assert(seasonIds.slice(0, 4).includes(Book.currentSeasonId()), 'default date resolves to one of the four seasons');
assert(seasonIds.slice(0, 4).includes(Book.currentSeasonId(new Date('invalid'))), 'invalid Date falls back safely');
assert(seasonIds.slice(0, 4).includes(Book.currentSeasonId('2026-03-01')), 'non-Date input falls back safely');
for (const [month, expectedId] of seasonCalendar) {
  const summary = Book.seasonSummary(items, new Date(2026, month - 1, 15));
  const expectedChapter = Book.chapters(items, { group: 'season', collection: 'all' }).find(c => c.id === expectedId);
  assert.deepEqual(Object.keys(summary).sort(), ['count', 'id', 'sampleTitle', 'title', 'volumeLabel']);
  assert.equal(summary.count, expectedChapter.items.length);
  assert.equal(summary.title, expectedChapter.title);
  assert.equal(summary.volumeLabel, expectedChapter.volumeLabel);
  assert.equal(summary.sampleTitle, expectedChapter.items[0].title);
}
assert.deepEqual(
  [0, 3, 6, 9].map(m => Book.seasonSummary(items, new Date(2026, m, 10)).count),
  [65, 127, 21, 132],
  'seasonSummary counts: 冬 65 / 春 127 / 夏 21 / 秋 132'
);
assert.equal(Book.seasonSummary([], new Date(2026, 3, 1)), null, 'empty anthology yields null summary');
assert.equal(Book.seasonSummary(null, new Date(2026, 3, 1)), null, 'null anthology yields null summary');

// v0.27.0 recommend / dynasty / poet 启蒙古文分卷与顺序校验
const recAllCheck = Book.chapters(items, { group: 'recommend', collection: 'all' });
assert.deepEqual(
  recAllCheck.map(c => c.id),
  ['rec-short', 'rec-mid', 'rec-long', 'rec-song-mid', 'rec-song-long', 'rec-mengxue', 'rec-guwen']
);
assert.deepEqual(
  recAllCheck.find(c => c.id === 'rec-mengxue').items.map(x => x.id),
  [...Array.from({ length: 16 }, (_, i) => `c${String(i + 1).padStart(3, '0')}`), 'c031', 'c032'],
  'rec-mengxue must strictly preserve c001-c016 + c031-c032 order'
);
assert.deepEqual(
  recAllCheck.find(c => c.id === 'rec-guwen').items.map(x => x.id),
  [...Array.from({ length: 14 }, (_, i) => `c${String(i + 17).padStart(3, '0')}`), ...Array.from({ length: 8 }, (_, i) => `c${String(i + 33).padStart(3, '0')}`)],
  'rec-guwen must strictly preserve c017-c030 + c033-c040 order'
);
const dynAllCheck = Book.chapters(items, { group: 'dynasty', collection: 'all' });
assert.equal(dynAllCheck.find(c => c.id === 'dyn-mx').items.length, 18);
assert.equal(dynAllCheck.find(c => c.id === 'dyn-gw').items.length, 22);
const poetAllCheck = Book.chapters(items, { group: 'poet', collection: 'all' });
assert.equal(poetAllCheck.find(c => c.id === 'poet-classic-more').items.length, 39);

// 2c. v0.22.0: 冻结数据下分卷/视图零写入（严格模式下任何改动都会抛错）
const frozenItems = JSON.parse(JSON.stringify(items));
const deepFreeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); } return o; };
deepFreeze(frozenItems);
for (const col of Book.collections) for (const grp of Book.groups) Book.chapters(frozenItems, { group: grp.id, collection: col.id });
Book.seasonSummary(frozenItems, new Date(2026, 0, 1));
Book.view({ items: frozenItems, state: { group: 'season', collection: 'all', chapter: 'sea-autumn', page: 2 } });
assert.equal(
  crypto.createHash('sha256').update(fs.readFileSync(path.join(publicDir, 'anthology-data.js'))).digest('hex'),
  '0612f60457d82b999f7c35993af6e418822c6f2b031972a13566ce07118b51dd',
  'public/anthology-data.js SHA-256 must remain unchanged'
);

// 3. Book.normalizeState() 非法编排/馆藏/卷名/越界页码清洗回退
assert.deepEqual(Book.normalizeState(null, items), {
  group: 'recommend',
  collection: 'all',
  chapter: 'rec-short',
  page: 1,
});
assert.deepEqual(
  Book.normalizeState({ group: '__proto__', collection: 'evil', chapter: 'unknown-ch', page: -5 }, items),
  { group: 'recommend', collection: 'all', chapter: 'rec-short', page: 1 }
);
const songRecChapters = Book.chapters(items, { group: 'recommend', collection: 'song' });
const firstSongChapter = songRecChapters[0];
const firstSongTotalPages = Math.max(1, Math.ceil(firstSongChapter.items.length / Book.PAGE_SIZE));
assert.deepEqual(
  Book.normalizeState({ group: 'recommend', collection: 'song', chapter: 'rec-short', page: 999 }, items),
  { group: 'recommend', collection: 'song', chapter: firstSongChapter.id, page: firstSongTotalPages }
);
assert.equal(Book.normalizeState({ page: 2.8 }, items).page, 2);
assert.equal(Book.normalizeState({ page: NaN }, items).page, 1);
assert.equal(Book.normalizeState({ page: Infinity }, items).page, 1);
assert.equal(Book.normalizeState({ page: 0 }, items).page, 1);

// 4. Book.readingContext() 卷内顺读、卷末衔下卷首、卷首衔上卷末、跨卷自动定位
const recChapters = Book.chapters(items, { group: 'recommend', collection: 'all' });
assert(recChapters.length >= 3);
const ch0 = recChapters[0];
const ch1 = recChapters[1];
const lastCh = recChapters[recChapters.length - 1];

// 卷内顺读
const midIdx = Math.min(2, ch0.items.length - 2);
const ctxMid = Book.readingContext(items, {
  group: 'recommend',
  collection: 'all',
  chapter: ch0.id,
  poemId: ch0.items[midIdx].id,
});
assert(ctxMid);
assert.equal(ctxMid.chapter.id, ch0.id);
assert.equal(ctxMid.index, midIdx);
assert.equal(ctxMid.prev.id, ch0.items[midIdx - 1].id);
assert.equal(ctxMid.prevChapter.id, ch0.id);
assert.equal(ctxMid.next.id, ch0.items[midIdx + 1].id);
assert.equal(ctxMid.nextChapter.id, ch0.id);

// 卷末自动衔接下一卷首篇
const ctxCh0End = Book.readingContext(items, {
  group: 'recommend',
  collection: 'all',
  chapter: ch0.id,
  poemId: ch0.items[ch0.items.length - 1].id,
});
assert(ctxCh0End);
assert.equal(ctxCh0End.nextChapter.id, ch1.id);
assert.equal(ctxCh0End.next.id, ch1.items[0].id);

// 卷首自动衔接上一卷末篇
const ctxCh1Start = Book.readingContext(items, {
  group: 'recommend',
  collection: 'all',
  chapter: ch1.id,
  poemId: ch1.items[0].id,
});
assert(ctxCh1Start);
assert.equal(ctxCh1Start.prevChapter.id, ch0.id);
assert.equal(ctxCh1Start.prev.id, ch0.items[ch0.items.length - 1].id);

// 全书首篇与末篇边界
const ctxFirst = Book.readingContext(items, { group: 'recommend', collection: 'all', poemId: ch0.items[0].id });
assert.equal(ctxFirst.prev, null);
assert.equal(ctxFirst.prevChapter, null);
const ctxLast = Book.readingContext(items, {
  group: 'recommend',
  collection: 'all',
  poemId: lastCh.items[lastCh.items.length - 1].id,
});
assert.equal(ctxLast.next, null);
assert.equal(ctxLast.nextChapter, null);

// 跨卷自动定位：传入 ch0.id，但 poemId 属于 lastCh
const targetCross = lastCh.items[0];
const ctxCross = Book.readingContext(items, {
  group: 'recommend',
  collection: 'all',
  chapter: ch0.id,
  poemId: targetCross.id,
});
assert(ctxCross);
assert.equal(ctxCross.chapter.id, lastCh.id);
assert.equal(ctxCross.index, 0);
assert.equal(Book.readingContext(items, { poemId: 'non-existent' }), null);
assert.equal(Book.readingContext([], { poemId: 't001' }), null);

// Book.view() 基础渲染检查
const bookViewHtml = Book.view({ items, state: { group: 'recommend', collection: 'all', page: 1 }, age: '2–3' });
assert(bookViewHtml.includes('class="book-young"'), '2–3 age must render book-young notice');
assert(bookViewHtml.includes('data-book-group="recommend"'));
assert(bookViewHtml.includes('data-book-col="all"'));
assert(bookViewHtml.includes('data-book-chapter="rec-short"'));
assert(bookViewHtml.includes('data-book-read='));
assert(bookViewHtml.includes('data-book-density="detail" aria-pressed="true"'));
assert(!bookViewHtml.includes('class="book-entry-list compact"'));
assert(!bookViewHtml.includes('id="book-export-pinyin" type="checkbox" checked'));

// 4b. v0.21.0: filterChapterItems() 汉字标题/作者/无调拼音/首句匹配、空串全量、超长截断
assert.equal(Book.filterChapterItems(ch0.items, '').length, ch0.items.length, 'empty query must return full chapter items');
assert.equal(Book.filterChapterItems(ch0.items, '   ').length, ch0.items.length, 'whitespace query must return full chapter items');
assert.deepEqual(Book.filterChapterItems(null, '李白'), [], 'null items must return []');

const titleHits = Book.filterChapterItems(items, '将进酒');
assert(titleHits.some(x => x.id === 't001'), 'filterChapterItems must match Hanzi title');
const authorHits = Book.filterChapterItems(items, '苏轼');
assert(authorHits.length > 0 && authorHits.every(x => x.author === '苏轼'), 'filterChapterItems must match Hanzi author');
const authorPyHits = Book.filterChapterItems(items, 'li qing zhao');
assert(authorPyHits.some(x => x.id === 's008'), 'filterChapterItems must match toneless authorPinyin');
const titlePyHits = Book.filterChapterItems(items, 'CHUN XIAO');
assert(titlePyHits.some(x => x.id === 't012'), 'filterChapterItems must match case-insensitive toneless titlePinyin');
const tonedPyHits = Book.filterChapterItems(items, 'qiāng jìn jiǔ');
assert(tonedPyHits.some(x => x.id === 't001'), 'filterChapterItems must match toned titlePinyin via NFD folding');
const firstLineHits = Book.filterChapterItems(items, '君不见黄河之水天上来');
assert(firstLineHits.some(x => x.id === 't001'), 'filterChapterItems must match first line');

const sampleFilterItem = {
  id: 'custom-long',
  title: '一'.repeat(60) + '甲',
  author: '测试作者',
  authorPinyin: 'ce shi zuo zhe',
  titlePinyin: 'yi',
  lines: ['首句测试'],
};
assert.equal(
  Book.filterChapterItems([sampleFilterItem], '一'.repeat(60) + '乙').length,
  1,
  'query longer than 60 chars must be truncated to first 60 chars'
);
assert.equal(
  Book.filterChapterItems([sampleFilterItem], '一'.repeat(60) + '甲').length,
  1,
  'truncated 60-char prefix must still match'
);

// 4c. v0.21.0: pickFromChapter() 避开 avoidId、确定性 seed、空卷返回 null
assert.equal(Book.pickFromChapter(null, 't001', 0), null, 'null chapter must return null');
assert.equal(Book.pickFromChapter({ items: [] }, 't001', 0), null, 'empty chapter must return null');
const smallChapter = { id: 'small', items: [items[0], items[1], items[2]] };
for (let s = 0; s < 6; s++) {
  const picked = Book.pickFromChapter(smallChapter, items[0].id, s);
  assert(picked && picked.id !== items[0].id, `pickFromChapter must avoid ${items[0].id} when >1 items exist`);
}
assert.equal(Book.pickFromChapter(smallChapter, items[0].id, 0).id, items[1].id, 'seed 0 avoiding items[0] must pick items[1]');
assert.equal(Book.pickFromChapter(smallChapter, items[0].id, 1).id, items[2].id, 'seed 1 avoiding items[0] must pick items[2]');
assert.equal(Book.pickFromChapter(smallChapter, items[0].id, 2).id, items[1].id, 'seed 2 modulo 2 must wrap to items[1]');
assert.equal(Book.pickFromChapter({ id: 'one', items: [items[0]] }, items[0].id, 0).id, items[0].id, 'single-item chapter still returns its only item');

// 4d. v0.21.0: exportBooklet() 上限 30 篇、第 2 页切片、pinyin 开关、封面/目录/正文、严格 CSP、XSS 转义、空卷抛错
const largeChapter = recChapters.find(ch => ch.items.length > Book.PAGE_SIZE);
assert(largeChapter && largeChapter.items.length > 30, 'must find a chapter with > 30 items');
const bookletP1NoPy = Book.exportBooklet(largeChapter, {
  page: 1,
  pinyin: false,
  collectionLabel: '唐诗宋词全卷',
  groupLabel: '按推荐分卷',
});
assert(bookletP1NoPy.startsWith('<!doctype html>'));
assert(bookletP1NoPy.includes('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:">'));
assert(bookletP1NoPy.includes('class="booklet-cover"'));
assert(bookletP1NoPy.includes('class="booklet-toc"'));
assert(bookletP1NoPy.includes('<ol class="booklet-toc-list" start="1">'));
assert(bookletP1NoPy.includes('class="booklet-body"'));
assert(bookletP1NoPy.includes('第 1–30 篇（本册共 30 篇） · 拼音：关 · 赏析小注：关'));
assert.equal((bookletP1NoPy.match(/class="booklet-poem"/g) || []).length, 30, 'page 1 export must cap at 30 poems');
assert(!bookletP1NoPy.includes('<ruby>') && !bookletP1NoPy.includes('<rt>'), 'pinyin: false must not emit <ruby>/<rt>');
assert(!bookletP1NoPy.includes('class="booklet-poem-note"'), 'includeNotes: false must not emit .booklet-poem-note');

const bookletP2WithPy = Book.exportBooklet(largeChapter, {
  page: 2,
  pinyin: true,
  collectionLabel: '唐诗宋词全卷',
  groupLabel: '按推荐分卷',
});
const expectedP2Count = Math.min(30, largeChapter.items.length - 30);
assert(bookletP2WithPy.includes('<ol class="booklet-toc-list" start="31">'));
assert(bookletP2WithPy.includes('<span class="booklet-poem-num">31</span>'));
assert(bookletP2WithPy.includes(`第 31–${30 + expectedP2Count} 篇（本册共 ${expectedP2Count} 篇） · 拼音：开 · 赏析小注：关`));
assert(bookletP2WithPy.includes(`《${largeChapter.items[30].title}》`));
assert(!bookletP2WithPy.includes(`《${largeChapter.items[0].title}》`), 'page 2 must not include page 1 item');
assert.equal((bookletP2WithPy.match(/class="booklet-poem"/g) || []).length, expectedP2Count);
assert(bookletP2WithPy.includes('<ruby>') && bookletP2WithPy.includes('<rt>'), 'pinyin: true must emit <ruby>/<rt>');

// v0.24.0: exportBooklet includeNotes: true vs false + noteForItem XSS escaping
const smallNotesChapter = { ...ch0, items: ch0.items.slice(0, 3) };
const sampleNoteMap = new Map(
  smallNotesChapter.items.map((it, idx) => [
    it.id,
    {
      tierLabel: `精编测试标签-${idx}`,
      summary: `测试大意-${it.title}`,
      appreciation: `测试赏析-${it.author}`,
    },
  ])
);
const bookletWithNotes = Book.exportBooklet(smallNotesChapter, {
  page: 1,
  pinyin: false,
  includeNotes: true,
  noteForItem: it => sampleNoteMap.get(it.id) || null,
  collectionLabel: '诗文全卷',
  groupLabel: '按推荐分卷',
});
const bookletWithoutNotes = Book.exportBooklet(smallNotesChapter, {
  page: 1,
  pinyin: false,
  includeNotes: false,
  noteForItem: it => sampleNoteMap.get(it.id) || null,
  collectionLabel: '诗文全卷',
  groupLabel: '按推荐分卷',
});
assert(bookletWithNotes.includes('赏析小注：开'), 'includeNotes: true cover must state 赏析小注：开');
assert.equal((bookletWithNotes.match(/class="booklet-poem-note"/g) || []).length, 3, 'includeNotes: true must emit .booklet-poem-note per annotated poem');
for (const it of smallNotesChapter.items) {
  assert(bookletWithNotes.includes(`测试大意-${it.title}`));
  assert(bookletWithNotes.includes(`测试赏析-${it.author}`));
}
assert(bookletWithNotes.includes('<strong>精编测试标签-0</strong>'));
assert(bookletWithoutNotes.includes('赏析小注：关'), 'includeNotes: false cover must state 赏析小注：关');
assert(!bookletWithoutNotes.includes('class="booklet-poem-note"'), 'includeNotes: false must not emit .booklet-poem-note even if noteForItem is provided');
assert(!bookletWithoutNotes.includes('测试大意-'));

for (const exportedHtml of [bookletP1NoPy, bookletP2WithPy, bookletWithNotes, bookletWithoutNotes]) {
  assert(
    !/<script|<link|\bhref\s*=|\bsrc\s*=|<foreignObject|\bon[a-z]+\s*=|https?:\/\/|\/\//i.test(exportedHtml),
    'exportBooklet must contain zero scripts, links, href/src, event handlers, foreignObject or external URLs'
  );
}
assert.throws(() => Book.exportBooklet(null), /当前卷目暂无可导出的作品/);
assert.throws(() => Book.exportBooklet({ id: 'empty', items: [] }), /当前卷目暂无可导出的作品/);

// 4e. v0.21.0: Book.view() 筛选态、0 命中友好空态、紧凑模式、夹页书签条、刚才读过徽章、exportPinyin 勾选
const viewFiltered = Book.view({
  items,
  state: { group: 'recommend', collection: 'all', chapter: ch0.id, page: 1 },
  filterQuery: '静夜思',
  density: 'compact',
  exportPinyin: true,
  bookmark: {
    poemId: ch0.items[0].id,
    title: ch0.items[0].title,
    author: ch0.items[0].author,
    chapterTitle: ch0.title,
  },
});
assert(viewFiltered.includes('卷内命中 '), 'filtered view must show hit count');
assert(viewFiltered.includes('class="book-entry-list compact"'), 'density: compact must add .compact');
assert(viewFiltered.includes('data-book-density="compact" aria-pressed="true"'));
assert(viewFiltered.includes('id="book-export-pinyin" type="checkbox" checked'), 'exportPinyin: true must check checkbox');
assert(!viewFiltered.includes('id="book-export-notes" type="checkbox" checked'), 'exportNotes default false must not check #book-export-notes');
const viewExportNotesChecked = Book.view({
  items,
  state: { group: 'recommend', collection: 'all', chapter: ch0.id, page: 1 },
  exportNotes: true,
});
assert(viewExportNotesChecked.includes('id="book-export-notes" type="checkbox" checked'), 'exportNotes: true must check #book-export-notes');
assert(viewFiltered.includes('class="book-ribbon"'), 'bookmark must render .book-ribbon');
assert(viewFiltered.includes('仅暂存本页内存，不写入学习足迹'));
assert(viewFiltered.includes(`data-book-resume="${ch0.items[0].id}"`));
assert(viewFiltered.includes('data-action="book-bookmark-clear"'));

const viewBookmarkedList = Book.view({
  items,
  state: { group: 'recommend', collection: 'all', chapter: ch0.id, page: 1 },
  bookmark: {
    poemId: ch0.items[0].id,
    title: ch0.items[0].title,
    author: ch0.items[0].author,
    chapterTitle: ch0.title,
  },
});
assert(viewBookmarkedList.includes('class="book-entry is-bookmarked"'), 'bookmarked entry must have .is-bookmarked');
assert(viewBookmarkedList.includes('<span class="book-mark-badge">刚才读过</span>'), 'bookmarked entry must show 刚才读过 badge');

const viewEmptyFilter = Book.view({
  items,
  state: { group: 'recommend', collection: 'all', chapter: ch0.id, page: 1 },
  filterQuery: '绝对不存在的诗名XYZ',
});
assert(viewEmptyFilter.includes('class="book-empty"'), '0-hit filter must render .book-empty');
assert(viewEmptyFilter.includes('本卷内没有找到符合“绝对不存在的诗名XYZ”的作品。'));
assert(viewEmptyFilter.includes('data-action="book-filter-clear"'));
assert(viewEmptyFilter.includes('data-action="book-export" disabled'), '0-hit export button must be disabled');

// 4f. v0.22.0: season view — 当季徽标、轻按钮「纸上共读卡」、其它编卷方式不显示当季
const nowSeasonId = Book.currentSeasonId();
const seasonView = Book.view({ items, state: { group: 'season', collection: 'all', page: 1 } });
assert(seasonView.includes('data-book-group="season" aria-pressed="true"'), 'season chip must be active');
assert(seasonView.includes('按岁时节令'));
assert.equal((seasonView.match(/<span class="book-season-now">当季<\/span>/g) || []).length, 1, 'exactly one chapter is marked 当季');
assert(
  new RegExp(`data-book-chapter="${nowSeasonId}"[^>]*>\\s*<span class="book-chapter-vol">[^<]*<span class="book-season-now">当季</span>`).test(seasonView),
  'the 当季 badge sits on the current-season chapter button'
);
assert(seasonView.includes('全书卷次（5 卷）'));
for (const id of seasonIds) assert(seasonView.includes(`data-book-chapter="${id}"`));
assert(seasonView.includes('data-paper-book-chapter="sea-spring"'), 'first season chapter active → light paper button targets it');
assert(/class="text-button" data-paper-book-chapter="[^"]+"[^>]*>挑本页前 4 篇做纸上共读卡 ↗/.test(seasonView));
for (const id of seasonIds) {
  const v = Book.view({ items, state: { group: 'season', collection: 'all', chapter: id, page: 1 } });
  assert(v.includes(`data-paper-book-chapter="${id}"`) && !/data-paper-book-chapter="[^"]*"[^>]* disabled/.test(v), `${id} light paper button enabled`);
  assert(v.includes('挑本页前 4 篇做纸上共读卡'));
}
const seasonSong = Book.view({ items, state: { group: 'season', collection: 'song', chapter: 'sea-summer', page: 1 } });
assert(seasonSong.includes('本卷共 8 篇'), 'song summer volume really has 8 poems');
const seasonTang = Book.view({ items, state: { group: 'season', collection: 'tang', chapter: 'sea-evergreen', page: 1 } });
assert(seasonTang.includes('本卷共 192 篇'));
assert(!bookViewHtml.includes('book-season-now'), 'recommend group never shows 当季');
assert(!Book.view({ items, state: { group: 'poet', collection: 'all', page: 1 } }).includes('book-season-now'));
assert(bookViewHtml.includes('data-book-group="season"'), 'season chip is always offered');
assert(Book.view({ items: [], state: { group: 'season' } }).includes('当前卷目暂无作品'));
assert(!/data-paper-book-chapter/.test(Book.view({ items: [], state: { group: 'season' } })), 'empty book renders no paper button');
assert(/data-paper-book-chapter="rec-short"/.test(bookViewHtml), 'paper button exists in every group');

// 5. WorldViews.poet() 与藏书阁双向联动：652 篇下精确 14 位在录作者（含启蒙古文佚名 2 篇）vs 6 位不在录诗人
const stubCard = p => `<article class="stub-card" data-open="${p.id}">${p.title}</article>`;
const stubLandscape = () => '<svg></svg>';
const stubIcon = () => '<svg></svg>';
const expectedInAnthology = ['孟浩然', '骆宾王', '李白', '王之涣', '柳宗元', '杜牧', '王维', '贾岛', '王安石', '白居易', '孟郊', '杜甫', '苏轼', '佚名'];
const expectedOutAnthology = ['杨万里', '高鼎', '袁枚', '贺知章', '李绅', '李峤'];
assert.equal(world.authors.length, 20, 'POETRY_WORLD.authors must have 20 poets');

let renderedAnthologyCount = 0;
let skippedAnthologyCount = 0;
for (const author of world.authors) {
  const html = WorldViews.poet({
    data: world,
    poems,
    name: author.name,
    card: stubCard,
    landscape: stubLandscape,
    icon: stubIcon,
    anthologyItems: items,
  });
  const matchingWorks = items.filter(x => x.author === author.name);
  if (expectedInAnthology.includes(author.name)) {
    renderedAnthologyCount++;
    assert(matchingWorks.length > 0, `${author.name} must have works in anthology`);
    assert(html.includes('class="poet-anthology"'), `${author.name} must render .poet-anthology`);
    assert(html.includes(`data-anthology-poet="${author.name}"`), `${author.name} must render data-anthology-poet`);
    assert(html.includes(`共收录 ${author.name} 作品 ${matchingWorks.length} 首`));
    const cardMatches = html.match(/class="poet-anthology-card"/g) || [];
    assert.equal(
      cardMatches.length,
      Math.min(6, matchingWorks.length),
      `${author.name} must render at most 6 preview cards`
    );
  } else {
    skippedAnthologyCount++;
    assert(expectedOutAnthology.includes(author.name), `unexpected out-of-anthology poet: ${author.name}`);
    assert.equal(matchingWorks.length, 0, `${author.name} must have 0 works in anthology`);
    assert(!html.includes('poet-anthology'), `${author.name} must NOT render .poet-anthology`);
    assert(!html.includes('data-anthology-poet'), `${author.name} must NOT render data-anthology-poet`);
  }
}
assert.equal(renderedAnthologyCount, 14, 'exactly 14 poets in POETRY_WORLD must render .poet-anthology across 658 items');
assert.equal(skippedAnthologyCount, 6, 'exactly 6 poets in POETRY_WORLD must not render .poet-anthology');

// 6. Anthology.detail() 诗人联动按钮与 bookContext 目录/翻章渲染
const worldAuthorNames = world.authors.map(a => a.name);
for (const poetName of expectedInAnthology) {
  const sampleItem = items.find(x => x.author === poetName);
  assert(sampleItem, `missing anthology item for ${poetName}`);
  const detailHtml = Anthology.detail({ item: sampleItem, items, worldAuthors: worldAuthorNames, rhythm: Rhythm });
  assert(
    detailHtml.includes(`data-poet="${poetName}"`),
    `Anthology.detail() must render data-poet for world author ${poetName}`
  );
}
const nonWorldItem = items.find(x => x.author === '李清照');
assert(nonWorldItem);
const detailNonWorld = Anthology.detail({ item: nonWorldItem, items, worldAuthors: worldAuthorNames, rhythm: Rhythm });
assert(!detailNonWorld.includes('data-poet='), 'Anthology.detail() must hide data-poet for non-world poet 李清照');

const bookDetailHtml = Anthology.detail({
  item: ch0.items[ch0.items.length - 1],
  items,
  worldAuthors: worldAuthorNames,
  rhythm: Rhythm,
  bookContext: ctxCh0End,
});
assert(bookDetailHtml.includes(`data-book-back="${ch0.id}"`), 'detail() with bookContext must render data-book-back');
assert(bookDetailHtml.includes('class="book-toc-drawer"'), 'detail() with bookContext must render .book-toc-drawer');
assert(bookDetailHtml.includes(`展开本卷目录（${ch0.items.length} 篇）`));
assert(bookDetailHtml.includes('data-book-read='), 'detail() with bookContext must render data-book-read');
assert(bookDetailHtml.includes(`下一卷（${ch1.title}）：${ch1.items[0].title}`), 'chapter end must render next-chapter button');
assert(bookDetailHtml.includes('aria-current="page"'), 'drawer must mark current poem');

const plainDetailHtml = Anthology.detail({ item: ch0.items[0], items, worldAuthors: worldAuthorNames, rhythm: Rhythm });
assert(plainDetailHtml.includes('data-page="anthology"'));
assert(!plainDetailHtml.includes('data-book-back'));
assert(!plainDetailHtml.includes('book-toc-drawer'));
assert(!plainDetailHtml.includes('data-book-read'));

// 7. Router.encode / Router.parse 对 #/book 与 #/anthology/:id?book=... 往返与清洗
const routeContext = {
  poems,
  authors: world.authors,
  images: world.images,
  themes: [],
  anthology: items,
};

const bookRoutes = [
  { page: 'book', book: { group: 'recommend', collection: 'all', chapter: '', page: 1 } },
  { page: 'book', book: { group: 'recommend', collection: 'classic', chapter: 'rec-mengxue', page: 1 } },
  { page: 'book', book: { group: 'recommend', collection: 'classic', chapter: 'rec-guwen', page: 1 } },
  { page: 'book', book: { group: 'dynasty', collection: 'tang', chapter: 'dyn-qj', page: 2 } },
  { page: 'book', book: { group: 'dynasty', collection: 'classic', chapter: 'dyn-mx', page: 1 } },
  { page: 'book', book: { group: 'dynasty', collection: 'all', chapter: 'dyn-gw', page: 1 } },
  { page: 'book', book: { group: 'poet', collection: 'song', chapter: 'poet-song-more', page: 3 } },
  { page: 'book', book: { group: 'poet', collection: 'all', chapter: 'poet-classic-more', page: 1 } },
  { page: 'book', book: { group: 'poet', collection: 'all', chapter: 'poet-16', page: 1 } },
  ...['sea-spring', 'sea-summer', 'sea-autumn', 'sea-winter', 'sea-evergreen'].map(chapter => ({ page: 'book', book: { group: 'season', collection: 'all', chapter, page: 1 } })),
  { page: 'book', book: { group: 'season', collection: 'tang', chapter: 'sea-evergreen', page: 4 } },
  { page: 'book', book: { group: 'season', collection: 'song', chapter: '', page: 1 } },
];
for (const route of bookRoutes) {
  const hash = Router.encode(route);
  assert(hash.startsWith('#/book'), `encoded book route must start with #/book: ${hash}`);
  assert.deepEqual(Router.parse(hash, routeContext), route, `book round-trip failed for ${hash}`);
}
assert.equal(Router.encode(bookRoutes[0]), '#/book', 'default book route must omit default params');

const anthologyBookRoutes = [
  { page: 'anthology-poem', anthologyId: 't012', book: { group: 'recommend', collection: 'all', chapter: 'rec-short' } },
  { page: 'anthology-poem', anthologyId: 's002', book: { group: 'poet', collection: 'song', chapter: 'poet-1' } },
  { page: 'anthology-poem', anthologyId: 't001', book: { group: 'dynasty', collection: 'tang', chapter: 'dyn-qg' } },
  { page: 'anthology-poem', anthologyId: 'c001', book: { group: 'recommend', collection: 'classic', chapter: 'rec-mengxue' } },
  { page: 'anthology-poem', anthologyId: 'c018', book: { group: 'dynasty', collection: 'all', chapter: 'dyn-gw' } },
  ...['sea-spring', 'sea-summer', 'sea-autumn', 'sea-winter', 'sea-evergreen'].map(chapter => ({ page: 'anthology-poem', anthologyId: 't003', book: { group: 'season', collection: 'all', chapter } })),
];
for (const route of anthologyBookRoutes) {
  const hash = Router.encode(route);
  assert(hash.startsWith(`#/anthology/${route.anthologyId}?book=`), `encoded anthology-poem+book hash invalid: ${hash}`);
  assert.deepEqual(Router.parse(hash, routeContext), route, `anthology-poem+book round-trip failed for ${hash}`);
}

assert.deepEqual(Router.parse('#/book?group=evil&col=bad&ch=evil&pg=0', routeContext), {
  page: 'book',
  book: { group: 'recommend', collection: 'all', chapter: '', page: 1 },
});
assert.deepEqual(Router.parse('#/book?group=dynasty&ch=rec-short&pg=-9', routeContext), {
  page: 'book',
  book: { group: 'dynasty', collection: 'all', chapter: '', page: 1 },
});
assert.deepEqual(Router.parse('#/anthology/t001?book=evil&col=bad&ch=dyn-wj', routeContext), {
  page: 'anthology-poem',
  anthologyId: 't001',
  book: { group: 'recommend', collection: 'all', chapter: '' },
});
assert.equal(Router.parse('#/anthology/t999?book=recommend&ch=rec-short', routeContext).error, true);
// v0.22.0: season 路由往返与清洗
assert.equal(Router.encode({ page: 'book', book: { group: 'season', collection: 'all', chapter: 'sea-autumn', page: 1 } }), '#/book?group=season&ch=sea-autumn');
assert.deepEqual(Router.parse('#/book?group=season&ch=sea-winter', routeContext), { page: 'book', book: { group: 'season', collection: 'all', chapter: 'sea-winter', page: 1 } });
assert.deepEqual(Router.parse('#/book?group=season&ch=sea-bogus', routeContext).book, { group: 'season', collection: 'all', chapter: '', page: 1 }, 'unknown season chapter is dropped');
assert.deepEqual(Router.parse('#/book?group=season&ch=rec-short', routeContext).book, { group: 'season', collection: 'all', chapter: '', page: 1 }, 'chapter from another group is dropped');
assert.deepEqual(Router.parse('#/book?group=recommend&ch=sea-spring', routeContext).book, { group: 'recommend', collection: 'all', chapter: '', page: 1 }, 'season chapter under recommend is dropped');
assert.deepEqual(Router.parse('#/anthology/t001?book=season&ch=poet-1', routeContext).book, { group: 'season', collection: 'all', chapter: '' });
assert.deepEqual(Router.parse('#/anthology/t001?book=season&col=song&ch=sea-evergreen', routeContext).book, { group: 'season', collection: 'song', chapter: 'sea-evergreen' });
assert.equal(Router.encode({ page: 'anthology-poem', anthologyId: 't001', book: { group: 'bad', chapter: 'sea-spring' } }), '#/anthology/t001?book=recommend&ch=sea-spring');

// 8. XSS 转义、localStorage 运行时零访问与 app.js 零足迹审计
const hostileItem = {
  id: 't999"><script>alert(1)</script>',
  collection: '唐诗三百首',
  dynasty: '<img src=x onerror=alert(2)>',
  title: '<script>alert("title")</script>',
  author: '" onmouseover="alert(3)',
  form: '<svg onload=alert(4)>',
  bucket: 'short',
  lines: ['<script>alert(5)</script>'],
  pinyin: [['<img src=x onerror=alert(12)>']],
  sourceId: '"><foreignObject></foreignObject>',
  curatedId: null,
};
const hostileBookHtml = Book.view({
  items: [hostileItem],
  state: { group: 'recommend', collection: 'all', page: 1 },
  filterQuery: '"><script>alert(13)</script>',
  bookmark: {
    poemId: hostileItem.id,
    title: '<script>alert(14)</script>',
    author: '" onmouseover="alert(3)',
    chapterTitle: '<img src=x onerror=alert(15)>',
  },
});
const hostileBookletHtml = Book.exportBooklet({
  id: 'ch"><script>alert(16)</script>',
  volumeLabel: '<img src=x onerror=alert(17)>',
  title: '<script>alert(18)</script>',
  intro: '</style><script>alert(19)</script>',
  items: [hostileItem],
}, {
  page: 1,
  pinyin: true,
  includeNotes: true,
  noteForItem: () => ({
    label: '<script>alert("noteLabel")</script>',
    summary: '<img src=x onerror=alert("noteSum")>',
    appreciation: '" onmouseover="alert(3)<foreignObject></foreignObject>',
  }),
  collectionLabel: '<script>alert(20)</script>',
  groupLabel: '" onmouseover="alert(3)',
});
const hostilePoetHtml = WorldViews.poet({
  data: {
    ...world,
    authors: [{ ...world.authors[0], name: '" onmouseover="alert(3)' }],
  },
  poems,
  name: '" onmouseover="alert(3)',
  card: stubCard,
  landscape: stubLandscape,
  icon: stubIcon,
  anthologyItems: [hostileItem],
});
const hostileBookCtx = {
  group: 'recommend',
  collection: 'all',
  chapter: { id: 'ch"><script>alert(6)</script>', volumeLabel: '<b>v</b>', title: '<script>alert(7)</script>', items: [hostileItem] },
  index: 0,
  total: 1,
  prev: hostileItem,
  next: hostileItem,
  prevChapter: { id: 'p"><script>alert(8)</script>', title: '<script>alert(9)</script>' },
  nextChapter: { id: 'n"><script>alert(10)</script>', title: '<script>alert(11)</script>' },
};
const hostileDetailHtml = Anthology.detail({
  item: hostileItem,
  items: [hostileItem],
  worldAuthors: ['" onmouseover="alert(3)'],
  rhythm: Rhythm,
  bookContext: hostileBookCtx,
});
for (const html of [hostileBookHtml, hostileBookletHtml, hostilePoetHtml, hostileDetailHtml]) {
  assert(
    !/<script|<img|<svg\s+onload|<foreignObject|<\/style><script|\son(?:mouseover|error|load)="alert/i.test(html),
    'XSS payload must be strictly escaped'
  );
  assert(html.includes('&quot; onmouseover=&quot;alert(3)'), 'escaped attribute breakout must be present');
}
assert(
  hostileBookletHtml.includes('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:">') &&
  !/<script|<link|<img|<foreignObject|<\/style><script|<[a-z][^>]*\s(?:href|src|on[a-z]+)\s*=|https?:\/\/|\/\//i.test(hostileBookletHtml),
  'hostile exportBooklet output must still obey strict CSP and zero active/external tag attributes'
);

assert(
  !/localStorage|sessionStorage|ProgressStore|\b(?:save|mark|remember|preferences)\s*\(/.test(bookSource),
  'book.js must contain zero localStorage or progress persistence calls'
);

const isolatedCtx = { window: {}, globalThis: {} };
Object.defineProperty(isolatedCtx, 'localStorage', {
  get() { throw new Error('must never access localStorage'); },
});
Object.defineProperty(isolatedCtx.window, 'localStorage', {
  get() { throw new Error('must never access window.localStorage'); },
});
vm.runInNewContext(bookSource, isolatedCtx);
vm.runInNewContext(worldSource, isolatedCtx);
vm.runInNewContext(anthologySource, isolatedCtx);
const IsoBook = isolatedCtx.window.PoetryBook;
const IsoWorld = isolatedCtx.window.WorldViews;
const IsoAnth = isolatedCtx.window.PoetryAnthology;
assert(IsoBook.view({ items, state: { group: 'recommend', collection: 'all', page: 1 }, density: 'compact', exportPinyin: true }).includes('诗文目录'));
assert(IsoBook.filterChapterItems(ch0.items, '春晓').length > 0);
assert(IsoBook.pickFromChapter(ch0, ch0.items[0].id, 0) !== null);
assert(IsoBook.exportBooklet(ch0, { page: 1, pinyin: true }).includes('<!doctype html>'));
assert(IsoWorld.poet({ data: world, poems, name: '李白', card: stubCard, landscape: stubLandscape, icon: stubIcon, anthologyItems: items }).includes('poet-anthology'));
assert(IsoAnth.detail({ item: ch0.items[0], items, worldAuthors: worldAuthorNames, rhythm: Rhythm, bookContext: ctxFirst }).includes('book-toc-drawer'));

const appBookAndPoetSnippets = [
  appSource.match(/function recordBookBookmark\([^)]*\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/function bookFilterUpdate\([^)]*\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(route\.page==='book'\)[^\n]*/)?.[0] || '',
  appSource.match(/if\(route\.page==='anthology-poem'\)[^\n]*/)?.[0] || '',
  appSource.match(/book:\(\)=>[^\n]*/)?.[0] || '',
  appSource.match(/poet:\(\)=>[^\n]*/)?.[0] || '',
  appSource.match(/if\(d\.anthologyPoet\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(d\.bookGroup\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(d\.bookCol\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(d\.bookChapter\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(d\.bookDensity\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(d\.bookPage!==undefined\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(d\.bookResume\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(d\.bookRead\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(d\.bookBack!==undefined\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/case'book-filter-clear':[^\n]*/)?.[0] || '',
  appSource.match(/case'book-bookmark-clear':[^\n]*/)?.[0] || '',
  appSource.match(/case'book-pick':[^\n]*/)?.[0] || '',
  appSource.match(/case'book-export':[^\n]*/)?.[0] || '',
  appSource.match(/if\(e\.target\.id==='book-export-pinyin'\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(e\.target\.id==='book-export-notes'\)\{[^\n]*\}/)?.[0] || '',
  // v0.22.0 新增分支：当季直达、轻按钮导入纸上共读卡、详情页加入纸卡、移出已选、首页当季入口
  appSource.match(/if\(d\.bookSeason\)\{[^\n]*/)?.[0] || '',
  appSource.match(/if\(d\.paperBookChapter\)\{[^\n]*/)?.[0] || '',
  appSource.match(/if\(d\.paperAnthology\)\{[^\n]*/)?.[0] || '',
  appSource.match(/if\(d\.paperRemove\)\{[^\n]*/)?.[0] || '',
  appSource.match(/if\(currentPage==='home'\)\{const season=[^\n]*/)?.[0] || '',
];
assert.equal(appBookAndPoetSnippets.filter(Boolean).length, 26, 'all 26 book, season, paper-import, export-notes & anthologyPoet branches must match in app.js');
assert(/let\s+[^;\n]*bookExportNotes=false/.test(appSource), 'app.js must initialize bookExportNotes in memory');
assert(/book:\(\)=>Book\.view\([^)]*exportNotes:bookExportNotes/.test(appSource), 'app.js must pass exportNotes:bookExportNotes to Book.view()');
assert(/case'book-export':[^\n]*includeNotes:bookExportNotes/.test(appSource), 'app.js book-export handler must pass includeNotes:bookExportNotes');
for (const [needle, label] of [['d.bookSeason', 'bookSeason'], ['d.paperBookChapter', 'paperBookChapter'], ['d.paperAnthology', 'paperAnthology']]) {
  const snippet = appBookAndPoetSnippets.find(s => s.includes(needle));
  assert(snippet && snippet.includes('nav(') || (snippet && snippet.includes('render(')), `${label} branch navigates/render only`);
}
assert(/Paper\.normalize\(\{mode:'anthology'/.test(appBookAndPoetSnippets.find(s => s.includes('d.paperBookChapter'))), 'paperBookChapter imports through Paper.normalize anthology mode');
assert(/Book\.normalizeState\(\{group:'season'/.test(appBookAndPoetSnippets.find(s => s.includes('d.bookSeason'))), 'bookSeason goes through Book.normalizeState');
assert(/data-book-season=/.test(appBookAndPoetSnippets.find(s => s.includes("currentPage==='home'"))), 'home season entry uses data-book-season');
for (const snippet of appBookAndPoetSnippets) {
  assert(
    !/\b(?:save|mark|remember|preferences)\s*\(|localStorage|state\.(?:records|visits|favorites)/.test(snippet),
    `app.js book/anthologyPoet branch must never write learning footprint: ${snippet}`
  );
}
assert(/\bPoetryBook\b/.test(appSource) && /book/.test(routerSource), 'app.js and router.js must wire PoetryBook');

// 9. v0.23.0 侧栏突出入口、6 格移动端底栏与桌面端 sticky 卷目栏校验
const sidebarSnippet = appSource.match(/function sidebar\(\)\{[^\n]*\}/)?.[0] || '';
assert(
  /\[\['home','home','诗屿首页'\],\['book','book','诗文目录'\]/.test(sidebarSnippet),
  'sidebar() must place book immediately after home'
);
assert(
  sidebarSnippet.includes("id==='book'?' nav-item-featured':''") &&
  sidebarSnippet.includes("id==='book'?'<span class=\"nav-book-badge\">全卷</span>':''"),
  'sidebar() must render nav-item-featured and 全卷 badge on book nav item'
);
assert(
  appSource.includes("if(['book','anthology','anthology-poem'].includes(currentPage)){const active=$('.sidebar [data-page=\"book\"]');active.classList.add('active');active.setAttribute('aria-current','page');}"),
  'enrichView() must highlight [data-page="book"] for book/anthology/anthology-poem'
);
assert(
  stylesCssSource.split(/\r?\n/).some(line => line.includes('@media(max-width:720px)') && line.includes('.sidebar nav{height:100%;display:grid;grid-template-columns:repeat(6,1fr)')),
  'styles.css @media(max-width:720px) must use 6-column mobile nav grid'
);
assert(
  /@media\(min-width:851px\)\{\s*\.book-chapters\{\s*position:sticky;/.test(bookCssSource),
  'book.css @media(min-width:851px) must make .book-chapters sticky'
);

assert.equal(JSON.stringify({ poems, world, items }), beforeSnapshot, 'book checks must never mutate source data');

console.log('PASS: 16 book group×collection partitions (incl. classic 40, season 127/21/132/65/323 all, 668/348/280/40 exact union), rec-mengxue/rec-guwen/dyn-mx/dyn-gw/poet-classic-more, exportBooklet(includeNotes) & #book-export-notes, sidebar featured book & 6-col mobile/sticky CSS, router round-trip/sanitization, XSS escaping and zero localStorage/footprint writes.');

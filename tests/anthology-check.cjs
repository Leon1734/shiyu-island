const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const publicDir = path.join(root, 'public');

const A = require('../public/anthology.js');
const R = require('../public/router.js');
const Rhythm = require('../public/rhythm.js');

const anthologyDataSource = fs.readFileSync(path.join(publicDir, 'anthology-data.js'), 'utf8');
const classicsDataSource = fs.readFileSync(path.join(publicDir, 'classics-data.js'), 'utf8');
const anthologySource = fs.readFileSync(path.join(publicDir, 'anthology.js'), 'utf8');
const poemsBuffer = fs.readFileSync(path.join(publicDir, 'poems.js'));
const poemsSource = poemsBuffer.toString('utf8');
const appSource = fs.readFileSync(path.join(publicDir, 'app.js'), 'utf8');
const routerSource = fs.readFileSync(path.join(publicDir, 'router.js'), 'utf8');
const provenance = JSON.parse(fs.readFileSync(path.join(root, 'content/anthology-provenance.json'), 'utf8'));

// Syntax check for new anthology scripts
new vm.Script(anthologyDataSource, { filename: 'anthology-data.js' });
new vm.Script(anthologySource, { filename: 'anthology.js' });

// Load poems.js (verify byte-for-byte immutability against historical v0.12-v0.16 snapshot)
assert.equal(poemsBuffer.length, 60772, 'public/poems.js byte length must remain unchanged');
assert.equal(
  crypto.createHash('sha256').update(poemsBuffer).digest('hex'),
  'd6121058cc2128c2e735a8f43178e1c949abc6b79b899fc5d30003b748ca5c1c',
  'public/poems.js must remain byte-for-byte unchanged'
);

const dataCtx = { window: {} };
vm.runInNewContext(poemsSource, dataCtx);
vm.runInNewContext(anthologyDataSource, dataCtx);
vm.runInNewContext(classicsDataSource, dataCtx);
const poems = JSON.parse(JSON.stringify(dataCtx.window.POEMS));
const items = JSON.parse(JSON.stringify(dataCtx.window.POETRY_ANTHOLOGY));
const classics = JSON.parse(JSON.stringify(dataCtx.window.POETRY_CLASSICS));
const allItems = [...items, ...classics];
const beforeSnapshot = JSON.stringify({ poems, items, classics });

// 1. 语料校验：628 首（348 唐诗 + 280 宋词）、去重无重复、id 唯一、逐字拼音严格对齐、authorPinyin 非空、curatedId 匹配、provenance 一致
assert.equal(poems.length, 30, 'public/poems.js must keep 30 curated poems');
assert.equal(items.length, 628, 'anthology-data.js must contain 628 works (348 Tang + 280 Song)');
assert.equal(provenance.sourceUnmodified, true, 'anthology-provenance.json must record sourceUnmodified: true');
assert.deepEqual(provenance.collections, ['唐诗三百首', '宋词三百首']);
assert.equal(provenance.rawCount, 639);
assert.equal(provenance.tangCount, 348);
assert.equal(provenance.songCount, 280);
assert.equal(provenance.exportedCount, 628);
assert.equal(provenance.deduplicatedCount, 11);
assert.equal(provenance.records.length, 628);

const PUNCT_STRIP = /[，。！？、；：“”‘’（）《》·—…,.!?;:\[\]\s]/g;
const seenIds = new Set();
const seenDedupKeys = new Set();
const poemsById = new Map(poems.map(p => [p.id, p]));
let curatedCount = 0;
let tangCount = 0;
let songCount = 0;

items.forEach((item, idx) => {
  const isTang = idx < 348;
  const expectedId = isTang
    ? `t${String(idx + 1).padStart(3, '0')}`
    : `s${String(idx - 348 + 1).padStart(3, '0')}`;
  assert.equal(item.id, expectedId, `invalid or out-of-order id at ${idx}: ${item.id} (expected ${expectedId})`);
  assert(!seenIds.has(item.id), `duplicate anthology id: ${item.id}`);
  seenIds.add(item.id);

  if (isTang) {
    tangCount++;
    assert.equal(item.collection, '唐诗三百首', `${item.id} collection mismatch`);
    assert(typeof item.form === 'string' && item.form.length > 0 && item.form !== '宋词', `${item.id} invalid Tang form`);
  } else {
    songCount++;
    assert.equal(item.collection, '宋词三百首', `${item.id} collection mismatch`);
    assert.equal(item.dynasty, '宋', `${item.id} dynasty must be 宋`);
    assert.equal(item.form, '宋词', `${item.id} form must be 宋词`);
    assert.equal(item.curatedId, null, `${item.id} Song Ci must not have curatedId`);
  }

  assert(typeof item.title === 'string' && item.title.trim().length > 0, `${item.id} title missing`);
  assert(typeof item.author === 'string' && item.author.trim().length > 0, `${item.id} author missing`);
  assert(typeof item.authorPinyin === 'string' && item.authorPinyin.trim().length > 0, `${item.id} authorPinyin missing`);
  assert(Array.isArray(item.lines) && item.lines.length > 0, `${item.id} lines missing`);
  assert(Array.isArray(item.pinyin), `${item.id} pinyin must be an array`);
  assert.equal(item.lines.length, item.pinyin.length, `${item.id} lines/pinyin length mismatch`);

  const joinedBody = item.lines.join('').replace(PUNCT_STRIP, '');
  const dedupKey = `${item.author.trim()}|${joinedBody.slice(0, 14)}`;
  assert(!seenDedupKeys.has(dedupKey), `duplicate (author, first-14-chars) key: ${item.id} ${dedupKey}`);
  seenDedupKeys.add(dedupKey);

  item.lines.forEach((line, lineIdx) => {
    const chars = Array.from(line);
    const pyRow = item.pinyin[lineIdx];
    const pyTokens = Array.isArray(pyRow)
      ? pyRow
      : (typeof pyRow === 'string' && pyRow ? pyRow.split(' ') : []);
    assert.equal(
      chars.length,
      pyTokens.length,
      `${item.id}[${lineIdx}] character count (${chars.length}) must equal pinyin token count (${pyTokens.length})`
    );
  });

  if (item.curatedId !== null && item.curatedId !== undefined) {
    curatedCount++;
    const curated = poemsById.get(item.curatedId);
    assert(curated, `${item.id} curatedId ${item.curatedId} must exist in poems.js`);
    assert(
      curated.author === item.author || curated.source?.id === item.sourceId,
      `${item.id} curated poem mismatch (${curated.author} vs ${item.author})`
    );
  }

  const prov = provenance.records[idx];
  assert.equal(prov.id, item.id);
  assert.equal(prov.collection, item.collection);
  assert.equal(prov.title, item.title);
  assert.equal(prov.author, item.author);
  assert.equal(prov.sourceId, item.sourceId);
  assert.equal(prov.form, item.form);
  assert.equal(prov.curatedId, item.curatedId);
});

assert.equal(tangCount, 348);
assert.equal(songCount, 280);
assert.equal(seenIds.size, 628);
assert.equal(seenDedupKeys.size, 628);
assert.equal(curatedCount, 9, 'expected 9 curated links matching poems.js');

// 2. 筛选、四档馆藏（all/tang/song/classic）、作者无调拼音与分页校验：collections、forms、authors、themes、normalizeFilter、filter、paginate
assert.deepEqual(A.collections.map(c => c.id), ['all', 'tang', 'song', 'classic']);
assert(A.forms.includes('宋词') && A.forms.includes('蒙学') && A.forms.includes('古文'), 'forms must include 宋词、蒙学、古文');

const authorList = A.authors(allItems);
assert(authorList.length > 0, 'authors() must return non-empty list');
assert.equal(authorList.reduce((sum, a) => sum + a.count, 0), 668, 'author counts must sum to 668');
for (let i = 1; i < authorList.length; i++) {
  assert(authorList[i - 1].count >= authorList[i].count, 'authors() must be sorted by descending count');
}
assert.deepEqual(A.authors(null), []);

const themeList = A.themes(allItems);
assert.equal(themeList[0], '全部');
assert(themeList.includes('综合名篇'), 'themes() must include 综合名篇 when items have empty theme');
assert.deepEqual(A.themes([]), ['全部']);

const cleanDefault = A.normalizeFilter(null, allItems);
assert.deepEqual(cleanDefault, {
  collection: 'all',
  query: '',
  form: '全部',
  theme: '全部',
  author: '全部',
  bucket: 'all',
  page: 1,
});

const dirtyFilter = A.normalizeFilter({
  collection: '__proto__',
  query: 'x'.repeat(120),
  form: '__proto__',
  theme: '不存在的主题',
  author: 'constructor',
  bucket: 'evil',
  page: -3.7,
}, allItems);
assert.equal(dirtyFilter.collection, 'all');
assert.equal(dirtyFilter.query.length, 80, 'query must truncate to 80 chars');
assert.equal(dirtyFilter.form, '全部');
assert.equal(dirtyFilter.theme, '全部');
assert.equal(dirtyFilter.author, '全部');
assert.equal(dirtyFilter.bucket, 'all');
assert.equal(dirtyFilter.page, 1);

const songScopedClean = A.normalizeFilter({
  collection: 'song',
  author: '李白',
  theme: '边塞征战',
  form: '宋词',
  page: 2,
}, allItems);
assert.equal(songScopedClean.collection, 'song');
assert.equal(songScopedClean.author, '全部', 'Tang-only author must be cleared when collection=song');
assert.equal(songScopedClean.theme, '全部', 'Tang-only theme must be cleared when collection=song');
assert.equal(songScopedClean.form, '宋词');
assert.equal(songScopedClean.page, 2);

assert.equal(A.normalizeFilter({ page: 3.9 }, allItems).page, 3);
assert.equal(A.normalizeFilter({ page: NaN }, allItems).page, 1);
assert.equal(A.normalizeFilter({ page: Infinity }, allItems).page, 1);

// filter() by collection (tang/song/classic), form (including 宋词/蒙学/古文), theme (including 综合名篇), author, bucket, Hanzi & NFD toneless pinyin (including authorPinyin)
const tangFiltered = A.filter(allItems, { collection: 'tang' });
const songFiltered = A.filter(allItems, { collection: 'song' });
const classicFiltered = A.filter(allItems, { collection: 'classic' });
assert.equal(tangFiltered.length, 348);
assert(tangFiltered.every(x => x.collection === '唐诗三百首' && x.id.startsWith('t')));
assert.equal(songFiltered.length, 280);
assert(songFiltered.every(x => x.collection === '宋词三百首' && x.id.startsWith('s')));
assert.equal(classicFiltered.length, 40);
assert(classicFiltered.every(x => x.collection === '启蒙古文' && x.id.startsWith('c')));

const wuyanJueju = A.filter(allItems, { form: '五言绝句' });
assert(wuyanJueju.length > 0 && wuyanJueju.every(x => x.form === '五言绝句'));
const songCiForm = A.filter(allItems, { form: '宋词' });
assert.equal(songCiForm.length, 280);
assert(songCiForm.every(x => x.form === '宋词'));
const mengxueForm = A.filter(allItems, { form: '蒙学' });
assert.equal(mengxueForm.length, 18);
assert(mengxueForm.every(x => x.form === '蒙学'));
const guwenForm = A.filter(allItems, { form: '古文' });
assert.equal(guwenForm.length, 22);
assert(guwenForm.every(x => x.form === '古文'));

const emptyThemeItems = A.filter(allItems, { theme: '综合名篇' });
assert(emptyThemeItems.length > 0 && emptyThemeItems.every(x => !x.theme || !x.theme.trim()));

const libaiItems = A.filter(allItems, { author: '李白' });
assert(libaiItems.length > 0 && libaiItems.every(x => x.author === '李白'));

const shortItems = A.filter(allItems, { bucket: 'short' });
const midItems = A.filter(allItems, { bucket: 'mid' });
const longItems = A.filter(allItems, { bucket: 'long' });
const curatedItems = A.filter(allItems, { bucket: 'curated' });
assert(shortItems.length > 0 && shortItems.every(x => x.lines.length <= 4 && x.bucket === 'short'));
assert(midItems.length > 0 && midItems.every(x => x.lines.length >= 5 && x.lines.length <= 8 && x.bucket === 'mid'));
assert(longItems.length > 0 && longItems.every(x => x.lines.length > 8 && x.bucket === 'long'));
assert.equal(shortItems.length + midItems.length + longItems.length, 668);
assert.equal(curatedItems.length, 9);
assert(curatedItems.every(x => Boolean(x.curatedId)));

// Hanzi, title/lines NFD toneless pinyin & authorPinyin queries
assert(A.filter(allItems, { query: '将进酒' }).some(x => x.id === 't001'));
assert(A.filter(allItems, { query: 'qiang jin jiu' }).some(x => x.id === 't001'));
assert(A.filter(allItems, { query: 'qiāng jìn jiǔ' }).some(x => x.id === 't001'));
assert(A.filter(allItems, { query: 'chun mian bu jue xiao' }).some(x => x.id === 't012'));
assert(A.filter(allItems, { query: 'BAI RI YI SHAN JIN' }).some(x => x.id === 't040'));
assert(A.filter(allItems, { query: 'li bai' }).some(x => x.id === 't001' && x.author === '李白'));
assert(A.filter(allItems, { query: 'su shi' }).some(x => x.id === 's002' && x.author === '苏轼'));
assert(A.filter(allItems, { query: 'li qing zhao' }).some(x => x.id === 's008' && x.author === '李清照'));
assert(A.filter(allItems, { query: 'ming yue ji shi you' }).some(x => x.id === 's002'));
assert(A.filter(allItems, { query: 'lou shi ming' }).some(x => x.id === 'c018'));

// paginate() for all (668 -> 28 pages, last 20) & song (280 -> 12 pages, last 16)
assert.equal(A.PAGE_SIZE, 24);
const page1 = A.paginate(allItems, 1);
assert.equal(page1.items.length, 24);
assert.equal(page1.page, 1);
assert.equal(page1.total, 668);
assert.equal(page1.totalPages, 28);
assert.equal(page1.start, 1);
assert.equal(page1.end, 24);

const clampedHigh = A.paginate(allItems, 999);
assert.equal(clampedHigh.page, 28);
assert.equal(clampedHigh.items.length, 20);
assert.equal(clampedHigh.start, 649);
assert.equal(clampedHigh.end, 668);

const songPage1 = A.paginate(songFiltered, 1);
assert.equal(songPage1.total, 280);
assert.equal(songPage1.totalPages, 12);
assert.equal(songPage1.items.length, 24);
const songPageLast = A.paginate(songFiltered, 99);
assert.equal(songPageLast.page, 12);
assert.equal(songPageLast.items.length, 16);
assert.equal(songPageLast.start, 265);
assert.equal(songPageLast.end, 280);

const clampedLow = A.paginate(allItems, -5);
assert.equal(clampedLow.page, 1);
assert.equal(clampedLow.items.length, 24);

const emptyPage = A.paginate([], 3);
assert.deepEqual(emptyPage, { items: [], page: 1, totalPages: 1, total: 0, start: 0, end: 0 });

// 3. 视图与导出安全校验：gallery(), detail()（含宋词、启蒙古文与 appreciationHtml）, exportCard(), XSS 转义
const galleryHtml = A.gallery({ items: allItems, state: { page: 1 }, age: '7–9' });
assert(galleryHtml.includes('收录 668 篇作品（唐诗 348 首 · 宋词 280 首 · 启蒙古文 40 篇）'));
assert(galleryHtml.includes('第 1 / 28 页 · 共 668 首'));
assert(galleryHtml.includes('data-anthology-col="all"'));
assert(galleryHtml.includes('data-anthology-col="tang"'));
assert(galleryHtml.includes('data-anthology-col="song"'));
assert(galleryHtml.includes('data-anthology-col="classic"'));
assert.equal((galleryHtml.match(/class="anthology-card-item"/g) || []).length, 24);
assert(galleryHtml.includes('data-anthology-page="0" disabled'), 'page 1 prev button must be disabled');

const galleryLastHtml = A.gallery({ items: allItems, state: { page: 999 }, age: '2–3' });
assert(galleryLastHtml.includes('第 28 / 28 页 · 共 668 首'));
assert.equal((galleryLastHtml.match(/class="anthology-card-item"/g) || []).length, 20);
assert(galleryLastHtml.includes('data-anthology-page="29" disabled'), 'last page next button must be disabled');
assert(galleryLastHtml.includes('class="anthology-young"'), '2–3 age must show gentle nursery guidance');

const gallerySongHtml = A.gallery({ items: allItems, state: { collection: 'song', page: 1 }, age: '7–9' });
assert(gallerySongHtml.includes('第 1 / 12 页 · 共 280 首'));
assert(gallerySongHtml.includes('data-anthology-col="song" aria-pressed="true"'));
assert.equal((gallerySongHtml.match(/class="anthology-card-item"/g) || []).length, 24);

const galleryClassicHtml = A.gallery({ items: allItems, state: { collection: 'classic', page: 1 }, age: '7–9' });
assert(galleryClassicHtml.includes('第 1 / 2 页 · 共 40 首'));
assert(galleryClassicHtml.includes('data-anthology-col="classic" aria-pressed="true"'));
assert.equal((galleryClassicHtml.match(/class="anthology-card-item"/g) || []).length, 24);

const galleryEmptyHtml = A.gallery({ items: allItems, state: { query: '不存在的诗句xyz' } });
assert(galleryEmptyHtml.includes('class="anthology-empty"'));
assert(galleryEmptyHtml.includes('data-action="anthology-reset"'));

const curatedSample = A.find(allItems, 't012');
assert(curatedSample && curatedSample.curatedId === 'p01');
const nonCuratedSample = A.find(allItems, 't001');
assert(nonCuratedSample && nonCuratedSample.curatedId === null);
const songSample = A.find(allItems, 's002');
assert(songSample && songSample.author === '苏轼' && songSample.form === '宋词');

const detailCurated = A.detail({
  item: curatedSample,
  items: allItems,
  showPinyin: false,
  showBreaks: false,
  age: '7–9',
  rhythm: Rhythm,
  pronunciationHtml: '<details id="pron-panel"></details>',
  appreciationHtml: '<section id="appreciation-card"></section>',
});
assert(detailCurated.includes('data-open="p01"'), 'detail() for curated item must render curated lesson link');
assert(detailCurated.includes('id="anthology-export-notes" type="checkbox"'), 'detail() must render #anthology-export-notes checkbox');
assert(!detailCurated.includes('id="anthology-export-notes" type="checkbox" checked'), 'detail() default exportNotes must be unchecked');
const detailExportNotesChecked = A.detail({
  item: curatedSample,
  items: allItems,
  rhythm: Rhythm,
  exportNotes: true,
});
assert(detailExportNotesChecked.includes('id="anthology-export-notes" type="checkbox" checked'), 'detail({ exportNotes: true }) must render #anthology-export-notes checked');
assert(detailCurated.includes('进入精读课'));
assert(detailCurated.includes('data-action="anthology-breaks"'), 'Tang poem detail() must show rhythm breaks toggle');
assert(!detailCurated.includes('class="rhythm-break"'), 'showBreaks: false must not insert rhythm breaks');
assert(detailCurated.includes('class="pinyin-off"'), 'showPinyin: false must hide rt via pinyin-off');
assert(
  detailCurated.indexOf('id="pron-panel"') < detailCurated.indexOf('id="appreciation-card"') &&
  detailCurated.indexOf('id="appreciation-card"') < detailCurated.indexOf('class="anthology-coread"'),
  'appreciationHtml must be inserted between #pron-panel and .anthology-coread'
);

const detailNonCurated = A.detail({
  item: nonCuratedSample,
  items,
  showPinyin: true,
  showBreaks: false,
  age: '4–6',
  rhythm: Rhythm,
});
assert(!detailNonCurated.includes('anthology-curated-link'), 'non-curated item must not show curated lesson link');
assert(!detailNonCurated.includes('class="pinyin-off"'), 'showPinyin: true must reveal rt');

let rhythmCalls = 0;
const spyRhythm = {
  breaksForLine(line) {
    rhythmCalls++;
    return Rhythm.breaksForLine(line);
  },
};
const detailWithBreaks = A.detail({
  item: curatedSample,
  items,
  showPinyin: true,
  showBreaks: true,
  age: '7–9',
  rhythm: spyRhythm,
});
assert.equal(rhythmCalls, curatedSample.lines.length, 'detail() with showBreaks: true must invoke Rhythm.breaksForLine per line');
assert(detailWithBreaks.includes('class="rhythm-break"'), 'detail() with showBreaks: true must render .rhythm-break');

let songRhythmCalls = 0;
const songSpyRhythm = {
  breaksForLine(line) {
    songRhythmCalls++;
    return Rhythm.breaksForLine(line);
  },
};
const detailSong = A.detail({
  item: songSample,
  items,
  showPinyin: true,
  showBreaks: true,
  age: '7–9',
  rhythm: songSpyRhythm,
});
assert(detailSong.includes(`宋 · ${songSample.author} · 宋词`), 'Song Ci detail() must render 宋 · author · 宋词');
assert(!detailSong.includes('data-action="anthology-breaks"'), 'Song Ci detail() must not render rhythm breaks toggle button');
assert(!detailSong.includes('class="rhythm-break"'), 'Song Ci detail() must never insert 5/7-char rhythm breaks');
assert.equal(songRhythmCalls, 0, 'Song Ci detail() must not call Rhythm.breaksForLine even when showBreaks=true');
assert(detailSong.includes('朗读全词'), 'Song Ci detail() speak button must say 朗读全词');

const mengxueSample = A.find(allItems, 'c001');
const guwenSample = A.find(allItems, 'c025');
assert(mengxueSample && mengxueSample.form === '蒙学');
assert(guwenSample && guwenSample.form === '古文');
const detailMengxueOff = A.detail({ item: mengxueSample, items: allItems, showPinyin: true, showBreaks: false, rhythm: Rhythm });
assert(detailMengxueOff.includes('data-action="anthology-breaks"') && detailMengxueOff.includes('拍手节奏 关'));
assert(!detailMengxueOff.includes('class="rhythm-break"'));
const detailMengxueOn = A.detail({ item: mengxueSample, items: allItems, showPinyin: true, showBreaks: true, rhythm: Rhythm });
assert(detailMengxueOn.includes('data-action="anthology-breaks"') && detailMengxueOn.includes('拍手节奏 开'));
assert(detailMengxueOn.includes('class="rhythm-break"'));
const detailGuwen = A.detail({ item: guwenSample, items: allItems, showPinyin: true, showBreaks: true, rhythm: Rhythm });
assert(!detailGuwen.includes('data-action="anthology-breaks"') && !detailGuwen.includes('class="rhythm-break"'));

for (const age of ['2–3', '4–6', '7–9', '10–12']) {
  const tip = A.coReadTip(curatedSample, age);
  assert(typeof tip === 'string' && tip.includes('不写入学习足迹'), `coReadTip(Tang, ${age}) must clarify footprint isolation`);
  const songTip = A.coReadTip(songSample, age);
  assert(
    typeof songTip === 'string' && songTip.includes('不写入学习足迹') && songTip.includes('宋词长短句'),
    `coReadTip(Song, ${age}) must clarify Song Ci phrasing & footprint isolation`
  );
}

// exportCard(item, { pinyin: true/false, note }) for Tang & Song Ci, strict CSP & XSS escaping
const cardNoPinyin = A.exportCard(curatedSample, { pinyin: false });
assert(cardNoPinyin.startsWith('<!doctype html>'));
assert(cardNoPinyin.includes('default-src \'none\''), 'exportCard must enforce strict CSP default-src none');
assert(!/<script|<link|\bhref\s*=|\bsrc\s*=|<foreignObject|\bon[a-z]+\s*=/i.test(cardNoPinyin), 'exportCard(pinyin:false) must contain no scripts/links/external refs/handlers');
assert(!cardNoPinyin.includes('<rt'), 'exportCard(pinyin:false) must not emit <rt>');
assert(!cardNoPinyin.includes('class="card-note"'), 'exportCard default note:null must not render .card-note');

const cardWithNote = A.exportCard(curatedSample, {
  pinyin: false,
  note: {
    tierLabel: '精读联动赏析',
    summary: '测试大意摘要',
    appreciation: '测试赏析文字',
  },
});
assert(cardWithNote.includes('default-src \'none\''), 'exportCard(note) must enforce strict CSP default-src none');
assert(!/<script|<link|\bhref\s*=|\bsrc\s*=|<foreignObject|\bon[a-z]+\s*=/i.test(cardWithNote), 'exportCard(note) must contain no scripts/links/external refs/handlers');
assert(cardWithNote.includes('class="card-note"'), 'exportCard(note) must render .card-note');
assert(cardWithNote.includes('<strong>精读联动赏析</strong>'));
assert(cardWithNote.includes('<p>测试大意摘要</p>'));
assert(cardWithNote.includes('<p>测试赏析文字</p>'));

const cardWithPinyin = A.exportCard(curatedSample, { pinyin: true });
assert(cardWithPinyin.includes('default-src \'none\''));
assert(!/<script|<link|\bhref\s*=|\bsrc\s*=|<foreignObject|\bon[a-z]+\s*=/i.test(cardWithPinyin), 'exportCard(pinyin:true) must contain no scripts/links/external refs/handlers');
assert(cardWithPinyin.includes('<ruby>') && cardWithPinyin.includes('<rt>'), 'exportCard(pinyin:true) must emit <ruby> and <rt>');

const songCardNoPinyin = A.exportCard(songSample, { pinyin: false });
assert(songCardNoPinyin.includes('default-src \'none\''), 'Song Ci exportCard must enforce strict CSP default-src none');
assert(songCardNoPinyin.includes('宋词藏书阁阅读单') && songCardNoPinyin.includes('宋词三百首'));
assert(!/<script|<link|\bhref\s*=|\bsrc\s*=|<foreignObject|\bon[a-z]+\s*=/i.test(songCardNoPinyin), 'Song Ci exportCard(pinyin:false) must contain no dangerous tags/attrs');
assert(!songCardNoPinyin.includes('<rt'), 'Song Ci exportCard(pinyin:false) must not emit <rt>');

const songCardWithPinyin = A.exportCard(songSample, { pinyin: true });
assert(songCardWithPinyin.includes('default-src \'none\''));
assert(!/<script|<link|\bhref\s*=|\bsrc\s*=|<foreignObject|\bon[a-z]+\s*=/i.test(songCardWithPinyin), 'Song Ci exportCard(pinyin:true) must contain no dangerous tags/attrs');
assert(songCardWithPinyin.includes('<ruby>') && songCardWithPinyin.includes('<rt>'), 'Song Ci exportCard(pinyin:true) must emit <ruby> and <rt>');

assert.throws(() => A.exportCard(null), /没有找到这首诗/);

const hostileItem = {
  id: 's999"><script>alert(1)</script>',
  collection: '宋词三百首',
  title: '<script>alert("xss")</script>',
  author: '" onmouseover="alert(2)',
  authorPinyin: '<script>alert(9)</script>',
  dynasty: '<img src=x onerror=alert(3)>',
  form: '<svg onload=alert(4)>',
  theme: '</style><script>alert(5)</script>',
  bucket: 'short',
  lines: ['<script>alert(6)</script>'],
  pinyin: ['<img src=x onerror=alert(7)>'],
  titlePinyin: 'xss',
  sourceId: '"><foreignObject></foreignObject>',
  curatedId: null,
};
const hostileCard = A.exportCard(hostileItem, {
  pinyin: true,
  note: {
    label: '<script>alert("nl")</script>',
    summary: '<img src=x onerror=alert("ns")>',
    appreciation: '" onmouseover="alert(2)<foreignObject></foreignObject>',
  },
});
const hostileGallery = A.gallery({ items: [hostileItem], state: { query: '<script>alert(8)</script>' } });
const hostileDetail = A.detail({ item: hostileItem, items: [hostileItem], showPinyin: true, showBreaks: false, rhythm: Rhythm });

for (const html of [hostileCard, hostileGallery, hostileDetail]) {
  assert(
    !/<script|<link|<img|<foreignObject|<\/style><script|\son(?:mouseover|error|load)="alert/i.test(html),
    'hostile XSS payload must be strictly escaped'
  );
  assert(html.includes('&lt;script&gt;'), 'escaped <script> must be present');
  assert(html.includes('&quot; onmouseover=&quot;alert(2)'), 'escaped attribute breakout must be present');
}

// 4. 路由与足迹隔离校验
const routeContext = {
  poems,
  authors: [],
  images: [],
  themes: [],
  anthology: allItems,
};

const anthologyCases = [
  { page: 'anthology', anthology: { collection: 'all', query: '', form: '全部', theme: '全部', author: '全部', bucket: 'all', page: 1 } },
  { page: 'anthology', anthology: { collection: 'tang', query: 'chun xiao', form: '五言绝句', theme: '山水田园', author: '孟浩然', bucket: 'short', page: 2 } },
  { page: 'anthology', anthology: { collection: 'song', query: 'su shi', form: '宋词', theme: '综合名篇', author: '苏轼', bucket: 'long', page: 1 } },
  { page: 'anthology', anthology: { collection: 'classic', query: '', form: '蒙学', theme: '全部', author: '王应麟', bucket: 'all', page: 1 } },
  { page: 'anthology', anthology: { collection: 'classic', query: '', form: '古文', theme: '全部', author: '全部', bucket: 'all', page: 1 } },
  { page: 'anthology', anthology: { collection: 'all', query: '', form: '全部', theme: '综合名篇', author: '全部', bucket: 'curated', page: 1 } },
];
for (const route of anthologyCases) {
  const encoded = R.encode(route);
  assert(encoded.startsWith('#/anthology'), `encoded route must start with #/anthology: ${encoded}`);
  if (route.anthology.collection === 'all') {
    assert(!/[?&]col=/.test(encoded), `default collection=all must omit col param: ${encoded}`);
  } else {
    assert(encoded.includes(`col=${route.anthology.collection}`), `encoded route must include col=${route.anthology.collection}: ${encoded}`);
  }
  const parsed = R.parse(encoded, routeContext);
  assert.deepEqual(parsed, route, `router round-trip failed for ${encoded}`);
}

for (const detailRoute of [
  { page: 'anthology-poem', anthologyId: 't012' },
  { page: 'anthology-poem', anthologyId: 's002' },
  { page: 'anthology-poem', anthologyId: 's280' },
  { page: 'anthology-poem', anthologyId: 'c001' },
  { page: 'anthology-poem', anthologyId: 'c030' },
  { page: 'anthology-poem', anthologyId: 'c040' },
]) {
  const encodedDetail = R.encode(detailRoute);
  assert.equal(encodedDetail, `#/anthology/${detailRoute.anthologyId}`);
  assert.deepEqual(R.parse(encodedDetail, routeContext), detailRoute);
}

for (const badHash of ['#/anthology/evil', '#/anthology/t999', '#/anthology/s281', '#/anthology/c041', '#/anthology/t001/extra']) {
  const badParsed = R.parse(badHash, routeContext);
  assert.equal(badParsed.error, true, `${badHash} must return error: true`);
}

const rateDetailHtml = A.detail({ item: A.find(allItems, 't001'), items: allItems, speechRateId: 'gentle' });
assert(rateDetailHtml.includes('id="anthology-rate"') && rateDetailHtml.includes('value="gentle" selected'));

const dirtyParsed = R.parse('#/anthology?col=evil&form=evil&theme=evil&author=evil&bucket=evil&pg=0', routeContext);
assert.deepEqual(dirtyParsed, {
  page: 'anthology',
  anthology: { collection: 'all', query: '', form: '全部', theme: '全部', author: '全部', bucket: 'all', page: 1 },
});

const crossColParsed = R.parse('#/anthology?col=song&author=%E6%9D%8E%E7%99%BD&form=%E5%AE%8B%E8%AF%8D&pg=2', routeContext);
assert.deepEqual(crossColParsed, {
  page: 'anthology',
  anthology: { collection: 'song', query: '', form: '宋词', theme: '全部', author: '全部', bucket: 'all', page: 2 },
});

// Static & runtime footprint/localStorage isolation audit
assert(
  !/localStorage|sessionStorage|ProgressStore|\b(?:save|mark|remember|preferences)\s*\(/.test(anthologySource),
  'anthology.js must contain zero localStorage or progress persistence calls'
);

const isolatedCtx = { window: {}, globalThis: {} };
Object.defineProperty(isolatedCtx, 'localStorage', {
  get() { throw new Error('anthology.js must never touch localStorage'); },
});
Object.defineProperty(isolatedCtx.window, 'localStorage', {
  get() { throw new Error('anthology.js must never touch window.localStorage'); },
});
vm.runInNewContext(anthologySource, isolatedCtx);
const IsolatedA = isolatedCtx.window.PoetryAnthology;
assert(IsolatedA.gallery({ items, state: { page: 1 } }).includes('唐诗三百首'));
assert(IsolatedA.gallery({ items, state: { collection: 'song', page: 1 } }).includes('宋词三百首'));
assert(IsolatedA.detail({ item: curatedSample, items, showPinyin: true, showBreaks: true, rhythm: Rhythm }).includes('春晓'));
assert(IsolatedA.detail({ item: songSample, items, showPinyin: true, showBreaks: true, rhythm: Rhythm }).includes('水调歌头'));
assert(IsolatedA.exportCard(curatedSample, { pinyin: true }).includes('<ruby>'));
assert(IsolatedA.exportCard(songSample, { pinyin: true }).includes('<ruby>'));

// Audit app.js anthology handlers, search bridge & render/route branches for zero footprint writes
const appAnthologySnippets = [
  appSource.match(/function anthologySearch\([^)]*\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/function anthologySearchBridgeHtml\([^)]*\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(route\.page==='anthology'\)[^\n]*/)?.[0] || '',
  appSource.match(/if\(route\.page==='anthology-poem'\)[^\n]*/)?.[0] || '',
  appSource.match(/anthology:\(\)=>[\s\S]*?\n   'anthology-poem':\(\)=>[^\n]*/)?.[0] || '',
  appSource.match(/if\(d\.anthology&&[\s\S]*?if\(d\.anthologyReadLine!==undefined\)[^\n]*/)?.[0] || '',
  appSource.match(/if\(d\.anthologyCol\)\{[^\n]*\}/)?.[0] || '',
  appSource.match(/if\(d\.anthologySearch!==undefined\)\{[^\n]*\}/)?.[0] || '',
  ...(appSource.match(/case'anthology-[^']+':[^\n]*/g) || []),
  ...(appSource.match(/if\(e\.target\.id==='anthology-[^']+'\)\{[^}]*\}/g) || []),
];
assert(appAnthologySnippets.filter(Boolean).length >= 18, 'app.js must wire all anthology handlers, bridge and collection branches');
for (const snippet of appAnthologySnippets) {
  assert(
    !/\b(?:save|mark|remember|preferences)\s*\(|localStorage|state\.(?:records|visits|favorites)/.test(snippet),
    `app.js anthology branch must never write learning footprint: ${snippet.trim()}`
  );
}
assert(
  /\bPoetryAnthology\b/.test(appSource) &&
  /anthologySearchBridgeHtml/.test(appSource) &&
  /anthologyCol/.test(appSource) &&
  /anthology/.test(routerSource),
  'app.js and router.js must wire anthology, collection switcher and search bridge'
);
assert(/let\s+[^;\n]*anthologyExportNotes=false/.test(appSource), 'app.js must initialize anthologyExportNotes in memory');
assert(/'anthology-poem':\(\)=>[^\n]*exportNotes:anthologyExportNotes/.test(appSource), 'app.js must pass exportNotes:anthologyExportNotes to Anthology.detail()');
assert(/case'anthology-export':[^\n]*anthologyExportNotes/.test(appSource), 'app.js anthology-export handler must read anthologyExportNotes');
assert(/if\(e\.target\.id==='anthology-export-notes'\)\{anthologyExportNotes=e\.target\.checked;return render\(\);\}/.test(appSource), 'app.js must update anthologyExportNotes cleanly without persistence');

// Verify source data immutability
assert.equal(JSON.stringify({ poems, items, classics }), beforeSnapshot, 'anthology checks must never mutate source data');

console.log('PASS: 668 anthology+classics works (348 Tang + 280 Song + 40 Classics), unique ids & deduplication, strict per-char pinyin alignment, non-empty authorPinyin, 9 curated matches, immutable poems.js, collection/form/authorPinyin filters, Song Ci & classics (蒙学拍手节奏/古文隐藏) detail(+appreciationHtml/#anthology-export-notes/#anthology-rate)/exportCard(note) CSP/XSS, router col/s001-s280/c001-c040 round-trip and zero footprint/localStorage isolation.');

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const publicDir = path.join(root, 'public');

const Book = require('../public/book.js');
const Anthology = require('../public/anthology.js');
const Paper = require('../public/paper.js');
const Router = require('../public/router.js');
const Nursery = require('../public/nursery.js');
const Rhythm = require('../public/rhythm.js');

const classicsBuffer = fs.readFileSync(path.join(publicDir, 'classics-data.js'));
const classicsSource = classicsBuffer.toString('utf8');
const anthologyDataSource = fs.readFileSync(path.join(publicDir, 'anthology-data.js'), 'utf8');
const poemsBuffer = fs.readFileSync(path.join(publicDir, 'poems.js'));
const poemsSource = poemsBuffer.toString('utf8');
const provenance = JSON.parse(fs.readFileSync(path.join(root, 'content/classics-provenance.json'), 'utf8'));

// 1. 语法与基线校验
new vm.Script(classicsSource, { filename: 'classics-data.js' });
assert.equal(poemsBuffer.length, 60772, 'public/poems.js byte length must remain 60772');
assert.equal(
  crypto.createHash('sha256').update(poemsBuffer).digest('hex'),
  'd6121058cc2128c2e735a8f43178e1c949abc6b79b899fc5d30003b748ca5c1c',
  'public/poems.js SHA-256 must remain unchanged'
);

const dataCtx = { window: {} };
vm.runInNewContext(poemsSource, dataCtx);
vm.runInNewContext(anthologyDataSource, dataCtx);
vm.runInNewContext(classicsSource, dataCtx);

const poems = JSON.parse(JSON.stringify(dataCtx.window.POEMS));
const anthology = JSON.parse(JSON.stringify(dataCtx.window.POETRY_ANTHOLOGY));
const classics = JSON.parse(JSON.stringify(dataCtx.window.POETRY_CLASSICS));
const allItems = [...anthology, ...classics];
const beforeSnapshot = JSON.stringify({ poems, anthology, classics });

// 2. 启蒙古文 40 篇结构、顺序、声调拼音与溯源校验
assert.equal(classics.length, 40, 'POETRY_CLASSICS must contain 40 works (c001-c040)');
assert.equal(provenance.collection, '启蒙古文');
assert.equal(provenance.exportedCount, 40);
assert.equal(provenance.mengxueCount, 18);
assert.equal(provenance.guwenCount, 22);
assert.equal(provenance.sourceUnmodified, true, 'classics-provenance.json must record sourceUnmodified: true');
assert.equal(provenance.sourceSize, 279547904, 'classics-provenance.json sourceSize must be 279547904');
assert.equal(provenance.records.length, 40);

const PUNCT = /[，。！？、；：“”‘’（）《》·—…,.!?;:\[\]\s]/;
const VALID_PINYIN = /^[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹ]+$/i;

let mengxueCount = 0;
let guwenCount = 0;
const seenIds = new Set();

const MENGXUE_INDEXES = new Set([...Array.from({ length: 16 }, (_, i) => i), 30, 31]);

classics.forEach((item, idx) => {
  const expectedId = `c${String(idx + 1).padStart(3, '0')}`;
  assert.equal(item.id, expectedId, `classics[${idx}] id must be ${expectedId}`);
  assert(!seenIds.has(item.id), `duplicate id ${item.id}`);
  seenIds.add(item.id);

  assert.equal(item.collection, '启蒙古文', `${item.id} collection must be 启蒙古文`);
  assert.equal(item.curatedId, null, `${item.id} curatedId must be null`);
  if (MENGXUE_INDEXES.has(idx)) {
    assert.equal(item.form, '蒙学', `${item.id} must have form 蒙学`);
    mengxueCount++;
  } else {
    assert.equal(item.form, '古文', `${item.id} must have form 古文`);
    guwenCount++;
  }

  assert(typeof item.title === 'string' && item.title.trim().length > 0, `${item.id} title missing`);
  assert(typeof item.titlePinyin === 'string' && item.titlePinyin.trim().length > 0, `${item.id} titlePinyin missing`);
  assert(typeof item.author === 'string' && item.author.trim().length > 0, `${item.id} author missing`);
  assert(typeof item.authorPinyin === 'string' && item.authorPinyin.trim().length > 0, `${item.id} authorPinyin missing`);
  assert(typeof item.dynasty === 'string' && item.dynasty.trim().length > 0, `${item.id} dynasty missing`);
  assert(['short', 'mid', 'long'].includes(item.bucket), `${item.id} invalid bucket`);
  assert(Array.isArray(item.lines) && item.lines.length > 0, `${item.id} lines missing`);
  assert(Array.isArray(item.pinyin) && item.pinyin.length === item.lines.length, `${item.id} pinyin line count mismatch`);
  assert(Number.isInteger(item.sourceId) && item.sourceId > 0, `${item.id} sourceId must be positive int`);

  item.lines.forEach((line, lineIdx) => {
    const chars = Array.from(line);
    const pyRow = item.pinyin[lineIdx];
    const pyTokens = Array.isArray(pyRow)
      ? pyRow
      : (typeof pyRow === 'string' && pyRow ? pyRow.split(' ') : []);
    assert.equal(
      chars.length,
      pyTokens.length,
      `${item.id}[${lineIdx}] line length (${chars.length}) must equal pinyin length (${pyTokens.length})`
    );
    chars.forEach((ch, charIdx) => {
      const token = pyTokens[charIdx];
      if (PUNCT.test(ch)) {
        assert.equal(token, ch, `${item.id}[${lineIdx}][${charIdx}] punctuation token must match char`);
      } else {
        assert(
          VALID_PINYIN.test(token),
          `${item.id}[${lineIdx}][${charIdx}] non-punctuation "${ch}" must have valid pinyin, got "${token}"`
        );
      }
    });
  });

  const prov = provenance.records[idx];
  assert.equal(prov.id, item.id);
  assert.equal(prov.title, item.title);
  assert.equal(prov.form, item.form);
  assert.equal(prov.sourceId, item.sourceId);
  assert.equal(prov.lineCount, item.lines.length);
  assert.equal(prov.normalizedAuthor, item.author);
});

assert.equal(mengxueCount, 18, 'must have exactly 18 蒙学 items');
assert.equal(guwenCount, 22, 'must have exactly 22 古文 items');

// 3. Book.chapters 融入检验（rec-mengxue / rec-guwen / dyn-mx / dyn-gw / poet-classic-more / sea-*）
assert.deepEqual(Book.collections.map(c => c.id), ['all', 'tang', 'song', 'classic']);
assert.equal(Book.poolByCollection(allItems, 'classic').length, 40);
assert.equal(Book.poolByCollection(allItems, 'all').length, 668);

const recAll = Book.chapters(allItems, { group: 'recommend', collection: 'all' });
const recMengxue = recAll.find(c => c.id === 'rec-mengxue');
const recGuwen = recAll.find(c => c.id === 'rec-guwen');
assert(recMengxue && recGuwen, 'recommend/all must include rec-mengxue and rec-guwen');
assert.deepEqual(recMengxue.items.map(x => x.id), classics.filter(x => x.form === '蒙学').map(x => x.id), 'rec-mengxue must keep ordered 蒙学 ids');
assert.deepEqual(recGuwen.items.map(x => x.id), classics.filter(x => x.form === '古文').map(x => x.id), 'rec-guwen must keep ordered 古文 ids');

const recClassic = Book.chapters(allItems, { group: 'recommend', collection: 'classic' });
assert.deepEqual(recClassic.map(c => c.id), ['rec-mengxue', 'rec-guwen']);

const dynAll = Book.chapters(allItems, { group: 'dynasty', collection: 'all' });
const dynMx = dynAll.find(c => c.id === 'dyn-mx');
const dynGw = dynAll.find(c => c.id === 'dyn-gw');
assert(dynMx && dynMx.items.length === 18 && dynMx.items.every(x => x.form === '蒙学'));
assert(dynGw && dynGw.items.length === 22 && dynGw.items.every(x => x.form === '古文'));
assert.deepEqual(
  Book.chapters(allItems, { group: 'dynasty', collection: 'classic' }).map(c => c.id),
  ['dyn-mx', 'dyn-gw']
);

const poetAll = Book.chapters(allItems, { group: 'poet', collection: 'all' });
const poetClassicMore = poetAll.find(c => c.id === 'poet-classic-more');
assert(poetClassicMore && poetClassicMore.items.length === 39, 'poet-classic-more must hold 39 remaining classics items (c020 苏轼 in top 16)');
assert(poetClassicMore.items.every(x => x.collection === '启蒙古文'));

for (const col of Book.collections) {
  const expectedPool = Book.poolByCollection(allItems, col.id);
  const expectedIds = new Set(expectedPool.map(x => x.id));
  for (const grp of Book.groups) {
    const chList = Book.chapters(allItems, { group: grp.id, collection: col.id });
    assert(chList.length > 0, `Book.chapters(${grp.id}, ${col.id}) must be non-empty`);
    const seen = new Set();
    for (const ch of chList) {
      for (const entry of ch.items) {
        assert(!seen.has(entry.id), `duplicate ${entry.id} in ${grp.id}/${col.id}`);
        seen.add(entry.id);
        assert(expectedIds.has(entry.id), `unexpected ${entry.id} in ${grp.id}/${col.id}`);
      }
    }
    assert.equal(seen.size, expectedIds.size, `union size mismatch for ${grp.id}/${col.id}`);
  }
}

const seaClassic = Book.chapters(allItems, { group: 'season', collection: 'classic' });
assert.deepEqual(seaClassic.map(c => c.id), ['sea-spring', 'sea-summer', 'sea-autumn', 'sea-winter', 'sea-evergreen']);
assert.deepEqual(seaClassic.map(c => c.items.length), [3, 4, 3, 5, 25]);

// 4. Anthology.gallery / detail / exportCard 校验（蒙学拍手节奏开关 vs 古文隐藏节奏按钮、朗读全文、CSP、XSS）
const galleryClassic = Anthology.gallery({ items: allItems, state: { collection: 'classic', page: 1 }, age: '7–9' });
assert(galleryClassic.includes('data-anthology-col="classic" aria-pressed="true"'));
assert(galleryClassic.includes('第 1 / 2 页 · 共 40 首'));
assert.equal((galleryClassic.match(/class="anthology-card-item"/g) || []).length, 24);
assert(galleryClassic.includes('唐诗 348 首 · 宋词 280 首 · 启蒙古文 40 篇'));
const galleryClassicP2 = Anthology.gallery({ items: allItems, state: { collection: 'classic', page: 2 }, age: '7–9' });
assert(galleryClassicP2.includes('第 2 / 2 页 · 共 40 首'));
assert.equal((galleryClassicP2.match(/class="anthology-card-item"/g) || []).length, 16);

const c001 = classics[0];
const c005 = classics[4];
const c018 = classics[17];
const c025 = classics[24];
for (const sample of [c001, c005]) {
  let lineCalls = 0;
  let mengxueCalls = 0;
  const spyRhythm = {
    breaksForLine(line) {
      lineCalls++;
      return Rhythm.breaksForLine(line);
    },
    breaksForMengxue(line) {
      mengxueCalls++;
      return Rhythm.breaksForMengxue(line);
    },
  };
  const htmlOff = Anthology.detail({
    item: sample,
    items: allItems,
    showPinyin: true,
    showBreaks: false,
    rhythm: spyRhythm,
    age: '7–9',
  });
  assert(htmlOff.includes('data-action="anthology-breaks"'), `${sample.id} 蒙学 detail must render rhythm breaks toggle`);
  assert(htmlOff.includes('拍手节奏 关'), `${sample.id} detail with showBreaks=false must show 拍手节奏 关`);
  assert(!htmlOff.includes('class="rhythm-break"'), `${sample.id} detail with showBreaks=false must not emit rhythm breaks`);
  assert.equal(mengxueCalls, 0, `${sample.id} showBreaks=false must not invoke breaksForMengxue`);

  const htmlOn = Anthology.detail({
    item: sample,
    items: allItems,
    showPinyin: true,
    showBreaks: true,
    rhythm: spyRhythm,
    age: '7–9',
  });
  assert(htmlOn.includes('data-action="anthology-breaks"'), `${sample.id} 蒙学 detail must render rhythm breaks toggle`);
  assert(htmlOn.includes('拍手节奏 开'), `${sample.id} detail with showBreaks=true must show 拍手节奏 开`);
  assert(htmlOn.includes('class="rhythm-break"'), `${sample.id} detail with showBreaks=true must render rhythm-break`);
  assert.equal(lineCalls, 0, `${sample.id} 蒙学 must not invoke Rhythm.breaksForLine`);
  assert.equal(mengxueCalls, sample.lines.length, `${sample.id} 蒙学 must invoke Rhythm.breaksForMengxue per line`);
  assert(htmlOn.includes('>朗读全文</button>'), `${sample.id} speak button must say 朗读全文`);
  assert(htmlOn.includes('启蒙古文 · 本地古文语料 记录 ' + sample.sourceId), `${sample.id} provenance must cite 本地古文语料`);
}

for (const sample of [c018, c025]) {
  let rhythmCalls = 0;
  const spyRhythm = {
    breaksForLine(line) {
      rhythmCalls++;
      return Rhythm.breaksForLine(line);
    },
    breaksForMengxue(line) {
      rhythmCalls++;
      return Rhythm.breaksForMengxue(line);
    },
  };
  const html = Anthology.detail({
    item: sample,
    items: allItems,
    showPinyin: true,
    showBreaks: true,
    rhythm: spyRhythm,
    age: '7–9',
  });
  assert(!html.includes('data-action="anthology-breaks"'), `${sample.id} 古文 detail must hide rhythm breaks toggle`);
  assert(!html.includes('class="rhythm-break"'), `${sample.id} 古文 detail must not emit rhythm breaks`);
  assert.equal(rhythmCalls, 0, `${sample.id} 古文 must not invoke rhythm breaks even when showBreaks=true`);
  assert(html.includes('>朗读全文</button>'), `${sample.id} speak button must say 朗读全文`);
  assert(html.includes('启蒙古文 · 本地古文语料 记录 ' + sample.sourceId), `${sample.id} provenance must cite 本地古文语料`);
}

for (const sample of [c001, c005, c018, c025]) {
  const cardNoPy = Anthology.exportCard(sample, { pinyin: false });
  const cardWithPy = Anthology.exportCard(sample, { pinyin: true });
  for (const cardHtml of [cardNoPy, cardWithPy]) {
    assert(cardHtml.startsWith('<!doctype html>'));
    assert(cardHtml.includes('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:">'));
    assert(!/<script|<link|\bhref\s*=|\bsrc\s*=|<foreignObject|\bon[a-z]+\s*=|https?:\/\//i.test(cardHtml));
    assert(cardHtml.includes('启蒙古文 · 本地古文语料 记录 ' + sample.sourceId));
  }
  assert(!cardNoPy.includes('<rt'), `${sample.id} exportCard(pinyin:false) must omit <rt>`);
  assert(cardWithPy.includes('<ruby>') && cardWithPy.includes('<rt>'), `${sample.id} exportCard(pinyin:true) must render <ruby>/<rt>`);
}

for (const age of ['2–3', '4–6', '7–9', '10–12']) {
  assert(Anthology.coReadTip(c001, age).includes('拍手节奏') && Anthology.coReadTip(c001, age).includes('不写入学习足迹'));
  assert(Anthology.coReadTip(c005, age).includes('拍手节奏') && Anthology.coReadTip(c005, age).includes('不写入学习足迹'));
  assert(Anthology.coReadTip(c018, age).includes('不写入学习足迹'));
  assert(Anthology.coReadTip(c025, age).includes('不写入学习足迹'));
}

const hostileClassic = {
  id: 'c999"><script>alert(1)</script>',
  collection: '启蒙古文',
  title: '<script>alert("t")</script>',
  author: '" onmouseover="alert(2)',
  authorPinyin: 'xss',
  dynasty: '<img src=x onerror=alert(3)>',
  form: '古文',
  theme: '<b>x</b>',
  bucket: 'short',
  lines: ['<script>alert(4)</script>'],
  pinyin: [['<img src=x onerror=alert(5)>']],
  sourceId: '"><foreignObject></foreignObject>',
  curatedId: null,
};
for (const html of [
  Anthology.gallery({ items: [hostileClassic], state: { query: '"><script>alert(6)</script>' } }),
  Anthology.detail({ item: hostileClassic, items: [hostileClassic], showPinyin: true, rhythm: Rhythm }),
  Anthology.exportCard(hostileClassic, { pinyin: true }),
]) {
  assert(!/<script|<img|<foreignObject|<b>|\son(?:mouseover|error)="alert/i.test(html), 'XSS payload must be escaped');
  assert(html.includes('&lt;script&gt;'));
}

// 5. Paper (mode: 'anthology') 渲染古文纸卡
const paperHtml = Paper.pages(
  { mode: 'anthology', ids: ['c001', 'c018'], pinyin: true },
  { poems, nursery: Nursery, anthology: allItems }
);
assert.equal((paperHtml.match(/class="paper-sheet paper-poem-sheet paper-anthology-sheet"/g) || []).length, 2);
assert(paperHtml.includes('《三字经 · 开篇立志》') && paperHtml.includes('《陋室铭》'));
assert(paperHtml.includes('启蒙古文 · 本地古文语料 记录 346078'));
assert(paperHtml.includes('启蒙古文 · 本地古文语料 记录 239'));
assert(paperHtml.includes('<ruby>') && paperHtml.includes('<rt>'));
assert(paperHtml.includes('不含学习足迹，不计分'));

// 6. Router (col=classic, rec-mengxue/rec-guwen/dyn-mx/dyn-gw/poet-classic-more)
const routeContext = {
  poems,
  authors: [],
  images: [],
  themes: [],
  anthology: allItems,
};

const routerCases = [
  { page: 'anthology', anthology: { collection: 'classic', query: '', form: '全部', theme: '全部', author: '全部', bucket: 'all', page: 1 } },
  { page: 'anthology', anthology: { collection: 'classic', query: 'san zi jing', form: '蒙学', theme: '启蒙立志', author: '王应麟', bucket: 'long', page: 1 } },
  { page: 'anthology', anthology: { collection: 'classic', query: '', form: '古文', theme: '全部', author: '全部', bucket: 'all', page: 1 } },
  { page: 'book', book: { group: 'recommend', collection: 'classic', chapter: 'rec-mengxue', page: 1 } },
  { page: 'book', book: { group: 'recommend', collection: 'all', chapter: 'rec-guwen', page: 1 } },
  { page: 'book', book: { group: 'dynasty', collection: 'classic', chapter: 'dyn-mx', page: 1 } },
  { page: 'book', book: { group: 'dynasty', collection: 'all', chapter: 'dyn-gw', page: 1 } },
  { page: 'book', book: { group: 'poet', collection: 'all', chapter: 'poet-classic-more', page: 1 } },
  { page: 'anthology-poem', anthologyId: 'c001' },
  { page: 'anthology-poem', anthologyId: 'c024' },
  { page: 'anthology-poem', anthologyId: 'c025' },
  { page: 'anthology-poem', anthologyId: 'c030' },
  { page: 'anthology-poem', anthologyId: 'c031' },
  { page: 'anthology-poem', anthologyId: 'c040' },
  { page: 'anthology-poem', anthologyId: 'c018', book: { group: 'recommend', collection: 'classic', chapter: 'rec-guwen' } },
];

for (const route of routerCases) {
  const hash = Router.encode(route);
  assert.deepEqual(Router.parse(hash, routeContext), route, `router round-trip failed for ${hash}`);
}
assert.equal(Router.parse('#/anthology/c041', routeContext).error, true, 'c041 does not exist');
assert.equal(Router.parse('#/book?group=recommend&ch=dyn-mx', routeContext).book.chapter, '', 'cross-group chapter must be sanitized');
assert.equal(Router.parse('#/book?group=dynasty&ch=rec-mengxue', routeContext).book.chapter, '', 'cross-group chapter must be sanitized');

// 7. 运行时零 localStorage 访问与源数据零修改
const isolatedCtx = { window: {}, globalThis: {}, URLSearchParams };
Object.defineProperty(isolatedCtx, 'localStorage', {
  get() { throw new Error('must never access localStorage'); },
});
Object.defineProperty(isolatedCtx.window, 'localStorage', {
  get() { throw new Error('must never access window.localStorage'); },
});
vm.runInNewContext(classicsSource, isolatedCtx);
vm.runInNewContext(fs.readFileSync(path.join(publicDir, 'book.js'), 'utf8'), isolatedCtx);
vm.runInNewContext(fs.readFileSync(path.join(publicDir, 'anthology.js'), 'utf8'), isolatedCtx);
vm.runInNewContext(fs.readFileSync(path.join(publicDir, 'logic.js'), 'utf8'), isolatedCtx);
vm.runInNewContext(fs.readFileSync(path.join(publicDir, 'paper.js'), 'utf8'), isolatedCtx);
vm.runInNewContext(fs.readFileSync(path.join(publicDir, 'router.js'), 'utf8'), isolatedCtx);

const IsoClassics = isolatedCtx.window.POETRY_CLASSICS;
const IsoBook = isolatedCtx.window.PoetryBook;
const IsoAnth = isolatedCtx.window.PoetryAnthology;
const IsoPaper = isolatedCtx.window.PoetryPaper;
const IsoRouter = isolatedCtx.window.PoetryRouter;

assert.equal(IsoClassics.length, 40);
assert.equal(IsoBook.chapters(IsoClassics, { group: 'recommend', collection: 'classic' }).length, 2);
assert(IsoAnth.gallery({ items: IsoClassics, state: { collection: 'classic' } }).includes('三字经'));
assert(IsoAnth.detail({ item: IsoClassics[0], items: IsoClassics, showPinyin: true, showBreaks: true, rhythm: Rhythm }).includes('拍手节奏 开'));
assert(IsoAnth.exportCard(IsoClassics[24], { pinyin: true }).includes('<ruby>'));
assert(IsoPaper.pages({ mode: 'anthology', ids: ['c001'], pinyin: true }, { poems, nursery: Nursery, anthology: IsoClassics }).includes('启蒙古文'));
assert.equal(IsoRouter.parse('#/anthology/c001?book=recommend&col=classic&ch=rec-mengxue', { ...routeContext, anthology: IsoClassics }).anthologyId, 'c001');

assert.equal(JSON.stringify({ poems, anthology, classics }), beforeSnapshot, 'classics checks must never mutate source data');

console.log('PASS: 40 classics (18 蒙学 + 22 古文), strict per-char pinyin alignment, provenance (sourceSize=279547904, sourceUnmodified=true), 蒙学拍手节奏/古文隐藏节奏, Book/Anthology/Paper/Router integration, strict CSP/XSS, and zero localStorage access.');

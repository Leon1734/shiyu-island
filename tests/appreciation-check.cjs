const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const publicDir = path.join(root, 'public');

const Appreciation = require('../public/appreciation.js');

const appreciationSource = fs.readFileSync(path.join(publicDir, 'appreciation.js'), 'utf8');
const classicsBuffer = fs.readFileSync(path.join(publicDir, 'classics-data.js'));
const anthologyBuffer = fs.readFileSync(path.join(publicDir, 'anthology-data.js'));
const poemsBuffer = fs.readFileSync(path.join(publicDir, 'poems.js'));
const worldDataSource = fs.readFileSync(path.join(publicDir, 'world-data.js'), 'utf8');
const appSource = fs.readFileSync(path.join(publicDir, 'app.js'), 'utf8');

// 1. 语法与基线不可变检查
new vm.Script(appreciationSource, { filename: 'appreciation.js' });
assert.equal(poemsBuffer.length, 60772, 'public/poems.js byte length must remain 60772');
assert.equal(
  crypto.createHash('sha256').update(poemsBuffer).digest('hex'),
  'd6121058cc2128c2e735a8f43178e1c949abc6b79b899fc5d30003b748ca5c1c',
  'public/poems.js SHA-256 must remain unchanged'
);
assert.equal(
  crypto.createHash('sha256').update(anthologyBuffer).digest('hex'),
  '0612f60457d82b999f7c35993af6e418822c6f2b031972a13566ce07118b51dd',
  'public/anthology-data.js SHA-256 must remain unchanged'
);
assert.equal(classicsBuffer.length, 59573, 'public/classics-data.js byte length must remain 59573');
assert.equal(
  crypto.createHash('sha256').update(classicsBuffer).digest('hex'),
  '6c8d6c58724a14cee36cb5302469bb3a8ab12a5f9f35201a958d407219da0d5d',
  'public/classics-data.js SHA-256 must remain unchanged'
);

const dataCtx = { window: {} };
vm.runInNewContext(poemsBuffer.toString('utf8'), dataCtx);
vm.runInNewContext(worldDataSource, dataCtx);
vm.runInNewContext(anthologyBuffer.toString('utf8'), dataCtx);
vm.runInNewContext(classicsBuffer.toString('utf8'), dataCtx);

const poems = JSON.parse(JSON.stringify(dataCtx.window.POEMS));
const world = JSON.parse(JSON.stringify(dataCtx.window.POETRY_WORLD));
const anthology = JSON.parse(JSON.stringify(dataCtx.window.POETRY_ANTHOLOGY));
const classics = JSON.parse(JSON.stringify(dataCtx.window.POETRY_CLASSICS));
const readingItems = [...anthology, ...classics];
const beforeSnapshot = JSON.stringify({ poems, world, anthology, classics });

const poemsById = new Map(poems.map(p => [p.id, p]));
const anthologyById = new Map(anthology.map(x => [x.id, x]));
const classicsById = new Map(classics.map(x => [x.id, x]));

// 2. classicNotes (40)、anthologyNotes (80)、curatedExtensions (30) 完整性与内容校验
const classicNoteIds = Object.keys(Appreciation.classicNotes);
assert.equal(classicNoteIds.length, 40, 'classicNotes must cover all 40 classics');
for (let i = 1; i <= 40; i++) {
  const id = `c${String(i).padStart(3, '0')}`;
  assert(classicsById.has(id), `${id} must exist in POETRY_CLASSICS`);
  const note = Appreciation.classicNotes[id];
  assert(note, `missing classicNotes[${id}]`);
  assert(typeof note.summary === 'string' && note.summary.trim().length > 0, `${id} summary empty`);
  assert(typeof note.appreciation === 'string' && note.appreciation.trim().length > 0, `${id} appreciation empty`);
  assert(typeof note.familyPrompt === 'string' && note.familyPrompt.trim().length > 0, `${id} familyPrompt empty`);
  assert(Array.isArray(note.highlights) && note.highlights.length > 0, `${id} highlights must be non-empty`);
  for (const h of note.highlights) {
    assert(typeof h.word === 'string' && h.word.trim().length > 0, `${id} highlight word empty`);
    assert(typeof h.explain === 'string' && h.explain.trim().length > 0, `${id} highlight explain empty`);
  }
}

const anthologyNoteIds = Object.keys(Appreciation.anthologyNotes);
assert.equal(anthologyNoteIds.length, 80, 'anthologyNotes must have 80 Tang/Song notes');
assert.equal(anthologyNoteIds.filter(id => id.startsWith('t')).length, 40, 'anthologyNotes must cover 40 Tang poems');
assert.equal(anthologyNoteIds.filter(id => id.startsWith('s')).length, 40, 'anthologyNotes must cover 40 Song Ci');
const v24AddedIds = [
  't004', 't013', 't015', 't018', 't025', 't028', 't029', 't033', 't036', 't044', 't023', 't024',
  's019', 's020', 's021', 's022', 's024', 's027', 's031', 's034', 's035', 's036', 's037', 's039',
];
for (const id of v24AddedIds) {
  assert(Object.hasOwn(Appreciation.anthologyNotes, id), `v0.24.0 added anthologyNotes[${id}] must exist`);
}
for (const id of anthologyNoteIds) {
  assert(anthologyById.has(id), `anthologyNotes[${id}] must exist in POETRY_ANTHOLOGY`);
  const note = Appreciation.anthologyNotes[id];
  assert(typeof note.summary === 'string' && note.summary.trim().length > 0, `${id} summary empty`);
  assert(typeof note.appreciation === 'string' && note.appreciation.trim().length > 0, `${id} appreciation empty`);
  assert(typeof note.familyPrompt === 'string' && note.familyPrompt.trim().length > 0, `${id} familyPrompt empty`);
  assert(Array.isArray(note.highlights) && note.highlights.length > 0, `${id} highlights must be non-empty`);
  for (const h of note.highlights) {
    assert(typeof h.word === 'string' && h.word.trim().length > 0, `${id} highlight word empty`);
    assert(typeof h.explain === 'string' && h.explain.trim().length > 0, `${id} highlight explain empty`);
  }
}

const curatedExtensionIds = Object.keys(Appreciation.curatedExtensions);
assert.equal(curatedExtensionIds.length, 30, 'curatedExtensions must cover all 30 poems (p01-p30)');
for (let i = 1; i <= 30; i++) {
  const id = `p${String(i).padStart(2, '0')}`;
  assert(poemsById.has(id), `${id} must exist in POEMS`);
  const ext = Appreciation.curatedExtensions[id];
  assert(ext, `missing curatedExtensions[${id}]`);
  assert(typeof ext.background === 'string' && ext.background.trim().length > 0, `${id} background empty`);
  assert(typeof ext.artistic === 'string' && ext.artistic.trim().length > 0, `${id} artistic empty`);
  assert(typeof ext.prompt === 'string' && ext.prompt.trim().length > 0, `${id} prompt empty`);
}

// 3. forItem 4 层 tier 区分与 stats(readingItems, poems) 精确统计
assert.equal(Appreciation.forItem(null), null);
const tierCounts = { 'curated-classic': 0, 'curated-anthology': 0, 'curated-linked': 0, guide: 0 };
for (const item of readingItems) {
  const info = Appreciation.forItem(item, { poems, world });
  assert(info && Object.hasOwn(tierCounts, info.tier), `unexpected tier for ${item.id}: ${info?.tier}`);
  tierCounts[info.tier]++;
  assert(typeof info.summary === 'string' && info.summary.trim().length > 0, `${item.id} forItem summary empty`);
  assert(typeof info.appreciation === 'string' && info.appreciation.trim().length > 0, `${item.id} forItem appreciation empty`);
  assert(typeof info.familyPrompt === 'string' && info.familyPrompt.trim().length > 0, `${item.id} forItem familyPrompt empty`);
}
assert.deepEqual(tierCounts, {
  'curated-classic': 40,
  'curated-anthology': 80,
  'curated-linked': 9,
  guide: 539,
});

// 验证 world authorBio 匹配且排除佚名
const libaiInfo = Appreciation.forItem(anthologyById.get('t001'), { poems, world });
assert.equal(libaiInfo.tier, 'curated-anthology');
assert(libaiInfo.authorBio.includes('李白'), 'world author must include authorBio');
const linkedInfo = Appreciation.forItem(anthologyById.get('t012'), { poems, world });
assert.equal(linkedInfo.tier, 'curated-linked');
assert.equal(linkedInfo.curatedId, 'p01');
const anonInfo = Appreciation.forItem(classicsById.get('c015'), { poems, world });
assert.equal(anonInfo.tier, 'curated-classic');
assert.equal(anonInfo.authorBio, '', '佚名 must not attach authorBio');
const guideSample = readingItems.find(x => !Appreciation.classicNotes[x.id] && !Appreciation.anthologyNotes[x.id] && !x.curatedId);
assert(guideSample);
const guideInfo = Appreciation.forItem(guideSample, { poems, world });
assert.equal(guideInfo.tier, 'guide');
assert(
  guideInfo.summary.includes('唐诗宋词名篇 80 首') &&
  guideInfo.summary.includes('精读联动 9 首') &&
  guideInfo.summary.includes('启蒙古文 40 篇') &&
  guideInfo.summary.includes('共 129 篇') &&
  guideInfo.summary.includes('其余 539 首'),
  `guide summary must reflect 80/9/40/129/539 counts, got: ${guideInfo.summary}`
);

const measuredStats = Appreciation.stats(readingItems, poems);
assert.deepEqual(measuredStats, {
  total: 668,
  curatedClassic: 40,
  curatedAnthology: 80,
  curatedLinked: 9,
  curatedTotal: 129,
  guide: 539,
  classicNotesCount: 40,
  anthologyNotesCount: 80,
  curatedExtensionsCount: 30,
  poemExtensionsMatched: 30,
});

// 4. viewForItem 与 viewForPoem 结构、2–3 岁提示、XSS 转义
assert.equal(Appreciation.viewForItem({}), '');
assert.equal(Appreciation.viewForPoem({}), '');

for (const [sample, expectedTier] of [
  [classicsById.get('c001'), 'curated-classic'],
  [classicsById.get('c025'), 'curated-classic'],
  [classicsById.get('c030'), 'curated-classic'],
  [anthologyById.get('t001'), 'curated-anthology'],
  [anthologyById.get('t012'), 'curated-linked'],
  [guideSample, 'guide'],
]) {
  const htmlYoung = Appreciation.viewForItem({ item: sample, poems, world, age: '2–3' });
  const htmlOlder = Appreciation.viewForItem({ item: sample, poems, world, age: '7–9' });
  assert(htmlYoung.includes('id="appreciation-card"'), `${sample.id} must render #appreciation-card`);
  assert(htmlYoung.includes(`data-tier="${expectedTier}"`), `${sample.id} must carry data-tier=${expectedTier}`);
  assert(htmlYoung.includes('class="appreciation-young-tip"'), `${sample.id} age=2–3 must show soft tip`);
  assert(!htmlOlder.includes('class="appreciation-young-tip"'), `${sample.id} age=7–9 must omit young tip`);
  assert(htmlYoung.includes('自由赏读，不计分也不写入学习足迹'));
}

for (const poem of poems) {
  const pYoung = Appreciation.viewForPoem({ poem, world, age: '2–3' });
  const pOlder = Appreciation.viewForPoem({ poem, world, age: '7–9' });
  assert(pYoung.includes('id="appreciation-poem-box"'), `${poem.id} must render #appreciation-poem-box`);
  assert(pYoung.includes(`data-poem="${poem.id}"`), `${poem.id} must carry data-poem`);
  assert(pYoung.includes('创作背景与赏析延伸'));
  assert(pYoung.includes('class="appreciation-young-tip"'), `${poem.id} age=2–3 must include soft tip`);
  assert(!pOlder.includes('class="appreciation-young-tip"'), `${poem.id} age=7–9 must omit young tip`);
  assert(pYoung.includes('自由赏读，不计分也不写入学习足迹'));
}

const hostileItem = {
  id: 'x"><script>alert(1)</script>',
  title: '<script>alert(2)</script>',
  author: '" onmouseover="alert(3)',
  dynasty: '<img src=x onerror=alert(4)>',
  form: '<svg onload=alert(5)>',
  theme: '<b>t</b>',
  lines: ['test'],
};
const hostilePoem = {
  id: 'p01',
  title: '<script>alert(6)</script>',
  author: '" onmouseover="alert(7)',
  dynasty: '<img src=x onerror=alert(8)>',
};
for (const html of [
  Appreciation.viewForItem({ item: hostileItem, poems, world, age: '7–9' }),
  Appreciation.viewForPoem({ poem: hostilePoem, world, age: '7–9' }),
]) {
  assert(!/<script|<img|<svg\s+onload|<b>|\son(?:mouseover|error|load)="alert/i.test(html), 'XSS payload must be escaped');
  assert(html.includes('&lt;script&gt;'));
}

// 5. public/app.js 接线与零足迹/零 localStorage 检查
assert(
  appSource.includes("const appreciationBoxOpen=$('#appreciation-poem-box')?.open&&$('#appreciation-poem-box').dataset.poem===current;") &&
  appSource.includes("if(appreciationBoxOpen&&$('#appreciation-poem-box'))$('#appreciation-poem-box').open=true;"),
  'app.js must preserve #appreciation-poem-box open state across renders'
);
assert(
  appSource.includes("if(step===1&&Appreciation?.viewForPoem){const extHtml=Appreciation.viewForPoem({poem:p,world,age:state.age});if(extHtml)$('.learning-panel').insertAdjacentHTML('beforeend',extHtml);}"),
  'app.js must inject Appreciation.viewForPoem in learn step 1'
);
assert(
  appSource.includes("appreciationHtml:Appreciation?.viewForItem?Appreciation.viewForItem({item,poems,world,age:state.age}):''"),
  'app.js must pass appreciationHtml in anthology-poem detail'
);

assert(!/localStorage|sessionStorage|ProgressStore|\b(?:save|mark|remember|preferences)\s*\(/.test(appreciationSource));
const isolatedCtx = { window: {}, globalThis: {} };
Object.defineProperty(isolatedCtx, 'localStorage', {
  get() { throw new Error('appreciation.js must never access localStorage'); },
});
Object.defineProperty(isolatedCtx.window, 'localStorage', {
  get() { throw new Error('appreciation.js must never access window.localStorage'); },
});
vm.runInNewContext(appreciationSource, isolatedCtx);
const IsoApprec = isolatedCtx.window.PoetryAppreciation;
assert.equal(IsoApprec.stats(readingItems, poems).total, 668);
assert(IsoApprec.viewForItem({ item: classics[0], poems, world, age: '2–3' }).includes('appreciation-card'));
assert(IsoApprec.viewForPoem({ poem: poems[0], world, age: '7–9' }).includes('appreciation-poem-box'));

assert.equal(JSON.stringify({ poems, world, anthology, classics }), beforeSnapshot, 'appreciation checks must never mutate source data');

console.log('PASS: 40 classicNotes + 80 anthologyNotes (40 Tang + 40 Song) + 30 curatedExtensions, 4 tiers (40/80/9/539 = 668, 129 curatedTotal), guide summary counts, viewForItem/viewForPoem, age 2–3 tip, XSS escaping, app.js wiring, zero localStorage, and immutable POEMS/POETRY_ANTHOLOGY/POETRY_CLASSICS.');

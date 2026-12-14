const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const R = require('../public/rhythm.js');
const poemsSource = fs.readFileSync(path.join(__dirname, '../public/poems.js'), 'utf8');
const rhythmSource = fs.readFileSync(path.join(__dirname, '../public/rhythm.js'), 'utf8');
const appSource = fs.readFileSync(path.join(__dirname, '../public/app.js'), 'utf8');

const context = { window: {} };
vm.runInNewContext(poemsSource, context);
const poems = JSON.parse(JSON.stringify(context.window.POEMS));
const beforePoems = JSON.stringify(poems);

const PUNCT = /[，。！？、；：]/;

// 0. Locked exports & constants
assert.deepEqual(R.modes, ['off', 'adult-first', 'child-first']);
assert.deepEqual(R.roles, { adult: '大人读', child: '孩子读', together: '一起读' });
assert.deepEqual(R.shortRoles, { adult: '大人', child: '孩子', together: '一起' });
for (const fn of ['breaksForLine', 'breaksForMengxue', 'breaksForPoem', 'segments', 'roleForLine', 'normalize', 'ageTip', 'lineBadge', 'panel']) {
  assert.equal(typeof R[fn], 'function', `PoetryRhythm.${fn} must be a function`);
}

// (a) 全部 30 首诗节奏停顿与切分校验
assert.equal(poems.length, 30, 'public/poems.js must keep 30 poems');

const p02 = poems.find(p => p.id === 'p02');
assert(p02, 'p02 must exist');
assert.deepEqual(R.breaksForLine(p02.lines[0]), [], 'p02 line 0 ("鹅，鹅，鹅，") must not add extra breaks around punctuation');
const p02Segs = R.segments(p02.lines[0]);
assert(Array.isArray(p02Segs) && p02Segs.length >= 1);
assert.equal(p02Segs.join(''), p02.lines[0]);

for (const poem of poems) {
  const poemBreaks = R.breaksForPoem(poem);
  assert(Array.isArray(poemBreaks) && poemBreaks.length === poem.lines.length, `${poem.id} breaksForPoem length mismatch`);
  poem.lines.forEach((line, i) => {
    const breaks = R.breaksForLine(line);
    assert.deepEqual(poemBreaks[i], breaks, `${poem.id}[${i}] breaksForPoem must match breaksForLine`);
    const chars = Array.from(line);
    for (let k = 0; k < breaks.length; k++) {
      const b = breaks[k];
      assert(Number.isInteger(b) && b > 0 && b < chars.length, `${poem.id}[${i}] break index ${b} out of bounds`);
      assert(!PUNCT.test(chars[b]), `${poem.id}[${i}] break index ${b} falls before punctuation`);
      assert(!PUNCT.test(chars[b - 1]), `${poem.id}[${i}] break index ${b} duplicates pause right after punctuation`);
      if (k > 0) assert(b > breaks[k - 1], `${poem.id}[${i}] break indices must be strictly ascending`);
    }

    const nonPunctCount = chars.filter(c => !PUNCT.test(c)).length;
    const punctCount = chars.length - nonPunctCount;
    if (punctCount <= 1 && nonPunctCount === 5) {
      assert.deepEqual(breaks, [2], `${poem.id}[${i}] 5-char line breaks must be [2]`);
      assert.deepEqual(R.segments(line), [chars.slice(0, 2).join(''), chars.slice(2).join('')]);
    } else if (punctCount <= 1 && nonPunctCount === 7) {
      assert.deepEqual(breaks, [2, 4], `${poem.id}[${i}] 7-char line breaks must be [2, 4]`);
      assert.deepEqual(R.segments(line), [chars.slice(0, 2).join(''), chars.slice(2, 4).join(''), chars.slice(4).join('')]);
    }

    const segs = R.segments(line);
    assert(Array.isArray(segs) && segs.length >= 1, `${poem.id}[${i}] segments must be non-empty array`);
    assert(segs.every(s => typeof s === 'string' && s.length > 0), `${poem.id}[${i}] every segment must be non-empty string`);
    assert.equal(segs.join(''), line, `${poem.id}[${i}] segments must reconstruct original line losslessly`);
  });
}

assert.deepEqual(R.breaksForLine(''), []);
assert.deepEqual(R.breaksForLine(null), []);
assert.deepEqual(R.breaksForPoem(null), []);
assert.equal(R.segments('').join(''), '');

// (a-2) Rhythm.breaksForMengxue 专项测试（3言对韵、3言连句、4/5/6/7言、对韵与空串/标点边界）
const applyMengxueBreaks = line => {
  const breaks = R.breaksForMengxue(line);
  const chars = Array.from(line);
  let out = '';
  chars.forEach((ch, idx) => {
    if (breaks.includes(idx)) out += '／';
    out += ch;
  });
  return out;
};
assert.deepEqual(R.breaksForMengxue('云对雨'), [1]);
assert.equal(applyMengxueBreaks('云对雨'), '云／对雨');
assert.deepEqual(R.breaksForMengxue('云对雨，雪对风，'), [1, 5]);
assert.equal(applyMengxueBreaks('云对雨，雪对风，'), '云／对雨，雪／对风，');
assert.deepEqual(R.breaksForMengxue('人之初，性本善，'), [4]);
assert.equal(applyMengxueBreaks('人之初，性本善，'), '人之初，／性本善，');
assert.deepEqual(R.breaksForMengxue('天地玄黄，宇宙洪荒。'), [2, 7]);
assert.equal(applyMengxueBreaks('天地玄黄，宇宙洪荒。'), '天地／玄黄，宇宙／洪荒。');
assert.deepEqual(R.breaksForMengxue('晚照对晴空。'), [2]);
assert.equal(applyMengxueBreaks('晚照对晴空。'), '晚照／对晴空。');
assert.deepEqual(R.breaksForMengxue('学者如禾如稻，'), [2, 4]);
assert.equal(applyMengxueBreaks('学者如禾如稻，'), '学者／如禾／如稻，');
assert.deepEqual(R.breaksForMengxue('两岸晓烟杨柳绿，'), [2, 4]);
assert.equal(applyMengxueBreaks('两岸晓烟杨柳绿，'), '两岸／晓烟／杨柳绿，');
assert.deepEqual(R.breaksForMengxue('一粥一饭，当思来处不易；'), [2, 7, 9]);
assert.equal(applyMengxueBreaks('一粥一饭，当思来处不易；'), '一粥／一饭，当思／来处／不易；');
assert.deepEqual(R.breaksForMengxue('三尺剑，'), [], 'single non-対 3-char clause needs no internal break');
assert.deepEqual(R.breaksForMengxue(''), []);
assert.deepEqual(R.breaksForMengxue(null), []);
assert.deepEqual(R.breaksForMengxue(undefined), []);
assert.deepEqual(R.breaksForMengxue('，。！？；：'), []);
assert.deepEqual(R.breaksForMengxue('春'), []);

// (b) 轮读角色分配：adult-first / child-first / off / 越界 / p28 七句末句 'together'
assert.equal(R.roleForLine(0, 4, 'off'), null);
assert.equal(R.roleForLine(0, 4, 'invalid'), null);
assert.equal(R.roleForLine(0, 4), null);
assert.equal(R.roleForLine(-1, 4, 'adult-first'), null);
assert.equal(R.roleForLine(4, 4, 'adult-first'), null);
assert.equal(R.roleForLine(1.5, 4, 'adult-first'), null);
assert.equal(R.roleForLine(0, 0, 'adult-first'), null);
assert.equal(R.roleForLine(0, -3, 'child-first'), null);

assert.deepEqual([0, 1, 2, 3].map(i => R.roleForLine(i, 4, 'adult-first')), ['adult', 'child', 'adult', 'child']);
assert.deepEqual([0, 1, 2, 3].map(i => R.roleForLine(i, 4, 'child-first')), ['child', 'adult', 'child', 'adult']);
assert.deepEqual([0, 1, 2, 3, 4, 5].map(i => R.roleForLine(i, 6, 'adult-first')), ['adult', 'child', 'adult', 'child', 'adult', 'child']);
assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(i => R.roleForLine(i, 8, 'child-first')), ['child', 'adult', 'child', 'adult', 'child', 'adult', 'child', 'adult']);

const p28 = poems.find(p => p.id === 'p28');
assert.equal(p28.lines.length, 7);
assert.deepEqual(
  p28.lines.map((_, i) => R.roleForLine(i, p28.lines.length, 'adult-first')),
  ['adult', 'child', 'adult', 'child', 'adult', 'child', 'together']
);
assert.deepEqual(
  p28.lines.map((_, i) => R.roleForLine(i, p28.lines.length, 'child-first')),
  ['child', 'adult', 'child', 'adult', 'child', 'adult', 'together']
);
assert.equal(R.roleForLine(6, p28.lines.length, 'adult-first'), 'together');
assert.equal(R.roleForLine(6, p28.lines.length, 'child-first'), 'together');

// (c) normalize 清洗非法 mode 与越界 turn
const p01 = poems.find(p => p.id === 'p01');
for (const badMode of [undefined, null, '', 'evil', '__proto__', 'constructor', 'toString', 123]) {
  const norm = R.normalize({ mode: badMode, turn: 1 }, p01);
  assert.equal(norm.mode, 'off', `bad mode ${String(badMode)} must normalize to off`);
  assert.equal(norm.turn, 1);
}
for (const badTurn of [undefined, null, -1, -100, 4, 99, NaN, Infinity, 'bad', 1.5, {}]) {
  const norm = R.normalize({ mode: 'adult-first', turn: badTurn }, p01);
  assert.equal(norm.mode, 'adult-first');
  assert(Number.isInteger(norm.turn) && norm.turn >= 0 && norm.turn < p01.lines.length, `bad turn ${String(badTurn)} must normalize within [0, ${p01.lines.length - 1}]`);
}
assert.equal(R.normalize({ mode: 'adult-first', turn: -1 }, p01).turn, 0);
assert.equal(R.normalize({ mode: 'child-first', turn: 6 }, p28).turn, 6);
const normP28Out = R.normalize({ mode: 'child-first', turn: 7 }, p28);
assert(Number.isInteger(normP28Out.turn) && normP28Out.turn >= 0 && normP28Out.turn < 7, 'turn 7 on 7-line p28 must clamp/reset into [0, 6]');
assert.equal(R.normalize(null, p01).mode, 'off');
assert.equal(R.normalize(null, p01).turn, 0);
assert.equal(R.normalize({ mode: 'adult-first', turn: 2 }, null).turn, 0);

// (d) 4 个年龄段 ageTip 文案且含无压力提示
const ages = ['2–3', '4–6', '7–9', '10–12'];
const tips = ages.map(age => R.ageTip(age));
tips.forEach((tip, idx) => {
  assert(typeof tip === 'string' && tip.trim().length > 0, `ageTip(${ages[idx]}) must be non-empty`);
  assert(/不|跳过|随时|慢慢|停|自在|轻松|按自己/.test(tip), `ageTip(${ages[idx]}) must include pressure-free guidance`);
});
assert.equal(new Set(tips).size, 4, 'all 4 age groups must have tailored ageTip copy');
assert(typeof R.ageTip('unknown') === 'string' && R.ageTip('unknown').trim().length > 0);

// (e) lineBadge 与 panel() XSS 转义与结构校验
assert.equal(R.lineBadge(0, p01, { mode: 'off', turn: 0 }), '');
assert.equal(R.lineBadge(-1, p01, { mode: 'adult-first', turn: 0 }), '');
assert.equal(R.lineBadge(4, p01, { mode: 'adult-first', turn: 0 }), '');
const badge0 = R.lineBadge(0, p01, { mode: 'adult-first', turn: 0 });
const badge6 = R.lineBadge(6, p28, { mode: 'child-first', turn: 6 });
assert(badge0.includes(R.shortRoles.adult) || badge0.includes(R.roles.adult));
assert(badge6.includes(R.shortRoles.together) || badge6.includes(R.roles.together));

const panelOff = R.panel({ poem: p01, state: { mode: 'off', turn: 0 }, age: '4–6', speechPhase: 'idle', speechKey: null });
for (const mode of R.modes) {
  assert(panelOff.includes(`data-rhythm-mode="${mode}"`), `panel must render mode button ${mode}`);
}
assert(panelOff.includes(R.ageTip('4–6')));

for (const age of ages) {
  const panelActive = R.panel({
    poem: p28,
    state: { mode: 'adult-first', turn: 6 },
    age,
    speechPhase: 'playing',
    speechKey: 'line:6',
  });
  assert(panelActive.includes('data-rhythm-mode="off"'));
  assert(panelActive.includes('data-rhythm-mode="adult-first"'));
  assert(panelActive.includes('data-rhythm-mode="child-first"'));
  assert(panelActive.includes('data-rhythm-turn='), 'active panel must render data-rhythm-turn controls');
  assert(panelActive.includes('data-action="rhythm-speak"'), 'active panel must render data-action="rhythm-speak"');
  assert(panelActive.includes(p28.lines[6]), 'active panel must show current turn line');
  assert(
    panelActive.includes(R.roles.together) || panelActive.includes(R.shortRoles.together),
    'active panel must show current turn role'
  );
  assert(panelActive.includes(R.ageTip(age)), `active panel must include ageTip for ${age}`);
}

const hostilePoem = structuredClone(p01);
hostilePoem.title = '<script>alert("t")</script>';
hostilePoem.author = '" onmouseover="alert(1)';
hostilePoem.lines[0] = '<script>alert("x")</script> & 春眠不觉晓，';
const hostilePanel = R.panel({
  poem: hostilePoem,
  state: { mode: 'adult-first', turn: 0 },
  age: '7–9',
  speechPhase: 'preparing',
  speechKey: 'line:0',
});
assert(hostilePanel.includes('&lt;script&gt;'), 'panel must HTML-escape hostile line content');
assert(!hostilePanel.includes('<script>'), 'panel must never contain unescaped <script>');
assert(!/\sonmouseover="alert\(1\)"/.test(hostilePanel), 'panel must not inject unescaped event attributes');
assert(!R.lineBadge(0, hostilePoem, { mode: 'adult-first', turn: 0 }).includes('<script>'));

// (f) 静态与逻辑边界核查
assert.equal(JSON.stringify(poems), beforePoems, 'PoetryRhythm must never mutate poems data');
assert(!/localStorage|ProgressStore|data-action="(?:mastered|understood|read)"/.test(rhythmSource), 'rhythm.js must stay decoupled from learning progress');

assert(/\bPoetryRhythm\b/.test(appSource), 'app.js must wire PoetryRhythm');

// Verify rhythm handlers in app.js never call save(), mark(), remember(), or preferences()
const rhythmHandlerMatches = [
  appSource.match(/if\s*\(\s*d\.rhythmMode[\s\S]*?return\s+render\(\)\s*;\s*\}/)?.[0] || '',
  appSource.match(/if\s*\(\s*d\.rhythmTurn[\s\S]*?return\s*;\s*\}/)?.[0] || '',
  ...(appSource.match(/case\s*'rhythm-(?:breaks|open|speak|prev|next)'\s*:[^\n]*/g) || []),
];
assert(rhythmHandlerMatches.filter(Boolean).length >= 7, 'app.js must define all rhythm click handlers');
for (const snippet of rhythmHandlerMatches) {
  assert(
    !/\b(?:save|mark|remember|preferences)\s*\(/.test(snippet),
    `app.js rhythm handler must not persist learning state: ${snippet.trim()}`
  );
}
assert(!/state\.[a-zA-Z0-9_]*\s*=\s*[^;\n]*\brhythm\b/.test(appSource), 'app.js must keep rhythm state out of persisted progress state');

// Verify step === 0 isolation in app.js (no rhythm breaks, badges, or panel during step===2 recitation)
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

const poemLinesBody = extractFunctionBody(appSource, 'poemLines');
assert(poemLinesBody, 'app.js must define poemLines');
assert(
  /step\s*===\s*0\s*\?\s*Rhythm\.normalize/.test(poemLinesBody) &&
  /cleanRhythm\s*&&\s*cleanRhythm\.showBreaks\s*\?\s*Rhythm\.breaksForPoem/.test(poemLinesBody) &&
  /step\s*===\s*0\s*\?\s*Rhythm\.lineBadge/.test(poemLinesBody),
  'poemLines must restrict rhythm breaks and lineBadge to step===0 (never step===2)'
);

const enrichBody = extractFunctionBody(appSource, 'enrichView');
const panelCalls = appSource.match(/[^\n;]*\b(?:PoetryRhythm|Rhythm)\s*\.\s*panel\s*\(/g) || [];
assert(panelCalls.length > 0, 'app.js must call Rhythm.panel()');
for (const callLine of panelCalls) {
  const guardedInline = /step\s*(?:===\s*0|!==\s*2|<\s*2)/.test(callLine);
  const guardedInEnrich = enrichBody.includes(callLine.trim()) && /if\s*\(\s*step\s*(?:===\s*0|!==\s*2|<\s*2)\s*\)\s*\{[\s\S]*Rhythm\.panel\(/.test(enrichBody);
  assert(
    guardedInline || guardedInEnrich,
    `Rhythm panel rendering in app.js must be guarded against step===2: ${callLine.trim()}`
  );
}
assert(/case\s*'rhythm-speak'\s*:[^}]*step\s*===\s*0/.test(appSource), 'rhythm-speak action must guard against non-step-0 execution');

console.log('PASS: 30 poems rhythm breaks + breaksForMengxue (3/4/5/6/7言及对韵与边界), lossless segments, odd/even turn-taking roles, state normalization, 4 age tips, safe panel escaping, immutable poems and step===2 / progress isolation.');

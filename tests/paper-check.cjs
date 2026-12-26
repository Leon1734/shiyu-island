const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const P=require('../public/paper.js'),N=require('../public/nursery.js'),R=require('../public/router.js');
const c={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/poems.js'),'utf8'),c);
const poems=JSON.parse(JSON.stringify(c.window.POEMS)),shared={poems,nursery:N};
const defaults=P.normalize({},poems,N.activities);assert.equal(defaults.mode,'family');assert.deepEqual(defaults.ids,['goose','moon']);
assert.deepEqual(P.normalize({ids:[]},poems,N.activities).ids,[],'explicit empty selection stays empty');
assert.deepEqual(P.normalize({mode:'poem',ids:['p27','p27','evil','p01','p02','p03','p04'],pinyin:true},poems,N.activities),{mode:'poem',ids:['p27','p01','p02','p03'],pinyin:true});
const config={mode:'family',ids:['goose','moon','wind','fish'],pinyin:false};
const before=JSON.stringify({config,poems,activities:N.activities});
const family=P.pages(config,shared);assert.equal((family.match(/class="paper-sheet /g)||[]).length,2);assert.equal((family.match(/class="paper-family-card"/g)||[]).length,4);
for(const a of N.activities){for(const label of a.choices)assert(N.choicePictures[label],a.id+' has an image for each choice');assert.equal((N.view({id:a.id,poems,stage:1}).match(/aria-hidden="true" focusable="false"/g)||[]).length,2);}
const excerpt=N.view({id:'moon',poems});assert(excerpt.includes('家长看看选读诗文'));assert(!excerpt.includes('家长看看完整诗文'));
assert(N.view({id:'goose',poems}).includes('家长看看完整诗文'));
const reading=P.pages({mode:'poem',ids:['p17','p27'],pinyin:true},shared);
assert(reading.includes('<ruby>')&&reading.includes('<rt>'));assert(reading.includes('节选原诗前 4 句'));assert.equal((reading.match(/class="paper-poem-line"/g)||[]).length,12);
assert(!P.pages({mode:'poem',ids:['p27'],pinyin:false},shared).includes('<rt>'));
assert(P.view({config:{mode:'family',ids:[]},...shared}).includes('先选至少一张卡片'));
assert.equal((P.view({config,...shared}).match(/data-action="paper-(?:save|print)" disabled/g)||[]).length,0);
assert.equal((P.view({config:{ids:[]},...shared}).match(/data-action="paper-(?:save|print)" disabled/g)||[]).length,2);
const altered=structuredClone(poems);altered[0].title='<img src=x onerror=alert(1)>';altered[0].lines[0]='<script>bad</script>';
const safe=P.pages({mode:'poem',ids:['p01'],pinyin:false},{poems:altered,nursery:N});assert(!safe.includes('<script>')&&!safe.includes('<img'));assert(safe.includes('&lt;script&gt;'));
const css=fs.readFileSync(path.join(__dirname,'../public/paper.css'),'utf8'),doc=P.exportDocument(config,{...shared,css});
assert(doc.startsWith('<!doctype html>'));assert(doc.includes('default-src \'none\''));assert(!/<script|<link|\bsrc=|\bhref=/i.test(doc),'download is self-contained and script-free');assert(doc.includes('@page{size:A4'));
assert(!P.exportDocument(config,{...shared,css:'</style><script>bad</script>'}).includes('</style><script>'));
const routeContext={poems,activities:N.activities,authors:[],images:[],themes:[]};
for(const paper of [config,{mode:'poem',ids:['p27','p17'],pinyin:true},{mode:'poem',ids:[],pinyin:false}]){
 const parsed=R.parse(R.encode({page:'paper',paper}),routeContext);assert.equal(parsed.page,'paper');assert.deepEqual(parsed.paper,paper);assert(!parsed.poemId,'paper navigation is not a learning session');
}
assert.deepEqual(R.parse('#/paper?mode=poem&items=evil,p01,p01,p27&py=1',routeContext).paper.ids,['p01','p27']);
assert.deepEqual(R.parse('#/paper?mode=family&items=p01',routeContext).paper.ids,[]);
assert.equal(JSON.stringify({config,poems,activities:N.activities}),before,'preview/print generation never changes source data');

// ---- v0.22.0: mode 'anthology' (藏书阁纸上共读卡) ----
const paperSource=fs.readFileSync(path.join(__dirname,'../public/paper.js'),'utf8'),routerSource=fs.readFileSync(path.join(__dirname,'../public/router.js'),'utf8');
assert(!/localStorage|sessionStorage|ProgressStore/.test(paperSource),'paper.js never touches storage');
const ac={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/anthology-data.js'),'utf8'),ac);
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/classics-data.js'),'utf8'),ac);
const anthologyItems=JSON.parse(JSON.stringify(ac.window.POETRY_ANTHOLOGY));
const classicsItems=JSON.parse(JSON.stringify(ac.window.POETRY_CLASSICS));
assert.equal(anthologyItems.length,628);
assert.equal(classicsItems.length,30);
const items=[...anthologyItems,...classicsItems],anthologyBefore=JSON.stringify(items);
assert.equal(items.length,658);
const byId=id=>items.find(x=>x.id===id);
const ashared={...shared,anthology:items};
const tangItem=byId('t001'),songItem=items.find(x=>x.id.startsWith('s')&&x.lines.length<=8);
assert(tangItem&&songItem&&tangItem.lines.length>8);

// normalize: defaults to first 2, cap 4, dedupe, invalid-id filtering, legacy 3-arg compatibility
assert.deepEqual(P.normalize({mode:'anthology'},poems,N.activities,items),{mode:'anthology',ids:[items[0].id,items[1].id],pinyin:false});
assert.deepEqual(P.normalize({mode:'anthology',ids:['t001','s002','bad','t001','t003','t004','t005','t006'],pinyin:true},poems,N.activities,items),{mode:'anthology',ids:['t001','s002','t003','t004'],pinyin:true});
assert.deepEqual(P.normalize({mode:'anthology',ids:['p01','evil']},poems,N.activities,items).ids,[],'poem/activity ids are not anthology ids');
assert.deepEqual(P.normalize({mode:'anthology',ids:[]},poems,N.activities,items).ids,[],'explicit empty anthology selection stays empty');
assert.deepEqual(P.normalize({mode:'anthology',ids:['t001'],pinyin:'yes'},poems,N.activities,items),{mode:'anthology',ids:['t001'],pinyin:false},'pinyin only when === true');
assert.deepEqual(P.normalize({mode:'anthology',ids:['t001']},poems,N.activities,null).ids,[],'non-array anthology pool is safe');
assert.deepEqual(P.normalize({mode:'anthology'},poems,N.activities).ids,[],'legacy 3-arg call has empty anthology pool');
assert.deepEqual(P.normalize({mode:'anthology',ids:['t001']},poems,N.activities,[null,'x',{id:5},{id:'t001'}]).ids,['t001'],'malformed pool entries are dropped');
assert.deepEqual(P.normalize({mode:'poem',ids:['p27','p01'],pinyin:true},poems,N.activities),{mode:'poem',ids:['p27','p01'],pinyin:true},'3-arg poem call unchanged');
assert.deepEqual(P.normalize({},poems,N.activities,items).ids,['goose','moon'],'family default unchanged with 4-arg call');
assert.deepEqual(P.normalize({mode:'guide',ids:['p01'],age:'bad'},poems,N.activities,items),{mode:'guide',ids:['p01'],pinyin:false,age:'7–9'});

// pages: Tang + Song cards, ruby for array and spaced-string pinyin, long poem, provenance footer, no footprint wording
const tangSong={mode:'anthology',ids:[tangItem.id,songItem.id],pinyin:true};
const apages=P.pages(tangSong,ashared);
assert.equal((apages.match(/class="paper-sheet paper-poem-sheet paper-anthology-sheet"/g)||[]).length,2);
assert(apages.includes('《'+tangItem.title+'》')&&apages.includes('《'+songItem.title+'》'));
assert(apages.includes('唐 · 李白')&&apages.includes('宋 · '+songItem.author),'dynasty and author header');
assert(apages.includes('<ruby>')&&apages.includes('<rt>'),'spaced-string pinyin renders ruby');
assert.equal((apages.match(/class="paper-poem-line"/g)||[]).length,tangItem.lines.length+songItem.lines.length);
assert.equal((apages.match(/paper-anthology-long/g)||[]).length,1,'only the >8 line poem is marked long');
assert(apages.includes('唐诗三百首 · poetry.db 记录 '+tangItem.sourceId)&&apages.includes('宋词三百首 · poetry.db 记录 '+songItem.sourceId),'collection + sourceId provenance');
assert(apages.includes('不含学习足迹，不计分')&&apages.includes('藏书阁纸上共读卡')&&apages.includes('不想读完全篇随时可以停下'));
const plain=P.pages({mode:'anthology',ids:['t001'],pinyin:false},ashared);
assert(!plain.includes('<rt>')&&!plain.includes('<ruby>'),'pinyin off has no ruby');
const arrayPy=P.pages({mode:'anthology',ids:['x1'],pinyin:true},{...shared,anthology:[{id:'x1',title:'数组注音',author:'某',lines:['春眠，不觉晓'],pinyin:[['chūn','mián','，','bù','jué','xiǎo']],sourceId:'x-1'}]});
assert.equal((arrayPy.match(/<ruby>/g)||[]).length,5,'array pinyin row renders one ruby per Hanzi, punctuation left alone');
assert(arrayPy.includes('<ruby>春<rt>chūn</rt></ruby>')&&arrayPy.includes('，'));
const missingPy=P.pages({mode:'anthology',ids:['x1'],pinyin:true},{...shared,anthology:[{id:'x1',title:'缺注音',author:'某',lines:['春眠'],sourceId:'x'}]});
assert(missingPy.includes('春眠')&&!missingPy.includes('<rt>'),'missing pinyin degrades to plain text');
assert.equal(P.pages({mode:'anthology',ids:[]},ashared),'','empty selection renders no pages');
assert.equal(P.pages({mode:'anthology',ids:['t001']},shared),'','legacy shared context without anthology renders nothing');

// XSS: hostile fields escaped in pages and view
const hostile={id:'h1',title:'<script>alert(1)</script>',author:'" onmouseover="alert(2)',dynasty:'<img src=x>',form:'<svg onload=alert(3)>',theme:'<b>t</b>',collection:'<i>c</i>',sourceId:'"><foreignObject>',lines:['<script>bad()</script>','a&b'],pinyin:['<img src=x onerror=alert(4)> y','x']};
const hostileCtx={...shared,anthology:[hostile]};
const hostilePages=P.pages({mode:'anthology',ids:['h1'],pinyin:true},hostileCtx);
const hostileView=P.view({config:{mode:'anthology',ids:['h1'],pinyin:true},anthologyQuery:'"><script>alert(5)</script>',...hostileCtx});
for(const html of [hostilePages,hostileView]){assert(!/<script|<img|<svg|<foreignObject|<b>|<i>/i.test(html),'hostile markup escaped');}
assert(hostilePages.includes('&lt;script&gt;alert(1)&lt;/script&gt;')&&hostilePages.includes('&quot; onmouseover=&quot;alert(2)'));
assert(hostileView.includes('value="&quot;&gt;&lt;script&gt;alert(5)&lt;/script&gt;"'),'filter query value is escaped');

// view: 5 mode buttons, filter input, selected bar, removers, 24-candidate cap, >=4 disables unselected
const aview=P.view({config:{mode:'anthology',ids:['t001','s002'],pinyin:false},...ashared});
assert.equal((aview.match(/data-paper-mode="/g)||[]).length,5);
for(const m of ['family','poem','guide','words','anthology'])assert(aview.includes(`data-paper-mode="${m}"`));
assert(aview.includes('data-paper-mode="anthology" aria-pressed="true"')&&aview.includes('data-paper-mode="family" aria-pressed="false"'));
assert(aview.includes('id="paper-anthology-search"')&&aview.includes('type="search"')&&aview.includes('maxlength="60"')&&aview.includes('共 658 篇'));
assert(aview.includes('class="paper-selected-bar"')&&aview.includes('data-paper-remove="t001"')&&aview.includes('data-paper-remove="s002"'));
assert.equal((aview.match(/data-paper-remove=/g)||[]).length,2);
assert(aview.includes('已选 2 / 4 张')&&aview.includes('id="paper-pinyin"'));
const boxes=h=>h.match(/<input type="checkbox" data-paper-id="[^"]*"[^>]*>/g)||[];
assert.equal(boxes(aview).length,2+24,'2 selected + at most 24 unselected candidates');
assert.equal(boxes(aview).filter(b=>/\schecked/.test(b)).length,2);assert.equal(boxes(aview).filter(b=>/\sdisabled/.test(b)).length,0);
const aview4=P.view({config:{mode:'anthology',ids:['t001','t002','t003','t004']},...ashared});
assert.equal(boxes(aview4).length,4+24);
assert.equal(boxes(aview4).filter(b=>/\sdisabled/.test(b)).length,24,'at 4 selected every unselected candidate is disabled');
assert.equal(boxes(aview4).filter(b=>/\schecked/.test(b)&&/\sdisabled/.test(b)).length,0,'selected ones stay removable');
assert(aview4.includes('已选 4 / 4 张'));
const aviewEmpty=P.view({config:{mode:'anthology',ids:[]},...ashared});
assert(aviewEmpty.includes('尚未选择藏书阁作品')&&aviewEmpty.includes('先选至少一张卡片')&&(aviewEmpty.match(/data-action="paper-(?:save|print)" disabled/g)||[]).length===2);
// search: Hanzi title/author, toneless pinyin, no-hit message
const qHan=P.view({config:{mode:'anthology',ids:[]},anthologyQuery:'将进酒',...ashared});
assert(qHan.includes('data-paper-id="t001"'));assert(boxes(qHan).length<24);
const qPy=P.view({config:{mode:'anthology',ids:[]},anthologyQuery:'su shi',...ashared});
const qPyIds=boxes(qPy).map(b=>b.match(/data-paper-id="([^"]+)"/)[1]);
assert(qPyIds.length>0&&qPyIds.every(id=>/苏轼|su shi/i.test(byId(id).author+byId(id).authorPinyin.normalize('NFD').replace(/[\u0300-\u036f]/g,''))),'toneless pinyin search matches authors');
assert(qPyIds.length<=24);
const qAuthor=P.view({config:{mode:'anthology',ids:[]},anthologyQuery:'  李 白 ',...ashared});
assert(qAuthor.includes('data-paper-id="t001"')||boxes(qAuthor).length>0);
const qNone=P.view({config:{mode:'anthology',ids:[]},anthologyQuery:'绝对不存在的诗名XYZ',...ashared});
assert.equal(boxes(qNone).length,0);assert(qNone.includes('class="paper-anthology-empty"')&&qNone.includes('没有找到符合“绝对不存在的诗名XYZ”的作品'));
assert(P.view({config:{mode:'anthology',ids:['t001']},anthologyQuery:'x'.repeat(200),...ashared}).includes('value="'+'x'.repeat(60)+'"'),'query is capped at 60 chars');
assert(!P.view({config:{mode:'poem',ids:['p01']},...ashared}).includes('paper-anthology-search'),'other modes show no anthology filter');
assert(P.view({config:{mode:'poem',ids:['p01']},...ashared}).includes('data-paper-mode="anthology"'),'mode button present in every mode');

// exportDocument: strict CSP, zero active content, </style escape, anthology content present
const adoc=P.exportDocument(tangSong,{...ashared,css});
assert(adoc.startsWith('<!doctype html>')&&adoc.includes('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:">'));
assert(!/<script|<link|\bhref\s*=|\bsrc\s*=|\bon[a-z]+\s*=|foreignObject|https?:\/\//i.test(adoc),'anthology export is self-contained and script-free');
assert(adoc.includes('《'+tangItem.title+'》')&&adoc.includes('<ruby>')&&adoc.includes('paper-anthology-long'));
const evilCss=P.exportDocument(tangSong,{...ashared,css:'a{}</style><script>bad()</script></STYLE >'});
assert(!evilCss.includes('</style><script>')&&!/<\/style\s*><script/i.test(evilCss)&&evilCss.split(/<\/style/i).length===2,'only the real </style closes the style block');
const hostileDoc=P.exportDocument({mode:'anthology',ids:['h1'],pinyin:true},{...hostileCtx,css});
assert(!/<script|<img|<svg|<foreignObject|<link/i.test(hostileDoc));

// Router: paper?mode=anthology round-trip, dedupe, cap, no poemId, no storage access
const aRoute={...routeContext,anthology:items};
const trap=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('router/paper must never access localStorage');}});
try{
 const dirty=R.parse('#/paper?mode=anthology&items=t001,s002,bad,t001&py=1',aRoute);
 assert.equal(dirty.page,'paper');assert.deepEqual(dirty.paper,{mode:'anthology',pinyin:true,ids:['t001','s002']});assert(!dirty.poemId,'paper navigation is not a learning session');
 assert.deepEqual(R.parse('#/paper?mode=anthology&items=t001,t002,t003,t004,t005,s001',aRoute).paper.ids,['t001','t002','t003','t004'],'route caps at 4');
 assert.deepEqual(R.parse('#/paper?mode=anthology&items=p01,goose,evil',aRoute).paper.ids,[],'poem and activity ids are rejected');
 assert.deepEqual(R.parse('#/paper?mode=anthology',aRoute).paper,{mode:'anthology',pinyin:false},'no items param leaves default selection to normalize');
 assert.deepEqual(R.parse('#/paper?mode=anthology&items=t001&py=0',aRoute).paper,{mode:'anthology',pinyin:false,ids:['t001']});
 assert.deepEqual(R.parse('#/paper?mode=anthology&items=t001',{...routeContext}).paper.ids,[],'context without anthology yields empty ids');
 for(const paper of [{mode:'anthology',ids:['t001','s002'],pinyin:true},{mode:'anthology',ids:['t001'],pinyin:false},{mode:'anthology',ids:[],pinyin:false}]){
  const hash=R.encode({page:'paper',paper});assert(hash.startsWith('#/paper?mode=anthology'),hash);
  const parsed=R.parse(hash,aRoute);assert.deepEqual(parsed.paper,paper);assert(!parsed.poemId);
 }
 assert.equal(R.encode({page:'paper',paper:{mode:'anthology',ids:['t001','s002'],pinyin:true}}),'#/paper?mode=anthology&items=t001%2Cs002&py=1');
 assert.equal(R.parse('#/paper?mode=poem&items=t001',aRoute).paper.ids.length,0,'anthology ids do not leak into poem mode');
 assert.equal(R.parse('#/paper?mode=family&py=1',aRoute).paper.pinyin,true,'family pinyin flag behaviour unchanged');
 // classics paper cards (c001 / c018 / c030): generation, provenance, search & router round-trip
 const classicPages=P.pages({mode:'anthology',ids:['c001','c018','c030'],pinyin:true},ashared);
 assert.equal((classicPages.match(/class="paper-sheet paper-poem-sheet paper-anthology-sheet"/g)||[]).length,3);
 assert(classicPages.includes('《三字经 · 开篇立志》')&&classicPages.includes('《陋室铭》')&&classicPages.includes('《愚公移山（节选）》'));
 assert(classicPages.includes('启蒙古文 · 本地古文语料 记录 346078')&&classicPages.includes('启蒙古文 · 本地古文语料 记录 239')&&classicPages.includes('启蒙古文 · 本地古文语料 记录 256'));
 assert(classicPages.includes('<ruby>')&&classicPages.includes('<rt>')&&classicPages.includes('不含学习足迹，不计分'));
 assert(P.view({config:{mode:'anthology',ids:[]},anthologyQuery:'lou shi ming',...ashared}).includes('data-paper-id="c018"'));

 // v0.26.0: optional appreciation notes on anthology paper cards
 const Appreciation=require('../public/appreciation.js');
 const noteFn=item=>Appreciation.forItem(item,{poems});
 const noNotes=P.pages({mode:'anthology',ids:['c001','t001'],pinyin:false},ashared);
 assert(!noNotes.includes('paper-anthology-appreciation')&&noNotes.includes('和家人共读'));
 const withNotes=P.pages({mode:'anthology',ids:['c001','t001'],pinyin:false},{...ashared,includeNotes:true,noteForItem:noteFn});
 assert.equal((withNotes.match(/paper-anthology-appreciation/g)||[]).length,2);
 assert(withNotes.includes('赏析解读')&&withNotes.includes('paper-note-summary')&&withNotes.includes('paper-note-highlights')&&withNotes.includes('paper-note-appreciation')&&withNotes.includes('paper-note-prompt'));
 const guideItem=items.find(x=>!String(noteFn(x)?.tier||'').startsWith('curated-'));
 assert(guideItem,'exists non-curated guide item');
 const guidePage=P.pages({mode:'anthology',ids:[guideItem.id],pinyin:false},{...ashared,includeNotes:true,noteForItem:noteFn});
 assert(guidePage.includes('阅读导读')&&!guidePage.includes('paper-note-badge">赏析解读'));
 const notesView=P.view({config:{mode:'anthology',ids:['c001'],pinyin:false},...ashared,includeNotes:true,noteForItem:noteFn});
 assert(notesView.includes('id="paper-anthology-notes"')&&notesView.includes('checked')&&notesView.includes('附赏析解读'));
 assert(!P.view({config:{mode:'poem',ids:['p01']},...ashared}).includes('paper-anthology-notes'),'notes toggle only in anthology mode');
 const xssNote=()=>({isCurated:true,summary:'<script>alert(1)</script>',highlights:[{word:'<b>w</b>',explain:'<img src=x onerror=alert(2)>'}],appreciation:'<svg onload=alert(3)>',familyPrompt:'" onfocus="alert(4)'});
 const xssNotesDoc=P.exportDocument({mode:'anthology',ids:['c001'],pinyin:false},{...ashared,includeNotes:true,noteForItem:xssNote,css});
 assert(!/<script|<img|<svg|<b>/i.test(xssNotesDoc),'XSS escaped in note fields');
 assert(xssNotesDoc.includes('&lt;script&gt;alert(1)&lt;/script&gt;')&&xssNotesDoc.includes('default-src \'none\''));

 const classicRoute={mode:'anthology',ids:['c001','c018'],pinyin:true};
 const classicHash=R.encode({page:'paper',paper:classicRoute});
 assert.equal(classicHash,'#/paper?mode=anthology&items=c001%2Cc018&py=1');
 assert.deepEqual(R.parse(classicHash,aRoute).paper,classicRoute);
 assert.equal(JSON.stringify(items),anthologyBefore,'paper checks never mutate anthology+classics data');
}finally{if(trap)Object.defineProperty(globalThis,'localStorage',trap);else delete globalThis.localStorage;}
assert(!/localStorage|sessionStorage/.test(routerSource.replace(/\/\/.*$/gm,'')),'router.js has no storage access');
assert.equal(JSON.stringify(items),anthologyBefore,'anthology paper cards never mutate ANTHOLOGY');
assert.equal(JSON.stringify({config,poems,activities:N.activities}),before,'anthology checks never mutate other source data');

console.log('PASS: illustrated choices, honest excerpt labels, printable selection limits, empty states, A4 grouping, pinyin, safe self-contained HTML, route recovery and no learning mutations; v0.22 anthology mode: normalize cap/dedupe/legacy 3-arg, Tang+Song pages with ruby/long-poem/provenance, XSS escaping, 5 mode buttons, filter/selected bar/24-candidate cap/4-selection lock, strict-CSP export and #/paper?mode=anthology route round-trip without poemId or storage.');

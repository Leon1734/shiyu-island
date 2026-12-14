const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../public/studio.js'),R=require('../public/router.js');
const c={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/poems.js'),'utf8'),c);const poems=JSON.parse(JSON.stringify(c.window.POEMS)),source=JSON.stringify(poems);
assert.equal(S.scenes.length,10);assert.equal(Object.keys(S.stamps).length,16);assert.equal(Object.keys(S.tones).length,4);
for(const key of ['blossom','maple','waterfall','sprout'])assert(Object.hasOwn(S.stamps,key));
for(const key of Object.keys(S.stamps)){
 for(const decorative of [true,false]){
  const icon=S.stamp(key,decorative);
  assert(icon.startsWith('<svg viewBox="0 0 100 100"'));
  assert(!/\bid=|\bhref=|\bsrc=|<script|foreignObject|\bon\w+=/i.test(icon));
 }
}
assert(S.invite().includes('十个诗境，没有标准答案。'));
for(const scene of S.scenes){
 const poem=poems.find(p=>p.id===scene.id);assert(poem&&poem.lines[scene.line]);assert.equal(scene.sample.length,9);assert(scene.sample.every(s=>s===null||Object.hasOwn(S.stamps,s)));const initial=S.initial(scene.id);assert(initial.slots.every(s=>s===null));
 for(const age of ['2–3','4–6','7–9','10–12']){const html=S.view({work:initial,poems,age});assert(html.includes(poem.lines[scene.line]));assert(html.includes('十个诗境可以自由切换'));assert.equal((html.match(/data-studio-cell=/g)||[]).length,9);assert.equal((html.match(/data-studio-stamp=/g)||[]).length,17);assert(html.includes('data-studio-stamp="erase"'));assert(html.includes('原诗的一句'));assert(html.includes('不计入学习足迹'));assert(html.includes('data-action="studio-card"'));assert(html.includes('id="studio-card-pinyin"'));}
 assert(/id="studio-card-pinyin"\s+checked/.test(S.view({work:initial,poems,cardPinyin:true})));assert(!/id="studio-card-pinyin"\s+checked/.test(S.view({work:initial,poems,cardPinyin:false})));
 const a=S.session(initial);a.apply({type:'sample'});assert.deepEqual(a.work.slots,scene.sample);a.undo();assert.deepEqual(a.work,initial);a.redo();assert.deepEqual(a.work.slots,scene.sample);
 const svg=S.exportSVG(a.work,poems);assert(svg.startsWith('<?xml'));assert(svg.includes('xmlns="http://www.w3.org/2000/svg"'));assert(svg.includes(poem.lines[scene.line]));assert(!/<script|foreignObject|\bhref=|\bsrc=|\bon\w+=/i.test(svg));
 for(const pinyin of [false,true]){
  const card=S.exportCard(a.work,poems,{pinyin});
  assert(card.startsWith('<!doctype html>'));assert(card.includes("default-src 'none'"));
  assert(card.includes('@page{size:A4 portrait'));assert(card.includes('studio-canvas'));assert(card.includes(poem.lines[scene.line]));
  assert(!/<script|<link|\bhref=|\bsrc=|foreignObject|\bon\w+=/i.test(card));
  if(pinyin){assert(card.includes('<ruby>')&&card.includes('<rt>'));}else{assert(!card.includes('<ruby>')&&!card.includes('<rt>'));poem.lines.forEach(line=>assert(card.includes(line)));}
 }
}
const a=S.session(S.initial('p05'));assert.equal(a.canUndo,false);assert.equal(a.undo(),false);a.apply({type:'place',index:0,symbol:'goose'});a.apply({type:'tone',tone:'night'});a.apply({type:'words',words:'我'});a.apply({type:'words',words:'我想请月亮听故事'});assert.equal(a.work.words,'我想请月亮听故事');a.undo();assert.equal(a.work.words,'');assert.equal(a.work.slots[0],'goose');a.redo();assert.equal(a.work.words,'我想请月亮听故事');a.undo();a.apply({type:'place',index:8,symbol:'fish'});assert.equal(a.canRedo,false);a.apply({type:'place',index:0,symbol:null});assert.equal(a.work.slots[0],null);
const snapshot=a.work;snapshot.slots[8]='moon';assert.equal(a.work.slots[8],'fish');const stable=a.work;for(const action of [{type:'place',index:-1,symbol:'fish'},{type:'place',index:9,symbol:'fish'},{type:'place',index:0,symbol:'__proto__'},{type:'tone',tone:'constructor'},{type:'unknown'}])assert.equal(a.apply(action),false);assert.deepEqual(a.work,stable);
a.apply({type:'words',words:'月'.repeat(59)+'🌙额外'});assert.equal(Array.from(a.work.words).length,60);assert(a.work.words.endsWith('🌙'));a.apply({type:'words',words:'a\u0000b\nc'});assert.equal(a.work.words,'abc');a.apply({type:'clear'});assert(a.work.slots.every(s=>s===null));assert.equal(a.work.words,'abc');a.undo();assert.equal(a.work.slots[8],'fish');
const v12Draft=JSON.stringify({app:'shiyu-studio',version:1,work:{poem:'p05',tone:'day',slots:['goose',null,'moon',null,null,null,null,null,null],words:'旧草稿仍可画'}});
const importedV12=S.readDraft(v12Draft);assert.deepEqual(importedV12,{poem:'p05',tone:'day',slots:['goose',null,'moon',null,null,null,null,null,null],words:'旧草稿仍可画'});
const v12Session=S.session(S.initial('p05'));assert.equal(v12Session.replace(importedV12),true);assert.deepEqual(v12Session.work,importedV12);
const text=S.draft(a.work);assert.deepEqual(S.readDraft(text),a.work);const b=S.session(S.initial('p05')),empty=b.work;b.replace(S.readDraft(text));assert.deepEqual(b.work,a.work);b.undo();assert.deepEqual(b.work,empty);b.redo();assert.deepEqual(b.work,a.work);
for(const text of ['not json','x'.repeat(20001),'null','[]',JSON.stringify({app:'other',version:1,work:a.work}),JSON.stringify({app:'shiyu-studio',version:2,work:a.work}),JSON.stringify({app:'shiyu-studio',version:1,work:{...a.work,poem:'p30'}}),JSON.stringify({app:'shiyu-studio',version:1,work:{...a.work,slots:['fish']}}),JSON.stringify({app:'shiyu-studio',version:1,work:{...a.work,slots:Array(9).fill('constructor')}}),JSON.stringify({app:'shiyu-studio',version:1,work:{...a.work,words:'x'.repeat(61)}}),JSON.stringify({app:'shiyu-studio',version:1,work:{...a.work,words:'a\u0000'}}),JSON.stringify({app:'shiyu-studio',version:1,work:{...a.work,url:'https://example.invalid'}})]){const before=b.work;assert.throws(()=>b.replace(S.readDraft(text)));assert.deepEqual(b.work,before);}
const hostile={...a.work,words:'<script>alert("x")</script><img src=x onerror=alert(1)> & 花'};const html=S.view({work:hostile,poems}),svg=S.exportSVG(hostile,poems);assert(html.includes('&lt;script&gt;'));assert(svg.includes('&lt;script&gt;'));assert(!svg.includes('<script>'));assert(!html.includes('<script>'));
for(const pinyin of [false,true]){
 const hostileCard=S.exportCard(hostile,poems,{pinyin});
 assert(hostileCard.includes('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'));assert(hostileCard.includes('&lt;img src=x onerror=alert(1)&gt;'));
 assert(!/<script|<link|<img|foreignObject/i.test(hostileCard));assert(!/<[^>]+\b(?:href|src|on\w+)\s*=/i.test(hostileCard));
}
const clonedPoems=structuredClone(poems);const targetPoem=clonedPoems.find(p=>p.id===a.work.poem);targetPoem.source={...targetPoem.source,excerpt:'本页节选原诗前 4 句。'};
const excerptCard=S.exportCard(a.work,clonedPoems,{pinyin:false});assert(excerptCard.includes('本页节选原诗前 4 句。'));
assert.throws(()=>S.exportCard(a.work,poems.filter(p=>p.id!==a.work.poem)));assert.throws(()=>S.exportCard(a.work,[]));
const context={poems,authors:[],images:[],themes:[],studios:S.scenes};for(const scene of S.scenes)assert.deepEqual(R.parse(R.encode({page:'studio',studioId:scene.id}),context),{page:'studio',studioId:scene.id});assert.deepEqual(R.parse('#/studio',context),{page:'studio',studioId:'p05'});assert.equal(R.parse('#/studio/p30',context).error,true);assert.equal(R.parse('#/studio/%ZZ',context).error,true);assert(!R.encode({page:'studio',studioId:'p05',words:'私人的想象'}).includes('私人的想象'));
const bounded=S.session(S.initial('p05'));for(let i=0;i<50;i++)bounded.apply({type:'tone',tone:i%2?'night':'warm'});let undos=0;while(bounded.undo())undos++;assert.equal(undos,30);
assert.equal(JSON.stringify(poems),source);
console.log('PASS: ten source-linked art scenes, 16 stamps, four tones, nine positions, 30-step undo/redo, coalesced text, Unicode limits, safe SVG, printable offline poetry cards with/without pinyin, strict editable drafts (including v0.12 backward compatibility), nondestructive import and routes.');

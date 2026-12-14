const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const V=require('../public/word-pictures.js'),W=require('../public/lexicon.js'),P=require('../public/paper.js'),N=require('../public/nursery.js'),G=require('../public/companions.js'),R=require('../public/router.js');
const c={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/poems.js'),'utf8'),c);const poems=JSON.parse(JSON.stringify(c.window.POEMS)),before=JSON.stringify(poems);
assert.equal(V.items.length,12);assert.equal(new Set(V.items.map(v=>v.id)).size,12);assert.equal(new Set(V.items.map(v=>v.symbol)).size,12);
for(const item of V.items){
 const poem=poems.find(p=>p.id===item.id);assert(poem);assert.equal(W.entry(poem).source.kind,'line');assert(item.alt&&item.caption&&item.away);
 const g=V.game(item.id);assert(g.available);assert.equal(g.options.length,2);assert.equal(new Set(g.options).size,2);assert.equal(g.options[g.correct],item.symbol);assert(g.options.every(s=>V.picture(s)));
 for(const choice of [null,-1,NaN,0,1,2]){const html=V.play(item.id,choice);assert(html.includes('role="status"'));assert.equal((html.match(/data-word-picture=/g)||[]).length,2);assert(!/data-action="(?:mastered|understood|read)"/.test(html));assert.equal(html.includes('找到啦。'),choice===g.correct);}
 const pic=V.picture(item.symbol);assert(pic.includes('role="img"'));assert(pic.includes('aria-label='));assert(V.picture(item.symbol,true).includes('aria-hidden="true"'));assert(!/\bid=|\bhref=|\bsrc=|<script|onload=|foreignObject/i.test(pic));
 const detail=W.detail({id:item.id,poems,pictureChoice:g.correct,age:'2–3'});assert(detail.includes('word-illustration'));assert(detail.includes('找到啦。'));assert(detail.includes('不要求 2–3 岁孩子识字'));
}
const corrects=V.items.map(item=>V.game(item.id).correct);assert(corrects.includes(0)&&corrects.includes(1));assert.equal(new Set(corrects).size,2);
assert.deepEqual(V.game('unknown'),{available:false,options:[],correct:-1});assert.deepEqual(V.game('p01'),{available:false,options:[],correct:-1});assert.equal(V.picture('unknown'),'');assert.equal(V.illustration('p01'),'');assert.equal(V.play('p01'),'');
let id=V.items[0].id;const seen=new Set();for(let i=0;i<12;i++){assert(!seen.has(id));seen.add(id);id=V.next(id).id;}assert.equal(id,V.items[0].id);assert.equal(seen.size,12);
assert.deepEqual(W.filter(poems,{kind:'pictures'}).map(e=>e.id),V.items.map(i=>i.id));
for(const [q,expectedId] of [['蓑笠','p06'],['曲项','p02'],['san qian chi','p10'],['踏歌','p12'],['ling han','p15'],['一岁一枯荣','p17'],['鸭先知','p24']]){
 const hits=W.filter(poems,{kind:'pictures',query:q});assert.equal(hits.length,1,q);assert.equal(hits[0].id,expectedId);
}
assert.equal(W.filter(poems,{kind:'pictures',query:'鹿柴'}).length,0);
const context={poems,activities:N.activities,ages:G.ages,authors:[],images:[],themes:[]};assert.deepEqual(R.parse(R.encode({page:'words',wordKind:'pictures',wordQuery:'he'}),context),{page:'words',wordKind:'pictures',wordQuery:'he'});
const css=fs.readFileSync(path.join(__dirname,'../public/paper.css'),'utf8');
for(const ids of [['p05','p06','p08','p25'],['p02','p10','p15','p24']]){
 const html=P.exportDocument({mode:'words',ids},{poems,nursery:N,guides:G,lexicon:W,css});
 assert.equal((html.match(/class="paper-word-picture"/g)||[]).length,4);assert.equal((html.match(/<svg /g)||[]).length,4);assert(!/<script|<link|\bsrc=|\bhref=|foreignObject/i.test(html));assert(html.includes('default-src &#39;none&#39;')||html.includes("default-src 'none'"));
}
assert.equal(JSON.stringify(poems),before);
console.log('PASS: twelve source-linked original illustrations, accessible two-picture games, fair rotation, invalid choices, scoped search/routes, inline offline paper pictures and immutable poetry.');

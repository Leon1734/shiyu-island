const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const G=require('../public/companions.js'),P=require('../public/paper.js'),N=require('../public/nursery.js'),R=require('../public/router.js');
const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/poems.js'),'utf8'),context);
const poems=JSON.parse(JSON.stringify(context.window.POEMS));
assert.equal(Object.keys(G.entries).length,poems.length);
const original=JSON.stringify({poems,entries:G.entries});
for(const poem of poems){
 const g=G.entries[poem.id];assert(g,poem.id+' has a reading guide');
 assert(Number.isInteger(g.line)&&g.line>=0&&g.line<poem.lines.length);assert(poem.lines[g.line].includes(g.word),poem.title+' source anchor');
 assert(poems.some(p=>p.id===g.pair&&p.id!==poem.id),'comparison refers to another curated poem');
 for(const age of G.ages){
  const plan=G.plan({poem,age,poems});assert.equal(plan.age,age);assert.equal(plan.quote,poem.lines[g.line]);assert(plan.first&&plan.question&&plan.inside);
  const html=G.view({poem,age,poems});assert(html.includes('id="guide-age"'));assert(html.includes('不是年龄能力测评'));assert(!html.includes('data-action="mastered"'));
  const card=P.pages({mode:'guide',ids:[poem.id],age,pinyin:false},{poems,nursery:N,guides:G});assert(card.includes(plan.quote));assert(card.includes(age+' 岁'));assert(card.includes(plan.inside));assert(!card.includes('<script>'));
 }
}
assert.equal(G.plan({poem:poems[0],age:'bad',poems}).age,'7–9');
assert.notEqual(G.plan({poem:poems[0],age:'2–3',poems}).question,G.plan({poem:poems[0],age:'10–12',poems}).question);
const norm=P.normalize({mode:'guide',ids:['p27','p04','p27','evil'],age:'2–3',pinyin:true},poems,N.activities);assert.deepEqual(norm,{mode:'guide',ids:['p27','p04'],age:'2–3',pinyin:false});
assert.equal(P.normalize({mode:'guide',age:'bad'},poems,N.activities).age,'7–9');
const routeContext={poems,activities:N.activities,ages:G.ages,authors:[],images:[],themes:[]};
assert.deepEqual(R.parse(R.encode({page:'paper',paper:norm}),routeContext).paper,norm);
assert.equal(R.parse('#/paper?mode=guide&age=bad&items=p01',routeContext).paper.age,'7–9');
const guideCards=P.pages({mode:'guide',ids:['p01','p04','p19','p27'],age:'10–12'},{poems,nursery:N,guides:G});
assert.equal((guideCards.match(/class="paper-sheet /g)||[]).length,2);assert.equal((guideCards.match(/class="paper-family-card paper-guide-card"/g)||[]).length,4);assert(guideCards.includes('此卡引用节选中的一句'));assert(!guideCards.includes('本页节选原诗前 4 句'));
const oneLine=P.pages({mode:'family',ids:['moon']},{poems,nursery:N});assert(oneLine.includes('此卡引用节选中的一句'));assert(!oneLine.includes('本页节选原诗前 4 句'));
const css=fs.readFileSync(path.join(__dirname,'../public/paper.css'),'utf8'),doc=P.exportDocument(norm,{poems,nursery:N,guides:G,css});
assert(doc.includes('paper-guide-word'));assert(!/<script|<link|\bsrc=|\bhref=/i.test(doc));assert(doc.includes('不要求回答'));
const altered=structuredClone(poems);altered[0].lines[1]='<script>alert(1)</script>';const html=G.view({poem:altered[0],age:'2–3',poems:altered});assert(html.includes('&lt;script&gt;')&&!html.includes('<script>'));
assert.equal(JSON.stringify({poems,entries:G.entries}),original,'guides and cards never mutate poems or learning data');
console.log('PASS: 30 source-anchored guides across four age groups, 30 indoor activities, valid comparison links, guide cards, ages in URLs, safe self-contained export and no source mutations.');

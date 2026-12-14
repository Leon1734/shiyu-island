const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const W=require('../public/lexicon.js'),P=require('../public/paper.js'),N=require('../public/nursery.js'),G=require('../public/companions.js'),R=require('../public/router.js');
const c={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/poems.js'),'utf8'),c);const poems=JSON.parse(JSON.stringify(c.window.POEMS));
const before=JSON.stringify(poems),entries=W.all(poems);assert.equal(entries.length,30);assert.equal(entries.filter(e=>e.source.kind==='line').length,25);assert.equal(entries.filter(e=>e.source.kind==='title').length,4);assert.equal(entries.filter(e=>e.source.kind==='related').length,1);
for(const poem of poems){
 const e=W.entry(poem);assert.equal(e.term,poem.note[0]);assert.equal(e.definition,poem.note[1]);assert(e.phonetics,poem.title+' has traceable pinyin');assert(e.provenance.id);
 assert(e.source.text);for(const range of e.source.ranges){assert(range.start>=0&&range.end<=Array.from(e.source.text).length);assert(range.start<range.end);}
 if(e.source.kind==='line')assert.equal(e.source.text,poem.lines[e.source.lineIndex]);if(e.source.kind==='title')assert.equal(e.source.text,poem.title);
 const game=W.game(poem);assert.equal(game.available,e.source.kind==='line');
 if(game.available){assert.equal(game.options.length,3);assert.equal(game.options.filter(o=>o.text.includes(e.term)).length,1);assert(game.options[game.correct].text.includes(e.term));assert(game.options.every(o=>poem.lines.includes(o.text)));}
 const html=W.detail({id:poem.id,poems,age:'2–3',choice:game.correct});assert(html.includes('不记录为学会')||!game.available);assert(!html.includes('data-action="mastered"'));
}
const title=W.entry(poems.find(p=>p.id==='p21'));assert.equal(title.phonetics,'lù zhài');assert.equal(title.source.kind,'title');
const related=W.entry(poems.find(p=>p.id==='p16'));assert.equal(related.phonetics,'táo fú');assert(!related.source.text.includes(related.term));assert(related.source.notice.includes('没有连续写出'));assert.equal(related.source.ranges.map(r=>Array.from(related.source.text).slice(r.start,r.end).join('')).join(','),'新桃,旧符');
assert.deepEqual(W.filter(poems,{query:'suo li'}).map(e=>e.id),['p06']);assert.deepEqual(W.filter(poems,{query:'SUŌLÌ'}).map(e=>e.id),['p06']);assert.deepEqual(W.filter(poems,{query:'zhai'}).map(e=>e.id),['p21']);assert.deepEqual(W.filter(poems,{query:'chaoci'}).map(e=>e.id),[]);assert.deepEqual(W.filter(poems,{query:'zhaoci'}).map(e=>e.id),['p11']);assert.equal(W.filter(poems,{kind:'title'}).length,4);
const eligible=entries.filter(e=>e.source.kind==='line'),seen=new Set();let current=eligible[0].id;for(let i=0;i<eligible.length;i++){assert(!seen.has(current));seen.add(current);current=W.next(current,poems).id;}assert.equal(current,eligible[0].id);
assert.equal(new Set(eligible.map(e=>W.game(poems.find(p=>p.id===e.id)).correct)).size,3);
const repeated={...poems[0],note:['山','示例'],lines:['山里有山，','山外有山。','流水潺潺，','白云悠悠。'],pinyin:[['shān','lǐ','yǒu','shān','，'],[],[],[]]};const repeatedGame=W.game(repeated);assert(repeatedGame.available);assert.equal(repeatedGame.options.filter(o=>o.text.includes('山')).length,1);
assert.equal(W.highlight('<山&山>',W.ranges('<山&山>','山')),'&lt;<mark class="lex-mark">山</mark>&amp;<mark class="lex-mark">山</mark>&gt;');
const altered=structuredClone(poems);altered[0].note[1]='<script>bad</script>';const safe=W.detail({id:'p01',poems:altered});assert(safe.includes('&lt;script&gt;'));assert(!safe.includes('<script>'));
const config={mode:'words',ids:['p06','p13','p16','p21'],pinyin:false},context={poems,activities:N.activities,ages:G.ages,authors:[],images:[],themes:[]};
assert.deepEqual(P.normalize({...config,pinyin:true},poems,N.activities),config);assert.deepEqual(R.parse(R.encode({page:'paper',paper:config}),context).paper,config);
const sheets=P.pages(config,{poems,nursery:N,guides:G,lexicon:W});assert.equal((sheets.match(/class="paper-word-card"/g)||[]).length,4);assert.equal((sheets.match(/class="paper-sheet paper-word-sheet"/g)||[]).length,1);assert(sheets.includes('táo fú'));
const css=fs.readFileSync(path.join(__dirname,'../public/paper.css'),'utf8'),doc=P.exportDocument(config,{poems,nursery:N,guides:G,lexicon:W,css});assert(!/<script|<link|\bsrc=|\bhref=/i.test(doc));assert(doc.includes('paper-word-sheet'));
assert.equal(R.parse('#/word/evil',context).error,true);assert.deepEqual(R.parse(R.encode({page:'word',termId:'p16'}),context),{page:'word',termId:'p16'});assert.deepEqual(R.parse(R.encode({page:'words',wordQuery:'suo li',wordKind:'line'}),context),{page:'words',wordQuery:'suo li',wordKind:'line'});
assert.equal(R.parse('#/words?q='+('x'.repeat(200))+'&kind=evil',context).wordQuery.length,80);assert.equal(R.parse('#/words?kind=evil',context).wordKind,'all');assert.equal(JSON.stringify(poems),before);
console.log('PASS: 30 traceable word notes, line/title/related scopes, source pinyin, phonetic search, 25 fair find-a-line games, safe highlighting, word cards, routes and unchanged poem data.');

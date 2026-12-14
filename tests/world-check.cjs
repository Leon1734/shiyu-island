const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const Router=require('../public/router.js');
const Views=require('../public/world.js');
const L=require('../public/logic.js');
const context={window:{}};
for(const name of ['poems.js','world-data.js'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public',name),'utf8'),context);
const poems=JSON.parse(JSON.stringify(context.window.POEMS)),data=JSON.parse(JSON.stringify(context.window.POETRY_WORLD));
const routeContext={poems,authors:data.authors,images:data.images,themes:[...new Set(poems.flatMap(p=>p.themes))]};
assert.equal(data.authors.length,20);assert.equal(data.images.length,7);
assert.equal(new Set(data.authors.flatMap(a=>a.poemIds)).size,poems.length);
for(const author of data.authors){
 assert(author.tag&&author.intro&&author.question,author.name+' has child-facing context');
 assert(author.poemIds.every(id=>poems.some(p=>p.id===id&&p.author===author.name)),'works belong to named author');
 if(author.courtesyName){assert(author.source.id&&author.source.file);assert(author.source.excerpt.includes(author.courtesyName));}
}
for(const image of data.images){
 assert(image.members.length>0);
 assert.equal(new Set(image.members.map(member=>member.poemId)).size,image.members.length);
 for(const member of image.members)assert(poems.find(p=>p.id===member.poemId).lines.includes(member.line),'imagery excerpt is an actual source line');
 assert(image.pair.every(id=>image.members.some(member=>member.poemId===id)));
}
assert.equal(data.images.find(image=>image.id==='moon').members.length,2,'calendar month references must not become moon imagery');
assert(!data.images.find(image=>image.id==='colors').members.some(member=>member.poemId==='p11'),'white in a place name is not a color observation');
assert(data.images.find(image=>image.id==='boats').members.some(member=>member.poemId==='p06'));
for(const route of [
 {page:'home'}, {page:'world',mode:'images'}, {page:'learn',poemId:'p03',step:1},
 {page:'puzzle',poemId:'p01'}, {page:'poet',author:'李白'}, {page:'image',image:'boats'},
 {page:'explore',query:'月光 & 鸟?',theme:'春日来信',level:2},
 {page:'favorites',query:'李白',theme:'全部',level:0},
]){
 const parsed=Router.parse(Router.encode(route),routeContext);
 for(const [key,value]of Object.entries(route))assert.equal(parsed[key],value,'route roundtrip: '+key);
}
for(const hash of ['#/learn/p99/0','#/learn/p01/9','#/poet/不存在','#/image/missing','#/%ZZ','#/learn/p01/0/extra','#/../../private'])assert.equal(Router.parse(hash,routeContext).error,true,hash);
assert.equal(Router.parse('#home',routeContext).page,'home');
assert.equal(Router.parse('#/',routeContext).page,'home');
assert.equal(Router.parse('#/world/',routeContext).page,'world');
assert.equal(Router.parse('',routeContext).page,'home');
assert.equal(Router.parse('#/explore?level=99&theme=unknown&q='+('x'.repeat(200)),routeContext).query.length,100);
const shared={data,poems,landscape:()=>'<svg></svg>',icon:()=>'<svg></svg>',card:p=>'<article>'+p.id+'</article>'};
assert(Views.gallery({...shared,mode:'poets'}).includes('20 位诗人朋友'));
assert(Views.poet({...shared,name:'李白'}).includes('太白'));
assert(Views.image({...shared,id:'boats'}).includes('compare-1'));
assert(Views.image({...shared,id:'moon'}).includes('compare-1'),'new moon excerpt enables a sourced comparison');
const altered=structuredClone(data);altered.authors[0].intro='<script>alert(1)</script>';
const escaped=Views.poet({...shared,data:altered,name:altered.authors[0].name});
assert(escaped.includes('&lt;script&gt;'));assert(!escaped.includes('<script>'));

const a=L.initial();
a.puzzleDrafts.p01={order:[2,0,3,1],selected:[0,1],hint:false,checked:false,at:100};
const b=L.initial();
b.puzzleDrafts.p02={order:[3,1,0,2],selected:[0],hint:true,checked:false,at:200};
const merged=L.mergeProgress(a,b,poems);
assert.deepEqual(merged.puzzleDrafts.p01.selected,[0,1]);assert.deepEqual(merged.puzzleDrafts.p02.selected,[0]);
const next=structuredClone(merged);next.puzzleDrafts.p01={...next.puzzleDrafts.p01,selected:[0,1,2],at:300};
assert.deepEqual(L.mergeProgress(next,merged,poems).puzzleDrafts.p01.selected,[0,1,2]);
assert.deepEqual(L.sanitize({session:{poemId:'p01',view:'puzzle',step:2,at:400,puzzle:{order:[2,1,3,0],selected:[0],hint:false,checked:false}}},poems).puzzleDrafts.p01.selected,[0]);
console.log('PASS: 20 sourced poet profiles, 7 evidence-backed imagery trails, compare views, escaped content, route roundtrips, malformed links, per-poem puzzle drafts and v0.2 migration.');

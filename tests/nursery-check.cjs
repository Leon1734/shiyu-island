const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const N=require('../public/nursery.js'),L=require('../public/logic.js'),R=require('../public/router.js'),Store=require('../public/progress-store.js');
const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/poems.js'),'utf8'),context);
const poems=JSON.parse(JSON.stringify(context.window.POEMS));
assert.equal(N.activities.length,8);assert.equal(new Set(N.activities.map(a=>a.id)).size,8);
assert.equal(L.sanitize({age:'2–3'},poems).age,'2–3');
const state=L.initial(),before=JSON.stringify(state);
for(const a of N.activities){
 const p=poems.find(p=>p.id===a.poem);assert(p&&p.lines[a.line]);assert(a.choices.length===2&&a.answer<2);
 for(const stage of [0,1,2]){const html=N.view({id:a.id,poems,stage});assert(html.includes(p.lines[a.line]));assert(!html.includes('data-action="mastered"'));assert(!html.includes('data-observe'));}
 assert(N.view({id:a.id,poems,stage:1,choice:1-a.answer}).includes('不必选出答案'));
 const route=R.parse(R.encode({page:'play',play:a.id}),{poems,authors:[],images:[],themes:[],activities:N.activities});assert.equal(route.play,a.id);
}
assert.equal(JSON.stringify(state),before,'playing does not invent a learning record');
const altered=structuredClone(poems);altered.find(p=>p.id==='p02').lines[2]='<script>bad</script>';
assert(!N.view({id:'goose',poems:altered}).includes('<script>'));
const excerpt=poems.find(p=>p.id==='p27');assert.equal(excerpt.lines.length,4);assert(excerpt.source.excerpt&&excerpt.title.includes('节选'));
assert.equal(poems.find(p=>p.id==='p28').lines.length,7);
for(const [id,line,char,sound]of [['p26',0,0,'jiě'],['p26',3,4,'xié'],['p27',1,1,'zuò'],['p28',0,3,'cǎi'],['p29',3,3,'yuān'],['p29',3,4,'yāng'],['p30',2,0,'xiāng']])assert.equal(poems.find(p=>p.id===id).pinyin[line][char],sound,id+' reading');
for(const id of ['p25','p26','p27','p28','p29','p30'])assert(poems.find(p=>p.id===id).source.id);
const data=new Map(),disk={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},store=Store.create(disk,poems),KEY=store.key;
let s=L.initial();s.age='2–3';s.settingsUpdatedAt=100;s.records.p25={read:true};s.favoriteChanges.p28={selected:true,at:100};
s=store.save(s).state;
const legacy=JSON.parse(data.get(KEY));delete legacy.records.p25;delete legacy.favoriteChanges.p28;legacy.favorites=[];legacy.age='7–9';
data.set(KEY,JSON.stringify(legacy));
let restored=Store.create(disk,poems).read();assert(restored.records.p25.read&&restored.favorites.includes('p28'),'old app cannot permanently drop newly added poem IDs');
assert.equal(restored.age,'2–3','same-timestamp legacy age normalization cannot silently replace toddler preference');
const reset=store.reset(restored);assert(reset.saved);assert(!Store.create(disk,poems).read().records.p25,'checkpoint respects reset');
assert(store.backup().records.p25.read);
data.set(KEY+'.checkpoint','{broken');const broken=Store.create(disk,poems);broken.read();assert.equal(data.get(broken.recoveryKey),'{broken');
disk.setItem=()=>{throw new Error('quota');};const blocked=Store.create(disk,poems);const blockedState=blocked.read();assert.equal(blocked.save(blockedState).saved,false);assert.equal(data.get(KEY+'.checkpoint'),'{broken');
console.log('PASS: 2-year age setting, eight co-play cards, no fake mastery, source quotes, safe rendering, 30 stable poems, explicit excerpt, new-ID checkpoint and reset/quota protection.');

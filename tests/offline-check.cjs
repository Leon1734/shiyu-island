const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {buildOffline,assets}=require('../tools/build-offline.cjs');
const root=path.join(__dirname,'..'),publicRoot=path.join(root,'public');
const workerCode=fs.readFileSync(path.join(publicRoot,'sw.js'),'utf8');
const packageInfo=JSON.parse(fs.readFileSync(path.join(publicRoot,'offline-package.json'),'utf8'));

function cachesMock(){
  const stores=new Map();
  return{stores,async keys(){return[...stores.keys()];},async delete(name){return stores.delete(name);},async open(name){
    if(!stores.has(name))stores.set(name,new Map());const data=stores.get(name);
    const key=value=>typeof value==='string'?value:value.url;
    return{async match(value){return data.get(key(value))?.clone();},async put(value,response){data.set(key(value),response.clone());},async addAll(requests){
      if(this.fail)throw new Error('download-failed');
      const replies=await Promise.all(requests.map(request=>cacheNetwork(request)));
      if(replies.some(response=>!response.ok))throw new Error('bad-response');
      requests.forEach((request,index)=>data.set(key(request),replies[index].clone()));
    }};
  }};
}
let online=true,networkCalls=0,badDownload=false;
async function cacheNetwork(request){
  networkCalls++;
  if(!online||badDownload)throw new Error('network-unavailable');
  return new Response('resource:'+request.url,{status:200,headers:{'Content-Type':'text/plain'}});
}
function worker(code,cacheStorage){
  const handlers={},flags={claimed:false,skip:false};
  const self={registration:{scope:'https://example.test/app/'},clients:{async claim(){flags.claimed=true;}},async skipWaiting(){flags.skip=true;},addEventListener(type,handler){handlers[type]=handler;}};
  const context={self,caches:cacheStorage,URL,Request,Response,fetch:cacheNetwork,Set,Promise};
  Object.defineProperty(context,'localStorage',{get(){throw new Error('Workers must never touch learning data');}});
  vm.runInNewContext(code,context);
  async function dispatch(type,extra={}){let pending;handlers[type]({waitUntil(value){pending=Promise.resolve(value);},...extra});if(pending)await pending;}
  return{flags,async install(){return dispatch('install');},async activate(){return dispatch('activate');},async message(type){let reply;await dispatch('message',{data:{type},ports:[{postMessage(value){reply=value;}}]});return reply;},async fetch(url,method='GET'){let result;handlers.fetch({request:new Request(url,{method}),respondWith(value){result=value;}});return result?await result:null;}};
}

(async()=>{
  assert.equal(packageInfo.version,JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version);
  assert.equal(buildOffline().fingerprint,packageInfo.fingerprint,'unchanged sources build the same package');
  const included=new Set(assets);
  for(const page of ['index.html','mobile-preview.html']){
    const html=fs.readFileSync(path.join(publicRoot,page),'utf8');
    for(const match of html.matchAll(/(?:src|href)="(\.\/[^"#?]+)"/g))assert(included.has(match[1]),'offline package covers '+match[1]);
  }
  for(const size of [192,512]){
    const png=fs.readFileSync(path.join(publicRoot,`icons/icon-${size}.png`));
    assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
  }
  const manifest=JSON.parse(fs.readFileSync(path.join(publicRoot,'manifest.webmanifest'),'utf8'));
  assert.equal(manifest.start_url,'./#/home');assert.equal(manifest.display,'standalone');
  new vm.Script(fs.readFileSync(path.join(publicRoot,'offline.js'),'utf8'));
  const caches=cachesMock();
  caches.stores.set('unrelated-app',new Map());
  caches.stores.set('shiyu-static-%2Fother%2F:keep',new Map());
  const first=worker(workerCode,caches);
  await first.install();
  assert.equal(first.flags.skip,false,'download does not force an update');
  await first.activate();assert(first.flags.claimed);
  const report=await first.message('STATUS');
  assert.equal(report.complete,true);assert.equal(report.count,assets.length);
  online=false;const beforeCalls=networkCalls;
  assert((await first.fetch('https://example.test/app/')).ok,'cached navigation survives server loss');
  assert((await first.fetch('https://example.test/app/world.js')).ok,'world exploration script is cached');
  assert((await first.fetch('https://example.test/app/styles.css?check=1')).ok);
  assert.equal(networkCalls,beforeCalls,'complete package does not need network for reads');
  assert.equal(await first.fetch('https://example.test/app/','HEAD'),null,'connectivity probe must reach real server');
  assert.equal(await first.fetch('https://example.test/app/','POST'),null);
  assert.equal(await first.fetch('https://example.test/app/private-backup.json'),null);
  assert.equal(await first.fetch('https://external.test/app.js'),null);
  assert.equal((await first.message('PREPARE')).ok,false,'failed repair is explicit');
  assert.equal((await first.message('STATUS')).complete,true,'existing complete cache survives failed repair');

  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'shiyu-offline-'));
  try{
    fs.mkdirSync(path.join(temp,'public'),{recursive:true});fs.mkdirSync(path.join(temp,'tools'));
    fs.copyFileSync(path.join(root,'package.json'),path.join(temp,'package.json'));
    fs.copyFileSync(path.join(root,'server.cjs'),path.join(temp,'server.cjs'));
    fs.copyFileSync(path.join(root,'tools/build-offline.cjs'),path.join(temp,'tools/build-offline.cjs'));
    fs.copyFileSync(path.join(root,'tools/sw-template.js'),path.join(temp,'tools/sw-template.js'));
    for(const asset of assets){const relative=asset==='./'?'index.html':asset;const target=path.join(temp,'public',relative);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(publicRoot,relative),target);}
    fs.appendFileSync(path.join(temp,'public/app.js'),'\n// A distinct release fixture.\n');
    const newer=buildOffline(temp);assert.notEqual(newer.fingerprint,packageInfo.fingerprint);
    fs.appendFileSync(path.join(temp,'server.cjs'),'\n// Updated HTTP policy fixture.\n');
    assert.notEqual(buildOffline(temp).fingerprint,newer.fingerprint,'HTTP header policy changes also refresh cached responses');
    const candidateCode=fs.readFileSync(path.join(temp,'public/sw.js'),'utf8');
    const oldKeys=[...caches.stores.keys()];badDownload=true;online=true;
    const failed=worker(candidateCode,caches);await assert.rejects(failed.install());
    assert.deepEqual([...caches.stores.keys()].sort(),oldKeys.sort(),'failed new package leaves old cache alone');
    badDownload=false;const replacement=worker(candidateCode,caches);await replacement.install();
    assert.equal(replacement.flags.skip,false);assert((await first.message('STATUS')).complete);
    await replacement.message('SKIP_WAITING');assert(replacement.flags.skip);
    await replacement.activate();
    assert(caches.stores.has('unrelated-app'));assert(caches.stores.has('shiyu-static-%2Fother%2F:keep'));
    assert.equal([...caches.stores.keys()].filter(name=>name.startsWith('shiyu-static-%2Fapp%2F:')).length,1,'only this scope retires its previous package');
    online=false;assert((await replacement.fetch('https://example.test/app/poems.js')).ok);
  }finally{
    const actual=fs.realpathSync(temp),parent=path.resolve(os.tmpdir())+path.sep;
    assert(actual.startsWith(parent)&&path.basename(actual).startsWith('shiyu-offline-'),'cleanup stays inside the owned temporary fixture');
    fs.rmSync(actual,{recursive:true,force:true});
  }
  console.log('PASS: complete offline package, manifest/icons, deterministic fingerprints, cached reads without network, private/cross-origin exclusion, failed updates, explicit activation and scoped cache cleanup.');
})().catch(error=>{console.error(error.stack);process.exitCode=1;});

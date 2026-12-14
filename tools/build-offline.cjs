const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const assets=[
  './','./index.html','./styles.css','./journey.css','./world.css','./offline.css',
  './poems.js','./world-data.js','./art.js','./logic.js','./progress-store.js',
  './router.js','./world.js','./trails.js','./trails.css','./nursery.js','./nursery.css','./offline.js','./app.js','./favicon.svg','./app-icon.svg',
  './manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png',
  './mobile-preview.html','./mobile-preview.css','./mobile-preview.js',
  './paper.js','./paper.css',
  './speech.js','./speech.css',
  './companions.js','./companions.css',
  './lexicon.js','./lexicon.css','./word-pictures.js',
  './studio.js','./studio.css',
  './rhythm.js','./rhythm.css',
  './pronunciation.js','./pronunciation.css',
  './anthology-data.js','./classics-data.js','./appreciation.js','./appreciation.css',
  './anthology.js','./anthology.css',
  './book.js','./book.css',
];
function buildOffline(root=path.join(__dirname,'..')){
  const folder=path.join(root,'public');
  const version=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version;
  const template=fs.readFileSync(path.join(root,'tools/sw-template.js'),'utf8');
  const hash=crypto.createHash('sha256').update(version).update(template)
    .update(fs.readFileSync(path.join(root,'server.cjs')))
    .update(fs.readFileSync(path.join(root,'tools/build-offline.cjs')));
  const files=assets.map(asset=>{
    const bytes=fs.readFileSync(path.join(folder,asset==='./'?'index.html':asset));
    hash.update(asset).update(bytes);
    return{path:asset,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
  });
  const fingerprint=hash.digest('hex').slice(0,16);
  const build={version,fingerprint,assets};
  const code='// Generated from tools/sw-template.js and the static asset contents.\n'+template.replace('__SHIYU_BUILD__',JSON.stringify(build));
  for(const [name,content]of [['sw.js',code],['offline-package.json',JSON.stringify({...build,files},null,2)+'\n']]){
    const file=path.join(folder,name);
    if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==content)fs.writeFileSync(file,content,'utf8');
  }
  return{...build,bytes:files.reduce((n,file)=>n+file.bytes,0)};
}
if(require.main===module){try{const result=buildOffline();console.log(`Offline package ${result.version}/${result.fingerprint}: ${result.assets.length} resources, ${Math.ceil(result.bytes/1024)} KB`);}catch(error){console.error(error.message);process.exitCode=1;}}
module.exports={buildOffline,assets};

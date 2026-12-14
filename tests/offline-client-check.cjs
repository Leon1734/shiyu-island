const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {MessageChannel}=require('node:worker_threads');
const code=fs.readFileSync(path.join(__dirname,'../public/offline.js'),'utf8');

function eventTarget(){const handlers=new Map();return{addEventListener(type,callback){if(!handlers.has(type))handlers.set(type,[]);handlers.get(type).push(callback);},emit(type,event={}){for(const callback of handlers.get(type)||[])callback(event);}};}
function client({protocol='http:',existing=true,complete=true}={}){
  const browser=eventTarget(),sw=eventTarget(),installing=eventTarget();
  const control={online:true,complete,registers:0,reloads:0,installCalls:0,activation:false,fetches:0,messages:[]};
  const active={postMessage({type},ports){control.messages.push(type);if(type==='PREPARE')control.complete=true;ports[0].postMessage({ok:true,complete:control.complete,count:control.complete?23:22,total:23,version:'0.4.1'});ports[0].close();}};
  const registration={...eventTarget(),active,waiting:null,installing:null,async update(){}};
  sw.controller=existing?active:null;sw.ready=Promise.resolve(registration);
  sw.register=async()=>{control.registers++;return registration;};
  const navigator={};
  Object.defineProperty(navigator,'serviceWorker',{get(){if(protocol==='file:')throw new Error('opaque-origin');return sw;}});
  const window={...browser,isSecureContext:true,matchMedia:()=>({matches:false})};
  const context={window,navigator,location:{protocol,href:'http://localhost:4174/',reload(){control.reloads++;}},document:{...eventTarget(),hidden:false,querySelectorAll(){return[];}},URL,Promise,Set,MessageChannel,AbortController,setTimeout,clearTimeout,fetch:async()=>{control.fetches++;if(!control.online)throw new Error('offline');return{ok:true};}};
  Object.defineProperty(context,'localStorage',{get(){throw new Error('Offline client must not access learning records');}});
  vm.runInNewContext(code,context);
  return{api:window.OfflineApp,control,window,sw,registration,installing};
}
async function until(predicate){const deadline=Date.now()+1500;while(!predicate()){if(Date.now()>deadline)throw new Error('Client state timeout');await new Promise(resolve=>setImmediate(resolve));}}
(async()=>{
  const normal=client();await until(()=>!normal.api.state.busy);
  assert(normal.api.state.ready);assert.equal(normal.api.presentation().kind,'ready');assert.equal(normal.control.reloads,0);
  assert.equal(normal.api.state.version,'0.4.1');
  const readyDiag=normal.api.diagnostics();
  assert.deepEqual(
    {statusKind:readyDiag.statusKind,supported:readyDiag.supported,ready:readyDiag.ready,connection:readyDiag.connection,count:readyDiag.count,total:readyDiag.total,missing:readyDiag.missing,version:readyDiag.version,hasUpdate:readyDiag.hasUpdate,refreshNeeded:readyDiag.refreshNeeded},
    {statusKind:'ready',supported:true,ready:true,connection:'online',count:23,total:23,missing:0,version:'0.4.1',hasUpdate:false,refreshNeeded:false}
  );
  assert(Array.isArray(readyDiag.steps)&&readyDiag.steps.length>0&&readyDiag.steps.some(step=>step.includes('离线重访')));
  const detailsHtml=normal.api.details();
  assert(detailsHtml.includes('class="offline-diag"')&&detailsHtml.includes('class="offline-diag-steps"')&&detailsHtml.includes('data-action="offline-repair"'));

  normal.control.online=false;await normal.api.check();assert.equal(normal.api.presentation().kind,'offline');assert(normal.api.state.ready);
  const offlineDiag=normal.api.diagnostics();
  assert.deepEqual(
    {statusKind:offlineDiag.statusKind,supported:offlineDiag.supported,ready:offlineDiag.ready,connection:offlineDiag.connection,count:offlineDiag.count,total:offlineDiag.total,missing:offlineDiag.missing,version:offlineDiag.version,hasUpdate:offlineDiag.hasUpdate,refreshNeeded:offlineDiag.refreshNeeded},
    {statusKind:'offline',supported:true,ready:true,connection:'offline',count:23,total:23,missing:0,version:'0.4.1',hasUpdate:false,refreshNeeded:false}
  );
  assert(Array.isArray(offlineDiag.steps)&&offlineDiag.steps.length>0&&offlineDiag.steps.some(step=>step.includes('离线阅读')));
  const offlineReadyRepair=await normal.api.repair();
  assert.equal(offlineReadyRepair,true,'offline repair on ready cache preserves ready state');
  assert.equal(normal.api.state.ready,true);
  assert.equal(normal.control.reloads,0,'offline repair never reloads');

  normal.control.online=true;await normal.api.check();assert.equal(normal.api.presentation().kind,'ready');
  normal.registration.installing=normal.installing;normal.registration.emit('updatefound');
  normal.registration.waiting={postMessage({type}){assert.equal(type,'SKIP_WAITING');normal.control.activation=true;}};
  normal.installing.state='installed';normal.installing.emit('statechange');
  assert.equal(normal.api.presentation().kind,'update');assert.equal(normal.control.reloads,0,'downloaded updates never force reload');
  const updateDiag=normal.api.diagnostics();
  assert.deepEqual(
    {statusKind:updateDiag.statusKind,supported:updateDiag.supported,ready:updateDiag.ready,connection:updateDiag.connection,count:updateDiag.count,total:updateDiag.total,missing:updateDiag.missing,version:updateDiag.version,hasUpdate:updateDiag.hasUpdate,refreshNeeded:updateDiag.refreshNeeded},
    {statusKind:'update',supported:true,ready:true,connection:'online',count:23,total:23,missing:0,version:'0.4.1',hasUpdate:true,refreshNeeded:false}
  );
  assert(Array.isArray(updateDiag.steps)&&updateDiag.steps.length>0&&updateDiag.steps.some(step=>step.includes('重新打开，使用新版')));
  normal.api.update();assert(normal.control.activation);normal.sw.emit('controllerchange');assert.equal(normal.control.reloads,1,'explicit update may reload');
  const peer=client();await until(()=>!peer.api.state.busy);peer.sw.emit('controllerchange');
  assert(peer.api.state.refreshNeeded);assert.equal(peer.control.reloads,0,'another tab cannot force this tab to reload');
  const peerDiag=peer.api.diagnostics();
  assert.equal(peerDiag.statusKind,'update');assert.equal(peerDiag.refreshNeeded,true);assert(peerDiag.steps.length>0);
  peer.api.update();assert.equal(peer.control.reloads,1);

  const repair=client({complete:false});await until(()=>!repair.api.state.busy);assert.equal(repair.api.state.ready,false);
  const errorDiag=repair.api.diagnostics();
  assert.deepEqual(
    {statusKind:errorDiag.statusKind,supported:errorDiag.supported,ready:errorDiag.ready,connection:errorDiag.connection,count:errorDiag.count,total:errorDiag.total,missing:errorDiag.missing,version:errorDiag.version,hasUpdate:errorDiag.hasUpdate,refreshNeeded:errorDiag.refreshNeeded},
    {statusKind:'error',supported:true,ready:false,connection:'online',count:22,total:23,missing:1,version:'0.4.1',hasUpdate:false,refreshNeeded:false}
  );
  assert(Array.isArray(errorDiag.steps)&&errorDiag.steps.length>0&&errorDiag.steps.some(step=>step.includes('重新准备离线资源')));
  const repaired=await repair.api.repair();
  assert.equal(repaired,true);assert(repair.api.state.ready);assert(repair.control.messages.includes('PREPARE'));
  assert.equal(repair.api.diagnostics().missing,0);assert.equal(repair.control.reloads,0);

  const offlineIncomplete=client({complete:false});await until(()=>!offlineIncomplete.api.state.busy);
  offlineIncomplete.control.online=false;
  const offlineRepairResult=await offlineIncomplete.api.repair();
  assert.equal(offlineRepairResult,false,'offline repair on incomplete cache returns false');
  assert.equal(offlineIncomplete.api.state.ready,false);
  assert.equal(offlineIncomplete.control.reloads,0);
  assert(offlineIncomplete.api.state.error&&offlineIncomplete.api.state.error.includes('本地服务'));

  const file=client({protocol:'file:'});assert.equal(file.api.state.supported,false);assert.equal(file.api.presentation().kind,'local');assert.equal(file.control.registers,0);file.window.emit('online');file.window.emit('focus');assert.equal(file.control.fetches,0,'file-mode fallback does not probe a network server');
  const localDiag=file.api.diagnostics();
  assert.deepEqual(
    {statusKind:localDiag.statusKind,supported:localDiag.supported,ready:localDiag.ready,connection:localDiag.connection,count:localDiag.count,total:localDiag.total,missing:localDiag.missing,version:localDiag.version,hasUpdate:localDiag.hasUpdate,refreshNeeded:localDiag.refreshNeeded},
    {statusKind:'local',supported:false,ready:false,connection:'checking',count:0,total:0,missing:0,version:'',hasUpdate:false,refreshNeeded:false}
  );
  assert(Array.isArray(localDiag.steps)&&localDiag.steps.length>0&&localDiag.steps.some(step=>step.includes('http://localhost')));
  let prevented=false;normal.window.emit('beforeinstallprompt',{preventDefault(){prevented=true;},async prompt(){normal.control.installCalls++;},userChoice:Promise.resolve({outcome:'dismissed'})});
  assert(prevented&&normal.api.state.installable);await normal.api.install();assert.equal(normal.control.installCalls,1);assert.equal(normal.api.state.installable,false);
  console.log('PASS: truthful offline state, diagnostics, recovery, no automatic reload, cross-tab update prompt, cache repair, file-mode fallback, user-triggered install and no learning-data writes.');
})().catch(error=>{console.error(error.stack);process.exitCode=1;});

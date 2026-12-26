const assert=require('node:assert/strict'),S=require('../public/speech.js');
const remote={lang:'zh-CN',name:'remote',localService:false},local={lang:'zh-CN',name:'local',localService:true};
function fixture(voices=[local]){
 const listeners=new Set(),timers=new Set(),spoken=[],events=[];
 const synth={getVoices:()=>voices,speak:u=>spoken.push(u),cancel(){this.cancelled=(this.cancelled||0)+1;},addEventListener(type,fn){listeners.add(fn);},removeEventListener(type,fn){listeners.delete(fn);}};
 function Utterance(text){this.text=text;}
 const reader=S.create({synth,Utterance,onChange:e=>events.push(e),setTimer:fn=>{timers.add(fn);return fn;},clearTimer:fn=>timers.delete(fn)});
 return{reader,synth,spoken,events,listeners,timers,voicesChanged(next){voices=next;for(const fn of [...listeners])fn();},expire(){for(const fn of [...timers])fn();}};
}
(async()=>{
 assert.equal(S.selectVoice([remote,{lang:'en-US'},local]),local,'prefer local Mandarin');
 assert.equal(S.selectVoice([{lang:'zh-HK',localService:true},remote]),remote,'Mandarin remains preferred');
 assert.equal(S.selectVoice([{lang:'en-US'}]),null);
 const a=fixture();await a.reader.play('白日依山尽，',{key:'line:0',slow:false});
 assert.equal(a.reader.status.phase,'preparing','queued speech is not yet claimed as playing');
 const first=a.spoken[0];assert.equal(first.text,'白日依山尽，');assert.equal(first.rate,.92);assert.equal(first.voice,local);
 first.onstart();assert.equal(a.reader.status.phase,'playing');assert.equal(a.reader.status.key,'line:0');
 await a.reader.play('黄河入海流。',{key:'line:1'});assert.equal(a.spoken[1].rate,.72);
 first.onerror();first.onend();assert.equal(a.reader.status.key,'line:1','late callbacks cannot clear current line');
 a.spoken[1].onstart();a.reader.stop();a.spoken[1].onstart();a.spoken[1].onend();assert.equal(a.reader.status.phase,'idle');
 const delayed=fixture([]),waiting=delayed.reader.play('鹅，鹅，鹅，',{key:'line:0'});
 assert.equal(delayed.listeners.size,1);assert.equal(delayed.timers.size,1);
 delayed.reader.stop();await waiting;assert.equal(delayed.spoken.length,0);assert.equal(delayed.listeners.size,0);assert.equal(delayed.timers.size,0);
 delayed.voicesChanged([local]);assert.equal(delayed.spoken.length,0,'stopped pending speech cannot restart later');
 const replaced=fixture([]),oldPending=replaced.reader.play('旧句',{key:'line:0'}),newPending=replaced.reader.play('新句',{key:'line:1'});replaced.voicesChanged([local]);await Promise.all([oldPending,newPending]);assert.equal(replaced.spoken.length,1);assert.equal(replaced.spoken[0].text,'新句');assert.equal(replaced.reader.status.key,'line:1');assert.equal(replaced.listeners.size,0);assert.equal(replaced.timers.size,0);
 const loaded=fixture([]),loading=loaded.reader.play('小荷才露尖尖角，');loaded.voicesChanged([local]);await loading;assert.equal(loaded.spoken.length,1);assert.equal(loaded.listeners.size,0);assert.equal(loaded.timers.size,0);
 loaded.spoken[0].onend();assert.equal(loaded.reader.status.completedKey,'poem');loaded.spoken[0].onerror();assert.equal(loaded.reader.status.phase,'idle');
 const timeout=fixture([]),expired=timeout.reader.play('诗');timeout.expire();await expired;assert.equal(timeout.reader.status.phase,'unavailable');assert.equal(timeout.reader.status.error,'no-chinese');assert.equal(timeout.timers.size,0);
 const foreign=fixture([{lang:'en-US'}]);await foreign.reader.play('月亮');assert.equal(foreign.spoken.length,0);assert.equal(foreign.reader.status.phase,'unavailable');
 const denied=fixture();denied.synth.getVoices=()=>{throw new Error('denied');};await denied.reader.play('一句诗');assert.equal(denied.reader.status.phase,'error');
 const broken=fixture();broken.synth.speak=()=>{throw new Error('audio blocked');};await broken.reader.play('一句诗');assert.equal(broken.reader.status.phase,'error');
 const unsupported=S.create();await unsupported.play('诗');assert.equal(unsupported.status.phase,'unavailable');unsupported.stop();assert.equal(unsupported.status.phase,'idle');
 const synchronous=fixture();await synchronous.reader.play('旧句');const old=synchronous.spoken[0];synchronous.synth.cancel=()=>old.onerror();await synchronous.reader.play('新句',{key:'new'});assert.equal(synchronous.reader.status.key,'new');

 // Native Android TTS bridge checks
 function nativeFixture(available=true){
  const calls=[],events=[],synthSpoken=[];let listener=null,stopped=0,shouldThrow=false,returnVal=true;
  const nativeBridge={
   isAvailable:()=>available,
   speak(text,opts){calls.push({text,...opts});if(shouldThrow)throw new Error('tts-fail');return returnVal;},
   stop(){stopped++;},
   onEvent(fn){listener=fn;},
  };
  const synth={getVoices:()=>[local],speak:u=>synthSpoken.push(u),cancel(){}};
  function Utterance(text){this.text=text;}
  const reader=S.create({synth,Utterance,nativeBridge,onChange:e=>events.push(e)});
  return{reader,calls,events,synthSpoken,get stopped(){return stopped;},emit:(ev,id)=>listener?.(ev,id),setFail(v){returnVal=v;},setThrow(v){shouldThrow=v;},setAvailable(v){available=v;}};
 }
 const nat=nativeFixture(true);
 await nat.reader.play('白日依山尽，',{key:'line:0',slow:true});
 assert.equal(nat.calls.length,1);assert.equal(nat.synthSpoken.length,0,'ready native bridge bypasses web speech');
 assert.equal(nat.calls[0].rate,0.72);assert.equal(nat.reader.status.phase,'preparing');
 nat.emit('start',nat.calls[0].id);assert.equal(nat.reader.status.phase,'playing');assert.equal(nat.reader.status.key,'line:0');
 nat.emit('done','stale-id');assert.equal(nat.reader.status.phase,'playing','stale utteranceId is ignored');
 nat.emit('done',nat.calls[0].id);assert.equal(nat.reader.status.phase,'idle');assert.equal(nat.reader.status.completedKey,'line:0');
 await nat.reader.play('黄河入海流。',{key:'line:1',slow:false});
 assert.equal(nat.calls[1].rate,0.92);
 const firstId=nat.calls[1].id;
 await nat.reader.play('欲穷千里目，',{key:'line:2',slow:true});
 nat.emit('error',firstId);assert.equal(nat.reader.status.phase,'preparing','old native error cannot overwrite new run');
 nat.emit('error',nat.calls[2].id);assert.equal(nat.reader.status.phase,'error');assert.equal(nat.reader.status.key,'line:2');
 const beforeStop=nat.stopped;nat.reader.stop();assert(nat.stopped>beforeStop,'stop invokes native stop');assert.equal(nat.reader.status.phase,'idle');
 nat.setFail(false);await nat.reader.play('失败句',{key:'fail:1'});assert.equal(nat.reader.status.phase,'error');
 nat.setFail(true);nat.setThrow(true);await nat.reader.play('异常句',{key:'fail:2'});assert.equal(nat.reader.status.phase,'error');
 nat.setThrow(false);nat.setAvailable(false);await nat.reader.play('回退句',{key:'fb:1'});
 assert.equal(nat.synthSpoken.length,1,'unavailable native bridge falls back to Web Speech');assert.equal(nat.synthSpoken[0].text,'回退句');

 // v0.27.0: 4-speed rate presets & resolveRate
 assert.equal(S.rates.length,4,'4 speech rate presets');
 assert.deepEqual(S.rates.map(r=>r.id),['gentle','slow','normal','brisk']);
 assert.deepEqual(S.rates.map(r=>r.rate),[0.68,0.80,0.95,1.08]);
 assert.equal(S.isRateId('gentle'),true);
 assert.equal(S.isRateId('brisk'),true);
 assert.equal(S.isRateId('invalid'),false);
 assert.equal(S.resolveRate({rateId:'gentle'}),0.68);
 assert.equal(S.resolveRate({rateId:'slow'}),0.80);
 assert.equal(S.resolveRate({rateId:'normal'}),0.95);
 assert.equal(S.resolveRate({rateId:'brisk'}),1.08);
 assert.equal(S.resolveRate({rate:0.2}),0.5,'numeric rate clamps low');
 assert.equal(S.resolveRate({rate:2.5}),1.5,'numeric rate clamps high');
 assert.equal(S.resolveRate({slow:true}),0.72,'legacy slow=true compatibility');
 assert.equal(S.resolveRate({slow:false}),0.92,'legacy slow=false compatibility');
 const rnat=nativeFixture(true);
 await rnat.reader.play('春眠不觉晓，',{key:'line:0',rateId:'gentle'});
 assert.equal(rnat.calls[0].rate,0.68);
 await rnat.reader.play('处处闻啼鸟。',{key:'line:1',rateId:'brisk'});
 assert.equal(rnat.calls[1].rate,1.08);

 console.log('PASS: line speech, truthful start state, local Mandarin preference, 4-speed presets, replacement/cancel, delayed voices, timer/listener cleanup, late events, unsupported voices, audio errors and Android native TTS bridge.');
})().catch(error=>{console.error(error);process.exitCode=1;});

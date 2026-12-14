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
 console.log('PASS: line speech, truthful start state, local Mandarin preference, replacement/cancel, delayed voices, timer/listener cleanup, late events, unsupported voices and audio errors.');
})().catch(error=>{console.error(error);process.exitCode=1;});

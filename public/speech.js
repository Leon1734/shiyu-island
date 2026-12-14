(function(root){
 'use strict';
 function selectVoice(voices){
  const chinese=voices.filter(v=>/^zh(?:[-_]|$)/i.test(v.lang||'')),mandarin=v=>/^zh[-_](CN|Hans)/i.test(v.lang||'');
  return chinese.find(v=>mandarin(v)&&v.localService)||chinese.find(mandarin)||chinese.find(v=>v.localService)||chinese[0]||null;
 }
 function create({synth,Utterance,onChange=()=>{},timeout=900,setTimer=setTimeout,clearTimer=clearTimeout}={}){
  let run=0,pending=null,status={phase:'idle',key:null,error:null};
  function emit(phase,key=null,error=null,completedKey=null){status={phase,key,error,completedKey};onChange({...status});}
  function stop(){
   run++;
   if(pending)pending();
   try{synth?.cancel?.();}catch{}
   emit('idle');
  }
  async function play(text,{key='poem',slow=true}={}){
   stop();const token=run;
   if(!synth||typeof synth.speak!=='function'||typeof Utterance!=='function'){emit('unavailable',key,'unsupported');return;}
   if(typeof text!=='string'||!text.trim())return;
   emit('preparing',key);
   try{
    if(!Array.from(synth.getVoices()||[]).length)await new Promise(resolve=>{
     let finished=false,timer;
     const finish=()=>{
      if(finished)return;finished=true;clearTimer(timer);
      try{synth.removeEventListener?.('voiceschanged',ready);}catch{}
      if(pending===finish)pending=null;
      resolve();
     };
     const ready=()=>{try{if(Array.from(synth.getVoices()||[]).length)finish();}catch{finish();}};
     pending=finish;
     timer=setTimer(finish,timeout);
     synth.addEventListener?.('voiceschanged',ready);ready();
    });
    if(token!==run)return;
    const voice=selectVoice(Array.from(synth.getVoices()||[]));
    if(!voice){emit('unavailable',key,'no-chinese');return;}
    const utterance=new Utterance(text);
    utterance.voice=voice;utterance.lang='zh-CN';utterance.rate=slow?0.72:0.92;
    utterance.onstart=()=>{if(token===run)emit('playing',key);};
    utterance.onend=()=>{if(token===run){run++;emit('idle',null,null,key);}};
    utterance.onerror=()=>{if(token===run){run++;emit('error',key,'playback');}};
    synth.speak(utterance);
   }catch{if(pending)pending();if(token===run){run++;emit('error',key,'playback');}}
  }
  return{play,stop,get status(){return{...status};}};
 }
 const api={create,selectVoice};
 if(typeof module==='object')module.exports=api;else root.PoetrySpeech=api;
})(typeof window==='object'?window:globalThis);

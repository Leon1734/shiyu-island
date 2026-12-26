(function(root){
 'use strict';
 const rates=[
  {id:'gentle',label:'轻柔慢读（0.68×）',shortLabel:'轻柔 0.68×',rate:0.68,note:'适合 2–5 岁逐字跟听'},
  {id:'slow',label:'舒缓陪读（0.80×）',shortLabel:'舒缓 0.80×',rate:0.80,note:'推荐：贴合手机中文语音节奏'},
  {id:'normal',label:'自然常速（0.95×）',shortLabel:'常速 0.95×',rate:0.95,note:'适合自主听读全篇'},
  {id:'brisk',label:'轻快流利（1.08×）',shortLabel:'轻快 1.08×',rate:1.08,note:'适合熟读回听'},
 ];
 const isRateId=id=>typeof id==='string'&&rates.some(item=>item.id===id);
 function resolveRate({rate,rateId,slow}={}){
  if(typeof rate==='number'&&Number.isFinite(rate))return Math.max(0.5,Math.min(1.5,rate));
  const preset=typeof rateId==='string'?rates.find(item=>item.id===rateId):null;
  if(preset)return preset.rate;
  return slow===false?0.92:0.72;
 }
 function selectVoice(voices){
  const chinese=voices.filter(v=>/^zh(?:[-_]|$)/i.test(v.lang||'')),mandarin=v=>/^zh[-_](CN|Hans)/i.test(v.lang||'');
  return chinese.find(v=>mandarin(v)&&v.localService)||chinese.find(mandarin)||chinese.find(v=>v.localService)||chinese[0]||null;
 }
 function create({synth,Utterance,nativeBridge,onChange=()=>{},timeout=900,setTimer=setTimeout,clearTimer=clearTimeout}={}){
  let run=0,pending=null,activeNativeId=null,activeNativeKey=null,status={phase:'idle',key:null,error:null};
  function emit(phase,key=null,error=null,completedKey=null){status={phase,key,error,completedKey};onChange({...status});}
  if(nativeBridge&&typeof nativeBridge.onEvent==='function'){
   nativeBridge.onEvent((event,id)=>{
    if(!id||id!==activeNativeId)return;
    if(event==='start')emit('playing',activeNativeKey);
    else if(event==='done'){const doneKey=activeNativeKey;activeNativeId=null;activeNativeKey=null;run++;emit('idle',null,null,doneKey);}
    else if(event==='error'){const errKey=activeNativeKey;activeNativeId=null;activeNativeKey=null;run++;emit('error',errKey,'playback');}
   });
  }
  function stop(){
   run++;
   activeNativeId=null;
   activeNativeKey=null;
   if(pending)pending();
   try{nativeBridge?.stop?.();}catch{}
   try{synth?.cancel?.();}catch{}
   emit('idle');
  }
  async function play(text,{key='poem',slow=true,rate,rateId}={}){
   stop();const token=run;
   const speechRate=resolveRate({rate,rateId,slow});
   const useNative=Boolean(nativeBridge&&typeof nativeBridge.speak==='function'&&(!nativeBridge.isAvailable||nativeBridge.isAvailable()));
   if(useNative){
    if(typeof text!=='string'||!text.trim())return;
    emit('preparing',key);
    const id='shiyu-'+token;
    activeNativeId=id;
    activeNativeKey=key;
    try{
     const ok=nativeBridge.speak(text,{rate:speechRate,id});
     if(ok===false&&token===run){activeNativeId=null;activeNativeKey=null;run++;emit('error',key,'playback');}
    }catch{
     if(token===run){activeNativeId=null;activeNativeKey=null;run++;emit('error',key,'playback');}
    }
    return;
   }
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
    utterance.voice=voice;utterance.lang='zh-CN';utterance.rate=speechRate;
    utterance.onstart=()=>{if(token===run)emit('playing',key);};
    utterance.onend=()=>{if(token===run){run++;emit('idle',null,null,key);}};
    utterance.onerror=()=>{if(token===run){run++;emit('error',key,'playback');}};
    synth.speak(utterance);
   }catch{if(pending)pending();if(token===run){run++;emit('error',key,'playback');}}
  }
  return{play,stop,get status(){return{...status};}};
 }
 const api={create,selectVoice,rates,isRateId,resolveRate};
 if(typeof module==='object')module.exports=api;else root.PoetrySpeech=api;
})(typeof window==='object'?window:globalThis);

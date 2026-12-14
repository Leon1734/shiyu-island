(() => {
  'use strict';
  const listeners=new Set();
  let serviceWorker=null;
  try{if(/^https?:$/.test(location.protocol))serviceWorker=navigator.serviceWorker||null;}catch{}
  const state={supported:!!serviceWorker&&!!window.isSecureContext,ready:false,connection:'checking',busy:false,updateWaiting:false,refreshNeeded:false,installable:false,installed:!!window.matchMedia?.('(display-mode: standalone)').matches,count:0,total:0,version:'',error:''};
  let registration=null,installPrompt=null,probePromise=null,applyingUpdate=false,hadController=!!serviceWorker?.controller,lastProbe=0;
  const snapshot=()=>({...state});
  const emit=()=>{paint();for(const listener of listeners)listener(snapshot());};

  function presentation(){
    if(!state.supported)return{kind:'local',label:'本地阅读',detail:'使用本地网址打开诗屿，可准备离线阅读资源。'};
    if(state.updateWaiting||state.refreshNeeded)return{kind:'update',label:'有新版本',detail:'新版资源已准备好，重新打开当前页即可使用。已记录的学习步骤和拼图会保留。'};
    if(state.ready&&state.connection==='offline')return{kind:'offline',label:'离线阅读中',detail:'本地服务暂时不可用，已保存的诗文、探索与练习仍可使用。系统朗读可能需要联网。'};
    if(state.ready)return{kind:'ready',label:'离线已就绪',detail:'诗文、诗人、意象与练习资源已完整保存，可以在此浏览器离线重访。'};
    if(state.error)return{kind:'error',label:'离线待准备',detail:state.error};
    return{kind:'preparing',label:'准备离线中',detail:'正在完整保存应用资源。完成前，请让本地服务继续运行。'};
  }

  function diagnostics(){
    const info=presentation();
    let steps;
    if(!state.supported){
      steps=['请通过本地服务网址（如 http://localhost）打开诗屿，以启用离线缓存。','直接打开本地 HTML 文件仍可正常读诗，但浏览器不会提供离线缓存。'];
    }else if(state.error||(!state.ready&&!state.busy)){
      steps=['请保持本地诗屿服务运行，并点击下方“重新准备离线资源”。','若浏览器清理了缓存或空间不足，请先导出学习足迹再重试。'];
    }else if(state.updateWaiting||state.refreshNeeded){
      steps=['新版已就绪，点击“重新打开，使用新版”即可切换。','切换新版不会清空浏览器中已记录的学习足迹。'];
    }else if(state.ready&&state.connection==='offline'){
      steps=['当前正处于离线阅读，已保存的诗文与练习均可继续使用。','想检查新版或修复缓存，请重新启动本地诗屿服务。','中文朗读仍依赖设备与系统语音支持。'];
    }else if(state.ready){
      steps=['离线资源完整，可在当前浏览器离线重访诗屿。','更换浏览器、端口或清理站点数据前，请提前导出足迹备份。'];
    }else{
      steps=['正在准备离线资源，请保持本地诗屿服务继续运行。','准备期间仍可浏览诗文，完成后会自动更新就绪状态。'];
    }
    return{statusKind:info.kind,supported:state.supported,ready:state.ready,connection:state.connection,count:state.count,total:state.total,missing:Math.max(0,state.total-state.count),version:state.version,hasUpdate:state.updateWaiting,refreshNeeded:state.refreshNeeded,installable:state.installable,installed:state.installed,steps};
  }

  function paint(){
    const info=presentation(),diag=diagnostics();
    document.querySelectorAll('.offline-indicator').forEach(button=>{
      button.dataset.state=info.kind;button.setAttribute('aria-label',info.label+'，打开离线设置');button.title=info.detail;
      button.innerHTML='<i aria-hidden="true"></i><span>'+info.label+'</span>';
    });
    document.querySelectorAll('.offline-status-text').forEach(node=>{node.textContent=info.detail;});
    document.querySelectorAll('.offline-resource-count').forEach(node=>{node.textContent=state.ready?`${state.version?'离线资源 v'+state.version+' · ':''}已核对 ${state.count} / ${state.total} 项应用资源。`:'完成后会在这里显示资源核对结果。';});
    document.querySelectorAll('[data-action="offline-check"]').forEach(button=>{button.disabled=state.busy||!state.supported;button.textContent=!state.supported?'请通过本地网址打开':state.busy?'正在检查…':state.ready?'检查连接与更新':'准备离线资源';});
    document.querySelectorAll('[data-action="offline-update"]').forEach(button=>{button.hidden=!(state.updateWaiting||state.refreshNeeded);});
    document.querySelectorAll('[data-action="offline-install"]').forEach(button=>{button.hidden=!state.installable||state.installed;});
    document.querySelectorAll('.offline-install-help').forEach(node=>{node.textContent=state.installed?'已在独立应用窗口中使用。':state.installable?'当前浏览器已提供安装入口，可将诗屿添加到桌面。':'可使用兼容浏览器菜单中的“安装应用”或“添加到桌面”，以浏览器实际支持为准。';});
    document.querySelectorAll('.offline-notice').forEach(node=>{node.hidden=!(state.ready&&state.connection==='offline');});
    const connText=!diag.supported?'未启用（本地文件）':diag.connection==='online'?'在线（本地服务正常）':diag.connection==='offline'?'离线（未连接本地服务）':'正在检测…';
    const cacheText=!diag.supported?'未启用':diag.total>0?(diag.missing>0?`${diag.count} / ${diag.total} 项（缺 ${diag.missing} 项）`:`${diag.count} / ${diag.total} 项（完整）`):'待核对';
    const verText=diag.version?`v${diag.version}${diag.hasUpdate||diag.refreshNeeded?'（有新版待切换）':''}`:(diag.hasUpdate||diag.refreshNeeded?'有新版待切换':'未就绪');
    document.querySelectorAll('.offline-diag-conn').forEach(node=>{node.textContent=connText;});
    document.querySelectorAll('.offline-diag-cache').forEach(node=>{node.textContent=cacheText;});
    document.querySelectorAll('.offline-diag-ver').forEach(node=>{node.textContent=verText;});
    document.querySelectorAll('.offline-diag-steps').forEach(list=>{
      const items=diag.steps.map(step=>{const li=document.createElement('li');li.textContent=step;return li;});
      if(list.replaceChildren)list.replaceChildren(...items);
      else{list.textContent='';for(const li of items)list.appendChild(li);}
    });
    document.querySelectorAll('[data-action="offline-repair"]').forEach(button=>{button.disabled=state.busy||!state.supported;button.textContent=state.busy?'正在准备…':'重新准备离线资源';});
  }

  function details(){
    return `<section class="offline-settings" aria-labelledby="offline-title"><h3 id="offline-title">把诗意带到离线时光</h3><p class="offline-status-text" role="status"></p><small class="offline-resource-count"></small><div class="offline-buttons"><button class="btn secondary" data-action="offline-check">准备离线资源</button><button class="btn primary" data-action="offline-update" hidden>重新打开，使用新版</button><button class="btn secondary" data-action="offline-install" hidden>添加诗屿到桌面</button></div><p class="offline-install-help"></p><p class="offline-boundary">应用缓存与学习足迹分开保存。更新应用不清空足迹；浏览器清理站点数据仍可能移除本地记录，请定期导出。中文朗读由设备提供，部分声音需要联网。</p><details class="offline-diag"><summary>离线诊断与恢复指引</summary><dl class="offline-diag-grid"><div><dt>连接状态</dt><dd class="offline-diag-conn"></dd></div><div><dt>缓存资源</dt><dd class="offline-diag-cache"></dd></div><div><dt>离线版本</dt><dd class="offline-diag-ver"></dd></div></dl><ol class="offline-diag-steps"></ol><div class="offline-diag-actions"><button class="btn secondary" data-action="offline-repair">重新准备离线资源</button></div></details></section>`;
  }

  function message(worker,type){
    return new Promise((resolve,reject)=>{
      if(!worker){reject(new Error('worker-not-ready'));return;}
      const channel=new MessageChannel();
      const timer=setTimeout(()=>{channel.port1.close();reject(new Error('worker-timeout'));},4000);
      channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data);};
      try{worker.postMessage({type},[channel.port2]);}catch(error){clearTimeout(timer);channel.port1.close();reject(error);}
    });
  }

  async function inspect(type='STATUS'){
    const worker=registration?.active||serviceWorker?.controller;
    if(!worker)return false;
    try{
      const reply=await message(worker,type);
      state.ready=reply?.ok===true&&reply.complete===true;
      state.count=Number.isInteger(reply?.count)?reply.count:0;
      state.total=Number.isInteger(reply?.total)?reply.total:0;
      state.version=/^\d+\.\d+\.\d+$/.test(reply?.version||'')?reply.version:'';
      state.error=state.ready?'':'离线资源尚未完整保存。让本地服务保持运行，再试一次。';
      emit();return state.ready;
    }catch{state.ready=false;state.error='暂时无法核对离线资源，请让本地服务保持运行后再试。';emit();return false;}
  }

  async function probe(){
    if(probePromise)return probePromise;
    lastProbe=Date.now();
    probePromise=(async()=>{
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),2500);
      try{const response=await fetch(new URL('./',location.href),{method:'HEAD',cache:'no-store',signal:controller.signal});state.connection=response.ok?'online':'offline';}
      catch{state.connection='offline';}
      finally{clearTimeout(timer);probePromise=null;emit();}
      return state.connection==='online';
    })();
    return probePromise;
  }

  function watchUpdates(){
    const check=()=>{state.updateWaiting=!!registration?.waiting;emit();};
    check();
    const follow=worker=>{
      worker?.addEventListener('statechange',()=>{
        if(worker.state==='installed')check();
        if(worker.state==='redundant'&&!registration.active){state.error='离线资源准备没有完成，请保持本地服务运行后重试。';emit();}
      });
    };
    follow(registration.installing);
    registration.addEventListener('updatefound',()=>follow(registration.installing));
  }

  async function start(){
    if(!state.supported){emit();return;}
    state.busy=true;state.error='';emit();
    try{
      registration=await serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
      watchUpdates();
      let timer;
      try{await Promise.race([serviceWorker.ready,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('install-timeout')),12000);})]);}finally{clearTimeout(timer);}
      await inspect();await probe();
    }catch{state.error='离线资源暂时没有准备成功。请通过本地网址打开，并让服务保持运行后重试。';}
    finally{state.busy=false;emit();}
  }

  async function check(){
    if(state.busy)return;
    if(!registration)return start();
    state.busy=true;state.error='';emit();
    try{
      const online=await probe();
      if(online){await registration.update();state.updateWaiting=!!registration.waiting;}
      const complete=await inspect();
      if(!complete&&online&&!registration.waiting)await inspect('PREPARE');
    }catch{state.error=state.ready?'':'暂时无法准备离线资源，请稍后再试。';}
    finally{state.busy=false;emit();}
  }

  async function repair(){
    if(state.busy||!state.supported)return state.ready;
    if(!registration)return start();
    state.busy=true;state.error='';emit();
    try{
      const online=await probe();
      if(!online){
        // Keep existing state.ready intact when server probe fails offline.
        state.error=state.ready?'':'当前连接不到本地服务，请先启动诗屿服务再重新准备离线资源。';
      }else{
        await inspect('PREPARE');
        await registration.update();
        state.updateWaiting=!!registration.waiting;
      }
    }catch{state.error=state.ready?'':'暂时无法重新准备离线资源，请保持本地服务运行后再试。';}
    finally{state.busy=false;emit();}
    return state.ready;
  }

  function update(){
    if(registration?.waiting){applyingUpdate=true;try{registration.waiting.postMessage({type:'SKIP_WAITING'});}catch{applyingUpdate=false;state.error='新版暂时无法启用，请重新检查。';emit();}}
    else if(state.refreshNeeded)location.reload();
  }

  async function install(){
    if(!installPrompt)return;
    const prompt=installPrompt;installPrompt=null;state.installable=false;emit();
    try{await prompt.prompt();await prompt.userChoice;}catch{}
  }

  serviceWorker?.addEventListener('controllerchange',()=>{
    if(applyingUpdate){location.reload();return;}
    if(hadController)state.refreshNeeded=true;
    hadController=true;state.updateWaiting=!!registration?.waiting;
    inspect();
  });
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;state.installable=true;emit();});
  window.addEventListener('appinstalled',()=>{installPrompt=null;state.installed=true;state.installable=false;emit();});
  const checkOnReturn=()=>{if(state.supported&&Date.now()-lastProbe>10000)probe();};
  window.addEventListener('online',()=>{if(state.supported)probe();});
  window.addEventListener('offline',()=>{if(state.supported){state.connection='offline';emit();}});
  window.addEventListener('focus',checkOnReturn);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkOnReturn();});
  window.OfflineApp={get state(){return snapshot();},presentation,diagnostics,details,paint,check,repair,update,install,subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);}};
  start();
})();

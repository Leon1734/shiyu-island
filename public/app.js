(() => {
 'use strict';
 const RELEASE='0.27.0';
 const L=window.PoetryLogic, poems=window.POEMS, $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const today=()=>L.localDay();
 let browserStorage;try{browserStorage=localStorage;}catch{browserStorage=null;}
 const store=window.ProgressStore.create(browserStorage,poems),KEY=store.key;
 const Router=window.PoetryRouter,world=window.POETRY_WORLD,Trails=window.PoetryTrails;
 const routeContext={poems,authors:world.authors,images:world.images,themes:[...new Set(poems.flatMap(p=>p.themes))],trails:Trails.trails};
 let state=store.read(),storageOK=!store.issue;
 let selectedTrail=Trails.recommend(state.age).id;
 const Nursery=window.PoetryNursery;
 const Companions=window.PoetryCompanions;
 const Words=window.PoetryLexicon;
 const Studio=window.PoetryStudio;
 routeContext.studios=Studio.scenes;
 const Anthology=window.PoetryAnthology,anthologyBase=window.POETRY_ANTHOLOGY||[],classicsItems=window.POETRY_CLASSICS||[],anthologyItems=[...anthologyBase,...classicsItems];
 const Book=window.PoetryBook;
 const Appreciation=window.PoetryAppreciation;
 const worldAuthorNames=world.authors.map(a=>a.name);
 routeContext.anthology=anthologyItems;
 let studioId='p05',studioStamp='lotus',studioSlot=4,studioCardPinyin=false;
 const studioSessions=new Map();
 function studioSession(){if(!studioSessions.has(studioId))studioSessions.set(studioId,Studio.session(Studio.initial(studioId)));return studioSessions.get(studioId);}
 let wordQuery='',wordKind='all',selectedWord=state.lastPoem,wordChoice=null,wordPictureChoice=null;
 let guideAge=state.age;
 routeContext.ages=Companions.ages;
 const Paper=window.PoetryPaper;
 const Rhythm=window.PoetryRhythm;
 const Pronunciation=window.PoetryPronunciation;
 const Speech=window.PoetrySpeech;
 let speechRateId=null;
 try{const savedRate=window.ShiyuAndroid?.getSpeechRateId?.();if(Speech?.isRateId?.(savedRate))speechRateId=savedRate;}catch{}
 const activeSpeechRateId=()=>speechRateId||(state.preferences.slowSpeech?'slow':'normal');
 let anthologyRateId=null;
 let rhythm={showBreaks:false,mode:'off',turn:0};
 let paperState=Paper.normalize({},poems,Nursery.activities,anthologyItems);
 let paperAnthologyQuery='',paperAnthologyNotes=false;
 const paperNoteForItem=item=>Appreciation?.forItem?Appreciation.forItem(item,{poems,world}):null;
 routeContext.activities=Nursery.activities;
 let selectedPlay='goose',playStage=0,playChoice=null;
 const defaultPinyin=()=>state.preferences.pinyin==='on'||(state.preferences.pinyin==='auto'&&['2–3','4–6'].includes(state.age));
 let anthologyFilter=Anthology.normalizeFilter({},anthologyItems),anthologyId=anthologyItems[0]?.id||'',anthologyPinyin=defaultPinyin(),anthologyBreaks=false,anthologySlow=null,anthologyExportNotes=false;
 let bookState=Book.normalizeState({},anthologyItems),activeBookRef=null;
 let bookFilter='',bookDensity='detail',bookExportPinyin=false,bookExportNotes=false,bookBookmark=null;
 function recordBookBookmark(ctx,item){if(!ctx?.chapter||!item?.id)return;bookBookmark={poemId:item.id,title:item.title,author:item.author,chapterId:ctx.chapter.id,chapterTitle:ctx.chapter.title,group:ctx.group,collection:ctx.collection,page:Math.floor(ctx.index/Book.PAGE_SIZE)+1};}
 let currentPage='home', query='', theme='全部', level=0, current=state.lastPoem, step=0, showPinyin=defaultPinyin(), mask=1, revealed={}, quizChoice=null, quizChecked=false, speaking=false;
 let puzzle={order:[],selected:[],hint:false,checked:false};
 let speechReader=null,speechState={phase:'idle',key:null};
 let worldMode='poets',selectedAuthor=world.authors[0].name,selectedImage=world.images[0].id,comparisons={};
 let lastRoute='',applyingRoute=false;
 const scrollPositions=new Map();
 document.documentElement.style.setProperty('--poem-size',state.preferences.fontSize+'px');
 const themes=[['春日来信','spring','在花开时，读一首春天'],['夏日荷风','lotus','小荷尖尖，诗意正好'],['秋色收藏','autumn','把一片红叶夹进诗里'],['冬日童话','snow','听一场雪落下的声音'],['山水奇遇','mountain','跟诗人去看大好山河'],['动物朋友','goose','和古诗里的小伙伴见面'],['月亮邮局','moon','让月亮捎去一句想念'],['童年趣事','kite','古时候的孩子也爱玩']];
 let dateSeed=L.dayNumber(today());
 const pickDaily=()=>{dateSeed=L.dayNumber(today());const pool=poems.filter(p=>p.level<=({'2–3':1,'4–6':1,'7–9':2,'10–12':3}[state.age]));return pool[dateSeed%pool.length];};
 let daily=pickDaily();
 const record=id=>state.records[id]||{}, getPoem=id=>poems.find(p=>p.id===id)||poems[0];
 const mastered=()=>poems.filter(p=>record(p.id).mastered), learned=()=>poems.filter(p=>record(p.id).read), due=()=>mastered().filter(p=>record(p.id).due&&record(p.id).due<=today());
 function save(){const result=store.save(state);state=result.state;storageOK=result.saved;if(!result.saved)toast('足迹暂时只能保存在本页，请在设置中导出备份。');return result.saved;}
 function mark(key){state.records[current]={...record(current),[key]:true};if(!state.visits.includes(today()))state.visits.push(today());save();}
 function remember(view='learn'){state.session={poemId:current,step,view,at:store.stamp(state),...(view==='puzzle'?{puzzle:{...puzzle,order:[...puzzle.order],selected:[...puzzle.selected]}}:{})};if(view==='puzzle')state.puzzleDrafts[current]={...state.session.puzzle,at:state.session.at};state.lastPoem=current;save();}
 function preferences(patch){state.preferences={...state.preferences,...patch};state.settingsUpdatedAt=store.stamp(state);save();}
 function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('visible'),3400);}
 function stopSpeech(){if(speechReader)speechReader.stop();else speaking=false;}
 function nav(page){stopSpeech();currentPage=page;quizChoice=null;quizChecked=false;daily=pickDaily();render();window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});}
 function openPoem(id,requestedStep=0){guideAge=state.age;current=getPoem(id).id;step=Math.max(0,Math.min(2,Number(requestedStep)||0));revealed={};quizChoice=null;quizChecked=false;rhythm.turn=0;remember();nav('learn');}
 function openPuzzle(id,resume=false){current=getPoem(id).id;step=2;const draft=state.puzzleDrafts[current];puzzle=resume&&draft?{...draft,selected:[...draft.selected]}:{order:L.puzzleOrder(getPoem(current).lines.length),selected:[],hint:false,checked:false};remember('puzzle');nav('puzzle');}
 function paintStudio(){render();if(window.innerWidth<=850){$('.studio-board').scrollIntoView({block:'center',behavior:'instant'});$('[data-studio-cell="'+studioSlot+'"]').focus({preventScroll:true});}}
 function openStudio(id){studioId=Studio.find(id)?id:Studio.scenes[0].id;studioStamp=Studio.find(studioId).symbol;studioSlot=4;return nav('studio');}
 function studioDownload(mode){try{const work=studioSession().work;const spec=mode==='draft'?{data:Studio.draft(work),type:'application/json',name:`诗屿-画坊草稿-${studioId}.json`,msg:'可编辑草稿已保存，之后可以导入继续画。'}:mode==='card'?{data:Studio.exportCard(work,poems,{pinyin:studioCardPinyin}),type:'text/html;charset=utf-8',name:`诗屿-诗画单-${studioId}.html`,msg:'可打印诗画单已保存。用浏览器打开，可打印或另存 PDF。'}:{data:Studio.exportSVG(work,poems),type:'image/svg+xml;charset=utf-8',name:`诗屿-诗境画-${studioId}.svg`,msg:'诗境画已保存。想继续编辑，请再收好 JSON 草稿。'};const url=URL.createObjectURL(new Blob([spec.data],{type:spec.type})),link=document.createElement('a');link.href=url;link.download=spec.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast(spec.msg);}catch(error){toast(error.message||'这次保存没有成功，请保留当前页面。');}}
 function studioWords(target){const s=studioSession();s.apply({type:'words',words:target.value});const words=s.work.words;if(target.value!==words)target.value=words;$('#studio-expression-preview').textContent=words||'还没写下也没关系，可以直接讲给家人听。';$('.studio-word-count').textContent=Array.from(words).length+' / 60 字';$('[data-action="studio-undo"]').disabled=!s.canUndo;$('[data-action="studio-redo"]').disabled=!s.canRedo;}
 function openWord(id){if(!poems.some(p=>p.id===id))return;selectedWord=id;wordChoice=null;wordPictureChoice=null;nav('word');}
 function bookFilterUpdate(target){bookFilter=target.value.slice(0,60);bookState=Book.normalizeState({...bookState,page:1},anthologyItems);render();}
 function paperAnthologySearch(target){paperAnthologyQuery=target.value.slice(0,60);render();}
 function anthologySearch(target){anthologyFilter=Anthology.normalizeFilter({...anthologyFilter,query:target.value,page:1},anthologyItems);writeRoute(true);render();}
 function anthologySearchBridgeHtml(q){const trimmed=String(q||'').trim();if(!trimmed)return '';const count=Anthology.filter(anthologyItems,{query:trimmed}).length;if(!count)return '';return `<div id="anthology-search-bridge" class="anthology-search-bridge" role="status"><p>在藏书阁（唐诗宋词与启蒙古文）里还找到 <strong>${count}</strong> 篇相关作品</p><button type="button" class="btn secondary" data-anthology-search="${esc(q)}">去藏书阁看看 ↗</button></div>`;}
 function routeState(){return{page:currentPage,poemId:current,step,query,theme,level,author:selectedAuthor,image:selectedImage,mode:worldMode,trail:selectedTrail,play:selectedPlay,paper:paperState,wordQuery,wordKind,termId:selectedWord,studioId,anthology:anthologyFilter,anthologyId,book:currentPage==='anthology-poem'?activeBookRef:bookState};}
 function writeRoute(replace=false){
  const hash=Router.encode(routeState());
  if(hash===location.hash){lastRoute=hash;return;}
  if(!applyingRoute)scrollPositions.set(lastRoute||location.hash,window.scrollY);
  try{history[replace?'replaceState':'pushState'](null,'',hash);}catch{location.hash=hash;}
  lastRoute=location.hash;
 }
 function applyLocation(initial=false){
  if(!initial&&location.hash===lastRoute)return;
  const route=Router.parse(location.hash,routeContext),scroll=scrollPositions.get(Router.encode(route))||0;
  if(state.age==='2–3'&&route.page==='practice')route.page='nursery';
  stopSpeech();if($('#settings-dialog').open)$('#settings-dialog').close();
  currentPage=route.page;query=route.query||'';theme=route.theme||'全部';level=route.level||0;
  if(route.mode)worldMode=route.mode;
  if(route.author)selectedAuthor=route.author;
  if(route.image)selectedImage=route.image;
  if(route.page==='words'){wordQuery=route.wordQuery||'';wordKind=route.wordKind||'all';}
  if(route.page==='studio'){studioId=route.studioId;studioStamp=Studio.find(studioId).symbol;studioSlot=4;}
  if(route.page==='anthology'){anthologyFilter=Anthology.normalizeFilter(route.anthology,anthologyItems);activeBookRef=null;}
  if(route.page==='book'){bookState=Book.normalizeState(route.book,anthologyItems);activeBookRef=null;}
  if(route.page==='anthology-poem'){anthologyId=route.anthologyId;if(route.book){const ctx=Book.readingContext(anthologyItems,{...route.book,poemId:route.anthologyId});activeBookRef=ctx?{group:ctx.group,collection:ctx.collection,chapter:ctx.chapter.id}:null;if(ctx)bookState=Book.normalizeState({group:ctx.group,collection:ctx.collection,chapter:ctx.chapter.id,page:Math.floor(ctx.index/Book.PAGE_SIZE)+1},anthologyItems);}else activeBookRef=null;}
  if(route.page==='word'){selectedWord=route.termId;wordChoice=null;wordPictureChoice=null;}
  if(route.page==='paper'){paperState=Paper.normalize(route.paper,poems,Nursery.activities,anthologyItems);paperAnthologyQuery='';}
  if(route.page==='play'){selectedPlay=route.play;playStage=0;playChoice=null;current=Nursery.find(selectedPlay).poem;}
  if(route.page==='trails')selectedTrail=route.trail||Trails.recommend(state.age).id;
  if(route.poemId){guideAge=state.age;current=route.poemId;step=route.step||0;revealed={};quizChoice=null;quizChecked=false;rhythm.turn=0;
   if(route.page==='puzzle'){const draft=state.puzzleDrafts[current];puzzle=draft?{...draft,selected:[...draft.selected]}:{order:L.puzzleOrder(getPoem(current).lines.length),selected:[],hint:false,checked:false};remember('puzzle');}else remember();
  }
  daily=pickDaily();applyingRoute=true;render();applyingRoute=false;
  if(!initial)$('#main').focus({preventScroll:true});
  window.scrollTo({top:scroll,behavior:'instant'});
  if(route.error)toast('这条小路暂时找不到，先回诗岛看看吧。');
 }
 const chip=(s,cl='')=>`<span class="chip ${cl}">${esc(s)}</span>`;
 const primary=(text,action,extra='')=>`<button class="btn primary" data-action="${action}" ${extra}>${text}${icon('arrow',18)}</button>`;
 function header(){
  const title={home:'诗屿首页',explore:'探索诗岛',favorites:'我的诗集',practice:'背诵小站',growth:'成长足迹',learn:getPoem(current).title,puzzle:'诗句拼图',world:'诗词大世界',poet:selectedAuthor,image:world.images.find(image=>image.id===selectedImage)?.name,trails:'学习小路',nursery:'亲子小院',play: Nursery.find(selectedPlay).title,paper:'纸上陪伴卡',studio:'诗境小画坊',words:'词语小抽屉',word:Words.entry(getPoem(selectedWord)).term,anthology:'唐诗宋词藏书阁',book:'诗文目录','anthology-poem':Anthology.find(anthologyItems,anthologyId)?.title||'唐诗宋词藏书阁'}[currentPage];
  return `<header class="topbar"><span class="mobile-app-brand">诗屿</span><div class="breadcrumb">我的诗词小宇宙 <span>／ ${esc(title)}</span></div><div class="top-actions"><form id="global-search" role="search"><div class="search-box"><button class="header-search-trigger" type="button" data-action="search-library" aria-label="打开诗词搜索">${icon('search',18)}</button><input name="search" maxlength="100" aria-label="搜索诗名、诗人或诗句" placeholder="找一首诗，遇见一个世界" autocomplete="off"><kbd>↵</kbd></div></form><button class="age-pill" data-action="settings" aria-label="设置学习年龄">${icon('sun',17)} ${state.age} 岁</button><button class="avatar" data-action="settings" aria-label="学习设置">小诗</button></div></header>`;
 }
 function sidebar(){return `<aside class="sidebar"><a href="#home" class="brand" aria-label="诗屿首页"><span class="brand-mark">${icon('mountain',28)}</span><span>诗屿<small>SHIYU ISLAND</small></span><em>·</em></a><div class="nav-caption">一首诗，一个新世界</div><nav aria-label="主要导航">${[['home','home','诗屿首页'],['book','book','诗文目录'],['explore','compass','探索诗岛'],['favorites','heart','我的诗集'],['practice','leaf',state.age==='2–3'?'亲子共玩':'背诵小站'],['growth','flag','成长足迹']].map(([id,ic,title])=>`<button data-page="${id}" class="nav-item${id==='book'?' nav-item-featured':''} ${currentPage===id||(currentPage==='learn'&&id==='explore')?'active':''}" ${currentPage===id?'aria-current="page"':''}>${icon(ic)}<span>${title}</span>${id==='book'?'<span class="nav-book-badge">全卷</span>':''}${id==='practice'&&state.age!=='2–3'&&due().length?`<b>${due().length}</b>`:''}${id==='home'?'<span class="nav-dot"></span>':''}</button>`).join('')}</nav><div class="island-note"><span class="tiny-flower">✳</span><p>不用急着长大，<br>先让诗意发芽。</p><div class="note-line"></div><small>每天一点，慢慢喜欢</small></div><div class="side-friend">${birdArt()}<p>我是小青<br><small>陪你一起，读懂好诗</small></p></div><button class="side-settings" data-action="settings">${icon('settings',18)} 学习与家长设置</button><div class="side-version">诗屿共读版 <span>v${RELEASE}</span></div></aside>`;}
 function card(p,compact=false){return `<article class="poem-card ${compact?'compact':''}"><button class="card-open" data-open="${p.id}"><div class="card-art">${landscape(p.scene)}<span class="art-label">${['','启蒙 · 轻松读','发现 · 慢慢懂','进阶 · 细细品'][p.level]}</span>${record(p.id).mastered?`<span class="mastered-label">${icon('check',12)} 已背诵</span>`:''}</div><div class="card-body"><div class="card-title"><h3>${esc(p.title)}</h3><span>${icon('arrow',18)}</span></div><p class="poet">${esc(p.dynasty)} · ${esc(p.author)}</p><p class="card-line">${esc(p.lines.slice(0,2).join(''))}</p><div class="card-tags">${p.themes.slice(0,2).map(t=>chip(t)).join('')}</div></div></button><button class="card-heart ${state.favorites.includes(p.id)?'selected':''}" data-fav="${p.id}" aria-label="${state.favorites.includes(p.id)?'取消收藏':'收藏'}${esc(p.title)}" aria-pressed="${state.favorites.includes(p.id)}">${icon('heart',17)}</button></article>`;}
 function sectionTitle(eyebrow,title,sub,action=''){return `<div class="section-head"><div><span class="eyebrow">${eyebrow}</span><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>${action}</div>`;}
 function home(){const count=learned().length;const weekday=['日','一','二','三','四','五','六'][new Date().getDay()];return `<div class="greeting"><div><div class="date-line">${new Date().getMonth()+1} 月 ${new Date().getDate()} 日 · 星期${weekday} <span>宜 · 亲近诗意</span></div><h1>你好呀，小小诗人 <span class="hello-sun">☼</span></h1><p>世界很大，我们从一首小诗出发。</p></div><div class="greeting-stamp">每日 10 分钟<br><strong>让美好，慢慢发生</strong></div></div><section class="hero"><div class="hero-copy"><span class="hero-label"><i></i> 孩子的第一座诗词小岛</span><h2>把好奇心，<br>种进<span>诗的世界。</span></h2><p>听风、看月、遇见山河。<br>和小青一起，发现古诗里的大世界。</p><div class="hero-buttons">${primary('开启今日奇遇','daily')}<button class="text-button" data-page="explore">去诗岛逛逛 ${icon('compass',17)}</button></div><div class="hero-foot"><span>听一听</span><i></i><span>想一想</span><i></i><span>记在心里</span></div></div><div class="hero-art">${landscape('mountain','hero')}<div class="floating-caption">山川草木，皆可成诗。</div><span class="hero-seal">诗中<br>有天地</span></div></section><div class="home-columns"><div class="home-left"><section class="today-section">${sectionTitle('A LITTLE EVERY DAY','今天，收集一点诗意','一首好诗，三次小小的发现。',`<span class="soft-label">${icon('clock',14)} 约 8 分钟</span>`)}<div class="daily-card"><div class="daily-poem"><span class="daily-number">${String(poems.indexOf(daily)+1).padStart(2,'0')}<small>每日一首</small></span><div><h3>${esc(daily.title)}</h3><p>${daily.dynasty} · ${daily.author}<span> ${['','五分钟启蒙','自然与想象','诗意再发现'][daily.level]}</span></p></div><button class="round-arrow" data-open="${daily.id}" aria-label="学习${daily.title}">${icon('arrow',20)}</button></div><div class="daily-steps">${[['volume','听一听','让声音带你入诗',0],['spark','想一想','发现藏起来的意思',1],['leaf','背一背','把喜欢的诗装心里',2]].map(([ic,title,sub,s],i)=>`<button data-open="${daily.id}" data-step="${s}"><span class="step-icon step-${i}">${icon(ic,21)}</span><span><strong>${title}</strong><small>${sub}</small></span><b>0${i+1}</b></button>`).join('')}</div></div></section><section class="theme-section">${sectionTitle('FOLLOW YOUR CURIOSITY','从喜欢的世界出发','花鸟、四季、远方……哪一个让你好奇？',`<button class="text-button" data-page="explore">全部主题 ${icon('arrow',16)}</button>`)}<div class="theme-grid">${themes.slice(0,4).map(([name,scene,sub],i)=>`<button class="theme-card" data-theme="${name}"><div>${landscape(scene)}</div><h3>${name}<span>0${i+1}</span></h3><p>${sub}</p></button>`).join('')}</div></section></div><aside class="home-right"><section class="journey-card"><div class="journey-top"><span>我的小小足迹</span>${icon('leaf',20)}</div><div class="journey-count">${count}<small>首诗的相遇</small></div><div class="flower-garden">${[0,1,2,3,4].map(i=>`<span class="garden-flower ${count>i?'grown':''}">${icon('flower',i%2?27:34)}</span>`).join('')}</div><p>${count?'每读一首诗，就种下一朵小花。':'第一朵小花，等你来种下。'}</p><div class="mini-progress"><span style="width:${Math.min(count/5*100,100)}%"></span></div><div class="progress-caption"><span>初识诗意</span><strong>${Math.min(count,5)} / 5</strong></div><button class="text-button" data-page="growth">看看我的成长 ${icon('arrow',16)}</button></section><section class="little-tip"><div class="tip-label">${icon('sun',18)} 给好奇的你</div><blockquote>诗不一定要马上背会，<br>先找到一句<br><em>让你心动的话。</em></blockquote><span>—— 小青的悄悄话</span><div class="tip-bird">${birdArt()}</div></section></aside></div><section class="recommend-section">${sectionTitle('MEET YOUR NEXT FAVORITE','下一首，也许你会喜欢','把风景放进口袋，把诗意带回日常。',`<button class="text-button" data-page="explore">去探索 ${icon('arrow',16)}</button>`)}<div class="poem-grid recommended">${[poems[1],poems[2],poems[4]].map(p=>card(p)).join('')}</div></section><footer class="page-footer">${icon('mountain',17)} 诗屿 · 让诗意陪伴成长 <span>${poems.length} 首精选好诗 · 8 个探索主题 · 一点点喜欢</span></footer>`;}
 function explore(fav=false){const list=L.filterPoems(poems,{query,theme,level,favorites:fav?state.favorites:null});return `<div class="page-heading"><span class="eyebrow">${fav?'MY LITTLE COLLECTION':'EXPLORE THE POETRY ISLAND'}</span><h1>${fav?'我的诗集':'每一首诗，都是一扇窗。'}</h1><p>${fav?'把喜欢的诗收起来，下一次想念时再读。':'不必按顺序。沿着你的好奇心，遇见喜欢的诗。'}</p></div><div class="library-tools"><label class="library-search">${icon('search',20)}<input id="library-search" maxlength="100" aria-label="筛选诗词" placeholder="输入诗名、诗人，或记得的一句诗" value="${esc(query)}"><button class="search-clear" data-action="clear-search" aria-label="清空搜索">${icon('close',16)}</button></label><label class="level-select">难度 <select id="level-select" aria-label="选择诗词难度"><option value="0" ${!level?'selected':''}>全部难度</option><option value="1" ${+level===1?'selected':''}>启蒙 · 轻松读</option><option value="2" ${+level===2?'selected':''}>发现 · 慢慢懂</option><option value="3" ${+level===3?'selected':''}>进阶 · 细细品</option></select></label></div><div class="theme-filters" role="group" aria-label="主题筛选">${['全部',...themes.map(t=>t[0]),'思念与远方','向上生长'].map(t=>`<button data-filter="${t}" class="filter ${theme===t?'active':''}" aria-pressed="${theme===t}">${t}</button>`).join('')}</div><div class="results-heading"><p>为你找到 <strong id="result-count">${list.length}</strong> 首好诗</p><span>跟读 · 诗意 · 小挑战，每首都有新发现</span></div><div id="library-results" class="poem-grid">${list.length?list.map(p=>card(p)).join(''):empty(fav?'还没有收藏的小诗':'没有找到这首诗',fav?'点一下诗卡右上角的爱心，把喜欢的诗留在这里。':'试试换个关键词，或者选择“全部”主题。')}</div>${!fav?anthologySearchBridgeHtml(query):''}`;}
 function empty(title,sub){return `<div class="empty-state">${birdArt()}<h2>${title}</h2><p>${sub}</p><button class="btn primary" data-page="explore">去诗岛逛逛 ${icon('arrow',18)}</button></div>`;}
 function poemLines(p){
  const term=step===1?Words.entry(p):null;
  const cleanRhythm=step===0?Rhythm.normalize(rhythm,p):null;
  const lineBreaks=cleanRhythm&&cleanRhythm.showBreaks?Rhythm.breaksForPoem(p):[];
  return p.lines.map((line,i)=>{
   const breaks=lineBreaks[i]||[];
   const letters=L.maskLine(line,step===2?mask:0,revealed[i]||[]).map(({char,hidden},j)=>{
    const sep=breaks.includes(j)?'<span class="rhythm-break" aria-hidden="true">／</span>':'';
    if(hidden)return `${sep}<button class="hidden-char" data-reveal="${i},${j}" aria-label="揭晓第${i+1}句第${j+1}字">·</button>`;
    const marked=term&&term.source.lineIndex===i&&term.source.ranges.some(range=>j>=range.start&&j<range.end);
    return `${sep}<ruby class="${/[，。！？]/.test(char)?'punctuation':''} ${marked?'term-hit':''}">${esc(char)}<rt ${showPinyin?'':'class="pinyin-off"'}>${/[，。！？]/.test(char)?'':esc(p.pinyin[i][j])}</rt></ruby>`;
   }).join('');
   const badge=step===0?Rhythm.lineBadge(i,p,cleanRhythm):'';
   const activeLine=Boolean(cleanRhythm&&cleanRhythm.mode!=='off'&&cleanRhythm.turn===i);
   const hasRhythm=Boolean(cleanRhythm&&(cleanRhythm.showBreaks||cleanRhythm.mode!=='off'));
   return `<div class="poem-line${hasRhythm?' has-rhythm':''}${activeLine?' rhythm-active':''}" data-poem-line="${i}" style="--line-index:${i}">${badge}${letters}${step!==2?`<button class="single-line-listen" data-read-line="${i}" data-line-text="${esc(line)}" aria-label="听第${i+1}句：${esc(line)}" aria-pressed="false">${icon('volume',17)}</button>`:''}</div>`;
  }).join('');
 }
 function quiz(p){return `<section class="quiz"><span class="eyebrow">${icon('spark',15)} 小青问问你</span><h3>${p.quiz.question}</h3><div class="quiz-options">${p.quiz.options.map((o,i)=>`<button class="quiz-option ${quizChoice===i?'chosen':''} ${quizChecked&&i===p.quiz.answer?'correct':''} ${quizChecked&&quizChoice===i&&i!==p.quiz.answer?'incorrect':''}" data-answer="${i}" ${quizChecked?'disabled':''}><b>${String.fromCharCode(65+i)}</b>${o}${quizChecked&&i===p.quiz.answer?icon('check',17):''}</button>`).join('')}</div>${quizChecked?`<p class="quiz-feedback ${quizChoice===p.quiz.answer?'good':''}">${quizChoice===p.quiz.answer?'答对啦，你发现了诗里的秘密！':'再读一读，我们一起找线索。'} ${p.quiz.explanation}</p>${quizChoice!==p.quiz.answer?'<button class="text-button" data-action="retry-quiz">再想一次 ↻</button>':''}`:`<button class="btn primary" data-action="check-quiz" ${quizChoice===null?'disabled':''}>看看答案 ${icon('arrow',16)}</button>`}</section>`;}
 function learn(){const p=getPoem(current),r=record(current);return `<div class="learn-heading"><button class="text-button" data-page="explore">${icon('back',17)} 返回诗岛</button><div class="learn-route">${[['听读','volume'],['解意','spark'],['背诵','leaf']].map(([t,ic],i)=>`<button data-learn-step="${i}" class="${step===i?'active':''}" ${step===i?'aria-current="step"':''}><span>${i+1}</span>${t}</button>${i<2?'<i></i>':''}`).join('')}</div><button class="text-button favorite-text ${state.favorites.includes(p.id)?'selected':''}" data-fav="${p.id}" aria-pressed="${state.favorites.includes(p.id)}">${icon('heart',18)} ${state.favorites.includes(p.id)?'已收藏':'收藏'}</button></div><div class="learn-grid"><section class="reading-card"><div class="reading-landscape">${landscape(p.scene)}</div><div class="reading-controls"><button class="small-control ${showPinyin?'on':''}" data-action="pinyin" aria-pressed="${showPinyin}">拼音 ${showPinyin?'开':'关'}</button><span>${p.dynasty}诗 · ${['','启蒙','发现','进阶'][p.level]}</span><label class="font-control" title="诗文字号">字号 <input id="font-size" type="range" min="22" max="38" value="${document.documentElement.style.getPropertyValue('--poem-size').replace('px','')||28}" aria-label="调整诗文字号"></label></div><div class="poem-heading"><h1>${p.title}</h1><p>${p.dynasty} · ${p.author}</p></div><div class="poem-lines ${step===2?'reciting':''}" id="poem-lines">${poemLines(p)}</div>${step===2?`<div class="mask-controls" aria-label="背诵提示程度">${[['完整看',0],['藏一半',1],['全藏起',2]].map(([t,i])=>`<button data-mask="${i}" class="${mask===i?'active':''}" aria-pressed="${mask===i}">${t}</button>`).join('')}</div><p class="reveal-tip">忘记了也没关系，点圆点就能看看这个字。</p>`:`<div class="listen-tools"><button class="btn primary listen-button" data-action="speak">${icon(speaking?'close':'volume',18)} ${speaking?'停止朗读':'听小青读诗'}</button><label class="speech-rate-label" for="speech-rate">语速 <select id="speech-rate" aria-label="选择朗读语速">${Speech.rates.map(r=>`<option value="${r.id}"${r.id===activeSpeechRateId()?' selected':''}>${esc(r.shortLabel)}</option>`).join('')}</select></label></div>`}<div class="source-note"><details><summary>诗文出处与版本</summary><p>${esc(p.source.collection)} · ${esc(p.source.title)} · 记录 ${p.source.id}</p>${p.source.edits.length?`<p>本诗按常见通行本校订 ${p.source.edits.length} 处，原库异文保留在来源清单中。</p>`:''}<p>诗意与小挑战为启蒙讲解；朗读使用设备语音。</p>${p.source.excerpt?`<p>${esc(p.source.excerpt)}</p>`:''}</details></div></section><div class="learning-panel">${step===0?`<span class="eyebrow">01 / 让声音带你入诗</span><h2>先听见，再遇见。</h2><p class="panel-intro">不用急着记住。听一遍，读一遍，找找你最喜欢的一句。</p><div class="listen-hint">${birdArt()}<div><h3>小青的朗读小锦囊</h3><p>读到逗号，轻轻停一停；<br>读到句号，让这一幅画慢慢落下。</p></div></div><div class="observation"><span>${icon('sun',20)} 带着一个小问题</span><p>${p.quiz.question}</p><small>答案就藏在诗句里。</small></div><div class="read-guide"><h3>一起试试</h3><p><b>1</b> 点击左边的朗读按钮，听一遍。</p><p><b>2</b> 跟着声音，自己轻轻读一遍。</p><p><b>3</b> 和身边的人分享你喜欢的一句。</p></div><button class="btn primary wide" data-action="read-done">${r.read?'再去看看诗意':'我读完啦，去看看诗意'} ${icon('arrow',18)}</button>`:step===1?`<span class="eyebrow">02 / 发现诗里的小秘密</span><h2>原来，诗里这样说。</h2><div class="meaning-lines">${p.meaning.map((m,i)=>`<p><span>${String(i+1).padStart(2,'0')}</span>${m}</p>`).join('')}</div><div class="word-note"><strong>${p.note[0]}</strong><span>${p.note[1]}</span></div><div class="insight"><span>${icon('sun',19)} 诗里有发现</span><p>${p.insight}</p></div>${quiz(p)}${r.understood?primary('我懂啦，试着背一背','to-recite','class-extra=""'):''}`:`<span class="eyebrow">03 / 把好诗放进心里</span><h2>你比想象中，记得更多。</h2><p class="panel-intro">先藏起一半文字，再试试全藏起。想象诗里的画面，让下一句自己跑出来。</p><div class="recite-steps"><p><span>①</span>看画面：这首诗里有什么？</p><p><span>②</span>找顺序：先发生什么，再发生什么？</p><p><span>③</span>轻声背：卡住时，点一下小圆点。</p></div><div class="self-check"><h3>现在，你的感觉是？</h3><p>这是自己的小记录，没有分数和排名。</p><button class="btn primary wide" data-action="mastered">${icon('flower',20)} ${r.mastered?'我又背了一遍，记下复习':'我能独立背出，收获一朵小花'}</button><button class="btn secondary wide" data-action="keep-practicing">再陪这首诗待一会儿</button><small>由孩子或家长自行确认，不进行自动语音评分。</small></div>`}</div></div>`;}
 function practice(){const pending=due(),saved=mastered();return `<div class="page-heading"><span class="eyebrow">A LITTLE PRACTICE, A LITTLE GROWTH</span><h1>记忆也需要，晒晒太阳。</h1><p>学过的诗再见一面，让熟悉的诗句慢慢住进心里。</p></div><section class="practice-banner"><div><span class="hero-label">${icon('leaf',17)} 今天的记忆花园</span><h2>${pending.length?`有 ${pending.length} 首老朋友在等你`:'今天没有到期的复习'}</h2><p>${pending.length?'我们一起，从第一句开始。':'可以重温喜欢的诗，也可以出发遇见新朋友。'}</p>${pending.length?primary('开始温习','review-next'):primary('发现一首新诗','daily')}</div><div>${birdArt()}</div></section>${sectionTitle('REVISIT YOUR FAVORITES',pending.length?'该和这些诗打个招呼了':'已经住进心里的诗',`已背诵 ${saved.length} 首 · 温习间隔为 1、3、7、14、30 天`)}<div class="poem-grid">${(pending.length?pending:saved).length?(pending.length?pending:saved).map(p=>`<div class="review-wrapper">${card(p)}<button class="btn secondary wide" data-open="${p.id}" data-step="2">${icon('refresh',16)} 背诵温习</button></div>`).join(''):empty('记忆花园，等你播下第一颗种子','学完一首诗，试着独立背诵，点击自评按钮，就能在这里见到它。')}</div>`;}
 function growth(){const read=learned(),done=mastered(),understood=poems.filter(p=>record(p.id).understood);return `<div class="page-heading"><span class="eyebrow">EVERY LITTLE STEP COUNTS</span><h1>每一点喜欢，都在发芽。</h1><p>不和别人比。看见自己的每一次发现，就很好。</p></div><div class="stats-grid">${[[read.length,'首诗的相遇','book'],[understood.length,'次诗意发现','spark'],[done.length,'首能背的好诗','flower'],[state.visits.length,'天诗意陪伴','sun']].map(([n,t,ic])=>`<div>${icon(ic,24)}<strong>${n}<small>${t}</small></strong></div>`).join('')}</div><section class="badge-section">${sectionTitle('COLLECT YOUR LITTLE JOYS','我的诗意纪念章','每一枚，都记录着你和诗词的小小相遇。')}<div class="badge-grid">${[['初遇诗意','book',read.length>=1,'读过第一首诗'],['好奇小芽','leaf',understood.length>=3,'读懂三首诗'],['记忆开花','flower',done.length>=1,'独立背诵一首诗'],['诗岛旅人','compass',read.length>=10,'遇见十首诗']].map(([t,ic,on,desc])=>`<div class="badge ${on?'unlocked':''}"><span>${icon(on?ic:'lock',30)}</span><h3>${t}</h3><p>${desc}</p><small>${on?'已收集':'慢慢来，未来可期'}</small></div>`).join('')}</div></section><section>${sectionTitle('MY POETRY TRAIL','走过的诗词小路','听读、解意、背诵，每一步都算数。')}<div class="trail-list">${read.length?read.map(p=>`<button class="trail-item" data-open="${p.id}"><span class="trail-art">${landscape(p.scene)}</span><span><strong>${p.title}</strong><small>${p.author} · ${p.themes[0]}</small></span><span class="trail-status">${['read','understood','mastered'].map((s,i)=>`<em class="${record(p.id)[s]?'done':''}">${icon(record(p.id)[s]?'check':'clock',13)} ${['听读','解意','背诵'][i]}</em>`).join('')}</span>${icon('arrow',18)}</button>`).join(''):empty('故事才刚刚开始','从今天的一首诗开始，留下属于你的小小足迹。')}</div></section>`;}
 function puzzleView(){
  const p=getPoem(current),result=L.checkPuzzle(puzzle.selected,p.lines.length),solved=puzzle.checked&&result.correct;
  const firstWrong=result.matches.findIndex(value=>!value);
  return `<div class="game-heading"><button class="text-button" data-page="practice">${icon('back',17)} 返回背诵小站</button><span class="soft-label">没有倒计时，慢慢拼就好</span></div>
   <div class="page-heading"><span class="eyebrow">PUT THE POEM BACK TOGETHER</span><h1>把散落的诗句，拼成一幅画。</h1><p>《${esc(p.title)}》 · ${esc(p.author)}　点选诗句，按照原诗的顺序放回去。</p></div>
   <div class="puzzle-toolbar"><span>已放好 <strong>${puzzle.selected.length} / ${p.lines.length}</strong> 句</span><div class="puzzle-meter"><i style="width:${puzzle.selected.length/p.lines.length*100}%"></i></div><button class="text-button" data-action="puzzle-hint" aria-pressed="${puzzle.hint}">${icon('sun',17)} ${puzzle.hint?'收起诗意提示':'看看诗意提示'}</button></div>
   <div class="puzzle-grid"><section class="puzzle-canvas" aria-label="按顺序排列的诗句"><span class="eyebrow">我的小诗画</span><ol>${p.lines.map((line,index)=>{
    const choice=puzzle.selected[index];
    return `<li class="puzzle-slot ${choice!==undefined?'filled':''} ${puzzle.checked?(result.matches[index]?'right-place':'try-again'):''}"><span class="slot-number">${String(index+1).padStart(2,'0')}</span>${choice!==undefined?`<button data-unpick="${index}" aria-label="移回候选区：${esc(p.lines[choice])}">${esc(p.lines[choice])}${icon('close',14)}</button>`:'<span class="slot-empty">下一句，会是什么呢？</span>'}${puzzle.hint?`<small>${esc(p.meaning[index])}</small>`:''}</li>`;
   }).join('')}</ol><div class="puzzle-actions"><button class="btn primary" data-action="check-puzzle" ${!result.complete?'disabled':''}>拼好啦，看看 ${icon('check',17)}</button><button class="btn secondary" data-action="restart-puzzle">${icon('refresh',16)} 重新摆一摆</button></div>
   <div id="puzzle-feedback" class="puzzle-feedback ${solved?'solved':''}" role="status" tabindex="-1">${puzzle.checked?(solved?`<h3>${icon('flower',22)} 一首小诗，回到你手里啦！</h3><p>${esc(p.insight)}</p><p class="game-note">拼图成功已记下。能否独立背出，还需要你自己试一试。</p><button class="btn primary" data-open="${p.id}" data-step="2">再试试独立背一遍 ${icon('arrow',17)}</button>`:`<h3>已经很接近了，再想想第 ${firstWrong+1} 句。</h3><p>小线索：${esc(p.meaning[firstWrong])}</p><p>点一下放好的诗句，可以把它移回候选区。</p>`):'先想象诗里的画面，再让诗句一个接一个地出现。'}</div></section>
   <aside class="puzzle-bank"><div class="puzzle-art">${landscape(p.scene)}</div><h2>散落的诗句</h2><p>点选放入，点已放好的句子可以取回。</p><div class="puzzle-tiles">${puzzle.order.filter(index=>!puzzle.selected.includes(index)).map(index=>`<button class="puzzle-tile" data-pick="${index}">${esc(p.lines[index])}<span>＋</span></button>`).join('')||'<div class="all-placed">诗句都找到位置了，去看看吧。</div>'}</div><div class="game-friend">${birdArt()}<p>不用猜速度，<br>只管跟着诗意走。</p></div></aside></div>`;
 }
 function enrichView(){
  if(currentPage==='nursery'||(currentPage==='home'&&state.age==='2–3'))$('.nursery-parent').insertAdjacentHTML('beforeend','<button class="btn secondary" data-paper-mode="family">把陪伴卡带到纸上 ↗</button><button class="btn secondary" data-paper-mode="guide">看看分龄陪读卡 ↗</button><button class="btn secondary" data-action="word-pictures">看图认识诗里的词 ↗</button>');
  if(currentPage==='play')$('.nursery-heading').insertAdjacentHTML('beforeend',`<button class="text-button" data-paper-activity="${selectedPlay}">保存这张陪伴卡 ↗</button>`);
  if(currentPage==='paper'){const active=$('.sidebar [data-page="explore"]');active.classList.add('active');active.setAttribute('aria-current','page');}
  if(window.OfflineApp){$('.age-pill').insertAdjacentHTML('beforebegin','<button class="offline-indicator" data-action="settings" aria-label="离线设置"><i></i><span>准备离线中</span></button>');$('#main').insertAdjacentHTML('afterbegin',`<section class="offline-notice" hidden role="status"><p>本地服务暂时不可用，诗文与练习仍可离线使用。系统朗读可能需要联网。</p><button class="text-button" data-action="settings">离线设置</button></section>`);OfflineApp.paint();}
  if(['world','poet','image','nursery','play','words','word','studio'].includes(currentPage)){const target=state.age==='2–3'&&['nursery','play'].includes(currentPage)?'practice':'explore',active=$('.sidebar [data-page="'+target+'"]');active.classList.add('active');active.setAttribute('aria-current','page');}
  if(['book','anthology','anthology-poem'].includes(currentPage)){const active=$('.sidebar [data-page="book"]');active.classList.add('active');active.setAttribute('aria-current','page');}
  if(currentPage==='nursery'||(currentPage==='home'&&state.age==='2–3'))$('.nursery-welcome').insertAdjacentHTML('afterend',Studio.invite('p02'));
  if(currentPage==='home'&&state.age==='2–3')return;
  if(currentPage==='home')$('.hero').insertAdjacentHTML('afterend',Studio.invite());
  if(currentPage==='home')$('.hero').insertAdjacentHTML('afterend','<section class="nursery-invite"><div><h2>从两岁开始，把诗变成亲子小游戏。</h2><p>8 张陪伴卡，听一句、指一指、做动作，再把屏幕放到一旁。</p></div><button class="btn secondary" data-page="nursery">去亲子小院 ↗</button></section>');
  if(currentPage==='explore')$('.page-heading').insertAdjacentHTML('afterend','<div class="trail-learn-link"><button class="text-button" data-page="nursery">和小小的孩子一起，去亲子小院玩 ↗</button></div>');
  if(['explore','world','words','studio','anthology','book'].includes(currentPage))$('.page-heading').insertAdjacentHTML('afterend',`<div class="explore-switcher" role="group" aria-label="探索方式"><button data-page="explore" class="${currentPage==='explore'?'active':''}" aria-pressed="${currentPage==='explore'}">读诗小书架</button><button data-world-mode="poets" class="${currentPage==='world'&&worldMode==='poets'?'active':''}" aria-pressed="${currentPage==='world'&&worldMode==='poets'}">诗人朋友</button><button data-world-mode="images" class="${currentPage==='world'&&worldMode==='images'?'active':''}" aria-pressed="${currentPage==='world'&&worldMode==='images'}">意象寻宝</button><button data-page="words" class="${currentPage==='words'?'active':''}" aria-pressed="${currentPage==='words'}">词语小抽屉</button><button data-page="studio" class="${currentPage==='studio'?'active':''}" aria-pressed="${currentPage==='studio'}">诗境小画坊</button><button data-page="anthology" class="${currentPage==='anthology'?'active':''}" aria-pressed="${currentPage==='anthology'}">唐诗宋词</button><button data-page="book" class="${currentPage==='book'?'active':''}" aria-pressed="${currentPage==='book'}">诗文目录</button></div>`);
  if(currentPage==='home')$('.recommend-section').insertAdjacentHTML('beforebegin',`<section class="world-home-invite"><div><span class="eyebrow">A BIG WORLD INSIDE A LITTLE POEM</span><h2>和诗人一起，认识更大的世界。</h2><p>${world.authors.length} 位诗人朋友，${world.images.length} 条意象小路。把不同的小诗放在一起，发现新的风景。</p></div><button class="btn secondary" data-page="world">去诗词大世界 ${icon('compass',18)}</button></section>`);
  if(currentPage==='home'){const season=Book.seasonSummary(anthologyItems);$('.world-home-invite').insertAdjacentHTML('afterend',`<section class="world-home-invite anthology-home-invite"><div><span class="eyebrow">TANG, SONG &amp; CLASSICS ANTHOLOGY · FREE READING</span><h2>走进唐诗宋词与启蒙古文藏书阁。</h2><p>收录唐诗宋词与启蒙古文（共 ${anthologyItems.length} 篇），自由翻阅不计分，不写入学习足迹。</p></div><div class="anthology-home-actions"><button class="btn secondary" data-page="anthology">去藏书阁看看 ${icon('book',18)}</button><button class="text-button" data-page="book">按书卷目录翻读 ↗</button>${season?`<button class="text-button" data-book-season="${esc(season.id)}">当季岁时卷 · ${esc(season.title)}（${season.count} 篇）↗</button>`:''}</div></section>`);}
  if(currentPage==='puzzle'){const active=$('.sidebar [data-page="practice"]');active.classList.add('active');active.setAttribute('aria-current','page');}
  if(currentPage==='home')$('.hero').insertAdjacentHTML('afterend',Trails.home({state,landscape}));
  if(currentPage==='trails'){const active=$('.sidebar [data-page="explore"]');active.classList.add('active');active.setAttribute('aria-current','page');}
  if(currentPage==='practice')$('.practice-banner').insertAdjacentHTML('beforebegin','<div class="trail-learn-link"><button class="text-button" data-page="trails">还没想好学哪首？沿着学习小路出发 ↗</button></div>');
  if(currentPage==='home'&&state.session){const s=state.session,p=getPoem(s.poemId),done=s.view==='puzzle'&&s.puzzle?.checked&&L.checkPuzzle(s.puzzle.selected,p.lines.length).correct;$('.greeting').insertAdjacentHTML('afterend',`<section class="resume-card"><span class="resume-icon">${icon(s.view==='puzzle'?'spark':'book',23)}</span><div><strong>${done?'重温上次拼好的小诗':'接着上次的小旅行'}</strong><p>《${esc(p.title)}》 · ${s.view==='puzzle'?(done?'诗句拼图已完成':'诗句拼图进行中'):['听读与感受','诗意与发现','背诵练习'][s.step]}</p></div><button class="btn secondary" data-action="resume">${done?'重温':'继续'} ${icon('arrow',16)}</button></section>`);}
  if(currentPage==='practice')$('.practice-banner').insertAdjacentHTML('afterend',`<section class="game-invitation"><div><span class="eyebrow">PLAY WITH THE POEM</span><h2>诗句拼图</h2><p>把诗句重新排好，让诗里的风景慢慢出现。</p></div><div class="game-select"><label for="puzzle-choose">今天，和哪首诗玩？</label><select id="puzzle-choose">${poems.map(p=>`<option value="${p.id}" ${p.id===state.lastPoem?'selected':''}>${esc(p.title)} · ${p.author}</option>`).join('')}</select><button class="btn primary" data-action="start-puzzle">开始拼一首 ${icon('spark',17)}</button></div></section>`);
  if(currentPage==='learn'){
   const p=getPoem(current);
   if(step===1&&Studio.find(p.id))$('.learn-heading').insertAdjacentHTML('afterend',`<div class="studio-learn-link"><button class="text-button" data-studio="${p.id}">把这首诗的一句，画成我的小世界 ↗</button></div>`);
   const term=Words.entry(p);
   if(step===1&&term.source.kind==='title')$('.poem-heading h1').innerHTML=Words.highlight(p.title,term.source.ranges);
   if($('.word-note strong'))$('.word-note strong').innerHTML=`<button class="word-note-link" data-word="${p.id}" aria-label="查看词语${esc(term.term)}的语境讲解">${esc(term.term)} <span aria-hidden="true">↗</span></button>`;
   if(step!==2)$('.learning-panel').insertAdjacentHTML('beforeend',Pronunciation.view({poem:p,age:state.age}));
   if(step===1&&Appreciation?.viewForPoem){const extHtml=Appreciation.viewForPoem({poem:p,world,age:state.age});if(extHtml)$('.learning-panel').insertAdjacentHTML('beforeend',extHtml);}
   $('.learning-panel').insertAdjacentHTML('beforeend',Companions.view({poem:p,age:guideAge,poems}));
   $('.poem-heading p').innerHTML=`${esc(p.dynasty)} · <button class="poet-inline" data-poet="${esc(p.author)}" aria-label="认识诗人${esc(p.author)}">${esc(p.author)}</button>`;
   $('.favorite-text').insertAdjacentHTML('beforebegin',`<button class="text-button copy-link-row" data-action="copy-link">${icon('book',15)} 本机直达链接</button>`);
   if(step!==2)$('.listen-tools').insertAdjacentHTML('afterend','<p class="speech-status" role="status" aria-live="polite"></p>');
   if(step===0){
    const cleanRhythm=Rhythm.normalize(rhythm,p);
    const modeTag=cleanRhythm.mode==='off'?'亲子轮读':`亲子轮读 · ${cleanRhythm.mode==='adult-first'?'大人先':'孩子先'}`;
    $('.listen-tools').insertAdjacentHTML('afterend',`<div class="rhythm-bar" role="group" aria-label="节奏与轮读快捷控制"><button class="small-control${cleanRhythm.showBreaks?' on':''}" data-action="rhythm-breaks" aria-pressed="${cleanRhythm.showBreaks}">节奏停顿 ${cleanRhythm.showBreaks?'开':'关'}</button><button class="small-control${cleanRhythm.mode!=='off'?' on':''}" data-action="rhythm-open">${modeTag}</button></div>`);
    $('[data-action="read-done"]').insertAdjacentHTML('beforebegin',Rhythm.panel({poem:p,state:cleanRhythm,age:guideAge,speechPhase:speechState.phase,speechKey:speechState.key}));
   }
   $('.reading-card').insertAdjacentHTML('beforeend',`<div class="paper-entry"><button class="text-button" data-paper-poem="${current}">把这首诗带到纸上 ↗</button></div>`);
   if(step===2)$('.self-check').insertAdjacentHTML('beforeend',`<button class="btn secondary wide puzzle-entry" data-action="open-puzzle">${icon('spark',18)} 换个玩法，拼一首诗</button>`);
   $('.learning-panel').insertAdjacentHTML('beforeend',Trails.observation(p,record(p.id)));
  }
  if(['learn','puzzle'].includes(currentPage)){
   const onTrail=Trails.find(selectedTrail).stops.some(stop=>stop[0]===current);
   $(currentPage==='learn'?'.learn-heading':'.game-heading').insertAdjacentHTML('beforebegin',`<div class="trail-learn-link"><button class="text-button" ${onTrail?`data-trail="${selectedTrail}"`:'data-page="trails"'}>学习小路 · 看看下一站 ↗</button></div>`);
  }
  if(currentPage==='growth')$('.stats-grid').insertAdjacentHTML('afterend',Trails.journal({state,poems}));
  if(currentPage==='growth'){const n=poems.filter(p=>record(p.id).puzzleSolved).length;$('.badge-grid').insertAdjacentHTML('afterend',`<div class="puzzle-collection">${icon('spark',22)}<span>已经把 <strong>${n}</strong> 首诗拼回诗画里。<small>拼图是理解与记忆练习，和独立背诵分别记录。</small></span><button class="text-button" data-page="practice">再去拼一首 ${icon('arrow',16)}</button></div>`);}
  if(store.issue){const text=store.issue==='recovered'?'一份旧足迹暂时读不懂，原始内容已单独留存。可以继续学习，或从备份导入。':'当前浏览器暂时无法稳妥保存足迹。请在设置中导出备份，关闭页面前先收好。';$('#main').insertAdjacentHTML('afterbegin',`<div class="storage-notice" role="status">${icon('book',18)}<span>${text}</span><button class="text-button" data-action="settings">查看设置</button></div>`);}
 }
 function render(){
  const wordGameWasOpen=$('#word-game')?.open&&$('#word-game').dataset.term===selectedWord;
  const studioFilesOpen=$('.studio-files')?.open&&$('.studio-files').dataset.poem===studioId;
  const studioPickerOpen=$('.studio-scene-picker')?.open&&$('.studio-scene-picker').dataset.poem===studioId;
  const pictureGameWasOpen=$('#word-picture-game')?.open&&$('#word-picture-game').dataset.term===selectedWord;
  if(state.age==='2–3'&&currentPage==='practice')currentPage='nursery';
  const guideWasOpen=$('#reading-guide')?.open&&$('#reading-guide').dataset.poem===current;
  const pronTarget=currentPage==='anthology-poem'?anthologyId:current;
  const pronWasOpen=$('#pron-panel')?.open&&$('#pron-panel').dataset.poem===pronTarget;
  const rhythmPanelOpen=$('#rhythm-panel')?.open&&$('#rhythm-panel').dataset.poem===current;
  const appreciationBoxOpen=$('#appreciation-poem-box')?.open&&$('#appreciation-poem-box').dataset.poem===current;
  const bookDrawerOpen=$('.book-toc-drawer')?.open&&$('.book-toc-drawer').dataset.chapter===activeBookRef?.chapter;
  document.body.classList.toggle('paper-view',currentPage==='paper');
  writeRoute(applyingRoute);
  const active=applyingRoute?null:document.activeElement;
  const inRhythmPanel=Boolean(active?.closest?.('#rhythm-panel'));
  let focusSelector=active?.id?'#'+CSS.escape(active.id):'';
  if(!focusSelector&&active?.matches('input[name="search"]'))focusSelector='input[name="search"]';
  const editing=active?.matches('input:not([type]),input[type="text"],input[type="search"]')?{value:active.value,start:active.selectionStart,end:active.selectionEnd}:null;
  if(!focusSelector&&active?.dataset)for(const key of ['action','fav','learnStep','mask','answer','filter','observe','playChoice','paperId','paperMode','paperRemove','readLine','wordKind','wordChoice','wordPicture','studioStamp','studioTone','studioCell','rhythmMode','rhythmTurn','anthologyCol','anthologyBucket','anthologyAuthor','anthologyPage','bookGroup','bookCol','bookChapter','bookPage','bookRead','bookDensity','bookResume','bookSeason'])if(active.dataset[key]!==undefined){focusSelector=`[data-${key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${CSS.escape(active.dataset[key])}"]`;break;}
  const shared={data:world,poems,card,landscape,icon};
  const contents={
   studio:()=>Studio.view({work:studioSession().work,poems,selected:studioStamp,slot:studioSlot,age:state.age,canUndo:studioSession().canUndo,canRedo:studioSession().canRedo,cardPinyin:studioCardPinyin}),
   home:()=>state.age==='2–3'?Nursery.home({storageIssue:store.issue}):home(),
   words:()=>Words.gallery({poems,query:wordQuery,kind:wordKind,age:state.age}),
   word:()=>Words.detail({id:selectedWord,poems,choice:wordChoice,pictureChoice:wordPictureChoice,age:state.age}),
   paper:()=>Paper.view({config:paperState,poems,nursery:Nursery,guides:Companions,lexicon:Words,anthology:anthologyItems,anthologyQuery:paperAnthologyQuery,includeNotes:paperAnthologyNotes,noteForItem:paperNoteForItem}),
   nursery:()=>Nursery.home({storageIssue:store.issue}),
   play:()=>Nursery.view({id:selectedPlay,poems,stage:playStage,choice:playChoice}),
   explore:()=>explore(),
   favorites:()=>explore(true),
   learn,practice,growth,puzzle:puzzleView,
   trails:()=>Trails.view({id:selectedTrail,state,poems,landscape}),
   world:()=>WorldViews.gallery({...shared,mode:worldMode}),
   poet:()=>WorldViews.poet({...shared,name:selectedAuthor,anthologyItems}),
   image:()=>WorldViews.image({...shared,id:selectedImage,selection:comparisons[selectedImage]}),
   book:()=>Book.view({items:anthologyItems,state:bookState,age:state.age,filterQuery:bookFilter,density:bookDensity,exportPinyin:bookExportPinyin,exportNotes:bookExportNotes,bookmark:bookBookmark}),
   anthology:()=>Anthology.gallery({items:anthologyItems,state:anthologyFilter,age:state.age}),
   'anthology-poem':()=>{const item=Anthology.find(anthologyItems,anthologyId);return Anthology.detail({item,items:anthologyItems,showPinyin:anthologyPinyin,showBreaks:anthologyBreaks,slowSpeech:anthologySlow??state.preferences.slowSpeech,speechRateId:anthologyRateId||activeSpeechRateId(),age:state.age,speechPhase:speechState.phase,speechKey:speechState.key,rhythm:Rhythm,worldAuthors:worldAuthorNames,bookContext:activeBookRef?Book.readingContext(anthologyItems,{...activeBookRef,poemId:anthologyId}):null,pronunciationHtml:Pronunciation.viewAnthology({item,age:state.age,curatedPoems:poems}),appreciationHtml:Appreciation?.viewForItem?Appreciation.viewForItem({item,poems,world,age:state.age}):'',exportNotes:anthologyExportNotes});},
  };
  $('#app').innerHTML=`${sidebar()}<div class="workspace">${header()}<main id="main" tabindex="-1">${contents[currentPage]()}</main></div>`;
  enrichView();
  if(wordGameWasOpen&&$('#word-game'))$('#word-game').open=true;
  if(pictureGameWasOpen&&$('#word-picture-game'))$('#word-picture-game').open=true;
  if(guideWasOpen&&$('#reading-guide'))$('#reading-guide').open=true;
  if(pronWasOpen&&$('#pron-panel'))$('#pron-panel').open=true;
  if(rhythmPanelOpen&&$('#rhythm-panel'))$('#rhythm-panel').open=true;
  if(appreciationBoxOpen&&$('#appreciation-poem-box'))$('#appreciation-poem-box').open=true;
  if(studioFilesOpen&&$('.studio-files'))$('.studio-files').open=true;
  if(studioPickerOpen&&$('.studio-scene-picker'))$('.studio-scene-picker').open=true;
  if(bookDrawerOpen&&$('.book-toc-drawer'))$('.book-toc-drawer').open=true;
  paintSpeech();
  const label={puzzle:'诗句拼图',world:'诗词大世界',poet:selectedAuthor,image:world.images.find(image=>image.id===selectedImage)?.name,learn:getPoem(current).title,trails:Trails.find(selectedTrail).title,nursery:'亲子小院',play: Nursery.find(selectedPlay).title,paper:'纸上陪伴卡',studio:'诗境小画坊',words:'词语小抽屉',word:Words.entry(getPoem(selectedWord)).term,anthology:'唐诗宋词藏书阁',book:'诗文目录','anthology-poem':Anthology.find(anthologyItems,anthologyId)?.title||'唐诗宋词藏书阁'}[currentPage];
  document.title=`${label?label+' · ':''}诗屿 · 孩子的第一座诗词小岛`;
  if(focusSelector){
   const replacement=(inRhythmPanel&&$('#rhythm-panel')?.querySelector(focusSelector))||$(focusSelector);
   if(replacement&&!replacement.disabled){if(editing){replacement.value=editing.value;replacement.setSelectionRange(editing.start,editing.end);}replacement.focus({preventScroll:true});}
   else if(replacement?.disabled||inRhythmPanel){const fallback=[$('#rhythm-panel .rhythm-turn-status'),$('#rhythm-panel [data-action="rhythm-next"]')].find(el=>el&&!el.disabled);if(fallback)fallback.focus({preventScroll:true});}
  }
  if(currentPage==='studio'&&focusSelector&&document.activeElement===document.body){$('.studio-instruction').setAttribute('tabindex','-1');$('.studio-instruction').focus({preventScroll:true});}
 }
 async function copyPageLink(){
  const url=new URL(location.href);url.search='';url.hash=Router.encode(routeState());
  try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url.href);toast('本机直达链接已复制，可在运行诗屿的这台电脑上重访。');return;}}catch{}
  const dialog=$('#settings-dialog');
  dialog.innerHTML=`<div class="dialog-top"><h2 id="settings-title">把这一页收好</h2><button class="icon-button" data-action="close-settings" aria-label="关闭链接窗口">${icon('close')}</button></div><p class="link-explanation">这是本机直达链接，可在运行诗屿的同一台电脑上打开。选中后复制，或保存在浏览器书签里。</p><input id="copy-address" class="copy-address" readonly aria-label="本机直达链接" value="${esc(url.href)}">`;
  if(!dialog.open)dialog.showModal();$('#copy-address').focus();$('#copy-address').select();
 }
 async function savePaper(){
  if(!paperState.ids.length)return;
  const config={...paperState,ids:[...paperState.ids]},button=$('[data-action="paper-save"]');
  button.disabled=true;
  try{
   const response=await fetch('./paper.css');if(!response.ok)throw new Error('paper-style');
   const html=Paper.exportDocument(config,{poems,nursery:Nursery,guides:Companions,lexicon:Words,anthology:anthologyItems,includeNotes:paperAnthologyNotes,noteForItem:paperNoteForItem,css:await response.text()});
   const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'})),link=document.createElement('a');
   link.href=url;link.download=config.mode==='family'?'诗屿-亲子陪伴卡.html':config.mode==='guide'?'诗屿-分龄陪读卡.html':config.mode==='words'?'诗屿-词语小卡.html':config.mode==='anthology'?'诗屿-藏书阁共读卡.html':'诗屿-诗文阅读卡.html';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   toast('离线卡片已保存。用浏览器打开，可从菜单打印或另存 PDF。');
  }catch{toast('卡片暂时没有保存成功。请重试，或检查离线资源后再保存。');}
  finally{if(button.isConnected)button.disabled=!paperState.ids.length;}
 }
 function settings(){
  stopSpeech();
  const d=$('#settings-dialog');
  const backup=!!store.backup();
  const hasRecovery=Boolean(store.recoveryKey&&browserStorage?.getItem?.(store.recoveryKey));
  const storageDiag=(store.issue||hasRecovery)?`<div class="storage-diag" role="status"><p>${store.issue==='recovered'||(hasRecovery&&store.issue!=='blocked')?'检测到一份未能直接读取的旧足迹，原始内容已单独留存在本浏览器中，不会影响当前学习。':store.issue==='blocked'?'当前浏览器存储空间已满或写入受限，无法继续写入进度或留存原足迹。请先导出当前进度并清理空间。':'当前浏览器本地存储暂时不可用，进度仅保留在当前页面，关闭前请先导出备份。'}</p>${hasRecovery?'<button class="btn secondary" data-action="export-recovery">导出留存的原足迹文本</button>':''}</div>`:'';
  const hasAndroidSafeArea=typeof window.ShiyuAndroid?.isSafeAreaEnabled==='function';
  let androidSafeAreaOn=true;
  if(hasAndroidSafeArea){try{androidSafeAreaOn=Boolean(window.ShiyuAndroid.isSafeAreaEnabled());}catch{androidSafeAreaOn=true;}}
  const currentRateId=activeSpeechRateId();
  const rateSection=`<div class="rate-tools"><p class="rate-tools-label">朗读语速（适配手机中文语音）</p><div class="rate-options" role="group" aria-label="朗读语速">${Speech.rates.map(r=>`<button type="button" data-speech-rate="${r.id}" class="${currentRateId===r.id?'active':''}" aria-pressed="${currentRateId===r.id}"><strong>${esc(r.shortLabel)}</strong><small>${esc(r.note)}</small></button>`).join('')}</div><div class="rate-preview-row"><button type="button" class="btn secondary" data-action="speech-rate-preview">试听当前语速</button><small>试听不会增加学习足迹。</small></div>${hasAndroidSafeArea?`<div class="android-shell-setting"><label class="android-toggle-row" for="android-safe-area"><input id="android-safe-area" type="checkbox"${androidSafeAreaOn?' checked':''}> <span>Android 15 全面屏安全区留白</span></label><small>开启时自动避开状态栏、导航栏与刘海区；关闭后为全屏沉浸显示（仅在安卓客户端生效）。</small></div>`:''}</div>`;
  d.innerHTML=`<div class="dialog-top"><div><span class="eyebrow">GROW AT YOUR OWN PACE</span><h2 id="settings-title">按自己的节奏长大</h2></div><button class="icon-button" data-action="close-settings" aria-label="关闭设置">${icon('close')}</button></div>
   <p>孩子的年龄段</p><div class="age-options">${L.ages.map((a,i)=>`<button data-age="${a}" class="${state.age===a?'active':''}"><strong>${a} 岁</strong><small>${['家长陪玩 · 听说与动作','亲子听读 · 默认拼音','自主发现 · 阅读理解','诗意探索 · 深入感受'][i]}</small></button>`).join('')}</div>
   <p class="settings-help">年龄用于调整默认拼音、推荐难度与学习小路。所有诗词和小路都可以自由探索。</p>
   ${rateSection}
   <div class="settings-note"><h3>${icon('heart',18)} 给陪伴孩子的你</h3><p>2–3 岁以家长共读、指认和动作游戏为主，想停就停，不要求识字、答题或背诵。较大孩子可每次读一小段。先听、再聊，不急着背。孩子会背后，点击自评按钮记录；下次温习会按 1、3、7、14、30 天的间隔提醒。</p><p>语音由浏览器与系统提供。部分系统语音需要联网；没有中文语音时，会提醒你使用拼音自主跟读。本应用不录音，不采集孩子的身份信息。</p></div>
   <div class="data-tools"><h3>把小小足迹好好保存</h3><p>进度保存在此浏览器。更换浏览器或清理数据前，请先导出备份。</p><div><button class="btn secondary" data-action="export">${icon('download',17)} 导出足迹</button><label class="btn secondary file-button">${icon('upload',17)} 导入足迹<input id="import-file" type="file" accept="application/json,.json"></label></div><small>${storageOK?'本地存储可用':'存储不可用，请及时导出当前进度'}</small>${storageDiag}
    <details class="reset-tools"><summary>重新开始与恢复</summary><p>重新开始会在当前浏览器保留一份可恢复备份。再次重置会替换这份备份，建议先导出。</p><button class="btn secondary" data-action="prepare-reset">备份足迹，重新开始</button>${backup?'<button class="btn secondary" data-action="restore-reset">恢复上次重置的足迹</button>':''}</details>
   </div>
   <div class="credits"><strong>关于诗屿 · 共读版 v${RELEASE}</strong><p>${poems.length} 首精选诗文来自本地「诗韵」项目及其 chinese-poetry 上游资源；新编白话讲解、互动与插画由诗屿项目提供。部分诗文采用通行本校订，来源记录及修改明细可追溯。</p><p>中文拼音供启蒙辅助；古诗中的多音字及异文建议结合教师讲解。授权及来源见项目 THIRD_PARTY_NOTICES.md。</p></div>`;
  if(!d.open)d.showModal();
  if(window.OfflineApp){d.querySelector('.data-tools').insertAdjacentHTML('beforebegin',OfflineApp.details());OfflineApp.paint();}
 }
 function paintSpeech(){
  const active=['preparing','playing'].includes(speechState.phase),key=speechState.key||'';
  const mainButton=$('[data-action="speak"],[data-action="play-speak"]');
  if(mainButton){mainButton.innerHTML=icon(active?'close':'volume',18)+' '+(active?(speechState.phase==='preparing'?'准备朗读，点击停止':'停止朗读'):(mainButton.dataset.action==='play-speak'?'听这一句':'听小青读诗'));mainButton.setAttribute('aria-pressed',String(active));}
  const anthologySpeak=$('[data-action="anthology-speak"]');
  if(anthologySpeak){const item=Anthology.find(anthologyItems,anthologyId),isSongCi=item?.form==='宋词',isProse=['蒙学','古文'].includes(item?.form);anthologySpeak.textContent=active?(speechState.phase==='preparing'?'准备朗读，点击停止':'停止朗读'):(isSongCi?'朗读全词':isProse?'朗读全文':'听全诗朗读');anthologySpeak.setAttribute('aria-pressed',String(active));}
  document.querySelectorAll('[data-poem-line]').forEach(row=>{
   const index=Number(row.dataset.poemLine),on=active&&key==='line:'+index,button=row.querySelector('[data-read-line],[data-anthology-read-line]');
   row.classList.toggle('speech-current',on&&speechState.phase==='playing');row.classList.toggle('speech-pending',on&&speechState.phase==='preparing');
   if(button){button.innerHTML=icon(on?'close':'volume',17);button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',on?`停止第${index+1}句朗读`:`听第${index+1}句：${button.dataset.lineText}`);}
  });
  const rhythmSpeak=$('[data-action="rhythm-speak"]');
  if(rhythmSpeak){
   const p=getPoem(current),cleanRhythm=Rhythm.normalize(rhythm,p);
   const on=active&&key==='line:'+cleanRhythm.turn;
   rhythmSpeak.textContent=on?'停止朗读':'听这一句';
   rhythmSpeak.setAttribute('aria-pressed',String(on));
  }
  const note=$('.speech-status');
  if(note){let text=currentPage==='anthology-poem'?'点诗句旁的喇叭，可以只听一句。朗读由设备提供，不录音也不计分。':'点诗句旁的喇叭，可以只听一句。朗读由设备提供。';
   if(active){const subject=key.startsWith('line:')?`第 ${Number(key.slice(5))+1} 句`:'这首诗';text=speechState.phase==='preparing'?`正在准备${subject}，可以随时停止。`:`正在读${subject}，不急着跟上，听一听就好。`;}
   else if(speechState.phase==='unavailable')text='设备暂时没有可用的中文朗读。可以请家长代读，或打开拼音自主读。';
   else if(speechState.phase==='error')text='这次朗读没有成功。可以自己读，或请家长读一句。';
   else if(speechState.completedKey)text='声音读完啦，可以自己轻轻读一遍。';
   note.textContent=text;note.dataset.phase=speechState.phase;
  }
 }
 function speechChanged(status){speechState=status;speaking=['preparing','playing'].includes(status.phase);paintSpeech();if(status.phase==='unavailable')toast('设备暂时没有可用的中文朗读，可以由家长代读或打开拼音。');if(status.phase==='error')toast('这次朗读没有成功，可以自己读，或请家长读一句。');}
 function speak(text,key='poem',ratePref=activeSpeechRateId()){
  if(speaking&&(speechState.key===key||key==='poem')){stopSpeech();return;}
  const p=getPoem(current);
  const opts=typeof ratePref==='string'&&Speech.isRateId(ratePref)?{key,rateId:ratePref}:{key,slow:ratePref!==false};
  return speechReader.play(typeof text==='string'?text:`${p.title}。${p.author}。${p.lines.join('')}`,opts);
 }
 $('#app').addEventListener('submit',e=>{if(e.target.id==='global-search'){e.preventDefault();query=new FormData(e.target).get('search')||'';theme='全部';level=0;nav('explore');}});
 document.addEventListener('click',e=>{
  if(e.target.closest('a.skip')){e.preventDefault();$('#main').focus();return;}
  const b=e.target.closest('button,a.brand');if(!b)return;
  if(b.matches('a.brand')){e.preventDefault();return nav('home');}
  const d=b.dataset;
  if(d.studio)return openStudio(d.studio);
  if(d.anthology&&Anthology.find(anthologyItems,d.anthology)){activeBookRef=null;anthologyId=d.anthology;return nav('anthology-poem');}
  if(d.anthologyCol){anthologyFilter=Anthology.normalizeFilter({...anthologyFilter,collection:d.anthologyCol,author:'全部',form:'全部',page:1},anthologyItems);return render();}
  if(d.anthologySearch!==undefined){activeBookRef=null;anthologyFilter=Anthology.normalizeFilter({query:d.anthologySearch},anthologyItems);return nav('anthology');}
  if(d.anthologyBucket){anthologyFilter=Anthology.normalizeFilter({...anthologyFilter,bucket:d.anthologyBucket,page:1},anthologyItems);return render();}
  if(d.anthologyAuthor){anthologyFilter=Anthology.normalizeFilter({...anthologyFilter,author:anthologyFilter.author===d.anthologyAuthor?'全部':d.anthologyAuthor,page:1},anthologyItems);return render();}
  if(d.anthologyPage!==undefined){const targetPage=Number(d.anthologyPage);if(Number.isInteger(targetPage)&&targetPage>=1){anthologyFilter=Anthology.normalizeFilter({...anthologyFilter,page:targetPage},anthologyItems);render();window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});}return;}
  if(d.anthologyReadLine!==undefined){const index=Number(d.anthologyReadLine),item=Anthology.find(anthologyItems,anthologyId);if(item&&Number.isInteger(index)&&index>=0&&index<item.lines.length)return speak(item.lines[index],'line:'+index,anthologyRateId||activeSpeechRateId());return;}
  if(d.anthologyPoet){activeBookRef=null;anthologyFilter=Anthology.normalizeFilter({author:d.anthologyPoet,collection:'all',page:1},anthologyItems);return nav('anthology');}
  if(d.bookGroup){bookFilter='';bookState=Book.normalizeState({...bookState,group:d.bookGroup,chapter:'',page:1},anthologyItems);return render();}
  if(d.bookCol){bookFilter='';bookState=Book.normalizeState({...bookState,collection:d.bookCol,chapter:'',page:1},anthologyItems);return render();}
  if(d.bookChapter){bookFilter='';bookState=Book.normalizeState({...bookState,chapter:d.bookChapter,page:1},anthologyItems);return render();}
  if(d.bookDensity){bookDensity=d.bookDensity==='compact'?'compact':'detail';return render();}
  if(d.bookPage!==undefined){const targetPage=Number(d.bookPage);if(Number.isInteger(targetPage)&&targetPage>=1){bookState=Book.normalizeState({...bookState,page:targetPage},anthologyItems);render();window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});}return;}
  if(d.bookResume){const ctx=Book.readingContext(anthologyItems,{group:bookBookmark?.group||bookState.group,collection:bookBookmark?.collection||bookState.collection,chapter:bookBookmark?.chapterId||bookState.chapter,poemId:d.bookResume});if(ctx){const item=Anthology.find(anthologyItems,d.bookResume);recordBookBookmark(ctx,item);activeBookRef={group:ctx.group,collection:ctx.collection,chapter:ctx.chapter.id};bookState=Book.normalizeState({group:ctx.group,collection:ctx.collection,chapter:ctx.chapter.id,page:Math.floor(ctx.index/Book.PAGE_SIZE)+1},anthologyItems);anthologyId=d.bookResume;return nav('anthology-poem');}return;}
  if(d.bookRead){const ctx=Book.readingContext(anthologyItems,{group:bookState.group,collection:bookState.collection,chapter:bookState.chapter,poemId:d.bookRead});if(ctx){const item=Anthology.find(anthologyItems,d.bookRead);recordBookBookmark(ctx,item);activeBookRef={group:ctx.group,collection:ctx.collection,chapter:ctx.chapter.id};bookState=Book.normalizeState({group:ctx.group,collection:ctx.collection,chapter:ctx.chapter.id,page:Math.floor(ctx.index/Book.PAGE_SIZE)+1},anthologyItems);anthologyId=d.bookRead;return nav('anthology-poem');}return;}
  if(d.bookBack!==undefined){bookState=Book.normalizeState({...bookState,chapter:d.bookBack||bookState.chapter},anthologyItems);activeBookRef=null;return nav('book');}
  if(d.bookSeason){bookFilter='';bookState=Book.normalizeState({group:'season',collection:'all',chapter:d.bookSeason,page:1},anthologyItems);activeBookRef=null;return nav('book');}
  if(d.paperAnthology){const entry=Anthology.find(anthologyItems,d.paperAnthology);if(entry){const nextIds=paperState.mode==='anthology'&&paperState.ids.length<4?[...new Set([...paperState.ids,entry.id])]:[entry.id];paperState=Paper.normalize({mode:'anthology',ids:nextIds,pinyin:anthologyPinyin},poems,Nursery.activities,anthologyItems);paperAnthologyQuery='';return nav('paper');}return;}
  if(d.paperBookChapter){const chList=Book.chapters(anthologyItems,{group:bookState.group,collection:bookState.collection}),activeChapter=chList.find(c=>c.id===d.paperBookChapter)||chList.find(c=>c.id===bookState.chapter)||chList[0];if(activeChapter){const filteredItems=bookFilter.trim()?Book.filterChapterItems(activeChapter.items,bookFilter):activeChapter.items;const totalPages=Math.max(1,Math.ceil(filteredItems.length/Book.PAGE_SIZE));const cleanPage=Math.min(totalPages,Math.max(1,bookState.page));const offset=(cleanPage-1)*Book.PAGE_SIZE;const ids=filteredItems.slice(offset,offset+Book.PAGE_SIZE).slice(0,4).map(x=>x.id);if(ids.length){paperState=Paper.normalize({mode:'anthology',ids,pinyin:bookExportPinyin},poems,Nursery.activities,anthologyItems);paperAnthologyQuery='';return nav('paper');}}return;}
  if(d.paperRemove){paperState=Paper.normalize({...paperState,ids:paperState.ids.filter(id=>id!==d.paperRemove)},poems,Nursery.activities,anthologyItems);return render();}
  if(d.studioStamp&&(d.studioStamp==='erase'||Object.hasOwn(Studio.stamps,d.studioStamp))){studioStamp=d.studioStamp;return paintStudio();}
  if(d.studioTone&&Object.hasOwn(Studio.tones,d.studioTone)){studioSession().apply({type:'tone',tone:d.studioTone});return paintStudio();}
  if(d.studioCell!==undefined){const index=Number(d.studioCell);if(!Number.isInteger(index)||index<0||index>8)return;studioSlot=index;studioSession().apply({type:'place',index,symbol:studioStamp==='erase'?null:studioStamp});return render();}
  if(d.word)return openWord(d.word);
  if(d.wordKind&&Words.kinds.includes(d.wordKind)){wordKind=d.wordKind;return render();}
  if(d.wordPicture!==undefined){const g=Words.pictures.game(selectedWord),choice=Number(d.wordPicture);if(g.available&&Number.isInteger(choice)&&choice>=0&&choice<g.options.length){wordPictureChoice=choice;return render();}return;}
  if(d.wordChoice!==undefined){const g=Words.game(getPoem(selectedWord)),choice=Number(d.wordChoice);if(g.available&&Number.isInteger(choice)&&choice>=0&&choice<g.options.length){wordChoice=choice;return render();}return;}
  if(d.wordPoem)return openPoem(d.wordPoem,1);
  if(d.wordPaper){paperState=Paper.normalize({mode:'words',ids:[d.wordPaper]},poems,Nursery.activities,anthologyItems);return nav('paper');}
  if(d.page){if(state.age==='2–3'&&d.page==='practice')return nav('nursery');if(['explore','favorites'].includes(d.page)){query='';theme='全部';level=0;}if(d.page==='trails')selectedTrail=Trails.recommend(state.age).id;if(['book','anthology'].includes(d.page))activeBookRef=null;return nav(d.page);}
  if(d.trail&&Trails.find(d.trail)){selectedTrail=d.trail;return nav('trails');}
  if(d.trailPuzzle)return openPuzzle(d.trailPuzzle,true);
  if(d.guidePaper&&Companions.entries[d.guidePaper]){paperState=Paper.normalize({mode:'guide',ids:[d.guidePaper],age:guideAge},poems,Nursery.activities,anthologyItems);return nav('paper');}if(d.paperMode){paperAnthologyQuery='';paperState=Paper.normalize({mode:d.paperMode,age:state.age},poems,Nursery.activities,anthologyItems);return nav('paper');}if(d.paperPoem&&poems.some(p=>p.id===d.paperPoem)){paperState=Paper.normalize({mode:'poem',ids:[d.paperPoem],pinyin:showPinyin},poems,Nursery.activities,anthologyItems);return nav('paper');}if(d.paperActivity&&Nursery.find(d.paperActivity)){paperState=Paper.normalize({mode:'family',ids:[d.paperActivity]},poems,Nursery.activities,anthologyItems);return nav('paper');}if(d.play&&Nursery.find(d.play)){selectedPlay=d.play;playStage=0;playChoice=null;current=Nursery.find(d.play).poem;return nav('play');}if(d.readLine!==undefined){const index=Number(d.readLine),p=getPoem(current);if(step!==2&&Number.isInteger(index)&&index>=0&&index<p.lines.length)return speak(p.lines[index],'line:'+index);return;}if(d.rhythmMode&&Rhythm.modes.includes(d.rhythmMode)){rhythm=Rhythm.normalize({...rhythm,mode:d.rhythmMode},getPoem(current));return render();}if(d.rhythmTurn!==undefined){const p=getPoem(current),index=Number(d.rhythmTurn);if(Number.isInteger(index)&&index>=0&&index<p.lines.length){rhythm=Rhythm.normalize({...rhythm,turn:index},p);return render();}return;}if(d.playChoice!==undefined&&[0,1].includes(Number(d.playChoice))){playChoice=Number(d.playChoice);return render();}if(d.worldMode){worldMode=d.worldMode==='images'?'images':'poets';return nav('world');}
  if(d.poet&&world.authors.some(author=>author.name===d.poet)){selectedAuthor=d.poet;return nav('poet');}
  if(d.image&&world.images.some(image=>image.id===d.image)){selectedImage=d.image;return nav('image');}
  if(d.open){openPoem(d.open,Number(d.step||0));if(d.observationFocus){const target=$('#family-observation');target.focus({preventScroll:true});target.scrollIntoView({block:'center',behavior:'instant'});}return;}
  if(d.observe&&poems.some(p=>p.id===d.observe)){const previous=record(d.observe),done=!previous.observation?.done;state.records[d.observe]={...previous,observation:{done,on:done?today():null,at:store.stamp(state)}};if(done&&!state.visits.includes(today()))state.visits.push(today());const saved=save();render();return toast(saved?(done?'这次生活里的小发现，已经记下啦。':'这次观察记录已撤回，随时可以重新记下。'):'观察记录暂存在本页，请在设置中导出备份。');}
  if(d.theme){query='';theme=d.theme;level=0;return nav('explore');}
  if(d.filter){theme=d.filter;return render();}
  if(d.fav){state.favoriteChanges[d.fav]={selected:!state.favorites.includes(d.fav),at:store.stamp(state)};state.favorites=Object.keys(state.favoriteChanges).filter(id=>state.favoriteChanges[id].selected);save();render();return;}
  if(d.learnStep!==undefined){stopSpeech();step=Number(d.learnStep);quizChoice=null;quizChecked=false;remember();return render();}
  if(d.mask!==undefined){mask=Number(d.mask);revealed={};return render();}
  if(d.reveal){const [i,j]=d.reveal.split(',').map(Number);revealed[i]=[...(revealed[i]||[]),j];$('#poem-lines').innerHTML=poemLines(getPoem(current));return;}
  if(d.answer!==undefined){quizChoice=Number(d.answer);return render();}
  if(d.speechRate&&Speech.isRateId(d.speechRate)){speechRateId=d.speechRate;try{window.ShiyuAndroid?.setSpeechRateId?.(speechRateId);}catch{}preferences({slowSpeech:['gentle','slow'].includes(speechRateId)});render();return settings();}
  if(d.age){state.age=d.age;guideAge=d.age;preferences({pinyin:'auto'});selectedTrail=Trails.recommend(state.age).id;daily=pickDaily();showPinyin=defaultPinyin();render();return settings();}
  if(d.pick!==undefined){const index=Number(d.pick);if(!puzzle.order.includes(index)||puzzle.selected.includes(index))return;puzzle.selected.push(index);puzzle.checked=false;remember('puzzle');render();$('.puzzle-tile')?.focus({preventScroll:true});return;}
  if(d.unpick!==undefined){puzzle.selected.splice(Number(d.unpick),1);puzzle.checked=false;remember('puzzle');render();$('.puzzle-tile')?.focus({preventScroll:true});return;}
  switch(d.action){
   case'studio-save':return studioDownload('svg');
   case'studio-card':return studioDownload('card');
   case'studio-draft':return studioDownload('draft');
   case'studio-undo':studioSession().undo();return render();
   case'studio-redo':studioSession().redo();return render();
   case'studio-remove':studioSession().apply({type:'place',index:studioSlot,symbol:null});return render();
   case'studio-clear':studioSession().apply({type:'clear'});return render();
   case'studio-sample':studioSession().apply({type:'sample'});return paintStudio();
   case'studio-palette':$('.studio-palette h2').setAttribute('tabindex','-1');$('.studio-palette h2').focus();$('.studio-palette').scrollIntoView({block:'start',behavior:'instant'});return;
   case'daily':return openPoem(daily.id);
   case'word-pictures':wordQuery='';wordKind='pictures';return nav('words');
   case'word-clear':wordQuery='';return render();
   case'word-reset':wordQuery='';wordKind='all';return render();
   case'word-picture-next':{const next=Words.pictures.next(selectedWord);if(next){openWord(next.id);if($('#word-picture-game')){$('#word-picture-game').open=true;$('#word-picture-game summary').focus();}}return;}
   case'word-next':{const next=Words.next(selectedWord,poems);if(next){openWord(next.id);if($('#word-game')){$('#word-game').open=true;$('#word-game summary').focus();}}return;}
   case'copy-link':return copyPageLink();case'paper-save':return savePaper();case'paper-print':if(paperState.ids.length){stopSpeech();window.print();}return;
   case'settings':return settings();
   case'offline-check':return window.OfflineApp?.check();
   case'offline-repair':return window.OfflineApp?.repair?.();
   case'offline-update':return window.OfflineApp?.update();
   case'offline-install':return window.OfflineApp?.install();
   case'export-recovery':{const raw=store.recoveryKey?browserStorage?.getItem?.(store.recoveryKey):null;if(!raw)return toast('当前没有留存的原足迹文本。');const url=URL.createObjectURL(new Blob([raw],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=`诗屿-留存原足迹-${today()}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return toast('留存的原足迹文本已导出，可用于核对或手工恢复。');}
   case'search-library':query='';theme='全部';level=0;nav('explore');$('#library-search').focus();return;
   case'close-settings':return $('#settings-dialog').close();
   case'prepare-reset':b.dataset.action='confirm-reset';b.textContent='确认重新开始（会保留备份）';return;
   case'confirm-reset':{const result=store.reset(state);if(!result.saved)return toast('备份或新足迹没有保存成功，已保留现有记录。');state=result.state;daily=pickDaily();showPinyin=defaultPinyin();current=state.lastPoem;nav('home');settings();return toast('已重新开始。原足迹可在这里恢复。');}
   case'restore-reset':{const backup=store.backup();if(!backup)return toast('暂时无法读取备份，请尝试导入已导出的文件。');state=L.importProgress(state,backup,poems,store.stamp(state));const saved=save();render();settings();return toast(saved?'上一次的足迹已恢复，并保留新进度。':'足迹已恢复到本页，请及时导出备份。');}
   case'clear-search':query='';return render();
   case'pinyin':showPinyin=!showPinyin;preferences({pinyin:showPinyin?'on':'off'});return render();
   case'rhythm-breaks':rhythm={...rhythm,showBreaks:!rhythm.showBreaks};return render();
   case'rhythm-open':{const panel=$('#rhythm-panel');if(panel){panel.open=true;panel.scrollIntoView({block:'nearest',behavior:'instant'});panel.querySelector('summary')?.focus({preventScroll:true});}return;}
   case'rhythm-speak':{const p=getPoem(current),cleanRhythm=Rhythm.normalize(rhythm,p);if(step===0&&cleanRhythm.mode!=='off')return speak(p.lines[cleanRhythm.turn],'line:'+cleanRhythm.turn);return;}
   case'rhythm-prev':{const p=getPoem(current);rhythm=Rhythm.normalize({...rhythm,turn:rhythm.turn-1},p);return render();}
   case'rhythm-next':{const p=getPoem(current);rhythm=Rhythm.normalize({...rhythm,turn:rhythm.turn+1},p);return render();}
   case'speech-rate-preview':return speechReader.play('床前明月光，疑是地上霜。',{key:'preview',rateId:activeSpeechRateId()});
   case'speak':return speak();case'play-speak':{const a=Nursery.find(selectedPlay);return speak(getPoem(a.poem).lines[a.line],'nursery:'+selectedPlay);}case'play-next':stopSpeech();playStage=Math.min(2,playStage+1);render();$('#main').focus({preventScroll:true});return;case'play-prev':stopSpeech();playStage=Math.max(0,playStage-1);render();$('#main').focus({preventScroll:true});return;
   case'read-done':stopSpeech();mark('read');step=1;remember();render();return toast('又和一首好诗相遇了，给好奇心一朵小花。');
   case'check-quiz':if(quizChoice===null)return;quizChecked=true;if(quizChoice===getPoem(current).quiz.answer)mark('understood');render();$('.quiz-feedback').setAttribute('tabindex','-1');$('.quiz-feedback').focus({preventScroll:true});return;
   case'retry-quiz':quizChoice=null;quizChecked=false;return render();
   case'to-recite':stopSpeech();step=2;revealed={};remember();return render();
   case'keep-practicing':mask=1;revealed={};render();return toast('不着急。想象诗里的画面，再轻轻读一遍。');
   case'mastered':{state.records[current]=L.completeReview(record(current),today());mark('read');nav('growth');return toast(`一朵记忆小花送给你！下次温习：${record(current).due}`);}
   case'review-next':return openPoem(due()[0]?.id||state.lastPoem,2);
   case'export':{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`诗屿足迹-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return toast('足迹已导出，请收好这份小小成长。');}
   case'resume':{const session=state.session;if(!session)return;if(session.view==='puzzle')return openPuzzle(session.poemId,true);return openPoem(session.poemId,session.step);}
   case'start-puzzle':return openPuzzle($('#puzzle-choose').value);
   case'open-puzzle':return openPuzzle(current);
   case'puzzle-hint':puzzle.hint=!puzzle.hint;remember('puzzle');return render();
   case'restart-puzzle':return openPuzzle(current);
   case'check-puzzle':{const result=L.checkPuzzle(puzzle.selected,getPoem(current).lines.length);if(!result.complete)return;puzzle.checked=true;remember('puzzle');if(result.correct)mark('puzzleSolved');render();$('#puzzle-feedback').focus({preventScroll:true});return;}
   case'anthology-clear':anthologyFilter=Anthology.normalizeFilter({...anthologyFilter,query:'',page:1},anthologyItems);return render();
   case'anthology-reset':anthologyFilter=Anthology.normalizeFilter({},anthologyItems);return render();
   case'anthology-pinyin':anthologyPinyin=!anthologyPinyin;return render();
   case'anthology-breaks':anthologyBreaks=!anthologyBreaks;return render();
   case'anthology-speak':{const item=Anthology.find(anthologyItems,anthologyId);if(item)return speak(`${item.title}。${item.dynasty||(item.collection==='宋词三百首'?'宋':'唐')}，${item.author}。${item.lines.join('')}`,'poem',anthologyRateId||activeSpeechRateId());return;}
   case'anthology-export':{const item=Anthology.find(anthologyItems,anthologyId);if(!item)return;try{const note=anthologyExportNotes&&Appreciation?.forItem?Appreciation.forItem(item,{poems,world}):null;const html=Anthology.exportCard(item,{pinyin:anthologyPinyin,note}),url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download=`诗屿-${item.collection==='宋词三百首'?'宋词':item.collection==='启蒙古文'?'启蒙古文':'唐诗'}-${item.id}.html`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('离线阅读单已保存。用浏览器打开，可打印或另存 PDF。');}catch(error){toast(error.message||'这次保存没有成功，请保留当前页面。');}return;}
   case'book-filter-clear':bookFilter='';bookState=Book.normalizeState({...bookState,page:1},anthologyItems);return render();
   case'book-bookmark-clear':bookBookmark=null;return render();
   case'book-pick':{const chList=Book.chapters(anthologyItems,{group:bookState.group,collection:bookState.collection}),activeChapter=chList.find(c=>c.id===bookState.chapter)||chList[0];const picked=Book.pickFromChapter(activeChapter,bookBookmark?.poemId||'');if(!picked)return;const ctx=Book.readingContext(anthologyItems,{group:bookState.group,collection:bookState.collection,chapter:activeChapter.id,poemId:picked.id});if(ctx){recordBookBookmark(ctx,picked);activeBookRef={group:ctx.group,collection:ctx.collection,chapter:ctx.chapter.id};bookState=Book.normalizeState({group:ctx.group,collection:ctx.collection,chapter:ctx.chapter.id,page:Math.floor(ctx.index/Book.PAGE_SIZE)+1},anthologyItems);anthologyId=picked.id;return nav('anthology-poem');}return;}
   case'book-export':{const chList=Book.chapters(anthologyItems,{group:bookState.group,collection:bookState.collection}),activeChapter=chList.find(c=>c.id===bookState.chapter)||chList[0];if(!activeChapter)return;try{const filteredItems=bookFilter.trim()?Book.filterChapterItems(activeChapter.items,bookFilter):activeChapter.items;const exportChapter={...activeChapter,items:filteredItems};const totalPages=Math.max(1,Math.ceil(filteredItems.length/Book.PAGE_SIZE));const cleanPage=Math.min(totalPages,Math.max(1,bookState.page));const collectionLabel=Book.collections.find(c=>c.id===bookState.collection)?.label||'';const groupLabel=Book.groups.find(g=>g.id===bookState.group)?.label||'';const html=Book.exportBooklet(exportChapter,{page:cleanPage,pinyin:bookExportPinyin,includeNotes:bookExportNotes,noteForItem:item=>Appreciation?.forItem?Appreciation.forItem(item,{poems,world}):null,collectionLabel,groupLabel});const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download=`诗屿-诗集-${activeChapter.id}-第${cleanPage}页.html`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('离线诗集打印本已保存。用浏览器打开，可打印或另存 PDF。');}catch(error){toast(error.message||'这次保存没有成功，请保留当前页面。');}return;}
  }
 });
 document.addEventListener('compositionend',e=>{if(e.target.id==='studio-words')studioWords(e.target);if(e.target.id==='anthology-search'&&e.target.value.slice(0,80)!==anthologyFilter.query)anthologySearch(e.target);if(e.target.id==='book-filter'&&e.target.value.slice(0,60)!==bookFilter)bookFilterUpdate(e.target);if(e.target.id==='paper-anthology-search'&&e.target.value.slice(0,60)!==paperAnthologyQuery)paperAnthologySearch(e.target);});
 document.addEventListener('input',e=>{if(e.target.id==='studio-words'){if(!e.isComposing)studioWords(e.target);return;}if(e.target.id==='anthology-search'){if(!e.isComposing)anthologySearch(e.target);return;}if(e.target.id==='book-filter'){if(!e.isComposing)bookFilterUpdate(e.target);return;}if(e.target.id==='paper-anthology-search'){if(!e.isComposing)paperAnthologySearch(e.target);return;}if(e.target.id==='word-search'){wordQuery=e.target.value;writeRoute(true);render();return;}if(e.target.id==='library-search'){query=e.target.value;writeRoute(true);const list=L.filterPoems(poems,{query,theme,level,favorites:currentPage==='favorites'?state.favorites:null});$('#result-count').textContent=list.length;$('#library-results').innerHTML=list.length?list.map(p=>card(p)).join(''):empty('没有找到这首诗','试试换个关键词，或者选择“全部”主题。');const existingBridge=$('#anthology-search-bridge');if(currentPage!=='favorites'){const bridgeHtml=anthologySearchBridgeHtml(query);if(bridgeHtml){if(existingBridge)existingBridge.outerHTML=bridgeHtml;else $('#library-results').insertAdjacentHTML('afterend',bridgeHtml);}else existingBridge?.remove();}else existingBridge?.remove();}if(e.target.id==='font-size')document.documentElement.style.setProperty('--poem-size',e.target.value+'px');});
 document.addEventListener('change',async e=>{
  if(e.target.id==='book-export-pinyin'){bookExportPinyin=e.target.checked;return;}
  if(e.target.id==='book-export-notes'){bookExportNotes=e.target.checked;return render();}
  if(e.target.id==='anthology-export-notes'){anthologyExportNotes=e.target.checked;return render();}
  if(e.target.id==='anthology-form'){anthologyFilter=Anthology.normalizeFilter({...anthologyFilter,form:e.target.value,page:1},anthologyItems);return render();}
  if(e.target.id==='anthology-theme'){anthologyFilter=Anthology.normalizeFilter({...anthologyFilter,theme:e.target.value,page:1},anthologyItems);return render();}
  if(e.target.id==='anthology-author'){anthologyFilter=Anthology.normalizeFilter({...anthologyFilter,author:e.target.value,page:1},anthologyItems);return render();}
  if(e.target.id==='anthology-slow'){anthologySlow=e.target.checked;return;}
  if(e.target.id==='anthology-rate'){if(Speech.isRateId(e.target.value))anthologyRateId=e.target.value;return;}
  if(e.target.id==='speech-rate'){if(Speech.isRateId(e.target.value)){speechRateId=e.target.value;try{window.ShiyuAndroid?.setSpeechRateId?.(speechRateId);}catch{}preferences({slowSpeech:['gentle','slow'].includes(speechRateId)});render();}return;}
  if(e.target.id==='android-safe-area'){const on=e.target.checked;try{window.ShiyuAndroid?.setSafeAreaEnabled?.(on);}catch{}toast(on?'已开启全面屏安全区留白，自动避开系统栏。':'已关闭安全区留白，切换为全屏沉浸显示。');return;}
  if(e.target.id==='studio-import'){const file=e.target.files?.[0];if(!file)return;try{if(file.size>32000)throw Error('草稿文件过大，请选择画坊导出的 JSON 草稿。');const work=Studio.readDraft(await file.text());const session=studioSessions.get(work.poem)||Studio.session(Studio.initial(work.poem));session.replace(work);studioSessions.set(work.poem,session);openStudio(work.poem);toast('草稿已导入，可以继续画；不合适也可以撤销。');}catch(error){toast(error.message||'这份草稿没有导入，当前画作已保留。');}finally{e.target.value='';}return;}
  if(e.target.id==='studio-card-pinyin'){studioCardPinyin=e.target.checked;return render();}
  if(e.target.id==='guide-age'){if(Companions.ages.includes(e.target.value))guideAge=e.target.value;return render();}
  if(e.target.id==='paper-guide-age'){paperState=Paper.normalize({...paperState,age:e.target.value},poems,Nursery.activities,anthologyItems);return render();}
  if(e.target.dataset.paperId){const id=e.target.dataset.paperId;if(e.target.checked&&paperState.ids.length>=4){e.target.checked=false;return toast('每次最多选四张，可以先取消一张。');}paperState=Paper.normalize({...paperState,ids:e.target.checked?[...paperState.ids,id]:paperState.ids.filter(item=>item!==id)},poems,Nursery.activities,anthologyItems);return render();}
  if(e.target.id==='paper-pinyin'){paperState={...paperState,pinyin:e.target.checked};return render();}
  if(e.target.id==='paper-anthology-notes'){paperAnthologyNotes=e.target.checked;return render();}
  if(e.target.id==='level-select'){level=Number(e.target.value);render();}
  if(e.target.dataset.compare!==undefined){const trail=world.images.find(image=>image.id===selectedImage);if(trail.members.some(member=>member.poemId===e.target.value)){comparisons[selectedImage]=[...(comparisons[selectedImage]||trail.pair)];comparisons[selectedImage][Number(e.target.dataset.compare)]=e.target.value;render();}}
  if(e.target.id==='font-size')preferences({fontSize:Number(e.target.value)});
  if(e.target.id==='slow-speech')preferences({slowSpeech:e.target.checked});
  if(e.target.id==='import-file'){
   const file=e.target.files[0];if(!file)return;
   if(file.size>1024*1024){toast('备份文件太大，请选择诗屿导出的 JSON 文件。');return;}
   try{const raw=JSON.parse(await file.text());if(raw.version!==1||!raw.records||typeof raw.records!=='object'||Array.isArray(raw.records)||!Array.isArray(raw.favorites))throw new Error('format');state=L.importProgress(state,raw,poems,store.stamp(state));const saved=save();render();settings();toast(saved?'足迹已合并，原来的成长记录也保留着。':'足迹已合并到本页，请及时导出备份。');}catch{toast('这份文件暂时读不懂，请选择诗屿导出的有效备份。');}
  }
 });
 $('#settings-dialog').addEventListener('click',e=>{if(e.target===$('#settings-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
 window.addEventListener('pagehide',stopSpeech);
 window.addEventListener('storage',event=>{if(event.key!==KEY)return;const generation=state.resetAt;const result=store.sync(state,event.newValue);state=result.state;storageOK=result.saved;showPinyin=defaultPinyin();daily=pickDaily();document.documentElement.style.setProperty('--poem-size',state.preferences.fontSize+'px');if(generation!==state.resetAt){stopSpeech();currentPage='home';current=state.lastPoem;toast('另一个页面更新了这本足迹，已为你同步。');}render();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopSpeech();return;}if(dateSeed!==L.dayNumber(today())){daily=pickDaily();render();}});
 const locationChanged=()=>{if(location.hash==='#main'){$('#main').focus();writeRoute(true);return;}applyLocation();};
 window.addEventListener('popstate',locationChanged);
 window.addEventListener('hashchange',locationChanged);
 if('scrollRestoration'in history)history.scrollRestoration='manual';
 let speechSynth;try{speechSynth=window.speechSynthesis;}catch{}
 let androidTtsListener=null;
 window.__shiyuAndroidTtsEvent=(event,id)=>{if(androidTtsListener)androidTtsListener(event,id);};
 const nativeSpeechBridge=window.ShiyuAndroid&&typeof window.ShiyuAndroid.speak==='function'?{
  isAvailable:()=>{try{return Boolean(window.ShiyuAndroid.isTtsReady?.());}catch{return false;}},
  speak:(text,{rate,id})=>Boolean(window.ShiyuAndroid.speak(text,rate,id)),
  stop:()=>{try{window.ShiyuAndroid.stopSpeak?.();}catch{}},
  onEvent:fn=>{androidTtsListener=fn;},
 }:null;
 speechReader=window.PoetrySpeech.create({synth:speechSynth,Utterance:window.SpeechSynthesisUtterance,nativeBridge:nativeSpeechBridge,onChange:speechChanged});
 applyLocation(true);
})();

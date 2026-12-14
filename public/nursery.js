(function(root){
 'use strict';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const activities=[
  {id:'goose',poem:'p02',title:'大白鹅，游呀游',word:'白色',symbol:'goose',line:2,question:'大白鹅的羽毛是什么颜色？',choices:['白色','红色'],answer:0,action:'家长用手掌轻轻划水，邀请孩子跟着做；愿意看着也很好。',away:'放下屏幕，找找家里一件白色的东西。',hint:'指一指、点点头，或者说一个字，都可以。'},
  {id:'moon',poem:'p27',title:'月亮像个圆盘',word:'圆圆',symbol:'moon',line:1,question:'哪一个像圆圆的月亮？',choices:['三角形','圆形'],answer:1,action:'家长把双臂围成一个圆，请孩子比一个自己的小圆。',away:'一起用手画圆，说说圆圆的东西。不需要真的看见月亮。',hint:'月亮像盘子是诗人的想象，今天可以先认识一个圆。'},
  {id:'wind',poem:'p26',title:'风来啦，摇一摇',word:'轻轻',symbol:'wind',line:3,question:'风吹过，树叶会怎样？',choices:['轻轻摇','变成石头'],answer:0,action:'两只手当叶子，慢慢摆一摆；家长可以轻声说“风来啦”。',away:'不需要道具，和家人让衣袖轻轻动起来。',hint:'这首诗先选一句感受，不要求孩子理解整首诗。'},
  {id:'fish',poem:'p28',title:'手掌小鱼去旅行',word:'小鱼',symbol:'fish',line:2,question:'莲叶旁边是谁在游？',choices:['小鸟','小鱼'],answer:1,action:'双手合起来当小鱼，向左游，再向右游；不用辨认东南西北。',away:'把一个大靠垫当莲叶，手掌小鱼绕着它轻轻游。',hint:'家长示范一次，再跟着孩子喜欢的方向游。'},
  {id:'rice',poem:'p25',title:'一碗饭，谢谢你',word:'谢谢',symbol:'rice',line:3,question:'米饭来到碗里，谁付出了劳动？',choices:['许多人','小月亮'],answer:0,action:'做一个捧碗的动作，和孩子一起向做饭的人说声谢谢。',away:'吃饭时聊一句“谢谢种粮和做饭的人”，不强迫多吃。',hint:'这里只感受食物和感谢，不要求两岁孩子解释劳动。'},
  {id:'bird',poem:'p29',title:'小鸟飞，再休息',word:'飞飞',symbol:'bird',line:2,question:'哪一种动作像小鸟？',choices:['把手藏起来','张开手臂'],answer:1,action:'在安全的空地张开手臂，慢慢飞一飞，再抱抱自己休息。',away:'家长说“飞飞”或“歇歇”，孩子自己决定做哪个动作。',hint:'不必跳跃、奔跑，也不要求保持一个姿势。'},
  {id:'rain',poem:'p01',title:'小雨落在手心里',word:'滴答',symbol:'rain',line:2,question:'哪一种声音像轻轻的小雨？',choices:['滴答滴答','咚咚咚'],answer:0,action:'家长用指尖轻点自己的手掌，邀请孩子听听轻轻的声音。',away:'不用真的等下雨，给家人表演一次手心里的小雨。',hint:'孩子可以听、看或者模仿，今天不一定要开口说。'},
  {id:'mountain',poem:'p04',title:'小山高，高高看',word:'高高',symbol:'mountain',line:3,question:'哪一种动作像高高的山？',choices:['摸摸脚尖','举起双手'],answer:1,action:'双脚站稳，家长和孩子把手举高；坐着玩也可以。',away:'找找房间里高一点和低一点的东西，不爬家具。',hint:'只借一句诗玩高低，不要求讲出诗里的道理。'},
 ];
 const find=id=>activities.find(a=>a.id===id);
 function picture(type,decorative=false){
  const shapes={
   goose:'<ellipse cx="120" cy="138" rx="59" ry="29" fill="#fffef6"/><path d="M151 129Q181 64 153 63Q125 66 140 87L133 126" fill="#fffef6"/><path d="m163 70 24 8-23 8" fill="#d68b60"/><circle cx="155" cy="72" r="3" fill="#52634a"/><path d="M72 176q50 12 100 0" fill="none" stroke="#83a8a1" stroke-width="6" stroke-linecap="round"/>',
   moon:'<circle cx="120" cy="110" r="59" fill="#f5d893"/><circle cx="100" cy="90" r="10" fill="#e8c77b"/><circle cx="142" cy="123" r="15" fill="#edcf89"/><path d="m37 59 5 10 11 2-9 8 2 12-10-6-10 6 2-12-8-8 12-2z" fill="#fff5ce"/>',
   wind:'<g fill="none" stroke="#83a8a1" stroke-width="9" stroke-linecap="round"><path d="M38 85h115q38 0 21-25"/><path d="M28 116h159"/><path d="M55 147h91q40 0 22 26"/></g><path d="M61 48q38-33 49 0-30 22-49 0" fill="#8aa46b"/>',
   fish:'<ellipse cx="113" cy="114" rx="57" ry="34" fill="#e3ab73"/><path d="m161 114 42-32v64z" fill="#c88f62"/><circle cx="87" cy="108" r="4" fill="#53674d"/><path d="M42 170q75 18 145 0" fill="none" stroke="#91b5ad" stroke-width="6"/><ellipse cx="74" cy="61" rx="37" ry="12" fill="#91aa77"/>',
   rice:'<path d="M54 112h132q-7 72-66 72t-66-72" fill="#91a778"/><path d="M58 108q10-65 40-34 25-52 43 0 36-31 43 34" fill="#fffef4"/><g stroke="#d6d9ba" stroke-width="5" stroke-linecap="round"><path d="m91 90 8 3m22-13 5 8m18 7 8-2"/></g>',
   bird:'<ellipse cx="115" cy="127" rx="48" ry="31" fill="#b5c394"/><path d="M108 130Q62 51 43 87q23 46 65 43M128 131q54-92 77-54-18 50-77 54" fill="#8ea877"/><circle cx="102" cy="120" r="4" fill="#4d6348"/><path d="m74 127-24 8 26 7" fill="#d69d63"/>',
   rain:'<g fill="#d0ddda"><circle cx="92" cy="88" r="27"/><circle cx="126" cy="73" r="35"/><circle cx="162" cy="91" r="27"/><path d="M66 83h120v34H66z"/></g><g stroke="#7fa6aa" stroke-width="9" stroke-linecap="round"><path d="m81 138-5 15m45-10-5 15m45-20-5 15"/></g>',
   mountain:'<path d="m22 177 66-91 40 49 32-76 61 118z" fill="#a6b58e"/><path d="m104 177 56-118 61 118z" fill="#7f9a81"/><circle cx="57" cy="59" r="23" fill="#f0d79c"/>',
  };
  const person=(x,y,arms)=>`<circle cx="${x}" cy="${y}" r="17" fill="#deb58a"/><path d="M${x} ${y+27}v62m-23 30 23-30 23 30M${x} ${y+35}${arms}" fill="none" stroke="#7c9767" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>`;
  Object.assign(shapes,{
   white:'<circle cx="120" cy="110" r="65" fill="#fffef8" stroke="#8d9b81" stroke-width="7"/>',
   red:'<circle cx="120" cy="110" r="65" fill="#cd766a" stroke="#a35b50" stroke-width="7"/>',
   circle:'<circle cx="120" cy="110" r="65" fill="#e4c681"/>',
   triangle:'<path d="m120 35 82 145H38z" fill="#e4c681"/>',
   stone:'<path d="M50 147q-16-44 28-75 48-32 90 9 44 43 20 68-52 35-138-2" fill="#a2aaa0"/>',
   people:person(75,65,'m-30 18 30-18 27 18')+person(166,65,'m-27 18 27-18 29 18'),
   arms:person(120,57,'m-57 7 57-7 57 7'),
   hidden:person(120,57,'m-19 12 19-12 19 12'),
   up:person(120,74,'m-40-40 40 40 40-40'),
   bend:'<circle cx="153" cy="85" r="18" fill="#deb58a"/><path d="m88 105 39-21 26 30-26 43m-39-52 5 66m-5-66-23 63" fill="none" stroke="#7c9767" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>',
   drum:'<path d="M53 85h134v74q-67 36-134 0z" fill="#cc9980"/><ellipse cx="120" cy="85" rx="67" ry="22" fill="#ead6b9" stroke="#a67c65" stroke-width="6"/><path d="m74 37 46 49m44-49-44 49" stroke="#8b765c" stroke-width="8" stroke-linecap="round"/>',
  });
  const label={goose:'白鹅在水上',moon:'圆圆的月亮',wind:'风吹叶子',fish:'莲叶旁的小鱼',rice:'一碗米饭',bird:'张开翅膀的小鸟',rain:'云和雨滴',mountain:'高高低低的山'}[type]||'亲子指认小画';
  return `<svg viewBox="0 0 240 220" ${decorative?'aria-hidden="true" focusable="false"':`role="img" aria-label="${esc(label)}"`}>${shapes[type]||shapes.mountain}</svg>`;
 }
 const choicePictures={'白色':'white','红色':'red','圆形':'circle','三角形':'triangle','轻轻摇':'wind','变成石头':'stone','小鱼':'fish','小鸟':'bird','许多人':'people','小月亮':'moon','张开手臂':'arms','把手藏起来':'hidden','滴答滴答':'rain','咚咚咚':'drum','举起双手':'up','摸摸脚尖':'bend'};
 function home({storageIssue='' }={}){
  return `<div class="page-heading"><span class="eyebrow">LITTLE MOMENTS, SHARED TOGETHER</span><h1>亲子小院，从两岁开始。</h1><p>大人陪着，听一句、指一指、动一动。孩子想停就停，不需要会认字或会背诗。</p></div>${storageIssue?'<p class="storage-notice">足迹暂时无法稳妥保存，请在设置中导出备份。</p>':''}<section class="nursery-welcome"><div><h2>今天，只收集一个小小的喜欢。</h2><p>这些卡片由家长带着玩。先在屏幕上看一眼，再把小动作带到生活里。</p><strong>不计分，不打卡，不把跟着玩当成学会了。</strong></div><div>${picture('goose')}</div></section><div class="nursery-grid">${activities.map(a=>`<button data-play="${a.id}" class="nursery-card">${picture(a.symbol)}<span><small>听一句 · ${a.word}</small><strong>${a.title}</strong><em>和家人一起玩 ↗</em></span></button>`).join('')}</div><section class="nursery-parent"><h2>陪伴的小锦囊</h2><p>家长先读一句，等孩子看看、指指或回应。顺着孩子的兴趣聊一句就好；没有回应也可以结束。这里的分龄是产品建议，不是能力测试。</p><p>画面和声音都可以由家长在生活中代替；不必一直看屏幕。</p><button class="btn secondary" data-page="explore">家长去诗岛选诗 ↗</button></section>`;
 }
 function view({id,poems,stage=0,choice=null}){
  const a=find(id),p=poems.find(p=>p.id===a.poem),line=p.lines[a.line];
  return `<div class="nursery-heading"><button class="text-button" data-page="nursery">← 回到亲子小院</button><span>家长陪玩 · 不计分</span></div><section class="nursery-play"><div class="nursery-play-art">${picture(a.symbol)}<span>${a.word}</span></div><div class="nursery-play-copy"><span class="eyebrow">${['01 / 大人轻轻读','02 / 一起指一指','03 / 把诗带到生活里'][stage]}</span><h1>${a.title}</h1><blockquote>${esc(line)}</blockquote><p class="nursery-source">选自《${esc(p.title)}》 · ${esc(p.author)}</p>${stage===0?`<p>家长先轻轻读这一句，孩子想跟着说一个词也很好。</p><button class="btn primary" data-action="play-speak">听这一句</button><p class="nursery-help">使用设备中文语音。没有声音时，家长读给孩子听就好。</p>`:stage===1?`<h2>${a.question}</h2><div class="nursery-choices">${a.choices.map((text,i)=>`<button data-play-choice="${i}" aria-pressed="${choice===i}">${picture(choicePictures[text],true)}<span>${esc(text)}</span></button>`).join('')}</div><p class="nursery-feedback" role="status">${choice===null?a.hint:choice===a.answer?'你发现啦！也可以请孩子用动作告诉你。':'再看看画，家长可以指一指、示范一下；不必选出答案。'}</p>`:`<h2>现在，放下屏幕玩一玩。</h2><p>${a.action}</p><div class="nursery-away">${a.away}</div><p class="nursery-help">这一段由家长陪着做。没有完成要求，也不会计入已背诵或学习天数。</p>`}<div class="nursery-step-buttons">${stage>0?'<button class="btn secondary" data-action="play-prev">上一步</button>':''}${stage<2?`<button class="btn secondary" data-action="play-next">${stage===0?'去指一指，也可以跳过':'去生活里玩一玩'} ↗</button>`:'<button class="btn primary" data-page="nursery">今天先玩到这里</button>'}</div><details><summary>${p.source.excerpt?'家长看看选读诗文':'家长看看完整诗文'}</summary><p>${p.lines.map(esc).join('<br>')}</p>${p.source.excerpt?`<small>${esc(p.source.excerpt)}</small>`:''}<button class="text-button" data-open="${p.id}">进入诗文学习页 ↗</button></details></div></section>`;
 }
 const api={activities,find,home,view,picture,choicePictures};
 if(typeof module==='object')module.exports=api;else root.PoetryNursery=api;
})(typeof window==='object'?window:globalThis);

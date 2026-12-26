(function(root){
 'use strict';
 const Logic=typeof module==='object'?require('./logic.js'):root.PoetryLogic;
 const PUNCT=/[，。！？、；：“”‘’（）《》·—…,.!?;:\[\]\s]/;
 const esc=value=>String(value==null?'':value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 // Fold diacritics and punctuation so Hanzi and toneless pinyin match uniformly.
 const foldText=value=>String(value==null?'':value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\s·’'，。！？、；：,.!?;:]/g,'').toLowerCase();
 const itemCollection=item=>item?.collection||(String(item?.id||'').startsWith('c')?'启蒙古文':(String(item?.id||'').startsWith('s')?'宋词三百首':'唐诗三百首'));
 const itemDynasty=item=>item?.dynasty||(itemCollection(item)==='宋词三百首'?'宋':'唐');
 function safeAnthologyPool(anthology){
  return Array.isArray(anthology)?anthology.filter(item=>item&&typeof item==='object'&&typeof item.id==='string'):[];
 }
 function renderAnthologyLine(line,pinyinRow,showPinyin){
  if(!showPinyin)return esc(line);
  const pyTokens=Array.isArray(pinyinRow)?pinyinRow:(typeof pinyinRow==='string'&&pinyinRow?pinyinRow.split(/\s+/):[]);
  return Array.from(line).map((ch,j)=>{
   const py=typeof pyTokens[j]==='string'?pyTokens[j]:'';
   if(PUNCT.test(ch)||!py||py===ch)return esc(ch);
   return `<ruby>${esc(ch)}<rt>${esc(py)}</rt></ruby>`;
  }).join('');
 }
 function normalize(value={},poems,activities,anthology=[]){
  const mode=['poem','guide','words','anthology'].includes(value.mode)?value.mode:'family';
  const anthologyPool=safeAnthologyPool(anthology);
  const pool=mode==='family'?activities:mode==='anthology'?anthologyPool:poems;
  const defaults=mode==='family'?activities.slice(0,2).map(a=>a.id):mode==='anthology'?anthologyPool.slice(0,2).map(x=>x.id):poems.slice(0,1).map(p=>p.id);
  const supplied=Array.isArray(value.ids)?value.ids:defaults;
  const ids=[...new Set(supplied.filter(id=>pool.some(item=>item.id===id)))].slice(0,4);
  return{mode,ids,pinyin:!['guide','words'].includes(mode)&&value.pinyin===true,...(mode==='guide'?{age:Logic.ages.includes(value.age)?value.age:'7–9'}:{})};
 }
 function renderAnthologyNote(note){
  if(!note||typeof note!=='object')return `<div class="paper-poem-note"><strong>和家人共读</strong><p>可以一人读一句，或挑最喜欢的一句说说画面；不想读完全篇随时可以停下。</p></div>`;
  const isCurated=note.isCurated===true||(typeof note.tier==='string'&&note.tier.startsWith('curated-'));
  const badge=isCurated?'赏析解读':'阅读导读';
  const summaryHtml=note.summary?`<p class="paper-note-summary">${esc(note.summary)}</p>`:'';
  const highlights=Array.isArray(note.highlights)?note.highlights.filter(h=>h&&typeof h==='object'&&h.word&&h.explain).slice(0,3):[];
  const highlightsHtml=highlights.length?`<ul class="paper-note-highlights">${highlights.map(h=>`<li><strong>${esc(h.word)}：</strong>${esc(h.explain)}</li>`).join('')}</ul>`:'';
  const appHtml=note.appreciation?`<p class="paper-note-appreciation"><strong>赏析：</strong>${esc(note.appreciation)}</p>`:'';
  const promptHtml=note.familyPrompt?`<p class="paper-note-prompt"><strong>共读一问：</strong>${esc(note.familyPrompt)}</p>`:'';
  return `<div class="paper-poem-note paper-anthology-appreciation"><strong class="paper-note-badge">${badge}</strong>${summaryHtml}${highlightsHtml}${appHtml}${promptHtml}</div>`;
 }
 function pages(value,{poems,nursery,guides,lexicon,anthology=[],includeNotes=false,noteForItem=null}){
  const anthologyPool=safeAnthologyPool(anthology);
  const config=normalize(value,poems,nursery.activities,anthologyPool);
  if(config.mode==='family'){
   const cards=config.ids.map(id=>{
    const a=nursery.find(id),p=poems.find(p=>p.id===a.poem);
    return `<article class="paper-family-card"><div class="paper-family-top"><div>${nursery.picture(a.symbol)}</div><div><span>亲子陪伴卡 · ${esc(a.word)}</span><h2>${esc(a.title)}</h2><blockquote>${esc(p.lines[a.line])}</blockquote><p>选自《${esc(p.title)}》 · ${esc(p.author)}</p></div></div><div class="paper-activity"><section><h3>大人读一句，孩子指一指</h3><p>${esc(a.question)}</p><small>${esc(a.hint)} 可以跳过。</small></section><section><h3>一起动一动</h3><p>${esc(a.action)}</p></section><section><h3>放下卡片，去生活里玩</h3><p>${esc(a.away)}</p></section></div><footer>诗屿 · 家长陪伴，不计分${p.source.excerpt?' · 此卡引用节选中的一句。':''}</footer></article>`;
   });
   const sheets=[];for(let i=0;i<cards.length;i+=2)sheets.push(`<section class="paper-sheet paper-family-sheet">${cards.slice(i,i+2).join('')}</section>`);
   return sheets.join('');
  }
  if(config.mode==='words'){
   const cards=config.ids.map(id=>{
    const e=lexicon.entry(poems.find(p=>p.id===id));
    return `<article class="paper-word-card"><span>${lexicon.labels[e.source.kind]}</span><h2>${esc(e.term)}</h2><p class="paper-word-pinyin">${esc(e.phonetics||'请结合原诗阅读')}</p>${lexicon.pictures?.find(id)?`<div class="paper-word-picture">${lexicon.pictures.picture(lexicon.pictures.find(id).symbol)}</div><small class="paper-picture-note">图画为简化示意，请结合原句理解。</small>`:''}<h3>在这首诗的讲解里</h3><p>${esc(e.definition)}</p>${e.source.text?`<blockquote>${lexicon.highlight(e.source.text,e.source.ranges)}</blockquote>`:''}${e.source.notice?`<small>${esc(e.source.notice)}</small>`:''}<footer>《${esc(e.title)}》 · ${esc(e.author)}<br>诗屿启蒙注释 · 释义限当前语境${e.provenance.excerpt&&e.source.kind!=='title'?'<br>此卡引用节选中的一句。':''}</footer></article>`;
   });return cards.length?`<section class="paper-sheet paper-word-sheet">${cards.join('')}</section>`:'';
  }
  if(config.mode==='guide'){
   const cards=config.ids.map(id=>{
    const poem=poems.find(p=>p.id===id),p=guides.plan({poem,age:config.age,poems});
    return `<article class="paper-family-card paper-guide-card"><div class="paper-family-top"><div class="paper-guide-word">${esc(p.word)}</div><div><span>分龄陪读卡 · ${p.age} 岁</span><h2>${esc(poem.title)}</h2><blockquote>${esc(p.quote)}</blockquote><p>${esc(poem.author)} · 一句诗，慢慢聊</p></div></div><div class="paper-activity"><section><h3>先感受这一句</h3><p>${esc(p.first)}</p></section><section><h3>${p.age==='2–3'?'让孩子自己选择':'换个问法，聊一聊'}</h3><p>${esc(p.question)}</p></section><section><h3>不出门，也能玩</h3><p>${esc(p.inside)}</p></section></div><footer>诗屿 · 家长陪伴建议，可跳过，不是能力测评${poem.source.excerpt?'<br>此卡引用节选中的一句。':''}</footer></article>`;
   });
   const sheets=[];for(let i=0;i<cards.length;i+=2)sheets.push(`<section class="paper-sheet paper-family-sheet">${cards.slice(i,i+2).join('')}</section>`);return sheets.join('');
  }
  if(config.mode==='anthology'){
   return config.ids.map(id=>{
    const item=anthologyPool.find(entry=>entry.id===id);
    if(!item)return '';
    const dynasty=itemDynasty(item),collection=itemCollection(item),form=item.form||'古诗';
    const lines=Array.isArray(item.lines)?item.lines:[];
    const linesHtml=lines.map((line,i)=>{
     const pyRow=Array.isArray(item.pinyin)?item.pinyin[i]:'';
     return `<div class="paper-poem-line">${renderAnthologyLine(line,pyRow,config.pinyin)}</div>`;
    }).join('');
    const note=includeNotes===true&&typeof noteForItem==='function'?noteForItem(item):null;
    return `<section class="paper-sheet paper-poem-sheet paper-anthology-sheet"><header><span>诗屿 · 藏书阁纸上共读卡</span><h2>《${esc(item.title)}》</h2><p>${esc(dynasty)} · ${esc(item.author)} · ${esc(form)}${item.theme?' · '+esc(item.theme):''}</p></header><div class="paper-poem-lines${lines.length>8?' paper-anthology-long':''}">${linesHtml}</div>${renderAnthologyNote(note)}<footer>诗文出处：${esc(collection)} · ${collection==='启蒙古文'?'本地古文语料':'poetry.db'} 记录 ${esc(item.sourceId)}<br>诗屿 · 藏书阁自由翻阅纸卡 · 不含学习足迹，不计分</footer></section>`;
   }).join('');
  }
  return config.ids.map(id=>{
   const p=poems.find(p=>p.id===id);
   const lines=p.lines.map((line,i)=>`<div class="paper-poem-line">${config.pinyin?Array.from(line).map((char,j)=>/[\u3400-\u9fff]/.test(char)?`<ruby>${esc(char)}<rt>${esc(p.pinyin[i][j])}</rt></ruby>`:esc(char)).join(''):esc(line)}</div>`).join('');
   return `<section class="paper-sheet paper-poem-sheet"><header><span>诗屿 · 把喜欢的小诗带回日常</span><h2>${esc(p.title)}</h2><p>${esc(p.dynasty)} · ${esc(p.author)}</p></header><div class="paper-poem-lines">${lines}</div><div class="paper-poem-note"><strong>${esc(p.note[0])}</strong><p>${esc(p.note[1])}</p></div><section class="paper-poem-activity"><h3>和家人试试</h3><p>${esc(p.activity)}</p></section><footer>诗文出处：${esc(p.source.collection)} · ${esc(p.source.title)}${p.source.excerpt?`<br>${esc(p.source.excerpt)}`:''}<br>诗屿 · 按自己的节奏，不必急着背会</footer></section>`;
  }).join('');
 }
 function filterAnthologyItems(pool,query){
  const q=foldText(typeof query==='string'?query.slice(0,60):'');
  if(!q)return pool;
  return pool.filter(item=>{
   const firstLine=Array.isArray(item.lines)&&typeof item.lines[0]==='string'?item.lines[0]:'';
   return foldText([item.title||'',item.author||'',item.authorPinyin||'',item.titlePinyin||'',firstLine].join(' ')).includes(q);
  });
 }
 function view({config,poems,nursery,guides,lexicon,anthology=[],anthologyQuery='',includeNotes=false,noteForItem=null}){
  const safeAnthology=safeAnthologyPool(anthology);
  const clean=normalize(config,poems,nursery.activities,safeAnthology);
  const cleanQuery=typeof anthologyQuery==='string'?anthologyQuery.slice(0,60):'';
  const pool=clean.mode==='family'?nursery.activities:poems;
  let anthologyControlsHtml='';
  let selectorHtml='';
  if(clean.mode==='anthology'){
   const selectedItems=clean.ids.map(id=>safeAnthology.find(item=>item.id===id)).filter(Boolean);
   const selectedSet=new Set(clean.ids);
   const matched=filterAnthologyItems(safeAnthology,cleanQuery);
   const visibleItems=[...selectedItems,...matched.filter(item=>!selectedSet.has(item.id)).slice(0,24)];
   const selectedBarHtml=`<div class="paper-selected-bar" aria-label="已选藏书阁作品">${selectedItems.length?selectedItems.map(item=>`<span class="paper-selected-chip"><span>《${esc(item.title)}》· ${esc(item.author)}</span><button type="button" class="paper-selected-remove" data-paper-remove="${esc(item.id)}" aria-label="移出《${esc(item.title)}》">×</button></span>`).join(''):'<span class="paper-selected-empty">尚未选择藏书阁作品，请在下方勾选（最多 4 首）。</span>'}</div>`;
   const filterInputHtml=`<label class="paper-anthology-filter" for="paper-anthology-search"><span>筛选藏书阁作品（唐诗宋词与启蒙古文共 ${safeAnthology.length} 篇）</span><input id="paper-anthology-search" type="search" maxlength="60" value="${esc(cleanQuery)}" placeholder="诗题、篇名、作者或无调拼音" aria-label="筛选藏书阁共读卡"></label>`;
   anthologyControlsHtml=selectedBarHtml+filterInputHtml;
   selectorHtml=visibleItems.map(item=>`<label><input type="checkbox" data-paper-id="${esc(item.id)}" ${clean.ids.includes(item.id)?'checked':''} ${clean.ids.length>=4&&!clean.ids.includes(item.id)?'disabled':''}><span>${esc(item.title)}<small>${esc(item.author)} · ${esc(item.form||'古诗')}</small></span></label>`).join('');
   if(!matched.length&&cleanQuery.trim())selectorHtml+=`<p class="paper-anthology-empty">没有找到符合“${esc(cleanQuery)}”的作品，可清空筛选或试试无调拼音。</p>`;
  }else{
   selectorHtml=pool.map(item=>`<label><input type="checkbox" data-paper-id="${esc(item.id)}" ${clean.ids.includes(item.id)?'checked':''} ${clean.ids.length>=4&&!clean.ids.includes(item.id)?'disabled':''}><span>${esc(clean.mode==='words'?lexicon.entry(item).term:item.title)}${clean.mode!=='family'?`<small>${esc(clean.mode==='words'?'《'+item.title+'》':item.author)}</small>`:''}</span></label>`).join('');
  }
  return `<div class="page-heading"><span class="eyebrow">A LITTLE POETRY, AWAY FROM THE SCREEN</span><h1>把诗意，带到纸上。</h1><p>选几张卡片，和家人慢慢读、慢慢玩。预览和保存不会增加学习记录。</p></div><section class="paper-controls" aria-label="纸卡设置"><div class="paper-mode" role="group" aria-label="卡片类型"><button data-paper-mode="family" aria-pressed="${clean.mode==='family'}">亲子陪伴卡</button><button data-paper-mode="poem" aria-pressed="${clean.mode==='poem'}">诗文阅读卡</button><button data-paper-mode="guide" aria-pressed="${clean.mode==='guide'}">分龄陪读卡</button><button data-paper-mode="words" aria-pressed="${clean.mode==='words'}">词语小卡</button><button data-paper-mode="anthology" aria-pressed="${clean.mode==='anthology'}">藏书阁共读卡</button></div>${anthologyControlsHtml}<fieldset><legend>选择卡片 · 已选 ${clean.ids.length} / 4 张</legend><div class="paper-selector">${selectorHtml}</div></fieldset>${clean.mode==='guide'?`<label class="paper-guide-age">陪读提示年龄 <select id="paper-guide-age">${Logic.ages.map(age=>`<option value="${age}" ${age===clean.age?'selected':''}>${age} 岁</option>`).join('')}</select></label>`:''}${clean.mode==='poem'||clean.mode==='anthology'?`<label class="paper-pinyin"><input type="checkbox" id="paper-pinyin" ${clean.pinyin?'checked':''}> 阅读卡显示拼音</label>`:''}${clean.mode==='anthology'?`<label class="paper-pinyin paper-notes-toggle"><input type="checkbox" id="paper-anthology-notes" ${includeNotes?'checked':''}> 附赏析解读（供家长共读，不计分）</label>`:''}<div class="paper-buttons"><button class="btn primary" data-action="paper-print" ${clean.ids.length?'':'disabled'}>打印 / 另存 PDF</button><button class="btn secondary" data-action="paper-save" ${clean.ids.length?'':'disabled'}>保存离线卡片</button></div><p class="paper-help">建议 A4 纵向、默认缩放。亲子卡和分龄陪读卡每页两张，诗文卡和藏书阁共读卡每页一首，词语卡每页四张。部分内置浏览器不提供打印窗口，可先保存离线 HTML，再用浏览器打开和打印。文件不含学习足迹。</p></section>${clean.ids.length?`<div class="paper-preview" aria-label="纸卡预览">${pages(clean,{poems,nursery,guides,lexicon,anthology:safeAnthology,includeNotes,noteForItem})}</div>`:'<p class="paper-empty" role="status">先选至少一张卡片，再预览、保存或打印。</p>'}`;
 }
 function exportDocument(config,{poems,nursery,guides,lexicon,anthology=[],includeNotes=false,noteForItem=null,css}){
  const safeCSS=String(css).replace(/<\/style/gi,'<\\/style');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>诗屿 · 纸上陪伴卡</title><style>${safeCSS}</style></head><body class="paper-view paper-export"><div class="paper-controls paper-export-help">诗屿 · 离线诗卡。请用浏览器菜单打印或另存 PDF，建议 A4 纵向。此文件不含学习足迹，可以关闭网络后使用。</div><main class="paper-preview">${pages(config,{poems,nursery,guides,lexicon,anthology,includeNotes,noteForItem})}</main></body></html>`;
 }
 const api={normalize,pages,view,exportDocument};
 if(typeof module==='object')module.exports=api;else root.PoetryPaper=api;
})(typeof window==='object'?window:globalThis);

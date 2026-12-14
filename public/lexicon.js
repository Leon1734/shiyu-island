(function(root){
 'use strict';
 const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const Pictures=typeof module==='object'?require('./word-pictures.js'):root.PoetryWordPictures;
 const kinds=['all','pictures','line','title','related'],labels={all:'全部词语',pictures:'看图画',line:'在诗句里',title:'在诗题里',related:'相关讲解'};
 const related={p16:{line:3,parts:['新桃','旧符'],sounds:[3,6],notice:'“桃符”是这里的讲解用语。原句分别写“新桃”和“旧符”，没有连续写出“桃符”二字。'}};
 function ranges(text,term){
  const chars=Array.from(text),needle=Array.from(term),result=[];if(!needle.length)return result;
  for(let i=0;i<=chars.length-needle.length;i++)if(needle.every((c,j)=>chars[i+j]===c)){result.push({start:i,end:i+needle.length});i+=needle.length-1;}
  return result;
 }
 function highlight(text,spans=[]){return Array.from(text).map((c,i)=>`${spans.some(r=>r.start===i)?'<mark class="lex-mark">':''}${esc(c)}${spans.some(r=>r.end===i+1)?'</mark>':''}`).join('');}
 function entry(poem){
  if(!poem||!Array.isArray(poem.note)||!poem.note[0]||!poem.note[1])return null;
  const term=poem.note[0],lineIndex=poem.lines.findIndex(line=>line.includes(term));
  let source,syllables=[];
  if(lineIndex>=0){const spans=ranges(poem.lines[lineIndex],term);source={kind:'line',lineIndex,text:poem.lines[lineIndex],ranges:spans};syllables=(poem.pinyin[lineIndex]||[]).slice(spans[0].start,spans[0].end);}
  else if(poem.title.includes(term)){
   const spans=ranges(poem.title,term),sounds=(poem.titlePinyin||'').trim().split(/\s+/);source={kind:'title',lineIndex:null,text:poem.title,ranges:spans};
   if(sounds.length===Array.from(poem.title).length)syllables=sounds.slice(spans[0].start,spans[0].end);
  }else{
   const spec=related[poem.id],text=spec&&poem.lines[spec.line];
   if(spec&&text&&spec.parts.every(part=>text.includes(part))){
    source={kind:'related',lineIndex:spec.line,text,ranges:spec.parts.flatMap(part=>ranges(text,part)),notice:spec.notice};
    const chars=Array.from(text),word=Array.from(term);if(spec.sounds.length===word.length&&spec.sounds.every((n,i)=>chars[n]===word[i]))syllables=spec.sounds.map(n=>poem.pinyin[spec.line][n]);
   }else source={kind:'related',lineIndex:null,text:null,ranges:[],notice:'这是本诗的补充讲解用语，不在原句中连续出现。请结合原作理解，不做按字找句。'};
  }
  return{id:poem.id,term,definition:poem.note[1],title:poem.title,author:poem.author,source,phonetics:syllables.length===Array.from(term).length&&syllables.every(Boolean)?syllables.join(' '):null,provenance:poem.source};
 }
 const all=poems=>poems.map(entry).filter(Boolean);
 const normalize=text=>String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\s·’']/g,'').toLowerCase();
 function filter(poems,{query='',kind='all'}={}){
  const q=normalize(query.trim());return all(poems).filter(e=>(kind==='all'||(kind==='pictures'?Boolean(Pictures.find(e.id)):e.source.kind===kind))&&(!q||normalize([e.term,e.definition,e.title,e.author,e.source.text||'',e.phonetics||''].join(' ')).includes(q)));
 }
 function game(poem){
  const e=entry(poem);if(!e||e.source.kind!=='line')return{available:false,options:[],correct:-1};
  const wrong=poem.lines.map((text,line)=>({text,line})).filter(item=>item.line!==e.source.lineIndex&&!item.text.includes(e.term)).filter((item,i,items)=>items.findIndex(x=>x.text===item.text)===i).slice(0,2);
  if(wrong.length<2)return{available:false,options:[],correct:-1};
  const options=[{text:e.source.text,line:e.source.lineIndex},...wrong],shift=Number(poem.id.replace(/\D/g,''))%3||0;
  for(let i=0;i<shift;i++)options.push(options.shift());
  return{available:true,options,correct:options.findIndex(item=>item.line===e.source.lineIndex)};
 }
 function next(id,poems){const items=all(poems).filter(e=>e.source.kind==='line');return items[(items.findIndex(e=>e.id===id)+1)%items.length]||null;}
 function card(e){return `<button class="word-card" data-word="${e.id}"><span class="word-kind">${labels[e.source.kind]}${Pictures.find(e.id)?' · 有图解':''}</span>${Pictures.find(e.id)?Pictures.picture(Pictures.find(e.id).symbol,true):''}<strong>${esc(e.term)}</strong><em>${esc(e.phonetics||'请结合原诗阅读')}</em><p>${esc(e.definition)}</p><small>《${esc(e.title)}》 · ${esc(e.author)} <span aria-hidden="true">↗</span></small></button>`;}
 function gallery({poems,query='',kind='all',age}){
  const entries=filter(poems,{query,kind});
  return `<div class="page-heading"><span class="eyebrow">LITTLE WORDS, BIG DISCOVERIES</span><h1>打开诗中的词语小抽屉。</h1><p>在原诗里认识一个词，不急着记住所有意思。这里收着 ${all(poems).length} 条本应用的启蒙注释。</p></div>${age==='2–3'?'<div class="word-young"><p>小小的孩子可以先看图画、听家人读一句，不要求认识这些字或解释词义。</p><button class="text-button" data-page="nursery">去亲子小院看图玩 ↗</button></div>':''}<div class="word-search"><label for="word-search">找一个词</label><input id="word-search" type="search" maxlength="80" value="${esc(query)}" placeholder="词语、诗名、解释或无调拼音，例如 suo li"><button class="text-button" data-action="word-clear">清空</button></div><div class="word-kinds" role="group" aria-label="词语筛选">${kinds.map(k=>`<button data-word-kind="${k}" aria-pressed="${k===kind}">${labels[k]}</button>`).join('')}</div><p class="word-count" role="status">找到 ${entries.length} 条小注释 · 看词和玩找句不会增加学习记录</p><div class="word-grid">${entries.length?entries.map(card).join(''):'<div class="word-empty"><h2>暂时没找到这个词。</h2><p>试试汉字、诗名或不带声调的拼音；也可以换成全部出处。</p><button class="btn secondary" data-action="word-reset">查看全部词语</button></div>'}</div><p class="word-footnote">这是当前精选诗文的启蒙注释合集，不是完整辞书。同一个词在其他语境里可能有别的意思，注音取自当前诗文，可结合教师讲解。</p>`;
 }
 function detail({id,poems,choice=null,pictureChoice=null,age}){
  const poem=poems.find(p=>p.id===id),e=entry(poem);if(!e)return'';const g=game(poem),chosen=Number.isInteger(choice)&&choice>=0&&choice<g.options.length;
  return `<div class="word-detail-heading"><button class="text-button" data-page="words">← 回到词语小抽屉</button><span>${labels[e.source.kind]}</span></div><div class="word-detail-grid"><section class="word-meaning"><span class="eyebrow">ONE WORD INSIDE A POEM</span><h1>${esc(e.term)}</h1><p class="word-phonetics">${esc(e.phonetics||'本条注音暂未收录，请结合原诗阅读')}</p>${Pictures.illustration(id)}<h2>在这首诗的讲解里</h2><p>${esc(e.definition)}</p><div class="word-source"><span>${labels[e.source.kind]}${e.source.kind==='line'?' · 第 '+(e.source.lineIndex+1)+' 句':''}</span>${e.source.text?`<blockquote>${highlight(e.source.text,e.source.ranges)}</blockquote>`:''}${e.source.notice?`<p>${esc(e.source.notice)}</p>`:''}<small>《${esc(e.title)}》 · ${esc(e.author)}</small></div><div class="word-detail-actions"><button class="btn primary" data-word-poem="${id}">回到原诗找一找 ↗</button><button class="btn secondary" data-word-paper="${id}">把词语小卡带走 ↗</button></div><details class="word-provenance"><summary>看看出处与注释说明</summary><p>${esc(e.provenance.collection)} · ${esc(e.provenance.title)} · 记录 ${esc(e.provenance.id)}</p><p>释义是本应用的启蒙讲解，拼音来自当前诗文，不代表完整词义或专业辞书审校。</p></details></section><aside class="word-play">${Pictures.play(id,pictureChoice)}<h2>把词放回诗里</h2><p>先在上下文里读一读，再看看它在这里的意思。</p>${age==='2–3'?'<p class="word-young-note">家人可以代读、指一指，或直接跳过；不要求小小的孩子识字。</p>':''}${g.available?`<details id="word-game" data-term="${id}"><summary>想玩一下吗？帮词语找一句话</summary><div class="word-game-body"><h3>“${esc(e.term)}”在哪一句里？</h3><div class="word-game-options">${g.options.map((option,i)=>`<button data-word-choice="${i}" aria-pressed="${choice===i}">${esc(option.text)}</button>`).join('')}</div><p class="word-game-feedback" role="status">${chosen?(choice===g.correct?'找到了，这个词就在这一句。再读读解释，想想它在这里的意思。':'先看看这个词由哪些字组成，再找一找。也可以直接回原诗看看。'):'可以找一找，也可以先让家人读给你听。'}</p><small>按字找到诗句不等于理解词义；这里不计分，也不记录为学会或会背。</small><button class="text-button" data-action="word-next">换一个词再找 ↗</button></div></details>`:`<div class="word-no-game"><p>${e.source.kind==='title'?'这个词在诗题里，先看看诗题怎样介绍这首诗。':'这是相关讲解用语，不做正文中的连续找词。'}</p><button class="text-button" data-action="word-next">试试一个诗句里的词 ↗</button></div>`}</aside></div>`;
 }
 const api={pictures:Pictures,kinds,labels,ranges,highlight,entry,all,filter,game,next,gallery,detail};
 if(typeof module==='object')module.exports=api;else root.PoetryLexicon=api;
})(typeof window==='object'?window:globalThis);

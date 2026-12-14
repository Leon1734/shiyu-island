(function(root){
  'use strict';
  const eraNames={汉:'汉乐府的歌声',唐:'唐代的朋友',宋:'宋代的朋友',清:'清代的朋友'};
  const sceneForEra={汉:'lotus',唐:'mountain',宋:'lotus',清:'kite'};
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function authorCard(author,poems){
    const first=poems.find(p=>p.id===author.poemIds[0]);
    return `<button class="author-card" data-poet="${esc(author.name)}"><span class="author-seal">${esc(author.name.slice(0,1))}<i>${esc(author.dynasty)}</i></span><span class="author-copy"><strong>${esc(author.name)}</strong><em>${esc(author.tag)}</em><small>岛上有 ${author.poemIds.length} 首他的诗 · 从《${esc(first.title)}》出发</small></span><span class="author-arrow">↗</span></button>`;
  }
  function gallery({data,poems,mode,landscape,icon}){
    return `<div class="page-heading world-heading"><span class="eyebrow">A BIG WORLD INSIDE LITTLE POEMS</span><h1>诗里，有一整个大世界。</h1><p>认识写诗的人，也认识诗里那些小小的、会发光的东西。</p></div>
      ${mode==='poets'?`<section class="world-intro"><div><span class="eyebrow">MEET THE PEOPLE BEHIND THE POEMS</span><h2>隔着时光，和诗人打个招呼。</h2><p>这里有 ${data.authors.length} 位诗人朋友。他们的故事，先从一首你读得懂的诗开始。</p><small>卡片上的称呼是本应用的阅读标签，帮助孩子从作品认识诗人。</small></div><div class="world-intro-art">${landscape('river')}</div></section>${['汉','唐','宋','清'].map(era=>{const authors=data.authors.filter(a=>a.dynasty===era);return `<section class="era-section"><div class="era-label"><span>${era}</span><div><h2>${eraNames[era]}</h2><p>${authors.length} 位朋友 · ${poems.filter(p=>p.dynasty===era).length} 首岛上好诗</p></div><i></i></div><div class="author-grid">${authors.map(a=>authorCard(a,poems)).join('')}</div></section>`;}).join('')}`:
      `<p class="world-help">“意象”可以先理解为诗里的事物与画面。选一条小路，看看它在不同的诗里是什么模样。</p><div class="imagery-grid">${data.images.map(image=>`<button class="imagery-card" data-image="${image.id}"><div>${landscape(image.scene)}<span>${image.members.length} 首相关好诗</span></div><section><small>${esc(image.label)}</small><h2>${esc(image.name)} <b>↗</b></h2><p>${esc(image.description)}</p></section></button>`).join('')}</div>`}`;
  }
  function poet({data,poems,name,card,landscape,icon,anthologyItems=[]}){
    const author=data.authors.find(a=>a.name===name);
    if(!author)return'';
    const works=author.poemIds.map(id=>poems.find(p=>p.id===id));
    const safeAnthology=Array.isArray(anthologyItems)?anthologyItems:[];
    const more=safeAnthology.filter(item=>item&&typeof item==='object'&&item.author===author.name);
    const preview=more.slice(0,6);
    const anthologySection=more.length?`<section class="poet-anthology" aria-label="藏书阁中的更多作品">
      <div class="poet-anthology-head">
        <div>
          <span class="eyebrow">MORE IN TANG &amp; SONG ANTHOLOGY</span>
          <h2>藏书阁里还有他的诗</h2>
          <p>唐诗宋词藏书阁共收录 ${esc(author.name)} 作品 ${more.length} 首（自由翻阅不计入学习足迹）。</p>
        </div>
        <button type="button" class="btn secondary" data-anthology-poet="${esc(author.name)}">在藏书阁查看全部 ${more.length} 首 ↗</button>
      </div>
      <div class="poet-anthology-grid">${preview.map(item=>{
        const lines=Array.isArray(item.lines)?item.lines:[];
        return `<button type="button" class="poet-anthology-card" data-anthology="${esc(item.id)}">
          <strong>《${esc(item.title)}》</strong>
          <small>${esc(item.form||'古诗')} · ${lines.length} 句</small>
          <span>${esc(lines[0]||'')}</span>
        </button>`;
      }).join('')}</div>
    </section>`:'';
    return `<div class="world-back"><button class="text-button" data-world-mode="poets">${icon('back',17)} 返回诗人朋友</button><button class="text-button" data-action="copy-link">${icon('book',16)} 收好本页链接</button></div>
      <section class="poet-profile"><div><span class="eyebrow">MEET A POET THROUGH A POEM</span><span class="profile-era">${esc(author.dynasty)}代 · 诗人朋友</span><h1>${esc(author.name)}</h1><p class="profile-tag">${esc(author.tag)}</p><p>${esc(author.intro)}</p></div><div class="poet-profile-art">${landscape(sceneForEra[author.dynasty])}<span class="profile-seal">${esc(author.name)}</span></div></section>
      ${author.courtesyName?`<div class="poet-fact"><span>${icon('sun',22)}</span><div><strong>名字之外，还有另一种称呼</strong><p>${esc(author.name)}的字是“${esc(author.courtesyName)}”。古人除了名字，有时还会有“字”和“号”，也是称呼一个人的方式。</p><details><summary>资料出处</summary><p>本地 chinese-poetry 诗人资料 · ${esc(author.source.file)} · ${esc(author.source.id)}</p><blockquote>${esc(author.source.excerpt)}</blockquote></details></div></div>`:''}
      <div class="world-question"><span>${icon('spark',21)} 和小青聊一聊</span><p>${esc(author.question)}</p><small>没有必须一样的答案，找一句诗说说你的想法。</small></div>
      <div class="section-head"><div><span class="eyebrow">READ A LITTLE, KNOW A LITTLE</span><h2>从这些诗里，慢慢认识他。</h2><p>当前诗岛收录 ${works.length} 首，不代表诗人的全部作品。</p></div></div><div class="poem-grid">${works.map(p=>card(p)).join('')}</div>${anthologySection}`;
  }
  function image({data,poems,id,selection,card,landscape,icon}){
    const trail=data.images.find(entry=>entry.id===id);
    if(!trail)return'';
    const ids=trail.members.map(member=>member.poemId),works=ids.map(id=>poems.find(p=>p.id===id));
    const defaults=trail.pair;
    const choices=[0,1].map(index=>ids.includes(selection?.[index])?selection[index]:(defaults[index]||ids[index]||ids[0]));
    const sides=trail.members.length>1?2:1;
    if(sides===2&&choices[0]===choices[1])choices[1]=ids.find(id=>id!==choices[0]);
    return `<div class="world-back"><button class="text-button" data-world-mode="images">${icon('back',17)} 返回意象寻宝</button><button class="text-button" data-action="copy-link">${icon('book',16)} 收好本页链接</button></div>
      <section class="imagery-hero"><div>${landscape(trail.scene)}</div><section><span class="eyebrow">FOLLOW ONE LITTLE THING</span><h1>${esc(trail.name)}</h1><p>${esc(trail.description)}</p><small>${works.length} 首相关诗文 · 从原诗句出发</small></section></section>
      <div class="section-head"><div><span class="eyebrow">SAME THING, DIFFERENT FEELINGS</span><h2>${sides===2?'放在一起读，会发现什么？':'和这首诗，多待一会儿。'}</h2><p>${esc(trail.prompt)}</p></div></div>
      <div class="compare-grid ${sides===1?'single':''}">${Array.from({length:sides},(_,side)=>{const poem=poems.find(p=>p.id===choices[side]),member=trail.members.find(entry=>entry.poemId===poem.id);return `<article class="compare-card"><label for="compare-${side}">${side===0?'这边的小诗':'再看看这一首'}</label><select id="compare-${side}" data-compare="${side}">${works.map(p=>`<option value="${p.id}" ${p.id===poem.id?'selected':''}>${esc(p.title)} · ${esc(p.author)}</option>`).join('')}</select><blockquote>${esc(member.line)}</blockquote><p class="compare-source">《${esc(poem.title)}》 · ${esc(poem.author)}</p><p>${esc(poem.insight)}</p><button class="btn secondary" data-open="${poem.id}">读完整的小诗 ${icon('arrow',16)}</button></article>`;}).join('')}</div>
      <div class="world-question"><span>${icon('sun',21)} 把发现带到生活里</span><p>${esc(trail.prompt)}</p><small>可以说一说、画一画，也可以和家人一起找找身边的相似画面。</small></div>
      <div class="section-head"><div><span class="eyebrow">MORE LITTLE WINDOWS</span><h2>沿着这条小路，再走远一点。</h2></div></div><div class="poem-grid">${works.map(p=>card(p)).join('')}</div>`;
  }
  const api={gallery,poet,image};
  if(typeof module==='object')module.exports=api;else root.WorldViews=api;
})(typeof window==='object'?window:globalThis);

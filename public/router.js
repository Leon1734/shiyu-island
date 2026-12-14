(function(root){
  'use strict';
  const simple = new Set(['home','explore','favorites','practice','growth','world','trails','nursery','paper','words','studio','anthology','book']);
  const bookGroups = ['recommend','season','dynasty','poet'];
  const validBookChapter = (group, ch) => (
    (group === 'recommend' && /^rec-(?:short|mid|long|song-mid|song-long|mengxue|guwen)$/.test(ch)) ||
    (group === 'season' && /^sea-(?:spring|summer|autumn|winter|evergreen)$/.test(ch)) ||
    (group === 'dynasty' && /^dyn-(?:wj|qj|wl|ql|wg|qg|yf|sc|mx|gw)$/.test(ch)) ||
    (group === 'poet' && /^poet-(?:[1-9]|1[0-6]|tang-more|song-more|classic-more)$/.test(ch))
  );
  function encode(route){
    let path=route.page;
    if(route.page==='learn')path+='/' + encodeURIComponent(route.poemId) + '/' + (route.step||0);
    if(route.page==='puzzle')path+='/' + encodeURIComponent(route.poemId);
    if(route.page==='poet')path+='/' + encodeURIComponent(route.author);
    if(route.page==='image')path+='/' + encodeURIComponent(route.image);
    if(route.page==='trails'&&route.trail)path+='/' + encodeURIComponent(route.trail);
    if(route.page==='play')path+='/' + encodeURIComponent(route.play);
    if(route.page==='word')path+='/' + encodeURIComponent(route.termId);
    if(route.page==='studio'&&route.studioId)path+='/' + encodeURIComponent(route.studioId);
    if(route.page==='anthology-poem'){
      path='anthology/' + encodeURIComponent(route.anthologyId);
    }
    if(route.page==='book')path='book';
    const params=new URLSearchParams();
    if(['explore','favorites'].includes(route.page)){
      if(route.query)params.set('q',route.query.slice(0,100));
      if(route.theme&&route.theme!=='全部')params.set('theme',route.theme);
      if(route.level)params.set('level',String(route.level));
    }
    if(route.page==='world'&&route.mode==='images')params.set('mode','images');
    if(route.page==='words'){if(route.wordQuery)params.set('q',route.wordQuery.slice(0,80));if(route.wordKind&&route.wordKind!=='all')params.set('kind',route.wordKind);}
    if(route.page==='paper'){const p=route.paper||{};params.set('mode',['poem','guide','words','anthology'].includes(p.mode)?p.mode:'family');if(p.mode==='guide')params.set('age',p.age||'7–9');if(Array.isArray(p.ids))params.set('items',p.ids.join(','));if(p.pinyin)params.set('py','1');}
    if(route.page==='anthology'){
      const a=route.anthology&&typeof route.anthology==='object'&&!Array.isArray(route.anthology)?route.anthology:route;
      const pg=a===route?(route.pg||1):a.page;
      if(['tang','song','classic'].includes(a.collection))params.set('col',a.collection);
      if(a.query)params.set('q',String(a.query).slice(0,80));
      if(a.form&&a.form!=='全部')params.set('form',a.form);
      if(a.theme&&a.theme!=='全部')params.set('theme',a.theme);
      if(a.author&&a.author!=='全部')params.set('author',a.author);
      if(a.bucket&&a.bucket!=='all')params.set('bucket',a.bucket);
      if(Number(pg)>1)params.set('pg',String(Math.trunc(Number(pg))));
    }
    if(route.page==='book'){
      const b=route.book&&typeof route.book==='object'&&!Array.isArray(route.book)?route.book:{};
      if(['season','dynasty','poet'].includes(b.group))params.set('group',b.group);
      if(['tang','song','classic'].includes(b.collection))params.set('col',b.collection);
      if(b.chapter)params.set('ch',String(b.chapter).slice(0,40));
      if(Number(b.page)>1)params.set('pg',String(Math.trunc(Number(b.page))));
    }
    if(route.page==='anthology-poem'&&route.book&&typeof route.book==='object'){
      const b=route.book;
      params.set('book',bookGroups.includes(b.group)?b.group:'recommend');
      if(['tang','song','classic'].includes(b.collection))params.set('col',b.collection);
      if(b.chapter)params.set('ch',String(b.chapter).slice(0,40));
    }
    const search=params.toString();
    return '#/'+path+(search?'?'+search:'');
  }
  function parse(hash,{poems,authors,images,themes,trails=[],activities=[],ages=[],studios=[],anthology=[]}){
    const fallback={page:'explore',query:'',theme:'全部',level:0,error:true};
    if(!hash||hash==='#'||hash==='#/'||hash==='#home'||hash==='#main')return{page:'home'};
    let parts,params;
    try{
      const clean=hash.replace(/^#\/?/,''),mark=clean.indexOf('?');
      const pathname=(mark<0?clean:clean.slice(0,mark)).replace(/\/+$/,''),search=mark<0?'':clean.slice(mark+1);
      parts=pathname.split('/').map(decodeURIComponent);
      params=new URLSearchParams(search);
    }catch{return fallback;}
    const [page,id,stage]=parts;
    if(simple.has(page)&&parts.length===1){
      const result={page};
      if(page==='studio')return studios.length?{page,studioId:studios[0].id}:fallback;
      if(['explore','favorites'].includes(page)){
        result.query=(params.get('q')||'').slice(0,100);
        result.theme=themes.includes(params.get('theme'))?params.get('theme'):'全部';
        result.level=['1','2','3'].includes(params.get('level'))?Number(params.get('level')):0;
      }
      if(page==='world')result.mode=params.get('mode')==='images'?'images':'poets';
      if(page==='words'){result.wordQuery=(params.get('q')||'').slice(0,80);result.wordKind=['pictures','line','title','related'].includes(params.get('kind'))?params.get('kind'):'all';}
      if(page==='paper'){const mode=['poem','guide','words','anthology'].includes(params.get('mode'))?params.get('mode'):'family',safeAnthology=Array.isArray(anthology)?anthology:[],pool=mode==='family'?activities:mode==='anthology'?safeAnthology:poems;result.paper={mode,pinyin:!['guide','words'].includes(mode)&&params.get('py')==='1',...(mode==='guide'?{age:ages.includes(params.get('age'))?params.get('age'):'7–9'}:{})};if(params.has('items'))result.paper.ids=[...new Set((params.get('items')||'').slice(0,200).split(',').filter(id=>pool.some(item=>item&&item.id===id)))].slice(0,4);}
      if(page==='anthology'){
        const forms=['全部','五言绝句','七言绝句','五言律诗','七言律诗','五言古诗','七言古诗','乐府','古诗','宋词','蒙学','古文'];
        const buckets=['all','short','mid','long','curated'];
        const col=['tang','song','classic'].includes(params.get('col'))?params.get('col'):'all';
        const scopedAnthology=col==='all'?anthology:anthology.filter(item=>{const id=String(item?.id||''),c=item?.collection||(id.startsWith('c')?'启蒙古文':(id.startsWith('s')?'宋词三百首':'唐诗三百首'));return col==='tang'?c==='唐诗三百首':col==='song'?c==='宋词三百首':c==='启蒙古文';});
        const validAuthors=new Set(scopedAnthology.map(item=>typeof item?.author==='string'?item.author.trim():'').filter(Boolean));
        const validThemes=new Set(['全部']);
        for(const item of scopedAnthology){const t=typeof item?.theme==='string'?item.theme.trim():'';if(t)validThemes.add(t);else if(item&&typeof item==='object')validThemes.add('综合名篇');}
        const pgRaw=params.get('pg')||'';
        const pg=/^[1-9]\d*$/.test(pgRaw)&&Number.isSafeInteger(Number(pgRaw))?Number(pgRaw):1;
        result.anthology={collection:col,query:(params.get('q')||'').slice(0,80),form:forms.includes(params.get('form'))?params.get('form'):'全部',theme:validThemes.has(params.get('theme'))?params.get('theme'):'全部',author:validAuthors.has(params.get('author'))?params.get('author'):'全部',bucket:buckets.includes(params.get('bucket'))?params.get('bucket'):'all',page:pg};
      }
      if(page==='book'){
        const group=bookGroups.includes(params.get('group'))?params.get('group'):'recommend';
        const col=['tang','song','classic'].includes(params.get('col'))?params.get('col'):'all';
        const chRaw=params.get('ch')||'';
        const chapter=validBookChapter(group,chRaw)?chRaw:'';
        const pgRaw=params.get('pg')||'';
        const pg=/^[1-9]\d*$/.test(pgRaw)&&Number.isSafeInteger(Number(pgRaw))?Number(pgRaw):1;
        result.book={group,collection:col,chapter,page:pg};
      }
      return result;
    }
    if(page==='learn'&&parts.length>=2&&parts.length<=3&&poems.some(p=>p.id===id)&&(!stage||/^[0-2]$/.test(stage)))return{page,poemId:id,step:Number(stage||0)};
    if(page==='puzzle'&&parts.length===2&&poems.some(p=>p.id===id))return{page,poemId:id,step:2};
    if(page==='poet'&&parts.length===2&&authors.some(a=>a.name===id))return{page,author:id};
    if(page==='image'&&parts.length===2&&images.some(image=>image.id===id))return{page,image:id};
    if(page==='trails'&&parts.length===2&&trails.some(trail=>trail.id===id))return{page,trail:id};
    if(page==='play'&&parts.length===2&&activities.some(a=>a.id===id))return{page,play:id};
    if(page==='studio'&&parts.length===2&&studios.some(scene=>scene.id===id))return{page,studioId:id};
    if(page==='anthology'&&parts.length===2&&anthology.some(item=>item&&item.id===id)){
      const res={page:'anthology-poem',anthologyId:id};
      if(params.has('book')){
        const group=bookGroups.includes(params.get('book'))?params.get('book'):'recommend';
        const col=['tang','song','classic'].includes(params.get('col'))?params.get('col'):'all';
        const chRaw=params.get('ch')||'';
        res.book={group,collection:col,chapter:validBookChapter(group,chRaw)?chRaw:''};
      }
      return res;
    }
    if(page==='word'&&parts.length===2&&poems.some(p=>p.id===id))return{page,termId:id};
    return fallback;
  }
  if(typeof module==='object')module.exports={encode,parse};else root.PoetryRouter={encode,parse};
})(typeof window==='object'?window:globalThis);

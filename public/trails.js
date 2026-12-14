(function (root) {
  'use strict';
  const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
  const trails = [
    { id:'sprout', age:'4–6', title:'和万物打招呼', scene:'goose', tag:'亲子听读 · 好奇萌芽', intro:'从一只鹅、一声鸟鸣开始。读给孩子听，也听听孩子发现了什么。', stops:[
      ['p02','read','先和大白鹅打招呼'], ['p01','observation','听听窗外的声音'], ['p09','read','和牧童停一停'],
      ['p03','read','把想念交给月亮'], ['p14','observation','演一场松下问答'], ['p15','observation','用鼻子寻找诗意'],
    ] },
    { id:'wander', age:'7–9', title:'把四季装进口袋', scene:'lotus', tag:'自主发现 · 从诗到生活', intro:'沿着风筝、荷叶和落叶走一走。用一句诗，收藏你眼里的四季。', stops:[
      ['p08','read','从春风里出发'], ['p05','understood','发现小池的秘密'], ['p07','observation','捡起一片秋天'],
      ['p20','puzzleSolved','拼回窗前的风景'], ['p11','understood','跟小舟轻轻走'], ['p12','observation','把友情说给朋友听'],
    ] },
    { id:'horizon', age:'10–12', title:'换个角度看世界', scene:'mountain', tag:'诗意探索 · 观察与想象', intro:'站高一点，转个方向，世界会有什么不同？把诗里的发现带回自己的生活。', stops:[
      ['p04','understood','登高以后有什么不同'], ['p10','understood','想象一条银河'], ['p22','observation','看看窗外的远与近'],
      ['p23','observation','从三个方向看一件东西'], ['p17','read','陪一株小草慢慢长'], ['p19','observation','发现身边的小小心意'],
    ] },
  ];
  const kinds = { read:'听读相遇', understood:'诗意发现', puzzleSolved:'诗句拼图', observation:'生活观察' };
  const find = id => trails.find(trail => trail.id === id);
  const recommend = age => trails.find(trail => trail.age === age) || trails[1];
  const completed = (state, [id, kind]) => kind === 'observation' ? state.records[id]?.observation?.done === true : state.records[id]?.[kind] === true;
  function progress(trail, state) {
    const done = trail.stops.filter(stop => completed(state, stop)).length;
    return { done, total:trail.stops.length, next:trail.stops.find(stop => !completed(state, stop)) || null };
  }
  function stopButton(stop, label, extra = '') {
    const [id, kind] = stop;
    const target = kind === 'puzzleSolved' ? `data-trail-puzzle="${id}"` : `data-open="${id}" data-step="${kind === 'understood' ? 1 : 0}"${kind === 'observation' ? ' data-observation-focus="true"' : ''}`;
    return `<button class="btn secondary" ${target} ${extra}>${label} <span aria-hidden="true">↗</span></button>`;
  }
  function home({ state, landscape }) {
    const trail = recommend(state.age), p = progress(trail, state);
    return `<section class="trail-home"><div><span class="eyebrow">A LITTLE PATH FOR YOUR CURIOSITY</span><h2>下一步，沿着好奇心走。</h2><p>为 ${trail.age} 岁推荐 · ${trail.tag}</p><h3>${trail.title}</h3><p>六个小站，随时来，也可以自由跳着玩。</p><div class="trail-home-foot"><span>${p.done ? `已经留下 ${p.done} / ${p.total} 个小发现` : '从零开始，每一个发现都算数'}</span><button class="btn primary" data-trail="${trail.id}">${p.done ? '继续这条小路' : '看看这条小路'} <span aria-hidden="true">↗</span></button></div></div><div class="trail-home-art">${landscape(trail.scene)}</div></section>`;
  }
  function view({ id, state, poems, landscape }) {
    const trail = find(id), p = progress(trail, state);
    const nextPoem = p.next && poems.find(poem => poem.id === p.next[0]);
    return `<div class="page-heading"><span class="eyebrow">WALK AT YOUR OWN PACE</span><h1>一条小路，六个小发现。</h1><p>可以从任意一站开始。不必每天完成，也不需要全部会背。</p></div>
      <div class="trail-tabs" role="group" aria-label="选择学习小路">${trails.map(item => `<button data-trail="${item.id}" class="${id === item.id ? 'active' : ''}" aria-pressed="${id === item.id}"><small>${item.age} 岁推荐</small><strong>${item.title}</strong></button>`).join('')}</div>
      <section class="trail-intro"><div><span class="eyebrow">${trail.tag}</span><h2>${trail.title}</h2><p>${trail.intro}</p><small>年龄只是推荐，三条小路都可以自由选择。</small></div><div>${landscape(trail.scene)}</div></section>
      <section class="trail-next" aria-label="小路进度"><div><strong>${p.done} / ${p.total} 个小发现</strong><p>${p.next ? `下一站建议：《${esc(nextPoem.title)}》 · ${kinds[p.next[1]]}` : '六个发现都留下啦。还可以重访喜欢的小站，或者试试另一条小路。'}</p></div>${p.next ? stopButton(p.next, '去下一站') : '<button class="btn secondary" data-page="explore">自由逛逛诗岛 ↗</button>'}</section>
      <ol class="trail-stops">${trail.stops.map((stop, index) => {
        const poem = poems.find(item => item.id === stop[0]), done = completed(state, stop);
        return `<li class="trail-stop ${done ? 'is-done' : ''}"><span class="trail-stop-number" aria-label="第 ${index + 1} 站">${String(index + 1).padStart(2, '0')}</span><div class="trail-stop-copy"><span class="eyebrow">${kinds[stop[1]]}</span><h3>${esc(stop[2])}</h3><p>《${esc(poem.title)}》 · ${esc(poem.author)}</p><small>${stop[1] === 'observation' ? esc(poem.activity) : stop[1] === 'puzzleSolved' ? '动手排好诗句，看看画面怎样展开。' : stop[1] === 'understood' ? '读读诗意，再回答一个藏在诗句里的小问题。' : '听一听或自己读，再点“我读完啦”留下相遇。'}</small></div><div class="trail-stop-actions"><span class="trail-done">${done ? '✓ 已留下发现' : '等你好奇时来'}</span>${stopButton(stop, done ? '再来看看' : '去这一站')}</div></li>`;
      }).join('')}</ol><p class="trail-footnote">听读、答题、拼图和观察各自记录。生活观察由孩子或陪伴者确认，所有足迹都能在设置中导出。</p>`;
  }
  function observation(poem, record) {
    const saved = record.observation?.done === true;
    return `<section class="family-observation" id="family-observation" tabindex="-1" aria-labelledby="observation-title"><span class="eyebrow">BRING THE POEM INTO EVERYDAY LIFE</span><h3 id="observation-title">把诗带进生活</h3><p>${esc(poem.activity)}</p><small>和家人一起，选择身边方便的方式试试；暂时不想做也没关系。</small><div><span role="status">${saved ? `${esc(record.observation.on)} · 已记下这次观察` : '试过以后，再留下一个小发现。'}</span><button class="btn secondary" data-observe="${poem.id}" aria-pressed="${saved}">${saved ? '撤回这次记录' : '我们试过啦，记一下'}</button></div><small>自行确认，不计分；观察记录与独立背诵分开保存。</small></section>`;
  }
  function journal({ state, poems }) {
    const entries = poems.filter(poem => state.records[poem.id]?.observation?.done).sort((a, b) => state.records[b.id].observation.on.localeCompare(state.records[a.id].observation.on));
    return `<section class="observation-journal"><div class="section-head"><div><span class="eyebrow">POETRY OUTSIDE THE PAGE</span><h2>我的生活发现</h2><p>${entries.length ? `${entries.length} 次观察，由你和陪伴者亲自记下。` : '还没有记录。读诗时，也可以和家人一起试试生活里的小观察。'}</p></div><button class="text-button" data-page="trails">去走学习小路 ↗</button></div>${entries.length ? `<div class="observation-entries">${entries.map(poem => `<button data-open="${poem.id}" data-observation-focus="true"><span>${esc(state.records[poem.id].observation.on)}</span><strong>《${esc(poem.title)}》</strong><small>${esc(poem.activity)}</small><em>重访发现 ↗</em></button>`).join('')}</div>` : ''}</section>`;
  }
  const api = { trails, find, recommend, progress, view, home, observation, journal };
  if (typeof module === 'object') module.exports = api; else root.PoetryTrails = api;
})(typeof window === 'object' ? window : globalThis);

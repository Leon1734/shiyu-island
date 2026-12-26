(function (root) {
  'use strict';

  const PAGE_SIZE = 24;
  const collections = [
    { id: 'all', label: '诗文全馆' },
    { id: 'tang', label: '唐诗三百首' },
    { id: 'song', label: '宋词三百首' },
    { id: 'classic', label: '启蒙古文' },
  ];
  const forms = ['全部', '五言绝句', '七言绝句', '五言律诗', '七言律诗', '五言古诗', '七言古诗', '乐府', '古诗', '宋词', '蒙学', '古文'];
  const buckets = [
    { id: 'all', label: '全部篇幅' },
    { id: 'short', label: '小诗轻松读（≤4句）' },
    { id: 'mid', label: '中篇细细品（5–8句）' },
    { id: 'long', label: '长诗大世界（>8句）' },
    { id: 'curated', label: '已收录精读课' },
  ];

  const PUNCT = /[，。！？、；：“”‘’（）《》·—…,.!?;:\[\]\s]/;
  const VOLUME_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4 6 8H2v8h4l5 4zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>';
  const CLOSE_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>';

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

  // Strip combining tone marks and whitespace so Hanzi and toneless pinyin match uniformly.
  const foldText = value => String(value == null ? '' : value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s·’'，。！？、；：,.!?;:]/g, '')
    .toLowerCase();

  const itemCollection = item => item?.collection || (String(item?.id || '').startsWith('c') ? '启蒙古文' : (String(item?.id || '').startsWith('s') ? '宋词三百首' : '唐诗三百首'));
  const itemDynasty = item => item?.dynasty || (itemCollection(item) === '宋词三百首' ? '宋' : '唐');

  function authors(items) {
    if (!Array.isArray(items)) return [];
    const counts = new Map();
    for (const item of items) {
      const name = typeof item?.author === 'string' ? item.author.trim() : '';
      if (!name) continue;
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
  }

  function themes(items) {
    if (!Array.isArray(items) || items.length === 0) return ['全部'];
    const counts = new Map();
    let hasEmpty = false;
    for (const item of items) {
      const raw = typeof item?.theme === 'string' ? item.theme.trim() : '';
      if (!raw) hasEmpty = true;
      else counts.set(raw, (counts.get(raw) || 0) + 1);
    }
    const sorted = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .map(([name]) => name);
    return ['全部', ...sorted, ...(hasEmpty ? ['综合名篇'] : [])];
  }

  function normalizeFilter(raw = {}, items = []) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const collection = typeof src.collection === 'string' && collections.some(c => c.id === src.collection) ? src.collection : 'all';
    const scopedItems = collection === 'all' ? items : filter(items, { collection });
    const validThemes = themes(scopedItems);
    const validAuthors = new Set(authors(scopedItems).map(a => a.name));
    const query = typeof src.query === 'string' ? src.query.slice(0, 80) : '';
    const form = typeof src.form === 'string' && forms.includes(src.form) ? src.form : '全部';
    const theme = typeof src.theme === 'string' && validThemes.includes(src.theme) ? src.theme : '全部';
    const author = typeof src.author === 'string' && validAuthors.has(src.author) ? src.author : '全部';
    const bucket = typeof src.bucket === 'string' && buckets.some(b => b.id === src.bucket) ? src.bucket : 'all';
    const parsedPage = Number(src.page);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.trunc(parsedPage) : 1;
    return { collection, query, form, theme, author, bucket, page };
  }

  function filter(items, f = {}) {
    if (!Array.isArray(items)) return [];
    const src = f && typeof f === 'object' ? f : {};
    const collection = typeof src.collection === 'string' && src.collection ? src.collection : 'all';
    const q = foldText(typeof src.query === 'string' ? src.query.slice(0, 80) : '');
    const form = typeof src.form === 'string' && src.form ? src.form : '全部';
    const theme = typeof src.theme === 'string' && src.theme ? src.theme : '全部';
    const author = typeof src.author === 'string' && src.author ? src.author : '全部';
    const bucket = typeof src.bucket === 'string' && src.bucket ? src.bucket : 'all';

    return items.filter(item => {
      if (!item || typeof item !== 'object') return false;
      if (collection === 'tang' && itemCollection(item) !== '唐诗三百首') return false;
      if (collection === 'song' && itemCollection(item) !== '宋词三百首') return false;
      if (collection === 'classic' && itemCollection(item) !== '启蒙古文') return false;
      if (form !== '全部' && item.form !== form) return false;
      if (theme !== '全部') {
        const itemTheme = typeof item.theme === 'string' ? item.theme.trim() : '';
        if (theme === '综合名篇') {
          if (itemTheme) return false;
        } else if (itemTheme !== theme) {
          return false;
        }
      }
      if (author !== '全部' && item.author !== author) return false;
      if (bucket !== 'all') {
        if (bucket === 'curated') {
          if (!item.curatedId) return false;
        } else if (item.bucket !== bucket) {
          return false;
        }
      }
      if (q) {
        const linesText = Array.isArray(item.lines) ? item.lines.join(' ') : '';
        const pinyinText = Array.isArray(item.pinyin)
          ? item.pinyin.map(row => (Array.isArray(row) ? row.join(' ') : String(row || ''))).join(' ')
          : '';
        const haystack = foldText([
          item.title || '',
          item.author || '',
          item.authorPinyin || '',
          linesText,
          pinyinText,
          item.titlePinyin || '',
        ].join(' '));
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }

  function paginate(list, page = 1, pageSize = PAGE_SIZE) {
    const safeList = Array.isArray(list) ? list : [];
    const size = Number.isInteger(pageSize) && pageSize >= 1 ? pageSize : PAGE_SIZE;
    const total = safeList.length;
    const totalPages = Math.max(1, Math.ceil(total / size));
    const parsed = Number(page);
    const rawPage = Number.isFinite(parsed) && parsed >= 1 ? Math.trunc(parsed) : 1;
    const cleanPage = Math.min(totalPages, rawPage);
    if (total === 0) {
      return { items: [], page: 1, totalPages: 1, total: 0, start: 0, end: 0 };
    }
    const offset = (cleanPage - 1) * size;
    const sliced = safeList.slice(offset, offset + size);
    return {
      items: sliced,
      page: cleanPage,
      totalPages,
      total,
      start: offset + 1,
      end: offset + sliced.length,
    };
  }

  function find(items, id) {
    if (!Array.isArray(items) || typeof id !== 'string') return null;
    return items.find(item => item && item.id === id) || null;
  }

  function neighbors(items, id) {
    if (!Array.isArray(items) || typeof id !== 'string') return { prev: null, next: null };
    const idx = items.findIndex(item => item && item.id === id);
    if (idx < 0) return { prev: null, next: null };
    return {
      prev: idx > 0 ? items[idx - 1] : null,
      next: idx < items.length - 1 ? items[idx + 1] : null,
    };
  }

  function sameAuthor(items, item, limit = 6) {
    if (!Array.isArray(items) || !item || !item.author) return [];
    const max = Number.isInteger(limit) && limit >= 0 ? limit : 6;
    return items
      .filter(other => other && other.id !== item.id && other.author === item.author)
      .slice(0, max);
  }

  function coReadTip(item, age) {
    if (item?.form === '蒙学') {
      const mengxueByAge = {
        '2–3': '2–3 岁可以打开「拍手节奏」，像拍手歌一样选两句三字或四字短句轻声念给宝宝听，跟着三拍、四言或对韵节奏拍拍手就好，不要求识字或记下。藏书阁自由翻阅不计分，不写入学习足迹。',
        '4–6': '4–6 岁可以打开拼音和「拍手节奏」，跟着三拍、四言或对韵和孩子拍手对诵，比如读《三字经》《声律启蒙》时一人念一句、接一个韵脚，累了随时停下。藏书阁自由翻阅不计分，不写入学习足迹。',
        '7–9': '7–9 岁可以打开「拍手节奏」体会蒙学短韵里的三拍、四言与对韵停顿，结合下方的赏析导览聊聊日常小事，不要求整篇背诵。藏书阁自由翻阅不计分，不写入学习足迹。',
        '10–12': '10–12 岁可以打开「拍手节奏」对照三拍、四言与对韵的声律起伏，把蒙学韵语里的格言和生活体验放在一起细读，自由探索即可。藏书阁自由翻阅不计分，不写入学习足迹。',
      };
      return mengxueByAge[age] || mengxueByAge['7–9'];
    }
    if (item?.form === '古文') {
      const guwenByAge = {
        '2–3': '2–3 岁可以把古文短章当作一个小故事，由家长用白话轻声讲讲里面的小动物、山水或月亮，不必逐字读古文原句。藏书阁自由翻阅不计分，不写入学习足迹。',
        '4–6': '4–6 岁可以先听一遍朗读，再看下面的大意梳理，像听小寓言或小游记一样挑出最有趣的画面聊聊就好。藏书阁自由翻阅不计分，不写入学习足迹。',
        '7–9': '7–9 岁可以打开拼音读顺整篇短文，结合重点词句浅解弄懂一两个关键古今词义，用自己的话复述这个小故事。藏书阁自由翻阅不计分，不写入学习足迹。',
        '10–12': '10–12 岁可以细品古文短章的起承转合与写景抒情写法，比较先秦寓言与唐宋小品文的不同韵味，自由翻阅即可。藏书阁自由翻阅不计分，不写入学习足迹。',
      };
      return guwenByAge[age] || guwenByAge['7–9'];
    }
    if (item?.form === '宋词') {
      const songByAge = {
        '2–3': '2–3 岁可以先挑词里最有画面的一两句轻声念给宝宝听，宋词长短句随标点自然停顿就好，不要求识字或跟完。藏书阁自由翻阅不计分，不写入学习足迹。',
        '4–6': '4–6 岁可以打开拼音和孩子一起慢慢念，宋词长短句随标点自然停顿，像听一段轻柔的小曲，不想读了随时跳过。藏书阁自由翻阅不计分，不写入学习足迹。',
        '7–9': '7–9 岁可以先默读一遍，感受长短交错的句式；宋词长短句随标点自然停顿，不必硬拆五七言，遇到生字再开拼音或点读一句。藏书阁自由翻阅不计分，不写入学习足迹。',
        '10–12': '10–12 岁可以连读同词人的作品，体会上下阕的画面与心境流转；宋词长短句随标点自然停顿，自由探索即可。藏书阁自由翻阅不计分，不写入学习足迹。',
      };
      return songByAge[age] || songByAge['7–9'];
    }
    const bucket = item?.bucket || 'short';
    const byAge = {
      '2–3': {
        short: '2–3 岁可以先由家长轻声念一两句，孩子拍拍手或听声音就好，不要求识字或跟完。藏书阁自由翻阅不计分，不写入学习足迹。',
        mid: '篇幅稍长时，家长只挑一两句当小故事念给孩子听，随时可以停下或跳过。藏书阁自由翻阅不计分，不写入学习足迹。',
        long: '长诗可以只念开头最有趣的两三句给宝宝听，当作睡前或散步的声音陪伴，不必读完全篇。藏书阁自由翻阅不计分，不写入学习足迹。',
      },
      '4–6': {
        short: '4–6 岁可以打开拼音一起慢慢念，先挑最喜欢的一句说说画面，不想读了随时跳过。藏书阁自由翻阅不计分，不写入学习足迹。',
        mid: '可以和孩子一人念一句，或打开节奏停顿慢慢读，读到累了随时换一首。藏书阁自由翻阅不计分，不写入学习足迹。',
        long: '长诗不必一次读完，家长可以分几小段念给孩子听，像听一个故事，随时可跳过。藏书阁自由翻阅不计分，不写入学习足迹。',
      },
      '7–9': {
        short: '7–9 岁可以先自己默读一遍，遇到拿不准的字再开拼音或点读听一句，按自己的节奏翻阅。藏书阁自由翻阅不计分，不写入学习足迹。',
        mid: '试着打开节奏停顿感受诗里的呼吸与画面，觉得喜欢再多读两遍，不要求背诵。藏书阁自由翻阅不计分，不写入学习足迹。',
        long: '长诗就像古人写下的长信或游记，可以先找最吸引你的几句读，随时跳过或分次翻看。藏书阁自由翻阅不计分，不写入学习足迹。',
      },
      '10–12': {
        short: '10–12 岁可以连读同诗人的其他短诗，留意字句与意境的变化，自由探索即可。藏书阁自由翻阅不计分，不写入学习足迹。',
        mid: '律诗与中篇可以留意对仗和声律起伏，结合同诗人的其他作品一起翻阅。藏书阁自由翻阅不计分，不写入学习足迹。',
        long: '歌行与长篇古诗可以分段细品故事脉络与情感转折，按自己的兴趣跳读或整篇听读。藏书阁自由翻阅不计分，不写入学习足迹。',
      },
    };
    const group = byAge[age] || byAge['7–9'];
    return group[bucket] || group.short;
  }

  function renderCard(item) {
    const lines = Array.isArray(item.lines) ? item.lines : [];
    const preview = lines.slice(0, 2).join('');
    const dynastyLabel = itemDynasty(item);
    const formLabel = item.form || '古诗';
    const themeChip = item.theme ? `<span class="chip">${esc(item.theme)}</span>` : '<span class="chip">综合名篇</span>';
    return `<button type="button" class="anthology-card-item" data-anthology="${esc(item.id)}">
      <div class="anthology-card-head">
        <h3>${esc(item.title)}</h3>
        ${item.curatedId ? '<span class="anthology-curated-badge">精读课</span>' : ''}
      </div>
      <p class="anthology-card-meta">${esc(dynastyLabel)} · ${esc(item.author)} · ${esc(formLabel)} · ${lines.length} 句</p>
      <p class="anthology-card-preview">${esc(preview)}</p>
      <div class="anthology-card-tags">${themeChip}<span class="chip">${esc(dynastyLabel)} · ${esc(formLabel)}</span></div>
    </button>`;
  }

  function gallery({ items = [], state = {}, age } = {}) {
    const safeItems = Array.isArray(items) ? items : [];
    const clean = normalizeFilter(state, safeItems);
    const scopedItems = clean.collection === 'all' ? safeItems : filter(safeItems, { collection: clean.collection });
    const allAuthors = authors(safeItems);
    const authorList = authors(scopedItems);
    const themeList = themes(scopedItems);
    const matched = filter(safeItems, clean);
    const pageData = paginate(matched, clean.page, PAGE_SIZE);
    const topAuthors = authorList.slice(0, 8);
    const tangCount = safeItems.filter(item => itemCollection(item) === '唐诗三百首').length;
    const songCount = safeItems.filter(item => itemCollection(item) === '宋词三百首').length;
    const classicCount = safeItems.filter(item => itemCollection(item) === '启蒙古文').length;
    const colCounts = { all: safeItems.length, tang: tangCount, song: songCount, classic: classicCount };

    const youngNotice = age === '2–3'
      ? `<div class="anthology-young">
          <p>2–3 岁宝宝以家长挑选一两句轻声念读、一起听声音为主，藏书阁自由翻阅不要求识字、答题或背诵。</p>
          <button type="button" class="text-button" data-page="nursery">去亲子小院看图玩 ↗</button>
        </div>`
      : '';

    const cardsHtml = pageData.items.length
      ? pageData.items.map(renderCard).join('')
      : `<div class="anthology-empty">
          <h2>没有找到符合条件的诗词</h2>
          <p>可以换个关键词或不带声调的拼音（如 li bai、su shi），或者清空筛选再慢慢翻阅。</p>
          <button type="button" class="btn secondary" data-action="anthology-reset">查看全部诗词</button>
        </div>`;

    return `<div class="anthology-page">
      <div class="page-heading">
        <span class="eyebrow">TANG, SONG &amp; CLASSICS ANTHOLOGY · FREE READING</span>
        <h1>诗屿藏书阁 · 唐诗 · 宋词 · 启蒙古文</h1>
        <p>收录 ${safeItems.length} 篇作品（唐诗 ${tangCount} 首 · 宋词 ${songCount} 首 · 启蒙古文 ${classicCount} 篇），涵盖 ${allAuthors.length} 位作者。自由翻阅不计分，不写入学习足迹。</p>
      </div>
      ${youngNotice}
      <section class="anthology-controls" aria-label="藏书阁筛选">
        <div class="anthology-chip-block">
          <span class="anthology-chip-label">切换馆藏</span>
          <div class="anthology-collections" role="group" aria-label="切换馆藏">
            ${collections.map(c => `<button type="button" class="anthology-chip${clean.collection === c.id ? ' active' : ''}" data-anthology-col="${esc(c.id)}" aria-pressed="${clean.collection === c.id}">${esc(c.label)}<small>${colCounts[c.id]}</small></button>`).join('')}
          </div>
        </div>
        <div class="anthology-search-row">
          <label class="anthology-search" for="anthology-search">
            <span>找一首诗词</span>
            <input id="anthology-search" type="search" maxlength="80" value="${esc(clean.query)}" placeholder="诗题、篇名、词牌、作者、句子或无调拼音，如 li bai、su shi" aria-label="搜索诗屿藏书阁">
          </label>
          <button type="button" class="btn secondary" data-action="anthology-clear">清空</button>
        </div>
        <div class="anthology-selects">
          <label for="anthology-form">体裁
            <select id="anthology-form" aria-label="按体裁筛选">
              ${forms.map(f => `<option value="${esc(f)}"${clean.form === f ? ' selected' : ''}>${esc(f)}</option>`).join('')}
            </select>
          </label>
          <label for="anthology-theme">主题
            <select id="anthology-theme" aria-label="按主题筛选">
              ${themeList.map(t => `<option value="${esc(t)}"${clean.theme === t ? ' selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
          </label>
          <label for="anthology-author">作者
            <select id="anthology-author" aria-label="按作者筛选">
              <option value="全部"${clean.author === '全部' ? ' selected' : ''}>全部作者（${authorList.length} 位）</option>
              ${authorList.map(a => `<option value="${esc(a.name)}"${clean.author === a.name ? ' selected' : ''}>${esc(a.name)}（${a.count} 首）</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="anthology-chip-block">
          <span class="anthology-chip-label">按篇幅</span>
          <div class="anthology-buckets" role="group" aria-label="按篇幅筛选">
            ${buckets.map(b => `<button type="button" class="anthology-chip${clean.bucket === b.id ? ' active' : ''}" data-anthology-bucket="${esc(b.id)}" aria-pressed="${clean.bucket === b.id}">${esc(b.label)}</button>`).join('')}
          </div>
        </div>
        ${topAuthors.length ? `<div class="anthology-chip-block">
          <span class="anthology-chip-label">常读名家</span>
          <div class="anthology-hot-authors" role="group" aria-label="热门诗人词人快捷筛选">
            ${topAuthors.map(a => `<button type="button" class="anthology-chip${clean.author === a.name ? ' active' : ''}" data-anthology-author="${esc(a.name)}" aria-pressed="${clean.author === a.name}">${esc(a.name)}<small>${a.count}</small></button>`).join('')}
          </div>
        </div>` : ''}
      </section>
      <div class="anthology-status-bar">
        <p class="anthology-count" role="status">找到 <strong>${pageData.total}</strong> 首作品${pageData.total ? `（当前第 ${pageData.start}–${pageData.end} 首）` : ''} · 自由翻阅不计分，不写入学习足迹</p>
        <button type="button" class="text-button" data-action="anthology-reset">清空全部筛选</button>
      </div>
      <div class="anthology-grid">${cardsHtml}</div>
      <nav class="anthology-pager" aria-label="藏书阁分页">
        <button type="button" class="btn secondary" data-anthology-page="${pageData.page - 1}"${pageData.page <= 1 ? ' disabled' : ''}>上一页</button>
        <span class="anthology-pager-info">第 ${pageData.page} / ${pageData.totalPages} 页 · 共 ${pageData.total} 首</span>
        <button type="button" class="btn secondary" data-anthology-page="${pageData.page + 1}"${pageData.page >= pageData.totalPages ? ' disabled' : ''}>下一页</button>
      </nav>
    </div>`;
  }

  function renderRubyLine(line, pinyinRow, showPinyin, breaks) {
    const chars = Array.from(line);
    const pyTokens = Array.isArray(pinyinRow)
      ? pinyinRow
      : (typeof pinyinRow === 'string' && pinyinRow ? pinyinRow.split(' ') : []);
    return chars.map((ch, j) => {
      const sep = breaks.includes(j) ? '<span class="rhythm-break" aria-hidden="true">／</span>' : '';
      const py = typeof pyTokens[j] === 'string' ? pyTokens[j] : '';
      // Skip <rt> on punctuation or untranscribed rare glyphs so lines remain clean.
      if (PUNCT.test(ch) || !py || py === ch) {
        return `${sep}<ruby${PUNCT.test(ch) ? ' class="punctuation"' : ''}>${esc(ch)}</ruby>`;
      }
      return `${sep}<ruby>${esc(ch)}<rt${showPinyin ? '' : ' class="pinyin-off"'}>${esc(py)}</rt></ruby>`;
    }).join('');
  }

  function detail({
    item,
    items = [],
    showPinyin = false,
    showBreaks = false,
    slowSpeech = true,
    speechRateId = null,
    age,
    speechPhase = 'idle',
    speechKey = null,
    rhythm = null,
    worldAuthors = [],
    bookContext = null,
    pronunciationHtml = '',
    appreciationHtml = '',
    exportNotes = false,
  } = {}) {
    if (!item || typeof item !== 'object') return '';
    const safeItems = Array.isArray(items) ? items : [];
    const lines = Array.isArray(item.lines) ? item.lines : [];
    const isSongCi = item.form === '宋词';
    const isMengxue = item.form === '蒙学';
    const isGuwen = item.form === '古文';
    const isProse = isMengxue || isGuwen;
    const collectionLabel = itemCollection(item);
    const dynastyLabel = itemDynasty(item);
    const effectiveBreaks = !isSongCi && !isGuwen && Boolean(showBreaks);
    const rateOptions = [
      { id: 'gentle', label: '轻柔 0.68×' },
      { id: 'slow', label: '舒缓 0.80×' },
      { id: 'normal', label: '常速 0.95×' },
      { id: 'brisk', label: '轻快 1.08×' },
    ];
    const activeRateId = rateOptions.some(r => r.id === speechRateId) ? speechRateId : (slowSpeech ? 'slow' : 'normal');
    const speechActive = ['preparing', 'playing'].includes(speechPhase);
    const keyStr = typeof speechKey === 'string' ? speechKey : '';
    const isLineKey = keyStr.startsWith('line:') || keyStr.startsWith('anthology-line:');
    const poemOn = speechActive && !isLineKey;

    const linesHtml = lines.map((line, i) => {
      const chars = Array.from(line);
      const nonPunctCount = chars.filter(ch => !PUNCT.test(ch)).length;
      const isLong = nonPunctCount > 8;
      const breaks = effectiveBreaks
        ? (isMengxue ? (rhythm?.breaksForMengxue?.(line) || []) : (rhythm?.breaksForLine?.(line) || []))
        : [];
      const pyRow = Array.isArray(item.pinyin) ? item.pinyin[i] : '';
      const rubyHtml = renderRubyLine(line, pyRow, Boolean(showPinyin), breaks);
      const lineOn = speechActive && (keyStr === `line:${i}` || keyStr === `anthology-line:${i}`);
      const lineStateClass = lineOn ? (speechPhase === 'preparing' ? ' speech-pending' : ' speech-current') : '';
      return `<div class="anthology-line${isLong ? ' anthology-line-long' : ''}${lineStateClass}" data-poem-line="${i}">${rubyHtml}<button type="button" class="single-line-listen" data-anthology-read-line="${i}" data-line-text="${esc(line)}" aria-label="${lineOn ? `停止第${i + 1}句朗读` : `听第${i + 1}句：${esc(line)}`}" aria-pressed="${lineOn ? 'true' : 'false'}">${lineOn ? CLOSE_SVG : VOLUME_SVG}</button></div>`;
    }).join('');

    let speechStatusText = '点诗句旁的喇叭，可以只听一句。朗读由设备提供，不录音也不计分。';
    if (speechActive) {
      const subject = isLineKey ? `第 ${Number(keyStr.split(':')[1]) + 1} 句` : (isSongCi ? '这首词' : (isProse ? '这篇文章' : '这首诗'));
      speechStatusText = speechPhase === 'preparing'
        ? `正在准备${subject}，可以随时停止。`
        : `正在读${subject}，不急着跟上，听一听就好。`;
    } else if (speechPhase === 'unavailable') {
      speechStatusText = '设备暂时没有可用的中文朗读。可以请家长代读，或打开拼音自主读。';
    } else if (speechPhase === 'error') {
      speechStatusText = '这次朗读没有成功。可以自己读，或请家长读一句。';
    }

    const nav = neighbors(safeItems, item.id);
    const more = sameAuthor(safeItems, item, 6);
    const formLabel = item.form || '古诗';
    const hasPoetProfile = Array.isArray(worldAuthors) && worldAuthors.includes(item.author);
    const hasBook = Boolean(bookContext && bookContext.chapter && Array.isArray(bookContext.chapter.items));

    const backButton = hasBook
      ? `<button type="button" class="text-button" data-book-back="${esc(bookContext.chapter.id)}">← 返回诗文目录</button>`
      : '<button type="button" class="text-button" data-page="anthology">← 返回唐诗宋词藏书阁</button>';

    const bookBarHtml = hasBook
      ? `<div class="book-reading-bar">
          <div class="book-reading-meta">
            <span class="book-reading-vol">${esc(bookContext.chapter.volumeLabel)}</span>
            <strong>《${esc(bookContext.chapter.title)}》 · 第 ${bookContext.index + 1} / ${bookContext.total} 篇</strong>
          </div>
          <details class="book-toc-drawer" data-chapter="${esc(bookContext.chapter.id)}">
            <summary>展开本卷目录（${bookContext.total} 篇）</summary>
            <ol class="book-drawer-list">${bookContext.chapter.items.map((entry, idx) => `<li>
              <button type="button" class="book-drawer-item${entry.id === item.id ? ' current' : ''}" data-book-read="${esc(entry.id)}"${entry.id === item.id ? ' aria-current="page"' : ''}>
                <span class="book-drawer-num">${String(idx + 1).padStart(2, '0')}</span>
                <span class="book-drawer-title">${esc(entry.title)}</span>
                <small class="book-drawer-author">${esc(entry.author)}</small>
              </button>
            </li>`).join('')}</ol>
          </details>
        </div>`
      : '';

    let navHtml = '';
    if (hasBook) {
      const prevCross = bookContext.prev && bookContext.prevChapter && bookContext.prevChapter.id !== bookContext.chapter.id;
      const nextCross = bookContext.next && bookContext.nextChapter && bookContext.nextChapter.id !== bookContext.chapter.id;
      navHtml = `<nav class="anthology-nav" aria-label="按卷翻读上下篇">
        ${bookContext.prev
          ? `<button type="button" class="btn secondary" data-book-read="${esc(bookContext.prev.id)}">${prevCross ? `← 上一卷（${esc(bookContext.prevChapter.title)}）：${esc(bookContext.prev.title)}` : `← 上一篇：${esc(bookContext.prev.title)}`}</button>`
          : '<button type="button" class="btn secondary" disabled>已是全卷第一篇</button>'}
        ${bookContext.next
          ? `<button type="button" class="btn secondary" data-book-read="${esc(bookContext.next.id)}">${nextCross ? `下一卷（${esc(bookContext.nextChapter.title)}）：${esc(bookContext.next.title)} →` : `下一篇：${esc(bookContext.next.title)} →`}</button>`
          : '<button type="button" class="btn secondary" disabled>已是全卷最后一篇</button>'}
      </nav>`;
    } else {
      navHtml = `<nav class="anthology-nav" aria-label="相邻诗文">
        ${nav.prev
          ? `<button type="button" class="btn secondary" data-anthology="${esc(nav.prev.id)}">← 上一首：${esc(nav.prev.title)}</button>`
          : '<button type="button" class="btn secondary" disabled>已是第一首</button>'}
        ${nav.next
          ? `<button type="button" class="btn secondary" data-anthology="${esc(nav.next.id)}">下一首：${esc(nav.next.title)} →</button>`
          : '<button type="button" class="btn secondary" disabled>已是最后一首</button>'}
      </nav>`;
    }

    return `<div class="anthology-detail">
      <div class="anthology-detail-top">
        ${backButton}
        <div class="anthology-detail-top-actions">
          ${hasBook ? '<button type="button" class="text-button" data-page="anthology">去藏书阁检索 ↗</button>' : ''}
          <button type="button" class="text-button" data-action="copy-link">本机直达链接</button>
          ${item.curatedId ? `<button type="button" class="btn secondary anthology-curated-link" data-open="${esc(item.curatedId)}">进入精读课（解意/背诵）↗</button>` : ''}
        </div>
      </div>

      ${bookBarHtml}

      <article class="anthology-card">
        <div class="anthology-reading-controls">
          <div class="anthology-toggle-group">
            <button type="button" class="small-control${showPinyin ? ' on' : ''}" data-action="anthology-pinyin" aria-pressed="${Boolean(showPinyin)}">拼音 ${showPinyin ? '开' : '关'}</button>
            ${isSongCi || isGuwen ? '' : `<button type="button" class="small-control${showBreaks ? ' on' : ''}" data-action="anthology-breaks" aria-pressed="${Boolean(showBreaks)}">${isMengxue ? `拍手节奏 ${showBreaks ? '开' : '关'}` : `节奏停顿 ${showBreaks ? '开' : '关'}`}</button>`}
          </div>
          <span class="anthology-card-badge">${esc(formLabel)} · ${lines.length} 句${item.theme ? ` · ${esc(item.theme)}` : ''}</span>
        </div>

        <header class="anthology-poem-heading">
          <h1>${esc(item.title)}</h1>
          <p>${esc(dynastyLabel)} · ${esc(item.author)} · ${esc(formLabel)}</p>
          ${hasPoetProfile ? `<button type="button" class="text-button anthology-poet-link" data-poet="${esc(item.author)}">认识诗人朋友 · ${esc(item.author)} ↗</button>` : ''}
        </header>

        <div class="anthology-lines" id="anthology-lines">${linesHtml}</div>

        <div class="anthology-listen-tools">
          <button type="button" class="btn primary" data-action="anthology-speak" aria-pressed="${poemOn}">${poemOn ? (speechPhase === 'preparing' ? '准备朗读，点击停止' : '停止朗读') : (isSongCi ? '朗读全词' : (isProse ? '朗读全文' : '朗读全诗'))}</button>
          <label class="anthology-rate-label" for="anthology-rate">语速 <select id="anthology-rate" aria-label="选择朗读语速">${rateOptions.map(r => `<option value="${r.id}"${r.id === activeRateId ? ' selected' : ''}>${r.label}</option>`).join('')}</select></label>
        </div>
        <p class="speech-status" role="status" aria-live="polite" data-phase="${esc(speechPhase)}">${esc(speechStatusText)}</p>

        <div class="anthology-bottom-actions">
          <label class="anthology-export-notes" for="anthology-export-notes"><input id="anthology-export-notes" type="checkbox"${exportNotes ? ' checked' : ''}> 阅读单附赏析小注</label>
          <button type="button" class="btn secondary" data-action="anthology-export">保存离线阅读单 HTML ↗</button>
          <button type="button" class="btn secondary" data-paper-anthology="${esc(item.id)}">加入纸上共读卡 ↗</button>
        </div>

        ${navHtml}

        <details class="anthology-source">
          <summary>诗文出处与说明</summary>
          <p>${esc(collectionLabel)} · ${collectionLabel === '启蒙古文' ? '本地古文语料' : 'poetry.db'} 记录 ${esc(item.sourceId)}</p>
          <p>藏书阁收自本地《${esc(collectionLabel)}》语料，供自由翻阅；未逐首配有启蒙讲解，也不计入学习足迹。</p>
        </details>
      </article>

      ${typeof pronunciationHtml === 'string' ? pronunciationHtml : ''}

      ${typeof appreciationHtml === 'string' ? appreciationHtml : ''}

      <section class="anthology-coread" aria-label="共读小建议">
        <h2>温柔共读小建议</h2>
        <p>${esc(coReadTip(item, age))}</p>
      </section>

      ${more.length ? `<section class="anthology-same-author" aria-label="同作者更多作品">
        <h2>${esc(item.author)}的其他作品</h2>
        <div class="anthology-more-grid">${more.map(renderCard).join('')}</div>
      </section>` : ''}
    </div>`;
  }

  function exportCard(item, { pinyin = false, note = null } = {}) {
    if (!item || typeof item !== 'object' || !Array.isArray(item.lines)) {
      throw new Error('没有找到这首诗。');
    }
    const linesHtml = item.lines.map((line, i) => {
      if (!pinyin) return `<div class="card-line">${esc(line)}</div>`;
      const chars = Array.from(line);
      const pyRow = Array.isArray(item.pinyin) ? item.pinyin[i] : '';
      const pyTokens = Array.isArray(pyRow)
        ? pyRow
        : (typeof pyRow === 'string' && pyRow ? pyRow.split(' ') : []);
      const content = chars.map((ch, j) => {
        const py = typeof pyTokens[j] === 'string' ? pyTokens[j] : '';
        if (PUNCT.test(ch) || !py || py === ch) return esc(ch);
        return `<ruby>${esc(ch)}<rt>${esc(py)}</rt></ruby>`;
      }).join('');
      return `<div class="card-line">${content}</div>`;
    }).join('');

    const hasNote = Boolean(note && typeof note === 'object' && (note.summary || note.appreciation));
    const noteHtml = hasNote
      ? `<section class="card-note"><strong>${esc(note.label || note.tierLabel || '大意与赏析小注')}</strong>${note.summary ? `<p>${esc(note.summary)}</p>` : ''}${note.appreciation ? `<p>${esc(note.appreciation)}</p>` : ''}</section>`
      : '';

    const css = '@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}body{margin:0;background:#edf0e6;color:#33492c;font:14px/1.7 "Microsoft YaHei","Noto Sans CJK SC",sans-serif}.card-help{max-width:190mm;margin:16px auto 0;padding:12px 16px;background:#f5f7ed;border:1px solid #dce4d0;border-radius:10px;font-size:12px;color:#536c46}.card-sheet{max-width:190mm;margin:16px auto;padding:12mm 14mm;background:#fffef9;border:1px solid #d8dfce;border-radius:6px;box-shadow:0 2px 10px #536b4920}.card-head{text-align:center;margin-bottom:6mm;padding-bottom:4mm;border-bottom:1px dashed #dce3d1}.card-head span{font-size:11px;color:#728065}.card-head h1{font:28px/1.5 "STSong","SimSun",serif;margin:6px 0 4px;color:#314b29;font-weight:500}.card-head p{font-size:13px;color:#6c7a60;margin:0}.card-lines{text-align:center;margin:6mm 0}.card-line{font:21px/2.1 "STSong","SimSun",serif;color:#33492c;overflow-wrap:anywhere}.card-line ruby{ruby-align:center}.card-line rt{font:10px/1.3 "Microsoft YaHei",sans-serif;letter-spacing:0;color:#667858}.card-note{margin:6mm 0 4mm;padding:3.5mm 4.5mm;background:#f7f8f0;border-left:3px solid #8ea976;border-radius:5px;font-size:12px;line-height:1.8;color:#4a5e3d}.card-note strong{display:block;font-size:12px;color:#3d5431;margin-bottom:3px}.card-note p{margin:0 0 4px;overflow-wrap:anywhere}.card-note p:last-child{margin-bottom:0}.card-footer{border-top:1px solid #e4e7dc;padding-top:4mm;margin-top:6mm;font-size:10px;line-height:1.8;color:#75836b}.card-footer p{margin:0}@media(max-width:720px){.card-help,.card-sheet{margin:10px}.card-sheet{padding:16px}.card-line{font-size:18px}}@media print{body{background:#fff}.card-help{display:none!important}.card-sheet{max-width:none;margin:0;padding:0;border:0;border-radius:0;box-shadow:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}';
    const collectionLabel = itemCollection(item);
    const dynastyLabel = itemDynasty(item);
    const genreLabel = collectionLabel === '宋词三百首' ? '宋词' : (collectionLabel === '启蒙古文' ? '启蒙古文' : '唐诗');
    const formLabel = item.form || '古诗';
    const themePart = item.theme ? ` · ${esc(item.theme)}` : '';

    return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>诗屿 · ${esc(genreLabel)}藏书阁阅读单 · ${esc(item.title)}</title><style>${css}</style></head><body><div class="card-help">诗屿 · ${esc(collectionLabel)}离线阅读单。可用浏览器菜单打印或另存 PDF，建议 A4 纵向。此文件不含学习足迹，断网也可打开。</div><main class="card-sheet"><header class="card-head"><span>诗屿 · ${esc(collectionLabel)}藏书阁</span><h1>《${esc(item.title)}》</h1><p>${esc(dynastyLabel)} · ${esc(item.author)} · ${esc(formLabel)}${themePart}</p></header><section class="card-lines">${linesHtml}</section>${noteHtml}<footer class="card-footer"><p>诗文出处：${esc(collectionLabel)} · ${collectionLabel === '启蒙古文' ? '本地古文语料' : 'poetry.db'} 记录 ${esc(item.sourceId)}</p><p>诗屿 · 藏书阁自由翻阅阅读单 · 不含学习足迹，不计分，不作为能力测评</p></footer></main></body></html>`;
  }

  const api = {
    PAGE_SIZE,
    collections,
    forms,
    buckets,
    authors,
    themes,
    normalizeFilter,
    filter,
    paginate,
    find,
    neighbors,
    sameAuthor,
    coReadTip,
    gallery,
    detail,
    exportCard,
  };

  if (typeof module === 'object') module.exports = api;
  else root.PoetryAnthology = api;
})(typeof window === 'object' ? window : globalThis);

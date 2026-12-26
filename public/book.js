(function (root) {
  'use strict';

  const PAGE_SIZE = 30;
  const groups = [
    { id: 'recommend', label: '按推荐分卷' },
    { id: 'season', label: '按岁时节令' },
    { id: 'dynasty', label: '按朝代体裁' },
    { id: 'poet', label: '按诗人分卷' },
  ];
  const collections = [
    { id: 'all', label: '诗文全卷' },
    { id: 'tang', label: '唐诗三百首' },
    { id: 'song', label: '宋词三百首' },
    { id: 'classic', label: '启蒙古文' },
  ];

  const PUNCT = /[，。！？、；：“”‘’（）《》·—…,.!?;:\[\]\s]/;

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

  // Strip combining tone marks and punctuation so Hanzi and toneless pinyin match uniformly.
  const foldText = value => String(value == null ? '' : value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s·’'，。！？、；：,.!?;:]/g, '')
    .toLowerCase();

  const itemCollection = item => item?.collection || (String(item?.id || '').startsWith('c') ? '启蒙古文' : (String(item?.id || '').startsWith('s') ? '宋词三百首' : '唐诗三百首'));
  const itemDynasty = item => item?.dynasty || (itemCollection(item) === '宋词三百首' ? '宋' : '唐');

  function poolByCollection(items, collection) {
    const safeItems = Array.isArray(items) ? items.filter(item => item && typeof item === 'object') : [];
    if (collection === 'tang') return safeItems.filter(item => itemCollection(item) === '唐诗三百首');
    if (collection === 'song') return safeItems.filter(item => itemCollection(item) === '宋词三百首');
    if (collection === 'classic') return safeItems.filter(item => itemCollection(item) === '启蒙古文');
    return safeItems.slice();
  }

  function buildRecommendChapters(pool) {
    const defs = [
      { id: 'rec-short', volumeLabel: '卷一', title: '启蒙小诗卷', intro: '唐代五七言短章精粹，明快易诵，适合初读与亲子共赏。', items: [] },
      { id: 'rec-mid', volumeLabel: '卷二', title: '律诗名篇卷', intro: '唐代律诗与中篇佳作，对仗工整，声韵悠扬。', items: [] },
      { id: 'rec-long', volumeLabel: '卷三', title: '古风乐府卷', intro: '唐代长篇歌行与乐府古风，气象开阔，富有故事感。', items: [] },
      { id: 'rec-song-mid', volumeLabel: '卷四', title: '宋词小令卷', intro: '宋词小令与中调名篇，长短句自然流转，清丽动人。', items: [] },
      { id: 'rec-song-long', volumeLabel: '卷五', title: '宋词长调卷', intro: '宋词慢词长调，铺陈细腻，情致深远。', items: [] },
      { id: 'rec-mengxue', volumeLabel: '卷六', title: '蒙学启蒙卷', intro: '《三字经》《千字文》《弟子规》《声律启蒙》《幼学琼林》等蒙学经典，节奏明快，适合拍手诵读。', items: [] },
      { id: 'rec-guwen', volumeLabel: '卷七', title: '古文短章卷', intro: '《论语》《陋室铭》《爱莲说》《记承天寺夜游》等入门小品古文，短小隽永。', items: [] },
    ];
    for (const item of pool) {
      // Classify classics/prose before dynasty checks so Song/Tang prose never leaks into Tang/Song poetry.
      if (itemCollection(item) === '启蒙古文' || item.form === '蒙学' || item.form === '古文') {
        defs[item.form === '古文' ? 6 : 5].items.push(item);
      } else if (itemDynasty(item) === '宋') {
        defs[item.bucket === 'long' ? 4 : 3].items.push(item);
      } else if (item.bucket === 'short') {
        defs[0].items.push(item);
      } else if (item.bucket === 'long') {
        defs[2].items.push(item);
      } else {
        defs[1].items.push(item);
      }
    }
    return defs.filter(ch => ch.items.length > 0).map((ch, index) => ({ ...ch, index }));
  }

  function buildDynastyChapters(pool) {
    const defs = [
      { id: 'dyn-wj', volumeLabel: '唐 · 五言绝句', title: '五言绝句卷', intro: '二十字凝练山水与一瞬心绪，最宜轻声慢读。', items: [] },
      { id: 'dyn-qj', volumeLabel: '唐 · 七言绝句', title: '七言绝句卷', intro: '二十八字写尽江山行旅与人间烟火，朗朗上口。', items: [] },
      { id: 'dyn-wl', volumeLabel: '唐 · 五言律诗', title: '五言律诗卷', intro: '八句五言，平仄对仗之间见山水与远思。', items: [] },
      { id: 'dyn-ql', volumeLabel: '唐 · 七言律诗', title: '七言律诗卷', intro: '声律沉雄华美，写尽盛唐风骨与家国情怀。', items: [] },
      { id: 'dyn-wg', volumeLabel: '唐 · 五言古诗', title: '五言古诗卷', intro: '不拘近体格律，质朴自然，缓缓道来。', items: [] },
      { id: 'dyn-qg', volumeLabel: '唐 · 七言古诗', title: '七言古诗卷', intro: '句式灵活奔放，多长篇歌行与浪漫想象。', items: [] },
      { id: 'dyn-yf', volumeLabel: '唐 · 乐府古诗', title: '乐府与古诗卷', intro: '融乐府民歌与古诗体裁，质朴真挚，节奏鲜明。', items: [] },
      { id: 'dyn-sc', volumeLabel: '宋 · 宋词三百首', title: '宋词三百首卷', intro: '依词牌长短句成篇，感受宋代词人的四季与心境。', items: [] },
      { id: 'dyn-mx', volumeLabel: '启蒙 · 蒙学经典', title: '蒙学启蒙卷', intro: '三字四言与对仗韵语，适合亲子拍手齐诵，亲近传统文化。', items: [] },
      { id: 'dyn-gw', volumeLabel: '古文 · 入门短章', title: '古文短章卷', intro: '先秦至明清经典短篇散文、寓言与游记，读懂故事与志趣。', items: [] },
    ];
    const formMap = { '五言绝句': 0, '七言绝句': 1, '五言律诗': 2, '七言律诗': 3, '五言古诗': 4, '七言古诗': 5, '乐府': 6, '古诗': 6 };
    for (const item of pool) {
      if (itemCollection(item) === '启蒙古文' || item.form === '蒙学' || item.form === '古文') {
        defs[item.form === '古文' ? 9 : 8].items.push(item);
      } else if (itemDynasty(item) === '宋') {
        defs[7].items.push(item);
      } else {
        const slot = Object.hasOwn(formMap, item.form) ? formMap[item.form] : 6;
        defs[slot].items.push(item);
      }
    }
    return defs.filter(ch => ch.items.length > 0).map((ch, index) => ({ ...ch, index }));
  }

  function buildPoetChapters(pool) {
    const byAuthor = new Map();
    for (const item of pool) {
      const name = typeof item.author === 'string' && item.author.trim() ? item.author.trim() : '无名氏';
      if (!byAuthor.has(name)) byAuthor.set(name, []);
      byAuthor.get(name).push(item);
    }
    const sorted = [...byAuthor.entries()]
      .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'zh-CN'));
    const top = sorted.slice(0, 16);
    const topSet = new Set(top.map(([name]) => name));
    const list = top.map(([name, authorItems], i) => {
      const dynasty = itemDynasty(authorItems[0]);
      return {
        id: 'poet-' + (i + 1),
        volumeLabel: '名家 · ' + dynasty,
        title: name + '卷',
        intro: `共收录 ${name} 作品 ${authorItems.length} 篇，可按卷连续翻读。`,
        items: authorItems,
      };
    });

    const tangMore = [];
    const songMore = [];
    const classicMore = [];
    for (const item of pool) {
      const name = typeof item.author === 'string' && item.author.trim() ? item.author.trim() : '无名氏';
      if (topSet.has(name)) continue;
      if (itemCollection(item) === '启蒙古文' || item.form === '蒙学' || item.form === '古文') {
        classicMore.push(item);
      } else if (itemDynasty(item) === '宋') {
        songMore.push(item);
      } else {
        tangMore.push(item);
      }
    }
    if (tangMore.length > 0) {
      list.push({
        id: 'poet-tang-more',
        volumeLabel: '诸家 · 唐',
        title: '唐代诸家合卷',
        intro: `汇集其余唐代名家作品 ${tangMore.length} 篇，一卷阅尽众家气象。`,
        items: tangMore,
      });
    }
    if (songMore.length > 0) {
      list.push({
        id: 'poet-song-more',
        volumeLabel: '诸家 · 宋',
        title: '宋代诸家合卷',
        intro: `汇集其余宋代词人作品 ${songMore.length} 篇，体会宋词百态风华。`,
        items: songMore,
      });
    }
    if (classicMore.length > 0) {
      list.push({
        id: 'poet-classic-more',
        volumeLabel: '诸家 · 启蒙古文',
        title: '启蒙古文合卷',
        intro: `汇集其余蒙学韵语与古文短章 ${classicMore.length} 篇，一卷览尽童蒙经典与小品。`,
        items: classicMore,
      });
    }
    return list.map((ch, index) => ({ ...ch, index }));
  }

  function currentSeasonId(date = new Date()) {
    const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
    const month = d.getMonth() + 1;
    if (month >= 3 && month <= 5) return 'sea-spring';
    if (month >= 6 && month <= 8) return 'sea-summer';
    if (month >= 9 && month <= 11) return 'sea-autumn';
    return 'sea-winter';
  }

  function buildSeasonChapters(pool) {
    const defs = [
      {
        id: 'sea-spring',
        volumeLabel: '春 · 花信清明',
        title: '春日花信卷',
        intro: '东风、杏花、清明与新燕，收集春日里的生机与轻盈。',
        pattern: /春[风日夜雨色草晓水江山花城]|清明|寒食|桃花|杏花|杨柳|黄莺|燕子|东风/g,
        items: [],
      },
      {
        id: 'sea-summer',
        volumeLabel: '夏 · 荷风蝉鸣',
        title: '夏荷清风卷',
        intro: '荷香、竹露、池塘与蝉声，听一卷清凉绵长的夏日诗韵。',
        pattern: /夏日|清夏|荷花|芙蕖|莲叶|池塘|蝉鸣|蝉声|梅雨|石榴|绿荫|竹露|纳凉|萤火|夏/g,
        items: [],
      },
      {
        id: 'sea-autumn',
        volumeLabel: '秋 · 明月重阳',
        title: '秋月重阳卷',
        intro: '秋风、霜叶、明月与重阳登高，感受清澈沉静的秋意。',
        pattern: /秋[风日夜月色水山霜雨意声]|中秋|重阳|茱萸|菊花|枫叶|落叶|寒露|西风|秋/g,
        items: [],
      },
      {
        id: 'sea-winter',
        volumeLabel: '冬 · 梅雪围炉',
        title: '冬雪梅香卷',
        intro: '寒江飞雪、暗香疏影与围炉夜话，伴着诗句过冬。',
        pattern: /冬|白雪|飞雪|瑞雪|寒梅|梅花|蜡梅|红泥|寒江|冰雪|腊月|岁暮|除夕|雪/g,
        items: [],
      },
    ];
    const evergreen = {
      id: 'sea-evergreen',
      volumeLabel: '四时 · 明月雅集',
      title: '四时雅集卷',
      intro: '不限节令的山水怀古、思亲送别与人间雅趣，四时皆可读。',
      items: [],
    };
    for (const item of pool) {
      const titleText = typeof item.title === 'string' ? item.title : '';
      const bodyText = Array.isArray(item.lines) ? item.lines.join('') : '';
      let target = null;
      let bestCount = 0;
      for (const def of defs) {
        const count = (titleText.match(def.pattern) || []).length;
        if (count > bestCount) {
          bestCount = count;
          target = def;
        }
      }
      if (!target) {
        for (const def of defs) {
          const count = (bodyText.match(def.pattern) || []).length;
          if (count > bestCount) {
            bestCount = count;
            target = def;
          }
        }
      }
      (target || evergreen).items.push(item);
    }
    return [...defs, evergreen]
      .filter(ch => ch.items.length > 0)
      .map(({ pattern, ...rest }, index) => ({ ...rest, index }));
  }

  function chapters(items, { group = 'recommend', collection = 'all' } = {}) {
    const cleanGroup = groups.some(g => g.id === group) ? group : 'recommend';
    const cleanCol = collections.some(c => c.id === collection) ? collection : 'all';
    const pool = poolByCollection(items, cleanCol);
    if (!pool.length) return [];
    if (cleanGroup === 'season') return buildSeasonChapters(pool);
    if (cleanGroup === 'dynasty') return buildDynastyChapters(pool);
    if (cleanGroup === 'poet') return buildPoetChapters(pool);
    return buildRecommendChapters(pool);
  }

  function seasonSummary(items, date = new Date()) {
    const chList = chapters(items, { group: 'season', collection: 'all' });
    if (!chList.length) return null;
    const targetId = currentSeasonId(date);
    const active = chList.find(c => c.id === targetId) || chList[0];
    return {
      id: active.id,
      volumeLabel: active.volumeLabel,
      title: active.title,
      count: active.items.length,
      sampleTitle: active.items[0]?.title || '',
    };
  }

  function normalizeState(raw = {}, items = []) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const group = typeof src.group === 'string' && groups.some(g => g.id === src.group) ? src.group : 'recommend';
    const collection = typeof src.collection === 'string' && collections.some(c => c.id === src.collection) ? src.collection : 'all';
    const chList = chapters(items, { group, collection });
    const active = (typeof src.chapter === 'string' && chList.find(c => c.id === src.chapter)) || chList[0] || null;
    const chapter = active ? active.id : '';
    const totalPages = active ? Math.max(1, Math.ceil(active.items.length / PAGE_SIZE)) : 1;
    const parsedPage = Number(src.page);
    const rawPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.trunc(parsedPage) : 1;
    const page = Math.min(totalPages, Math.max(1, rawPage));
    return { group, collection, chapter, page };
  }

  function readingContext(items, { group = 'recommend', collection = 'all', chapter = '', poemId } = {}) {
    if (!Array.isArray(items) || typeof poemId !== 'string' || !poemId) return null;
    const cleanGroup = groups.some(g => g.id === group) ? group : 'recommend';
    const cleanCol = collections.some(c => c.id === collection) ? collection : 'all';
    const chList = chapters(items, { group: cleanGroup, collection: cleanCol });
    if (!chList.length) return null;

    let chIdx = typeof chapter === 'string' && chapter ? chList.findIndex(c => c.id === chapter) : -1;
    let itemIdx = chIdx >= 0 ? chList[chIdx].items.findIndex(x => x && x.id === poemId) : -1;
    if (itemIdx < 0) {
      for (let i = 0; i < chList.length; i++) {
        const found = chList[i].items.findIndex(x => x && x.id === poemId);
        if (found >= 0) {
          chIdx = i;
          itemIdx = found;
          break;
        }
      }
    }
    if (itemIdx < 0) return null;

    const currentChapter = chList[chIdx];
    const total = currentChapter.items.length;
    let prev = null;
    let prevChapter = null;
    if (itemIdx > 0) {
      prev = currentChapter.items[itemIdx - 1];
      prevChapter = currentChapter;
    } else if (chIdx > 0) {
      prevChapter = chList[chIdx - 1];
      prev = prevChapter.items[prevChapter.items.length - 1] || null;
    }

    let next = null;
    let nextChapter = null;
    if (itemIdx < total - 1) {
      next = currentChapter.items[itemIdx + 1];
      nextChapter = currentChapter;
    } else if (chIdx < chList.length - 1) {
      nextChapter = chList[chIdx + 1];
      next = nextChapter.items[0] || null;
    }

    return {
      group: cleanGroup,
      collection: cleanCol,
      chapter: currentChapter,
      index: itemIdx,
      total,
      prev,
      next,
      prevChapter,
      nextChapter,
      chapters: chList,
    };
  }

  function filterChapterItems(items, query = '') {
    const safeItems = Array.isArray(items) ? items.filter(item => item && typeof item === 'object') : [];
    const q = foldText(typeof query === 'string' ? query.slice(0, 60) : '');
    if (!q) return safeItems;
    return safeItems.filter(item => {
      const firstLine = Array.isArray(item.lines) && typeof item.lines[0] === 'string' ? item.lines[0] : '';
      const haystack = foldText([
        item.title || '',
        item.author || '',
        item.authorPinyin || '',
        item.titlePinyin || '',
        firstLine,
      ].join(' '));
      return haystack.includes(q);
    });
  }

  function pickFromChapter(chapter, avoidId = '', seed = null) {
    if (!chapter || !Array.isArray(chapter.items) || chapter.items.length === 0) return null;
    const safeItems = chapter.items.filter(item => item && typeof item === 'object');
    if (safeItems.length === 0) return null;
    const avoid = typeof avoidId === 'string' ? avoidId : '';
    const filtered = safeItems.length > 1 && avoid ? safeItems.filter(item => item.id !== avoid) : safeItems;
    const pool = filtered.length > 0 ? filtered : safeItems;
    const idx = typeof seed === 'number' && Number.isFinite(seed)
      ? Math.abs(Math.trunc(seed)) % pool.length
      : Math.floor(Math.random() * pool.length);
    return pool[idx] || null;
  }

  function renderBookletLines(item, pinyin) {
    const lines = Array.isArray(item.lines) ? item.lines : [];
    return lines.map((line, i) => {
      if (!pinyin) return `<div class="booklet-line">${esc(line)}</div>`;
      const chars = Array.from(line);
      const pyRow = Array.isArray(item.pinyin) ? item.pinyin[i] : '';
      const pyTokens = Array.isArray(pyRow)
        ? pyRow
        : (typeof pyRow === 'string' && pyRow ? pyRow.split(/\s+/) : []);
      const content = chars.map((ch, j) => {
        const py = typeof pyTokens[j] === 'string' ? pyTokens[j] : '';
        if (PUNCT.test(ch) || !py || py === ch) return esc(ch);
        return `<ruby>${esc(ch)}<rt>${esc(py)}</rt></ruby>`;
      }).join('');
      return `<div class="booklet-line">${content}</div>`;
    }).join('');
  }

  function exportBooklet(chapter, { page = 1, pinyin = false, includeNotes = false, noteForItem = null, collectionLabel = '', groupLabel = '' } = {}) {
    if (!chapter || !Array.isArray(chapter.items) || chapter.items.length === 0) {
      throw new Error('当前卷目暂无可导出的作品。');
    }
    const total = chapter.items.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const parsedPage = Number(page);
    const rawPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.trunc(parsedPage) : 1;
    const cleanPage = Math.min(totalPages, rawPage);
    const offset = (cleanPage - 1) * PAGE_SIZE;
    const slice = chapter.items.slice(offset, offset + PAGE_SIZE);
    const colLabel = typeof collectionLabel === 'string' && collectionLabel ? collectionLabel : '诗文全卷';
    const grpLabel = typeof groupLabel === 'string' && groupLabel ? groupLabel : '按卷翻读';
    const withNotes = Boolean(includeNotes) && typeof noteForItem === 'function';

    const tocItemsHtml = slice.map(item => `<li>《${esc(item.title)}》 · ${esc(itemDynasty(item))} · ${esc(item.author)}</li>`).join('');
    const poemsHtml = slice.map((item, idx) => {
      const num = String(offset + idx + 1).padStart(2, '0');
      const formLabel = item.form || '古诗';
      let noteHtml = '';
      if (withNotes) {
        const note = noteForItem(item);
        if (note && (note.summary || note.appreciation)) {
          const noteLabel = note.label || note.tierLabel || '大意与赏析';
          const noteText = [note.summary, note.appreciation].filter(Boolean).join(' ');
          noteHtml = `<div class="booklet-poem-note"><strong>${esc(noteLabel)}</strong><p>${esc(noteText)}</p></div>`;
        }
      }
      return `<article class="booklet-poem">
        <header class="booklet-poem-head">
          <span class="booklet-poem-num">${num}</span>
          <h2>《${esc(item.title)}》</h2>
          <p>${esc(itemDynasty(item))} · ${esc(item.author)} · ${esc(formLabel)}</p>
        </header>
        <div class="booklet-lines">${renderBookletLines(item, Boolean(pinyin))}</div>
        ${noteHtml}
        <footer class="booklet-poem-source">${esc(itemCollection(item))} · ${itemCollection(item) === '启蒙古文' ? '本地古文语料' : 'poetry.db'} 记录 ${esc(item.sourceId || '')}</footer>
      </article>`;
    }).join('');

    const css = '@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}body{margin:0;background:#edf0e6;color:#33492c;font:14px/1.7 "Microsoft YaHei","Noto Sans CJK SC",sans-serif}.booklet-help{max-width:190mm;margin:16px auto 0;padding:12px 16px;background:#f5f7ed;border:1px solid #dce4d0;border-radius:10px;font-size:12px;color:#536c46}.booklet-sheet{max-width:190mm;margin:16px auto;padding:12mm 14mm;background:#fffef9;border:1px solid #d8dfce;border-radius:6px;box-shadow:0 2px 10px #536b4920}.booklet-cover{text-align:center;padding-bottom:6mm;margin-bottom:6mm;border-bottom:1px dashed #dce3d1}.booklet-cover-meta{font-size:11px;color:#728065}.booklet-cover h1{font:28px/1.5 "STSong","SimSun",serif;margin:6px 0 4px;color:#314b29;font-weight:500}.booklet-cover-intro{font-size:13px;color:#5d7050;margin:4px 0 8px}.booklet-cover-range{font-size:12px;color:#6c7a60;margin:0}.booklet-toc{margin:0 0 8mm;padding:4mm 5mm;background:#f7f8f0;border:1px solid #e2e8d7;border-radius:6px}.booklet-toc h2{margin:0 0 6px;font-size:14px;color:#3d5431}.booklet-toc-list{margin:0;padding-left:24px;columns:2;column-gap:18px;font-size:12px;line-height:1.85;color:#455d37}.booklet-toc-list li{break-inside:avoid}.booklet-body{display:grid;gap:7mm}.booklet-poem{padding:4mm 0 5mm;border-bottom:1px dashed #e2e7d8;break-inside:avoid;page-break-inside:avoid}.booklet-poem:last-child{border-bottom:0}.booklet-poem-head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:3mm}.booklet-poem-num{font:italic 14px Georgia,serif;color:#8fa07b}.booklet-poem-head h2{margin:0;font:20px/1.4 "STSong","SimSun",serif;color:#314b29;font-weight:500}.booklet-poem-head p{margin:0;font-size:12px;color:#6c7a60}.booklet-lines{margin:2mm 0 3mm}.booklet-line{font:19px/2.05 "STSong","SimSun",serif;color:#33492c;overflow-wrap:anywhere}.booklet-line ruby{ruby-align:center}.booklet-line rt{font:10px/1.3 "Microsoft YaHei",sans-serif;color:#667858}.booklet-poem-note{margin:3mm 0 2mm;padding:2.5mm 3.5mm;background:#f7f8f0;border-left:3px solid #8ea976;border-radius:4px;font-size:11px;line-height:1.75;color:#4a5e3d}.booklet-poem-note strong{display:block;font-size:11px;color:#3d5431;margin-bottom:2px}.booklet-poem-note p{margin:0;overflow-wrap:anywhere}.booklet-poem-source{font-size:10px;color:#7d8a71}.booklet-footer{border-top:1px solid #e4e7dc;padding-top:4mm;margin-top:6mm;font-size:10px;line-height:1.8;color:#75836b}.booklet-footer p{margin:0}@media(max-width:720px){.booklet-help,.booklet-sheet{margin:10px}.booklet-sheet{padding:16px}.booklet-toc-list{columns:1}.booklet-line{font-size:17px}}@media print{body{background:#fff}.booklet-help{display:none!important}.booklet-sheet{max-width:none;margin:0;padding:0;border:0;border-radius:0;box-shadow:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}';

    return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>诗屿 · 诗集打印本 · ${esc(chapter.title)} · 第 ${cleanPage} 页</title><style>${css}</style></head><body><div class="booklet-help">诗屿 · 离线诗集打印本。建议用浏览器菜单打印或另存 PDF（A4 纵向），单次最多导出 ${PAGE_SIZE} 篇；本文件不含学习足迹，不计分，断网也可打开。</div><main class="booklet-sheet"><header class="booklet-cover"><div class="booklet-cover-meta">${esc(colLabel)} · ${esc(grpLabel)} · ${esc(chapter.volumeLabel || '')}</div><h1>《${esc(chapter.title)}》</h1><p class="booklet-cover-intro">${esc(chapter.intro || '')}</p><p class="booklet-cover-range">第 ${cleanPage} / ${totalPages} 页 · 第 ${offset + 1}–${offset + slice.length} 篇（本册共 ${slice.length} 篇） · 拼音：${pinyin ? '开' : '关'} · 赏析小注：${includeNotes ? '开' : '关'}</p></header><section class="booklet-toc" aria-label="本册目录"><h2>本册卷内目录</h2><ol class="booklet-toc-list" start="${offset + 1}">${tocItemsHtml}</ol></section><section class="booklet-body">${poemsHtml}</section><footer class="booklet-footer"><p>诗文出处：本地《唐诗三百首》《宋词三百首》及启蒙古文语料 · 诗屿 · 按卷翻读离线诗集。</p><p>本打印本仅供离线阅读与亲子共读，不计分，不含学习足迹，不作为能力测评。</p></footer></main></body></html>`;
  }

  function view({ items = [], state = {}, age, filterQuery = '', density = 'detail', exportPinyin = false, exportNotes = false, bookmark = null } = {}) {
    const safeItems = Array.isArray(items) ? items : [];
    const clean = normalizeState(state, safeItems);
    const cleanQuery = typeof filterQuery === 'string' ? filterQuery.slice(0, 60) : '';
    const cleanDensity = density === 'compact' ? 'compact' : 'detail';
    const hasQuery = Boolean(cleanQuery.trim());
    const chList = chapters(safeItems, { group: clean.group, collection: clean.collection });
    const activeChapter = chList.find(c => c.id === clean.chapter) || chList[0] || null;
    const total = activeChapter ? activeChapter.items.length : 0;
    const filteredItems = activeChapter ? (hasQuery ? filterChapterItems(activeChapter.items, cleanQuery) : activeChapter.items) : [];
    const filteredTotal = filteredItems.length;
    const totalPages = Math.max(1, Math.ceil(filteredTotal / PAGE_SIZE));
    const page = Math.min(totalPages, Math.max(1, clean.page));
    const offset = (page - 1) * PAGE_SIZE;
    const pageItems = filteredItems.slice(offset, offset + PAGE_SIZE);
    const first = activeChapter && activeChapter.items[0] ? activeChapter.items[0] : null;
    const colCounts = {
      all: poolByCollection(safeItems, 'all').length,
      tang: poolByCollection(safeItems, 'tang').length,
      song: poolByCollection(safeItems, 'song').length,
      classic: poolByCollection(safeItems, 'classic').length,
    };

    const youngNotice = age === '2–3'
      ? `<div class="book-young">
          <p>2–3 岁宝宝以家长挑选短章轻声念读、感受韵律为主，自由翻阅不要求识字、答题或背诵。</p>
          <button type="button" class="text-button" data-page="nursery">去亲子小院看图玩 ↗</button>
        </div>`
      : '';

    const ribbonHtml = bookmark && bookmark.poemId && bookmark.title
      ? `<section class="book-ribbon" aria-label="本次翻读夹页">
          <div class="book-ribbon-info">
            <strong>本次翻读夹页 · 《${esc(bookmark.title)}》 · ${esc(bookmark.author || '')} · 来自《${esc(bookmark.chapterTitle || '')}》</strong>
            <small>仅暂存本页内存，不写入学习足迹</small>
          </div>
          <div class="book-ribbon-actions">
            <button type="button" class="btn secondary" data-book-resume="${esc(bookmark.poemId)}">继续翻读这页 ↗</button>
            <button type="button" class="text-button" data-action="book-bookmark-clear">收起</button>
          </div>
        </section>`
      : '';

    const seasonNowId = clean.group === 'season' ? currentSeasonId() : '';
    const chaptersHtml = chList.map(ch => {
      const isCurrent = activeChapter && ch.id === activeChapter.id;
      const isNowSeason = Boolean(seasonNowId && ch.id === seasonNowId);
      return `<button type="button" class="book-chapter-btn${isCurrent ? ' active' : ''}" data-book-chapter="${esc(ch.id)}" aria-pressed="${isCurrent}">
        <span class="book-chapter-vol">${esc(ch.volumeLabel)}${isNowSeason ? '<span class="book-season-now">当季</span>' : ''}</span>
        <strong class="book-chapter-title">${esc(ch.title)}</strong>
        <small class="book-chapter-count">${ch.items.length} 篇</small>
      </button>`;
    }).join('');

    const entriesHtml = pageItems.map((item, idx) => {
      const lines = Array.isArray(item.lines) ? item.lines : [];
      const firstLine = lines[0] || '';
      const dynastyLabel = itemDynasty(item);
      const formLabel = item.form || '古诗';
      const isBookmarked = Boolean(bookmark && item.id === bookmark.poemId);
      return `<li class="book-entry-item">
        <button type="button" class="book-entry${isBookmarked ? ' is-bookmarked' : ''}" data-book-read="${esc(item.id)}">
          <span class="book-entry-num">${String(offset + idx + 1).padStart(2, '0')}</span>
          <span class="book-entry-main">
            <span class="book-entry-head">
              <strong>${esc(item.title)}</strong>
              ${item.curatedId ? '<span class="book-curated-badge">精读课</span>' : ''}
              ${isBookmarked ? '<span class="book-mark-badge">刚才读过</span>' : ''}
            </span>
            <span class="book-entry-meta">${esc(dynastyLabel)} · ${esc(item.author)} · ${esc(formLabel)} · ${lines.length} 句</span>
            <span class="book-entry-preview">${esc(firstLine)}</span>
          </span>
          <span class="book-entry-arrow" aria-hidden="true">↗</span>
        </button>
      </li>`;
    }).join('');

    const rangeText = hasQuery
      ? `卷内命中 ${filteredTotal} / ${total} 篇${pageItems.length ? ` · 当前第 ${offset + 1}–${offset + pageItems.length} 篇` : ''}`
      : `本卷共 ${total} 篇${pageItems.length ? ` · 当前第 ${offset + 1}–${offset + pageItems.length} 篇` : ''}`;

    const listBodyHtml = pageItems.length
      ? `<ol class="book-entry-list${cleanDensity === 'compact' ? ' compact' : ''}" start="${offset + 1}">${entriesHtml}</ol>`
      : `<div class="book-empty">
          <p>本卷内没有找到符合“${esc(cleanQuery)}”的作品。</p>
          <button type="button" class="btn secondary" data-action="book-filter-clear">清空卷内筛选</button>
        </div>`;

    const tocHtml = activeChapter
      ? `<section class="book-toc" aria-label="${esc(activeChapter.title)}目录">
          <header class="book-toc-head">
            <div>
              <span class="book-toc-vol">${esc(activeChapter.volumeLabel)}</span>
              <h2>${esc(activeChapter.title)}</h2>
              <p>${esc(activeChapter.intro)}（共 ${total} 篇 · 自由翻阅不计入学习足迹）</p>
            </div>
            <div class="book-toc-actions">
              ${first ? `<button type="button" class="btn primary" data-book-read="${esc(first.id)}">从本卷第 1 篇开始读 ↗</button>` : ''}
              <button type="button" class="btn secondary" data-action="book-pick"${total ? '' : ' disabled'}>随手翻一页 ✦</button>
            </div>
          </header>
          <div class="book-toc-toolbar">
            <div class="book-filter-wrap">
              <input id="book-filter" type="search" maxlength="60" value="${esc(cleanQuery)}" placeholder="在本卷内快查诗题、作者、首句或拼音" aria-label="在本卷目录内筛选">
              <button type="button" class="btn secondary" data-action="book-filter-clear">清空</button>
            </div>
            <div class="book-density-switch" role="group" aria-label="目录排版密度">
              <button type="button" class="book-chip${cleanDensity === 'detail' ? ' active' : ''}" data-book-density="detail" aria-pressed="${cleanDensity === 'detail'}">详览</button>
              <button type="button" class="book-chip${cleanDensity === 'compact' ? ' active' : ''}" data-book-density="compact" aria-pressed="${cleanDensity === 'compact'}">紧凑</button>
            </div>
          </div>
          <div class="book-export-bar">
            <span class="book-export-range">${rangeText}</span>
            <div class="book-export-actions">
              <div class="book-export-checks">
                <label class="book-export-pinyin" for="book-export-pinyin"><input id="book-export-pinyin" type="checkbox"${exportPinyin ? ' checked' : ''}> 诗集带拼音</label>
                <label class="book-export-pinyin" for="book-export-notes"><input id="book-export-notes" type="checkbox"${exportNotes ? ' checked' : ''}> 附大意/赏析小注</label>
              </div>
              <button type="button" class="text-button" data-paper-book-chapter="${esc(activeChapter.id)}"${pageItems.length ? '' : ' disabled'}>挑本页前 ${Math.min(4, pageItems.length)} 篇做纸上共读卡 ↗</button>
              <button type="button" class="btn secondary" data-action="book-export"${pageItems.length ? '' : ' disabled'}>导出本页诗集打印本（${pageItems.length} 篇）↗</button>
            </div>
          </div>
          ${listBodyHtml}
          <nav class="book-pager" aria-label="本卷目录分页">
            <button type="button" class="btn secondary" data-book-page="${page - 1}"${page <= 1 ? ' disabled' : ''}>上一页</button>
            <span class="book-pager-info">第 ${page} / ${totalPages} 页 · ${hasQuery ? `卷内命中 ${filteredTotal} / ${total} 篇` : `本卷共 ${total} 篇`}</span>
            <button type="button" class="btn secondary" data-book-page="${page + 1}"${page >= totalPages ? ' disabled' : ''}>下一页</button>
          </nav>
        </section>`
      : `<section class="book-toc"><p class="book-empty">当前卷目暂无作品，请切换馆藏或分卷方式。</p></section>`;

    return `<div class="book-page">
      <div class="page-heading">
        <span class="eyebrow">POETRY BOOK CATALOGUE · FREE READING</span>
        <h1>诗文目录 · 按卷翻读</h1>
        <p>像翻开一部纸质诗集，按推荐、岁时节令、朝代体裁或名家分卷顺读 ${colCounts.all} 篇唐诗宋词与启蒙古文。自由翻阅不计分，不写入学习足迹。</p>
      </div>
      ${youngNotice}
      <section class="book-controls" aria-label="目录分卷与馆藏切换">
        <div class="book-control-row">
          <div class="book-control-block">
            <span class="book-control-label">编卷方式</span>
            <div class="book-chip-row" role="group" aria-label="编卷方式">
              ${groups.map(g => `<button type="button" class="book-chip${clean.group === g.id ? ' active' : ''}" data-book-group="${esc(g.id)}" aria-pressed="${clean.group === g.id}">${esc(g.label)}</button>`).join('')}
            </div>
          </div>
          <div class="book-control-block">
            <span class="book-control-label">选择全卷</span>
            <div class="book-chip-row" role="group" aria-label="选择全卷">
              ${collections.map(c => `<button type="button" class="book-chip${clean.collection === c.id ? ' active' : ''}" data-book-col="${esc(c.id)}" aria-pressed="${clean.collection === c.id}">${esc(c.label)}<small>${colCounts[c.id]}</small></button>`).join('')}
            </div>
          </div>
        </div>
        <div class="book-filter-link">
          <span>想按诗句、作者或无调拼音精确检索？</span>
          <button type="button" class="text-button" data-page="anthology">去藏书阁条件检索 ↗</button>
        </div>
      </section>
      ${ribbonHtml}
      <div class="book-layout">
        <aside class="book-chapters" aria-label="诗文卷目">
          <h2>全书卷次（${chList.length} 卷）</h2>
          <div class="book-chapter-list">${chaptersHtml}</div>
        </aside>
        ${tocHtml}
      </div>
    </div>`;
  }

  const api = {
    PAGE_SIZE,
    groups,
    collections,
    foldText,
    poolByCollection,
    currentSeasonId,
    seasonSummary,
    chapters,
    filterChapterItems,
    pickFromChapter,
    normalizeState,
    readingContext,
    exportBooklet,
    view,
  };

  if (typeof module === 'object') module.exports = api;
  else root.PoetryBook = api;
})(typeof window === 'object' ? window : globalThis);

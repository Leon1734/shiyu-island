(function (root) {
  'use strict';

  const modes = ['off', 'adult-first', 'child-first'];
  const roles = { adult: '大人读', child: '孩子读', together: '一起读' };
  const shortRoles = { adult: '大人', child: '孩子', together: '一起' };
  const PUNCT = /[，。！？、；：,.!?;:]/;
  const HANZI = /[\u3400-\u9fff]/;

  const esc = value => String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

  function breaksForLine(line) {
    if (typeof line !== 'string' || !line) return [];
    const chars = Array.from(line);
    // Skip automatic caesuras when internal punctuation already structures the line.
    let end = chars.length;
    while (end > 0 && PUNCT.test(chars[end - 1])) end--;
    for (let i = 0; i < end; i++) {
      if (PUNCT.test(chars[i])) return [];
    }
    const hanzi = [];
    for (let i = 0; i < chars.length; i++) {
      if (HANZI.test(chars[i])) hanzi.push(i);
    }
    const raw = hanzi.length === 5 ? [hanzi[2]] : hanzi.length === 7 ? [hanzi[2], hanzi[4]] : [];
    return raw.filter(i => i > 0 && i < chars.length && !PUNCT.test(chars[i]));
  }

  function breaksForMengxue(line) {
    if (typeof line !== 'string' || !line) return [];
    const chars = Array.from(line);
    const clauses = [];
    let current = [];
    for (let i = 0; i < chars.length; i++) {
      if (HANZI.test(chars[i])) {
        current.push(i);
      } else if (current.length > 0) {
        clauses.push(current);
        current = [];
      }
    }
    if (current.length > 0) clauses.push(current);

    const nonDui3Count = clauses.filter(c => c.length === 3 && chars[c[1]] !== '对').length;
    const raw = [];
    for (let ci = 0; ci < clauses.length; ci++) {
      const hanzi = clauses[ci];
      const len = hanzi.length;
      if (len === 4 || len === 5) {
        raw.push(hanzi[2]);
      } else if (len === 6 || len === 7) {
        raw.push(hanzi[2], hanzi[4]);
      } else if (len === 3) {
        if (chars[hanzi[1]] === '对') {
          raw.push(hanzi[1]);
        } else if (ci > 0) {
          const hasAdjacent3 = clauses[ci - 1].length === 3 || (ci + 1 < clauses.length && clauses[ci + 1].length === 3);
          if (hasAdjacent3 || nonDui3Count > 1) raw.push(hanzi[0]);
        }
      }
    }
    return [...new Set(raw)].filter(i => i > 0 && i < chars.length).sort((a, b) => a - b);
  }

  function breaksForPoem(poem) {
    const lines = Array.isArray(poem?.lines) ? poem.lines : [];
    return lines.map(breaksForLine);
  }

  function segments(line) {
    if (typeof line !== 'string' || !line) return [];
    const chars = Array.from(line);
    const breaks = breaksForLine(line);
    if (breaks.length > 0) {
      const parts = [];
      let start = 0;
      for (const idx of breaks) {
        parts.push(chars.slice(start, idx).join(''));
        start = idx;
      }
      parts.push(chars.slice(start).join(''));
      return parts.filter(Boolean);
    }
    const parts = [];
    let buf = '';
    for (let i = 0; i < chars.length; i++) {
      buf += chars[i];
      const atPunctEnd = PUNCT.test(chars[i]) && !(i + 1 < chars.length && PUNCT.test(chars[i + 1]));
      if (atPunctEnd) {
        parts.push(buf);
        buf = '';
      }
    }
    if (buf) parts.push(buf);
    return parts;
  }

  function roleForLine(lineIndex, lineCount, mode) {
    if (mode !== 'adult-first' && mode !== 'child-first') return null;
    if (!Number.isInteger(lineIndex) || !Number.isInteger(lineCount) || lineCount <= 0) return null;
    if (lineIndex < 0 || lineIndex >= lineCount) return null;
    if (lineCount % 2 === 1 && lineIndex === lineCount - 1) return 'together';
    const even = lineIndex % 2 === 0;
    return mode === 'adult-first' ? (even ? 'adult' : 'child') : (even ? 'child' : 'adult');
  }

  function normalize(state, poem) {
    const raw = state && typeof state === 'object' ? state : {};
    const mode = modes.includes(raw.mode) ? raw.mode : 'off';
    const maxTurn = Math.max(0, (poem?.lines?.length || 1) - 1);
    const parsed = Number(raw.turn);
    const turn = Number.isFinite(parsed) ? Math.max(0, Math.min(maxTurn, Math.trunc(parsed))) : 0;
    return {
      showBreaks: Boolean(raw.showBreaks),
      mode,
      turn,
    };
  }

  function ageTip(age) {
    const tips = {
      '2–3': '家长先轻轻读，孩子只要跟着拍拍手或接最后一个词，不要求跟完。',
      '4–6': '先顺着停顿读稳，再玩一句一接；想停下或换人接读随时都可以。',
      '7–9': '可以试着让孩子领读第一句，留意二三或二二三的停顿呼吸。',
      '10–12': '试着自己把握停连和轻重音，也可以和家人互换角色读一轮。',
    };
    return tips[age] || tips['7–9'];
  }

  function lineBadge(lineIndex, poem, state) {
    const clean = normalize(state, poem);
    if (clean.mode === 'off') return '';
    const count = Array.isArray(poem?.lines) ? poem.lines.length : 0;
    const role = roleForLine(lineIndex, count, clean.mode);
    if (!role) return '';
    return `<span class="rhythm-role rhythm-role-${role}" aria-label="本句${roles[role]}">${shortRoles[role]}</span>`;
  }

  function panel({ poem, state, age, speechPhase = 'idle', speechKey = null } = {}) {
    const lines = Array.isArray(poem?.lines) ? poem.lines : [];
    const poemId = poem?.id || '';
    const clean = normalize(state, poem);
    const modeLabels = {
      off: '关闭轮读',
      'adult-first': '大人先读',
      'child-first': '孩子先读',
    };

    let turnSection = '';
    if (clean.mode !== 'off' && lines.length > 0) {
      const currentLine = lines[clean.turn] || '';
      const currentRole = roleForLine(clean.turn, lines.length, clean.mode);
      const roleLabel = currentRole ? roles[currentRole] : '';
      const beats = segments(currentLine)
        .map(seg => `<span class="rhythm-beat">${esc(seg)}</span>`)
        .join('<span class="rhythm-beat-sep" aria-hidden="true">／</span>');
      const speakingLine = speechKey === `line:${clean.turn}` && ['preparing', 'playing'].includes(speechPhase);

      const lineButtons = lines.map((line, i) => {
        const lineRole = roleForLine(i, lines.length, clean.mode);
        const short = lineRole ? shortRoles[lineRole] : '';
        return `<button class="rhythm-turn-btn${clean.turn === i ? ' active' : ''}" data-rhythm-turn="${i}" aria-pressed="${clean.turn === i}" aria-label="第${i + 1}句：${esc(line)}（${esc(lineRole ? roles[lineRole] : '')}）">第${i + 1}句 · ${esc(short)}</button>`;
      }).join('');

      turnSection = `
        <div class="rhythm-turn-card">
          <p class="rhythm-turn-status" role="status" tabindex="-1">第 ${clean.turn + 1} / ${lines.length} 句 · ${esc(roleLabel)}</p>
          <div class="rhythm-beats" aria-label="本句节奏分拍">${beats}</div>
          <div class="rhythm-turn-actions">
            <button class="btn secondary" data-action="rhythm-speak" aria-pressed="${speakingLine}">${speakingLine ? '停止朗读' : '听这一句'}</button>
            <button class="btn secondary" data-action="rhythm-prev" ${clean.turn <= 0 ? 'disabled' : ''}>上一句</button>
            <button class="btn secondary" data-action="rhythm-next" ${clean.turn >= lines.length - 1 ? 'disabled' : ''}>下一句</button>
          </div>
        </div>
        <div class="rhythm-section">
          <span class="rhythm-section-label">自由选一句</span>
          <div class="rhythm-turn-list" role="group" aria-label="选择轮读诗句">${lineButtons}</div>
        </div>
      `;
    }

    const modeButtons = modes.map(m => (
      `<button class="rhythm-mode-btn${clean.mode === m ? ' active' : ''}" data-rhythm-mode="${m}" aria-pressed="${clean.mode === m}">${modeLabels[m]}</button>`
    )).join('');

    return `<details class="rhythm-panel" id="rhythm-panel" data-poem="${esc(poemId)}">
      <summary>节奏与亲子轮读<small>一起读一句、接一句 · 可跳过</small></summary>
      <div class="rhythm-panel-body">
        <div class="rhythm-section">
          <button class="rhythm-breaks-btn${clean.showBreaks ? ' active' : ''}" data-action="rhythm-breaks" aria-pressed="${clean.showBreaks}">节奏停顿：${clean.showBreaks ? '已显示' : '未显示'}</button>
        </div>
        <div class="rhythm-section">
          <span class="rhythm-section-label">亲子轮读分工</span>
          <div class="rhythm-mode-group" role="group" aria-label="亲子轮读分工">${modeButtons}</div>
        </div>
        ${turnSection}
        <p class="rhythm-age-tip">${esc(ageTip(age))}</p>
        <p class="rhythm-note">节奏与轮读不计分、不录音、不写入成长足迹；进入解意或背诵阶段会自动收起。</p>
      </div>
    </details>`;
  }

  const api = {
    modes,
    roles,
    shortRoles,
    breaksForLine,
    breaksForMengxue,
    breaksForPoem,
    segments,
    roleForLine,
    normalize,
    ageTip,
    lineBadge,
    panel,
  };

  if (typeof module === 'object') module.exports = api;
  else root.PoetryRhythm = api;
})(typeof window === 'object' ? window : globalThis);

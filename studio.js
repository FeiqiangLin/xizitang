'use strict';
const letters = (s) => [...s].filter((c) => /\p{Script=Han}/u.test(c));
const loaded = new Map();
function getChunk(k) {
  if (!loaded.has(k))
    loaded.set(
      k,
      new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = 'assets/data/' + k + '.js';
        s.onload = ok;
        s.onerror = () => {
          loaded.delete(k);
          no();
        };
        document.head.append(s);
      }),
    );
  return loaded.get(k);
}
async function glyph(c) {
  await getChunk('base');
  let part = c.codePointAt(0) >> 10;
  if (!window.hanzi[c] && part >= 11 && part <= 39 && part !== 12) await getChunk(part);
  return window.hanzi[c];
}
let studioState, raf;
function disposeStudio() {
  cancelAnimationFrame(raf);
  studioState = null;
}
function strokePaths(paths, color = '#242b2b', width = 22) {
  return paths
    .map((p) =>
      p.length === 1
        ? `<circle cx="${p[0][0]}" cy="${p[0][1]}" r="${width / 2}" fill="${color}"/>`
        : `<polyline points="${p.join(' ')}" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke="${color}" stroke-width="${width}"/>`,
    )
    .join('');
}
function inkPreview(paths) {
  return `<svg class="ink-preview" viewBox="0 0 1024 1024" role="img" aria-label="手写稿">${strokePaths(paths)}</svg>`;
}
function outline(data, color) {
  return `<g transform="translate(0 900) scale(1 -1)" fill="${color}">${data.strokes.map((d) => '<path d="' + d + '"/>').join('')}</g>`;
}
function studio(str, id, fromPen = false) {
  const penOrigin = fromPen && penUnitFor(id + 1) >= 0;
  const lesson = lessons[id],
    seq = letters(str).slice(0, 12);
  if (!seq.length) seq.push('永');
  if (lesson && seq.length === 1) {
    const all = [...new Set(letters(lesson.sample))];
    if (all.includes(seq[0])) seq.push(...all.filter((c) => c !== seq[0]).slice(0, 11));
  }
  let s = (studioState = {
    seq,
    id,
    char: seq[0],
    paths: [],
    book: new Map(),
    mode: 'copy',
    stroke: 0,
    data: null,
    playing: false,
    request: 0,
  });
  state.recent = s.seq.join('');
  save();
  main.innerHTML = `<div class="wrap inner-page studio">${lesson ? crumbs([link('#lesson/' + (id + 1), lesson.title), ...(penOrigin ? [link('#pen/' + (penUnitFor(id + 1) + 1), '运笔与控笔')] : []), '练字室']) : ''}
 <div class="studio-head">${sectionTop(lesson ? '第 ' + (lesson.id + 1) + ' 课 · 随课练习' : '自由练习', '练字室')}<form id="char-form" class="search-input"><input type="text" lang="zh-CN" id="char-input" autocomplete="off" aria-label="输入练习汉字" placeholder="输入想练的汉字，最多 12 个" maxlength="60"><button class="btn primary small">换字</button></form></div>
 <div class="char-choices">${[...new Set(seq)].map((c) => action('char:' + c, c, c === s.char ? 'active' : '')).join('')}
 ${action('selectLesson', icon('book-open', 16) + '从课程选字', 'sub-link')}</div>
 <div class="studio-board panel">
 <section><div class="box-title"><h3>笔顺示范</h3><small id="stroke-count" aria-live="polite"></small></div>
 <div class="paper-grid model" id="model"></div>
 <div class="art-actions">${action('backstep', icon('chevron-left', 18), 'icon-btn', '上一笔')}${action('animate', icon('play', 16) + '播放笔顺', 'btn light small')}${action('step', icon('chevron-right', 18), 'icon-btn', '下一笔')}</div></section>
 <section><div class="box-title"><h3>动笔练习</h3><div class="modes">${['临写', '描红', '对照'].map((t, i) => action('mode:' + ['copy', 'trace', 'compare'][i], t, i ? '' : 'active')).join('')}</div></div>
 <div class="paper-grid" id="drawing"><svg viewBox="0 0 1024 1024" id="guide-ink"></svg><canvas id="draw" width="1024" height="1024" aria-label="手写区，使用鼠标或手指书写"></canvas></div>
 <div class="art-actions">${action('undo', icon('undo-2', 17) + '撤销', 'sub-link')}${action('clear', icon('eraser', 17) + '清空', 'sub-link')}${action('keep', icon('save', 16) + '存稿', 'btn primary small')}</div></section>
 </div>
 <div class="pen-studio-link">${link('#pen/' + (penUnitFor(id + 1) < 0 ? penProgress().next + 1 : penUnitFor(id + 1) + 1), icon('pen-tool', 17) + ' 运笔与控笔 · 看起笔、行笔和收笔 ' + icon('arrow-right', 16), 'sub-link red')}<small>屏幕练习只记录轨迹，笔压与出锋请用钢笔在纸上体会。</small></div>
 <div class="studio-note"><span>${icon('lightbulb', 19)}</span><p id="tip"></p></div>
 <div class="panel studio-print"><div><h3>在纸上练</h3><p>用本组汉字生成田字格，每字一行，含范字、描红与空格。</p></div>${action('print', icon('printer', 17) + '打印字帖', 'btn light')}${penOrigin ? link('#pen/' + (penUnitFor(id + 1) + 1), icon('arrow-left', 16) + '返回控笔练习', 'btn subtle') : lesson ? link('#lesson/' + (id + 1), icon('arrow-left', 16) + '返回课程', 'btn subtle') : ''}</div></div>`;
  $('#char-form').onsubmit = (e) => {
    e.preventDefault();
    const chars = letters($('#char-input').value).slice(0, 12).join('');
    if (!chars) {
      toast('请输入至少一个汉字');
      return;
    }
    if (chars === seq.join('')) {
      selectChar(chars[0]);
      $('#char-input').value = '';
      return;
    }
    location.hash = 'practice/' + chars;
  };
  const cv = $('#draw');
  let current = null;
  const pt = (e) => {
    const rect = cv.getBoundingClientRect();
    return [
      Math.round(((e.clientX - rect.left) / rect.width) * 1024),
      Math.round(((e.clientY - rect.top) / rect.height) * 1024),
    ].map((x) => Math.min(1024, Math.max(0, x)));
  };
  cv.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || current !== null) return;
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    current = e.pointerId;
    s.paths.push([pt(e)]);
    repaint();
  };
  cv.onpointermove = (e) => {
    if (e.pointerId !== current) return;
    const line = s.paths.at(-1);
    if (!line) return;
    for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const a = pt(p),
        b = line.at(-1);
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 2) line.push(a);
    }
    repaint();
  };
  cv.onpointerup =
    cv.onpointercancel =
    cv.onlostpointercapture =
      (e) => {
        if (e.pointerId === current) {
          current = null;
          studioTip();
        }
      };
  selectChar(s.char);
}
async function selectChar(c) {
  const s = studioState;
  cancelAnimationFrame(raf);
  s.playing = false;
  s.data = null;
  s.book.set(s.char, s.paths);
  s.char = c;
  s.paths = s.book.get(c) || [];
  s.stroke = 0;
  $('[data-action=animate]').innerHTML = icon('play', 16) + '播放笔顺';
  $$('.char-choices button:not(.sub-link)').forEach((b) => b.classList.toggle('active', b.textContent === c));
  $('#model').textContent = c;
  $('#guide-ink').innerHTML = '';
  $('#stroke-count').textContent = '读取中…';
  repaint();
  let r = ++s.request;
  try {
    const g = await glyph(c);
    if (s !== studioState || r !== s.request) return;
    s.data = g;
  } catch {
    if (s !== studioState || r !== s.request) return;
  }
  if (s.data) {
    s.stroke = s.data.strokes.length;
    renderModel();
  } else {
    $('#stroke-count').textContent = '暂无笔顺数据';
    $('#model').textContent = c;
  }
  $$('.model+.art-actions button').forEach((b) => (b.disabled = !s.data));
  guideInk();
  studioTip();
}
function studioTip() {
  const s = studioState;
  if (!s) return;
  const n = s.paths.length,
    k = s.data?.strokes.length;
  let tip = !k
    ? '这个字暂时没有笔顺数据，仍可参照范字临写。'
    : s.mode === 'compare'
      ? '朱色是示范轮廓，深色是你的笔迹。你写了 ' +
        n +
        ' 笔，示范共 ' +
        k +
        ' 笔。' +
        (n !== k ? '检查是否多抬了笔、连笔或漏笔。' : '笔数相同，再看笔画方向、起止位置和留白。')
      : s.mode === 'trace'
        ? '沿着浅红色范字描写。每写完一笔抬笔，再去下一笔的起点。'
        : '看清笔顺和位置，在空格里用手指或鼠标写一遍。选择“对照”可叠加范字。';
  if (s.mode === 'compare' && n && k) {
    const ends = s.data.medians;
    let worst = 0,
      num = 0,
      which = '';
    for (let j = 0; j < Math.min(n, k); j++) {
      for (let z of [0, -1]) {
        const p = s.paths[j].at(z),
          q = ends[j].at(z);
        let dist = Math.hypot(p[0] - q[0], p[1] - (900 - q[1]));
        if (dist > worst) {
          worst = dist;
          num = j;
          which = z ? '收笔' : '起笔';
        }
      }
    }
    if (n === k && worst > 140)
      tip += ' 第 ' + (num + 1) + ' 笔的' + which + '位置与示范相差较大，可回放核对。';
  }
  $('#tip').textContent = tip;
}
function guideInk() {
  let s = studioState;
  $('#guide-ink').innerHTML =
    s.mode !== 'copy' && s.data ? outline(s.data, s.mode === 'trace' ? '#e9c6bd' : '#d97867') : '';
}
function repaint() {
  const ctx = $('#draw').getContext('2d');
  ctx.clearRect(0, 0, 1024, 1024);
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = ctx.strokeStyle = '#232827';
  for (let p of studioState.paths) {
    ctx.beginPath();
    if (p.length === 1) {
      ctx.arc(...p[0], 11, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(...p[0]);
      for (let q of p.slice(1)) ctx.lineTo(...q);
      ctx.stroke();
    }
  }
}
function renderModel(highlight = false) {
  const s = studioState,
    g = s.data;
  if (!g) return;
  let n = s.stroke;
  $('#model').innerHTML = `<svg viewBox="0 0 1024 1024" aria-label="${s.char} 的笔顺" role="img">
 <g transform="translate(0 900) scale(1 -1)">${g.strokes.map((d, i) => `<path d="${d}" fill="${i >= n ? '#e5e1d8' : i === n - 1 && highlight ? '#b3392a' : '#242925'}"/>`).join('')}</g></svg>`;
  $('#stroke-count').textContent = n + ' / ' + g.strokes.length + ' 笔';
  $('[data-action=animate]').innerHTML =
    icon(s.playing ? 'pause' : 'play', 16) + (s.playing ? '暂停演示' : '播放笔顺');
}
function animateInk() {
  const s = studioState;
  if (!s.data) return;
  if (s.playing) {
    s.playing = false;
    cancelAnimationFrame(raf);
    renderModel(true);
    return;
  }
  const g = s.data;
  s.playing = true;
  if (s.stroke === g.strokes.length) s.stroke = 0;
  function stroke() {
    if (studioState !== s || !s.playing) return;
    let i = s.stroke++;
    renderModel(true);
    const route = g.medians[i],
      line = 'M' + route.map((p) => p.join(' ')).join(' L');
    let shape = $$('#model path')[i];
    shape.setAttribute('fill', '#e5e1d8');
    shape.insertAdjacentHTML(
      'afterend',
      `<clipPath id="reveal"><path d="${g.strokes[i]}"/></clipPath><path id="travel" clip-path="url(#reveal)" d="${line}" stroke="#b3392a" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="180"/>`,
    );
    const travel = $('#travel'),
      len = travel.getTotalLength(),
      ms = Math.max(360, len * 0.85);
    travel.style.strokeDasharray = len + 200 + ' ' + (len + 200);
    travel.style.strokeDashoffset = len + 200;
    let start = performance.now();
    function frame(time) {
      if (!s.playing || studioState !== s) return;
      const progress = Math.min(1, (time - start) / ms);
      travel.style.strokeDashoffset = (1 - progress) * (len + 200);
      if (time - start < ms + 220) raf = requestAnimationFrame(frame);
      else if (s.stroke < g.strokes.length) stroke();
      else {
        s.playing = false;
        renderModel();
      }
    }
    raf = requestAnimationFrame(frame);
  }
  stroke();
}
function printBook() {
  const chars = studioState.seq;
  const sheet = document.createElement('div');
  sheet.id = 'print-sheet';
  sheet.innerHTML =
    '<h2>习字堂　·　钢笔楷书练习纸</h2><p>范字　　描红两遍　　看着写三遍　　遮住写两遍　　对照改写</p>' +
    chars
      .map(
        (c) =>
          '<div>' +
          Array.from(
            { length: 10 },
            (_, i) => '<span class="small-grid">' + (i < 3 ? c : '') + '</span>',
          ).join('') +
          '</div>',
      )
      .join('');
  document.body.append(sheet);
  document.fonts
    .load('32px Kai', chars.join(''))
    .catch(() => {})
    .finally(() => {
      window.print();
      sheet.remove();
    });
}
async function studioAction(k, v, t) {
  if (k === 'saved') {
    const item = state.history[+v];
    openDialog(
      '手写对照 · ' + item.char,
      `<div class="paper-grid saved-compare">${inkPreview(item.paths)}</div>
  <p class="sub">${item.date}　·　手写 ${item.paths.length} 笔　·　朱色为参考轮廓</p>
  <div class="dialog-foot">${link('#practice/' + item.char, '再练一次', 'btn primary')}${action('removeSaved:' + v, '删除存稿', 'btn light')}</div>`,
    );
    const view = $('.saved-compare');
    try {
      let data = await glyph(item.char);
      if (data && view.isConnected) $('svg', view).insertAdjacentHTML('afterbegin', outline(data, '#da8977'));
    } catch {}
    return;
  }
  if (k === 'removeSaved') {
    if (!t.hasAttribute('data-confirm')) {
      t.dataset.confirm = 'yes';
      t.textContent = '确认删除';
      return;
    }
    state.history.splice(+v, 1);
    save();
    modal.close();
    showRecords(2);
    return;
  }
  const s = studioState;
  if (!s) return;
  switch (k) {
    case 'char':
      selectChar(v);
      break;
    case 'selectLesson':
      openDialog(
        '从课程选字',
        `<div class="results">${lessons
          .filter((l) => !l.test)
          .map((l) =>
            link(
              '#practice/' + letters(l.sample).slice(0, 12).join('') + '/' + (l.id + 1),
              `<small>第${cn[l.w]}周　/　${l.title}</small><b>${l.sample.split('\n')[0]}</b>`,
            ),
          )
          .join('')}</div>`,
      );
      break;
    case 'animate':
      animateInk();
      break;
    case 'backstep':
    case 'step':
      if (!s.data) return;
      cancelAnimationFrame(raf);
      s.playing = false;
      s.stroke = k === 'step' ? (s.stroke % s.data.strokes.length) + 1 : Math.max(0, s.stroke - 1);
      renderModel(true);
      break;
    case 'mode':
      if (!s.data && v !== 'copy') {
        toast('该字的演示数据尚不可用');
        return;
      }
      s.mode = v;
      $$('.modes button').forEach((b) => b.classList.toggle('active', t === b));
      guideInk();
      studioTip();
      break;
    case 'undo':
      s.paths.pop();
      repaint();
      studioTip();
      break;
    case 'clear':
      if (!s.paths.length) return;
      s.paths = [];
      repaint();
      studioTip();
      break;
    case 'keep': {
      if (!s.paths.length) {
        toast('先在格子里写一个字');
        return;
      }
      if (state.history.length >= 60) {
        toast('已保存 60 份，在学习记录中导出或删除旧稿后再试。');
        return;
      }
      const snap = { char: s.char, paths: s.paths.map((p) => p.slice()), date: dateKey() };
      if (JSON.stringify(snap) === JSON.stringify(state.history[0])) {
        toast('这份手写稿已经保存');
        return;
      }
      state.history.unshift(snap);
      checkin();
      if (persistent) toast('已保存到学习记录，今天已打卡');
      break;
    }
    case 'print':
      printBook();
      break;
  }
}

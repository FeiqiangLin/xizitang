'use strict';
// 独立的用笔练习层。主课保留原有课号、收藏和进度。
function penUnitFor(lessonNo) {
  return penUnits.findIndex((u) => u.lesson === lessonNo);
}
function penProgress() {
  const done = penUnits.filter((_, i) => state.penChecks[i]?.length === 2).length;
  const next = penUnits.findIndex((_, i) => state.penChecks[i]?.length !== 2);
  return { done, next: next < 0 ? 0 : next };
}
function penPortal(start, compact = false) {
  const { done, next } = penProgress(),
    idx = start ?? next;
  return `<a href="#pen/${idx + 1}" class="pen-portal${compact ? ' compact' : ''}">
 <span class="pen-port-icon">${icon('pen-tool', 23)}</span>
 <span class="pen-port-content"><strong>运笔与控笔</strong><span>${compact ? penUnits[idx].title : '每天 5 分钟，跟着慢动作练一笔。'}</span></span>
 <span class="pen-port-go">${start != null ? '看演示' : done === 10 ? '回顾动作' : done ? '继续练习' : '新手试练'} ${icon('arrow-right', 16)}</span></a>`;
}
function penLessonStart(l) {
  let i = penUnitFor(l.id + 1);
  if (i < 0) return '';
  const u = penUnits[i];
  return `<div class="pen-step"><p>${u.concept}</p>${penPortal(i, true)}</div>`;
}
function penSearch(hit) {
  return (
    penUnits
      .map((u, i) =>
        hit(
          [
            '运笔 控笔 笔法',
            u.title,
            u.concept,
            u.warm,
            u.try,
            u.apply,
            ...u.moves.map((k) => penMoves[k].name + ' ' + penMoves[k].fault),
          ].join(' '),
        )
          ? link('#pen/' + (i + 1), `<small>用笔练习　/　${pad(i + 1)}</small><b>${u.title}</b>`)
          : '',
      )
      .join('') +
    penTerms
      .map(([name, body], i) =>
        hit(name + ' ' + body) ? link('#pen/terms/' + (i + 1), `<small>用笔词典</small><b>${name}</b>`) : '',
      )
      .join('')
  );
}
function penDetails() {
  return `<details class="pen-reference"><summary>${icon('book-open', 18)} 术语与参考资料 ${icon('chevron-down', 16)}</summary>
 <p>笔画可分为起笔、行笔、收笔。本课把动作放慢、把线宽差异放大，方便比较。停顿时长与线宽仅为示意，不代表真实笔压。</p>
 <ul><li>${outside('https://www.tup.tsinghua.edu.cn/upload/books/yz/052978-01.pdf#page=7', '清华大学出版社 · 钢笔楷书笔画的三个步骤 ↗')}</li>
 <li>${outside('https://www.gxjccb.com/uploads/file/20201215/20201215085830_62671.pdf#page=34', '《硬笔书法教程》· 垂露竖、悬针竖与撇 ↗')}</li>
 <li>${outside('https://www.pilot.co.jp/support/fountain/post_31.html', '百乐 · 钢笔用力过大的影响（日文）↗')}</li>
 <li>${outside('https://sailor.co.jp/topics/fountain-pen-type/', '写乐 · 不同笔尖的书写特点（日文）↗')}</li></ul></details>`;
}
function penGlossary(selected) {
  const first = Number.isInteger(selected) && penTerms[selected] ? selected : 0;
  main.innerHTML = `<div class="wrap inner-page narrow pen-glossary">${crumbs([link('#pen/' + (penProgress().next + 1), '运笔与控笔'), '用笔词典'])}
 ${sectionTop('新手查阅', '用笔词典', '遇到术语，先看它对应手上的哪个动作。点开词条就可以进入相应练习。')}
 <div class="panel">${penTerms.map(([title, body, n], i) => `<details id="term-${i}" ${first === i ? 'open' : ''}><summary><small>${pad(i + 1)}</small>${title} ${icon('chevron-down', 17)}</summary><p>${body}</p>${link('#pen/' + n, '跟着练 · ' + penUnits[n - 1].short + icon('arrow-right', 16), 'red sub-link')}</details>`).join('')}</div>${penDetails()}</div>`;
  if (first) requestAnimationFrame(() => $('details[open]')?.scrollIntoView({ block: 'center' }));
}
// 屏幕坐标。时间与笔画长度分开，折角能留短暂停顿，出锋时接触仍有移动。
// 在相邻轨迹点之间做保形三次插值。方向反转、转折、停笔时斜率归零，避免掠过目标。
function penPoint(move, t) {
  const points = move.path;
  if (t <= 0) return points[0];
  if (t >= 1) return points.at(-1);
  const j = points.findIndex((p) => p[3] >= t),
    a = points[j - 1],
    b = points[j],
    dt = b[3] - a[3],
    u = (t - a[3]) / dt;
  const slope = (i, k) => (points[i + 1][k] - points[i][k]) / (points[i + 1][3] - points[i][3]);
  const tangent = (i, k) => {
    if (i === 0) return slope(0, k);
    if (i === points.length - 1) return slope(i - 1, k);
    const p = slope(i - 1, k),
      q = slope(i, k);
    return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
  };
  return [0, 1, 2]
    .map(
      (k) =>
        (1 + 2 * u) * (1 - u) ** 2 * a[k] +
        u * (1 - u) ** 2 * dt * tangent(j - 1, k) +
        u * u * (3 - 2 * u) * b[k] +
        u * u * (u - 1) * dt * tangent(j, k),
    )
    .concat(t);
}
const smoothMoves = new WeakMap();
function penSamples(move) {
  if (!smoothMoves.has(move)) {
    const pts = move.path.slice(0, -1).flatMap((point, i) => {
      const gap = move.path[i + 1][3] - point[3];
      return Array.from({ length: 5 }, (_, k) => penPoint(move, point[3] + (gap * k) / 5));
    });
    smoothMoves.set(move, pts.concat([move.path.at(-1)]));
  }
  return smoothMoves.get(move);
}
function penInk(move, t = 1, fill = '#262c29', constant = false) {
  const pts = penSamples(move)
    .filter((p) => p[3] < t)
    .concat([penPoint(move, t)]);
  const fixed = (x) => x.toFixed(2);
  let shape = '';
  for (let i = 0; i < pts.length; i++) {
    let [x, y, w] = pts[i],
      r = (constant ? 3.9 : w) / 2;
    shape += `<circle cx="${fixed(x)}" cy="${fixed(y)}" r="${fixed(r)}"/>`;
    if (!i) continue;
    const [a, b, c] = pts[i - 1],
      z = (constant ? 3.9 : c) / 2,
      L = Math.hypot(x - a, y - b);
    if (L < 0.01) continue;
    const dx = (b - y) / L,
      dy = (x - a) / L;
    shape += `<polygon points="${[
      [a + dx * z, b + dy * z],
      [a - dx * z, b - dy * z],
      [x - dx * r, y - dy * r],
      [x + dx * r, y + dy * r],
    ]
      .map(([p, q]) => fixed(p) + ',' + fixed(q))
      .join(' ')}"/>`;
  }
  return `<g fill="${fill}">${shape}</g>`;
}
// 正上方看纸上的 (x, y)，从书写者一侧平视看 (x, 离纸高度)。两图共享横轴和时钟。
const penDownTime = 0.09,
  penUpTime = 0.9;
const penTimeAt = (progress) => penDownTime + progress * (penUpTime - penDownTime);
function penPose(move, t) {
  const progress = Math.min(1, Math.max(0, (t - penDownTime) / (penUpTime - penDownTime))),
    [x, y] = penPoint(move, progress),
    above = t < penDownTime,
    up = t > penUpTime,
    lift = above ? 1 - t / penDownTime : up ? (t - penUpTime) / (1 - penUpTime) : 0;
  return { x, y, progress, above, up, lift };
}
function penTopNib() {
  return `<g id="pen-position">
 <circle r="7.5" fill="#b6412e" opacity=".14"/>
 <g transform="rotate(29)">
 <path d="M1 0Q10 -2.3 18 -7L30 -5.3V5.3L18 7Q10 2.3 1 0Z" fill="#edc780" stroke="#815f32" stroke-width=".85"/>
 <path d="M4 -1Q12 -3 18 -6L28 -4.7V-2.7L17 -3.4Z" fill="#ffefbf"/>
 <path d="M1 0H16M19 -4Q21 0 19 4" fill="none" stroke="#78512c" stroke-width=".85"/>
 <circle cx="16" r="1.45" fill="#5a4629"/>
 <rect x="25" y="-7.6" width="21" height="15.2" rx="3" fill="#243432"/>
 <path d="M28 -7.5V7.5M31 -7.5V7.5" stroke="#edc580" stroke-width="1.5"/>
 <path d="M33 -4.8H44" stroke="#fff" stroke-opacity=".3" stroke-width="1.5"/>
 </g><circle r="2.65" fill="#ad3927" stroke="#fff" stroke-width="1.1"/></g>`;
}
function penSideView() {
  return `<div class="pen-contact"><div class="pen-view-label"><span>侧视 · 移动与起落</span><span id="pen-touch"></span></div>
 <svg id="pen-side" viewBox="-8 0 336 63" role="img" aria-label="从纸的下边缘平视，观察笔尖的左右移动、触纸和离纸">
 <path d="M5 55H315" stroke="#aa9881" stroke-width="1.2"/><path d="M5 58H315" stroke="#ddcfc1"/>
 <line id="pen-side-ink" y1="54.7" y2="54.7" stroke="#393933" stroke-width="1.65" stroke-linecap="round"/>
 <ellipse id="pen-shadow" cy="55" rx="8" ry="1.35" fill="#8d765b"/>
 <g id="pen-nib">
 <path d="M0 0 Q11 -2 23 -6 L41 -6 L41 4 L24 4 Q10 1 0 0Z" fill="#f3d9a8" stroke="#805d35" stroke-width=".95"/>
 <path d="M5 1L27 2L38 4L37 7L22 6Z" fill="#343a36"/>
 <path d="M1 0L21 -2" stroke="#8c6437" stroke-width=".75"/><circle cx="21" cy="-2" r="1.45" fill="#795431"/>
 <circle r="1.6" fill="#5b4b37"/>
 <rect x="32" y="-8" width="23" height="16" rx="3" fill="#263330"/>
 <path d="M35 -8V8M38 -8V8" stroke="#dfbd80" stroke-width="1.7"/>
 <path d="M40 -5H53" stroke="#ffffff" stroke-opacity=".3" stroke-width="1.5"/>
 </g></svg></div>`;
}
function penContact(m, pose) {
  const { x, progress, above, up, lift } = pose,
    exit = ['出锋', '出钩', '转弯'].includes(m.tip);
  $('#pen-nib').setAttribute('transform', `translate(${x} ${53.4 - 12 * lift}) rotate(-35)`);
  const shadow = $('#pen-shadow');
  shadow.setAttribute('cx', x);
  shadow.setAttribute('opacity', 0.72 - 0.45 * lift);
  // 投影保留已经写下的整段墨迹。回钩不能把先前的墨迹擦掉，拖回进度条也能重算。
  let left = x,
    right = x;
  for (const [px, , , t] of m.path) {
    if (t > progress) break;
    left = Math.min(left, px);
    right = Math.max(right, px);
  }
  const ink = $('#pen-side-ink');
  ink.setAttribute('x1', left);
  ink.setAttribute('x2', right);
  ink.style.display = above ? 'none' : '';
  let label = '贴着纸走';
  if (above) label = '悬空，准备落笔';
  else if (up) label = '离开纸面';
  else if (progress < m.mark[0]) label = '轻轻触纸';
  else if (m === penMoves.curve && progress > 0.78 && progress < 0.91) label = '向右收稳';
  else if (progress > m.mark[1] && exit) label = '边走边减轻';
  else if (progress > m.mark[1]) label = m.tip === '转折' ? '向下收稳' : '到点收稳';
  else if (m === penMoves.bend) label = '贴着纸换向';
  else if (m === penMoves.curve) label = '贴着纸转弯';
  else if (m === penMoves.hook) label = '到钩前稍缓';
  const text = $('#pen-touch');
  if (text.textContent !== label) text.textContent = label;
}
const penBG = (m) =>
  `<path d="M0 82H320M160 0V164" stroke="#d7bbaa" stroke-dasharray="3 3" stroke-width=".55" fill="none"/>${m.context ? '<path d="' + m.context + '" fill="none" stroke="#b0afa5" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round"/>' : ''}`;
function penNibs(move) {
  const [a, b] = move.path[0],
    [x, y] = move.path.at(-1);
  return `<circle cx="${a}" cy="${b}" r="2.7" fill="#b33c2a"/><circle cx="${x}" cy="${y}" r="5.2" fill="none" stroke="#b33c2a" stroke-width=".9"/>`;
}
function penPair() {
  return `<div class="pen-pair">${['dewdrop', 'needle']
    .map((k) => {
      const m = penMoves[k];
      return `<div><svg viewBox="129 5 65 155" role="img" aria-label="${m.name}">${penInk(m)}</svg><div><b>${m.name}</b><p>${k === 'needle' ? '向下走的同时，渐轻离纸。' : '到终点先稳住，再抬笔。'}</p></div></div>`;
    })
    .join('')}</div>`;
}
function penGroupLinks(idx) {
  return [0, 1]
    .map(
      (w) =>
        `<section><b>第${cn[w]}周</b>${penUnits
          .map((u, i) =>
            Math.floor(i / 5) === w
              ? `<a href="#pen/${i + 1}" ${idx === i ? 'aria-current="step"' : ''}><small>${pad(i + 1)}</small>${u.short}${state.penChecks[i]?.length === 2 ? icon('circle-check', 16) : idx === i ? icon('chevron-right', 16) : ''}</a>`
              : '',
          )
          .join('')}</section>`,
    )
    .join('');
}
let penPlayer;
function stopPen() {
  if (penPlayer) cancelAnimationFrame(penPlayer.raf);
  penPlayer = null;
}
const penActionBtn = (cmd, content, cls = '', attr = '') =>
  `<button type="button" data-pen="${cmd}" class="${cls}" ${attr}>${content}</button>`;
function openPen(idx) {
  const u = penUnits[idx],
    pair = idx === 1;
  const s = (penPlayer = { idx, u, move: null, t: 1, speed: 1, playing: false, solid: false, lastPhase: -1 });
  main.innerHTML = `<div class="wrap inner-page pen-page">
 ${crumbs(['运笔与控笔', '第 ' + (idx + 1) + ' 练'])}
 <div class="pen-page-top"><div>${sectionTop('第' + cn[Math.floor(idx / 5)] + '周 · 第 ' + ((idx % 5) + 1) + ' 天', u.title)}</div>
 <div class="pen-quick">${link('#pen/terms', icon('book-open-text', 17) + '用笔词典', 'btn small light')}${outside(pdf(4, 1 + Math.floor(idx / 5)), icon('printer', 17) + '练习纸', 'btn small light')}</div></div>
 <div class="pen-layout"><article>
 <section class="panel pen-work"><div class="pen-intro"><b>先弄懂</b><p>${u.concept}${idx === 0 ? '<br>用拇指和食指轻扶笔杆，中指从下方托住，前臂轻放桌面。先别追求粗细。' : ''}</p></div>
 ${pair ? penPair() : ''}
 <div class="pen-pad-top"><div class="pen-tabs">${u.moves.map((k, i) => penActionBtn('move-' + i, penMoves[k].name, '', 'aria-pressed="' + (i === 0) + '"')).join('')}</div>
 <label class="pen-solid"><input type="checkbox" id="uniform">等宽示意</label></div>
 <div class="pen-two"><div class="pen-canvas">
 <div class="pen-overhead"><div class="pen-view-label"><span>俯视 · 笔尖走向</span></div>
 <svg id="pen-demo" viewBox="-8 -10 336 192" role="img"></svg></div>
 ${penSideView()}<div id="pen-seek"><input type="range" id="pen-time" aria-label="慢动作进度" min="0" max="1000" value="1000"></div>
 <div class="pen-controls">${penActionBtn('play', '播放慢动作', 'btn primary small', 'id="pen-play"')}
 ${penActionBtn('reset', icon('rotate-ccw', 17), 'icon-btn', 'aria-label="回到起点" title="回到起点"')}
 <select id="pen-speed" aria-label="播放速度"><option value="0.5">0.5 倍速</option><option value="1" selected>1 倍速</option><option value="1.5">1.5 倍速</option></select></div></div>
 <div class="pen-steps" id="pen-phases"></div></div>
 <div class="pen-caption"><span><b>●</b> 起点　<b>○</b> 终点</span><span>点选步骤可定格。线宽变化已放大，硬尖写得接近等宽也正常。</span></div>
 <p id="pen-reading"></p>
 <div class="pen-transfer"><a id="pen-char" class="pen-in-character small-grid" href="#practice"></a><div><b id="pen-caption-word"></b><p id="pen-char-note">朱色标出笔画位置，粗细请看上方示意。点击范字看完整笔顺。</p></div><span id="pen-video"></span></div>
 </section>
 <section class="panel pen-paper"><div class="box-title"><h2>换到纸上</h2><small>共 5 分钟 · 含在本课内</small></div>
 ${[
   ['01', '试笔', u.warm],
   ['02', '单练', u.try],
   ['01', '放进字里', u.apply],
 ]
   .map(
     ([num, t, b]) => `<div class="step"><span>${num} 分钟</span><div><h3>${t}</h3><p>${b}</p></div></div>`,
   )
   .join('')}
 <div class="pen-selfcheck"><div class="box-title"><h3>最后 1 分钟 · 对照纸面</h3><small id="pen-status" role="status"></small></div>${u.checks.map((q, k) => `<label><input type="checkbox" data-pen-check="${k}" ${state.penChecks[idx]?.includes(k) ? 'checked' : ''}>${q}</label>`).join('')}</div>
 <div id="pen-fault"></div>
 <div class="pen-end">${link('#lesson/' + u.lesson, '回到第 ' + u.lesson + ' 课 · ' + lessons[u.lesson - 1].title + icon('arrow-right', 16), 'btn primary')}${idx < 9 ? link('#pen/' + (idx + 2), '下一练' + icon('chevron-right', 16), 'sub-link') : link('#lesson/12', '第二周自测' + icon('arrow-right', 16), 'sub-link')}</div>
 </section>
 <details class="panel pen-common" ${idx === 0 ? 'open' : ''}><summary>${icon('lightbulb', 17)}刚上手，先排查这几件事${icon('chevron-down', 16)}</summary>
 <h3>握得紧，纸背有很深的压痕</h3><p>放下笔，活动一下手指，重新轻握。普通钢笔只需要轻触纸面。别靠重压劈开笔尖，也不用一直悬着手腕。手指或手腕不舒服就停下来。</p>
 <h3>轻写断墨、单向刮纸</h3><p>先换张平滑的纸试试，检查供墨和笔尖朝向。让两侧笔尖同时接触纸面，别只用一侧刮。仍不顺就换一支已知顺畅的笔作比较，不用加力硬写。</p>
 <h3>线会抖，最后一截总要补描</h3><p>先把线缩短，眼睛找准终点，用舒服的速度一次走完。若刻意慢写反而更抖，试着稍快一些。每次只改变一个条件，再比较两条线。</p>
 <h3>看得到笔顺，写不出示范的粗细</h3><p>练字室的笔顺轮廓用于看先后和位置。这里的等宽模式更接近一些硬尖的效果。纸上的提按和离纸手感需要亲手试，不用追求屏幕上的粗细差。</p></details>
 ${penDetails()}</article>
 <aside><div class="panel pen-index"><div class="box-title"><h3>控笔练习</h3><small id="pen-total"></small></div>
 <div id="pen-index-body">${penGroupLinks(idx)}</div>
 <p>前两周，每天选一练。勾选两项自查就记为练过，主课进度单独保留。</p></div>
 <div class="panel pen-hint"><h3>先别急着练尖</h3><p>先能轻松出墨、定向停稳，再练边走边离纸。握力和笔压是两件事。每写三笔，松一下手指。</p>${link('#pen/terms/1', '什么是笔锋？' + icon('arrow-right', 16), 'red sub-link')}</div>
 </aside></div></div>`;
  main.querySelector('.pen-page').onclick = (e) => {
    const btn = e.target.closest('[data-pen]');
    if (!btn || penPlayer !== s) return;
    const [key, v] = btn.dataset.pen.split('-');
    if (key === 'move') {
      penLoad(s, +v);
      return;
    }
    if (key === 'play') {
      penToggle(s);
      return;
    }
    penPause(s);
    if (key === 'reset') s.t = 0;
    if (key === 'phase') {
      const p = [penDownTime, ...s.move.mark.map(penTimeAt), penUpTime];
      s.t = (p[+v] + p[+v + 1]) / 2;
    }
    penFrame(s);
  };
  $('#pen-speed').onchange = (e) => (s.speed = Number(e.target.value));
  $('#uniform').onchange = (e) => {
    s.solid = e.target.checked;
    penFrame(s);
  };
  $('#pen-time').oninput = (e) => {
    penPause(s);
    s.t = Number(e.target.value) / 1000;
    penFrame(s);
  };
  for (let cb of $$('[data-pen-check]'))
    cb.onchange = () => {
      state.penChecks[idx] = $$('[data-pen-check]:checked').map((i) => Number(i.dataset.penCheck));
      if (state.penChecks[idx].length === 2) checkin();
      else save();
      penStatus(s);
      $('#pen-index-body').innerHTML = penGroupLinks(idx);
    };
  penStatus(s);
  penLoad(s, 0);
}
function penStatus(s) {
  const n = state.penChecks[s.idx]?.length || 0;
  $('#pen-status').textContent = n === 2 ? '已练习 · 2 / 2' : n + ' / 2';
  $('#pen-total').textContent = penProgress().done + ' / 10 练';
}
async function penLoad(s, i) {
  penPause(s);
  s.t = 1;
  s.lastPhase = -1;
  const m = (s.move = penMoves[s.u.moves[i]]);
  $$('.pen-tabs button').forEach((b, n) => b.setAttribute('aria-pressed', n === i));
  $('#pen-demo').setAttribute('aria-label', m.name + '运笔路线。' + m.steps.join(''));
  $('#pen-reading').textContent =
    m === penMoves.dewdrop || m === penMoves.needle
      ? '写竖时，笔尖朝你移近，侧视图里左右位置几乎不变。看上图的笔尖向下走。'
      : '';
  $('#pen-phases').innerHTML = m.steps
    .map((text, k) =>
      penActionBtn(
        'phase-' + k,
        `<span>${pad(k + 1)}</span><div><b>${['起笔', '行笔', '收笔'][k]}</b><p>${text}</p></div>`,
      ),
    )
    .join('');
  $('#pen-fault').innerHTML = `<strong>${icon('lightbulb', 17)}${m.fault}？</strong><p>${m.fix}</p>`;
  $('#pen-caption-word').textContent = '“' + m.word + '”的第 ' + m.index + ' 笔 · ' + m.name;
  $('#pen-char').textContent = m.word;
  $('#pen-char').href = '#practice/' + m.word + '/' + s.u.lesson + '/pen';
  $('#pen-video').innerHTML = m.video
    ? outside(
        'https://www.bilibili.com/video/BV1ML411i7uM/?p=' + m.video,
        icon('circle-play', 16) + '真人示范 ' + icon('arrow-up-right', 14),
        'sub-link red',
      )
    : '';
  const board = $('#pen-demo');
  board.innerHTML =
    penBG(m) +
    `<path d="M${penSamples(m)
      .map((p) => p.slice(0, 2).join(' '))
      .join(
        ' L',
      )}" fill="none" stroke="#b7afa0" stroke-width="1.3" stroke-dasharray="3 3"/><g id="pen-track"></g>${penNibs(m)}${penTopNib()}`;
  penFrame(s);
  try {
    const g = await glyph(m.word);
    if (g && penPlayer === s && m === s.move)
      $('#pen-char').innerHTML =
        `<svg viewBox="0 0 1024 1024" aria-label="${m.word}的第${m.index}笔" role="img"><g transform="translate(0 900) scale(1 -1)">${g.strokes.map((d, j) => `<path d="${d}" fill="${j === m.index - 1 ? '#b23b2a' : '#393e37'}"/>`).join('')}</g></svg>`;
  } catch {
    /* 无法读取时仍显示印刷字形 */
  }
}
function penFrame(s) {
  const m = s.move,
    pose = penPose(m, s.t),
    { x, y, above, up, progress } = pose;
  penContact(m, pose);
  $('#pen-track').innerHTML = above ? '' : penInk(m, progress, '#272a27', s.solid);
  const position = $('#pen-position');
  position.setAttribute('transform', `translate(${x} ${y})`);
  position.setAttribute('opacity', 1 - (up ? 1 : 0.6) * pose.lift);
  $('#pen-time').value = Math.round(s.t * 1000);
  const phase = s.t === 1 ? -1 : progress < m.mark[0] ? 0 : progress < m.mark[1] ? 1 : 2;
  if (phase !== s.lastPhase) {
    $$('#pen-phases button').forEach((b, i) => b.classList.toggle('on', i === phase));
    s.lastPhase = phase;
  }
}
function penPause(s) {
  cancelAnimationFrame(s.raf);
  s.playing = false;
  $('#pen-play').innerHTML = icon('play', 15) + '播放慢动作';
}
function penToggle(s) {
  if (s.playing) {
    penPause(s);
    return;
  }
  if (s.t >= 1) s.t = 0;
  s.playing = true;
  $('#pen-play').innerHTML = icon('pause', 15) + '暂停演示';
  let last = performance.now();
  function step(now) {
    if (s !== penPlayer || !s.playing) return;
    s.t = Math.min(1, s.t + (Math.max(0, now - last) * s.speed) / 4400);
    last = now;
    penFrame(s);
    if (s.t < 1) s.raf = requestAnimationFrame(step);
    else penPause(s);
  }
  s.raf = requestAnimationFrame(step);
}

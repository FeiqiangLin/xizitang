'use strict';
const $ = (q, el = document) => el.querySelector(q),
  $$ = (q, el = document) => [...el.querySelectorAll(q)];
const main = $('#main'),
  modal = $('#modal'),
  KEY = 'xizitang-v1',
  pad = (n) => ('0' + n).slice(-2);
const escapeHtml = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const icon = (n, size = 18) =>
  `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n] || ''}</svg>`;
const action = (a, body, cls = '', label = '') =>
  `<button type="button" data-action="${a}" class="${cls}" ${label ? 'aria-label="' + label + '" title="' + label + '"' : ''}>${body}</button>`;
const dateKey = (d = new Date()) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
const backDay = (offset, day = new Date()) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate() + offset);
const cn = '一二三四五六七八九十',
  total = lessons.length;
const pdf = (i, p = 1) => 'output/pdf/' + pages[i][0] + '.pdf#page=' + p;
const newState = () => ({
  done: {},
  days: [],
  marks: [],
  notes: {},
  scores: {},
  drafts: {},
  layout: 'grid',
  last: null,
  history: [],
  started: [],
  recent: '永',
  checkpoints: {},
  penChecks: {},
});
let state = newState(),
  persistent = true;
try {
  state = Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {});
} catch {
  persistent = false;
}
let toastID;
function toast(s) {
  const el = $('#toast');
  el.textContent = s;
  el.classList.add('show');
  clearTimeout(toastID);
  toastID = setTimeout(() => el.classList.remove('show'), 2600);
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    persistent = true;
  } catch {
    persistent = false;
    toast('浏览器无法保存，请到学习记录导出备份。');
  }
}
function count(w) {
  return lessons.filter((l) => (w === undefined || l.w === w) && state.done[l.id]).length;
}
function nextLesson(w) {
  return lessons.find((l) => (w === undefined || l.w === w) && !state.done[l.id])?.id ?? (w ?? 0) * 6;
}
function resume() {
  return state.last !== null && !state.done[state.last] ? state.last : nextLesson();
}
function checked(d = dateKey()) {
  return state.days.includes(d);
}
function streak() {
  let i = checked() ? 0 : 1,
    n = 0;
  while (checked(dateKey(backDay(-i)))) {
    n++;
    i++;
  }
  return n;
}
function checkin() {
  if (!checked()) state.days.push(dateKey());
  save();
}
const nav = [
  ['home', '学习首页', 'home'],
  ['pen', '运笔控笔', 'pen-tool'],
  ['practice', '练字室', 'pen-line'],
  ['handbook', '知识手册', 'book-open'],
  ['library', '资料库', 'library-big'],
  ['records', '学习记录', 'chart-column'],
];
const link = (url, t, cls = '') => `<a class="${cls}" href="${url}">${t}</a>`;
const outside = (url, t, cls = '') =>
  `<a class="${cls}" href="${url}" target="_blank" rel="noopener noreferrer">${t}</a>`;
function navHTML(active) {
  const items = nav
    .map(
      ([hash, t, ic]) =>
        `<a href="#${hash}" ${hash === active ? 'aria-current="page"' : ''}>${icon(ic)}${t}</a>`,
    )
    .join('');
  $('#header').innerHTML =
    `<div class="wrap top"><a class="brand" href="#home"><img src="assets/seal.svg" alt="">习字堂</a><nav aria-label="主导航">${items}</nav>
 <div class="top-tools">${action('search', icon('search', 21), 'icon-btn', '搜索课程与知识')}${action('marks', icon('bookmark', 21), 'icon-btn', '我的收藏')}<span class="divider"></span>
 <a class="avatar" href="#records" title="我的学习记录" aria-label="我的学习记录"><img src="assets/art/landscape.webp" alt=""></a>${action('menu', icon('menu', 23), 'icon-btn menu', '打开导航')}</div></div>`;
  $('#footer').innerHTML =
    `<div class="wrap"><span>习字堂 <i>·</i> 钢笔楷书入门</span><span>${action('guide', '课程导读', 'text-btn')}<i>·</i>${action('about', '数据与版权', 'text-btn')}</span></div>`;
}
function openDialog(title, html, cls = '') {
  modal.className = cls;
  modal.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2>${action('close', icon('x', 21), 'icon-btn', '关闭')}</div><div class="dialog-body">${html}</div>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  document.body.classList.add('dialog-open');
}
modal.addEventListener('close', () => document.body.classList.remove('dialog-open'));
modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    const b = modal.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close();
  }
});
const weekImage = (w) => 'assets/art/week-' + (w + 1) + '.webp';
function weekCards() {
  const current = lessons[resume()].w;
  return course
    .map((c, w) => {
      const n = count(w);
      return `<a href="#week/${w + 1}" class="week-card"><div class="week-art"><img alt="" src="${weekImage(w)}"><span class="week-num ${current === w && n < 6 ? 'current' : ''}">第${cn[w]}周</span>${n === 6 ? `<b class="complete">${icon('check', 14)}已完成</b>` : ''}</div>
 <div class="week-info"><h3>${c.title}</h3><p>${c.brief}</p><div class="week-meta"><span>${icon('book-open', 15)}6 课时</span><span>${icon('clock-3', 15)}约 2 小时</span>${icon('arrow-right', 18)}</div>
 ${n && n < 6 ? `<span class="card-progress" style="width:${(n / 6) * 100}%"></span>` : ''}</div></a>`;
    })
    .join('');
}
function weekDays() {
  let now = new Date(),
    offset = (now.getDay() + 6) % 7;
  return `<div class="week-days">${[...'一二三四五六日']
    .map((s, i) => {
      let dt = backDay(i - offset),
        done = checked(dateKey(dt));
      return `<div aria-label="${dateKey(dt)} ${done ? '已打卡' : i === offset ? '今天' : '未打卡'}" class="${done ? 'yes ' : ''}${i === offset ? 'today' : ''}"><small>${s}</small><span>${done ? icon('check', 16) : dt.getDate()}</span></div>`;
    })
    .join('')}</div>`;
}
function progressCard() {
  let n = count(),
    rate = Math.floor((100 * n) / total);
  return `<section class="panel progress-box"><div class="box-title"><h3>学习进度</h3>${link('#records', icon('chevron-right', 19) + '<span class="sr">查看学习记录</span>', 'sub-link')}</div>
 <div class="stats-row"><div class="progress-ring" style="--num:${rate}%"><span>${rate}<small>%</small></span></div>
 <div class="stats-lines"><div>已学课时 <b>${n} <em>/ ${total}</em></b></div><div>连续打卡 <b>${streak()} <em>天</em></b></div></div></div>
 <div class="week-check"><div class="box-title"><b>本周打卡</b><small>${new Date().getFullYear()}年${new Date().getMonth() + 1}月</small></div>${weekDays()}
 ${checked() ? `<div class="btn outline checked">${icon('circle-check')}今日已打卡</div>` : action('checkin', icon('calendar-check') + '今日打卡', 'btn outline')}</div></section>`;
}
const dailySet = [
  ['永', '点画居中，横折钩立稳，左右撇捺舒展。'],
  ['山', '中竖略高，左右两侧留出均衡的空白。'],
  ['林', '左木收捺为点，右木的撇向左下伸展。'],
  ['春', '三横紧凑，撇捺伸展，给下面的日留出空间。'],
  ['安', '宝盖头居中，下方的长横可以伸出两侧。'],
  ['明', '左日略短，右月稍长，两部分相互靠近。'],
  ['心', '卧钩低而宽，三点错落，留出呼吸的空间。'],
  ['风', '外框开阔，里面的撇、点在中间相交。'],
  ['平', '两横有长短，末竖从中间穿下。'],
  ['书', '横折钩要有空间，末点靠近右上方。'],
  ['水', '先落中间的竖钩，再写两侧，注意撇捺的方向。'],
  ['清', '三点水末笔提起，右边横画多，留出细缝。'],
];
function dailyCard() {
  let [c, t] = dailySet[Math.floor(Date.parse(dateKey()) / 86400000) % dailySet.length];
  return `<section class="panel daily"><div class="box-title"><h3>每日一字</h3><a class="sub-link red" href="#practice/${c}">去练习 ${icon('arrow-right', 15)}</a></div><div class="daily-body"><a href="#practice/${c}" class="small-grid">${c}</a><p>${t}</p></div></section>`;
}
function home() {
  const id = resume(),
    finished = count() === total,
    started = state.started.length || count();
  main.innerHTML = `<section class="hero"><div class="wrap hero-inner"><div class="eyebrow"><i></i>零基础系统课程</div>
 <h1>钢笔楷书入门<span class="title-seal" aria-hidden="true">习字</span></h1>
 <div class="hero-stats"><span>${icon('calendar-days')}8 周课程</span><i></i><span>${icon('book-open')}48 课时</span><i></i><span>${icon('clock-3')}每天 20 分钟</span></div>
 <div class="hero-actions">${link('#lesson/' + (id + 1), (finished ? '回顾课程' : started ? '继续学习' : '开始学习') + icon('arrow-right', 19), 'btn primary')}${action('guide', icon('book-open-text', 19) + '课程导读', 'btn light')}</div></div></section>
 <div class="wrap dashboard"><div class="course-col"><div class="section-head"><h2>学习路径</h2>
 <div class="view-switch">${['grid', 'list'].map((v, i) => `<button class="${state.layout === v ? 'active' : ''}" data-action="layout:${v}" title="${i ? '列表' : '卡片'}视图" aria-label="${i ? '列表' : '卡片'}视图" aria-pressed="${state.layout === v}">${icon(i ? 'list' : 'layout-grid', 17)}</button>`).join('')}</div></div>
 ${penPortal()}
 <div id="course-grid" class="course-grid ${state.layout}">${weekCards()}</div></div>
 <aside>${progressCard()}${dailyCard()}${link('#library', icon('file-down', 22) + '<span>配套字帖与讲义<small>' + pages.length + ' 份 PDF · 可打印</small></span>' + icon('chevron-right'), 'panel mini-link')}</aside></div>`;
}
function guide() {
  openDialog(
    '课程导读',
    `<div class="guide-banner"><strong>从第一横到一封短笺</strong><p>每周练 6 天，第 7 天休息。</p></div>
 <div class="prose"><h3>准备一支笔和一张纸</h3><p>选一支能顺畅出墨的钢笔和不洇墨的纸。可以用田字格本，也可以打印${outside(pdf(0, 4), '练习册第 4、5 页')}。先坐稳，放松肩膀，另一只手扶住纸。</p>
 <h3>第一天，给自己留个样本</h3><p>按平常速度在横线上写下这两句，再换到方格。保留原稿，第 4 周和第 8 周结束时各重写一遍。</p><blockquote>${baseline}</blockquote>
 <h3>先看笔尖怎么走</h3><p>第一天留样后，打开${link('#pen/1', '运笔与控笔')}，试写长横和短横。前两周的 10 次动作练习每次约 5 分钟，算在当天 20 分钟里。遇到“提按”“笔锋”等词，可以随时查${link('#pen/terms', '用笔词典')}。</p>
 <h3>平常的 20 分钟</h3><p>5 分钟学规律，3 分钟看范字，8 分钟临写，最后用 4 分钟挑出一处差异，另起一格改写。漏练一天就顺延，无需补量。</p>
 <h3>怎样记录进步</h3><p>每周第 6 天有自测。完成一课会自动打卡。纸上练习也可以手动打卡，笔记和成绩可在“学习记录”里查看与导出。</p></div>
 <div class="dialog-foot">${link('#lesson/' + (resume() + 1), '进入课程' + icon('arrow-right'), 'btn primary')}</div>`,
  );
}
function sectionTop(label, title, description = '') {
  return `<div class="page-top"><div class="eyebrow"><i></i>${label}</div><h1>${title}</h1>${description ? '<p>' + description + '</p>' : ''}</div>`;
}
function crumbs(items = []) {
  return `<div class="crumbs">${link('#home', '学习首页')}${items.map((a) => icon('chevron-right', 14) + a).join('')}</div>`;
}
function lessonRow(l) {
  let done = !!state.done[l.id];
  return `<a class="lesson-row" href="#lesson/${l.id + 1}"><div class="ordinal ${done ? 'done' : ''}">${done ? icon('check', 20) : pad(l.d + 1)}</div><div class="row-text"><small>第 ${l.w + 1} 周 · 第 ${l.d + 1} 天 ${l.test ? ' / 自测' : ''}</small><h3>${l.title}</h3></div><span class="sample-text">${l.w < 6 ? l.sample.split('').join(' ') : l.sample.split('\n')[0]}</span><span class="row-time">${done ? '已完成' : state.started.includes(l.id) ? '学习中' : '20 分钟'}</span>${icon('chevron-right')}</a>`;
}
function week(w) {
  const c = course[w],
    n = count(w);
  main.innerHTML = `<div class="wrap narrow inner-page">${crumbs(['第' + cn[w] + '周'])}
 <section class="chapter-top" style="--cover:url('${weekImage(w)}')"><div class="eyebrow"><i></i>第${cn[w]}周 · ${c.tag}</div><h1>${c.title}</h1><p>${c.brief}</p>
 ${link('#lesson/' + (nextLesson(w) + 1), (n === 6 ? '回顾本周' : n ? '继续学习' : '开始本周') + icon('arrow-right'), 'btn primary')}</section>
 <div class="section-head"><h2>本周课程</h2><span>已完成 ${n} / 6 课时</span></div>
 ${w < 2 ? penPortal(w * 5, true) : ''}
 <div class="panel lesson-list">${lessons
   .filter((l) => l.w === w)
   .map(lessonRow)
   .join('')}</div>
 <div class="week-tools">${outside(pdf(1, w + 3), icon('book-open-text') + '本周理论课', 'btn light')}${outside(pdf(0, w + 5), icon('file-down') + '本周练习纸', 'btn light')}${w < 7 ? link('#week/' + (w + 2), '下一周 ' + icon('arrow-right'), 'btn subtle') : link('#records', '查看记录 ' + icon('arrow-right'), 'btn subtle')}</div></div>`;
}
function marker(id) {
  const yes = state.marks.includes(id);
  return action(
    'mark:' + id,
    icon(yes ? 'bookmark-check' : 'bookmark') + (yes ? '已收藏' : '收藏'),
    'btn small ' + (yes ? 'marked' : 'light'),
  );
}
function sampleBox(l) {
  const s = l.sample;
  if (l.w > 5) return `<div class="writing-lines">${s}</div>`;
  return `<div class="model-row">${[...s].map((c) => link('#practice/' + c + '/' + (l.id + 1), c, 'small-grid')).join('')}</div><p class="sub">点击范字，在练字室看笔顺、试写和叠字对照。</p>`;
}
function tasks(l) {
  if (l.test) return testHTML(l);
  const timed =
    l.id === 0
      ? [
          ['05', '先留样', '照平时的习惯抄写两句话。保存这张纸，第 4 周末和第 8 周末再各写一次。'],
          ['05', '运笔与控笔', '留样后再练第一横。先松开手指，试着让钢笔轻触纸面就出墨。'],
          ['08', '对临与背临', l.read + ' 看着范字各写 3 遍，用纸遮住范字和刚写的字，再凭记忆各写 2 遍。'],
          ['02', '改写', l.check],
        ]
      : l.id === 46
        ? [
            ['05', '试写首尾', l.read],
            ['15', '写清稿', l.check],
          ]
        : l.w < 6
          ? [
              l.w < 2
                ? ['05', '运笔与控笔', penUnits[penUnitFor(l.id + 1)].warm]
                : ['05', '学规律', course[l.w].theory],
              ['03', '读帖', l.read],
              ['08', '对临与背临', '看一个完整的字，写 3 遍。用纸盖住范字和写过的部分，凭记忆各写 2 遍。'],
              [
                '04',
                '改写',
                l.check + (l.words ? ' 最后各写一次“' + l.words.split(' ').join('、') + '”。' : ''),
              ],
            ]
          : l.w === 6
            ? [
                ['03', '练难字', '先读整句，选出最不熟悉的两个字，分别慢写一遍。'],
                ['07', '方格临写', l.read],
                ['07', '换到横线', '把同一句移到横线纸上写两遍。第二遍尽量少回看，写完再核对。'],
                ['03', '对照', l.check],
              ]
            : [
                ['04', '读帖', l.read],
                ['12', '试写', '先把这句写两遍，再与前面练过的句子连起来，注意行首和行尾。'],
                ['04', '对照', l.check],
              ];
  return timed
    .map(
      ([m, t, desc], i) =>
        `<div class="step"><span>${m} 分钟</span><div><h3>${t}</h3><p>${desc}</p>${l.id === 0 && i === 0 ? `<blockquote>${baseline}</blockquote>` : t === '运笔与控笔' ? penLessonStart(l) : ''}</div></div>`,
    )
    .join('');
}
function testHTML(l) {
  const flags = state.drafts[l.id] || [];
  return `<p class="prose">${l.read}</p>${[23, 47].includes(l.id) ? '<blockquote>' + baseline + '</blockquote>' : ''}
 <div class="test-items">${l.check
   .split('|')
   .map(
     (v, k) =>
       `<label><input type="checkbox" data-score="${k}" ${flags.includes(k) ? 'checked' : ''}>${v}</label>`,
   )
   .join('')}</div>
 <div id="score">${scoreLine(l)}</div>`;
}
function scoreLine(l) {
  let score = state.drafts[l.id]?.length || 0;
  return `<b>本次自评　${score} / ${l.w < 6 ? 6 : 3}</b><p>${score >= (l.w < 6 ? 4 : 3) ? '已达到本周建议目标，可以进入下一阶段。' : l.w < 6 ? '每做到一项就勾选一项。少于 4 分，建议下次先重练两个最难的字。' : '每做到一项就勾选一项。对照未勾选的地方，换一句话再试一次。'}</p>`;
}
function lesson(id) {
  const l = lessons[id],
    c = course[l.w],
    done = !!state.done[id];
  state.last = id;
  if (!state.started.includes(id)) state.started.push(id);
  save();
  main.innerHTML = `<div class="wrap inner-page">${crumbs([link('#week/' + (l.w + 1), '第' + cn[l.w] + '周 · ' + c.title), '第 ' + (l.d + 1) + ' 天'])}
 <div class="lesson-layout"><article class="panel lesson-sheet"><div class="lesson-title"><div><small>第 ${pad(id + 1)} 课　 /　 ${l.test ? '周末自测' : '20 分钟'}</small><h1>${l.title}</h1></div><div id="mark">${marker(id)}</div></div>
 <div class="reading"><div class="box-title"><h3>${l.test ? '本周测验题' : l.w < 6 ? '今日范字' : '今日习写'}</h3>${action('hide', icon('eye-off', 16) + '遮住范字', 'sub-link')}</div>
 <div id="sample">${sampleBox(l)}</div>${l.words ? '<p>组词练习　' + l.words + '</p>' : ''}</div>
 <div class="steps">${tasks(l)}</div>
 <details class="repair" ${l.test || l.w > 5 ? 'open' : ''}><summary>${icon('lightbulb')}本周要领与纠错提示 ${icon('chevron-down', 17)}</summary><p>${c.theory}</p><p>${c.repair}</p></details>
 <label class="note-label" for="note">${icon('notebook-pen')}课后笔记<span id="auto">自动保存在本机</span></label>
 <textarea id="note" maxlength="1000" placeholder="下一遍，我想改好哪一处？">${escapeHtml(state.notes[id])}</textarea>
 <div class="finish-bar">${id ? link('#lesson/' + id, icon('arrow-left', 16) + '上一课', 'btn subtle') : link('#week/1', '本周目录', 'btn subtle')}
 ${done && !l.test ? '<span class="red done-label">' + icon('circle-check') + ' 已完成</span>' : ''}
 ${!done || l.test ? action('finish', icon('check') + (done ? '更新自测' : '完成本课'), 'btn primary') : link(id < 47 ? '#lesson/' + (id + 2) : '#records', (id < 47 ? '下一课' : '学习记录') + icon('arrow-right'), 'btn primary')}</div></article>
 <aside><section class="panel time-card"><div class="box-title"><h3>练习计时</h3>${icon('timer', 20)}</div><div id="clock">20:00</div><div>${action('timer', icon('play', 16) + '开始计时', 'btn primary small')}${action('resetTimer', icon('rotate-ccw', 17), 'icon-btn', '重置计时')}</div></section>
 <div class="panel lesson-menu"><h3>第${cn[l.w]}周 · 课程</h3>${lessons
   .filter((a) => a.w === l.w)
   .map((a) =>
     link(
       '#lesson/' + (a.id + 1),
       `<span>${pad(a.d + 1)}</span> ${a.title}${state.done[a.id] ? icon('check', 16) : ''}`,
       a.id === id ? 'selected' : '',
     ),
   )
   .join('')}</div>
 <div class="panel lesson-menu"><h3>本课资料</h3>${l.w < 2 ? link('#pen/' + (penUnitFor(l.id + 1) < 0 ? (l.w ? 6 : 1) : penUnitFor(l.id + 1) + 1), icon('pen-tool') + '运笔慢动作 ' + icon('arrow-right', 15)) + outside(pdf(4, l.w + 1), icon('file-text') + '控笔练习纸 ' + icon('arrow-up-right', 15)) : ''}${outside(pdf(1, l.w + 3), icon('book-open-text') + '图文讲义 ' + icon('arrow-up-right', 15))}${outside(pdf(0, id === 46 ? 14 : l.w + 5), icon('file-text') + '打印练习纸 ' + icon('arrow-up-right', 15))}${link('#practice/' + encodeURIComponent(letters(l.sample).slice(0, 12).join('')) + '/' + (id + 1), icon('pen-line') + '练字室 ' + icon('arrow-right', 15))}</div></aside></div></div>`;
  renderTimer();
}
const manual = [
  [
    '书写准备',
    '钢笔、纸张与执笔',
    '先在纸边画几条直线和小圆，检查是否出墨顺畅。选一支握起来舒服的笔即可。纸面以落笔不洇、手摸过去不蹭墨为宜。',
    '坐稳后前臂自然放桌，另一只手扶纸。拇指与食指轻扶笔杆，中指承托。调整角度，直到能看见笔尖、笔尖两侧均匀触纸。',
    '连续写一行，放下笔后检查手指和纸背。手指发紧或压痕深，就轻一点握，写得慢一点。',
    0,
  ],
  [
    '书写准备',
    '读帖、对临与背临',
    '读帖要先观察轮廓。依次看结构、比例、主笔、重心和留白。看清起笔在哪里，收笔又到哪里。',
    '对临时把范字放在上方或手的另一侧，看一遍，独立写一遍。背临时用纸遮住范字及刚写过的字，隔几秒再写。',
    '揭开后挑出一个差异，写下具体动作，例如“底横再伸长一些”。另起一格改写，再换一个同类字验证。',
    0,
  ],
  [
    '笔画',
    '起笔、行笔与收笔',
    '钢笔轻触纸面是起笔。先用眼睛找到终点，手再把笔往那里送。长横一般略向右上，观察整体是否平稳。',
    '行笔时力道均匀，长线可让手腕配合手指一起移动。收笔时，横可略停，撇和提则逐渐减轻，顺着方向离开纸面。',
    '同样的一笔，试写短、中、长三种长度。比较末端是否发抖、反复描粗，下一遍只改收笔。',
    0,
  ],
  [
    '笔画',
    '提按、转折与笔顺',
    course[1].theory,
    '提按调的是笔尖接触纸面的轻重，提画则是向右上走的一种笔画。折处可略慢，钩前先稳住，笔尖沿明确的方向短促出锋。',
    '用练字室的分步演示核对笔顺，接着在纸上连贯地写。演示轮廓只用于看先后和方向，钢笔线条可以细得多。',
    6,
  ],
  [
    '结构',
    '主笔与重心',
    course[2].theory,
    '先用眼睛框出外轮廓，找出最能支撑轮廓的一笔。重复横画常有长短之分，主笔可写开，其余笔画适当收住。',
    '在一行字的中心想象一条横线，看哪些字像要倒下。拿笔杆比一比竖画的位置，再调整左右伸展。',
    12,
  ],
  [
    '结构',
    '偏旁的变化与穿插',
    course[3].theory,
    '木、禾作左旁时，捺常变成点。土作左旁时，最下面的横常变成提。这些变化是给右边的笔画留下位置。',
    '先单写部件，再写合体字。比较宽窄、最高点和最低点，最后看向内伸的笔画有没有相碰。',
    19,
  ],
  [
    '结构',
    '上下结构的覆盖与承托',
    course[4].theory,
    '宝盖头常覆盖下方，但有时下方的横会伸出来。遇到心字底或四点底，要先为它们预留纵向的空间。',
    '先画出两个部件的轮廓，标出各自中心，再比较范字。如果下部偏右，先试着调起笔位置。',
    26,
  ],
  [
    '结构',
    '包围结构的开口与封底',
    course[5].theory,
    '全包围常是先外后内再封口。门字框向下开口，里面的部分略往上收。广字头向左下伸，内侧的部分可稍向右下安排。',
    '别急着封底，先检查内部是否有遗漏。写完后观察框内四边的留白。',
    30,
  ],
  [
    '章法',
    '字距、行距与标点',
    course[6].theory,
    '方格里让标点另占一格，逗号和句号放在左下。换到横线，标点附近要能看出停顿。尽量避免逗号、句号单独出现在行首。',
    '同一句话先写在方格里，接着写在横线上。把两行放在一起，对比字形大小、字距和行尾走势。',
    39,
  ],
  [
    '章法',
    '从慢写到日常书写',
    '先让字能看清、行能写齐，再试着加快。速度的提升可以先从减少多余的停笔开始。把一个短词看完整，再动笔。',
    '选一段自己的笔记，按舒服的速度写一遍，记下时间和错漏。第二遍只减少回看次数，保持笔画清楚。',
    '如果写快后字形散掉，回到原速。隔一周用同一段文字再测，不和别人比速度。',
    40,
  ],
  [
    '章法',
    '布局、落款与欣赏',
    course[7].theory,
    '远看一整页，留意边上空白是否协调。再看行首、行距、标点和署名。最后挑出两个喜欢的字，指出具体喜欢哪条线或哪处空白。',
    '留存第一稿，第二稿只改一个地方。把修改前后并排摆好，判断整体是否更清楚。',
    46,
  ],
  [
    '复盘',
    '三次留样与自我纠错',
    '第一天、第四周末、第八周末各留一次字样，使用相同的笔、纸张和内容。先写横线，再写方格，只记横线用时。',
    '清晨，阳光照进我的书房。窗外，两只小鸟飞上枝头。',
    '数一数错漏字、相邻字相碰的地方，再看行尾是否越来越歪。在学习记录中记下这三次数据。',
    47,
  ],
];
function handbook(filter = '全部') {
  main.innerHTML = `<div class="wrap inner-page">${sectionTop('随时查阅', '知识手册', '从选笔到落款，遇到问题时，挑一条方法再试一次。')}
 ${penPortal(undefined, true)}
 <div class="tabs">${['全部', ...new Set(manual.map((m) => m[0]))].map((t) => action('topic:' + t, t, t === filter ? 'active' : '')).join('')}</div>
 <div class="manual-grid">${manual.map(([category, title, desc], idx) => (filter !== '全部' && category !== filter ? '' : `<a class="panel manual-item" href="#article/${idx + 1}"><small>${pad(idx + 1)}　/　${category}</small><h3>${title}</h3><p>${desc}</p><span class="red">阅读全文 ${icon('arrow-right', 16)}</span></a>`)).join('')}</div></div>`;
}
function article(i) {
  const [tag, title, para, para2, trial, id] = manual[i],
    l = lessons[id];
  main.innerHTML = `<div class="wrap inner-page narrow">${crumbs([link('#handbook', '知识手册'), tag])}
 <section class="panel article prose">${sectionTop(tag, title)}<p>${para}</p><p>${para2}</p>${sampleBox(l)}
 <h3>动笔试一试</h3><p>${trial}</p><div class="week-tools">${link('#lesson/' + (id + 1), '对应课程 · ' + l.title + icon('arrow-right'), 'btn primary')}${link('#handbook', '返回手册', 'btn light')}</div></section></div>`;
}
const resources = [
  [
    '不止本韵 · 硬笔书法楷书',
    '82 集，覆盖书写姿势、控笔、笔画、偏旁与结构。',
    'https://www.bilibili.com/video/BV1WL4y1q7rW/',
  ],
  [
    '卢中南 · 基本笔画',
    '32 集示范，可按笔画名称选看，配合第 1、2 周。',
    'https://www.bilibili.com/video/BV1ML411i7uM/',
  ],
  [
    '卢中南 · 间架结构',
    '34 集，配合第 3 至 6 周，对照独体字与合体字。',
    'https://www.bilibili.com/video/BV19h4y1d7qV/',
  ],
  [
    '中国大学 MOOC · 书法审美与基本技法',
    '结合硬笔与毛笔，补充结体、笔法和作品欣赏。',
    'https://www.icourse163.org/course/IMUN-1205809812',
  ],
  [
    '同桌 100 · 硬笔书法教程',
    '第十单元讲章法和应用文书写，部分内容需付费。',
    'https://www.tongzhuo100.com/calligraphy/index.html',
  ],
  [
    '钱沛云 · 硬笔书法教程',
    '四步练习法、古诗习写和行书入门。',
    'https://mooc1.chaoxing.com/mooc-ans/zt/204240244.html?_fromV2_=&_from_=&rtag=',
  ],
];
function library() {
  main.innerHTML = `<div class="wrap inner-page">${sectionTop('课内与课外', '资料库', '用 A4 纸按实际大小打印。理论讲义、练习页和字帖都可以离线打开。')}
 <div class="resource-grid">${pages
   .map(
     (
       [name, desc, size],
       i,
     ) => `<div class="panel resource"><a href="${pdf(i)}" target="_blank" rel="noopener" class="book-cover cover-${i}"><img alt="" src="${weekImage([0, 7, 4, 1, 0][i])}"><span>习字堂</span><strong>${['入门练习册', '理论与课表', '结构图解', '左右结构', '运笔控笔'][i]}</strong></a>
 <div class="resource-info"><small>PDF　/　${size}</small><h3>${name}</h3><p>${desc}</p><div class="row">${outside(pdf(i), '打开阅读' + icon('arrow-up-right', 16), 'red')}<a href="output/pdf/${name}.pdf" download>${icon('download', 16)} 下载</a></div></div></div>`,
   )
   .join('')}</div>
 <div class="section-head"><h2>补充课程</h2><span>外部网站 · 需联网，部分需登录或付费</span></div>
 <div class="panel links-list">${resources.map(([title, desc, url]) => outside(url, icon('monitor-play', 22) + '<div><h3>' + title + '</h3><p>' + desc + '</p></div>' + icon('arrow-up-right', 18))).join('')}</div></div>`;
}
function checkpoints() {
  openDialog(
    '三次留样',
    `<p>用相同纸笔，先写横线再写方格。保留原稿，只记录横线的用时。</p><blockquote>${baseline}</blockquote>
 <form id="samples"><div class="sample-table"><small>留样时间</small><small>用时（秒）</small><small>错漏（字）</small><small>相碰（处）</small>
 ${['练习前', '第 4 周末', '第 8 周末'].map((s, i) => '<b>' + s + '</b>' + ['用时', '错漏', '相碰'].map((a, j) => `<input type="number" min="0" max="9999" aria-label="${s}${a}" name="r${i}${j}" value="${escapeHtml(state.checkpoints['r' + i + j])}">`).join('')).join('')}</div>
 <div class="dialog-foot"><button class="btn primary">保存记录</button>${outside(pdf(0, 4), '留样纸' + icon('arrow-up-right', 16), 'btn light')}</div></form>`,
  );
  $('#samples').onsubmit = (e) => {
    e.preventDefault();
    state.checkpoints = Object.fromEntries(new FormData(e.target));
    save();
    modal.close();
    records();
    toast('已保存留样记录');
  };
}
function records() {
  let n = count();
  main.innerHTML = `<div class="wrap inner-page">${sectionTop('一路回望', '学习记录', persistent ? '进度、笔记和打卡保存在当前浏览器。更换设备前请导出备份。' : '当前浏览器无法持久保存，请在离开之前导出备份。')}
 <div class="record-stat panel">${[
   ['已完成课程', n + ' / 48', '课'],
   ['累计打卡', state.days.length, '天'],
   ['连续打卡', streak(), '天'],
   ['手写存稿', state.history.length, '份'],
 ]
   .map(([t, v, m]) => `<div><small>${t}</small><strong>${v} <em>${m}</em></strong></div>`)
   .join('')}</div>
 <div class="pen-record">${link('#pen/' + (penProgress().next + 1), icon('pen-tool', 18) + ' 运笔与控笔　' + penProgress().done + ' / 10 练　' + icon('chevron-right', 15), 'sub-link red')}</div>
 <div class="records-grid"><div class="panel week-bars"><h3>八周进度</h3>${course.map((c, i) => `<a href="#week/${i + 1}"><span>${pad(i + 1)}　${c.title}</span><i><b style="width:${(count(i) / 6) * 100}%"></b></i><small>${count(i)} / 6</small>${icon('chevron-right', 15)}</a>`).join('')}</div>
 <div class="panel record-side"><div class="box-title"><h3>最近 28 天</h3><small>截至今天</small></div><div class="dates">${Array.from(
   { length: 28 },
   (_, i) => {
     let d = backDay(i - 27);
     return `<div title="${dateKey(d)}" class="${checked(dateKey(d)) ? 'filled' : ''}">${d.getDate()}</div>`;
   },
 ).join('')}</div>
 <div class="box-title"><h3>三次留样</h3>${action('samples', '记录与对比' + icon('chevron-right', 16), 'sub-link red')}</div><p>练习前、第 4 周末、第 8 周末，比较同一段文字的书写情况。</p></div></div>
 <div class="section-head"><h2>练习足迹</h2>${action('marks', icon('bookmark', 16) + '我的收藏', 'sub-link')}</div>
 <div class="tabs">${['课后笔记', '周测成绩', '手写存稿', '已学课程'].map((t, i) => action('record:' + i, t, i === 0 ? 'active' : '')).join('')}</div><div id="records-list"></div>
 <div class="week-tools">${action('export', icon('download') + '导出备份', 'btn light')}${action('import', icon('upload') + '导入备份', 'btn light')}<input type="file" accept=".json,application/json" hidden id="file"></div></div>`;
  showRecords(0);
  $('#file').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (data.version !== 1 || data.app !== '习字堂') throw Error();
      const x = data.progress,
        s = newState();
      for (const field of ['started', 'marks'])
        s[field] = [...new Set(x[field].filter((v) => Number.isInteger(v) && lessons[v]))];
      s.days = [...new Set(x.days.filter((v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v)))];
      penUnits.forEach((_, i) => {
        if (Array.isArray(x.penChecks?.[i]))
          s.penChecks[i] = [0, 1].filter((j) => x.penChecks[i].includes(j));
      });
      if (x.layout === 'list') s.layout = 'list';
      if (Number.isInteger(x.last) && lessons[x.last]) s.last = x.last;
      for (const l of lessons) {
        const id = l.id;
        if (x.done[id]) s.done[id] = true;
        if (x.notes[id]) s.notes[id] = String(x.notes[id]).slice(0, 1000);
        if (l.test && Array.isArray(x.drafts[id])) {
          s.drafts[id] = [
            ...new Set(x.drafts[id].filter((k) => Number.isInteger(k) && k >= 0 && k < (l.w < 6 ? 6 : 3))),
          ];
          if (s.done[id])
            s.scores[id] = Number.isInteger(x.scores[id])
              ? Math.max(0, Math.min(l.w < 6 ? 6 : 3, x.scores[id]))
              : s.drafts[id].length;
        }
      }
      for (const [k, v] of Object.entries(x.checkpoints || {}))
        if (/^r[0-2][0-2]$/.test(k) && /^\d{0,4}$/.test(v)) s.checkpoints[k] = v;
      s.history = x.history
        .slice(0, 60)
        .filter(
          (h) =>
            typeof h.char === 'string' &&
            letters(h.char).join('') === h.char &&
            h.char.length <= 2 &&
            /^\d{4}-\d\d-\d\d$/.test(h.date) &&
            Array.isArray(h.paths) &&
            h.paths.every(
              (line) =>
                Array.isArray(line) &&
                line.length &&
                line.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)),
            ),
        );
      if (typeof x.recent === 'string') s.recent = letters(x.recent).slice(0, 12).join('') || '永';
      openDialog(
        '导入学习记录',
        `<p>这份备份有 ${Object.keys(s.done).length} 节已完成课程、${s.days.length} 天打卡。导入会覆盖当前浏览器里的记录。</p><div class="dialog-foot">${action('close', '取消', 'btn light')}<button id="confirm-import" class="btn primary">确认覆盖</button></div>`,
      );
      $('#confirm-import').onclick = () => {
        state = s;
        save();
        modal.close();
        records();
        if (persistent) toast('已导入学习记录');
      };
    } catch {
      toast('无法读取，请选择从习字堂导出的 JSON 备份。');
    }
    e.target.value = '';
  };
}
function showRecords(i) {
  let html = '';
  if (i === 0)
    html = lessons
      .filter((l) => state.notes[l.id]?.trim())
      .map((l) =>
        link(
          '#lesson/' + (l.id + 1),
          `<h3>${l.title}</h3><p>${escapeHtml(state.notes[l.id])}</p>`,
          'panel note-row',
        ),
      )
      .join('');
  if (i === 1)
    html = lessons
      .filter((l) => l.test && state.scores[l.id] !== undefined)
      .map((l) =>
        link(
          '#lesson/' + (l.id + 1),
          `<h3>第${cn[l.w]}周 · ${l.title}</h3><p>自评 ${state.scores[l.id]} / ${l.w < 6 ? 6 : 3}　查看记录 →</p>`,
          'panel note-row',
        ),
      )
      .join('');
  if (i === 2 && state.history.length)
    html =
      '<div class="saved-grid">' +
      state.history
        .map(
          (item, k) =>
            `<div class="panel saved">${inkPreview(item.paths)}<div><b>${item.char}</b><small>${item.date}</small></div>${action('saved:' + k, '查看对照', 'sub-link red')}</div>`,
        )
        .join('') +
      '</div>';
  if (i === 3)
    html = state.started
      .slice()
      .reverse()
      .map((k) => lessonRow(lessons[k]))
      .join('');
  $('#records-list').innerHTML =
    html ||
    `<div class="empty panel">${['在课程末尾写下笔记，就能在这里回顾。', '完成每周第 6 课的自测后，在这里查看成绩。', '在练字室保存手写稿，就能在这里回看。', '你还没有打开过课程。'][i]}${link(i === 2 ? '#practice' : '#lesson/' + (resume() + 1), i === 2 ? '进入练字室 →' : '进入课程 →', 'red')}</div>`;
}
function results(search = '', marks = false) {
  const q = search.trim().toLowerCase(),
    hit = (s) => s.toLowerCase().includes(q);
  const list = lessons.filter((l) =>
    marks
      ? state.marks.includes(l.id)
      : hit([l.title, l.sample, l.words, l.read, course[l.w].title].join(' ')),
  );
  const articles = marks
    ? []
    : manual
        .map((m, i) =>
          hit(m.slice(0, 4).join(' '))
            ? link('#article/' + (i + 1), `<small>知识手册　/　${m[0]}</small><b>${m[1]}</b>`)
            : '',
        )
        .join('');
  return (
    list
      .map((l) =>
        link('#lesson/' + (l.id + 1), `<small>第${cn[l.w]}周　/　第 ${l.d + 1} 天</small><b>${l.title}</b>`),
      )
      .join('') +
      (!marks ? penSearch(hit) : '') +
      articles ||
    `<p class="empty">${marks ? '暂时还没有收藏。在课文右上角点“收藏”，就能在这里找到它。' : '没有找到相关课程，试试“笔画”“重心”或“章法”。'}</p>`
  );
}
let timer = { id: null, remaining: 1200, end: 0 },
  tick;
function renderTimer() {
  if (!$('#clock')) return;
  if (timer.id !== activeId) {
    timer = { id: activeId, remaining: 1200, end: 0 };
  }
  if (timer.end) {
    timer.remaining = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000));
    if (!timer.remaining) {
      timer.end = 0;
      clearInterval(tick);
      toast('20 分钟到了，放下笔，回看这次的练习。');
    }
  }
  $('#clock').textContent = pad(Math.floor(timer.remaining / 60)) + ':' + pad(timer.remaining % 60);
  $('[data-action=timer]').innerHTML =
    icon(timer.end ? 'pause' : 'play', 16) +
    (timer.end
      ? '暂停计时'
      : timer.remaining === 1200
        ? '开始计时'
        : timer.remaining
          ? '继续计时'
          : '重新开始');
}
function finish() {
  let l = lessons[activeId];
  state.done[l.id] = true;
  if (l.test) state.scores[l.id] = state.drafts[l.id]?.length || 0;
  checkin();
  timer.id = null;
  clearInterval(tick);
  lesson(l.id);
  const allDone = count() === total,
    next = lessons.slice(l.id + 1).find((a) => !state.done[a.id]) || lessons[nextLesson()];
  openDialog(
    allDone ? '八周课程已全部完成' : '已完成第 ' + (l.id + 1) + ' 课',
    `<div class="finish-dialog">${icon('circle-check', 45)}<p>今日已打卡 · 累计完成 ${count()} / 48 课</p>
 ${l.test ? scoreLine(l) : ''}<h3>${allDone ? '回看八周的进步' : l.test ? '明天休息，下一课再见' : '下一课 · ' + next.title}</h3><p>${allDone ? '把三次留样并排放好，选出下一阶段最想练的地方。' : l.test ? '留一点时间对照本周的笔记。' : '今天可以收笔了。下一次从这里继续。'}</p></div>
 <div class="dialog-foot">${link('#home', '回到首页', 'btn light')}${link(allDone ? '#records' : '#lesson/' + (next.id + 1), (allDone ? '学习记录' : '下一课') + icon('arrow-right'), 'btn primary')}</div>`,
  );
}
function download(name, blob) {
  let a = document.createElement('a');
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}
let activeId,
  route = 'home';
function render() {
  if (modal.open) modal.close();
  $('#header').classList.remove('expanded');
  clearInterval(tick);
  if (typeof disposeStudio === 'function') disposeStudio();
  stopPen();
  let parts;
  try {
    parts = decodeURIComponent(location.hash.slice(1)).split('/');
  } catch {
    parts = [];
  }
  route = parts[0] || 'home';
  activeId = Number(parts[1]) - 1;
  let title;
  switch (route) {
    case 'week':
      if (course[activeId]) {
        title = course[activeId].title;
        week(activeId);
      }
      break;
    case 'lesson':
      if (lessons[activeId]) {
        title = lessons[activeId].title;
        lesson(activeId);
        tick = setInterval(renderTimer, 350);
      }
      break;
    case 'pen':
      if (parts[1] === 'terms') {
        title = '用笔词典';
        penGlossary(Number(parts[2]) - 1);
      } else {
        if (!penUnits[activeId]) activeId = penProgress().next;
        title = '运笔与控笔 · ' + penUnits[activeId].short;
        openPen(activeId);
      }
      break;
    case 'practice':
      title = '练字室';
      studio(parts[1] || state.recent, Number(parts[2]) - 1, parts[3] === 'pen');
      break;
    case 'library':
      title = '资料库';
      library();
      break;
    case 'handbook':
      title = '知识手册';
      handbook();
      break;
    case 'article':
      if (manual[activeId]) {
        title = manual[activeId][1];
        article(activeId);
      }
      break;
    case 'records':
      title = '学习记录';
      records();
      break;
  }
  if (!title) {
    route = 'home';
    title = '钢笔楷书入门';
    home();
  }
  navHTML(route === 'article' ? 'handbook' : ['week', 'lesson'].includes(route) ? 'home' : route);
  document.title = title + ' · 习字堂';
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
document.addEventListener('click', (e) => {
  let t = e.target.closest('[data-action]'),
    a = e.target.closest('a');
  if (a && a.getAttribute('href')?.startsWith('#')) {
    if (a.getAttribute('href') === '#main') {
      e.preventDefault();
      main.focus();
      return;
    }
    if (modal.open) modal.close();
    $('#header').classList.remove('expanded');
    if (a.hash === location.hash) {
      if (route === 'pen' && location.hash === '#pen' && penProgress().next !== activeId) render();
      e.preventDefault();
      window.scrollTo(0, 0);
    }
  }
  if (!t) return;
  const [key, v] = t.dataset.action.split(':'),
    id = +v;
  switch (key) {
    case 'menu':
      $('#header').classList.toggle('expanded');
      t.setAttribute('aria-expanded', $('#header').classList.contains('expanded'));
      break;
    case 'guide':
      guide();
      break;
    case 'about':
      openDialog(
        '数据与版权',
        `<div class="prose"><p>习字堂的课程和配套练习整理自这套八周硬笔楷书学习材料。插画使用 OpenAI 内置图像生成工具制作。</p><p>范字使用霞鹜文楷 GB。笔顺轮廓来自 Hanzi Writer Data 2.0.1，源自 Make Me a Hanzi 和文鼎字型，供观察通用笔顺。字形与钢笔手写风格可能不同。</p><p>${outside('assets/data/ARPHICPL.TXT', '文鼎授权')}　${outside('assets/fonts/kai-license.txt', '霞鹜文楷')}　${outside('assets/fonts/ma-license.txt', '马善政毛笔字')}　${outside('assets/fonts/song-license.txt', '思源宋体')}　${outside('assets/lucide-license.txt', 'Lucide 图标')}</p><p>进度保存在当前浏览器里，无需注册。清除网站数据或更换访问地址后，需手动导入备份。外部课程由各自平台提供。</p></div>`,
      );
      break;
    case 'close':
      modal.close();
      break;
    case 'layout':
      state.layout = v;
      save();
      $('.course-grid').className = 'course-grid ' + v;
      $$('.view-switch button').forEach((b) => {
        b.classList.toggle('active', b === t);
        b.setAttribute('aria-pressed', b === t);
      });
      break;
    case 'checkin':
      checkin();
      $('.progress-box').outerHTML = progressCard();
      if (persistent) toast('今天已打卡，连续练习 ' + streak() + ' 天');
      break;
    case 'marks':
      openDialog('我的收藏', '<div class="results">' + results('', true) + '</div>');
      break;
    case 'mark':
      state.marks = state.marks.includes(id) ? state.marks.filter((k) => k !== id) : [...state.marks, id];
      save();
      $('#mark').innerHTML = marker(id);
      break;
    case 'search':
      openDialog(
        '搜索',
        `<div class="search-input">${icon('search')}<input type="search" aria-label="搜索" id="query" placeholder="搜索课程、范字或知识点" maxlength="40"></div><div id="results" class="results">${results()}</div>`,
      );
      $('#query').focus();
      $('#query').oninput = (e) => ($('#results').innerHTML = results(e.target.value));
      break;
    case 'topic':
      handbook(v);
      break;
    case 'samples':
      checkpoints();
      break;
    case 'record':
      $$('.tabs button').forEach((b) => b.classList.toggle('active', b === t));
      showRecords(id);
      break;
    case 'import':
      $('#file').click();
      break;
    case 'export':
      download(
        '习字堂-' + dateKey() + '.json',
        new Blob([JSON.stringify({ version: 1, app: '习字堂', progress: state })], {
          type: 'application/json',
        }),
      );
      break;
    case 'hide': {
      let hidden = $('#sample').classList.toggle('concealed');
      t.innerHTML = icon(hidden ? 'eye' : 'eye-off', 16) + (hidden ? '显示范字' : '遮住范字');
      $('#sample').inert = hidden;
      break;
    }
    case 'timer':
      if (timer.end) {
        timer.remaining = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000));
        timer.end = 0;
      } else {
        timer.end = Date.now() + (timer.remaining || 1200) * 1000;
        clearInterval(tick);
        tick = setInterval(renderTimer, 350);
      }
      renderTimer();
      break;
    case 'resetTimer':
      timer.id = null;
      renderTimer();
      break;
    case 'finish':
      finish();
      break;
    default:
      studioAction(key, v, t);
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'note') {
    state.notes[activeId] = e.target.value;
    save();
    $('#auto').textContent = persistent ? '已保存' : '请导出备份';
  }
});
document.addEventListener('change', (e) => {
  let cb = e.target;
  if (cb.hasAttribute('data-score')) {
    let l = lessons[activeId];
    state.drafts[l.id] = $$('[data-score]:checked').map((el) => +el.dataset.score);
    save();
    $('#score').innerHTML = scoreLine(l);
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.open) {
    $('#header').classList.remove('expanded');
    $('.menu')?.setAttribute('aria-expanded', 'false');
  }
});
window.addEventListener('hashchange', render);
render();

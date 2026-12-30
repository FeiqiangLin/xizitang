const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const check = (f) => assert.ok(fs.statSync(path.join(__dirname, f)).size > 0, f);
// GitHub Pages 项目站点位于子目录，静态资源必须能从该目录解析。
const site = new URL('https://example.org/xizitang/');
for (const [file, pattern] of [
  ['index.html', /(?:href|src)="([^"]+)"/g],
  ['style.css', /url\(['"]?([^'")]+)['"]?\)/g],
  ['technique.css', /url\(['"]?([^'")]+)['"]?\)/g],
]) {
  for (const [, ref] of read(file).matchAll(pattern)) {
    if (/^(?:#|data:|https?:)/.test(ref)) continue;
    const url = new URL(ref, site);
    assert.ok(url.href.startsWith(site.href), file + ' 引用了项目目录外的资源 ' + ref);
    check(decodeURIComponent(url.pathname.slice(site.pathname.length)));
  }
}
const ctx = vm.createContext({ window: {} });
for (const f of [
  'app.js',
  'studio.js',
  'technique.js',
  'technique-data.js',
  'curriculum.js',
  'assets/data/icons.js',
])
  new vm.Script(read(f), { filename: f });
vm.runInContext(read('curriculum.js') + ';Object.assign(window,{course,lessons,pages})', ctx);
const { course, lessons, pages } = ctx.window;
assert.equal(course.length, 8);
assert.equal(lessons.length, 48);
for (const [w, week] of course.entries()) {
  check('assets/art/week-' + (w + 1) + '.webp');
  assert.equal(week.days.length, 6);
  assert.ok(week.theory && week.repair && week.brief);
}
for (const f of [
  'index.html',
  'style.css',
  'technique.css',
  'assets/seal.svg',
  'assets/art/landscape.webp',
  'assets/data/ARPHICPL.TXT',
  'assets/lucide-license.txt',
])
  check(f);
for (const font of ['ma', 'song', 'kai']) {
  check('assets/fonts/' + font + '.woff2');
  check('assets/fonts/' + font + '-license.txt');
}
assert.equal(pages.length, 5);
for (const [p] of pages) {
  const file = path.join(__dirname, 'output', 'pdf', p + '.pdf');
  assert.equal(fs.readFileSync(file).subarray(0, 5).toString(), '%PDF-');
}
const data = path.join(__dirname, 'assets/data');
for (const filename of fs.readdirSync(data).filter((n) => /^(?:base|[0-9]+)\.js$/.test(n))) {
  vm.runInContext(read('assets/data/' + filename), ctx);
}
const { hanzi } = ctx.window;
assert.equal(Object.keys(hanzi).length, 9574);
for (const [c, d] of Object.entries(hanzi)) {
  assert.equal(d.strokes.length, d.medians.length, c);
  assert.ok(
    d.strokes.length &&
      d.medians.every((line) => line.length && line.every((p) => p.length === 2 && p.every(Number.isFinite))),
    c,
  );
}
for (const [i, l] of lessons.entries()) {
  assert.equal(i, l.id);
  assert.ok(l.read && l.check && l.title && l.sample);
  if (l.test) assert.equal(l.check.split('|').length, l.w < 6 ? 6 : 3);
  for (const c of l.sample) if (/\p{Script=Han}/u.test(c)) assert.ok(hanzi[c], c);
}
vm.runInContext(read('technique-data.js') + ';Object.assign(window,{penMoves,penUnits,penTerms})', ctx);
const { penMoves, penUnits, penTerms } = ctx.window;
assert.deepEqual(
  Array.from(penUnits, (u) => u.lesson),
  [1, 2, 3, 4, 5, 7, 8, 9, 10, 11],
);
for (const u of penUnits) {
  assert.equal(u.checks.length, 2);
  assert(lessons[u.lesson - 1].sample.includes(u.word));
  for (const k of u.moves) assert.ok(penMoves[k]);
}
assert.equal(new Set(penUnits.flatMap((u) => u.moves)).size, 14);
assert.equal(penTerms.length, 8);
// 直接检查动画每帧写入的 SVG 属性，防止侧视笔尖再次固定在原地。
const elements = new Map();
ctx.$ = (id) => {
  if (!elements.has(id))
    elements.set(id, {
      style: {},
      setAttribute(key, value) {
        this[key] = String(value);
      },
    });
  return elements.get(id);
};
ctx.$$ = () => [];
vm.runInContext(read('technique.js'), ctx);
const origin = (id) => ctx.$(id).transform.match(/^translate\(([^ ]+) ([^)]+)\)/).slice(1).map(Number);
function checkPenFrame(move, t) {
  ctx.penFrame({ move, t });
  const [x, y] = origin('#pen-position'),
    [sideX, sideY] = origin('#pen-nib'),
    ink = ctx.$('#pen-side-ink');
  assert.equal(sideX, x, move.name + ' 两个视角的笔尖没有对齐');
  assert.equal(Number(ctx.$('#pen-shadow').cx), x);
  assert.equal(ink.style.display === 'none', t < 0.09);
  assert.equal(ctx.$('#pen-track').innerHTML === '', t < 0.09);
  assert.equal(sideY < 53.4, t < 0.09 || t > 0.9);
  assert.ok(Number(ink.x1) <= x && x <= Number(ink.x2));
  return [x, y];
}
for (const m of Object.values(penMoves)) {
  assert.equal(m.steps.length, 3);
  assert.ok(hanzi[m.word]?.strokes[m.index - 1], m.name);
  assert.equal(m.path[0][3], 0);
  assert.equal(m.path.at(-1)[3], 1);
  assert.ok(
    m.path.every(
      ([x, y, width, t], i) =>
        x >= 0 && x <= 320 && y >= 0 && y <= 164 && width > 0 && (i === 0 || t > m.path[i - 1][3]),
    ),
  );
  // 检查实际播放、离纸及逆向拖动进度条。所有关键点都应落在原始笔路上。
  for (const [x, y, , p] of m.path) {
    const [tx, ty] = checkPenFrame(m, 0.09 + 0.81 * p);
    assert.ok(Math.hypot(tx - x, ty - y) < 1e-6, m.name);
  }
  const fullInk = ctx.$('#pen-track').innerHTML;
  for (const t of [1, 0.95, 0.9]) {
    checkPenFrame(m, t);
    assert.equal(ctx.$('#pen-track').innerHTML, fullInk);
  }
  for (let i = 89; i >= 0; i--) checkPenFrame(m, i / 100);
}
const span = (m) => checkPenFrame(m, 0.9)[0] - checkPenFrame(m, 0.09)[0];
assert.ok(span(penMoves.long) > span(penMoves.short) && span(penMoves.short) > 0);
assert.ok(span(penMoves.pie) < 0 && span(penMoves.na) > 0);
assert.ok(Math.abs(span(penMoves.needle)) < 5);
console.log('14 种运笔示范通过双视图对齐、触纸、离纸及回拖检查。');
console.log(
  '通过全部内容检查。8 周 48 课，8 份自测，5 份 PDF，9,574 条笔顺数据，10 次运笔练习、14 种示范和 8 项术语。',
);

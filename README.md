# 习字堂 · 钢笔楷书入门

**[在线学习](https://feiqianglin.github.io/xizitang/)**　·　[第一课](https://feiqianglin.github.io/xizitang/#lesson/1)　·　[运笔与控笔](https://feiqianglin.github.io/xizitang/#pen/1)　·　[练字室](https://feiqianglin.github.io/xizitang/#practice)　·　[配套字帖](https://feiqianglin.github.io/xizitang/#library)

从第一次拿起钢笔，到独立写一封短笺。全程 8 周，每周 5 课练习和 1 课自测，每天约 20 分钟。准备一支顺手的笔、几张纸，就能开始第一课。

![习字堂首页，展示八周学习路径和学习进度](output/首页预览.png)

| 学习阶段 | 练习重点 | 配套材料 |
| --- | --- | --- |
| 第 1–2 周 | 握笔、轻触出墨、起行收笔、转折和出锋 | [运笔与控笔练习纸](output/pdf/钢笔运笔与控笔练习纸.pdf) |
| 第 3–4 周 | 独体字重心、左右比例和笔画避让 | [结构图解](output/pdf/间架结构图解与练习.pdf) · [左右结构专项字帖](output/pdf/钢笔楷书字帖·左右结构专项.pdf) |
| 第 5–6 周 | 上下收放、包围结构和留白 | [理论课与八周学习安排](output/pdf/钢笔楷书理论课与八周学习安排.pdf) |
| 第 7–8 周 | 从方格过渡到横线，安排字距、行距并完成短笺 | [八周练习册与留样纸](output/pdf/八周钢笔楷书入门课.pdf) |

## 开始学习

- **学习首页**　先读课程导读，按平日速度留样。点击“开始学习”进入第一课，或任选一周阅读。
- **运笔控笔**　前两周，每个练习日用课内 5 分钟练一次。打开第 1 练学习执笔、轻触出墨，再用第 2 练比较收稳与出锋。共 10 练、14 种放大的动作演示。支持慢放、分段定位、等宽显示、用笔词典和配套 A4 练习纸。勾选两项纸面自查后分别记录控笔进度，并计入当天打卡。
- **练字室**　输入最多 12 个汉字，按顺序播放或单步查看笔顺。用手指、触控笔或鼠标临写、描红。存稿前可用“对照”叠看相同方格里的字形。打印字帖使用 A4 纸，建议原尺寸，关闭页眉和页脚。
- **知识手册**　按照书写准备、笔画、结构、章法、复盘查阅，可从正文进入练习。
- **学习记录**　每课笔记自动保存，点击“完成本课”计入进度并打卡。每周自测按自己的纸面习作勾选，自评分提交后记入成绩。练习前、第 4 周末、第 8 周末分别记录留样。手写存稿上限 60 份。

## 迁移学习记录

打卡、笔记、成绩和手写存稿保存在当前浏览器中，网站不会把它们上传到 GitHub。切换网址、浏览器或设备时，记录不会自动同步。

1. 在原来使用的网站打开「学习记录」，点击「导出备份」，保存 JSON 文件。
2. 在新网址打开「学习记录」，点击「导入备份」，选择刚保存的文件。
3. 核对课数和打卡天数，再点击「确认覆盖」。导入会替换当前记录，如有需要请先备份。

请妥善保管备份。隐私模式、禁用存储或清除浏览器数据都可能导致进度丢失。

## 离线使用和本地预览

点击仓库的 **Code → Download ZIP**，解压后保留文件夹结构，用 Chrome 或 Edge 打开 `index.html`。全部课程、笔顺数据、字体和 5 份 PDF 随网站提供，外部示范视频和参考资料需要联网。

也可以在解压后的项目目录运行以下命令，然后打开[本机首页](http://127.0.0.1:4173/)。

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

## 发布到 GitHub Pages

网站使用相对路径和片段导航，支持部署在项目子目录。无需安装网站依赖或配置路由重写。

1. 将项目推送到 GitHub 仓库的 `main` 分支，保留根目录的 `.nojekyll` 文件。
2. 在仓库的 **Settings → Pages** 中选择 **Deploy from a branch**，选择 `main` 和 `/ (root)`，点击 **Save**。
3. 在 Pages 设置页查看发布网址。以后推送到 `main` 会自动更新网站。提交前可用 Node.js 运行 `node verify.cjs` 检查课程、题目、笔顺数据和配套资源。

详见 [GitHub Pages 发布源设置](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 范字与笔顺

课程范字使用霞鹜文楷 GB，适合观察比例和位置。笔顺演示使用 Hanzi Writer Data 的字形，笔画粗细和手写钢笔不同。叠字功能比较笔数和笔画端点，供自行检查。书法美感、纸面书写的真实力度及笔锋需自行观察。运笔练习的上图从纸面正上方看笔尖走向，下图从靠近书写者的纸边平视，左右位置与上图对齐，并显示落笔、离纸的时机。写竖时笔尖朝书写者移近，侧视图里的左右移动很小。动画中的节奏、线宽和离纸高度仅作示意。少数字形和地区习惯可能存在差别。

## 文件及来源

- `index.html` 为入口，`style.css` 包含响应式布局和打印样式。`curriculum.js` 为课程数据，`app.js` 负责页面与进度，`studio.js` 负责练字交互。
- `technique-data.js` 保存手绘钢笔笔画的路线、动作阶段与术语，`technique.js` 和 `technique.css` 负责示范与随课自查。笔法参考[清华大学出版社钢笔楷书章节](https://www.tup.tsinghua.edu.cn/upload/books/yz/052978-01.pdf#page=7)、[硬笔书法教程](https://www.gxjccb.com/uploads/file/20201215/20201215085830_62671.pdf#page=34)、[百乐笔压说明](https://www.pilot.co.jp/support/fountain/post_31.html)及[写乐笔尖说明](https://sailor.co.jp/topics/fountain-pen-type/)。
- `output/pdf/` 包含课程配套资料。网站使用相对路径引用。
- `assets/data/` 采用 [Hanzi Writer Data](https://github.com/chanind/hanzi-writer-data) 2.0.1，源自 Make Me a Hanzi 及文鼎字型。9,574 条数据按需加载，原始笔画坐标未改动。授权见 `assets/data/ARPHICPL.TXT`。
- 本地字体使用 [霞鹜文楷 GB](https://github.com/lxgw/LxgwWenKaiGB)、[Ma Shan Zheng](https://fonts.google.com/specimen/Ma+Shan+Zheng) 和 [Noto Serif SC](https://fonts.google.com/specimen/Noto+Serif+SC) 的网页子集。SIL OFL 授权随字体存放在 `assets/fonts/`。图标来自 [Lucide](https://lucide.dev/)，许可在 `assets/lucide-license.txt`。
- `assets/art/` 包含用 OpenAI 图像生成工具创作的水墨山景和八张课程插画。

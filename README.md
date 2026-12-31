<p align="center"><a href="https://zj57.github.io/"><img src="docs/mark.svg" width="72" height="72" alt="ZJ57"></a></p>

<h1 align="center">ZJ57 · AI 产品作品集</h1>

<p align="center">网站原作者　<a href="https://github.com/zj57"><strong>@zj57</strong></a></p>
<p align="center">挑一个项目，试着处理一张工单，或给《雾港来信》续写一章。</p>
<p align="center">
  <strong><a href="https://zj57.github.io/">在线体验 ↗</a></strong>
  &nbsp;·&nbsp; <a href="assets/orbit.js">星环源码</a>
  &nbsp;·&nbsp; <a href="#本地运行">本地运行</a>
</p>

[![作品集首页，左侧是交互作品和设计工具入口，右侧是可以拖动的蓝紫色粒子星环。](docs/overview.jpg)](https://zj57.github.io/)

## [交互作品](https://zj57.github.io/#studio)

| 作品 | 试试看 |
| --- | --- |
| [第一眼](https://zj57.github.io/first-glance/) | 做一次首击盲测，再对比两版热力图，看看「导出样本」和「导出 CSV」哪里容易混淆。 |
| [云帆 Work](https://zj57.github.io/studio/?app=desk) | 在员工和 IT 服务台之间切换，处理报修、退回和验收。 |
| [故事工坊](https://zj57.github.io/studio/?app=story) | 编辑灵感与分章样稿，下载 Markdown 文稿。 |
| [作品星图](https://zj57.github.io/studio/?app=map) | 拖动、搜索或选择节点，沿着项目之间的联系探索其他作品。 |

[第一眼](first-glance/)的示例使用模拟答卷。点击「体验盲测」可直接试用，练习不会进入统计。自建测试的截图和答卷保存在当前浏览器，可导出备份。建议用电脑打开，上传前请先遮住敏感信息。

其余[交互演示](studio/)使用虚构工单和原创样稿。云帆 Work 不会提交真实工单。切换项目时保留编辑，刷新后恢复示例。需要保存的文稿可以先导出。

## AI 实验室

首页的[粒子星环](assets/orbit.js)用 Canvas 实时绘制。拖动星环，或者选中它后按方向键旋转，按空格暂停。进入实验室后，两项实验都能在浏览器里运行，无需账号或 API 密钥。

- **[寻径 · 强化学习](https://zj57.github.io/warehouse-q-learning/)**　移动货架，比较机器人路线和最低成本路线。[源码](https://github.com/zj57/warehouse-q-learning)
- **[分流 · 文本分类](https://zj57.github.io/ticket-triage/)**　改变人工复核阈值，查看哪些工单需要复核。[源码](https://github.com/zj57/ticket-triage)

## 新版分数更高，能上线吗？

打开[小记 · 上线评审](https://zj57.github.io/review/)。在四道固定题中，当前版通过两题，候选版通过三题。候选版却把分享链接的有效期答成了「永久」，与帮助文档里的「7 天」冲突。

| 修正前 · 3 / 4 | 核验后 · 4 / 4 |
| :---: | :---: |
| ![候选版回答永久有效，规则指出缺少 7 天并命中禁用词](docs/before.png) | ![将有效期改为 7 天后，候选版通过这道题的检查](docs/after.png) |

在「回答对照」里把 B 版改成「链接创建 7 天后失效」，点击「重新核验」。退步项从 1 项变成 0 项。你可以继续核对用户反馈和产品原文，写下上线建议，再导出 Markdown 报告。[这个练习](review/)使用虚构资料，分数只反映四道题的关键词检查结果。

## 更多作品

- **[造景](https://zj57.github.io/zaojing-product-agent/)**　拖动分隔线，检查同一台咖啡机在棚拍和户外场景中的细节。[工作台源码](https://github.com/zj57/zaojing-product-agent)
- **[AI Matrix](https://zj57.github.io/ai-matrix/)**　浏览六页协作提案，看看三个助手如何分工。[提案源码](https://github.com/zj57/ai-matrix)
- **[描形](https://zj57.github.io/trace/) 与 [色谱](https://zj57.github.io/palette/)**　把图片转成 SVG，按图层换色，再把色板带到界面预览里，检查对比度、导出 CSS 变量。

## 其他入口

[Launch Kit 产品工作台](https://github.com/zj57/zjt1) 用于整理需求、阶段验收和交付。[工具归档](https://zj57.github.io/tools/) 保留访谈、需求、展示、制卡和评测页面。[查看工具使用说明](tools/)

## 本地运行

静态站点无需构建。用 Python 3 在本机启动，打开 <http://127.0.0.1:8000/>。

```sh
git clone https://github.com/zj57/zj57.github.io.git
cd zj57.github.io
python3 -m http.server 8000 --bind 127.0.0.1
```

<details>
<summary>项目结构、数据存储与测试</summary>

- [首页](index.html) 的星环遵循系统的减少动态效果设置，离开首屏或切到后台时暂停。商品图片来自造景的公开站点。寻径和分流分别独立部署。
- [描形](trace/) 和 [色谱](palette/) 使用 ES 模块，共享 [颜色函数](assets/chroma.js)、[样式](assets/design.css) 和 [图标](assets/design-icons.svg)。两页之间只传五个色值，图片留在浏览器里。各自的目录中记录了算法来源和许可。
- 小记在点击保存后将评审草稿留在当前浏览器。「一页需求」自动保存草稿。在共用设备上，使用完请清除本地草稿，分享报告前检查原文和个人信息。

使用 Node.js 22 在仓库根目录运行测试，无需安装依赖。

```sh
node --test studio/*.test.mjs review/*.test.mjs tools/cluster/*.test.mjs \
  tools/lookup/*.test.mjs tools/compare/*.test.mjs \
  trace/*.test.mjs palette/*.test.mjs lab/*/*.test.mjs
```

</details>

---

[在线体验 ↗](https://zj57.github.io/)　·　[更多作品](https://zj57.github.io/#work)　·　[ZJ57](https://github.com/zj57)

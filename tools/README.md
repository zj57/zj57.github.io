# 浏览器工具

[返回个人网站](https://zj57.github.io/#tools)　·　[查看串联示例](../README.md#试一遍)

| 在线使用 | 源码目录 | 输出 |
| --- | --- | --- |
| [访谈摘录](https://zj57.github.io/tools/voices/) | [voices/](voices/) | 全部或筛选后的原话，可导出 Markdown 或带入一页需求 |
| [一页需求](https://zj57.github.io/tools/brief/) | [brief/](brief/) | 可隐藏原话的 Markdown 简报、A4 打印版或演示原稿 |
| [提案放映](https://zj57.github.io/tools/deck/) | [deck/](deck/) | Markdown 原稿、打印版 PDF 或当前页卡片素材 |
| [概念制卡](https://zj57.github.io/tools/card/) | [card/](card/) | 3:4、1:1 或 9:16 的 PNG，可下载或复制 |

每个目录里的 `index.html` 是页面，`app.js` 处理交互。[common.js](common.js) 负责本机文本导入、跨页传递、复制和下载，[lab.css](lab.css) 定义工具页面的共用样式。

## AI 产品练习

| 在线使用 | 源码和方法 | 练习任务 |
| --- | --- | --- |
| [反馈聚类](https://zj57.github.io/tools/cluster/) | [cluster/](cluster/) | 修改自动分组，给优先处理的问题找出原话依据 |
| [资料检索](https://zj57.github.io/tools/lookup/) | [lookup/](lookup/) | 对照 5 道有依据和 2 道无依据的题目，排查误匹配 |
| [回答 A/B 评测](https://zj57.github.io/tools/compare/) | [compare/](compare/) | 找出旧版通过而新版失败的用例，修订后再次评测 |

三个练习共用 [practice/](practice/) 中的样式、导入和导出辅助函数，示例均为虚构。只有主动点击「带入一页需求」才会把选中的原话传给简报页。简报页会在本地自动保存草稿。

在仓库根目录用 Node.js 运行 `node --test tools/cluster/*.test.mjs tools/lookup/*.test.mjs tools/compare/*.test.mjs`，无需下载依赖。资料检索使用 [MiniSearch](https://github.com/lucaong/minisearch)，许可见 [MIT 声明](lookup/LICENSE-MiniSearch.txt)。

# ZJ57 · 个人主页

[访问个人主页](https://zj57.github.io/)　·　[浏览器工具](https://zj57.github.io/#tools)　·　[GitHub 个人资料](https://github.com/zj57)　·　[查看全部笔记](https://github.com/zj57/ai-matrix#readme)

[造景](https://github.com/zj57/zaojing-product-agent#readme) 和 [AI Matrix](https://zj57.github.io/ai-matrix/) 是我在商品图生成和多助手协作上的尝试。

## 浏览器工具

四个工具共用一个仓库，源码都在 [tools 目录](tools/)。点击下表左侧的工具名可直接使用。

| 工具 | 功能 | 说明与代码 |
| --- | --- | --- |
| [访谈摘录](https://zj57.github.io/tools/voices/) | 导入原话，按组或关键词筛选，导出选中的摘录 | [voices](tools/voices) |
| [一页需求](https://zj57.github.io/tools/brief/) | 导入简报，分享时可隐藏原话，支持 A4 打印 | [brief](tools/brief) |
| [提案放映](https://zj57.github.io/tools/deck/) | 按标题跳页，滑动翻页，查看放映时长 | [deck](tools/deck) |
| [概念制卡](https://zj57.github.io/tools/card/) | 将一页提案排成 3:4、1:1 或 9:16 的 PNG | [card](tools/card) |

## 试一遍

1. 在[访谈摘录](https://zj57.github.io/tools/voices/)里搜索「瓶身」，勾选「只带入或导出筛选结果」，点击「带入一页需求」。
2. 在简报中填写项目名和要做的决定。如果需要省略访谈内容，先勾选「分享时隐藏用户原话」，再选择「带入提案放映」。
3. 通过预览区的标题菜单跳到「要做的决定」，点击「制成卡片」。
4. 检查字数、配色和尺寸，选择「下载 PNG」。

顶部导航可以单独打开工具。需要传递内容时，请使用页面里的「带入」或「制成卡片」按钮。

四个工具均由浏览器本地处理，无需账号或 API 密钥。页面间通过同一标签页的 sessionStorage 传递文本。一页需求会在 localStorage 自动保存草稿，在共用电脑上使用后请点击清空。示例原话为演示用的虚构数据。

## AI 产品练习

用同一个虚构的会议笔记产品「小记」练习三项产品判断。每个页面都有可编辑示例，可单独打开并导出 Markdown 报告。所有计算都在浏览器里完成，无需密钥。

1. [反馈聚类](https://zj57.github.io/tools/cluster/)　从 12 条反馈里选一个优先问题，带入一页需求。
2. [资料检索](https://zj57.github.io/tools/lookup/)　查找相关原文，辨别哪些问题没有依据。
3. [回答 A/B 评测](https://zj57.github.io/tools/compare/)　检查通过率上升时，有没有原来答对的题反而答错了。

详见[练习源码与说明](tools/#ai-产品练习)。练习页不会自动保存，离开前请导出需要的内容。

## 本地预览

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，访问 <http://127.0.0.1:8000/>。使用静态 HTML、CSS 和 JavaScript，无需安装依赖或构建。

# ZJ57 · 个人主页

[访问个人主页](https://zj57.github.io/)　·　[浏览器工具](https://zj57.github.io/#tools)　·　[GitHub 个人资料](https://github.com/zj57)　·　[查看全部笔记](https://github.com/zj57/ai-matrix#readme)

[造景](https://github.com/zj57/zaojing-product-agent#readme) 和 [AI Matrix](https://zj57.github.io/ai-matrix/) 是我在商品图生成和多助手协作上的尝试。

## 浏览器工具

四个工具共用一个仓库，源码都在 [tools 目录](tools/)。点击下表左侧的工具名可直接使用。

| 工具 | 功能 | 说明与代码 |
| --- | --- | --- |
| [访谈摘录](https://zj57.github.io/tools/voices/) | 按关键词分组、筛选原话，导出 Markdown | [voices](tools/voices) |
| [一页需求](https://zj57.github.io/tools/brief/) | 把决策、用户原话、方案和验证方法写在一页 | [brief](tools/brief) |
| [提案放映](https://zj57.github.io/tools/deck/) | 按标题跳页，下载原稿，打印或保存为 PDF | [deck](tools/deck) |
| [概念制卡](https://zj57.github.io/tools/card/) | 将一页提案或一段想法排成 1080 × 1440 的 PNG | [card](tools/card) |

## 试一遍

1. 在[访谈摘录](https://zj57.github.io/tools/voices/)里筛选「待归类」，可以给示例中的原话换一个分组。选择「带入一页需求」会传递所有分组。
2. 在简报中填写项目名和要做的决定，选择「带入提案放映」。
3. 通过预览区的标题菜单跳到「要做的决定」，点击「制成卡片」。
4. 检查字数和配色，选择「下载 PNG」。

顶部导航可以单独打开工具。需要传递内容时，请使用页面里的「带入」或「制成卡片」按钮。

四个工具均由浏览器本地处理，无需账号或 API 密钥。页面间通过同一标签页的 sessionStorage 传递文本。一页需求会在 localStorage 自动保存草稿，在共用电脑上使用后请点击清空。示例原话为演示用的虚构数据。

## 本地预览

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，访问 <http://127.0.0.1:8000/>。使用静态 HTML、CSS 和 JavaScript，无需安装依赖或构建。

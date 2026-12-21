# ZJ57 · 个人主页

[访问个人主页](https://zj57.github.io/)　·　[查看全部笔记](https://github.com/zj57/ai-matrix#readme)

[造景](https://github.com/zj57/zaojing-product-agent#readme) 和 [AI Matrix](https://zj57.github.io/ai-matrix/) 是我在商品图生成和多助手协作上的尝试。这个仓库也放了四个可以直接使用的小工具。

| 工具 | 功能 | 说明与代码 |
| --- | --- | --- |
| [访谈摘录](https://zj57.github.io/tools/voices/) | 按关键词归类原话，手动调整分组，导出 Markdown | [voices](tools/voices) |
| [一页需求](https://zj57.github.io/tools/brief/) | 把决策、用户原话、方案和验证方法写在一页 | [brief](tools/brief) |
| [提案放映](https://zj57.github.io/tools/deck/) | 按标题分页，键盘翻页，打印或保存为 PDF | [deck](tools/deck) |
| [概念制卡](https://zj57.github.io/tools/card/) | 将一页提案或一段想法排成 1080 × 1440 的 PNG | [card](tools/card) |

## 试一遍

在访谈页用示例分组，选择「带入一页需求」。填写项目名后，选择「带入提案放映」。翻到需要的那一页，点击「制成卡片」就能下载。

四个工具均由浏览器本地处理，无需账号或 API 密钥。页面间通过同一标签页的 sessionStorage 传递文本。一页需求会在 localStorage 自动保存草稿，在共用电脑上使用后请点击清空。示例原话为演示用的虚构数据。

## 本地预览

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，访问 <http://127.0.0.1:8000/>。使用静态 HTML、CSS 和 JavaScript，无需安装依赖或构建。

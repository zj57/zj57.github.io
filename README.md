# ZJ57 · AI 产品作品集

[查看个人网站](https://zj57.github.io/)　·　[进入小记上线评审](https://zj57.github.io/review/)　·　[GitHub](https://github.com/zj57)

## 精选项目

- **[小记 · 上线评审](https://zj57.github.io/review/)**　从反馈主题和帮助资料出发，对照两版回答，修改退步项并重新核验，最后保存草稿或导出评审。使用虚构的会议助手案例，所有计算均在浏览器完成。[使用说明与代码](review/)
- **[造景 · 商品图工作台](https://zj57.github.io/zaojing-product-agent/)**　比较同一台咖啡机在两种场景下的生成效果。[运行说明](https://github.com/zj57/zaojing-product-agent)
- **[AI Matrix](https://zj57.github.io/ai-matrix/)**　用六页提案展示多助手的任务分派、执行和复核方式。[提案代码](https://github.com/zj57/ai-matrix)

## 其他入口

[Launch Kit 产品工作台](https://github.com/zj57/zjt1) 可用于整理需求、阶段验收与交付。[工具归档](https://zj57.github.io/tools/) 保留独立的访谈、需求、展示、制卡和评测页面及旧链接。[工具使用说明](tools/)

## 本地运行

在仓库根目录执行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开 <http://127.0.0.1:8000/>。无需构建。首页动画由本地 Canvas 绘制，支持拖动、方向键、空格和减少动态效果系统偏好。首页的两张商品图由造景的在线作品页提供。

使用 Node.js 22 运行 `node --test review/*.test.mjs tools/cluster/*.test.mjs tools/lookup/*.test.mjs tools/compare/*.test.mjs`。不需要下载依赖。

评审草稿在点击保存后留在当前浏览器。一页需求会自动保存草稿。共用设备上使用后请清除本地草稿，导出的报告请在分享前核对内容。

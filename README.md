# ZJ57 · AI 产品作品集

[查看个人网站](https://zj57.github.io/)　·　[进入小记上线评审](https://zj57.github.io/review/)　·　[GitHub](https://github.com/zj57)

## AI 实验室

三项实验在浏览器本地运行，不需要模型服务或 API 密钥。三个项目各有独立仓库和体验页。原有 `lab/` 目录保留，旧链接仍可打开。

- **[界线 · 神经网络实验室](https://zj57.github.io/neural-boundary/)**　在画布上编辑样本，调节隐藏层和学习率，对照训练损失与测试准确率。[独立仓库](https://github.com/zj57/neural-boundary)
- **[寻径 · 仓储路径规划](https://zj57.github.io/warehouse-q-learning/)**　训练 Q-learning 策略，回放机器人路线，与独立计算的最低成本方案对比。[独立仓库](https://github.com/zj57/warehouse-q-learning)
- **[分流 · 智能工单台](https://zj57.github.io/ticket-triage/)**　批量分类中文工单，人工复核和纠正样本，检查混淆矩阵，导出 CSV。[独立仓库](https://github.com/zj57/ticket-triage)

## 更多作品

- **[小记 · 上线评审](https://zj57.github.io/review/)**　从反馈主题和帮助资料出发，对照两版回答，修改退步项并重新核验，最后保存草稿或导出评审。使用虚构的会议助手案例，所有计算均在浏览器完成。[使用说明与代码](review/)
- **[造景 · 商品图工作台](https://zj57.github.io/zaojing-product-agent/)**　比较同一台咖啡机在两种场景下的生成效果。[运行说明](https://github.com/zj57/zaojing-product-agent)
- **[AI Matrix](https://zj57.github.io/ai-matrix/)**　用六页提案展示多助手的任务分派、执行和复核方式。[提案代码](https://github.com/zj57/ai-matrix)
- **[描形 · 图片转 SVG](https://zj57.github.io/trace/)**　拖动分隔线检查描摹细节，逐层换色后下载 SVG。可将颜色带入色谱。[运行说明和源码](trace/)
- **[色谱 · 界面配色](https://zj57.github.io/palette/)**　锁定或修改五个界面颜色，预览旅行专栏，检查对比度并导出 CSS 变量。[运行说明和源码](palette/)

## 其他入口

[Launch Kit 产品工作台](https://github.com/zj57/zjt1) 可用于整理需求、阶段验收与交付。[工具归档](https://zj57.github.io/tools/) 保留独立的访谈、需求、展示、制卡和评测页面及旧链接。[工具使用说明](tools/)

## 本地运行

在仓库根目录执行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开 <http://127.0.0.1:8000/>。无需构建。首页星球和粒子环由 Canvas 实时绘制，支持拖动、方向键、空格及减少动态效果设置。首屏离开视口或切换到后台时暂停动画。首页的两张商品图由造景的在线作品页提供。

使用 Node.js 22 运行 `node --test review/*.test.mjs tools/cluster/*.test.mjs tools/lookup/*.test.mjs tools/compare/*.test.mjs trace/*.test.mjs palette/*.test.mjs lab/*/*.test.mjs`。不需要下载依赖。

描形和色谱使用 ES 模块，需通过上述 HTTP 地址打开。两页共享 `assets/chroma.js`、`assets/design.css`、`assets/design-icons.svg` 和站点标志。两页之间只传五个十六进制色值，图片不会发给服务器。各自的说明中列出了改造所用的源码与许可。

评审草稿在点击保存后留在当前浏览器。一页需求会自动保存草稿。共用设备上使用后请清除本地草稿，导出的报告请在分享前核对内容。

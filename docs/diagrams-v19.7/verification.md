# 图解与 Agent 模式交付核验 v19.7

2026-11-27。预览：http://127.0.0.1:4173/#supplement-agent-module-orchestration

## 结果与边界

- 原有120个正文页：逐页增加1张机制图；63张流程、27张数据流、17张关系、13张状态图。
- 另有14张Agent模式图，总计134张。模式索引在“任务编排”页，链接到对应章节，并有适用条件、内部研发例子、失败边界及行为验证。
- 模式包括工具调用、ReAct、计划执行、固定链、路由、并行、动态分工、交接、反思、评估改进、人工关口、持久任务、共享状态、检索核对。它们可组合，不宣称存在固定官方14种分类。
- 全部275个单元纳入[覆盖记录](coverage.md)。155个SQL视频页结构与数据哈希未变；未为每个视频页强加重复抽象图。
- 正文全图预览，节点可点选或Enter/空格查看说明，突出下一条连线。手机复杂图的缩略文字较小，明确提示放大；放大窗口使用原始字号、支持横移/纵移、缩放、适应宽度、Escape关闭与焦点归还。每图有纯文字完整路径。
- 新图和模式解释不是14个生产实现；Lab的实现范围仍以源码及测试为准。本轮没有验证真实模型API或生产环境Agent。

## 真实检查输出

```text
node tools/verify-dialogue-v18.9.cjs
{chapters:55,supplements:220,turns:586,longest:60}

node tools/verify-reader-v19.2.cjs
PASS 12 capability groups + project; 275 IDs exactly once; 55 article chapters; 12 project task articles

node tools/verify-content-v19.5.cjs
PASS v19.5: 275 stable IDs; 120 articles (55 main + 65 topics); 155 unchanged SQL pages; 586 preserved dialogue turns; runner contract hashes unchanged; 6 volumes / 12 capabilities + project; 4 mirrored labs / 49 files with one route table

(cd runner && go test ./...)
ok manga-go/runner (cached)

python3 scripts/validate.py  # 从仓库根目录
PASS illustrated-book-pipeline
Checked 1 skill(s)
```

浏览器原始输出保存在：

- [新图134张与交互检查](verify-diagrams.log)：120页390px，1440/390双主题交互；菱形箭头端点贴合判断框的回归断言。
- [275页回归](verify-all-pages.log)：可见标题、对话数量、禁用词、无溢出，Agent来源与追问可见，无页面错误。
- [UI19.3](verify-ui193.log)：5宽度×2主题，目录、焦点、剪贴板、toast与手机菜单。
- [UI19.4](verify-ui194.log)：目录筛选、来源、折叠追问、编辑器、代码高亮与草稿。
- [UI19.5](verify-ui195.log)：120正文路线、双视图、页脚顺序与已完成数据保留。
- [UI18.9](verify-ui189.log)：连续正文、问题、代码、答案、草稿与版本迁移。
- [Pi19.6](verify-pi196.log)：8个对照区块、来源和目录链接。
- [重复生成](build-idempotency.log)：连续构建生成相同SHA256。

## 两次独立审查

两位独立审查者都实际操作桌面/手机浏览器并查看截图，分别核对Agent路径与Go/后端/模型/SQL代表页面。修复了：菱形箭头曾按矩形裁剪导致悬空；通用提示曾将关系图误说成顺序图；SQL46节点的定点金额表述与float64示例未衔接。修后复核确认Routing的箭头、条件标签与放大字号清楚。120页自动检查不等于120篇逐句技术复审；人工深度比对为代表样本。

此外纠正SQL37平均数：80、20、120的平均值是73.33，原来写成76.67。只改正文生成源，不改155视频页或练习接口。

## 主要改动

- tools/diagrams-go-backend-v19.7.cjs、diagrams-agent-v19.7.cjs、diagrams-model-sql-v19.7.cjs：120张逐页图源。
- tools/diagrams-v19.7.cjs、agent-patterns-v19.7.cjs：完整性检查、覆盖记录、14个模式与索引。
- tools/integrate-v18.9.cjs：把图和模式纳入可重复生成链路。
- tools/mysql-chapter-v18.13.cjs：修正SQL37平均数。
- tools/verify-diagrams-v19.7.cjs：新图与交互回归。
- interactive/diagrams.js、vendor/dagre/：本地布局与SVG交互，保留许可证。
- interactive/app.js、reader-ui.css、index.html：图解位置、模式跳转、主题适配与19.7缓存版本。
- interactive/data/book.json：由源脚本生成；275ID、586对话与41练习接口保持。
- labs/ 与 interactive/labs/：本轮未改源码，既有49份镜像校验通过。

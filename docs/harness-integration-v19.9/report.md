# Harness 内容与聚合页验收（2026-11-28）

教材：http://127.0.0.1:4173/

独立聚合页：http://127.0.0.1:4173/references/agent-question-radar.html

## 本轮交付

15 类、233 个问题全部有专属回答与继续追问；原 180 题进入对应章节论道，53 个深化问题对应新增40个机制小节，落在14个既有页面。第20章同时承载压缩与记忆，因此15模块对应14页。

首页增加聚合入口。聚合页按分类展开、全文搜索、仅看深化、勾选保存；回答由已生成教材数据读取，与章节共用内容。生成教材时自动重建聚合页，重复生成两份产物字节一致。原题编号、勾选存储键保留。

论坛与短视频只作为问题线索，技术说明另附官方来源；没有把转载量或个人反馈写成效果保证。内容是机制说明和设计示意，不代表真实企业连接器已完成接入，也不表示阅读即掌握。

## 变更文件

- tools/harness-runtime-v19.9.cjs、harness-data-v19.9.cjs、harness-delivery-v19.9.cjs：机制正文与53个深化回答。
- tools/harness-runtime-answers-v19.9.cjs、harness-data-answers-v19.9.cjs、harness-delivery-answers-v19.9.cjs：180个摘要回答。
- tools/harness-integration-v19.9.cjs、integrate-v18.9.cjs：应用增量、构建共源聚合页。
- tools/render-question-radar.cjs：聚合页与Markdown审阅稿。
- interactive/index.html、interactive/app.js：入口、问题标识、对应章节深链；缓存版本19.9.0。
- interactive/data/book.json、interactive/references/agent-question-radar.html、docs/agent-question-radar-2026-11-28.md：生成产物。
- tools/verify-harness-v19.9.cjs、verify-harness-ui-v19.9.cjs：覆盖、数据契约、交互与同源验证。
- specs/harness-integration-v19.9.md：交付约定；本目录保存日志、截图和数据摘要。

未改labs源码或runner接口。41道Go题及runner三个契约文件哈希保持不变；275个ID、586句原对话逐项一致。book.version保持现有契约19.2.0。

## 两轮内容复核

第一轮发现并修复：首次HTTP重投的可信意图唯一约束；模型与规则同时变更的四格归因；人工标签争议仲裁；候选输入与评测标签隔离。第二轮复核40小节、233回答，未发现阻断项。Q089明确区分旧版initialize与2026-07-28新版逐请求元数据。两轮复核为源层内容检查；浏览器验收另由下列脚本完成。

## 真实验证输出

### verify-dialogue-v18.9.cjs（退出码 0）

```text
{
  "chapters": 55,
  "supplements": 220,
  "turns": 586,
  "longest": 60
}
```

### verify-reader-v19.2.cjs（退出码 0）

```text
PASS 12 capability groups + project; 275 IDs exactly once; 55 article chapters; 12 project task articles
```

### verify-content-v19.5.cjs（退出码 0）

```text
PASS v19.5: 275 stable IDs; 120 articles (55 main + 65 topics); 155 unchanged SQL pages; 586 preserved dialogue turns; runner contract hashes unchanged; 6 volumes / 12 capabilities + project; 4 mirrored labs / 49 files with one route table
```

### verify-all-pages-v19.cjs（退出码 0）

```text
PASS 275 routes at 390px: titles, chat bubbles, overflow, visible wording; 9 engineering chapters: sources and discussions; zero page errors
```

### verify-reader-v19.3-ui.cjs（退出码 0）

```text
PASS 5 widths x 2 themes: outline, route retention, focus, code clipboard, toast contrast, mobile menu/Escape, no overflow/page errors
```

### verify-reader-v19.4-ui.cjs（退出码 0）

```text
PASS v19.4: references deduplicated/visible, redundant flow hidden, quick jumps/hash/focus, foldable questions, filter/SQL branches/275 IDs, 140–440px editors/mirror scroll/drafts, 12 home cards, Go/JSON escaping, 4 widths x 2 themes
```

### verify-reader-ui-v18.9.cjs（退出码 0）

```text
desktop-light: continuous text, summary, question, code colors, answer, draft, overflow
small-light: continuous text, summary, question, code colors, answer, draft, overflow
mobile-dark: continuous text, summary, question, code colors, answer, draft, overflow
version update: old results backed up, old answers invalidated, code draft preserved
```

### verify-reader-v19.5-ui.cjs（退出码 0）

```text
PASS v19.5 UI: 120 narrative routes; 6-volume / capability switch, footer order and persistence; nonempty completion/responses preserved; both-view filter; SQL extension label / no stale references; runnable code retained; zero page errors
```

### verify-horizontal-v19.8.cjs（退出码 0）

```text
PASS v19.8: 134 LR diagrams / 16 Mermaid sequence views syntax + browser rendering; all275routes 390px no overflow or errors; 1440/390/320 x light/dark view switches, actor contrast, node keyboard, fit/native, modal zoom/Escape/focus; generic SQL dialogue stems removed
```

### integration.log

```text
PASS 233 unique answers / 15 groups / 53 deepened questions / 40 mechanism sections / 14 pages; 275 IDs, 586 dialogue turns and runner hashes unchanged
```

### aggregate-ui.log

```text
PASS aggregate 233 answers / 15 categories / 53-deepening filter / checkbox persistence / textbook answer equality / 5 deep links / homepage entry; 1440/390/320 no overflow or page errors
```

### go-test.log

```text
ok  	manga-go/runner	17.023s
```

### repository-validate.log

```text
PASS illustrated-book-pipeline
Checked 1 skill(s)
```

重复生成验证：book与聚合页SHA256均保持一致，见rebuild.json。

截图：aggregate-open-1440.png、aggregate-open-390.png、textbook-1440.png、textbook-390.png；另存320px聚合检查截图。

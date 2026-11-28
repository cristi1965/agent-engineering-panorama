# 19.10 阅读交互验收

预览：[教材](http://127.0.0.1:4173/#chapter-20) · [问题闪卡](http://127.0.0.1:4173/references/agent-question-radar.html)

## 改造结果

三真Tab隔离原理/动手/速查；默认原理按正文小节翻阅，全部内容保留并可连续阅读或全部展开。大纲、问题深链、复习跳题均先显示目标再聚焦，不改章节hash。桌面动手区左题右代码，切换Tab不重建编辑器，草稿与自测状态保持。首题预测复用既有判题与进度规则，不独立发放完成状态。

默认目录按6卷顺序，保留按能力切换；12能力+贯穿项目+SQL独立组共14组，275单元恰好覆盖一次，首页仍12能力入口。SQL组含15主题/155视频页。目录276px、主章章号、完成对勾、计数去边框。

机制图有上一步/下一步/自动推进与暂停；按节点编号阅读，不模拟真实分支执行。切页清计时，隐藏图和后台页面停止推进。手机隐藏fit/native控件，保留放大及滑动提示；原横向图/时序图、键盘与弹窗保持。

聚合页保留233题和原勾选，新增5题随机无重复闪卡/逐步核对/待复习模式；与教材共享review/mastered状态。手动标记不代替实际验收。顶栏细线显示本章当前阅读位置。

## 高度与截图

同一路由chapter-20，默认原理视图，900px视口高度、浅色、减少动效：

|宽度|改造前整页高度|改造后整页高度|下降|
|---|---:|---:|---:|
|1440px|16,259px|2,556px|84.3%|
|390px|21,788px|3,089px|85.8%|

1440px全275页默认视图最高3,420px（chapter-21），见all-default-heights.json。全部展开仍会较长，这是明确提供的连续浏览/打印视图。

- 1440px：[改造前](before-1440.png) / [原理Tab](after-read-1440.png) / [动手Tab](after-practice-1440.png)
- 390px：[改造前](before-390.png) / [原理Tab](after-read-390.png) / [动手Tab](after-practice-390.png)

## 内容与工程契约

未手改book.json，导航由integrate生成。正文知识与对话未重写；内容哈希核对排除本轮指定改变的navigationModule元数据，275 ID与runner三个契约文件哈希一致。41道Go练习不变。VERSION与前端资源?v=升为19.10.0，book.version仍保留既有19.2.0数据协议，避免误清作答/草稿。

## 独立复核

首轮发现打印隐藏规则优先级及手动复习计数两项，均已修复。复验确认三个Tab/13小节打印可见、打印前后details状态恢复；Q049手动复习标题与实际列表一致。1440px左题约387px/右代码约570px、间距28px，无溢出，最终无阻断项。

## 要求的命令与真实输出

### node tools/integrate-v18.9.cjs

```text
Rendered 233 questions / 59 sources / 53 additions
{
  "version": "19.2.0",
  "stats": {
    "chapters": 55,
    "supplements": 220,
    "dialogueTurns": 586,
    "codeBlocks": 82
  },
  "added": [
    "supplement-dewu-agent-gateway",
    "supplement-deepseek-plugin-effects",
    "supplement-deepseek-subagent-drain",
    "supplement-deepseek-compaction-transaction",
    "supplement-dewu-data-minimum",
    "supplement-dewu-log-evidence",
    "supplement-dewu-ai-review-gate",
    "supplement-dewu-spec-harness"
  ]
}
```

### node tools/verify-dialogue-v18.9.cjs

退出码：0

```text
{
  "chapters": 55,
  "supplements": 220,
  "turns": 586,
  "longest": 60
}
```

### node tools/verify-reader-v19.2.cjs

退出码：0

```text
PASS 12 capability groups + project + independent SQL library; 275 IDs exactly once; 55 article chapters; 12 project task articles
```

### node tools/verify-reader-v19.3-ui.cjs

退出码：0

```text
PASS 5 widths x 2 themes: outline, route retention, focus, code clipboard, toast contrast, mobile menu/Escape, no overflow/page errors
```

### node tools/verify-reader-v19.4-ui.cjs

退出码：0

```text
PASS v19.4: references deduplicated/visible, redundant flow hidden, quick jumps/hash/focus, foldable questions, filter/SQL branches/275 IDs, 140–440px editors/mirror scroll/drafts, 12 home cards, Go/JSON escaping, 4 widths x 2 themes
```

### node tools/verify-all-pages-v19.cjs

退出码：0

```text
PASS 275 routes × 3 true tabs + all-expanded (1100 states), 390px: panel isolation, complete dialogue, reference visibility, restricted wording, no overflow/page errors
```

### (cd runner && go test ./...)

```text
ok  	manga-go/runner	(cached)
```

## 新交互与额外兼容性验证

### verify-reader-v19.10-ui.cjs

退出码：0

```text
PASS 5 widths × 2 themes: true tabs, article paging/continuous mode, outline/deep-link readiness, shared review marks, prediction/self-check sync, draft retention, desktop split editor, diagram stepping/pause, mobile controls; no overflow/page errors. Body/275 IDs/runner hashes unchanged.
```

### verify-radar-v19.10.cjs

退出码：0

```text
PASS 320 light
PASS 320 dark
PASS 390 light
PASS 390 dark
PASS 1440 light
PASS 1440 dark
```

### reader1910-v195.log

```text
PASS v19.5 UI: 120 narrative routes; 6-volume / capability switch, footer order and persistence; nonempty completion/responses preserved; both-view filter; SQL extension label / no stale references; runnable code retained; zero page errors
```

### reader1910-verify-harness-ui-v19.9.log

```text
PASS aggregate 233 answers / 15 categories / 53-deepening filter / checkbox persistence / textbook answer equality / 5 deep links / homepage entry; 1440/390/320 no overflow or page errors
```

### reader1910-verify-horizontal-v19.8.log

```text
PASS v19.8: 134 LR diagrams / 16 Mermaid sequence views syntax + browser rendering; all275routes 390px no overflow or errors; 1440/390/320 x light/dark view switches, actor contrast, node keyboard, fit/native, modal zoom/Escape/focus; generic SQL dialogue stems removed
```

### reader1910-verify-reader-ui-v18.9.log

```text
desktop-light: continuous text, summary, question, code colors, answer, draft, overflow
small-light: continuous text, summary, question, code colors, answer, draft, overflow
mobile-dark: continuous text, summary, question, code colors, answer, draft, overflow
version update: old results backed up, old answers invalidated, code draft preserved
```

### reader1910-verify-reader-v19.2-ui.log

```text
PASS 12 module entrances + 275 unique routes, article order, no staged slogans, folded references, navigation order, 1440/390/320px + dark theme
```

### 仓库规则校验

```text
PASS illustrated-book-pipeline
Checked 1 skill(s)
```

闪卡最初校验把“保持当前题”错误限定为第1题，随机抽到Q002时实际正确保留在第2题；修正为验证当前题合法且总数2，保留原始失败记录tests-before-flash-position-fix.json，最终6组重跑通过。

## 文件

产品：interactive/index.html、app.js、diagrams.js、reader-ui.css、diagram-playback.css；导航源tools/navigation-v19.2.cjs；聚合源tools/render-question-radar.cjs及其HTML/Markdown生成产物；VERSION、interactive/data/book.json导航生成产物。未改runner或labs源码。

验证：新增verify-reader-v19.10-ui.cjs、verify-radar-v19.10.cjs；适配verify-all-pages-v19.cjs、verify-reader-v19.2.cjs、verify-reader-v19.3-ui.cjs、verify-reader-v19.4-ui.cjs、verify-reader-v19.5-ui.cjs、verify-reader-v19.2-ui.cjs、verify-reader-ui-v18.9.cjs、verify-horizontal-v19.8.cjs、verify-harness-ui-v19.9.cjs。旧布局断言更新为真实Tab+全部展开；未删掉原有关键功能验证。

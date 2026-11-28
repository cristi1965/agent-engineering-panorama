# v19.4 页面重构与 v19.5 内容收敛验收

本地预览：http://127.0.0.1:4173/ 。此次没有发布线上，也没有改动真实模型、生产连接器或 runner 接口。

## 内容与结构

| 项目 | 改造前 | 改造后 |
| --- | --- | --- |
| 主章正文 | 55/55；正文后又呈现旧叙事、流程、代码说明与规则 | 55/55；场景→微信对话→正文→项目→追问→验收 |
| 非 SQL 专题正文 | 0/65；旧段落模板 | 65/65；每篇场景导语、3节机制、对照表、2项行为验证 |
| 正文总覆盖 | 55 | 120（55主章＋65专题） |
| 旧 flowCard | 与正文重复展开 | 有 engineeringArticle 时不显示 |
| 旧说明性 codeCard | 步骤说明＋完整代码重复 | 移除步骤说明；仅保留可运行代码、编辑器或 harness-lab 入口 |
| 旧规则/嵌套专题 | “对照原有示例与规则”＋专题旧模板 | 移除重复规则；专题改为指向统一正文的入口 |
| 来源 | 正文中间单列来源墙＋其他旧模块重复来源 | 文末两列、按 URL 去重；Agent 工程页链接仍可见 |
| 目录 | 12能力模块＋贯穿项目 | 原视图保留；新增六卷顺序，同一275 ID、hash、进度与作答 |
| SQL 视频 | 155页 | 原数据完全不变，标示“延伸视频库”，目录按专题折叠 |

对话保持586句，每单元句数不变，最长60字（上限65）。第17–24章台词和结尾由独立源重写，直接承接各章机制。旧概念说明仅作为默认折叠的术语查询，不重复铺开。65篇专题由Go21、后端15、Agent29组成，共195节机制正文。

双视图进阶顺序：卷一Go基础23项、卷二Go后端37项、卷三Harness29项、卷四智能体工程9项、卷五模型原理7项、卷六SQL170项。合计275，无重复。完成进度不因目录视图变化而变化；使用真实验收接口生成的有效完成记录验证了切换和刷新后的保留。

## 四个 Lab

| 阶段 | 项目 | 对应范围 |
| --- | --- | --- |
| 1 最小闭环 | minimal-agent | 第17章；Model→Tool→Loop |
| 2 后端与Harness基建 | ledger-agent＋harness-lab | 第1–24章；账单服务的并发、事务幂等、权限与可撤销上下文 |
| 3 研发综合应用 | dev-agent | 十二能力模块；读取PRD、前后端代码与日志的研发排障链路 |

同一份 `tools/lab-route-v19.5.cjs` 数据生成首页、相关章节项目区及四个README路线表。49个源码文件与网页副本逐字节相同，全部经过本地HTTP读取核对。ledger-agent仍是内存实现；harness-lab是固定规则测试，dev-agent的本地文件/会话实现也不能证明生产连接器与真实模型质量。各README已明示这些边界。

## 文件清单

- 构建入口：`tools/integrate-v18.9.cjs`。
- 内容与目录：`tools/navigation-v19.2.cjs`、`tools/reader-v19.2.cjs`、`tools/dialogue-v19.5.cjs`、`tools/reader-supplements-v19.5.cjs`、`tools/reader-supplement-go-v19.5.cjs`、`tools/reader-supplement-backend-v19.5.cjs`、`tools/reader-supplement-agent-v19.5.cjs`、`tools/lab-route-v19.5.cjs`。
- 页面：`interactive/index.html`、`interactive/app.js`、`interactive/styles.css`、`interactive/reader-ui.css`；三个资源查询版本均为19.5.0。
- 生成文件：`interactive/data/book.json`，通过构建生成，未直接编辑；内容判分版本仍19.2.0，结构修订号19.5.0。
- 项目文档：`labs/{minimal-agent,ledger-agent,harness-lab,dev-agent}/README.md`；同步对应`interactive/labs/`四套源码与README。各Lab业务源码未改。
- 校验新增：`tools/verify-content-v19.5.cjs`、`tools/verify-reader-v19.4-ui.cjs`、`tools/verify-reader-v19.5-ui.cjs`、`tools/capture-reader-v19.4.cjs`。
- 校验同步：`tools/verify-dialogue-v18.9.cjs`逐句期望接入新台词源，保留总数/每单元数量/65字/文本严格相等；`tools/verify-reader-v19.2-ui.cjs`顺序断言同步为场景→对话→正文，其余检查保留。19.3、all-pages等旧校验未放宽。
- 设计与证据：`specs/reader-ui-v19.4.md`、`specs/content-structure-v19.5.md`以及本目录全部日志、基线和截图。

## 排版和色彩

1440宽实际三栏为260/740/230px；1280宽为260/702/230px，正文弹性缩窄以保证零横溢。右侧大纲支持滚动高亮与不改变章节hash的聚焦定位。小屏目录有焦点约束、Escape退出和焦点归还。正文16px/1.8，章标题32px，正文小标题22px，间隔44/16px。

| 语义 | 浅色 | 深色 |
| --- | --- | --- |
| 纸底 / 卡片 | #fafaf8 / #ffffff | #121817 / #192220 |
| 正文 / 次要字 | #1c2423 / #5a6765 | #e6ece9 / #acbdb7 |
| 边线 | #e3e7e4 | #30413a |
| 品牌、链接、选中 | #0f766e | #5eead4 |
| 场景与重要提醒 | #b44c38 | #f29b88 |
| 错误 | #b91c1c | 独立错误色，不复用链接色 |

Toast维持背景rgb(32,59,50)、文字rgb(241,250,245)。Go/SQL/JSON高亮、语言标签、复制、140–440px编辑器自适应与镜像对齐均有实际浏览器检查。styles.css保留基础组件，reader-ui.css集中读者布局与主题，删除旧连续阅读覆盖层和重复规则；只有一处reduced-motion规则。

## 同路由整页截图

以下高度来自本次改造开始时保存的页面，非此前对话中的估算。截图均为默认折叠状态、900px视窗高度。

| 页面 | 宽度 | 改前高度 | 改后高度 | 变化 | 整页截图 |
| --- | --- | --- | --- | --- | --- |
| 贯穿项目 | 1440 | 7516px | 7077px | -5.8% | [改前](ui-v19.4/before-supplement-anonymous-agent-project-1440.png) / [改后](ui-v19.4/after-supplement-anonymous-agent-project-1440.png) |
| 第24章 | 1440 | 9080px | 7982px | -12.1% | [改前](ui-v19.4/before-chapter-24-1440.png) / [改后](ui-v19.4/after-chapter-24-1440.png) |
| 首页 | 1440 | 1227px | 2356px | +92.0% | [改前](ui-v19.4/before-top-1440.png) / [改后](ui-v19.4/after-top-1440.png) |
| 贯穿项目 | 390 | 9918px | 9789px | -1.3% | [改前](ui-v19.4/before-supplement-anonymous-agent-project-390.png) / [改后](ui-v19.4/after-supplement-anonymous-agent-project-390.png) |
| 第24章 | 390 | 11487px | 10286px | -10.5% | [改前](ui-v19.4/before-chapter-24-390.png) / [改后](ui-v19.4/after-chapter-24-390.png) |
| 首页 | 390 | 1766px | 3594px | +103.5% | [改前](ui-v19.4/before-top-390.png) / [改后](ui-v19.4/after-top-390.png) |

首页因两列能力卡片、工作链路总览与三阶段Lab路线而增长，不能声称所有页面都变短。主章删除的是重复叙事，正文机制与验收内容保留。第24章当前可见来源为8项，隐藏概念查询中的兼容链接不重复出现在正文。另保存1440/390深色整页截图及[第24章前后拼图](ui-v19.4/chapter-24-before-after.png)，已人工检查桌面、手机、深色与整页阅读节奏。

## 真实检查输出

所有命令均在项目根目录执行。Node使用本机配套运行时；浏览器验证使用Playwright Chromium。每项原始输出保存在同名txt文件中。没有用截图代替接口/判分检查。

### `node tools/verify-content-v19.5.cjs` — exit 0

```text
PASS v19.5: 275 stable IDs; 120 articles (55 main + 65 topics); 155 unchanged SQL pages; 586 preserved dialogue turns; runner contract hashes unchanged; 6 volumes / 12 capabilities + project; 4 mirrored labs / 49 files with one route table
```

### `node tools/verify-dialogue-v18.9.cjs` — exit 0

```text
{
  "chapters": 55,
  "supplements": 220,
  "turns": 586,
  "longest": 60
}
```

### `node tools/verify-reader-v19.2.cjs` — exit 0

```text
PASS 12 capability groups + project; 275 IDs exactly once; 55 article chapters; 12 project task articles
```

### `node tools/verify-all-pages-v19.cjs` — exit 0

```text
PASS 275 routes at 390px: titles, chat bubbles, overflow, visible wording; 9 engineering chapters: sources and discussions; zero page errors
```

### `node tools/verify-reader-v19.3-ui.cjs` — exit 0

```text
PASS 5 widths x 2 themes: outline, route retention, focus, code clipboard, toast contrast, mobile menu/Escape, no overflow/page errors
```

### `node tools/verify-reader-v19.4-ui.cjs` — exit 0

```text
PASS v19.4: references deduplicated/visible, redundant flow hidden, quick jumps/hash/focus, foldable questions, filter/SQL branches/275 IDs, 140–440px editors/mirror scroll/drafts, 12 home cards, Go/JSON escaping, 4 widths x 2 themes
```

### `node tools/verify-reader-ui-v18.9.cjs` — exit 0

```text
desktop-light: continuous text, summary, question, code colors, answer, draft, overflow
small-light: continuous text, summary, question, code colors, answer, draft, overflow
mobile-dark: continuous text, summary, question, code colors, answer, draft, overflow
version update: old results backed up, old answers invalidated, code draft preserved
```

### `node tools/verify-reader-v19.2-ui.cjs` — exit 0

```text
PASS 12 module entrances + 275 unique routes, article order, no staged slogans, folded references, navigation order, 1440/390/320px + dark theme
```

### `node tools/verify-reader-v19.5-ui.cjs` — exit 0

```text
PASS v19.5 UI: 120 narrative routes; 6-volume / capability switch, footer order and persistence; nonempty completion/responses preserved; both-view filter; SQL extension label / no stale references; runnable code retained; zero page errors
```

### `(cd runner && go test ./...)` — exit 0

```text
ok  	manga-go/runner	(cached)
```

### `(cd labs/minimal-agent && go test ./...)` — exit 0

```text
ok  	example.com/minimal-agent	(cached)
```

### `(cd labs/ledger-agent && go test ./...)` — exit 0

```text
ok  	example.com/ledger-agent	(cached)
?   	example.com/ledger-agent/cmd/server	[no test files]
```

### `(cd labs/harness-lab && go test ./...)` — exit 0

```text
ok  	manga-go/harness-lab	(cached)
```

### `(cd labs/dev-agent && go test ./...)` — exit 0

```text
ok  	dev-agent	2.436s
```

### `python3 scripts/validate.py（父仓库）` — exit 0

```text
PASS illustrated-book-pipeline
Checked 1 skill(s)
```

### `原数据契约与HTTP源码核对` — exit 0

```text
PASS all 275 unit exercise/self-check/workshop/project-lab/runnable/verified fields equal original snapshot; 41 exercise definitions unchanged; all 49 lab source files HTTP accessible and byte-identical.
```

### `重复构建一致性` — exit 0

```text
PASS repeated build byte-identical
SHA256 1b58b75cd81fc57bc5a82dc41c7c1bb5c24d735f62925f3d9731cb7b2a0e8dd7
```

## 验证范围

已覆盖275路由、120篇统一叙事、5宽度×双主题、有效作答和完成进度、复制/聚焦/目录/无溢出、四Lab及runner。未声称覆盖真实手机硬件、真实模型服务、生产部署、生产数据和外部平台连接器。本地服务继续运行，便于直接复核。

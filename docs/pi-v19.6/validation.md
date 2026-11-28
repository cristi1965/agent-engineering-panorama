# Pi 对比交付与验证

核对日期：2026-11-27。当前官方仓库 earendil-works/pi；源码固定提交 `ede8bdca0b76dba9e0dc77376318cc3479ba8142`。详细依据见[资料核对](research.md)与[源码清单](source-manifest.json)。

## 正文入口

| 章节 | 新增比较 |
| --- | --- |
| [17](http://127.0.0.1:4173/#chapter-17) | 模型→工具→下一轮，运行中纠正与后续任务 |
| [18](http://127.0.0.1:4173/#chapter-18) | Extension、Skill、MCP、Codemode各自职责 |
| [19](http://127.0.0.1:4173/#chapter-19) | JSONL会话树、快照、检查点、普通Pi与Durable |
| [20](http://127.0.0.1:4173/#chapter-20) | 原历史、活动分支、摘要边界、并发压缩与权限撤销 |
| [21](http://127.0.0.1:4173/#chapter-21) | 项目可信、进程权限、工具隔离、企业授权 |
| [24](http://127.0.0.1:4173/#chapter-24) | 供应商适配、SDK、RPC与Go工作台接入 |
| [31](http://127.0.0.1:4173/#chapter-31) | MoE等模型路线与Harness的分层选型 |
| [贯穿项目](http://127.0.0.1:4173/#supplement-anonymous-agent-project) | Pi与现有Go示例的能力边界及采用验证顺序 |

每页在原正文内新增一个机制比较小节，含3段原创解释、比较表和行为验证；两页增加标注为本书建议的Go/JSON示意。原文入口进入文末来源区，新增小节进入本页目录，不创建重复模板或平行内容墙。

## 修改文件

- `tools/pi-comparison-v19.6.cjs`：独立比较源与官方引用；`tools/integrate-v18.9.cjs`：接入生成步骤。
- `interactive/data/book.json`：构建生成，未直接手改；原ID、内容判分版本与数据契约不变，比较元数据独立保存日期和范围。
- `tools/verify-pi-v19.6.cjs`：新增8页比较、表格、来源、大纲、hash、对话数量和1440/390宽度检查。
- `specs/pi-comparison-v19.6.md`、本目录研究、验证、日志和截图。

未改现有UI、练习、Lab业务源码或runner。未安装Pi或调用真实模型；本次交付不包含跑分、生产采用或新Pi集成实现。代码源审查确认了父链、摘要保留边界与两种队列；没有把完整产品行为或企业治理当作已跑通。

## 独立文字审查

审查通过，无必须修正项：普通Pi与Durable已分开；活动分支和摘要边界准确；未承诺随时中断副作用；MCP/扩展安全界限准确；Go示例与建议未混称已实现。

## 真实输出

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

### `node tools/verify-pi-v19.6.cjs` — exit 0

```text
PASS Pi v19.6: 8 integrated comparison sections / tables / behavioral checks; visible official sources and outline links; 1440/390px no overflow; unchanged dialogue counts; chapter hash retained; zero page errors
```

### `cd runner && go test ./...` — exit 0

```text
ok  	manga-go/runner	(cached)
```

### `父仓库 python3 scripts/validate.py` — exit 0

```text
PASS illustrated-book-pipeline
Checked 1 skill(s)
```

### `重复构建一致性` — exit 0

```text
PASS repeated build byte-identical
SHA256 53b4b0a7a274176a18f0b69eed4bb0c5f62868afa62830c945ecb5ebc0c0fb39
```

[桌面截图](chapter-31-pi-1440.png) · [手机截图](chapter-31-pi-390.png)。未验证真实手机硬件、真实Pi运行、模型性能或生产接入。

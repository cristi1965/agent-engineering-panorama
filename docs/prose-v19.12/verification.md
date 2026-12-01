# 全书文字与短句排版 · 19.12.0

覆盖清单为275个单元，实际修改176个单元、2046个精确字符串，其中1623处采用换行要点。改写与仅分句分开处理：自然清楚的句子保留；对长段保留原句及因果连接词，按完整句子分点。分组初审报告保留了当时统计，最终统计以coverage.json为准。

标题直接说问题；正文写清谁做什么、为什么和失败时怎么办。第17章把需求文档、网页代码、移动端代码、部署日志分别列出；删去“可停止的任务”“如何留证”等抽象说法。未以降低技术细节换取短句。

## 两轮独立复查

第一轮跨组复查修正：撤权标题错配；行数“不等于1”表述；已发出请求的撤回限制；完成条件替代未解释谓词；备用模型沿用业务操作号；main/测试/模糊/基准入口说明；KV缓存计算对象；LEFT JOIN与COUNT的NULL行为；激活参数解释；状态空间结构的状态说明。

第二轮新上下文抽查：发现并修正HAVING过滤条件与无订单顾客显示的错配；补Hkv、Dk、Dv、dc、dRoPE含义。未发现本次分点导致的可确认技术条件丢失。审稿是指定章节/专题抽查，不代表每个事实都重新核查了外部来源。

## 数据与呈现

- 所有改写保存unitId、字段路径、原句与新句；构建时逐项匹配，源文变化会失败。
- 重新执行tools/integrate-v18.9.cjs生成book.json，没有手工改正文JSON。
- 275个ID、586句对话及长度限制保持；41道Go练习的exercises/rubrics/reference文件SHA256均不变。
- 代码、SQL、选择题答案及提交值与修改前比较通过。少数旧选项只改displayOptions，提交值不变。
- 要点通过textContent安全生成，不解释任意HTML；代码/编辑框/SQL不处理，重复调用不重复嵌套。
- 章节问答、聚合总览和闪卡使用同步后的答案；图解点选时也能显示短要点。

## 真实输出

`node tools/verify-prose-v19.12.cjs`

```text
PASS prose: 275 inventoried units, 2046 exact edits, 1623 short-point passages; 586 dialogue turns; idempotent application; IDs/code/SQL/quiz contracts preserved when baseline supplied; 7 representative chapters × desktop/mobile, aggregate/flash answers, safe list rendering, no overflow/pageerror.
```

`node tools/verify-dialogue-v18.9.cjs`

```text
{
  "chapters": 55,
  "supplements": 220,
  "turns": 586,
  "longest": 60
}
```

`node tools/verify-reader-v19.2.cjs`

```text
PASS 12 capability groups + project + independent SQL library; 275 IDs exactly once; 55 article chapters; 12 project task articles
```

`node tools/verify-all-pages-v19.cjs`

```text
PASS 275 routes × 3 true tabs + all-expanded (1100 states), 390px: panel isolation, complete dialogue, reference visibility, restricted wording, no overflow/page errors
```

`node tools/verify-reader-v19.3-ui.cjs`

```text
PASS 5 widths x 2 themes: outline, route retention, focus, code clipboard, toast contrast, mobile menu/Escape, no overflow/page errors
```

`node tools/verify-knowledge-search-v19.10.cjs`

```text
PASS knowledge search: case/fullwidth/multi-keyword, metadata exclusion, sidebar and global LangChain snippets, precise article/question tab+focus, empty/clear/no-result, HTML escaping; 1440/390px no overflow/page errors
```

`node tools/verify-radar-v19.10.cjs`

```text
PASS 320 light
PASS 320 dark
PASS 390 light
PASS 390 dark
PASS 1440 light
PASS 1440 dark
```

`node tools/verify-continuous-reading-v19.10.cjs`

```text
PASS continuous articles: 1440/390/320; all sections visible by default and after outline/search/tab navigation; no section pager; route/focus preserved; no overflow/page errors
```

`node tools/verify-motion-v19.11.cjs`

```text
PASS motion: single-edge movement, pause cleanup, modal/background isolation, offscreen stop, branch stop/choice, restart, reduced motion, cycle cap, relationship semantics; 3 widths × 2 themes, zero overflow/pageerror.
```

verify-prose运行时提供PROSE_BASELINE，比较修改前后的ID、代码、SQL、选项与答案。

截图：chapter17-1440.png、chapter17-390.png。

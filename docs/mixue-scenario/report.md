# 蜜雪冰城门店案例：全书检查

版本19.10.1。全书275页扫描，247页含门店案例说明，MySQL全部170页（15主题+155延伸页）补统一门店背景。

- 通用账单叙事改为订单，对话、场景、图解、正文、问题与答案共同转换。
- SQL商品为柠檬水、奶茶，Ana/Bo/Cy是演示会员，CA/NY是演示区域；金额是虚构团购数值，JSON颜色字段是包装颜色。没有引用官方菜单价格或内部经营规则。
- 模型计费段落仍使用供应商账单，避免误换成门店订单。
- 既有Bill/ledger接口、类型、分类枚举保留兼容，门店背景说明提供对应解释；没有为了换场景改测试业务逻辑。
- 独立研发Agent读取PRD/源码/生产日志的目标保持；没有重新变成答题产品。
- 案例转换落在tools/mixue-scenario.cjs并纳入integrate，未手改book.json；聚合页同源答案，生成多次字节一致。
- Lab运行说明、最小Agent的演示请求及网页源码副本同步。保留41道Go练习与runner三个契约文件SHA256。

## 检查范围与证据

全书扫描：旧笔记本/水杯/通用账单残留为零；自测选项与答案相符，275 ID不变，586句对话最长60字符。独立审查发现供应商计费误替换和两页背景遗漏，修复后复验无阻断项。

示例更换完成不等于真实蜜雪冰城系统已接入。品牌场景与数据都是虚构例子。

## 真实验证输出

### scenario.log

```text
PASS full-book scenario audit: 275 stable IDs, 247 store-context pages, 170 SQL pages, consistent quiz answers, preserved provider billing semantics, no old non-drink products; 41 Go exercise contracts unchanged
```

### dialogue.log

```text
{
  "chapters": 55,
  "supplements": 220,
  "turns": 586,
  "longest": 60
}
```

### final-all-pages.log

```text
PASS 275 routes × 3 true tabs + all-expanded (1100 states), 390px: panel isolation, complete dialogue, reference visibility, restricted wording, no overflow/page errors
```

### sql-ui.log

```text
PASS Mixue scenario notes / no obsolete products / 3 mobile representative pages / 15 SQL answer API validations
```

### go-test.log

```text
ok  	manga-go/runner	(cached)
```

### repository-validate.log

```text
PASS illustrated-book-pipeline
Checked 1 skill(s)
```

### verify-dialogue-v18.9.cjs

退出码 0

```text
{
  "chapters": 55,
  "supplements": 220,
  "turns": 586,
  "longest": 60
}
```

### verify-reader-v19.2.cjs

退出码 0

```text
PASS 12 capability groups + project + independent SQL library; 275 IDs exactly once; 55 article chapters; 12 project task articles
```

### verify-all-pages-v19.cjs

退出码 0

```text
PASS 275 routes × 3 true tabs + all-expanded (1100 states), 390px: panel isolation, complete dialogue, reference visibility, restricted wording, no overflow/page errors
```

### verify-radar-v19.10.cjs

退出码 0

```text
PASS 320 light
PASS 320 dark
PASS 390 light
PASS 390 dark
PASS 1440 light
PASS 1440 dark
```

### verify-horizontal-v19.8.cjs

退出码 0

```text
PASS v19.8: 134 LR diagrams / 16 Mermaid sequence views syntax + browser rendering; all275routes 390px no overflow or errors; 1440/390/320 x light/dark view switches, actor contrast, node keyboard, fit/native, modal zoom/Escape/focus; generic SQL dialogue stems removed
```

最小Agent实验：go test ./... → ok example.com/minimal-agent 0.439s。

截图：chapter-1-390.png、chapter-32-390.png、chapter-44-390.png。

变更源：tools/mixue-scenario.cjs、integrate-v18.9.cjs、render-question-radar.cjs、lab-route-v19.5.cjs；interactive/app.js、index.html、reader-ui.css；labs/minimal-agent/main.go及4份Lab README同步；VERSION19.10.1。验证新增verify-mixue-scenario.cjs、verify-mixue-ui.cjs，对话校验按同一案例转换器核对源台词。

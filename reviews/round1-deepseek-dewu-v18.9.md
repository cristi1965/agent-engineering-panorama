# v18.9 DeepSeek / 得物实战课独立审阅（Round 1）

审阅日期：2026-11-12  
审阅角色：Go / Harness 领域审阅、小白教学编辑、互动课程体验  
审阅对象：17.A、18.B、19.C、20.C、21.C、22.E、22.F、23.B  

## 结论

```yaml
status: complete
blockers_open: 0
blocker_ids: []
open_critical: 0
open_major: 0
open_minor: 0
resolved_total: 7
```

Round 1 的 7 项 finding 均已关闭。20.C 现在区分正常 end、带错误的 end 和 orphan start；22.E/22.F 的旧恶意实现已在真实 `/api/run` 被拒绝且拿不到 runProof；17.A/19.C 的空白、负值和重复 ID 边界也已进入固定测试。离线总校验确认 8/8 starter 失败、8/8 reference 通过、5/5 对抗实现被拒绝。

审阅期间共享工作区的移动侧栏代码发生了并发更新。初始版本中确实复现了用户截图里的空白窄侧栏、焦点逃逸和 320px 顶栏挤压；当前服务重新加载后，三项均已通过 320/350/390px 复验。它们作为 `resolved_in_review` 记录，不计入当前 open 数量。

## Findings

### R1-001 — 20.C 把“摘要失败”和“关闭标记写入失败”混成同一种未闭合事务

- **issue id**：R1-001
- **severity**：major
- **status**：resolved
- **claim**：课程和固定测试要求 `failAt="summary"` 时 `Started=true, Ended=false`，但锁定的 DeepSeek 源码会在摘要等后续阶段失败时尝试追加带错误的 `compaction/end`；只有写 end 本身失败时才留下 unmatched start。现有讲法歪曲了三项锁定契约之一。
- **location**：`source/v18.9-lessons.json:445-475,541-568`；`runner/exercises.json:166-168`；`runner/reference-solutions-v18.9.json:14-16`；锁定源码 [`region.ts:136-142`](https://github.com/deepseek-ai/deepseek-harness/blob/47f943859bef60e4160492346772ded9b24f765a/packages/compaction/compaction-basic/src/region.ts#L136-L142) 与 [`region.ts:200-228`](https://github.com/deepseek-ai/deepseek-harness/blob/47f943859bef60e4160492346772ded9b24f765a/packages/compaction/compaction-basic/src/region.ts#L200-L228)。
- **evidence**：课文写“中途崩溃必须留下可检测的未闭合 start”，提示明确写“failAt 非空不设 Ended”；reference 也对任意非空 `failAt` 直接返回未闭合状态。锁定源码的 catch 则会追加 error end，并说明每个后续失败都会恰好尝试一次 end；未闭合只代表 close 也失败。工具对完整、提交前复核和原数据不原地破坏等其余机制与源码方向一致。
- **required fix**：已落实。`CompactResult` 新增 `EndError`；`failAt="summary"` 返回 `Ended=true, Incomplete=true, EndError!=""`，`failAt="end"` 才返回 `Ended=false`。ELI5、对话、自测、提示、starter、reference 和固定测试已同步。
- **verification**：逐句复核锁定源码 `region.ts:136-142,200-228`：每个后续失败恰好尝试一次 end，只有 close 失败留下 unmatched start，当前课文与之相符。离线对抗实现 `treats-summary-failure-as-orphan` 被拒；同一实现提交到真实 `/api/run` 返回 422、`ok=false`、无 runProof，失败信息为 `missing error end`；reference 通过。

### R1-002 — 22.E 可忽略查询错误与 trace 过滤，仍取得服务端完成凭证

- **issue id**：R1-002
- **severity**：major
- **status**：resolved
- **claim**：课程验收要求“循环、错误、空 trace、超页均 Incomplete；只保留目标 trace”，固定测试却只覆盖正常两页、cursor 循环和页数上限。因此一个吞掉 `QueryPage` 错误、收进其他 trace、接受空 trace 的实现也能通过并完成本课。
- **location**：`source/v18.9-lessons.json:729-758,824-853`；`runner/exercises.json:174-176`；`runner/reference-solutions-v18.9.json:22-24`；服务端凭证门禁 `runner/main.go:292-330,503-562`。
- **evidence**：用真实 `/api/run` 提交一个故意错误的实现：`p, _ := src.QueryPage(...)`、不检查空 `traceID`、直接 append 全部 `p.Records`，但保留循环和页数上限处理。接口返回 HTTP 200、固定测试 PASS 和有效 `runProof`；随后以正确两道自测调用 `/api/check`，HTTP 200 并签发 `completionProof`。这不是仅能点亮前端按钮，而是服务端认可的完成凭证。
- **required fix**：已落实。固定测试新增混入 `t2`、后续 cursor 查询报错、空/空白 trace、`maxPages` 为 0/负数，并检查错误路径 Reason 和目标 trace 过滤；reference 使用 `strings.TrimSpace` 校验 trace。
- **verification**：原恶意实现 `swallows-query-errors-and-mixes-traces` 提交到真实 `/api/run` 返回 HTTP 422、`ok=false`、无 artifact digest、无 runProof；首个失败明确指出 `t2` foreign trace 泄漏。相同 API 上 reference 返回 HTTP 200、PASS，并正常获得 artifact digest/runProof。离线对抗校验同样拒绝该实现。

### R1-003 — 22.F 的 Evidence 门禁只写在课文和 reference，没有进入固定测试

- **issue id**：R1-003
- **severity**：major
- **status**：resolved
- **claim**：本课核心机制是“候选有唯一 ID、类别和证据，人工确认后才通过”，但固定测试没有任何空 Evidence 用例；完全忽略 Evidence 的实现可获得真实完成凭证。
- **location**：`source/v18.9-lessons.json:868-897,937-986`；`runner/exercises.json:178-180`；`runner/reference-solutions-v18.9.json:26-28`；服务端凭证门禁 `runner/main.go:292-330,503-562`。
- **evidence**：用真实 `/api/run` 提交一个只检查 `HumanConfirmed`、ID 去重和类别覆盖、完全不读取 `Candidate.Evidence` 的实现。接口仍返回 HTTP 200、PASS 和 `runProof`；正确提交两道自测后，`/api/check` 返回 HTTP 200 并签发 `completionProof`。当前测试只覆盖 good、未人工确认、缺类别、重复 ID。
- **required fix**：已落实。固定测试覆盖空白 Evidence、空白 ID 和空白 Kind，且断言无证据候选不能贡献 coverage；reference 对 ID/Kind/Evidence 都使用 `strings.TrimSpace`。
- **verification**：原恶意实现 `ignores-candidate-evidence` 提交到真实 `/api/run` 返回 HTTP 422、`ok=false`、无 artifact digest、无 runProof，失败信息为 `blank evidence auto-approved`；reference 返回 HTTP 200、PASS 并获得 runProof。离线对抗校验同样拒绝该实现。

### R1-004 — 桌面折叠态曾污染移动抽屉，320/350/390px 只显示空白窄栏

- **issue id**：R1-004
- **severity**：major
- **status**：resolved_in_review
- **claim**：初始版本可从桌面“收起目录”后缩窄窗口复现：移动抽屉继承 `collapsed`，宽度仅 72px 且 `.chapter-nav` 不显示，主内容被 overlay 遮住，目录不可达。这与用户提供的约 350px 截图一致。
- **location**：当前修复位于 `interactive/styles.css:39-43,143` 与 `interactive/app.js:572-637,743-748`。
- **evidence**：初次真实浏览器复现时，320/350/390px 均为 `sidebar collapsed open`、宽 72px、`chapter-nav display:none`。并发修复后 CSS 在移动 media query 同时覆盖 `.sidebar` 与 `.sidebar.collapsed`，显式恢复 nav；模式切换调用 `closeSidebar()` 清理 collapsed 类。
- **required fix**：已落实。保留移动规则对 `.collapsed` 的覆盖和 `matchMedia('max-width: 900px')` 切换清理，避免以后只修视觉宽度而遗漏可访问状态。
- **verification**：当前服务从 1440px 折叠态依次缩到 320/350/390px 再打开抽屉，实测宽度为 276/306/320px，`chapter-nav display:block`，主内容在关闭抽屉后可达；350px 截图中目录完整可读。

### R1-005 — 移动抽屉曾不接管焦点，背景仍可键盘访问

- **issue id**：R1-005
- **severity**：major
- **status**：resolved_in_review
- **claim**：初始版本打开移动抽屉后焦点停在顶栏菜单按钮，下一次 Tab 跳到抽屉外的搜索按钮，缺少完整焦点圈定；这会让视觉上被遮罩的背景仍进入键盘操作序列。
- **location**：当前修复位于 `interactive/app.js:611-647,743-756`；抽屉结构 `interactive/index.html:15,23-30`。
- **evidence**：初次 390px 实测打开后 `activeElement=#menuToggle`，一次 Tab 到 `#searchToggle`。当前实现改为聚焦 active/first nav item，并在 document keydown 中圈定首尾焦点；Esc/overlay 都关闭并回焦菜单按钮。
- **required fix**：已落实。保留“打开聚焦可见目录项、Tab/Shift+Tab 首尾循环、Esc/overlay 关闭并回焦、关闭时 `inert`/`aria-hidden`”的完整组合。
- **verification**：当前 320/350/390px 打开后焦点均在 active nav；逐项 Tab 留在侧栏；从最后一项 Tab 回到关闭按钮，从关闭按钮 Shift+Tab 回最后一项；Esc 后 `open=false`、`inert=true`、`aria-hidden=true`、焦点回到 `#menuToggle`。

### R1-006 — 320px 顶栏曾有挤压和 1px 横向溢出

- **issue id**：R1-006
- **severity**：minor
- **status**：resolved_in_review
- **claim**：初始 320px 实测品牌文字与菜单区相互挤压，document 比 viewport 宽 1px；350/390px 未复现。
- **location**：当前修复位于 `interactive/styles.css:161-162`。
- **evidence**：并发修复在 `max-width:420px` 隐藏品牌文字并收紧 padding/gap。当前 320/350/390px 的 `documentElement.scrollWidth - clientWidth` 均为 0，顶栏宽度分别等于 viewport，按钮没有遮挡。
- **required fix**：已落实；保留 320px 回归用例，避免恢复品牌文字后再次和四个 44px 控件争抢宽度。
- **verification**：320px 关闭和打开抽屉各截图一次，并断言顶栏/文档 `scrollWidth <= clientWidth`、每个按钮可见且点击目标至少 44px。

### R1-007 — 17.A 与 19.C 的 reference 处理了课文边界，固定测试却没有锁住

- **issue id**：R1-007
- **severity**：minor
- **status**：resolved
- **claim**：17.A 明确提示空 Goal 和负 token 应拒绝，19.C 的 code guide 要“验证 ID”；两份 reference 确实处理这些边界，但固定测试分别未覆盖空 Goal/负 token、空 ID/重复 ID。学习者可提交比参考实现更弱的代码通过。
- **location**：`source/v18.9-lessons.json:114-143,402-431`；`runner/exercises.json:154-164`；`runner/reference-solutions-v18.9.json:2-12`。
- **evidence**：17.A 测试只有 model、agent、未知工具和超预算；19.C 测试只有正常树、缺父和环。reference 额外拒绝 `Goal==""`、负 token、空 ID 和重复 ID，证明这不是无关的隐藏实现细节，而是已定义边界未进入验收。
- **required fix**：已落实。17.A 固定测试新增空 Goal、空白 Goal 和负 token；19.C 新增空 ID 和重复 ID。
- **verification**：离线和真实 `/api/run` 均拒绝 `ignores-empty-goal-and-negative-token` 与 `ignores-empty-and-duplicate-id`：两次 live 响应均为 HTTP 422、无 runProof，分别命中 `invalid request accepted` 和 `empty id accepted`。对应 reference 通过，8 课 starter-fail/reference-pass 总校验保持通过。

## 已核对且通过的部分

- 8 个新增单元均落在指定章节，标题在 UI 中明确显示为“实战课”，没有用户可见“补页”；“专题课”只用于非必修 supplement。
- 8 课均按“用途 → 类比 → 真实机制 → 适用时机”渲染；类比总体没有替代技术边界。20.C 已把初审发现的语义错误修正为正常 end、error end、orphan start 三种可区分状态。
- DeepSeek 来源锁定到 commit `47f943859bef60e4160492346772ded9b24f765a`，课程边界明确写“只复刻可测试契约，不声明完整移植”。18.B 的可逆 effect/逆序 dispose 和 19.C 的 ownership/child-first drain 与锁定源码一致。
- 8 课的得物 `sourceRefs` 合集恰好覆盖清单中的 16 篇文章；16 个链接均返回 HTTP 200，浏览器抽查 219 能进入正确全文。课程没有把文章中的效率、成本、覆盖率数字改写成独立验证事实。
- `node tools/verify-v18.9.cjs` 通过：8 个 starter 全部失败，8 个 reference 全部通过，5 个针对 R1-001/R1-002/R1-003/R1-007 的对抗实现全部失败；`go test ./...`（runner）通过。
- 服务端 runProof 绑定 unit/digest、30 分钟过期，completionProof 由服务端签名；空 token、错 unit、错 digest 不能直接伪造完成。R1-002/R1-003 的初始根因是固定测试语义太弱，目前新测试已让旧弱实现无法取得 runProof。
- 真实完成链路抽查 17.A：starter 返回 422；未答题/未过代码时 UI 阻止完成；reference + 两题正确后服务器签发完成凭证。刷新后观察到重新请求 book、`/api/run` 和 `/api/check`，完成状态只有重验成功才保留；对应实现见 `interactive/app.js:415-488`。
- 桌面 1440px 与手机 390px 内容区无文档级横向溢出，20.C 三阶段可读，外链可点击；当前 320/350/390px 移动侧栏回归也已通过。

## 验证记录

| 层级 | 验证 | 结果 |
| --- | --- | --- |
| 数据 | `book.json`、8 课源数据、DeepSeek/得物清单交叉核对 | 8 课位置/标签正确；16 篇精确覆盖 |
| 练习 | `node tools/verify-v18.9.cjs` | PASS；starter 8/8 fail，reference 8/8 pass，adversarial 5/5 rejected |
| 生成链 | source lesson/exercise 对比 book/runner/reference | 8/8 课 lesson、starter、fixed test、reference 完全同步 |
| Runner | `go test ./...` | PASS（cached） |
| 服务端 | 真实 `/api/run` 重放 5 个对抗实现 | 5/5 HTTP 422、`ok=false`、无 runProof；22.E/22.F reference 均 HTTP 200 |
| 浏览器桌面 | Chromium 1440×900 | 8 课抽查、完成/刷新、外链、内容溢出通过 |
| 浏览器手机 | Chromium 390×844 | 课程内容与当前抽屉交互通过 |
| 窄屏回归 | Chromium 320/350/390×844 | 折叠态清理、内容可达、焦点首尾/ESC、无横向溢出通过；browser evidence `checkedAt=2026-11-12T03:51:39.219Z` |
| 原文可达性 | 16 个得物链接 curl + 219 浏览器全文 | 16/16 HTTP 200；抽查正文匹配 |


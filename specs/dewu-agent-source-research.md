# 得物技术 Agent 实践一手来源调研

调研日期：2026-11-12

## 来源边界与筛选方法

- 正文结论只使用得物技术官网 `https://tech.dewu.com/` 的官方文章页。本轮没有用聚合转载、媒体转述或搜索摘要支撑事实。
- 搜索只用于发现候选。入选文章必须满足：官方 URL 可访问、HTTP 200、页面含完整 `articleCont` 正文、标题和发布日期均可从官方 HTML 读取。
- 对每篇入选文章，先读取完整正文，再提取可教学的工程机制；截图中无法从正文确认的细节不作结论。
- 文章中的效率、覆盖率、代码量等数字均是得物文章自报案例数据，本轮未取得原始会话、代码仓或测量脚本，不能升级为独立验证结论。
- 书内去重依据不凭标题猜测：`specs/agent-workbench-v18.8.md:21-30,43-55` 已规划可撤销上下文与能力真值实验；`labs/harness-lab/harness.go:89-157` 已实现 preflight、审批、执行、Unknown 与 receipt settle；`interactive/data/book.json:7809,8007-8011,8349-8353,9709` 已覆盖 Workflow/Agent 选择、Agent/Tool/Harness 分工、MCP 非授权、稳定 CallID、fence 与预算。
- DeepSeek Harness 去重锁定官方仓库提交 `47f943859bef60e4160492346772ded9b24f765a`：已实现上下文压缩事务（保留近期尾部、不拆 tool-call/result 对、失败留可检测的未闭合 start），以及独立子 Agent session、精确所有权与 child-first drain。[压缩源码](https://github.com/deepseek-ai/deepseek-harness/blob/47f943859bef60e4160492346772ded9b24f765a/packages/compaction/compaction-basic/src/region.ts#L90-L165) [子 Agent 源码](https://github.com/deepseek-ai/deepseek-harness/blob/47f943859bef60e4160492346772ded9b24f765a/packages/subagent/subagent/src/continuation.ts#L507-L528)

### 官方全文核验账

| ID | 官方标题 | 官方发布日期 | 核验结果 |
| --- | --- | --- | --- |
| 212 | AI编程能力边界探索：基于 Claude Code 的 Spec Coding 项目实战 | 2026-05-21 14:00:46 | HTTP 200；已读取完整正文 |
| 219 | 日志诊断 Skill：用 AI + MCP 一键解决BUG | 2026-07-08 17:51:54 | HTTP 200；已读取完整正文 |
| 217 | Claude在得物App数仓的深度集成与效能演进 | 2026-06-22 18:00:11 | HTTP 200；已读取完整正文 |
| 202 | AI编程实践：从Claude Code实践到团队协作的优化思考 | 2026-02-27 11:52:57 | HTTP 200；已读取完整正文 |
| 216 | Claude Code + OpenSpec 正在加速 AICoding 落地：从模型博弈到工程化的范式转移 | 2026-06-15 14:31:24 | HTTP 200；已读取完整正文 |
| 213 | 从IDE到Terminal：适合后端宝宝体质的Claude Code工作流 | 2026-05-27 16:09:16 | HTTP 200；已读取完整正文 |

## 入选文章与课程转化

### 1. AI编程能力边界探索：基于 Claude Code 的 Spec Coding 项目实战

- 发布日期：2026-05-21 14:00:46
- 官方全文：https://tech.dewu.com/article?id=212

#### 正文可教机制

- 变更在编码前经过 `proposal -> design -> specs -> tasks`；proposal 先明确 Why，tasks 把跨文件任务拆组，完整变更链可回溯。[官方全文](https://tech.dewu.com/article?id=212)
- 团队规范不是一份大而全的规则，而是三层输入：约束层说明禁止项和强制项，示范层提供标准代码，视觉层提供可直接检查的页面参考。[官方全文](https://tech.dewu.com/article?id=212)
- 重构任务应先写清“改什么、不能改什么、按什么顺序改”，并让每个任务带输入与验收标准；文章案例把重构拆为检索、迁移、更新引用、类型检查和冒烟验证。[官方全文](https://tech.dewu.com/article?id=212)
- 文章将失败分成规范真空、信息孤岛、目标模糊三类；对应手段分别是补规则/示范、暴露真实环境信息、在 proposal 先澄清 Why。[官方全文](https://tech.dewu.com/article?id=212)
- 文中按任务颗粒度选择交互方式：小改直接对话，标准化中等任务用 Rules/Skills，复杂功能或重构使用完整 Spec 工作流。[官方全文](https://tech.dewu.com/article?id=212)

#### 可落成的 Go 练习

新增一个不执行工具的 `ValidateChange(ChangeSpec) []Violation` seam：

```go
type ChangeSpec struct {
    Why, Scope string
    NonGoals   []string
    Tasks      []TaskSpec
}

type TaskSpec struct {
    Name, Input, Acceptance, VerifyCommand string
}
```

固定测试检查：缺 Why、缺 NonGoals、任务没有验收标准、重构没有验证命令时失败；完整规格通过。练习只训练“编码前的规格门”，不复制 OpenSpec 工具，也不让模型直接执行 shell。

#### 与现有内容的重复判断

- 与 Agent Workbench 的可撤销上下文不重复：后者聚焦 `Scope`、来源 DAG、epoch 和投递前复核（`specs/agent-workbench-v18.8.md:21-25`），本文增量是“变更工件与编码前门禁”。
- 与 Harness 的 output schema、审批、Unknown 对账有部分重复：现有课程已在执行阶段做确定性门禁；新练习只能放在执行前，不能重讲审批、幂等、receipt、fence 或能力真值。
- 与 DeepSeek Harness 不直接重复：其压缩事务和子 Agent 生命周期都处理运行时契约，不是编码前的规格完整性检查。[官方源码](https://github.com/deepseek-ai/deepseek-harness/blob/47f943859bef60e4160492346772ded9b24f765a/packages/compaction/compaction-basic/src/region.ts#L136-L165)
- 文章的 MCP 直连文档、任务分解和质量前移与课程方向相容，但案例效率数字不能写成课程验收结果。

#### 推荐

**P0 合入。** 这是最直接、证据最完整的 Spec Coding 实战，可新增一个很窄的“规格完整性 gate”练习。不要照搬文章中的前端目录或工具品牌，也不要新增第三套 Agent 项目。

### 2. 日志诊断 Skill：用 AI + MCP 一键解决BUG

- 发布日期：2026-07-08 17:51:54
- 官方全文：https://tech.dewu.com/article?id=219

#### 正文可教机制

- Skill 固化诊断 SOP，MCP 提供动态日志；只有 Skill 没有实时数据，或只有 MCP 没有流程约束，都不能形成完整诊断闭环。[官方全文](https://tech.dewu.com/article?id=219)
- 工作流由 traceId/告警进入，计算时间范围，分页读取日志，关联上下游与代码，生成证据报告，最后恢复原工作分支。[官方全文](https://tech.dewu.com/article?id=219)
- 完整性是显式约束：日志必须分页取完，文章规定最多 20 页，并明确禁止只看第一页就下结论。[官方全文](https://tech.dewu.com/article?id=219)
- 根因不是凭单条 ERROR 猜测，而是把请求参数、调用链节点、实际 SQL 和相邻字段的实现做横向对照。[官方全文](https://tech.dewu.com/article?id=219)
- 固定步骤、明确数据源、可预测输出的工作更适合封装为 Skill；代码审查、性能报告和告警巡检被列为同类候选。[官方全文](https://tech.dewu.com/article?id=219)

#### 可落成的 Go 练习

用内存 fixture 实现只读的 `CollectTraceEvidence`：

```go
type LogSource interface {
    QueryPage(traceID string, cursor string) (Page, error)
}

func CollectTraceEvidence(src LogSource, traceID string, maxPages int) EvidenceReport
```

固定测试检查：多页恰好一次收齐；循环 cursor 被拒；超过页数上限返回 `Incomplete` 而不是假根因；跨服务记录按 traceId 关联；报告只引用实际读到的日志证据。fixture 中使用脱敏日志，Tool 只读，不连接真实日志平台。

#### 与现有内容的重复判断

- 与 Harness 的 Tool 白名单、预算和审计有部分重复，但现有内容主要证明“能否调用、是否越权、是否结算”；本文新增的是“证据分页是否完整、结论能否回指日志”的诊断契约。
- 与 Agent Workbench 的来源依赖有邻接关系：日志页可作为来源记录，但本练习不需要再实现撤销闭包或 epoch。
- 与 DeepSeek Harness 的上下文压缩只有“不能丢失证据边界”的邻接关系：Harness 保护对话 surface 与 tool pair，本练习保护日志分页的完整性，不应复制压缩事务。[官方源码](https://github.com/deepseek-ai/deepseek-harness/blob/47f943859bef60e4160492346772ded9b24f765a/packages/compaction/compaction-basic/src/region.ts#L90-L142)
- `git status`、分支恢复和工作区隔离已有 Coding Harness 学习线，不能在这里再开一套分支切换实验。

#### 推荐

**P0 合入，但必须做安全改写。** 只保留“Skill SOP + 只读 MCP fixture + 完整性标记 + 证据报告”。不落文章里的真实环境地址、密钥申请/刷新流程或生产日志访问；练习不能切换用户真实分支。

### 3. Claude在得物App数仓的深度集成与效能演进

- 发布日期：2026-06-22 18:00:11
- 官方全文：https://tech.dewu.com/article?id=217

#### 正文可教机制

- 人类负责数据确权、权限审批、合规定责和业务口径最终确认；AI 只辅助已经确权后的 DDL、任务模板和质量规则生成，并由人复核后上线。[官方全文](https://tech.dewu.com/article?id=217)
- “认知运行时”负责需求理解、语义映射和策略生成，只接触授权元数据/AST；“执行运行时”由确定性计算引擎负责物理数据扫描与执行。[官方全文](https://tech.dewu.com/article?id=217)
- 标准化 I/O 把模板、CSV、JSON 或 API 作为受控输入，把 Markdown、DDL 或报告 schema 作为强约束输出，以压缩自由生成空间。[官方全文](https://tech.dewu.com/article?id=217)
- 周报案例把确定性数值计算留给代码，只把已经预渲染且无需再计算的结构化文本交给 LLM 做叙事，从系统结构上限制计算幻觉。[官方全文](https://tech.dewu.com/article?id=217)
- 安全治理包含：MCP 拉取真实 schema、parser 静态校验、提交模型前脱敏、只给 schema 与脱敏 mock、不允许直读生产物理数据、记录 Prompt/生成日志以便审计。[官方全文](https://tech.dewu.com/article?id=217)
- 测试前置为结构化契约：用 DDL、口径和数据分布生成边界 SQL，执行后再以日志证据区分逻辑错误和可接受精度误差。[官方全文](https://tech.dewu.com/article?id=217)

#### 可落成的 Go 练习

实现“确定性计算层 / 叙事层”分离：

```go
func ComputeWeeklyMetrics(rows []Row) (Metrics, error)
func BuildNarrativeInput(metrics Metrics) NarrativeInput
```

固定测试检查：金额和比例只由 Go 计算；`NarrativeInput` 不含原始交易、手机号或身份证；缺失分母返回显式 Unknown，不让模型补数；输出满足固定 schema。另加一个 `RedactSample` 纯函数，用 fixture 验证敏感字段不会进入认知运行时。

#### 与现有内容的重复判断

- 权限、审批、schema 校验、审计与现有 Harness 高度重复（`interactive/data/book.json:8007-8011,8801`）；不能再做一套批准状态机或 MCP 授权课。
- 增量是两点：数据最小化进入模型前发生；精确计算与语言叙事在架构上分层。现有 Agent Workbench 的撤销机制不覆盖这两点。
- DeepSeek Harness 的压缩与子 Agent 机制也不覆盖“模型前脱敏 + 模型外确定性计算”，因此这部分是独立增量；但不应借此扩展为新的 Agent 调度器或上下文系统。[官方子 Agent 契约](https://github.com/deepseek-ai/deepseek-harness/blob/47f943859bef60e4160492346772ded9b24f765a/packages/subagent/tool-subagent/README.md#L50-L58)
- 文章提到的 MCP 鉴权和生产数据平台不能复制为课程能力；课程只能使用标准库内存 fixture。

#### 推荐

**P0 合入。** 把它做成“模型外确定性 + 最小披露”练习，作为现有 Harness 安全边界的补强。不要复制数仓平台、Spark、真实 SQL 或业务数据。

### 4. AI编程实践：从Claude Code实践到团队协作的优化思考

- 发布日期：2026-02-27 11:52:57
- 官方全文：https://tech.dewu.com/article?id=202

#### 正文可教机制

- 单次对话只处理一个模块；约束要具体到可检查对象；先确认接口和骨架，再增量实现细节。[官方全文](https://tech.dewu.com/article?id=202)
- 新任务的首包包含功能边界、技术约束、交付物和分阶段计划；跨阶段时重新锚定关键约束，抵抗约束衰减。[官方全文](https://tech.dewu.com/article?id=202)
- 三阶段对话把用户故事与验收标准、必须/建议约束、增量验证分开；关键节点暂停，模块状态依次标为 `implemented -> reviewed -> verified`。[官方全文](https://tech.dewu.com/article?id=202)
- 多子代理通过同一份技术方案文档协作，各角色只修改自己负责的部分；文档作为单一事实来源，避免代理之间形成平方级沟通通道。[官方全文](https://tech.dewu.com/article?id=202)
- 质量控制采用单元测试、人工设计的集成测试、人机结合代码审查三层验证，并把常见错误沉淀为规则。[官方全文](https://tech.dewu.com/article?id=202)

#### 可落成的 Go 练习

实现只管理中间产物的 `AdvanceModule`：只有验收标准存在、实现证据通过，才允许 `implemented -> reviewed -> verified`；角色越权修改或跳状态失败。输入是内存 `WorkPacket`，输出是新版本和事件，不调用模型。

#### 与现有内容的重复判断

- 角色化 Agent、状态机、评测和审计与现有 Harness 学习线高度重复；`Agent Workbench` 也已训练“用证据给能力分级”。
- 与 DeepSeek Harness 的子 Agent 所有权、中断、收束生命周期有部分重复；得物文章可留的增量只是“共享中间产物作为单一事实来源”，不是再建一套子 Agent 状态机。[官方源码](https://github.com/deepseek-ai/deepseek-harness/blob/47f943859bef60e4160492346772ded9b24f765a/packages/subagent/subagent/src/continuation.ts#L507-L528)
- 可新增的只有“共享中间产物是单一事实来源”和“必须/建议约束分层”，但再造状态机实验的收益低于 P0 三项。

#### 推荐

**P1 选择性合入。** 适合作为 Spec Coding 单元的讨论卡或自检题，不建议新增独立 lab。若空间有限，优先保留文章 212 的规格 gate。

### 5. Claude Code + OpenSpec 正在加速 AICoding 落地：从模型博弈到工程化的范式转移

- 发布日期：2026-06-15 14:31:24
- 官方全文：https://tech.dewu.com/article?id=216

#### 正文可教机制

- 持久会话状态与单次 working context 分离；上下文通过命名、有序处理器构建；子代理默认只见最小上下文，需要时再通过工具取数。[官方全文](https://tech.dewu.com/article?id=216)
- MCP 工具和大数据不应全量灌入上下文，应按需查询并只送摘要，提高 token 的有效密度。[官方全文](https://tech.dewu.com/article?id=216)
- OpenSpec 用 `proposal.md`、`specs/`、`design.md`、`tasks.md` 表达 Why、场景、设计和原子任务。[官方全文](https://tech.dewu.com/article?id=216)
- Proposal 创建隔离变更上下文，Apply 按任务执行，Archive 把临时变更归档并更新主规格，避免旧任务污染新任务。[官方全文](https://tech.dewu.com/article?id=216)
- 团队飞轮是：PR 更新规格、反复错误变成负向约束、不同代理分担规格/审查/集成测试。[官方全文](https://tech.dewu.com/article?id=216)

#### 可落成的 Go 练习

若未来需要扩展，可做 `CompileWorkingContext`：按固定顺序应用 scope、freshness、token budget、provenance 处理器，并返回被排除记录的理由。但当前不应实施，因为它会与 v18.8 的 `evaluateContext` 直接竞争教学位置。

#### 与现有内容的重复判断

- Proposal/Apply/Archive 与文章 212 重复，且 212 有更具体的项目数据和失败案例。
- 最小上下文、scope 与 freshness 接近 Agent Workbench 的 Scope/epoch/投递前复核（`specs/agent-workbench-v18.8.md:23-25,49-55`）。
- 上下文处理还与 DeepSeek Harness 的可检测压缩事务直接竞争教学位置：后者已给出保留近期尾部、不拆 tool pair、失败可识别的运行契约，比再加一个通用 `CompileWorkingContext` 更具体。[官方源码](https://github.com/deepseek-ai/deepseek-harness/blob/47f943859bef60e4160492346772ded9b24f765a/packages/compaction/compaction-basic/src/region.ts#L90-L165)
- Agent 分工、测试和上下文预算也已在 Harness 学习线出现。

#### 推荐

**P2 不单独合入。** 只可作为文章 212 的延伸阅读，或用一句话补足“持久状态不等于 working context”。不新增练习，不重复实现 context compiler。

### 6. 从IDE到Terminal：适合后端宝宝体质的Claude Code工作流

- 发布日期：2026-05-27 16:09:16
- 官方全文：https://tech.dewu.com/article?id=213

#### 正文可教机制

- 主从协作用 SDD 文档交接：架构会话生成 proposal/任务，开发会话按文档 apply，完成后 archive。[官方全文](https://tech.dewu.com/article?id=213)
- 子代理有独立上下文，主代理只接收任务和紧凑结果；搜索过程的临时 token 不进入主上下文。[官方全文](https://tech.dewu.com/article?id=213)
- Skill 采用渐进披露，命令是用户主动提交的提示模板；Hook 可在特定事件拦截危险操作或触发格式化。[官方全文](https://tech.dewu.com/article?id=213)
- 任务结束清空旧上下文；若任务未完，用 `git status`/`git diff` 作为短期状态快照恢复，但先陈述判断，不擅自假设背景。[官方全文](https://tech.dewu.com/article?id=213)
- 文章也展示了禁用 WebFetch 前置风控的配置。该做法削弱安全检查，只能作为反例，不能写成课程建议。[官方全文](https://tech.dewu.com/article?id=213)

#### 可落成的 Go 练习

不建议新增代码练习。若要吸收，可把“子代理只回 `claim | evidence | confidence`，主上下文不接收搜索洪水”写成现有多 Agent 练习的验收条件。

#### 与现有内容的重复判断

- Spec 交接与文章 212/216 重复；独立子代理、预算和汇总与现有 Harness 多 Agent 线重复。
- 与 DeepSeek Harness 直接重复：官方实现已让子 Agent 在独立 session 工作，前台成功时只把最终文本带回父上下文，中间步骤保留在子上下文；因此只能把紧凑证据返回作为验收条款，不再新建练习。[官方契约](https://github.com/deepseek-ai/deepseek-harness/blob/47f943859bef60e4160492346772ded9b24f765a/packages/subagent/tool-subagent/README.md#L50-L58)
- `git status` 恢复和工作区保护属于现有 Coding Harness，不应再次实现。
- Hook 安全拦截与现有审批/策略边界重叠；禁用风控更与课程“模型外确定性策略”相冲突。

#### 推荐

**P2 不单独合入。** 仅吸收“子代理紧凑证据返回”作为工作协议。明确排除禁用安全预检、在配置中放真实密钥、自动切换或改写用户分支等做法。

## 合并优先级

| 优先级 | 建议 | 最小课程增量 | 明确不做 |
| --- | --- | --- | --- |
| P0 | 文章 212 | `ValidateChange` 规格完整性 gate | 不复制 OpenSpec，不重讲审批/幂等 |
| P0 | 文章 219 | 只读分页证据收集与 `Incomplete` 结论 | 不接生产日志，不存真实密钥，不切用户分支 |
| P0 | 文章 217 | Go 确定性计算、叙事输入最小化与脱敏 | 不复制数仓平台，不给模型生产物理数据 |
| P1 | 文章 202 | 讨论卡：共享中间产物与必须/建议约束 | 不新增第二套 Agent 状态机 |
| P2 | 文章 216 | 延伸阅读：持久状态与 working context 分离 | 不新增 context compiler lab |
| P2 | 文章 213 | 子代理返回紧凑证据的验收条款 | 不关闭安全预检，不自动操作真实分支 |

推荐实施顺序是 **212 -> 219 -> 217**。三项分别补齐“动代码前的规格证据”“诊断时的来源完整性”“模型前的数据最小化与确定性计算”，与 v18.8 可撤销上下文和既有 Harness 执行安全形成前、中、后三道不同门禁。

## 2026-11-12 扩展核验

初轮调研后的第二轮已直接打开并核对以下得物技术官方文章页；它们不再属于未验证候选：

- 基于 Harness + SDD + 多仓管理模式的 AI 全栈开发实践：https://tech.dewu.com/article?id=221
- 财务数仓 Claude AI Coding 应用实战：https://tech.dewu.com/article?id=220
- 基于 Cursor Agent 的流水线 AI CR 实践：https://tech.dewu.com/article?id=214
- 大模型网关：大模型时代的智能交通枢纽：https://tech.dewu.com/article?id=204
- 得物App智能巡检技术的探索与实践：https://tech.dewu.com/article?id=199
- 从0到1搭建一个智能分析OBS埋点数据的AI Agent：https://tech.dewu.com/article?id=195
- Cursor Rules优化实战：构建高效稳定的AI代码生成规范体系：https://tech.dewu.com/article?id=183
- AI生成功能设计用例：https://tech.dewu.com/article?id=178
- AI应用如何从 Chat 进化为 Agent？开源项目源码深度揭秘：https://tech.dewu.com/article?id=173
- 得物基于AIGC生成测试用例的探索与实践：https://tech.dewu.com/article?id=159

连同初轮 6 篇，课程的完整 16 篇官方文章来源账位于
`source/dewu-agent-articles-v18.9.json`。正文仍只吸收与现有课程不重复、能转成
确定性 Go 练习的机制；文章中的效率、成本和覆盖率数字继续按作者案例自报处理，
不作为课程独立验证结论。

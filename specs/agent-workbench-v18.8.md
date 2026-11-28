# Agent Workbench 增补规格（v18.8）

## 目标

把 `cristi1965/agent-workbench` 中已经实现并测试的“可撤销上下文”经验补入
《漫画Go学习》现有 Harness AI 学习路线，不新写一本书，也不改变第 24 章作为全书终章。

## 来源边界

- 来源仓库：`https://github.com/cristi1965/agent-workbench`
- 锁定提交：`9fe5cb1082c16f655b7e8833c0d22b0d1649611d`
- 已实现且有测试：作用域记忆、来源依赖、递归撤销、scope epoch、投递前复核。
- 已实现但不属于本次增补：安全文件读取、动作账本、OAuth 协议适配器。
- 仅设计、不得写成已落地：向量记忆、完整 MCP、真实模型、真实审批、完整运行状态机、多 Agent DAG、生产副作用。

来源仓库的 Go 模块要求 Go 1.26；课程实验保持 Go 1.24+，使用标准库内存 fixture
验证契约，不复制 SQLite 实现，也不宣称 fixture 是生产存储。

## 内容位置

在第 20 章 `chapter-20` 的 `supplements` 中增加两个单元：

1. `supplement-workbench-revocable-context`
   - 讲清 `Scope`、不可变记录、来源 DAG、epoch 与投递时二次复核。
   - 增加可运行 seam `evaluateContext`，覆盖传递撤销与旧 bundle 拒绝。
2. `supplement-workbench-capability-truth`
   - 用能力矩阵区分“已实现并测试 / 适配器已测试但未集成 / 仅设计”。
   - 训练学员拒绝“有 UI 就有 AI”“OAuth 单测通过就能登录”等过度声明。

不新增第 25 章，不重讲 `os.Root`、审批、Unknown、幂等、lease/fencing 或 Ledger Agent。

## 学习契约

学完后，读者必须能：

- 从来源依赖图计算撤销闭包；
- 解释为什么 bundle 生成成功后仍须在投递前检查 scope、epoch 与内容；
- 说明逻辑不可读、物理擦除、已交付文本不可追回三者的区别；
- 用证据把能力归入“已实现”“适配器”“设计”之一。

## 可运行实验

在现有 `labs/ledger-agent` 中增加第 09 个 seam，避免创建第三套 Agent 项目：

```go
evaluateContext(records []MemoryRecord, revoked string, bundle ContextBundle, currentScope string, currentEpoch int64) ContextDecision
```

固定测试必须覆盖：

- `source -> summary -> recommendation` 的传递撤销；
- 撤权前 bundle 因 epoch 变化而拒绝投递；
- scope 不匹配时拒绝投递；
- 不相关 scope 的当前 bundle 保持可投递；
- starter 失败、参考实现通过、完整 `go test -race ./...` 通过。

## 交付与验收

- 课程版本升级为 `18.8.0`，缓存版本同步更新。
- 统计值与实际章节、补页、对话、代码块数量一致。
- JSON、Go、HTML/JS 语法通过。
- runner 单测、两个 lab 的 race 测试通过。
- 桌面与移动浏览器完成“阅读 -> 作答 -> 改代码 -> 固定测试 -> 项目实验 -> 完成”路径。
- 来源声明和新增内容账本随快照交付。


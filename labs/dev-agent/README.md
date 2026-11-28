# 从材料到结论：本地研发 Agent

<!-- LAB-ROUTE:START -->
## 四个项目怎样衔接

| 阶段 | 对应章节 | 项目 | 交付目标与边界 |
| --- | --- | --- | --- |
| 第 1 阶段 · 最小闭环 | 第 17 章 | [minimal-agent](../minimal-agent/README.md) | 跑通 Model → Tool → Loop。固定规则模型与标准库工具；不代表真实模型质量。 |
| 第 2 阶段 · 后端与 Harness 基建 | 第 1–24 章 | [ledger-agent](../ledger-agent/README.md) + [harness-lab](../harness-lab/README.md) | 用蜜雪冰城示例门店订单服务串起并发、事务幂等、权限隔离与可撤销上下文。ledger-agent 使用内存存储；harness-lab 验证固定规则，不能替代生产数据库与完整沙箱。 |
| 第 3 阶段 · 研发综合应用 | 十二能力模块贯穿项目 | [dev-agent](../dev-agent/README.md) | 读取 PRD、前后端代码与日志，形成可核对的排障结论。本地只读文件与会话快照；真实模型、连接器和生产质量需分别验证。 |
<!-- LAB-ROUTE:END -->

这是一个独立 Go CLI，围绕“发布弹出成功，但请求返回 400”的匿名项目练习。它读取需求、部署版本、前后端代码和请求日志；模型决定调用哪个只读工具，程序执行，把带行号和 SHA256 的结果送回模型，直到输出带引用的答案。没有任意命令工具，没有发布操作，也不连接网页代码 runner。

## 三步运行

需要 Go 1.22+，在本目录执行：

```sh
go test ./...
go run . demo
go run . run -session /tmp/my-dev-session.json
```

`demo` 总是离线，每次建立新的临时会话；`run` 默认也使用 mock。mock 只是预写的读文件顺序和示例答案，用于看清工具循环和保存恢复流程，**不能证明模型会定位问题**。HTTP 测试把该脚本放在本地测试服务器后，验证真实 HTTP 适配器的多轮收发。

中断后用同一个会话路径：

```sh
go run . resume -session /tmp/my-dev-session.json -budget 24
go run . inspect -session /tmp/my-dev-session.json
```

`inspect` 输出完整会话，包括消息、调用参数、工具返回、证据和消耗轮数。已提交的工具结果不重读；如果调用已保存但结果没保存，恢复时安全重做这个只读调用。完成的会话再次恢复直接返回原答案。`run` 不覆盖已有会话。

## 接真实模型

只在自己的终端设置环境变量，不把密钥写进网页或提交进仓库：

```sh
export DEV_AGENT_PROVIDER=real
export OPENAI_BASE_URL=https://api.openai.com/v1
export OPENAI_MODEL=your-tool-capable-model
read -s OPENAI_API_KEY
export OPENAI_API_KEY
go run . run -session /tmp/real-dev-session.json -timeout 90s
```

适配器向 `OPENAI_BASE_URL/chat/completions` 发非流式 POST，带 `tools`、完整 `messages` 和 Bearer 密钥，解析 `tool_calls`，把每个结果作为 `role: tool` 携带 `tool_call_id` 回传。服务需支持这一协议和严格工具参数。不是 Responses API，也不是流式 SSE。真实调用可能收费；本项目没有用真实密钥做供应商验收。

## 边界与故障

- 唯一允许的身份组合是 `release-console / staging / reader`。其他 `-project/-env/-user` 在模型和材料读取之前拒绝。这是本地固定权限示例，不是生产登录鉴权；本地拥有会话文件写权限的人属于可信边界。
- 只有 `read` 和 `search`。文件固定在 `materials` 的五个名字内；拒绝额外参数、路径穿越、符号链接和超过 64 KiB 的文件。材料目录应由本地可信用户管理，不支持恶意进程在读取中并发替换目录。
- 每条证据有文件、行号、全文 SHA256。最终 JSON 引用必须来自工具已返回的证据；确认结论必须覆盖五类材料，缺部署不能确认。程序可校验引用存在，**不能自动证明自然语言推理正确**，真实模型仍可能误判，需人工对照证据。
- `-budget` 是跨恢复累计的模型轮数，默认 16；消息上下文上限 256 KiB，HTTP 响应上限 1 MiB，每轮最多 8 个工具调用。达到限制会明确停止；超时和 Ctrl-C 取消请求。失败的模型请求也计入预算。
- 每次调用及结果分别保存到完整 JSON 快照。互斥锁保护写入，临时文件、同步和重命名保证单次快照原子替换；会话锁用非阻塞 flock，相同会话并发明确拒绝。适用于 macOS/Linux 本地文件系统，不承诺网络文件系统、多 worker 或数据库事务。
- 会话包含项目原文和模型内容，应保存在自己的本地目录；密钥不进入会话。恢复使用保存的历史证据版本，不表示当前部署已重新核实。

测试覆盖实际 HTTP 多轮、结果回传、非法参数、工具白名单、越权零调用零读取、引用造假、缺部署、长响应、取消、未完成调用恢复、已提交结果复用和并发拒绝。

会话快照保存 `providerMode`（mock 或 real）。未完成会话恢复时，当前模式必须与保存模式相同：例如恢复 real 会话需继续设置 `DEV_AGENT_PROVIDER=real`，不能缺省后悄悄改用 mock；模式不符在模型调用和材料读取前拒绝。旧快照没有模式字段时拒绝恢复，可用 inspect 查看，并另起一个会话。完成的会话只返回保存结果，不建立模型连接，也不要求保留 API 密钥或提供方配置。

本目录与正文使用同一固定案例：PRD-7 r3 要求 `state=ready`，`web-a1 -> portal / a111111` 却提交 `display_state`；`api-b2 -> service / b222222` 只认 `state`，所以同一请求 `t-42` 返回 `400 FIELD_MISSING`。前端请求前就提示成功，失败只记录警告。五份匿名 staging 材料用于对齐需求、部署、代码和日志。离线脚本给出预写的案例说明；程序只验证引用来自已读证据且覆盖所需材料，不验证自然语言推理是否正确。

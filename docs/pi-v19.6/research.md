# Pi 官方资料与代码对照（2026-11-27）

本次核对官网、官方文档与 GitHub 主分支固定提交 `ede8bdca0b76dba9e0dc77376318cc3479ba8142`。没有安装执行 Pi，没有提供真实模型密钥，没有性能与成功率跑分。当前 Go Lab 是机制示例，不能借本次内容更新声称已具备 Pi 的完整功能。

## 关键结论与原文

| 结论 | 官方依据 | 本书落点 |
| --- | --- | --- |
| 以模型请求、工具执行和结果记录推进下一轮；运行中纠正与后续任务分别排队 | [循环](https://docs.pi.dev/latest/how-pi-works) | 第17章 |
| JSONL 持久会话，id/parentId 形成树，活动分支供模型构建上下文 | [会话格式](https://docs.pi.dev/latest/session-format) | 第19章 |
| 压缩新增摘要和 firstKeptEntryId；原历史仍在，不等于长期记忆 | [压缩](https://docs.pi.dev/latest/compaction) | 第20章 |
| 当前已内置 MCP 和 Codemode，不能沿用旧的“No MCP”描述 | [MCP](https://docs.pi.dev/latest/mcp)、[Codemode](https://docs.pi.dev/latest/codemode) | 第18章 |
| 扩展运行在进程内，项目可信不限制工具路径；系统权限边界需另设 | [安全](https://docs.pi.dev/latest/security)、[扩展](https://docs.pi.dev/latest/extensions) | 第21章 |
| 宿主接入与供应商模型适配是不同接口；SDK 与 RPC 适用集成边界不同 | [SDK](https://docs.pi.dev/latest/sdk)、[RPC](https://docs.pi.dev/latest/rpc) | 第24章 |
| Pi Durable 是独立实验性框架，持久检查点与安全重放规则不能套到普通 Pi | [Durable 官方说明](https://earendil.com/posts/pi-durable/) | 第19章与贯穿项目 |

## 固定源码阅读入口

- [session-manager.ts](https://github.com/earendil-works/pi/blob/ede8bdca0b76dba9e0dc77376318cc3479ba8142/packages/coding-agent/src/core/session-manager.ts)：SessionEntryBase 与 CompactionEntry，buildSessionContext，沿父链重建与摘要边界。
- [compaction.ts](https://github.com/earendil-works/pi/blob/ede8bdca0b76dba9e0dc77376318cc3479ba8142/packages/coding-agent/src/core/compaction/compaction.ts)：触发、切分、摘要与压缩准备。具体预算随设置和模型变化，不硬编码成通用架构常量。
- [agent-loop.ts](https://github.com/earendil-works/pi/blob/ede8bdca0b76dba9e0dc77376318cc3479ba8142/packages/agent/src/agent-loop.ts)：工具执行、下一轮准备、steering 与 follow-up 排队。

下载文件保存在本次临时阅读目录，未作为项目依赖或复制进教材；哈希与大小见 source-manifest.json。教材说明为原创拆解，Go/JSON 为本书设计示意，并非 Pi 实现的逐行翻译。

## 文档差异与推论边界

首页与机制文档对 steering 的具体插入时机描述不同。本书仅承诺运行中可纠正、后续任务独立排队，不承诺任意工具随时可中断或副作用自动撤销。固定源码存在工具批次与队列检查点，更应把取消后的外部结果单独核对。

会话分支不会自动隔离代码工作区；有磁盘历史不等于后台任务自动恢复；有脚本沙箱不等于外部 shell 被隔离；接通 MCP 不等于取得业务授权。这些是依据机制边界作出的工程推论，不能写成官方产品跑分。

## 企业采用路线

1. 同一个PRD、部署版本、前后端提交和日志切片，先评估只读研发排障。
2. 比较引用、成功率、权限失败、耗时和用量，而不靠功能名数量判断更强。
3. 再验证会话分支、压缩、新消息、取消和恢复。
4. 最后才增加改代码、工单或发布动作，逐项规定隔离、幂等、审批与回滚。

本书不再另起一套 Pi 内容墙，而是将比较合并进第17/18/19/20/21/24/31章和贯穿项目的正文、大纲、比较表、验证项与文末来源。

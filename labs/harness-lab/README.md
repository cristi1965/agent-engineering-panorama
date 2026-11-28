# Harness Lab

<!-- LAB-ROUTE:START -->
## 四个项目怎样衔接

| 阶段 | 对应章节 | 项目 | 交付目标与边界 |
| --- | --- | --- | --- |
| 第 1 阶段 · 最小闭环 | 第 17 章 | [minimal-agent](../minimal-agent/README.md) | 跑通 Model → Tool → Loop。固定规则模型与标准库工具；不代表真实模型质量。 |
| 第 2 阶段 · 后端与 Harness 基建 | 第 1–24 章 | [ledger-agent](../ledger-agent/README.md) + [harness-lab](../harness-lab/README.md) | 用蜜雪冰城示例门店订单服务串起并发、事务幂等、权限隔离与可撤销上下文。ledger-agent 使用内存存储；harness-lab 验证固定规则，不能替代生产数据库与完整沙箱。 |
| 第 3 阶段 · 研发综合应用 | 十二能力模块贯穿项目 | [dev-agent](../dev-agent/README.md) | 读取 PRD、前后端代码与日志，形成可核对的排障结论。本地只读文件与会话快照；真实模型、连接器和生产质量需分别验证。 |
<!-- LAB-ROUTE:END -->

在此目录运行 `go test ./...`。此包没有命令行入口，测试验证审批、能力绑定、未知结果核对和上下文撤销的规则。

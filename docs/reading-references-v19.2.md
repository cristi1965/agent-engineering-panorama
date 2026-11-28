# 阅读组织参考

核对日期：2026-11-25。参考组织方法，不复制原文；原站的语言、供应商和框架不等于本书 Go 项目的依赖。

| 原文 | 值得借鉴的表达方式 | 本书落点 |
| --- | --- | --- |
| [Hugging Face：What is an Agent?](https://huggingface.co/learn/agents-course/en/unit1/what-are-agents) · [GitHub](https://github.com/huggingface/agents-course) | 用一个具体请求连接目标、工具、观察和后续动作；文字与图互相解释 | 研发排障贯穿案例，决策模块与模型章节 |
| [Anthropic：Building effective agents](https://www.anthropic.com/research/building-effective-agents) | 解释工作流与自主决策的区别，配流程图说明各模式适用条件 | 决策、工具、任务编排正文；减少名词堆叠 |
| [Anthropic：Effective context engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) | 围绕上下文这个有限资源，连接选材、检索和长任务处理 | 上下文、压缩、记忆和检索模块 |
| [Microsoft：AI Agents for Beginners](https://github.com/microsoft/ai-agents-for-beginners) · [Planning](https://github.com/microsoft/ai-agents-for-beginners/blob/main/07-planning-design/README.md) | 按能力主题安排文字与代码，独立主题可以交叉查阅 | 十二个能力模块，保留全部既有页面链接 |

Anthropic 第一篇发表于 2024 年；网页已提示工具环境有变化。本书借鉴概念解释和文章结构，不把该文当作所有框架当前 API 的证明。微软与 Hugging Face 的示例并非 Go 生产系统，不能直接当作本书实现验收。

## 本轮实际改动

- 目录改为一个贯穿项目和十二个能力模块；275 个页面各有唯一归属，SQL 仍保留 15 个主题和 155 个分节。
- Go 16 章和模型 7 章新增连续正文；已有 17 篇 Agent 工程文章保留；SQL 15 个主题使用统一文章结构并清理素材编号标题。
- 全局去掉阶段口号。页面正文优先，微信式对话保留，概念和术语可按需展开；旧示例规则折叠为补充资料。
- 每个能力模块附独立项目任务，说明现有参考代码、扩展动作、故障条件及预期结果。没有把阅读进度当作工程能力证明。
- 新增本地 dev-agent：HTTP 模型适配、多轮只读工具、持久会话、恢复及证据引用；真实供应商调用仍需凭证单独验收。

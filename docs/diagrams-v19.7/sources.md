# 模式与图解来源

核对日期：2026-11-27。正文与流程图为本书原创说明，结合内部研发排障场景组织；没有把某篇文章的分类称为唯一的“标准14种”。固定工作流、动态决策、协作方式、可靠性机制可组合，不能只按角色数量选方案。

| 来源 | 对应内容 | 使用边界 |
| --- | --- | --- |
| [Anthropic Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) | 固定流程与动态Agent的区别、链式/路由/并行/调度/评估改进 | 原始文章不是完整最新产品目录，不复用其成绩或图 |
| [LangGraph Workflows + agents](https://docs.langchain.com/oss/javascript/langgraph/workflows-agents) | 链式、路由、并行、动态分工、评估改进 | 本书示例与图独立编写 |
| [Microsoft Agent design patterns](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/ai-agent-design-patterns) | 多角色编排取舍 | 不把增加角色当作质量保证 |
| [ReAct 原始论文](https://arxiv.org/abs/2210.03629) | 动作与反馈交替推进 | 不要求暴露模型私有思维链，不复现论文成绩 |
| [Reflexion 原始论文](https://arxiv.org/abs/2303.11366) | 从任务反馈形成可复用经验 | 经验记录不是模型权重更新，需核对范围与版本 |
| [LangChain Handoffs](https://docs.langchain.com/oss/javascript/langchain/multi-agent/handoffs) | 活动角色与控制权交接 | 与并发多worker区别说明 |
| [LangGraph Persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence) | 线程检查点与跨会话存储 | 检查点不自动保证外部动作恰好执行一次 |
| [Dagre 官方布局文档](https://github.com/dagrejs/dagre/wiki) | 有向图坐标与边路由 | 固定1.1.5本地副本，仅用于布局；SVG与交互由本站渲染 |

Pi对照沿用 [v19.6核对记录](../pi-v19.6/)，不重复声明新测了真实模型API。所有Go Lab仍以各自源码、README与测试为实现边界；新增模式不是14个完整生产实现。

const repo = 'https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/';
const official = (file, use) => ({label: `DeepSeek Harness · ${file}`, url: `${repo}${file}.md`, use});
const api = (file, use) => ({label: `DeepSeek API · ${file}`, url: `https://api-docs.deepseek.com/guides/${file}/`, use});
const mcp = (file, use) => ({label: `MCP 2026-07-28 · ${file}`, url: `https://modelcontextprotocol.io/specification/2026-07-28/${file}`, use});

module.exports = {
  'chapter-17': [api('tool_calls', '模型只提出工具调用，程序执行并返回结果'), {label: 'DeepSeek Harness · Agent Loop', url: 'https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/core/agent-loop/README.md', use: '一步模型请求、工具结果和后续决策'}],
  'chapter-18': [official('core', '插件与服务的核心职责'), official('tools', '工具注册、调度与生命周期'), api('tool_calls', 'DeepSeek 工具调用流程'), mcp('changelog', '无状态连接与长任务变化'), {label: 'DeepSeek Harness · 插件安装指南', url: 'https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.md', use: '第三方插件的安装、构建脚本和固定 commit'}, {label: '社区索引 · Awesome DSH Plugin', url: 'https://awesome-dsh-plugin.com/zh/', use: '发现插件候选；非官方认证或安全背书'}],
  'supplement-deepseek-plugin-effects': [official('extensions', '插件扩展与生命周期'), {label: '社区索引 · Awesome DSH Plugin', url: 'https://awesome-dsh-plugin.com/zh/', use: '查看候选插件后仍需核对源码与权限'}],
  'supplement-harness-tool-contract-gate': [official('tools', '工具输入契约和执行边界'), official('approval', '写入前的批准流程')],
  'chapter-19': [official('approval', '批准状态与执行边界'), official('persistence', '中断后恢复的持久记录'), {label: 'DeepSeek Harness · Session', url: 'https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/core/session/README.md', use: '会话事件、当前模型输入与中断恢复'}],
  'supplement-harness-approval-reservation': [official('approval', '批准与执行之间的检查'), official('persistence', '状态持久化')],
  'supplement-harness-run-step-checkpoint': [official('session', '任务事件与步骤记录'), official('persistence', '重启后的恢复依据')],
  'chapter-20': [official('compaction', '压缩上下文时的记录与边界'), official('session-reference', '保留可回查的来源'), {label: 'DeepSeek Harness · System Prompt', url: 'https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/core/system-prompt/README.md', use: '稳定前缀与缓存复用的边界'}],
  'supplement-workbench-revocable-context': [official('session-reference', '材料引用与来源'), official('compaction', '摘要和原记录的关系')],
  'supplement-workbench-capability-truth': [official('tools', '工具登记与真实执行'), official('boot', '运行状态检查')],
  'chapter-21': [official('mcp', '外部 MCP 工具接入'), official('sandbox', '执行隔离'), official('credentials', '凭证管理'), official('permission-presets', '沙箱与审批是两种独立设置')],
  'supplement-harness-mcp-untrusted-adapter': [official('mcp', 'MCP 接入位置'), mcp('basic/authorization', '连接授权的规范边界')],
  'supplement-harness-sandbox-data-policy': [official('sandbox', '隔离的范围'), official('credentials', '敏感凭证的处理')],
  'chapter-22': [official('token-meter', '调用用量与计费'), official('session-telemetry', '运行记录和观测')],
  'supplement-harness-budget-ledger': [official('token-meter', '用量统计的实现'), official('slots', '并发额度控制')],
  'supplement-harness-signed-manifest-envelope': [official('persistence', '持久记录与校验')],
  'supplement-harness-replay-eval-matrix': [official('session', '事件记录和回放来源'), official('tools', '真实工具执行与模拟的边界')],
  'supplement-harness-durable-event-spine': [official('session', '连续事件与持久化'), official('session-query', '按记录查询')],
  'chapter-23': [official('worktrees', '隔离工作区'), official('forge', '改动和验证流程')],
  'supplement-harness-candidate-lifecycle': [official('worktrees', '候选改动隔离'), official('forge', '合并前核对')],
  'chapter-24': [official('core', '系统组合与运行入口'), official('boot', '启动和插件管理')],
  'supplement-harness-handler-worker-skeleton': [official('jobs', '后台任务生命周期'), official('persistence', '任务状态保存')],
};

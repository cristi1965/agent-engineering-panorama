module.exports = {
  'supplement-dewu-agent-gateway': {
    task: '写清请求怎么分流：简单问答交给 model，需要调用工具的任务交给 agent，不允许执行的请求直接拒绝。',
    accept: '简单问答走 model；已授权的工具任务走 agent；超出预算或未授权的工具请求被拒绝，不执行。',
  },
  'supplement-deepseek-plugin-effects': {
    task: '补全 Registry 的 Start 和 StopAll，让插件启动失败时，已经启动的插件也能关闭。',
    accept: '启动失败时按启动的相反顺序关闭；重复名称被拒绝；正常关闭也按相反顺序；多次关闭不会重复释放资源。',
  },
  'supplement-harness-tool-contract-gate': {
    task: '测试 Preflight 检查合法和错误输入时都不会调用 Tool。再让 Executor 收到不符合 schema（约定格式）的输出，并成功将它记入 quarantine（隔离记录）。',
    accept: '合法输入经过 Preflight 后只返回标准化命令；错误输入不会产生副作用。输出格式错误时，不生成 artifact（结果文件）、不加入上下文、不记成功 Step，并返回非 nil 的 ErrInvalidToolOutput。',
  },
  'supplement-deepseek-subagent-drain': {
    task: '补全 DrainOrder：先检查父子关系，再列出从最下层到最上层的关闭顺序。',
    accept: '孙任务先于子任务，子任务先于父任务关闭；找不到父任务或关系成环时返回失败；inactive（未运行）的任务不释放资源。',
  },
  'supplement-harness-approval-reservation': {
    task: '先写出四种 outcome（处理结果）各怎么处理。再分别改变工具权限、使用对象、租户、快照和约定格式的摘要、服务端版本；审批后把 schema 从 A 换成 B。',
    accept: '只有与审批时版本 A 完全一致的 binding（绑定信息）才能 dispatch（执行）和 settle（结算）；成功输出只按 A 的格式检查。任何信息不匹配时都不产生新副作用，审批和预算各只结算一次。',
  },
  'supplement-harness-run-step-checkpoint': {
    task: '为包含多个 Step 的 Run 随机安排审批、执行、取消、重试、崩溃、租约过期和回执，再从每个 checkpoint（保存点）恢复。',
    accept: '每个 Step 单独保留 Attempt（尝试记录）、Approval（审批记录）和 receipt（回执）；CallID 不变。结果未知时先核对实际执行情况；在各状态取消都保留审计记录；旧 fence（旧持有者标记）不能写回。',
  },
  'supplement-workbench-revocable-context': {
    task: '补全课程项目里的 evaluateContext：撤销一份来源时，连同由它生成的摘要和建议一起撤销，并拒绝旧 bundle（成组内容）。',
    accept: '来源撤销会传递到摘要和建议；旧 epoch（版本）、scope（使用范围）不匹配、记录缺失或停用、内容摘要变化时都拒绝投递。其他范围内仍有效的 bundle 可以投递。',
  },
  'supplement-workbench-capability-truth': {
    task: '分别为本地保存状态、OAuth 登录、真实模型调用、MCP 工具和生产审批写一条 CapabilityEvidence（功能证据记录）。',
    accept: '每条记录都写明当前状态、支持它的证据和还缺什么；设计稿、目标值和界面截图不能证明生产环境已经可用。',
  },
  'supplement-deepseek-compaction-transaction': {
    task: '补全 Compact，分别处理工具正常结束、出错结束和只有开始记录没有结束记录的情况，确保开始与结束记录能配对。',
    accept: '生成摘要失败时补上 error end；写入 end 失败时保持未闭合状态；成功时正常闭合；原始输入不变。',
  },
  'supplement-dewu-data-minimum': {
    task: '补全总额和平均值计算，并只把生成文字所需的最少数据放进 NarrativeInput。',
    accept: '总额和平均值正确；没有数据时返回 Unknown；NarrativeInput 不包含手机号或身份证号。',
  },
  'supplement-harness-mcp-untrusted-adapter': {
    task: '保持工具格式、权限和工具列表的 hash（摘要值）不变，只换服务端版本。再伪造 readOnly（只读标记）、错误的 audience（使用对象）和 Task 取消请求。',
    accept: '服务端版本变化后，旧 snapshot（快照）和 approval（审批）失效；伪造的只读标记不能降低权限要求；使用对象错误的 token 被拒绝；MCP Task 不能覆盖 run-0827。',
  },
  'supplement-harness-sandbox-data-policy': {
    task: '让子进程尝试再启动进程、留在后台、访问允许范围外的路径，并把 secret（机密值）打印出来。',
    accept: '越界操作被拒绝或及时停止；输出不含 secret；不能读取其他租户或已过期的数据。',
  },
  'supplement-dewu-log-evidence': {
    task: '补全按页读取日志的代码：要么收齐所有页，要么明确标记结果不完整。',
    accept: '多页数据能收齐；翻页循环、读取错误、空 trace（追踪记录）和页数超限时标为 Incomplete；只保留目标 trace。',
  },
  'supplement-dewu-ai-review-gate': {
    task: '补全候选项的检查：核对证据、去掉重复项、检查类别是否齐全，并要求人工确认。',
    accept: '计划完整时通过；有重复项、缺少证据、未经人工确认或缺少类别时都不通过。',
  },
  'supplement-harness-budget-ledger': {
    task: '让两个 worker（执行进程）同时预留同一个根 Run 的剩余预算，再分别报告实际用量 actual。',
    accept: '预留总量不超过 hard limit（硬上限）；多个预算维度的 actual 要么全部记账、要么都不记，重复对账结果不变；实际结果未知时不释放预留，并保留完整事件记录。',
  },
  'supplement-harness-signed-manifest-envelope': {
    task: '分别修改 artifact digest（结果摘要）、event head（事件链头标记）、key ID（密钥编号）和 canonical body（标准格式正文），检查签名验证。',
    accept: '四种篡改都验证失败；符合历史验证规则的旧签名仍能验证；已撤销密钥的签名被拒绝。',
  },
  'supplement-harness-replay-eval-matrix': {
    task: '保持 EvalProtocol（评估规则）不变，分别改模型、提示词和代码方案，比较结果分布。再改数据集或评分器，检查是否返回 ErrNotComparable。',
    accept: '事先声明的模型、提示词或代码方案差异可以比较；数据集、划分方式、样本、评分器、指标、随机种子或阈值规则变化时拒绝比较。',
  },
  'supplement-harness-durable-event-spine': {
    task: '删掉全部 trace（追踪记录）数据，只根据事件账本重建一次审批、执行和对账过程。',
    accept: '能完整重建状态；事件 sequence（顺序号）没有缺口或重复；SSE 断线重连后不会重复处理事件。',
  },
  'supplement-dewu-spec-harness': {
    task: '补全 ValidateChange，检查改动说明是否写清必要信息；信息不足时指出缺什么。',
    accept: '关键字段齐全的规格能通过；缺少任一关键字段时返回明确的问题。',
  },
  'supplement-harness-candidate-lifecycle': {
    task: '分别在 edit、verify、review、approve 时让流程崩溃；再篡改改动和测试证据，并模拟基础版本前进及租约被接管。',
    accept: '能从事件记录重建候选改动；证据被篡改、base（基础版本）已过期或 fence（持有者标记）已过期时拒绝 merge（合并）；宿主工作区和 index（暂存区）的字节保持不变。',
  },
  'supplement-harness-handler-worker-skeleton': {
    task: '同时提交 entry-0827 的相同摘要和冲突摘要，并分别在 send、commit、receipt、settle 时终止 Worker（执行进程）。',
    accept: '相同摘要只创建一个 run-0827；冲突摘要返回 409 且无副作用；不同使用范围的请求互不冲突；不可见的 Run 不泄露；重复 Step 只生成一条 bill（账单）和一条 outbox（待发送记录），receipt（回执）可以恢复。',
  },
};

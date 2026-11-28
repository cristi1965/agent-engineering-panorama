module.exports = {
  'chapter-17': {
    title: '落地步骤：让模型只负责提议',
    items: ['把用户话语解析成带版本的 Draft，不把自然语言直接传给写入函数。', '按 schema、租户、金额、日期和对象权限校验 Draft；失败就返回可修正的字段错误。', '将 Draft 固定成 canonical JSON 并计算摘要，后续审批和工具调用都引用这份摘要。', '只把“需要模型判断”的部分交给模型；固定流程用普通 Go 代码执行。', '用同一批输入验证：正常草稿、缺字段、越权对象和模型输出格式错误都不会产生副作用。'],
  },
  'chapter-18': {
    title: '落地步骤：从模型提议到工具回执',
    items: ['模型返回 answer、ask_user 或 tool_call 三种结构之一，未知类型直接拒绝。', '按工具名取服务端保存的 contract，不采用模型自带的 sideEffect 或权限字段。', '校验参数 schema、contract digest、policy snapshot 和 idempotency scope。', '通过后由唯一 Executor 发出 CallID；工具结果必须带 CallID、状态和输出摘要。', '把回执追加回会话，再决定继续、追问、停止或进入人工处理。'],
  },
  'chapter-19': {
    title: '落地步骤：让中断可恢复',
    items: ['Run 保存目标和聚合状态，Step 保存动作，Attempt 保存一次物理尝试；三者不要混成一个布尔值。', 'dispatch 前写 queued/dispatched 事件，并锁定 CallID、审批版本和 fence。', '进程在任意位置退出后，按原 Step.CallID 查询下游；没有开始回执才可以确认未发出。', '有开始无结果时进入 unknown/reconciling，不释放额度，不换新编号盲目重试。', '用提交前、提交后未回传、恢复接管三种故障注入证明真实写入最多一次。'],
  },
  'chapter-20': {
    title: '落地步骤：本地存会话，安全做压缩',
    items: ['SQLite 追加 session_events；事件带 seq、tenant_id、kind、payload_digest，原事件不更新覆盖。', '从事件生成 context_views，当前投影只放模型这一次需要的消息，并记录 visible_until_seq。', '压缩任务先写 pending 和 from/to seq，再保留工具调用与结果成对内容，生成带来源范围的摘要。', '在一个事务里写新投影、摘要校验和 completed；失败只写 error，重启看到 pending 就恢复或重试。', '缓存命中只作为成本优化指标记录；业务结果仍按租户、用户权限、数据版本和撤销状态重新检查。'],
  },
  'chapter-21': {
    title: '落地步骤：把权限放在执行路径上',
    items: ['从可信认证上下文得到 principal、tenant 和 owner，不读取模型自报身份。', '把工具名解析为实际动作和目标资源，按服务端 policy 判断是否需要审批。', '审批绑定 command、参数、schema、policy 和版本摘要；任一项变化就重新审批。', '签发只对一次 CallID、一次 audience 和短时有效的 capability；密钥留在服务端。', 'Executor 在发出副作用前最后复查 binding、取消状态、预算和沙箱；不通过就不启动进程。'],
  },
  'chapter-22': {
    title: '落地步骤：失败也要能解释',
    items: ['为 Run、Step、模型请求和工具调用分别记录 trace/span，错误保留原始分类。', '预算在 dispatch 前原子预留，结算时写实际 token、费用、时长和退回量。', '把 event playback、mock 工具回放和真实再执行分成三个入口，默认禁止真实副作用。', '每次评测固定模型、提示、工具 schema、策略、数据和代码版本，失败样本单独留存。', '同错指纹达到阈值就熔断或转人工，不能靠无限重试掩盖不确定结果。'],
  },
  'chapter-23': {
    title: '落地步骤：让 AI 改代码可回退',
    items: ['先记录目标、范围、基础 commit、允许命令、可写目录和验收命令。', '在独立 worktree 里读取规则和调用链，只把相关文件送进上下文。', '每次修改保存 diff、命令、输出、耗时和失败指纹；超过轮数或预算就停。', '测试在隔离环境执行，网络、凭证和进程树按 capability 限制。', '合并前重新检查基础版本和 diff；生产合并由分支保护和人工审批完成。'],
  },
  'chapter-24': {
    title: '落地步骤：把整条链路接起来',
    items: ['入口用 tenant + authenticated owner + operation + entry_key 建立唯一 Run，并保存输入与执行配置摘要。', 'Handler 只创建任务并返回 run_id；Worker 领取 queued Run，按 Step 状态推进。', '模型请求、工具调用、审批、回执和数据库写入都用稳定 ID 关联，避免只靠日志文字串联。', '响应丢失时按原 request key 和 receipt 对账；同摘要返回旧结果，不同摘要返回冲突。', '用重试、断线、越权、跨租户和旧版本 schema 场景做端到端验收。'],
  },
};

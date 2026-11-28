module.exports = {
  'supplement-go-io-boundaries': {
    task: '用 strings.Reader 分别提供少量数据和超过上限的数据，检查复制出的内容和错误。',
    accept: '程序不会先把全部数据读进内存；能发现输入超限；写入失败时会把错误交给调用方。',
  },
  'supplement-go-http-client-server': {
    task: '用 httptest.Server 分别返回短的 500 响应、很大的 500 响应和超过读取上限的 2xx 响应，检查连接能否再次使用、正文最多读取多少。',
    accept: '短的非 2xx 响应处理后可再次使用连接；很大的错误正文只在上限内读取，关闭后明确放弃复用连接；每条路径都关闭 Body，且没有遗留的 goroutine（后台运行的任务）。',
  },
  'supplement-go-httptest-contract': {
    task: '给处理 JSON 请求的 handler 写三组 HTTP 测试：正常请求、带未知字段的请求、使用不允许的方法的请求。',
    accept: '每组测试都检查状态码、Content-Type 和约定的 JSON 内容；测试不占用固定端口。',
  },
  'supplement-backend-09-authn-oidc': {
    task: '分别测试伪造签名、接收方不对、已过期、未知密钥编号、已停用的旧密钥；再测试轮换期间仍被信任的旧密钥。',
    accept: '前五种无效令牌都返回 401；仍被信任的旧密钥可以通过验证并生成身份对象；日志和请求跟踪里没有原始令牌。',
  },
  'supplement-backend-09-object-authz': {
    task: '分别尝试读取同一租户中无权查看的对象、其他租户的 ID、降权后旧 token 对应的对象，以及不存在的对象。',
    accept: '四种读取都按既定规则返回 403 或 404；每次拒绝都有 audit_id；响应不让人判断对象是否存在。',
  },
  'supplement-backend-09-http-boundary': {
    task: '真实启动 Server，分别发送缓慢到达的 header、缓慢到达的 body，触发 panic，打开 SSE 长连接，再发送 SIGTERM 停止信号。',
    accept: '普通请求的 header 和 body 到时会停止等待；SSE 长连接不会被普通请求的时限误关；panic 不会写出不完整的 JSON；停止接收新请求后，正在处理的请求会在限定时间内结束。',
  },
  'supplement-backend-10-tenant-defense': {
    task: '在普通 API、后台任务和导出查询中，各做一次忘记添加 tenant（租户）条件的测试。',
    accept: 'SQL 检查或集成测试能发现这三处遗漏；RLS（数据库行级权限）也会拒绝跨租户访问；审计记录能分清普通操作和管理操作。',
  },
  'supplement-backend-11-transaction-helper': {
    task: '分别让 Begin、业务写入、Commit 返回错误，再测试 Commit 后连接断开的情况。',
    accept: '连接不会遗留；业务写入失败一定回滚；Commit 结果不确定时，不直接重复可能产生副作用的操作，并能用幂等记录查到稳定结果。',
  },
  'supplement-backend-11-isolation-locks': {
    task: '让两个请求同时修改同一笔 bill（账单），检查一个成功、一个版本冲突；再读取不存在的 ID 和其他租户的 ID。',
    accept: '使用旧 version 更新时稳定返回 409/bill_version_conflict；不存在和跨租户对象都返回 ErrNotFound，不暴露对象是否存在；成功的更新不会覆盖已经提交的新版本。',
  },
  'supplement-backend-11-connection-pool': {
    task: '按多个服务实例的连接总预算，分别模拟连接池满、查询变慢、请求取消，以及一批连接同时到期。',
    accept: '总连接数不超过数据库预算；请求取消后连接会归还；能看到连接等待时间的指标；连接到期轮换时不会同时大量重连。',
  },
  'supplement-backend-11-outbox-inbox': {
    task: '分别在 Commit 前、Commit 后 Publish 前、Publish 后 Ack 前，以及消费写入后 Ack 前结束进程，检查重启后的结果。',
    accept: '事件最终不会丢失；重复收到事件不会重复执行副作用；同一 aggregate（同一业务对象）的事件顺序能说清；从 DLQ（失败事件队列）重放时仍检查授权。',
  },
  'supplement-backend-13-worker-pool': {
    task: '每秒提交 1000 个任务、只处理 100 个，并分别加入慢任务、取消、worker panic 和 shutdown（停止服务）。',
    accept: '内存使用有上限；排队任务数不超过队列上限；不会向已关闭的通道发送数据；worker panic 不会让进程退出；所有 worker 都按既定策略在期限内退出。',
  },
  'supplement-backend-13-resilience': {
    task: '让下游一半请求超时，再模拟持续故障和恢复时反复成功失败，比较无限重试和限制重试次数的结果。',
    accept: '额外重试次数不超过预算；下游持续故障时 breaker（熔断器）会停止放行普通请求；half-open（试探恢复）时探测次数有上限；恢复后自动恢复请求，且不会突然涌入大量流量。',
  },
  'supplement-backend-14-stream-slow-client': {
    task: '分别测试未登录、持有有效 Principal 身份、对象权限被收回、使用另一笔 bill 的游标、断线重连、游标过期和读取速度很慢的客户端。',
    accept: '未登录请求不会创建订阅；bill_id 不能读取其他对象，另一笔账单的游标会被拒绝；断线只结束订阅，只有明确取消操作才会改变 Bill 状态。',
  },
  'supplement-go-benchmark-profile-trace': {
    task: '给一个运行频繁的函数写可重复的基准测试，采集 CPU profile（耗时位置）和 trace（运行过程），并分别写一句发现。',
    accept: '基准结果可重复，并包含内存分配数据；pprof 的耗时结论与 trace 的运行过程结论分开写；优化前后有数据对比。',
  },
  'supplement-backend-15-observability-slo': {
    task: '依次模拟 p95 正常但 p99 超标、短时间和长时间的 burn rate（错误消耗速度）超标、Worker 停止、outbox 不发布、unknown/reconciling 状态越积越多，以及统计窗口或配置缺失。',
    accept: '没有样本、快照过期或版本错误、缺少 burn-rate 统计窗口、阈值不合法时返回 ErrInsufficientEvidence；p99、任一个 burn rate 或后台任务指标超标时返回 ErrAsyncSLO。',
  },
  'supplement-go-daily-tooling-gate': {
    task: '把五项检查命令写进本地脚本或 CI，并分成提交时的快速检查和之后的较慢检查。',
    accept: '一条命令能重复运行提交检查；任何一项失败都会阻止合并，并留下执行的命令和日志。',
  },
  'supplement-go-lifecycle-graceful-shutdown': {
    task: '分别让 Handler 超时、Shutdown 报错、worker 报错、资源关闭报错，记录每个清理步骤是否执行以及执行顺序。',
    accept: '监听失败或 Shutdown 失败后，后续清理仍会执行；整个关闭过程有时间上限；最终错误包含每个失败步骤。',
  },
  'supplement-backend-16-config-container': {
    task: '分别测试缺少配置、出现未知配置字段、日志写出密钥、只读文件系统、密钥轮换和内存上限。',
    accept: '配置错误时程序启动就失败；镜像和日志中没有密钥；换密钥时服务不中断；容器使用只读根目录和资源限制时仍能运行。',
  },
  'supplement-backend-16-deploy-restore': {
    task: '分别模拟滚动升级、数据回填中断、不能直接撤销的 contract（删旧结构）步骤、Canary（小流量发布）超出预算，以及从备份恢复。',
    accept: '新旧版本同时运行时没有数据格式冲突；迁移中断后可以继续；发布指标超标时能停止或回退；恢复后的数据和应用检查都达到 RTO（恢复时间）与 RPO（可接受数据损失）目标。',
  },
  'supplement-backend-16-release-gates': {
    task: '让 HTTP 202 很快返回成功，同时分别停止 Worker、阻塞 outbox、丢失回执和积压 reconcile（结果核对）任务，检查 Canary 发布能否发现问题以及如何恢复。',
    accept: '接口返回成功不能掩盖后台任务尚未完成；所有阈值都来自带版本号的 SLO 配置；超过阈值时明确阻止发布，并按情况选择 rollback（回退）或 roll-forward（继续修复后发布）。',
  },
  'supplement-go-ai-01': {
    task: '运行企业实验，分别给模型服务返回正常结果、超时和格式错误的结果，检查程序怎样处理。',
    accept: 'Provider（模型服务）可以替换；超时后会停止工作；错误保留原有类别，不会伪装成成功结果。',
  },
  'supplement-go-ai-02': {
    task: '运行四组固定输入：合法结果、未知字段、置信度超出范围、缺少理由。',
    accept: '只有合法的 decision（决策结果）通过；其余输入都 fail closed（按失败处理）。',
  },
  'supplement-go-ai-03': {
    task: '先完成实验里的租户加请求编号去重，再同时重发相同请求，并试一次相同编号、不同输入。',
    accept: '实验能证明同一租户的重复请求只建一个任务、不同输入报冲突、跨租户不混淆；真实服务还须核对登录用户、操作、执行设置和查看权限。',
  },
  'supplement-go-ai-04': {
    task: '分别调用合法相对路径、试图跳出允许目录的路径、未注册工具和其他租户的工具。',
    accept: '只有已注册且有权限的调用会成功；拒绝结果留有审计记录，且不会泄露文件内容。',
  },
  'supplement-go-ai-05': {
    task: '让两个 worker 同时申请领取同一任务，再让旧 worker 在任务被接管后提交旧 fence（执行许可编号）。',
    accept: '只有一个 worker 能领取任务；旧 worker 不能用旧 fence 完成 step（任务步骤）；取消状态可以查询。',
  },
  'supplement-go-ai-06': {
    task: '读取前三个事件后断开连接，用最后收到的事件 ID 重连，再检查后续事件。',
    accept: '事件顺序正确，没有重复或丢失；断线后会结束对应的 goroutine（后台运行的任务）。',
  },
  'supplement-go-ai-07': {
    task: '分别运行正常、格式错误、超时和越权的四类固定评测输入。',
    accept: '能按 run_id 查清每次结果；记录中没有敏感原文；安全检查失败会阻止后续发布。',
  },
  'supplement-go-ai-08': {
    task: '运行完整的企业实验，读每个测试名，并说出这个测试对应的线上故障风险。',
    accept: '模型、工具、重复请求处理、租户隔离、fence、事件、审计和 eval（评测）测试全部通过。',
  },
};

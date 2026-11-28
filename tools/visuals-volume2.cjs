module.exports = {
  'chapter-9': {
    type: 'sequence', title: '创建账单请求怎么进来', nodes: [
      { label: '核实来人', detail: '先由认证环节核实身份，得到可信的租户和用户编号。' },
      { label: '检查请求', detail: '限制正文大小，拒绝未知字段，再检查字段值。' },
      { label: '判断权限', detail: '处理器把身份和请求交给业务层，由业务层判断能否创建。' },
      { label: '返回结果', detail: '成功返回账单，失败返回对应的状态和错误码。' },
    ],
  },
  'supplement-go-io-boundaries': {
    type: 'sequence', title: '接收数据要有边界', nodes: [
      { label: '先设上限', detail: '在解析 JSON 前限制可读取的字节数。' },
      { label: '分段读取', detail: '每次读取都处理拿到的数据和同时返回的错误。' },
      { label: '检查写入', detail: '写入可能只完成一部分，复制时要检查错误和总量。' },
      { label: '关闭资源', detail: '拿到需要关闭的文件或响应体后，明确安排关闭。' },
    ],
  },
  'supplement-go-http-client-server': {
    type: 'branch', title: '收到响应就成功了吗', nodes: [
      { label: '请求结果如何', detail: '带超时发送请求，再分别看传输错误和状态码。' },
      { label: '传输失败', detail: 'Do 返回错误时，按网络或超时问题处理。' },
      { label: '状态成功', detail: '状态码为 2xx 时，在上限内读取正文并关闭。' },
      { label: '状态失败', detail: '非 2xx 是 HTTP 失败，限制错误正文大小并关闭。' },
    ],
  },
  'supplement-go-httptest-contract': {
    type: 'roles', title: '两种 HTTP 测试', nodes: [
      { label: '检查接口', detail: '测试应断言状态码、内容类型和稳定的 JSON 字段。' },
      { label: '直接测处理器', detail: 'NewRequest 和 NewRecorder 可快速检查单个处理器。' },
      { label: '走完整路由', detail: 'NewServer 让请求经过客户端、路由和真实 HTTP 传输。' },
      { label: '收尾', detail: '测试结束后关闭临时服务和响应正文。' },
    ],
  },
  'supplement-backend-09-authn-oidc': {
    type: 'sequence', title: '令牌怎样变成可信身份', nodes: [
      { label: '安全接收', detail: '只在加密连接和可信代理边界后接收凭证。' },
      { label: '核验令牌', detail: '检查签名算法、签发方、接收方和有效时间。' },
      { label: '找到公钥', detail: '按密钥编号查公钥，未知编号只做有限刷新。' },
      { label: '建立身份', detail: '全部验证通过后才生成可信身份，否则返回 401。' },
    ],
  },
  'supplement-backend-09-object-authz': {
    type: 'branch', title: '登录后能看这笔账吗', nodes: [
      { label: '能否操作', detail: '按当前身份、操作和这笔账的状态重新判断权限。' },
      { label: '允许', detail: '权限通过后才返回账单或执行修改。' },
      { label: '拒绝', detail: '按既定规则返回 403 或 404，且不泄露账单内容。' },
      { label: '权限变化', detail: '降权、移出租户或账单转移后，旧许可不能继续用。' },
    ],
  },
  'supplement-backend-09-http-boundary': {
    type: 'sequence', title: '请求进来与服务关停', nodes: [
      { label: '辨别来源', detail: '只采信名单内代理提供的转发地址。' },
      { label: '统一检查', detail: '分配请求编号，并检查内容类型、大小和处理时限。' },
      { label: '停止接新请求', detail: '关服时先撤下可接流量状态，再限时等待普通请求。' },
      { label: '单独清理长连接', detail: 'SSE 和已接管连接要按各自规则通知和清理。' },
    ],
  },
  'chapter-10': {
    type: 'roles', title: '创建账单谁负责什么', nodes: [
      { label: '创建一笔账', detail: '一次请求从 HTTP 入口进入，经业务判断后写入数据库。' },
      { label: '处理器', detail: '读取请求和可信身份，并把业务结果翻译成 HTTP 响应。' },
      { label: '业务层', detail: '检查权限和业务规则，安排需要一起完成的写入。' },
      { label: '数据层', detail: '只提供当前操作需要的读写能力，并返回读写错误。' },
    ],
  },
  'supplement-backend-10-tenant-defense': {
    type: 'sequence', title: '每层都带租户范围', nodes: [
      { label: '取得租户', detail: '租户编号来自验证后的身份，不信请求自己填写的值。' },
      { label: '限定读写', detail: '数据层的查询、更新和删除都要带租户条件。' },
      { label: '限定关联', detail: '唯一约束和关联关系也包含租户编号。' },
      { label: '交叉验证', detail: '用数据库权限和集成测试检查跨租户访问。' },
    ],
  },
  'chapter-11': {
    type: 'branch', title: '同一请求又来了', nodes: [
      { label: '请求是否已有记录', detail: '用租户、用户、操作和请求编号原子认领。' },
      { label: '第一次', detail: '在同一事务中记下处理中状态和请求内容指纹。' },
      { label: '内容相同', detail: '核对请求者后查已有进度或稳定的结果位置。' },
      { label: '内容不同', detail: '同一范围和编号对应不同内容时返回 409。' },
    ],
  },
  'supplement-backend-11-transaction-helper': {
    type: 'branch', title: '提交时断线怎么办', nodes: [
      { label: '事务结果如何', detail: '几项必须一起成功的写入共用同一个事务。' },
      { label: '业务写入失败', detail: '回滚事务，释放连接并返回错误。' },
      { label: '提交已确认', detail: '记录稳定结果，之后重复请求可查询它。' },
      { label: '提交结果不明', detail: '先查幂等记录，不能直接再做一次可能重复的写入。' },
    ],
  },
  'supplement-backend-11-isolation-locks': {
    type: 'branch', title: '更新零行代表什么', nodes: [
      { label: '账单和版本对吗', detail: '先在可信租户和主人范围内查账单，再核对预期版本。' },
      { label: '找不到或越界', detail: '统一返回找不到，不透露别人的账单是否存在。' },
      { label: '版本已改变', detail: '返回版本冲突，让旧修改不能覆盖新结果。' },
      { label: '锁后仍异常', detail: '已锁住却更新零行或多行，要报内部一致性错误。' },
    ],
  },
  'supplement-backend-11-connection-pool': {
    type: 'sequence', title: '算清数据库连接数', nodes: [
      { label: '算总预算', detail: '每个服务副本的连接上限要合并计算，不能只看一个副本。' },
      { label: '设置连接池', detail: '限制最大连接、空闲连接和使用时间，并错开轮换。' },
      { label: '限时查询', detail: '查询带取消和截止时间，避免长期占住连接。' },
      { label: '及时归还', detail: '结果集、语句和事务在各条路径都要关闭。' },
    ],
  },
  'supplement-backend-11-outbox-inbox': {
    type: 'sequence', title: '账单与消息怎样衔接', nodes: [
      { label: '一起记账', detail: '账单和待发送消息记录在同一事务内写入。' },
      { label: '认领发送', detail: '发送者限量认领消息，失败后安排再次尝试。' },
      { label: '接收去重', detail: '接收者在本地事务中记下消息编号并完成操作。' },
      { label: '检查重放', detail: '失败消息重放时仍要检查权限和事件顺序。' },
    ],
  },
  'chapter-12': {
    type: 'branch', title: '读账单时缓存怎么用', nodes: [
      { label: '缓存返回什么', detail: '先区分找到、明确不存在和缓存故障。' },
      { label: '找到', detail: '核对缓存版本，并对这笔账执行当前读取权限检查。' },
      { label: '不存在', detail: '再查数据库，查到后同样检查这笔账的读取权限。' },
      { label: '缓存故障', detail: '进入有记录的降级或拒绝路径，不能伪装成普通未命中。' },
    ],
  },
  'chapter-13': {
    type: 'branch', title: '同时处理名额满了吗', nodes: [
      { label: '还有空位吗', detail: '执行门只限制同时运行的任务数。' },
      { label: '有空位', detail: '取得名额后再检查取消状态，然后执行任务。' },
      { label: '已满', detail: '立即返回稳定的过载错误，由调用方按预算决定重试。' },
      { label: '执行结束', detail: '完成或取消后都要归还名额。' },
    ],
  },
  'supplement-backend-13-worker-pool': {
    type: 'branch', title: '任务队列能接收吗', nodes: [
      { label: '提交时是什么状态', detail: '固定人数的处理者从有容量上限的队列取任务。' },
      { label: '有空位', detail: '明确告知已接收，并让处理者按规则执行。' },
      { label: '队列已满', detail: '返回队列满，不无限保存等待的任务。' },
      { label: '正在停止', detail: '协调提交和关闭入口，返回已停止且不向关闭的通道发送。' },
    ],
  },
  'supplement-backend-13-resilience': {
    type: 'roles', title: '请求多时各管什么', nodes: [
      { label: '下游变慢', detail: '入口要控制进入速度、并发数和等待数。' },
      { label: '限速', detail: '令牌桶限制一段时间内的请求速度和突发量。' },
      { label: '限并发与排队', detail: '执行门限制同时工作数，有限队列限制等待数。' },
      { label: '重试与暂停', detail: '只在统一预算内重试可安全重复的错误，持续故障时暂停普通请求。' },
    ],
  },
  'chapter-14': {
    type: 'branch', title: '页面断线后账单怎样走', nodes: [
      { label: '发生了什么', detail: '账单消息订阅和后台账单处理是两件独立的事。' },
      { label: '页面断线', detail: '结束这条消息订阅并清理连接，账单处理继续。' },
      { label: '权限变化', detail: '重新检查这笔账的读取权限，不再允许时断开订阅。' },
      { label: '明确取消', detail: '只有调用指定账单的取消接口才改变后台状态。' },
    ],
  },
  'supplement-backend-14-stream-slow-client': {
    type: 'branch', title: '页面接不住消息时', nodes: [
      { label: '还能继续发送吗', detail: '订阅只发送已授权的这笔账的事件，并按编号续传。' },
      { label: '接收正常', detail: '发送事件和心跳，让页面知道连接仍在。' },
      { label: '接收太慢', detail: '限制待发送消息量，不能为一个页面无限占内存。' },
      { label: '连接断开', detail: '停止向该连接写入并清理订阅，后台账单处理不因此取消。' },
    ],
  },
  'chapter-15': {
    type: 'roles', title: '账单变慢查哪里', nodes: [
      { label: '同一笔慢账', detail: '用请求编号和运行编号把不同线索连起来。' },
      { label: '日志', detail: '查某一刻发生的错误或状态变化。' },
      { label: '指标', detail: '看一段时间内延迟和失败是否升高。' },
      { label: '调用追踪', detail: '看同步调用每一步耗时；恢复后的新尝试要单独关联。' },
    ],
  },
  'supplement-go-benchmark-profile-trace': {
    type: 'sequence', title: '先量时间再改代码', nodes: [
      { label: '固定条件', detail: '准备相同输入和环境，不把准备时间算进被测循环。' },
      { label: '重复计时', detail: '基准测试记录耗时和内存分配。' },
      { label: '寻找热点', detail: '性能采样找计算或等待热点，再回源码确认。' },
      { label: '对比前后', detail: '在同样条件下复测，分开说明采样与运行过程的结论。' },
    ],
  },
  'supplement-backend-15-observability-slo': {
    type: 'sequence', title: '后台任务完成才算数', nodes: [
      { label: '确定范围', detail: '固定要统计的任务、排除规则、时间窗口和配置版本。' },
      { label: '数完成结果', detail: '到期限仍未结束的任务不能算成功。' },
      { label: '量完成时间', detail: '从接收任务量到最终结果，并观察中位数和较慢的一段。' },
      { label: '决定放行', detail: '样本或快照不足就报证据不足，指标超限就阻止发布。' },
    ],
  },
  'chapter-16': {
    type: 'sequence', title: '发布前到出错后', nodes: [
      { label: '准备版本', detail: '分开普通配置和密码，记录可追溯的构建与镜像信息。' },
      { label: '渐进改库', detail: '先增加兼容结构并回填，验证稳定后才删除旧结构。' },
      { label: '监测上线', detail: '用接流量状态和业务指标判断新版本是否健康。' },
      { label: '选择恢复', detail: '旧程序能否回退取决于数据库兼容性和已写入的数据。' },
    ],
  },
  'supplement-go-daily-tooling-gate': {
    type: 'sequence', title: '每次提交检查什么', nodes: [
      { label: '查格式', detail: '先用 gofmt 统一格式并检查是否还有差异。' },
      { label: '查可疑代码', detail: '用 go vet 查常见问题，仍保留人工审查。' },
      { label: '跑功能测试', detail: '用 go test 检查本次覆盖到的功能。' },
      { label: '查并发与依赖', detail: '关键并发包跑竞态检查，并检查已知依赖风险。' },
    ],
  },
  'supplement-go-lifecycle-graceful-shutdown': {
    type: 'sequence', title: '服务关闭的次序', nodes: [
      { label: '停止接入', detail: '收到关服信号后先停止接收新请求。' },
      { label: '等待普通请求', detail: '限时等待普通 HTTP 请求结束。' },
      { label: '通知其他工作', detail: '长连接和后台处理者要单独通知并等待。' },
      { label: '清理并报错', detail: '按资源创建的反顺序清理，汇总每个失败步骤。' },
    ],
  },
  'supplement-backend-16-config-container': {
    type: 'sequence', title: '密码怎样进入服务', nodes: [
      { label: '固定来源', detail: '规定配置来源顺序，并在启动时拒绝错误配置。' },
      { label: '引用密码', detail: '程序通过秘密引用取值，不把明文放进仓库或镜像。' },
      { label: '遮住输出', detail: '日志、崩溃信息和指标都不能露出敏感值。' },
      { label: '检查运行', detail: '验证换密钥、只读文件系统和资源限制下的运行。' },
    ],
  },
  'supplement-backend-16-deploy-restore': {
    type: 'sequence', title: '改数据库后怎样恢复', nodes: [
      { label: '先兼容', detail: '先增加新结构，让新旧程序都能处理数据。' },
      { label: '再回填', detail: '分批补数据，支持暂停、重跑和校验。' },
      { label: '观察发布', detail: '指标超标时先移走异常实例，再按迁移进度决定回退。' },
      { label: '最后清理', detail: '确认稳定且恢复演练通过后，才删旧结构。' },
    ],
  },
  'supplement-backend-16-release-gates': {
    type: 'sequence', title: '上线前逐层检查', nodes: [
      { label: '查局部规则', detail: '单元和业务测试检查权限与业务结果。' },
      { label: '查完整接口', detail: 'HTTP 测试检查字段、状态码和错误码。' },
      { label: '查真实依赖', detail: '用数据库、缓存和消息系统验证组合及迁移兼容。' },
      { label: '查发布指标', detail: '并发、安全、后台任务和版本化指标超限时阻止发布。' },
    ],
  },
  'supplement-go-ai-01': {
    type: 'branch', title: '模型调用返回什么', nodes: [
      { label: '模型有回应吗', detail: '请求编号、取消信号和截止时间传到模型接口。' },
      { label: '按时成功', detail: '得到有效回复后再交给后续检查。' },
      { label: '超时或取消', detail: '停止等待并返回对应错误，释放占用的请求资源。' },
      { label: '其他失败', detail: '空回复、请求过多、服务错误和格式错误分别归类。' },
    ],
  },
  'supplement-go-ai-02': {
    type: 'branch', title: '模型给的 JSON 能用吗', nodes: [
      { label: '内容合规则吗', detail: '解析时拒绝额外字段和一个 JSON 后的多余内容。' },
      { label: '内容合法', detail: '服务端确认选项、范围和必填项后才继续。' },
      { label: '解析失败', detail: '返回错误，不调用工具也不写入数据。' },
      { label: '校验失败', detail: '同样按失败处理，不能因为 JSON 可解析就放行。' },
    ],
  },
  'supplement-go-ai-03': {
    type: 'branch', title: '创建任务请求重复了', nodes: [
      { label: '请求编号见过吗', detail: '按租户、登录用户、操作和请求编号限定同一任务。' },
      { label: '第一次来', detail: '建立任务并记下输入和执行设置。' },
      { label: '内容一样', detail: '先重查当前用户的查看权限，再返回已有任务。' },
      { label: '内容不同', detail: '同一编号对应不同输入或设置时返回冲突。' },
    ],
  },
  'supplement-go-ai-04': {
    type: 'branch', title: '模型建议用工具', nodes: [
      { label: '允许这次调用吗', detail: '服务端核对工具名、参数、路径、租户和任务编号。' },
      { label: '全部允许', detail: '只执行已登记且在权限范围内的工具调用。' },
      { label: '工具不认识', detail: '拒绝模型临时提出的工具名。' },
      { label: '参数越界', detail: '拒绝并记审计记录，错误中不泄露目标内容。' },
    ],
  },
  'supplement-go-ai-05': {
    type: 'branch', title: '旧执行者还能写吗', nodes: [
      { label: '代号还是当前的吗', detail: '每次接手任务都增加执行代号。' },
      { label: '当前代号', detail: '完成时核对代号和状态，符合条件才保存结果。' },
      { label: '过期代号', detail: '旧执行者恢复后提交的结果必须拒绝。' },
      { label: '任务已取消', detail: '取消状态可查询，不能当作仍在运行而写入。' },
    ],
  },
  'supplement-go-ai-06': {
    type: 'sequence', title: '重连后补哪些消息', nodes: [
      { label: '记住已收编号', detail: '页面保存同一任务内最后确认的事件编号。' },
      { label: '带编号重连', detail: '重连时把最后确认编号交给服务端。' },
      { label: '只补后续', detail: '服务端按顺序发送该编号之后的事件。' },
      { label: '断线清理', detail: '连接结束就停止等待和写入，并清理对应工作。' },
    ],
  },
  'supplement-go-ai-07': {
    type: 'roles', title: '一次回答留下什么记录', nodes: [
      { label: '按任务查原因', detail: '通过任务编号关联结果、运行信息和评测记录。' },
      { label: '输入摘要', detail: '只记录可核对的摘要，不保存敏感原文。' },
      { label: '版本信息', detail: '记录数据集、提示词和模型服务版本。' },
      { label: '安全结果', detail: '安全检查单独决定是否阻止发布，不能被平均分掩盖。' },
    ],
  },
  'supplement-go-ai-08': {
    type: 'sequence', title: '交付前查关键风险', nodes: [
      { label: '查基础功能', detail: '模型和工具的正常路径要通过功能测试。' },
      { label: '查同时请求', detail: '重复创建、租户隔离和旧执行者写入要经并发检查。' },
      { label: '查故障安全', detail: '验证超时、越权、断线恢复和审计记录。' },
      { label: '看真实边界', detail: '本地假模型只验证应用行为，不能证明真实服务的稳定性。' },
    ],
  },
};

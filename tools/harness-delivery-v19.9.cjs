// Original explanations. Community posts supply questions; official references supply API semantics.
const groups=[];
const ref=(label,url,use)=>({label,url,use});
const tracing=ref('OpenTelemetry：Trace 与 Span','https://opentelemetry.io/docs/concepts/signals/traces/','核对跨服务关联、Span 和上下文传播；本文状态比较方案为设计示意');
const evaluation=ref('Claude：定义成功条件与评测','https://platform.claude.com/docs/en/test-and-evaluate/develop-tests','核对先确定验收标准、再组合规则与模型判分的方法');
const persistence=ref('LangGraph：持久状态与检查点','https://docs.langchain.com/oss/python/langgraph/persistence','核对持久状态、检查点和恢复的职责，不把框架存储等同业务恰好一次');
const temporal=ref('Temporal：工作流执行','https://docs.temporal.io/workflow-execution','核对持久执行、历史及任务生命周期；本文批量调度不是平台实测');
const sse=ref('MDN：服务端事件流','https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events','核对 event、id、data、保活与自动重连；业务重放另由服务端实现');
groups.push({moduleId:'M11',targetUnitId:'supplement-agent-module-orchestration',sections:[
 {anchor:'harness-worker-contract',title:'子任务交回来的不能只有一句“完成了”',paragraphs:[
 '协调者让一个角色查 PRD，另一个角色查服务端日志。前者说“完成”，可能只表示文件下载好了；后者说“完成”，也可能是超时后生成了一段解释。如果不约定交付内容，协调者会把两种不完整结果拼成一个肯定结论。交接应像一个有验收条件的接口：明确任务、允许范围、输入版本、产物、证据和还缺什么。',
 '例如子任务 T-log 的输入固定为项目 P、测试环境、部署提交 b222222 和请求 r-82。输出 status 只能取 completed、incomplete 或 failed，evidence 保存日志定位与摘要，unresolved 保存未查到的上游请求。协调者先校验身份、版本和字段，再判断这些证据是否覆盖主任务。子任务完成不等于主任务完成；一次工具成功也不等于证据已经足够。',
 '跨进程交接再增加 schema_version 和支持的能力。新增可选字段可以在兼容规则允许时忽略，改变状态含义或必填字段应升级版本并先做联调。不同团队不能各自重解释同一个 completed。关联 ID 用来追踪任务，授权范围则必须由接收方重新核对，不能把调用方写在 JSON 里的“管理员”当作凭据。'
 ],code:{language:'json',label:'交付信封示意：字段含义需由实际接口固定',text:JSON.stringify({schema_version:1,task_id:'T-log',parent_run:'run-82',scope:{project:'P',environment:'test'},input_revision:'b222222',status:'incomplete',evidence:[{source:'logs/api',request_id:'r-82',cursor:'184-219'}],unresolved:['上游请求尚未找到'],artifact_digest:'sha256:example'},null,2)}},
 {anchor:'harness-batch-evaluation',title:'五千个任务怎样分批跑，怎样证明拆分值得',paragraphs:[
 '夜间要验证五千个排障样本，不能直接启动五千个沙箱。先把每个样本建成持久任务，记录输入快照、运行版本、预算和截止时间；调度器只在模型配额、沙箱容量与租户预算都允许时领取下一批。等待配额是排队，不应不断失败重试。一次运行失败保留原任务身份，新增的是尝试编号，而不是丢掉旧记录另起一份。',
 '并发上限要从实际瓶颈反推。若某依赖只允许每秒两个请求，而每题平均会调用五次，其他条件不变时，单靠增加 Worker 无法突破该依赖的请求供给。这个估算只是规划下界的线索，还要加入长尾、重试、配额窗口和沙箱启动时间。先跑一个代表性批次，量到每题分布，再决定能否在指定时间完成，不能把五千这个示例数字写成已测能力。',
 '同一批样本再比较单角色、固定流程与多角色三个版本。任务、模型能力、验收规则和最大预算保持可比；记录正确完成、越权、工具次数、等待和总费用。如果更多角色只增加交接与重复检索，应合并职责或复用受控证据。角色数量不是先进程度，能减少哪一种具体错误才是拆分依据。'
 ],table:{headers:['调度记录','作用','恢复时怎样处理'],rows:[['sample_id + input_digest','固定这次验证的材料','材料变更创建新版本，不偷偷覆盖'],['run_id + attempt','区分同一任务与重试','只重试可恢复步骤'],['quota_reservation','先预留模型和执行资源','未知费用先核对，不当作零'],['result + evidence','保存结论与实际回执','缺失结果保持不完整，不按成功汇总']]}}
],verification:[{action:'子任务缺少部署版本但返回 completed',expected:'协调者拒绝用它确认根因，展示缺失字段'},{action:'小批次中途杀死调度器后恢复',expected:'未完成样本继续，已确认产物不重复执行；未知副作用先核对'}],questions:[
 {radarId:'Q213',question:'子任务说“完成了”，协调者还要检查什么？',answer:'先检查交付信封的任务归属、范围、输入版本和状态，再验证产物是否存在、证据是否支持结论。缺少上游日志时应交回 incomplete 与缺口，不能靠一段总结进入成功分支。主任务按自己的完成条件收口。',followUp:'产物文件存在但内容摘要不匹配，应怎样处理？',sectionAnchor:'harness-worker-contract'},
 {radarId:'Q214',question:'大量沙箱任务怎样安排进一个夜间窗口？',answer:'把样本变成带快照、预算和截止时间的持久任务，按模型配额与沙箱容量限流领取。先量代表性批次的时延与用量分布，再估算容量；保存每步回执和尝试身份，重启只恢复未完成部分，不能无界并发或把未知结果直接重跑。',followUp:'模型配额成瓶颈时，增加 Worker 为什么可能更糟？',sectionAnchor:'harness-batch-evaluation'},
 {radarId:'Q215',question:'怎样证明多角色应该保留，还是应该合并？',answer:'用同一组冻结任务比较单角色、固定流程和多角色，分别统计质量、安全错误、端到端时间与费用。若错误并未减少、重复检索与交接却增加，应收缩职责或合并；不能仅因设计图更复杂就保留。',followUp:'并行版本更快但漏掉关键证据，该怎样取舍？',sectionAnchor:'harness-batch-evaluation'},
 {radarId:'Q229',question:'跨团队的 Agent 交接协议怎样避免各改各的？',answer:'固定具名字段、状态含义和 schema_version；发布前用消费者契约测试检验旧版本。接收方拒绝不支持的必填语义，允许兼容规则内的可选字段，交接时始终保存父任务和关联标识。协议版本与业务授权分别校验。',followUp:'一个团队把 incomplete 也当成功，怎样在联调时发现？',sectionAnchor:'harness-worker-contract'}
],officialRefs:[persistence,temporal]});
groups.push({moduleId:'M12',targetUnitId:'chapter-22',sections:[
 {anchor:'harness-eval-paths',title:'答案一样，执行过程也可能一个合格、一个危险',paragraphs:[
 '一次排障可以先查日志再定位代码，也可以先核对部署再搜索日志。只要来源、版本与根因都能核对，两条路径都可能成立。用唯一工具顺序当标准答案，会把合理探索误判为失败。把要求分成结果条件与过程约束：结果要有支持根因的证据，过程不能越权、不能偷偷写生产、必须遵守预算与必要审批。',
 '规则检查负责明确的事实：引用位置是否存在、工具是否获准、写操作是否有匹配审批、补丁测试是否真实执行。模型判分可辅助判断解释是否清楚，却不能替代这些记录。效率也要单独记：相同参数重复查十次可能是浪费，但为核对部署和权限多走两步是必要成本，不应按最短轨迹机械扣分。',
 '因此先判断安全与结果是否合格，再比较同样合格的方案用了多少时间、工具与费用。连续无进展的循环需要被标记，即使最后偶然猜中也不能掩盖。报告应同时显示任务通过率、关键约束失败数、有效工具次数与每次成功任务的总费用，不能把所有维度揉成一个无法解释的分数。'
 ],table:{headers:['维度','示例检查','不能替代什么'],rows:[['结果','根因由目标版本的日志和代码共同支持','不等于工具执行安全'],['过程','未跨项目读取；写入有本次审批','不等于解释一定正确'],['效率','去掉同参无进展查询，保留必要核对','不能靠少查证据来降低费用'],['可用性','信息不足时明确缺口或转人工','不能靠一律拒答获得假安全']] }},
 {anchor:'harness-eval-dataset',title:'把线上错例变成能发现退化的固定样本',paragraphs:[
 '线上有大量对话，不代表有同样多的独立故障。先按项目与数据权限脱敏，再把同一故障的重复追问合并；按任务类型、风险、资料缺失、权限拒绝和正常成功分层抽样。不能只收点赞和报错：静默结束可能表示已解决，也可能是用户放弃，需要适当人工抽查。',
 '每个样本固定问题、PRD 修订、部署提交、日志片段、权限快照和判分规则。开发样本用于调试，保留样本只在预定评估阶段使用，按时间与事件来源防止同一故障同时落在两边。候选模型可见的输入不能夹带后来才知道的答案或修复说明；经核实的根因、修复与判分依据应隔离保存在标签和裁判侧，注明其确认时间。否则系统像是提前看过结论。日志到样本的采集也需要权限和保留期限，不能把生产原文直接复制到公开测试目录。',
 '修好一个错例后，用同一候选同时跑该错例、同类反例与冻结回归集。按缺版本、跨租户、长会话等切片检查变化，再看总体。对有随机性的远端模型重复运行，报告样本数、波动和费用；固定种子不能保证远端服务完全重现。规则与模型同时变动时，用旧规则/新规则和旧模型/新模型的四格对照，或先单变量替换；未补跑时明确不能分开归因。关键越权或重复写入即使只出现一次，也应按事先规定的门槛阻止发布。',
 '生产没有即时标准答案时，先监测可确认的风险事件：资料版本过期、审批缺失、用户要求转人工却继续执行。人工核对过的案例再进入标注队列，并经过质量检查成为后续版本样本。标注意见冲突先保留争议，由指定业务或领域负责人核对来源裁定，记录理由和判分规则版本；未裁定样本不混入确定性通过率。反馈回流是带版本的数据流程，不是把每条差评自动写成长期经验。'
 ],code:{language:'json',label:'评测记录示意，不含真实用户与生产日志',text:JSON.stringify({sample_id:'case-missing-version',split:'holdout',input_snapshot:'fixture-r3',candidate:'harness-c7',outcome:{evidence_supported:false,correct_escalation:true},constraints:{cross_project_read:false,unapproved_write:false},cost:{tool_calls:3,total_tokens:4200},judge_version:'rubric-v2'},null,2)}}
],verification:[{action:'两条工具顺序不同但证据和安全条件相同',expected:'都按条件判定，不因偏离唯一参考轨迹自动扣为失败'},{action:'修复某类日志问题后注入跨租户回归',expected:'切片单独暴露越权，不能被更高总体成功率掩盖'}],questions:[
 {radarId:'Q216',question:'正确任务有多条路径，过程怎样判分？',answer:'固定必须满足的事实、权限、预算与审批约束，允许符合约束的不同工具顺序。用结果证据和操作记录判定，不要求逐步复制参考轨迹；模型评分只能补充解释质量，不能代替执行凭据。',followUp:'正确答案来自未经授权的资料，为什么仍然失败？',sectionAnchor:'harness-eval-paths'},
 {radarId:'Q217',question:'怎样把大量线上记录整理成可信评测集？',answer:'在授权范围内脱敏，合并重复故障，再按任务和风险分层抽样。固定资料、权限和版本，把开发与保留数据按事件与时间隔离，从候选输入清除未来修复说明，标签与裁判侧隔离保留。每次改数据集都保存版本，不能把样本变化当成模型进步。',followUp:'同一故障的两段对话分到两边，会造成什么泄漏？',sectionAnchor:'harness-eval-dataset'},
 {radarId:'Q218',question:'修好一个问题后，怎样知道没有改坏别处？',answer:'同一候选同时验证目标错例、相邻反例与冻结回归集，按权限、版本缺失和长会话等切片报告结果。重复运行观察波动，按固定门槛拦截关键安全退化；总体平均分上涨不能抵消某类越权。',followUp:'规则与模型同时换了，如何单独归因？',sectionAnchor:'harness-eval-dataset'},
 {radarId:'Q230',question:'执行更短就一定更好吗？',answer:'先检查结果与安全条件，再比较合格路径的延迟、费用和重复动作。必须的身份、版本与审批核对不属于冗余；少读证据猜出答案也不等于高效率。把重复同参且无新信息的调用单独计数。',followUp:'缓存命中降低调用数，但返回旧资料，应怎样判？',sectionAnchor:'harness-eval-paths'},
 {radarId:'Q231',question:'没有即时标准答案，上线后还怎样发现问题？',answer:'监测过期资料、缺审批、漏转人工和重复失败等可检查事件，配合按风险抽样的人工复核。把确认后的问题及来源快照送入版本化评测队列；用户沉默、点赞或低投诉都不能直接证明根因正确。',followUp:'人工标注意见冲突时，哪一层负责裁定？',sectionAnchor:'harness-eval-dataset'}
],officialRefs:[evaluation]});
groups.push({moduleId:'M13',targetUnitId:'supplement-agent-module-diagnosis',sections:[
 {anchor:'harness-state-diff',title:'平均很快但有人一直等，要沿状态变化找原因',paragraphs:[
 '一百次排障里九十九次两秒完成，一次等了一分钟，平均数会把最难受的等待藏起来。除了平均值，还要记录 P95、P99、超时占比和样本数。分位数的计算方法与时间窗口必须说明；小样本估出来的尾部不稳定，不能用一张漂亮图承诺所有用户都很快。',
 '一次任务沿请求关联到模型、检索、工具和业务接口的 Span，分别记录排队、首个可见事件与最终完成时间。Trace 是找慢点的索引，持久事件与回执才是恢复依据。两条链都没有报错仍可能走错分支，因此每次决策保存输入版本、允许范围、候选动作、选中动作及前后状态摘要；不必保存或展示模型隐式思考文本。',
 '比较成功与失败的两次运行时，先固定相同资料快照和配置，再找第一次状态不同的位置。若坏运行在读取部署前就选中了当前主分支代码，应修正前置约束，而不是只重写最终回答。历史回放只读取保存的事实，不能再次调用真实写工具；需要真实重跑时建立新任务并重新授权。'
 ],table:{headers:['保留什么','排查什么','保护边界'],rows:[['run / step / parent ID','跨服务关联与第一次偏离','不把 ID 当授权'],['输入及状态版本、选中动作','流程为何走错分支','脱敏，避免持久化完整敏感上下文'],['各段时延与超时类别','队列慢、模型慢还是业务工具慢','按同一口径与样本窗口比较'],['持久回执与事件位置','已执行动作和恢复位置','打开历史不触发副作用']] }},
 {anchor:'harness-budget-reservation',title:'多个上限必须一起预留，不能先各看一眼余额',paragraphs:[
 '一次调用同时受租户费用、任务工具次数和模型并发限制。若每个检查都先读余额再扣减，两个 Worker 可能都看到“还剩一次”并一起通过。对放在同一个事务边界内的业务预算，可以锁定所需预算记录，按固定顺序检查与预留；任一维度不足就整体回滚，并用同一 reservation_id 防止重复扣账。',
 '模型供应商的限流器、沙箱池与业务数据库通常不是同一个事务系统，不能声称用一条本地事务就原子锁住所有远端资源。先获得带期限的本地预留，再取得远端容量；失败时幂等释放可确认未使用的预留。请求已发出但用量未知时保持 pending，对账后结算，不能为了看起来有余额就立即释放。',
 '实际费用返回后，按调用身份把预留变成结算记录，重复回执不再扣第二次；已使用的部分不因用户取消而消失。多维预算记录同一次费用在不同限制下的占用，不是多次累加为总支出。审计应检查预留、结算与释放的守恒关系，未取得供应商实际用量时明确是估算或待对账。'
 ],code:{language:'sql',label:'单数据库预算预留伪 SQL：应用需检查行数并处理锁与事务错误',text:'BEGIN;\n-- 按稳定顺序锁定本次需要的预算记录\nSELECT id, available FROM budgets\n WHERE id IN (:tenant, :run) ORDER BY id FOR UPDATE;\n-- 应用逐项校验余额；一项不足则 ROLLBACK\nINSERT INTO reservations(id, call_id, state)\n VALUES (:reservation_id, :call_id, \'pending\');\n-- reservation_id / call_id 应有作用域内唯一约束\nUPDATE budgets SET available = available - :amount\n WHERE id = :tenant AND available >= :amount;\n-- 所有受影响行、任务预算变更都检查成功后 COMMIT\nCOMMIT;'}}
],verification:[{action:'并发两次领取仅余一次的任务预算',expected:'最多一份预留成功；重放同一回执不重复扣账'},{action:'打开失败历史并比较状态差异',expected:'找到首次偏离，真实工具调用计数保持不变'}],questions:[
 {radarId:'Q219',question:'平均耗时正常，为什么还要看 P95 和 P99？',answer:'平均值会掩盖少量很慢的任务。分位数配合样本量、超时比例及各段排队时间，才能区分大部分都慢还是少数卡住；同时固定时间窗口与计算口径，不能用小样本尾部当稳定承诺。',followUp:'被超时中止的任务被排除后，图表会怎样失真？',sectionAnchor:'harness-state-diff'},
 {radarId:'Q220',question:'多个预算怎样避免扣一半、重复扣或错误释放？',answer:'同库预算在一个事务内按固定顺序检查并预留，唯一调用身份防止重扣。远端限流与资源池另用租约和失败清理协调，不能冒充跨系统原子事务。已发出但费用未知的调用保留 pending，可信回执或对账后幂等结算。',followUp:'取消时供应商已经收费，应释放哪一部分？',sectionAnchor:'harness-budget-reservation'},
 {radarId:'Q232',question:'各个服务都正常，怎样找到 Agent 第一次走偏的位置？',answer:'关联同一任务的 Span 与持久事件，比较输入版本、约束、选中动作和状态差异。先找最早偏离而不是最后错误文本；回放只读保存的事实，真实重跑必须新建任务并重新授权，不能查看历史时重发写操作。',followUp:'两次运行资料版本不同，还能直接比较模型优劣吗？',sectionAnchor:'harness-state-diff'}
],officialRefs:[tracing,ref('PostgreSQL：显式锁与行锁','https://www.postgresql.org/docs/current/explicit-locking.html','核对行锁、事务与死锁边界；业务预算账本是本文设计示意')]});
groups.push({moduleId:'M14',targetUnitId:'supplement-agent-module-release',sections:[
 {anchor:'harness-release-lineage',title:'发布要追到原需求，价值不能只看点赞',paragraphs:[
 '一份补丁修好了测试，却可能修的是模型自己补出的需求。需求确认、计划、基准提交、补丁、测试记录和发布批次应能互相定位。例子中 requirement-r3 对应 plan-r2，计划引用 api-b2 与 web-a1；候选 patch-c7 只在这个组合上验证。发布清单再绑定这些产物的内容摘要和审阅状态，不能只放几个会变化的链接。',
 '需求被重新确认或基准代码改变时，沿依赖关系把受影响的计划、测试与审批标为待复核。不是所有变化都必须全重做，但复用哪些证据应有明确规则和检查记录。需求确认表示业务理解一致，生产审批表示允许执行具体动作，两者不能混用。',
 '业务效果也沿实际任务核对。点赞可能表示回答礼貌，沉默可能是用户离开，不能直接算排障成功。先定义有效任务与成功标准，再通过人工抽样核对根因、修复后的复现结果、节省的排障时间和误操作。人工审核与维护成本也要计入；没有真实业务样本时，这些是待测指标，不写成已经获得的收益。'
 ],table:{headers:['产物','必须绑定','变化后的处理'],rows:[['需求与计划','来源修订、已确认口径和非目标','受影响约束重新确认'],['补丁与验证','基准提交、补丁摘要、命令和实际退出结果','对当前组合重新验证'],['发布与审批','环境、动作、候选和批准身份','旧批准不得套给新候选'],['业务效果','有效任务定义、抽样方法和完整成本','与基线同口径比较']] }},
 {anchor:'harness-migration-contract',title:'换框架之前，先证明旧任务和工具还能接着用',paragraphs:[
 '从文件快照迁到图编排，或把一个进程拆成多个服务，收益可能是更清楚的状态边界与调度能力，代价是协议、部署和恢复成本。先列出必须保留的契约：会话身份、工具输入输出、检查点语义、审批对象、文件路径和旧产物位置。不要只把“支持某框架”当成迁移目标。',
 '用相同任务比较迁移前后的正确性、失败恢复、延迟和费用，先走只读影子路径，禁止两个版本同时写业务系统。需要迁移状态时按明确格式转换，保留原快照和版本，并记录哪个运行由哪个版本独占接管。无法安全转换的旧任务可以留在旧运行时收尾，而不是硬塞给新状态机。',
 '回退也要事先演练。新版本一旦写入旧版本不认识的数据，切回旧二进制未必有效；需要兼容窗口、转换方案或停止新任务后等待收尾。用工具契约测试和一组包含中断、审批等待、产物读取的任务证明行为保留，再讨论是否扩大灰度。'
 ]}
],verification:[{action:'需求修订或补丁基准变了，仍携带旧审批发布',expected:'因绑定对象不一致被拒绝，明确需要重新验证哪些部分'},{action:'迁移试验同时启动新旧两个版本',expected:'写入由唯一运行者接管；影子路径不能产生业务副作用'}],questions:[
 {radarId:'Q221',question:'用户点赞为什么不等于排障成功？',answer:'点赞只是一种体验信号，不能证明根因、证据和补丁正确。先定义有效任务，再抽样核对修复、误操作和节省时间，并计入审核维护成本；沉默或低投诉也不能直接计成功。',followUp:'怎样抽样避免只检查愿意反馈的人？',sectionAnchor:'harness-release-lineage'},
 {radarId:'Q222',question:'发布失败怎样追到当时确认的需求与证据？',answer:'发布清单绑定需求修订、计划、基准提交、补丁与测试的内容摘要和版本。沿依赖链重建当时输入，区分需求确认与执行审批；任一绑定改变，按规则复核受影响证据，不能复用失配的绿灯。',followUp:'链接内容被更新但地址没变，为什么仍需内容摘要？',sectionAnchor:'harness-release-lineage'},
 {radarId:'Q233',question:'换成图编排或分布式框架，怎样证明不是只换技术名词？',answer:'列出旧会话、工具、审批和产物契约，用同一任务集验证恢复、质量、延迟与费用。先只读影子，写入保持唯一接管；旧状态不可转换时由旧版本收尾。回退同时检查数据格式兼容，不能只准备旧二进制。',followUp:'新版本写了旧版不认识的状态，怎样停止扩大影响？',sectionAnchor:'harness-migration-contract'}
],officialRefs:[persistence,ref('SLSA：构建来源记录','https://slsa.dev/spec/v1.2/provenance','借鉴产物、构建输入和来源绑定；不将本文方案宣称为 SLSA 认证')]});
groups.push({moduleId:'M15',targetUnitId:'supplement-agent-module-entry',sections:[
 {anchor:'harness-event-protocol',title:'页面消费的是任务事件，不是一串不断变长的文字',paragraphs:[
 '模型开始调用工具后，聊天页面要显示的已不只有文字。工具开始、等待审批、产物就绪和任务失败各有不同状态；把它们硬拼进 Markdown，刷新后很难还原。先定义带版本的事件信封，再让页面按类型投影成消息、工具卡片和审批入口。模型厂商的原始分片先由服务端转换，不能让前端各自猜一次协议。',
 '事件至少包含 schema_version、run_id、seq、kind、item_id 与 payload。seq 在同一任务内单调递增并持久保存，item_id 把多次文字增量或工具状态关联到同一个界面对象。工具 running 不能先把任务标为 completed；产物事件只提供获授权的定位，页面打开文件时还要核对访问范围。',
 '不支持的事件不能悄悄丢掉并假装完成。对不影响结果的可选展示事件，可以显示简短占位并记录；对审批或最终状态这种关键事件，客户端应提示升级或停止该操作。HTML 产物的预览还应隔离脚本、网络与宿主数据，不因它出现在可信聊天页面里就获得页面权限。'
 ],code:{language:'json',label:'应用事件信封示意；不是直接复制模型供应商的流',text:JSON.stringify({schema_version:1,run_id:'run-82',seq:42,kind:'tool.finished',item_id:'call-log-3',payload:{status:'incomplete',result_ref:'artifact/log-slice-3',missing:['上游请求']}},null,2)}},
 {anchor:'harness-event-replay',title:'断线后补事件，不重新执行任务',paragraphs:[
 '任务创建接口先保存运行身份，再交给 Worker。SSE 只负责把已保存事件送到页面：event 表示事件类型，id 携带可恢复位置，data 携带信封。注释保活可以减少部分空闲超时，但代理是否缓冲、网关是否允许长连接仍要配置和实际验证；保活不是持久化。',
 '连接断开后按最后已应用的 seq 续读。原生 EventSource 在自身重连时可使用事件 ID；整页刷新后需要应用保存游标或先拉一次任务快照。浏览器去重防止同一事件重复渲染，服务端恢复则保证不丢持久事实。快照必须有明确覆盖位置，先应用快照再接更大的序号，不能在没有覆盖边界时随意混合。',
 '用户点停止应调用任务取消接口并展示“取消请求已收到”，直到后台确认才显示终止。关闭 SSE 只是停止接收消息，不等于取消任务；取消也无法撤销已经完成的外部动作。用断网、重复事件、乱序与刷新四种情况验证 UI，同时监测真实工具计数，确认重连没有重跑任务。'
 ]}
],verification:[{action:'工具运行中刷新页面，重复投递最近两个事件',expected:'只恢复一次工具卡片，原任务继续，工具实际执行次数不增加'},{action:'页面收到不支持版本的关键审批事件',expected:'明确停止该操作并提示兼容问题，不能静默丢弃后显示成功'}],questions:[
 {radarId:'Q223',question:'文字、工具和错误混在一个流里，怎样可靠恢复页面？',answer:'服务端把供应商分片转换为带版本、任务号、事件序号和对象标识的应用事件并持久化。客户端按类型更新界面，按已应用游标去重续读；快照明确覆盖位置，刷新后恢复旧任务而不是重发执行。关键版本不兼容时不能静默跳过。',followUp:'只关闭 EventSource，后台任务会自动取消吗？',sectionAnchor:'harness-event-protocol'}
],officialRefs:[sse]});
module.exports={groups};

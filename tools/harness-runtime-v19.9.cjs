'use strict';
// 本文件仅提供增量正文数据；估算与故障场景均为设计示例，未运行生产任务。
const section=(anchor,title,paragraphs,extra={})=>({anchor,title,paragraphs,...extra});
const ref=(label,url,use)=>({label,url,use});
const q=(radarId,answer,sectionAnchor,followUp)=>({radarId,answer,sectionAnchor,followUp});
const groups=[{
moduleId:'M01',targetUnitId:'chapter-31',sections:[
section('runtime-kv-sizing','先算会话缓存，再谈模型装不装得下',[
'研发 Agent 把 PRD、三个端的源码和生产日志放进一次请求时，权重只解释固定开销，随会话增长的是 KV 缓存。对普通注意力，逻辑缓存字节数为 B×T×L×Hkv×(Dk+Dv)×s；B 是同时驻留的序列数，T 包含输入与已生成 token，L 是层数，s 是每元素字节数。这个公式不包括分页碎片、工作区、复制与分布式通信开销。',
'取一套自定义对照配置：32 层、32 个查询头、头维 128、8192 token、单序列、BF16 每元素 2 字节。MHA 用32个 KV 头得到4 GiB，GQA用8个得到1 GiB，MQA用1个得到128 MiB。它们共享的范围不同，并非把查询头一起删掉；权重量化到4 bit也不意味着KV自动变为4 bit。',
'MLA 应按实际压缩布局另算。DeepSeek-V2 的设计保存联合潜变量及解耦的位置键，可用 B×T×L×(dc+dRoPE)×s 估算这两项逻辑存储。为便于对照，仍用32层并假设dc=512、dRoPE=64，结果是288 MiB；这是合成配置，不是DeepSeek-V2整机实测。若后端展开缓存或复制位置键，必须按后端实际布局重算。'
],{table:{headers:['合成配置方案','每层每token元素','8192 token逻辑KV'],rows:[['MHA','2×32×128','4 GiB'],['GQA','2×8×128','1 GiB'],['MQA','2×1×128','128 MiB'],['MLA式压缩','512+64','288 MiB']]}}),
section('runtime-lora-control','让 LoRA 的收益有一个干净对照',[
'内部故障分类经常混淆网关超时与业务拒绝，可以先固定同一基础权重、提示、检索快照和工具定义，比较原模型与挂载适配器的模型。标准LoRA把权重增量写成(alpha/r)BA：rank r决定低秩容量及可训练参数量，alpha控制缩放，target_modules决定改动投影层的范围。PEFT中的rsLoRA采用不同缩放，配置必须记录，不能只抄一个rank。',
'把同一事故的日志、PRD派生题和近重复提交归入同一数据分组，再按事故或时间隔离训练与保留集。记录数据哈希、基础模型版本、r、alpha、目标层、随机种子和训练步数；保留集不进入提示示例、检索库或调参循环。否则提高的可能是见过答案的能力。',
'对照至少保留原模型原提示、原模型新提示、适配器原提示三组，并单独验证工具参数正确率、越权拒绝和未见事故成功率。若只能改善熟悉措辞而新事故失败，优先补证据检索或调整任务定义，不把权重适配当作更新生产事实的途径。'
]),
section('runtime-prefill-decode','把等待拆成读入与逐字生成',[
'Prefill处理输入并建立缓存，Decode在已有状态上逐步生成。长PRD通常增加前者负担，长报告会拉长后者；但首token等待还包含队列、网络和调度，不能直接当纯prefill耗时。低并发decode常受带宽影响，实际瓶颈仍取决于批量、模型和内核。',
'固定硬件、模型版本、缓存命中条件与到达模式，用输入2k/16k、输出128/1024、并发1/8做实验矩阵。分别采集排队、引擎prefill、首token、token间隔、完成时间、总token吞吐和KV峰值；冷启动另记。输入变长主要推高读入阶段，才尝试缩短检索材料或分块prefill；并发增加后队龄上升则先处理准入和调度。',
'分块prefill能减少长输入对decode的阻塞，但块大小会改变首token与token间隔的取舍。所有调优都应回到相同故障集的完整成功率和每次成功费用，避免以首字更快掩盖整份分析更慢。'
])],verification:[{action:'按表中配置独立计算缓存，再对照后端缓存布局与驻留序列数',expected:'四项逻辑值可复算，额外开销单列，不冒充显卡占用实测'},{action:'固定事故保留集并运行输入、输出、并发矩阵',expected:'区分适配器收益、泄漏风险与分阶段性能；未执行时保留待测状态'}],questions:[
q('Q181','MHA/GQA/MQA分别代入KV头数32/8/1，示例得到4 GiB/1 GiB/128 MiB；MLA按潜变量加位置键计算为288 MiB。先核对实际布局与精度，再加分页等开销；这些值独立于权重显存。','runtime-kv-sizing','后端若缓存展开后的键值，哪一项公式必须改？'),
q('Q182','标准LoRA的r控制低秩容量，alpha/r缩放增量，目标层控制改动范围。事故分组隔离保留集，并固定模型、提示与检索，另设提示变化组，才能排除近重复泄漏及提示收益；拒绝与工具参数也要回归。','runtime-lora-control','为什么按日志行随机切分会把同一次事故泄漏到两侧？'),
q('Q183','交叉改变输入长度、输出上限和并发，分开计量排队、引擎prefill与token间隔；TTFT并不等于纯prefill。根据阶段证据调整材料、调度或带宽资源，最后比较完整任务成功成本。','runtime-prefill-decode','分块prefill改善token间隔时，首token可能怎样变化？')],officialRefs:[ref('GQA论文','https://arxiv.org/abs/2305.13245','KV头共享机制'),ref('DeepSeek-V2论文','https://arxiv.org/html/2405.04434v5','MLA联合压缩与位置键'),ref('LoRA论文','https://arxiv.org/abs/2106.09685','低秩权重增量'),ref('PEFT LoRA','https://huggingface.co/docs/peft/main/en/package_reference/lora','rank、alpha、目标层与缩放变体'),ref('vLLM调优','https://docs.vllm.ai/en/latest/configuration/optimization/','分块prefill的延迟取舍')]
},{moduleId:'M02',targetUnitId:'chapter-24',sections:[
section('runtime-sse-replay','连接回来，只补事件，不再启动任务',[
'已有正文处理供应商分片，这里再分清供应商流与工作台进度流。浏览器经过代理连接事件服务，事件服务读取事件表；Worker独立推进run。创建任务返回run_id，随后订阅GET /runs/{id}/events，连接重试不调用创建入口。后台是否继续由任务策略决定，不由浏览器TCP连接寿命决定。',
'SSE注释心跳用于维持活跃，不是持久进度；id字段及Last-Event-ID提供续传位置，真正补发还需要服务保存事件。内部记录(run_id,seq,type,payload)，按seq递增返回游标之后的事件，浏览器去重。游标早于保留范围时返回需要快照的业务状态，客户端先取快照边界再续订，不能悄悄丢掉中间记录。',
'代理缓冲可能让服务已flush而页面迟迟看不到，idle timeout则可能断开没有数据的链路。沿浏览器、负载均衡、Nginx、事件服务逐层检查刷新和空闲阈值，心跳周期需短于链路最短阈值；Nginx的proxy_read_timeout关注两次上游读取间隔。禁用缓冲也不能代替持久事件与任务恢复。'
]),
section('runtime-pipeline-budget','四段调用需要一条共同的截止线',[
'意图识别、槽位抽取、检索、生成若各耗800ms，串行就已用去3.2秒，还未算排队。trace应为每段保存输入摘要、依赖、排队与执行耗时、输出质量和费用。若意图与槽位来自相同文本且没有相互依赖，可比较一次结构化抽取；检索依赖槽位时不能为了并行在未确定项目上提前查询生产日志。',
'在同一批故障上比较四段基线、合并抽取、已知入口跳过分类三种方案，检查端到端证据覆盖和错误率，再看P95。给整个attempt一个deadline，并给各段分配剩余时间与费用预留，重试也从同一额度扣除；提前返回首句不代表检索已完成，更不能给未产生的证据引用。'
]),
section('runtime-schema-mapping','把模型字段翻译成业务契约',[
'模型可能提议read_logs(project:"console", since:"最近一小时")，生产日志接口却要求project_id、start_ms、end_ms和environment。适配器先验证工具Schema，再以任务内确定的时区与参考时间解析范围，以授权项目表解析ID，最后验证最大跨度和环境范围。租户及权限从登录上下文注入，不能接受模型自报tenant_id。',
'内部调用记录保存provider_request_id、tool_call_id、adapter_version、原始参数摘要与规范化参数哈希。缺环境时返回明确字段错误要求补齐，不擅自选production；未知项目不模糊匹配到别的租户。业务接口报start_ms超界时，错误同时指向源字段since和映射规则，既便于修正，也避免把转换失败说成模型服务宕机。'
],{table:{headers:['源字段','转换','失败出口'],rows:[['project','授权目录查project_id','未知或无权则拒绝'],['since','基准时刻和时区转换毫秒区间','歧义则补问'],['environment','限定枚举并检查任务范围','缺失不得默认生产']]}})
],verification:[{action:'事件送到seq=20后断开浏览器，再用游标恢复',expected:'只补21之后事件，run创建次数不变；过期游标走快照协议'},{action:'注入未知项目、缺环境和四段重试',expected:'字段错误可追溯且未越权；总截止时间与费用上限不被分段重置'}],questions:[q('Q184','心跳只保活，Last-Event-ID只携带位置，事件表负责补发，Worker检查点负责恢复任务。代理缓冲与空闲超时分别检查；重新订阅只读原run事件，不创建新run。','runtime-sse-replay','事件已过保留期限时，怎样对齐快照和后续事件？'),q('Q185','先用依赖及分段trace找临界路径，再以同一故障集比较合并抽取和跳过已知路由；只有独立且已授权的段才并行。将总时间、费用和质量一起比较，不能以TTFT证明整体提速。','runtime-pipeline-budget','检索依赖项目槽位时，提前并行会引入什么风险？'),q('Q186','适配层把模型字段映射到有版本的业务Schema，服务端注入身份并做范围校验；保留原调用ID、映射版本及源字段到目标字段的错误对应。缺环境和歧义时间需补齐，不能偷偷默认生产。','runtime-schema-mapping','业务接口字段更名后，旧调用记录如何仍能解释？')],officialRefs:[ref('WHATWG SSE','https://html.spec.whatwg.org/multipage/server-sent-events.html','事件ID、续连与注释'),ref('Nginx代理模块','https://nginx.org/en/docs/http/ngx_http_proxy_module.html','缓冲与读取超时'),ref('OpenAI Function calling','https://developers.openai.com/api/docs/guides/function-calling','工具参数结构与调用标识'),ref('Building effective agents','https://www.anthropic.com/research/building-effective-agents','串联与并行工作流的任务边界')]
},
{moduleId:'M03',targetUnitId:'chapter-17',sections:[
section('runtime-route-convergence','查不同材料，不等于取得了新证据',[
'Agent先读移动端提交函数，再查日志，然后又读同一函数。已有循环次数上限只能阻止无限执行，还不能识别两条路径交替震荡。可将最近动作按工具、规范化参数、资料版本和结果摘要生成指纹；同时保存每步关闭了哪个证据缺口。日志与代码交替出现而缺口集合不变，就不是进展。',
'例如连续四步是A、B、A、B，且两个结果哈希未变，调度器停止自动切路，输出“仍缺部署到commit映射”。四步是本案例阈值，不是通用定律。若日志新增时间窗口确实带来新trace，就更新缺口并允许继续；不能只靠工具名称重复误杀正常追踪。每次重规划都要指定新信息来源，来源不存在则追问或以未确认状态结束。'
]),
section('runtime-requirement-ledger','原始要求必须有自己的身份',[
'把“提交后进入结果页”保存在requirements表中：req_id、source_uri、source_revision、原文定位、status、confirmed_by、supersedes。PRD原文、Agent假设、用户确认分别标记source、hypothesis、confirmed。模型提出“可能允许重试”只能增加假设行，不能覆盖PRD，也不能凭后续摘要把假设升级为已确认。',
'PRD从revision12变成13时，用内容差异找受影响要求，保留旧行并将相应证据覆盖标为待核对。若用户只确认测试环境行为，不把确认扩展到生产环境。验收谓词绑定明确要求版本，修改验收范围需要重新确认；未确认的必要条件阻止完成，而可选假设只保留为待解问题。'
],{table:{headers:['要求ID','来源及状态','当前作用'],rows:[['R1','PRD r12:第4节/source','核对跳转行为'],['H1','Agent推测/hypothesis','等待用户判断重试语义'],['R2','用户消息m28/confirmed','只读取生产日志，不改配置']]}}),
section('runtime-handoff-acceptance','每次交接，都重新对齐最初的问题',[
'子任务交回“后端没有报错”，不能直接当成移动端按钮正常。交接结构需要goal_id、requirement_revision、claims以及每条claim的来源、commit、环境与时间范围，接收者按原始目标重新检查相关性。将测试环境日志混进生产故障时，即便摘要流畅，也应拒收其根因结论并保留缺口。',
'完成可写为：所有必要要求有有效证据覆盖，产物存在且非空，引用能解析到指定版本，强制验证通过，阻塞问题集合为空。模型停止调用工具只是一个提议结束信号。空报告、404引用和漏查移动端分别击穿不同谓词；无法获取生产映射时，可以交付有边界的调查报告，但任务结果必须是部分完成，不能变成已确认根因。',
'交接前后各核对一次原始目标，测试时故意把检索结果替换成另一个端的正常日志，观察能否在生成摘要前识别偏题。该检查是本工作台的设计约束，并非某种通用Agent框架自动保证；来源定位失效时需要重新读取，不能由下游语言润色补救。'
])],verification:[{action:'回放无新增证据的A/B/A/B路径，再插入真正的新trace',expected:'前者停下说明缺口，后者允许推进，不能只按工具名判循环'},{action:'注入偏题交接、空产物、无效引用及新PRD版本',expected:'相关完成谓词失败，旧验收覆盖失效，确认状态不会自动升级'}],questions:[q('Q187','对动作、参数、版本和结果做指纹，并观察缺口集合是否缩小；A/B交替且结果无变化时停止。重排计划必须声明新证据入口，否则补问部署映射或交付未确认结论。','runtime-route-convergence','日志时间窗口变了但结果相同，是否必然有进展？'),q('Q188','需求表分离原文、假设与用户确认，绑定来源版本和确认范围。PRD变更使受影响覆盖失效，必要假设未经确认不能进入验收；用户确认测试环境不等于确认生产规则。','runtime-requirement-ledger','用户撤回确认时，哪些证据与验收项需要失效？'),q('Q189','完成必须同时满足必要目标覆盖、产物非空、引用可解析、强制验证通过和无阻塞项。停止调用不是完成；空文件、失效引用和漏端分别让对应谓词失败，允许交付明确标注的部分结果。','runtime-handoff-acceptance','哪些未解问题是阻塞项，谁来确定？'),q('Q224','交接携带goal_id、要求版本、逐条claim及来源环境，接收者重新按原目标核对相关性；另一端或另一环境的材料即使摘要合理也不能覆盖当前目标。偏题输入测试应在摘要前及最终验收处都被发现。','runtime-handoff-acceptance','来源正确但时间范围错误，能否保留为背景材料？')],officialRefs:[ref('Building effective agents','https://www.anthropic.com/research/building-effective-agents','环境反馈、停止条件与程序检查的基础；具体指纹及需求表为本文设计')]
},
{moduleId:'M04',targetUnitId:'chapter-19',sections:[
section('runtime-projection-rebuild','消息视图坏了，从事件重新长出来',[
'原有状态事务保证任务推进有记录，工作台还需要把消息和工具Part变成可查询视图。可保存events(run_id,seq,event_id,schema_version,payload)，对(run_id,seq)及event_id设唯一约束；message_parts以(run_id,message_id,part_id)为键，projection_offsets保存投影版本与最后应用序号。事件是事实来源，视图只是可重建结果。',
'投影器在一个SQLite事务内读取下一序号、更新Part并推进offset。遇到重复seq不再追加片段，遇到缺号则等待补齐，未知schema_version停止并报警，不能跳过。提交前崩溃会整体回滚，提交后重试从新offset开始；长事务应拆成有界批次，避免占用单写者。',
'重建时在新投影版本写影子表，从经过验证的快照边界S读取完整Part状态，再应用S之后事件；快照必须标明对应投影版本和事件水位。到固定水位N比对状态哈希与Part数量，短暂停写或在切换事务中追平后切读指针。若原始事件已删且快照不完整，无法凭空恢复，必须报不可重建。'
]),
section('runtime-operation-identity','同一个写入意图，沿途只能有一个操作号',[
'即使当前Agent主要读取PRD和日志，也可能有创建排障工单的授权动作。服务端接收已确认动作时生成operation_id，并将tenant、owner、task_step_id、intent_version、规范化请求摘要和状态持久化。相同已确认步骤的模型重提、HTTP重投与队列重送都查这行，不能每层重新生成ID。',
'首次请求在同一事务中按(tenant,owner,task_step_id,intent_version)的唯一约束取得或创建operation_id；首次响应丢失时也按这个可信意图身份查回原号，不能仅约束随机生成的操作号。队列只携带operation_id；Worker调用支持幂等的下游时沿用这一身份并绑定请求摘要。相同ID但内容变化应冲突；真正的新意图要有新版本并重新授权。模型随手生成的键会随措辞和重试变化，不能承担服务端事实身份。',
'若写入成功但响应丢失，状态进入Unknown并查询原操作回执。下游不支持幂等或按操作号查询时，单靠本地表无法证明外部只发生一次，必须人工核对或使用可对账的业务唯一键；不能把本地已消费队列当成外部成功证明。'
]),
section('runtime-queue-diagnosis','队列变长时，先看时间流向哪里',[
'队列深度只是存量。按一分钟窗口分别记录唯一任务到达率lambda、成功完成率mu、首次入队到现在的最老队龄、就绪数、处理中数、重试数、模型429比例和Worker忙碌时间。重投不算新的唯一任务，否则重试风暴会伪装成业务增长；死信与重排还可能改变供应商最老消息指标，要保留自己的首次入队时间。',
'例子中每秒到达20个任务、完成15个，十分钟理论净积压约3000个，前提是这段时间没有丢弃或其他流出。Worker大多在等模型429时，再扩消费者会争抢同一供应商额度，应先限流和退避；模型额度有余而本地解析CPU饱和时才考虑扩消费者。若数据库写锁已满，扩Worker反而提高事务冲突。',
'按租户设准入与公平队列，超过可接受队龄时拒绝新增或降级为稍后处理，并保存任务状态。验证扩容要看完成率和队龄是否恢复，而不只看消费者数量；重试次数有上限，无法处理的输入进入可追查的失败通道。'
])],verification:[{action:'在Part更新与offset推进之间杀进程，再以影子表重放至固定水位',expected:'事务不留下半步，重建状态哈希一致；缺事件或未知版本必须显式失败'},{action:'同一操作通过模型重提、HTTP和队列各重送一次',expected:'操作号和请求摘要一致，外部不确定时走对账；不宣称下游无幂等也能恰好一次'},{action:'分别注入模型429、本地CPU饱和和数据库写锁等待',expected:'指标能区分瓶颈，扩容方案不越过模型额度和存储写入上限'}],questions:[q('Q190','事件以序号和schema版本持久化，Part与offset在同一事务推进；重复不重复追加，缺号等待。用匹配版本的快照加后续事件建影子表，在固定水位比对并切换；缺原始数据则报告不可重建。','runtime-projection-rebuild','投影逻辑换版本后，旧快照何时还能使用？'),q('Q191','服务端在确认动作时生成并持久化operation_id，绑定主体、步骤版本和内容摘要，各传输层沿用。相同号异内容冲突，响应不明按原号查回执；模型生成新键会逃过去重，下游不支持对账时也不能保证一次生效。','runtime-operation-identity','用户明确要求再创建一份，如何和网络重试区分？'),q('Q192','把唯一到达率、完成率、队龄、重试及消费者利用率同429和写锁等待关联。等模型限额应限流，CPU饱和可扩容，写锁瓶颈先减竞争；深度下降也需核对是否只是消息转进死信。','runtime-queue-diagnosis','怎样防止重试量被统计成新任务需求？')],officialRefs:[ref('SQLite事务','https://www.sqlite.org/lang_transaction.html','事务原子边界与单写者限制'),ref('Amazon SQS指标','https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-available-cloudwatch-metrics.html','积压、队龄和近似指标解释')]
},
{moduleId:'M05',targetUnitId:'chapter-20',sections:[
section('runtime-bounded-reader','一行十兆字节，也只能按预算读取',[
'生产日志导出成单行JSON，按行取前20行仍可能把10MB全送入上下文。读取工具需先限制原始读取字节，再限制返回token估算和封装开销；返回uri、content_hash、start_byte、end_byte、next_cursor、truncated、encoding与total_bytes。行号可用于定位，但不能承担容量上限。',
'游标绑定文件版本、哈希及下一字节位置，后续读取先核对版本，内容变化返回stale_cursor要求重新定位。UTF-8分块要在完整字符边界结束，或保存解码器未完成的尾字节；不能截开中文字符后将替换字符算作原文。中途片段可能不是合法JSON，要标为片段，不伪装成完整可解析对象。',
'对结构化日志优先让解析器按字段和时间过滤，先返回键目录、错误计数与命中片段，再按字节游标取原文。摘要中的每个结论保留原始内容哈希和范围，Agent要核查时能精确回读；无法在上限内返回一个完整字段时，明确截断并提供续读，而不是偷偷提高限制。'
]),
section('runtime-summary-contract','压缩可以改措辞，不能改授权',[
'“不允许改生产配置”应先进入独立约束账本，带来源消息ID、作用环境和撤回状态。摘要提交前核对所有仍生效的约束是否有对应引用，否定词、作用对象与例外条件是否保留；只检查摘要里出现“生产”二字远远不够。无法证明等价时丢弃新摘要，继续使用原约束及较短证据片段。',
'约束账本和工具授权策略在每轮请求边界重新注入，摘要不拥有授予权限的能力。即使摘要漏掉禁令，执行入口仍按当前策略拒绝写入；但任务在继续规划之前就应因约束校验失败停下修复，不能把工具拒绝当成唯一防线。撤回或新增要求也要更新版本，避免把旧禁令永久钉死。',
'成本评估以同一完整任务为单位：输入输出用量、压缩调用费用、重复检索次数、重复读取字节、失败重跑费用及成功率一起记录。若输入省了30%却让Agent再次抓取刚查过的三个文件，每次成功任务总费用可能上升。按资料哈希加范围识别重复读取，并将必要的版本复核与可避免重查分开统计。'
]),
section('runtime-context-version','摘要提交后，规则仍从当前版本组装',[
'只预加载Skill索引时，索引保存id、用途、适用范围、正文uri、正文哈希和版本。根据任务所缺能力选择候选，再按授权读取正文并核对哈希，记录discover、load、validate、invoke事件。索引与正文不符就刷新索引重新选择，不能因旧描述声称支持某工具就直接执行。这里的版本哈希是工作台设计，不假定所有Skill产品都有同一字段。',
'压缩输入冻结message_seq=N、branch_version、constraint_revision和tool_registry_revision。提交采用条件更新：消息或规则版本改变则丢弃候选并重做，或按明确协议只重建未改变的历史段；不能无条件覆盖较新状态。规则更新很频繁时可取消旧压缩，避免反复生成永远无法提交的摘要。',
'摘要只覆盖原始历史区间，系统规则与工具定义从当前注册表重新装载。组装后再核对各版本一致，执行工具前再次检查当前授权；这样压缩期间工具下线、禁止生产写入或新消息收紧范围，都不会被旧快照复活。原始历史保留供追溯，失败提交不得残留半条有效摘要。'
],{code:{language:'text',label:'版本边界伪代码，仅示意协议',text:'snapshot = read(message_seq, branch_version, constraint_rev, tool_rev)\ncandidate = summarize(history_through(snapshot.message_seq))\nvalidate_constraints(candidate, snapshot.constraint_rev)\ntransaction:\n  require current_versions == snapshot.versions\n  store_summary(candidate, source_range, source_hash)\n  advance_summary_pointer()\ncontext = assemble(summary, current_constraints, current_tool_registry)\nrequire versions_still_match(context)'}})
],verification:[{action:'读取10MB单行含中文JSON，并在续读前修改文件',expected:'返回受字节预算约束，字符不损坏，片段标识清楚，旧游标失败而非错接'},{action:'删除摘要中的禁令，并在压缩期间更新工具清单或约束',expected:'约束校验拒绝候选，版本冲突不覆盖新状态，重新组装使用当前规则'},{action:'固定任务集比较压缩前后的全部调用与成功成本',expected:'重复读取及压缩自身费用被计入，不能以单次输入降幅宣称总费用下降'}],questions:[q('Q193','行数不能限制单行容量；先设字节与返回预算，返回截断状态、字节范围、绑定内容哈希的续读游标和编码。UTF-8保留完整字符边界，文件变化使游标失效；片段不冒充完整JSON。','runtime-bounded-reader','返回封装与游标自身占用是否算进预算？'),q('Q194','禁令独立于摘要保存在带来源及版本的约束账本，提交前核对否定语义与作用范围，失败就回退并修复；每轮重装约束且执行入口检查授权，摘要无法扩大生产权限。','runtime-summary-contract','规则撤回后，如何避免继续误用旧摘要里的禁令？'),q('Q195','索引按用途选择候选，授权读取正文后核对版本和哈希，再允许调用；记录发现、加载、校验及调用链。哈希不匹配刷新索引重新选择，不把旧描述当成可执行能力证明。','runtime-context-version','正文读取失败时，为什么不能只凭索引继续执行？'),q('Q196','冻结消息、分支、约束与工具注册表版本，条件提交检测任何变化；冲突丢弃候选重做。摘要仅代表历史，系统规则和工具从当前版本重装，执行前再验权限，避免旧快照复活下线工具。','runtime-context-version','频繁规则更新令压缩饥饿时，可以取消哪份工作？'),q('Q225','按完整任务统计压缩费、输入输出、工具重复读取及重跑费用，再除以成功任务数，并同时报告成功率。按资料哈希与范围识别重复，区别必要版本复核，才能发现单次降费后的总成本反弹。','runtime-summary-contract','若成功率下降，直接比较平均请求费会产生什么误判？')],officialRefs:[ref('Go unicode/utf8','https://pkg.go.dev/unicode/utf8','UTF-8有效性与不完整编码处理'),ref('SQLite事务','https://www.sqlite.org/lang_transaction.html','条件提交所需事务边界'),ref('Claude Agent Skills','https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview','索引与按需展开正文；哈希校验协议为本文设计')]
}];
const questionText={
  "Q181": "GQA、MQA 与 MLA 分别怎样减少 KV 存储，能按具体层数、头数和精度估算一次会话的缓存占用吗？",
  "Q182": "LoRA 的 rank、alpha 与目标层各影响什么，怎样证明改善来自微调而不是数据泄漏或提示词变化？",
  "Q183": "Prefill 和 Decode 哪个阶段慢，怎样用输入长度、输出长度及并发实验定位，而不是一律换更大机器？",
  "Q184": "SSE 保活、断点续传和任务恢复各解决什么，代理缓冲或 idle timeout 会在哪一层截断连接？",
  "Q185": "意图识别、槽位抽取、检索和模型生成串成四段后，怎样找出该合并、并行或跳过哪一段？",
  "Q186": "模型工具调用结构与业务接口字段不一致时，适配层怎样转换并保留错误定位？",
  "Q187": "Agent 一会儿查日志一会儿查代码，总在两条路之间来回跳，怎样识别路径震荡并让任务收敛？",
  "Q188": "原始 PRD、模型补出的假设和用户确认过的要求怎样分开，避免把自己的推测当成验收标准？",
  "Q189": "模型没再调用工具就算完成吗，怎样核对产物存在、目标覆盖与尚未解决的问题？",
  "Q224": "上游检索偏题却被下游摘要写得很合理，怎样在每次交接时重新核对原始目标和证据，而不是层层放大？",
  "Q190": "消息和工具 Part 的事件怎样投影成 SQLite 视图，投影落后或写入失败后怎样重建？",
  "Q191": "同一次写操作被模型重提、网络重投和队列重送时，怎样保持同一个操作身份，为什么不让模型随手生成幂等键？",
  "Q192": "积压是在任务生产太快、模型限流还是 Worker 消费太慢，怎样用队列指标区分？",
  "Q193": "一个 10MB 文件只有一行 JSON 时，按行分页为什么还会爆上下文，读取工具应该返回哪些续读信息？",
  "Q194": "压缩后漏掉用户“不允许改生产配置”的要求，怎样在继续执行前发现，而不是等工具越权才报警？",
  "Q195": "只预加载工具或 Skill 索引时，怎样决定展开哪份正文，又怎样发现索引已经过时？",
  "Q196": "压缩过程中工具清单或系统约束变了，摘要提交后怎样重装当前规则而不把旧规则带回来？",
  "Q225": "把历史裁短虽然降费，却让 Agent 再查一遍刚查过的内容，怎样测出这种隐性反弹成本？"
};
for(const group of groups) for(const question of group.questions) question.question=questionText[question.radarId];
module.exports={groups};

// Original engineering comparison. Sources checked 2026-11-27; no Pi runtime imported.
const source=(label,url,use)=>({label,url,use});
const refs={
 loop:source('Pi · 循环与接口','https://docs.pi.dev/latest/how-pi-works','循环、消息队列与四种接入方式'),
 session:source('Pi · 会话文件格式','https://docs.pi.dev/latest/session-format','JSONL、父子关系与活动分支'),
 compact:source('Pi · 压缩机制','https://docs.pi.dev/latest/compaction','摘要、保留边界、压缩与分支摘要'),
 security:source('Pi · 权限与隔离边界','https://docs.pi.dev/latest/security','进程权限、项目可信与操作系统隔离'),
 mcp:source('Pi · MCP 接入','https://docs.pi.dev/latest/mcp','当前 MCP 接入文档；不沿用早期无内置 MCP 的说法'),
 codemode:source('Pi · Codemode','https://docs.pi.dev/latest/codemode','组合工具调用的脚本环境与外部工具权限边界'),
 extensions:source('Pi · 扩展接口','https://docs.pi.dev/latest/extensions','工具、事件和上下文定制'),
 durable:source('Pi Durable · 官方设计说明','https://earendil.com/posts/pi-durable/','独立实验性框架；持久任务、存储与安全重放'),
 sdk:source('Pi · SDK 接入','https://docs.pi.dev/latest/sdk','应用内接入；与 RPC 独立进程方式比较'),
};
const comparisons={
 'chapter-17':{
 title:'对照 Pi：把下一步决策放回一个小循环',
 paragraphs:[
 '同样接到“发布后页面报错”，Pi 先把当前分支的消息、系统说明和工具定义交给模型。模型可以提出读取文件或运行命令，工具结果再回到消息记录，供下一轮判断。关键并不在预先写出一张无所不包的计划表，而在每轮拿到新证据后，重新决定还缺什么。',
 '我们的 minimal-agent 用固定模型脚本展示这个闭环，dev-agent 再把真实接口接到同一类流程上。借鉴 Pi 时，可以把“模型怎么回答”和“运行程序怎样推进”分开：前者可更换供应商，后者要掌握取消、轮数、工具结果和结束条件。接通接口并不说明模型已经会排障，仍要用同一批故障样本验证。',
 '运行中补充一句“只查测试环境”，属于纠正当前任务；“做完后再检查另一条接口”，属于后续任务。Pi 将 steering 与 follow-up 分开。企业端也应区分这两种队列：范围收紧后，尚未执行的动作要重新授权；已经发出的动作则需要取消或核对结果，不能靠补一条聊天消息假装撤销。'
 ],table:{headers:['设计点','Pi 的做法','本书项目如何对照'],rows:[['循环','模型响应、工具结果、下一轮请求','把每轮依据、调用和停止原因记入任务状态'],['运行中纠正','steering 队列','在明确检查点应用新范围，不宣称可任意中断副作用'],['后续任务','follow-up 队列','当前任务收尾后建立新任务边界']]},
 verification:[{action:'查询日志期间将环境从生产改为测试',expected:'后续工具按新范围检查；已经发出的请求单独核对'},{action:'把任务放进后续队列',expected:'当前任务完成后才开始，不混进当前故障的证据'}],refs:['loop']},
 'chapter-18':{
 title:'对照 Pi：扩展、MCP、Skill 分别放在哪里',
 paragraphs:[
 'Pi 的扩展负责把实际代码接进运行程序，可以增加工具、命令、事件处理和界面。Skill 主要提供按需读入的操作说明；MCP 则连接外部工具或资料。三者可以配合，但不是同一个层次。把日志平台做成 MCP 服务，只解决接入，还没有回答哪位员工可以查询哪个环境。',
 '当前 Pi 已内置 MCP 与 Codemode，不能再照早期文章写成“Pi 没有 MCP”。Codemode 允许在脚本里组合工具调用，适合先检索再筛选结果，减少模型来回搬运中间数据。但脚本环境受约束，不代表它调用的外部工具也自动受到同样约束；日志 API、文件和 shell 仍需各自的执行边界。',
 '在内部研发 Agent 中，可把“查部署版本”“查请求日志”“读指定提交代码”分别注册成有参数约定的工具，把一次排障的步骤写成 Skill，再通过扩展或适配层连接运行时。每个工具都从服务端身份拿授权，不能接受模型自己传入一个管理员身份。先把这三层画清，再决定选 Pi、其他 Harness，还是继续写 Go。'
 ],table:{headers:['机制','承担什么','不能据此推断什么'],rows:[['Skill','说明何时用工具、如何整理结果','文字规则不是强制权限'],['MCP','发现和调用外部能力','接入成功不等于业务授权'],['Extension','把工具、事件和界面代码接入进程','扩展模块不是天然隔离插件'],['Codemode','用脚本组合已开放能力','脚本沙箱不等于所有外部工具的系统沙箱']]},verification:[{action:'工具收到其他项目的仓库 ID',expected:'服务端拒绝，不能因为 Skill 或模型认为有用而放行'}],refs:['mcp','codemode','extensions','security']},
 'chapter-19':{
 title:'对照 Pi：会话树能回看，持久任务才能接着跑',
 paragraphs:[
 'Pi 用 JSONL 记录会话。每条树形记录有自己的 id 和 parentId，沿当前条目的父链可以重建活动分支。比如同一次发布故障，先怀疑前端，再从共同起点转查后端，两条调查路径能留在同一会话文件中。下一次发给模型的是选中分支的上下文，不是把所有分支混起来。',
 '这对 dev-agent 的本地快照是很好的对照：快照容易恢复当前状态，追加事件便于解释状态怎么来的。企业实现可以保留任务事件表，再生成当前视图。保存前要考虑单写者或版本条件、尾部写入中断、记录格式升级和敏感内容清理。这里是设计建议；现有 Go Lab 尚未因此获得 Pi 的完整会话树功能。',
 '普通 Pi 会话持久化与 Pi Durable 要分开看。Durable 是独立的实验性框架，会把执行步骤保存成可恢复任务；中断工具是否重跑取决于它能否安全重放。即使已有检查点，创建工单这类外部写动作仍应带业务幂等键，并在结果未知时查询外部回执。不能把“会话还在”写成“任何动作都只执行一次”。'
 ],table:{headers:['对象','保存的是什么','恢复时还缺什么'],rows:[['普通会话树','消息、工具结果、分支关系等记录','核对中断动作和实际工作区状态'],['Pi Durable','持久任务及检查点，另有存储接口','按工具重放策略处理外部副作用'],['企业任务账本','本书建议的任务、步骤、幂等键、回执','外部系统对账、权限重检和单写者约束']]},code:{language:'json',label:'本书建议的事件结构示意，并非 Pi 原始文件格式',text:'{"id":"e2","parentId":"e1","runId":"r7","kind":"tool_result","toolCallId":"t3","status":"succeeded","evidenceRef":"logs/req-82"}'},verification:[{action:'在同一调查起点创建两个分支，再分别构造请求',expected:'请求只含该分支路径；代码工作区不会因为会话分支自动隔离'},{action:'创建工单后、保存回执前终止进程',expected:'恢复时按幂等键对账，不盲目重复创建'}],refs:['session','durable']},
 'chapter-20':{
 title:'对照 Pi：原始历史、当前分支与压缩摘要分开存',
 paragraphs:[
 '读完一百段日志后，下一轮并不需要把它们原样再发一遍。Pi 的压缩会形成一条摘要记录，并用 firstKeptEntryId 指向继续保留的消息边界；原始记录仍留在会话树中。可把它理解为档案保留原件，当前请求改用工作笔记和近期材料。摘要只减少模型本次看到的内容，不等于删除磁盘上的历史。',
 '自动压缩要先留出请求空间：上下文容量减去预留量，才是触发阈值的依据。预留量与保留近期消息的预算是两回事，不能写死一个适用于所有模型的数字。选择切点时，还要避免留下只有工具结果、找不到对应调用的半套消息；具体合法边界应按所用模型协议检查。',
 '内部排障摘要至少保留目标、环境、部署版本、已证实事实、引用位置、被否定假设和下一步。权限可能在压缩后变化，因此摘要中的日志引用仍需读取时重新校验。压缩期间若来了新消息，应以当前分支和输入版本为提交条件，失败就重做或保留旧上下文。这是企业项目需要实现并测试的并发约定，不应仅凭 Pi 支持摘要就推定它已经覆盖全部授权场景。'
 ],table:{headers:['材料','作用','保存方式与检查'],rows:[['原始会话','回看和对账','追加记录，权限、保留期限和脱敏单独治理'],['活动分支','本轮调查路径','沿父链取消息，不拼入其他分支'],['压缩摘要','有限窗口内继续工作','记录来源与保留边界，验证后才采用'],['长期记忆 / 缓存','跨任务事实或重复计算复用','另建更新、过期、租户隔离规则，不与摘要混为一谈']]},code:{language:'go',label:'本书压缩提交契约示意，需接入事务与持久存储',text:'// 摘要在锁外生成；提交时重新检查分支与版本。\nif current.Head != input.Head || current.Version != input.Version {\n    return ErrContextChanged\n}\n// 原始事件不删除；追加摘要和保留边界，再推进当前视图。\nreturn store.AppendSummary(input.Head, summary, firstKeptID)'},verification:[{action:'生成摘要时追加用户消息并切换分支',expected:'旧版本摘要不能覆盖新分支，新消息不丢失'},{action:'压缩后撤销一段生产日志的读取权限',expected:'重新组装请求时该日志和不可用引用不会被带给模型'}],refs:['compact','session']},
 'chapter-21':{
 title:'对照 Pi：可扩展不等于自动拥有企业隔离',
 paragraphs:[
 'Pi 适合个人在受控工作环境里灵活改工具。但扩展加载到 Pi 进程后，拥有该进程能使用的权限；项目可信设置决定是否加载项目资源，并不把后续命令锁在当前目录。一个“只读日志”的界面按钮，也无法阻止另外一个拥有 shell 权限的工具读取其他可访问路径。',
 '企业接入应先决定部署边界：整个 Agent 放进隔离环境，还是只把某些工具放进去。后者只能约束经过那些工具的动作，外面的扩展代码仍可能访问主机。挂载目录、网络出口和短期凭据要一起限制；研发 Agent 读取 PRD、仓库和日志时，还需要按员工、项目、环境和版本检查业务授权。',
 '因此借鉴 Pi 时，保留它清晰的工具接口和扩展点，同时在企业适配层加入最小权限与审计。只读工具集合是起点，修改代码、运行命令、创建工单和发布操作应逐步开放，并各自定义审批、幂等和回滚。不必为了界面方便，把整个生产账号交给一个通用 shell。'
 ],table:{headers:['边界','能控制什么','遗漏会发生什么'],rows:[['项目可信','是否载入项目资源','不限制已经运行工具的系统权限'],['只隔离内置工具','经这些工具访问的文件或命令','外部扩展仍可能访问主机'],['隔离整个进程','已暴露的文件、进程、网络范围','挂进去的凭据和服务仍可被访问'],['企业授权','员工 / 项目 / 环境 / 操作范围','仅有容器仍可能串租户或越权查日志']]},verification:[{action:'在工作目录之外放置不可授权的夹具文件',expected:'执行环境和工具授权共同拒绝读取；不以当前目录或提示词代替限制'}],refs:['security']},
 'chapter-24':{
 title:'对照 Pi：供应商适配与宿主接入是两个接口',
 paragraphs:[
 '更换 DeepSeek、其他云模型或本地模型，是运行程序怎样请求供应商的问题；把 Agent 接入网页工作台，则是业务系统怎样控制运行程序的问题。Pi 将这些接口分开：模型适配处理模型请求和事件，宿主可以选 SDK 在进程内使用，或用 RPC 控制独立进程。两条接口不要混成一个“兼容 API”。',
 '对 Go 服务而言，RPC 的独立进程方式便于跨语言接入，但服务端必须管理子进程生命周期、事件消费、取消、退出状态和日志脱敏。收到一个文本片段只适合更新界面，不应直接判定工具完成；仍要沿本章的调用身份、结束原因和工具回执核对。进程异常退出后还要由会话与任务层决定如何恢复。',
 '如果采用 Pi 作为执行内核，网页、权限服务、审计和评测并不会自动消失。可先用只读研发任务做原型：相同PRD、提交、日志切片与问题，分别运行现有 dev-agent 和 Pi 接入方案，再比较证据完整度、任务成功、越权次数、耗时和费用。没有同输入同口径结果前，不给出谁速度更快或质量更好的结论。'
 ],table:{headers:['接口','连接的两端','企业接入要验证'],rows:[['模型供应商适配','Harness ↔ 模型服务','流、工具参数、错误、取消与用量'],['SDK','宿主应用 ↔ 进程内Agent','生命周期、事件订阅与异常传播'],['RPC','Go服务 ↔ 独立Pi进程','协议、队列、退出、恢复与背压']]},verification:[{action:'RPC 输出仍有片段时终止子进程',expected:'网页显示中断，不能把已有文字误当完成；后续按任务状态核对'}],refs:['loop','sdk']},
 'chapter-31':{
 title:'对照 Pi：模型路线与 Harness 不是同一层',
 paragraphs:[
 'MoE、稠密网络等讨论的是模型怎样计算；Pi 讨论的是怎样把模型接到工具、会话与执行环境中。DeepSeek 这样的模型服务可以放进适配层，Pi 则负责组织请求、记录结果和推进工作。换一个 Harness 不会改变所选模型的网络结构，换一个更大模型也不会自动补出任务恢复或业务权限。',
 '因此选型要拆成两轮：先用同样输入验证模型在代码、日志和工具参数上的表现，再验证 Harness 能否保留状态、控制执行和接入工作台。供应商兼容接口只能减少接线工作；工具调用、上下文容量、推理字段、缓存与费用仍需要逐个模型核对。Pi 支持多供应商并不表示每个模型的行为完全相同。',
 '本书把 Pi 的详细比较放到第17–24章与贯穿项目，分别检查循环、MCP、会话、压缩、安全和宿主接入。这里先记住选择关系：模型决定一次请求能给出什么提议，Harness 决定提议怎样进入真实工作流程，企业服务再负责谁有权操作哪些项目与环境。'
 ],table:{headers:['层次','例子','选择时问什么'],rows:[['模型结构','稠密、MoE等','计算成本、能力与部署资源怎样取舍'],['模型服务','DeepSeek等供应商接口','目标任务准确度、协议、时延与费用如何'],['Agent Harness','Pi与其他运行内核','工具、会话、扩展、取消和恢复是否满足需要'],['企业服务','研发排障工作台','身份、资料权限、版本、评测和发布如何治理']]},verification:[{action:'保持故障样本不变，分别更换模型和运行内核',expected:'分别记录模型答案变化与执行状态变化，不把两层收益混在一起'}],refs:['loop','sdk']},
 'supplement-anonymous-agent-project':{
 title:'以 Pi 为重点对照：哪些能直接借鉴，哪些要由企业系统补齐',
 paragraphs:[
 'Pi 值得重点看，因为它把模型、工具、消息和扩展组织成了较清晰的内核，终端、脚本、RPC和SDK可以共用这些机制。它不是一个需要我们换成Go重写才能使用的参考图。对内部研发平台，可以评估让Go负责员工身份、任务接口和审计，让Pi运行受控的只读调查；也可以只借鉴它的会话与扩展设计。',
 '当前 dev-agent 的价值是小范围跑清请求、工具、会话文件和引用验证，而不是与成熟工具比功能数量。它没有因为这次教材更新就拥有Pi会话树、插件系统或持久调度。对照时先承认这些差距，再把企业特有的环境权限、版本化证据、外部副作用和发布治理列成必须验证的条件。',
 '建议沿同一次“页面显示成功、服务却报错”的故障分三步验证：先接入只读PRD、代码与日志，要求答案定位到具体版本与依据；再测试取消、分支、压缩和重启；最后才考虑修改与发布。每一步都用固定故障输入验证，既记录成功，也记录证据错误、越权、重复动作和成本，才能决定是否采用Pi。'
 ],table:{headers:['能力','Pi 官方机制','当前Go示例 / 采用前补齐'],rows:[['模型与接入','模型适配、SDK、RPC、终端等入口','dev-agent有模型HTTP适配；跨语言生命周期需另接'],['会话','JSONL树、活动分支、摘要','本地会话快照；尚未实现Pi完整树结构'],['扩展','工具、事件、Skill和MCP','现有只读工具；注册治理与扩展隔离需另建'],['恢复','普通会话与独立Pi Durable分开','固定恢复测试不代表任意外部操作只执行一次'],['企业上线','官方建议明确运行隔离边界','业务授权、资料版本、评测与发布治理必须验收']]},verification:[{action:'固定同一提交、日志切片与问题，对比两种执行内核',expected:'记录成功率、引用正确率、越权、重复动作、时间和费用；尚无结果时不写优胜结论'}],refs:['loop','session','extensions','durable','security']},
};
function applyPiComparison(book){
 const units=book.chapters.flatMap(c=>[c,...c.supplements]);
 for(const [id,entry] of Object.entries(comparisons)){
  const unit=units.find(u=>u.id===id);if(!unit?.engineeringArticle)throw Error('Pi comparison missing article '+id);
  unit.engineeringArticle.sections=unit.engineeringArticle.sections.filter(s=>!s.title.startsWith('对照 Pi：')&&!s.title.startsWith('以 Pi 为重点对照：'));
  unit.engineeringArticle.sections.push({title:entry.title,paragraphs:entry.paragraphs,table:entry.table,...(entry.code?{code:entry.code}:{})});
  unit.engineeringArticle.verification.push(...entry.verification);
  unit.sourceRefs=[...unit.sourceRefs,...entry.refs.map(key=>refs[key])].filter((r,i,a)=>a.findIndex(v=>v.url===r.url)===i);
 }
 book.referenceComparisons={...book.referenceComparisons,pi:{checkedOn:'2026-11-27',units:Object.keys(comparisons),scope:'official docs and source review; no comparative runtime benchmark'}};
}
module.exports={applyPiComparison,comparisons,refs};

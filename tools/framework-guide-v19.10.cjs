// Framework guidance checked against official docs on 2026-11-28.
// Existing unit IDs, dialogue and runnable Go exercises remain unchanged.
const sourceRefs = [
 ['LangChain：Agent 框架', 'https://docs.langchain.com/oss/python/langchain/overview', '核对 create_agent 与模型、工具、中间件的职责'],
 ['LangGraph：状态与编排', 'https://docs.langchain.com/oss/python/langgraph/overview', '核对状态图、持久执行与人工介入'],
 ['Deep Agents：完整 Harness', 'https://docs.langchain.com/oss/python/deepagents/overview', '核对规划、上下文、文件系统和子任务能力'],
 ['LangGraph：检查点与长期存储', 'https://docs.langchain.com/oss/python/langgraph/persistence', '区分单会话状态与跨会话资料'],
 ['LangGraph：中断与恢复', 'https://docs.langchain.com/oss/python/langgraph/interrupts', '核对节点重新执行与副作用幂等要求'],
 ['LangChainGo：Go 社区实现', 'https://github.com/tmc/langchaingo', '单独核对Go包接口，不把Python示例视为Go兼容接口']
].map(([label,url,use])=>({label,url,use}));

const comparison = {
 title: 'LangChain、LangGraph、Deep Agents 各负责什么',
 paragraphs: [
  '公司已经有 Go 后端，要做一个能读 PRD、代码和日志的 Agent。第一步不是把框架名字都装进去，而是决定哪些流程需要框架代管。这里有三层不同的问题：怎样连接模型和工具，怎样保存并推进任务，以及怎样管理一个长时间工作的 Agent。',
  'LangChain 提供模型、工具和 Agent 循环等组合能力。LangGraph 让你明确写出任务状态、处理节点和分支，还提供检查点、中断与恢复机制。Deep Agents 在这些基础上提供更完整的 Harness，包括规划、文件系统上下文和子任务等。它们属于同一套生态，层级不同；LangGraph 也可以独立于 LangChain 使用。',
  '自己的 Harness 则意味着这些职责由自己的程序实现。少量只读工具、路径简单的任务可以先写清楚循环；当任务要跨请求恢复、暂停审批或走复杂分支时，再比较状态图能省下多少工作。框架能省连接和编排工作，业务权限、证据质量与完成条件仍要自己负责。'
 ],
 table:{headers:['选择','主要负责','适合起点','还要自己补'],rows:[
  ['直接模型 SDK + 自写循环','自己安排模型与工具调用','少量只读工具、明确停止条件','状态、重试、流式事件、权限与评测'],
  ['LangChain','组合模型、工具、中间件与Agent循环','快速接入模型和工具','业务校验、数据范围、验收样本'],
  ['LangGraph','状态、节点、分支、检查点和恢复','跨步骤、跨请求、有审批的任务','持久存储部署、动作幂等、版本兼容'],
  ['Deep Agents','规划、上下文、文件系统、子任务等Harness能力','长任务与文件工作流','实际执行环境、授权策略与质量验证'],
  ['LangSmith','追踪、调试和评测等平台能力','核对一次运行为什么成功或失败','业务评分规则、数据治理与成本约束']
 ]}
};

const sections = [comparison, {
 title:'LangChain 怎样把模型与工具连起来',
 paragraphs:[
  '假设用户问“刚才发布后为什么接口一直报错”。应用先从登录状态取得用户、项目与允许环境，再把问题交给 Agent。模型可能提出 read_prd 或 search_logs；工具执行器先校验参数和当前权限，再查真实资料，把带来源的结果交回。模型根据这个新结果决定继续查、追问，还是给出结论。create_agent 提供这类循环的组装入口，不会替你证明资料正确。',
  '工具说明要写清输入和输出。例如 search_logs 需要环境、请求编号和时间范围，返回脱敏日志、部署版本、来源位置与是否截断。不要只返回一大段“报错了”。中间件可以在模型或工具调用前后处理上下文、记录用量或转换错误，但工具内部和业务接口仍要重新检查访问权限。',
  '工具的错误也有不同走法：参数缺字段就追问或修正；没有权限就停止；短暂超时可以有界重试；写操作结果不明先查回执。把所有异常都变成“再问一次模型”，会让循环不停花钱，也可能重复执行动作。'
 ],code:{language:'json',label:'工具返回契约示意；工具成功与根因确认是两件事',text:JSON.stringify({tool:'search_logs',status:'ok',scope:{project:'demo',environment:'test'},deployment_commit:'b222222',request_id:'r-82',evidence:[{source:'api-log',cursor:'184-219',summary:'请求缺少state字段'}],truncated:false,next_evidence_needed:['核对前端提交字段及对应PRD版本']},null,2)}
}, {
 title:'LangGraph：把研发排障写成有状态的路线',
 paragraphs:[
  'Graph 是一张处理路线图。State 是这次任务共享的记录，Node 是一步处理，Edge 是下一步路线。研发 Agent 的状态至少要记目标、项目环境、代码提交、证据、待补字段、预算和动作回执。节点应返回状态增量；多节点同时追加证据时，要约定合并方式，不能互相覆盖。',
  '读取入口先检查项目和版本。字段不够走追问；字段齐全才检索 PRD、对应提交的源码与日志。验证节点比较证据是否支持假设，证据不足且还有预算才继续查。只读排障的出口是结论和证据；生成补丁或发布必须是另一条有授权边界的路线。分支由可检查字段决定，不能仅靠模型写一句“我觉得已经查清”。'
 ],diagram:{title:'内部研发Agent：查询、核对与有界继续',kind:'flow',direction:'LR',caption:'这是应用设计示意，LangGraph不会自动生成业务权限规则。',nodes:[
  {id:'a',label:'确认项目与版本',detail:'从服务端取得身份和允许范围；缺字段先追问。'},
  {id:'b',label:'检索PRD、代码、日志',detail:'按部署提交与当前权限检索，保存来源。'},
  {id:'c',label:'核对证据',detail:'检查假设是否被事实支持，是否还有未解决矛盾。',shape:'decision'},
  {id:'d',label:'返回结论与缺口',detail:'证据足够给出结论；预算不足则明确缺少什么。'},
  {id:'e',label:'补查一次',detail:'记录剩余预算与新查询，避免重复同一空结果。'}
 ],edges:[{from:'a',to:'b',label:'范围齐全'},{from:'b',to:'c',label:'带来源结果'},{from:'c',to:'d',label:'足够或应停止'},{from:'c',to:'e',label:'证据缺失且有预算'},{from:'e',to:'b',label:'新的查询条件'}]}
}, {
 title:'保存状态，不等于保存了所有记忆',
 paragraphs:[
  'Checkpointer 保存一个 thread 的图状态：这次会话做到哪里、有哪些消息、接下来该执行什么。Store 保存应用定义的跨会话资料，例如经过确认的项目约定。向量索引只解决怎样找相似资料，不能代替任务检查点；检查点也不会自动变成可靠的长期事实库。',
  '本地演示可以用内存检查点，但进程退出就会丢失。要验证重启恢复，必须选持久后端并实际重启进程。服务端应验证 thread_id 的归属，不允许用户换个编号就读取别人的状态。长期资料还应记录来源、有效版本、项目范围与删除策略；旧结论不能覆盖最新源码事实。',
  '保存更多消息也不等于更懂当前任务。发送模型前仍要按预算选择材料，压缩旧消息时保留目标、约束、证据位置和未完成项。原始记录与摘要分别存放，摘要失败不覆盖原记录。检查点负责恢复任务，上下文整理负责本轮给模型看什么，两层应分别验证。'
 ],table:{headers:['记录','保存内容','不能据此声称'],rows:[['检查点','单个thread的图状态与进度','业务动作只会执行一次'],['长期Store','应用定义的跨会话资料','每条资料都可信且不过期'],['向量索引','资料向量及检索字段','命中资料就有权读取'],['本轮上下文','筛选后的消息与证据','全部历史已经永久保存']]}
}, {
 title:'审批和恢复：最容易踩坑的是节点重跑',
 paragraphs:[
  'LangGraph 的 interrupt 可以暂停流程，等待外部输入后恢复。它不是一张业务授权证书：审批应绑定真实审批人、操作范围、输入摘要、代码版本与有效期。恢复时还要重新核对权限；审批之后用户被撤权，不能因为图已经保存“同意”就继续执行。',
  '从中断恢复时，包含 interrupt 的节点会从头重新执行，因此中断前的代码可能再跑一遍。不要先创建工单再等待审批，也不要把发送消息藏在会反复执行的准备逻辑中。将准备、审批和副作用分开，并为副作用使用稳定的业务幂等键。若外部动作成功但回执没保存，先查外部结果，再决定重试。',
  'Checkpoint 提供状态恢复能力，不等于跨数据库与外部API的恰好一次。业务请求是否重复仍取决于下游幂等、唯一约束与回执对账。版本升级也要测试旧状态能否被新代码读取；不能只测试新建任务。'
 ]
}, {
 title:'Go 服务怎么接：先定系统边界，再选语言',
 paragraphs:[
  'LangChain 的主流文档提供 Python 与 JavaScript/TypeScript 路线。Go 有独立社区项目 LangChainGo，但不能把 Python 的 create_agent、LangGraph 检查点或 Deep Agents 能力直接视为它的同名实现；使用前逐项核对包、版本、接口和测试。框架名字相近不代表能力一一对应。',
  '一种合理划分是：Go 负责认证、业务API、业务事务和工具网关，Python服务负责LangChain或LangGraph编排。双方传递 run_id、受验证的访问身份、输入版本和带来源的工具结果；流式输出再使用明确的事件协议。编排服务发来的 project_id 只是请求参数，Go业务接口仍要校验当前用户是否有权操作。',
  '另一种划分是继续用Go实现Agent循环与持久状态，直接接模型API。选型时用同一批排障任务比较成功率、越权、恢复结果、耗时、费用与维护复杂度。仓库现有四个Go项目属于这条自实现路线，本节是框架对照说明，不能据此声称它们已经接入LangChain。'
 ]
}];

function applyFrameworkGuide(book) {
 const units=book.chapters.flatMap(c=>[c,...c.supplements]);
 const unit=units.find(u=>u.id==='supplement-agent-module-orchestration');
 if (!unit?.engineeringArticle) throw Error('Missing orchestration article');
 unit.title=unit.shortTitle='LangChain 与 LangGraph：任务编排、状态与恢复';
 unit.engineeringArticle.title='LangChain 与 LangGraph：从工具循环到可恢复任务';
 unit.engineeringArticle.sections.unshift(...JSON.parse(JSON.stringify(sections)));
 const checks=[
  {action:'内存检查点演示后重启进程，再换持久后端测试',expected:'能区分进程内连续调用与实际重启恢复；只对实测后端声称持久'},
  {action:'审批暂停后撤销用户权限，再恢复同一thread',expected:'动作执行前重新鉴权，拒绝已撤权请求'},
  {action:'外部创建成功后模拟回执写入失败，再恢复',expected:'按稳定业务键核对已有动作，不重复创建'}
 ];
 const questions=[
  {question:'LangChain、LangGraph、Deep Agents 为什么不是三个同义词？',answer:'LangChain组合模型、工具和Agent循环；LangGraph显式管理状态与执行路线；Deep Agents提供规划、上下文和子任务等更完整的Harness能力。按任务复杂度与需要控制的层次选，不能靠装包替代业务设计。',followUp:'如果只有两个只读工具，你会先采用哪层，为什么？'},
  {question:'已有LangGraph检查点，还需要业务幂等吗？',answer:'需要。图状态与外部业务效果不是同一个事务。节点可能重跑，外部动作也可能已成功但回执丢失。副作用必须有稳定业务身份、下游幂等或唯一约束，以及未知结果对账。',followUp:'暂停审批的节点从头重跑时，哪些代码不能放在interrupt之前？'},
  {question:'检查点、长期Store、向量库分别存什么？',answer:'检查点记录单个thread的任务状态；Store保存应用定义的跨会话资料；向量索引用于检索相似内容。三者都需要归属、版本和权限控制，不能把检索命中等同有权读取。',followUp:'项目代码更新后，长期记忆中的旧结论怎么失效？'}
 ];
 unit.engineeringArticle.verification.push(...checks);
 unit.engineeringArticle.questions.unshift(...questions);
 unit.interviewSummary.questions.unshift(...JSON.parse(JSON.stringify(questions)));
 for (const target of [unit,unit.engineeringArticle]) {
  target.sourceRefs = target.sourceRefs || [];
  for(const ref of sourceRefs) if(!target.sourceRefs.some(r=>r.url===ref.url)) target.sourceRefs.push({...ref});
 }
 const main=units.find(u=>u.id==='chapter-17');
 main.engineeringArticle.sections.push(JSON.parse(JSON.stringify(comparison)));
 for(const ref of sourceRefs.slice(0,3)) if(!main.sourceRefs.some(r=>r.url===ref.url)) main.sourceRefs.push({...ref});
}
module.exports={applyFrameworkGuide};
